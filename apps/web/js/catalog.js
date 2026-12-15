// 카탈로그 만들기: 브랜드를 소개하고 파는 제품을 모은 홍보물. 브랜드마다 하나
// 여기서 고친 글은 카탈로그에만 들어갑니다. 비워 두면 브랜드 정보에 적은 말을 씁니다.
const CAT_PARTS = [["motto", "한 줄 소개"], ["story", "시작한 이야기"], ["year", "시작한 해"], ["strengths", "우리만의 강점"], ["email", "연락받을 이메일"]];
const CAT_LOOKS = [["dark", "검정"], ["beige", "베이지"], ["white", "흰색"]];
const CAT_PER = [["1", "1개", "사진을 크게 보여 줍니다."], ["2", "2개", "사진과 정보를 고르게 보여 줍니다."], ["4", "4개", "여러 제품을 작게 모아 비교하기 좋습니다."]];
const CAT_FACTS = [["material", "소재"], ["size", "크기"], ["weight", "무게"], ["colors", "색상"], ["moq", "최소 주문"], ["lead", "납기"], ["sample", "샘플"], ["price", "소비자가"]];
const CAT_END = "샘플과 도매가는 문의해 주세요.";
let catOnly = null; // 보내기 화면에서 PDF를 받을 때: 고른 제품만 담음
let catOpen = new Set(["look"]), catBig = -1; // 펼친 칸, 크게 보는 쪽(-1이면 한눈에)

// 예전에 저장한 카탈로그에 없는 칸은 처음 값으로 채웁니다.
const catNow = () => (DB.cat = Object.assign(DB.cat || {}, { off: [], items: null, look: "dark", per: "2", facts: ["material", "size", "weight", "colors", "moq"], text: {}, lines: {}, cover: "", ...DB.cat }));
const catPart = (k) => { const v = DB.brand[k]; if (k === "strengths") return [labels(STRENGTHS, v && v !== "skip" ? v : []), ...(DB.brand.own || [])].filter(Boolean).join(", "); return !v || v === "skip" || !v.length ? "" : k === "motto" ? mlSaid(MOTTOS, v) : k === "story" ? mlSaid(STORIES, v) : k === "year" ? `${v}년` : v; };
const catSay = (k) => (catNow().text[k] || "").trim() || (k === "title" ? DB.site.name || "브랜드 이름" : k === "end" ? CAT_END : catPart(k));
const catShown = (k) => (catNow().off.includes(k) ? "" : catSay(k));
// 정보를 확인한 제품만 넣습니다. 처음에는 모두 들어 있습니다.
function catItems() {
  const can = DB.items.filter((p) => started(p) && confirmed(p)), ids = catOnly || catNow().items;
  return ids ? ids.map((id) => can.find((p) => p.id === id)).filter(Boolean) : can;
}
const catFact = (p, k) => withProduct(p, () => {
  const v = S.a[k];
  if (v === undefined) return "";
  if (k === "weight") return `${v}g${{ no: " (렌즈 제외)", yes: " (렌즈 포함)" }[S.a.lenses] || ""}`;
  return v === "ask" ? "문의" : show(k);
});

/* 쪽: [이름, 왼쪽에서 펼칠 칸, 내용] */
function catPages() {
  const c = catNow(), list = catItems(), pic = (p) => withProduct(p, () => productImage("")), per = Number(c.per);
  const cover = list.find((p) => p.id === c.cover) || list[0];
  const [motto, story, year, strengths, email] = CAT_PARTS.map(([k]) => esc(catShown(k))), name = esc(catSay("title")), line = (p) => esc((c.lines[p.id] || "").trim());
  const item = (p) => {
    const rows = CAT_FACTS.filter(([k]) => c.facts.includes(k)).slice(0, per === 4 ? 4 : 8).map(([k, t]) => [t, catFact(p, k)]).filter(([, v]) => v);
    return `<article><div class="cat-pic">${pic(p)}</div><div><h4>${esc(p.a.name || "이름 없는 제품")}</h4>${line(p) ? `<p class="cat-line">${line(p)}</p>` : ""}<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div></article>`;
  };
  const groups = [];
  list.forEach((p, i) => (i % per ? groups[groups.length - 1].push(p) : groups.push([p])));
  return [["표지", "cover", `<div class="cat-cover">${cover ? `<div class="cat-top">${pic(cover)}</div>` : ""}<div class="cat-name"><h3>${name}</h3>${motto ? `<p>${motto}</p>` : ""}</div></div>`],
    ...(story || year || strengths ? [["브랜드 소개", "brand", `<div class="cat-brand"><h3>${name}</h3>${story ? `<p class="cat-story">${story}</p>` : ""}<dl>${year ? `<dt>시작한 해</dt><dd>${year}</dd>` : ""}${strengths ? `<dt>강점</dt><dd>${strengths}</dd>` : ""}</dl></div>`]] : []),
    ...groups.map((g, i) => [`제품 ${i * per + 1}${g[1] ? `~${i * per + g.length}` : ""}`, "goods", `<div class="cat-goods per${per}">${g.map(item).join("")}</div>`]),
    ["마지막 쪽", "end", `<div class="cat-end"><h3>${name}</h3><p>${esc(catSay("end"))}</p>${email ? `<p><b>${email}</b></p>` : ""}</div>`]];
}

