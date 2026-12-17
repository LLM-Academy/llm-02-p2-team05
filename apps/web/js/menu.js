// 왼쪽 메뉴와 거기서 여는 화면: 내 제품(추가·지우기·고치기). 상세페이지는 page_list.js, 카탈로그는 catalog.js, 보내기는 send_flow.js
// 메뉴에는 기능 이름만 둡니다. 묶음(안경원에 제안하기 등)은 누르면 펼쳐지고, 지금 화면이 든 묶음은 늘 펼쳐 둡니다.
// [키, 이름, 묶음 안 메뉴]
// 내 작업실: 대시보드, 안경원 소통(받은 문의·보낸 제작물), 제품, 제작물, 브랜드 정보(마지막). ["-", 이름]은 묶음 안의 작은 소제목
const MENU_MAIN = [
  ["work", "내 작업실", [["list", "대시보드"], ["-", "안경원 소통"], ["talk-asks", "받은 문의"], ["talk-sent", "보낸 제작물"]]],
  ["goodsg", "내 브랜드", [["brand", "브랜드 정보"], ["new", "제품 정보"]]],
  ["match", "AI 매칭", [["groups", "그룹"], ["match", "안경원 매칭"]]],
  ["make", "홍보물 만들기", [["cata", "카탈로그"], ["pages", "상세페이지"], ["wear", "착용샷"]]],
  ["send", "홍보하기"],
  ["lineup", "라인업 등록", [["mallbrand", "브랜드관"], ["mall", "제품"]]],
];
const MENU_EXTRA = []; // 내 제품·브랜드 정보·제작물은 내 작업실 홈에서 엽니다
const MENU_IC = {
  new: "M12 5v14M5 12h14", goodsg: "M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10",
  make: "M12 6v14M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2", ship: "M4 12l16-8-5 16-4-6zM11 14l9-10",
  list: "M4 11l8-7 8 7v9h-6v-6h-4v6H4z", brand: "M4 4h8l8 8-8 8-8-8zM8 8h.01", goods: "M9.500 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20.500 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9.500 13.500q2.500-2 5 0M3.500 13.500L6 7M20.500 13.500L18 7",
  pages: "M4 4h16v16H4zM4 14l5-4 4 3 3-2 4 3M15 8h.01", cata: "M12 6v14M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2", wear: "M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 .01 0",
  match: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.500 18.500h5", send: "M4 12l16-8-5 16-4-6zM11 14l9-10", sent: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3", login: "M8 11V8a4 4 0 0 1 8 0v3M5 11h14v9H5zM12 15v2",
  mallbrand: "M5 20V5h14v15M5 20h14M9 9h6M9 13h6M9 17h3", biz: "M5 20V4h9v16M14 9h5v11M3 20h18M8 8h3M8 12h3M8 16h3", mall: "M4 9l2-5h12l2 5M4 9v11h16V9M4 9h16M9 20v-6h6v6", asks: "M4 5h16v12H11l-4 3v-3H4z", logout: "M14 4H5v16h9M10 12h10M17 8.500l3.500 3.500-3.500 3.500",
  propose: "M4 12l16-8-5 16-4-6zM11 14l9-10", groups: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15.5c.6-.3 1.300-.5 2-.5 3 0 6 2 6 5", upload: "M4 9l2-5h12l2 5M4 9v11h16V9M4 9h16M12 17v-6M9.500 13.500L12 11l2.500 2.500",
  "talk-asks": "M4 5h16v12H11l-4 3v-3H4z", "talk-sent": "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3", made: "M4 4h16v16H4zM4 14l5-4 4 3 3-2 4 3M15 8h.01",
  set: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.400-2.300.9a7 7 0 0 0-2.100-1.200L14 3h-4l-.5 2.600a7 7 0 0 0-2.100 1.200l-2.300-.9-2 3.400 2 1.500a7 7 0 0 0 0 2.400l-2 1.500 2 3.400 2.300-.9a7 7 0 0 0 2.100 1.200L10 21h4l.5-2.600a7 7 0 0 0 2.100-1.200l2.300.9 2-3.400-2-1.500q.1-.6.1-1.200z",
};
const menuIcon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MENU_IC[k]}"/></svg>`;
let menuLogin = false; // "로그인 방법"으로 업체 정보를 연 상태
// 지금 화면이 어느 메뉴인지. 제품을 적는 단계는 "내 제품", 홍보물부터는 "상세페이지 만들기", 받은 문의·보낸 기록은 내 작업실 안
const menuAt = (screen) => {
  if (screen === "home") return ""; // 첫 화면에서는 아무 메뉴도 고르지 않은 상태
  if (screen === "list") { // 내 작업실 안에서 어느 쪽을 보는지
    const o = WS.open;
    return o === "made" ? "made" : o === "goods" ? "goods" : ["asks", "trade"].includes(o) ? "talk-asks" : o === "sent" ? "talk-sent" : o === "talk" ? (talkTab === "asks" ? "talk-asks" : "talk-sent") : "list";
  }
  return screen === "asks" ? "talk-asks" : screen === "sent" ? "talk-sent" : ["pages", "cata", "wear", "send", "mall", "mallbrand", "match", "groups"].includes(screen) ? screen : ["brand", "goods"].includes(screen) ? screen : screen === "biz" ? "list" : screen === "groups" ? "match" : ["form", "info"].includes(screen) ? "new" : "pages";
};
const menuGroupOf = (k) => MENU_MAIN.find(([, , kids]) => kids?.some(([c]) => c === k))?.[0];
// 묶음을 펼친 상태. 페이지가 바뀌면 모두 접힙니다 (저장하지 않음)
let menuOpen = {};
let menuShown = null;
function menuSetOpen(g, on) { menuOpen[g] = on; }
function menuHTML(screen, skip = []) {
  const at = menuAt(screen), here = (k) => (k === at ? ' aria-current="page"' : "");
  if (screen !== menuShown) { menuOpen = {}; menuShown = screen; } // 페이지를 옮기면 묶음을 모두 접음
  const badge = (k) => { const n = k === "talk-asks" && typeof newAsks === "function" ? newAsks() : 0; return n ? ` <b class="ws-badge" aria-label="새 문의 ${n}건">${n}</b>` : ""; };
  const leaf = ([k, name], sub) => (k === "-" ? `<p class="mg-sublabel">${name}</p>` : `<button type="button" data-mg="${k}" data-tip="${name}"${here(k)}${sub ? ' class="mg-sub"' : ""}>${menuIcon(k)}<span>${name}${badge(k)}</span></button>`);
  const node = ([k, name, kids]) => {
    if (skip.includes(k)) return "";
    if (!kids) return `<div class="mg-group"><button type="button" class="mg-lead" data-mg="${k}" data-tip="${name}"${here(k)}>${menuIcon(k)}<span>${name}</span></button></div>`; // 소분류 없는 대분류 (AI 매칭): 다른 대분류와 같은 글씨
    // 묶음 이름은 글만 두고, 안의 메뉴는 늘 펼쳐 보입니다 (접기·펼치기 없음)
    return `<div class="mg-group"><p class="mg-glabel">${name}</p><div class="mg-kids" id="mg-${k}">${kids.map((c) => leaf(c, true)).join("")}</div></div>`;
  };
  return `<div class="mg-main">${MENU_MAIN.map(node).join("")}</div>
    ${MENU_EXTRA.length ? `<div class="mg-extra">${MENU_EXTRA.map(node).join("")}</div>` : ""}`; // 내 작업실과 계정은 위쪽 줄 단추로 엶
}
// 묶음 열고 닫기
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-mgo]");
  if (!b) return;
  const g = b.dataset.mgo, on = !menuOpen[g];
  for (const k of Object.keys(menuOpen)) if (k !== g && menuOpen[k]) menuSetOpen(k, false); // 한 번에 한 묶음만 펼침
  menuSetOpen(g, on);
  document.querySelectorAll("[data-mgo]").forEach((x) => x.setAttribute("aria-expanded", String(!!menuOpen[x.dataset.mgo])));
  document.querySelectorAll(".mg-kids").forEach((box) => { box.hidden = !menuOpen[box.id.replace("mg-", "")]; });
});
function menuGo(k) {
  menuLogin = k === "login"; PF.ask = PF.back = null;
  if (k === "logout") return demo ? look("home") : logout();
  if (k === "send") return sfOpen();
  if (k === "new") return act("new"); // 제품 등록은 새 제품 파일 올리기부터
  if (k === "biz" || k === "login") { act("biz"); return menuLogin ? $("#full .links")?.scrollIntoView({ block: "center" }) : undefined; }
  if (k === "goods") mnItem = null; // 늘 목록부터
  if (k === "talk-asks" || k === "talk-sent") { talkTab = k === "talk-asks" ? "asks" : "sent"; WS.open = "talk"; return look("list"); } // 안경원 소통 (screens.js)
  if (k === "made") { WS.open = "made"; return look("list"); }
  if (k === "list") WS.open = "";
  if (k === "cata") { catHome = true; catNewOpen = false; } // 카탈로그는 만든 목록(그룹마다 한 권)부터
  look(k);
}

