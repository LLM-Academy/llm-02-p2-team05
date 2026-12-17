// 안경원 그룹 화면 (보내기 › 안경원 그룹). 시안: design_options/ux_flow/variants.html ?v=e
// AI가 브랜드마다 안경원을 묶고 이름을 짓습니다 (월 1회 묶기 + 주 1회 점검, docs/agent/20261216_shop_grouping_ops_v1.md).
// 로그인한 브랜드는 서버 /ai/group/{list,check,compare,apply,discard,regroup,settings}의 실제 그룹을 읽고 저장합니다 (apps/server/src/api/brand_group.py).
// GP_DEMO는 예시 보기(demo)에서만 씁니다. 로그인 전·그룹 0개·서버 오류는 빈 화면 대신 안내를 보입니다.
// 화면 3장: ① 그룹 고르기 · ② 그룹 변경 확인 · ③ 보낸 기록 (보낼 당시 그룹 이름)
const GP_PIC = (k) => `assets/products/dalion/${k}.png`;
const GP_DEMO = {
  cycle: "매월 1일", fresh: 5, moved: 1, joined: 6, sentN: 21, monthN: 8, shopsN: 18,
  groups: [
    { k: "g1", name: "경량 티타늄 선호 매장", who: "40~50대", feat: "14g 안팎 가벼운 테 선호", first: "DL-02 티타늄 라운드", ex: "밝은눈 안경원 외 11곳", n: 12, fresh: 3, big: "dl02_front", add: 3, out: 1 },
    { k: "g2", name: "디자인 셀렉트숍", who: "20~30대", feat: "뿔테·개성 있는 디자인 위주", first: "DL-03 스퀘어 뿔테", ex: "온안경 외 8곳", n: 9, fresh: 0, big: "dl03_front", rename: "디자인·사진 중심 셀렉트숍" },
    { k: "g3", name: "소량 주문 신규 매장", who: "전 연령", feat: "처음 거래, 샘플부터 시작", first: "DL-04 메탈 라운드", ex: "소소안경 외 6곳", n: 7, fresh: 2, big: "dl04_front", add: 2 },
    { k: "g4", name: "착용감 중시 매장", who: "50대 이상", feat: "코받침·무게 등 편안함 중시", first: "DL-05 경량 오벌", ex: "편한눈 외 5곳", n: 6, fresh: 0, big: "dl05_front", add: 1 },
  ],
  sent: [
    ["dl02_front", "밝은눈 안경원", "12월 12일", "경량 티타늄 선호 매장", ""],
    ["dl02_front", "시원안경 동성로점", "12월 12일", "경량 티타늄 선호 매장", "착용감 중시 매장"],
    ["dl03_front", "온안경", "12월 9일", "디자인 셀렉트숍", ""],
    ["dl04_front", "소소안경", "12월 9일", "소량 주문 신규 매장", ""],
    ["dl05_front", "편한눈", "12월 2일", "착용감 중시 매장", ""],
  ],
};
const gp = { at: new URLSearchParams(location.search).get("gv") || "g", pick: new Set(["g1"]), tip: null, cyc: false };
const GP_CYCLES = ["매월 1일", "매주 월요일", "직접 할 때만"]; // 기본은 매월 (설계 문서 2절 [정함])

const gpStat = (label, value, act) => `<div class="gp-st${act?.hot ? " hot" : ""}"><div><small>${label}</small><strong>${value}</strong></div>${act ? `<button type="button" class="${act.hot ? "sub" : "link"}" data-gp="${act.go}"${act.go === "cycle" ? ` aria-expanded="${gp.cyc}"` : ""}>${act.text}</button>` : ""}${act?.go === "cycle" && gp.cyc ? `<ul class="gp-cyc">${GP_CYCLES.map((c) => `<li><button type="button" data-gp="cyc" data-v="${c}" aria-pressed="${c === GP_DEMO.cycle}">${c}</button></li>`).join("")}</ul>` : ""}</div>`;
const gpNote = () => "";

