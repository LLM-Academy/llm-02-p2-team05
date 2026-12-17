// 대화 없이 넓게 쓰는 화면: 첫 화면, 내 작업실, 브랜드·제품 정보, 판매처, 카탈로그, 내보내기, 판매처 담당자 화면.
// 상태(S)와 공통 함수는 studio.js에 있습니다.

const sampleOf = (w) => (!S.photo && Object.hasOwn(SAMPLES, S.a.photo || "") ? samplePhoto(S.a.photo, w || undefined) : "");
// 목록용 작은 사진: 큰 사진을 작은 칸에 그대로 줄이면 가는 테가 깨져 보여, 폭 w로 미리 줄여 둡니다. 다 줄이면 화면의 그림을 바꿔 끼웁니다.
const THUMB = new Map(); // 올린 사진 → { id, [w]: 줄인 그림 }
function thumbOf(src, w) {
  let m = THUMB.get(src);
  if (!m) THUMB.set(src, (m = { id: THUMB.size }));
  if (m[w] === undefined) {
    m[w] = "";
    const im = new Image();
    if (!src.startsWith("data:")) im.crossOrigin = "anonymous";
    im.onload = () => {
      try {
        const k = w / im.naturalWidth;
        if (k > 0.5) return; // 이미 작은 사진은 그대로
        const cv = Object.assign(document.createElement("canvas"), { width: Math.round(im.naturalWidth * k), height: Math.round(im.naturalHeight * k) }), cx = cv.getContext("2d");
        cx.imageSmoothingQuality = "high"; cx.drawImage(im, 0, 0, cv.width, cv.height);
        m[w] = cv.toDataURL("image/png");
        for (const x of document.querySelectorAll(`img[data-th="${m.id}-${w}"]`)) x.src = m[w];
      } catch { /* 다른 곳의 사진이라 못 줄이면 원본 그대로 */ }
    };
    im.src = src;
  }
  return m[w] || src;
}
// 올린 사진, 예시 사진, 둘 다 없으면 그림. w를 주면 그 폭으로 줄인 사진 (보이는 크기의 2배쯤)
const productImage = (alt = `${S.a.name || "제품"} 사진`, w = 0) => {
  const real = sampleOf(w);
  if (S.photo && w) { const src = thumbOf(S.photo, w); return `<img src="${src}" data-th="${THUMB.get(S.photo).id}-${w}" alt="${esc(alt)}">`; }
  if (S.photo || real) return `<img${real ? ' class="real"' : ""} src="${S.photo || real}" alt="${esc(alt)}">`;
  return `<svg viewBox="-80 -32 160 64" role="img" aria-label="${esc(alt)}">${frameFront(size(), (S.a.colors || ["black"])[0], thick())}</svg>`;
};

// 다른 제품으로 잠시 바꿔 그립니다. 첫 화면의 결과물도 실제 화면과 같은 함수에서 나옵니다.
function withProduct(p, draw) {
  const keep = S;
  S = p;
  try { return draw(); } finally { S = keep; }
}

