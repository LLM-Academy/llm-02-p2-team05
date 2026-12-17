// 인쇄용 카탈로그를 확인한 브랜드·제품 정보로 직접 짜서 그립니다. 한 장(.sheet)이 가로 1200×849, PDF 한 쪽입니다.
// 색과 모양(표지 배치, 제목 글꼴)은 AI가 고릅니다. 값이 없는 칸은 만들지 않습니다.
// 기획: docs/plan/20261215_catalog_bulk_upload_v1.md
let catAiBusy = false, catAiErr = "";

// 예시로 쓰는 다섯 가지 모양(prompts/catalog.md의 a~e). 실제 구성은 브랜드·그룹·제품에 따라 catalog_fit.js가 정합니다. 그리고 AI가 색을 안 줬을 때 쓰는 색
const CAT_STYLES = {
  a_swiss_mono: { cover: "split", serif: false, main: "#1c2326", accent: "#8a6a2f", paper: "#f4f5f3" },
  b_cobalt_pop: { cover: "band", serif: false, main: "#1f3fd1", accent: "#ff5fa2", paper: "#f7f8ff" },
  c_night_spec: { cover: "dark", serif: true, main: "#14171c", accent: "#c9a96e", paper: "#f6f5f2" },
  d_wear_story: { cover: "split", serif: true, main: "#3d4a36", accent: "#7d8c6e", paper: "#f5f1ea" },
  e_terra_index: { cover: "band", serif: true, main: "#3a2116", accent: "#b4532a", paper: "#f8efe7" },
};
const CAT_FONTS = `<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700;800&display=swap">`;
const COLOR_HEX = { black: "#111111", silver: "#c0c4c8", brown: "#7a5236", gold: "#c9a54a", navy: "#1f2f5a" };
// AI가 고른 색이 옅어 글이 안 읽히면 읽힐 만큼만 고쳐 씁니다
function catLook() {
  const c = catNow(), P = catLayout(), base = { ...(CAT_STYLES[P.tpl] || CAT_STYLES.a_swiss_mono), cover: P.cover, serif: P.title === "serif" }, got = c.design?.colors || {};
  const until = (color, on, ink, gap) => { let out = color; for (let k = 1; k <= 10 && lookGap(out, on) < gap; k++) out = lookMix(color, ink, k / 10); return out; };
  const paper = until(got.paper || base.paper, "#111111", "#ffffff", 13), main = until(got.main || base.main, "#ffffff", "#111111", 8), accent = got.accent || base.accent;
  return { ...base, paper, main, accent, text: until(accent, paper, "#111111", 4), onAccent: lookGap(accent, "#ffffff") >= lookGap(accent, "#111111") ? "#ffffff" : "#111111", line: lookMix(main, paper, 0.82), soft: lookMix(main, paper, 0.3), title: base.serif ? "'Nanum Myeongjo',serif" : '"Pretendard","Malgun Gothic",sans-serif' };
}

// 안경테 크기 표기: 렌즈 폭 □ 코 너비 - 다리 길이
const catBoxSize = (size) => { const m = String(size || "").match(/^\s*(\d+)\D+(\d+)\D+(\d+)/); return m ? `${m[1]} □ ${m[2]} - ${m[3]}` : String(size || ""); };
const catWithStyle = (html, fit) => String(html || "").replace(/^\s*<(\w+)/, `<$1 style="display:block;width:100%;height:100%;object-fit:${fit}"`);

