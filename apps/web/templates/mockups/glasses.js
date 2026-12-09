// 예시 안경 그림: 민지 님 화면 시안의 apps/web/js/eyewear3d.js(3D)와 apps/web/js/drawing.js(선 그림)를 그대로 씀
// - [data-glasses]: 정면 예시 안경 / [data-glasses-side]: 옆모습
// - [data-pick="black|silver|brown"]: 누르면 위 안경 색이 바뀜 (C1 Black, C2 Silver, C3 Brown → drawing.js의 색 이름)
// 3D를 못 불러오면(인터넷 끊김 등) drawing.js의 선 그림으로 대신 그림
const FRAME_COLORS = { black: "#1b1e20", silver: "#8e999e", brown: "#6d4530" };
const SIZE = [window.MOCK.size.lens, window.MOCK.size.bridge];

function lineFront(color) { // drawing.js frameFront() 선 그림 부분
  const [lens, bridge] = SIZE, c = FRAME_COLORS[color], t = 1.8;
  const w = lens / 2, h = lens * 0.44, x = bridge / 2 + w;
  const rim = `M${-w} ${-h * 0.25}C${-w} ${-h * 0.85} ${-w * 0.6} ${-h} 0 ${-h}S${w} ${-h * 0.85} ${w} ${-h * 0.25}C${w} ${h * 0.5} ${w * 0.55} ${h} 0 ${h}S${-w} ${h * 0.5} ${-w} ${-h * 0.25}Z`;
  const side = (s) => `<g transform="translate(${s * x} 0) scale(${s} 1)"><path d="${rim}" fill="#dfe9ee" fill-opacity=".28" stroke="${c}" stroke-width="${t}"/>
    <path d="M${-w * 0.55} ${h * 0.35}L${w * 0.15} ${-h * 0.7}" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M${w} ${-h * 0.42}h3.6q1.6 0 1.6 2.2v2" fill="none" stroke="${c}" stroke-width="${t + 0.8}" stroke-linecap="round"/></g>`;
  const b = bridge / 2;
  return `<svg viewBox="-80 -32 160 64"><g fill="none">${side(-1)}${side(1)}<path d="M${-b - 0.6} ${-h * 0.3}Q0 ${-h * 0.3 - 8} ${b + 0.6} ${-h * 0.3}" stroke="${c}" stroke-width="${t + 0.5}"/></g></svg>`;
}

let three = null;
const cache = new Map();
function front(color) {
  if (!three) return lineFront(color);
  if (!cache.has(color)) { try { cache.set(color, three.frontShot(SIZE, color, false, false)); } catch { cache.set(color, ""); } }
  const url = cache.get(color);
  return url ? `<img src="${url}" alt="">` : lineFront(color);
}
function side(color) {
  if (!three) return "";
  const k = "side-" + color;
  if (!cache.has(k)) { try { cache.set(k, three.sideShot(window.MOCK.size.temple, color, false)); } catch { cache.set(k, ""); } }
  return cache.get(k) ? `<img src="${cache.get(k)}" alt="">` : "";
}


// 착용 사진: drawing.js portrait()와 같은 방식 (Unsplash 무료 모델 사진 + 예시 안경 합성, 눈동자 사이 63mm 기준)
const photo = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
const MODELS = {
  a: { src: "1580489944761-15a19d654956", ratio: 1.2586, w: 480, x: -40, y: -80, eyes: [[0.423, 0.631], [0.579, 0.633]] },
  b: { src: "1506794778202-cad84cf45f1d", ratio: 1.5, w: 420, x: -9, y: 0, eyes: [[0.4, 0.44], [0.595, 0.435]] },
  c: { src: "1507003211169-0a1dd7228f2d", ratio: 1.5, w: 430, x: 0, y: 0, eyes: [[0.375, 0.514], [0.557, 0.5075]] },
};
function wornGlasses(color) {
  if (three) {
    const k = "worn-" + color;
    if (!cache.has(k)) { try { cache.set(k, three.frontShot(SIZE, color, false, true)); } catch { cache.set(k, ""); } }
    if (cache.get(k)) return `<image href="${cache.get(k)}" x="-80" y="-32" width="160" height="64"/>`;
  }
  return lineFront(color).replace(/^<svg[^>]*>|<\/svg>$/g, "");
}
function portrait(id, color) {
  const m = MODELS[id];
  const [[x1, y1], [x2, y2]] = m.eyes.map(([x, y]) => [m.x + x * m.w, m.y + y * m.w]);
  const mm = Math.hypot(x2 - x1, y2 - y1) / 63;
  const at = `translate(${(x1 + x2) / 2} ${(y1 + y2) / 2 + 2.5 * mm}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI}) scale(${mm})`;
  return `<svg viewBox="0 0 400 480" preserveAspectRatio="xMidYMid slice" role="img" aria-label="">
    <image href="${photo(m.src, 1200)}" x="${m.x}" y="${m.y}" width="${m.w}" height="${m.w * m.ratio}"/>
    <g transform="${at}" style="filter:drop-shadow(0 1.6px 1.4px rgb(30 12 4 / .45))">${wornGlasses(color)}</g></svg>`;
}

let current = "black";
function paint() {
  document.querySelectorAll("[data-glasses]").forEach((el) => {
    el.classList.add("swap");
    setTimeout(() => { el.innerHTML = front(el.dataset.glasses || current); el.classList.remove("swap"); }, 180);
  });
  document.querySelectorAll("[data-wear]").forEach((el) => { el.innerHTML = portrait(el.dataset.wear, el.dataset.color || current); });
  document.querySelectorAll("[data-glasses-side]").forEach((el) => { el.innerHTML = side(el.dataset.glassesSide || current); });
  document.querySelectorAll("[data-pick]").forEach((b) => b.classList.toggle("on", b.dataset.pick === current));
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pick]");
  if (!b) return;
  current = b.dataset.pick;
  document.querySelectorAll("[data-glasses]:not([data-fixed])").forEach((el) => (el.dataset.glasses = current));
  paint();
});
const st = document.createElement("style");
st.textContent = "[data-glasses]{display:flex;align-items:center;justify-content:center;transition:opacity .18s,transform .18s}" +
  "[data-glasses].swap{opacity:0;transform:scale(.97)}[data-glasses] img,[data-glasses] svg{width:82%;height:auto;max-height:90%;object-fit:contain}" +
  "[data-glasses-side] img{width:100%;height:auto}[data-wear] svg{width:100%;height:100%;display:block}" +
  "[data-pick]{cursor:pointer}";
document.head.appendChild(st);
paint();
import("../../js/eyewear3d.js").then((m) => { three = m; paint(); }).catch(() => {});
