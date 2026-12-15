// 왼쪽 메뉴와 거기서 여는 화면: 내 제품(추가·지우기·고치기). 상세페이지는 page_list.js, 카탈로그는 catalog.js, 보내기는 send_flow.js
// 메뉴에는 기능 이름만 둡니다. 묶음(안경원에 제안하기 등)은 누르면 펼쳐지고, 지금 화면이 든 묶음은 늘 펼쳐 둡니다.
// [키, 이름, 묶음 안 메뉴]. 아직 화면이 없는 "AI 안경원 매칭"은 넣지 않았습니다(판매처 추천은 안경원에 보내기 안에 있음).
const MENU_MAIN = [
  ["goods", "내 제품"],
  ["propose", "안경원에 제안하기", [["cata", "카탈로그 만들기"], ["send", "안경원에 보내기"]]],
  ["upload", "도매몰에 올리기", [["pages", "상세페이지 만들기"], ["mall", "도매몰 등록"]]],
];
const MENU_EXTRA = [["wear", "착용샷 만들기"]]; // 추가 서비스
const MENU_IC = {
  list: "M4 11l8-7 8 7v9h-6v-6h-4v6H4z", brand: "M4 4h8l8 8-8 8-8-8zM8 8h.01", goods: "M9.500 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20.500 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9.500 13.500q2.500-2 5 0M3.500 13.500L6 7M20.500 13.500L18 7",
  pages: "M4 4h16v16H4zM4 14l5-4 4 3 3-2 4 3M15 8h.01", cata: "M12 6v14M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2", wear: "M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 .01 0",
  send: "M4 12l16-8-5 16-4-6zM11 14l9-10", sent: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3", login: "M8 11V8a4 4 0 0 1 8 0v3M5 11h14v9H5zM12 15v2",
  biz: "M5 20V4h9v16M14 9h5v11M3 20h18M8 8h3M8 12h3M8 16h3", mall: "M4 9l2-5h12l2 5M4 9v11h16V9M4 9h16M9 20v-6h6v6", asks: "M4 5h16v12H11l-4 3v-3H4z", logout: "M14 4H5v16h9M10 12h10M17 8.500l3.500 3.500-3.500 3.500",
  propose: "M4 12l16-8-5 16-4-6zM11 14l9-10", upload: "M4 9l2-5h12l2 5M4 9v11h16V9M4 9h16M12 17v-6M9.500 13.500L12 11l2.500 2.500",
  set: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.400-2.300.9a7 7 0 0 0-2.100-1.200L14 3h-4l-.5 2.600a7 7 0 0 0-2.100 1.200l-2.300-.9-2 3.400 2 1.500a7 7 0 0 0 0 2.400l-2 1.500 2 3.400 2.300-.9a7 7 0 0 0 2.100 1.200L10 21h4l.5-2.600a7 7 0 0 0 2.100-1.200l2.300.9 2-3.400-2-1.500q.1-.6.1-1.200z",
};
const menuIcon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MENU_IC[k]}"/></svg>`;
let menuLogin = false; // "로그인 방법"으로 업체 정보를 연 상태
// 지금 화면이 어느 메뉴인지. 제품을 적는 단계는 "내 제품", 홍보물부터는 "상세페이지 만들기", 받은 문의·보낸 기록은 내 작업실 안
const menuAt = (screen) => (["sent", "asks"].includes(screen) ? "list" : ["list", "brand", "goods", "pages", "cata", "wear", "send", "biz", "mall"].includes(screen) ? screen : !goal && ["form", "info"].includes(screen) ? "goods" : "pages");
const menuGroupOf = (k) => MENU_MAIN.find(([, , kids]) => kids?.some(([c]) => c === k))?.[0];
// 묶음을 펼쳤는지 이 브라우저에 기억합니다. 페이지를 옮겨도 그대로입니다
let menuOpen = {};
try { menuOpen = JSON.parse(localStorage.getItem("eyeon-menu-open") || "{}") || {}; } catch {}
function menuSetOpen(g, on) { menuOpen[g] = on; try { localStorage.setItem("eyeon-menu-open", JSON.stringify(menuOpen)); } catch {} }
function menuHTML(screen, skip = []) {
  const at = menuAt(screen), here = (k) => (k === at ? ' aria-current="page"' : "");
  const g = menuGroupOf(at);
  if (g && !menuOpen[g]) menuSetOpen(g, true); // 지금 화면이 든 묶음은 펼쳐 둠
  const leaf = ([k, name], sub) => `<button type="button" data-mg="${k}" data-tip="${name}"${here(k)}${sub ? ' class="mg-sub"' : ""}>${menuIcon(k)}<span>${name}</span></button>`;
  const node = ([k, name, kids]) => {
    if (skip.includes(k)) return "";
    if (!kids) return leaf([k, name]);
    const open = !!menuOpen[k], has = kids.some(([c]) => c === at);
    return `<div class="mg-group"><button type="button" class="mg-top${has ? " has-here" : ""}" data-mgo="${k}" data-tip="${name}" aria-expanded="${open}" aria-controls="mg-${k}">${menuIcon(k)}<span>${name}</span><i class="mg-caret" aria-hidden="true"></i></button>
      <div class="mg-kids" id="mg-${k}"${open ? "" : " hidden"}>${kids.map((c) => leaf(c, true)).join("")}</div></div>`;
  };
  return `<div class="mg-main">${MENU_MAIN.map(node).join("")}</div>
    <div class="mg-extra"><p class="mg-label">추가 서비스</p>${MENU_EXTRA.map(node).join("")}</div>`; // 내 작업실과 계정은 위쪽 줄 단추로 엶
}
// 묶음 열고 닫기
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-mgo]");
  if (!b) return;
  const g = b.dataset.mgo;
  menuSetOpen(g, !menuOpen[g]);
  b.setAttribute("aria-expanded", String(menuOpen[g]));
  document.querySelectorAll(`#mg-${g}`).forEach((box) => { box.hidden = !menuOpen[g]; });
  document.querySelectorAll(`[data-mgo="${g}"]`).forEach((x) => x.setAttribute("aria-expanded", String(menuOpen[g])));
});
function menuGo(k) {
  menuLogin = k === "login";
  if (k === "logout") return demo ? look("home") : logout();
  if (k === "send") return sfOpen();
  if (k === "biz" || k === "login") { act("biz"); return menuLogin ? $("#full .links")?.scrollIntoView({ block: "center" }) : undefined; }
  if (k === "goods") mnItem = null; // 늘 목록부터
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
      <p class="mn-acts"><button type="button" class="sub" data-mn="open" data-v="${i}" aria-label="${name} 자세히 보기">자세히 보기</button><button type="button" class="del" data-remove="${i}" aria-label="${name} 지우기">지우기</button></p></li>`;
  });
  const rows = mnPick("goods", list, test);
  return `<div class="wide mn"><div class="head"><h1>내 제품 <small>${list.length}개</small></h1><button type="button" class="main" data-do="new">제품 추가</button></div>
    <p class="tip">여기에 등록한 제품으로 상세페이지, 카탈로그, 착샷을 만듭니다.</p>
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
            ${made("상세페이지", vers.length ? vers.map((k) => `${kvName(k)}용 ${kvOk(p, k) ? "승인함" : "승인 전"}`).join(", ") : confirmed() ? "아직 없음" : "정보를 확인하면 만들 수 있음", confirmed() ? `<button type="button" class="sub" data-look="pages">${vers.length ? "모두 보기" : "만들러 가기"}</button>` : "")}
            ${made("카탈로그", at >= 0 ? `${at + 1}번째 제품으로 들어 있음` : !confirmed() ? "정보를 확인하면 넣을 수 있음" : "빠져 있음", `<button type="button" class="sub" data-mn="cata">카탈로그 보기</button>`)}
            ${made("착샷", p.extra.some((x) => x.kind === "wear") ? "착용 사진 있음" : "아직 없음", `<button type="button" class="sub" data-mn="wear" data-v="${i}">착샷 만들기</button>`)}
            ${made("안경원 도매몰", MALL_STATE[ml], `<button type="button" class="sub" data-mn="mall" data-v="${i}">도매몰에서 보기</button>`)}
          </ul></section></div></div></div>`;
  });
}

/* 업체 정보 안: 도매몰과 로그아웃 */
const bizMoreHTML = () => {
  const up = mlUp().length;
  return `<section class="links"><h2>안경원 도매몰</h2><p>안경원 사장님이 우리 안경을 보는 곳입니다.</p><ul><li><b>올린 안경</b><span>${up ? `${up}개` : "아직 없음"}</span><button type="button" data-look="mall">보고 고치기</button></li><li><b>받은 문의</b><span>${newAsks() ? `새 문의 ${newAsks()}개` : "새 문의 없음"}</span><button type="button" data-look="asks">문의 보기</button></li></ul></section>`;
};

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
