// 대화 없이 넓게 쓰는 화면: 첫 화면, 내 제품, 책자·인스타, 저장·공유, 바이어 페이지.
// 상태(S)와 공통 함수는 studio.js에 있습니다.

const heroFrame = (colors, thickFrame) => frameFront(size(), (colors || ["black"])[0], thickFrame);
const productImage = () => (S.photo ? `<img src="${S.photo}" alt="${esc(S.a.name || "제품")} 사진">` : `<svg viewBox="-80 -32 160 64" role="img" aria-label="안경 그림">${heroFrame(S.a.colors, thick())}</svg>`);
const cutImage = (c) => `<div class="portrait">${portrait(MODELS.find((m) => m.id === c.model), c, product())}</div>`;

/* 첫 화면 */
const SLIDES = [
  { title: "손끝의 이야기를<br>바이어의 언어로", text: "안경 사진을 올리고 쉬운 질문에 답하면 영문 상세페이지와 책자, 인스타 글이 나옵니다.", img: "1758600587839-56ba05596c69", look: "dark full", bg: "#4d595b" },
  { title: "영어를 몰라도<br>뜻을 보며 확인합니다", text: "모든 영어 문장 아래에 한국어 뜻이 함께 나옵니다. 고칠 곳은 말로 알려 주세요.", img: "1646083774155-2a40b675641d", look: "", bg: "#e9eaeb" },
  { title: "과장은 덜어 내고<br>사실만 담습니다", text: "바이어가 믿지 않을 표현은 되묻고, 확인한 원산지와 사양만 씁니다.", img: "1760446032123-f66e0c7a005b", look: "dark", bg: "#2b1a12" },
];
const PANELS = [
  ["page", "상세페이지", "바이어에게 보내는 영어 페이지", "1646084081219-1090f72a531c"],
  ["wear", "착용 사진", "가상 모델에게 우리 안경 씌우기", "1627386100558-072f80c17b86"],
  ["more", "영문 책자", "박람회에서 건네는 4쪽 책자", "1574258495973-f010dfbb5371"],
  ["more", "인스타 글", "사진과 글, 해시태그까지", "1608539733377-5557e02926b5"],
];
const FACTS = [
  ["63", "%", "전국 안경테 수출에서<br>대구가 차지하는 비중", "2024년, 매일신문"],
  ["73.7", "%", "전국 안경 제조업체 중<br>대구에 있는 곳", "829곳 중 611곳, 2020년 매일신문"],
  ["18", "곳", "제품 페이지에 영어 특징<br>설명이 없는 업체", "대구 업체 25곳 중, 팀 조사"],
  ["0", "곳", "최소 주문·납기·샘플 조건을<br>적어 둔 업체", "대구 업체 25곳 중, 팀 조사"],
];
function homeHTML() {
  const going = DB.items.some((p) => p.a.photo !== undefined);
  const start = `<button type="button" class="main" data-do="${going ? "list" : "start"}">${going ? "이어서 만들기" : "시작하기"}</button>`;
  const sample = `<button type="button" class="sub" data-do="demo">예시 먼저 보기</button>`;
  return `<div class="home">
    <section class="slides" id="h-top" aria-label="서비스 소개">
      ${SLIDES.map((x, i) => `<div class="slide ${x.look}${i ? "" : " on"}" style="background:${x.bg}"${i ? " inert" : ""}><img src="${photo(x.img, 2000)}" alt=""><div class="words">${i ? `<h2>${x.title}</h2>` : `<h1>${x.title}</h1>`}<p>${x.text}</p></div></div>`).join("")}
      <div class="under dark"><p class="acts">${start}${sample}</p><div class="turns">${SLIDES.map((x, i) => `<button type="button" data-slide="${i}" aria-label="${i + 1}번째 소개"${i ? "" : ' aria-current="true"'}></button>`).join("")}<button type="button" class="hold" data-hold>멈춤</button></div></div>
    </section>
    <section class="facts" id="h-why"><h2>잘 만드는 도시인데,<br>바이어가 읽을 자료가 부족합니다</h2><ul>${FACTS.map(([n, u, t, src]) => `<li><strong>${n}<span>${u}</span></strong><p>${t}</p><small>${src}</small></li>`).join("")}</ul></section>
    <section class="panels" id="h-what" aria-label="만들어 주는 것">${PANELS.map(([go, name, text, img]) => `<button type="button" data-sample="${go}"><img src="${photo(img, 1000)}" alt="" loading="lazy"><span><b>${name}</b>${text}</span></button>`).join("")}</section>
    <section class="say" id="h-how"><img src="${photo("1517948430535-1e2469d314fe", 1400)}" alt="" loading="lazy"><div><h2>대표님은<br>평소처럼 말씀하세요</h2><p>바이어가 읽을 영어 문장은 저희가 씁니다.</p>
      <dl><dt>대표님 말씀</dt><dd>마지막 연마는 제가 직접 합니다</dd><dt>바이어가 읽는 문장</dt><dd lang="en">Final polishing by hand</dd></dl></div></section>
    <section class="last"><h2>안경 사진 한 장이면 시작할 수 있습니다</h2><p class="acts">${start}</p></section>
    <footer>안경 공장 홍보물 에이전트<span>LLM Academy 2기 프로젝트 2, 5팀. 화면 시안입니다. 사진은 Unsplash의 무료 사진입니다.</span></footer>
    <div class="float" hidden>${sample}${start}</div>
  </div>`;
}