/* 첫 화면 */
// 첫 화면과 작업실에서 바로 누르는 기능: 이름, 설명, 버튼이 하는 일
// 첫 화면의 "무엇을 만들까요" 카드: 이름, 짧은 설명, 버튼이 하는 일, 사진(Unsplash, 안경이 잘리지 않는 범위)
const FEATURES = [
  ["파일로 정보 채우기", "올리면 AI가 칸을 채웁니다", 'data-do="new"', "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?rect=518,691,4665,2744&w=1200&q=90&sharp=12&auto=format"],
  ["착용샷 만들기", "안경 사진 한 장이면 됩니다", 'data-look="wear"', "https://images.unsplash.com/photo-1758600587839-56ba05596c69?rect=1267,43,1920,1129&w=1200&q=90&sharp=12&auto=format"],
  ["판매처 추천", "맞는 이유도 알려 드립니다", 'data-do="feat-shop"', "https://images.unsplash.com/photo-1611222777277-61319d63ca94?rect=0,0,3000,1764&w=1200&q=90&sharp=12&auto=format"],
  ["상세페이지·카탈로그", "말로 고치고 승인하면 끝", 'data-do="feat-page"', "https://images.unsplash.com/photo-1504198322253-cfa87a0ff25f?rect=213,284,3844,2261&w=1200&q=90&sharp=12&auto=format"],
];
const HS_AR = `<svg class="hs-ar" width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 6h16M12 1l5 5-5 5"/></svg>`;
const HS_SHELF = "https://images.unsplash.com/photo-1611222777277-61319d63ca94?rect=0,2204,3000,1764&w=700&q=82&auto=format";
const HS_WALL = ["https://images.unsplash.com/photo-1667964395265-854a9808da4d?rect=455,0,2848,2976&w=950&q=85&auto=format", "https://images.unsplash.com/photo-1667964395265-854a9808da4d?rect=455,0,4008,2976&w=1350&q=85&auto=format"]; // 안경원 칸 매장 사진: 안경 네 줄, 넓은 화면은 다섯 줄
const hsMakeHTML = () => `<ul class="hs-make">${FEATURES.map(([t, x, at, pic]) => `<li><button type="button" ${at}><img src="${pic}" alt="" loading="lazy"><strong>${t} ${HS_AR}</strong><span>${x}</span></button></li>`).join("")}</ul>`;
// 첫 화면 구성: 안경 사진 → 만든 이유 → 눌러 보는 창 → 숫자 → 무엇을 만들까요 → 주요 기능 세 가지 → 브랜드 | 안경원 → 마지막 권유
// 이용 순서, 주요 기능 전체, 자주 묻는 질문은 따로 페이지(?p=steps|can|faq)로 봅니다
// 화면 그림(assets/home_*.webp)은 예시 화면(?screen=)을 찍은 것입니다. 업체·제품 이름과 문구는 모두 지어낸 예시입니다.
const checkList = (items) => `<ul class="hv-check">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;

// 눌러 보는 창: 가격대와 나이대를 고르면 예시 판매처 순서가 바뀝니다. 저장하지 않습니다.
let hv = { price: "mid", age: "young", asked: ["mid", "young"], shop: "", more: false };
const hvChips = (key, list) => `<div class="hv-chips">${list.map(([v, t]) => `<button type="button" data-hv="${key}:${v}" aria-pressed="${hv[key] === v}">${t}</button>`).join("")}</div>`;
function hvShops() {
  const [price, age] = hv.asked, fit = (s) => [s.price === price, s.ages.includes(age)];
  return demoMarket().shops.map((s) => ({ ...s, fit: fit(s) })).sort((a, b) => b.fit.filter(Boolean).length - a.fit.filter(Boolean).length);
}
function hvResultHTML() {
  const shops = hvShops(), now = shops.find((s) => s.id === hv.shop) || shops[0], label = (list, v) => list.find(([k]) => k === v)[1];
  const [okPrice, okAge] = now.fit, why = [okPrice ? "가격대가 맞습니다" : "가격대는 다릅니다", okAge ? "주 손님이 같습니다" : "주 손님은 다릅니다"];
  return `<div class="hs-rh"><h3>추천 판매처</h3><button type="button" data-hv="more:1" aria-expanded="${hv.more}">${hv.more ? "접기 −" : "더보기 +"}</button></div>
    <div class="hs-best"><img src="${HS_SHELF}" alt=""><div><b>${now.name}</b><p>안경원 · ${now.area}</p><p class="hs-tags"><span>${label(PRICES, now.price)}</span>${now.ages.map((a) => `<span>${label(TARGETS, a)}</span>`).join("")}</p></div>
      <div class="hs-why"><small>추천 이유</small>${why.map((t) => `<p>${t}</p>`).join("")}</div></div>
    ${hv.more ? `<div class="hs-more">${shops.slice(0, 6).map((s) => `<button type="button" data-hv="shop:${s.id}" aria-pressed="${s === now}"><b>${s.name}</b><small>${s.fit.every(Boolean) ? "둘 다 맞음" : s.fit[0] ? "가격대 맞음" : s.fit[1] ? "주 손님 같음" : "조건 다름"}</small></button>`).join("")}</div>` : ""}`;
}
const hvDemoHTML = () => `<section class="hs-demo" aria-labelledby="hv-demo-t"><div class="hs-wrap">
    <div class="hs-say"><h2 id="hv-demo-t">좋은 안경이<br>맞는 판매처를<br>만나도록.</h2><p>눌러서 골라 보세요.</p><small>지어낸 예시 판매처입니다.</small></div>
    <div class="hs-try"><div class="hs-pick"><img src="${samplePhoto("sample", 900)}" alt="무영 M-07 안경"><div><p class="hv-lab">가격대</p>${hvChips("price", PRICES)}<p class="hv-lab">손님 나이대</p>${hvChips("age", TARGETS)}</div></div>
      <button type="button" class="main hs-ask" data-hv="ask">추천 판매처 찾기 ${HS_AR}</button>
      <div class="hv-out hs-out" aria-live="polite">${hvResultHTML()}</div></div>
  </div></section>`;

// 흐르는 띠. 출처는 팀 조사 자료(대구안경홈페이지_메인_v5)에 적힌 그대로입니다.
const HV_NUMS = [["약 70%", "전국 안경 제조업체 중 대구", "이코노미스트 2026.7"], ["63%", "전국 안경테 수출 중 대구", "매일신문 2025.3"], ["90.1% → 79.8%", "줄어드는 OEM 비중", "매일신문 2025.3"], ["15.7% → 20.6%", "늘어나는 자체 브랜드 판매", "매일신문 2025.3"], ["85.9%", "10인 이하 소공인", "매일신문 2020.11"]];
function hvBand(items) { // 같은 묶음을 네 번 이어 끊기지 않게. 화면 읽기에는 첫 묶음만
  const li = items.map((x) => `<li>${x}</li>`).join("");
  return `<div class="hv-track">${[0, 1, 2, 3].map((i) => `<ul${i ? ' aria-hidden="true"' : ""}>${li}</ul>`).join("")}</div>`;
}

const HV_STEPS = [
  ["정보 넣기", "제품 사진과 사양을 적으면 카드 한 장으로 정리합니다.", "info", "정보 확인 화면"],
  ["홍보물 만들기", "상세페이지가 나오면 말로 고치거나 직접 고칩니다.", "page", "홍보물 확인·수정 화면"],
  ["판매처 고르기", "맞는 이유를 보고 보낼 곳을 대표님이 고릅니다.", "shop", "판매처 고르기 화면"],
  ["내보내기", "판매처마다 보낼 글과 PDF를 준비합니다.", "share", "내보내기 화면"],
];
// 기사에 실린 말 그대로입니다 (docs/research/voc, 2026-12-14 원문 대조). 이름은 가리고 매체와 때만 적습니다. 고쳐 쓰지 마세요.
const HV_VOICES = [
  ["안경 브랜드 ○○ 대표님", "기술력은 뛰어나지만 브랜드 홍보와 시장 진출 전략이 부족했다", "세계일보 2025.1"],
  ["대구 안경 생산업체 관계자", "지역에 안경 디자인·생산·마케팅 인력이 많이 부족하다.", "매일신문 2025.3"],
  ["안경렌즈 업체 ○○ 대표님", "김서림 렌즈를 출시한 이후에 판로를 개척하는 것도 매우 어려웠다.", "한국안경신문 2023.3"],
  ["안경 브랜드 ○○ 대표님", "한국 안경하면 떠오르는 브랜드가 없다.", "뉴스투데이 2015.5"],
];
const HV_FAQ = [
  ["무엇을 준비해야 하나요?", "제품 사진과 크기, 소재, 무게, 색상이면 됩니다. 카탈로그 PDF나 엑셀이 있으면 올리기만 해도 칸이 채워집니다."],
  ["없는 숫자나 과장된 말을 쓰지 않나요?", "정보 카드에 없는 숫자와 과장 표현은 검수에서 뺍니다. 대표님이 승인해야 밖으로 나갑니다."],
  ["착용샷의 모델은 실제 사람인가요?", "AI로 만든 가상 인물입니다. 안경은 대표님이 올린 실제 제품 사진을 씁니다."],
  ["추천하는 판매처는 실제 업체인가요?", "이 화면과 예시에 나오는 판매처는 모두 지어낸 곳입니다. 실제 업체가 아닙니다."],
];
// 결과물 예시 그림. 주소가 있으면 누를 때 새 탭에서 예시가 열립니다 (?screen=, 저장하지 않음).
const HV_RESULTS = [["상세페이지", "result_detail.png", "page"], ["인스타", "result_instagram.png", ""], ["카탈로그", "result_catalog.png", "more"]];

// 아래에 떠 있는 줄: 첫 화면에 딸린 페이지. 지금 페이지는 주소의 ?p= 에 둡니다 (새로 고침과 뒤로 가기가 되도록)
const HV_NAV = [["", "첫 화면"], ["steps", "이용 순서"], ["can", "주요 기능"], ["faq", "자주 묻는 질문"]];
const hvPage = () => { const p = new URLSearchParams(location.search).get("p"); return HV_NAV.some(([k]) => k === p) ? p : ""; };
const hvURL = (p) => { const u = new URL(location.href); if (p) u.searchParams.set("p", p); else u.searchParams.delete("p"); return u; };
let hvBack = 0; // 페이지로 들어가기 전에 보던 자리
function hvShow(top) {
  const home = document.querySelector(".home"), now = hvPage();
  home.dataset.page = now;
  home.querySelectorAll(".hv-nav button").forEach((b, i) => { const k = HV_NAV[i][0]; if (!k) b.hidden = !now; if (k && k === now) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  document.querySelector("#full").scrollTo({ top, behavior: "instant" });
}
function hvGo(p) {
  if (p === hvPage()) return;
  if (!hvPage()) hvBack = document.querySelector("#full").scrollTop;
  history.pushState(null, "", hvURL(p));
  hvShow(p ? 0 : hvBack);
}
// 다른 화면으로 가면 ?p= 를 지워, 다시 왔을 때 첫 화면부터 보이게 합니다. 뒤로 가면 보던 페이지가 나옵니다
// 주소는 studio.js routeSync가 ?w= 로 바꾸고, 뒤로 가기는 studio.js routeOpen이 받습니다
function homeLeave() { homeOff?.(); hvBack = 0; }

function homeWhyHTML() {
  return `<section class="hv-sec" id="h-why" aria-labelledby="hv-why-t"><div class="hv-why"><div><p class="hv-small">만든 이유</p><h2 id="hv-why-t">현장에서 들은 이야기</h2></div>
    <div class="hv-arrows"><button type="button" data-hv="voice:-1" aria-label="이전 이야기">←</button><button type="button" data-hv="voice:1" aria-label="다음 이야기">→</button></div></div>
    <ul class="hv-voices" tabindex="0" aria-label="현장 이야기">${HV_VOICES.map(([who, said, src]) => `<li><p>${who}</p><blockquote>“${said}”</blockquote><small>${src}</small></li>`).join("")}</ul></section>`;
}

// 주요 기능 세 가지에 쓰는 작은 그림: 안경원, 맞음 표시, 편지, 보내기
const HV_ART = {
  shop: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="var(--sky)" d="M8 20h32v21H8z"/><path fill="#111" d="M4 7h8v13a4 4 0 0 1-8 0zM20 7h8v13a4 4 0 0 1-8 0zM36 7h8v13a4 4 0 0 1-8 0z"/><path fill="var(--gold)" d="M12 7h8v13a4 4 0 0 1-8 0zM28 7h8v13a4 4 0 0 1-8 0z"/><path fill="#fff" d="M12 26h14v10H12z"/><path fill="#111" d="M30 26h7v15h-7z"/><g fill="none" stroke="#111" stroke-width="1.5"><circle cx="16" cy="31" r="2.4"/><circle cx="22" cy="31" r="2.4"/><path d="M18.4 31h1.2"/></g></svg>',
  ok: '<svg class="hv-ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="var(--gold)"/><path d="M7 12.4l3.4 3.4L17 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mail: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="10" width="40" height="29" rx="4" fill="#111"/><path d="M10 5h28v21l-14 9-14-9z" fill="var(--sky)"/><path d="M4 18l20 13 20-13v17a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="var(--gold)"/><g fill="none" stroke="#111" stroke-width="1.6"><circle cx="19" cy="14" r="3.6"/><circle cx="29" cy="14" r="3.6"/><path d="M22.6 14h2.8"/></g></svg>',
  send: '<svg class="hv-send" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5L21 3l-6 18-3.6-7.4z" fill="#fff"/><path d="M21 3l-9.6 10.6" stroke="#111" stroke-width="1.4"/></svg>',
};

function homeLowerHTML(start) {
  const head = (id, small, title, lead) => `<div class="hv-head">${small ? `<p class="hv-small">${small}</p>` : ""}<h2 id="${id}">${title}</h2>${lead ? `<p class="hv-lead">${lead}</p>` : ""}</div>`;
  const shot = (file, alt) => `<img src="assets/home_${file}.webp" alt="${alt}" loading="lazy">`;
  return `
  <section class="hv-nums" aria-labelledby="hv-nums-t"><h2 id="hv-nums-t">대구 안경, 숫자로 보면</h2>
    <div class="hv-band">${hvBand(HV_NUMS.map(([n, t, s]) => `<strong>${n}</strong>${t}<small>${s}</small>`))}</div></section>

  <section class="hv-sec hv-mist" id="h-make" aria-labelledby="h-feats">${head("h-feats", "", "무엇을 만들까요?")}${hsMakeHTML()}</section>

  <section class="hv-sec hv-mist" id="h-best" aria-labelledby="hv-best-t">${head("hv-best-t", "주요 기능", "판매처 찾기부터<br>상세페이지까지, 한 번에")}
    <div class="hv-three">
      <div class="hv-half"><div class="hv-vis hv-talk"><p class="me">10만 원대, 20~30대 안경이에요</p><p class="hv-pic">${HV_ART.shop}<span><small>잘 맞는 판매처</small>솔결안경</span>${HV_ART.ok}</p><p class="hv-pic hv-dim">${HV_ART.shop}<span>오름안경원</span></p></div><h3>맞는 판매처 추천</h3></div>
      <div class="hv-half"><div class="hv-vis hv-talk"><p class="me">다리가 잘 휘어서 안 부러져요</p><p><small>손님이 읽는 문장</small>다리 탄성이 좋아 편하게 휘어집니다</p></div><h3>말로 고치기</h3></div>
      <div class="hv-half"><div class="hv-vis hv-talk"><p class="hv-pic hv-mail">${HV_ART.mail}<span><small>솔결안경에 보낼 글</small>안녕하세요, 사장님.<br>무영 M-07을 소개합니다</span></p><p class="me hv-pic">승인하고 보내기${HV_ART.send}</p></div><h3>보낼 글까지 준비</h3></div>
    </div>
    <p class="hv-more"><button type="button" class="sub" data-hv="page:can">주요 기능 모두 보기</button></p></section>

  <section class="hs-duo" aria-label="브랜드와 안경원">
    <div class="hs-brand"><img src="assets/brand_temple.jpg" alt="" loading="lazy"><p class="hs-tag">BRAND</p><h2>브랜드 대표님이라면.</h2><p>더 많은 판매처와 연결되어<br>브랜드의 성장을 경험하세요.</p><button type="button" data-do="start">아이웨어 시작하기 ${HS_AR}</button></div>
    <div class="hs-shop"><picture><source media="(min-width: 1640px)" srcset="${HS_WALL[1]}"><img src="${HS_WALL[0]}" alt="" loading="lazy"></picture><p class="hs-tag">RETAILER</p><h2>안경원 사장님이라면.</h2><p>좋은 안경을 더 쉽게,<br>더 많은 브랜드와 연결하세요.</p><a href="${MALL_SITE}" target="_blank" rel="noopener">라인업 시작하기 ${HS_AR}</a></div></section>

  <section class="hv-story" id="h-steps" aria-labelledby="hv-steps-t"><div class="hv-stage">
    <div><p class="hv-small">이용 순서</p><h2 id="hv-steps-t">넣고, 만들고,<br>고르고, 보내면 끝</h2>
      ${HV_STEPS.map(([t, x], i) => `<button type="button" class="hv-step" data-hv="step:${i}" aria-pressed="${!i}"><b>${t}</b><span>${x}</span></button>`).join("")}
      <button type="button" class="hv-auto" data-hv="auto:"></button></div>
    <div class="hv-screen">${HV_STEPS.map(([, , s, alt], i) => `<img src="assets/home_${s}.webp" alt="${alt}"${i ? "" : ' class="on"'} loading="lazy">`).join("")}<i class="hv-prog"></i></div>
  </div></section>

  <section class="hv-sec hv-mist" id="h-can" aria-labelledby="hv-f1">
    ${head("hv-f1", "찾기와 만들기", "판매처 찾기부터<br>상세페이지까지, 한 번에", "어디에 팔지 정하고, 그곳에 맞는 소개 자료를 바로 만듭니다.")}
    <div class="hv-card"><div><h3>맞는 판매처 추천</h3><p>안경의 가격대와 손님 나이대를 보고 잘 맞는 판매처를 골라 드립니다.</p>${checkList(["왜 맞는지 이유를 함께", "맞지 않는 점도 그대로 표시", "여러 곳을 한 번에 선택"])}</div>
      <div class="hv-vis hv-shot">${shot("shop_cut", "추천 판매처 3곳과 맞는 이유")}</div></div>
    <div class="hv-card hv-flip"><div><h3>판매처에 맞춘 상세페이지</h3><p>같은 안경이라도 판매처마다 보여 줄 말은 다릅니다. 문구와 순서를 바꿉니다.</p>${checkList(["사진 한 장으로 여러 장면", "손님이 궁금한 것부터 먼저", "PC·휴대폰 화면 모두"])}</div>
      <div class="hv-vis hv-mid"><img src="assets/result_detail.png" alt="안경 상세페이지 예시" loading="lazy"></div></div>
    <div class="hv-card"><div><h3>착용샷 만들기</h3><p>안경 사진 한 장으로 모델 착용샷과 제품컷을 만듭니다.</p>${checkList(["AI로 만든 가상 모델", "나이대와 분위기에 맞는 모델 선택", "상세페이지에 바로 넣기"])}</div>
      <div class="hv-vis hv-faces">${[1, 2, 3, 4, 5, 6].map((n) => `<img src="assets/models/model_${n}.jpg" alt="" loading="lazy">`).join("")}</div></div>

    ${head("hv-f2", "고치기", "말 한마디로 고쳐집니다", "디자이너에게 다시 부탁할 필요 없이, 말한 부분만 바뀝니다.")}
    <div class="hv-card"><div><h3>평소 말투 그대로</h3><p>대표님 말씀을 손님 문장과 바이어 문장으로 바꿔 드립니다.</p>${checkList(["‘글씨 더 크게’처럼 말로", "고친 곳만 바뀌고 나머지는 그대로", "마음에 안 들면 이전으로"])}</div>
      <div class="hv-vis hv-talk"><p class="me">다리가 잘 휘어서 안 부러져요</p><p><small>손님이 읽는 문장</small>다리 탄성이 좋아 편하게 휘어집니다</p><p><small>바이어가 읽는 문장</small><span lang="en">Flexible temples that bend with ease</span></p></div></div>

    ${head("hv-f3", "보내기", "승인한 그대로 보냅니다", "대표님이 확인하기 전에는 아무것도 밖으로 나가지 않습니다.")}
    <div class="hv-two">
      <div class="hv-half"><div class="hv-vis hv-trio">${HV_RESULTS.map(([t, img, s]) => { const inner = `<img src="assets/${img}" alt="" loading="lazy"><span>${t}${s ? " 예시" : ""}</span>`; return s ? `<a href="?screen=${s}" target="_blank" rel="noopener">${inner}</a>` : `<div>${inner}</div>`; }).join("")}</div>
        <h3>판매처마다 맞는 모양으로</h3><p>같은 정보에서 상세페이지, 인스타 게시물, 카탈로그가 함께 나옵니다.</p></div>
      <div class="hv-half"><div class="hv-vis hv-plain">${shot("share_cut", "판매처에 보낼 글을 고치는 화면")}</div>
        <h3>보낼 글까지 준비</h3><p>판매처마다 보낼 글을 써 드립니다. 읽어 보고 고친 뒤 보내시면 됩니다.</p></div>
    </div>
  </section>

  <section class="hv-sec hv-mist" id="h-faq" aria-labelledby="hv-faq-t">${head("hv-faq-t", "", "자주 묻는 질문")}
    <div class="hv-faq">${HV_FAQ.map(([q, a], i) => `<details${i ? "" : " open"}><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></section>

  <section class="hv-end hs-end"><img src="assets/end_light.jpg" alt="" loading="lazy"><h2>좋은 안경이 더 많은 기회를 만나도록.<br><span><i class="hs-sig" role="img" aria-label="EyeOn"></i>과 새로운 비즈니스를 시작하세요.</span></h2><p class="acts">${start.replace("시작하기<", `지금 시작하기 ${HS_AR}<`)}</p></section>`;
}

// 첫 화면에서 움직이는 것: 저절로 넘어가는 이용 순서, 누르는 버튼. 다른 화면으로 가면 homeOff로 끕니다.
let homeOff = null;
const HV_WAIT = 2000; // 이용 순서가 저절로 넘어가기까지 기다리는 시간(ms)
function homeMotion() {
  homeOff?.();
  const home = document.querySelector(".home"), box = document.querySelector("#full");
  const steps = [...home.querySelectorAll(".hv-step")], shots = [...home.querySelectorAll(".hv-screen img")], prog = home.querySelector(".hv-prog");
  const voices = home.querySelector(".hv-voices");
  const how = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const autoBtn = home.querySelector(".hv-auto");
  let step = 0, auto = how === "smooth", seen = false, timer = 0; // 움직임 줄이기를 켠 사람에게는 저절로 넘기지 않습니다
  const show = (i) => {
    if (i !== step) shots.forEach((m, j) => m.classList.toggle("out", j === step)); // 보던 그림은 왼쪽으로 밀려 나갑니다
    step = i;
    steps.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    shots.forEach((m, j) => m.classList.toggle("on", i === j));
  };
  // 화면에 보이는 동안 계속 다음 순서로 넘깁니다. 마지막 다음은 처음. 스크롤은 건드리지 않습니다
  const play = () => {
    clearTimeout(timer);
    const width = (n) => { prog.style.width = `${n / steps.length * 100}%`; };
    autoBtn.textContent = auto ? "자동 넘김 멈추기" : "자동으로 넘기기";
    prog.style.transition = "none";
    width(auto ? step : step + 1);
    if (!auto || !seen) return;
    prog.getBoundingClientRect(); // 막대를 처음 자리에서 다시 채우기
    prog.style.transition = `width ${HV_WAIT}ms linear`;
    width(step + 1);
    timer = setTimeout(() => { show((step + 1) % steps.length); play(); }, HV_WAIT);
  };
  const eye = new IntersectionObserver(([e]) => { if (e.isIntersecting !== seen) { seen = e.isIntersecting; play(); } }, { root: box, threshold: 0.3 });
  const press = (e) => {
    const b = e.target.closest("[data-hv]");
    if (!b) return;
    const [key, v] = b.dataset.hv.split(":");
    if (key === "step") { show(Number(v)); return play(); } // 고른 순서부터 이어서 넘어갑니다
    if (key === "auto") { auto = !auto; return play(); }
    if (key === "page") return hvGo(v);
    if (key === "voice") return voices.scrollBy({ left: Number(v) * (voices.firstElementChild.offsetWidth + 20), behavior: how });
    if (key === "ask") return look("match"); // 추천 판매처 찾기: AI 안경원 매칭 화면 (판매처 찾기와 같은 길)
    if (key === "more") hv.more = !hv.more; else hv[key] = v;
    if (key === "price" || key === "age") return home.querySelectorAll(`[data-hv^="${key}:"]`).forEach((x) => x.setAttribute("aria-pressed", x === b));
    const out = home.querySelector(".hv-out");
    out.innerHTML = hvResultHTML();
    out.classList.toggle("hv-new", key === "ask");
    if (key === "shop") out.querySelector(`[data-hv="shop:${v}"]`).focus();
    if (key === "more") out.querySelector('[data-hv="more:1"]').focus();
  };
  show(0);
  play();
  eye.observe(home.querySelector(".hv-screen"));
  home.addEventListener("click", press);
  homeOff = () => { clearTimeout(timer); eye.disconnect(); homeOff = null; };
}

function homeHTML() {
  const start = `<button type="button" class="main" data-do="start">시작하기</button>`;
  const now = hvPage();
  return `<div class="home" data-page="${now}">
    <section class="intro hs"><img class="hero-photo" src="assets/hero_light.jpg" alt="빛이 비치는 검정 바탕 위의 금색 금속테 안경" fetchpriority="high">
      <div class="words"><h1><span>좋은 안경을<br>만드는 일에 집중하세요.</span><span class="big"><b>판매처</b>를 찾는 일은</span><span class="big sig"><i class="hs-sig" role="img" aria-label="EyeOn"></i><span class="tail">이 합니다.</span></span></h1><p>안경 브랜드와 판매처를 연결하는<br>가장 스마트한 비즈니스 플랫폼</p><p class="acts"><button type="button" class="main" data-look="match">판매처 찾기 <svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 7h18M13 1l6 6-6 6"/></svg></button></p></div>
      <div class="hs-link"><div><svg width="66" height="28" viewBox="0 0 66 28" aria-hidden="true"><circle cx="18" cy="15" r="11"/><circle cx="48" cy="15" r="11"/><path d="M29 13q4-4 8 0M7 12L1 9M59 12l6-3"/></svg><b>BRAND</b><small>다양한 안경 브랜드</small></div><u></u><em>EYEON</em><u></u><div><svg width="36" height="32" viewBox="0 0 36 32" aria-hidden="true"><path d="M7 2h22l5 10a4 4 0 0 1-8 1 4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8-1zM5 17v13h26V17M13 2l-3 11M23 2l3 11M18 2v11"/></svg><b>RETAILER</b><small>전국 판매처와 연결</small></div></div>
    </section>
    ${homeWhyHTML()}
    ${hvDemoHTML()}
    ${homeLowerHTML(start)}
    <footer><span>LLM Academy 2기 프로젝트 2, 5팀. 지금은 시험 중인 화면입니다. 제품 사진은 Unsplash의 무료 사진이고, 첫 화면 안경 사진과 결과물 예시 그림, 모델은 AI로 만든 예시 이미지이며 예시 업체는 지어낸 것입니다.</span></footer>
  </div>`;
}

/* 메뉴: 왼쪽은 menu.js, 위쪽은 지금 만드는 제품과 순서 */
// 만들기(제품마다). 보내기는 따로 send_flow.js
const STEPS = [["form", "파일 올리기"], ["info", "세부 정보"], ["page", "홍보물 확인·수정"]];
let goal = ""; // 상세페이지나 카탈로그를 눌렀지만 앞 단계가 남아 먼저 하는 중
function goMake(kind) {
  if (!started(S)) { const i = DB.items.findIndex(started); if (i >= 0) { DB.at = i; S = DB.items[i]; } }
  S.tab = kind; goal = canOpen("page") ? "" : kind;
  if (!goal) return act("page");
  go(confirmed() && hasMinimum() ? "type" : started(S) && S.step !== "form" ? "info" : "form");
}
function renderSide(screen) {
  const making = !["home", "list", "asks", "mall", "mallbrand", "brand", "goods", "pages", "cata", "wear", "match", "biz", "sent", "ready", "detail", "groups"].includes(screen), step = { buyer: "page", more: "page", share: "page" }[screen] || screen;
  $(".side nav").innerHTML = menuHTML(screen, ["work"]); // 카테고리에서는 내 작업실을 뺍니다 (내 작업실은 위쪽 줄에 있음)
  // 끝낸 단계(✓): 다음 단계로 넘어갈 조건을 채운 것
  const done = { form: confirmed() || hasMinimum(), info: confirmed(), type: !!S.kind, page: approved() };
  const items = DB.items.map((p, i) => [p, i]).filter(([p]) => started(p) || p === S), name = (p) => esc(p.a.name || "새 제품");
  const which = items.length > 1 ? `<select aria-label="제품 고르기">${items.map(([p, i]) => `<option value="${i}"${p === S ? " selected" : ""}>${name(p)}</option>`).join("")}</select>` : `<b>${name(S)}</b>`;
  $(".steps").hidden = !making || screen === "send"; // 보내기 화면은 단계를 화면 안 오른쪽에 세로로 둡니다
  if (screen !== "cata") catOnly = null;
  $(".steps").innerHTML = screen === "send" ? sfStepsHTML() : `<p class="crumb">${which}</p><ol class="top-steps">${STEPS.map(([k, t]) => `<li><button type="button" data-step="${k}"${k === step ? ' aria-current="step"' : ""}${done[k] && k !== step ? ' class="done"' : ""}${canOpen(k) ? "" : " disabled"}>${t}${done[k] && k !== step ? '<span class="sr"> (끝냄)</span>' : ""}</button></li>`).join("")}</ol>${goal ? `<p class="goal">${goal === "book" ? "카탈로그를" : "상세페이지를"} 만들려면 이 단계를 먼저 해 주세요.</p>` : ""}${screen === "page" && S.kind ? kvSwitchHTML() : ""}`;
  if (innerWidth <= 820) for (const x of document.querySelectorAll(".steps [aria-current], .side [aria-current]")) x.scrollIntoView({ block: "nearest", inline: "center" });
}

/* 내 작업실: 블록 네 개(내 제품, 만든 홍보물, 보낸 기록과 문의, 브랜드 정보). 블록을 누르면 그 내용만 크게 봅니다 (2026-12-15 시안 A). */
const WS = { tab: "", open: "" }; // tab: 만든 홍보물에서 연 탭(cata, pages, wear), open: 들어간 블록(goods, made, trade)
const wsHead = (t, n, btn) => `<div class="ws-head"><h2>${t}${n ? ` <small>${n}</small>` : ""}</h2>${btn || ""}</div>`;
const wsEmpty = (t, btn) => `<div class="ws-empty"><p>${t}</p>${btn}</div>`;
function wsNext(p, i) { // 제품마다 다음에 할 일 하나
  if (!confirmed(p)) return `<button type="button" class="main" data-item="${i}" data-to="${p.step === "form" ? "form" : "info"}">이어서 적기</button>`;
  if (!kvMade(p).length) return `<button type="button" class="main" data-item="${i}" data-to="type">상세페이지 만들기</button>`;
  const wait = kvMade(p).find((k) => !kvOk(p, k));
  if (wait) return `<button type="button" class="main" data-kv="${i}:${wait}">보고 승인하기</button>`;
  if (!onMallNow(p)) return `<button type="button" class="main" data-mt="mall" data-v="${i}">안경원 웹에 올리기</button>`;
  return `<button type="button" class="sub" data-mn="open" data-v="${i}">자세히 보기</button>`;
}
const wsSay = (p) => { const w = kvMade(p).filter((k) => !kvOk(p, k)).length; return !confirmed(p) ? "정보를 마저 적어 주세요" : !kvMade(p).length ? "상세페이지가 아직 없습니다" : w ? `상세페이지 ${w}장을 확인해 주세요` : sfEver(p) ? "판매처에 보냄" : "승인함, 아직 안 보냄"; };
// 목록용 미리보기 조각 (내 작업실 첫 화면·보낸 제작물에서 같이 씁니다). 모두 inert라 누르면 감싼 단추가 받습니다.
const thBook = () => { try { return `<div class="th-book" inert aria-hidden="true"><div class="cat-page look-${catNow().look}${catNow().web?.colors ? " tint" : ""}"${catWebStyle()}>${catPages()[0][2]}</div></div>`; } catch { return ""; } };
const thShot = (src) => `<img src="${src}" alt="" loading="lazy">`;
// 착용샷 모음: 사진함(DB.shots)과 제품마다 만든 AI 사진
const wsShots = (list) => [...(DB.shots || []).map((src) => ({ src, at: `data-look="wear"`, name: "" })), ...list.flatMap(([p, i]) => p.extra.filter((x) => x.ai).map((x) => ({ src: x.src, at: `data-mn="open" data-v="${i}"`, name: nameOf(p) })))];
function wsGoods(list) {
  const add = (c) => `<button type="button" class="${c}" data-do="new">제품 등록하기</button>`; // 목록이 있으면 선 단추로 낮춰, 짙은 단추는 줄마다 할 일 하나만
  const row = ([p, i]) => withProduct(p, () => `<li><div class="mn-pic">${productImage("", 480)}</div><div class="ws-gt"><button type="button" class="ws-name" data-mn="open" data-v="${i}">${esc(nameOf(p))}</button><small>${wsSay(p)}</small></div>${wsNext(p, i)}</li>`);
  return `<section class="ws-box ws-g" aria-labelledby="ws-goods">${wsHead('<span id="ws-goods">내 제품</span>', list.length ? `${list.length}개` : "", list.length ? add("sub") : "")}
    ${list.length ? `<ul class="ws-goods">${list.map(row).join("")}</ul>` : wsEmpty("안경 정면 사진 한 장이면 시작할 수 있습니다.", add("main"))}</section>`;
}
function wsMade(list) {
  const pages = pgAll(), cats = list.length ? catList() : [], cat = cats.length > 0;
  if (PG.kind && !pages.some((x) => x.k === PG.kind)) PG.kind = "";
  const shown = pages.filter((x) => !PG.kind || x.k === PG.kind).sort(PG_SORT[PG.sort][1]); // 판매처로 거르고 정렬 (단추는 page_list.js의 pgToolsHTML)
  const shots = wsShots(list);
  const tabs = [["cata", "카탈로그", cats.length], ["pages", "상세페이지", pages.length], ["wear", "착용샷", shots.length]];
  if (!WS.tab) WS.tab = pages.length ? "pages" : cat ? "cata" : shots.length ? "wear" : "pages";
  const mk = { cata: `<button type="button" class="main" data-catlist="go-home">${cat ? "카탈로그 목록" : "카탈로그 만들기"}</button>`, pages: `<button type="button" class="main" data-look="pages">상세페이지 만들기</button>`, wear: `<button type="button" class="main" data-look="wear">착용샷 만들기</button>` };
  const body = {
    cata: () => (cat ? `<ul class="ws-cata">${cats.map((x) => `<li><button type="button" class="ws-name" data-catlist="go" data-v="${esc(x.gid)}">${esc(catLabel(x))} 카탈로그</button><small>제품 ${x.n}개${x.saved ? ` · ${esc(dayText(x.saved))} 저장` : ""}</small><button type="button" class="sub" data-catlist="go" data-v="${esc(x.gid)}" aria-label="${esc(catLabel(x))} 카탈로그 보고 고치기">보고 고치기</button></li>`).join("")}</ul>`
      : wsEmpty(list.length ? "브랜드 소개와 제품을 한 권으로 묶은 책자입니다." : "제품을 먼저 등록하면 카탈로그를 만들 수 있습니다.", list.length ? mk.cata : `<button type="button" class="main" data-do="new">제품 등록하기</button>`)),
    pages: () => (pages.length ? pgToolsHTML(pages) + (PG.view === "detail" ? `<ul class="pg-rows ws-pages"><li class="pg-th" aria-hidden="true"><span></span><span>제품</span><span>판매처</span><span>만든 날</span><span>상태</span><span></span></li>${shown.map(pgRow).join("")}</ul>` : `<ul class="pg-${PG.view} ws-pages">${shown.map(pgCard).join("")}</ul>`) : wsEmpty("제품과 판매처를 고르면 판매처에 맞는 상세페이지를 만듭니다.", mk.pages)),
    wear: () => (shots.length ? `<ul class="ws-shots">${shots.map((x, n) => `<li><button type="button" ${x.at} aria-label="${x.name ? `${esc(x.name)} 착용샷 보기` : `사진함 ${n + 1}번 보기`}"><img src="${x.src}" alt="" loading="lazy"></button>${x.name ? `<small>${esc(x.name)}</small>` : "<small>사진함</small>"}</li>`).join("")}</ul>` : wsEmpty("안경 사진 한 장으로 모델이 쓴 사진을 만듭니다.", mk.wear)),
  };
  return `<section class="ws-box" aria-labelledby="ws-made">${wsHead('<span id="ws-made">만든 홍보물</span>', "", mk[WS.tab])}
    <div class="bf-chips mn-tabs" role="group" aria-label="홍보물 종류">${tabs.map(([k, t, n]) => `<button type="button" data-ws="${k}" aria-pressed="${WS.tab === k}">${t} ${n}</button>`).join("")}</div>${body[WS.tab]()}</section>`;
}
function wsSent() {
  const list = sentList(), btn = `<button type="button" class="main" data-sf="new">새로 보내기</button>`;
  return `<section class="ws-box" aria-labelledby="ws-sent">${wsHead('<span id="ws-sent">보낸 기록</span>', list.length ? `${list.length}건` : "", list.length ? btn : "")}
    ${list.length ? `<ul class="sf-last">${list.map(sentRow).join("")}</ul>` : wsEmpty("상세페이지를 승인한 뒤 안경원에 보내면 여기에 남습니다.", btn)}</section>`;
}
const WS_BLOCKS = [["goods", "내 제품", "goods"], ["made", "만든 홍보물", "pages"], ["trade", "보낸 기록과 문의", "asks"], ["brand", "브랜드 정보", "brand"]];
function wsSum(list) { // 블록마다 숫자 하나와 한 줄, 눈에 띄게 할지
  const pages = pgAll().length, cat = DB.cat && list.length ? 1 : 0, shots = (DB.shots || []).length + list.reduce((n, [p]) => n + p.extra.filter((x) => x.ai).length, 0);
  const wait = list.filter(([p]) => !confirmed(p) || kvMade(p).some((k) => !kvOk(p, k))).length, sent = sentList(), fresh = newAsks(), left = mustLeft("b").length;
  return {
    goods: [list.length, "개", list.length ? (wait ? `할 일이 있는 제품 ${wait}개` : "모두 정리됨") : "아직 없음"],
    made: [pages + cat + shots, "개", `상세페이지 ${pages} · 카탈로그 ${cat} · 착용샷 ${shots}`],
    trade: [sent.length, "건 보냄", fresh ? `새 문의 ${fresh}건 · 받은 문의 ${MK.asks.length}건` : `받은 문의 ${MK.asks.length}건`, fresh],
    brand: [0, "", left ? `필수 ${left}개가 비어 있음` : esc(DB.site.name || "브랜드 이름, 주 고객층, 소개 글"), left],
  };
}
function wsTile([k, t, ic], s) {
  const [n, unit, line, hot] = s[k], at = k === "brand" ? 'data-do="brand"' : k === "goods" ? 'data-look="goods"' : `data-wv="${k}"`;
  return `<li><button type="button" class="wv-tile${hot ? " hot" : ""}" ${at}><span class="wv-ic">${menuIcon(ic)}</span><b>${t}</b>${k === "brand" ? "" : `<strong>${n}<small>${unit}</small></strong>`}<span class="wv-line">${line}</span><span class="wv-go" aria-hidden="true">→</span></button></li>`;
}
let mkKind = "pages", mkPick = -1, mkQ = "", mkPg = 1; // 제작하기 화면: 종류, 고른 제품, 검색어, 쪽 번호
const MK_PER = 6; // 제작하기 화면: 종류, 고른 제품(DB.items 자리), 검색어
let talkTab = "sent"; // 안경원 소통 화면: sent(보낸 제작물) | asks(받은 문의)
function askBody() {
  if (typeof chatActive === "function" && chatActive()) return `<div class="ws-box">${asksHTML(true)}</div>`; // 대화방 화면 (chat.js)
  // 왼쪽: 대화 목록 (안경원별, EYEON 라인업). 오른쪽: 고른 곳의 문의
  const shops = [...new Map(MK.asks.filter((x) => (x.kind || "shop") === "shop").map((x) => [x.shop_id, x])).values()];
  const mallN = MK.asks.filter((x) => x.kind === "mall").length;
  const row = (on, attr, name, sub, n) => `<button type="button" class="ask-chat${on ? " on" : ""}" ${attr} aria-pressed="${on}"><span class="ask-cw"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span><em>${n}</em></button>`;
  const list = `<nav class="ask-chats" aria-label="문의 대화 목록">
    <div class="ask-grp">${row(askKind === "shop" && !askShopId, 'data-askshop=""', "전체", "", MK.asks.filter((x) => (x.kind || "shop") === "shop").length)}</div>
    <div class="ask-grp"><p class="ask-chats-h">안경원</p>
    ${shops.map((x) => row(askKind === "shop" && askShopId === x.shop_id, `data-askshop="${esc(x.shop_id)}"`, x.shops?.name || "안경원", "", MK.asks.filter((y) => (y.kind || "shop") === "shop" && y.shop_id === x.shop_id).length)).join("")}</div>
    <div class="ask-grp"><p class="ask-chats-h">EYEON 라인업</p>
    ${row(askKind === "mall", 'data-askkind="mall"', "EYEON 라인업 문의", "", mallN)}</div>
  </nav>`;
  return `<div class="ask-split">${list}<div class="ws-box">${asksHTML(true)}</div></div>`;
}
function talkPage() {
  const replies = MK.asks.filter((x) => x.replied_at).length, fresh = newAsks();
  const badge = (n, label) => (n ? ` <b class="ws-badge" aria-label="${label} ${n}건">${n}</b>` : "");
  const tab = (k, t, n, label) => `<button type="button" class="ws-tab${talkTab === k ? " on" : ""}" data-talk="${k}" aria-pressed="${talkTab === k}">${t}${badge(n, label)}</button>`;
  return `<div class="head"><h1>안경원 소통</h1></div><div class="ws-tabs" role="group" aria-label="안경원 소통 나눠 보기">${tab("sent", "보낸 제작물", replies, "답장")}${tab("asks", "받은 문의", fresh, "새 문의")}${tab("promo", "홍보 결과", 0, "")}${tab("sales", "판매 현황", 0, "")}</div>${talkBody()}`;
}
function talkBody() { return talkTab === "asks" ? askBody() : talkTab === "promo" && typeof promoHTML === "function" ? promoHTML() : talkTab === "sales" && typeof salesHTML === "function" ? salesHTML() : sentBody(); }
function sentGallery() { return `${wsHead("보낸 제작물")}${sentBody()}`; }
/* 보낸 제작물: 카드마다 미리보기, 누르면 어떻게 보냈는지 */
let sentOpen = ""; // 자세히 보는 기록 (sentKey)
const sentKey = (x) => `${x.shop}|${x.day}`;
const sentItem = (g) => DB.items.find((p) => p.id === g.id);
function sentPic(x) { // 보낸 상세페이지 첫 장. 제품이 없어졌으면 제품 사진, 그것도 없으면 이름만
  const p = x.goods.map(sentItem).find(Boolean), k = x.kind;
  if (p && k && kvHas(p, k)) return pgSheet({ p, k });
  if (p) return `<span class="mn-pic sg-prod">${withProduct(p, () => productImage("", 480))}</span>`;
  return `<span class="sg-none">${esc(x.goods[0]?.name || "제품")}</span>`;
}
function sentBody() {
  const list = sentList();
  if (!list.length) return wsEmpty("상세페이지를 승인한 뒤 안경원에 보내면 여기에 남습니다.", "");
  const open = sentOpen && list.find((x) => sentKey(x) === sentOpen);
  if (open) return sentDetail(open);
  sentOpen = "";
  return `<ul class="sg-grid">${list.map((x) => {
    const ids = x.goods.map((g) => g.id), n = MK.asks.filter((y) => y.replied_at && y.shop_id === x.shop && ids.includes(y.item_key)).length, names = x.goods.map((g) => esc(g.name)).join(", ");
    return `<li class="sg-card"><button type="button" class="sg-open" data-sent="${esc(sentKey(x))}" aria-label="${esc(x.name)}에 보낸 ${names} 내용 보기"><span class="sg-img">${n ? `<span class="sg-badge" aria-label="답장 ${n}개">${n}</span>` : ""}${sentPic(x)}</span><b>${names}</b><small>${esc(x.name)} · ${dayText(x.day)}</small></button></li>`;
  }).join("")}</ul>`;
}
// 이 기록에 남은 보낸 글: 보낼 때 저장한 글, 없으면 안경원 웹에 올라간 글
const sentMsg = (x) => x.msg || MK.sent.find((y) => y.shop_id === x.shop && y.message && x.goods.some((g) => g.id === y.item_key))?.message || "";
function sentDetail(x) {
  const ids = x.goods.map((g) => g.id), has = (l) => l.some((y) => y.shop_id === x.shop && ids.includes(y.item_key));
  const asked = has(MK.asks), seen = has(MK.sent.filter((y) => y.seen_at)), msg = sentMsg(x), when = new Date(x.day);
  const at = isNaN(when) ? "" : when.toLocaleString("ko-KR", { year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
  const how = x.send ? "안경원 웹의 '받은 제안'에 올렸습니다" : "직접 보내는 곳이라 글과 파일을 받아 보냈습니다";
  const row = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : "");
  const pages = x.goods.map((g) => { const p = sentItem(g); return p && x.kind && kvHas(p, x.kind) ? `<li><button type="button" class="th-card" data-kv="${DB.items.indexOf(p)}:${x.kind}" aria-label="${esc(g.name)} 상세페이지 보기"><span class="th-pic">${pgSheet({ p, k: x.kind })}</span><b>${esc(g.name)}</b><small>${kvName(x.kind)}용 상세페이지</small></button></li>` : `<li><span class="th-card"><span class="th-pic th-gone"><span>${esc(g.name)}</span></span><b>${esc(g.name)}</b><small>제품이 지워져 미리보기가 없습니다</small></span></li>`; });
  const cat = x.cat ?? /카탈로그/.test(x.files || "");
  const catLi = cat && DB.cat && goodsList().length ? `<li><button type="button" class="th-card" data-look="cata" aria-label="카탈로그 보기"><span class="th-pic">${thBook()}</span><b>카탈로그</b><small>${esc(DB.site.name || "우리 브랜드")} 카탈로그</small></button></li>` : "";
  const mail = x.mail?.html ? `<section class="sd-sec"><h3>보낸 메일</h3><p class="sd-subj"><span>제목</span>${esc(x.mail.subject || "")}</p>${x.to ? `<p class="sd-subj"><span>받는 사람</span>${esc(x.to)}</p>` : ""}<div class="sd-mail" inert>${sfClean(x.mail.html)}</div></section>` : "";
  return `<div class="sd"><button type="button" class="link sd-back" data-sent="">← 보낸 제작물</button>
    <div class="head"><h1>${esc(x.name)}에 보낸 제작물</h1><span class="state${asked ? " share" : ""}">${asked ? "문의 옴" : x.send ? (seen ? "제안을 봄" : "보냄") : "직접 보냄"}</span></div>
    <dl class="sd-facts">${row("보낸 때", at)}${row("보낸 방법", how)}${row("보낸 곳", `${esc(x.name)}${x.grp ? ` <small>보낼 당시 그룹: ${esc(x.grp)}</small>` : ""}`)}${row("보낸 것", esc(x.files || ""))}${row("제품", x.goods.map((g) => esc(g.name)).join(", "))}</dl>
    <section class="sd-sec"><h3>보낸 글</h3>${msg ? `<p class="sd-text">${esc(msg)}</p>` : `<p class="sd-none">이 기능이 생기기 전에 보낸 기록이라 보낸 글이 남아 있지 않습니다.</p>`}</section>
    ${mail}
    <section class="sd-sec"><h3>함께 보낸 파일</h3>${pages.length || catLi ? `<ul class="th-tiles sd-files">${pages.join("")}${catLi}</ul><p class="sd-none">미리보기는 지금 저장된 내용입니다. 보낸 뒤 고쳤다면 보낸 것과 다를 수 있습니다.</p>` : `<p class="sd-none">${x.send ? "상세페이지 링크가 글에 담겨 갔습니다." : "남은 파일이 없습니다."}</p>`}</section>
    ${asked ? `<p class="acts"><button type="button" class="main" data-wv="asks">받은 문의 보기</button></p>` : ""}</div>`;
}
function makePage(list) {
  const kinds = [["cata", "카탈로그"], ["pages", "상세페이지"], ["wear", "착용샷"]];
  const q = mkQ.trim(), all = list.filter(([p]) => !q || nameOf(p).includes(q));
  const pages = Math.max(1, Math.ceil(all.length / MK_PER)); if (mkPg > pages) mkPg = pages;
  const shown = all.slice((mkPg - 1) * MK_PER, mkPg * MK_PER);
  const go = mkPick >= 0 || mkKind === "cata";
  return `<section class="mk-page" aria-labelledby="mk-h"><h2 id="mk-h" class="mk-title">제작하기</h2>
    <div class="mk-kinds" role="group" aria-label="무엇을 만들까요">${kinds.map(([k, t]) => `<button type="button" class="mk-kind${mkKind === k ? " on" : ""}" data-mkkind="${k}" aria-pressed="${mkKind === k}">${t}</button>`).join("")}</div>
    ${mkKind === "cata" ? "" : `<div class="mk-search"><input type="search" value="${esc(mkQ)}" placeholder="제품 이름으로 찾기" aria-label="제품 이름 검색" data-mkq><button type="button" class="mk-sbtn" aria-label="검색" data-mkq-go><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button></div>
    <ul class="mk-list">${shown.map(([p, i]) => `<li><button type="button" class="mk-item${mkPick === i ? " on" : ""}" data-mkpick="${i}" aria-pressed="${mkPick === i}"><span class="mk-th">${productImage("")}</span><b>${esc(nameOf(p))}</b></button></li>`).join("") || `<li class="mk-none">찾는 제품이 없습니다</li>`}</ul>${pages > 1 ? `<nav class="mk-pg" aria-label="제품 쪽 나누기">${Array.from({ length: pages }, (_, i) => `<button type="button" data-mkpg="${i + 1}"${mkPg === i + 1 ? ` aria-current="page"` : ""}>${i + 1}</button>`).join("")}</nav>` : ""}`}
    <div class="mk-go"><button type="button" class="main" data-mkgo${go ? "" : " disabled"}>제작하기</button></div>
  </section>`;
}
// 시안(목 로그인)에서 마지막으로 로그인한 이메일. 새로 고치면 메모리 값은 없어지므로 저장된 값을 씁니다.
function savedMail() { try { return localStorage.getItem("eyeon-mock-email") || ""; } catch { return ""; } }
function hello() { // 로그인한 아이디(이메일 앞부분)로 인사합니다. 시안에서는 마지막으로 로그인한 값을 씁니다.
  const saved = savedMail();
  const id = USER?.user_metadata?.name || USER?.email?.split("@")[0] || (mockEmail || saved).split("@")[0] || "";
  return id ? `${esc(id)} 님, ` : "";
}
// 전화번호: 숫자만 받고 000-0000-0000 형식으로 합니다 (입력 중에도, 저장되거나 보일 때도 같은 형식)
const fmtPhone = (s) => { const d = String(s ?? "").replace(/\D/g, "").slice(0, 11); return d.length > 7 ? `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}` : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d; };
document.addEventListener("input", (e) => {
  const t = e.target;
  if (!(t.matches?.('input[name="phone"]') || t.matches?.('input[type="tel"]'))) return;
  const f = fmtPhone(t.value);
  if (t.value !== f) t.value = f;
});
// 첫 화면의 제작물 칸: 카탈로그, 최근 상세페이지, 착용샷을 실제 미리보기로. 모자라면 빈 칸이 아니라 "만들러 가기" 칸으로 채웁니다.
function wsMadeTiles(list) {
  const pages = pgAll().sort(PG_SORT.new[1]), cats = list.length ? catList() : [], cat = cats.length > 0, shots = wsShots(list), site = esc(DB.site.name || "우리 브랜드");
  const card = (pic, name, line, at, label) => `<li><button type="button" class="th-card" ${at} aria-label="${label}"><span class="th-pic">${pic}</span><b>${name}</b><small>${line}</small></button></li>`;
  const page = (x) => card(pgSheet(x), esc(x.name), `상세페이지 · ${x.shop} · ${pgState(x)}${x.day ? ` · ${dayText(x.day)}` : ""}`, `data-kv="${x.id}"`, `${esc(x.name)} 상세페이지 ${x.ok ? "보기" : "확인하고 승인하기"}`);
  const book = (x) => card(catWith(x.gid, thBook), `${site} 카탈로그`, `카탈로그 · ${esc(catLabel(x))} · 제품 ${x.n}개${x.saved ? ` · ${dayText(x.saved)} 저장` : ""}`, `data-catlist="go" data-v="${esc(x.gid)}"`, `${esc(catLabel(x))} 카탈로그 보고 고치기`);
  const shot = (x, n) => card(thShot(x.src), esc(x.name || "사진함"), `착용샷${shots.length > 1 ? ` ${n + 1}` : ""}`, x.at, `${x.name ? esc(x.name) : "사진함"} 착용샷 보기`);
  const have = [cat && book(cats[0]), pages[0] && page(pages[0]), shots[0] && shot(shots[0], 0), ...pages.slice(1).map(page), ...shots.slice(1).map(shot)].filter(Boolean).slice(0, 4);
  const miss = [!cat && ["카탈로그", list.length ? "카탈로그 만들기" : "제품을 먼저 등록하세요"], !pages.length && ["상세페이지", "상세페이지 만들기"], !shots.length && ["착용샷", "착용샷 만들기"]].filter(Boolean);
  while (have.length < 4) { const [t, go] = miss.shift() || ["제작물", "제작하러 가기"]; have.push(`<li><button type="button" class="th-card th-none" data-wv="make"><span class="th-pic"><span class="th-plus" aria-hidden="true">+</span></span><b>${t} 아직 없음</b><small>${go}</small></button></li>`); }
  return `<ul class="th-tiles">${have.join("")}</ul>`;
}
function listHTML() {
  const list = goodsList();
  if (WS.open) {
    const area = { goods: () => wsGoods(list), made: () => wsMade(list), asks: () => { talkTab = "asks"; return talkPage(); }, sent: () => { talkTab = "sent"; return talkPage(); }, talk: talkPage, make: () => makePage(list), trade: () => { talkTab = "asks"; return talkPage(); } }[WS.open];
    if (area) return `<div class="wide ws ws-in">${area()}</div>`;
    WS.open = "";
  }
  const s = wsSum(list), left = mustLeft("b").length;
  const brandRows = [["회사명", bGet("site")], ["담당자", bGet("person")], ["연락처", bGet("phone")], ["주 고객층", (DB.brand.target || []).map((v) => TARGETS.find((t) => t[0] === v)?.[1] || v).join(", ")]];
  const prod = ([p, i]) => withProduct(p, () => `<li><button type="button" class="th-card th-prod" data-mn="open" data-v="${i}" aria-label="${esc(nameOf(p))} 자세히 보기"><span class="th-pic">${productImage("", 480)}</span><b>${esc(nameOf(p))}</b><small>${wsSay(p)}</small></button></li>`);
  return `<div class="wide ws-home">
    <div class="ws-top"><h1>${hello()}안녕하세요</h1><div class="ws-quick">
      <button type="button" class="ws-qb" data-sf="new">보내기</button>
    </div></div>
    <ul class="wv-tiles wv-sum">${WS_BLOCKS.map((b) => wsTile(b, s)).join("")}</ul>
    <section class="ws-card ws-made">
      <div class="ws-head"><h2>제작물</h2><div class="ws-acts"><button type="button" class="ws-btn on" data-wv="make">제작하러 가기</button></div></div>
      ${wsMadeTiles(list)}
      <div class="ws-foot"><button type="button" class="ws-open" data-wv="made">제작물 전체</button></div>
    </section>
    <div class="ws-two">
      <section class="ws-card">
        <div class="ws-brand-top"><h2>브랜드 정보 ${left ? `<span class="ws-tag">입력 필요</span>` : ""}</h2><button type="button" class="ws-open" data-do="brand">열기</button></div>
        <dl class="ws-form">${brandRows.map(([k, v]) => `<dt>${k}</dt><dd>${v ? esc(v) : "—"}</dd>`).join("")}</dl>
      </section>
      <section class="ws-card">
        <div class="ws-brand-top"><h2>내 제품 <small class="ws-cnt">${list.length}건</small></h2><button type="button" class="ws-open" data-look="goods">열기</button></div>
        ${list.length ? `<ul class="th-prods">${list.slice(0, 6).map(prod).join("")}</ul>` : `<p class="ws-line">아직 제품이 없습니다</p>`}
      </section>
    </div>
  </div>`;
}
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-ws]"); if (!b) return; WS.tab = b.dataset.ws; render(); document.querySelector(`[data-ws="${WS.tab}"]`)?.focus(); });
document.addEventListener("click", (e) => { // 블록에 들어가고 나오기
  const b = e.target.closest?.("[data-wv]");
  if (!b) return;
  WS.open = b.dataset.wv; if (b.dataset.tab) WS.tab = b.dataset.tab;
  if (view === "list") { render(); $("#full").scrollTop = 0; }
});
document.addEventListener("click", (e) => { if (e.target.closest?.('[data-mg], #mine')) { sentOpen = ""; if (e.target.closest?.('[data-mg="list"], #mine')) WS.open = ""; } }, true);
document.addEventListener("click", (e) => { // 보낸 제작물을 열고 닫기 (보낸 기록 화면에서 눌러도 여기로 옵니다)
  const b = e.target.closest?.("[data-sent]");
  if (!b) return;
  sentOpen = b.dataset.sent; talkTab = "sent"; WS.open = "sent";
  if (view === "list") { render(); $("#full").scrollTop = 0; } else look("list");
});
document.addEventListener("click", (e) => {
  const tk = e.target.closest?.("[data-talk]");
  if (tk) { talkTab = tk.dataset.talk; sentOpen = ""; render(); return; }
  const k = e.target.closest?.("[data-askkind]");
  if (k) { askKind = k.dataset.askkind; askShopId = ""; askOpen = ""; render(); return; }
  const sh = e.target.closest?.("[data-askshop]");
  if (sh) { askKind = "shop"; askShopId = sh.dataset.askshop; askOpen = ""; render(); return; }
  const mk = e.target.closest?.("[data-mkkind]");
  if (mk) { mkKind = mk.dataset.mkkind; render(); return; }
  const pk = e.target.closest?.("[data-mkpick]");
  if (pk) { mkPick = Number(pk.dataset.mkpick); render(); return; }
  if (e.target.closest?.("[data-mkq-go]")) { mkQ = document.querySelector("[data-mkq]")?.value || ""; mkPg = 1; render(); return; }
  const pg = e.target.closest?.("[data-mkpg]");
  if (pg) { mkPg = Number(pg.dataset.mkpg); render(); return; }
  if (e.target.closest?.("[data-mkgo]") && !e.target.closest("[disabled]")) {
    if (mkKind !== "cata") { DB.at = mkPick; S = DB.items[mkPick]; }
    look(mkKind);
  }
});
document.addEventListener("input", (e) => { if (e.target.matches?.("[data-mkq]")) { mkQ = e.target.value; mkPg = 1; } }); // 메뉴의 내 작업실은 늘 블록부터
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
  ["price", "합리적인 가격", "Fair prices", /가격|저렴|합리/],
  ["few", "적게 만들어 특별함", "Made in small batches", /적게|한정|소량/],
];
const TARGETS = [["young", "20~30대", "For people in their 20s and 30s"], ["middle", "40~50대", "For people in their 40s and 50s"], ["senior", "60대 이상", "For people 60 and over"], ["kids", "어린이·학생", "For kids and students"]];
const BQ = () => [
  ["site", { ask: "브랜드 이름을 알려 주세요.", hint: "한글, 영어 모두 됩니다. 제품 이름 앞에 붙고, 상세페이지와 카탈로그에 들어갑니다.", chips: [["무영", "예시 이름 쓰기"]], parse: (t) => t.trim().slice(0, 30) || null, retry: "브랜드 이름을 적어 주세요. 예: 무영, 무영안경", place: "예: 무영, 무영안경", show: (v) => v }],
  ["person", { ask: "담당자 이름을 알려 주세요.", hint: "안경원이 연락할 때 보는 이름입니다. 상세페이지에는 들어가지 않습니다.", chips: [], parse: (t) => t.trim().slice(0, 60) || null, retry: "담당자 이름을 적어 주세요.", place: "예: 홍길동", show: (v) => v }],
  ["phone", { ask: "연락받을 전화번호를 알려 주세요.", hint: "안경원 문의를 받을 번호입니다. 상세페이지에는 들어가지 않습니다.", chips: [], parse: (t) => (t.replace(/\D/g, "").length >= 8 ? fmtPhone(t) : null), retry: "연락처를 확인해 주세요. 예: 010-1234-5678", place: "010-0000-0000", show: (v) => fmtPhone(v) }],
  ["motto", { ask: "우리 브랜드를 한 문장으로 말하면요?", hint: "브랜드 소개 맨 위에 크게 들어갑니다.", chips: MOTTOS, parse: (t) => t.trim().slice(0, 60) || null, retry: "한 문장으로 적어 주세요.", place: "예: 가볍고 편한 매일의 안경", show: (v) => (MOTTOS.find((x) => x[0] === v) || [, v])[1] }],
  ["target", { ask: "주로 어떤 손님이 사나요? (고객층)", hint: "판매처를 추천할 때 씁니다. 여러 개 골라도 됩니다.", chips: TARGETS, multi: true, parse: (t) => { const v = TARGETS.filter((x) => t.includes(x[1].slice(0, 2))).map((x) => x[0]); return v.length ? v : null; }, retry: "20~30대, 40~50대, 60대 이상, 어린이·학생 중에서 골라 주세요.", show: (v) => v.map((k) => label(TARGETS, k)).join(", ") }],
  ["story", { ...Q.story, ask: "브랜드를 짧게 소개해 주세요.", hint: "시작한 이야기나 자랑할 점을 편하게 적어 주세요.", place: "예: 쓰고 싶은 안경이 없어서 직접 만들었어요", show: (v) => (STORIES.find((x) => x[0] === v) || [, v])[1] }],
  ["strengths", { ask: "다른 브랜드와 다른 우리만의 강점을 골라 주세요.", hint: "적은 브랜드·제품 정보로 추천한 것을 먼저 보여 드립니다. 여러 개 골라도 되고, 판매처를 추천할 때도 씁니다.", chips: STRENGTHS, multi: true, parse: (t) => { const v = STRENGTHS.filter((x) => x[3].test(t)).map((x) => x[0]); return v.length ? v : null; }, retry: "디자인, 착용감, 소재, 가격, 한정 생산 중에서 골라 주세요.", place: "예: 디자인이랑 착용감이요", show: (v) => v.map((k) => STRENGTHS.find((x) => x[0] === k)[1]).join(", ") }],
  ["quote", { ask: "손님에게 꼭 하고 싶은 말이 있나요?", hint: "대표님 한마디로 소개 아래에 들어갑니다. 예: 안경은 얼굴의 일부라고 생각합니다.", chips: [], parse: (t) => t.trim().slice(0, 120) || null, retry: "한두 문장으로 적어 주세요.", place: "하고 싶은 말을 편하게 적어 주세요", show: (v) => (v === "skip" ? "나중에 쓸게요" : v) }],
  ["year", { ...Q.year, ask: "브랜드는 몇 년에 시작했나요?", retry: "시작한 해를 숫자로 알려 주세요. 예: 2005" }],
  ["email", Q.email],
  // 연락처: 가입 때 받던 담당자·연락처·지역. 상세페이지·제품에는 들어가지 않고 DB members 표에만 저장합니다 (DB.brand가 아니라 DB.contact)
  ["area", { ask: "브랜드는 어느 지역에 있나요?", hint: "판매처를 추천할 때 씁니다.", chips: [], parse: (t) => t.trim().slice(0, 60) || null, retry: "지역을 적어 주세요. 예: 대구 북구", place: "예: 대구 북구", show: (v) => v }],
  // 브랜드 상세 소개 (brand_profile.js). 판매처에 보내는 상세페이지·카탈로그의 브랜드 소개에 그대로 들어갑니다
  ...BPROF.map(([k, name, , hint, place]) => [k, { cap: name.startsWith("브랜드") ? name : "브랜드 " + name, ask: name + "를 적어 주세요.", hint, chips: [], parse: (t) => t.trim().slice(0, BPROF_MAX) || null, retry: "글을 적어 주세요.", place: "예: " + place.split("\n")[0], show: (v) => v }]),
];
const CONTACT = ["person", "phone", "area"];
const BPROF_KEYS = BPROF.map(([k]) => k); // 여러 줄로 적는 브랜드 상세 칸
// 한 화면 카드형: 질문을 모두 보여 주고, 순서 없이 채우면 바로 저장합니다.
let bErr = {}, bSaved = false, bMore = false;
const BMAIN = ["site", "person", "phone", "motto", "target", "story", "strengths"]; // 브랜드명, 담당자, 연락처, 가치, 고객층, 소개 글, 강점. 나머지는 '더 적기'에 접어 둡니다.
const bGet = (k) => { const v = k === "site" ? DB.site.name : CONTACT.includes(k) ? DB.contact?.[k] : DB.brand[k]; return Array.isArray(v) ? (v.length ? v : "") : v || ""; };
function setBrandField(k, raw) {
  const q = BQ().find(([x]) => x === k)[1];
  const hit = typeof raw === "string" && q.chips.find((c) => c[1] === raw.trim()); // 보기와 같은 글이면 그 보기로 (영문 문장을 씀)
  if (hit) raw = hit[0];
  const empty = Array.isArray(raw) ? !raw.length : !String(raw).trim();
  const v = empty ? null : Array.isArray(raw) || q.chips.some(([c]) => c === raw) ? raw : q.parse(String(raw).trim());
  if (!empty && !v) { bErr[k] = q.retry || "다시 적어 주세요."; return look("brand"); }
  delete bErr[k];
  if (CONTACT.includes(k)) { DB.contact = { ...DB.contact, [k]: v || "" }; bSaved = true; save(); memSoon(); return look("brand"); } // 제품에 섞이지 않게 따로 둠
  if (k === "site") { DB.site.name = v || ""; delete DB.site.auto; memSoon(); }
  else if (!v) { delete DB.brand[k]; if (BRAND.includes(k)) DB.items.forEach((p) => delete p.a[k]); }
  else if (BRAND.includes(k)) setBrand(k, v); else DB.brand[k] = v;
  bSaved = true; save(); look("brand"); liveSoon();
}
// 질문 칸. 화면은 inputs.js의 brandHTML()이 그립니다.
function brandFormHTML() {
  const optional = []; // 더 적기 칸은 이미 선택 사항이라 따로 "선택" 표시를 달지 않습니다
  const card = ([k, q]) => {
    const val = bGet(k), picked = Array.isArray(val) ? val : [];
    const known = q.chips.some(([c]) => c === val), own = val && !known && !Array.isArray(val) ? val : "";
    const chips = ["site", "year", "email", "quote", "story", ...BPROF_KEYS, ...CONTACT].includes(k) ? ""
      : k === "strengths" ? recChipsHTML(k, q.chips, strengthRec(), picked, "data-btog")
      : `<div class="bf-chips" role="group" aria-label="${esc(q.cap || q.ask)}">${q.chips.map(([v, t]) => q.multi
        ? `<button type="button" data-btog="${k}" data-v="${esc(v)}" aria-pressed="${picked.includes(v)}">${esc(t)}</button>`
        : `<button type="button" data-bset="${k}" data-v="${esc(v)}" aria-pressed="${val === v}">${esc(t)}</button>`).join("")}</div>`;
    const input = q.multi ? ""
      : k === "quote" || k === "story" || BPROF_KEYS.includes(k) ? `<textarea name="${k}" rows="${k === "story" ? 4 : BPROF_KEYS.includes(k) ? BPROF.find((x) => x[0] === k)[5] : 2}" maxlength="${k === "story" ? 300 : BPROF_KEYS.includes(k) ? BPROF_MAX : 120}" placeholder="${esc(q.place)}">${val && val !== "skip" ? esc(k === "story" && known ? label(STORIES, val) : val) : ""}</textarea>`
      : `<input name="${k}" type="${k === "email" ? "email" : k === "phone" ? "tel" : "text"}"${k === "year" ? ' inputmode="numeric"' : k === "phone" ? ' inputmode="tel"' : ""}${k === "email" || k === "site" ? ' spellcheck="false"' : ""} autocomplete="${{ email: "email", person: "name", phone: "tel", area: "address-level2" }[k] || "off"}" value="${esc(k === "motto" ? own : k === "story" && known ? label(STORIES, val) : val)}" placeholder="${esc(chips ? "직접 쓰기" : q.place)}">`;
    const done = val && val !== "skip";
    return `<div class="bf${done ? " done" : ""}" id="bf-${k}"><div class="bf-top"><label for="bfi-${k}">${esc(q.ask)}${mustTag("b-" + k)}</label>${optional.includes(k) ? `<span class="bf-opt">선택</span>` : done ? `<span class="bf-ok" aria-label="채움">✓</span>` : ""}</div>
      ${q.hint ? `<p class="bf-hint">${esc(q.hint)}</p>` : ""}${chips}${input.replace("<input ", `<input id="bfi-${k}" `).replace("<textarea ", `<textarea id="bfi-${k}" `)}${k === "strengths" ? ownHTML("b") : ""}
      ${bErr[k] ? `<p class="bf-err" role="alert">${esc(bErr[k])}</p>` : ""}</div>`;
  };
  return `<form id="bcards" class="bcards" novalidate aria-label="브랜드 정보">${BQ().filter(([k]) => BMAIN.includes(k)).map(card).join("")}
        <details class="bmore" id="bmore"${bMore ? " open" : ""}><summary>더 적기 (선택)</summary><p class="bf-hint">대표님 한마디, 시작한 해, 연락받을 이메일, 지역, 그리고 연혁·공장·품질 같은 브랜드 상세 소개. 상세 소개는 파일을 올리면 AI가 찾아 줍니다. 비워 두어도 됩니다.</p>${BQ().filter(([k]) => !BMAIN.includes(k)).map(card).join("")}</details></form>`;
}