const nameOf = (p) => p.a.name || "이름 없는 제품";
const goodsList = () => DB.items.map((p, i) => [p, i]).filter(([p]) => started(p));
const goodsEmpty = (title) => `<div class="wide"><div class="head"><h1>${title}</h1></div><div class="empty"><h2>아직 등록한 제품이 없습니다</h2><p>안경 정면 사진 한 장이면 시작할 수 있습니다.</p><p class="acts"><button type="button" class="main" data-do="new">제품 추가</button></p></div></div>`;
const mnShow = { goods: "all" }; // 목록에서 골라 보는 상태
const mnTabs = (kind, tabs) => `<div class="bf-chips mn-tabs" role="group" aria-label="골라 보기">${tabs.map(([k, t, n]) => `<button type="button" data-mn="show" data-v="${kind}:${k}" aria-pressed="${mnShow[kind] === k}">${t} ${n}</button>`).join("")}</div>`;
const mnPick = (kind, list, test) => (mnShow[kind] === "all" ? list : list.filter(([p]) => test(p) === mnShow[kind]));
const mnNone = `<p class="mn-none">여기에 해당하는 제품이 없습니다.</p>`;

/* 내 제품: 추가하고, 고치고, 지우는 곳. 제품을 누르면 자세히 봅니다. */
let mnItem = null; // 자세히 보는 제품
const gdKeys = (p) => withProduct(p, () => ["photo", ...FORM.flatMap((g) => g[1])].filter(needed));
const gdLeft = (p) => gdKeys(p).filter((k) => p.a[k] === undefined);

