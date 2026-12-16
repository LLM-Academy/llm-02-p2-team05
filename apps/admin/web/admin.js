// EyeOn 관리자 화면. 모든 값은 글자(textContent)로만 넣습니다. 오류 문구·사용자 데이터를 HTML로 해석하지 않습니다.
// 파일 순서: admin.js(바탕·AI·데이터·테스트 화면) → screens_checks.js(홈·점검·검토) → screens_team.js(팀) → boot.js(시작)
"use strict";

const CFG = window.ADMIN_CONFIG || {};
const sb = CFG.url && CFG.key && window.supabase ? window.supabase.createClient(CFG.url, CFG.key) : null;
const $ = (s) => document.querySelector(s);
const view = $("#view");
let MENU = "home", TAB = "overview";
let tick = null; // 대시보드를 다시 부르는 타이머

// 작은 도우미
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "style") n.style.cssText = v; // CSP: style 속성 대신 CSSOM
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) n.append(k instanceof Node ? k : String(k));
  return n;
}
const pill = (s) => el("span", { class: `pill s-${s || "none"}` }, s || "-");
const num = (v) => (v == null ? "-" : Number(v).toLocaleString("ko-KR"));
const pct = (v) => (v == null ? "-" : `${(v * 100).toFixed(1)}%`);
const time = (v) => (v ? new Date(v).toLocaleString("ko-KR", { hour12: false }) : "-");
const yes = (b) => el("span", { class: b ? "yes" : "no" }, b ? "○" : "×");
function say(text, good = false) { const m = $("#msg"); m.textContent = text || ""; m.className = good ? "msg good" : "msg"; }
function table(cols, rows, onRow) {
  const head = el("tr", {}, cols.map((c) => el("th", { class: c.num ? "num" : "" }, c.label)));
  const body = rows.map((r) => {
    const tr = el("tr", { class: [onRow ? "click" : "", r._group ? "group" : ""].join(" ").trim() || null, onclick: onRow ? () => onRow(r) : null });
    for (const c of cols) {
      const v = c.get ? c.get(r) : r[c.key];
      tr.append(el("td", { class: c.num ? "num" : c.mono ? "mono" : "" }, v instanceof Node ? v : v == null ? "-" : String(v)));
    }
    return tr;
  });
  return el("div", { class: "scroll" }, el("table", {}, el("thead", {}, head), el("tbody", {}, body.length ? body : el("tr", {}, el("td", { colspan: cols.length }, "없음")))));
}
const card = (title, ...kids) => el("div", { class: "card" }, title ? el("h2", {}, title) : null, ...kids);

// 로그인 정보 읽기. supabase-js의 getSession()이 응답하지 않는 경우가 있어(잠금이 안 풀림) 8초만 기다리고,
// 여러 요청이 동시에 부르지 않도록 하나로 묶습니다.
const TOKEN_WAIT_SEC = 8, API_WAIT_SEC = 30;
let tokenJob = null, tokenCache = null;
// 로그인 정보가 바뀔 때마다 기억해 두면, 요청마다 getSession()을 기다리지 않아도 됩니다.
if (sb) sb.auth.onAuthStateChange((_e, s) => { tokenCache = s?.access_token ? { v: s.access_token, exp: (s.expires_at || 0) * 1000 } : null; });
function token() {
  if (!sb) return Promise.resolve("");
  if (tokenCache && tokenCache.exp - Date.now() > 60000) return Promise.resolve(tokenCache.v);
  tokenJob ||= Promise.race([
    sb.auth.getSession().then(({ data }) => data.session?.access_token || ""),
    new Promise((_, no) => setTimeout(() => no(new Error(`로그인 정보를 읽지 못했습니다 (${TOKEN_WAIT_SEC}초 동안 응답 없음). 새로고침하거나 로그아웃 후 다시 로그인해 주세요.`)), TOKEN_WAIT_SEC * 1000)),
  ]).finally(() => { tokenJob = null; });
  return tokenJob;
}
// 서버 요청. 오류 문구 앞에 어느 요청인지 붙이고, 응답이 없으면 API_WAIT_SEC초 뒤에 끊어 이유를 보여 줍니다.
async function api(path, body) {
  const t = await token();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), API_WAIT_SEC * 1000);
  let r;
  try {
    r = await fetch(path, {
      method: body ? "POST" : "GET",
      headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal,
    });
  } catch (e) {
    const err = new Error(`${path}: ${e.name === "AbortError" ? `${API_WAIT_SEC}초 동안 응답이 없습니다` : "서버에 연결하지 못했습니다"}`);
    err.status = 0;
    throw err;
  } finally {
    clearTimeout(timer);
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401) showLogin();
    const d = data.detail;
    const err = new Error(`${path}: ${typeof d === "string" ? d : Array.isArray(d) ? d.map((x) => x.msg).join(", ") : `오류 ${r.status}`}`);
    err.status = r.status;
    throw err;
  }
  return data;
}

// 역할, 메뉴, 오른쪽 판, 주소(#메뉴/탭/id), 로그인 화면들
const ROLE_LABEL = { owner: "관리자", reviewer: "검토자", viewer: "보기" };
const WRITE = ["owner", "reviewer"], OWNER = ["owner"];
let ME = null;
const can = (...roles) => roles.flat().includes(ME?.role);