/* 5. 제품 정보: 사진은 "파일 올리기"에서, 나머지 질문은 "세부 정보"에서 받습니다 (화면은 inputs.js) */
const FORM = [
  ["기본", ["name", "type", "price", "origin"]],
  ["모양과 크기", ["shape", "rim", "size", "colors"]],
  ["소재와 무게", ["material", "weight", "lenses"]],
  ["공급 조건", ["moq", "lead", "sample"]],
  ["강점", ["pride"]],
];
const TYPED = ["name", "size", "material", "weight", "moq", "lead"]; // 보기 말고 직접 쓸 칸이 있는 것
let fErr = {};
function setField(k, raw) {
  const q = Q[k], empty = Array.isArray(raw) ? !raw.length : !String(raw).trim();
  const v = empty ? null : Array.isArray(raw) || (k !== "name" && q.chips.some(([c]) => c === raw)) ? raw : q.parse(String(raw).trim());
  if (!empty && !v) { fErr[k] = q.retry || "다시 적어 주세요."; return render(); }
  delete fErr[k];
  if (!v) delete S.a[k]; else S.a[k] = v;
  if (k === "photo") { S.photo = null; S.extra = []; }
  if (k === "weight") delete S.a.lenses;
  render(); liveSoon();
}
// 올린 사진마다 종류를 고릅니다. 첫 사진은 정면입니다.
function shotsHTML() {
  if (!S.photo) return "";
  const one = (src, name, body) => `<li><img src="${src}" alt="${name}"><div><b>${name}</b>${body}</div></li>`;
  return `<ul class="shots">${one(S.photo, "정면 사진", "")}${S.extra.map((x, i) => one(x.src, `추가 사진 ${i + 1}`, `<div class="bf-chips" role="group" aria-label="추가 사진 ${i + 1} 종류">${PHOTO_KINDS.map(([v, t]) => `<button type="button" data-xkind="${i}:${v}" aria-pressed="${x.kind === v}">${t}</button>`).join("")}</div>${x.kind ? "" : `<p class="bf-err">사진 종류를 골라 주세요.</p>`}<button type="button" class="link" data-drop="${i}" aria-label="추가 사진 ${i + 1} 빼기">빼기</button>`)).join("")}</ul>
    ${S.extra.length < MAX_EXTRA ? `<button type="button" class="sub" data-more="1">사진 더 올리기 (${S.extra.length}/${MAX_EXTRA})</button>` : ""}`;
}
function productFormHTML() {
  const card = (k) => {
    if (!needed(k)) return "";
    const q = Q[k], picked = Array.isArray(S.a[k]) ? S.a[k] : [];
    // 이름 칸: 브랜드 이름은 칸 밖에 고정 글씨로 두고, 칸 안에는 모델 이름만 보여 줍니다.
    const brand = k === "name" ? (DB.site.name || "").trim() : "";
    const val = brand && typeof S.a[k] === "string" && S.a[k].toLowerCase().startsWith(brand.toLowerCase() + " ") ? S.a[k].slice(brand.length + 1) : S.a[k];
    const chips = k === "pride" ? recChipsHTML(k, q.chips, prideRec(), picked, "data-ftog") : q.chips.length ? `<div class="bf-chips" role="group" aria-label="${esc(q.cap)}">${q.chips.map(([v, t]) => q.multi
        ? `<button type="button" data-ftog="${k}" data-v="${esc(v)}" aria-pressed="${picked.includes(v)}">${esc(t)}</button>`
        : `<button type="button" data-fset="${k}" data-v="${esc(v)}" aria-pressed="${val === v}">${esc(t)}</button>`).join("")}</div>` : "";
    const chipVal = q.chips.some(([c]) => c === val);
    let input = TYPED.includes(k) ? `<input id="pf-${k}" name="${k}" type="text" autocomplete="off"${["weight", "moq", "lead"].includes(k) ? ' inputmode="numeric"' : ""} value="${val !== undefined && !chipVal ? esc(val) : ""}" placeholder="${esc(chips ? "직접 쓰기" : q.place)}">` : "";
    if (k === "name") input = brand
      ? `<div class="pf-brand"><span translate="no">${esc(brand)}</span>${input}</div><p class="bf-hint">앞의 브랜드 이름은 브랜드 정보에서 가져옵니다. <button type="button" class="link" data-look="brand">브랜드 정보에서 바꾸기</button></p>`
      : input + `<p class="bf-hint">브랜드 정보에 브랜드 이름을 적으면 앞에 자동으로 붙습니다.</p>`;
    const hint = k === "name" ? "" : fromEye(k) ? "AI가 사진을 보고 고른 값입니다. 다르면 바꿔 주세요." : q.hint;
    const done = val !== undefined;
    return `<div class="bf${done ? " done" : ""}"><div class="bf-top"><label${input ? ` for="pf-${k}"` : ""}>${esc(q.ask)}${mustTag(k)}</label>${done ? `<span class="bf-ok" aria-label="채움">✓</span>` : ""}</div>
      ${hint ? `<p class="bf-hint">${esc(hint)}</p>` : ""}${chips}${input}${k === "pride" ? ownHTML("p") : ""}${fErr[k] ? `<p class="bf-err" role="alert">${esc(fErr[k])}</p>` : ""}</div>`;
  };
  return `<form id="pform" class="bcards" novalidate aria-label="제품 정보">${FORM.map(([t, ks]) => `<h2 class="pf-group">${t}</h2>${ks.map(card).join("")}`).join("")}</form>`;
}

