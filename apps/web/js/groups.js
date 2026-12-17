// 안경원 그룹 화면 (보내기 › 안경원 그룹). 시안: design_options/ux_flow/variants.html ?v=e
// AI가 브랜드마다 안경원을 묶고 이름을 짓습니다 (월 1회 묶기 + 주 1회 점검, docs/agent/20261216_shop_grouping_ops_v1.md).
// 그룹 표(shop_groups)가 서버에 아직 없어서 지금은 예시 값으로만 보여 줍니다. 서버가 생기면 GP_DEMO 대신 읽어 온 값을 씁니다.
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
const gpNote = () => (demo ? "" : `<p class="gp-note">예시 그룹입니다. 내 브랜드의 실제 그룹은 준비 중입니다.</p>`);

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
    <div class="kd-bar"><p><b>${sel.length}개 그룹</b> · 안경원 <b>${shops}곳</b> 선택</p><p class="acts"><button type="button" class="main" data-gp="next"${sel.length ? "" : " disabled"}>선택한 그룹으로 진행</button></p></div>`;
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
const gmTabs = (at) => `<nav class="gp-tabs" aria-label="안경원 그룹과 매칭">${[["g", "그룹"], ["m", "안경원 매칭"], ["c", "그룹 변경"], ["h", "보낸 기록"]].map(([k, t]) => `<button type="button" data-gm="${k}"${k === at ? ' aria-current="page"' : ""}>${t}</button>`).join("")}</nav>`;
function groupsHTML() {
  const tabs = [["g", "그룹"], ["c", "그룹 변경"], ["h", "보낸 기록"]];
  const at = tabs.some(([k]) => k === gp.at) ? gp.at : "g";
  // 제목은 맨 위(다른 화면과 같은 자리), 세부 탭은 제목 아래에 둡니다
  const view = { g: gpPick, c: gpChange, h: gpSent }[at](), cut = view.indexOf("</h1></div>") + "</h1></div>".length;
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
  if (k !== "cycle" && k !== "cyc") gp.cyc = false;
  if (k === "tip") { gp.tip = gp.tip === v ? null : v; return render(); }
  gp.tip = null;
  if (k === "pick") { gp.pick.has(v) ? gp.pick.delete(v) : gp.pick.add(v); return render(); }
  if (["g", "c", "h"].includes(k)) { gp.at = k; render(); return $("#full").scrollTo?.(0, 0); }
  if (k === "apply") { GP_DEMO.moved = 0; gp.at = "g"; return render(); }
  if (k === "next") return sfOpen(); // 카탈로그·메일은 지금 보내기 순서로 이어집니다 (그룹별 보내기는 서버 그룹 표가 생긴 뒤)
  if (k === "cycle") { gp.cyc = !gp.cyc; return render(); }
  if (k === "cyc") { GP_DEMO.cycle = v; gp.cyc = false; return render(); } // 서버에 저장하는 것은 그룹 표가 생긴 뒤
});
