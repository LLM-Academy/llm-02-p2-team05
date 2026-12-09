// 시안 공통 애니메이션
// - [data-reveal]: 화면에 들어오면 나타남 (fade-up / fade-left / fade-right / zoom)
// - [data-count]: 화면에 들어오면 0부터 그 숫자까지 올라감
// - [data-draw]: SVG 선이 그려짐
// - 상단 메뉴: 누르면 부드럽게 이동, 지금 보는 섹션 표시
// - 사용자가 "동작 줄이기"를 켜 두었으면 애니메이션 없이 바로 보여 줌
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css = document.createElement("style");
  css.textContent =
    "[data-reveal]{opacity:0;transition:opacity .8s ease,transform .8s cubic-bezier(.2,.7,.2,1)}" +
    "[data-reveal='up']{transform:translateY(36px)}[data-reveal='left']{transform:translateX(-48px)}" +
    "[data-reveal='right']{transform:translateX(48px)}[data-reveal='zoom']{transform:scale(.94)}" +
    // 좁은 화면에서는 옆에서 들어오는 효과를 아래에서 올라오는 효과로 바꿈 (옆으로 밀린 칸 때문에 가로 스크롤이 생기지 않게)
    "@media (max-width:720px){[data-reveal='left'],[data-reveal='right']{transform:translateY(36px)}}" +
    "[data-reveal].in{opacity:1;transform:none}" +
    "[data-draw] path,[data-draw] line,[data-draw] rect,[data-draw] circle{transition:stroke-dashoffset 1.6s ease}" +
    "html{scroll-behavior:smooth}";
  document.head.appendChild(css);

  function countUp(el) {
    var end = +el.getAttribute("data-count"), t0 = null, dur = 1200;
    if (reduce) { el.textContent = end; return; }
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function prepDraw(svg) {
    svg.querySelectorAll("path,line,rect,circle").forEach(function (s) {
      var len = s.getTotalLength ? s.getTotalLength() : 400;
      s.style.strokeDasharray = len; s.style.strokeDashoffset = reduce ? 0 : len;
    });
  }
  function onIn(el) {
    el.classList.add("in");
    if (el.hasAttribute("data-count")) countUp(el);
    if (el.hasAttribute("data-draw")) el.querySelectorAll("path,line,rect,circle").forEach(function (s) { s.style.strokeDashoffset = 0; });
  }
  window.startAnim = function () {
    document.querySelectorAll("[data-draw]").forEach(prepDraw);
    var els = document.querySelectorAll("[data-reveal],[data-count],[data-draw]");
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(onIn); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { onIn(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.18 });
    els.forEach(function (el, i) {
      var d = el.getAttribute("data-delay"); if (d) el.style.transitionDelay = d + "ms";
      io.observe(el);
    });
    // 상단 메뉴: 지금 보는 섹션
    var links = document.querySelectorAll("[data-nav] a");
    if (links.length) {
      var secs = [].map.call(links, function (a) { return document.querySelector(a.getAttribute("href")); });
      var so = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) links.forEach(function (a, i) { a.classList.toggle("on", secs[i] === e.target); });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      secs.forEach(function (s) { if (s) so.observe(s); });
    }
    // 스크롤하면 상단 메뉴에 그림자
    var bar = document.querySelector("[data-sticky]");
    if (bar) window.addEventListener("scroll", function () { bar.classList.toggle("scrolled", window.scrollY > 10); });
  };
})();