/* 오른쪽 미리보기. 글을 적는 동안에는 이 칸만 다시 그립니다. */
function catViewHTML() {
  const pages = catPages(), look = catNow().look;
  if (catBig >= pages.length) catBig = pages.length - 1;
  const one = ([t, part, html], i) => `<li><div class="cat-page look-${look}">${html}</div><p><small>${i + 1}. ${t}</small><button type="button" class="link" data-cat="part-open" data-v="${part}" aria-label="${t} 고치기">고치기</button>${catBig < 0 ? `<button type="button" class="link" data-cat="big" data-v="${i}" aria-label="${t} 크게 보기">크게 보기</button>` : ""}</p></li>`;
  return `<div class="cat-bar"><h2>미리보기 <small>${pages.length}쪽</small></h2>${catBig < 0 ? "" : `<span><button type="button" class="sub" data-cat="big" data-v="${catBig - 1}"${catBig ? "" : " disabled"}>이전 쪽</button><button type="button" class="sub" data-cat="big" data-v="${catBig + 1}"${catBig < pages.length - 1 ? "" : " disabled"}>다음 쪽</button><button type="button" class="sub" data-cat="big" data-v="-1">모두 보기</button></span>`}</div>
    <ol${catBig < 0 ? "" : ' class="big"'}>${pages.map((p, i) => (catBig < 0 || i === catBig ? one(p, i) : `<li class="only-print"><div class="cat-page look-${look}">${p[2]}</div></li>`)).join("")}</ol>`;
}

