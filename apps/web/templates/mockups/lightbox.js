// 상세 사진 크게 보기: [data-zoomable]을 누르면 화면 가운데에 크게 열림. 바깥·닫기 버튼·Esc로 닫음
(function () {
  var css = document.createElement("style");
  css.textContent =
    "[data-zoomable]{cursor:zoom-in}" +
    ".lb{position:fixed;inset:0;z-index:50;background:rgba(15,18,16,.78);display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity .3s}" +
    ".lb.open{opacity:1;pointer-events:auto}" +
    ".lb figure{width:min(1000px,88vw);background:#fff;border-radius:10px;overflow:hidden;transform:scale(.92);transition:transform .35s cubic-bezier(.2,.7,.2,1);box-shadow:0 30px 80px rgba(0,0,0,.4)}" +
    ".lb.open figure{transform:none}" +
    ".lb .media{height:min(620px,70vh);position:relative;overflow:hidden;background:linear-gradient(180deg,#f6f3ec,#e9e2d4)}" +
    ".lb .media > div{position:absolute;inset:0}" +
    ".lb .media [data-glasses] img{width:100%!important;max-height:none!important}" +
    ".lb figcaption{padding:16px 22px;font-size:16px;font-weight:600;color:#1d2a24;display:flex;justify-content:space-between;align-items:center}" +
    ".lb button{font:inherit;font-size:14px;border:1px solid #ccc;background:#fff;border-radius:999px;padding:6px 14px;cursor:pointer}";
  document.head.appendChild(css);
  var lb = document.createElement("div");
  lb.className = "lb";
  lb.innerHTML = '<figure><div class="media"></div><figcaption><span></span><button type="button">' + (window.LANG === "ko" ? "닫기" : "Close") + "</button></figcaption></figure>";
  document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(lb); });
  if (document.readyState !== "loading") document.body.appendChild(lb);
  function close() { lb.classList.remove("open"); }
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "BUTTON") close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  document.addEventListener("click", function (e) {
    var z = e.target.closest("[data-zoomable]");
    if (!z) return;
    lb.querySelector(".media").innerHTML = z.innerHTML;
    lb.querySelector("figcaption span").textContent = z.getAttribute("data-zoomable");
    lb.classList.add("open");
  });
})();