function gpCard(g) {
  const on = gp.pick.has(g.k), open = gp.tip === g.k;
  const tip = open ? `<span class="gp-tip" role="tooltip"><dl><dt>주 고객</dt><dd>${esc(g.who)}</dd><dt>특징</dt><dd>${esc(g.feat)}</dd><dt>추천 제품</dt><dd>${esc(g.first)}</dd><dt>안경원</dt><dd>${esc(g.ex)}</dd></dl></span>` : "";
  return `<li class="gp-card${on ? " on" : ""}"><button type="button" class="gp-hit" data-gp="pick" data-v="${g.k}" aria-pressed="${on}" aria-label="${esc(g.name)} ${on ? "선택 해제" : "선택"}"></button>
    <span class="gp-pic"><img src="${GP_PIC(g.big)}" alt="" loading="lazy"><span class="gp-ck" aria-hidden="true"></span>${g.fresh ? `<span class="gp-new">신규 ${g.fresh}</span>` : ""}</span>
    <span class="gp-info"><span class="gp-nm">${esc(g.name)}<button type="button" class="gp-i${open ? " open" : ""}" data-gp="tip" data-v="${g.k}" aria-expanded="${open}" aria-label="${esc(g.name)} 설명">i</button>${tip}</span><span class="gp-n">${g.n}<small>곳</small></span></span></li>`;
}
function gpPick() {
  const d = GP_DEMO, sel = d.groups.filter((g) => gp.pick.has(g.k)), shops = sel.reduce((a, g) => a + g.n, 0);
  return `<div class="head"><h1>안경원 그룹·매칭</h1></div>${gpNote()}
    <div class="gp-stats">${gpStat("업데이트 주기", d.cycle, { go: "cycle", text: "변경" })}${gpStat("이번 주 새 안경원", `${d.fresh}곳 추가`)}${d.moved ? gpStat("그룹 변경 안내", `${d.moved}곳 이동 예정`, { go: "c", text: "확인하기", hot: true }) : gpStat("그룹 변경 안내", "변경 사항 없음")}</div>
    <div class="gp-hd"><h2>브랜드 맞춤 안경원 그룹</h2><p>성향이 비슷한 안경원끼리 모았습니다.</p></div>
    <ul class="gp-grid">${d.groups.map(gpCard).join("")}</ul>
    <div class="kd-bar"><p><b>${sel.length}개 그룹</b> · 안경원 <b>${shops}곳</b> 선택</p></div>${matchNextBox(sel.length)}`;
}
function gpChange() {
  const d = GP_DEMO;
  const card = (g) => `<li class="gp-card sm"><span class="gp-pic"><img src="${GP_PIC(g.big)}" alt="" loading="lazy"></span><span class="gp-info"><span class="gp-nm">${esc(g.name)}</span>${g.rename ? `<span class="gp-was">이름 변경 · ${esc(g.rename)}</span>` : ""}
    <span class="gp-chg">${g.add ? `<span class="in">+${g.add} 추가</span>` : ""}${g.out ? `<span class="out">−${g.out} 이동</span>` : ""}${!g.add && !g.out ? `<span class="same">구성 그대로</span>` : ""}</span></span></li>`;
  return `<div class="head"><h1>안경원 그룹·매칭</h1></div>${gpNote()}
    <div class="gp-stats">${gpStat("이동하는 안경원", `${d.moved}곳`)}${gpStat("새로 들어오는 안경원", `${d.joined}곳`)}${gpStat("보낸 기록", `${d.sentN}건 그대로 유지`)}</div>
    <div class="gp-hd"><h2>그룹 변경 안내</h2><p>적용하기 전까지는 지금 그룹이 그대로 유지됩니다.</p></div>
    <ul class="gp-grid">${d.groups.map(card).join("")}</ul>
    <div class="kd-bar"><p>적용하면 다음 메일부터 새 그룹으로 보냅니다.</p><p class="acts"><button type="button" class="sub" data-gp="g">나중에</button><button type="button" class="main" data-gp="apply">변경 적용</button></p></div>`;
}
function gpSent() {
  const d = GP_DEMO;
  const row = ([pic, shop, day, g, now]) => `<li><img src="${GP_PIC(pic)}" alt="" loading="lazy"><b>${esc(shop)}</b><span class="gp-day">${day}</span><span>${esc(g)}${now ? `<small>현재 ${esc(now)}</small>` : ""}</span></li>`;
  return `<div class="head"><h1>안경원 그룹·매칭</h1></div>${gpNote()}
    <div class="gp-stats">${gpStat("보낸 제안", `${d.sentN}건`)}${gpStat("이번 달", `${d.monthN}건`)}${gpStat("받은 안경원", `${d.shopsN}곳`)}</div>
    <div class="gp-hd"><h2>보낸 기록</h2></div>
    <ul class="gp-tbl"><li class="hd"><span>제품</span><span>안경원</span><span>보낸 날</span><span>그룹</span></li>${d.sent.map(row).join("")}</ul>`;
}
// 그룹을 만드는 것도, 그 그룹에 맞는 안경원을 찾는 것도 같은 일이라 한 화면의 탭으로 둡니다 (AI 안경원 매칭 match.js 포함)
const gmTabs = (at) => `<nav class="gp-tabs" aria-label="안경원 그룹과 매칭">${[["g", "그룹"], ["c", "그룹 변경"]].map(([k, t]) => `<button type="button" data-gm="${k}"${k === at ? ' aria-current="page"' : ""}>${t}</button>`).join("")}</nav>`;
function groupsHTML() {
  if (!demo) return gsHTML();
  const tabs = [["g", "그룹"], ["c", "그룹 변경"]];
  const at = tabs.some(([k]) => k === gp.at) ? gp.at : "g";
  // 제목은 맨 위(다른 화면과 같은 자리), 세부 탭은 제목 아래에 둡니다
  const view = { g: gpPick, c: gpChange }[at](), cut = view.indexOf("</h1></div>") + "</h1></div>".length;
  return `<div class="wide gp">${view.slice(0, cut)}${gmTabs(at)}${view.slice(cut)}</div>`;
}

