// 안경원 화면 11~14와 화면 고르기. 로그인은 auth.js. 11~14의 값은 지어낸 예시입니다.
// 주소의 #11~#14, #login으로 화면을 고릅니다. 어느 화면을 보여 줄지는 auth.js의 gate()가 정합니다.
function show() {
  const hash = location.hash.slice(1), want = ["11", "12", "13", "14", "login"].includes(hash) ? hash : "";
  const n = gate(want);
  document.querySelectorAll(".screen").forEach((s) => { s.hidden = s.dataset.screen !== n; });
  const tab = n === "my" ? "11" : n;
  document.querySelectorAll(".side nav button").forEach((b) => {
    if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  document.getElementById("full").scrollTop = 0;
}
window.addEventListener("hashchange", show);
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

startAuth();
show();