function catBook() {
  if (catNow().design?.pages) return catFreshBook(); // AI가 틀 없이 처음부터 짠 카탈로그 (서버 catalog_fresh)
  const c = catNow(), L = catLook(), P = catLayout(), ai = c.ai || {}, list = catItems(), e = esc;
  const brand = catSay("title"), motto = catMotto(), story = catStory();
  const year = (catShown("year").match(/\d{4}/) || [""])[0], email = catShown("email"), points = (c.points ? catPoints() : ai.features || []).slice(0, 4), wear = catWearPics();
  const cover = list.find((p) => p.id === c.cover) || list[0];
  const pic = (p) => catWithStyle(withProduct(p, () => productImage("")), "contain");
  const photo = (x) => catWithStyle(`<img src="${e(x.src)}" alt="착용 사진">`, "cover").replace("object-fit:cover", "object-fit:cover;object-position:50% 25%"), aiNote = (xs) => (xs.some((x) => x.ai) ? `<div class="aimark">${CF_AI_NOTE}</div>` : "");
  const line = catLine, face = L.cover === "photo" ? wear[0] : null, left = face ? wear.slice(1) : wear, beside = left[0], more = left.slice(1); // 표지 → 브랜드 쪽 → 착용 쪽 차례로 나눠 씁니다
  const dots = (p) => (p.a.colors || []).map((k) => `<span class="dot" style="background:${COLOR_HEX[k] || "#999999"}"></span>`).join("");
  const facts = (p) => [["소재", catFact(p, "material")], ["모양", catFact(p, "shape")], ["무게", catFact(p, "weight")], ["색상", catFact(p, "colors")]].filter(([, v]) => v);
  const rows = (p) => `<div class="facts">${facts(p).map(([k, v]) => `<div class="row"><span class="k">${k}</span><span class="v">${e(v)}</span>${k === "색상" ? `<span class="dots">${dots(p)}</span>` : ""}</div>`).join("")}</div>`;
  const sheets = [], secs = { brand: [], wear: [], goods: [], terms: [] };

  // 1. 표지
  sheets.push(`<section class="sheet cover ${L.cover}"><div class="shot">${face ? photo(face) : cover ? pic(cover) : ""}</div><div class="face"><div class="rule"></div><div class="name" style="font-size:${Math.min(96, Math.floor(720 / Math.max(5, brand.length)))}px">${e(brand)}</div>${motto ? `<div class="motto">${e(motto)}</div>` : ""}<div class="foot">${[ai.collection, year ? `${year}년부터` : ""].filter(Boolean).map((x) => `<span>${e(x)}</span>`).join("")}</div></div>${face ? aiNote([face]) : ""}</section>`);

  // 2. 브랜드와 내세우는 점. 착샷이 있으면 오른쪽 절반을 채웁니다
  if (motto || story || points.length || beside) {
    const words = `<div class="words"><div class="head">${e(motto || brand)}</div>${story ? `<div class="story">${e(story)}</div>` : ""}${points.length ? `<div class="points">${points.map((x) => `<div class="point">${e(x)}</div>`).join("")}</div>` : ""}</div>`;
    secs.brand.push(`<section class="sheet about">${words}${beside ? `<div class="wear">${photo(beside)}</div>${aiNote([beside])}` : `<div class="wear frame">${cover ? pic(list[1] || cover) : ""}</div>`}</section>`);
  }

  // 2-2. 브랜드 상세 소개: 연혁, 만드는 생각, 공장, 만드는 순서, 품질. 대표가 적은 글을 그대로 싣습니다 (brand_profile.js)
  const bp = BPROF.filter(([k]) => bprofText(k));
  if (bp.length) {
    const block = ([k, name]) => { const ls = bprofCut(k); const body = k === "history" ? ls.map((l) => { const y = bprofYear(l); return `<div class="tl"><b>${y ? e(y[0]) : ""}</b><span>${e(y ? y[1] : l)}</span></div>`; }).join("")
      : k === "process" ? ls.map((l, i) => `<div class="tl"><b>${String(i + 1).padStart(2, "0")}</b><span>${e(bprofStep(l))}</span></div>`).join("") : ls.map((l) => `<p>${e(l)}</p>`).join(""); return `<div class="bp"><div class="t">${e(name)}</div>${body}</div>`; };
    const side = (keys) => { const xs = bp.filter(([k]) => keys.includes(k)); return xs.length ? `<div class="col">${xs.map(block).join("")}</div>` : ""; };
    secs.brand.push(`<section class="sheet bprof">${side(["history", "philosophy"])}${side(["factory", "process", "quality"])}</section>`);
  }

  // 2-3. 나머지 착용 사진. full: 한 장에 두 장까지 크게, mosaic: 다섯 장까지 크기를 섞어, strip: 네 장까지 나란히
  const each = { full: 2, mosaic: 5, strip: 4 }[P.shots];
  for (let i = 0; i < more.length; i += each) {
    const xs = more.slice(i, i + each), say = i ? "" : ai.wear || "";
    secs.wear.push(`<section class="sheet worn ${P.shots} n${xs.length}"><div class="pics">${xs.map((x, k) => `<div class="p p${k + 1}">${photo(x)}</div>`).join("")}</div>${say ? `<div class="cap">${e(say)}</div>` : ""}${aiNote(xs)}</section>`);
  }

  // 3. 제품. 그룹이나 AI가 정하지 않았으면 6개까지는 한 장에 2개씩 크게, 많으면 4개씩
  const per = Number(P.goods);
  for (let i = 0; i < list.length; i += per) {
    const cards = list.slice(i, i + per).map((p) => `<div class="card"><div class="shot">${pic(p)}</div><div class="info"><div class="model">${e(p.a.name || "")}</div>${line(p) ? `<div class="say">${e(line(p))}</div>` : ""}${p.a.size ? `<div class="size">${e(catBoxSize(p.a.size))}</div>` : ""}${rows(p)}</div></div>`);
    secs.goods.push(`<section class="sheet goods per${per}">${cards.join("")}</section>`);
  }

  // 4. 한눈에 비교, 거래 조건, 연락처
  const same = (k) => { const v = list.map((p) => catFact(p, k)); if (v.every((x) => !x)) return ""; return new Set(v).size === 1 ? v[0] : "모델마다 다르므로 문의 바랍니다"; };
  const terms = [["최소 주문", same("moq")], ["납기", same("lead")], ["샘플", same("sample")], ["도매가", "문의 바랍니다"]].filter(([, v]) => v);
  for (let i = 0; i < list.length; i += 12) {
    const part = list.slice(i, i + 12);
    const table = `<div class="lineup"><div class="h">전체 모델</div><div class="tr th"><span>모델</span><span>소재</span><span>크기</span><span>무게</span></div>${part.map((p) => `<div class="tr"><span>${e(p.a.name || "")}</span><span>${e(catFact(p, "material"))}</span><span>${e(catBoxSize(p.a.size))}</span><span>${p.a.weight ? e(`${p.a.weight}g`) : ""}</span></div>`).join("")}</div>`;
    const deal = i ? "" : `<div class="deal"><div class="h">거래 조건</div>${terms.map(([k, v]) => `<div class="term"><span class="k">${k}</span><span>${e(v)}</span></div>`).join("")}<div class="end">${e(catSay("end"))}</div><div class="who">${e(brand)}</div>${email ? `<div class="mail">${e(email)}</div>` : ""}</div>`;
    secs.terms.push(`<section class="sheet last">${table}${deal}</section>`);
  }
  sheets.push(...P.order.flatMap((k) => secs[k]));

  const T = L.title;
  const css = `body{margin:0;background:#8a8a8a;width:1200px;font-family:"Pretendard","Malgun Gothic",sans-serif;color:${L.main};line-height:1.5;word-break:keep-all}
.sheet{width:1200px;height:849px;margin:0 auto 16px;overflow:hidden;position:relative;display:flex;background:${L.paper};box-sizing:border-box}
.sheet div{box-sizing:border-box}
.cover .face{display:flex;flex-direction:column;justify-content:flex-end;background:${L.main};color:#ffffff;padding:64px 56px}
.cover .rule{width:72px;height:8px;background:${L.accent};margin-bottom:28px}
.cover .name{font-family:${T};font-weight:800;line-height:1.05;letter-spacing:-1px;white-space:nowrap}
.cover .motto{font-size:24px;line-height:1.5;margin-top:18px}
.cover .foot{display:flex;gap:28px;margin-top:40px;font-size:15px;opacity:.75}
.cover .shot{background:#ffffff;padding:56px;display:flex;align-items:center}
.cover.split .face{order:1;width:480px}
.cover.split .shot{order:2;width:720px;height:849px}
.cover.band,.cover.dark{flex-direction:column}
.cover.band .shot{width:1200px;height:520px;padding:40px 240px}
.cover.band .face{width:1200px;height:329px;padding:36px 64px}
.cover.dark{background:${L.main}}
.cover.dark .shot{width:1056px;height:500px;margin:56px auto 0;border-top:8px solid ${L.accent}}
.cover.dark .face{width:1200px;height:293px;padding:30px 72px}
.cover.dark .rule{display:none}
.cover.photo .shot{position:absolute;left:0;top:0;width:1200px;height:849px;padding:0}
.cover.photo .face{position:absolute;left:0;bottom:0;width:560px;min-height:300px;padding:44px 48px}
.aimark{position:absolute;right:16px;bottom:12px;padding:3px 9px;background:rgba(0,0,0,.55);color:#ffffff;font-size:12px}
.worn .pics{width:1200px;height:849px;display:grid;gap:12px;padding:48px}
.worn .p{min-width:0;min-height:0;overflow:hidden}
.worn.full .pics{padding:0;gap:0;grid-auto-flow:column;grid-auto-columns:1fr}
.worn.strip .pics{padding:150px 48px 110px;grid-auto-flow:column;grid-auto-columns:1fr}
.worn.mosaic .pics{grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(2,minmax(0,1fr))}
.worn.mosaic .p{grid-row:span 2;grid-column:span 2}
.worn.mosaic.n1 .p{grid-column:span 4}
.worn.mosaic.n3 .p2,.worn.mosaic.n3 .p3,.worn.mosaic.n4 .p2{grid-row:span 1}
.worn.mosaic.n4 .p3,.worn.mosaic.n4 .p4,.worn.mosaic.n5 .p2,.worn.mosaic.n5 .p3,.worn.mosaic.n5 .p4,.worn.mosaic.n5 .p5{grid-row:span 1;grid-column:span 1}
.worn .cap{position:absolute;left:48px;top:48px;padding:12px 18px;background:${L.main};color:#ffffff;font-family:${T};font-size:24px;font-weight:700}
.about .words{width:600px;padding:80px 64px;display:flex;flex-direction:column;justify-content:center}
.about .head{font-family:${T};font-size:40px;font-weight:800;line-height:1.3}
.about .story{font-size:18px;line-height:1.8;margin-top:24px;color:${L.soft}}
.about .points{margin-top:44px;border-top:2px solid ${L.main}}
.about .point{font-size:22px;font-weight:700;padding:18px 0;border-bottom:1px solid ${L.line}}
.about .wear{width:600px;height:849px;background:#ffffff}
.about .wear.frame{padding:60px}
.bprof{padding:56px 64px;gap:56px}
.bprof .col{flex:1;display:flex;flex-direction:column;gap:22px;overflow:hidden}
.bprof .t{font-family:${T};font-size:22px;font-weight:800;padding-bottom:8px;margin-bottom:8px;border-bottom:2px solid ${L.main}}
.bprof p{font-size:15px;line-height:1.7;margin:0 0 6px;color:${L.soft}}
.bprof .tl{display:grid;grid-template-columns:64px 1fr;gap:10px;font-size:15px;line-height:1.6;padding:6px 0;border-bottom:1px solid ${L.line}}
.bprof .tl b{font-weight:800}
.goods .card{display:flex;background:${L.paper}}
.goods .shot{background:#ffffff}
.goods .model{font-family:${T};font-weight:800;line-height:1.3}
.goods .say{color:${L.soft};margin-top:6px}
.goods .size{font-weight:700;color:${L.text};letter-spacing:1px}
.goods .facts .row{display:flex;align-items:center;gap:16px;border-bottom:1px solid ${L.line}}
.goods .facts .k{width:48px;color:${L.soft}}
.goods .facts .v{flex:1}
.goods .dot{display:inline-block;width:16px;height:16px;border-radius:50%;margin-left:6px;box-shadow:0 0 0 1px rgba(0,0,0,.2)}
.per1 .card{width:1200px;height:849px}
.per1 .shot{width:720px;height:849px;padding:72px}
.per1 .info{width:480px;padding:64px 56px;display:flex;flex-direction:column;justify-content:center}
.per1 .model{font-size:44px}
.per1 .say{font-size:20px;margin-top:12px}
.per1 .size{font-size:40px;margin:36px 0 20px}
.per1 .facts .row{padding:14px 0;font-size:18px}
.per2 .card{width:600px;height:849px;flex-direction:column;border-right:1px solid ${L.line}}
.per2 .shot{width:599px;height:430px;padding:40px}
.per2 .info{padding:32px 48px}
.per2 .model{font-size:32px}
.per2 .say{font-size:17px}
.per2 .size{font-size:40px;margin:20px 0 14px}
.per2 .facts .row{padding:11px 0;font-size:16px}
.goods.per4{flex-wrap:wrap}
.per4 .card{width:600px;height:424px;border-right:1px solid ${L.line};border-bottom:1px solid ${L.line}}
.per4 .shot{width:270px;height:423px;padding:20px}
.per4 .info{width:329px;padding:32px 28px}
.per4 .model{font-size:22px}
.per4 .say{font-size:14px}
.per4 .size{font-size:25px;margin:14px 0 8px}
.per4 .facts .row{padding:6px 0;font-size:14px}
.last .lineup{width:760px;padding:72px 56px}
.last .h{font-family:${T};font-size:28px;font-weight:800;margin-bottom:24px}
.last .tr{display:flex;gap:16px;padding:13px 0;border-bottom:1px solid ${L.line};font-size:16px}
.last .tr span{width:140px}
.last .tr span:first-child{width:220px;font-weight:700}
.last .th{font-size:13px;color:${L.soft};border-bottom:2px solid ${L.main}}
.last .deal{width:440px;height:849px;padding:72px 48px;background:${L.main};color:#ffffff;display:flex;flex-direction:column}
.last .term{display:flex;gap:20px;padding:13px 0;border-bottom:1px solid rgba(255,255,255,.25);font-size:17px}
.last .term .k{width:80px;opacity:.7}
.last .end{margin-top:auto;padding:18px 22px;background:${L.accent};color:${L.onAccent};font-weight:700;font-size:17px}
.last .who{font-family:${T};font-size:34px;font-weight:800;margin-top:32px}
.last .mail{font-size:17px;margin-top:6px}
@page{size:1200px 849px;margin:0}@media print{body{background:#ffffff}.sheet{margin:0;break-after:page}}`;
  return `<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><title>${e(brand)} 카탈로그</title>${CAT_FONTS}<style>${css}</style></head><body>${sheets.join("\n")}</body></html>`;
}

