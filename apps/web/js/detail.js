// 긴 상세페이지와 디자인.
// 순서: 대표 사진, 브랜드 한 줄, 착용컷, 특징, 색상, 확대, 치수, 구성품, 사양, 거래 조건, 문의.
// 디자인(색, 글꼴, 여백, 사진 배치)은 정해진 시안이 없고 제품마다 S.look에 하나씩 둡니다. 없으면 LOOK0을 씁니다.
// AI가 HTML까지 만들었으면 상세페이지는 free.js가 그리고, 여기 값은 카탈로그와 QR에 씁니다.

const MAX_EXTRA = 10; // 정면 사진 말고 더 올릴 수 있는 사진 수

/* 1. 디자인 */
const LOOK0 = { bg: "#ffffff", tint: "#f4f2ed", ink: "#111111", accent: "#c2a163", dark: "#111111", font: "serif", air: "normal", hero: "full", feat: "rows", wear: "stack" };
const LOOK_SET = { font: ["sans", "serif", "dodum", "batang"], air: ["tight", "normal", "wide"], hero: ["full", "title", "split"], feat: ["rows", "cards"], wear: ["stack", "grid"] };
const LOOK_AIR = { tight: 6, normal: 9, wide: 13 }; // 구역 위아래 여백 (페이지 너비의 %)
const lookLum = (c) => { const [r, g, b] = rgbOf(c).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const lookGap = (a, b) => { const x = lookLum(a), y = lookLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const lookMix = (a, b, k) => { const x = rgbOf(a), y = rgbOf(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
// 공유 링크와 AI의 답은 믿지 않고, 아는 값만 받습니다
function cleanLook(x) {
  if (!x || typeof x !== "object") return null;
  const out = {};
  for (const [k, v] of Object.entries(LOOK0)) out[k] = LOOK_SET[k] ? (LOOK_SET[k].includes(x[k]) ? x[k] : v) : /^#[0-9a-f]{6}$/i.test(x[k]) ? x[k] : v;
  return out;
}
// 글자가 잘 안 보이는 색이면 보이는 색이 될 때까지 글자색 쪽으로 옮깁니다
function readable(c, bgs, ink) {
  for (let k = 0; k <= 10; k++) { const m = lookMix(c, ink, k / 10); if (bgs.every((b) => lookGap(m, b) >= 4.5)) return m; }
  return ink;
}
function lookOf(p = S) {
  const l = cleanLook(p.look) || LOOK0, black = "#111111", white = "#ffffff", best = (bg) => (lookGap(white, bg) >= lookGap(black, bg) ? white : black);
  const ink = lookGap(l.ink, l.bg) >= 7 ? l.ink : best(l.bg), tint = lookGap(ink, l.tint) >= 5 ? l.tint : lookMix(l.bg, ink, 0.05);
  return { ...l, ink, tint, sub: readable(lookMix(ink, l.bg, 0.35), [l.bg, tint], ink), line: lookMix(ink, l.bg, 0.83), say: readable(l.accent, [l.bg, tint], ink), on: best(l.dark),
    pic: lookLum(tint) > 0.5 ? tint : "#f1f1ef" }; // 안경 사진 바탕은 늘 밝게 (어두우면 검은 테가 안 보임)
}
const lookPal = () => { const l = lookOf(); return { bg: l.bg, ink: l.ink, sub: l.sub, tint: l.tint, line: l.line, accent: l.accent, dark: l.dark, on: l.on }; };
const lookStyle = (l) => `--pb:${l.bg};--pt:${l.tint};--pi:${l.ink};--ps:${l.sub};--pl:${l.line};--pa:${l.say};--pd:${l.dark};--po:${l.on};--pp:${l.pic};--pair:${LOOK_AIR[l.air]}cqw;--pf:${FONTS.find((f) => f[0] === l.font)[2].replace(/"/g, "'")}`;
const packLook = (p) => { const l = cleanLook(p.look); return l ? Object.keys(LOOK0).map((k) => l[k]) : 0; };
const unpackLook = (d) => (Array.isArray(d) ? cleanLook(Object.fromEntries(Object.keys(LOOK0).map((k, i) => [k, d[i]]))) : null);

/* 2. 사진 */
const picsOf = (...kinds) => S.extra.filter((x) => kinds.includes(x.kind)).map((x) => x.src);
// 정면 사진에서 그림이 촘촘한 곳(테, 다리, 코받침)을 찾아 크게 자릅니다. 빈 배경만 잘리는 일을 막습니다.
// n: 몇 장, part: 사진 너비에서 한 장이 차지하는 비율. 처음에는 빈 목록을 주고, 다 자르면 다시 그립니다.
const cropBox = new Map();
let cropTimer = 0;
function autoCrops(n, part) {
  const src = S.photo || (Object.hasOwn(SAMPLES, S.a.photo || "") ? samplePhoto(S.a.photo, 1600) : "");
  if (n < 1 || !src) return [];
  const key = [src.length, src.slice(-120), n, part].join();
  if (cropBox.has(key)) return cropBox.get(key);
  cropBox.set(key, []);
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const w = 160, h = Math.max(8, Math.round((img.height / img.width) * w)), cut = (x, y, cw, ch, tw, th) => { const cv = Object.assign(document.createElement("canvas"), { width: tw, height: th }); cv.getContext("2d").drawImage(img, x, y, cw, ch, 0, 0, tw, th); return cv; };
    const d = cut(0, 0, img.width, img.height, w, h).getContext("2d").getImageData(0, 0, w, h).data;
    const tone = (x, y) => { const i = (y * w + x) * 4, a = d[i + 3] / 255; return (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * a + 255 * (1 - a); };
    const side = Math.round(w * part), tall = Math.min(side, h), all = [];
    for (let y = 0; y <= h - tall; y += 4) for (let x = 0; x <= w - side; x += 4) {
      let score = 0;
      for (let v = y; v < y + tall - 1; v++) for (let u = x; u < x + side - 1; u++) { const s = Math.abs(tone(u, v) - tone(u + 1, v)) + Math.abs(tone(u, v) - tone(u, v + 1)); if (s > 24) score += 1 - Math.hypot((u - x) / side - 0.5, (v - y) / tall - 0.5) * 0.8; } // 가운데에 올수록 높게
      all.push([score, x, y]);
    }
    all.sort((p, q) => q[0] - p[0]);
    const got = [];
    for (let room = 0.75; got.length < n && room > 0.1; room -= 0.15) for (const c of all) if (got.length < n && got.every((g) => Math.hypot(g[1] - c[1], g[2] - c[2]) >= side * room)) got.push(c); // 서로 덜 겹치게
    const k = img.width / w;
    cropBox.set(key, got.map(([, x, y]) => cut(x * k, y * k, side * k, tall * k, Math.round(side * k), Math.round(tall * k)).toDataURL("image/webp", 0.9)));
    clearTimeout(cropTimer); cropTimer = setTimeout(cropDone, 60);
  };
  img.src = src;
  return [];
}
function cropDone() {
  if (ED.text || ED.busy) { cropTimer = setTimeout(cropDone, 400); return; }
  if (["page", "buyer", "share", "detail"].includes(view || S.step)) render();
}

// 구역마다 빠진 사진. 편집 화면에만 "사진 넣기" 칸으로 보이고, 판매처가 보는 화면에는 나오지 않습니다.
const SLOTS = {
  wear: ["wear", "착용 사진", "얼굴에 쓴 사진이 있으면 크기와 어울림이 바로 보입니다.", 1],
  moodslot: ["mood", "분위기 사진", "브랜드 한 줄 뒤에 크게 깔립니다.", 1],
  colors: ["color", "색상별 사진", "파는 색을 한 장씩 올려 주세요."],
  pack: ["case", "구성품·케이스 사진", "케이스, 안경닦이처럼 함께 보내는 것을 찍어 주세요."],
};
const slotHTML = (name) => { const [, t, why, ai] = SLOTS[name]; return `<section class="${name} slot"><p class="slot-t">${t}</p><p class="slot-x">${why} 비워 두면 판매처에는 보이지 않습니다.</p><p class="slot-add">사진 넣기</p>${ai ? `<p class="slot-ai">AI로 한 장 만들기</p>` : ""}</section>`; };
// 편집 화면의 빈칸을 눌렀을 때
function slotClick(id) {
  const [sec, at] = id.split("/"), s = SLOTS[sec];
  if (!s || !baseOf("page")[0].slots.includes(sec)) return false;
  if (at === "p2") addPhotos(s[0]);
  if (at === "p3") openCut(s[0]);
  return true;
}
function addPhotos(kind) {
  const of = S;
  pickAny("image/*", true, async (files) => {
    const left = Math.max(0, MAX_EXTRA - of.extra.length), was = confirmed(of);
    if (files.length > left) alert(`추가 사진은 ${MAX_EXTRA}장까지입니다. ${left ? `앞의 ${left}장만 넣습니다.` : "제품 정보에서 먼저 빼 주세요."}`);
    try {
      const got = await Promise.all([...files].slice(0, left).map(shrinkPhoto));
      of.extra = [...of.extra, ...got.map((src) => ({ src, kind }))];
      if (was) of.okInfo = infoKey(of); // 사진만 더한 것이라 정보 확인은 이어집니다. 홍보물 승인은 다시 받습니다.
    } catch { alert("사진을 열지 못했습니다. JPG나 PNG를 올려 주세요."); }
    render();
  });
}
const photoKindsHTML = () => `<p>구역별 사진 (추가 ${S.extra.length}/${MAX_EXTRA})</p><div class="ed-kinds">${PHOTO_KINDS.map(([k, t]) => { const n = picsOf(k).length; return `<button type="button" data-slot="${k}"${S.extra.length >= MAX_EXTRA ? " disabled" : ""}><b>${t}</b><small${n ? ' class="on"' : ""}>${n ? n + "장" : "없음"}</small></button>`; }).join("")}</div><p>AI로 한 장 만들기</p><div class="ed-kinds">${Object.entries(CUT_KINDS).map(([k, t]) => `<button type="button" data-cutmake="${k}"${S.extra.length >= MAX_EXTRA ? " disabled" : ""}><b>${t}</b></button>`).join("")}</div>`;

/* 3. 치수 그림. 모양은 크기를 보여 주려는 것이고 실제 테와 다를 수 있습니다. */
function sizeSVG() {
  const [l, b, t] = size(), c = lookOf(), k = 560 / (2 * l + b), flat = ["rect", "browline"].includes(S.a.shape), h = l * k * (flat ? 0.66 : 0.82), x = 450 - (l + b / 2) * k;
  const r = ["square", "rect", "poly", "browline", "cat", "aviator"].includes(S.a.shape) ? 40 : h / 2;
  const lens = (at) => `<rect x="${at}" y="70" width="${l * k}" height="${h}" rx="${r}" fill="none" stroke="${c.ink}" stroke-width="5"/>`;
  const y2 = 70 + h + 46, yt = y2 + 130, tw = Math.min(700, t * 4.2), tx = 450 - tw / 2, x2 = x + l * k, x3 = x2 + b * k, y = 70 + h * 0.36;
  const dim = (a, z, at, n) => `<path d="M${a} ${at - 9}v18M${a} ${at}H${z}M${z} ${at - 9}v18" stroke="${c.say}" stroke-width="2" fill="none"/><text x="${(a + z) / 2}" y="${at + 38}" text-anchor="middle" fill="${c.ink}" font-size="26" font-weight="600" font-family="Pretendard, 'Malgun Gothic', sans-serif">${n} mm</text>`;
  const H = Math.round(yt + 120);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 ${H}" width="900" height="${H}" role="img" aria-label="${l}-${b}-${t} mm">${lens(x)}${lens(x3)}<path d="M${x2} ${y}Q450 ${y - 40} ${x3} ${y}M${x} ${y}h-26M${x3 + l * k} ${y}h26" fill="none" stroke="${c.ink}" stroke-width="5" stroke-linecap="round"/>${dim(x, x2, y2, l)}${dim(x2, x3, y2, b)}<path d="M${tx} ${yt}h${tw * 0.77}q${tw * 0.09} 0 ${tw * 0.13} 22l${tw * 0.1} 30" fill="none" stroke="${c.ink}" stroke-width="6" stroke-linecap="round"/>${dim(tx, tx + tw, yt + 68, t)}</svg>`;
}

/* 4. 상세페이지. slots: 빠진 사진 칸도 그립니다 (편집 화면) */
function pointsOf(x) {
  const a = S.a, [lw, b] = size(), pride = a.pride || [];
  return (x.points || [
    pride.includes("light") && x.w && [`Light to wear: ${x.w[0]}`, `가벼운 착용감: ${x.w[1]}`],
    pride.includes("flex") && ["Flexible temples", "탄성이 좋은 다리"],
    a.size && [`${b} mm bridge, ${lw} mm lens width`, `브릿지 ${b}mm, 렌즈폭 ${lw}mm`],
  ]).filter(Boolean).slice(0, 4);
}
function pageHTML(korean, slots) {
  const made = freeOn() ? freeHTML(korean) : ""; // AI가 만든 디자인 (free.js)
  if (made) return made;
  const a = S.a, P = S.page, x = pageText(), l = lookOf();
  const mark = (s) => (S.step === "page" && S.changed.includes(s) ? " changed" : "");
  const img = (src, alt) => `<img src="${src}" alt="${esc(alt)}">`;
  const sec = (name, html) => `<section class="${name}${mark(name)}">${html}</section>`;
  const gap = (name) => (slots ? slotHTML(name) : "");
  const aiNote = (srcs) => (S.extra.some((e) => e.ai && srcs.includes(e.src)) ? `<div class="ainote">${line("Images created with AI. The actual product may differ.", "AI로 만든 이미지입니다. 실제 제품과 다를 수 있습니다.")}</div>` : "");

  const wears = S.extra.filter((x) => x.kind === "wear").sort((p, q) => (q.cut === "half") - (p.cut === "half")).map((x) => x.src), moods = picsOf("mood"), colorPics = picsOf("color"), cases = picsOf("case");
  const mood = moods[0] || (wears.length >= 3 ? wears.pop() : ""), moodNote = aiNote([mood]);
  const points = pointsOf(x);
  // 특징 사진: 올린 45도·측면 사진부터, 모자라면 정면 사진을 잘라 씁니다. 남은 사진은 확대 구역으로 보냅니다.
  const side = picsOf("a45", "side", ""), shown = [...side, ...autoCrops(points.length - side.length, 0.5)].slice(0, points.length);
  const near = [...picsOf("zoom"), ...side.slice(points.length), ...moods.slice(1)], close = near.length > 1 ? near : [...near, ...autoCrops(3, 0.3)].slice(0, 3);

  const pic = `<div class="heropic">${productImage("Product photo")}</div>`;
  const text = `<div class="herotext"><p class="name">${esc(a.name || "Brand and model")}</p>${line(...(P.short ? x.short : x.lead), "h2")}${x.sub && !P.short ? line(x.sub, x.subKo) : ""}<a class="cta" href="#contact">Request a sample</a></div>`;
  return `<article class="page ${korean ? "korean" : ""} ${P.minimal ? "minimal" : ""} ${P.big ? "big" : ""}" lang="en" style="${lookStyle(l)}">
    <section class="hero h-${l.hero}${mark("hero")}">${l.hero === "title" ? text + pic : pic + text}</section>
    ${x.maker.length || mood ? sec(mood ? "mood over" : "mood", `${mood ? img(mood, "Lifestyle") + '<i class="shade"></i>' : ""}<div class="msay">${x.maker.map((m, i) => line(m[0], m[1], i ? "p" : "h2")).join("")}</div>${mood ? moodNote : ""}`) : ""}
    ${mood ? "" : gap("moodslot")}
    ${bprofKeys().length ? sec("binfo", BPROF.filter(([k]) => bprofText(k)).map(([k, , en, , , ]) => `<div class="bp">${line(en, BPROF.find((x) => x[0] === k)[1], "h3")}<div class="bp-body">${bprofBody(k)}</div></div>`).join("")) : ""}
    ${wears.length ? sec(`wear w-${l.wear}`, `${wears.map((s) => img(s, "Worn")).join("")}${aiNote(wears)}`) : gap("wear")}
    ${points.length ? `<section class="design f-${l.feat}${mark("design")}">${line("Design and fit", "디자인과 착용감", "h3")}${points.map((p, i) => `<div class="feat">${shown[i] ? img(shown[i], "Product detail") : ""}<div class="ft"><p class="no">0${i + 1}</p><div class="pt">${line(p[0], p[1])}</div></div></div>`).join("")}${aiNote(shown)}</section>` : ""}
    ${colorPics.length ? sec("colors", `${line("Colors", "색상", "h3")}${x.colors.length ? line(x.colors.map((c) => c[0]).join(" / "), x.colors.map((c) => c[1]).join(" / ")) : ""}<div class="two">${colorPics.map((s) => img(s, "Color option")).join("")}</div>`) : x.colors.length > 1 ? gap("colors") : ""}
    ${close.length ? sec("zoom", `${line("Up close", "자세히 보기", "h3")}<div class="two first">${close.map((s) => img(s, "Close-up")).join("")}</div>${aiNote(close)}`) : ""}
    ${a.size ? sec("size", `${line("Size", "치수", "h3")}<div class="dims">${sizeSVG()}</div>${line("Drawing shows measurements only.", "크기를 보여 주는 그림이며 실제 테 모양과 다를 수 있습니다.")}`) : ""}
    ${cases.length ? sec("pack", `${line("What's included", "구성품", "h3")}<div class="two">${cases.map((s) => img(s, "What's included")).join("")}</div>`) : gap("pack")}
    ${sec("specs", `${line("Key specs", "핵심 사양", "h3")}<dl>${x.specs}${a.origin === "ok" ? row("Country of origin", "원산지", "Korea", "한국") : ""}</dl>`)}
    ${sec("terms", `${line("Wholesale terms", "거래 조건", "h3")}<dl>${x.terms}</dl>`)}
    ${sec("contact", `${line("Request a sample", "샘플 문의", "h3")}<p>${a.email ? `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : "Email address needed"}</p>`)}
  </article>`;
}
