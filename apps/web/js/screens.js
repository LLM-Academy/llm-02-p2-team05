// 대화 없이 넓게 쓰는 화면: 첫 화면, 내 제품, 책자·인스타, 저장·공유, 바이어 페이지.
// 상태(S)와 공통 함수는 studio.js에 있습니다.

const sampleOf = () => (!S.photo && Object.hasOwn(SAMPLES, S.a.photo || "") ? samplePhoto(S.a.photo) : "");
// 올린 사진, 예시 사진, 둘 다 없으면 그림
const productImage = (alt = `${S.a.name || "제품"} 사진`) => {
  const real = sampleOf();
  if (S.photo || real) return `<img${real ? ' class="real"' : ""} src="${S.photo || real}" alt="${esc(alt)}">`;
  return `<svg viewBox="-80 -32 160 64" role="img" aria-label="${esc(alt)}">${frameFront(size(), (S.a.colors || ["black"])[0], thick())}</svg>`;
};
const cutImage = (c) => `<div class="portrait">${portrait(MODELS.find((m) => m.id === c.model), c, product())}</div>`;

// 다른 제품으로 잠시 바꿔 그립니다. 첫 화면의 결과물도 실제 화면과 같은 함수에서 나옵니다.
function withProduct(p, draw) {
  const keep = S;
  S = p;
  try { return draw(); } finally { S = keep; }
}

/* 첫 화면 */
const HOW = [
  ["안경 사진을 올립니다", "휴대폰으로 찍은 사진이면 됩니다. 크기와 소재는 쉬운 질문으로 여쭤봅니다."],
  ["내용이 맞는지 확인합니다", "손님이 읽을 한국어 문구와 바이어가 읽을 영어를 함께 보여 드립니다. 고칠 곳은 말로 알려 주세요."],
  ["올리고 보냅니다", "대표님이 승인하면 상세페이지와 인스타 글은 바로 올리고, 책자 PDF는 바이어에게 보냅니다."],
];
// 누르면 새 탭에서 예시가 열립니다 (?screen= 예시 화면, 저장하지 않음).
const SHELF = "1486250944723-86bca2b15b06";
const MODEL = "1513673054901-2b5f51551112"; // 안경 쓴 모델 (Unsplash 무료 사진)
const RESULTS = [["상세페이지", "page", "result_detail.png", 410, 273, "안경 사진과 제품 설명이 담긴 상세페이지 예시"], ["인스타 글", "more", "result_instagram.png", 237, 272, "안경 사진을 쓴 인스타 게시물 예시"], ["영문 책자", "more", "result_catalog.png", 252, 280, "해외 바이어에게 보여 주는 영문 안경 책자 예시"]];
function homeHTML() {
  const going = DB.items.some(started);
  const start = `<button type="button" class="main" data-do="${going ? "list" : "new"}">${going ? "내 제품 보기" : "제품 등록하기"}</button>`;
  return `<div class="home">
    <section class="intro"><img class="hero-photo" src="assets/hero_eyewear.jpg" width="1672" height="941" alt="검정 아세테이트와 금색 금속테로 된 안경" fetchpriority="high">
      <div class="words"><h1>안경 사진 한 장으로,<br>손님에게도 바이어에게도</h1><p>사진을 올리면 상세페이지부터 인스타 글, 영문 책자까지 만들어집니다.</p><p class="acts">${start}<button type="button" class="sub" data-do="demo">예시로 해 보기</button></p></div>
    </section>
    <section class="results" id="h-results" aria-labelledby="h-results-t"><div class="results-copy"><h2 id="h-results-t">사진 한 장이,<br>이렇게 달라집니다</h2><span class="results-rule" aria-hidden="true"></span></div>
      ${RESULTS.map(([t, s, img, w, h, alt]) => `<a class="result" href="?screen=${s}" target="_blank" rel="noopener"><span class="result-img"><img src="assets/${img}" width="${w}" height="${h}" alt="${alt}" loading="lazy"></span><h3>${t}</h3></a>`).join("")}
    </section>
    <section class="hm-about" id="h-about" aria-labelledby="h-about-t"><p class="hm-tag">EyeOn 소개</p>
      <div class="hm-about-top"><div><p class="eq" aria-label="Eye 더하기 On"><span>Eye</span><i>+</i><span>On</span></p><p>‘눈여겨본다’는 뜻의 <span lang="en">keep an eye on</span>에서 따온 이름입니다.</p></div>
        <div><h2 id="h-about-t">좋은 안경을, 눈여겨보게</h2><p>좋은 안경을 만들어도 그 좋은 점을 글과 사진으로 보여 주기는 쉽지 않습니다. 상세페이지를 쓰고, 인스타에 올리고, 바이어에게 영어로 설명하는 일은 안경을 만드는 일과는 또 다른 일이니까요.</p><p>EyeOn은 그 일을 덜어 드리려고 시작했습니다. 사진 한 장과 대표님의 말씀이면 충분합니다.</p></div></div>
      <ul class="hm-goods">${GOODS.map(([t, x]) => `<li><h3>${t}</h3><p>${x}</p></li>`).join("")}</ul>
    </section>
    <section class="looks" id="h-what"><h2>마음에 드는 홈페이지를 고르세요</h2><p>고르기만 하면 우리 안경으로 채워집니다. 나중에 바꿔도 됩니다.</p>${designCards("home")}</section>
    <section class="how" id="h-how"><h2>안경 하나, 세 단계면 됩니다</h2><ol>${HOW.map(([t, x]) => `<li><h3>${t}</h3><p>${x}</p></li>`).join("")}</ol></section>
    <section class="say"><img src="${samplePhoto("s2")}" alt="" loading="lazy"><div><h2>대표님은<br>평소처럼 말씀하세요</h2>
      <dl><dt>대표님 말씀</dt><dd>마지막 연마는 제가 직접 합니다</dd><dt>손님이 읽는 문장</dt><dd>마지막 연마까지 손으로 다듬어 매끈합니다</dd><dt>바이어가 읽는 문장</dt><dd lang="en">Final polishing by hand</dd></dl></div></section>
    <section class="last"><h2>손님도 바이어도 눈여겨보는 안경으로</h2><p>EyeOn(아이온)은 '눈여겨본다'는 뜻의 keep an eye on에서 따온 이름입니다.</p><p class="acts">${start}</p></section>
    <footer><span>EyeOn 아이온 <button type="button" class="link" data-look="about">EyeOn 소개</button></span><span>LLM Academy 2기 프로젝트 2, 5팀. 화면 시안이며 AI는 연결 전입니다. 사진은 Unsplash의 무료 사진이고, 첫 화면 안경 사진과 결과물 예시 그림은 AI로 만든 예시 이미지이며 예시 업체는 지어낸 것입니다.</span></footer>
  </div>`;
}