// 메뉴: [탭 키, 이름, 볼 수 있는 역할(없으면 모두)]. 역할에 없는 탭·단추는 숨깁니다 (서버가 다시 확인).
const MENUS = {
  home: { label: "홈", tabs: [["overview", "현황"]] },
  checks: { label: "점검", tabs: [["list", "점검"], ["done", "완료 현황"], ["run", "한 번 실행", WRITE], ["runs", "실행 결과"], ["compare", "비교"], ["ui", "UI 평가"]] },
  review: { label: "검토", tabs: [["records", "검토 기록"], ["calibration", "보정", WRITE], ["approval", "승인"]] },
  ai: { label: "AI", tabs: [["dashboard", "대시보드"], ["status", "상태"], ["calls", "호출"], ["usage", "사용량"], ["quality", "품질"], ["steps", "실행 단계"]] },
  data: { label: "데이터", tabs: [["tables", "표"], ["cleanup", "정리", WRITE], ["seed", "시험 계정"], ["actions", "작업 기록"]] },
  team: { label: "팀", tabs: [["members", "팀원"], ["keys", "열쇠", OWNER]] },
};
// 메뉴 목록에는 없지만 주소로 열리는 화면 → 어느 탭이 켜져 보이나
const HIDDEN_TABS = { "checks/matrix": "list", "review/sheet": "records" };
// 화면 위 제목 띠에 쓰는 한 줄 설명 (메뉴/탭 → 설명). 홈은 자기 제목 영역이 있어 띠를 쓰지 않습니다.
const LEDE = {
  "checks/list": "10회 점검 목록과 시작. 기준 × 라운드 표로 어디가 비는지 봅니다.", "checks/done": "점검 기준을 얼마나 채웠는지, 기능 트랙별로 봅니다.",
  "checks/run": "e2e·AI 하네스·검토 작업을 GitHub Actions에서 한 번 돌립니다.", "checks/runs": "돌린 시험의 결과와 항목별 이유.",
  "checks/compare": "지시문을 고치기 전·후 하네스 결과를 항목별로 비교합니다.", "checks/ui": "0·5·10라운드의 화면 평가 점수.",
  "review/records": "Claude 검토가 남긴 요약·검토표·채점 구멍.", "review/calibration": "사람 판정 20개와 Claude 판정의 일치율.", "review/approval": "점검을 완료로 확정하기 전 조건 확인.",
  "ai/dashboard": "지금 돌아가는 AI, 접속자, 키 한도.", "ai/status": "AI 서버·환경 변수·최근 응답 모델.", "ai/calls": "AI 호출 한 건 한 건의 기록 (글·답은 남기지 않음).",
  "ai/usage": "오늘 사용 횟수와 최근 날짜별 사용량.", "ai/quality": "지시문별 성공률·속도·토큰·비용.", "ai/steps": "에이전트가 거친 단계(도구·요약·시간).",
  "data/tables": "표별 줄 수와 최근 50줄 (연락처는 가림).", "data/cleanup": "오래된 기록·업로드를 미리 보고 지웁니다.", "data/seed": "지어낸 브랜드·안경원 시험 계정.", "data/actions": "관리자가 한 일의 기록.",
  "team/members": "팀원과 역할. 초대·이름 바꾸기.", "team/keys": "로봇 열쇠와 서버 키가 채워졌는지 (값은 보이지 않음).",
};
const visibleTabs = (menu) => MENUS[menu].tabs.filter((t) => !t[2] || can(t[2]));

// 오른쪽 판 (표의 줄·칸을 누르면 열림). Esc로 닫음
const panel = $("#panel");
function openPanel(title, ...kids) {
  panel.replaceChildren(el("div", { class: "panel-head" }, el("b", {}, title), el("button", { class: "ghost", onclick: closePanel }, "닫기")), ...kids);
  panel.hidden = false;
}
function closePanel() { panel.hidden = true; panel.replaceChildren(); }
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) closePanel(); });