/* AI가 틀 없이 처음부터 짠 카탈로그. 서버가 쪽 HTML과 CSS(.cf 안으로 가둠)를 주고, 글은 data-slot 칸, 사진은 data-photo 이름만 달아 둡니다.
   여기서는 칸을 확인한 값으로 채우고, 값이 없는 칸과 빈 상자는 지웁니다. 서버: apps/server/src/agent/tasks.py catalog_fresh, 지시문 prompts/catalog_fresh.md */
function catFreshSlots(list) {
  const c = catNow(), ai = c.ai || {}, said = (x) => String(x || "").trim(), pts = (c.points ? catPoints() : ai.features || []);
  const slots = { title: catSay("title"), motto: catMotto(), story: catStory(), year: (catShown("year").match(/\d{4}/) || [""])[0], strengths: catShown("strengths"), email: catShown("email"), end: catSay("end"),
    collection: said(ai.collection), intro: said(ai.intro), brand_line: said(ai.brand_line), wear: said(ai.wear), feature1: pts[0], feature2: pts[1], feature3: pts[2] };
  list.forEach((p, i) => {
    const n = i + 1;
    slots[`p${n}.name`] = p.a.name || "이름 없는 제품"; slots[`p${n}.line`] = catLine(p);
    for (const k of ["shape", "material", "size", "weight", "colors", "moq", "lead", "sample", "price"]) slots[`p${n}.${k}`] = catFact(p, k);
  });
  return slots;
}
function catFreshPhotos(list) {
  const own = (p) => { const m = String(withProduct(p, () => productImage(""))).match(/<img\b[^>]*\bsrc="([^"]+)"/); return m ? m[1].replace(/&amp;/g, "&") : ""; }; // 그림(svg)뿐이면 사진이 없는 것으로 칩니다
  const photos = { cover: list[0] ? own(catItems().find((p) => p.id === catNow().cover) || list[0]) : "" };
  list.forEach((p, i) => { photos[`p${i + 1}`] = own(p); });
  catWearPics().slice(0, 8).forEach((x, i) => { photos[`wear${i + 1}`] = x.src; });
  return photos;
}
function catFreshBook() {
  const c = catNow(), d = c.design, list = catItems(), slots = catFreshSlots(list), photos = catFreshPhotos(list), brand = catSay("title"), e = esc;
  const sheet = (html) => {
    const box = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html").body;
    for (const el of [...box.querySelectorAll("[data-slot]")]) { const v = String(slots[el.getAttribute("data-slot")] ?? "").trim(); if (v) el.textContent = v; else el.remove(); }
    for (const img of [...box.querySelectorAll("img[data-photo]")]) { const v = photos[img.getAttribute("data-photo")]; if (v) { img.setAttribute("src", v); img.setAttribute("alt", ""); } else img.remove(); }
    // 글과 사진이 다 빠져 비어 버린 상자도 지웁니다 (안쪽부터)
    for (const el of [...box.querySelectorAll("*")].reverse()) if (!el.children.length && !el.textContent.trim() && !/^(img|br|hr|svg)$/i.test(el.tagName) && !el.hasAttribute("data-keep") && el.parentElement !== box) el.remove();
    return `<section class="sheet cf">${box.innerHTML}</section>`;
  };
  const css = `*{box-sizing:border-box}body{margin:0;background:#8a8a8a;font-family:"Pretendard","Malgun Gothic",sans-serif}
.sheet{width:1200px;height:849px;margin:0 auto 16px;overflow:hidden;position:relative;background:${d.colors?.paper || "#ffffff"};color:#111111}
.sheet img{display:block}
${d.css || ""}
@page{size:1200px 849px;margin:0}@media print{body{background:#ffffff}.sheet{margin:0;break-after:page}}`;
  return `<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><title>${e(brand)} 카탈로그</title>${CAT_FONTS}<style>${css}</style></head><body>${(d.pages || []).map((x) => sheet(x.html)).join("\n")}</body></html>`;
}
const catFilled = async () => catBook();

