// 홍보물 직접 편집 (미리캔버스처럼).
// AI가 만든 홍보물(pageHTML, bookHTML)을 화면 밖에서 한 번 그려 글자·사진·배경을 낱개 요소로 풀고,
// 사람이 바꾼 것만 S.edit에 따로 저장합니다. 그래서 손대지 않은 요소는 채팅이나 제품 정보를 고칠 때 함께 바뀝니다.
//   S.edit[홍보물] = { set: { 요소 이름: 바꾼 값 }, del: [지운 요소], add: [새 요소],
//     hide: [지운 블록], ord: [블록 순서], blk: [새 블록], bh: { 블록: 늘린 길이 }, skin: 스킨 }
// 블록은 상세페이지의 한 구역입니다. 넣을 블록·요소·글꼴·스킨은 blocks.js에 있습니다.

const ED = { sel: [], panel: "", zoom: 0, undo: [], redo: [], of: null, clip: [], text: null, live: false, busy: false, top: 0, tab: "" };
const FONTS = [["sans", "고딕", "var(--kr)"], ["serif", "명조", "'Nanum Myeongjo', serif"], ["black", "굵은 제목", "'Black Han Sans', var(--kr)"], ["hand", "손글씨", "'Nanum Pen Script', cursive"]];
const SHAPE_KINDS = [["rect", "네모"], ["round", "둥근 네모"], ["ellipse", "원"], ["tri", "세모"], ["line", "선"], ["arrow", "화살표"], ["star", "별"], ["heart", "하트"], ["bubble", "말풍선"]];
const PATHS = { // 100×100 칸에 그린 모양
  tri: "M50 2L98 98H2Z", arrow: "M2 35H62V12L98 50L62 88V65H2Z",
  star: "M50 3L61.8 36.8L97.6 37.5L69 59.2L79.4 93.5L50 73L20.6 93.5L31 59.2L2.4 37.5L38.2 36.8Z",
  heart: "M50 94C10 62 2 44 2 29C2 13 14 5 26 5C37 5 45 11 50 20C55 11 63 5 74 5C86 5 98 13 98 29C98 44 90 62 50 94Z",
  bubble: "M12 4H88Q98 4 98 16V60Q98 72 88 72H46L24 96V72H12Q2 72 2 60V16Q2 4 12 4Z",
};
const SWATCHES = ["#111111", "#ffffff", "#c2a163", "#7a5f2c", "#efede8", "#27396b", "#8a4b00", "#2f6b4f"];
const tabNow = () => (S.tab === "book" ? "book" : "page"); // 왼쪽 메뉴에서 고른 것
const blankEdit = () => ({ set: {}, del: [], add: [], hide: [], ord: [], blk: [], bh: {}, skin: "" });
const editOf = (kind, p = S) => p.edit?.[kind] && { ...blankEdit(), ...p.edit[kind] };
const hasEdit = (e) => !!e && !!(Object.keys(e.set).length || e.del.length || e.add.length || e.hide.length || e.ord.length || e.blk.length || Object.keys(e.bh).length || e.skin);
const edited = (kind, p = S) => hasEdit(editOf(kind, p));
// 승인한 뒤 직접 고치면 승인을 다시 받습니다. 사진이 들어갈 수 있어 짧은 값으로 줄여 비교합니다.
function editKey(p) {
  if (!edited("page", p) && !edited("book", p)) return "";
  let h = 5381;
  for (const c of JSON.stringify([p.edit.page, p.edit.book])) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return "|" + h;
}

// AI가 만든 디자인도 바뀌면 승인을 다시 받습니다 (만드는 데 오래 걸려 승인 뒤에 끝날 수 있어서)
function designKey(p) {
  if (!freeOn(p)) return "";
  let h = 5381;
  for (const c of p.look.css + p.look.html) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return "|d" + h;
}