let slideTimer = 0;
function watchHome() {
  const root = $(".home"), float = $(".float"), seen = new Map();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => seen.set(e.target, e.isIntersecting));
    float.hidden = [...seen.values()].some(Boolean);
  }, { root: $("#full") });
  root.querySelectorAll(".under, .last .acts").forEach((x) => io.observe(x));

  let at = 0, held = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hold = root.querySelector("[data-hold]");
  const show = (i) => {
    at = i;
    root.querySelector(".under").classList.toggle("dark", SLIDES[i].look.includes("dark"));
    root.querySelectorAll(".slide").forEach((x, k) => { x.classList.toggle("on", k === i); x.inert = k !== i; });
    root.querySelectorAll("[data-slide]").forEach((x, k) => (k === i ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current")));
  };
  const tick = () => { clearInterval(slideTimer); hold.textContent = held ? "재생" : "멈춤"; if (!held) slideTimer = setInterval(() => (root.isConnected ? show((at + 1) % SLIDES.length) : clearInterval(slideTimer)), 6500); };
  root.querySelector(".turns").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b === hold) held = !held; else { held = true; show(Number(b.dataset.slide)); }
    tick();
  });
  root.querySelector(".panels").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { fillExample(); go(b.dataset.sample); } });
  tick();
}

/* 내 제품 */
function listHTML() {
  const keep = S;
  const cards = DB.items.map((p, i) => {
    S = p; // 제품마다 같은 함수로 그림을 그리려고 잠시 바꿉니다.
    const left = ORDER.filter(isOpen).length;
    return `<li><button type="button" class="item" data-item="${i}">${productImage()}<strong>${esc(p.a.name || "이름 없는 제품")}</strong><span>${left ? `답할 것 ${left}개 남음` : "정보 입력 끝"}</span></button>
      <button type="button" class="sub" data-remove="${i}" aria-label="${esc(p.a.name || "이름 없는 제품")} 지우기">지우기</button></li>`;
  }).join("");
  S = keep;
  return `<div class="wide"><div class="head"><h1>내 제품</h1><button type="button" class="main" data-do="new">새 제품 추가</button></div><ul class="items">${cards}</ul></div>`;
}

/* 책자·인스타 */
function moreHTML() {
  const t = pageText(), a = S.a, tag = t.mat ? (a.material === "ac" ? "#acetateglasses" : a.material === "mix" ? "#eyewear" : "#titaniumglasses") : "#eyewear";
  const post = [`${a.name || "New frame"}. ${t.lead[0]}.`, ...t.craft.map((c) => c[0] + "."), a.size && `Size ${a.size}.`, "", "Opticians: message us for samples.", "", `#eyewear #independenteyewear ${tag === "#eyewear" ? "#opticians" : tag}`].filter((x) => x !== undefined && x !== false).join("\n");
  const pages = [
    `<section class="cover"><p>${esc(a.name || "Brand and model")}</p>${productImage()}${line(t.lead[0], t.lead[1], "h2")}</section>`,
    `<section>${line("The maker", "만드는 곳", "h3")}${a.year ? line(`Making eyewear since ${a.year}.`, `${a.year}년부터 안경을 만들고 있습니다.`) : ""}${t.craft.map((c) => line(c[0], c[1])).join("")}${a.origin === "ok" ? line("Country of Origin: Korea", "원산지: 한국") : ""}${S.cuts[0] ? cutImage(S.cuts[0]) : ""}</section>`,
    `<section>${line("Key specs", "핵심 사양", "h3")}<dl>${t.specs}</dl></section>`,
    `<section>${line("Wholesale terms", "거래 조건", "h3")}<dl>${t.terms}</dl><p class="mail">${a.email ? esc(a.email) : "Email address needed"}</p></section>`,
  ];
  return `<div class="wide ${S.korean ? "korean" : ""}">
    <div class="head"><h1>책자와 인스타 글</h1><label><input type="checkbox" id="korean" ${S.korean ? "checked" : ""}>한국어 뜻 함께 보기</label><button type="button" class="main" data-do="share">저장하고 공유하기</button></div>
    <div class="more"><div class="book-box"><h2>영문 책자 4쪽</h2><div class="book page" lang="en">${pages.join("")}</div></div>
    <div class="insta"><h2>인스타 게시글</h2><div class="square">${S.cuts[0] ? cutImage(S.cuts[0]) : productImage()}</div><pre id="post" lang="en">${esc(post)}</pre><button type="button" class="sub" data-do="copy-post">글 복사하기</button></div></div>
  </div>`;
}