/* 6. 요약 카드: 근거가 있는 강점 모두, 그 강점에 맞춰 꼭 넣을 내용, 맞는 고객, 빠진 것. 강점·고객은 AI(ai.js의 S.sum), 빠진 것은 답하지 않은 질문입니다. */
function sumCardHTML() {
  const x = S.sum, old = x && x.key !== factsKey(), facts = aiFacts(), left = ORDER.filter(isOpen);
  const ev = (n) => `<li><span>${esc(n)}</span>${facts[n] ? `<b>${esc(facts[n])}</b>` : ""}</li>`;
  let strong;
  if (AI.busy.summary) strong = busyHTML("AI가 강점을 정리하고 있습니다.");
  else if (x && x.strengths.length) strong = `<ol class="sc-str">${x.strengths.map((s) => `<li><h3>${esc(s.name)}</h3><p class="sc-ev">근거</p><ul>${s.evidence.map(ev).join("")}</ul></li>`).join("")}</ol>`;
  else strong = `<div class="sc-none"><b>${x ? "근거가 있는 강점을 아직 찾지 못했습니다" : "아직 정리한 강점이 없습니다"}</b><p>${x ? "정보를 더 적으면 다시 찾아 드립니다." : "AI가 적은 내용에서 판매처에 내세울 강점과 그 근거를 모두 찾아 여기에 보여 드립니다."}</p><ol class="sc-str sc-ghost" aria-hidden="true"><li></li><li></li><li></li></ol></div>`;
  const redo = AI.text && !AI.busy.summary ? `<button type="button" class="sub" data-ai="summary">${x ? "다시 정리" : "강점 정리하기"}</button>` : "";
  return `<section class="sc" aria-labelledby="sc-t"><div class="sc-top"><h2 id="sc-t">요약 카드</h2>${redo}</div>${errHTML("summary")}${old ? `<p class="bf-hint">정보가 바뀌었습니다. 다시 정리해 주세요.</p>` : ""}
    ${x?.conflicts?.length ? `<p class="sc-warn" role="alert"><b>서로 안 맞는 정보</b>${x.conflicts.map(esc).join(" / ")}</p>` : ""}
    <div class="sc-grid"><div class="sc-box sc-main"><h3 class="sc-cap">강점${x?.strengths?.length ? ` <em>${x.strengths.length}</em>` : ""}</h3>${strong}</div>
      <div class="sc-box sc-must"><h3 class="sc-cap">꼭 넣을 내용</h3>${x?.must?.length ? `<ol>${x.must.map((m) => `<li><b>${esc(m.name)}</b><span>${esc(m.why)}</span><small>근거: ${esc(m.evidence.join(", "))}</small></li>`).join("")}</ol><p class="sc-empty">위 강점을 보여 주려면 홍보물에 이 내용이 들어가야 합니다.</p>` : `<p class="sc-empty">${x ? "강점을 받쳐 줄 정보가 아직 적습니다." : "강점을 정리하면 홍보물에 꼭 넣을 내용을 함께 골라 드립니다."}</p>`}</div>
      <div class="sc-side"><div class="sc-box"><h3 class="sc-cap">맞는 고객</h3>${x?.customer ? `<p class="sc-who">${esc(x.customer)}</p>` : `<p class="sc-empty">${x ? "고객 정보가 없어 비워 두었습니다." : "AI가 정리하면 한 줄로 나옵니다."}</p>`}</div>
      <div class="sc-box"><h3 class="sc-cap">빠진 것 <em>${left.length}</em></h3>${left.length ? `<ul class="sc-miss">${left.map((k) => `<li><button type="button" data-open="${k}" aria-label="${esc(Q[k].cap)} 답하기">${esc(Q[k].cap)}<span aria-hidden="true">+</span></button></li>`).join("")}</ul><p class="sc-empty">비워 두면 상세페이지에서 빼거나 'Ask us'(문의 주세요)로 씁니다.</p>` : `<p class="sc-empty">빠진 것이 없습니다.</p>`}</div></div></div></section>`;
}
/* 7. 유형: 화면은 kinds.js. 이름은 docs/research/matching/20261210_daegu_matching_criteria_v8.md 3-1절에서 왔습니다.
   순서와 말투는 docs/agent/20261210_agent_plan_v3.md 4절의 세 묶음(안경 전문 / 패션몰 / 종합몰)을 그대로 씁니다. */