/* 편집 화면(editor.js)이 낱개 요소로 풀 수 있게, 틀의 CSS를 .fdcat 안에서만 듣게 바꿉니다. 앱의 class와 섞이지 않게 t- 를 붙입니다. */
function catFragment(html) {
  const doc = new DOMParser().parseFromString(html, "text/html"), sheet = new CSSStyleSheet();
  sheet.replaceSync([...doc.querySelectorAll("style")].map((x) => x.textContent).join("\n"));
  const scope = (s) => { const x = s.trim().replace(/\.([a-zA-Z_][\w-]*)/g, ".t-$1"); return /^(body|html|:root)$/.test(x) ? ".fdcat" : ".fdcat " + x; };
  const css = [...sheet.cssRules].filter((r) => r instanceof CSSStyleRule).map((r) => `${r.selectorText.split(",").map(scope).join(",")}{${r.style.cssText}}`).join("\n");
  for (const el of [...doc.body.querySelectorAll("*")]) {
    if (el.closest("svg")) continue;
    if (el.classList.length) el.className = [...el.classList].map((x) => "t-" + x).join(" ");
    // 글과 요소가 섞인 칸은 글 토막마다 따로 잡을 수 있게 감쌉니다
    if (el.children.length) for (const node of [...el.childNodes]) if (node.nodeType === 3 && node.nodeValue.trim()) { const span = doc.createElement("span"); node.replaceWith(span); span.append(node); }
  }
  const pages = [...doc.body.querySelectorAll(":scope > section")].map((x) => x.outerHTML).join("");
  return `<div class="fdcat"><style>.fdcat{width:1200px;font:16px/normal "Pretendard","Malgun Gothic",sans-serif;color:#111;text-align:left}${css}.fdcat .t-sheet{margin:0}</style>${pages}</div>`;
}
// 직접 고친 카탈로그를 한 파일로. 미리보기·PDF·HTML 받기에 같이 씁니다.
function catEditedDoc() {
  const rules = [...document.styleSheets].flatMap((x) => { try { return [...x.cssRules]; } catch { return []; } }).filter((r) => /\.cv-/.test(r.selectorText || "")).map((r) => r.cssText).join("\n");
  const pages = docOf("cata", true).map((p, i) => pageBox(p, i, false)).join("");
  return `<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><title>${esc(catSay("title"))} 카탈로그</title>${CAT_FONTS}<style>:root{--kr:"Pretendard","Malgun Gothic",sans-serif}*{box-sizing:border-box;margin:0;padding:0}body{background:#8a8a8a;width:1200px}${rules}.cv-page{width:1200px;margin:0 0 16px}@page{size:1200px 849px;margin:0}@media print{body{background:#fff}.cv-page{margin:0;break-after:page}}</style></head><body>${pages}</body></html>`;
}
async function catTplHTML() {
  ED.catBase = await catFilled();
  const only = catOnly; catOnly = null;
  const saved = catItems().map((p) => p.id).join(); catOnly = only; // 다른 제품 묶음이면 직접 고친 자리가 안 맞아 틀 그대로 씁니다
  return edited("cata") && (!only || only.join() === saved) ? catEditedDoc() : ED.catBase;
}

