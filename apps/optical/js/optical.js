// 안경원 화면 11~14. 값은 지어낸 예시입니다.
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// 주소의 #11~#14로 화면을 고릅니다
function show(hash) {
  const n = (hash || "").replace("#", "") || "11";
  document.querySelectorAll(".screen").forEach((s) => { s.hidden = s.dataset.screen !== n; });
  document.querySelectorAll(".side nav button").forEach((b) => {
    if (b.dataset.tab === n) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
}
window.addEventListener("hashchange", () => show(location.hash));
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { location.hash = b.dataset.tab; }));

// 예시 요약 카드에서 제안과 이유를 가져옵니다 (지어낸 값)
fetch("data/summary_card_example_v1.json").then((r) => r.json()).then((c) => {
  document.getElementById("proposal").innerHTML =
    `<div><small>예시 제안</small><strong>무영 (가상 브랜드)</strong><span>맞는 고객: ${esc(c.customer.text)}</span></div>` +
    `<ul>${c.strengths.map((s) => `<li>${esc(s.text)} <small>(근거: ${esc(s.evidence.join(", "))})</small></li>`).join("")}</ul>` +
    `<span>공급 조건과 납기는 브랜드가 정한 뒤 보입니다.</span>`;
  document.getElementById("why").innerHTML = c.strengths.map((s) => `<li>${esc(s.text)}</li>`).join("");
}).catch((e) => {
  document.getElementById("proposal").textContent = "불러오기 실패: " + e.message;
});

show(location.hash);