const KIND_HOW = {
  optician: ["맞는 손님 → 공급 조건 → 착용감", "근거를 들어 쉽게", "샘플 제안 메시지"],
  fashion: ["디자인 → 색상 → 브랜드", "짧고 감각적으로, 사진을 크게", "입점 신청서용 소개 글"],
  general: ["크기·소재 → 색상 → 공급 조건", "간결하게, 표 중심으로", "입점 신청서용 소개 글"],
};
const KIND_GROUP = { optician: "optician", highend: "fashion", select: "fashion", fashion: "fashion", general: "general", funding: "general" }; // 서버 AI는 아직 이 세 묶음만 압니다
const GROUP_NAME = { optician: "안경 전문", fashion: "패션몰", general: "종합몰" };
// 유형은 고르지 않습니다: 상세페이지는 제품마다 안경 전문(안경원·EYEON 라인업) 한 장입니다. 옛 저장 데이터의 다른 유형은 불러올 때 이 값으로 옮깁니다 (studio.js oldShop)
const ONLY_KIND = "optician";
const KINDS = [
  [ONLY_KIND, "안경 전문", "안경원, 안경 전문 멀티브랜드"],
].map(([k, name, where]) => [k, name, where, ...KIND_HOW[KIND_GROUP[k]]]);
/* 9. 판매처 고르기(화면은 send_flow.js): 승인한 유형에 맞는 곳을 모두 맞는 순서로 (docs/agent/20261210_agent_plan_v3.md 3-5절. 처음 기획은 최대 3곳).
   안경원 웹에 매장 정보를 적은 안경원(MK.shops)이 있으면 그곳을, 없으면 가상 판매처를 보여 줍니다.
   가상 판매처는 docs/research/data/20261211_demo_retailers_v2.csv의 지어낸 값(P1, F1은 화면용으로 더한 것)이며 실제 업체가 아닙니다.
   email도 지어낸 주소입니다. 실제로 받는 곳이 없게 예시 전용 도메인(.example, RFC 2606)을 씁니다. */
