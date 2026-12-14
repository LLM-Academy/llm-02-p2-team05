// EyeOn 관리자 화면. 모든 값은 글자(textContent)로만 넣습니다. 오류 문구·사용자 데이터를 HTML로 해석하지 않습니다.
"use strict";

const CFG = window.ADMIN_CONFIG || {};
// 브랜드 웹과 같은 주소(/admin)에 붙으므로, 브랜드 웹의 로그인(localStorage 기본 키)과 섞이지 않게
// 관리자 로그인은 다른 이름으로 이 탭의 sessionStorage에만 둡니다. 탭을 닫으면 다시 로그인합니다.
const sb = CFG.url && CFG.key && window.supabase
  ? window.supabase.createClient(CFG.url, CFG.key, { auth: { storageKey: "eyeon-admin-auth", storage: window.sessionStorage, persistSession: true, detectSessionInUrl: false } })
  : null;
const $ = (s) => document.querySelector(s);
const view = $("#view");
let MENU = "ai", TAB = "status";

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

async function token() {
  if (!sb) return "";
  const { data } = await sb.auth.getSession();
  return data.session?.access_token || "";
}
async function api(path, body) {
  const t = await token();
  const r = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401) showLogin();
    const d = data.detail;
    throw new Error(typeof d === "string" ? d : Array.isArray(d) ? d.map((x) => x.msg).join(", ") : `오류 ${r.status}`);
  }
  return data;
}

// 로그인
function showLogin(text = "") {
  $("#login").hidden = false; $("#app").hidden = true; $("#menu").hidden = true; $("#out").hidden = true;
  $("#login-msg").textContent = text;
}
async function enter() {
  try {
    await api("api/status");
  } catch (e) {
    showLogin(e.message);
    return;
  }
  const { data } = sb ? await sb.auth.getUser() : { data: {} };
  $("#who").textContent = data?.user?.email || (CFG.loginOff ? "내 컴퓨터 (로그인 끔)" : "");
  $("#login").hidden = true; $("#app").hidden = false; $("#menu").hidden = false; $("#out").hidden = !sb || CFG.loginOff;
  go(MENU, TAB);
}
$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sb) { $("#login-msg").textContent = "관리자 앱에 SUPABASE_URL·SUPABASE_PUBLISHABLE_KEY가 없습니다."; return; }
  const f = new FormData(e.target);
  const { error } = await sb.auth.signInWithPassword({ email: f.get("email"), password: f.get("password") });
  if (error) { $("#login-msg").textContent = "로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요."; return; }
  enter();
});
$("#out").addEventListener("click", async () => { await sb?.auth.signOut(); showLogin(); });