/* 저장·공유 */
// QR이 촘촘해지지 않도록 이름표 없이 값만, 바이어에게 필요한 것만 담습니다.
const SENT = "name size material weight lenses colors craft pride origin year moq lead sample email".split(" ");
function shareLink() {
  const P = S.page;
  const bytes = new TextEncoder().encode(JSON.stringify([SENT.map((k) => S.a[k] ?? 0), S.cuts.map((c) => [c.model, c.color, c.y, c.scale]), [P.craftFirst, P.minimal, P.big].map(Number)]));
  const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return location.origin + location.pathname + "#b=" + b64;
}

function shareHTML() {
  const list = checks(), local = /^(localhost|127\.|\[::1\]|$)/.test(location.hostname);
  let qr = "";
  if (!S.photo) try { const q = qrcode(0, "L"); q.addData(shareLink()); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); } catch { /* 인터넷이 없어 QR 도구를 못 불러옴 */ }
  return `<div class="wide share"><div class="head"><h1>저장하고 공유하기</h1></div>
    ${list.length ? `<div class="warn"><strong>보내기 전에 확인할 것 ${list.length}개</strong><ul>${list.map(([k, text]) => `<li><button type="button" data-open="${k}">${esc(text)}</button></li>`).join("")}</ul></div>` : ""}
    <div class="ways">
      <section class="link"><div class="qr">${S.photo ? productImage() : qr || "<p>인터넷에 연결하면 QR이 나옵니다.</p>"}</div><div><h2>바이어에게 링크 보내기</h2>
        ${S.photo ? "<p>직접 올린 사진은 서버를 만든 뒤에 링크로 보낼 수 있습니다. 지금은 PDF로 보내 주세요.</p>" : `<p>메일에는 링크를 넣고, 박람회 부스에는 QR을 붙이세요. 나중에 내용을 고치면 링크도 새로 보내야 합니다.</p>${local ? "<p class=\"caution\">지금은 이 컴퓨터에서만 열립니다. 웹에 배포하면 바이어도 열 수 있습니다.</p>" : ""}`}
        <p class="acts">${S.photo ? "" : `<button type="button" class="main" data-do="copy-link">링크 복사하기</button>`}<button type="button" class="${S.photo ? "main" : "sub"}" data-do="buyer">바이어 화면 보기</button></p></div></section>
      <section><h2>PDF로 저장하기</h2><p>인쇄 창이 열리면 프린터에서 'PDF로 저장'을 고르세요.</p>
        <p class="acts"><button type="button" class="sub" data-do="pdf-page">상세페이지 PDF</button><button type="button" class="sub" data-do="pdf-book">책자 PDF</button></p></section>
    </div></div>`;
}

/* 바이어 페이지 */
const buyerHTML = () => `<div class="buyer">${shared ? "" : `<p class="peek">바이어에게는 이렇게 보입니다. <button type="button" class="sub" data-do="share">돌아가기</button></p>`}${pageHTML(false)}</div>`;

// 링크 내용은 누구나 바꿀 수 있으므로 아는 값만 받습니다.
function readShared(hash) {
  const raw = atob(hash.replace(/-/g, "+").replace(/_/g, "/"));
  const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
  const a = {};
  for (const [i, k] of SENT.entries()) {
    const v = d[0][i], known = (x) => Q[k].chips.some((c) => c[0] === x);
    if (Q[k].multi) { if (Array.isArray(v)) { const ok = v.filter(known); if (ok.length) a[k] = ok; } }
    else if (typeof v === "string") { const ok = known(v) ? v : Q[k].parse(v); if (ok) a[k] = ok; }
  }
  const n = (v, min, max, or) => (Number(v) >= min && Number(v) <= max ? Number(v) : or);
  const cuts = (Array.isArray(d[1]) ? d[1] : []).slice(0, 3).filter((c) => Array.isArray(c) && MODELS.some((m) => m.id === c[0]))
    .map((c) => ({ model: c[0], color: Object.hasOwn(FRAME_COLORS, c[1]) ? c[1] : "black", y: n(c[2], -20, 24, 0), scale: n(c[3], 85, 120, 100) }));
  const p = Array.isArray(d[2]) ? d[2] : [];
  return { ...fresh(), a, cuts, page: { craftFirst: !!p[0], minimal: !!p[1], big: !!p[2] } };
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
  if (what === "start") { S.step = "info"; return go("info"); }
  if (what === "new") { DB.items.push(fresh()); return openItem(DB.items.length - 1); }
  if (what === "demo") return fillExample();
  if (what === "list") return look("list");
  if (what === "copy-link") return copy(shareLink(), button);
  if (what === "copy-post") return copy($("#post").textContent, button);
  if (what === "pdf-page") return printView("buyer");
  if (what === "pdf-book") return printView("more");
  go(what);
}