const MALLS = [
  { id: "R1", email: "md@sosoedit.example", kind: "select", name: "소소편집숍", what: "패션 편집숍", price: ["low", "mid"], ages: ["young"], first: "착용 컷, 색상" },
  { id: "R3", email: "buyer@luaselect.example", kind: "highend", name: "루아셀렉트", what: "고가 편집숍", price: ["high"], ages: ["young", "middle"], first: "만듦새, 소재" },
  { id: "R2", email: "order@haeon.example", kind: "optician", name: "해온안경유통", what: "안경 체인 납품 유통", price: ["low", "mid"], ages: ["young", "middle"], first: "착용감, 무게, 납기" },
  { id: "R4", email: "shop@rohaoptical.example", kind: "optician", name: "로하안경센터", what: "안경 전문점", price: ["high"], ages: ["middle", "senior"], first: "착용감, 부위 사진" },
  { id: "E1", email: "md@nungyeol.example", kind: "optician", name: "눈결몰", what: "온라인 안경 전문몰", price: ["low", "mid"], ages: ["young", "middle"], first: "사양, 무게, 착용감" },
  { id: "R5", email: "partner@eyemore.example", kind: "general", name: "아이모아몰", what: "온라인 종합몰", price: ["low", "mid"], ages: ["young", "middle"], first: "사양, 무게, 최소 주문" },
  { id: "E2", email: "md@hanbaguni.example", kind: "general", name: "한바구니몰", what: "온라인 종합몰", price: ["low", "mid"], ages: ["young", "middle"], first: "사양, 최소 주문" },
  { id: "P1", email: "brand@gyeolstyle.example", kind: "fashion", name: "결스타일", what: "패션 플랫폼", price: ["low", "mid"], ages: ["young", "middle"], first: "착용 컷, 색상" },
  { id: "F1", email: "maker@moafunding.example", kind: "funding", name: "모아펀딩", what: "펀딩 스토어", price: ["mid", "high"], ages: ["young", "middle"], first: "만든 이야기, 사양" },
];
const STYLES = [["design", "디자인"], ["fit", "착용감"], ["material", "소재"], ["price", "가격"], ["few", "한정 생산"]];
const kindName = (p = S) => (KINDS.find(([k]) => k === p.kind) || ["", "판매처"])[1];
const myStyle = () => [...new Set([...(DB.brand.strengths || []), ...(["ti", "tiall"].includes(S.a.material) ? ["material"] : [])])];
const wants = () => ({ price: S.want?.price || S.a.price || "mid", ages: S.want?.age ? [S.want.age] : DB.brand.target?.length ? DB.brand.target : ["young"] });
// 유형에 맞는 후보. send: 안경원 웹에 있어 여기서 바로 보낼 수 있는 곳
// 안경원 웹에 매장 정보를 적은 안경원 (보내기와 AI 매칭이 같이 씀)
const realShops = () => MK.shops.map((x) => ({ id: x.id, kind: "optician", name: x.name, what: ["안경원", x.area].filter(Boolean).join(" · "), price: [x.price].filter(Boolean), ages: x.ages || [], first: labels(STYLES, x.styles || []), intro: x.intro || "", want: shopAttrs(x.want), stock: shopAttrs(x.stock), send: true }));
function shopPool(kind = S.kind) {
  const real = realShops();
  return [...real, ...MALLS.filter((x) => x.kind !== "optician" || !real.length)].filter((x) => x.kind === kind);
}
// 규칙으로 고른 곳 (옛 /ai/shops 답은 더 쓰지 않습니다. 안경원 순위는 match.js의 /ai/match 점수)
function shopPicks(ai = null, kind = S.kind) {
  const w = wants(), all = shopPool(kind).map((x) => {
    const both = x.ages.filter((k) => w.ages.includes(k)), hit = { price: x.price.includes(w.price), age: both.length > 0 };
    return { ...x, both, hit, score: hit.price + hit.age };
  });
  const said = (ai?.picks || []).filter((p) => p.fit !== "조건 다름").map((p) => { const x = all.find((y) => y.id === p.id); return x && { ...x, why: p.reason, unknown: p.unknown, fit: p.fit }; }).filter(Boolean);
  return said.length ? said : all.filter((x) => x.score).sort((x, y) => y.score - x.score).map((x) => ({ ...x, fit: x.score === 2 ? "잘 맞음" : "맞음" }));
}

/* 카탈로그 */
function bookHTML() {
  const t = pageText(), a = S.a;
  const qr = approved() ? qrSVG() : "";
  const pages = [
    `<section class="cover"><p>${esc(a.name || "Brand and model")}</p>${productImage()}${line(t.lead[0], t.lead[1], "h2")}</section>`,
    `<section>${line("The brand", "브랜드 이야기", "h3")}${t.maker.map((m) => line(m[0], m[1])).join("")}${a.origin === "ok" ? line("Country of Origin: Korea", "원산지: 한국") : ""}</section>`,
    `<section>${line("Key specs", "핵심 사양", "h3")}<dl>${t.specs}</dl></section>`,
    `<section>${line("", "거래 조건", "h3")}<dl>${t.terms}</dl>${qr ? `<div class="code">${qr}${line("", "찍으면 상세페이지가 열립니다")}</div>` : `<p class="code wait">${S.photo ? "직접 올린 사진은 서버를 만든 뒤에 QR로 열 수 있습니다." : "승인하면 여기에 상세페이지 QR이 들어갑니다."}</p>`}<p class="mail">${a.email ? esc(a.email) : "이메일 주소를 입력해 주세요"}</p></section>`,
  ];
  return `<div class="book page" lang="ko" style="${lookStyle(lookOf())}">${pages.join("")}</div>`;
}
const moreHTML = () => `<div class="wide ${S.korean ? "korean" : ""}">
    <div class="head"><h1>카탈로그</h1><button type="button" class="sub" data-do="page">돌아가기</button></div>
    <div class="more"><div class="book-box"><h2>영문 카탈로그 4쪽</h2>${viewHTML("book")}</div></div>
  </div>`;

/* 저장·공유 */
// QR이 촘촘해지지 않도록 이름표 없이 값만, 바이어에게 필요한 것만 담습니다.
const SENT = "name size material weight lenses colors craft pride origin year moq lead sample email story type shape rim".split(" ");
// 두 번째 칸([])은 착용 사진이 있던 자리입니다. 이미 보낸 링크와 모양을 맞추려고 둡니다.
const pack = (p) => [SENT.map((k) => (k === "story" && !STORIES.some((x) => x[0] === p.a.story) ? 0 : p.a[k] ?? 0)), [], [...[p.page.craftFirst, p.page.minimal, p.page.big].map(Number), 0, Number(!!p.page.short)], Object.hasOwn(SAMPLES, p.a.photo || "") ? p.a.photo : 0, ...packTail(p)];
function packTail(p) { // 없는 값은 빼서 링크를 짧게
  const tail = [packEdit(p)[0] || 0, p.copy && withProduct(p, copyNow) ? packCopy(p.copy) : 0, packLook(p), sharePathOf(p) || 0]; // 마지막 칸: 직접 올린 정면 사진의 저장소 경로 (send_flow.js)
  while (tail.length && !tail[tail.length - 1]) tail.pop();
  return tail;
}
// 링크에는 영어 글만 담습니다 (QR이 촘촘해지지 않게)
const packCopy = (c) => [c.lead?.en || 0, c.sub?.en || 0, (c.points || []).map((x) => x.en), (c.brand || []).map((x) => x.en)];
function unpackCopy(d) {
  if (!Array.isArray(d)) return null;
  const one = (x) => (typeof x === "string" && x ? { en: x.slice(0, 240), ko: "" } : null), list = (x) => (Array.isArray(x) ? x.slice(0, 5).map(one).filter(Boolean) : []);
  return { lead: one(d[0]), sub: one(d[1]), points: list(d[2]), brand: list(d[3]) };
}
const encode = (d) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(d)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decode = (t) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
const shareLink = () => location.origin + location.pathname + "#b=" + encode(pack(S)) + freeTail();

