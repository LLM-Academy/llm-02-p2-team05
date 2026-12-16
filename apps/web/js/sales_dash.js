// 판매 현황 (안경원 소통 > 판매 현황): 브랜드가 문의 카드에 표시한 성사·불발을 제품별로 셉니다. 함수는 apps/server/sql/chat_v1.sql의 deal_set·sales_dashboard.
// 판매 건수 = 브랜드가 '성사'로 표시한 카드 수입니다 (결제·배송과 이어지지 않음). 제품 이름·번호는 안경원이 보낸 값이라 모두 esc()를 거칩니다.
const NO_SALES = { state: "idle", range: "all", data: null };
let SD = { ...NO_SALES };
function clearSales() { SD = { ...NO_SALES }; }

const DEAL_TYPES = [["sample", "샘플", "개"], ["order", "본 주문", "장"], ["terms", "가격·조건 확인", ""]];
const dbt = (cards, won, lost, qa, qw, am = 0) => ({ cards, won, lost, qty_asked: qa, qty_won: qw, amount_won: am });
function demoSales() {
  const z = dbt(0, 0, 0, 0, 0);
  return { state: "ok", data: { total: { cards: 6, won: 2, lost: 1, open: 3, qty_won: 40, shops_won: 2, amount_won: 5400000, won_no_amount: 1, by_type: { sample: dbt(3, 1, 0, 6, 4, 0), order: dbt(1, 1, 0, 30, 36, 5400000), terms: dbt(2, 0, 1, 12, 0) } },
    products: [{ product_id: "m07", item: "무영 M-07", cards: 3, qty_asked: 36, won: 2, lost: 0, qty_won: 40, shops: 3, amount_won: 5400000, by_type: { sample: dbt(2, 1, 0, 6, 4), order: dbt(1, 1, 0, 30, 36, 5400000), terms: z } },
      { product_id: "b12", item: "무영 B-12", cards: 2, qty_asked: 12, won: 0, lost: 1, qty_won: 0, shops: 2, by_type: { sample: z, order: z, terms: dbt(2, 0, 1, 12, 0) } },
      { product_id: "h05", item: "무영 H-05", cards: 1, qty_asked: 2, won: 0, lost: 0, qty_won: 0, shops: 1, by_type: { sample: dbt(1, 0, 0, 2, 0), order: z, terms: z } }] } };
}
async function salesLoad(force) {
  if (demo) { if (SD.state !== "ok") SD = { ...SD, ...demoSales() }; return; }
  if (!sb || !USER || role() !== "maker" || SD.state === "wait" || (SD.state === "ok" && !force)) return;
  const id = USER.id, range = SD.range;
  SD.state = "wait"; paintSales();
  const r = await chatCall("sales_dashboard", { p_since: sinceOf(range) });
  if (USER?.id !== id || SD.range !== range) return; // 기간을 바꾼 뒤 늦게 온 응답은 버림
  SD = r.error ? { ...SD, state: CHAT_MISSING.includes(r.error.code) ? "none" : "fail" } : { ...SD, state: "ok", data: r.data };
  paintSales();
}
const RANGE_NAME = { "7": "최근 7일", "30": "최근 30일", all: "전체 기간" };
const dealCell = (b, unit) => (b.cards ? `${b.cards}건 문의<small>성사 ${b.won}건${unit ? ` · ${b.qty_won}${unit}` : ""}${b.amount_won ? ` · ${krw(b.amount_won)}` : ""}${b.lost ? ` · 불발 ${b.lost}` : ""}</small>` : "-");
function typeTable(t) {
  return `<div class="sd-wrap"><table class="sd-table"><caption>종류별 (${RANGE_NAME[SD.range]})</caption><thead><tr><th scope="col">문의 종류</th><th scope="col">문의</th><th scope="col">성사</th><th scope="col">불발</th><th scope="col">요청 수량</th><th scope="col">판매 수량</th><th scope="col">판매 금액</th></tr></thead><tbody>${DEAL_TYPES.map(([k, n, u]) => { const b = t.by_type[k]; return `<tr><th scope="row">${n}</th><td>${b.cards}건</td><td>${b.won}건</td><td>${b.lost}건</td><td>${u ? `${b.qty_asked}${u}` : "-"}</td><td>${u ? `<b>${b.qty_won}${u}</b>` : "-"}</td><td>${u ? `<b>${krw(b.amount_won)}</b>` : "-"}</td></tr>`; }).join("")}</tbody></table></div>`;
}
function productsTable(list) {
  if (!list.length) return `<div class="ask-none"><b>이 기간에 받은 문의 카드가 없습니다</b><p>안경원이 카드를 보내고 '받은 문의'에서 성사를 표시하면 여기에 쌓입니다.</p></div>`;
  return `<div class="sd-wrap"><table class="sd-table"><caption>제품별 (${RANGE_NAME[SD.range]})</caption><thead><tr><th scope="col">제품</th><th scope="col">샘플</th><th scope="col">본 주문</th><th scope="col">가격·조건 확인</th><th scope="col">안경원</th></tr></thead><tbody>${list.map((p) => `<tr><th scope="row">${esc(p.item || p.product_id)}</th><td>${dealCell(p.by_type.sample, "개")}</td><td>${dealCell(p.by_type.order, "장")}</td><td>${dealCell(p.by_type.terms, "")}</td><td>${p.shops}곳</td></tr>`).join("")}</tbody></table></div>`;
}
function salesHTML() {
  if (SD.state === "idle") salesLoad();
  let body;
  if (SD.state === "none") body = `<div class="ask-none"><b>판매 기록을 준비하고 있습니다</b></div>`;
  else if (SD.state === "fail") body = `<div class="ask-none"><b>불러오지 못했습니다</b><p class="acts"><button type="button" class="sub" data-sd="retry">다시 시도</button></p></div>`;
  else if (!SD.data) body = `<p class="peek">불러오는 중입니다.</p>`;
  else {
    const t = SD.data.total, tile = (k, v, sub) => `<li><small>${k}</small><strong>${v}</strong>${sub ? `<em>${sub}</em>` : ""}</li>`;
    const range = [["7", "최근 7일"], ["30", "최근 30일"], ["all", "전체"]];
    body = `<div class="pd-range" role="group" aria-label="기간">${range.map(([k, x]) => `<button type="button" class="bf-chip" data-sd="range" data-id="${k}" aria-pressed="${SD.range === k}">${x}</button>`).join("")}</div>
      <ul class="pd-tiles sd-tiles">${tile("문의 카드", `${t.cards}<span>건</span>`, `미정 ${t.open}건`)}${tile("성사", `${t.won}<span>건</span>`, `성사율 ${ratio(t.won, t.cards)}`)}${tile("판매 금액", krw(t.amount_won), t.won_no_amount ? `금액 미입력 ${t.won_no_amount}건 제외` : "성사 건 합계")}${tile("판매 수량 (본 주문)", `${t.by_type.order.qty_won}<span>장</span>`, `성사 ${t.shops_won}곳 · 샘플 ${t.by_type.sample.qty_won}개`)}${tile("불발", `${t.lost}<span>건</span>`, "")}</ul>
      ${typeTable(t)}${productsTable(SD.data.products)}<p class="peek">성사 건수와 금액은 '받은 문의'에서 카드마다 표시한 값입니다(금액은 적은 것만 더합니다). 표시하지 않은 카드는 미정으로 셉니다.</p>`;
  }
  return `<section class="pd" id="sd-root"><div class="pd-head"><h2>판매 현황 <small class="sd-range" id="sd-range">${RANGE_NAME[SD.range]}</small></h2></div>${body}</section>`;
}
function paintSales() { const r = $("#sd-root"); if (r) r.outerHTML = salesHTML(); }

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-sd]");
  if (!b) return;
  if (b.dataset.sd === "range") { SD.range = b.dataset.id; SD.state = "idle"; if (demo) SD.state = "ok"; paintSales(); salesLoad(true); }
  if (b.dataset.sd === "retry") { SD.state = "idle"; paintSales(); }
});
