// DB.flow[제품 번호] = 매칭에서 고른 안경원 번호들. 홍보물을 만든 뒤 "보내기"가 이 값을 받아 판매처 고르기를 건너뜁니다.

const flowIds = (p) => (DB.flow || {})[mlId(p)] || [];
function flowKeep(p, ids) { (DB.flow ||= {})[mlId(p)] = [...new Set(ids)]; }
// 매칭 화면: 점수가 있는 안경원을 모두 보낼 곳으로 기억해 둡니다 (이미 보낸 곳은 뺌)
function flowKeepMatched(p) { flowKeep(p, matchRows(p).filter((r) => r.matched && !sfGot(r.x, p)).map((r) => r.id)); }
// 홍보하기를 엽니다: 카탈로그(제품 모두)를 보내고, AI 매칭에서 고른 안경원을 미리 골라 둡니다
function flowPromote() {
  const goods = catItems(), shops = {};
  for (const p of goods) for (const id of flowIds(p)) (shops[id] ||= []).push(mlId(p));
  DB.send = { ...sfNew(goods, 1), shops, auto: Object.keys(shops).length > 0 };
  look("send");
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-flow]");
  if (!b) return;
  const f = b.dataset.flow, p = b.dataset.i !== undefined ? DB.items[Number(b.dataset.i)] : S;
  if (f === "promote") { if (p && b.hasAttribute("data-keep")) flowKeepMatched(p); flowPromote(); }
});
// 매칭 화면에서 홍보물을 만들러 가기 전에 안경원을 기억합니다. 실제 이동은 같은 단추의 data-kv·data-sf가 하므로, 그보다 먼저(캡처 단계) 기억해야 합니다
document.addEventListener("click", (e) => {
  const b = e.target.closest?.('[data-flow="keep"]');
  const p = b && DB.items[Number(b.dataset.i)];
  if (p) flowKeepMatched(p);
}, true);