/* 직접 고치기: 상세페이지와 같은 편집 화면 */
async function catEditStart() {
  ED.catBase = await catFilled();
  Object.assign(ED, { cat: true, of: null, panel: "", zoom: 0 });
  $("#stage").innerHTML = ""; $("#full").scrollTop = 0;
  render();
}
function catEditDone() {
  Object.assign(ED, { cat: false, of: null, sel: [], panel: "" });
  render();
}

/* 오른쪽 미리보기: 틀을 채운 HTML을 그대로 보여 줍니다 */
function catTplView() {
  const c = catNow();
  queueMicrotask(catTplPaint);
  return `<div class="cat-bar"><h2>미리보기 <small>${c.design ? "" : "AI 생성 전 기본 디자인"}<span id="cat-pages"></span>${edited("cata") ? " · 직접 고침" : ""}</small></h2><span class="acts"><button type="button" class="sub" data-cat="edit">수정하기</button></span></div>
    <div class="cat-tpl"><iframe title="카탈로그 미리보기" id="cat-frame" sandbox="allow-same-origin allow-modals"></iframe></div>`;
}
let tplPainting = 0;
async function catTplPaint() {
  const f = $("#cat-frame");
  if (!f) return;
  const mine = ++tplPainting;
  try {
    const html = await catTplHTML();
    if (mine !== tplPainting || !f.isConnected) return;
    f.onload = () => { // 칸 폭에 맞춰 줄입니다
      const box = f.parentElement, h = f.contentDocument.documentElement.scrollHeight, k = box.clientWidth / 1200;
      Object.assign(f.style, { width: "1200px", height: h + "px", transform: `scale(${k})` });
      box.style.height = Math.ceil(h * k) + "px";
      f.dataset.ready = "1";
      const n = f.contentDocument.querySelectorAll(".sheet, .cv-page").length;
      if ($("#cat-pages")) $("#cat-pages").textContent = ` ${n}쪽`;
    };
    f.srcdoc = html;
  } catch (e) { f.replaceWith(Object.assign(document.createElement("p"), { className: "bf-err", textContent: e.message })); }
}
async function catTplPrint() { // 인쇄용 미리보기를 띄우고, 그려질 때까지 잠깐 기다립니다
  if (catNow().view !== "print") { catNow().view = "print"; save(); catPaint(); }
  for (let i = 0; i < 40 && $("#cat-frame") && !$("#cat-frame").dataset.ready; i++) await new Promise((r) => setTimeout(r, 100));
  $("#cat-frame")?.contentWindow.print();
}
async function catTplSave() {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([await catTplHTML()], { type: "text/html" })), download: `${(DB.site.name || "brand").replace(/[^\w가-힣-]+/g, "_")}_catalog.html` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* AI로 만들기: 확인한 브랜드·제품 정보와 표지 사진을 보내면 AI가 디자인(틀과 색)을 정하고 글을 씁니다 */
async function catPhoto(src) {
  if (!src) return "";
  try {
    const img = new Image();
    if (!src.startsWith("data:")) img.crossOrigin = "anonymous"; // 견본 사진은 다른 주소라 이것이 없으면 캔버스가 막혀 사진이 안 감 (T4-03)
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; });
    const k = Math.min(1, 768 / Math.max(img.width, img.height)), cv = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) }), cx = cv.getContext("2d");
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL("image/jpeg", 0.85).split(",")[1];
  } catch { return ""; }
}
const CAT_STEPS = [["text", "글"], ["image", "착용 사진"], ["design", "디자인"]];
let catSteps = null; // { 단계: [상태, 설명] }. 세 단계를 나란히 돌립니다
const CAT_STATE = { run: "만드는 중", ok: "완료", skip: "못 만듦", fail: "실패" };
const catStepsHTML = () => (catSteps ? `<ul class="cat-steps" role="status">${CAT_STEPS.filter(([k]) => catSteps[k]).map(([k, t]) => { const [s, why] = catSteps[k]; return `<li class="${s}"><i aria-hidden="true"></i><b>${t}</b><span>${CAT_STATE[s]}${why ? `: ${esc(why)}` : ""}</span></li>`; }).join("")}</ul>` : "");