function qrSVG() {
  if (S.photo || (freeOn() && edited("page"))) return "";
  try { const q = qrcode(0, "L"); q.addData(shareLink().replace(/(#b=[^.]*)\..*$/, "$1")); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); } catch { return ""; /* 인터넷이 없어 QR 도구를 못 불러옴 */ }
}

// 보내기 전에 확인할 것
const warnHTML = (p = S) => withProduct(p, () => { const list = checks(); return list.length ? `<ul>${list.map(([k, text]) => (k ? `<li><button type="button" data-open="${k}" data-of="${DB.items.indexOf(p)}">${esc(text)}</button></li>` : `<li>${esc(text)}</li>`)).join("")}</ul>` : ""; });
// 직접 올린 사진이 있는 제품은 승인할 때 쓸 권리를 한 번 더 확인합니다
function shareHTML() {
  const warn = warnHTML();
  return `<div class="wide share"><div class="head"><h1>보내기 전에 확인해 주세요</h1></div>${warn ? `<div class="warn"><strong>채울 정보가 ${checks().length}개 있습니다. 수정하시겠습니까?</strong>${warn}</div>` : ""}
    <div class="approve"><div class="mini" inert aria-hidden="true"><div>${viewHTML("page")}</div></div><div><p>승인한 뒤 내용을 고치면 다시 승인해야 합니다.</p>
      ${S.photo ? `<label><input type="checkbox" name="rights">올린 사진은 직접 찍었거나 허락받은 사진입니다</label>` : ""}
      <p class="acts"><button type="button" class="main" id="approve" data-do="approve"${S.photo ? " disabled" : ""}>승인하기</button><button type="button" class="sub" data-do="buyer">결과 보기</button><button type="button" class="sub" data-do="page">수정하기</button></p></div></div></div>`;
}

/* 바이어 페이지 */
const buyerHTML = () => `<div class="buyer">${shared ? "" : `<p class="peek">안경원 사장님에게는 이렇게 보입니다. <button type="button" class="sub" data-do="buyer-back">돌아가기</button></p>`}${viewHTML("page")}</div>`;

// 링크 내용은 누구나 바꿀 수 있으므로 아는 값만 받습니다.
function unpack(d) {
  const a = {};
  for (const [i, k] of SENT.entries()) {
    if (!Q[k]) continue;
    const v = d[0][i], known = (x) => Q[k].chips.some((c) => c[0] === x);
    if (Q[k].multi) { if (Array.isArray(v)) { const ok = v.filter(known); if (ok.length) a[k] = ok; } }
    else if (typeof v === "string") { const ok = k === "name" ? v.trim().slice(0, 40) : known(v) ? v : Q[k].parse(v); if (ok) a[k] = ok; }
  }
  if (typeof d[3] === "string" && Object.hasOwn(SAMPLES, d[3])) a.photo = d[3];
  const p = Array.isArray(d[2]) ? d[2] : [];
  const photo = typeof d[7] === "string" && SHARE_PATH.test(d[7]) && AUTH_CONFIG.url ? `${AUTH_CONFIG.url}/storage/v1/object/public/product-photos/${d[7]}` : null; // 경로 모양이 맞을 때만 우리 저장소 주소로
  return { ...fresh(), photo, a, page: { craftFirst: !!p[0], short: !!p[4], minimal: !!p[1], big: !!p[2] }, edit: unpackEdit(d[4]), copy: unpackCopy(d[5]), look: unpackLook(d[6]) };
}

async function copy(text, button) {
  const old = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = "복사했습니다"; }
  catch { button.textContent = "복사하지 못했습니다"; }
  setTimeout(() => { button.textContent = old; }, 1800);
}

let brandThenNew = false; // 새 제품 등록을 눌렀는데 브랜드 정보가 없어 먼저 받는 중
const hasBrand = () => (!!DB.site.name && !DB.site.auto) || Object.keys(DB.brand).length > 0;
function newItem() {
  const i = DB.items.findIndex((p) => !started(p)); // 비어 있는 제품이 있으면 그것부터 씁니다.
  openItem(i < 0 ? DB.items.push(newProduct()) - 1 : i, "form");
}
function act(what, button) {
  if (what === "new") { // 제품 추가는 바로 제품 등록으로. 브랜드 정보는 모든 제품에 나중에 들어가므로 먼저 막지 않습니다 (피드백: 제품 보내기를 누르면 브랜드 등록부터 나옴)
    newItem();
    if (!hasBrand()) inNote("브랜드 정보는 나중에 내 작업실 › 브랜드 정보에서 적어도 됩니다.");
    return;
  }
  if (what === "brand-next") { // 제품 등록 흐름에서 왔으면 제품 파일 올리기부터, 아니면 "저장하기"로 브랜드 정보 화면
    if (IN.brand === "detail" && inStop("b")) return; delete DB.site.auto;
    const make = brandThenNew; brandThenNew = false; save();
    if (make) { newItem(); IN.fromBrand = true; return render(); } // 제품 파일 올리기 위에 안내 띠를 둡니다 (inputs.js formHTML)
    look("brand"); return inNote("브랜드 정보를 저장했습니다.");
  }
  if (what === "biz") { openBiz(); return look("biz"); }
  if (what === "logout") return logout();
  if (what === "pw-open") { pwOpen = true; pwMsg = null; return look("biz"); }
  if (what === "pw-close") { pwOpen = false; pwMsg = null; return look("biz"); }
  if (what === "withdraw-open") { withdrawOpen = true; withdrawMsg = null; return look("biz"); }
  if (what === "withdraw-close") { withdrawOpen = false; withdrawMsg = null; return look("biz"); }
  if (what.startsWith("mail-")) return mailCheck(what, document.querySelector(`#sform [data-do="${what}"]`));
  if (what === "link-done") { askLink = false; return afterLogin(); }
  if (what === "resend") { if (!authOn) { sInfo = "인증번호를 새로 보냈습니다."; return look("signup"); } return resendCode(); }
  if (what === "start") { if (inAccount()) return look("match"); sMode = "login"; sError = ""; return look("signup"); } // 로그인한 사람은 AI 안경원 매칭, 아니면 로그인 화면
  if (what === "upload") return $("#file").click();
  if (what === "confirm") { // 필수가 비어 있으면 그 질문으로. 나머지 빈 것은 'Ask us'로 둡니다
    if (inStop("p")) return;
    S.skip = [...new Set([...S.skip, ...ORDER.filter(isOpen)])]; S.cur = null; S.follow = []; S.okInfo = infoKey();
    say("제품 정보를 확인했습니다.");
    if (AI.text && !demo && S.sum?.key !== factsKey()) aiSummary();
    if (inBatch()) { // 파일에서 읽은 제품이 여럿이면: 다음 제품을 이어서 확인하고, 모두 등록하면 제품 목록으로
      const list = inBatch(), next = inNextLeft(), left = list.filter((p) => !confirmed(p)).length, done = nameOf(S);
      save();
      if (next) { openItem(DB.items.indexOf(next), "info"); scrollTo(0, 0); return inNote(`${done}을(를) 등록했습니다. 남은 제품 ${left}개를 이어서 확인해 주세요.`); }
      IN.list = null; mnItem = null; matchAt = null; look("match"); scrollTo(0, 0);
      return inNote(`제품 ${list.length}개를 모두 등록했습니다. 이어서 이 제품을 찾는 안경원을 찾아 봅니다.`);
    }
    save(); look("goods"); scrollTo(0, 0); // 등록하기 → 제품 목록 (AI 매칭은 카테고리에서 고릅니다)
    return inNote(`${nameOf(S)}을(를) 등록했습니다. 이 제품을 찾는 안경원을 찾아 봅니다.`);
  }
  if (what === "tidy") { // 파일 올리기는 필수입니다
    if (!S.filed && !S.ex && !inFrom("p").size) { error = "사양서·단가표·도면 파일을 올려 주세요. 필수 항목입니다."; render(); return document.querySelector('[data-ai="pick-files"], .in .main')?.focus(); }
    error = ""; return go("info");
  }
  if (what === "tidy-skip") { error = ""; return go("info"); } // AI 서버가 꺼져 있을 때: 파일 없이 직접 입력 (세부 정보 칸에서 손으로 채움)
  if (what === "demo") { guestExample = !USER; return fillExample(); } // 예시는 로그인 없이 입력 → 홍보물 → 판매처 고르기 → 내보내기까지 엽니다 (저장은 로그인한 뒤에만)
  if (["list", "brand"].includes(what)) return look(what);
  if (what === "feat-shop" || what === "feat-page") { // 하던 제품이 있으면 그 단계로, 없으면 새 제품부터
    const i = DB.items.findIndex((p) => started(p));
    if (i < 0) return act("new");
    const at = started(S) ? DB.at : i, p = DB.items[at];
    return what === "feat-shop" && kvOks(p).length ? sfOne(p) : openItem(at, p.kind ? "page" : "type");
  }
  if (what === "page") { goal = ""; go("page"); if (view || S.step !== "page") return; aiCopy(); pageShots(); if (!S.look) aiDesign(); return; /* 셋을 한꺼번에. 디자인은 아직 없는 글과 사진의 자리를 비워 두고 시작합니다 */ }
  if (what === "approve") { S.okPage = pageKey(); S.step = "page"; return look("ready"); }
  if (what === "bookweb-print") return window.print(); // 웹 카탈로그를 받은 분이 PDF로 저장 (인쇄 창에서 "PDF로 저장")
  if (what === "buyer-back") { S.step = "page"; if (buyerBack) { const to = buyerBack; buyerBack = ""; return look(to); } return go(S.photo && !approved() ? "share" : "page"); }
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
  ["판매처에 맞게", "판매처마다 맞는 상세페이지와 카탈로그가 같은 정보에서 나옵니다."],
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

/* 가입·로그인 (동작은 auth.js. 비밀번호는 저장하지 않습니다) */
const KAKAO_MARK = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 3C6.2 3 1.5 6.6 1.5 11.1c0 2.9 2 5.4 4.9 6.9l-1 3.7c-.1.4.3.7.6.5l4.4-2.9c.5.1 1 .1 1.6.1 5.8 0 10.5-3.7 10.5-8.3S17.8 3 12 3z"/></svg>`;
let sMode = "signup", sError = "", sInfo = "", sEmail = "", sRole = "";
let askLink = false; // 이메일 인증을 막 마쳐서 카카오·Google 연결을 보여 줄 차례인지
let sBiz = {}; // 가입 화면에 적던 업체 정보 (오류로 다시 그릴 때 쓰고, 가입을 마치면 계정에 저장)
const GOOGLE_MARK = `<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;
const MAIL_MARK = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`;
const snsHTML = (go) => `<button type="button" class="google" data-sns="google"${social.includes("google") ? "" : " hidden"}>${GOOGLE_MARK}Google로 ${go}</button><button type="button" class="kakao" data-sns="kakao"${social.includes("kakao") ? "" : " hidden"}>${KAKAO_MARK}카카오로 ${go}</button>`;
const AGREE = [["terms", "이용약관 동의 (필수)"], ["privacy", "개인정보 수집·이용 동의 (필수)"], ["news", "새 판매처·제안 소식 받기 (선택)"]];
const req = `<span class="req" aria-hidden="true">*</span>`;
// 새로 정하는 비밀번호의 규칙: 안내 글과 확인 (로그인할 때는 보지 않음)
const pwHint = `<p class="pw-hint" id="pw-hint">※ 8~20자의 영문, 숫자, 특수문자를 모두 섞어 주세요.</p>`;
const missPw = (pw) => pw.length < 8 || pw.length > 20 ? "비밀번호를 8~20자로 정해 주세요."
  : /[a-z]/i.test(pw) && /[0-9]/.test(pw) && /[!-/:-@[-`{-~]/.test(pw) ? "" : "비밀번호에 영문, 숫자, 특수문자를 모두 넣어 주세요.";
// 이메일은 "아이디 @ 주소 고르기"로 나눠 받습니다. 목록에 없는 주소는 "직접 입력"
const MAIL_DOMAINS = ["naver.com", "gmail.com", "daum.net", "hanmail.net", "kakao.com", "nate.com"];
let sDomain = ""; // 고른 주소 (다시 그릴 때 유지)
function mailHTML(must) {
  const at = sEmail.indexOf("@"), id = at < 0 ? sEmail : sEmail.slice(0, at), dom = at < 0 ? "" : sEmail.slice(at + 1);
  const pick = MAIL_DOMAINS.includes(dom) ? dom : dom ? "own" : sDomain;
  const off = must && sCheck?.step; // 인증하는 동안에는 이메일을 바꾸지 못하게 함
  return `<div class="f full mail-f${must ? "" : " mail-plain"}"><span>이메일 ${must ? req : ""}</span>
    <div class="mail"><input name="emailId" aria-label="이메일 아이디" autocomplete="username" spellcheck="false" autocapitalize="off" placeholder="아이디" value="${esc(id)}"${off ? " readonly" : ""}><span class="at" aria-hidden="true">@</span>
    <select name="emailDomain" aria-label="이메일 주소 고르기"${off ? " disabled" : ""}><option value=""${pick ? "" : " selected"}>이메일</option>${MAIL_DOMAINS.map((d) => `<option${pick === d ? " selected" : ""}>${d}</option>`).join("")}<option value="own"${pick === "own" ? " selected" : ""}>직접 입력</option></select></div>
    <input name="emailOwn" aria-label="이메일 주소 직접 입력" spellcheck="false" autocapitalize="off" placeholder="예: company.co.kr" value="${esc(pick === "own" ? dom : "")}"${pick === "own" ? "" : " hidden"}${off ? " readonly" : ""}>${must ? checkHTML() : ""}</div>`;
}
// 가입 화면의 이메일 인증 칸. 인증번호 칸은 늘 같은 자리에 두고 버튼만 바뀜: 인증하기 → 확인 → 인증완료
// 메시지와 링크는 줄 아래 따로 둠 (.check-note)
function checkHTML() {
  const { step = "", msg = "", bad } = sCheck || {};
  const sent = step === "sent", done = step === "done";
  // 안내 문구는 이메일 제목 줄 오른쪽(.check-note). 재발송·고치기 링크 자리는 늘 잡아 두고, 내용만 나타났다 사라짐
  const text = msg ? `<p class="${bad ? "error" : "info"}" role="${bad ? "alert" : "status"}">${esc(msg)}</p>` : "";
  const links = sent ? `<button type="button" class="plain" data-do="mail-send">인증번호 다시 받기</button><button type="button" class="plain" data-do="mail-edit">이메일 고치기</button>`
    : done ? `<button type="button" class="plain" data-do="mail-edit">다른 이메일 쓰기</button>` : "";
  const button = done ? `<button type="button" class="done" disabled>인증완료</button>`
    : sent ? `<button type="button" data-do="mail-check">확인</button>`
    : `<button type="button" data-do="mail-send">인증하기</button>`;
  return `<div class="check-wrap"><div class="check"><div class="check-row"><input name="mailCode" class="code" aria-label="인증번호" inputmode="numeric" autocomplete="one-time-code" maxlength="12" placeholder="인증번호"${sent ? "" : " disabled"}>${button}</div><p class="check-acts${links ? "" : " is-empty"}">${links}</p></div>${text ? `<div class="check-note">${text}</div>` : ""}</div>`;
}
// 다른 칸에 적던 내용은 두고 인증 칸만 바꿈
function paintCheck() {
  const wrap = document.querySelector("#sform .check-wrap"), form = document.querySelector("#sform"), off = !!sCheck?.step;
  if (!wrap) return;
  const code = form.elements.mailCode?.value || ""; // 다시 그려도 적던 인증번호는 남김
  wrap.outerHTML = checkHTML();
  for (const k of ["emailId", "emailOwn"]) form.elements[k].readOnly = off;
  form.elements.emailDomain.disabled = off;
  if (form.elements.mailCode) form.elements.mailCode.value = code;
  if (sCheck?.step === "sent") form.elements.mailCode.focus();
}
// 아이디 칸에 주소까지 다 적으면 그대로 쓰고, 아니면 고른 주소(또는 직접 입력)를 붙임
function readMail(form) {
  const val = (k) => form.elements[k].value.trim();
  const id = val("emailId"), pick = val("emailDomain"), dom = pick === "own" ? val("emailOwn").replace(/^@/, "") : pick;
  const email = id.includes("@") ? id : id && dom ? `${id}@${dom}` : id;
  const err = !id ? "이메일 아이디를 적어 주세요."
    : !id.includes("@") && !pick ? "이메일 주소를 골라 주세요. 목록에 없으면 \"직접 입력\"을 고르세요."
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "이메일 주소를 확인해 주세요. 예: hello@naver.com" : "";
  return { email, pick, err };
}
function mailCheck(what, button) {
  const form = document.querySelector("#sform");
  $("#full form > .error")?.remove(); sError = "";
  if (what === "mail-edit") { sCheck = null; paintCheck(); return form.elements.emailId.focus(); }
  if (what === "mail-send") {
    const { email, err } = sCheck?.step ? sCheck : readMail(form);
    if (err) return setCheck("", "", err, true);
    button.disabled = true;
    return sendMailCode(email);
  }
  const code = form.elements.mailCode.value.replace(/\D/g, "");
  if (code.length < 6) return setCheck(sCheck.email, "sent", "메일에 적힌 인증번호를 모두 적어 주세요.", true);
  button.disabled = true;
  checkMailCode(code);
}
// 아이디·비밀번호 찾기 (sMode: find 이메일 적기 → sent 인증번호 적기 → newpw 새 비밀번호 → changed 끝)
// 가입할 때의 인증번호 화면(sMode: code)도 여기서 그립니다.
// 아이디가 곧 이메일이라 따로 알려 주지 않고, 안내와 재설정 메일로 대신합니다. 가입 여부도 알려 주지 않습니다.
function findHTML() {
  const err = sError ? `<p class="error" role="alert">${esc(sError)}</p>` : "";
  const card = (title, lead, body) => `<div class="auth"><div class="auth-card login-card"><h1>${title}</h1><p class="lead">${lead}</p>${body}</div></div>`;
  const toLogin = `<p class="switch"><button type="button" data-smode="login">로그인으로 돌아가기</button></p>`;
  if (sMode === "sent" || sMode === "code") {
    const join = sMode === "code", info = sInfo ? `<p class="info" role="status">${esc(sInfo)}</p>` : "";
    sInfo = "";
    return card(join ? "이메일 인증" : "인증번호 적기", join ? `<b>${esc(sEmail)}</b>로 인증번호를 보냈습니다.` : `<b>${esc(sEmail)}</b>로 가입한 계정이 있으면 인증번호가 도착합니다.`,
      `<form id="sform" novalidate><label class="f">인증번호<input name="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="12" placeholder="메일에 적힌 숫자"></label>${info}${err}<button type="submit" class="main">확인</button></form>
      <ul class="tips after"><li>메일이 없으면 스팸함을 확인해 주세요.</li>${join ? "" : "<li>그래도 없으면 다른 이메일로 가입했을 수 있습니다.</li>"}</ul>
      <p class="switch"><button type="button" data-do="resend">인증번호 다시 받기</button> <button type="button" data-smode="${join ? "signup" : "find"}">이메일 고치기</button></p>${toLogin}`);
  }
  if (sMode === "newpw") return card("새 비밀번호 정하기", "앞으로 쓸 비밀번호를 넣어 주세요.",
    `<form id="sform" novalidate>
      <label class="f">새 비밀번호<input name="pw" type="password" autocomplete="new-password" aria-describedby="pw-hint"></label>
      ${pwHint}
      <label class="f">새 비밀번호 확인<input name="pw2" type="password" autocomplete="new-password"></label>
      ${err}<button type="submit" class="main">비밀번호 바꾸기</button></form>`);
  if (sMode === "changed") return card("비밀번호를 바꿨습니다", "다음부터 새 비밀번호로 로그인해 주세요.", `<p class="acts"><button type="button" class="main" data-do="start">작업실로 가기</button></p>`);
  return card("아이디·비밀번호 찾기", "아이디는 가입할 때 쓴 이메일입니다.",
    `<ul class="tips"><li>비밀번호를 잊었다면 아래에 이메일을 적어 주세요. 확인에 쓸 인증번호를 보냅니다.</li><li>이메일이 헷갈리면 쓰시는 이메일을 하나씩 넣어 보세요. 가입한 이메일에만 메일이 옵니다.</li><li>카카오나 Google을 연결했다면 로그인 화면의 그 버튼을 눌러도 됩니다.</li></ul>
    <form id="sform" novalidate>${mailHTML(false)}${err}<button type="submit" class="main">인증번호 받기</button></form>${toLogin}`);
}
// 회원가입과 가입 마무리가 같이 쓰는 칸
const shopLine = () => `<p class="switch to-mall">안경원 사장님이신가요? <a href="${MALL_SITE}#login" target="_blank" rel="noopener">EYEON 라인업으로 가기 <span aria-hidden="true">↗</span></a></p>`;
const agreeHTML = () => `<fieldset class="sec agree-sec"><div class="agree"><label><input type="checkbox" data-all${AGREE.every(([k]) => sBiz[k]) ? " checked" : ""}>전체 동의</label>${AGREE.map(([k, t]) => `<label><input type="checkbox" name="${k}"${sBiz[k] ? " checked" : ""}>${t}</label>`).join("")}</div></fieldset>`;
// 가입 화면: 약관 동의만 읽고 확인 (브랜드 정보 칸은 가입 화면에서 뺌)
const readAgree = (f) => Object.fromEntries(AGREE.map(([k]) => [k, !!f.get(k)]));
const missAgree = () => sBiz.terms && sBiz.privacy ? "" : "이용약관과 개인정보 수집·이용에 동의해 주세요.";
const showError = (screen) => { look(screen); document.querySelector("#full form .error")?.scrollIntoView({ block: "center" }); };
// 로그인과 회원가입은 따로 그립니다 (화면 이름은 둘 다 signup, sMode로 나눔)
function signupHTML() {
  if (!["signup", "login"].includes(sMode)) return findHTML();
  const join = sMode === "signup", go = "로그인";
  const sns = `<div id="social"${social.length ? "" : " hidden"}><div class="sns">${snsHTML(go)}</div><p class="or"><span>또는 이메일로</span></p></div>`;
  const err = sError ? `<p class="error" role="alert">${esc(sError)}</p>` : "";
  const note = authOn ? "" : `<p class="note">화면 시안입니다. 로그인 서버를 연결하기 전이라 실제로 가입되지 않고 작업실로 들어갑니다.</p>`;
  if (!join) return `<div class="auth"><div class="auth-card login-card"><h1>로그인</h1><p class="lead">이메일이나 연결해 둔 카카오·Google로 로그인해 주세요.</p>${sns}
      <form id="sform" novalidate>
        ${mailHTML(false)}
        <label class="f">비밀번호<input name="pw" type="password" autocomplete="current-password"></label>
        ${err}<button type="submit" class="main">로그인</button>
      </form>
      <p class="switch"><button type="button" data-smode="find">아이디·비밀번호 찾기</button></p>
      <p class="switch">아직 계정이 없나요? <button type="button" data-smode="signup">회원가입</button></p>${note}</div></div>`;
  return `<div class="auth"><div class="auth-card join-card"><h1>브랜드 회원가입</h1><p class="lead">이메일로 가입합니다. 카카오·Google은 가입한 뒤에 연결할 수 있습니다.</p>
    <form id="sform" novalidate>
      <fieldset class="sec"><div class="grid acct">
          ${mailHTML(true)}
          <label class="f pw-f"><span>비밀번호 ${req}<small class="pw-tip" id="pw-hint">※ 8~20자의 영문, 숫자, 특수문자를 모두 섞어 주세요.</small></span><input name="pw" type="password" autocomplete="new-password" aria-describedby="pw-hint"><p class="pw-msg is-empty" role="alert"></p></label>
          <label class="f"><span>비밀번호 확인 ${req}</span><input name="pw2" type="password" autocomplete="new-password"><p class="pw-warn is-empty" role="alert"></p></label>
        </div></fieldset>
      ${agreeHTML()}
      ${err}<button type="submit" class="main">가입하기</button>
    </form>
    <p class="switch">이미 계정이 있나요? <button type="button" data-smode="login">로그인</button></p>${shopLine()}${note}</div></div>`;
}
// 비밀번호 칸 아래: 규칙이 안 맞을 때만 빨간 경고. 확인 칸 아래: 규칙이 다 맞을 때만 일치(초록)·불일치(빨강)
document.addEventListener("input", (e) => {
  const f = e.target.form;
  if (!f || f.id !== "sform" || !["pw", "pw2"].includes(e.target.name) || !f.elements.pw2) return;
  const pw = f.elements.pw.value, v2 = f.elements.pw2.value;
  const ruleBox = f.querySelector(".pw-msg"), warn = f.querySelector(".pw-warn");
  const rule = pw ? missPw(pw) : "";
  ruleBox.textContent = rule;
  ruleBox.classList.toggle("is-empty", !rule); // 자리는 두고 글만 숨김
  const same = v2 === pw;
  const msg = !v2 || rule ? "" : same ? "비밀번호가 일치합니다." : "비밀번호가 맞지 않습니다.";
  warn.textContent = msg;
  warn.classList.toggle("is-empty", !msg);
  warn.classList.toggle("ok", !!msg && same);
  warn.setAttribute("role", !!msg && same ? "status" : "alert");
});
function submitSignup(form) {
  const f = new FormData(form), pw = String(f.get("pw"));
  const val = (k) => String(f.get(k) || "").trim();
  if (sMode === "code" || sMode === "sent") {
    const code = val("code").replace(/\D/g, "");
    sError = code.length < 6 ? "메일에 적힌 인증번호를 모두 적어 주세요." : "";
    if (sError) return look("signup");
    if (!authOn) { if (sMode === "code") { askLink = true; return afterLogin(); } sMode = "newpw"; return look("signup"); }
    form.querySelector("[type=submit]").disabled = true;
    return checkCode(code);
  }
  if (sMode === "newpw") {
    sError = missPw(pw) ? missPw(pw) : pw !== String(f.get("pw2")) ? "비밀번호 확인이 맞지 않습니다. 같은 비밀번호를 한 번 더 넣어 주세요." : "";
    if (sError) return look("signup");
    form.querySelector("[type=submit]").disabled = true;
    if (!authOn) { sMode = "changed"; return look("signup"); }
    return saveNewPassword(pw);
  }
  const mail = readMail(form), email = sMode === "signup" && sCheck?.step ? sCheck.email : mail.email;
  sEmail = email; sDomain = mail.pick;
  if (sMode === "signup") { sRole = "maker"; sBiz = readAgree(f); } // 가입 화면에는 브랜드 정보 칸이 없음
  sError = mail.err ? mail.err
    : sMode === "signup" && sCheck?.step !== "done" ? (sCheck?.step === "sent" ? "인증번호를 적고 \"확인\"을 눌러 주세요." : "\"이메일 인증하기\"를 눌러 이메일을 먼저 확인해 주세요.")
    : sMode === "signup" && missPw(pw) ? missPw(pw)
    : sMode === "signup" && pw !== String(f.get("pw2")) ? "비밀번호 확인이 맞지 않습니다. 같은 비밀번호를 한 번 더 넣어 주세요."
    : sMode === "login" && !pw ? "비밀번호를 입력해 주세요."
    : sMode === "signup" ? missAgree() : "";
  if (sError) { showError("signup"); if (sMode === "signup") refillPw(pw, String(f.get("pw2"))); return; }
  if (!authOn && sMode === "find") { sMode = "sent"; return look("signup"); }
  if (!authOn) { mockEmail = email; try { localStorage.setItem("eyeon-mock-email", email); } catch {} if (sMode === "signup") { sCheck = null; askLink = true; } return afterLogin(); }
  form.querySelector("[type=submit]").disabled = true; // 두 번 눌리지 않게
  if (sMode === "find") return sendReset(email);
  if (sMode === "signup") return finishSignup(pw, "maker");
  emailLogin(email, pw);
}
// 가입 마무리: 역할과 약관 동의가 없는 예전 계정이 한 번 거침
function roleHTML() {
  const err = sError ? `<p class="error" role="alert">${esc(sError)}</p>` : "";
  return `<div class="auth"><div class="auth-card join-card"><h1>브랜드 가입 마무리</h1><p class="lead">약관에 동의하면 이 계정으로 브랜드 웹에 가입합니다. 안경원 웹에 가입한 계정도 같이 쓸 수 있습니다.</p>
    ${USER?.email ? `<p class="via">${MAIL_MARK}<span>${esc(USER.email)}</span></p>` : ""}
    <form id="jform" novalidate>
      ${agreeHTML()}
      ${err}<button type="submit" class="main">가입 마치기</button>
    </form>
    ${USER ? `<p class="switch">다른 계정을 쓰시나요? <button type="button" data-do="logout">로그아웃</button></p>` : `<p class="note">화면 시안입니다. 실제로 가입되지 않습니다.</p>`}${shopLine()}</div></div>`;
}
// 화면을 다시 그려도 적던 비밀번호를 이어 씀 (빈칸이 된 줄 모르고 비밀번호 없이 가입하지 않게)
function refillPw(pw, pw2) {
  const el = document.querySelector("#sform")?.elements;
  if (el?.pw && el.pw2) { el.pw.value = pw || ""; el.pw2.value = pw2 || ""; }
}
function submitJoin(form) {
  sRole = "maker"; sBiz = readAgree(new FormData(form)); // 가입 마무리도 약관 동의만
  sError = missAgree();
  if (sError) return showError("role");
  if (!USER) return afterLogin(); // 시안
  form.querySelector("[type=submit]").disabled = true; // 두 번 눌리지 않게
  finishJoin("maker");
}
// 업체 정보 고치기
function openBiz() {
  sBiz = memBiz(); sRole = role() || ""; sError = sInfo = "";
}
let pwMsg = null; // 비밀번호 바꾸기 결과 { text, bad }. 한 번만 보여 줌
let pwOpen = false; // 비밀번호 바꾸기 팝업이 열려 있는지
let withdrawOpen = false, withdrawMsg = null; // 회원 탈퇴 확인 창과 안내 문구
// 회원 탈퇴 확인: 확인 문구를 정확히 적어야 하고, 실패하면 창을 그대로 둡니다
async function submitWithdraw(form) {
  const typed = String(new FormData(form).get("confirm") || "").trim();
  if (typed !== "탈퇴합니다") { withdrawMsg = { text: "확인 문구 \"탈퇴합니다\"를 그대로 적어 주세요.", bad: true }; return look("biz"); }
  if (!authOn) { withdrawOpen = false; withdrawMsg = { text: "화면 시안이라 실제로 탈퇴되지 않습니다.", bad: false }; return look("biz"); }
  form.querySelector("[type=submit]").disabled = true;
  try { await withdrawAccount(); }
  catch { withdrawMsg = { text: "탈퇴하지 못했습니다. 잠시 뒤 다시 눌러 주세요. 계속 안 되면 팀에 알려 주세요.", bad: true }; withdrawOpen = true; return look("biz"); }
  withdrawOpen = false; withdrawMsg = null; mockIn = false;
  onUser(null); look("home");
}
// 계정 관리의 비밀번호 바꾸기: 규칙과 확인을 본 뒤 저장. 실패하면 팝업을 그대로 둠
async function submitPw(form) {
  const f = new FormData(form), pw = String(f.get("pw") || ""), pw2 = String(f.get("pw2") || "");
  const bad = missPw(pw) || (pw !== pw2 ? "비밀번호 확인이 맞지 않습니다." : "");
  if (bad) { pwMsg = { text: bad, bad: true }; return look("biz"); }
  if (!authOn) { pwOpen = false; pwMsg = { text: "화면 시안이라 실제로 바뀌지 않습니다.", bad: false }; return look("biz"); }
  form.querySelector("[type=submit]").disabled = true;
  const err = await changePassword(pw);
  pwOpen = !!err;
  pwMsg = err ? { text: err, bad: true } : { text: "비밀번호를 바꿨습니다.", bad: false };
  look("biz");
}
function bizPageHTML() {
  const msg = sError ? `<p class="error" role="alert">${esc(sError)}</p>` : sInfo ? `<p class="info" role="status">${esc(sInfo)}</p>` : "";
  sInfo = "";
  const note = pwMsg ? `<p class="${pwMsg.bad ? "error" : "info"}" role="${pwMsg.bad ? "alert" : "status"}">${esc(pwMsg.text)}</p>` : "";
  const pwNote = pwOpen ? note : "", pwDone = pwOpen ? "" : note; // 팝업 안에서는 팝업에, 닫힌 뒤에는 이 자리에
  pwMsg = null;
  const pwModal = pwOpen ? `<div class="pw-back"><div class="pw-modal" role="dialog" aria-modal="true" aria-labelledby="pw-title">
      <h2 id="pw-title">새 비밀번호 설정</h2>
      <form id="pwform" novalidate>
        <label class="f">새 비밀번호<input name="pw" type="password" autocomplete="new-password" aria-describedby="pw-hint"></label>
        <p class="pw-hint" id="pw-hint">※ 8~20자의 영문, 숫자, 특수문자를 모두 섞어 주세요.</p>
        <label class="f">새 비밀번호 확인<input name="pw2" type="password" autocomplete="new-password"></label>
        ${pwNote}
        <div class="pw-acts"><button type="submit" class="main">저장</button><button type="button" class="sub" data-do="pw-close">취소</button></div>
      </form>
    </div></div>` : "";
  return `<div class="auth"><div class="auth-card join-card"><h1>계정 관리</h1>
    <section class="sec acct-id"><h2>아이디·비밀번호</h2>
      <div class="acct-box">
      <p class="acct-line"><b>아이디</b><span>${esc(USER?.email || mockEmail || savedMail() || "—")}</span></p>
      <p class="acct-line"><b>새 비밀번호 설정</b><button type="button" class="sub" data-do="pw-open">변경</button></p>
      </div>
      ${pwDone}
    </section>
    ${linksHTML()}
    <form id="bizform" novalidate>
      <h2 class="sub-h">소식 받기</h2>
      <div class="news-row">
        <label class="one"><input type="checkbox" name="news"${sBiz.news ? " checked" : ""}>${AGREE.find(([k]) => k === "news")[1]}</label>
        <button type="submit" class="main">저장</button>
      </div>
      ${msg}
    </form>
    ${inAccount() ? `<section class="sec links acct-out"><h2>회원 탈퇴</h2><p>탈퇴하면 계정과 올린 자료가 모두 지워지고, 다시 로그인할 수 없습니다. 같은 계정으로 EYEON 라인업도 함께 탈퇴됩니다.</p>${withdrawMsg ? `<p class="${withdrawMsg.bad ? "error" : "info"}" role="${withdrawMsg.bad ? "alert" : "status"}">${esc(withdrawMsg.text)}</p>` : ""}<button type="button" class="withdraw-btn" data-do="withdraw-open">탈퇴하기</button></section><section class="links mn-out"><button type="button" class="logout-btn" data-do="logout"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M14 4H5v16h9M10 12h10M17 8.5l3.5 3.5-3.5 3.5"/></svg>로그아웃</button></section>` : ""}
    ${pwModal}${withdrawOpen ? `<div class="pw-back"><div class="pw-modal" role="dialog" aria-modal="true" aria-labelledby="withdraw-title">
      <h2 id="withdraw-title">회원 탈퇴</h2>
      <p>계정과 올린 자료가 모두 지워지고 되돌릴 수 없습니다. 계속하려면 아래 칸에 <b>탈퇴합니다</b>라고 적어 주세요.</p>
      <form id="withdrawform" novalidate>
        <label class="f">확인 문구<input name="confirm" type="text" autocomplete="off"></label>
        ${withdrawMsg ? `<p class="${withdrawMsg.bad ? "error" : "info"}" role="${withdrawMsg.bad ? "alert" : "status"}">${esc(withdrawMsg.text)}</p>` : ""}
        <div class="pw-acts"><button type="submit" class="main">탈퇴하기</button><button type="button" class="sub" data-do="withdraw-close">취소</button></div>
      </form></div></div>` : ""}</div></div>`;
}
// 로그인 방법: 지금 쓰는 것과 더 연결할 수 있는 것
let linkMsg = null; // 연결 결과 안내 { text, bad }. 한 번만 보여 줌
function showLink(text, bad) {
  const at = view === "link" || linkFrom === "link" ? "link" : "biz";
  linkFrom = "";
  if (at === "biz" && view !== "biz") openBiz();
  linkMsg = { text, bad }; look(at);
  document.querySelector("#full .links")?.scrollIntoView({ block: "center" });
}
function linksHTML() {
  const on = USER ? linked() : ["email"], msg = linkMsg;
  linkMsg = null;
  const row = (k, mark, name, hide) => `<li data-link-row="${k}"${hide ? " hidden" : ""}>${mark}<b>${name}</b>${on.includes(k) ? `<button type="button" class="linked" disabled>연결됨</button>` : `<button type="button" data-link="${k}" aria-label="${name} 연결하기">연결하기</button>`}</li>`;
  return `<section class="sec links"><h2>로그인 방법</h2><p>연결해 두면 어느 방법으로 로그인해도 같은 작업실이 열립니다.</p>
    <ul>${[["kakao", KAKAO_MARK], ["google", GOOGLE_MARK]].map(([k, m]) => row(k, m, SNS_NAME[k], !social.includes(k) && !on.includes(k))).join("")}</ul>
    ${msg ? `<p class="${msg.bad ? "error" : "info"}" role="${msg.bad ? "alert" : "status"}">${esc(msg.text)}</p>` : ""}</section>`;
}
// 이메일 가입을 마친 직후: 카카오·Google 연결 (건너뛰어도 됨)
function linkPageHTML() {
  return `<div class="auth"><div class="auth-card login-card"><h1>가입이 끝났습니다</h1><p class="lead">카카오나 Google을 연결해 두면 다음부터 바로 로그인할 수 있습니다.</p>${linksHTML()}
    <p class="acts"><button type="button" class="main" data-do="link-done">계속하기</button></p><p class="note">나중에 "업체 정보"에서 연결해도 됩니다.</p></div></div>`;
}
function linkSocial(button) {
  if (!USER) return showLink("화면 시안이라 연결되지 않습니다.");
  const form = document.querySelector("#bizform");
  const same = !form || !!new FormData(form).get("news") === !!sBiz.news;
  if (!same && !confirm("저장하지 않은 업체 정보가 사라집니다. 계속할까요?")) return;
  button.disabled = true;
  socialLink(button.dataset.link);
}
function submitBiz(form) {
  sBiz = { news: !!new FormData(form).get("news") };
  sError = sInfo = "";
  if (!USER) { sInfo = "화면 시안이라 저장되지 않습니다."; return look("biz"); }
  form.querySelector("[type=submit]").disabled = true;
  saveBiz();
}
// 안경원(위탁업체 사장님) 화면 11~14. 값은 지어낸 예시입니다 (가상 안경원 "담빛안경원", 가상 브랜드 "무영").
// 강점·고객 문구는 apps/web/templates/summary_card_example_v1.json과 같습니다. 샘플 문의 제출은 아직 연결하지 않았습니다.
const RETAIL_MENU = [["11", "매장 정보"], ["12", "받은 제안"], ["13", "맞는 브랜드"], ["14", "제품 보기·샘플 문의"]];
const RETAIL_STRENGTHS = [
  ["렌즈를 뺀 무게가 가볍다는 점을 강점으로 봅니다.", "product.weight_g"],
  ["다리가 잘 휘어 편하게 맞는다고 제품 글에 적혀 있습니다.", "product.materials, brand.fit_note"],
  ["2005년부터 대구에서 안경테를 만들어 왔다는 점입니다.", "brand.founded_year, brand.story"],
];
const RETAIL_CUSTOMER = "안경을 오래 쓰는 사람";
const retailTab = (screen) => (RETAIL_MENU.find(([k]) => screen === `retail:${k}`) || RETAIL_MENU[0])[0];
function renderRetailSide(screen) {
  const at = screen === "biz" ? "" : retailTab(screen);
  $(".side nav").innerHTML = RETAIL_MENU.map(([k, t]) => `<button type="button" data-look="retail:${k}"${k === at ? ' aria-current="page"' : ""}>${t}</button>`).join("")
    + (USER ? `<button type="button" data-do="biz"${screen === "biz" ? ' aria-current="page"' : ""}>계정 관리</button>` : "");
}
function retailHTML(screen) {
  const at = retailTab(screen);
  const sec = (k, head, body) => `<section class="wide" data-retail="${k}"${k === at ? "" : " hidden"}><div class="head"><h1>${head}</h1><span class="state">예시 값</span></div>${body}</section>`;
  const why = RETAIL_STRENGTHS.map(([t]) => `<li>${esc(t)}</li>`).join("");
  return [
    sec("11", "매장 정보", `<p class="tip">여기 적은 내용으로 맞는 브랜드를 찾습니다. 담빛안경원 (가상 안경원)입니다.</p>
      <ul class="designs shops"><li><div><small>매장 이름</small><strong>담빛안경원</strong><span>(가상, 시연용)</span></div>
      <ul><li>지역: 국내</li><li>주 고객: 40대 이상</li><li>가격대: 고가</li><li>매장 성격: 착용감 상담 안경 전문점 (기능)</li></ul></li></ul>
      <p class="tip" style="margin-top:24px">위치 정보는 아직 없습니다 [확인 필요].</p>`),
    sec("12", "받은 제안", `<p class="tip">브랜드가 보낸 제안입니다. 내용을 보고 샘플을 문의할 수 있습니다.</p>
      <ul class="designs shops"><li><div><small>예시 제안</small><strong>무영 (가상 브랜드)</strong><span>맞는 고객: ${esc(RETAIL_CUSTOMER)}</span></div>
      <ul>${RETAIL_STRENGTHS.map(([t, ev]) => `<li>${esc(t)} <small>(근거: ${esc(ev)})</small></li>`).join("")}</ul>
      <span>공급 조건과 납기는 브랜드가 정한 뒤 보입니다.</span></li></ul>`),
    sec("13", "맞는 브랜드", `<p class="tip">매장 성격(기능, 40대 이상)에 맞춰 골랐습니다. 이유를 함께 보여 줍니다.</p>
      <ul class="designs shops"><li class="on"><div><strong>무영 (가상 브랜드)</strong></div>
      <ul>${why}</ul><button type="button" class="main" data-look="retail:14">제품 보기</button></li></ul>`),
    sec("14", "제품 보기와 샘플 문의", `<p class="tip">값은 브랜드가 정한 제품 정보입니다.</p>
      <ul class="designs shops"><li><div><small>시연용 제품</small><strong>M-07</strong></div>
      <ul><li>렌즈 폭 / 코 다리 / 다리 길이: 48 / 21 / 145 mm</li><li>무게: 14 g (렌즈 뺀 값)</li>
      <li>소재: 앞테 순티타늄, 다리 베타티타늄, 코받침 실리콘</li><li>색상: 블랙</li><li>샘플: 유료</li></ul></li></ul>
      <div class="wide" style="max-width:520px;padding:32px 0 0"><h2>샘플 문의</h2>
      <label class="f"><span>담당자 이름</span><input name="contact" placeholder="예: 홍길동"></label>
      <label class="f" style="margin-top:18px"><span>연락처</span><input name="tel" placeholder="010-0000-0000"></label>
      <p style="margin-top:24px"><button type="button" class="main" disabled>문의 보내기</button> <span class="note">제출은 아직 연결되지 않았습니다 (서버 연결 전)</span></p></div>`),
  ].join("");
}
// 로그인한 뒤: 브랜드 정보가 없으면 4번(브랜드 정보)부터, 있으면 3번(내 작업실)으로
// 로그인하면 바로 내 작업실(대시보드)로. 브랜드 정보가 아직 없으면 브랜드 정보부터 (12/17: 로그인해도 첫 소개 화면에 머물러 로그인이 안 된 것처럼 보였음)
function afterLogin() { if (!authOn) mockIn = true; if (askLink) return look("link"); if (sMode === "login") sMode = "signup"; if (hasBrand()) { WS.open = ""; return look("list"); } brandThenNew = true; look("brand"); }