document.addEventListener("click", (e) => {
  const t = e.target.closest?.("[data-gm]");
  if (t && (view === "groups" || view === "match")) { // 한 화면의 탭: 그룹·그룹 변경·보낸 기록은 groups, 안경원 매칭은 match
    if (t.dataset.gm === "m") return look("match");
    gp.at = t.dataset.gm; return view === "groups" ? (render(), $("#full").scrollTo?.(0, 0)) : look("groups");
  }
  if (view !== "groups") return;
  const b = e.target.closest?.("[data-gp]");
  if (!b) { if ((gp.tip || gp.cyc) && !e.target.closest?.(".gp-tip")) { gp.tip = null; gp.cyc = false; render(); } return; }
  const k = b.dataset.gp, v = b.dataset.v;
  if (!demo) return gsClick(k, v);
  if (k !== "cycle" && k !== "cyc") gp.cyc = false;
  if (k === "tip") { gp.tip = gp.tip === v ? null : v; return render(); }
  gp.tip = null;
  if (k === "pick") { gp.pick.has(v) ? gp.pick.delete(v) : gp.pick.add(v); return render(); }
  if (["g", "c"].includes(k)) { gp.at = k; render(); return $("#full").scrollTo?.(0, 0); }
  if (k === "apply") { GP_DEMO.moved = 0; gp.at = "g"; return render(); }
  if (k === "next") return look("cata"); // 예시 보기: 선택한 그룹으로 카탈로그 제작 화면을 엽니다
  if (k === "cycle") { gp.cyc = !gp.cyc; return render(); }
  if (k === "cyc") { GP_DEMO.cycle = v; gp.cyc = false; return render(); }
});

/* ---- 실제 그룹 (로그인한 브랜드) ---- */
const GS_CYC = { monthly: "매월 1일", weekly: "매주 월요일", manual: "직접 할 때만" };
const GS = { pick: new Set(), uid: null, st: "idle", err: "", groups: [], setId: null, suggested: null, check: null, cmp: null, cadence: "monthly", busy: "", msg: "", sent: null, sentErr: "" };
const gsOk = () => !!sb && !!USER && role() === "maker";
const gsPost = (path, body = {}) => callAI("group/" + path, body);
const gsPic = (g) => { const p = DB.items.find((x) => mlId(x) === g.lead_product_id); return p ? photoOf(p) : ""; };

