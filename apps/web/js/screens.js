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
const FACTS = [
  ["63", "%", "전국 안경테 수출에서<br>대구가 차지하는 비중", "2024년, 매일신문"],
  ["73.7", "%", "전국 안경 제조업체 중<br>대구에 있는 곳", "829곳 중 611곳, 2020년 매일신문"],
  ["18", "곳", "제품 페이지에 영어 특징<br>설명이 없는 업체", "대구 업체 25곳 중, 팀 조사"],
  ["0", "곳", "최소 주문·납기·샘플 조건을<br>적어 둔 업체", "대구 업체 25곳 중, 팀 조사"],
];
const HOW = [
  ["안경 사진을 올립니다", "휴대폰으로 찍은 사진이면 됩니다. 크기와 소재는 쉬운 질문으로 여쭤봅니다."],
  ["내용이 맞는지 확인합니다", "바이어가 읽을 영어와 한국어 뜻을 같이 보여 드립니다. 고칠 곳은 말로 알려 주세요."],
  ["바이어에게 보냅니다", "대표님이 승인하면 홈페이지 링크, 상세페이지 QR, 책자 PDF가 나옵니다."],
];
const MAKES = [["브랜드 홈페이지", "우리 안경을 한곳에"], ["상세페이지", "바이어에게 링크로"], ["영문 책자", "박람회 부스에서"], ["인스타 글", "사진과 글까지"]];
const SHELF = "1486250944723-86bca2b15b06";
function homeHTML() {
  const going = DB.items.some(started);
  const start = `<button type="button" class="main" data-do="${going ? "list" : "new"}">${going ? "내 제품 보기" : "제품 등록하기"}</button>`;
  return `<div class="home">
    <section class="intro"><img src="${photo(SHELF, 2200)}" alt="">
      <div class="words"><h1>대구에서 만든 안경,<br>세계 바이어에게</h1><p>안경 사진을 올리면 영문 홈페이지와 홍보물이 만들어집니다.</p><p class="acts">${start}<button type="button" class="sub" data-do="demo">예시로 해 보기</button></p></div>
      <ul class="makes">${MAKES.map(([t, x]) => `<li><strong>${t}</strong>${x}</li>`).join("")}</ul>
    </section>
    <section class="looks" id="h-what"><h2>마음에 드는 홈페이지를 고르세요</h2><p>고르기만 하면 우리 안경으로 채워집니다. 나중에 바꿔도 됩니다.</p>${designCards("home")}</section>
    <section class="how" id="h-how"><h2>안경 하나, 세 단계면 됩니다</h2><ol>${HOW.map(([t, x]) => `<li><h3>${t}</h3><p>${x}</p></li>`).join("")}</ol></section>
    <section class="say"><img src="${samplePhoto("s2")}" alt="" loading="lazy"><div><h2>대표님은<br>평소처럼 말씀하세요</h2>
      <dl><dt>대표님 말씀</dt><dd>마지막 연마는 제가 직접 합니다</dd><dt>바이어가 읽는 문장</dt><dd lang="en">Final polishing by hand</dd></dl></div></section>
    <section class="facts" id="h-why"><h2>잘 만드는 도시인데,<br>바이어가 읽을 자료가 부족합니다</h2><ul>${FACTS.map(([n, u, t, src]) => `<li><strong>${n}<span>${u}</span></strong><p>${t}</p><small>${src}</small></li>`).join("")}</ul></section>
    <section class="last"><h2>바이어가 눈여겨보는 안경으로</h2><p>EyeOn(아이온)은 '눈여겨본다'는 뜻의 keep an eye on에서 따온 이름입니다.</p><p class="acts">${start}</p></section>
    <footer>EyeOn 아이온<span>LLM Academy 2기 프로젝트 2, 5팀. 화면 시안이며 AI는 연결 전입니다. 사진은 Unsplash의 무료 사진이고 예시 업체는 지어낸 것입니다.</span></footer>
  </div>`;
}

/* 메뉴: 왼쪽은 작업실 전체, 위쪽은 지금 만드는 제품의 순서 */
const MENU = [["list", "내 제품"], ["design", "디자인"], ["site", "내 홈페이지"], ["brand", "우리 공장"]];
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
    ${cards && brandLeft.length ? `<div class="todo"><p><b>우리 공장 정보를 채워 주세요.</b> 한 번만 적으면 모든 제품에 들어갑니다.</p><button type="button" class="sub" data-do="brand">채우기</button></div>` : ""}</div>`;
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

/* 우리 공장 */
function brandHTML(saved) {
  const b = DB.brand, own = b.story && !STORIES.some((x) => x[0] === b.story);
  return `<div class="wide factory"><div class="head"><h1>우리 공장</h1></div><p>홈페이지와 모든 제품에 똑같이 들어갑니다. 연도, 이메일, 이야기를 바꾸면 이미 확인한 제품도 다시 확인받습니다.</p>
    <form id="brand" novalidate>
      <label>브랜드 이름 (영문)<input name="site" maxlength="30" value="${esc(DB.site.name || "")}" placeholder="예: MUYEONG"></label>
      <label>시작한 해<input name="year" inputmode="numeric" value="${esc(b.year || "")}" placeholder="예: 2005"></label>
      <label>바이어가 연락할 이메일<input name="email" type="email" value="${esc(b.email || "")}" placeholder="예: hello@example.com"></label>
      <fieldset><legend>브랜드를 시작한 이유</legend>${STORIES.map(([v, ko, en]) => `<label><input type="radio" name="story" value="${v}"${b.story === v ? " checked" : ""}><span>${ko}<small lang="en">${en}</small></span></label>`).join("")}
        <label><input type="radio" name="story" value="own"${own ? " checked" : ""}><span>직접 쓰기<small>AI를 연결하면 영어로 옮깁니다. 그 전에는 바이어에게 보이지 않습니다.</small></span></label>
        <textarea name="own" rows="3" maxlength="200" aria-label="브랜드를 시작한 이유 직접 쓰기">${own ? esc(b.story) : ""}</textarea></fieldset>
      <p class="error" role="alert"></p><button type="submit" class="main">저장하기</button><span role="status">${saved === true ? "저장했습니다" : ""}</span>
    </form></div>`;
}
function saveBrand(form) {
  const f = new FormData(form), year = f.get("year").trim(), email = f.get("email").trim(), story = f.get("story") === "own" ? f.get("own").trim() : f.get("story");
  const bad = year && !Q.year.parse(year) ? Q.year.retry : email && !Q.email.parse(email) ? Q.email.retry : "";
  if (bad) { form.querySelector(".error").textContent = bad; return; }
  DB.site.name = f.get("site").trim();
  const next = { year: year && Q.year.parse(year), email, story };
  for (const k of BRAND) {
    if (next[k]) setBrand(k, next[k]);
    else if (DB.brand[k] !== undefined) { delete DB.brand[k]; DB.items.forEach((p) => delete p.a[k]); }
  }
  save();
  renderSide("brand");
  $("#full").innerHTML = brandHTML(true);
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
      ${S.photo ? `<label><input type="checkbox" name="rights">올린 사진은 우리 공장이 써도 되는 사진입니다</label>` : ""}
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