/* 제품 목록에서 상세페이지 작성·카탈로그 보내기로 갈 때: 보낼 안경원 그룹을 먼저 봅니다.
   그룹이 아직 없으면 AI 안경원 매칭 화면으로 가서 맞는 안경원을 본 뒤 이어 가고,
   이미 정해져 있으면 어느 그룹인지 알려 주고 바꿀지 묻습니다 (바꾸면 매칭 화면으로). 새로 저장하는 값은 없습니다. */
const PF = { ask: null, back: null }; // ask: 그룹을 바꿀지 묻는 중 { i, to }, back: 매칭 화면에서 이어 갈 곳 { i, to }
const PF_TO = { page: "상세페이지 작성", cata: "카탈로그 보내기" }, PF_GO = { page: "상세페이지 작성으로 이어 가기", cata: "카탈로그 보내기로 이어 가기" };
const pfGroup = (p, to) => (to === "cata" ? DB.cat?.groupInfo : p.groupInfo) || null; // 상세페이지는 제품마다, 카탈로그는 한 권에 그룹 하나
function pfRun(i, to) { // 그룹을 정한 뒤(또는 그룹 없이) 실제로 그 화면으로
  PF.ask = PF.back = null;
  if (to === "cata") { DB.at = i; S = DB.items[i]; catOpen.add("goods"); return look("cata"); }
  return openItem(i, "type");
}
function pfMatch(i, to) { // 안경원 매칭 화면으로. 위에 안내 띠를 둡니다 (match.js의 matchHTML)
  PF.ask = null; PF.back = { i, to }; catBulkGroup = false;
  DB.at = i; S = DB.items[i]; matchAt = mlId(S);
  look("match");
}
function pfGo(i, to) {
  const g = pfGroup(DB.items[i], to);
  if (!g) return pfMatch(i, to);
  PF.ask = { i, to }; render();
  document.querySelector(".pf-ask .main")?.focus();
}
// 매칭 화면 위의 안내 띠
function pfBackHTML() {
  const b = PF.back;
  if (!b || !DB.items[b.i]) return "";
  const p = DB.items[b.i], g = pfGroup(p, b.to);
  return `<div class="pf-back" role="status"><p><b>${esc(nameOf(p))}</b>의 ${b.to === "cata" ? "카탈로그를 보내기" : "상세페이지를 쓰기"} 전에, 보낼 안경원 그룹을 정합니다.${g ? ` 지금은 <b>‘${esc(g.label)}’</b> 그룹입니다.` : ""} 아래에서 이 안경을 찾는 안경원을 본 뒤 이어 가세요. ${b.to === "cata" ? "카탈로그" : "상세페이지"} 화면 아래쪽 “보낼 안경원 그룹”에서 그룹을 고를 수 있습니다.</p>
    <p class="acts"><button type="button" class="main" data-pf="run">${PF_GO[b.to]}</button><button type="button" class="sub" data-pf="groups">안경원 그룹 보기</button><button type="button" class="link" data-pf="close">나중에</button></p></div>`;
}
function pfAskHTML(i) {
  const a = PF.ask;
  if (!a || a.i !== i) return "";
  const g = pfGroup(DB.items[i], a.to);
  return `<div class="pf-ask" role="group" aria-label="보낼 그룹 확인"><p>이 ${a.to === "cata" ? "카탈로그" : "상세페이지"}는 <b>‘${esc(g.label)}’</b> 그룹으로 정해져 있습니다. 그룹을 바꿀까요?</p>
    <p class="acts"><button type="button" class="main" data-pf="keep" data-v="${i}:${a.to}">그대로 ${PF_TO[a.to]}</button><button type="button" class="sub" data-pf="change" data-v="${i}:${a.to}">그룹 바꾸기</button><button type="button" class="link" data-pf="close">닫기</button></p></div>`;
}
// 카탈로그 일괄 등록 직후: 카탈로그의 보낼 그룹을 알립니다 (제품 목록의 상세페이지·카탈로그 단추와 같은 분기)
function pfCataHTML() {
  const g = DB.cat?.groupInfo, i = DB.at;
  return `<div class="pf-ask" role="group" aria-label="보낼 그룹 확인"><p>${g ? `이 카탈로그는 <b>‘${esc(g.label)}’</b> 그룹으로 정해져 있습니다. 그룹을 바꿀까요?` : "이 카탈로그를 보낼 안경원 그룹이 아직 정해지지 않았습니다. 맞는 안경원을 보고 정할 수 있습니다."}</p>
    <p class="acts"><button type="button" class="${g ? "sub" : "main"}" data-pf="change" data-v="${i}:cata">${g ? "그룹 바꾸기" : "안경원 매칭 보기"}</button><button type="button" class="link" data-pf="cata-ok">${g ? "그대로 두기" : "나중에"}</button></p></div>`;
}
const pfActs = (p, i) => confirmed(p)
  ? `<button type="button" class="main" data-pf="go" data-v="${i}:page">${kvMade(p).length ? "상세페이지 이어 쓰기" : "상세페이지 작성"}</button>`
  : `<button type="button" class="main" data-item="${i}" data-to="info">세부 정보 확인하기</button>`;

