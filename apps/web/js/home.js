// 첫 화면을 내리면 투명하던 위쪽 메뉴 줄을 검정으로 바꿉니다. 모양은 css/home.css
(() => {
  const f = document.getElementById("full"), t = document.querySelector(".top");
  const set = () => { t.classList.toggle("down", f.scrollTop > 40); document.body.style.setProperty("--sb", f.offsetWidth - f.clientWidth + "px"); };
  f.addEventListener("scroll", set, { passive: true }); addEventListener("resize", set); new MutationObserver(set).observe(f, { childList: true }); set();
})();