function cataHTML() {
  const list = goodsList();
  if (!list.length) return goodsEmpty("카탈로그");
  DB.items.forEach((p) => { if (started(p)) mlId(p); });
  const c = catNow(), on = catItems();
  const box = (k, title, now, html) => `<details data-catbox="${k}"${catOpen.has(k) ? " open" : ""}><summary><b>${title}</b><small>${now}</small></summary><div>${html}</div></details>`;
  const chips = (k, all, now) => `<div class="bf-chips" role="group">${all.map(([v, t]) => `<button type="button" data-cat="${k}" data-v="${v}" aria-pressed="${[].concat(now).includes(v)}">${t}</button>`).join("")}</div>`;
  const field = (k, t, long, max) => `<label class="cat-f"><span>${t}</span>${long ? `<textarea data-cattext="${k}" rows="3" maxlength="${max}" placeholder="${esc(k === "end" ? CAT_END : catPart(k) || "적어 주세요")}">${esc(c.text[k])}</textarea>` : `<input data-cattext="${k}" maxlength="${max}" value="${esc(c.text[k])}" placeholder="${esc(k === "title" ? DB.site.name || "브랜드 이름" : catPart(k) || "적어 주세요")}">`}</label>`;
  const use = (k, t) => { const v = catSay(k); return `<label class="cat-use"><input type="checkbox" data-cat="part" data-v="${k}"${v && !c.off.includes(k) ? " checked" : ""}${v ? "" : " disabled"}><span><b>${t}</b><small>${esc(v || "브랜드 정보에 아직 적지 않았습니다")}</small></span></label>`; };
  const ordered = [...on, ...list.map(([p]) => p).filter((p) => !on.includes(p))];
  const good = (p) => {
    const at = on.indexOf(p), ok = confirmed(p), name = esc(p.a.name || "이름 없는 제품");
    return `<li><div class="cat-row"><label class="cat-use"><input type="checkbox" data-cat="item" data-v="${p.id}"${at >= 0 ? " checked" : ""}${ok ? "" : " disabled"}><span class="mn-pic">${withProduct(p, () => productImage(""))}</span><span><b>${name}</b>${ok ? "" : "<small>정보를 확인하면 넣을 수 있습니다</small>"}</span></label>${at >= 0 ? `<span class="cat-move"><button type="button" data-cat="up" data-v="${p.id}" aria-label="${name} 앞으로"${at ? "" : " disabled"}>↑</button><button type="button" data-cat="down" data-v="${p.id}" aria-label="${name} 뒤로"${at < on.length - 1 ? "" : " disabled"}>↓</button></span>` : ""}</div>
      ${at >= 0 ? `<input class="cat-linein" data-catline="${p.id}" maxlength="40" value="${esc(c.lines[p.id])}" placeholder="한 줄 설명 (선택)" aria-label="${name} 한 줄 설명">` : ""}</li>`;
  };
  const cover = on.find((p) => p.id === c.cover) || on[0];
  return `<div class="wide mn cat"><div class="head"><h1>카탈로그</h1><button type="button" class="main" data-cat="pdf"${on.length ? "" : " disabled"}>PDF 받기</button></div>
    <p class="tip">브랜드와 파는 제품을 한 권에 모은 홍보물입니다. 여기서 고친 글은 카탈로그에만 들어갑니다.</p>
    <div class="cat-grid"><div class="cat-set">
      ${box("look", "1. 디자인", `${label(CAT_LOOKS, c.look)}, 한 쪽에 ${c.per}개`, `<h3>색</h3>${chips("look", CAT_LOOKS, c.look)}<h3>한 쪽에 넣을 제품</h3>${chips("per", CAT_PER, c.per)}<p class="cat-note">${CAT_PER.find(([v]) => v === c.per)[2]}</p>`)}
      ${box("cover", "2. 표지", esc(catSay("title")), `${field("title", "제목", false, 30)}${field("motto", "한 줄 소개", false, 50)}${use("motto", "표지에 한 줄 소개 넣기")}${on.length ? `<h3>표지 사진</h3><div class="cat-pics" role="group" aria-label="표지 사진">${on.map((p) => `<button type="button" data-cat="cover" data-v="${p.id}" aria-pressed="${p === cover}" aria-label="${esc(p.a.name || "이름 없는 제품")}">${withProduct(p, () => productImage(""))}</button>`).join("")}</div>` : ""}`)}
      ${box("brand", "3. 브랜드 소개", `${["story", "year", "strengths"].filter((k) => catShown(k)).length}가지 넣음`, `${field("story", "소개 글", true, 200)}${[["story", "소개 글 넣기"], ["year", "시작한 해 넣기"], ["strengths", "우리만의 강점 넣기"]].map(([k, t]) => use(k, t)).join("")}<button type="button" class="link" data-look="brand">브랜드 정보 고치기</button>`)}
      ${box("goods", "4. 제품", `${on.length}개 넣음`, `<ul>${ordered.map(good).join("")}</ul><h3>보여 줄 정보</h3>${chips("fact", CAT_FACTS, c.facts)}${c.per === "4" && c.facts.length > 4 ? `<p class="cat-note">한 쪽에 4개를 넣을 때는 사진이 작아지지 않게 앞의 네 가지(${CAT_FACTS.filter(([k]) => c.facts.includes(k)).slice(0, 4).map(([, t]) => t).join(", ")})만 보여 줍니다.</p>` : ""}<button type="button" class="link" data-look="goods">내 제품으로 가기</button>`)}
      ${box("end", "5. 마지막 쪽", esc(catShown("email") || "연락처 없음"), `${field("end", "맺는 말", true, 80)}${use("email", "이메일 넣기")}`)}
    </div><section class="cat-view" aria-label="카탈로그 미리보기">${catViewHTML()}</section></div></div>`;
}

/* 웹 카탈로그: 고른 제품과 카탈로그 설정을 주소(#c=)에 담아, 받는 분이 로그인 없이 브라우저에서 봅니다.
   상세페이지 링크(#b=)와 같은 방식이라 직접 올린 사진은 담기지 않고 견본 사진이나 그림으로 나옵니다. */