// 주소: #메뉴/탭/id 또는 #메뉴/탭?키=값. 새로 고침해도 같은 화면
const hashOf = (menu, tab, arg) => {
  let h = `#${menu}/${tab}`;
  if (typeof arg === "string" && arg) h += `/${encodeURIComponent(arg)}`;
  else if (arg && typeof arg === "object") { const q = new URLSearchParams(Object.entries(arg).filter(([, v]) => v)).toString(); if (q) h += `?${q}`; }
  return h;
};
function parseHash() {
  const [path, q] = location.hash.replace(/^#/, "").split("?");
  const [menu, tab, id] = path.split("/");
  return { menu, tab, arg: q ? Object.fromEntries(new URLSearchParams(q)) : id ? decodeURIComponent(id) : undefined };
}
let lastHash = "";
window.addEventListener("hashchange", () => { if (ME && location.hash !== lastHash) goHash(); });
function goHash() { const { menu, tab, arg } = parseHash(); go(MENUS[menu] ? menu : "home", tab, arg); }

function buildMenu() {
  const nav = $("#menu");
  nav.replaceChildren(...Object.entries(MENUS).map(([k, m]) => el("button", { "data-menu": k, onclick: () => go(k, visibleTabs(k)[0][0]) }, m.label)));
}
function buildSub(menu, tab) {
  document.querySelectorAll("#menu button").forEach((b) => b.classList.toggle("on", b.dataset.menu === menu));
  const on = HIDDEN_TABS[`${menu}/${tab}`] || tab;
  const head = $("#pagehead"), t = MENUS[menu].tabs.find((x) => x[0] === on);
  head.hidden = menu === "home"; // 홈은 자기 제목 영역(hero)이 있음
  head.querySelector(".eyebrow").textContent = MENUS[menu].label;
  head.querySelector("h1").textContent = t ? t[1] : "";
  head.querySelector(".lede").textContent = LEDE[`${menu}/${on}`] || "";
  $("#sub").replaceChildren(...visibleTabs(menu).map(([k, label]) => el("button", { class: k === on ? "on" : "", onclick: () => go(menu, k) }, label)));
  $("#sub").hidden = visibleTabs(menu).length < 2; // 탭이 하나뿐이면 (홈) 탭 줄을 숨김
}

async function go(menu, tab, arg) {
  if (!MENUS[menu]) { menu = "home"; tab = "overview"; arg = undefined; }
  if (!visibleTabs(menu).some((t) => t[0] === tab) && !HIDDEN_TABS[`${menu}/${tab}`]) { tab = visibleTabs(menu)[0][0]; arg = undefined; }
  MENU = menu; TAB = tab;
  clearTimeout(tick);
  closePanel();
  buildSub(menu, tab);
  lastHash = hashOf(menu, tab, arg);
  if (location.hash !== lastHash) location.hash = lastHash;
  say("");
  // 전에 본 화면(또는 미리 읽어 둔 화면)이 있으면 바로 보여 주고, 뒤에서 새로 읽어 바꿔 끼웁니다.
  const key = lastHash;
  const cached = CACHE.get(key);
  let count = null;
  const frame = document.querySelector(`template[data-frame="${menu}/${tab}"]`); // index.html에 적어 둔 화면 틀
  if (cached) view.replaceChildren(cached);
  else if (frame && !arg) view.replaceChildren(frame.content.cloneNode(true)); // 틀(제목·표 머리·칸)은 서버를 기다리지 않고 바로 보여 줌
  else {
    // 틀이 없는 화면이 오래 걸리면 몇 초째인지 보여 줘서, 멈춘 것과 느린 것을 구분합니다.
    const wait = el("p", { class: "hint" }, "불러오는 중...");
    view.replaceChildren(wait);
    const t0 = Date.now();
    count = setInterval(() => { wait.textContent = `불러오는 중... ${Math.round((Date.now() - t0) / 1000)}초`; }, 1000);
  }
  try {
    const out = await (PENDING.get(key) || build(key, menu, tab, arg));
    if (lastHash === key) { // 기다리는 사이 다른 탭으로 갔으면 덮어쓰지 않음
      const y = window.scrollY;
      view.replaceChildren(out);
      if (cached) window.scrollTo(0, y);
    }
  } catch (e) {
    if (lastHash === key) { if (!cached) view.replaceChildren(); say(e.message); }
  } finally {
    if (count) clearInterval(count);
  }
}

// 화면 보관: 만든 화면을 주소별로 기억해 두었다가, 다시 열면 바로 보여 줍니다 (로그아웃하면 비움).
const CACHE = new Map(), PENDING = new Map();
function build(key, menu, tab, arg) {
  const screen = SCREENS[`${menu}/${tab}`] || SCREENS[tab];
  const p = Promise.resolve().then(() => screen(arg)).then((n) => { CACHE.set(key, n); return n; }).finally(() => PENDING.delete(key));
  PENDING.set(key, p);
  return p;
}
// 로그인한 뒤 다른 탭들을 뒤에서 미리 읽어 둡니다 (두 개씩). 탭을 누르면 이미 있는 화면이 바로 뜹니다.
async function warm() {
  const keys = Object.keys(MENUS).flatMap((m) => visibleTabs(m).map(([t]) => [m, t])).filter(([m, t]) => !(m === MENU && t === TAB));
  const next = async () => {
    for (let job = keys.shift(); job; job = keys.shift()) {
      const [m, t] = job, key = hashOf(m, t);
      if (!ME || CACHE.has(key) || PENDING.has(key)) continue;
      try { await build(key, m, t); } catch { /* 못 읽은 탭은 눌렀을 때 다시 읽고 오류를 보여 줌 */ }
    }
  };
  await Promise.all([next(), next()]);
}

// 로그인 화면들 (#login 로그인 · #forgot 비밀번호 찾기 · #setpw 비밀번호 정하기 · #blocked 팀원 아님·오류)
const SCREEN_IDS = ["login", "forgot", "setpw", "blocked"];
function show(id, text = "") {
  CACHE.clear(); // 로그인 화면으로 가면 보관한 화면(다른 사람 데이터)을 비움
  for (const s of SCREEN_IDS) $(`#${s}`).hidden = s !== id;
  $("#app").hidden = true; $("#menu").hidden = true; $("#panel").hidden = true;
  $("#out").hidden = !(sb && !CFG.loginOff && id === "blocked");
  const m = $(`#${id} .msg`); if (m) m.textContent = text;
}
const showLogin = (text = "") => show("login", text);
function blocked(title, text, retry) {
  $("#blocked h1").textContent = title;
  $("#blocked-text").textContent = text;
  $("#blocked-who").textContent = ME?.email || "";
  $("#blocked-retry").hidden = !retry;
  show("blocked");
}
$("#blocked-retry").addEventListener("click", () => enter());

const PW_RULE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,20}$/;
async function enter() {
  try {
    ME = await api("/api/me");
  } catch (e) {
    if (e.status === 401) return showLogin(e.message);
    if (e.status === 403) { ME = { email: (await sb?.auth.getUser())?.data?.user?.email || "" }; return blocked("팀원이 아닙니다", "팀원이 아닙니다. 관리자에게 초대를 받아 주세요.", false); }
    return blocked("관리자 화면을 열지 못했습니다", e.message, true);
  }
  ME.shown = ME.name || (ME.email || "").split("@")[0];
  $("#who").textContent = CFG.loginOff ? "내 컴퓨터 (로그인 끔)" : `${ME.shown} (${ME.role_label})`;
  $("#login").hidden = $("#forgot").hidden = $("#setpw").hidden = $("#blocked").hidden = true;
  $("#app").hidden = false; $("#menu").hidden = false; $("#out").hidden = !sb || CFG.loginOff;
  $("#rolehint").hidden = ME.role !== "viewer";
  $("#rolehint").textContent = ME.role === "viewer" ? "보기 역할: 읽기만 됩니다." : "";
  buildMenu();
  if (location.hash) goHash(); else go("home", "overview");
  setTimeout(warm, 300);
}
$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sb) { $("#login-msg").textContent = "관리자 앱에 SUPABASE_URL·SUPABASE_PUBLISHABLE_KEY가 없습니다."; return; }
  const f = new FormData(e.target);
  const { error } = await sb.auth.signInWithPassword({ email: f.get("email"), password: f.get("password") });
  if (error) { $("#login-msg").textContent = "로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요."; return; }
  enter();
});
$("#to-forgot").addEventListener("click", () => show("forgot"));
$("#to-login").addEventListener("click", () => show("login"));
$("#forgot-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = new FormData(e.target).get("email");
  try { await sb?.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/?set-password=1` }); } catch { /* 있는 계정인지 알려 주지 않으려고 결과를 보여 주지 않음 */ }
  $("#forgot-msg").className = "msg good";
  $("#forgot-msg").textContent = "팀원 이메일이면 메일이 갑니다. 메일의 링크를 열어 주세요.";
});
$("#setpw-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target), pw = f.get("pw");
  const m = $("#setpw-msg");
  if (pw !== f.get("pw2")) { m.textContent = "두 비밀번호가 같지 않습니다."; return; }
  if (!PW_RULE.test(pw)) { m.textContent = "8~20자, 영문·숫자·특수문자를 모두 넣어 주세요."; return; }
  const { error } = await sb.auth.updateUser({ password: pw });
  if (error) { m.textContent = "비밀번호를 정하지 못했습니다. 링크가 만료됐을 수 있습니다. 관리자에게 다시 받아 주세요."; return; }
  try { await api("/api/me/activate", {}); } catch (err) { m.textContent = err.message; return; }
  history.replaceState(null, "", location.pathname);
  enter();
});
$("#out").addEventListener("click", async () => { await sb?.auth.signOut(); ME = null; showLogin(); });
$("#out2").addEventListener("click", async () => { await sb?.auth.signOut(); ME = null; showLogin(); });

// 초대·재설정 링크로 들어온 경우 (?set-password=1): 로그인 세션이 생기면 비밀번호 정하기 화면
async function startFromLink() {
  for (let i = 0; i < 20; i++) { // supabase-js가 주소의 토큰을 읽을 시간을 줌 (최대 약 4초)
    const { data } = await sb.auth.getSession();
    if (data.session) return show("setpw");
    await new Promise((r) => setTimeout(r, 200));
  }
  show("setpw", "링크가 만료됐습니다. 관리자에게 다시 받아 주세요.");
  $("#setpw-form").hidden = true;
}

// 윗줄의 [운영]·[미리보기]·[내 컴퓨터] 표시. 미리보기에는 비밀 키가 없어 데이터가 비어 보일 수 있습니다.
(() => {
  const h = location.hostname, e = $("#env");
  const [text, kind] = ["localhost", "127.0.0.1"].includes(h) ? ["내 컴퓨터", "local"] : /-git-/.test(h) ? ["미리보기", "preview"] : ["운영", "prod"];
  e.textContent = text; e.className = `tag env env-${kind}`; e.hidden = false;
})();

// 화면
// 대시보드: 몇 초마다 조용히 다시 불러옵니다 (화면을 보고 있을 때만). 키·사용량은 무거워서 30초마다.
const LIVE_SEC = 5, KEYS_SEC = 30;
let keysCache = null;
function liveAgain() {
  if (MENU !== "ai" || TAB !== "dashboard") return; // 뒤에서 미리 읽을 때는 다른 화면의 타이머를 건드리지 않음
  clearTimeout(tick);
  tick = setTimeout(async () => {
    if (MENU !== "ai" || TAB !== "dashboard") return;
    if (document.hidden) { liveAgain(); return; }
    try { view.replaceChildren(await SCREENS.dashboard()); say(""); } catch (e) { say(e.message); liveAgain(); }
  }, LIVE_SEC * 1000);
}
const secs = (n) => (n < 60 ? `${n}초` : `${Math.floor(n / 60)}분 ${n % 60}초`);
const ago = (v, now) => (v ? secs(Math.max(0, Math.round((new Date(now) - new Date(v)) / 1000))) + " 전" : "-");
const chip = (text, kind) => el("span", { class: `chip ${kind === true ? "on" : kind || ""}`.trim() }, text);
const meter = (used, limit) => el("div", { class: `bar ${limit && used >= limit * 0.8 ? "near" : ""}` },
  el("i", { style: `width:${limit ? Math.min(100, (used / limit) * 100) : 0}%` }));
const KEY_STATE = { ok: ["정상", "on"], limited: ["한도 걸림", "bad"], unknown: ["미사용", ""] };

async function keysAndUsage() {
  if (!keysCache || Date.now() - keysCache.at > KEYS_SEC * 1000) {
    const [k, u] = await Promise.all([api("/api/keys").catch((e) => ({ error: e.message })), api("/api/usage").catch((e) => ({ error: e.message }))]);
    keysCache = { at: Date.now(), k, u };
  }
  return keysCache;
}

function keysCard(k, u) {
  if (k.error) return card("키", el("p", { class: "msg" }, k.error));
  const rows = [];
  for (const key of k.keys) {
    const [label, kind] = KEY_STATE[key.state] || [key.state, ""];
    rows.push({ _group: true, key: el("b", { class: "mono" }, key.name), state: chip(label, kind), calls: key.calls, ok: key.ok,
      limited: key.limited, use: key.last ? `마지막 ${time(key.last)}` : "오늘 안 씀" });
    for (const m of key.models) {
      rows.push({ key: el("span", { class: "mono hint" }, `└ ${m.model}`), calls: m.calls, limited: m.limited,
        use: el("div", {}, el("span", {}, m.limit == null ? `${num(m.calls)} / 한도 모름` : `${num(m.calls)} / ${num(m.limit)} · 남음 ${num(m.left)}`), m.limit == null ? null : meter(m.calls, m.limit)) });
    }
  }
  const app = u.error ? null : el("div", { class: "grid" },
    el("div", {}, el("p", { class: "hint" }, `앱 한도 · 오늘 모두 (${u.today})`), el("div", { class: "stat" }, `${num(u.all_today)} / ${num(u.all_limit)}`), meter(u.all_today, u.all_limit)),
    el("div", {}, el("p", { class: "hint" }, "앱 한도 · 한 사람"), el("div", { class: "stat" }, `${num(u.top[0]?.calls || 0)} / ${num(u.per_user_limit)}`),
      el("p", { class: "hint" }, u.top[0] ? `가장 많이 쓴 사람 ${u.top[0].user}` : "오늘 쓴 사람 없음")));
  return card("키",
    el("p", { class: "hint" }, "AI 키마다 오늘 쓴 횟수와 하루 한도입니다. Gemini 무료 한도는 키가 아니라 Google 프로젝트마다 세므로, 같은 프로젝트에서 만든 키는 한도를 나눠 씁니다. Gemini의 오늘은 태평양 시간 0시(한국 오후 4~5시)부터, Cloudflare는 UTC 0시(한국 오전 9시)부터입니다. 1번 키가 429를 받으면 서버가 다음 키로 넘깁니다."),
    k.limits_set.length ? null : el("p", { class: "hint" }, "Gemini 모델별 하루 한도를 아직 넣지 않았습니다. 관리자 앱 GEMINI_RPD에 AI Studio Rate Limit 화면의 값을 넣으면 남은 횟수가 나옵니다 [확인 필요]."),
    k.server_keys == null ? el("p", { class: "hint" }, "AI 서버가 키 개수를 알려 주지 않아, 기록에 나온 키만 보입니다.") : null,
    k.no_slot ? el("p", { class: "hint" }, `키 번호 없이 남은 기록 ${num(k.no_slot)}건은 1번 키로 셌습니다 (ai_calls_v2.sql 전 기록).`) : null,
    app,
    table([
      { label: "키", key: "key" }, { label: "상태", key: "state" }, { label: "호출", key: "calls", num: true },
      { label: "성공", key: "ok", num: true }, { label: "429", key: "limited", num: true }, { label: "사용 / 한도", key: "use" },
    ], rows));
}

const SCREENS = {
  async dashboard() {
    const [s, { k, u }] = await Promise.all([api("/api/live"), keysAndUsage()]);
    liveAgain();
    const agentCard = (a) => el("div", { class: ["agent", a.running ? "live" : "", a.today ? "" : "idle"].join(" ").trim() },
      el("div", { class: "agent-head" }, el("i", { class: "dot", "aria-hidden": "true" }), el("b", {}, a.name)),
      el("div", { class: "row" },
        a.running ? chip(`실행 ${a.running}`, true) : null,
        chip(`오늘 ${num(a.today)}`),
        a.errors ? chip(`오류 ${a.errors}`, "bad") : null,
        a.lost ? chip(`끊김 ${a.lost}`, "warn") : null),
      el("p", { class: "hint mono" }, a.route));
    const doing = (x) => (x.running.length
      ? el("div", {}, x.running.map((r) => el("div", {}, el("i", { class: "dot on", "aria-hidden": "true" }), " ", r.name, el("span", { class: "hint" }, ` · ${secs(r.secs)}`))))
      : el("span", { class: "hint" }, "대기"));
    return el("div", {},
      el("div", { class: "row" },
        chip(`실행 중 ${s.running}건`, s.running > 0),
        chip(`실행 사용자 ${s.running_users}명`, s.running_users > 0),
        chip(`접속 ${s.active_users}명`),
        chip(`오늘 ${num(s.today)}건 · ${s.users_today}명`),
        s.errors_today ? chip(`오늘 오류 ${s.errors_today}`, "bad") : null,
        el("span", { class: "hint" }, `${LIVE_SEC}초마다 새로 봅니다 · ${time(s.now)}`)),
      card("접속자",
        el("p", { class: "hint" }, `최근 ${s.active_min}분 안에 AI 서버를 쓴 사람입니다. 사용자 id 앞 8자만 보입니다. 브랜드 웹의 AI 기능을 쓸 때만 기록됩니다.`),
        table([
          { label: "사용자", key: "user", mono: true },
          { label: "실행 중", get: doing },
          { label: "오늘", key: "today", num: true },
          { label: "오류", key: "errors", num: true },
          { label: "마지막", get: (x) => ago(x.last, s.now) },
        ], s.users)),
      card("에이전트",
        el("p", { class: "hint" }, `깜빡이는 카드가 지금 실행 중인 기능입니다. 끊김은 ${Math.round(s.stale_sec / 60)}분이 넘도록 끝을 남기지 못한 실행입니다 (서버가 중간에 멈춘 경우). 카드를 누르면 오늘 호출 기록을 봅니다.`),
        el("div", { class: "agents" }, s.agents.map((a) => {
          const c = agentCard(a);
          c.addEventListener("click", () => go("ai", "calls", { route: a.route }));
          return c;
        }))),
      keysCard(k, u),
      card("최근 실행",
        el("p", { class: "hint" }, "줄을 누르면 그 요청에 딸린 AI 호출(다시 묻기, 다음 모델)을 봅니다."),
        table([
          { label: "시작", get: (r) => time(r.started_at) },
          { label: "사용자", key: "user", mono: true },
          { label: "기능", key: "name" },
          { label: "걸린 시간", get: (r) => (r.ms_total == null ? (r.status === "running" ? "실행 중" : "-") : secs(Math.round(r.ms_total / 1000))), num: true },
          { label: "결과", get: (r) => pill(r.status) },
        ], s.recent, (r) => go("ai", "calls", { request_id: r.request_id, days: "30" }))),
    );
  },

  async status() {
    const s = await api("/api/status");
    const keys = Object.entries(s.keys).map(([k, v]) => el("div", {}, yes(v), " ", k));
    const models = Object.entries(s.answered_models);
    return el("div", {},
      el("div", { class: "grid" },
        card("AI 서버", el("div", { class: "stat" }, s.server.up ? "켜짐" : "응답 없음"), el("p", { class: "hint" }, s.server.url),
          el("div", {}, "글 AI ", yes(s.server.text)), el("div", {}, "이미지 AI ", yes(s.server.image))),
        card("환경 변수", ...keys),
        card("마지막 성공", el("div", { class: "stat" }, time(s.last_ok)), el("p", { class: "hint" }, `기록은 ${s.keep_days}일 둡니다`)),
      ),
      card("응답 모델",
        el("p", { class: "hint" }, "설정한 모델과 다르면, 큰 모델이 느리거나 막혀 작은 모델로 넘어간 것입니다."),
        table([{ label: "지시문", key: 0 }, { label: "모델", key: 1, mono: true }], models)),
    );
  },

  async calls(arg = {}) {
    const f = { route: "", status: "", prompt: "", model: "", days: "1", ...arg };
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    const { rows } = await api(`/api/calls?${q}`);
    const input = (name, ph) => el("input", { name, placeholder: ph, value: f[name] || "", size: 14 });
    const statusSel = el("select", { name: "status" }, ["", "ok", "rate_limit", "busy", "timeout", "bad_shape", "low_quality", "error"]
      .map((s) => el("option", { value: s, selected: s === f.status }, s || "결과 전부")));
    const daysSel = el("select", { name: "days" }, [["1", "하루"], ["7", "7일"], ["30", "30일"]]
      .map(([v, t]) => el("option", { value: v, selected: v === f.days }, t)));
    const form = el("form", { class: "row", onsubmit: (e) => { e.preventDefault(); go("ai", "calls", Object.fromEntries(new FormData(e.target))); } },
      input("route", "/ai/copy"), input("prompt", "지시문"), input("model", "모델"), statusSel, daysSel, el("button", {}, "찾기"),
      f.request_id ? el("button", { type: "button", class: "ghost", onclick: () => go("ai", "calls", {}) }, "요청 묶음 풀기") : null);
    let last = "";
    for (const r of rows) { r._group = r.request_id !== last; last = r.request_id; }
    return card(f.request_id ? `요청 하나의 호출 (${f.request_id.slice(0, 8)})` : "호출 기록",
      el("p", { class: "hint" }, "굵은 줄로 나뉜 묶음이 화면 요청 하나입니다. 줄을 누르면 그 요청의 호출만 봅니다. 사용자가 넣은 글과 AI 답은 남기지 않습니다."),
      form,
      table([
        { label: "시각", get: (r) => time(r.at) }, { label: "기능", key: "route" }, { label: "지시문", key: "prompt" },
        { label: "모델", key: "model", mono: true }, { label: "시도", key: "attempt", num: true },
        { label: "결과", get: (r) => pill(r.status) }, { label: "HTTP", key: "http_status", num: true },
        { label: "걸린 ms", get: (r) => num(r.ms_total), num: true }, { label: "첫 글자 ms", get: (r) => num(r.ms_first), num: true },
        { label: "토큰 in/out", get: (r) => (r.tokens_in == null ? "-" : `${num(r.tokens_in)} / ${num(r.tokens_out)}`), num: true },
        { label: "사용자", key: "user", mono: true }, { label: "오류", key: "error" },
      ], rows, (r) => go("ai", "calls", { request_id: r.request_id, days: "30" })));
  },

  async usage() {
    const u = await api("/api/usage");
    const max = Math.max(1, ...u.days.map((d) => d.calls));
    return el("div", {},
      el("div", { class: "grid" },
        card("전체", el("p", { class: "hint" }, `오늘 ${u.today}`), el("div", { class: "stat" }, `${num(u.all_today)} / ${num(u.all_limit)}`),
          el("div", { class: `bar ${u.all_today >= u.all_limit * 0.8 ? "near" : ""}` }, el("i", { style: `width:${Math.min(100, (u.all_today / u.all_limit) * 100)}%` }))),
        card("사용자 수", el("div", { class: "stat" }, num(u.users_today)), el("p", { class: "hint" }, `한 사람 하루 ${u.per_user_limit}번까지`)),
      ),
      card("날짜별", el("div", { class: "cols" }, u.days.map((d) => el("div", { style: `height:${(d.calls / max) * 100}%`, title: `${d.day}: ${d.calls}` }, el("span", {}, d.day.slice(5)))))),
      card("사용자별", el("p", { class: "hint" }, "오늘 많이 쓴 순서. 한도 80%를 넘으면 빨강."), table([
        { label: "사용자", key: "user", mono: true }, { label: "횟수", key: "calls", num: true },
        { label: "", get: (r) => el("div", { class: `bar ${r.near ? "near" : ""}` }, el("i", { style: `width:${Math.min(100, (r.calls / u.per_user_limit) * 100)}%` })) },
      ], u.top)),
    );
  },

  async quality() {
    const q = await api("/api/quality?days=7");
    return card("지시문별",
      el("p", { class: "hint" }, `${num(q.rows_read)}줄을 읽었습니다. 비용은 ${q.price_note}. "다시 물은 비율"은 형식 오류·쓸 수 없는 답 때문에 다시 부른 비율입니다.`),
      table([
        { label: "지시문", key: "prompt" }, { label: "호출", key: "calls", num: true }, { label: "요청", key: "requests", num: true },
        { label: "성공률", get: (r) => pct(r.ok_rate), num: true }, { label: "다시 물은 비율", get: (r) => pct(r.retry_rate), num: true },
        { label: "다음 모델로", get: (r) => pct(r.fallback_rate), num: true },
        { label: "p50 ms", get: (r) => num(r.p50_ms), num: true }, { label: "p95 ms", get: (r) => num(r.p95_ms), num: true },
        { label: "토큰 in", get: (r) => num(r.tokens_in), num: true }, { label: "토큰 out", get: (r) => num(r.tokens_out), num: true },
        { label: "비용 $", get: (r) => r.cost_usd.toFixed(4), num: true }, { label: "지시문 버전", get: (r) => r.versions.join(", "), mono: true },
      ], q.prompts));
  },

  async tables(name) {
    const { tables } = await api("/api/data/tables");
    const list = card("표", el("p", { class: "hint" }, "표를 누르면 최근 50줄을 봅니다. 문의 연락처는 가립니다. 고치기는 여기서 하지 않습니다."),
      table([{ label: "표", key: "name", mono: true }, { label: "줄 수", get: (r) => (r.rows == null ? r.error : num(r.rows)), num: true }],
        tables, (r) => go("data", "tables", r.name)));
    if (!name) return list;
    const t = await api(`/api/data/table/${encodeURIComponent(name)}`);
    const cols = [...new Set(t.rows.flatMap((r) => Object.keys(r)))].map((k) => ({
      label: k, mono: true, get: (r) => (r[k] != null && typeof r[k] === "object" ? JSON.stringify(r[k]) : r[k]),
    }));
    return el("div", {}, list, card(`${name} (최근 ${t.rows.length}줄)`, table(cols, t.rows)));
  },

  async cleanup() {
    const jobs = [["uploads", "지우지 못하고 남은 업로드 파일 (1시간 넘음)"], ["ai_calls", "오래된 AI 호출·실행·화면 방문 기록"], ["test_usage", "시험 계정의 오늘 사용 횟수 되돌리기"]];
    return card("정리",
      el("p", { class: "hint" }, can(OWNER) ? "먼저 \"몇 개인지 보기\"를 누르고, 숫자를 확인한 뒤 지웁니다. 지우기 전에 작업 기록에 남습니다. 지운 것은 되돌릴 수 없습니다." : "검토자는 몇 개인지 보기까지 할 수 있습니다. 지우기는 관리자만 합니다."),
      ...jobs.map(([job, label]) => {
        const out = el("span", { class: "hint" });
        const run = can(OWNER) ? el("button", { class: "danger", disabled: true }) : null;
        let count = null;
        if (run) run.textContent = "지우기";
        if (run) run.addEventListener("click", async () => {
          if (!confirm(`${label}: ${count}개를 지웁니다. 되돌릴 수 없습니다.`)) return;
          try { const r = await api("/api/data/cleanup/run", { job, expected: count }); say(`${label}: ${r.done}개를 지웠습니다.`, true); run.disabled = true; }
          catch (e) { say(e.message); }
        });
        const look = el("button", { class: "ghost", onclick: async () => {
          try { const r = await api("/api/data/cleanup/preview", { job }); count = r.count; out.textContent = `${num(r.count)}개`; if (run) { run.disabled = !r.count; run.textContent = `${num(r.count)}개 지우기`; } }
          catch (e) { say(e.message); }
        } }, "몇 개인지 보기");
        return el("div", { class: "row" }, el("b", {}, label), look, out, run);
      }));
  },

  async seed() {
    const s = await api("/api/data/seed");
    const brands = el("input", { type: "number", min: 0, max: 3, value: 1, size: 3 });
    const shops = el("input", { type: "number", min: 0, max: 5, value: 3, size: 3 });
    return el("div", {},
      card("시험 계정",
        el("p", { class: "hint" }, `지어낸 브랜드·안경원 계정을 만듭니다. 메일 주소는 @${s.domain}으로 끝나고, 안경원 정보도 함께 넣습니다.`),
        !can(WRITE) ? el("p", { class: "hint" }, "시험 계정은 검토자 이상만 만듭니다.") : el("div", { class: "row" }, "브랜드", brands, "안경원", shops,
          el("button", { onclick: async () => {
            try { const r = await api("/api/data/seed", { brands: +brands.value, shops: +shops.value });
              say(`${r.made.length}개 계정을 만들었습니다.${r.password_set ? "" : " 비밀번호는 임의로 만들어 보여 주지 않습니다 (TEST_ACCOUNT_PASSWORD 없음)."}`, true); go("data", "seed"); }
            catch (e) { say(e.message); }
          } }, "만들기"))),
      card(`시험 계정 (${s.accounts.length}개)`,
        !can(OWNER) ? null : el("div", { class: "row" }, el("button", { class: "danger", disabled: !s.accounts.length, onclick: async () => {
          if (!confirm(`@${s.domain} 계정 ${s.accounts.length}개와 그 계정의 안경원·제안·문의·사용 횟수를 모두 지웁니다.`)) return;
          try { const r = await api("/api/data/seed/clear", { expected: s.accounts.length }); say(`${r.done}개 계정을 지웠습니다.`, true); go("data", "seed"); }
          catch (e) { say(e.message); }
        } }, "시험 데이터 모두 지우기")),
        table([{ label: "메일", key: "email", mono: true }, { label: "역할", key: "role" }, { label: "이름", key: "name" }, { label: "만든 때", get: (r) => time(r.created_at) }], s.accounts)),
    );
  },

  async actions() {
    const { rows } = await api("/api/data/actions");
    return card("작업 기록", table([
      { label: "시각", get: (r) => time(r.at) }, { label: "실행자", get: (r) => (r.actor_kind && r.actor_kind !== "person" ? `${r.admin_email} (${r.actor_kind})` : r.admin_email) },
      { label: "역할", get: (r) => ROLE_LABEL[r.role] || "-" }, { label: "작업", key: "action", mono: true },
      { label: "대상", key: "target" }, { label: "내용", get: (r) => JSON.stringify(r.detail), mono: true },
    ], rows));
  },

  async run() {
    const KINDS = [["e2e", "e2e (브랜드 웹, 브라우저로 화면 흐름)"], ["e2e_optical", "e2e (안경원 웹)"], ["harness", "AI 하네스 (정해 둔 입력으로 AI 답 채점)"], ["review", "검토 작업 (Claude가 결과를 검토)"]];
    const kind = el("select", {}, KINDS.map(([v, t]) => el("option", { value: v }, t)));
    const target = el("input", { size: 50, value: "https://4sight-eyewear.vercel.app", placeholder: "https://...vercel.app" });
    const only = el("input", { size: 12, placeholder: "T1,T5 (비우면 전부)" });
    const note = el("input", { size: 30, placeholder: "메모 (예: 지시문 copy 고친 뒤)" });
    const { rows } = await api("/api/tests/runs?limit=20");
    const done = rows.filter((r) => ["e2e", "e2e_optical", "harness"].includes(r.kind) && ["passed", "failed"].includes(r.status));
    const of = el("select", {}, done.map((r) => el("option", { value: r.id }, `${time(r.started_at)} ${r.kind} ${r.passed}/${r.passed + r.failed}`)));
    const reviewRow = el("div", { class: "row" }, "검토할 실행", of);
    const sync = () => { reviewRow.hidden = kind.value !== "review"; target.hidden = kind.value === "review"; };
    kind.addEventListener("change", sync); sync();
    return el("div", {},
      card("실행",
        el("p", { class: "hint" }, "GitHub Actions에서 돌립니다. 끝나면 실행 결과에 들어옵니다 (몇 분 걸림). 미리보기 주소는 PR 댓글에 있습니다. 점검(10회)에 딸린 실행은 점검 메뉴에서 시작합니다."),
        el("div", { class: "row" }, kind, target, only, note, el("button", { onclick: async () => {
          try {
            const r = await api("/api/tests/run", { kind: kind.value, target: target.value, note: note.value, only: only.value, review_of: kind.value === "review" ? of.value : null });
            say(`실행을 요청했습니다 (${r.id.slice(0, 8)}).`, true); go("checks", "runs");
          } catch (e) { say(e.message); }
        } }, "실행")), reviewRow),
      card("최근 실행 5개", table([
        { label: "시작", get: (r) => time(r.started_at) }, { label: "종류", key: "kind" }, { label: "결과", get: (r) => pill(r.status) },
        { label: "통과", key: "passed", num: true }, { label: "실패", key: "failed", num: true }, { label: "트랙", key: "only_tracks" },
      ], rows.slice(0, 5), (r) => go("checks", "runs", r.id))));
  },

  async runs(id) {
    if (id) {
      const d = await api(`/api/tests/runs/${id}`);
      const unimpl = d.cases.filter((c) => c.status === "unimpl").length;
      const tcols = [
        { label: "이름", key: "name" }, { label: "트랙", get: (r) => r.detail?.track || "-" }, { label: "기준", get: (r) => (r.detail?.items || []).join(", ") || "-", mono: true },
        { label: "결과", get: (r) => pill(r.status === "unimpl" ? "미구현" : r.status) }, { label: "ms", get: (r) => num(r.ms), num: true },
        { label: "점수", get: (r) => (r.score == null ? "-" : Number(r.score).toFixed(2)), num: true }, { label: "이유", key: "message" },
      ];
      return el("div", {},
        el("div", { class: "row" }, el("button", { class: "ghost", onclick: () => go("checks", "runs") }, "목록으로"),
          d.run.actions_url ? el("a", { href: d.run.actions_url, target: "_blank", rel: "noopener noreferrer" }, "GitHub Actions 실행 (스크린샷·로그)") : null),
        card(`${d.run.kind} · ${d.run.target}`, el("div", {}, pill(d.run.status), ` 통과 ${d.run.passed} · 실패 ${d.run.failed}${unimpl ? ` · 미구현 ${unimpl}` : ""} · ${time(d.run.started_at)} ~ ${time(d.run.finished_at)}`),
          d.run.campaign_id ? el("p", { class: "hint" }, `점검 라운드 ${d.run.round_no}`) : null, d.run.only_tracks ? el("p", { class: "hint" }, `트랙 ${d.run.only_tracks}`) : null,
          d.run.note ? el("p", { class: "hint" }, d.run.note) : null),
        card("항목", el("p", { class: "hint" }, "줄을 누르면 이유 전체, 단계 화면 이름, 깨진 이미지·화면 오류를 봅니다."), table(tcols, d.cases, (c) => {
          const det = c.detail || {};
          openPanel(c.name, pill(c.status === "unimpl" ? "미구현" : c.status), el("p", {}, c.message || "(이유 없음)"),
            el("h3", {}, "단계 화면"), (det.shots || []).length ? el("ul", {}, det.shots.map((x) => el("li", { class: "mono" }, x))) : el("p", { class: "hint" }, "없음. 그림은 GitHub Actions artifact에 있습니다."),
            el("h3", {}, "깨진 이미지"), (det.broken_images || []).length ? el("ul", {}, det.broken_images.map((x) => el("li", { class: "mono" }, x))) : el("p", { class: "hint" }, "없음"),
            el("h3", {}, "화면 오류"), (det.page_errors || []).length ? el("ul", {}, det.page_errors.map((x) => el("li", { class: "mono" }, x))) : el("p", { class: "hint" }, "없음"));
        })));
    }
    const f = typeof id === "object" ? id : {};
    const { rows } = await api("/api/tests/runs");
    return card("결과", el("p", { class: "hint" }, "줄을 누르면 항목별 결과를 봅니다."), table([
      { label: "시작", get: (r) => time(r.started_at) }, { label: "종류", key: "kind" }, { label: "주소", key: "target" },
      { label: "결과", get: (r) => pill(r.status) }, { label: "통과", key: "passed", num: true }, { label: "실패", key: "failed", num: true },
      { label: "점검·라운드", get: (r) => (r.campaign_id ? `${r.campaign_id.slice(0, 8)} · ${r.round_no}` : "-"), mono: true },
      { label: "Actions", get: (r) => (r.actions ? r.actions.status : "-") }, { label: "누가", key: "requested_email" }, { label: "메모", key: "note" },
    ], rows, (r) => go("checks", "runs", r.id)));
  },

  async compare(arg) {
    const { rows } = await api("/api/tests/runs?kind=harness");
    const done = rows.filter((r) => ["passed", "failed"].includes(r.status));
    const opt = (sel) => done.map((r) => el("option", { value: r.id, selected: r.id === sel }, `${time(r.started_at)} ${r.note || ""}`));
    const a = el("select", {}, opt(arg?.a || done[1]?.id)), b = el("select", {}, opt(arg?.b || done[0]?.id));
    const head = card("비교", el("p", { class: "hint" }, "지시문을 고치기 전·후 하네스 결과를 항목별로 봅니다."), el("div", { class: "row" }, "전", a, "후", b,
      el("button", { onclick: () => go("checks", "compare", { a: a.value, b: b.value }) }, "비교")));
    if (!arg?.a || !arg?.b) return head;
    const c = await api(`/api/tests/compare?a=${encodeURIComponent(arg.a)}&b=${encodeURIComponent(arg.b)}`);
    return el("div", {}, head, card("항목별", table([
      { label: "항목", key: "name" }, { label: "전", get: (r) => pill(r.a) }, { label: "후", get: (r) => pill(r.b) },
      { label: "전 점수", get: (r) => (r.a_score == null ? "-" : Number(r.a_score).toFixed(2)), num: true },
      { label: "후 점수", get: (r) => (r.b_score == null ? "-" : Number(r.b_score).toFixed(2)), num: true },
      { label: "차이", get: (r) => (r.diff == null ? "-" : (r.diff > 0 ? "+" : "") + r.diff.toFixed(2)), num: true },
    ], c.rows)));
  },
};
