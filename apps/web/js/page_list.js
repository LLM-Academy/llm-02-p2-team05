// 상세페이지 목록: 만든 장을 그림, 제품 이름, 판매처와 함께 보여 줍니다. 판매처로 거르고, 정렬하고, 세 가지 모양으로 봅니다.
const PG = { sort: "new", kind: "", view: "grid", open: false, item: -1, ks: new Set() }; // item, ks: 새로 만들 제품과 판매처
const PG_SORT = { new: ["최근 만든 순", (x, y) => y.day - x.day], name: ["제품 이름순", (x, y) => x.name.localeCompare(y.name, "ko")], kind: ["판매처순", (x, y) => x.n - y.n], wait: ["승인 전 먼저", (x, y) => x.ok - y.ok || y.day - x.day] };
const PG_ICON = { detail: "M4 6h3v3H4zM10 7.5h10M4 15h3v3H4zM10 16.5h10", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", album: "M4 4h16v12H4zM4 20h16" };
const PG_VIEW = [["detail", "자세히"], ["grid", "그리드"], ["album", "앨범"]];
const pgAll = () => goodsList().flatMap(([p, i]) => kvMade(p).map((k) => ({ p, i, k, id: `${i}:${k}`, name: nameOf(p), shop: kvName(k), n: KINDS.findIndex(([x]) => x === k), ok: kvOk(p, k), day: (p.kind === k ? p.day : p.vers[k].day) || 0 })));
const pgSheet = (x) => `<div class="mn-sheet" inert aria-hidden="true"><div>${withVer(x.p, x.k, () => viewHTML("page"))}</div></div>`;
const pgState = (x) => `<span class="state${x.ok ? "" : " info"}">${x.ok ? "승인함" : "승인 전"}</span>`;

function pgNewHTML() {
  if (!PG.open) return "";
  const list = goodsList().filter(([p]) => confirmed(p)), p = DB.items[PG.item], n = PG.ks.size;
  const made = KINDS.filter(([k]) => p && kvHas(p, k)), rest = KINDS.filter((x) => !made.includes(x)); // 이미 만든 판매처는 단추에서 빼고 아래 한 줄로
  const pics = list.map(([x, i]) => `<button type="button" class="pg-pick" data-pg="item" data-v="${i}" aria-pressed="${PG.item === i}"><span class="mn-pic">${withProduct(x, () => productImage(""))}</span>${esc(nameOf(x))}</button>`).join("");
  return `<section class="pg-new" aria-label="새로 만들기"><div><h2>제품${MUST_HTML}${list.length < goodsList().length ? " <small>정보를 확인한 제품만 나옵니다</small>" : ""}</h2><div class="pg-picks">${pics}<button type="button" class="pg-pick pg-plus" data-do="new"><span class="mn-pic">+</span>새 제품</button></div></div>
    <div><h2>판매처${MUST_HTML} <small>여러 곳을 골라도 됩니다</small></h2>${rest.length ? `<div class="bf-chips">${rest.map(([k, t]) => `<button type="button" data-pg="ks" data-v="${k}" aria-pressed="${PG.ks.has(k)}">${t}</button>`).join("")}</div>` : `<p class="pg-all">이 제품은 모든 판매처용을 만들었습니다.</p>`}
      ${made.length ? `<p class="pg-made"><b>이미 만든 곳</b>${made.map(([, t]) => `<span>${t}</span>`).join("")}</p>` : ""}</div>
    <button type="button" class="main" data-pg="go"${p && n ? "" : " disabled"}>${!p ? "제품을 골라 주세요" : n ? `상세페이지 ${n}장 만들기` : "판매처를 골라 주세요"}</button></section>`;
}
function pgToolsHTML(all) {
  const n = (k) => all.filter((x) => x.k === k).length;
  return `<div class="pg-tools"><div class="bf-chips" role="group" aria-label="판매처">${[["", "전체"], ...KINDS].filter(([k]) => !k || n(k)).map(([k, t]) => `<button type="button" data-pg="kind" data-v="${k}" aria-pressed="${PG.kind === k}">${t} ${k ? n(k) : all.length}</button>`).join("")}</div>
    <div class="pg-right"><label>정렬 <select data-pg-sort>${Object.entries(PG_SORT).map(([k, [t]]) => `<option value="${k}"${PG.sort === k ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      <div class="pg-seg" role="group" aria-label="보기">${PG_VIEW.map(([v, t]) => `<button type="button" data-pg="view" data-v="${v}" aria-pressed="${PG.view === v}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PG_ICON[v]}"/></svg>${t}</button>`).join("")}</div></div></div>`;
}
// 카드 어디를 눌러도 고치는 화면으로
const pgCard = (x) => `<li class="pg-card">${pgSheet(x)}<div class="pg-cap"><button type="button" class="pg-open" data-kv="${x.id}">${esc(x.name)}</button><span>${x.shop}</span>${pgState(x)}</div></li>`;
const pgRow = (x) => `<li>${pgSheet(x)}<button type="button" class="pg-open" data-kv="${x.id}">${esc(x.name)}</button><span>${x.shop}</span><span>${x.day ? dayText(x.day) : ""}</span><span>${pgState(x)}</span>${x.ok ? `<button type="button" class="sub" data-kv-send="${x.i}" aria-label="${esc(x.name)} 보내기">보내기</button>` : `<button type="button" class="main" data-kv="${x.id}" aria-label="${esc(x.name)} ${x.shop}용 승인하기">승인하기</button>`}</li>`;
// 메뉴에서 열면 바로 만들기. 만든 상세페이지는 내 작업실에서 봅니다 (pgAll, pgCard는 screens.js의 내 작업실이 씀)
function pagesHTML() {
  if (!goodsList().length) return goodsEmpty("상세페이지");
  if (!DB.items[PG.item] || !confirmed(DB.items[PG.item])) PG.item = -1;
  PG.open = true;
  const n = pgAll().length;
  return `<div class="wide mn pg"><div class="head"><h1>상세페이지 만들기</h1>${n ? `<button type="button" class="sub" data-look="list" data-wv="made" data-tab="pages">만든 상세페이지 ${n}장 보기</button>` : ""}</div><p class="tip">제품과 판매처를 고르면 판매처마다 한 장씩 만듭니다.</p>${pgNewHTML()}</div>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-pg]");
  if (!b) return;
  const { pg, v } = b.dataset;
  if (pg === "go") {
    const p = DB.items[PG.item], ks = KINDS.map(([k]) => k).filter((k) => PG.ks.has(k) && !kvHas(p, k));
    if (!ks.length) return;
    DB.at = PG.item; S = p;
    Object.assign(PG, { open: false, item: -1, ks: new Set() }); return kvMake(p, ks);
  }
  const top = $("#full").scrollTop;
  if (pg === "new") PG.open = !PG.open;
  else if (pg === "item") { PG.item = Number(v); const b = bestKind(DB.items[PG.item]); PG.ks = new Set(kvHas(DB.items[PG.item], b) ? [] : [b]); }
  else if (pg === "ks") PG.ks.has(v) ? PG.ks.delete(v) : PG.ks.add(v);
  else PG[pg] = v;
  render(); $("#full").scrollTop = top;
  document.querySelector(`[data-pg="${pg}"]${v === undefined ? "" : `[data-v="${v}"]`}`)?.focus({ preventScroll: true });
});
document.addEventListener("change", (e) => { if (e.target.matches?.("[data-pg-sort]")) { PG.sort = e.target.value; render(); document.querySelector("[data-pg-sort]").focus(); } });