async function gsLoad(force) {
  if (!gsOk() || GS.st === "load" || (!force && GS.uid === USER.id && GS.st !== "idle")) return;
  GS.uid = USER.id; GS.st = "load"; GS.err = "";
  try {
    const out = await gsPost("list");
    GS.groups = out.groups || []; GS.setId = out.set_id || null; GS.suggested = out.suggested || null;
    GS.pick = new Set([...(GS.pick || [])].filter((id) => GS.groups.some((g) => g.id === id)));
    if (!GS.pick.size && GS.groups[0]) GS.pick.add(GS.groups[0].id);
    GS.st = "ok";
    try { GS.check = await gsPost("check"); GS.cadence = GS.check.cadence || GS.cadence; GS.suggested = GS.check.suggested || GS.suggested; } catch { GS.check = null; } // 점검 숫자만 못 읽어도 그룹은 보입니다
    GS.cmp = null;
    if (GS.suggested?.id) { try { GS.cmp = await gsPost("compare", { set_id: GS.suggested.id }); } catch { GS.cmp = null; } }
  } catch (e) { GS.st = "err"; GS.err = e.message || "그룹을 불러오지 못했습니다."; }
  if (view === "groups") render();
}
async function gsSentLoad() {
  if (GS.sent !== null || !gsOk()) return;
  GS.sent = [];
  try {
    const { data, error } = await sb.from("proposal_group_marks").select("proposal_id,group_label_then,created_at").order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    GS.sent = data || [];
  } catch (e) { GS.sentErr = ["PGRST205", "42P01"].includes(e.code) ? "보낸 기록 표가 아직 없습니다." : "보낸 기록을 불러오지 못했습니다."; }
  if (view === "groups") render();
}
async function gsRun(label, fn) {
  if (GS.busy) return;
  GS.busy = label; GS.msg = ""; GS.err = ""; render();
  try { await fn(); } catch (e) { GS.err = e.message || "처리하지 못했습니다. 다시 해 주세요."; }
  GS.busy = ""; render();
}
const gsHead = () => `<div class="head"><h1>안경원 그룹·매칭</h1></div>`;
function gsShell(inner, at) { // 탭은 제목 아래
  return `<div class="wide gp">${gsHead()}${gmTabs(at)}${GS.busy ? `<p class="gp-note" role="status">${esc(GS.busy)}…</p>` : ""}${GS.msg ? `<p class="gp-note" role="status">${esc(GS.msg)}</p>` : ""}${GS.err && GS.st === "ok" ? `<p class="bf-err" role="alert">${esc(GS.err)}</p>` : ""}${inner}</div>`;
}
const gsEmpty = (title, text, btn) => `<div class="gp-empty" role="status"><h2>${title}</h2><p>${text}</p>${btn || ""}</div>`;
function gsHTML() {
  const at = ["g", "c"].includes(gp.at) ? gp.at : "g";
  if (!gsOk()) return gsShell(gsEmpty("로그인이 필요합니다", "브랜드 계정으로 로그인하면 내 브랜드의 안경원 그룹을 볼 수 있어요. 지금 보이는 것은 없습니다.", `<p class="acts"><button type="button" class="main" data-gp="login">로그인하기</button></p>`), at);
  if (GS.uid !== USER.id || GS.st === "idle") { queueMicrotask(() => gsLoad(true)); return gsShell(`<p class="gp-note" role="status">그룹을 불러오는 중입니다.</p>`, at); }
  if (GS.st === "load") return gsShell(`<p class="gp-note" role="status">그룹을 불러오는 중입니다.</p>`, at);
  if (GS.st === "err") return gsShell(gsEmpty("그룹을 불러오지 못했습니다", esc(GS.err) + " AI 서버가 켜져 있는지 확인한 뒤 다시 불러와 주세요.", `<p class="acts"><button type="button" class="main" data-gp="reload">다시 불러오기</button></p>`), at);
  return gsShell({ g: gsPick, c: gsChange }[at](), at);
}
function gsStat(label, value, act) { // 기존 gpStat과 같은 모양, 주기 목록만 실제 값
  return `<div class="gp-st${act?.hot ? " hot" : ""}"><div><small>${label}</small><strong>${value}</strong></div>${act ? `<button type="button" class="${act.hot ? "sub" : "link"}" data-gp="${act.go}"${act.go === "cycle" ? ` aria-expanded="${gp.cyc}"` : ""}${GS.busy ? " disabled" : ""}>${act.text}</button>` : ""}${act?.go === "cycle" && gp.cyc ? `<ul class="gp-cyc">${Object.entries(GS_CYC).map(([k, c]) => `<li><button type="button" data-gp="cyc" data-v="${k}" aria-pressed="${k === GS.cadence}">${c}</button></li>`).join("")}</ul>` : ""}</div>`;
}
const gsMoved = () => GS.cmp?.stats?.moved || 0;
// 라인업에 올라가 있는 제품 수 (보이는 것과 고친 내용을 아직 안 올린 것). 모르면 -1
const gsLineupN = () => (typeof mallState === "function" ? DB.items.filter((p) => ["live", "edit"].includes(mallState(p))).length : -1);
function gsPick() {
  const sel = GS.groups.filter((g) => GS.pick.has(g.id)), shops = sel.reduce((a, g) => a + g.members, 0), fresh = GS.check?.added ?? GS.groups.reduce((a, g) => a + (g.new_count || 0), 0);
  const stats = `<div class="gp-stats">${gsStat("업데이트 주기", GS_CYC[GS.cadence] || GS_CYC.monthly, { go: "cycle", text: "변경" })}${gsStat("이번 주 새 안경원", `${fresh}곳 추가`)}${GS.cmp && GS.suggested ? gsStat("그룹 변경 안내", `${gsMoved()}곳 이동 예정`, { go: "c", text: "확인하기", hot: true }) : gsStat("그룹 변경 안내", "변경 사항 없음")}</div>`;
  if (!GS.groups.length) {
    const wait = GS.check?.waiting || 0;
    if (gsLineupN() === 0) // 그룹은 EYEON 라인업에 올린 제품으로 묶습니다. 작업실에만 있는 제품은 포함되지 않아서 먼저 올리도록 안내합니다
      return stats + gsEmpty("라인업에 올린 제품이 아직 없습니다", "안경원 그룹은 EYEON 라인업에 올린 제품을 기준으로 묶습니다. 작업실에 제품이 있어도 올리기 전에는 포함되지 않아요. 먼저 제품을 라인업에 올려 주세요.",
        `<p class="acts"><button type="button" class="main" data-gp="lineup">라인업에 제품 올리기</button></p>`);
    return stats + gsEmpty("승인한 안경원 그룹이 아직 없습니다", wait ? `새 안경원 ${wait}곳이 기다리고 있어요. 안경원 그룹을 먼저 묶고 적용해 주세요.` : "안경원 그룹을 먼저 묶고 적용해 주세요. 묶으려면 라인업에 올린 제품과 EYEON 라인업 안경원이 필요합니다.",
      `<p class="acts"><button type="button" class="main" data-gp="regroup"${GS.busy ? " disabled" : ""}>AI로 그룹 묶기</button></p>`);
  }
  const card = (g) => {
    const on = GS.pick.has(g.id), open = gp.tip === g.id, pic = gsPic(g);
    const tip = open ? `<span class="gp-tip" role="tooltip"><dl><dt>특징</dt><dd>${esc(g.trait || "-")}</dd><dt>추천 제품</dt><dd>${esc(g.lead_name || "-")}</dd><dt>안경원</dt><dd>${g.members}곳</dd></dl></span>` : "";
    return `<li class="gp-card${on ? " on" : ""}"><button type="button" class="gp-hit" data-gp="pick" data-v="${esc(g.id)}" aria-pressed="${on}" aria-label="${esc(g.label)} ${on ? "선택 해제" : "선택"}"></button>
      <span class="gp-pic">${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : ""}<span class="gp-ck" aria-hidden="true"></span>${g.new_count ? `<span class="gp-new">신규 ${g.new_count}</span>` : ""}</span>
      <span class="gp-info"><span class="gp-nm">${esc(g.label)}<button type="button" class="gp-i${open ? " open" : ""}" data-gp="tip" data-v="${esc(g.id)}" aria-expanded="${open}" aria-label="${esc(g.label)} 설명">i</button>${tip}</span><span class="gp-n">${g.members}<small>곳</small></span></span></li>`;
  };
  return `${stats}<div class="gp-hd"><h2>브랜드 맞춤 안경원 그룹</h2><p>성향이 비슷한 안경원끼리 모았습니다.</p></div>
    <ul class="gp-grid">${GS.groups.map(card).join("")}</ul>
    <div class="kd-bar"><p><b>${sel.length}개 그룹</b> · 안경원 <b>${shops}곳</b> 선택</p><p class="acts"><button type="button" class="sub" data-gp="regroup"${GS.busy ? " disabled" : ""}>다시 묶기</button><button type="button" class="main" data-gp="next"${sel.length ? "" : " disabled"}>선택한 그룹으로 진행</button></p></div>`;
}
function gsChange() {
  const c = GS.cmp;
  if (!c || !GS.suggested) return gsEmpty("변경 사항 없음", "지금 그룹이 그대로 유지됩니다. 새 안경원이 많아졌다면 다시 묶어 볼 수 있어요.", `<p class="acts"><button type="button" class="sub" data-gp="g">그룹으로 돌아가기</button><button type="button" class="main" data-gp="regroup"${GS.busy ? " disabled" : ""}>AI로 다시 묶기</button></p>`);
  const rows = (c.view?.groups || []).filter((r) => r.kind === "normal"), joined = rows.reduce((a, r) => a + r.joined.length, 0), st = c.stats || {};
  const card = (r) => `<li class="gp-card sm"><span class="gp-info"><span class="gp-nm">${esc(r.label)}</span>${r.old_label && r.old_label !== r.label ? `<span class="gp-was">이름 변경 · ${esc(r.old_label)}</span>` : ""}${!r.old_label ? `<span class="gp-was">새 그룹</span>` : ""}
    <span class="gp-chg">${r.joined.length ? `<span class="in">+${r.joined.length} 추가</span>` : ""}${r.left.length ? `<span class="out">−${r.left.length} 이동</span>` : ""}${!r.joined.length && !r.left.length ? `<span class="same">구성 그대로</span>` : ""}</span></span></li>`;
  const gone = (c.view?.dissolved || []).length ? `<p class="gp-note">없어지는 그룹: ${c.view.dissolved.map((d) => `${esc(d.label)}(${d.count}곳)`).join(", ")}</p>` : "";
  return `<div class="gp-stats">${gsStat("이동하는 안경원", `${st.moved ?? 0}곳`)}${gsStat("새로 들어오는 안경원", `${joined}곳`)}${gsStat("그룹 변경 방식", c.made_by === "ai" ? "AI 제안" : "기본 규칙")}</div>
    <div class="gp-hd"><h2>그룹 변경 안내</h2><p>적용하기 전까지는 지금 그룹이 그대로 유지됩니다.${c.big ? " 옮겨지는 안경원이 많은 큰 변화입니다." : ""}</p></div>${gone}
    <ul class="gp-grid">${rows.map(card).join("")}</ul>
    <div class="kd-bar"><p>적용하면 다음 메일부터 새 그룹으로 보냅니다.</p><p class="acts"><button type="button" class="sub" data-gp="discard"${GS.busy ? " disabled" : ""}>이번 제안 버리기</button><button type="button" class="sub" data-gp="g">나중에</button><button type="button" class="main" data-gp="apply"${GS.busy ? " disabled" : ""}>변경 적용</button></p></div>`;
}
function gsSent() {
  queueMicrotask(gsSentLoad);
  if (GS.sent === null) return `<p class="gp-note" role="status">보낸 기록을 불러오는 중입니다.</p>`;
  if (GS.sentErr) return gsEmpty("보낸 기록을 볼 수 없습니다", esc(GS.sentErr), `<p class="acts"><button type="button" class="sub" data-gp="sentreload">다시 불러오기</button></p>`);
  const byId = new Map((MK.sent || []).map((x) => [x.id, x])), shopOf = (id) => MK.shops.find((s) => s.id === id)?.name || "안경원";
  const rows = GS.sent.map((m) => ({ m, x: byId.get(m.proposal_id) })).filter((r) => r.x);
  if (!rows.length) return gsEmpty("아직 보낸 기록이 없습니다", "그룹으로 보내면 보낸 당시의 그룹 이름과 함께 여기에 남습니다.");
  const day = (t) => (t ? new Date(t).toLocaleDateString("ko-KR", { month: "long", day: "numeric" }) : "-");
  const month = new Date().getMonth(), shops = new Set(rows.map((r) => r.x.shop_id)).size;
  const row = ({ m, x }) => `<li><span>${esc(x.item || "-")}</span><b>${esc(shopOf(x.shop_id))}</b><span class="gp-day">${day(x.sent_at || m.created_at)}</span><span>${esc(m.group_label_then || "-")}</span></li>`;
  return `<div class="gp-stats">${gsStat("보낸 제안", `${rows.length}건`)}${gsStat("이번 달", `${rows.filter((r) => new Date(r.x.sent_at || r.m.created_at).getMonth() === month).length}건`)}${gsStat("받은 안경원", `${shops}곳`)}</div>
    <div class="gp-hd"><h2>보낸 기록</h2></div><ul class="gp-tbl"><li class="hd"><span>제품</span><span>안경원</span><span>보낸 날</span><span>그룹</span></li>${rows.map(row).join("")}</ul>`;
}
function gsClick(k, v) {
  if (k !== "cycle" && k !== "cyc") gp.cyc = false;
  if (k === "tip") { gp.tip = gp.tip === v ? null : v; return render(); }
  gp.tip = null;
  if (k === "login") { sMode = "login"; return look("home"); }
  if (k === "reload") { GS.st = "idle"; return render(); }
  if (k === "lineup") return look("mall");
  if (k === "sentreload") { GS.sent = null; GS.sentErr = ""; return render(); }
  if (k === "pick") { GS.pick.has(v) ? GS.pick.delete(v) : GS.pick.add(v); return render(); }
  if (["g", "c"].includes(k)) { gp.at = k; render(); return $("#full").scrollTo?.(0, 0); }
  if (k === "cycle") { gp.cyc = !gp.cyc; return render(); }
  if (k === "cyc") { gp.cyc = false; return gsRun("주기를 저장하는 중", async () => { const out = await gsPost("settings", { cadence: v }); GS.cadence = out.cadence || v; GS.msg = `업데이트 주기를 ‘${GS_CYC[GS.cadence]}’(으)로 바꿨습니다.`; }); }
  if (k === "regroup") return gsRun("AI가 안경원을 다시 묶는 중 (30초쯤 걸립니다)", async () => { GS.cmp = await gsPost("regroup"); GS.suggested = { id: GS.cmp.set_id, version: GS.cmp.version }; gp.at = "c"; });
  if (k === "apply") {
    const big = !!GS.cmp?.big;
    if (big && !confirm("옮겨지는 안경원이 많은 큰 변화입니다. 그래도 적용할까요?")) return;
    return gsRun("변경을 적용하는 중", async () => { await gsPost("apply", { set_id: GS.cmp.set_id, confirm_big: big }); GS.msg = "변경을 적용했습니다. 다음 메일부터 새 그룹으로 보냅니다."; gp.at = "g"; GS.cmp = null; GS.suggested = null; GS.st = "idle"; GS.uid = null; });
  }
  if (k === "discard") return gsRun("제안을 버리는 중", async () => { await gsPost("discard", { set_id: GS.cmp.set_id }); GS.msg = "이번 제안을 버렸습니다. 지금 그룹은 그대로입니다."; gp.at = "g"; GS.cmp = null; GS.suggested = null; });
  if (k === "next") {
    const sel = GS.groups.filter((g) => GS.pick.has(g.id));
    if (!sel.length) return;
    if (typeof PGRP !== "undefined") { PGRP.gid = sel[0].id; PGRP.doc = PGRP.drafts = null; } // 카탈로그 화면의 "그룹으로 보내기"가 고른 그룹으로 시작
    if (!DB.send || DB.send.sent || !DB.send.goods.length) DB.send = sfNew([], 1, ""); // 새 보내기를 시작할 때만 새로 만들고, 준비하던 것은 이어서
    DB.send.groups = sel.map((g) => ({ id: g.id, name: g.label, shop_ids: g.shop_ids || [] })); DB.send.group_set = GS.setId; DB.send.auto = false; save();
    look("send"); // 고른 그룹을 보내기 흐름에 넘김
  }
}
