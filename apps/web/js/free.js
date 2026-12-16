// AI가 HTML과 CSS로 만든 상세페이지 (S.look.css, S.look.html).
// AI는 글과 사진의 빈자리만 만들고, 실제 글·숫자·사진은 여기서 채웁니다. 그래서 정보를 고치면 디자인은 그대로 두고 내용만 바뀝니다.
// AI의 답과 공유 링크는 믿지 않습니다. 아는 태그와 속성만 새로 만들고, 스타일은 .fd 안에서만 듣게 가둡니다.

const FREE_TAGS = "section div header figure figcaption h1 h2 h3 p span ul ol li img b i em hr".split(" ");
const FREE_BAD = /@import|@font-face|url\s*\(|image-set|expression\s*\(|\\|</i;
const freeOn = (p = S) => !!(p.look?.css && p.look?.html);

const MAKING = "(만드는 중)"; // 실패하면 자리가 빠집니다. prompts/design.md와 같은 말이어야 합니다

/* 1. 빈자리에 들어갈 글과 사진. need: 디자인에 자리가 없으면 맨 아래에라도 꼭 보여 줄 것 */
// coming: 지금 만들고 있어 아직 없는 사진의 종류. 디자인 AI에게 자리를 알릴 때만 씁니다
function freeParts(coming = []) {
  const a = S.a, x = pageText(), P = S.page, slots = {}, photos = {};
  const put = (k, en, ko, need) => { if (en) slots[k] = { html: esc(en) + (ko ? `<span class="ko">${esc(ko)}</span>` : ""), say: en, need }; };
  const raw = (k, html, say, need) => { slots[k] = { html, say, need, box: true }; };
  put("name", a.name || "Brand and model", "", true);
  put("lead", ...(P.short ? x.short : x.lead), true);
  if (!P.short) put("sub", x.sub, x.subKo, true);
  raw("cta", '<a class="cta" href="#contact">Request a sample<span class="ko">샘플 문의</span></a>', "Request a sample (버튼)");
  x.maker.forEach((m, i) => put("story" + (i + 1), m[0], m[1], true));
  // 브랜드 상세 소개 (연혁, 만드는 생각, 공장, 만드는 순서, 품질). 대표가 적은 글을 그대로 싣습니다 (brand_profile.js)
  for (const [k, ko, en] of BPROF) if (bprofText(k)) { put(k + "_title", en, ko); raw(k, `<div class="bp-body">${bprofBody(k)}</div>`, bprofPlain(k), true); }
  const pts = pointsOf(x);
  if (pts.length) put("points_title", "Design and fit", "디자인과 착용감");
  pts.forEach((p, i) => put("point" + (i + 1), p[0], p[1], true));
  if (x.colors.length) { put("colors_title", "Colors", "색상"); put("colors", x.colors.map((c) => c[0]).join(" / "), x.colors.map((c) => c[1]).join(" / ")); }
  if (a.size) { put("size_title", "Size", "치수"); const c = lookOf(); raw("size", sizeSVG().replaceAll(c.ink, "currentColor").replaceAll(c.say, "currentColor"), "렌즈폭, 브릿지, 다리 길이를 그린 치수 그림", true); }
  const list = (html) => { const d = document.createElement("div"); d.innerHTML = `<dl>${html}</dl>`; return [...d.querySelectorAll("dt")].map((t) => `${t.firstChild.textContent}: ${t.nextElementSibling.firstChild.textContent}`).join(" | "); };
  const specs = x.specs + (a.origin === "ok" ? row("Country of origin", "원산지", "Korea", "한국") : "");
  put("specs_title", "Key specs", "핵심 사양"); raw("specs", `<dl>${specs}</dl>`, list(specs), true);
  put("terms_title", "Wholesale terms", "거래 조건"); raw("terms", `<dl>${x.terms}</dl>`, list(x.terms), true);
  put("contact_title", "Request a sample", "샘플 문의");
  raw("contact", a.email ? `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : "Email address needed", "문의할 이메일 주소", true);

  const pic = (k, src, say, need, ai, asset) => { photos[k] = { src, say, need, ai, asset, kind: k.replace(/\d+$/, "") }; };
  const front = S.photo || sampleOf();
  pic("front", front, "안경 정면. 제품 전체가 보이는 대표 사진", true);
  const kinds = { wear: ["wear", "얼굴에 쓴 사진. 세로로 긺"], mood: ["mood", "분위기 사진"], a45: ["angle", "45도에서 본 안경"], side: ["side", "옆에서 본 안경"], zoom: ["zoom", "가까이 찍은 사진"], color: ["color", "색상별 사진"], case: ["case", "케이스와 구성품"] }, n = {};
  for (const e of [...S.extra, ...coming.map((kind) => ({ kind, src: "" }))]) { const [k, say] = kinds[e.kind] || ["angle", "안경을 다른 각도에서 본 사진"]; n[k] = (n[k] || 0) + 1; pic(k + n[k], e.src, e.src ? say : `${say} ${MAKING}`, true, e.ai, e.asset); }
  autoCrops(3, 0.3).forEach((src, i) => pic("crop" + (i + 1), src, "정면 사진의 한 부분을 크게 자른 것"));
  return { slots, photos };
}

/* 2. CSS: 브라우저가 읽은 규칙만 다시 적고, 이름을 바꿔 우리 화면의 스타일과 섞이지 않게 합니다 */
const freeCssCache = new Map();
function freeCSS(css) {
  if (freeCssCache.has(css)) return freeCssCache.get(css);
  let out = "";
  if (css.length <= 20000 && !FREE_BAD.test(css)) try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    out = freeRules(sheet.cssRules);
  } catch { out = ""; }
  freeCssCache.set(css, out);
  return out;
}
// 쉼표로 나뉜 선택자마다 앞에 .fd를 붙입니다
function freeSel(text) {
  const parts = [""];
  let deep = 0;
  for (const c of text.replace(/\.([a-zA-Z_][\w-]*)/g, (m, x) => (x === "fd" ? m : ".ai-" + x))) {
    if (/[([]/.test(c)) deep++;
    if (/[)\]]/.test(c)) deep--;
    if (c === "," && !deep) parts.push(""); else parts[parts.length - 1] += c;
  }
  return parts.map((x) => x.trim().replace(/^(:root|:scope|html|body)(?![\w-])/, ".fd")).map((x) => (/^\.fd(?![\w-])/.test(x) ? x : ".fd " + x)).join(", ");
}
function freeRules(list, nested) {
  return [...list].map((r) => {
    const kids = () => freeRules(r.cssRules, nested || r instanceof CSSStyleRule);
    if (r instanceof CSSStyleRule) {
      const st = r.style;
      if (/fixed|sticky/.test(st.position)) st.position = "relative";
      if (/["'][^"']*[\p{L}\p{N}]/u.test(st.content)) st.content = '""'; // 글은 제품 정보에서만 나옵니다
      if (st.animationName) st.animationName = st.animationName.split(",").map((x) => (x.trim() === "none" ? "none" : "ai-" + x.trim())).join(", ");
      const sel = nested ? r.selectorText.replace(/\.([a-zA-Z_][\w-]*)/g, (m, c) => (c === "fd" ? m : ".ai-" + c)) : freeSel(r.selectorText);
      return `${sel} { ${st.cssText} ${kids()} }`;
    }
    if (r instanceof CSSKeyframesRule) return `@keyframes ai-${r.name} { ${[...r.cssRules].map((k) => `${k.keyText} { ${k.style.cssText} }`).join(" ")} }`;
    // 화면 폭은 상세페이지의 폭으로 바꿔 봅니다 (작업실에서는 화면보다 좁게 보이므로)
    if (r instanceof CSSContainerRule) return `@container ${r.containerQuery || r.conditionText} { ${kids()} }`;
    if (r instanceof CSSMediaRule) return /^\(?\s*(max|min)-width:[^)]*\)$/.test(r.conditionText) ? `@container ${r.conditionText} { ${kids()} }` : "";
    return "";
  }).join("\n");
}

/* 3. HTML: 아는 태그로 새로 만들며 빈자리를 채웁니다 */
function freeSections(html, parts, draft) {
  const { slots, photos } = parts, used = new Set(), aiPics = new Set(), worn = new Set();
  const make = (from, inside) => {
    let tag = from.tagName.toLowerCase();
    if (["script", "style", "iframe", "svg", "object", "embed", "form", "input", "template"].includes(tag)) return null;
    if (!FREE_TAGS.includes(tag)) tag = ["a", "strong", "small", "button"].includes(tag) ? "span" : "div";
    if (tag === "section" && inside) tag = "div";
    const slot = from.getAttribute("data-slot"), photo = from.getAttribute("data-photo"), s = slot && Object.hasOwn(slots, slot) ? slots[slot] : null, p = photo && Object.hasOwn(photos, photo) ? photos[photo] : null;
    if ((slot && !s) || (tag === "img" && !p)) return null; // 없어진 글과 사진은 자리도 뺍니다
    if (s?.box && tag !== "section" && tag !== "li") tag = "div"; // p나 제목 안에는 표와 그림을 넣을 수 없습니다
    const el = document.createElement(tag), hide = from.getAttribute("aria-hidden") === "true";
    const cls = [...from.classList].filter((c) => /^[a-zA-Z_][\w-]*$/.test(c) && c !== "fd").map((c) => "ai-" + c);
    if (cls.length) el.className = cls.join(" ");
    if (hide) el.setAttribute("aria-hidden", "true");
    if (p && tag === "img") {
      const was = from.getAttribute("data-was"); // 구역 모드: 이 자리의 사진을 바꿨으면 원래 사진은 일부러 뺀 것이라 맨 아래에 다시 붙이지 않습니다
      if (was && /^[a-z][a-z0-9_]{0,20}$/.test(was) && was !== photo) used.add("@" + was);
      if (!hide) used.add("@" + photo);
      if (!p.src) { const d = document.createElement("div"); d.className = cls.join(" "); d.innerHTML = productImage("Product photo"); d.firstElementChild?.setAttribute("preserveAspectRatio", "xMidYMid meet"); return d; } // 사진이 없으면 그림
      el.src = p.src; el.alt = hide ? "" : p.say ? "Product photo" : "";
      if (p.ai) aiPics.add(el);
      if (p.kind === "wear" || p.kind === "mood") worn.add(el);
      return el;
    }
    if (s) {
      if (!hide) used.add(slot);
      if (slot === "contact") el.id = "contact";
      const en = from.getAttribute("data-en"), ko = from.getAttribute("data-ko"); // 구역 모드: 이 구역에서만 고친 글 (다른 구역과 글 전체는 그대로)
      el.innerHTML = !s.box && (en || ko) ? esc(String(en || "").slice(0, 240)) + (ko ? `<span class="ko">${esc(String(ko).slice(0, 240))}</span>` : "") : s.html;
      if (hide) el.querySelector(".ko")?.remove();
      return el;
    }
    if (from.textContent.trim() && !from.querySelector("[data-slot], [data-photo]")) return null; // AI가 지어낸 글이 든 장식은 글과 함께 뺍니다
    for (const c of from.children) { const k = make(c, true); if (k) el.append(k); }
    if (inside && from.querySelector("[data-slot], [data-photo]") && !el.textContent.trim() && !el.querySelector("img, svg")) return null; // 글과 사진이 다 빠진 상자는 상자도 뺍니다
    return el;
  };
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out = [...doc.querySelectorAll("section")].filter((x) => !x.parentElement.closest("section")).slice(0, 14).map((x, i) => {
    const el = make(x, false);
    if (!el || (x.querySelector("[data-slot], [data-photo]") && !el.querySelector("img, svg") && !el.textContent.trim())) return null;
    el.className = `f${i} ${el.className}`.trim(); // 편집 화면이 블록을 부르는 이름
    const block = x.getAttribute("data-block"); // 서버가 붙인 구역 이름 (홍보 기획의 sections). 편집기가 구역 단위로 다룰 때 씁니다
    if (block && /^[a-z][a-z0-9_]{0,20}$/.test(block)) el.dataset.block = block;
    return el;
  }).filter(Boolean);
  for (const el of out) if ([...aiPics].some((i) => el.contains(i))) { const n = document.createElement("div"); n.className = "ainote"; n.innerHTML = line("Images created with AI. The actual product may differ.", "AI로 만든 이미지입니다. 실제 제품과 다를 수 있습니다."); el.append(n); }
  if (draft) return out.map((x) => x.outerHTML).join(""); // 아직 쓰는 중이면 빠진 것을 따지지 않습니다
  // 디자인에 빠진 것과 나중에 더한 사진은 맨 아래에 기본 모양으로 붙입니다
  const rest = (name, inner) => { const el = document.createElement("section"); el.className = `${name} rest`; el.innerHTML = inner; out.push(el); };
  const lost = Object.keys(slots).filter((k) => slots[k].need && !used.has(k)), pics = Object.keys(photos).filter((k) => photos[k].need && photos[k].src && !used.has("@" + k));
  // 디자인한 뒤에 더한 착용 사진은 맨 아래가 아니라 착용 사진이 있는 구역 바로 뒤(없으면 첫 구역 뒤)에 모아 둡니다
  const late = pics.filter((k) => photos[k].kind === "wear" || photos[k].kind === "mood");
  if (late.length && out.length) {
    const at = out.findLastIndex((el) => [...worn].some((i) => el.contains(i))), el = document.createElement("section");
    el.className = `f19 rest more-wear n${Math.min(late.length, 3)}`;
    el.innerHTML = `<div class="mw">${late.map((k) => `<img src="${esc(photos[k].src)}" alt="Worn">`).join("")}</div>${late.some((k) => photos[k].ai) ? `<div class="ainote">${line("Images created with AI. The actual product may differ.", "AI로 만든 이미지입니다. 실제 제품과 다를 수 있습니다.")}</div>` : ""}`;
    out.splice(at < 0 ? 1 : at + 1, 0, el);
    for (const k of late) pics.splice(pics.indexOf(k), 1);
  }
  const words = lost.filter((k) => !slots[k].box);
  if (pics.length || words.length) rest("f20", words.map((k) => `<p>${slots[k].html}</p>`).join("") + pics.map((k) => `<img src="${esc(photos[k].src)}" alt="Product photo">`).join("") + (pics.some((k) => photos[k].ai) ? `<div class="ainote">${line("Images created with AI. The actual product may differ.", "AI로 만든 이미지입니다. 실제 제품과 다를 수 있습니다.")}</div>` : ""));
  lost.filter((k) => slots[k].box).forEach((k, i) => rest("f" + (21 + i), `${slots[k + "_title"] ? `<h3>${slots[k + "_title"].html}</h3>` : ""}<div${k === "contact" ? ' id="contact"' : ""}>${slots[k].html}</div>`));
  return out.map((x) => x.outerHTML).join("");
}
// 브랜드 상세 소개 칸(brand_profile.js)의 기본 모양. 디자인 AI가 따로 꾸미지 않아도 읽기 편하게 (AI의 css가 뒤에 와서 덮어쓸 수 있음)
const FREE_BASE = ".fd .more-wear .mw{display:grid;grid-template-columns:1fr 1fr;gap:12px}.fd .more-wear.n1 .mw{grid-template-columns:1fr}.fd .more-wear .mw img{width:100%;height:100%;aspect-ratio:4/5;object-fit:cover}.fd .more-wear.n3 .mw img:first-child:nth-last-child(odd){grid-column:1/-1;aspect-ratio:4/3}.fd .bp-body p{margin:0 0 8px;line-height:1.75}.fd .bp-tl,.fd .bp-steps{list-style:none;margin:0;padding:0}.fd .bp-tl li{display:grid;grid-template-columns:72px 1fr;gap:12px;padding:8px 0;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}.fd .bp-tl li:only-child span:only-child{grid-column:1/-1}.fd .bp-steps{counter-reset:bp}.fd .bp-steps li{counter-increment:bp;display:grid;grid-template-columns:40px 1fr;gap:10px;padding:8px 0;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}.fd .bp-steps li::before{content:counter(bp,decimal-leading-zero);font-weight:700}";
function freeHTML(korean, draft) {
  const css = freeCSS(S.look.css);
  if (draft) freeCssCache.delete(S.look.css);
  const body = css ? freeSections(S.look.html, freeParts(), draft) : "";
  if (!body) return "";
  return `<article class="fdbox" lang="en"><style>${FREE_BASE}${css}</style><div class="fd ${korean ? "korean" : ""} ${S.page.minimal ? "minimal" : ""} ${S.page.big ? "big" : ""}" style="${lookStyle(lookOf())}">${body}</div></article>`;
}

// 글자가 바탕과 비슷해 안 보이면 보이는 색으로 옮깁니다
function clearText(root) {
  const solid = (c) => /^rgb\(/.test(c);
  for (const el of root.querySelectorAll(".fd *")) {
    if (![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) || el.closest("[aria-hidden], svg, style")) continue;
    el.style.color = "";
    let bg = "";
    for (let up = el; up && !bg; up = up.parentElement) { const cs = getComputedStyle(up); if (cs.backgroundImage !== "none") break; if (solid(cs.backgroundColor)) bg = cs.backgroundColor; if (up.classList.contains("fdbox")) break; }
    const now = getComputedStyle(el).color;
    if (bg && solid(now) && lookGap(now, bg) < 4) el.style.color = readable(now, [bg], lookGap("#ffffff", bg) > lookGap("#111111", bg) ? "#ffffff" : "#111111");
  }
}
// 사진에 가려진 글을 사진 위로 올립니다
function liftText(root) {
  for (const img of root.querySelectorAll(".fd img")) {
    const a = img.getBoundingClientRect();
    for (const el of img.closest("section").querySelectorAll("h1, h2, h3, p, ul, dl, .cta")) {
      const b = el.getBoundingClientRect();
      if (!b.width || a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top) continue;
      let up = el;
      while (!up.parentElement.contains(img)) up = up.parentElement;
      if (getComputedStyle(up).position === "static") up.style.position = "relative";
      up.style.zIndex = 9;
    }
  }
}
// 좁은 화면에서 큰 제목의 낱말이 중간에 끊기면 들어갈 만큼 줄입니다
function fitFree(root = document) {
  clearText(root); liftText(root);
  for (const el of root.querySelectorAll(".fd :is(h1, h2, h3)")) {
    el.style.fontSize = ""; el.style.overflowWrap = "normal";
    if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) el.style.fontSize = Math.max(16, Math.floor((parseFloat(getComputedStyle(el).fontSize) * el.clientWidth) / el.scrollWidth)) + "px";
    el.style.overflowWrap = "";
  }
}
addEventListener("resize", () => fitFree());
// 사진은 늦게 열리므로, 열린 뒤 글을 가리는지 다시 봅니다
document.addEventListener("load", (e) => { if (e.target.matches?.(".fd img")) fitFree(); }, true);
document.fonts?.addEventListener("loadingdone", () => fitFree());

/* 4. AI에게 보낼 것 */
async function freeAsk() {
  const of = S, kind = S.kind; // 기다리는 사이 다른 유형을 열어도 시킨 유형으로
  for (let i = 0; i < 20 && of === S && !autoCrops(3, 0.3).length && (S.photo || sampleOf()); i++) await new Promise((r) => setTimeout(r, 150)); // 자른 사진이 준비될 때까지 잠깐
  return withVer(of, kind, () => {
    const { slots, photos } = freeParts(AI.busy.shots && AI.coming?.of === of ? AI.coming.kinds.slice(0, MAX_EXTRA - S.extra.length) : []), say = (x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v.say]));
    const s = say(slots);
    if (AI.busy.copy) { // 글도 쓰는 중이면 늘어날 수 있는 문장의 자리까지 알립니다
      s.points_title ??= "Design and fit";
      for (const k of ["point1", "point2", "point3", "point4", "story1", "story2"]) s[k] = `${s[k] || "짧은 문장 하나"} ${MAKING}`;
    }
    if (s.contact) s.contact = "문의할 이메일 주소";
    return { slots: s, photos: Object.fromEntries(Object.entries(say(photos)).slice(0, 30)) };
  });
}
// 대표 사진을 작은 JPG로. 못 열면 사진 없이 부탁합니다.
async function frontJpg() {
  const src = S.photo || sampleOf();
  if (!src) return "";
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; }); // decode()는 다른 탭을 보는 동안 멈춥니다
    const k = Math.min(1, 768 / Math.max(img.width, img.height)), cv = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) }), cx = cv.getContext("2d");
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL("image/jpeg", 0.85).split(",")[1];
  } catch { return ""; }
}

/* 5. 공유 링크. 디자인을 눌러 담아 주소 뒤에 붙입니다. 너무 길어 QR에는 넣지 않습니다. */
const b64 = (bytes) => btoa(Array.from(bytes, (c) => String.fromCharCode(c)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function packFree(css, html) {
  try { return b64(new Uint8Array(await new Response(new Blob([JSON.stringify([css, html])]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer())); } catch { return ""; }
}
async function unpackFree(t) {
  if (!t || t.length > 30000) return null;
  try {
    const bytes = Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), all = [];
    for (let size = 0; ;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > 100000) return null; all.push(value); }
    const [css, html] = JSON.parse(await new Blob(all).text());
    return typeof css === "string" && typeof html === "string" && css && html ? { css, html } : null;
  } catch { return null; }
}
const freeTail = () => (freeOn() && S.look.z ? "." + S.look.z : "");

/* 6. 편집 화면. AI 디자인은 만든 모습 그대로 보여 주고, 직접 고치겠다고 하면 낱개 요소로 풉니다. */
const freeView = () => tabNow() === "page" && freeOn() && !edited("page") && ED.loose !== S && !!pageHTML(false).startsWith('<article class="fdbox"');
function loosen() {
  if (!confirm("글과 사진을 하나씩 직접 고칠까요? 움직임과 무늬 같은 장식은 사라질 수 있습니다. 하나도 고치지 않으면 원래 디자인 그대로입니다.")) return;
  ED.loose = S; ED.panel = ""; render();
}