// 메뉴
document.querySelectorAll("#menu button").forEach((b) => b.addEventListener("click", () => {
  const first = document.querySelector(`.sub[data-for="${b.dataset.menu}"] button`).dataset.tab;
  go(b.dataset.menu, first);
}));
document.querySelectorAll(".sub button").forEach((b) => b.addEventListener("click", () => go(b.closest(".sub").dataset.for, b.dataset.tab)));
async function go(menu, tab, arg) {
  MENU = menu; TAB = tab;
  document.querySelectorAll("#menu button").forEach((b) => b.classList.toggle("on", b.dataset.menu === menu));
  document.querySelectorAll(".sub").forEach((s) => { s.hidden = s.dataset.for !== menu; });
  document.querySelectorAll(".sub button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  say("");
  view.replaceChildren(el("p", { class: "hint" }, "불러오는 중..."));
  try {
    view.replaceChildren(await SCREENS[tab](arg));
  } catch (e) {
    view.replaceChildren();
    say(e.message);
  }
}

// 화면
const SCREENS = {
  async status() {
    const s = await api("api/status");
    const keys = Object.entries(s.keys).map(([k, v]) => el("div", {}, yes(v), " ", k));
    const models = Object.entries(s.answered_models);
    return el("div", {},
      el("div", { class: "grid" },
        card("AI 서버", el("div", { class: "stat" }, s.server.up ? "켜짐" : "응답 없음"), el("p", { class: "hint" }, s.server.url),
          el("div", {}, "글 AI ", yes(s.server.text)), el("div", {}, "이미지 AI ", yes(s.server.image))),
        card("관리자 앱 키 (이름만)", ...keys),
        card("마지막 성공 호출", el("div", { class: "stat" }, time(s.last_ok)), el("p", { class: "hint" }, `기록은 ${s.keep_days}일 둡니다`)),
      ),
      card("최근 하루 실제로 답한 모델",
        el("p", { class: "hint" }, "설정한 모델과 다르면, 큰 모델이 느리거나 막혀 작은 모델로 넘어간 것입니다."),
        table([{ label: "지시문", key: 0 }, { label: "모델", key: 1, mono: true }], models)),
    );
  },

  async calls(arg = {}) {
    const f = { route: "", status: "", prompt: "", model: "", days: "1", ...arg };
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    const { rows } = await api(`api/calls?${q}`);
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
    const u = await api("api/usage");
    const max = Math.max(1, ...u.days.map((d) => d.calls));
    return el("div", {},
      el("div", { class: "grid" },
        card(`오늘 (${u.today}) 모두`, el("div", { class: "stat" }, `${num(u.all_today)} / ${num(u.all_limit)}`),
          el("div", { class: `bar ${u.all_today >= u.all_limit * 0.8 ? "near" : ""}` }, el("i", { style: `width:${Math.min(100, (u.all_today / u.all_limit) * 100)}%` }))),
        card("오늘 쓴 사람", el("div", { class: "stat" }, num(u.users_today)), el("p", { class: "hint" }, `한 사람 하루 ${u.per_user_limit}번까지`)),
      ),
      card("날짜별 사용", el("div", { class: "cols" }, u.days.map((d) => el("div", { style: `height:${(d.calls / max) * 100}%`, title: `${d.day}: ${d.calls}` }, el("span", {}, d.day.slice(5)))))),
      card("오늘 많이 쓴 사람 (한도 80% 넘으면 빨강)", table([
        { label: "사용자", key: "user", mono: true }, { label: "횟수", key: "calls", num: true },
        { label: "", get: (r) => el("div", { class: `bar ${r.near ? "near" : ""}` }, el("i", { style: `width:${Math.min(100, (r.calls / u.per_user_limit) * 100)}%` })) },
      ], u.top)),
    );
  },

  async quality() {
    const q = await api("api/quality?days=7");
    return card("지시문별 품질과 비용 (지난 7일)",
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
    const { tables } = await api("api/data/tables");
    const list = card("표", el("p", { class: "hint" }, "표를 누르면 최근 50줄을 봅니다. 문의 연락처는 가립니다. 고치기는 여기서 하지 않습니다."),
      table([{ label: "표", key: "name", mono: true }, { label: "줄 수", get: (r) => (r.rows == null ? r.error : num(r.rows)), num: true }],
        tables, (r) => go("data", "tables", r.name)));
    if (!name) return list;
    const t = await api(`api/data/table/${encodeURIComponent(name)}`);
    const cols = [...new Set(t.rows.flatMap((r) => Object.keys(r)))].map((k) => ({
      label: k, mono: true, get: (r) => (r[k] != null && typeof r[k] === "object" ? JSON.stringify(r[k]) : r[k]),
    }));
    return el("div", {}, list, card(`${name} (최근 ${t.rows.length}줄)`, table(cols, t.rows)));
  },

  async cleanup() {
    const jobs = [["uploads", "지우지 못하고 남은 업로드 파일 (1시간 넘음)"], ["ai_calls", "오래된 AI 호출 기록"], ["test_usage", "시험 계정의 오늘 사용 횟수 되돌리기"]];
    return card("정리 작업",
      el("p", { class: "hint" }, "먼저 \"몇 개인지 보기\"를 누르고, 숫자를 확인한 뒤 지웁니다. 지우기 전에 작업 기록에 남습니다. 지운 것은 되돌릴 수 없습니다."),
      ...jobs.map(([job, label]) => {
        const out = el("span", { class: "hint" });
        const run = el("button", { class: "danger", disabled: true });
        let count = null;
        run.textContent = "지우기";
        run.addEventListener("click", async () => {
          if (!confirm(`${label}: ${count}개를 지웁니다. 되돌릴 수 없습니다.`)) return;
          try { const r = await api("api/data/cleanup/run", { job, expected: count }); say(`${label}: ${r.done}개를 지웠습니다.`, true); run.disabled = true; }
          catch (e) { say(e.message); }
        });
        const look = el("button", { class: "ghost", onclick: async () => {
          try { const r = await api("api/data/cleanup/preview", { job }); count = r.count; out.textContent = `${num(r.count)}개`; run.disabled = !r.count; run.textContent = `${num(r.count)}개 지우기`; }
          catch (e) { say(e.message); }
        } }, "몇 개인지 보기");
        return el("div", { class: "row" }, el("b", {}, label), look, out, run);
      }));
  },

  async seed() {
    const s = await api("api/data/seed");
    const brands = el("input", { type: "number", min: 0, max: 3, value: 1, size: 3 });
    const shops = el("input", { type: "number", min: 0, max: 5, value: 3, size: 3 });
    return el("div", {},
      card("시험 데이터 넣기",
        el("p", { class: "hint" }, `지어낸 브랜드·안경원 계정을 만듭니다. 메일 주소는 @${s.domain}으로 끝나고, 안경원 정보도 함께 넣습니다.`),
        el("div", { class: "row" }, "브랜드", brands, "안경원", shops,
          el("button", { onclick: async () => {
            try { const r = await api("api/data/seed", { brands: +brands.value, shops: +shops.value });
              say(`${r.made.length}개 계정을 만들었습니다.${r.password_set ? "" : " 비밀번호는 임의로 만들어 보여 주지 않습니다 (TEST_ACCOUNT_PASSWORD 없음)."}`, true); go("data", "seed"); }
            catch (e) { say(e.message); }
          } }, "만들기"))),
      card(`시험 계정 (${s.accounts.length}개)`,
        el("div", { class: "row" }, el("button", { class: "danger", disabled: !s.accounts.length, onclick: async () => {
          if (!confirm(`@${s.domain} 계정 ${s.accounts.length}개와 그 계정의 안경원·제안·문의·사용 횟수를 모두 지웁니다.`)) return;
          try { const r = await api("api/data/seed/clear", { expected: s.accounts.length }); say(`${r.done}개 계정을 지웠습니다.`, true); go("data", "seed"); }
          catch (e) { say(e.message); }
        } }, "시험 데이터 모두 지우기")),
        table([{ label: "메일", key: "email", mono: true }, { label: "역할", key: "role" }, { label: "이름", key: "name" }, { label: "만든 때", get: (r) => time(r.created_at) }], s.accounts)),
    );
  },

  async actions() {
    const { rows } = await api("api/data/actions");
    return card("작업 기록 (덧붙이기만 함)", table([
      { label: "시각", get: (r) => time(r.at) }, { label: "누가", key: "admin_email" }, { label: "작업", key: "action", mono: true },
      { label: "대상", key: "target" }, { label: "내용", get: (r) => JSON.stringify(r.detail), mono: true },
    ], rows));
  },

  async run() {
    const kind = el("select", {}, el("option", { value: "e2e" }, "e2e (브라우저로 화면 흐름)"), el("option", { value: "harness" }, "AI 하네스 (정해 둔 입력으로 AI 답 채점)"));
    const target = el("input", { size: 50, value: "https://4sight-eyewear.vercel.app", placeholder: "https://...vercel.app" });
    const note = el("input", { size: 30, placeholder: "메모 (예: 지시문 copy 고친 뒤)" });
    return card("테스트 실행",
      el("p", { class: "hint" }, "GitHub Actions에서 돌립니다. 끝나면 실행 목록에 결과가 들어옵니다 (몇 분 걸림). 미리보기 주소는 PR 댓글에 있습니다."),
      el("div", { class: "row" }, kind, target, note, el("button", { onclick: async () => {
        try { const r = await api("api/tests/run", { kind: kind.value, target: target.value, note: note.value }); say(`실행을 요청했습니다 (${r.id.slice(0, 8)}).`, true); go("tests", "runs"); }
        catch (e) { say(e.message); }
      } }, "실행")));
  },

  async runs(id) {
    if (id) {
      const d = await api(`api/tests/runs/${id}`);
      return el("div", {},
        el("div", { class: "row" }, el("button", { class: "ghost", onclick: () => go("tests", "runs") }, "목록으로"),
          d.run.actions_url ? el("a", { href: d.run.actions_url, target: "_blank", rel: "noopener noreferrer" }, "GitHub Actions 실행 (스크린샷·로그)") : null),
        card(`${d.run.kind} · ${d.run.target}`, el("div", {}, pill(d.run.status), ` 통과 ${d.run.passed} · 실패 ${d.run.failed} · ${time(d.run.started_at)} ~ ${time(d.run.finished_at)}`),
          d.run.note ? el("p", { class: "hint" }, d.run.note) : null),
        card("항목", table([
          { label: "이름", key: "name" }, { label: "결과", get: (r) => pill(r.status) }, { label: "ms", get: (r) => num(r.ms), num: true },
          { label: "점수", get: (r) => (r.score == null ? "-" : Number(r.score).toFixed(2)), num: true }, { label: "이유", key: "message" },
        ], d.cases)));
    }
    const { rows } = await api("api/tests/runs");
    return card("실행 목록", el("p", { class: "hint" }, "줄을 누르면 항목별 결과를 봅니다."), table([
      { label: "시작", get: (r) => time(r.started_at) }, { label: "종류", key: "kind" }, { label: "주소", key: "target" },
      { label: "결과", get: (r) => pill(r.status) }, { label: "통과", key: "passed", num: true }, { label: "실패", key: "failed", num: true },
      { label: "Actions", get: (r) => (r.actions ? r.actions.status : "-") }, { label: "누가", key: "requested_email" }, { label: "메모", key: "note" },
    ], rows, (r) => go("tests", "runs", r.id)));
  },

  async compare(arg) {
    const { rows } = await api("api/tests/runs?kind=harness");
    const done = rows.filter((r) => ["passed", "failed"].includes(r.status));
    const opt = (sel) => done.map((r) => el("option", { value: r.id, selected: r.id === sel }, `${time(r.started_at)} ${r.note || ""}`));
    const a = el("select", {}, opt(arg?.a || done[1]?.id)), b = el("select", {}, opt(arg?.b || done[0]?.id));
    const head = card("하네스 비교 (지시문을 고치기 전·후)", el("div", { class: "row" }, "전", a, "후", b,
      el("button", { onclick: () => go("tests", "compare", { a: a.value, b: b.value }) }, "비교")));
    if (!arg?.a || !arg?.b) return head;
    const c = await api(`api/tests/compare?a=${encodeURIComponent(arg.a)}&b=${encodeURIComponent(arg.b)}`);
    return el("div", {}, head, card("항목별", table([
      { label: "항목", key: "name" }, { label: "전", get: (r) => pill(r.a) }, { label: "후", get: (r) => pill(r.b) },
      { label: "전 점수", get: (r) => (r.a_score == null ? "-" : Number(r.a_score).toFixed(2)), num: true },
      { label: "후 점수", get: (r) => (r.b_score == null ? "-" : Number(r.b_score).toFixed(2)), num: true },
      { label: "차이", get: (r) => (r.diff == null ? "-" : (r.diff > 0 ? "+" : "") + r.diff.toFixed(2)), num: true },
    ], c.rows)));
  },
};

// 시작
if (CFG.loginOff) enter();
else if (!sb) showLogin("관리자 앱에 SUPABASE_URL·SUPABASE_PUBLISHABLE_KEY가 없습니다.");
else sb.auth.getSession().then(({ data }) => (data.session ? enter() : showLogin()));