function goodsHTML() {
  const list = goodsList();
  if (!list.length) return goodsEmpty("내 제품");
  if (mnItem && DB.items.includes(mnItem)) return goodHTML(mnItem, DB.items.indexOf(mnItem));
  const test = (p) => (confirmed(p) ? "ok" : "left"), ok = list.filter(([p]) => confirmed(p)).length;
  const row = ([p, i]) => withProduct(p, () => {
    const keys = gdKeys(p), left = gdLeft(p), d = mallData(p), name = esc(p.a.name || "이름 없는 제품");
    const facts = [mlSaid(TYPES, p.a.type), p.a.material && d.short, d.weight && `${d.weight}g`, d.colorNames.length && `${d.colorNames.length}색`].filter(Boolean).join(" · ");
    return `<li><div class="mn-pic">${productImage("")}</div><div class="mn-what"><button type="button" data-mn="open" data-v="${i}">${name}</button><p>${esc(facts || "아직 적은 정보가 없습니다")}</p></div>
      <p class="mn-fill"><span class="state${confirmed() ? "" : " info"}">${confirmed() ? "정보 확인함" : "정보 확인 전"}</span><small>${left.length ? `빠진 정보: ${left.slice(0, 2).map((k) => Q[k].cap).join(", ")}${left.length > 2 ? ` 외 ${left.length - 2}개` : ""}` : `${keys.length}개 모두 채움`}</small></p>
      <p class="mn-acts"><button type="button" class="sub" data-mn="open" data-v="${i}" aria-label="${name} 자세히 보기">자세히 보기</button><button type="button" class="del" data-remove="${i}" aria-label="${name} 지우기">지우기</button></p>
      <div class="mn-go"><p class="acts">${pfActs(p, i)}</p>${pfAskHTML(i)}</div></li>`;
  });
  const rows = mnPick("goods", list, test);
  return `<div class="wide mn"><div class="head"><h1>내 제품 <small>${list.length}개</small></h1><button type="button" class="main" data-do="new">제품 추가</button></div>
    <p class="tip">여기에 등록한 제품으로 상세페이지, 카탈로그, 착용샷을 만듭니다.</p>
    ${mnTabs("goods", [["all", "전체", list.length], ["left", "정보 확인 전", list.length - ok], ["ok", "정보 확인함", ok]])}
    ${rows.length ? `<ul class="mn-rows">${rows.map(row).join("")}</ul>` : mnNone}</div>`;
}