// AI에 보낼 확인한 브랜드·제품 사실
function catAskBody() {
  const brand = {};
  for (const [k, t] of [["site", "브랜드 이름"], ["motto", "브랜드 한 문장"], ["story", "브랜드 이야기"], ["year", "시작한 해"], ["strengths", "브랜드 강점"]]) { const v = k === "site" ? DB.site.name : catPart(k); if (v) brand[t] = String(v); }
  bprofFacts(brand);
  const products = catItems().map((p) => ({ name: p.a.name || "", ...Object.fromEntries(Object.entries(aiFacts(p)).filter(([x]) => !x.startsWith("대표가") && !x.startsWith("브랜드"))) })).slice(0, 30);
  return { brand, products };
}

async function catGenerate() {
  const list = catItems(), c = catNow();
  if (!list.length || catAiBusy) return;
  if (edited("cata") && !confirm("다시 만들면 직접 고친 것이 지워집니다. 계속할까요?")) return;
  const { brand, products } = catAskBody();
  // 담는 제품들에 가장 많이 맞는 유형. 글의 강조점을 정하는 데 씁니다
  const kinds = list.map(bestKind), aim = [...kinds].sort((a, b) => kinds.filter((k) => k === b).length - kinds.filter((k) => k === a).length)[0];
  brand["주로 보낼 곳"] = kvName(aim);
  const cover = list.find((p) => p.id === c.cover) || list[0];
  const shot = AI.image && photoOf(cover); // 착용 사진은 생성할 때마다 고른 장수만큼 더 만듭니다 (catalog_fit.js)
  catAiBusy = true; catAiErr = "";
  catSteps = { text: ["run"], image: shot ? ["run"] : ["skip", !AI.image ? "이미지 AI가 꺼져 있습니다" : "제품 사진이 없습니다"], design: ["run"] };
  catPaint();
  const step = async (k, run) => {
    try { const said = await run(); catSteps[k] = ["ok", typeof said === "string" ? said : ""]; } catch (e) { catSteps[k] = ["fail", e.message]; }
    const li = $(".cat-steps"); if (li) li.outerHTML = catStepsHTML();
  };
  delete c.edit;
  // 글과 디자인은 기획 AI(/ai/promo)가 한 번에 맡습니다: 계획 → 글·디자인을 동시에 → 비평. 착용 사진은 따로 나란히 만듭니다.
  const made = (async () => {
    if (!c.points && (await ideaAsk())) pointsMerge(); // 내세울 점을 아직 안 받았으면 먼저 받습니다
    const chosen = catPoints().join(", "), names = products.map((p) => p.name).filter(Boolean);
    const facts = {}; // 근거 이름 → 값 (서버 기획 AI가 근거로 씁니다. 40개까지)
    for (const [k, v] of Object.entries({ ...brand, ...(chosen ? { "내세울 점": chosen } : {}) })) facts[k] = String(v).slice(0, 200);
    products.slice(0, 8).forEach((p, i) => { for (const [k, v] of Object.entries(p)) if (k !== "name" && Object.keys(facts).length < 40) facts[`제품 ${i + 1} ${k}`] = String(v).slice(0, 100); });
    const g = c.groupInfo, group = { label: g?.label || "전체", trait: g?.trait || "", lead_card: { label: g?.label || kvName(aim), summary: "" }, products: names.slice(0, 12), inner: g ? { label: g.label, trait: g.trait || "", lead_product: cover.a.name || "" } : {} };
    const res = await callAI("promo", { kind: "catalog", facts, brand: chosen ? { ...brand, "내세울 점": chosen } : brand, products: products.slice(0, 12), group, note: (c.note || "").trim(), photo: await catPhoto(cover.photo || photoOf(cover)), ...(shot ? { glasses: await catPhoto(photoOf(cover)) } : {}) }); // 사진이 있으면 착샷도 기획 AI가 함께 계획해 만듭니다
    return res.out || {}; // 서버 응답은 {out, source}라 out을 꺼내 써야 글·디자인·착샷이 보입니다
  })();
  made.catch(() => {});
  await Promise.all([
    step("text", async () => {
      const out = await made, text = out.copy?.copy;
      if (!text) throw new Error(out.lanes?.copy?.error || "글을 만들지 못했습니다");
      c.ai = text;
    }),
    shot ? step("image", async () => {
      // 기획 AI가 같이 만든 착샷 중 원본과 같다고 확인된 것만 씁니다. 하나도 없으면 예전처럼 한 장씩 따로 만듭니다 (catalog_fit.js)
      const out = await made.catch(() => null), got = (out?.wear || []).filter((x) => x.ok && x.image && x.check?.status === "same");
      if (!got.length) return catShootMany(catShotN());
      const room = Math.max(0, CF_WEAR_MAX - catOwnWear().length), add = [];
      for (const x of got.slice(0, room)) add.push({ src: await smaller(x.image), ai: true });
      c.wear = [...catOwnWear(), ...add];
      return `${add.length}장`;
    }) : null,
    step("design", async () => {
      const out = await made, design = out.design?.design;
      if (!design) throw new Error(out.lanes?.design?.error || "디자인을 만들지 못했습니다");
      const tpl = Object.keys(CAT_STYLES).find((k) => k.startsWith(design.tpl + "_")) || "a_swiss_mono";
      Object.assign(c, { design, tpl });
    }),
  ]);
  save();
  catAiBusy = false; if (c.design) catStage = "result"; catPaint(); // 만든 결과는 크게 보여 줍니다
  $("#full")?.scrollTo?.(0, 0);
}