/* 메뉴: 왼쪽은 작업실 전체, 위쪽은 지금 만드는 제품의 순서 */
const MENU = [["list", "내 제품"], ["design", "디자인"], ["site", "내 홈페이지"], ["brand", "브랜드 정보"]];
const STEPS = [["info", "제품 정보"], ["wear", "착용 사진"], ["page", "상세페이지"], ["more", "책자·인스타"], ["share", "보내기"]];
function renderSide(screen) {
  const making = !MENU.some((m) => m[0] === screen) && screen !== "store";
  const at = making ? "list" : screen === "store" ? "site" : screen, step = screen === "buyer" ? "share" : screen;
  $(".side nav").innerHTML = MENU.map(([k, t]) => `<button type="button" data-look="${k}"${k === at ? ' aria-current="page"' : ""}>${t}</button>`).join("");
  $(".steps").hidden = !making;
  $(".steps").innerHTML = `<p>${esc(S.a.name || "새 제품")}</p><ol>${STEPS.map(([k, t]) => `<li><button type="button" data-step="${k}"${k === step ? ' aria-current="step"' : ""}${canOpen(k) ? "" : " disabled"}>${t}</button></li>`).join("")}</ol>`;
  if (innerWidth <= 820) $(".steps [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
}

/* 내 제품 */
function listHTML() {
  const items = DB.items.map((p, i) => [p, i]).filter(([p]) => started(p));
  const brandLeft = BRAND.filter((k) => DB.brand[k] === undefined);
  const state = (p) => withProduct(p, () => {
    const left = ORDER.filter(isOpen).length;
    if (!confirmed()) return left ? [`질문 ${left}개 남음`, "이어서 답하기", "info"] : ["내용 확인 필요", "확인하기", "info"];
    return approved() ? ["승인함", "보내기", "share"] : ["승인 전", "상세페이지 보기", "page"];
  });
  const cards = items.map(([p, i]) => {
    const [now, todo, step] = state(p), name = esc(p.a.name || "이름 없는 제품");
    return `<li><div class="pic">${withProduct(p, () => productImage())}</div><div class="what"><strong>${name}</strong><span class="state ${step}">${now}</span></div>${p.ex ? "<small>예시 제품</small>" : ""}<div class="do"><button type="button" class="${step === "share" ? "sub" : "main"}" data-item="${i}" data-to="${step}" aria-label="${name} ${todo}">${todo}</button><button type="button" class="del" data-remove="${i}" aria-label="${name} 지우기">지우기</button></div></li>`;
  }).join("");
  return `<div class="banner"><img src="${photo(SHELF, 1800)}" alt=""><h1>내 제품</h1><button type="button" class="white" data-do="new">제품 등록</button></div><div class="wide">
    ${cards ? `<ul class="goods">${cards}</ul>` : `<div class="empty"><h2>아직 등록한 제품이 없습니다</h2><p>안경 정면 사진 한 장이면 시작할 수 있습니다.</p><p class="acts"><button type="button" class="main" data-do="new">제품 등록</button><button type="button" class="sub" data-do="demo">예시로 해 보기</button></p></div>`}
    ${cards && brandLeft.length ? `<div class="todo"><p><b>브랜드 정보를 채워 주세요.</b> 한 번만 적으면 모든 제품에 들어갑니다.</p><button type="button" class="sub" data-do="brand">채우기</button></div>` : ""}</div>`;
}

/* 브랜드 홈페이지 */
// 승인한 제품만 나옵니다. 진짜 제품이 하나라도 있으면 예시 제품은 뺍니다.
function siteData() {
  const ok = DB.items.map((p, i) => ({ p, i })).filter(({ p }) => shared || approved(p)), own = ok.filter(({ p }) => !p.ex);
  const goods = own.length ? own : ok;
  return { goods, name: DB.site.name || (goods[0]?.p.a.name || "").split(" ")[0] || "Our eyewear", design: DB.site.design || "basic" };
}
const sampleSite = (design) => ({ goods: exampleItems(true).map((p, i) => ({ p, i })), name: "MUYEONG", design });
function storeHTML({ goods, name, design }) {
  const a = goods[0].p.a, tale = STORIES.find((x) => x[0] === a.story), pic = (g) => withProduct(g.p, () => productImage(g.p.a.name || "Frame"));
  const korea = goods.every((g) => g.p.a.origin === "ok");
  const card = (g) => withProduct(g.p, () => { const t = pageText(); return `<li><button type="button" data-goods="${g.i}"><span class="pic">${pic(g)}</span><strong>${esc(S.a.name || "Frame")}</strong><span>${esc(t.lead[0])}</span>${design === "catalog" ? `<span>${esc(t.sub)}</span>` : ""}</button></li>`; });
  return `<article class="store s-${design}" lang="en">
    <header><b>${esc(name)}</b><button type="button" data-jump="collection">Collection</button><button type="button" data-jump="about">About</button><button type="button" data-jump="contact">Contact</button></header>
    <section class="front">${pic(goods[0])}<div><h1>${korea ? "Eyewear made in Korea" : "Eyewear from our factory"}</h1><button type="button" class="see" data-jump="collection">See the collection</button></div></section>
    <section class="collection"><h2>Collection</h2><ul>${goods.map(card).join("")}</ul></section>
    <section class="about">${goods[1] ? pic(goods[1]) : ""}<div><h2>About the maker</h2>${a.year ? `<p>Making eyewear since ${esc(a.year)}.</p>` : ""}${tale ? `<p>${tale[2]}</p>` : ""}${a.year || tale ? "" : "<p>We make eyeglass frames and supply them wholesale.</p>"}</div></section>
    <section class="contact"><h2>Request a sample</h2><p>${a.email ? `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : "Email address needed"}</p></section>
  </article>`;
}
function siteHTML() {
  const d = siteData(), hidden = d.goods.filter((g) => g.p.photo).length;
  if (!d.goods.length) return `<div class="wide"><div class="head"><h1>내 홈페이지</h1></div><div class="empty"><h2>승인한 제품이 여기에 모입니다</h2><p>제품을 하나 승인하면 바이어가 볼 홈페이지가 바로 만들어집니다.</p><p class="acts"><button type="button" class="main" data-do="list">내 제품으로 가기</button></p></div></div>`;
  return `<div class="wide"><div class="head"><h1>내 홈페이지</h1><button type="button" class="sub" data-do="design">디자인: ${label(DESIGNS, d.design)}</button>${hidden < d.goods.length ? `<button type="button" class="main" data-do="copy-site">홈페이지 링크 복사</button>` : ""}</div>
    <p class="tip">승인한 제품 ${d.goods.length}개가 보입니다.${d.goods[0].p.ex ? " 지금은 예시 제품입니다. 우리 제품을 승인하면 예시는 사라집니다." : ""}${hidden ? ` 직접 올린 사진이 있는 ${hidden}개는 서버를 만든 뒤에 링크에 들어갑니다.` : ""}</p>
    <div class="screen">${storeHTML(d)}</div></div>`;
}

/* 브랜드 정보: 폼 대신 대화로 하나씩 묻습니다. 답을 누르면 다시 고칠 수 있습니다. */
// studio.js의 Q를 쓰므로 부를 때 만듭니다.
// 브랜드 소개 페이지에 흔히 들어가는 것: 철학, 시작한 이야기, 강점, 대표의 한마디 (2026-12-09 조사)
const MOTTOS = [
  ["daily", "매일 써도 질리지 않는 안경", "Frames you'll never tire of wearing."],
  ["face", "얼굴을 돋보이게 하는 안경", "Frames that bring out your face."],
  ["long", "오래 쓰는 좋은 안경", "Good frames, made to last."],
];
const STRENGTHS = [
  ["design", "디자인", "Distinctive design", /디자인|모양|스타일/],
  ["fit", "한국인 얼굴에 맞는 착용감", "Made to fit Asian faces", /착용|얼굴|핏|편/],
  ["material", "좋은 소재", "Quality materials", /소재|티타늄|아세테이트/],
  ["hand", "손으로 마무리", "Finished by hand", /손|수작업|연마/],
  ["price", "합리적인 가격", "Fair prices", /가격|저렴|합리/],
  ["few", "적게 만들어 특별함", "Made in small batches", /적게|한정|소량/],
];
const enOf = (list, v) => (list.find((x) => x[0] === v) || [])[2];
const BQ = () => [
  ["site", { ask: "브랜드 이름을 영어로 알려 주세요.", hint: "홈페이지 맨 위에 크게 들어갑니다.", chips: [["MUYEONG", "예시 이름 쓰기"]], parse: (t) => t.trim().slice(0, 30) || null, retry: "영어 이름을 적어 주세요. 예: MUYEONG", place: "예: MUYEONG", show: (v) => v }],
  ["motto", { ask: "우리 브랜드를 한 문장으로 말하면요?", hint: "홈페이지 소개 맨 위에 크게 들어갑니다.", chips: MOTTOS, parse: (t) => t.trim().slice(0, 60) || null, retry: "한 문장으로 적어 주세요.", place: "예: 가볍고 편한 매일의 안경", show: (v) => (MOTTOS.find((x) => x[0] === v) || [, v])[1] }],
  ["story", { ...Q.story, ask: "브랜드는 어떻게 시작하셨나요?", hint: "손님과 바이어 모두 궁금해하는 이야기입니다.", show: (v) => (STORIES.find((x) => x[0] === v) || [, v])[1] }],
  ["strengths", { ask: "다른 브랜드와 다른 우리만의 강점을 골라 주세요.", hint: "여러 개 골라도 됩니다. 상세페이지와 인스타 글에도 쓰입니다.", chips: STRENGTHS, multi: true, parse: (t) => { const v = STRENGTHS.filter((x) => x[3].test(t)).map((x) => x[0]); return v.length ? v : null; }, retry: "디자인, 착용감, 소재, 손 마무리, 가격, 한정 생산 중에서 골라 주세요.", place: "예: 디자인이랑 착용감이요", show: (v) => v.map((k) => STRENGTHS.find((x) => x[0] === k)[1]).join(", ") }],
  ["quote", { ask: "손님에게 꼭 하고 싶은 말이 있나요?", hint: "대표님 한마디로 소개 아래에 들어갑니다. 예: 안경은 얼굴의 일부라고 생각합니다.", chips: [], parse: (t) => t.trim().slice(0, 120) || null, retry: "한두 문장으로 적어 주세요.", place: "하고 싶은 말을 편하게 적어 주세요", show: (v) => (v === "skip" ? "나중에 쓸게요" : v) }],
  ["year", { ...Q.year, ask: "브랜드는 몇 년에 시작했나요?", retry: "시작한 해를 숫자로 알려 주세요. 예: 2005" }],
  ["email", Q.email],
];
// 한 화면 카드형: 질문을 모두 보여 주고, 순서 없이 채우면 바로 저장합니다.
let bErr = {}, bLast = null, bSaved = false;
const bGet = (k) => { const v = k === "site" ? DB.site.name : DB.brand[k]; return Array.isArray(v) ? (v.length ? v : "") : v || ""; };
function setBrandField(k, raw) {
  const q = BQ().find(([x]) => x === k)[1];
  const empty = Array.isArray(raw) ? !raw.length : !String(raw).trim();
  const v = empty ? null : Array.isArray(raw) || q.chips.some(([c]) => c === raw) ? raw : q.parse(String(raw).trim());
  if (!empty && !v) { bErr[k] = q.retry || "다시 적어 주세요."; return look("brand"); }
  delete bErr[k];
  if (k === "site") DB.site.name = v || "";
  else if (!v) { delete DB.brand[k]; if (BRAND.includes(k)) DB.items.forEach((p) => delete p.a[k]); }
  else if (BRAND.includes(k)) setBrand(k, v); else DB.brand[k] = v;
  bLast = k; bSaved = true; save(); look("brand");
}
function brandHTML() {
  const flash = bLast; bLast = null;
  const total = BQ().length, answered = BQ().filter(([k]) => bGet(k) && bGet(k) !== "skip").length;
  const optional = ["quote"];
  const card = ([k, q]) => {
    const val = bGet(k), picked = Array.isArray(val) ? val : [];
    const known = q.chips.some(([c]) => c === val), own = val && !known && !Array.isArray(val) ? val : "";
    const chips = k === "site" || k === "year" || k === "email" || k === "quote" ? ""
      : `<div class="bf-chips" role="group" aria-label="${esc(q.cap || q.ask)}">${q.chips.map(([v, t]) => q.multi
        ? `<button type="button" data-btog="${k}" data-v="${esc(v)}" aria-pressed="${picked.includes(v)}">${esc(t)}</button>`
        : `<button type="button" data-bset="${k}" data-v="${esc(v)}" aria-pressed="${val === v}">${esc(t)}</button>`).join("")}</div>`;
    const input = q.multi ? ""
      : k === "quote" ? `<textarea name="quote" rows="2" maxlength="120" placeholder="${esc(q.place)}…">${val && val !== "skip" ? esc(val) : ""}</textarea>`
      : `<input name="${k}" type="${k === "email" ? "email" : "text"}"${k === "year" ? ' inputmode="numeric"' : ""}${k === "email" || k === "site" ? ' spellcheck="false"' : ""}${k === "email" ? ' autocomplete="email"' : ' autocomplete="off"'} value="${esc(k === "motto" || k === "story" ? own : val)}" placeholder="${esc(chips ? "직접 쓰기" : q.place)}…">`;
    const done = val && val !== "skip";
    return `<div class="bf${done ? " done" : ""}" id="bf-${k}"><div class="bf-top"><label for="bfi-${k}">${esc(q.ask)}</label>${optional.includes(k) ? `<span class="bf-opt">선택</span>` : done ? `<span class="bf-ok" aria-label="채움">✓</span>` : ""}</div>
      ${q.hint ? `<p class="bf-hint">${esc(q.hint)}</p>` : ""}${chips}${input.replace("<input ", `<input id="bfi-${k}" `).replace("<textarea ", `<textarea id="bfi-${k}" `)}
      ${bErr[k] ? `<p class="bf-err" role="alert">${esc(bErr[k])}</p>` : ""}</div>`;
  };

  // 오른쪽: 홈페이지 브랜드 소개 미리보기. 아직 채우지 않은 곳은 빈 자리로 보여 줍니다.
  const b = DB.brand, ownTxt = (v) => `<span class="ko">${esc(v)}</span>`;
  const part = (k, html, empty) => `<div class="pv-${k}${flash === k ? " flash" : ""}">${html || `<span class="pv-empty">${empty}</span>`}</div>`;
  const motto = b.motto ? (enOf(MOTTOS, b.motto) ? esc(enOf(MOTTOS, b.motto)) : ownTxt(b.motto)) : "";
  const tale = b.story ? (enOf(STORIES, b.story) ? esc(enOf(STORIES, b.story)) : ownTxt(b.story)) : "";
  const tags = b.strengths?.length ? `<ul>${b.strengths.map((k) => `<li>${esc(enOf(STRENGTHS, k))}</li>`).join("")}</ul>` : "";
  const quote = b.quote && b.quote !== "skip" ? `<blockquote>${ownTxt(b.quote)}</blockquote>` : "";
  const meta = [b.year && `Since ${esc(b.year)}`, b.email && esc(b.email)].filter(Boolean).join(`<span aria-hidden="true"> · </span>`);
  const korean = [b.motto, b.story, b.quote].some((v) => v && v !== "skip" && !enOf(MOTTOS, v) && !enOf(STORIES, v));
  const site = bGet("site");

  return `<div class="wide brandchat"><div class="bc-head"><div><h1>브랜드 정보</h1><p>채운 내용은 홈페이지와 모든 제품에 똑같이 들어갑니다. 순서 없이 채워도 됩니다.</p></div>
      <p class="bc-saved" role="status">${bSaved ? "자동 저장됨 · " : ""}${total}개 중 ${answered}개 채움</p></div>
    <div class="bc"><form id="bcards" class="bcards" novalidate aria-label="브랜드 정보">${BQ().map(card).join("")}</form>
      <aside class="bc-peek" aria-label="홈페이지 미리보기"><p class="pv-cap"><span class="pv-dot" aria-hidden="true"></span>내 홈페이지 미리보기</p>
        <div class="pv-card"><div class="pv-body" lang="en">
            ${part("site", site ? `<b translate="no">${esc(site)}</b>` : "", "브랜드 이름")}
            ${part("motto", motto ? `<h2>${motto}</h2>` : "", "한 줄 철학")}
            ${part("story", tale ? `<p>${tale}</p>` : "", "시작한 이야기")}
            ${part("strengths", tags, "우리만의 강점")}
            ${quote ? part("quote", quote) : ""}
            ${part("year", meta ? `<p class="pv-meta">${meta}</p>` : "", "시작한 해 · 연락처")}
          </div></div>
        ${korean ? `<p class="pv-note">한국어로 직접 쓴 문장은 AI를 연결하면 영어로 옮깁니다.</p>` : ""}</aside></div></div>`;
}

/* 디자인 고르기 */
// 승인한 제품이 있으면 그 제품으로, 없으면 예시로 보여 줍니다.
function designCards(where) {
  const mine = siteData(), now = DB.site.design || "basic", own = where !== "home" && mine.goods.length;
  return `<ul class="designs">${DESIGNS.map(([v, name, text]) => `<li><div class="mini" inert aria-hidden="true"><div>${storeHTML(own ? { ...mine, design: v } : sampleSite(v))}</div></div><div><strong>${name}</strong><span>${text}</span></div>${where === "home" ? "" : `<button type="button" class="${now === v ? "main" : "sub"}" data-pick="${v}">${now === v ? "쓰고 있는 디자인" : `${name} 고르기`}</button>`}</li>`).join("")}</ul>`;
}
const designHTML = () => `<div class="wide"><div class="head"><h1>디자인</h1></div><p class="tip">하나를 고르면 홈페이지와 모든 상세페이지가 함께 바뀝니다.</p>${designCards("work")}</div>`;

/* 책자·인스타 */
function moreHTML() {
  const t = pageText(), a = S.a, kind = { ti: "#티타늄안경", tiall: "#티타늄안경", ac: "#뿔테안경" }[a.material];
  const post = [a.name || "새 안경", `${t.lead[1]}입니다.`, t.craft.length && `손으로 하는 일: ${t.craft.map((c) => c[1]).join(", ")}`, t.colors.length && `색상: ${t.colors.map((c) => c[1]).join(", ")}`, a.size && `크기: ${a.size}`, a.origin === "ok" && "원산지: 한국", "", "안경원 샘플 문의는 메시지로 보내 주세요.", "", ["#안경", "#안경테", "#안경원", kind].filter(Boolean).join(" ")].filter((x) => typeof x === "string").join("\n");
  const qr = approved() ? qrSVG() : "";
  const pages = [
    `<section class="cover"><p>${esc(a.name || "Brand and model")}</p>${productImage()}${line(t.lead[0], t.lead[1], "h2")}</section>`,
    `<section>${line("The maker", "만드는 곳", "h3")}${t.maker.map((m) => line(m[0], m[1])).join("")}${t.craft.map((c) => line(c[0], c[1])).join("")}${a.origin === "ok" ? line("Country of Origin: Korea", "원산지: 한국") : ""}${S.cuts[0] ? cutImage(S.cuts[0]) : ""}</section>`,
    `<section>${line("Key specs", "핵심 사양", "h3")}<dl>${t.specs}</dl></section>`,
    `<section>${line("Wholesale terms", "거래 조건", "h3")}<dl>${t.terms}</dl>${qr ? `<div class="code">${qr}${line("Scan for the full product page", "찍으면 상세페이지가 열립니다")}</div>` : `<p class="code wait">${S.photo ? "직접 올린 사진은 서버를 만든 뒤에 QR로 열 수 있습니다." : "승인하면 여기에 상세페이지 QR이 들어갑니다."}</p>`}<p class="mail">${a.email ? esc(a.email) : "Email address needed"}</p></section>`,
  ];
  return `<div class="wide ${S.korean ? "korean" : ""}">
    <div class="head"><h1>책자와 인스타 글</h1><label><input type="checkbox" id="korean" ${S.korean ? "checked" : ""}>한국어 뜻 함께 보기</label><button type="button" class="main" data-do="share">승인하고 공유하기</button></div>
    <div class="more"><div class="book-box"><h2>영문 책자 4쪽</h2><div class="book page" lang="en">${pages.join("")}</div></div>
    <div class="insta"><h2>인스타 게시글</h2><div class="square">${S.cuts[0] ? cutImage(S.cuts[0]) : productImage()}</div><pre id="post">${esc(post)}</pre><button type="button" class="sub" data-do="copy-post">글 복사하기</button></div></div>
  </div>`;
}

/* 저장·공유 */
// QR이 촘촘해지지 않도록 이름표 없이 값만, 바이어에게 필요한 것만 담습니다.
const SENT = "name size material weight lenses colors craft pride origin year moq lead sample email story".split(" ");
const pack = (p) => [SENT.map((k) => (k === "story" && !STORIES.some((x) => x[0] === p.a.story) ? 0 : p.a[k] ?? 0)), p.cuts.map((c) => [c.model, c.color, c.y, c.scale]), [...[p.page.craftFirst, p.page.minimal, p.page.big].map(Number), DESIGNS.findIndex((d) => d[0] === p.page.design)], Object.hasOwn(SAMPLES, p.a.photo || "") ? p.a.photo : 0];
const encode = (d) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(d)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decode = (t) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
const shareLink = () => location.origin + location.pathname + "#b=" + encode(pack(S));
function siteShareLink() {
  const d = siteData();
  return location.origin + location.pathname + "#s=" + encode([d.name, DESIGNS.findIndex((x) => x[0] === d.design), d.goods.filter((g) => !g.p.photo).map((g) => pack(g.p))]);
}

function qrSVG() {
  if (S.photo) return "";
  try { const q = qrcode(0, "L"); q.addData(shareLink()); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); } catch { return ""; /* 인터넷이 없어 QR 도구를 못 불러옴 */ }
}

function shareHTML() {
  const list = checks(), local = /^(localhost|127\.|\[::1\]|$)/.test(location.hostname);
  const warn = list.length ? `<div class="warn"><strong>보내기 전에 확인할 것 ${list.length}개</strong><ul>${list.map(([k, text]) => `<li><button type="button" data-open="${k}">${esc(text)}</button></li>`).join("")}</ul></div>` : "";
  if (!approved()) return `<div class="wide share"><div class="head"><h1>이대로 보내도 될까요?</h1></div>${warn}
    <div class="approve"><div class="mini" inert aria-hidden="true"><div>${pageHTML(false)}</div></div><div><p>대표님이 승인해야 링크와 QR, PDF가 나옵니다. 승인한 뒤 내용을 고치면 다시 승인받습니다.</p>
      ${S.photo ? `<label><input type="checkbox" name="rights">올린 사진은 우리가 써도 되는 사진입니다 (직접 찍었거나 허락받은 사진)</label>` : ""}
      <p class="acts"><button type="button" class="main" id="approve" data-do="approve"${S.photo ? " disabled" : ""}>보내도 됩니다</button><button type="button" class="sub" data-do="buyer">바이어 화면 보기</button><button type="button" class="sub" data-do="page">고치러 가기</button></p></div></div></div>`;
  return `<div class="wide share"><div class="head"><h1>바이어에게 보내기</h1><span class="state share">대표님이 승인했습니다</span></div>${warn}
    <div class="ways">
      <section class="link"><div class="qr">${S.photo ? productImage() : qrSVG() || "<p>인터넷에 연결하면 QR이 나옵니다.</p>"}</div><div><h2>링크와 QR</h2>
        ${S.photo ? "<p>직접 올린 사진은 서버를 만든 뒤에 링크로 보낼 수 있습니다. 지금은 PDF로 보내 주세요.</p>" : `<p>메일에는 링크를 넣고, 박람회 부스에는 QR을 붙이세요. 나중에 내용을 고치면 링크도 새로 보내야 합니다.</p>${local ? "<p class=\"caution\">지금은 이 컴퓨터에서만 열립니다. 웹에 배포하면 바이어도 열 수 있습니다.</p>" : ""}`}
        <p class="acts">${S.photo ? "" : `<button type="button" class="main" data-do="copy-link">링크 복사하기</button>`}<button type="button" class="${S.photo ? "main" : "sub"}" data-do="buyer">바이어 화면 보기</button><button type="button" class="sub" data-do="site">내 홈페이지 보기</button></p></div></section>
      <section><h2>PDF로 저장하기</h2><p>인쇄 창이 열리면 프린터에서 'PDF로 저장'을 고르세요.</p>
        <p class="acts"><button type="button" class="sub" data-do="pdf-page">상세페이지 PDF</button><button type="button" class="sub" data-do="pdf-book">책자 PDF</button></p></section>
    </div></div>`;
}

/* 바이어 페이지 */
const buyerHTML = () => `<div class="buyer">${shared ? (siteLink ? `<p class="peek"><button type="button" class="sub" data-do="store">All frames</button></p>` : "") : `<p class="peek">바이어에게는 이렇게 보입니다. <button type="button" class="sub" data-do="share">돌아가기</button></p>`}${pageHTML(false)}</div>`;

// 링크 내용은 누구나 바꿀 수 있으므로 아는 값만 받습니다.
function readSite(hash) {
  const [name, design, list] = decode(hash), items = list.slice(0, 60).map((d) => unpack(d));
  if (!items.length) throw new Error("제품 없음");
  return { items, at: 0, brand: {}, site: { name: String(name).slice(0, 30), design: (DESIGNS[design] || DESIGNS[0])[0] } };
}
function unpack(d) {
  const a = {};
  for (const [i, k] of SENT.entries()) {
    const v = d[0][i], known = (x) => Q[k].chips.some((c) => c[0] === x);
    if (Q[k].multi) { if (Array.isArray(v)) { const ok = v.filter(known); if (ok.length) a[k] = ok; } }
    else if (typeof v === "string") { const ok = known(v) ? v : Q[k].parse(v); if (ok) a[k] = ok; }
  }
  if (typeof d[3] === "string" && Object.hasOwn(SAMPLES, d[3])) a.photo = d[3];
  const n = (v, min, max, or) => (Number(v) >= min && Number(v) <= max ? Number(v) : or);
  const cuts = (Array.isArray(d[1]) ? d[1] : []).slice(0, 3).filter((c) => Array.isArray(c) && MODELS.some((m) => m.id === c[0]))
    .map((c) => ({ model: c[0], color: Object.hasOwn(FRAME_COLORS, c[1]) ? c[1] : "black", y: n(c[2], -20, 24, 0), scale: n(c[3], 85, 120, 100) }));
  const p = Array.isArray(d[2]) ? d[2] : [];
  return { ...fresh(), a, cuts, page: { craftFirst: !!p[0], minimal: !!p[1], big: !!p[2], design: (DESIGNS[p[3]] || DESIGNS[0])[0] } };
}

async function copy(text, button) {
  const old = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = "복사했습니다"; }
  catch { button.textContent = "복사하지 못했습니다"; }
  setTimeout(() => { button.textContent = old; }, 1800);
}

function printView(screen) {
  const back = S.step;
  go(screen);
  addEventListener("afterprint", () => go(back), { once: true });
  setTimeout(() => window.print(), 100);
}

function act(what, button) {
  if (what === "new") {
    const i = DB.items.findIndex((p) => !started(p)); // 비어 있는 제품이 있으면 그것부터 씁니다.
    return openItem(i < 0 ? DB.items.push(newProduct()) - 1 : i, "info");
  }
  if (what === "demo") return fillExample();
  if (what === "store") { history.pushState({}, ""); return showGoods(); }
  if (["list", "brand", "design", "site"].includes(what)) return look(what);
  if (what === "copy-site") return copy(siteShareLink(), button);
  if (what === "approve") { S.okPage = pageKey(); return go("share"); }
  if (what === "copy-link") return copy(shareLink(), button);
  if (what === "copy-post") return copy($("#post").textContent, button);
  if (what === "pdf-page") return printView("buyer");
  if (what === "pdf-book") return printView("more");
  go(what);
}

/* EyeOn 소개: 인사말, 이름의 뜻, 여정, 좋은 점 (시안) */
const JOURNEY = [
  ["2026.12.07", "팀이 모였습니다", "LLM Academy에서 안경 판매자를 돕는 서비스를 고민하기 시작했습니다."],
  ["2026.12.08", "서비스를 설계했습니다", "판매자가 사진과 말만으로 홍보물을 만드는 흐름을 정했습니다."],
  ["2026.12.09", "이름과 로고가 생겼습니다", "EyeOn이라는 이름과 로고를 정하고, 첫 화면을 열었습니다."],
  ["2026.12.17", "첫 버전을 선보입니다", "AI가 연결된 첫 버전을 발표할 계획입니다.", true],
];
const GOODS = [
  ["사진 한 장으로 시작", "휴대폰으로 찍은 안경 사진이면 됩니다."],
  ["말로 고칩니다", "‘글씨를 더 크게’처럼 말하면 그 부분만 바뀝니다."],
  ["손님과 바이어를 한 번에", "한국어 상세페이지·인스타 글과 영문 책자가 같은 정보에서 나옵니다."],
  ["승인해야 나갑니다", "대표님이 확인하기 전에는 아무것도 밖으로 나가지 않습니다."],
];
function aboutParts() {
  return `<section class="ab-greet"><h2>인사말</h2><div>
      <p>안녕하세요, EyeOn입니다.</p>
      <p>좋은 안경을 만들어도 그 좋은 점을 글과 사진으로 보여 주기는 쉽지 않습니다. 상세페이지를 쓰고, 인스타에 올리고, 바이어에게 영어로 설명하는 일은 안경을 만드는 일과는 또 다른 일이니까요.</p>
      <p>EyeOn은 그 일을 덜어 드리려고 시작했습니다. 사진 한 장과 대표님의 말씀이면, 손님과 바이어가 눈여겨볼 페이지를 함께 만들겠습니다.</p>
      <p class="sign">EyeOn 팀 드림</p></div></section>
    <section class="ab-name"><p class="eq" aria-label="Eye 더하기 On"><span>Eye</span><i>+</i><span>On</span></p>
      <div><h2>이름의 뜻</h2><p>eye(눈)와 on을 합쳤습니다. ‘눈여겨본다’는 뜻의 <span lang="en">keep an eye on</span>에서 따왔습니다. 대표님의 안경을 손님과 바이어가 눈여겨보도록 돕겠다는 뜻을 담았습니다.</p></div></section>
    <section class="ab-way"><h2>EyeOn의 여정</h2><ol>${JOURNEY.map(([d, t, x, plan]) => `<li${plan ? ' class="plan"' : ""}><time>${d}</time><h3>${t}${plan ? "<em>계획</em>" : ""}</h3><p>${x}</p></li>`).join("")}</ol></section>
    <section class="ab-good"><h2>EyeOn이 좋은 점</h2><ul>${GOODS.map(([t, x]) => `<li><h3>${t}</h3><p>${x}</p></li>`).join("")}</ul></section>`;
}

const aboutHTML = () => `<div class="home about-page"><section class="ab-hero"><img src="${samplePhoto("s3", 2000)}" alt=""><h1>EyeOn 소개</h1><p>손님도 바이어도 눈여겨보는 안경을 위해 만들었습니다.</p></section>${aboutParts()}
  <section class="last"><h2>안경 사진 한 장으로 시작해 보세요</h2><p class="acts"><button type="button" class="main" data-do="new">제품 등록하기</button><button type="button" class="sub" data-do="demo">예시로 해 보기</button></p></section></div>`;

/* 가입·로그인 (화면 시안: 서버가 없어 실제로 가입되지 않고, 비밀번호는 어디에도 저장하지 않습니다) */
let sMode = "signup", sError = "";
function signupHTML() {
  const join = sMode === "signup";
  return `<div class="join"><div class="join-art"><img src="${photo(MODEL, 1400)}" alt=""><p>안경 사진 한 장으로,<br>손님에게도 바이어에게도</p></div>
    <div class="join-box"><h1>${join ? "EyeOn 시작하기" : "다시 오신 걸 환영합니다"}</h1><p class="lead">${join ? "가입하면 바로 첫 제품을 등록할 수 있습니다." : "가입한 방법으로 로그인해 주세요."}</p>
      <div class="sns"><button type="button" class="google" data-sns="google"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>Google로 ${join ? "시작하기" : "로그인"}</button><button type="button" class="kakao" data-sns="kakao">카카오로 ${join ? "시작하기" : "로그인"}</button><button type="button" class="naver" data-sns="naver">네이버로 ${join ? "시작하기" : "로그인"}</button></div>
      <p class="or"><span>또는 이메일로</span></p>
      <form id="sform" novalidate>
        <label>이메일<input name="email" type="email" autocomplete="email" spellcheck="false" placeholder="hello@example.com…"></label>
        <label>비밀번호<input name="pw" type="password" autocomplete="${join ? "new-password" : "current-password"}" placeholder="${join ? "8자 이상…" : ""}"></label>
        ${join ? `<label class="agree"><input type="checkbox" name="agree"><span>이용약관과 개인정보 처리방침에 동의합니다 (필수)</span></label>` : ""}
        ${sError ? `<p class="error" role="alert">${esc(sError)}</p>` : ""}
        <button type="submit" class="main">${join ? "이메일로 가입하기" : "로그인"}</button>
      </form>
      <p class="switch">${join ? "이미 계정이 있나요?" : "아직 계정이 없나요?"} <button type="button" data-smode="${join ? "login" : "signup"}">${join ? "로그인" : "가입하기"}</button></p>
      ${AUTH_CONFIG.server ? "" : `<p class="note">화면 시안입니다. 로그인 서버를 연결하기 전이라 실제로 가입되지 않고 작업실로 들어갑니다.</p>`}
    </div></div>`;
}
function submitSignup(form) {
  const f = new FormData(form), email = String(f.get("email")).trim(), pw = String(f.get("pw"));
  sError = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "이메일 주소를 확인해 주세요. 예: hello@example.com"
    : sMode === "signup" && pw.length < 8 ? "비밀번호를 8자 이상으로 정해 주세요."
    : sMode === "login" && !pw ? "비밀번호를 입력해 주세요."
    : sMode === "signup" && !f.get("agree") ? "이용약관과 개인정보 처리방침에 동의해 주세요."
    : "";
  if (sError) { look("signup"); document.querySelector("#sform input")?.focus(); return; }
  sMode = "signup"; look("list");
}