// 제품 하나 자세히: 사진, 적은 정보, 이 제품으로 만든 것
function goodHTML(p, i) {
  return withProduct(p, () => {
    const name = esc(p.a.name || "이름 없는 제품"), left = gdLeft(p), vers = kvMade(p), at = catItems().indexOf(p), ml = mallState(p);
    const row = (k) => { const v = show(k); return `<li><span>${Q[k].cap}</span><b${v ? "" : ' class="none"'}>${esc(v || "아직 안 적음")}</b><button type="button" class="link" data-mn="fix" data-v="${k}" aria-label="${Q[k].cap} ${v ? "고치기" : "적기"}">${v ? "고치기" : "적기"}</button></li>`; };
    const made = (t, now, btn) => `<li><b>${t}</b><span>${now}</span>${btn}</li>`;
    return `<div class="wide mn gd"><button type="button" class="link gd-back" data-look="goods">← 내 제품</button>
      <div class="head"><h1>${name}</h1><span class="state${confirmed() ? "" : " info"}">${confirmed() ? "정보 확인함" : "정보 확인 전"}</span></div>
      <div class="gd-grid"><div class="gd-left"><div class="gd-pic">${productImage()}</div>
          ${p.extra.length ? `<ul class="gd-extra">${p.extra.map((x) => `<li><img src="${x.src}" alt=""><small>${esc(mlSaid(PHOTO_KINDS, x.kind) || "종류 안 고름")}</small></li>`).join("")}</ul>` : ""}
          <p class="cat-note">정면 사진 1장, 추가 사진 ${p.extra.length}장</p>
          <button type="button" class="sub" data-mn="fix" data-v="photo">사진 바꾸기·더 올리기</button>
          <p class="mn-acts"><button type="button" class="link" data-mn="copy" data-v="${i}">복사해서 새 제품 만들기</button><button type="button" class="del" data-remove="${i}">지우기</button></p></div>
        <div class="gd-info">${left.length ? `<p class="gd-miss"><b>빠진 정보 ${left.length}개</b> ${left.map((k) => Q[k].cap).join(", ")}</p>` : ""}
          ${!confirmed() ? `<p class="mn-acts"><button type="button" class="main" data-item="${i}" data-to="info">정보 확인하기</button></p>` : ""}
          ${FORM.map(([t, ks]) => `<section><h2>${t}</h2><ul class="gd-rows">${ks.filter(needed).map(row).join("")}</ul></section>`).join("")}
          ${confirmed() ? `<p class="cat-note">정보를 고치면 정보 확인과 홍보물 승인을 다시 받습니다.</p>` : ""}
          <section><h2>이 제품으로 만든 것</h2><ul class="gd-made">
            ${made("상세페이지", vers.length ? vers.map((k) => (kvOk(p, k) ? "승인함" : "승인 전")).join(", ") : confirmed() ? "아직 없음" : "정보를 확인하면 만들 수 있음", confirmed() ? `<button type="button" class="sub" data-look="pages">${vers.length ? "모두 보기" : "만들러 가기"}</button>` : "")}
            ${made("카탈로그", at >= 0 ? `${at + 1}번째 제품으로 들어 있음` : !confirmed() ? "정보를 확인하면 넣을 수 있음" : "빠져 있음", `<button type="button" class="sub" data-mn="cata">카탈로그 보기</button>`)}
            ${made("착용샷", p.extra.some((x) => x.kind === "wear") ? "착용 사진 있음" : "아직 없음", `<button type="button" class="sub" data-mn="wear" data-v="${i}">착용샷 만들기</button>`)}
            ${made("EYEON 라인업", MALL_STATE[ml], `<button type="button" class="sub" data-mn="mall" data-v="${i}">EYEON 라인업에서 보기</button>`)}
          </ul></section></div></div></div>`;
  });
}


