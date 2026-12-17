// 상세페이지: 만들기 화면(pagesHTML, 제품 카드)과 내 작업실이 쓰는 만든 장 목록(pgAll, pgCard, pgRow). 만든 장은 정렬하고 세 가지 모양으로 봅니다.
const PG = { sort: "new", kind: "", view: "album", next: "", page: 1 }; // page: 만든 홍보물 쪽 번호 (쪽 번호는 숨기고 이전·다음만 둠)
const PG_PER = { album: 2, grid: 8, detail: 5 }; // 한 쪽에 보이는 홍보물 수 (앨범 2, 그리드 8, 자세히 5)
const pgPerNow = () => PG_PER[PG.view] || 2;
const pgPagerHTML = (total) => total > 1 ? `<nav class="pg-pager" aria-label="홍보물 쪽 넘기기"><button type="button" class="sub" data-pg="pgnum" data-v="-1"${PG.page <= 1 ? " disabled" : ""}>이전</button><button type="button" class="sub" data-pg="pgnum" data-v="1"${PG.page >= total ? " disabled" : ""}>다음</button></nav>` : ""; // 만든 홍보물 기본 보기는 앨범 (12/17: 상세페이지 모습이 크게 보이게)
const PG_SORT = { new: ["최근 만든 순", (x, y) => y.day - x.day], name: ["제품 이름순", (x, y) => x.name.localeCompare(y.name, "ko")], kind: ["판매처순", (x, y) => x.n - y.n], wait: ["승인 전 먼저", (x, y) => x.ok - y.ok || y.day - x.day] };
const PG_ICON = { detail: "M4 6h3v3H4zM10 7.5h10M4 15h3v3H4zM10 16.5h10", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", album: "M4 4h16v12H4zM4 20h16" };
const PG_VIEW = [["detail", "자세히"], ["grid", "그리드"], ["album", "앨범"]];
const pgAll = () => goodsList().flatMap(([p, i]) => kvMade(p).map((k) => ({ p, i, k, id: `${i}:${k}`, name: nameOf(p), shop: kvName(k), n: KINDS.findIndex(([x]) => x === k), ok: kvOk(p, k), day: (p.kind === k ? p.day : p.vers[k].day) || 0 })));
const pgSheet = (x) => `<div class="mn-sheet" inert aria-hidden="true"><div>${withVer(x.p, x.k, () => viewHTML("page"))}</div></div>`;
const pgState = (x) => `<span class="state${x.ok ? "" : " info"}">${x.ok ? "승인함" : "승인 전"}</span>`;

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
const mkTabs = () => ""; // 상세페이지·카탈로그·착용샷은 왼쪽 메뉴에서 따로 엽니다 (2026-12-17)
// 상세페이지 만들기 (메뉴 > 제작 > 상세페이지). 12/17 시안 E (design_options/pages_made, 레퍼런스: Canva 템플릿 목록·Notion 갤러리)
// 맨 앞 "+ 제품 추가", 제품마다 큰 사진 + 이름 + 상태 칩 하나. 카드를 한 번 누르면 엽니다: 안 만든 제품은 바로 만들고, 만든 제품은 고칩니다.
// 할 일 단어와 "보내기"는 늘 보입니다. 만든 상세페이지 모아 보기는 내 작업실 > 만든 홍보물 (pgAll, pgCard는 screens.js가 씀)
function pagesHTML() {
  if (!goodsList().length) return goodsEmpty("상세페이지");
  const list = goodsList().filter(([p]) => confirmed(p)), rank = ([x]) => (!kvHas(x, ONLY_KIND) ? 0 : kvOk(x, ONLY_KIND) ? 2 : 1);
  const card = ([x, i]) => {
    const made = kvHas(x, ONLY_KIND), ok = made && kvOk(x, ONLY_KIND);
    const chip = !made ? '<span class="pg-chip new">만들기 전</span>' : ok ? '<span class="pg-chip ok">승인함</span>' : '<span class="pg-chip wait">확인 전</span>';
    const verb = !made ? "만들기" : ok ? "고치기" : "확인하기";
    const go = made ? `data-kv="${i}:${ONLY_KIND}"` : `data-pg="make" data-v="${i}"`;
    return `<li><button type="button" class="pg-card2" ${go} aria-label="${esc(nameOf(x))} 상세페이지 ${verb}"><span class="mn-pic">${withProduct(x, () => productImage(""))}</span><span class="pg-row"><b>${esc(nameOf(x))}</b>${chip}</span><span class="pg-verb" aria-hidden="true">${verb} →</span></button><span class="pg-acts"></span></li>`;
  };
  const add = `<li><button type="button" class="pg-card2 pg-add" data-do="new"><span class="mn-pic"><i aria-hidden="true">+</i>제품 추가</span></button></li>`;
  const hidden = list.length < goodsList().length ? '<p class="tip">정보를 확인한 제품만 나옵니다.</p>' : "";
  return `<div class="wide mn pg pg-make"><div class="head"><h1>상세페이지</h1></div>${mkTabs("pages")}${pgNextHTML()}${hidden}<ul class="pg-cards">${add}${[...list].sort((x, y) => rank(x) - rank(y)).map(card).join("")}</ul></div>`;
}
// 카드 한 번으로 만들기를 시작한 뒤 6초 동안 "취소"를 보여 줍니다. 누르면 만들기 전으로 되돌립니다 (AI가 이미 쓰고 있던 글은 버려집니다)
let pgUndo = null;
function pgUndoBar(p) {
  document.querySelector(".pg-toast")?.remove();
  const t = Object.assign(document.createElement("div"), { className: "pg-toast", role: "status" });
  t.innerHTML = `<span>${esc(nameOf(p))} 상세페이지를 만들고 있습니다</span><button type="button">취소</button>`;
  t.querySelector("button").onclick = () => {
    const u = pgUndo; pgUndo = null; t.remove();
    if (!u || u.p !== p) return;
    Object.assign(p, u.snap); p.kind = u.kind; if (u.vers) p.vers = u.vers; else delete p.vers;
    save(); look("pages");
  };
  document.body.append(t);
  setTimeout(() => { if (t.isConnected) t.remove(); if (pgUndo?.p === p) pgUndo = null; }, 6000);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-pg]");
  if (!b) return;
  const { pg, v } = b.dataset;
  if (pg === "skipnext") { PG.next = ""; return render(); }
  if (pg === "pgnum") { PG.page += Number(v); const top0 = $("#full").scrollTop; render(); $("#full").scrollTop = top0; return; }
  if (pg === "both") { // 상세페이지 카드의 "카탈로그도 만들기" (PR 453 함께 만들기)
    const i = Number(v), p = DB.items[i];
    if (!p) return;
    PG.next = mlId(p); catNow().items = [mlId(p)]; // 카탈로그에는 이 제품 하나만 들어 있게 함 (카탈로그 화면에서 더할 수 있음)
    if (kvHas(p, ONLY_KIND)) { return look("cata"); } // 상세페이지를 이미 만들었으면 바로 카탈로그로
    DB.at = i; S = p;
    return kvMake(p, [ONLY_KIND]);
  }
  if (pg === "make") { // 상세페이지 카드: 안 만든 제품이면 바로 만들기
    const i = Number(v), p = DB.items[i];
    if (!p || kvHas(p, ONLY_KIND)) return;
    pgUndo = { p, kind: p.kind, snap: kvSnap(p), vers: p.vers ? { ...p.vers } : null };
    DB.at = i; S = p;
    kvMake(p, [ONLY_KIND]); return pgUndoBar(p);
  }
  const top = $("#full").scrollTop;
  if (pg === "view") PG.page = 1; // 보기를 바꾸면 첫 쪽부터
  PG[pg] = v;
  render(); $("#full").scrollTop = top;
  document.querySelector(`[data-pg="${pg}"]${v === undefined ? "" : `[data-v="${v}"]`}`)?.focus({ preventScroll: true });
});
document.addEventListener("change", (e) => { if (e.target.matches?.("[data-pg-sort]")) { PG.sort = e.target.value; PG.page = 1; render(); document.querySelector("[data-pg-sort]").focus(); } });
// 카탈로그로 넘어가면 "이어서" 안내는 거둡니다
document.addEventListener("click", (e) => { if (PG.next && e.target.closest?.('[data-look="cata"]')) PG.next = ""; }, true);