/* 1. AI가 만든 홍보물을 낱개 요소로 풀기 */
const baseCache = new Map();
const clear = (c) => c === "transparent" || /, ?0\)$/.test(c);
function baseOf(kind) {
  const html = kind === "book" ? bookHTML() : pageHTML(false, true);
  const old = baseCache.get(kind);
  if (old && old.html === html) return old.pages;
  const host = document.createElement("div");
  host.className = "ed-src"; host.innerHTML = html;
  document.body.append(host); fitFree(host);
  const root = host.querySelector(".fd") || host.firstElementChild, pages = [], front = S.photo || sampleOf();
  [...root.children].filter((x) => x.tagName === "SECTION").forEach((sec, i) => {
    const name = kind === "book" ? (i ? `p${i}` : "cover") : sec.className.split(" ")[0] || "brand";
    if (kind === "book" || !i) { const o = (kind === "book" ? sec : root).getBoundingClientRect(); pages.push({ w: o.width, h: o.height, els: [], secs: {}, hot: [], slots: [], o }); }
    const page = pages[pages.length - 1], r = sec.getBoundingClientRect(), top = r.top - page.o.top, bg = getComputedStyle(sec).backgroundColor;
    page.secs[name] = top;
    if (sec.classList.contains("slot")) page.slots.push(name);
    if (sec.classList.contains("changed")) page.hot.push([name, r.height]);
    page.els.push({ id: name + "/bg", t: "shape", k: "rect", x: 0, y: top, w: page.w, h: r.height, fill: clear(bg) ? "#ffffff" : bg, lock: 1 });
    const count = {}, id = (tag) => `${name}/${tag}${(count[tag] = (count[tag] ?? -1) + 1)}`;
    const walk = (el, turn = 0) => {
      const cs = getComputedStyle(el), tag = el.tagName.toLowerCase();
      if (cs.display === "none") return;
      const b = { ...el.getBoundingClientRect().toJSON() }, n = (k) => parseFloat(cs[k]) || 0;
      const m = /^matrix\(([^)]+)\)/.exec(cs.transform)?.[1].split(",").map(Number);
      if (m) turn += (Math.atan2(m[1], m[0]) * 180) / Math.PI;
      if (turn && el.offsetWidth) { // 기울어진 것은 세워서 잰 크기로
        const mx = b.left + b.width / 2, my = b.top + b.height / 2;
        Object.assign(b, { left: mx - el.offsetWidth / 2, top: my - el.offsetHeight / 2, width: el.offsetWidth, height: el.offsetHeight });
      }
      const from = page.els.length, spin = () => { if (turn) page.els.slice(from).forEach((e) => { e.r = Math.round(turn); }); };
      const x = b.left - page.o.left, y = b.top - page.o.top, pad = ["Top", "Right", "Bottom", "Left"].map((k) => n("padding" + k));
      const own = [...el.childNodes].filter((c) => !(c.nodeType === 1 && c.classList.contains("ko")));
      const text = own.map((c) => c.textContent).join("").replace(/\s+/g, " ").trim();
      const filled = !clear(cs.backgroundColor);
      if (el !== sec && tag !== "dd") for (const side of ["Top", "Bottom"]) if (n(`border${side}Width`)) // 가로줄
        page.els.push({ id: tag === "dt" ? `${name}/line:${text}` : id("line"), t: "shape", k: "rect", x, y: side === "Top" ? y : y + b.height - 1, w: tag === "dt" ? el.parentElement.clientWidth : b.width, h: n(`border${side}Width`), fill: cs[`border${side}Color`] });
      if (tag === "i") { if (cs.backgroundImage !== "none") page.els.push({ id: id("shade"), t: "shape", k: "gv", x, y, w: b.width, h: b.height, fill: "transparent", sc: "rgba(0, 0, 0, .75)" }); else if (filled) page.els.push({ id: id("shade"), t: "shape", k: "rect", x, y, w: b.width, h: b.height, fill: cs.backgroundColor }); return; } // 사진 위의 어두운 막
      if (tag === "img" || tag === "svg") {
        if (filled) page.els.push({ id: id("photobg"), t: "shape", k: "rect", x, y, w: b.width, h: b.height, fill: cs.backgroundColor });
        const xi = S.extra.findIndex((e) => e.src === el.src);
        const src = tag === "svg" ? "data:image/svg+xml," + encodeURIComponent((el.style.color = cs.color, new XMLSerializer()).serializeToString(el)) : el.src === front ? "@front" : xi >= 0 ? "@x" + xi : el.src;
        page.els.push({ id: id("img"), t: "img", src, x: x + pad[3], y: y + pad[0], w: b.width - pad[1] - pad[3], h: b.height - pad[0] - pad[2], fit: cs.objectFit === "cover" ? "cover" : "contain", at: cs.objectPosition, blend: cs.mixBlendMode === "multiply" ? 1 : 0 });
        return spin();
      }
      if (text && own.some((c) => c.nodeType === 3 && c.textContent.trim())) {
        const key = tag === "dt" ? `${name}/dt:${text}` : tag === "dd" ? `${name}/dd:${el.previousElementSibling.firstChild.textContent}` : id(tag);
        const fs = n("fontSize");
        const e = { id: key, t: "text", text, ko: el.querySelector(".ko")?.textContent || "", x, y: y + n("borderTopWidth"), w: b.width + 1, h: b.height, fs, fw: n("fontWeight"), c: cs.color, al: ["center", "right"].includes(cs.textAlign) ? cs.textAlign : "left", lh: cs.lineHeight === "normal" ? 1.5 : n("lineHeight") / fs };
        if (filled) Object.assign(e, { fill: cs.backgroundColor, py: pad[0], px: pad[3] });
        else Object.assign(e, { x: x + pad[3], y: e.y + pad[0], w: b.width - pad[1] - pad[3] + 1 });
        if (tag === "h2") e.bal = 1;
        if (/^h[23]$/.test(tag)) e.font = lookOf().font;
        if (root.className.includes("fd")) { const f = FONTS.find((y) => y[2].startsWith("'") && cs.fontFamily.replace(/["']/g, "").startsWith(y[2].split(",")[0].replace(/'/g, ""))); if (f) e.font = f[0]; else delete e.font; if (n("letterSpacing")) e.ls = n("letterSpacing"); }
        const href = (tag === "a" ? el : el.querySelector("a"))?.getAttribute("href");
        if (href) e.href = href;
        if (el.closest(".wait, .slot")) e.np = 1;
        page.els.push(e);
        return spin();
      }
      if (filled && el !== sec && root.className.includes("fd")) { page.els.push({ id: id("box"), t: "shape", k: "rect", x, y, w: b.width, h: b.height, fill: cs.backgroundColor, rad: n("borderTopLeftRadius") }); spin(); }
      [...el.children].forEach((c) => walk(c, turn));
    };
    walk(sec);
    if (root.className.includes("fd")) { const at = page.els.findIndex((e) => e.id === name + "/bg"), own = page.els.splice(at); page.els.push(...own.filter((e) => e.t !== "text"), ...own.filter((e) => e.t === "text")); } // 글이 사진에 가리지 않게
  });
  host.remove();
  pages.forEach((p) => { delete p.o; });
  baseCache.set(kind, { html, pages });
  return pages;
}

// 블록의 순서와 위치. 상세페이지만 블록을 옮기고, 카탈로그는 한 쪽이 한 블록입니다.
function blocksOf(p, e, kind) {
  const tops = Object.entries(p.secs).sort((x, y) => x[1] - y[1]);
  const base = tops.map(([id, from], i) => ({ id, from, h: (tops[i + 1]?.[1] ?? p.h) - from }));
  if (kind === "book") return base.map((b) => ({ ...b, top: b.from }));
  const all = [...base.filter((b) => !e.hide.includes(b.id)), ...e.blk.map((b) => ({ id: b.id, from: 0, h: b.h, blk: b }))];
  let ids = e.ord.filter((id) => all.some((b) => b.id === id));
  all.forEach((b) => { // 순서를 정한 뒤에 새로 생긴 구역은 원래 앞에 있던 구역 뒤에 둡니다
    if (ids.includes(b.id)) return;
    const n = base.findIndex((x) => x.id === b.id), prev = n < 0 ? null : base.slice(0, n).reverse().find((x) => ids.includes(x.id));
    ids.splice(prev ? ids.indexOf(prev.id) + 1 : n < 0 ? ids.length : 0, 0, b.id);
  });
  let top = 0;
  return ids.map((id) => { const b = all.find((x) => x.id === id), out = { ...b, top, h: Math.max(40, b.h + numOr(e.bh[id])) }; top += out.h; return out; });
}
// 원본에 사람이 바꾼 것을 덧씌운 지금 모습
// final: 판매처가 보는 화면. 아직 사진을 넣지 않은 "사진 넣기" 칸을 뺍니다.
function docOf(kind, final) {
  const e = editOf(kind) || blankEdit(), gone = new Set(e.del), base = baseOf(kind);
  if (final) e.hide = [...e.hide, ...base[0].slots.filter((s) => !e.add.some((x) => x.sec === s))];
  return base.map((p, i) => {
    const blocks = blocksOf(p, e, kind), at = new Map(blocks.map((b) => [b.id, b])), els = [];
    for (const b of p.els) {
      const sec = b.id.split("/")[0], B = at.get(sec);
      if (!B || gone.has(b.id)) continue;
      const m = Object.hasOwn(e.set, b.id) ? e.set[b.id] : {}, bg = b.id === sec + "/bg";
      const el = { ...b, ...m, sec, x: b.x + (m.dx || 0), y: b.y - B.from + B.top + (m.dy || 0), ko: m.text === undefined ? b.ko : "" };
      if (bg && kind !== "book") el.h = Math.max(40, b.h + numOr(e.bh[sec]));
      els.push(dress(el, e, m, true));
    }
    for (const B of blocks) if (B.blk) els.push(dress({ id: B.id + "/bg", sec: B.id, t: "shape", k: "rect", x: 0, y: B.top, w: p.w, h: B.h, fill: B.blk.fill || "@bg", lock: 1 }, e, {}, false));
    for (const a of e.add) {
      if (Math.min(a.pg || 0, base.length - 1) !== i || (e.hide.includes(a.sec) && kind !== "book")) continue;
      els.push(dress({ ...a, y: a.y + (at.get(a.sec)?.top || 0) }, e, {}, false));
    }
    const order = new Map(els.map((x, n) => [x, x.z ?? (x.lock && x.id.endsWith("/bg") ? n - 1000 : n)]));
    const h = kind === "book" || !blocks.length ? p.h : blocks[blocks.length - 1].top + blocks[blocks.length - 1].h;
    const hot = p.hot.filter(([id]) => at.has(id)).map(([id, n]) => [at.get(id).top, n]);
    return { ...p, h, hot, blocks, secs: Object.fromEntries(blocks.map((b) => [b.id, b.top])), els: els.sort((x, y) => order.get(x) - order.get(y)), order };
  });
}

/* 2. 그리기. 위치와 글자 크기를 쪽 너비에 대한 비율(cqw)로 써서 화면 크기에 맞춰 커지고 작아집니다. */
// 공유 링크의 값은 누구나 바꿀 수 있으므로 숫자와 색, 사진 주소는 여기서 한 번 더 확인합니다.
const numOr = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const col = (v, d = "transparent") => (/^(#[0-9a-f]{3,8}|rgba?\([\d.,\s/%]+\)|transparent)$/i.test(v) ? v : d);
function srcOf(v) {
  v = String(v || "");
  if (v === "@front") return S.photo || sampleOf();
  if (/^@x\d+$/.test(v)) return S.extra[v.slice(2)]?.src || "";
  return /^(data:image\/(png|jpeg|webp|svg\+xml)[;,]|https:\/\/images\.unsplash\.com\/)/.test(v) ? v : "";
}
function elHTML(el, page, edit) {
  const u = (n) => `${((numOr(n) / page.w) * 100).toFixed(4)}cqw`;
  const st = [`left:${u(el.x)}`, `top:${u(el.y)}`, `width:${u(el.w)}`];
  if (numOr(el.r)) st.push(`transform:rotate(${numOr(el.r)}deg)`);
  if (el.o !== undefined) st.push(`opacity:${numOr(el.o, 1)}`);
  let cls = `cv-el cv-${el.t === "text" ? "t" : "b"}${el.np ? " wait" : ""}`, inner = "", tag = "div", more = "";
  if (el.t === "text" || el.t === "table") {
    const font = (FONTS.find((f) => f[0] === el.font) || FONTS[0])[2];
    st.push(`font:${el.it ? "italic " : ""}${numOr(el.fw, 400)} ${u(el.fs)}/${numOr(el.lh, 1.5)} ${font}`, `color:${col(el.c, "#111")}`, `text-align:${["center", "right"].includes(el.al) ? el.al : "left"}`);
    if (numOr(el.ls)) st.push(`letter-spacing:${u(el.ls)}`);
    if (el.un) st.push("text-decoration:underline");
    if (el.bal) st.push("text-wrap:balance");
    if (el.t === "table") inner = tableHTML(el, u);
    else if (el.fill) st.push(`background:${col(el.fill)}`, `padding:${u(el.py)} ${u(el.px)}`, `border-radius:${u(el.rad)}`);
    if (el.t === "text") inner = esc(String(el.text ?? ""));
    if (!edit && /^mailto:/.test(el.href || "")) { tag = "a"; more = ` href="${esc(el.href)}"`; }
    else if (!edit && el.href === "#contact") { tag = "a"; more = ' href="#contact"'; cls += " cta"; }
  } else {
    st.push(`height:${u(el.h)}`);
    if (el.t === "img") {
      const src = srcOf(el.src);
      if (el.blend) st.push("mix-blend-mode:multiply");
      const cut = { circle: "border-radius:50%", arch: "border-radius:999px 999px 0 0", hexa: "clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)" }[el.mk] || `border-radius:${u(el.rad)}`;
      inner = src ? `<img src="${esc(src)}" alt="" draggable="false" style="object-fit:${el.fit === "contain" ? "contain" : "cover"};${/^[\d.]+% [\d.]+%$/.test(el.at || "") ? `object-position:${el.at};` : ""}${cut}">` : edit !== false || el.id[0] === "t" ? `<span class="ed-empty" style="${cut};font-size:${u(Math.min(numOr(el.w), numOr(el.h)) * 0.1)}">${el.mk === "mark" ? "받은 인증마크" : "사진 넣기"}</span>` : "";
    } else if (el.t === "chart") inner = chartSVG(el);
    else if (/^i:/.test(el.k) && Object.hasOwn(ICONS, el.k.slice(2))) {
      inner = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[el.k.slice(2)][1]}" fill="none" stroke="${col(el.fill)}" stroke-width="${el.sw ? (numOr(el.sw) * 24) / numOr(el.w, 24) : 1.5}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    } else if (/^l:/.test(el.k) && Object.hasOwn(LINES, el.k.slice(2))) {
      const [, d, dash] = LINES[el.k.slice(2)];
      inner = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${col(el.fill)}" style="stroke-width:${u(el.sw || 2)}${dash ? `;stroke-dasharray:${dash.split(" ").map(u).join(" ")}` : ""}" vector-effect="non-scaling-stroke"/></svg>`;
    } else if (el.k === "gv" || el.k === "gh") st.push(`background:linear-gradient(${el.k === "gv" ? 180 : 90}deg,${col(el.fill)},${col(el.sc)})`, `border-radius:${u(el.rad)}`);
    else if (Object.hasOwn(PATHS, el.k)) {
      inner = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${PATHS[el.k]}" fill="${col(el.fill)}" stroke="${numOr(el.sw) ? col(el.sc) : "none"}" style="stroke-width:${u(el.sw)}" vector-effect="non-scaling-stroke"/></svg>`;
    } else {
      st.push(`background:${col(el.fill)}`, `border-radius:${el.k === "ellipse" ? "50%" : u(el.rad ?? (el.k === "round" ? 18 : 0))}`);
      if (numOr(el.sw)) st.push(`border:${u(el.sw)} solid ${col(el.sc, "#111")}`);
    }
  }
  return `<${tag} class="${cls}"${more}${edit ? ` data-el="${esc(el.id)}"${el.lock ? " data-lock" : ""}` : ""} style="${st.join(";")}">${inner}</${tag}>`;
}
const pageBox = (p, i, edit) => `<div class="cv-page"${edit ? ` data-pg="${i}"` : ""} style="aspect-ratio:${p.w}/${p.h}"><div class="cv-in">${p.els.map((x) => elHTML(x, p, edit)).join("")}</div>${edit ? `${p.hot.map(([y, h]) => `<div class="changed ed-hot" style="top:${(y / p.h) * 100}%;height:${(h / p.h) * 100}%"></div>`).join("")}<div class="ed-sel"></div>` : ""}</div>`;

// 완성된 홍보물 보기 (판매처 담당자 화면, 카탈로그, 승인 화면). 직접 고친 것이 없으면 원래 화면을 그대로 씁니다.
function viewHTML(kind) {
  if (!edited(kind)) return kind === "book" ? bookHTML() : pageHTML(false);
  const pages = docOf(kind, true), p = pages[0];
  const size = kind === "book" ? `148mm ${((148 * p.h) / p.w + 0.5).toFixed(2)}mm` : `${Math.round(p.w)}px ${Math.ceil(p.h) + 2}px`;
  return `<style>@media print { @page { size: ${size}; margin: 0; } }</style><article class="cv cv-${kind}" lang="en">${pages.map((x, i) => pageBox(x, i, false)).join("")}</article>`;
}

/* 3. 편집 화면 */
const curDoc = () => docOf(tabNow());
function findEl(id) {
  for (const [pg, p] of curDoc().entries()) { const el = p.els.find((x) => x.id === id); if (el) return { el, p, pg }; }
  return null;
}
const nodeOf = (id) => document.querySelector(`.ed-view [data-el="${CSS.escape(id)}"]`);
const pageNode = (pg) => document.querySelector(`[data-pg="${pg}"]`);
const scaleOf = (pg) => pageNode(pg).clientWidth / curDoc()[pg].w;
function boxOf(id) {
  const f = findEl(id), n = nodeOf(id);
  if (!f || !n) return null;
  return { x: f.el.x, y: f.el.y, w: f.el.w, h: n.offsetHeight / scaleOf(f.pg), r: numOr(f.el.r), pg: f.pg };
}

const snap1 = () => JSON.stringify([S.edit || {}, S.look || null]);
function keepUndo() { ED.undo = [...ED.undo, snap1()].slice(-60); ED.redo = []; }
// light: 쓰던 도구 칸이 사라지지 않게 홍보물만 다시 그립니다
function change(fn, light) {
  if (ED.live) ED.live = false; else keepUndo();
  fn(); S.changed = [];
  if (!light) return render();
  paint(); save();
  $('[data-ed="undo"]').disabled = false;
}
function myEdit() { S.edit ||= {}; return (S.edit[tabNow()] = { ...blankEdit(), ...S.edit[tabNow()] }); }
const secAt = (p, y) => [...p.blocks].reverse().find((b) => b.top <= y + 1)?.id || p.blocks[0]?.id || "";
function patch(id, v) {
  const e = myEdit(), a = e.add.find((x) => x.id === id);
  if (a) {
    const d = docOf(tabNow()), p = d[Math.min(a.pg || 0, d.length - 1)];
    Object.assign(a, v);
    if (v.text !== undefined || v.rows !== undefined) delete a.ph;
    if (v.y !== undefined) { a.sec = secAt(p, v.y + Math.min(20, numOr(a.h) / 2)); a.y = v.y - (p.secs[a.sec] || 0); } // 다른 블록으로 옮기면 그 블록에 붙습니다
    return;
  }
  const blk = e.blk.find((x) => x.id + "/bg" === id);
  if (blk) { if (v.fill !== undefined) blk.fill = v.fill; return; }
  const b = baseOf(tabNow()).flatMap((p) => p.els).find((x) => x.id === id);
  if (!b) return;
  const s = (e.set[id] ||= {}), { x, y, ...rest } = v;
  Object.assign(s, rest);
  if (x !== undefined) s.dx = x - b.x;
  if (y !== undefined) {
    const p = docOf(tabNow()).find((q, i) => baseOf(tabNow())[i].els.includes(b)), sec = id.split("/")[0];
    s.dy = y - (b.y - blocksOf(baseOf(tabNow()).find((q) => q.els.includes(b)), e, tabNow()).find((x) => x.id === sec).from + p.secs[sec]);
  }
}
function addEl(el, at) {
  const spot = at || viewSpot(), e = myEdit(), p = curDoc()[spot.pg];
  const n = Math.max(0, ...e.add.map((a) => Number(a.id.slice(1)) || 0)) + 1;
  const x = at ? el.x : (p.w - el.w) / 2, y = at ? el.y : Math.max(0, Math.min(p.h - el.h, spot.y - el.h / 2));
  const sec = secAt(p, y);
  e.add.push({ ...el, id: "+" + n, pg: spot.pg, x, sec, y: y - (p.secs[sec] || 0), z: Math.max(0, ...p.order.values()) + 1 });
  return "+" + n;
}
// 지금 화면 한가운데에 보이는 쪽과 위치
function viewSpot() {
  const v = $(".ed-view").getBoundingClientRect(), mid = v.top + v.height / 2;
  const list = [...document.querySelectorAll("[data-pg]")], n = list.find((x) => x.getBoundingClientRect().bottom > mid) || list[list.length - 1];
  const pg = Number(n.dataset.pg);
  return { pg, y: (mid - n.getBoundingClientRect().top) / scaleOf(pg) };
}
function copyEl(id) {
  const { el, pg } = findEl(id), { id: _, dx, dy, z, sec, lock, href, ko, g, ...rest } = el;
  return structuredClone({ ...rest, pg });
}
function pasteEls(list) {
  const last = curDoc().length - 1;
  change(() => { const g = list.length > 1 ? newGroup() : 0; ED.sel = list.map((x) => addEl({ ...x, ...(g ? { g } : {}), x: x.x + 16, y: x.y + 16 }, { pg: Math.min(x.pg || 0, last) })); });
}
function removeEls(ids) {
  if (ids.length === 1 && isBlock(ids[0])) return removeBlock(ids[0].split("/")[0]);
  if (!ids.length) return;
  change(() => {
    const e = myEdit();
    ids.forEach((id) => { if (id[0] === "+") e.add = e.add.filter((a) => a.id !== id); else { e.del.push(id); delete e.set[id]; } });
    ED.sel = [];
  });
}
function stepEdit(back) {
  const from = back ? ED.undo : ED.redo, to = back ? ED.redo : ED.undo;
  if (!from.length) return;
  to.push(snap1());
  const [edit, design] = JSON.parse(from.pop());
  S.edit = edit; S.look = design; S.changed = [];
  render();
}

/* 블록: 순서 바꾸기, 넣기, 복제, 지우기, 길이 */
const isBlock = (id) => tabNow() === "page" && /\/bg$/.test(id || "") && !!findEl(id)?.el.lock;
const newGroup = () => Math.max(0, ...curDoc().flatMap((p) => p.els.map((x) => numOr(x.g)))) + 1;
function groupOf(id) {
  const g = findEl(id)?.el.g;
  return g ? curDoc().flatMap((p) => p.els.filter((x) => x.g === g).map((x) => x.id)) : [id];
}
function curBlock() { // 고른 블록, 없으면 화면 가운데에 보이는 블록
  const f = ED.sel.length ? findEl(ED.sel[ED.sel.length - 1]) : null;
  if (f?.el.sec) return f.el.sec;
  const s = viewSpot();
  return secAt(curDoc()[s.pg], s.y);
}
function orderBlocks(ids, sel) { change(() => { myEdit().ord = ids; if (sel) ED.sel = [sel + "/bg"]; }); }
function showBlock(id) { nodeOf(id + "/bg")?.scrollIntoView({ block: "nearest" }); }
function insertBlock({ h, fill = "@bg", els }, after) {
  const ids = curDoc()[0].blocks.map((b) => b.id);
  let id;
  change(() => {
    const e = myEdit(), k = curDoc()[0].w / 900, z = Math.max(0, ...curDoc()[0].order.values());
    id = "b" + (Math.max(0, ...e.blk.map((b) => Number(b.id.slice(1)))) + 1);
    let n = Math.max(0, ...e.add.map((a) => Number(a.id.slice(1)) || 0));
    e.blk.push({ id, h: h * k, fill });
    e.add.push(...els.map((x, i) => ({ ...sized(x, k), id: "+" + ++n, pg: 0, sec: id, z: z + i + 1 })));
    ids.splice(ids.indexOf(after) + 1, 0, id);
    e.ord = ids; ED.sel = [id + "/bg"];
  });
  showBlock(id);
}
function sized(el, k) { // 900 기준으로 적은 것을 지금 쪽 너비에 맞춥니다
  const out = { ...el };
  if (k !== 1) for (const f of ["x", "y", "w", "h", "fs", "py", "px", "rad", "sw"]) if (out[f]) out[f] *= k;
  return out;
}
function copyBlock(id) {
  const p = curDoc()[0], b = p.blocks.find((x) => x.id === id), k = 900 / p.w;
  const bg = p.els.find((x) => x.id === id + "/bg");
  insertBlock({ h: b.h * k, fill: bg?.fill, els: p.els.filter((x) => x.sec === id && x !== bg).map((x) => { const { pg, ...c } = copyEl(x.id); return sized({ ...c, y: x.y - b.top }, k); }) }, id);
}
function removeBlock(id) {
  const ids = curDoc()[0].blocks.map((b) => b.id);
  if (ids.length < 2) return alert("블록이 하나는 있어야 합니다.");
  change(() => {
    const e = myEdit();
    if (e.blk.some((b) => b.id === id)) e.blk = e.blk.filter((b) => b.id !== id); else e.hide.push(id);
    e.add = e.add.filter((a) => a.sec !== id);
    delete e.bh[id]; e.ord = e.ord.filter((x) => x !== id); ED.sel = [];
  });
}
function blockAct(what) {
  const id = ED.sel[0].split("/")[0], ids = curDoc()[0].blocks.map((b) => b.id), n = ids.indexOf(id);
  if (what === "b-dup") return copyBlock(id);
  if (what === "b-add") return insertBlock({ h: 300, els: [] }, id);
  if (what === "b-del") return removeBlock(id);
  const to = n + (what === "b-up" ? -1 : 1);
  if (to < 0 || to >= ids.length) return;
  ids.splice(n, 1); ids.splice(to, 0, id);
  orderBlocks(ids, id); showBlock(id);
}
// 블록 안에서 y 아래에 있는 것을 d만큼 내리고 블록을 그만큼 늘립니다 (change 안에서 부릅니다)
function pushDown(sec, y, d, keep = []) {
  if (tabNow() !== "page" || !d) return;
  const low = curDoc()[0].els.filter((x) => x.sec === sec && !x.id.endsWith("/bg") && !keep.includes(x.id) && x.y >= y - 2), e = myEdit(), more = () => { e.bh = { ...e.bh, [sec]: numOr(e.bh[sec]) + d }; };
  if (d > 0) more();
  low.forEach((x) => patch(x.id, { y: x.y + d }));
  if (d < 0) more();
}
// 글이 길어지거나 짧아지면 아래 내용을 그만큼 밀고 당깁니다
function grown(id, before, fn) {
  change(fn, true);
  const now = boxOf(id), sec = findEl(id)?.el.sec;
  if (!now || !before || Math.abs(now.h - before.h) < 1) return;
  pushDown(sec, before.y + before.h, now.h - before.h, [id]);
  paint(); save();
}
function insertMini(it) {
  const pages = curDoc(), k = pages[0].w / 900, h = tall(it) * k, els = it.els().map((x) => sized(x, k));
  change(() => {
    const g = els.length > 1 ? newGroup() : 0, add = (y, pg) => { ED.sel = els.map((x) => addEl({ ...x, ...(g ? { g } : {}), y: x.y + y }, { pg })); };
    if (tabNow() === "book") { const s = viewSpot(); return add(Math.max(0, s.y - h / 2), s.pg); }
    const sec = curBlock(), p = pages[0], b = p.blocks.find((x) => x.id === sec), picked = ED.sel.filter((id) => !id.endsWith("/bg")).map(boxOf).filter(Boolean);
    const inside = p.els.filter((x) => x.sec === sec && !x.id.endsWith("/bg")).map((x) => boxOf(x.id)).filter(Boolean);
    const list = picked.length ? picked : inside, end = list.length ? Math.max(...list.map((x) => x.y + x.h)) + 20 * k : b.top + 40 * k;
    const room = picked.length || !inside.length && b.h < h + 80 * k || inside.length;
    if (room) pushDown(sec, end - 20 * k, h + 20 * k);
    add(end, 0);
  });
}
function useSkin(v) { change(() => { myEdit().skin = v; }); }
function mapHTML() { // 오른쪽 작은 화면
  const pages = curDoc(), book = tabNow() === "book";
  return pages.map((p, i) => `<div class="ed-mini">${pageBox(p, i, false)}${(book ? [{ id: "", top: 0, h: p.h }] : p.blocks).map((b) => `<button type="button" ${book ? `data-go="${i}"` : `data-blk="${esc(b.id)}"`} style="top:${(b.top / p.h) * 100}%;height:${(b.h / p.h) * 100}%" aria-label="${book ? i + 1 + "쪽으로" : "블록으로 가기. 끌면 순서가 바뀝니다"}"></button>`).join("")}</div>`).join("");
}
function dragBlock(e, b) {
  const id = b.dataset.blk, box = b.parentElement, rows = () => [...box.querySelectorAll("[data-blk]")];
  let to = -1;
  e.preventDefault();
  gesture(e, (m) => {
    const all = rows();
    to = all.filter((x) => { const r = x.getBoundingClientRect(); return m.clientY > r.top + r.height / 2; }).length;
    b.classList.add("drag");
    let line = box.querySelector("hr");
    if (!line) { line = document.createElement("hr"); box.append(line); }
    line.style.top = (to < all.length ? all[to].offsetTop : box.clientHeight) + "px";
  }, (moved) => {
    if (!moved) { select([id + "/bg"]); nodeOf(id + "/bg")?.scrollIntoView({ block: "start" }); return; }
    const ids = rows().map((x) => x.dataset.blk), n = ids.indexOf(id);
    ids.splice(n, 1); ids.splice(to > n ? to - 1 : to, 0, id);
    orderBlocks(ids, id);
  });
}
function resizeBlock(e) {
  const id = ED.sel[0], sec = id.split("/")[0], b = curDoc()[0].blocks.find((x) => x.id === sec), s = scaleOf(0), box = document.querySelector(".ed-box");
  let d = 0;
  gesture(e, (m, mx, my) => { d = Math.max(60 - b.h, my / s); box.style.height = (b.h + d) * s + "px"; }, (moved) => { if (moved) change(() => { const v = myEdit(); v.bh = { ...v.bh, [sec]: numOr(v.bh[sec]) + d }; }); });
}

function renderPage() {
  if (ED.of !== S) Object.assign(ED, { of: S, sel: [], undo: [], redo: [], top: 0 });
  const tab = tabNow(), list = checks();
  if (ED.tab !== tab) Object.assign(ED, { tab, sel: [], top: 0 });
  ED.text = null;
  const ids = new Set(curDoc().flatMap((p) => p.els.map((x) => x.id)));
  ED.sel = ED.sel.filter((id) => ids.has(id));
  const rail = [["skin", "디자인", "M4 4h16v16H4zM4 10h16M10 10v10"], ["block", "블록", "M4 4h16v6H4zM4 14h16v6H4z"], ["mini", "미니블록", "M4 3h16M4 21h16M4 7h16v10H4zM12 9.500v5M9.500 12h5"], ["photo", "이미지", "M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8.500h.01"], ["el", "요소", "M8 3a4 4 0 1 0 .01 0M17 3l4.500 8h-9zM4 14h8v7H4zM17.500 14l3.500 2v3.500l-3.500 2-3.500-2V16z"], ["text", "텍스트", "M4 4h16v16H4zM8 8.500h8M12 8.500V16"]];
  const kind = (typeof KINDS !== "undefined" && KINDS.find(([k]) => k === S.kind)?.[1]) || "", front = srcOf("@front");
  const step = (n, t, sub = "") => `<h3 class="ed-h"><i>${n}</i>${t}${sub ? `<small>${sub}</small>` : ""}</h3>`;
  parkChat();
  $("#stage").innerHTML = `<div class="ed ed2${CHAT_LEFT ? " chat-left" : ""}">
    <aside class="ed-left">
      <div class="ed-seg" role="group" aria-label="만들 것"><button type="button" data-make="page" aria-pressed="${tab === "page"}">상세페이지</button><button type="button" data-make="book" aria-pressed="${tab === "book"}">카탈로그</button></div>
      <p class="ed-lt">무엇을 만들까요?</p>
      <div class="ed-what">${front ? `<img src="${esc(front)}" alt="">` : "<span></span>"}<span><small>${kind ? `${kind}용` : "유형 고르기 전"}</small><b>${esc(S.a.name || "새 제품")}</b></span><button type="button" class="link" data-gostep="type">변경 →</button></div>
      ${tab === "page" && !freeView() ? step(1, "블록 순서", "누르면 그 블록으로") + `<div class="ed-list" aria-label="블록 목록">${blockListHTML()}</div>` : step(1, tab === "book" ? "쪽" : "블록", "") + `<p class="ed-note">${tab === "book" ? "카탈로그는 미리보기에서 쪽마다 고칩니다." : "AI가 만든 디자인입니다. 고칠 곳은 채팅으로 알려 주세요."}</p>`}
      ${step(2, "분위기")}<button type="button" class="ed-row" data-panel="skin">디자인 고르기<span>›</span></button>
      ${CHAT_LEFT ? step(3, "AI에게 부탁하기") + `<div class="ed-chatslot"></div>` : ""}
      <div class="ed-go">
        ${list.length ? `<details class="ed-pop up"><summary>검수 ${list.length}건 확인하기</summary><ul>${list.map(([k, text]) => (k ? `<li><button type="button" data-open="${k}">${esc(text)}</button></li>` : `<li>${esc(text)}</li>`)).join("")}</ul></details>` : `<p class="ed-ok">검수에 걸린 곳이 없습니다</p>`}
        <button type="button" class="main ed-big" data-ed="approve">승인하기</button>
      </div>
    </aside>
    ${ED.panel ? `<div class="ed-panel" data-of="${ED.panel}">${panelHTML()}</div>` : ""}
    <div class="ed-main">
      <div class="ed-top">
        <div class="ed-rail" role="group" aria-label="넣을 것">${rail.map(([k, t, i]) => `<button type="button" data-panel="${k}" aria-pressed="${ED.panel === k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${i}"/></svg>${t}</button>`).join("")}</div>
        <span class="ed-hist"><button type="button" data-ed="undo" aria-label="되돌리기" title="되돌리기 (Ctrl+Z)"${ED.undo.length ? "" : " disabled"}>↶</button><button type="button" data-ed="redo" aria-label="다시 하기" title="다시 하기 (Ctrl+Y)"${ED.redo.length ? "" : " disabled"}>↷</button></span>
        ${S.history.length ? `<details class="ed-pop"><summary>고친 기록 ${S.history.length}</summary><ul>${S.history.map((h, i) => `<li>버전 ${i + 2}: ${esc(h.what)} (요청: ${esc(h.text)})</li>`).join("")}</ul></details>` : ""}
        <label class="ed-ko-t"><input type="checkbox" id="korean" ${S.korean ? "checked" : ""}>한국어 뜻</label>
      </div>
      <div class="ed-hint" id="eguide"></div>
      <div class="ed-ctx"></div>
      <div class="ed-body">
        <div class="ed-view"><div class="ed-pages cv" lang="en"></div></div>
        <div class="ed-map" aria-label="전체 보기"></div>
        <div class="ed-zoom" role="group" aria-label="화면 크기"><button type="button" data-ed="out" aria-label="작게 보기">−</button><button type="button" data-ed="fit" title="화면에 맞추기"></button><button type="button" data-ed="in" aria-label="크게 보기">+</button></div>
      </div>
    </div>
  </div>`;
  if (CHAT_LEFT && matchMedia("(min-width: 901px)").matches) $(".ed-chatslot").append($(".chat")); // 휴대폰은 채팅을 아래에 그대로 둡니다
  markList();  const view = $(".ed-view"), top = ED.top;
  drawPages();
  view.scrollTop = top;
  view.addEventListener("scroll", () => { ED.top = view.scrollTop; });
  const panel = $(".ed-panel");
  if (panel) { if (ED.ptop?.of === ED.panel) panel.scrollTop = ED.ptop.top; panel.addEventListener("scroll", () => { ED.ptop = { of: ED.panel, top: panel.scrollTop }; }); }
}
function drawPages() {
  const w = curDoc()[0].w, box = $(".ed-pages"), room = $(".ed-view").clientWidth - 48;
  box.style.width = (ED.zoom ? w * ED.zoom : Math.max(240, Math.min(room, w * 1.2))) + "px";
  $('[data-ed="fit"]').textContent = Math.round((box.clientWidth / w) * 100) + "%";
  paint(); drawCtx();
}
function paint() {
  if (freeView()) { // AI 디자인은 그대로 보여 줍니다
    const box = $(".ed-pages"), w = baseOf("page")[0].w;
    box.innerHTML = `<div class="ed-free" inert style="width:${w}px;zoom:${box.clientWidth / w}">${pageHTML(S.korean)}</div>`;
    $(".ed-map").innerHTML = ""; fitFree();
    return;
  }
  $(".ed-pages").innerHTML = curDoc().map((p, i) => pageBox(p, i, true)).join(""); $(".ed-map").innerHTML = mapHTML(); drawSel();
}
const BLOCK_TOOLS = [["b-up", "↑ 위로"], ["b-down", "↓ 아래로"], ["b-dup", "복제"], ["b-add", "＋ 빈 블록"], ["b-del", "삭제"]];
const CORNERS = { nw: [-1, -1], ne: [1, -1], se: [1, 1], sw: [-1, 1] }, SIDES = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
function drawSel() {
  setTimeout(markList);
  document.querySelectorAll(".ed-sel").forEach((x) => { x.innerHTML = ""; });
  document.querySelectorAll(".cv-el.on, [data-blk].on").forEach((x) => x.classList.remove("on"));
  const one = ED.sel.length === 1 && !ED.text;
  for (const id of ED.sel) {
    const b = boxOf(id), f = findEl(id);
    if (!b) continue;
    nodeOf(id).classList.add("on");
    if (isBlock(id)) document.querySelector(`[data-blk="${CSS.escape(f.el.sec)}"]`)?.classList.add("on");
    const s = scaleOf(b.pg), el = f.el;
    const hs = !one || el.lock ? [] : b.h * s < 26 ? (el.t === "text" ? ["nw", "e"] : ["w", "e"]) : [...Object.keys(CORNERS), ...(el.t === "text" || el.t === "table" ? ["e", "w"] : Object.keys(SIDES))];
    const ko = S.korean && one && el.ko ? `<em class="ed-ko">뜻: ${esc(el.ko)}</em>` : "";
    pageNode(b.pg).querySelector(".ed-sel").insertAdjacentHTML("beforeend", `<div class="ed-box${el.lock ? " lock" : ""}" style="left:${b.x * s}px;top:${b.y * s}px;width:${b.w * s}px;height:${b.h * s}px;transform:rotate(${b.r}deg)">${hs.map((h) => `<i class="h-${h}" data-h="${h}"></i>`).join("")}${hs.length ? `<i class="h-rot" data-h="rot" title="돌리기">↻</i>` : ""}${one && isBlock(id) ? `<span class="ed-btools">${BLOCK_TOOLS.map(([k, t]) => `<button type="button" data-ed="${k}">${t}</button>`).join("")}</span><i class="h-blk" data-h="blk" title="끌어서 블록 길이 바꾸기"></i>` : ""}${ko}</div>`);
  }
}
const hex = (c) => {
  const m = /rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(c || "");
  return m ? "#" + m.slice(1, 4).map((x) => Number(x).toString(16).padStart(2, "0")).join("") : /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#111111";
};
// 고른 요소를 고치는 도구 줄
function drawCtx() {
  const box = $(".ed-ctx"), els = ED.sel.map((id) => findEl(id)?.el).filter(Boolean);
  if (freeView()) { box.innerHTML = `<p>AI가 만든 디자인입니다. 고칠 곳은 왼쪽에서 말로 알려 주세요.</p><button type="button" data-ed="loose">요소별로 직접 고치기</button>`; return; }
  if (!els.length) { box.innerHTML = `<p>누르면 옮기고, 글자는 두 번 누르면 고칩니다.</p>${edited(tabNow()) ? `<button type="button" data-ed="reset">처음 상태로</button>` : ""}`; return; }
  const el = els[0], all = (t) => els.every((x) => x.t === t);
  const color = (k, name) => `<label class="ed-color" title="${name}"><input type="color" data-k="${k}" value="${hex(el[k])}" aria-label="${name}"><span>${name}</span></label>`;
  const b = (act, text, name, on) => `<button type="button" data-ed="${act}" title="${name}" aria-label="${name}"${on === undefined ? "" : ` aria-pressed="${!!on}"`}>${text}</button>`;
  const n = (k, name, max, v) => `<label class="ed-num">${name}<input type="number" data-k="${k}" min="0" max="${max}" value="${Math.round(v)}" aria-label="${name || "글자 크기"}"></label>`;
  const out = [];
  if (els.length === 1 && isBlock(el.id)) { box.innerHTML = `<strong>블록</strong>` + BLOCK_TOOLS.map(([k, t]) => b(k, t, t)).join("") + color("fill", "배경색"); return; }
  if (els.length === 1 && el.t === "chart") out.push(color("fill", "색"), color("c", "글자색"), `<button type="button" data-panel="data">숫자 고치기</button>`);
  if (els.length === 1 && el.t === "table") out.push(n("fs", "", 200, el.fs), color("c", "글자색"), color("sc", "선 색"), color("fill", "칸 색"), `<button type="button" data-panel="data">내용 고치기</button>`);
  if (all("text")) out.push(
    `<select data-k="font" aria-label="글꼴">${FONTS.map(([v, t]) => `<option value="${v}"${(el.font || "sans") === v ? " selected" : ""}>${t}</option>`).join("")}</select>`,
    n("fs", "", 200, el.fs), b("bold", "<b>B</b>", "굵게", el.fw >= 600), b("it", "<i>I</i>", "기울임", el.it), b("un", "<u>U</u>", "밑줄", el.un), color("c", "글자색"),
    b("al-left", "왼쪽", "왼쪽 맞춤", el.al === "left"), b("al-center", "가운데", "가운데 맞춤", el.al === "center"), b("al-right", "오른쪽", "오른쪽 맞춤", el.al === "right"), n("ls", "자간", 40, numOr(el.ls)), `<label class="ed-num">줄간격<input type="number" data-k="lh" min="0.8" max="3" step="0.1" value="${Math.round(numOr(el.lh, 1.5) * 10) / 10}"></label>`);
  if (els.every((x) => x.t === "shape" || (x.t === "text" && x.fill))) out.push(color("fill", "색"));
  if (all("img") && els.length === 1) out.push(b("swap", "사진 바꾸기", "사진 바꾸기"), b("fit-img", el.fit === "contain" ? "칸 채우기" : "전체 보기", "사진 맞춤"));
  out.push(b("front", "맨 앞", "맨 앞으로"), b("back", "맨 뒤", "맨 뒤로"), b("dup", "복제", "복제 (Ctrl+D)"), b("del", "지우기", "지우기 (Delete)"), b("lock", el.lock ? "잠금 풀기" : "잠그기", el.lock ? "잠금 풀기" : "잠그기"));
  if (tabNow() === "page") out.push(b("dupdown", "아래에 하나 더", "바로 아래에 똑같이 넣고 나머지를 밀기"));
  if (els.length > 1) out.push(els.every((x) => x.g && x.g === el.g) ? b("ungroup", "묶음 풀기", "묶음 풀기") : b("group", "묶기", "한 덩어리로 묶기"), b("line-left", "⇤", "왼쪽 끝 맞추기"), b("line-mid", "↔", "가운데 맞추기"), b("line-right", "⇥", "오른쪽 끝 맞추기"));
  if (all("shape")) out.push(color("sc", /^g[vh]$/.test(el.k) ? "끝 색" : "테두리"), n("sw", "굵기", 40, numOr(el.sw)));
  if (all("img") || els.every((x) => ["rect", "round"].includes(x.k))) out.push(n("rad", "둥글게", 400, numOr(el.rad ?? (el.k === "round" ? 18 : 0))));
  out.push(`<label class="ed-num">투명도<input type="range" data-k="o" min="0.1" max="1" step="0.05" value="${numOr(el.o ?? 1, 1)}"></label>`);
  box.innerHTML = out.join("");
}
function panelHTML() {
  const el = ED.sel.length === 1 ? findEl(ED.sel[0])?.el : null;
  const name = { skin: "디자인", block: "블록 넣기", mini: "미니블록 넣기", photo: "이미지 넣기", el: "요소 넣기", text: "텍스트 넣기", data: el?.t === "table" ? "표 내용" : "차트 숫자" }[ED.panel];
  const top = `<div class="ed-ptop"><strong>${name}</strong><button type="button" data-panel="${ED.panel}" aria-label="닫기">✕</button></div>`;
  if (ED.panel === "skin") return top + skinHTML();
  if (ED.panel === "data") return top + (el && ["table", "chart"].includes(el.t) ? `<p>${el.t === "table" ? "한 줄이 표의 한 줄입니다. 칸은 | 로 나눕니다." : "한 줄에 하나씩, 이름과 숫자를 쉼표로 나눠 적습니다."}</p><textarea data-k="rows" rows="10" aria-label="${name}">${esc(el.rows || "")}</textarea><button type="button" class="main">바꾸기</button>` : "<p>표나 차트를 먼저 골라 주세요.</p>");
  if (ED.panel === "photo") {
    const mine = [["@front", srcOf("@front")], ...S.extra.map((x, i) => ["@x" + i, x.src])].filter((x) => x[1]);
    if (freeView()) return top + photoKindsHTML() + "<p>새 사진은 맨 아래에 붙습니다. 다시 디자인하면 어울리는 자리로 들어갑니다.</p>";
    return top + (tabNow() === "page" ? photoKindsHTML() : "") + `<button type="button" class="sub" data-add="file">자유롭게 놓을 사진 올리기</button>${mine.length ? `<p>이 제품의 사진</p><div class="ed-grid two">${mine.map(([k, src]) => `<button type="button" data-add="i:${k}"><img src="${esc(src)}" alt="제품 사진"></button>`).join("")}</div>` : ""}<p>사진을 홍보물 위로 끌어다 놓아도 됩니다. 사진 위에 놓으면 그 사진이 바뀝니다.</p>`;
  }
  if (ED.panel === "block" && tabNow() === "book") return top + "<p>카탈로그는 한 쪽이 정해진 크기라 블록을 넣지 않습니다. 미니블록이나 요소를 넣어 주세요.</p>";
  return top + libHTML(ED.panel);
}

/* 4. 넣기와 바꾸기 */
async function loadImage(file) { // 다시 그려서 크기를 줄이고 위치 정보(EXIF)를 뺍니다
  const bmp = await createImageBitmap(file), k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const cv = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
  return { src: cv.toDataURL("image/webp", 0.85), ratio: cv.height / cv.width };
}
async function placeFile(file, swap) {
  let img;
  try { img = await loadImage(file); } catch { return alert("이 파일은 사진으로 열 수 없습니다. JPG나 PNG를 골라 주세요."); }
  if (!onEditor()) return;
  change(() => {
    if (swap) return patch(swap, { src: img.src });
    const w = curDoc()[viewSpot().pg].w * 0.4;
    ED.sel = [addEl({ t: "img", src: img.src, w, h: w * img.ratio, fit: "cover" })];
  });
}
function pickFile(swap) {
  const f = Object.assign(document.createElement("input"), { type: "file", accept: "image/*" });
  f.onchange = () => f.files[0] && placeFile(f.files[0], swap);
  f.click();
}
function addKind(k) {
  if (k === "file") return pickFile();
  if (k.startsWith("lib:")) {
    const [, name, i, j] = k.split(":"), it = LIBS[name][i][1][j];
    if (name === "block") return insertBlock({ h: tall(it), fill: it.fill, els: it.els() }, curBlock());
    if (name === "mini") return insertMini(it);
    const s = viewSpot(), p = curDoc()[s.pg], u = p.w / 900, w = it.w * u, h = tall(it) * u, left = (p.w - w) / 2, top = Math.max(0, Math.min(p.h - h, s.y - h / 2));
    return change(() => { const list = it.els(), g = list.length > 1 ? newGroup() : 0; ED.sel = list.map((x) => { const e = sized(x, u); return addEl({ ...e, ...(g ? { g } : {}), x: e.x + left, y: e.y + top }, { pg: s.pg }); }); });
  }
  if (k.startsWith("i:")) { const w = curDoc()[0].w * 0.4; change(() => { ED.sel = [addEl({ t: "img", src: k.slice(2), w, h: w * 0.66, fit: "cover" })]; }); }
}
function edAct(what) {
  const ids = ED.sel, els = ids.map((id) => findEl(id).el), el = els[0];
  const each = (v) => change(() => ids.map((id) => [id, typeof v === "function" ? v(findEl(id).el, id) : v]).forEach(([id, x]) => patch(id, x)));
  if (what === "undo") return stepEdit(true);
  if (what === "redo") return stepEdit(false);
  if (what === "approve") return approvePage();
  if (what === "loose") return loosen();
  if (what === "reset") { if (confirm("직접 고친 것을 모두 지우고 AI가 만든 처음 상태로 돌릴까요?")) change(() => { S.edit[tabNow()] = blankEdit(); }); return; }
  if (["in", "out", "fit"].includes(what)) {
    const now = $(".ed-pages").clientWidth / curDoc()[0].w;
    ED.zoom = what === "fit" ? 0 : Math.max(0.25, Math.min(2.5, now * (what === "in" ? 1.25 : 0.8)));
    return drawPages();
  }
  if (!el) return;
  if (what.startsWith("b-")) return blockAct(what);
  if (what === "group") return change(() => { const g = newGroup(); ids.forEach((id) => patch(id, { g })); });
  if (what === "ungroup") return each({ g: 0 });
  if (what === "dupdown") { // 고른 것을 바로 아래에 하나 더 (목록 항목 늘리기)
    const bs = ids.map(boxOf), y = Math.min(...bs.map((x) => x.y)), end = Math.max(...bs.map((x) => x.y + x.h)), d = end - y + 16, sec = el.sec, copies = ids.map(copyEl);
    return change(() => { pushDown(sec, end, d, ids); const g = copies.length > 1 ? newGroup() : 0; ED.sel = copies.map((x) => addEl({ ...x, ...(g ? { g } : {}), y: x.y + d }, { pg: x.pg || 0 })); });
  }
  if (what === "del") return removeEls(ids);
  if (what === "dup") return pasteEls(ids.map(copyEl));
  if (what === "swap") return pickFile(ids[0]);
  if (what === "fit-img") return each({ fit: el.fit === "contain" ? "cover" : "contain" });
  if (what === "bold") return each({ fw: el.fw >= 600 ? 400 : 700 });
  if (what === "it" || what === "un") return each({ [what]: el[what] ? 0 : 1 });
  if (what === "lock") return each({ lock: el.lock ? 0 : 1 });
  if (what.startsWith("al-")) return each({ al: what.slice(3) });
  if (what === "front" || what === "back") return each((x, id) => {
    const z = [...findEl(id).p.order].filter(([o]) => !(o.id.endsWith("/bg") && o.lock)).map(([, n]) => n);
    return { z: what === "front" ? Math.max(...z) + 1 : Math.min(...z) - 1 };
  });
  if (what.startsWith("line-")) {
    const left = Math.min(...els.map((x) => x.x)), right = Math.max(...els.map((x) => x.x + x.w));
    return each((x) => ({ x: what === "line-left" ? left : what === "line-right" ? right - x.w : (left + right - x.w) / 2 }));
  }
}

/* 5. 글자 쓰기 */
function startText(id) {
  const n = nodeOf(id), f = findEl(id);
  if (!n || f.el.t !== "text") return;
  const before = boxOf(id);
  ED.sel = [id]; ED.text = id;
  drawSel(); drawCtx();
  try { n.contentEditable = "plaintext-only"; } catch { n.contentEditable = "true"; }
  n.focus();
  getSelection().selectAllChildren(n);
  n.addEventListener("input", drawSel);
  n.addEventListener("blur", () => {
    if (ED.text !== id) return;
    const text = n.innerText.replace(/\n+$/, "");
    ED.text = null; n.contentEditable = "false";
    if (!text.trim()) return removeEls([id]);
    if (text !== f.el.text) grown(id, before, () => patch(id, { text })); else drawSel();
  }, { once: true });
}

/* 6. 마우스와 손가락으로 옮기기·크기 바꾸기·돌리기 */
const onEditor = () => !view && !shared && S.step === "page" && !!$(".ed-view");
function edPointer(e) {
  const strip = e.target.closest(".ed-map [data-blk]");
  if (strip && onEditor() && !e.button) { document.activeElement?.blur(); return dragBlock(e, strip); }
  if (freeView()) return;
  if (!onEditor() || e.button || !e.target.closest(".ed-view") || e.target.closest("button")) return;
  const v = $(".ed-view"), vr = v.getBoundingClientRect();
  if (e.clientX > vr.left + v.clientWidth || e.clientY > vr.top + v.clientHeight) return; // 스크롤 막대
  if (ED.text && e.target.closest("[data-el]")?.dataset.el === ED.text) return;
  document.activeElement?.blur(); // 쓰던 글자나 도구 칸의 값을 먼저 저장합니다
  const t = document.elementFromPoint(e.clientX, e.clientY);
  if (!t) return;
  const touch = e.pointerType === "touch", h = t.dataset.h, node = t.closest("[data-el]"), id = node?.dataset.el;
  if (!touch || h) e.preventDefault();
  if (h) return h === "blk" ? resizeBlock(e) : h === "rot" ? rotate(e) : resize(e, h);
  if (touch && !ED.sel.includes(id)) { // 손가락은 먼저 눌러 고르고, 고른 것만 옮깁니다 (나머지는 화면 넘기기)
    return addEventListener("pointerup", (u) => { if (Math.hypot(u.clientX - e.clientX, u.clientY - e.clientY) < 8) select(id ? groupOf(id) : []); }, { once: true });
  }
  const locked = id && node.hasAttribute("data-lock");
  if (e.shiftKey && id && !locked) return select(ED.sel.includes(id) ? ED.sel.filter((x) => !groupOf(id).includes(x)) : [...new Set([...ED.sel, ...groupOf(id)])]);
  if (!id || locked) return marquee(e, id);
  if (!ED.sel.includes(id)) select(groupOf(id));
  move(e);
}
function select(ids) {
  setTimeout(markList);
  const shut = ED.panel === "data" && ids[0] !== ED.sel[0];
  ED.sel = ids;
  if (shut) { ED.panel = ""; return renderPage(); }
  drawSel(); drawCtx();
}
function gesture(e, onMove, onEnd) {
  let moved = false;
  ED.busy = true;
  const mv = (m) => { if (!moved && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 4) return; moved = true; onMove(m, m.clientX - e.clientX, m.clientY - e.clientY); };
  const end = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); ED.busy = false; document.querySelectorAll(".ed-guide").forEach((g) => g.remove()); onEnd(moved); };
  addEventListener("pointermove", mv); addEventListener("pointerup", end); addEventListener("pointercancel", end);
}
function place(id, b) { // 끄는 동안은 화면만 바꾸고, 놓을 때 저장합니다
  const n = nodeOf(id), f = findEl(id), s = scaleOf(b.pg), u = (x) => `${(x / f.p.w) * 100}cqw`, text = f.el.t === "text" || f.el.t === "table";
  Object.assign(n.style, { left: u(b.x), top: u(b.y), width: u(b.w), transform: `rotate(${b.r || 0}deg)` });
  if (!text) n.style.height = u(b.h);
  if (b.fs) n.style.fontSize = u(b.fs);
  Object.assign(document.querySelectorAll(".ed-box")[ED.sel.indexOf(id)].style, { left: b.x * s + "px", top: b.y * s + "px", width: b.w * s + "px", height: (text ? n.offsetHeight : b.h * s) + "px", transform: `rotate(${b.r || 0}deg)` });
}
function move(e) {
  const ids = ED.sel.filter((id) => !findEl(id).el.lock), from = new Map(ids.map((id) => [id, boxOf(id)])), now = new Map(from);
  if (!ids.length) return;
  const bs = [...from.values()], pg = bs[0].pg, s = scaleOf(pg), p = curDoc()[pg];
  const L = Math.min(...bs.map((b) => b.x)), R = Math.max(...bs.map((b) => b.x + b.w)), T = Math.min(...bs.map((b) => b.y)), B = Math.max(...bs.map((b) => b.y + b.h));
  const rest = p.els.filter((x) => !from.has(x.id)).map((x) => boxOf(x.id)).filter(Boolean);
  const xs = [0, p.w / 2, p.w, ...rest.flatMap((b) => [b.x, b.x + b.w / 2, b.x + b.w])], ys = [0, p.h, ...rest.flatMap((b) => [b.y, b.y + b.h / 2, b.y + b.h])];
  const snap = (edges, lines) => { let best = null; for (const a of edges) for (const l of lines) { const d = l - a; if (Math.abs(d) < 5 / s && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, l }; } return best; };
  gesture(e, (m, mx, my) => {
    let dx = mx / s, dy = my / s;
    if (m.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    const gx = snap([L + dx, (L + R) / 2 + dx, R + dx], xs), gy = snap([T + dy, (T + B) / 2 + dy, B + dy], ys);
    if (gx) dx += gx.d;
    if (gy) dy += gy.d;
    document.querySelectorAll(".ed-guide").forEach((g) => g.remove());
    const sel = pageNode(pg).querySelector(".ed-sel");
    if (gx) sel.insertAdjacentHTML("beforeend", `<b class="ed-guide v" style="left:${gx.l * s}px"></b>`);
    if (gy) sel.insertAdjacentHTML("beforeend", `<b class="ed-guide" style="top:${gy.l * s}px"></b>`);
    for (const [id, b] of from) { const n = { ...b, x: b.x + dx, y: b.y + dy }; now.set(id, n); place(id, n); }
  }, (moved) => { if (moved) change(() => now.forEach((b, id) => patch(id, { x: b.x, y: b.y }))); });
}
function resize(e, h) {
  const id = ED.sel[0], b = boxOf(id), el = findEl(id).el, s = scaleOf(b.pg), a = (b.r * Math.PI) / 180;
  const [hx, hy] = CORNERS[h] || SIDES[h], corner = hx && hy;
  let now = b;
  gesture(e, (m, mx, my) => {
    const gx = mx / s, gy = my / s, lx = gx * Math.cos(a) + gy * Math.sin(a), ly = -gx * Math.sin(a) + gy * Math.cos(a);
    let w = Math.max(8, b.w + hx * lx), hh = Math.max(2, b.h + hy * ly), fs;
    if (corner && (el.t !== "shape" || m.shiftKey)) { // 글자와 사진은 비율을 지킵니다
      let k = Math.max(0.05, (hx * lx * b.w + hy * ly * b.h) / (b.w ** 2 + b.h ** 2) + 1);
      if (el.t === "text" || el.t === "table") { fs = Math.max(6, Math.min(200, el.fs * k)); k = fs / el.fs; }
      w = b.w * k; hh = b.h * k;
    }
    const cx = ((w - b.w) / 2) * hx, cy = ((hh - b.h) / 2) * hy; // 반대쪽 모서리는 그 자리에 둡니다
    now = { ...b, w, h: hh, fs, x: b.x + b.w / 2 + cx * Math.cos(a) - cy * Math.sin(a) - w / 2, y: b.y + b.h / 2 + cx * Math.sin(a) + cy * Math.cos(a) - hh / 2 };
    place(id, now);
  }, (moved) => { if (moved) change(() => patch(id, { x: now.x, y: now.y, w: now.w, ...(el.t === "text" || el.t === "table" ? {} : { h: now.h }), ...(now.fs ? { fs: now.fs } : {}) })); });
}
function rotate(e) {
  const id = ED.sel[0], b = boxOf(id), s = scaleOf(b.pg), o = pageNode(b.pg).getBoundingClientRect();
  const cx = o.left + (b.x + b.w / 2) * s, cy = o.top + (b.y + b.h / 2) * s, deg = (m) => (Math.atan2(m.clientY - cy, m.clientX - cx) * 180) / Math.PI, start = deg(e);
  let now = b;
  gesture(e, (m) => {
    let r = ((Math.round(b.r + deg(m) - start) + 540) % 360) - 180;
    const near = Math.round(r / 45) * 45;
    if (Math.abs(near - r) < 5) r = near;
    now = { ...b, r }; place(id, now);
  }, (moved) => { if (moved) change(() => patch(id, { r: now.r })); });
}
// 빈 곳을 끌면 여러 개를 한꺼번에 고릅니다
function marquee(e, id) {
  const box = Object.assign(document.createElement("div"), { className: "ed-marquee" }), pg = e.target.closest("[data-pg]")?.dataset.pg;
  let a = null;
  gesture(e, (m) => {
    if (!box.isConnected) document.body.append(box);
    a = { l: Math.min(e.clientX, m.clientX), t: Math.min(e.clientY, m.clientY), r: Math.max(e.clientX, m.clientX), b: Math.max(e.clientY, m.clientY) };
    Object.assign(box.style, { left: a.l + "px", top: a.t + "px", width: a.r - a.l + "px", height: a.b - a.t + "px" });
  }, (moved) => {
    box.remove();
    if (!moved) return select(id ? [id] : []);
    select([...document.querySelectorAll(".ed-view [data-el]:not([data-lock])")].filter((n) => { const r = n.getBoundingClientRect(); return (pg === undefined || n.closest("[data-pg]").dataset.pg === pg) && r.left < a.r && r.right > a.l && r.top < a.b && r.bottom > a.t; }).map((n) => n.dataset.el));
  });
}

function fieldValue(f) {
  const k = f.dataset.k;
  if (k === "rows") return { rows: f.value.slice(0, 2000) };
  if (k === "font" || f.type === "color") return { [k]: f.value, ...(k === "sc" && !numOr(findEl(ED.sel[0])?.el.sw) ? { sw: 2 } : {}) };
  return { [k]: k === "fs" ? Math.max(6, Math.min(200, Number(f.value) || 16)) : numOr(f.value) };
}
function startEditor() {
  const stage = $("#stage");
  stage.addEventListener("pointerdown", edPointer);
  stage.addEventListener("dblclick", (e) => { const n = e.target.closest(".ed-view [data-el]"); if (!n || ED.text === n.dataset.el) return;
    const id = n.dataset.el, el = findEl(id).el;
    if (el.t === "text") return startText(id);
    if (el.t === "img" && !srcOf(el.src)) return pickFile(id);
    if (el.t === "table" || el.t === "chart") { ED.sel = [id]; ED.panel = "data"; return renderPage(); }
    if (!el.lock) select([id]); });
  stage.addEventListener("click", (e) => {
    const b = e.target.closest("button"), slot = e.target.closest(".ed-view [data-el]");
    if (!b && slot && onEditor() && slotClick(slot.dataset.el)) return;
    if (!b || !onEditor()) return;
    if (b.dataset.ed) edAct(b.dataset.ed);
    if (b.dataset.skin !== undefined) useSkin(b.dataset.skin);
    if (b.dataset.slot) addPhotos(b.dataset.slot);
    if (b.dataset.lookai !== undefined) aiDesign(AI.lookNote || "");
    if (b.dataset.lookreset !== undefined) change(() => { S.look = null; });
    if (b.dataset.go) pageNode(b.dataset.go).scrollIntoView({ block: "start" });
    if (b.dataset.cat) { const p = $(".ed-panel"); p.scrollTop += p.querySelector(`[data-sec="${b.dataset.cat}"]`).getBoundingClientRect().top - p.getBoundingClientRect().top - 8; }
    if (b.dataset.panel && freeView() && !["skin", "photo"].includes(b.dataset.panel)) return loosen();
    if (b.dataset.panel) { ED.panel = ED.panel === b.dataset.panel ? "" : b.dataset.panel; renderPage(); }
    if (b.dataset.add) addKind(b.dataset.add);
    if (b.dataset.bg) {
      let bgs = ED.sel.filter((id) => id.endsWith("/bg"));
      if (!bgs.length) { const s = viewSpot(); bgs = curDoc()[s.pg].els.filter((x) => x.id.endsWith("/bg") && x.y <= s.y && x.y + x.h >= s.y).map((x) => x.id); }
      change(() => bgs.forEach((id) => patch(id, { fill: b.dataset.bg })));
    }
  });
  stage.addEventListener("input", (e) => {
    const f = e.target;
    if (f.id === "ai-look") { AI.lookNote = f.value; return; }
    if (f.classList.contains("ed-find")) {
      const q = f.value.trim();
      document.querySelectorAll(".ed-panel [data-sec]").forEach((x) => { let any = false; x.querySelectorAll("[data-name]").forEach((y) => { y.hidden = !y.dataset.name.includes(q); any ||= !y.hidden; }); x.hidden = !any; });
      return;
    }
    if (!f.dataset.k || !["color", "range"].includes(f.type)) return;
    if (!ED.live) { keepUndo(); ED.live = true; }
    ED.sel.forEach((id) => patch(id, fieldValue(f)));
    paint();
  });
  stage.addEventListener("change", (e) => {
    if (e.target.id === "korean" && onEditor()) { if (freeView()) paint(); else drawSel(); }
    if (e.target.dataset.k) { const v = fieldValue(e.target), id = ED.sel[0], one = ED.sel.length === 1 && ["fs", "lh", "ls", "font", "rows"].includes(e.target.dataset.k) ? boxOf(id) : null;
      if (one) grown(id, one, () => patch(id, v)); else change(() => ED.sel.forEach((x) => patch(x, v)), true); }
  });
  stage.addEventListener("dragover", (e) => { if (onEditor()) e.preventDefault(); });
  stage.addEventListener("drop", (e) => { if (!onEditor()) return; e.preventDefault(); if (freeView()) return loosen(); const f = [...e.dataTransfer.files].find((x) => x.type.startsWith("image/")); const n = e.target.closest(".ed-view [data-el]"); if (f) placeFile(f, n && findEl(n.dataset.el)?.el.t === "img" ? n.dataset.el : undefined); });
  addEventListener("keydown", (e) => {
    if (!onEditor()) return;
    if (ED.text) { if (e.key === "Escape") document.activeElement.blur(); return; }
    if (e.target.closest?.("input:not([type=color], [type=range], [type=checkbox]), textarea, select")) return;
    const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), arrow = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    if (c && k === "z") { e.preventDefault(); return stepEdit(!e.shiftKey); }
    if (c && k === "y") { e.preventDefault(); return stepEdit(false); }
    if (freeView()) return;
    if (c && k === "v" && ED.clip.length) { e.preventDefault(); return pasteEls(ED.clip); }
    if (!ED.sel.length) return;
    if (c && k === "c") { ED.clip = ED.sel.map(copyEl); return; }
    if (c && k === "d") { e.preventDefault(); return edAct("dup"); }
    if (k === "delete" || k === "backspace") { e.preventDefault(); return removeEls(ED.sel); }
    if (k === "escape") return select([]);
    if (k === "enter" && ED.sel.length === 1 && e.target === document.body) { e.preventDefault(); return startText(ED.sel[0]); }
    if (arrow && !e.target.closest?.("input")) {
      const ids = ED.sel.filter((id) => !findEl(id).el.lock), n = e.shiftKey ? 10 : 1;
      if (!ids.length) return;
      e.preventDefault();
      change(() => ids.forEach((id) => { const { el } = findEl(id); patch(id, { x: el.x + arrow[0] * n, y: el.y + arrow[1] * n }); }));
    }
  });
  addEventListener("resize", () => { if (onEditor() && !ED.text && !ED.busy) drawPages(); });
  // 글꼴을 다 불러오면 줄바꿈이 달라질 수 있어 원본을 다시 잽니다
  document.fonts?.addEventListener("loadingdone", () => {
    baseCache.clear();
    const s = view || S.step;
    if (!ED.text && !ED.busy && (onEditor() || (["buyer", "more"].includes(s) && edited(s === "more" ? "book" : "page")))) render();
  });
}

/* 7. 링크에 담기. 바꾼 것만 담고, 직접 올린 사진은 너무 커서 뺍니다. */
const EDIT_NUMS = "dx dy x y w h r o z fs fw lh sw rad px py pg lock it un blend bal g ls ph".split(" "), EDIT_TEXTS = "text font c fill sc al fit src t k sec id mk rows".split(" ");
function cleanEl(o) {
  const out = {};
  if (!o || typeof o !== "object") return out;
  for (const k of EDIT_NUMS) if (Object.hasOwn(o, k) && Number.isFinite(o[k])) out[k] = Math.round(o[k] * 100) / 100;
  for (const k of EDIT_TEXTS) if (Object.hasOwn(o, k) && typeof o[k] === "string" && o[k].length <= 2000) out[k] = o[k];
  return out;
}
const ownPhoto = (x) => /^data:/.test(x.src || "");
function packEdit(p) {
  const e = editOf("page", p);
  if (!hasEdit(e)) return [];
  return [[Object.entries(e.set).map(([id, v]) => { const c = cleanEl(v); if (ownPhoto(v)) delete c.src; return [id, c]; }), e.del, e.add.filter((x) => !ownPhoto(x)).map(cleanEl), [e.hide, e.ord, e.blk, e.bh, e.skin]]];
}
function unpackEdit(d) {
  if (!Array.isArray(d)) return null;
  const list = (x) => (Array.isArray(x) ? x.slice(0, 300) : []), e = blankEdit();
  for (const pair of list(d[0])) if (Array.isArray(pair) && typeof pair[0] === "string" && pair[0].includes("/")) e.set[pair[0]] = cleanEl(pair[1]);
  e.del = list(d[1]).filter((x) => typeof x === "string");
  e.add = list(d[2]).map(cleanEl).filter((x) => ["text", "img", "shape", "chart", "table"].includes(x.t) && /^\+\d+$/.test(x.id || "") && x.w > 0 && Number.isFinite(x.x) && Number.isFinite(x.y));
  const [hide, ord, blk, bh, skin] = list(d[3]), words = (x) => list(x).filter((y) => typeof y === "string" && /^[a-z]+\d*$/.test(y));
  Object.assign(e, { hide: words(hide), ord: words(ord), skin: typeof skin === "string" ? skin : "" });
  e.blk = list(blk).filter((b) => /^b\d+$/.test(b?.id || "") && b.h > 0 && b.h < 5000).map((b) => ({ id: b.id, h: b.h, fill: String(b.fill || "@bg") }));
  for (const [k, v] of Object.entries(bh && typeof bh === "object" ? bh : {})) if (/^[a-z]+\d*$/.test(k) && Math.abs(numOr(v)) < 5000) e.bh[k] = numOr(v);
  return { page: e };
}
const hasOwnPhotos = (p = S) => { const e = editOf("page", p); return !!e && [...e.add, ...Object.values(e.set)].some(ownPhoto); };
// 직접 고친 사양 글자는 제품 정보와 어긋날 수 있어 보내기 전에 알립니다
const SPEC_KEYS = { Size: "size", "Lens width": "size", Bridge: "size", "Temple length": "size", Material: "material", Weight: "weight", Colors: "colors", "Minimum order": "moq", "Lead time": "lead", Samples: "sample" };
function editChecks() {
  const keys = new Set();
  for (const kind of ["page", "book"]) for (const [id, v] of Object.entries(editOf(kind)?.set || {})) { const k = SPEC_KEYS[id.split("/dd:")[1]]; if (k && v.text !== undefined) keys.add(k); }
  const left = ["page", "book"].reduce((n, kind) => n + (editOf(kind)?.add || []).filter((x) => x.ph).length, 0);
  return [...(left ? [["", `새로 넣은 블록에 안내 글이 ${left}곳 남아 있습니다. 실제 내용으로 바꿔 주세요`]] : []), ...[...keys].map((k) => [k, `${Q[k].cap}: 홍보물에서 직접 고친 글이 제품 정보와 같은지 확인해 주세요`])];
}

/* 8번 시안 B안: 주소 뒤에 ?b를 붙이면 채팅이 왼쪽 칸 "3 AI에게 부탁하기"로 들어갑니다. 아니면 A안(채팅 오른쪽). */
const CHAT_LEFT = new URLSearchParams(location.search).has("b");
document.body.classList.toggle("chat-left", CHAT_LEFT);
// 채팅을 왼쪽 칸에 넣었으면, 다른 화면으로 가기 전에 제자리(#app)로 돌려 놓습니다.
function parkChat() { const ch = document.querySelector(".chat"); if (ch && ch.parentElement !== $("#app")) $("#app").prepend(ch); }
if (CHAT_LEFT) addEventListener("load", () => { const render0 = render; render = function () { parkChat(); return render0.apply(this, arguments); }; }); // studio.js가 뒤에 읽혀서 다 읽은 뒤에 감쌉니다

/* 8번 시안: 왼쪽 블록 목록 + 오른쪽 채팅 도우미 (docs/agent/20261210_agent_plan_v3.md 6절) */
const BLOCK_NAMES = { hero: "첫 화면", mood: "브랜드 한 줄", moodslot: "분위기 사진", wear: "착용 사진", design: "디자인", colors: "색상", zoom: "자세히 보기", size: "크기", pack: "구성품", specs: "크기·소재", terms: "공급 조건", contact: "샘플·입점 문의", customer: "맞는 손님", fit: "착용감", talk: "손님에게 할 말", brand: "브랜드·만듦새" };
const FIXED = ["specs", "terms", "contact"]; // 숨길 수 없는 블록
const blockName = (id) => BLOCK_NAMES[id] || "새 블록";
function blockListHTML() {
  const ids = curDoc()[0].blocks.map((b) => b.id), hid = (editOf("page")?.hide || []).filter((h) => !ids.includes(h) && BLOCK_NAMES[h]);
  const eye = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
  return `<p class="ed-lt">블록 ${ids.length}개</p><ol>${ids.map((id, i) => `<li data-row="${esc(id)}"><button type="button" class="ed-ln" data-bsel="${esc(id)}"><span>${i + 1}</span>${blockName(id)}</button><span class="ed-lb"><button type="button" data-bmv="up:${esc(id)}" aria-label="위로"${i ? "" : " disabled"}>↑</button><button type="button" data-bmv="down:${esc(id)}" aria-label="아래로"${i < ids.length - 1 ? "" : " disabled"}>↓</button>${FIXED.includes(id) ? `<i title="숨길 수 없는 블록">고정</i>` : `<button type="button" data-bhide="${esc(id)}" aria-label="숨기기" title="숨기기">${eye}</button>`}</span></li>`).join("")}</ol>
    <button type="button" class="ed-ladd" data-panel="block">＋ 블록 추가</button>
    ${hid.length ? `<p class="ed-lt">숨긴 블록</p><ul class="ed-hid">${hid.map((id) => `<li><span>${blockName(id)}</span><button type="button" data-bshow="${esc(id)}">보이기</button></li>`).join("")}</ul>` : ""}`;
}
function markList() {
  if (!$(".ed-list")) return;
  const f = ED.sel.length ? findEl(ED.sel[0]) : null, id = f?.el.sec || "";
  document.querySelectorAll(".ed-list [data-row]").forEach((x) => x.classList.toggle("on", x.dataset.row === id));
  helperHint(id);
}
// 블록을 고르면 채팅이 할 만한 일을 단추로 권합니다. 누르면 채팅에 그 말을 보냅니다.
function helperHint(id) {
  const box = $("#eguide");
  if (!box) return;
  if (!id || tabNow() !== "page") { box.innerHTML = `<div><strong>블록을 눌러 고치세요</strong><p>왼쪽 목록이나 미리보기에서 블록을 누르면 할 만한 일을 알려 드립니다. 글자는 두 번 누르면 바로 고칩니다.</p></div>`; return; }
  const n = blockName(id), fixed = FIXED.includes(id);
  const tips = fixed ? [] : [["글을 더 짧게", `${n} 글을 더 짧게 해줘`], ["맨 앞으로", `${n} 블록을 맨 앞으로`], ["빼기", `${n} 블록은 빼줘`]];
  box.innerHTML = `<div><strong>${n}</strong><p>${fixed ? "숫자가 든 블록이라 여기서는 고칠 수 없습니다. 제품 정보에서 고치면 모든 홍보물에 반영됩니다." : "이 블록에 할 만한 일입니다. 누르면 채팅으로 부탁합니다."}</p>${tips.length ? `<span>${tips.map(([t, q]) => `<button type="button" data-qv="${esc(q)}">${t}</button>`).join("")}</span>` : ""}</div>${fixed ? `<button type="button" class="main" data-gostep="form">제품 정보에서 고치기</button>` : ""}`;
}document.addEventListener("click", (e) => {
  const t = e.target.closest(".ed-seg [data-make]");
  if (t) return goMake(t.dataset.make);
  const g = e.target.closest("[data-gostep]");
  if (g) return go(g.dataset.gostep);
  const q = e.target.closest("#eguide [data-qv]");
  if (q) return choose(q.dataset.qv);
  const b = e.target.closest("[data-bsel],[data-bmv],[data-bhide],[data-bshow]");
  if (!b) return;
  if (b.dataset.bsel) { select([b.dataset.bsel + "/bg"]); nodeOf(b.dataset.bsel + "/bg")?.scrollIntoView({ block: "start" }); }
  if (b.dataset.bmv) { const [w, id] = b.dataset.bmv.split(":"); ED.sel = [id + "/bg"]; blockAct("b-" + w); }
  if (b.dataset.bhide) removeBlock(b.dataset.bhide);
  if (b.dataset.bshow) change(() => { const v = myEdit(); v.hide = v.hide.filter((x) => x !== b.dataset.bshow); });
});