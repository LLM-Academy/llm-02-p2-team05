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
  const pics = list.map(([x, i]) => `<button type="button" class="pg-pick" data-pg="item" data-v="${i}" aria-pressed="${PG.item === i}"><span class="mn-pic">${withProduct(x, () => productImage(""))}</span>${esc(nameOf(x))}</button>`).join("");
  return `<section class="pg-new" aria-label="새로 만들기"><div><h2>제품${MUST_HTML}${list.length < goodsList().length ? " <small>정보를 확인한 제품만 나옵니다</small>" : ""}</h2><div class="pg-picks">${pics}<button type="button" class="pg-pick pg-plus" data-do="new"><span class="mn-pic">+</span>새 제품</button></div></div>
    <div><h2>판매처${MUST_HTML} <small>여러 곳을 골라도 됩니다</small></h2><div class="bf-chips">${KINDS.map(([k, t]) => { const has = p && kvHas(p, k); return `<button type="button" data-pg="ks" data-v="${k}" aria-pressed="${PG.ks.has(k)}"${has ? " disabled" : ""}>${t}${has ? " (만듦)" : ""}</button>`; }).join("")}</div></div>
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
function pagesHTML() {
  if (!goodsList().length) return goodsEmpty("상세페이지");
  const all = pgAll();
  if (PG.kind && !all.some((x) => x.k === PG.kind)) PG.kind = "";
  if (!DB.items[PG.item] || !confirmed(DB.items[PG.item])) PG.item = -1;
  const list = all.filter((x) => !PG.kind || x.k === PG.kind).sort(PG_SORT[PG.sort][1]);
  const body = !all.length ? `<div class="empty"><h2>아직 만든 상세페이지가 없습니다</h2><p>'새로 만들기'에서 제품과 판매처를 골라 주세요.</p></div>`
    : pgToolsHTML(all) + (PG.view === "detail" ? `<ul class="pg-rows"><li class="pg-th" aria-hidden="true"><span></span><span>제품</span><span>판매처</span><span>만든 날</span><span>상태</span><span></span></li>${list.map(pgRow).join("")}</ul>` : `<ul class="pg-${PG.view}">${list.map(pgCard).join("")}</ul>`);
  return `<div class="wide mn pg"><div class="head"><h1>상세페이지</h1><button type="button" class="${PG.open ? "sub" : "main"}" data-pg="new" aria-expanded="${PG.open}">${PG.open ? "닫기" : "새로 만들기"}</button></div>${pgNewHTML()}${body}</div>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-pg]");
  if (!b) return;
  const { pg, v } = b.dataset;
  if (pg === "go") {
    const p = DB.items[PG.item], ks = KINDS.map(([k]) => k).filter((k) => PG.ks.has(k) && !kvHas(p, k));
    if (!ks.length) return;
    DB.at = PG.item; S = p; for (const k of ks) kvUse(p, k); kvUse(p, ks[0]);
    Object.assign(PG, { open: false, item: -1, ks: new Set() }); return act("page");
  }
  const top = $("#full").scrollTop;
  if (pg === "new") PG.open = !PG.open;
  else if (pg === "item") { PG.item = Number(v); for (const k of [...PG.ks]) if (kvHas(DB.items[PG.item], k)) PG.ks.delete(k); }
  else if (pg === "ks") PG.ks.has(v) ? PG.ks.delete(v) : PG.ks.add(v);
  else PG[pg] = v;
  render(); $("#full").scrollTop = top;
  document.querySelector(`[data-pg="${pg}"]${v === undefined ? "" : `[data-v="${v}"]`}`)?.focus({ preventScroll: true });
});
document.addEventListener("change", (e) => { if (e.target.matches?.("[data-pg-sort]")) { PG.sort = e.target.value; render(); document.querySelector("[data-pg-sort]").focus(); } });
