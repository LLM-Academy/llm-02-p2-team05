// 예시 안경 이미지, 착용 사진, 사진 배경 지우기.
// 실제 서비스에서는 업체 제품 사진과 AI 가상 모델 이미지가 이 자리를 대신합니다.

const FRAME_COLORS = { black: "#1b1e20", silver: "#8e999e", brown: "#6d4530", gold: "#b08d48", navy: "#27396b" };

const photo = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

// 예시 제품 사진(Unsplash). 업체 이름과 사양은 지어낸 것입니다. 값은 [사진, 확대]
const SAMPLES = { sample: ["1602703522866-fb486308da5d", 1.15], s2: ["1574258495973-f010dfbb5371", 1.25], s3: ["1646083774155-2a40b675641d", 1.35], s4: ["1646084081219-1090f72a531c", 1.2] };
const samplePhoto = (k, w = 1400) => `https://images.unsplash.com/photo-${SAMPLES[k][0]}?w=${w}&h=${Math.round(w * 0.64)}&q=80&auto=format&fit=crop&crop=focalpoint&fp-x=.5&fp-y=.5&fp-z=${SAMPLES[k][1]}`;

// 실제 인물은 쓰지 않습니다(명세 6절). AI 가상 모델이 나올 때까지 마네킹 사진(Unsplash)을 씁니다.
// eyes는 사진 너비를 1로 봤을 때 눈 위치, w·x·y는 400x480 칸에 놓는 크기와 위치.
const MODELS = [
  { id: "a", name: "흰색 마네킹", src: "1560543771-d6be753115cd", ratio: 0.667, px: 2800, w: 1380, x: -740, y: -29, eyes: [[0.652, 0.166], [0.711, 0.166]] },
  { id: "b", name: "베이지 마네킹", src: "1642980553967-a0d41211b21c", ratio: 1.5, px: 1200, w: 420, x: -4, y: -18, eyes: [[0.367, 0.519], [0.602, 0.519]] },
  { id: "c", name: "회색 마네킹", src: "1789925941254-2f9eaafa8171", ratio: 1.333, px: 1200, w: 340, x: 18, y: -11, eyes: [[0.383, 0.625], [0.686, 0.614]] },
];

// 3D 안경 이미지. 아직 못 불러왔거나 3D를 못 쓰는 기기면 선으로 그린 그림을 씁니다.
let studio3d = null;
const shots = new Map();
function shot(name, ...args) {
  if (!studio3d) return "";
  const key = name + JSON.stringify(args);
  if (!shots.has(key)) try { shots.set(key, studio3d[name](...args)); } catch { shots.set(key, ""); }
  return shots.get(key);
}
import("./eyewear3d.js").then((m) => { studio3d = m; render(); }).catch(() => {});

// 단위 mm, 가운데(브릿지)가 0,0
function frameFront(size, color, thick, worn) {
  const [lens, bridge] = size, url = shot("frontShot", [Number(lens), Number(bridge)], color, !!thick, !!worn);
  if (url) return `<image href="${url}" x="-80" y="-32" width="160" height="64"/>`;
  const c = FRAME_COLORS[color] || FRAME_COLORS.black;
  const t = thick ? 4 : 1.8;
  const w = lens / 2, h = lens * 0.44, x = bridge / 2 + w;
  const rim = `M${-w} ${-h * 0.25}C${-w} ${-h * 0.85} ${-w * 0.6} ${-h} 0 ${-h}S${w} ${-h * 0.85} ${w} ${-h * 0.25}C${w} ${h * 0.5} ${w * 0.55} ${h} 0 ${h}S${-w} ${h * 0.5} ${-w} ${-h * 0.25}Z`;
  const side = (s) => `<g transform="translate(${s * x} 0) scale(${s} 1)">
    <path d="${rim}" fill="#dfe9ee" fill-opacity="${worn ? 0.1 : 0.28}" stroke="${c}" stroke-width="${t}"/>
    ${worn ? "" : `<path d="M${-w * 0.55} ${h * 0.35}L${w * 0.15} ${-h * 0.7}" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/>`}
    <path d="M${w} ${-h * 0.42}h3.6q1.6 0 1.6 2.2v2" fill="none" stroke="${c}" stroke-width="${t + 0.8}" stroke-linecap="round"/>
    <path d="M${-w + 0.4} ${h * 0.1}q-3.4 1 -3 4.6" fill="none" stroke="${c}" stroke-width=".8"/>
    <ellipse cx="${-w - 2.4}" cy="${h * 0.1 + 6}" rx="1.6" ry="3.6" transform="rotate(14 ${-w - 2.4} ${h * 0.1 + 6})" fill="#fff" fill-opacity=".75" stroke="#8e999e" stroke-width=".4"/>
  </g>`;
  const b = bridge / 2;
  return `<g fill="none">${side(-1)}${side(1)}<path d="M${-b - 0.6} ${-h * 0.3}Q0 ${-h * 0.3 - 8} ${b + 0.6} ${-h * 0.3}" stroke="${c}" stroke-width="${t + 0.5}"/></g>`;
}

