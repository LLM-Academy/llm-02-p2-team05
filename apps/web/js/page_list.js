// 상세페이지 목록: 만든 장을 그림, 제품 이름, 판매처와 함께 보여 줍니다. 판매처로 거르고, 정렬하고, 세 가지 모양으로 봅니다.
const PG = { sort: "new", kind: "", view: "grid", open: false, item: -1, ks: new Set(), next: "" }; // item, ks: 새로 만들 제품과 판매처
const PG_SORT = { new: ["최근 만든 순", (x, y) => y.day - x.day], name: ["제품 이름순", (x, y) => x.name.localeCompare(y.name, "ko")], kind: ["판매처순", (x, y) => x.n - y.n], wait: ["승인 전 먼저", (x, y) => x.ok - y.ok || y.day - x.day] };
const PG_ICON = { detail: "M4 6h3v3H4zM10 7.5h10M4 15h3v3H4zM10 16.5h10", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", album: "M4 4h16v12H4zM4 20h16" };
const PG_VIEW = [["detail", "자세히"], ["grid", "그리드"], ["album", "앨범"]];
const pgAll = () => goodsList().flatMap(([p, i]) => kvMade(p).map((k) => ({ p, i, k, id: `${i}:${k}`, name: nameOf(p), shop: kvName(k), n: KINDS.findIndex(([x]) => x === k), ok: kvOk(p, k), day: (p.kind === k ? p.day : p.vers[k].day) || 0 })));
const pgSheet = (x) => `<div class="mn-sheet" inert aria-hidden="true"><div>${withVer(x.p, x.k, () => viewHTML("page"))}</div></div>`;
const pgState = (x) => `<span class="state${x.ok ? "" : " info"}">${x.ok ? "승인함" : "승인 전"}</span>`;

function pgNewHTML() {
  if (!PG.open) return "";
  const list = goodsList().filter(([p]) => confirmed(p)), p = DB.items[PG.item];
  const made = p && kvHas(p, ONLY_KIND);
  const pics = list.map(([x, i]) => `<button type="button" class="pg-pick" data-pg="item" data-v="${i}" aria-pressed="${PG.item === i}"><span class="mn-pic">${withProduct(x, () => productImage(""))}</span>${esc(nameOf(x))}</button>`).join("");
  return `<section class="pg-new" aria-label="새로 만들기"><div><h2>제품${MUST_HTML}${list.length < goodsList().length ? " <small>정보를 확인한 제품만 나옵니다</small>" : ""}</h2><div class="pg-picks">${pics}<button type="button" class="pg-pick pg-plus" data-do="new"><span class="mn-pic">+</span>새 제품</button></div></div>
    <button type="button" class="main" data-pg="go"${p && !made ? "" : " disabled"}>${!p ? "제품을 골라 주세요" : made ? "이미 만든 제품입니다" : "상세페이지 만들기"}</button><button type="button" class="sub" data-pg="both"${p ? "" : " disabled"} title="상세페이지를 만들고 이어서 카탈로그를 이 제품으로 만듭니다">상세페이지와 카탈로그 함께 만들기</button></section>`;
}
function pgToolsHTML(all) {
  const n = (k) => all.filter((x) => x.k === k).length;
  return `<div class="pg-tools"><div class="pg-right"><label>정렬 <select data-pg-sort>${Object.entries(PG_SORT).map(([k, [t]]) => `<option value="${k}"${PG.sort === k ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      <div class="pg-seg" role="group" aria-label="보기">${PG_VIEW.map(([v, t]) => `<button type="button" data-pg="view" data-v="${v}" aria-pressed="${PG.view === v}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PG_ICON[v]}"/></svg>${t}</button>`).join("")}</div></div></div>`;
}
// 카드 어디를 눌러도 고치는 화면으로
const pgCard = (x) => `<li class="pg-card">${pgSheet(x)}<div class="pg-cap"><button type="button" class="pg-open" data-kv="${x.id}">${esc(x.name)}</button><span>${x.shop}</span>${pgState(x)}</div></li>`;
const pgRow = (x) => `<li>${pgSheet(x)}<button type="button" class="pg-open" data-kv="${x.id}">${esc(x.name)}</button><span>${x.shop}</span><span>${x.day ? dayText(x.day) : ""}</span><span>${pgState(x)}</span>${x.ok ? `<button type="button" class="sub" data-kv-send="${x.i}" aria-label="${esc(x.name)} 보내기">보내기</button>` : `<button type="button" class="main" data-kv="${x.id}" aria-label="${esc(x.name)} ${x.shop}용 승인하기">승인하기</button>`}</li>`;
// 제작 화면 세 곳(상세페이지, 카탈로그, 착용샷)을 한 묶음으로 보이는 탭. 한 제품으로 둘 다 만드는 일이 많아서 서로 바로 오가게 합니다
// "함께 만들기"를 눌렀으면 상세페이지를 만든 뒤 카탈로그가 남았다고 알립니다 (카탈로그는 그 제품 하나만 골라 둠)
const pgNextP = () => (PG.next ? DB.items.find((x) => mlId(x) === PG.next) : null);
function pgNextHTML() {
  const p = pgNextP();
  return p ? `<p class="tip pg-next" role="status"><b>${esc(nameOf(p))}</b>의 카탈로그를 이어서 만들 차례입니다. <button type="button" class="main" data-look="cata">카탈로그 만들기</button><button type="button" class="link" data-pg="skipnext">나중에</button></p>` : "";
}
const mkTabs = (at) => `<nav class="gp-tabs mk-tabs" aria-label="만들 것 고르기">${[["pages", "상세페이지"], ["cata", "카탈로그"], ["wear", "착용샷"]].map(([k, t]) => `<button type="button" data-look="${k}"${k === at ? ' aria-current="page"' : ""}>${t}${k === "cata" && pgNextP() && at !== "cata" ? " <small>· 이어서</small>" : ""}</button>`).join("")}</nav>`;
// 메뉴에서 열면 바로 만들기. 만든 상세페이지는 내 작업실에서 봅니다 (pgAll, pgCard는 screens.js의 내 작업실이 씀)
function pagesHTML() {
  if (!goodsList().length) return goodsEmpty("상세페이지");
  if (!DB.items[PG.item] || !confirmed(DB.items[PG.item])) PG.item = -1;
  PG.open = true;
  const n = pgAll().length;
  return `<div class="wide mn pg"><div class="head"><h1>상세페이지 만들기</h1>${n ? `<button type="button" class="sub" data-look="list" data-wv="made" data-tab="pages">만든 상세페이지 ${n}장 보기</button>` : ""}</div>${mkTabs("pages")}${pgNextHTML()}<p class="tip">제품을 고르면 상세페이지를 만듭니다.</p>${pgNewHTML()}</div>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-pg]");
  if (!b) return;
  const { pg, v } = b.dataset;
  if (pg === "skipnext") { PG.next = ""; return render(); }
  if (pg === "both") {
    const p = DB.items[PG.item];
    if (!p) return;
    PG.next = mlId(p); catNow().items = [mlId(p)]; // 카탈로그에는 이 제품 하나만 들어 있게 함 (카탈로그 화면에서 더할 수 있음)
    if (kvHas(p, ONLY_KIND)) { Object.assign(PG, { open: false, item: -1 }); return look("cata"); } // 상세페이지를 이미 만들었으면 바로 카탈로그로
    DB.at = PG.item; S = p;
    Object.assign(PG, { open: false, item: -1, ks: new Set() }); return kvMake(p, [ONLY_KIND]);
  }
  if (pg === "go") {
    const p = DB.items[PG.item], ks = p && !kvHas(p, ONLY_KIND) ? [ONLY_KIND] : [];
    if (!ks.length) return;
    DB.at = PG.item; S = p;
    Object.assign(PG, { open: false, item: -1, ks: new Set() }); return kvMake(p, ks);
  }
  const top = $("#full").scrollTop;
  if (pg === "new") PG.open = !PG.open;
  else if (pg === "item") { PG.item = Number(v); }
  else if (pg === "ks") PG.ks.has(v) ? PG.ks.delete(v) : PG.ks.add(v);
  else PG[pg] = v;
  render(); $("#full").scrollTop = top;
  document.querySelector(`[data-pg="${pg}"]${v === undefined ? "" : `[data-v="${v}"]`}`)?.focus({ preventScroll: true });
});
document.addEventListener("change", (e) => { if (e.target.matches?.("[data-pg-sort]")) { PG.sort = e.target.value; render(); document.querySelector("[data-pg-sort]").focus(); } });
// 카탈로그로 넘어가면 "이어서" 안내는 거둡니다
document.addEventListener("click", (e) => { if (PG.next && e.target.closest?.('[data-look="cata"]')) PG.next = ""; }, true);
