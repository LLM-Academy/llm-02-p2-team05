// 브랜드 웹의 미리보기에서 열렸을 때(?preview): 브랜드 웹이 넘긴 안경과 브랜드만 보여 줍니다. 저장하거나 보내지 않습니다.
// 값을 넘길 수 있는 곳은 브랜드 웹 주소(auth.js의 BRAND_WEB)와, 내 컴퓨터에서 볼 때의 같은 컴퓨터 주소뿐입니다.
const pageMode = new URLSearchParams(location.search);
function putGoods(items, brand) {
  ITEMS.length = BRANDS.length = 0;
  if (!items.length) return;
  BRANDS.unshift({ id: "ME", ...brand });
  ITEMS.unshift(...items.map((x) => ({ ...x, brand: "ME", shape: "oval", colors: x.colorNames.length })));
}
if (pageMode.has("preview")) {
  document.documentElement.classList.add("preview");
  MD = { state: "ok", proposals: [], asks: [] };
  const KEY = { "크기": "size", "무게": "weight", "소재": "material", "최소 주문": "moq", "납기": "lead", "샘플": "sample", "한 줄 소개": "motto", "시작한 해": "year", "시작한 이야기": "story" };
  const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname), allowed = (from) => from === new URL(BRAND_WEB).origin || (LOCAL && new RegExp(`^http://${location.hostname}:\\d+$`).test(from));
  let on = "", home = ""; // home: 값을 넘긴 브랜드 웹 주소
  const mark = (el, k) => { if (el) { el.dataset.ed = k; el.classList.toggle("ed-on", k === on); } };
  function tag() { // 고칠 수 있는 글자에 표시
    const { base } = readHash(), page = $("#page");
    if (base === "item") { mark(page.querySelector("h1"), "name"); mark(page.querySelector(".colors"), "colors"); }
    page.querySelectorAll(".spec dt").forEach((dt) => {
      const k = KEY[dt.textContent.trim()];
      if (k && (base === "item" || ["motto", "year", "story"].includes(k))) { mark(dt, k); mark(dt.nextElementSibling, k); }
    });
  }
  window.addEventListener("message", (e) => {
    if (e.source !== parent || !allowed(e.origin) || e.data?.eyeon !== "mall-preview") return;
    home = e.origin;
    const d = e.data, to = d.page === "item" ? `#item/${d.id}` : d.page === "brand" ? "#brand/ME" : "#items", same = location.hash === to, y = same ? scrollY : 0;
    on = d.on;
    putGoods(d.items, d.brand);
    if (!same) history.replaceState(null, "", to);
    show(); paintMall(true); tag();
    document.body.classList.add("ready");
    scrollTo(0, y);
  });
  // 미리보기 안의 링크와 단추는 움직이지 않고, 누른 곳만 브랜드 웹에 알립니다
  const tell = (key, id) => { if (home) parent.postMessage({ eyeon: "mall-edit", key, id }, home); };
  document.addEventListener("click", (e) => {
    const ed = e.target.closest("[data-ed]"), href = e.target.closest("a")?.getAttribute("href") || "", jump = e.target.closest("[data-jump]");
    e.preventDefault(); e.stopPropagation();
    if (ed) tell(ed.dataset.ed);
    else if (href.startsWith("#item/")) tell("page-item", href.slice(6));
    else if (href.startsWith("#brand/")) tell("page-brand");
    else if (jump) document.getElementById(jump.dataset.jump)?.scrollIntoView();
  }, true);
  document.addEventListener("submit", (e) => { e.preventDefault(); e.stopPropagation(); }, true);
  parent.postMessage({ eyeon: "mall-ready" }, "*"); // 열렸다는 신호뿐이라 아무에게나 보내도 됨
}