document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-pf]");
  if (!b) return;
  const { pf, v } = b.dataset, [i, to] = (v || "").split(":");
  if (pf === "go") return pfGo(Number(i), to);
  if (pf === "keep") return pfRun(Number(i), to);
  if (pf === "change") return pfMatch(Number(i), to);
  if (pf === "run" && PF.back) return pfRun(PF.back.i, PF.back.to);
  if (pf === "groups") return look("groups");
  if (pf === "cata-ok") { catBulkGroup = false; return render(); }
  if (pf === "close") { const back = PF.back; PF.ask = PF.back = null; return back ? look("goods") : render(); }
});

function startMenu() {
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-mg]"); if (b) menuGo(b.dataset.mg); });
  // "내 제품"을 누르면 늘 목록부터
  document.addEventListener("click", (e) => { if (e.target.closest?.('[data-look="goods"]')) mnItem = null; }, true);
  $("#full").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mn]");
    if (!b) return;
    const { mn, v } = b.dataset, pick = (i) => { DB.at = i; S = DB.items[i]; };
    if (mn === "show") { const [kind, k] = v.split(":"); mnShow[kind] = k; render(); return document.querySelector(`[data-mn="show"][data-v="${v}"]`)?.focus(); }
    if (mn === "open") { pick(Number(v)); mnItem = S; return look("goods"); }
    if (mn === "cata") { catOpen.add("goods"); return look("cata"); }
    if (mn === "fix") {
      pick(DB.items.indexOf(mnItem));
      open(v);
      return;
    }
    if (mn === "copy") { // 사진과 승인은 빼고 적은 정보만 가져옵니다
      const a = structuredClone(DB.items[Number(v)].a);
      delete a.photo; a.name = `${a.name || "이름 없는 제품"} 복사본`;
      DB.items.push({ ...fresh(), a });
      pick(DB.items.length - 1); mnItem = S;
      return look("goods");
    }
    pick(Number(v));
    if (mn === "wear") { if (photoOf(S)) Object.assign(AI.wear, { item: DB.at, src: "", shots: [] }); return look("wear"); }
    if (mn === "mall") return look("mall");
  });
  startCatalog();
}
