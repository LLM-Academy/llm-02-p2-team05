// 화면 순서: 제품 등록 → AI 매칭 → 홍보물(카탈로그·상세페이지) → 대시보드. 설계: docs/plan/20261217_user_flow_transitions_v1.md
// 메뉴는 그대로 두고, 화면 안에서 "지금 어디이고 다음에 무엇을 하는지"만 보여 줍니다.
// DB.flow[제품 번호] = 매칭에서 고른 안경원 번호들. 홍보물을 만든 뒤 "보내기"가 이 값을 받아 판매처 고르기를 건너뜁니다.
const FLOW = [
  ["reg", "제품 등록", "goods"],
  ["match", "AI 매칭", "match"],
  ["make", "카탈로그·상세페이지", "cata"],
  ["send", "홍보하기", "send"],
  ["board", "대시보드", "list"],
];
// 화면 → 순서 번호 (없으면 순서 줄을 보이지 않음)
const FLOW_AT = {
  form: 0, info: 0, type: 0, goods: 0,
  match: 1, groups: 1,
  page: 2, detail: 2, buyer: 2, share: 2, more: 2, pages: 2, cata: 2, wear: 2, ready: 2, mall: 2,
  send: 3,
  sent: 4, list: 4, asks: 4,
};
const flowAt = (screen) => (screen in FLOW_AT ? FLOW_AT[screen] : -1);

function flowBarHTML(at) {
  return `<nav class="flowbar" aria-label="진행 순서"><ol>${FLOW.map(([k, t], i) => `<li${i === at ? ' aria-current="step"' : ""}${i < at ? ' class="past"' : ""}><button type="button" data-flow="step" data-v="${k}"><i>${i < at ? "✓" : i + 1}</i><span>${t}</span></button></li>`).join("")}</ol></nav>`;
}
// 렌더가 끝난 뒤 순서 줄을 화면 맨 위에 둡니다 (큰 화면은 #full 맨 앞, 제품을 적는 화면은 위쪽 단계 줄 맨 앞)
function flowSync(screen) {
  document.querySelectorAll(".flowbar").forEach((x) => x.remove());
  const at = flowAt(screen);
  if (at < 0 || shared) return;
  const box = $("#full").hidden ? $(".steps") : $("#full");
  if (!box || box.hidden) return;
  box.insertAdjacentHTML("afterbegin", flowBarHTML(at));
}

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
  if (f === "step") { // 위쪽 순서 줄
    const v = b.dataset.v;
    if (v === "reg") return DB.items.some(started) ? look("goods") : act("new");
    if (v === "match") { matchAt = null; return look("match"); }
    if (v === "make") return look("cata");
    if (v === "send") return sfOpen();
    WS.open = ""; return look("list"); // 대시보드는 늘 첫 화면으로
  }
  if (f === "promote") { if (p && b.hasAttribute("data-keep")) flowKeepMatched(p); flowPromote(); }
});
// 매칭 화면에서 홍보물을 만들러 가기 전에 안경원을 기억합니다. 실제 이동은 같은 단추의 data-kv·data-sf가 하므로, 그보다 먼저(캡처 단계) 기억해야 합니다
document.addEventListener("click", (e) => {
  const b = e.target.closest?.('[data-flow="keep"]');
  const p = b && DB.items[Number(b.dataset.i)];
  if (p) flowKeepMatched(p);
}, true);