function frameSide(length, color, thick) {
  const url = shot("sideShot", Number(length), color, !!thick);
  if (url) return `<image href="${url}" x="-6" y="-10" width="${Number(length) + 12}" height="52"/>`;
  const c = FRAME_COLORS[color] || FRAME_COLORS.black;
  return `<path d="M0 0H${length * 0.7}Q${length * 0.8} 0 ${length * 0.87} 6L${length * 0.97} 16" fill="none" stroke="${c}" stroke-width="${thick ? 4.4 : 2}" stroke-linecap="round"/>
    <path d="M${length * 0.76} .6Q${length * 0.82} 1.6 ${length * 0.87} 6L${length * 0.97} 16" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
    <rect x="-3" y="-3" width="6" height="6" rx="1" fill="${c}"/>`;
}

function frameWidth(size) { return size[0] * 2 + size[1] + 12; }

// 눈동자 사이를 63mm로 보고 안경의 크기, 위치, 기울기를 맞춥니다.
function portrait(m, cut, product) {
  const [[x1, y1], [x2, y2]] = m.eyes.map(([x, y]) => [m.x + x * m.w, m.y + y * m.w]);
  let glasses = "";
  if (cut) {
    const mm = Math.hypot(x2 - x1, y2 - y1) / 63, s = (mm * (cut.scale || 100)) / 100;
    const at = `translate(${(x1 + x2) / 2} ${(y1 + y2) / 2 + 2.5 * mm + (cut.y || 0)}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI}) scale(${s})`;
    const w = frameWidth(product.size);
    glasses = product.photo
      ? `<g transform="${at}" style="mix-blend-mode:multiply"><image href="${product.photo}" x="${-w / 2}" y="${-w / 2}" width="${w}" height="${w}"/></g>`
      : `<g transform="${at}" style="filter:drop-shadow(0 1.6px 1.4px rgb(30 12 4 / .45))">${frameFront(product.size, cut.color, product.thick, true)}</g>`;
  }
  return `<svg viewBox="0 0 400 480" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${m.name}">
    <rect width="400" height="480" fill="#fff"/><image href="${photo(m.src, m.px)}" x="${m.x}" y="${m.y}" width="${m.w}" height="${m.w * m.ratio}"/>${glasses}
  </svg>`;
}

// 측면·상세 사진은 배경을 그대로 두고 크기만 줄입니다. 다시 그리므로 위치 정보(EXIF)도 빠집니다.
async function shrinkPhoto(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
  const cv = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  const cx = cv.getContext("2d");
  cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.8);
}

// 사진을 줄이고, 가장자리와 비슷한 색의 배경을 지운 뒤 제품만 남깁니다.
async function preparePhoto(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const cv = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.drawImage(bmp, 0, 0, w, h);
  const img = cx.getImageData(0, 0, w, h), d = img.data;
  const seen = new Uint8Array(w * h), stack = [];
  const corners = [0, w - 1, (h - 1) * w, h * w - 1];
  const bg = [0, 1, 2].map((c) => corners.reduce((sum, p) => sum + d[p * 4 + c], 0) / 4);
  const isBg = (p) => d[p * 4 + 3] < 20 || Math.hypot(d[p * 4] - bg[0], d[p * 4 + 1] - bg[1], d[p * 4 + 2] - bg[2]) < 48;
  const push = (p) => { if (!seen[p] && isBg(p)) { seen[p] = 1; stack.push(p); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop(), x = p % w;
    d[p * 4 + 3] = 0;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < w * (h - 1)) push(p + w);
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let p = 0; p < w * h; p++) if (d[p * 4 + 3] > 20) {
    const x = p % w, y = (p / w) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (x1 < 0) throw new Error("제품을 찾지 못함");
  cx.putImageData(img, 0, 0);
  const out = Object.assign(document.createElement("canvas"), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  out.getContext("2d").drawImage(cv, -x0, -y0);
  return out.toDataURL("image/png");
}
