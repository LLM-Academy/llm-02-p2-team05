// 대화 없이 넓게 쓰는 화면: 첫 화면, 내 작업실, 브랜드·제품 정보, 판매처, 카탈로그, 내보내기, 판매처 담당자 화면.
// 상태(S)와 공통 함수는 studio.js에 있습니다.

const sampleOf = () => (!S.photo && Object.hasOwn(SAMPLES, S.a.photo || "") ? samplePhoto(S.a.photo) : "");
// 올린 사진, 예시 사진, 둘 다 없으면 그림
const productImage = (alt = `${S.a.name || "제품"} 사진`) => {
  const real = sampleOf();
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
const FEATURES = [
  ["파일로 정보 채우기", "카탈로그 PDF나 엑셀, 사진을 올리면 AI가 읽어서 칸을 채웁니다.", 'data-do="new"', "파일 올리기", "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"],
  ["착샷 만들기", "안경 사진 한 장으로 모델 착용샷과 제품컷을 만듭니다.", 'data-look="wear"', "착샷 만들기", "M2 10h4a4 4 0 0 1 4 4 4 4 0 0 1-8 0zM14 14a4 4 0 0 1 4-4h4v4a4 4 0 0 1-8 0zM10 13q2-2 4 0"],
  ["판매처 추천", "안경과 가격대, 손님에 맞는 판매처를 이유와 함께 골라 줍니다.", 'data-do="feat-shop"', "추천 받기", "M4 9l2-5h12l2 5M5 9v11h14V9M4 9h16M10 20v-6h4v6"],
  ["상세페이지·카탈로그", "판매처에 맞는 글을 쓰고, 말로 고치고, 승인하면 보냅니다.", 'data-do="feat-page"', "홍보물 만들기", "M4 4h16v16H4zM4 10h16M10 10v10"],
];
const featuresHTML = () => `<ul class="feats">${FEATURES.map(([t, x, at, go, d]) => `<li><button type="button" ${at}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><strong>${t}</strong><span>${x}</span><em>${go}</em></button></li>`).join("")}</ul>`;
// 첫 화면 구성: 안경 사진 → 만든 이유 → 눌러 보는 창 → 숫자 → 무엇을 만들까요 → 주요 기능 세 가지 → 마지막 권유
// 이용 순서, 주요 기능 전체, 자주 묻는 질문은 따로 페이지(?p=steps|can|faq)로 봅니다
// 화면 그림(assets/home_*.webp)은 예시 화면(?screen=)을 찍은 것입니다. 업체·제품 이름과 문구는 모두 지어낸 예시입니다.
const checkList = (items) => `<ul class="hv-check">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;

// 눌러 보는 창: 가격대와 나이대를 고르면 예시 판매처 순서와 보낼 첫 화면이 바뀝니다. 저장하지 않습니다.
let hv = { name: "무영 M-07", price: "mid", age: "young", asked: ["mid", "young"], shop: "" };
const HV_PAGE = { // 판매처마다 먼저 보여 줄 말
  s1: ["앞테는 순티타늄,<br>다리는 베타티타늄", "소재와 탄성을 먼저 보여 줍니다."],
  s2: ["하루 종일 가벼운<br>14g 티타늄", "렌즈 빼고 14g. 무게를 먼저 보여 줍니다."],
  s3: ["가볍고 편한<br>오벌 안경테", "크기와 무게를 먼저 보여 줍니다."],
};
const hvChips = (key, list) => `<div class="hv-chips">${list.map(([v, t]) => `<button type="button" data-hv="${key}:${v}" aria-pressed="${hv[key] === v}">${t}</button>`).join("")}</div>`;
function hvShops() {
  const [price, age] = hv.asked, fit = (s) => [s.price === price, s.ages.includes(age)];
  return demoMarket().shops.map((s) => ({ ...s, fit: fit(s) })).sort((a, b) => b.fit.filter(Boolean).length - a.fit.filter(Boolean).length);
}
function hvResultHTML() {
  const shops = hvShops(), now = shops.find((s) => s.id === hv.shop) || shops[0], [head, why] = HV_PAGE[now.id];
  const line = (ok, yes, no) => `<span${ok ? ' class="yes"' : ""}>${ok ? yes : no}</span>`;
  return `<h3>맞는 판매처</h3>
    <div class="hv-picks">${shops.map((s) => `<button type="button" data-hv="shop:${s.id}" aria-pressed="${s === now}"><b>${s.name}</b><small>안경원 · ${s.area}</small>${line(s.fit[0], "가격대가 맞습니다", "가격대는 다릅니다")}${line(s.fit[1], "주 손님이 같습니다", "주 손님은 다릅니다")}</button>`).join("")}</div>
    <h3>${now.name}에 보낼 첫 화면</h3>
    <div class="hv-first"><img src="${samplePhoto("sample", 900)}" alt=""><div><strong>${head}</strong><p>${esc(hv.name.trim() || "제품 이름")}. ${why}</p></div></div>`;
}
const hvDemoHTML = () => `<section class="hv-demo" aria-labelledby="hv-demo-t"><div class="hv-win">
    <p class="hv-bar">예시 화면 · 눌러 보세요</p>
    <div class="hv-app">
      <div class="hv-in"><h2 id="hv-demo-t">제품 정보</h2><img src="${samplePhoto("sample", 900)}" alt="무영 M-07 안경">
        <label for="hv-name">제품 이름</label><input id="hv-name" maxlength="24" value="${esc(hv.name)}" autocomplete="off">
        <p class="hv-lab">가격대</p>${hvChips("price", PRICES)}
        <p class="hv-lab">손님 나이대</p>${hvChips("age", TARGETS)}
        <button type="button" class="main" data-hv="ask">판매처 추천 받기</button></div>
      <div class="hv-out" aria-live="polite">${hvResultHTML()}</div>
    </div></div></section>`;

// 흐르는 띠. 출처는 팀 조사 자료(대구안경홈페이지_메인_v5)에 적힌 그대로입니다.
const HV_NUMS = [["약 70%", "전국 안경 제조업체 중 대구", "이코노미스트 2026.7"], ["63%", "전국 안경테 수출 중 대구", "매일신문 2025.3"], ["90.1% → 79.8%", "줄어드는 OEM 비중", "매일신문 2025.3"], ["15.7% → 20.6%", "늘어나는 자체 브랜드 판매", "매일신문 2025.3"], ["85.9%", "10인 이하 소공인", "매일신문 2020.11"]];
const HV_WORDS = ["파일로 정보 채우기", "착샷 만들기", "판매처 추천", "상세페이지", "영문 카탈로그", "말로 고치기", "보낼 글", "링크와 QR", "PDF", "안경원", "패션몰", "종합몰"];
function hvBand(items, back) { // 같은 묶음을 네 번 이어 끊기지 않게. 화면 읽기에는 첫 묶음만
  const li = items.map((x) => `<li>${x}</li>`).join("");
  return `<div class="hv-track${back ? " hv-back" : ""}">${[0, 1, 2, 3].map((i) => `<ul${i ? ' aria-hidden="true"' : ""}>${li}</ul>`).join("")}</div>`;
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
  ["착샷의 모델은 실제 사람인가요?", "AI로 만든 가상 인물입니다. 안경은 대표님이 올린 실제 제품 사진을 씁니다."],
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
function homeLeave() { homeOff?.(); hvBack = 0; if (hvPage()) history.pushState(null, "", hvURL("")); }
addEventListener("popstate", () => {
  if (shared || location.hash) return;
  if (!document.querySelector(".home")) look("home");
  hvShow(hvPage() ? 0 : hvBack);
});

function homeWhyHTML() {
  return `<section class="hv-sec" id="h-why" aria-labelledby="hv-why-t"><div class="hv-why"><div><p class="hv-small">만든 이유</p><h2 id="hv-why-t">현장에서 들은 이야기</h2><p class="hv-lead">안경을 만드는 분들이 신문 인터뷰에서 하신 말씀입니다.</p></div>
    <div class="hv-arrows"><button type="button" data-hv="voice:-1" aria-label="이전 이야기">←</button><button type="button" data-hv="voice:1" aria-label="다음 이야기">→</button></div></div>
    <ul class="hv-voices" tabindex="0" aria-label="현장 이야기">${HV_VOICES.map(([who, said, src]) => `<li><p>${who}</p><blockquote>“${said}”</blockquote><small>${src}</small></li>`).join("")}</ul></section>`;
}

// 주요 기능 세 가지에 쓰는 작은 그림: 안경원, 맞음 표시, 편지, 보내기
const HV_ART = {
  shop: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#efede8" d="M8 20h32v21H8z"/><path fill="#111" d="M4 7h8v13a4 4 0 0 1-8 0zM20 7h8v13a4 4 0 0 1-8 0zM36 7h8v13a4 4 0 0 1-8 0z"/><path fill="#bca060" d="M12 7h8v13a4 4 0 0 1-8 0zM28 7h8v13a4 4 0 0 1-8 0z"/><path fill="#fff" d="M12 26h14v10H12z"/><path fill="#111" d="M30 26h7v15h-7z"/><g fill="none" stroke="#111" stroke-width="1.5"><circle cx="16" cy="31" r="2.4"/><circle cx="22" cy="31" r="2.4"/><path d="M18.4 31h1.2"/></g></svg>',
  ok: '<svg class="hv-ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#bca060"/><path d="M7 12.4l3.4 3.4L17 9" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mail: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="10" width="40" height="29" rx="4" fill="#111"/><path d="M10 5h28v21l-14 9-14-9z" fill="#efede8"/><path d="M4 18l20 13 20-13v17a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#bca060"/><g fill="none" stroke="#111" stroke-width="1.6"><circle cx="19" cy="14" r="3.6"/><circle cx="29" cy="14" r="3.6"/><path d="M22.6 14h2.8"/></g></svg>',
  send: '<svg class="hv-send" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5L21 3l-6 18-3.6-7.4z" fill="#bca060"/><path d="M21 3l-9.6 10.6" stroke="#111" stroke-width="1.4"/></svg>',
};

function homeLowerHTML(start) {
  const head = (id, small, title, lead) => `<div class="hv-head">${small ? `<p class="hv-small">${small}</p>` : ""}<h2 id="${id}">${title}</h2>${lead ? `<p class="hv-lead">${lead}</p>` : ""}</div>`;
  const shot = (file, alt) => `<img src="assets/home_${file}.webp" alt="${alt}" loading="lazy">`;
  return `
  <section class="hv-nums" aria-labelledby="hv-nums-t"><h2 id="hv-nums-t">대구 안경, 숫자로 보면</h2><p class="hv-lead">기술은 있는데, 맞는 판매처와 보낼 자료가 부족합니다.</p>
    <div class="hv-band">${hvBand(HV_NUMS.map(([n, t, s]) => `<strong>${n}</strong>${t}<small>${s}</small>`))}${hvBand(HV_WORDS, true)}</div></section>

  <section class="hv-sec hv-mist" id="h-make" aria-labelledby="h-feats">${head("h-feats", "", "무엇을 만들까요?")}${featuresHTML()}</section>

  <section class="hv-sec hv-mist" id="h-best" aria-labelledby="hv-best-t">${head("hv-best-t", "주요 기능", "판매처 찾기부터<br>상세페이지까지, 한 번에")}
    <div class="hv-three">
      <div class="hv-half"><div class="hv-vis hv-talk"><p class="me">10만 원대, 20~30대 안경이에요</p><p class="hv-pic">${HV_ART.shop}<span><small>잘 맞는 판매처</small>솔결안경</span>${HV_ART.ok}</p><p class="hv-pic hv-dim">${HV_ART.shop}<span>오름안경원</span></p></div><h3>맞는 판매처 추천</h3><p>가격대와 손님 나이대를 보고 골라 드립니다.</p></div>
      <div class="hv-half"><div class="hv-vis hv-talk"><p class="me">다리가 잘 휘어서 안 부러져요</p><p><small>손님이 읽는 문장</small>다리 탄성이 좋아 편하게 휘어집니다</p></div><h3>말로 고치기</h3><p>평소 말투로 말하면 그 부분만 바뀝니다.</p></div>
      <div class="hv-half"><div class="hv-vis hv-talk"><p class="hv-pic hv-mail">${HV_ART.mail}<span><small>솔결안경에 보낼 글</small>안녕하세요, 사장님.<br>무영 M-07을 소개합니다</span></p><p class="me hv-pic">승인하고 보내기${HV_ART.send}</p></div><h3>보낼 글까지 준비</h3><p>확인하고 승인한 것만 보냅니다.</p></div>
    </div>
    <p class="hv-more"><button type="button" class="sub" data-hv="page:can">주요 기능 모두 보기</button></p></section>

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
    <div class="hv-card"><div><h3>착샷 만들기</h3><p>안경 사진 한 장으로 모델 착용샷과 제품컷을 만듭니다.</p>${checkList(["AI로 만든 가상 모델", "나이대와 분위기에 맞는 모델 선택", "상세페이지에 바로 넣기"])}</div>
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

  <section class="hv-end"><img src="assets/hero_eyewear.jpg" alt="" loading="lazy"><h2>손님도 바이어도<br>눈여겨보는 안경으로</h2><p>안경 사진 한 장으로 지금 시작해 보세요.</p><p class="acts">${start}</p></section>`;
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
    if (key === "ask") { hv.asked = [hv.price, hv.age]; hv.shop = ""; } else hv[key] = v;
    if (key === "price" || key === "age") return home.querySelectorAll(`[data-hv^="${key}:"]`).forEach((x) => x.setAttribute("aria-pressed", x === b));
    const out = home.querySelector(".hv-out");
    out.innerHTML = hvResultHTML();
    out.classList.toggle("hv-new", key === "ask");
    if (key === "shop") out.querySelector(`[data-hv="shop:${v}"]`).focus();
  };
  const type = (e) => { if (e.target.id === "hv-name") hv.name = e.target.value; };
  show(0);
  play();
  eye.observe(home.querySelector(".hv-screen"));
  home.addEventListener("click", press);
  home.addEventListener("input", type);
  homeOff = () => { clearTimeout(timer); eye.disconnect(); homeOff = null; };
}

function homeHTML() {
  const start = `<button type="button" class="main" data-do="start">시작하기</button>`;
  const now = hvPage();
  return `<div class="home" data-page="${now}">
    <section class="intro"><img class="hero-photo" src="assets/hero_eyewear.jpg" width="1672" height="941" alt="검정 아세테이트와 금색 금속테로 된 안경" fetchpriority="high">
      <div class="words"><span class="hv-badge">대구의 안경 브랜드를 위해</span><h1><span class="l1">안경은 대표님이,</span><br><span class="l2">판매처는 EyeOn이</span></h1><p>맞는 판매처와 보낼 상세페이지까지 한 번에 찾아 드립니다.</p><p class="acts">${start}<button type="button" class="sub" data-do="demo">예시로 해 보기</button></p></div>
    </section>
    ${homeWhyHTML()}
    ${hvDemoHTML()}
    ${homeLowerHTML(start)}
    <footer><span>EyeOn 아이온 <button type="button" class="link" data-look="about">EyeOn 소개</button></span><span>LLM Academy 2기 프로젝트 2, 5팀. 지금은 시험 중인 화면입니다. 제품 사진은 Unsplash의 무료 사진이고, 첫 화면 안경 사진과 결과물 예시 그림, 모델은 AI로 만든 예시 이미지이며 예시 업체는 지어낸 것입니다.</span></footer>
    <div class="hv-dock"><nav class="hv-nav" aria-label="첫 화면 메뉴">${HV_NAV.map(([k, t]) => `<button type="button" data-hv="page:${k}"${k ? (k === now ? ' aria-current="page"' : "") : (now ? "" : " hidden")}>${t}</button>`).join("")}</nav></div>
  </div>`;
}

/* 메뉴: 왼쪽은 하는 일 6가지, 위쪽은 지금 만드는 제품과 순서 */
const MENU = [["list", "내 작업실"], ["asks", "받은 문의"], ["brand", "브랜드 정보"], ["form", "제품 정보"], ["page", "제품 상세페이지"], ["book", "카탈로그"], ["wear", "착샷 만들기"]];
const STEPS = [["form", "정보 적기"], ["info", "정보 확인"], ["type", "유형 고르기"], ["page", "홍보물 확인·수정"], ["shop", "판매처 고르기"], ["share", "내보내기"]];
let goal = ""; // 상세페이지나 카탈로그를 눌렀지만 앞 단계가 남아 먼저 하는 중
function goMake(kind) {
  if (!started(S)) { const i = DB.items.findIndex(started); if (i >= 0) { DB.at = i; S = DB.items[i]; } }
  S.tab = kind; goal = canOpen("page") ? "" : kind;
  if (!goal) return act("page");
  go(confirmed() && hasMinimum() ? "type" : started(S) && S.step !== "form" ? "info" : "form");
}
function renderSide(screen) {
  const making = !["list", "asks", "brand", "wear", "biz"].includes(screen), step = { buyer: "share", more: "share" }[screen] || screen;
  const at = !making ? screen : goal || (["page", "share"].includes(step) ? (screen === "more" ? "book" : tabNow()) : "form");
  const to = { form: "data-step", page: "data-make", book: "data-make", biz: "data-do" };
  $(".side nav").innerHTML = [...MENU, ...(USER || demo ? [["biz", "업체 정보"]] : [])].map(([k, t]) => `<button type="button" ${to[k] || "data-look"}="${k}"${k === at ? ' aria-current="page"' : ""}>${k === "asks" ? asksLabel() : t}</button>`).join("");
  // 끝낸 단계(✓): 다음 단계로 넘어갈 조건을 채운 것
  const done = { form: confirmed() || hasMinimum(), info: confirmed(), type: !!S.kind, shop: approved() && shopDone(), page: approved(), share: false };
  const items = DB.items.map((p, i) => [p, i]).filter(([p]) => started(p) || p === S), name = (p) => esc(p.a.name || "새 제품");
  const which = items.length > 1 ? `<select aria-label="제품 고르기">${items.map(([p, i]) => `<option value="${i}"${p === S ? " selected" : ""}>${name(p)}</option>`).join("")}</select>` : `<b>${name(S)}</b>`;
  $(".steps").hidden = !making;
  $(".steps").innerHTML = `<p class="crumb">${which}</p><ol class="top-steps">${STEPS.map(([k, t]) => `<li><button type="button" data-step="${k}"${k === step ? ' aria-current="step"' : ""}${done[k] && k !== step ? ' class="done"' : ""}${canOpen(k) ? "" : " disabled"}>${t}${done[k] && k !== step ? '<span class="sr"> (끝냄)</span>' : ""}</button></li>`).join("")}</ol>${goal ? `<p class="goal">${goal === "book" ? "카탈로그를" : "상세페이지를"} 만들려면 이 단계를 먼저 해 주세요.</p>` : ""}`;
  if (innerWidth <= 820) for (const x of document.querySelectorAll(".steps [aria-current], .side [aria-current]")) x.scrollIntoView({ block: "nearest", inline: "center" });
}

/* 내 작업실 */
function listHTML() {
  const items = DB.items.map((p, i) => [p, i]).filter(([p]) => started(p));
  const brandLeft = BRAND.filter((k) => DB.brand[k] === undefined);
  const state = (p) => withProduct(p, () => {
    const left = ORDER.filter(isOpen).length;
    if (!confirmed()) return S.step === "form" ? ["정보 입력 중", "이어서 적기", "form"] : left ? [`질문 ${left}개 남음`, "이어서 답하기", "info"] : ["내용 확인 필요", "확인하기", "info"];
    if (!S.kind) return ["유형 고르기 전", "유형 고르기", "type"];
    if (!approved()) return ["승인 전", "홍보물 보기", "page"];
    return shopDone() ? ["승인함", "내보내기", "share"] : ["판매처 고르기 전", "판매처 고르기", "shop"];
  });
  const cards = items.map(([p, i]) => {
    const [now, todo, step] = state(p), name = esc(p.a.name || "이름 없는 제품");
    const at = STEPS.findIndex(([k]) => k === step);
    return `<li><div class="pic">${withProduct(p, () => productImage())}</div><div class="what"><strong>${name}</strong><span class="state ${step}">${now}</span></div><small class="at">${STEPS.length}단계 중 ${at + 1}. ${STEPS[at][1]}</small>${p.kind ? `<small>${withProduct(p, () => esc(madeText()))}</small>` : ""}${p.ex ? "<small>예시 제품</small>" : ""}<div class="do"><button type="button" class="${step === "share" ? "sub" : "main"}" data-item="${i}" data-to="${step}" aria-label="${name} ${todo}">${todo}</button><button type="button" class="del" data-remove="${i}" aria-label="${name} 지우기">지우기</button></div></li>`;
  }).join("");
  return `<div class="banner"><img src="assets/hero_eyewear.jpg" width="1672" height="941" alt=""><h1>내 작업실</h1><button type="button" class="white" data-do="new">새 제품 등록</button></div><div class="wide">
    ${cards ? `<ul class="goods">${cards}</ul>` : `<div class="empty"><h2>아직 등록한 제품이 없습니다</h2><p>안경 정면 사진 한 장이면 시작할 수 있습니다.</p><p class="acts"><button type="button" class="main" data-do="new">새 제품 등록</button><button type="button" class="sub" data-do="demo">예시로 해 보기</button></p></div>`}
    ${cards && brandLeft.length ? `<div class="todo"><p><b>브랜드 정보를 채워 주세요.</b> 한 번만 적으면 모든 제품에 들어갑니다.</p><button type="button" class="sub" data-do="brand">채우기</button></div>` : ""}
    ${asksHTML()}</div>`;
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
  ["price", "합리적인 가격", "Fair prices", /가격|저렴|합리/],
  ["few", "적게 만들어 특별함", "Made in small batches", /적게|한정|소량/],
];
const TARGETS = [["young", "20~30대", "For people in their 20s and 30s"], ["middle", "40~50대", "For people in their 40s and 50s"], ["senior", "60대 이상", "For people 60 and over"], ["kids", "어린이·학생", "For kids and students"]];
const enOf = (list, v) => (list.find((x) => x[0] === v) || [])[2];
const BQ = () => [
  ["site", { ask: "브랜드 이름을 알려 주세요.", hint: "한글, 영어 모두 됩니다. 제품 이름 앞에 붙고, 상세페이지와 카탈로그에 들어갑니다.", chips: [["무영", "예시 이름 쓰기"]], parse: (t) => t.trim().slice(0, 30) || null, retry: "브랜드 이름을 적어 주세요. 예: 무영, 무영안경", place: "예: 무영 또는 무영안경", show: (v) => v }],
  ["motto", { ask: "우리 브랜드를 한 문장으로 말하면요? (가치)", hint: "브랜드 소개 맨 위에 크게 들어갑니다.", chips: MOTTOS, parse: (t) => t.trim().slice(0, 60) || null, retry: "한 문장으로 적어 주세요.", place: "예: 가볍고 편한 매일의 안경", show: (v) => (MOTTOS.find((x) => x[0] === v) || [, v])[1] }],
  ["target", { ask: "주로 어떤 손님이 사나요? (고객층)", hint: "판매처를 추천할 때 씁니다. 여러 개 골라도 됩니다.", chips: TARGETS, multi: true, parse: (t) => { const v = TARGETS.filter((x) => t.includes(x[1].slice(0, 2))).map((x) => x[0]); return v.length ? v : null; }, retry: "20~30대, 40~50대, 60대 이상, 어린이·학생 중에서 골라 주세요.", show: (v) => v.map((k) => label(TARGETS, k)).join(", ") }],
  ["story", { ...Q.story, ask: "브랜드를 짧게 소개해 주세요. (소개 글)", hint: "시작한 이야기나 자랑할 점을 편하게 적어 주세요.", place: "예: 쓰고 싶은 안경이 없어서 직접 만들었어요", show: (v) => (STORIES.find((x) => x[0] === v) || [, v])[1] }],
  ["strengths", { ask: "다른 브랜드와 다른 우리만의 강점을 골라 주세요.", hint: "여러 개 골라도 됩니다. 판매처를 추천할 때도 씁니다.", chips: STRENGTHS, multi: true, parse: (t) => { const v = STRENGTHS.filter((x) => x[3].test(t)).map((x) => x[0]); return v.length ? v : null; }, retry: "디자인, 착용감, 소재, 가격, 한정 생산 중에서 골라 주세요.", place: "예: 디자인이랑 착용감이요", show: (v) => v.map((k) => STRENGTHS.find((x) => x[0] === k)[1]).join(", ") }],
  ["quote", { ask: "손님에게 꼭 하고 싶은 말이 있나요?", hint: "대표님 한마디로 소개 아래에 들어갑니다. 예: 안경은 얼굴의 일부라고 생각합니다.", chips: [], parse: (t) => t.trim().slice(0, 120) || null, retry: "한두 문장으로 적어 주세요.", place: "하고 싶은 말을 편하게 적어 주세요", show: (v) => (v === "skip" ? "나중에 쓸게요" : v) }],
  ["year", { ...Q.year, ask: "브랜드는 몇 년에 시작했나요?", retry: "시작한 해를 숫자로 알려 주세요. 예: 2005" }],
  ["email", Q.email],
];
// 한 화면 카드형: 질문을 모두 보여 주고, 순서 없이 채우면 바로 저장합니다.
let bErr = {}, bLast = null, bSaved = false, bMore = false;
const BMAIN = ["site", "motto", "target", "story"]; // 순서도의 브랜드명, 가치, 고객층, 소개 글. 나머지는 '더 적기'에 접어 둡니다.
const bGet = (k) => { const v = k === "site" ? DB.site.name : DB.brand[k]; return Array.isArray(v) ? (v.length ? v : "") : v || ""; };
function setBrandField(k, raw) {
  const q = BQ().find(([x]) => x === k)[1];
  const hit = typeof raw === "string" && q.chips.find((c) => c[1] === raw.trim()); // 보기와 같은 글이면 그 보기로 (영문 문장을 씀)
  if (hit) raw = hit[0];
  const empty = Array.isArray(raw) ? !raw.length : !String(raw).trim();
  const v = empty ? null : Array.isArray(raw) || q.chips.some(([c]) => c === raw) ? raw : q.parse(String(raw).trim());
  if (!empty && !v) { bErr[k] = q.retry || "다시 적어 주세요."; return look("brand"); }
  delete bErr[k];
  if (k === "site") { DB.site.name = v || ""; delete DB.site.auto; }
  else if (!v) { delete DB.brand[k]; if (BRAND.includes(k)) DB.items.forEach((p) => delete p.a[k]); }
  else if (BRAND.includes(k)) setBrand(k, v); else DB.brand[k] = v;
  bLast = k; bSaved = true; save(); look("brand"); liveSoon();
}
function brandHTML() {
  const flash = bLast; bLast = null;
  const total = BMAIN.length, answered = BMAIN.filter((k) => bGet(k) && bGet(k) !== "skip").length;
  const optional = ["quote"];
  const card = ([k, q]) => {
    const val = bGet(k), picked = Array.isArray(val) ? val : [];
    const known = q.chips.some(([c]) => c === val), own = val && !known && !Array.isArray(val) ? val : "";
    const chips = ["site", "year", "email", "quote", "story"].includes(k) ? ""
      : `<div class="bf-chips" role="group" aria-label="${esc(q.cap || q.ask)}">${q.chips.map(([v, t]) => q.multi
        ? `<button type="button" data-btog="${k}" data-v="${esc(v)}" aria-pressed="${picked.includes(v)}">${esc(t)}</button>`
        : `<button type="button" data-bset="${k}" data-v="${esc(v)}" aria-pressed="${val === v}">${esc(t)}</button>`).join("")}</div>`;
    const input = q.multi ? ""
      : k === "quote" ? `<textarea name="quote" rows="2" maxlength="120" placeholder="${esc(q.place)}…">${val && val !== "skip" ? esc(val) : ""}</textarea>`
      : `<input name="${k}" type="${k === "email" ? "email" : "text"}"${k === "year" ? ' inputmode="numeric"' : ""}${k === "email" || k === "site" ? ' spellcheck="false"' : ""}${k === "email" ? ' autocomplete="email"' : ' autocomplete="off"'} value="${esc(k === "motto" ? own : k === "story" && known ? label(STORIES, val) : val)}" placeholder="${esc(chips ? "직접 쓰기" : q.place)}…">`;
    const done = val && val !== "skip";
    return `<div class="bf${done ? " done" : ""}" id="bf-${k}"><div class="bf-top"><label for="bfi-${k}">${esc(q.ask)}</label>${optional.includes(k) ? `<span class="bf-opt">선택</span>` : done ? `<span class="bf-ok" aria-label="채움">✓</span>` : ""}</div>
      ${q.hint ? `<p class="bf-hint">${esc(q.hint)}</p>` : ""}${chips}${input.replace("<input ", `<input id="bfi-${k}" `).replace("<textarea ", `<textarea id="bfi-${k}" `)}
      ${bErr[k] ? `<p class="bf-err" role="alert">${esc(bErr[k])}</p>` : ""}</div>`;
  };

  // 오른쪽: 브랜드 소개 미리보기. 아직 채우지 않은 곳은 빈 자리로 보여 줍니다.
  const b = DB.brand, ownTxt = (v) => `<span class="ko">${esc(v)}</span>`;
  const part = (k, html, empty) => `<div class="pv-${k}${flash === k ? " flash" : ""}">${html || `<span class="pv-empty">${empty}</span>`}</div>`;
  const motto = b.motto ? (enOf(MOTTOS, b.motto) ? esc(enOf(MOTTOS, b.motto)) : ownTxt(b.motto)) : "";
  const tale = b.story ? (enOf(STORIES, b.story) ? esc(enOf(STORIES, b.story)) : ownTxt(b.story)) : "";
  const who = b.target?.length ? `<p class="pv-meta">${b.target.map((k) => esc(enOf(TARGETS, k))).join(" · ")}</p>` : "";
  const tags = b.strengths?.length ? `<ul>${b.strengths.map((k) => `<li>${esc(enOf(STRENGTHS, k))}</li>`).join("")}</ul>` : "";
  const quote = b.quote && b.quote !== "skip" ? `<blockquote>${ownTxt(b.quote)}</blockquote>` : "";
  const meta = [b.year && `Since ${esc(b.year)}`, b.email && esc(b.email)].filter(Boolean).join(`<span aria-hidden="true"> · </span>`);
  const korean = [b.motto, b.story, b.quote].some((v) => v && v !== "skip" && !enOf(MOTTOS, v) && !enOf(STORIES, v));
  const site = bGet("site");

  return `<div class="wide brandchat"><div class="bc-head"><div><h1>브랜드 정보</h1><p>처음 한 번만 적으면 모든 제품에 들어갑니다. 비워 두어도 다음으로 갈 수 있습니다.</p></div>
      <p class="bc-saved" role="status">${bSaved ? "자동 저장됨 · " : ""}${total}개 중 ${answered}개 채움</p></div>
    ${readHTML()}
    <div class="bc"><form id="bcards" class="bcards" novalidate aria-label="브랜드 정보">${BQ().filter(([k]) => BMAIN.includes(k)).map(card).join("")}
        <details class="bmore" id="bmore"${bMore ? " open" : ""}><summary>더 적기 (선택)</summary><p class="bf-hint">우리만의 강점, 대표님 한마디, 시작한 해, 연락받을 이메일. 비워 두면 AI가 필요할 때 여쭤봅니다.</p>${BQ().filter(([k]) => !BMAIN.includes(k)).map(card).join("")}</details></form>
      <aside class="bc-peek" aria-label="브랜드 소개 미리보기"><p class="pv-cap"><span class="pv-dot" aria-hidden="true"></span>브랜드 소개 미리보기</p>
        <div class="pv-card"><div class="pv-body" lang="en">
            ${part("site", site ? `<b translate="no">${esc(site)}</b>` : "", "브랜드 이름")}
            ${part("motto", motto ? `<h2>${motto}</h2>` : "", "한 줄 철학")}
            ${part("target", who, "고객층")}
            ${part("story", tale ? `<p>${tale}</p>` : "", "시작한 이야기")}
            ${part("strengths", tags, "우리만의 강점")}
            ${quote ? part("quote", quote) : ""}
            ${part("year", meta ? `<p class="pv-meta">${meta}</p>` : "", "시작한 해 · 연락처")}
          </div></div>
        ${korean ? `<p class="pv-note">한국어로 직접 쓴 문장은 AI를 연결하면 영어로 옮깁니다.</p>` : ""}
        ${liveHTML()}${brandAiHTML()}</aside></div>
    <p class="acts next"><button type="button" class="main" data-do="brand-next">${brandThenNew ? "저장하고 다음" : "저장하고 작업실로"}</button></p></div>`;
}

// 4번 브랜드 정보: AI가 적은 내용을 이야기·주 고객·말투로 정리한 결과. 서버(AI)와 이으면 채웁니다. 지금은 비어 있습니다.
let BRAND_AI = null; // { story: 한 줄 이야기, who: 주 고객, tone: 말투, words: [말투 예시 낱말] }
function brandAiHTML() {
  const a = BRAND_AI, rows = [["story", "이야기"], ["who", "주 고객"], ["tone", "말투"]];
  const body = a
    ? `<dl class="bai-list">${rows.map(([k, t]) => `<div><dt>${t}</dt><dd>${esc(a[k] || "")}${k === "tone" && a.words?.length ? `<span class="bai-words">${a.words.map((w) => `<i>${esc(w)}</i>`).join("")}</span>` : ""}</dd></div>`).join("")}</dl>
      <p class="bai-foot">상세페이지와 영업 문구를 이 말투로 씁니다. 다르면 왼쪽 내용을 고쳐 주세요.</p>`
    : `<div class="bai-none"><b>아직 정리한 내용이 없습니다</b><p>왼쪽을 채우면 AI가 이야기, 주 고객, 말투로 정리해 여기에 보여 드립니다.</p><ul>${rows.map(([, t]) => `<li>${t}</li>`).join("")}</ul></div>`;
  return `<section class="bai" aria-labelledby="bai-t"><p class="pv-cap" id="bai-t"><span class="pv-dot" aria-hidden="true"></span>AI 정리</p><div class="bai-card">${body}</div></section>`;
}

/* 5. 제품 정보: 폼으로 먼저 받고, 빠진 것은 다음 화면(정보 확인)에서 대화로 묻습니다 */
const FORM = [
  ["사진", ["photo"]],
  ["사양", ["name", "type", "shape", "rim", "size", "material", "weight", "lenses", "colors"]],
  ["가격대", ["price"]],
  ["공급 조건", ["moq", "lead", "sample"]],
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
function formHTML() {
  const keys = FORM.flatMap((g) => g[1]).filter(needed), filled = keys.filter((k) => S.a[k] !== undefined).length;
  const card = (k) => {
    if (!needed(k)) return "";
    const q = Q[k], picked = Array.isArray(S.a[k]) ? S.a[k] : [];
    // 이름 칸: 브랜드 이름은 칸 밖에 고정 글씨로 두고, 칸 안에는 모델 이름만 보여 줍니다.
    const brand = k === "name" ? (DB.site.name || "").trim() : "";
    const val = brand && typeof S.a[k] === "string" && S.a[k].toLowerCase().startsWith(brand.toLowerCase() + " ") ? S.a[k].slice(brand.length + 1) : S.a[k];
    const chips = k === "photo"
      ? `<div class="bf-chips"><button type="button" data-do="upload">사진 올리기</button><button type="button" data-fset="photo" data-v="sample" aria-pressed="${val === "sample"}">예시 안경으로 해 보기</button></div>${shotsHTML()}`
      : q.chips.length ? `<div class="bf-chips" role="group" aria-label="${esc(q.cap)}">${q.chips.map(([v, t]) => q.multi
        ? `<button type="button" data-ftog="${k}" data-v="${esc(v)}" aria-pressed="${picked.includes(v)}">${esc(t)}</button>`
        : `<button type="button" data-fset="${k}" data-v="${esc(v)}" aria-pressed="${val === v}">${esc(t)}</button>`).join("")}</div>` : "";
    const chipVal = q.chips.some(([c]) => c === val);
    let input = TYPED.includes(k) ? `<input id="pf-${k}" name="${k}" type="text" autocomplete="off"${["weight", "moq", "lead"].includes(k) ? ' inputmode="numeric"' : ""} value="${val !== undefined && !chipVal ? esc(val) : ""}" placeholder="${esc(chips ? "직접 쓰기" : q.place)}…">` : "";
    if (k === "name") input = brand
      ? `<div class="pf-brand"><span translate="no">${esc(brand)}</span>${input}</div><p class="bf-hint">앞의 브랜드 이름은 브랜드 정보에서 가져옵니다. <button type="button" class="link" data-look="brand">브랜드 정보에서 바꾸기</button></p>`
      : input + `<p class="bf-hint">브랜드 정보에 브랜드 이름을 적으면 앞에 자동으로 붙습니다.</p>`;
    const hint = k === "name" ? "" : q.hint;
    const done = val !== undefined;
    return `<div class="bf${done ? " done" : ""}"><div class="bf-top"><label${input ? ` for="pf-${k}"` : ""}>${esc(q.ask)}</label>${done ? `<span class="bf-ok" aria-label="채움">✓</span>` : ""}</div>
      ${hint ? `<p class="bf-hint">${esc(hint)}</p>` : ""}${chips}${input}${fErr[k] ? `<p class="bf-err" role="alert">${esc(fErr[k])}</p>` : ""}</div>`;
  };
  const rows = keys.filter((k) => k !== "photo" && S.a[k] !== undefined).map((k) => `<li><span>${esc(Q[k].cap)}</span>${esc(show(k))}</li>`).join("");
  return `<div class="wide brandchat"><div class="bc-head"><div><h1>제품 정보</h1><p>아는 것만 적어 주세요. 빠진 것은 다음 단계에서 AI가 여쭤봅니다.</p></div>
      <p class="bc-saved" role="status">${keys.length}개 중 ${filled}개 채움</p></div>
    ${readHTML()}
    <div class="bc"><form id="pform" class="bcards" novalidate aria-label="제품 정보">${FORM.map(([t, ks]) => `<h2 class="pf-group">${t}</h2>${ks.map(card).join("")}`).join("")}</form>
      <aside class="bc-peek" aria-label="적은 내용"><p class="pv-cap"><span class="pv-dot" aria-hidden="true"></span>적은 내용</p>
        <div class="pv-card"><div class="pic">${productImage()}</div><div class="pv-body">${S.a.name ? `<b translate="no">${esc(S.a.name)}</b>` : `<span class="pv-empty">제품 이름</span>`}${rows ? `<ul class="pf-rows">${rows}</ul>` : `<span class="pv-empty">적은 내용이 여기에 모입니다</span>`}</div></div>
        ${liveHTML()}${foundHTML()}</aside></div>
    <p class="acts next"><button type="button" class="main" data-do="tidy">정리해 주세요</button></p></div>`;
}

// 5번 제품 정보: AI가 사진·올린 파일에서 찾은 정보. 서버(AI)와 이으면 채웁니다. 지금은 비어 있습니다.
let FOUND = []; // { key: 칸 이름(Q의 키), value: 칸에 넣을 값, text: 보여 줄 글, from: 어디서 찾았는지 }
function foundHTML() {
  const groups = [["사진에서", ["shape", "rim", "colors", "type"]], ["크기·소재", ["size", "material", "weight", "lenses"]], ["공급 조건", ["moq", "lead", "sample", "price"]]];
  const row = (f) => {
    const same = JSON.stringify(S.a[f.key]) === JSON.stringify(f.value);
    return `<li><span class="pf-cap">${esc(Q[f.key]?.cap || f.key)}</span><span class="pf-val">${esc(f.text)}<small>${esc(f.from)}</small></span>${same ? `<span class="pf-in" aria-label="넣음">넣음 ✓</span>` : `<button type="button" class="sub" data-fset="${f.key}" data-v="${esc(f.value)}">넣기</button>`}</li>`;
  };
  const body = FOUND.length
    ? groups.map(([t, ks]) => { const got = FOUND.filter((f) => ks.includes(f.key)); return got.length ? `<h3>${t}</h3><ul>${got.map(row).join("")}</ul>` : ""; }).join("") + `<p class="pf-foot">맞는 것만 넣어 주세요. 넣으면 왼쪽 칸에 채워집니다.</p>`
    : `<div class="pf-none"><b>아직 찾은 정보가 없습니다</b><p>사진이나 파일을 올리면 AI가 모양, 크기, 소재, 공급 조건을 찾아 여기에 보여 드립니다.</p></div>`;
  return `<section class="pfound" aria-labelledby="pfound-t"><p class="pv-cap" id="pfound-t"><span class="pv-dot" aria-hidden="true"></span>AI가 찾은 정보</p><div class="pf-card">${body}</div></section>`;
}

/* 6. 정보 확인: AI가 정리한 카드 한 장. 빠진 것은 카드 안 주황 상자에서 하나씩 묻습니다. */
const CARD = ["name", "type", "shape", "rim", "size", "material", "weight", "colors", "pride", "origin", "price"];
function infoHTML() {
  const ok = confirmed(), left = ORDER.filter(isOpen).length;
  const row = (k) => (S.a[k] === undefined ? "" : `<dt>${esc(Q[k].cap)}</dt><dd><button type="button" data-open="${k}" aria-label="${esc(Q[k].cap)} 다시 답하기">${esc(show(k))}</button></dd>`);
  const terms = ["moq", "lead", "sample"].filter((k) => S.a[k] !== undefined).map((k) => `${Q[k].cap} ${show(k)}`).join(" · ");
  const err = error ? `<p class="bf-err" role="alert">${esc(error)}</p>` : "";
  let box = "";
  if (S.follow.length) {
    const f = FOLLOW[S.follow[0]];
    box = `<div class="imiss"><strong><small>확인할 것</small>${esc(f.ask)}</strong><div class="bf-chips">${f.chips.map(([v, t]) => `<button type="button" data-qv="${esc(v)}">${esc(t)}</button>`).join("")}</div>${err}</div>`;
  } else if (S.cur) {
    const q = Q[S.cur], after = ORDER.find((k) => k !== S.cur && isOpen(k) && !S.skip.includes(k));
    const chips = q.chips.map(([v, t]) => `<button type="button" data-qv="${esc(v)}"${q.multi ? ` aria-pressed="${picked.includes(v)}"` : ""}>${esc(t)}</button>`).join("")
      + (q.multi && picked.length ? `<button type="button" class="pick-done" data-qv="done">${picked.length}개 선택 완료</button>` : "")
      + (["photo", "name"].includes(S.cur) ? "" : `<button type="button" class="later" data-qv="skip">나중에 답할게요</button>`);
    const typed = !["photo", "origin"].includes(S.cur) ? `<form id="qform" class="iask"><label class="sr" for="qtext">직접 쓰기</label><input id="qtext" type="text" autocomplete="off" placeholder="${esc(q.place || "직접 쓰기")}…"><button type="submit" class="sub">입력</button></form>` : "";
    box = `<div class="imiss"><strong><small>빠진 항목 ${left}개</small>${esc(q.ask)}</strong>${q.hint ? `<p class="bf-hint">${esc(q.hint)}</p>` : ""}<div class="bf-chips">${chips}</div>${typed}${err}${after ? `<p class="bf-hint">다음 질문: ${esc(Q[after].cap)}</p>` : ""}</div>`;
  } else if (!ok) {
    box = `<p class="inote">${left ? `답하지 않은 ${left}개는 빼거나 'Ask us'(문의 주세요)로 씁니다.` : "빠진 것이 없습니다."} 값을 누르면 다시 답할 수 있습니다.</p>`;
  }
  if (noKind()) box += `<p class="inote">종류를 고르지 않은 사진이 ${noKind()}장 있습니다. <button type="button" class="link" data-do="form">사진 종류 고르기</button></p>`;
  return `<div class="wide"><div class="head"><h1>정보 확인</h1></div><p class="tip">${ok ? "확인한 제품 정보입니다. 값을 누르면 고칠 수 있고, 고치면 한 번 더 확인합니다." : "AI가 적어 주신 내용을 이렇게 정리했습니다. 맞는지 봐 주세요."}</p>
    <div class="icard"><div class="pic">${productImage()}</div><div>
      <dl class="irows">${CARD.map(row).join("")}${terms ? `<dt>공급 조건</dt><dd>${esc(terms)}</dd>` : ""}</dl></div></div>${box}${sumCardHTML()}
    <p class="acts next"><button type="button" class="link" data-do="form">${ok ? "입력한 내용 고치기" : "틀린 곳이 있어요"} (5번으로)</button>${ok ? `<button type="button" class="main" data-step="type">유형 고르기</button>` : `<button type="button" class="main" data-do="confirm"${S.follow.length ? " disabled" : ""}>맞아요</button>`}</p></div>`;
}

/* 6. 요약 카드: 근거가 있는 강점 모두, 그 강점에 맞춰 꼭 넣을 내용, 맞는 고객, 빠진 것. 강점·고객은 AI(ai.js의 S.sum), 빠진 것은 답하지 않은 질문입니다. */
function sumCardHTML() {
  const x = S.sum, old = x && x.key !== copyKey(), facts = aiFacts(), left = ORDER.filter(isOpen);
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
/* 7. 유형 고르기: 안경 전문 / 패션몰 / 종합몰. AI가 하나를 추천하고 대표님이 고릅니다 (docs/agent/20261210_agent_plan_v3.md 3-3절, 4절 표). */
const KINDS = [
  ["optician", "안경 전문", "안경원, 안경 전문 멀티브랜드", "맞는 손님 → 공급 조건 → 착용감", "근거를 들어 쉽게", "샘플 제안 메시지", "승인하면 맞는 브랜드에 나옵니다"],
  ["fashion", "패션몰", "패션 플랫폼, 셀렉트숍, 편집숍", "디자인 → 색상 → 브랜드", "짧고 감각적으로, 사진을 크게", "입점 신청서용 소개 글", "나오지 않습니다"],
  ["general", "종합몰", "종합 대형몰, 펀딩 연계 스토어", "크기·소재 → 색상 → 공급 조건", "간결하게, 표 중심으로", "입점 신청서용 소개 글", "나오지 않습니다"],
];
let kindPick = "";
function typeHTML() {
  const ai = aiKind(), pick = kindPick || S.kind || ""; // ai: { pick, why, evidence, others: [{ kind, fit }] } (ai.js)
  const card = ([k, name, where, order, tone, send, note]) => `<li><button type="button" class="kd${pick === k ? " on" : ""}" data-do="kind-${k}" aria-pressed="${pick === k}">
      <span class="kd-top"><strong>${name}</strong>${ai?.pick === k ? `<span class="kd-ai">AI 추천</span>` : ""}</span>
      <span class="kd-where">${where}</span>
      <span class="kd-check" aria-hidden="true"></span>
            <dl><div><dt>앞에 오는 내용</dt><dd>${order}</dd></div><div><dt>글</dt><dd>${tone}</dd></div><div><dt>보내는 글</dt><dd>${send}</dd></div><div><dt>안경원 웹</dt><dd>${note}</dd></div></dl></button></li>`;
  const chosen = KINDS.find(([k]) => k === pick);
  return `<div class="wide kpage"><div class="head"><h1>유형 고르기</h1></div>
    <p class="tip">어떤 곳에 팔지 고르면 상세페이지의 순서와 말투가 정해집니다. ${ai ? "AI가 요약 카드를 보고 하나를 추천했습니다. 다른 것을 골라도 됩니다." : AI.busy.kind ? "" : "AI 추천이 아직 없습니다. 세 유형을 보고 직접 골라도 됩니다."}</p>
    ${AI.busy.kind ? busyHTML("AI가 요약 카드를 보고 맞는 유형을 고르고 있습니다.") : errHTML("kind")}
    ${ai ? `<div class="kd-why"><p><b>AI 추천: ${esc(KINDS.find(([k]) => k === ai.pick)?.[1] || "")}</b>${esc(ai.why)}${ai.evidence?.length ? `<small>근거: ${esc(ai.evidence.join(", "))}</small>` : ""}</p>${ai.others?.length ? `<ul>${ai.others.map((o) => `<li><b>${esc(KINDS.find(([k]) => k === o.kind)?.[1] || "")}</b>${esc(o.fit)}</li>`).join("")}</ul>` : ""}</div>` : ""}
    <ul class="kinds">${KINDS.map(card).join("")}</ul>
    <div class="kd-bar"><p>한 번에 한 유형만 만듭니다. 다른 유형도 원하면 나중에 같은 요약 카드로 다시 고를 수 있습니다.</p>
      <p class="acts"><button type="button" class="link" data-do="kind-skip">팔 곳이 이미 정해져 있어요</button><button type="button" class="main" data-do="kind-go"${chosen ? "" : " disabled"}>${chosen ? `${chosen[1]}용으로 만들기` : "유형을 골라 주세요"}</button></p></div></div>`;
}
/* 9. 판매처 고르기: 홍보물을 승인한 뒤, 고른 유형에 맞는 곳을 모두 맞는 순서로 (docs/agent/20261210_agent_plan_v3.md 3-5절. 처음 기획은 최대 3곳).
   안경원 웹에 매장 정보를 적은 안경원(MK.shops)이 있으면 그곳을, 없으면 가상 판매처를 보여 줍니다.
   가상 판매처는 docs/research/data/20261211_demo_retailers_v2.csv의 지어낸 값이며 실제 업체가 아닙니다. */
const MALLS = [
  { id: "R1", kind: "fashion", name: "소소편집숍", what: "패션 편집숍", price: ["low", "mid"], ages: ["young"], first: "착용 컷, 색상" },
  { id: "R3", kind: "fashion", name: "루아셀렉트", what: "고가 편집숍", price: ["high"], ages: ["young", "middle"], first: "만듦새, 소재" },
  { id: "R2", kind: "optician", name: "해온안경유통", what: "안경 체인 납품 유통", price: ["low", "mid"], ages: ["young", "middle"], first: "착용감, 무게, 납기" },
  { id: "R4", kind: "optician", name: "로하안경센터", what: "안경 전문점", price: ["high"], ages: ["middle", "senior"], first: "착용감, 부위 사진" },
  { id: "E1", kind: "optician", name: "눈결몰", what: "온라인 안경 전문몰", price: ["low", "mid"], ages: ["young", "middle"], first: "사양, 무게, 착용감" },
  { id: "R5", kind: "general", name: "아이모아몰", what: "온라인 종합몰", price: ["low", "mid"], ages: ["young", "middle"], first: "사양, 무게, 최소 주문" },
  { id: "E2", kind: "general", name: "한바구니몰", what: "온라인 종합몰", price: ["low", "mid"], ages: ["young", "middle"], first: "사양, 최소 주문" },
];
const STYLES = [["design", "디자인"], ["fit", "착용감"], ["material", "소재"], ["price", "가격"], ["few", "한정 생산"]];
const kindName = (p = S) => (KINDS.find(([k]) => k === p.kind) || ["", "판매처"])[1];
const madeText = () => `${kindName()}용`;
const shopDone = () => !!(S.shops?.length || S.shop || S.kind === "set"); // S.shop: 순서를 바꾸기 전에 저장한 제품
const myStyle = () => [...new Set([...(DB.brand.strengths || []), ...(["ti", "tiall"].includes(S.a.material) ? ["material"] : [])])];
const wants = () => ({ price: S.want?.price || S.a.price || "mid", ages: S.want?.age ? [S.want.age] : DB.brand.target?.length ? DB.brand.target : ["young"] });
let wantOpen = false; // "조건 바꾸기"를 펼쳤는지
// 유형에 맞는 후보. send: 안경원 웹에 있어 여기서 바로 보낼 수 있는 곳
function shopPool() {
  const real = MK.shops.map((x) => ({ id: x.id, kind: "optician", name: x.name, what: ["안경원", x.area].filter(Boolean).join(" · "), price: [x.price].filter(Boolean), ages: x.ages || [], first: "", send: true }));
  return [...real, ...MALLS.filter((x) => x.kind !== "optician" || !real.length)].filter((x) => S.kind === "set" || x.kind === S.kind);
}
// 규칙으로 고른 곳. AI가 고른 곳(ai.js의 aiShops)이 있으면 그 순서와 이유를 씁니다.
function shopPicks(ai = aiShops()) {
  const w = wants(), all = shopPool().map((x) => {
    const both = x.ages.filter((k) => w.ages.includes(k)), hit = { price: x.price.includes(w.price), age: both.length > 0 };
    return { ...x, both, hit, score: hit.price + hit.age };
  });
  const said = (ai?.picks || []).map((p) => { const x = all.find((y) => y.id === p.id); return x && { ...x, why: p.reason, unknown: p.unknown, fit: p.fit }; }).filter(Boolean);
  return said.length ? said : all.filter((x) => x.score).sort((x, y) => y.score - x.score).map((x) => ({ ...x, fit: x.score === 2 ? "잘 맞음" : "맞음" }));
}
const pickedShops = (list = shopPicks()) => (S.shops || []).filter((id) => list.some((x) => x.id === id));
function shopHTML() {
  const head = `<div class="head"><h1>판매처 고르기</h1></div>`;
  if (S.kind === "optician" && marketWaiting()) return `<div class="wide kpage spage">${head}<div class="tip">${busyHTML("안경원 목록을 불러오고 있습니다.")}</div></div>`;
  const w = wants(), ai = aiShops(), list = shopPicks(ai), on = pickedShops(list), n = on.length, real = !demo && list.some((x) => x.send);
  const fit = (ok, yes, no, list, vs) => vs.length ? `<span class="sp-fit${ok ? " ok" : ""}">${ok ? yes : no}<small>${esc(labels(list, vs))}</small></span>` : "";
  const card = (x) => {
    const got = on.includes(x.id), none = [!x.price.length && "가격대", !x.ages.length && "주 손님"].filter(Boolean);
    const unknown = x.unknown || [...none, ...(x.kind === "optician" ? ["찾는 스타일", "거래 조건"] : ["입점 조건", "수수료"])].join(", ");
    return `<li><button type="button" class="kd sp${got ? " on" : ""}" data-do="pick-${esc(x.id)}" aria-pressed="${got}">
      <span class="kd-top"><strong>${esc(x.name)}</strong>${x.fit ? `<span class="sp-level${x.fit === "잘 맞음" ? " high" : ""}">${esc(x.fit)}</span>` : ""}</span>
      <span class="kd-where">${esc(x.what)}</span>
      <span class="kd-check" aria-hidden="true"></span>
      <dl><div class="sp-why"><dt>맞는 이유</dt><dd>${x.why ? `<span>${esc(x.why)}</span>` : ""}${fit(x.hit.price, "가격대가 맞습니다", "가격대는 다릅니다", PRICES, x.price)}${fit(x.hit.age, "주 손님이 같습니다", "주 손님은 다릅니다", TARGETS, x.hit.age ? x.both : x.ages)}</dd></div>
        <div><dt>아직 모름</dt><dd>${esc(unknown)}</dd></div>
        <div><dt>보내는 방법</dt><dd>${x.send ? "여기서 바로 보냅니다" : "글과 파일을 받아 직접 보냅니다"}</dd></div></dl></button></li>`;
  };
  const chips = (k, t, opts, cur) => `<div><h2>${t}</h2><div class="bf-chips" role="group" aria-label="${t}">${opts.map(([v, name]) => `<button type="button" data-want="${k}" data-v="${esc(v)}" aria-pressed="${cur.includes(v)}">${esc(name)}</button>`).join("")}</div></div>`;
  return `<div class="wide kpage spage">${head}
    <p class="tip">승인한 홍보물을 보낼 곳을 골라 주세요. 여러 곳을 골라도 됩니다.${real ? "" : " 예시 판매처이며 실제 업체가 아닙니다."}</p>
    ${ai?.wait ? busyHTML("AI가 맞는 판매처를 고르고 있습니다.") : ""}
    <div class="sp-band"><p><b>${esc(S.a.name || "새 제품")}</b><span>${esc(madeText())}</span><span>${esc(label(PRICES, w.price))}</span><span>${esc(labels(TARGETS, w.ages))}</span></p><button type="button" class="link" data-do="want-open" aria-expanded="${wantOpen}">${wantOpen ? "조건 닫기" : "조건 바꾸기"}</button></div>
    ${wantOpen ? `<div class="sp-want">${chips("price", "가격대", PRICES, [w.price])}${chips("age", "주 고객", TARGETS, w.ages)}<div><h2>유형</h2><p>${esc(S.kind === "set" ? "정하지 않음" : kindName())} <button type="button" class="link" data-do="type">유형 바꾸기</button></p></div></div>` : ""}
    ${list.length ? `<ul class="kinds sp-${list.length}">${list.map(card).join("")}</ul>` : `<div class="empty"><h2>조건에 맞는 판매처가 없습니다</h2><p>위의 조건을 바꾸거나 다른 유형을 골라 주세요. 판매처를 고르지 않아도 링크와 PDF는 받을 수 있습니다.</p></div>`}
    <div class="kd-bar"><p>${list.length ? `맞는 곳 ${list.length}곳을 맞는 순서로 보여 드립니다. ` : ""}보낼 글은 다음 화면에서 준비합니다. 아직 아무것도 보내지 않습니다.</p>
      <p class="acts"><button type="button" class="link" data-do="page">홍보물 다시 보기</button><button type="button" class="main" data-do="shops-go"${n || !list.length ? "" : " disabled"}>${n ? `${n}곳에 보낼 글 쓰기` : list.length ? "보낼 곳을 골라 주세요" : "판매처 없이 내보내기"}</button></p></div></div>`;
}

/* 카탈로그 */
function bookHTML() {
  const t = pageText(), a = S.a;
  const qr = approved() ? qrSVG() : "";
  const pages = [
    `<section class="cover"><p>${esc(a.name || "Brand and model")}</p>${productImage()}${line(t.lead[0], t.lead[1], "h2")}</section>`,
    `<section>${line("The brand", "브랜드 이야기", "h3")}${t.maker.map((m) => line(m[0], m[1])).join("")}${a.origin === "ok" ? line("Country of Origin: Korea", "원산지: 한국") : ""}</section>`,
    `<section>${line("Key specs", "핵심 사양", "h3")}<dl>${t.specs}</dl></section>`,
    `<section>${line("Wholesale terms", "거래 조건", "h3")}<dl>${t.terms}</dl>${qr ? `<div class="code">${qr}${line("Scan for the full product page", "찍으면 상세페이지가 열립니다")}</div>` : `<p class="code wait">${S.photo ? "직접 올린 사진은 서버를 만든 뒤에 QR로 열 수 있습니다." : "승인하면 여기에 상세페이지 QR이 들어갑니다."}</p>`}<p class="mail">${a.email ? esc(a.email) : "Email address needed"}</p></section>`,
  ];
  return `<div class="book page" lang="en" style="${lookStyle(lookOf())}">${pages.join("")}</div>`;
}
const moreHTML = () => `<div class="wide ${S.korean ? "korean" : ""}">
    <div class="head"><h1>카탈로그</h1><label><input type="checkbox" id="korean" ${S.korean ? "checked" : ""}>한국어 뜻 함께 보기</label><button type="button" class="sub" data-do="share">내보내기로</button></div>
    <div class="more"><div class="book-box"><h2>영문 카탈로그 4쪽</h2>${viewHTML("book")}</div></div>
  </div>`;

/* 저장·공유 */
// QR이 촘촘해지지 않도록 이름표 없이 값만, 바이어에게 필요한 것만 담습니다.
const SENT = "name size material weight lenses colors craft pride origin year moq lead sample email story type shape rim".split(" ");
// 두 번째 칸([])은 착용 사진이 있던 자리입니다. 이미 보낸 링크와 모양을 맞추려고 둡니다.
const pack = (p) => [SENT.map((k) => (k === "story" && !STORIES.some((x) => x[0] === p.a.story) ? 0 : p.a[k] ?? 0)), [], [...[p.page.craftFirst, p.page.minimal, p.page.big].map(Number), 0, Number(!!p.page.short)], Object.hasOwn(SAMPLES, p.a.photo || "") ? p.a.photo : 0, ...packTail(p)];
function packTail(p) { // 없는 값은 빼서 링크를 짧게
  const tail = [packEdit(p)[0] || 0, p.copy && withProduct(p, copyNow) ? packCopy(p.copy) : 0, packLook(p)];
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

function shareHTML() {
  const list = checks(), local = /^(localhost|127\.|\[::1\]|$)/.test(location.hostname);
  const warn = list.length ? `<div class="warn"><strong>보내기 전에 확인할 것 ${list.length}개</strong><ul>${list.map(([k, text]) => (k ? `<li><button type="button" data-open="${k}">${esc(text)}</button></li>` : `<li>${esc(text)}</li>`)).join("")}</ul></div>` : "";
  if (!approved()) return `<div class="wide share"><div class="head"><h1>이대로 보내도 될까요?</h1></div>${warn}
    <div class="approve"><div class="mini" inert aria-hidden="true"><div>${viewHTML("page")}</div></div><div><p>대표님이 승인해야 링크와 QR, PDF가 나옵니다. 승인한 뒤 내용을 고치면 다시 승인받습니다.</p>
      ${S.photo ? `<label><input type="checkbox" name="rights">올린 사진은 우리가 써도 되는 사진입니다 (직접 찍었거나 허락받은 사진)</label>` : ""}
      <p class="acts"><button type="button" class="main" id="approve" data-do="approve"${S.photo ? " disabled" : ""}>보내도 됩니다</button><button type="button" class="sub" data-do="buyer">판매처 담당자 화면 보기</button><button type="button" class="sub" data-do="page">고치러 가기</button></p></div></div></div>`;
  const shops = pitchShops(), none = shops[0].id === "any", real = shops.filter((x) => x.send), qr = S.photo ? "" : qrSVG();
  const file = (kind, name, what, act) => `<li><div class="pt-thumb" inert aria-hidden="true"><div>${viewHTML(kind)}</div></div><div><h3>${name}</h3><p>${what}</p><button type="button" class="sub" data-do="${act}" aria-label="${name} PDF 받기">PDF 받기</button></div></li>`;
  return `<div class="wide kpage pt"><div class="head"><h1>영업 문구와 파일</h1></div>
    <p class="tip">${none ? "보낼 글과 파일을 준비했습니다." : "판매처마다 보낼 글을 준비했습니다."} 읽어 보고 고친 뒤 보내 주세요. 대표님이 누르기 전에는 아무것도 나가지 않습니다.</p>${warn}
    <div class="sp-band"><p><b>${esc(S.a.name || "새 제품")}</b><span>${esc(madeText())}</span>${none ? "" : `<span>고른 곳 ${shops.length}곳${real.length ? `, 보냄 ${real.filter((x) => sentTo(x.id)).length}곳` : ""}</span>`}</p><button type="button" class="link" data-do="shop">판매처 ${none ? "" : "다시 "}고르기</button></div>
    <div class="pt-grid"><section class="pt-main" aria-label="보낼 글">${pitchTextHTML(shops)}</section>
    <aside class="pt-files" aria-label="함께 보낼 파일"><h2>함께 보낼 파일</h2>
      <ul>${file("page", "상세페이지", "승인한 상세페이지", "pdf-page")}${file("book", "카탈로그", "같은 정보로 만든 책자", "pdf-book")}</ul>
      <p class="pt-tip">인쇄 창이 열리면 프린터에서 'PDF로 저장'을 고르세요.</p>
      <div class="pt-link"><h3>상세페이지 링크</h3>${S.photo || S.extra.length ? "<p>직접 올린 사진과 착샷은 링크에 담기지 않습니다. PDF로 보내 주세요.</p>" : `<p>받는 분은 로그인 없이 볼 수 있습니다. 나중에 내용을 고치면 링크도 새로 보내야 합니다.</p>${hasOwnPhotos() ? `<p class="caution">홍보물에 직접 올린 사진은 링크에서 빠집니다. 사진까지 보내려면 PDF를 쓰세요.</p>` : ""}${freeOn() ? `<p class="caution">QR에는 AI 디자인을 다 담을 수 없어 같은 내용이 기본 디자인으로 열립니다.</p>` : ""}`}${local && !S.photo ? `<p class="caution">지금은 이 컴퓨터에서만 열립니다.</p>` : ""}
        <p class="acts">${S.photo ? "" : `<button type="button" class="sub" data-do="copy-link">링크 복사하기</button>`}<button type="button" class="link" data-do="buyer">받는 분 화면 보기</button></p>
        ${S.photo ? "" : `<details><summary>QR 보기</summary>${qr ? `<div class="qr">${qr}</div>` : `<p>${edited("page") ? "직접 고친 내용이 많아 QR에 담지 못했습니다. 링크로 보내 주세요." : "인터넷에 연결하면 QR이 나옵니다."}</p>`}</details>`}</div></aside></div></div>`;
}

/* 바이어 페이지 */
const buyerHTML = () => `<div class="buyer">${shared ? "" : `<p class="peek">판매처 담당자에게는 이렇게 보입니다. <button type="button" class="sub" data-do="share">돌아가기</button></p>`}${viewHTML("page")}</div>`;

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
  return { ...fresh(), a, page: { craftFirst: !!p[0], short: !!p[4], minimal: !!p[1], big: !!p[2] }, edit: unpackEdit(d[4]), copy: unpackCopy(d[5]), look: unpackLook(d[6]) };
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

let brandThenNew = false; // 새 제품 등록을 눌렀는데 브랜드 정보가 없어 먼저 받는 중
const hasBrand = () => (!!DB.site.name && !DB.site.auto) || Object.keys(DB.brand).length > 0;
function newItem() {
  const i = DB.items.findIndex((p) => !started(p)); // 비어 있는 제품이 있으면 그것부터 씁니다.
  openItem(i < 0 ? DB.items.push(newProduct()) - 1 : i, "form");
}
function act(what, button) {
  if (what === "new") { if (hasBrand()) return newItem(); brandThenNew = true; return look("brand"); }
  if (what === "brand-next") { delete DB.site.auto; if (brandThenNew) { brandThenNew = false; return newItem(); } return look("list"); }
  if (what === "biz") { openBiz(); return look("biz"); }
  if (what === "logout") return logout();
  if (what.startsWith("mail-")) return mailCheck(what, document.querySelector(`#sform [data-do="${what}"]`));
  if (what === "link-done") { askLink = false; return afterLogin(); }
  if (what === "resend") { if (!authOn) { sInfo = "인증번호를 새로 보냈습니다."; return look("signup"); } return resendCode(); }
  if (what === "start") { if (USER) return afterLogin(); sMode = "signup"; sError = ""; return look("signup"); }
  if (what === "upload") return $("#file").click();
  if (what === "kind-go" || what === "kind-skip") { // 유형을 바꾸면 순서와 말투가 달라지므로 다시 승인받고 판매처도 다시 고릅니다
    const kind = what === "kind-skip" ? "set" : kindPick || S.kind;
    if (kind !== S.kind) { S.kind = kind; S.shop = ""; S.shops = []; S.okPage = ""; }
    kindPick = ""; return act("page");
  }
  if (what === "want-open") { wantOpen = !wantOpen; render(); return document.querySelector('[data-do="want-open"]')?.focus(); }
  if (what === "shops-go") {
    S.shops = pickedShops();
    pt = { ...NO_PITCH };
    return go("share");
  }
  if (what.startsWith("pick-")) {
    const id = what.slice(5), cur = S.shops || [];
    S.shops = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    render(); return [...document.querySelectorAll(".sp")].find((x) => x.dataset.do === what)?.focus();
  }
  if (what.startsWith("kind-")) { kindPick = what.slice(5); return render(); }
  if (what === "confirm") { // 남은 질문은 'Ask us'로 두고 확인합니다
    if (S.follow.length) return;
    S.skip = [...new Set([...S.skip, ...ORDER.filter(isOpen)])]; S.cur = null; S.okInfo = infoKey();
    say("제품 정보를 확인했습니다."); return go("type");
  }
  if (what === "tidy") {
    next();
    const left = ORDER.filter(isOpen).length;
    say(left ? `정리했습니다. 빠진 ${left}개만 여쭤보겠습니다.` : "정리했습니다. 빠진 것은 없습니다.");
    go("info");
    if (AI.text && S.sum?.key !== copyKey()) aiSummary();
    return;
  }
  if (what === "demo") { guestExample = !USER; return fillExample(); } // 예시는 로그인 없이 입력 → 홍보물 → 판매처 고르기 → 내보내기까지 엽니다 (저장은 로그인한 뒤에만)
  if (["list", "brand"].includes(what)) return look(what);
  if (what === "feat-shop" || what === "feat-page") { // 하던 제품이 있으면 그 단계로, 없으면 새 제품부터
    const i = DB.items.findIndex((p) => started(p));
    if (i < 0) return act("new");
    const at = started(S) ? DB.at : i, p = DB.items[at];
    return openItem(at, !p.kind ? "type" : what === "feat-shop" && approved(p) ? "shop" : "page");
  }
  if (what === "page") { goal = ""; go("page"); aiCopy(); pageShots(); if (!S.look) aiDesign(); return; /* 셋을 한꺼번에. 디자인은 아직 없는 글과 사진의 자리를 비워 두고 시작합니다 */ }
  if (what === "approve") { S.okPage = pageKey(); return go(shopDone() ? "share" : "shop"); }
  if (what === "copy-link") return copy(shareLink(), button);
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
const ROLES = [["maker", "안경 브랜드", "우리 브랜드 안경을 팔 곳을 찾습니다"], ["shop", "안경원", "우리 매장에 맞는 안경을 찾습니다"]];
const BIZ = [["shopName", "상호 (브랜드·매장 이름)", "예: 무영안경", true, "organization"], ["person", "담당자 이름", "예: 홍길동", true, "name"], ["phone", "연락처", "010-0000-0000", true, "tel"], ["area", "지역", "예: 대구 북구", false, "address-level2"]];
const AGREE = [["terms", "이용약관 동의 (필수)"], ["privacy", "개인정보 수집·이용 동의 (필수)"], ["news", "새 판매처·제안 소식 받기 (선택)"]];
// 하시는 일에 따라 달라지는 글: 상호 칸 이름, 예시, 쓰는 곳
const BIZ_TEXT = { maker: ["브랜드 이름", "예: 무영안경", "판매처 추천에 씁니다"], shop: ["안경원 이름", "예: 밝은안경원", "매장에 맞는 안경 추천에 씁니다"] };
const bizText = (who) => BIZ_TEXT[who] || ["상호 (브랜드·매장 이름)", "예: 무영안경", "판매처 추천과 안경원 연결에 씁니다"];
function paintBiz(who) { // 적던 내용은 두고 글만 바꿈
  const box = document.querySelector("#full .biz"), [name, ph, why] = bizText(who);
  if (!box) return;
  box.querySelector("[data-name]").textContent = name; box.querySelector('[name="shopName"]').placeholder = ph; box.querySelector("small").textContent = why;
}
const req = `<span class="req" aria-hidden="true">*</span>`;
// 이메일은 "아이디 @ 주소 고르기"로 나눠 받습니다. 목록에 없는 주소는 "직접 입력"
const MAIL_DOMAINS = ["naver.com", "gmail.com", "daum.net", "hanmail.net", "kakao.com", "nate.com"];
let sDomain = ""; // 고른 주소 (다시 그릴 때 유지)
function mailHTML(must) {
  const at = sEmail.indexOf("@"), id = at < 0 ? sEmail : sEmail.slice(0, at), dom = at < 0 ? "" : sEmail.slice(at + 1);
  const pick = MAIL_DOMAINS.includes(dom) ? dom : dom ? "own" : sDomain;
  const off = must && sCheck?.step; // 인증하는 동안에는 이메일을 바꾸지 못하게 함
  return `<div class="f full mail-f"><span>이메일 ${must ? req : ""}</span>
    <div class="mail"><input name="emailId" aria-label="이메일 아이디" autocomplete="username" spellcheck="false" autocapitalize="off" placeholder="아이디" value="${esc(id)}"${off ? " readonly" : ""}><span class="at" aria-hidden="true">@</span>
    <select name="emailDomain" aria-label="이메일 주소 고르기"${off ? " disabled" : ""}><option value=""${pick ? "" : " selected"}>주소 고르기</option>${MAIL_DOMAINS.map((d) => `<option${pick === d ? " selected" : ""}>${d}</option>`).join("")}<option value="own"${pick === "own" ? " selected" : ""}>직접 입력</option></select></div>
    <input name="emailOwn" aria-label="이메일 주소 직접 입력" spellcheck="false" autocapitalize="off" placeholder="예: company.co.kr" value="${esc(pick === "own" ? dom : "")}"${pick === "own" ? "" : " hidden"}${off ? " readonly" : ""}>${must ? checkHTML() : ""}</div>`;
}
// 가입 화면의 이메일 인증 칸
function checkHTML() {
  const { step = "", msg = "", bad } = sCheck || {};
  const text = msg ? `<p class="${bad ? "error" : "info"}" role="${bad ? "alert" : "status"}">${esc(msg)}</p>` : "";
  if (step === "done") return `<div class="check">${text}<button type="button" class="plain" data-do="mail-edit">다른 이메일 쓰기</button></div>`;
  if (step === "sent") return `<div class="check"><div class="check-row"><input name="mailCode" class="code" aria-label="인증번호" inputmode="numeric" autocomplete="one-time-code" maxlength="12" placeholder="인증번호"><button type="button" data-do="mail-check">확인</button></div>${text}
    <p class="check-acts"><button type="button" class="plain" data-do="mail-send">인증번호 다시 받기</button><button type="button" class="plain" data-do="mail-edit">이메일 고치기</button></p></div>`;
  return `<div class="check"><button type="button" class="wide-btn" data-do="mail-send">이메일 인증하기</button>${text}</div>`;
}
// 다른 칸에 적던 내용은 두고 인증 칸만 바꿈
function paintCheck() {
  const box = document.querySelector("#sform .check"), form = document.querySelector("#sform"), off = !!sCheck?.step;
  if (!box) return;
  box.outerHTML = checkHTML();
  for (const k of ["emailId", "emailOwn"]) form.elements[k].readOnly = off;
  form.elements.emailDomain.disabled = off;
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
      <label class="f">새 비밀번호<input name="pw" type="password" autocomplete="new-password" placeholder="8자 이상…"></label>
      <label class="f">새 비밀번호 확인<input name="pw2" type="password" autocomplete="new-password" placeholder="한 번 더 입력…"></label>
      ${err}<button type="submit" class="main">비밀번호 바꾸기</button></form>`);
  if (sMode === "changed") return card("비밀번호를 바꿨습니다", "다음부터 새 비밀번호로 로그인해 주세요.", `<p class="acts"><button type="button" class="main" data-do="start">작업실로 가기</button></p>`);
  return card("아이디·비밀번호 찾기", "아이디는 가입할 때 쓴 이메일입니다.",
    `<ul class="tips"><li>비밀번호를 잊었다면 아래에 이메일을 적어 주세요. 확인에 쓸 인증번호를 보냅니다.</li><li>이메일이 헷갈리면 쓰시는 이메일을 하나씩 넣어 보세요. 가입한 이메일에만 메일이 옵니다.</li><li>카카오나 Google을 연결했다면 로그인 화면의 그 버튼을 눌러도 됩니다.</li></ul>
    <form id="sform" novalidate>${mailHTML(false)}${err}<button type="submit" class="main">인증번호 받기</button></form>${toLogin}`);
}
// 회원가입과 가입 마무리가 같이 쓰는 칸
const rolesHTML = (now) => `<fieldset class="sec"><legend>어떤 일을 하시나요? ${req}</legend><div class="roles">${ROLES.map(([v, t, x]) => `<label class="role"><input type="radio" name="role" value="${v}"${now === v ? " checked" : ""}><b>${t}</b><span>${x}</span></label>`).join("")}</div></fieldset>`;
function bizHTML(who) {
  const [name, ex, why] = bizText(who);
  const field = ([k, t, ph, must, ac]) => `<label class="f"><span>${k === "shopName" ? `<span data-name>${name}</span>` : t} ${must ? req : ""}</span><input name="${k}" placeholder="${k === "shopName" ? ex : ph}" maxlength="60" autocomplete="${ac}"${k === "phone" ? ' type="tel" inputmode="tel"' : ""} value="${esc(sBiz[k] || "")}"></label>`;
  return `<fieldset class="sec biz"><legend>업체 정보 <small>${why}</small></legend><div class="grid">${BIZ.map(field).join("")}</div></fieldset>`;
}
const agreeHTML = () => `<fieldset class="sec"><legend>약관 동의</legend><div class="agree"><label><input type="checkbox" data-all${AGREE.every(([k]) => sBiz[k]) ? " checked" : ""}>전체 동의</label>${AGREE.map(([k, t]) => `<label><input type="checkbox" name="${k}"${sBiz[k] ? " checked" : ""}>${t}</label>`).join("")}</div></fieldset>`;
// 업체 정보와 약관에서 빠진 것을 알려 주는 문구. 다 채웠으면 ""
function missBiz() {
  const miss = BIZ.find(([k, , , must]) => must && !sBiz[k]);
  return miss ? { shopName: `${sRole ? bizText(sRole)[0] : "상호"}을`.replace("상호을", "상호를"), person: "담당자 이름을", phone: "연락처를" }[miss[0]] + " 적어 주세요."
    : sBiz.phone.replace(/\D/g, "").length < 8 ? "연락처를 확인해 주세요. 예: 010-1234-5678"
    : sBiz.terms && sBiz.privacy ? "" : "이용약관과 개인정보 수집·이용에 동의해 주세요.";
}
const readBiz = (f) => Object.fromEntries([...BIZ.map(([k]) => [k, String(f.get(k) || "").trim()]), ...AGREE.map(([k]) => [k, !!f.get(k)])]);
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
  return `<div class="auth"><div class="auth-card join-card"><h1>회원가입</h1><p class="lead">이메일로 가입합니다. 카카오·Google은 가입한 뒤에 연결할 수 있습니다.</p>
    <form id="sform" novalidate>
      ${rolesHTML(sRole)}
      <div class="cols"><div>
        <fieldset class="sec"><legend>계정 정보</legend><div class="grid">
          ${mailHTML(true)}
          <label class="f"><span>비밀번호 ${req}</span><input name="pw" type="password" autocomplete="new-password" placeholder="8자 이상…"></label>
          <label class="f"><span>비밀번호 확인 ${req}</span><input name="pw2" type="password" autocomplete="new-password" placeholder="한 번 더 입력…"></label>
        </div></fieldset>
      </div><div>
        ${bizHTML(sRole)}
      </div></div>
      ${agreeHTML()}
      ${err}<button type="submit" class="main">가입하기</button>
    </form>
    <p class="switch">이미 계정이 있나요? <button type="button" data-smode="login">로그인</button></p>${note}</div></div>`;
}
function submitSignup(form) {
  const f = new FormData(form), pw = String(f.get("pw")), who = String(f.get("role") || "");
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
    sError = pw.length < 8 ? "비밀번호를 8자 이상으로 정해 주세요." : pw !== String(f.get("pw2")) ? "비밀번호 확인이 맞지 않습니다. 같은 비밀번호를 한 번 더 넣어 주세요." : "";
    if (sError) return look("signup");
    form.querySelector("[type=submit]").disabled = true;
    if (!authOn) { sMode = "changed"; return look("signup"); }
    return saveNewPassword(pw);
  }
  const mail = readMail(form), email = sMode === "signup" && sCheck?.step ? sCheck.email : mail.email;
  sEmail = email; sDomain = mail.pick; sRole = who || sRole;
  if (sMode === "signup") sBiz = readBiz(f);
  sError = sMode === "signup" && !who ? "하시는 일을 골라 주세요."
    : mail.err ? mail.err
    : sMode === "signup" && sCheck?.step !== "done" ? (sCheck?.step === "sent" ? "인증번호를 적고 \"확인\"을 눌러 주세요." : "\"이메일 인증하기\"를 눌러 이메일을 먼저 확인해 주세요.")
    : sMode === "signup" && pw.length < 8 ? "비밀번호를 8자 이상으로 정해 주세요."
    : sMode === "signup" && pw !== String(f.get("pw2")) ? "비밀번호 확인이 맞지 않습니다. 같은 비밀번호를 한 번 더 넣어 주세요."
    : sMode === "login" && !pw ? "비밀번호를 입력해 주세요."
    : sMode === "signup" ? missBiz() : "";
  if (sError) { showError("signup"); if (sMode === "signup") refillPw(pw, String(f.get("pw2"))); return; }
  if (!authOn && sMode === "find") { sMode = "sent"; return look("signup"); }
  if (!authOn) { if (sMode === "signup") { sCheck = null; askLink = true; } return afterLogin(); }
  form.querySelector("[type=submit]").disabled = true; // 두 번 눌리지 않게
  if (sMode === "find") return sendReset(email);
  if (sMode === "signup") return finishSignup(pw, who);
  emailLogin(email, pw);
}
// 가입 마무리: 역할과 약관 동의가 없는 예전 계정이 한 번 거침
function roleHTML() {
  const err = sError ? `<p class="error" role="alert">${esc(sError)}</p>` : "";
  const now = sRole || role();
  return `<div class="auth"><div class="auth-card join-card"><h1>가입 마무리</h1><p class="lead">아래만 채우면 가입이 끝납니다.</p>
    ${USER?.email ? `<p class="via">${MAIL_MARK}<span>${esc(USER.email)}</span></p>` : ""}
    <form id="jform" novalidate>
      ${rolesHTML(now)}
      ${bizHTML(now)}
      ${agreeHTML()}
      ${err}<button type="submit" class="main">가입 마치기</button>
    </form>
    ${USER ? `<p class="switch">다른 계정을 쓰시나요? <button type="button" data-do="logout">로그아웃</button></p>` : `<p class="note">화면 시안입니다. 실제로 가입되지 않습니다.</p>`}</div></div>`;
}
// 화면을 다시 그려도 적던 비밀번호를 이어 씀 (빈칸이 된 줄 모르고 비밀번호 없이 가입하지 않게)
function refillPw(pw, pw2) {
  const el = document.querySelector("#sform")?.elements;
  if (el?.pw && el.pw2) { el.pw.value = pw || ""; el.pw2.value = pw2 || ""; }
}
function submitJoin(form) {
  const f = new FormData(form), who = String(f.get("role") || "");
  sRole = who; sBiz = readBiz(f);
  sError = who ? missBiz() : "하시는 일을 골라 주세요.";
  if (sError) return showError("role");
  if (!USER) return who === "shop" ? look("retail") : afterLogin(); // 시안
  form.querySelector("[type=submit]").disabled = true; // 두 번 눌리지 않게
  finishJoin(who);
}
// 업체 정보 고치기
function openBiz() {
  const m = USER?.user_metadata || {};
  sBiz = { ...m.biz, news: !!m.news }; sRole = role() || ""; sError = sInfo = "";
}
function bizPageHTML() {
  const msg = sError ? `<p class="error" role="alert">${esc(sError)}</p>` : sInfo ? `<p class="info" role="status">${esc(sInfo)}</p>` : "";
  sInfo = "";
  return `<div class="auth"><div class="auth-card join-card"><h1>업체 정보</h1><p class="lead">가입할 때 적은 내용과 로그인 방법을 고칠 수 있습니다.</p>
    <form id="bizform" novalidate>
      ${bizHTML(sRole)}
      <label class="one"><input type="checkbox" name="news"${sBiz.news ? " checked" : ""}>${AGREE.find(([k]) => k === "news")[1]}</label>
      ${msg}<button type="submit" class="main">저장하기</button>
    </form>${linksHTML()}</div></div>`;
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
  const row = (k, mark, name, hide) => `<li data-link-row="${k}"${hide ? " hidden" : ""}>${mark}<b>${name}</b>${on.includes(k) ? `<span class="on">연결됨</span>` : `<button type="button" data-link="${k}" aria-label="${name} 연결하기">연결하기</button>`}</li>`;
  return `<section class="sec links"><h2>로그인 방법</h2><p>연결해 두면 어느 방법으로 로그인해도 같은 작업실이 열립니다.</p>
    <ul>${on.includes("email") ? `<li>${MAIL_MARK}<b>이메일</b><span class="on">${USER?.email ? esc(USER.email) : "연결됨"}</span></li>` : ""}${[["kakao", KAKAO_MARK], ["google", GOOGLE_MARK]].map(([k, m]) => row(k, m, SNS_NAME[k], !social.includes(k) && !on.includes(k))).join("")}</ul>
    ${msg ? `<p class="${msg.bad ? "error" : "info"}" role="${msg.bad ? "alert" : "status"}">${esc(msg.text)}</p>` : ""}</section>`;
}
// 이메일 가입을 마친 직후: 카카오·Google 연결 (건너뛰어도 됨)
function linkPageHTML() {
  return `<div class="auth"><div class="auth-card login-card"><h1>가입이 끝났습니다</h1><p class="lead">카카오나 Google을 연결해 두면 다음부터 바로 로그인할 수 있습니다.</p>${linksHTML()}
    <p class="acts"><button type="button" class="main" data-do="link-done">계속하기</button></p><p class="note">나중에 "업체 정보"에서 연결해도 됩니다.</p></div></div>`;
}
function linkSocial(button) {
  if (!USER) return showLink("화면 시안이라 연결되지 않습니다.");
  const form = document.querySelector("#bizform"), now = form && readBiz(new FormData(form));
  const same = !form || (now.news === !!sBiz.news && BIZ.every(([k]) => now[k] === (sBiz[k] || "")));
  if (!same && !confirm("저장하지 않은 업체 정보가 사라집니다. 계속할까요?")) return;
  button.disabled = true;
  socialLink(button.dataset.link);
}
function submitBiz(form) {
  sBiz = { ...readBiz(new FormData(form)), terms: true, privacy: true }; // 약관은 가입할 때 이미 동의함
  sError = missBiz(); sInfo = "";
  if (sError) return showError("biz");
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
    + (USER ? `<button type="button" data-do="biz"${screen === "biz" ? ' aria-current="page"' : ""}>업체 정보</button>` : "");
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
function afterLogin() { if (askLink) return look("link"); if (hasBrand()) return look("list"); brandThenNew = true; look("brand"); }