const CAT_KEYS = ["title", ...CAT_PARTS.map(([k]) => k), "end"];
function catLink(ids) {
  const c = catNow(), list = ids.map((id) => DB.items.find((p) => p.id === id)).filter(Boolean);
  const text = Object.fromEntries(CAT_KEYS.map((k) => [k, k === "title" || k === "end" ? catSay(k) : catShown(k)]).filter(([, v]) => v));
  return location.origin + location.pathname + "#c=" + encode([1, c.look, c.per, c.facts, text, list.map((p) => [pack(p), (c.lines[p.id] || "").trim()])]);
}
// 링크 내용은 누구나 바꿀 수 있으므로 아는 값만 받습니다 (unpack과 같음).
function catFromLink(t) {
  const [, look, per, facts, text, items] = decode(t), known = (v, l) => l.some(([k]) => k === v);
  const said = Object.fromEntries(CAT_KEYS.map((k) => [k, typeof text?.[k] === "string" ? text[k].slice(0, 300) : ""]).filter(([, v]) => v));
  const list = (Array.isArray(items) ? items : []).slice(0, 40).map(([d, line], i) => { const p = unpack(d); p.id = `c${i}`; p.okInfo = infoKey(p); return [p, typeof line === "string" ? line.slice(0, 40) : ""]; });
  if (!list.length) throw new Error("no items");
  DB = { items: list.map(([p]) => p), at: 0, brand: {}, site: { name: said.title || "" },
    cat: { off: [], items: null, cover: "", look: known(look, CAT_LOOKS) ? look : "dark", per: known(per, CAT_PER) ? per : "2", facts: Array.isArray(facts) ? facts.filter((k) => known(k, CAT_FACTS)) : ["material", "size", "weight", "colors"], text: said, lines: Object.fromEntries(list.map(([p, l]) => [p.id, l])) } };
  S = DB.items[0];
}
const bookwebHTML = () => `<div class="cat-web"><p class="cat-web-bar"><button type="button" class="main" data-do="bookweb-print">PDF로 저장·인쇄</button></p>${catPages().map(([t, , html]) => `<section class="cat-page look-${catNow().look}" aria-label="${esc(t)}">${html}</section>`).join("")}</div>`;

function catPaint(focus) { // 적던 자리와 스크롤을 지키며 다시 그림
  const full = $("#full"), top = full.scrollTop, side = $(".cat-view")?.scrollTop || 0;
  render();
  full.scrollTop = top; if ($(".cat-view")) $(".cat-view").scrollTop = side;
  document.querySelector(focus)?.focus({ preventScroll: true });
}

function startCatalog() {
  const full = $("#full");
  full.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-cat]");
    if (!b) return;
    const { cat, v } = b.dataset, c = catNow(), self = `button[data-cat="${cat}"][data-v="${v}"]`;
    if (cat === "pdf") { document.body.classList.add("cat-print"); addEventListener("afterprint", () => document.body.classList.remove("cat-print"), { once: true }); return setTimeout(() => window.print(), 100); }
    if (cat === "big") { catBig = Number(v); $(".cat-view").innerHTML = catViewHTML(); $(".cat-view").scrollTop = 0; return $(".cat-view button:not(:disabled)")?.focus({ preventScroll: true }); }
    if (cat === "part-open") {
      const d = full.querySelector(`[data-catbox="${v}"]`);
      d.open = true; catOpen.add(v);
      d.scrollIntoView({ block: "start" });
      return d.querySelector("summary").focus({ preventScroll: true });
    }
    if (["look", "per", "cover"].includes(cat)) { c[cat] = v; return catPaint(self); }
    if (cat === "fact") { c.facts = c.facts.includes(v) ? c.facts.filter((k) => k !== v) : [...c.facts, v]; return catPaint(self); }
    const ids = catItems().map((p) => p.id), at = ids.indexOf(v), to = at + (cat === "up" ? -1 : 1);
    [ids[at], ids[to]] = [ids[to], ids[at]];
    c.items = ids; catPaint(`${self}:not(:disabled), [data-cat="item"][data-v="${v}"]`);
  });
  full.addEventListener("change", (e) => {
    const { cat, v } = e.target.dataset, c = catNow();
    if (cat === "part") c.off = e.target.checked ? c.off.filter((k) => k !== v) : [...c.off, v];
    else if (cat === "item") { const ids = catItems().map((p) => p.id); c.items = e.target.checked ? [...ids, v] : ids.filter((id) => id !== v); } else return;
    catPaint(`[data-cat="${cat}"][data-v="${v}"]`);
  });
  full.addEventListener("input", (e) => {
    const { cattext, catline } = e.target.dataset, c = catNow();
    if (cattext) c.text[cattext] = e.target.value; else if (catline) c.lines[catline] = e.target.value; else return;
    save();
    $(".cat-view").innerHTML = catViewHTML();
  });
  full.addEventListener("toggle", (e) => { const k = e.target.dataset?.catbox; if (k) catOpen[e.target.open ? "add" : "delete"](k); }, true);
}
