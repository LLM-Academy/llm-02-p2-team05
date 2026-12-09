// 시안 공통 데이터. 모든 값의 출처를 적었습니다. 새 사실·숫자는 넣지 않았습니다.
// en·ko 문장: apps/web/templates/demo_data.js 의 copy.*.en / copy.*.ko 그대로
// 사양 숫자·소재·색: demo_data.js product.*
// 한국어 항목 이름: docs/plan/page_structure.md 2절(섹션·항목 이름), 3-3절(렌즈폭·브릿지·다리 길이·무게)
// fit·details 문구: demo_data.js copy.design.fit, images.details[].caption
// 한국어 소재 이름: docs/plan/persona/20261208_persona_profile_v1.md 1절 시연 입력 ("앞테는 순티타늄, 다리는 베타티타늄, 코받침은 실리콘"). 한국어 색 이름은 블랙·실버·브라운으로 통일 (사용자 결정)
window.MOCK = {
    size: { lens: 48, bridge: 21, temple: 145 }, weight: 14, founded: 2005,
  swatch: { C1: "#16171a", C2: "#c9ccd1", C3: "#7a5236" }, // 화면용 색 (색 이름에 맞춘 표시용, 실제 제품 색 아님)
  en: {
    demo: "DESIGN MOCKUP · sample data",
    brandName: "Brand Name", productName: "Product Name", companyName: "Company Name", email: "Email address", brandCopy: "Brand copy line",
    nav: ["Key Specs", "Craftsmanship", "About", "Wholesale", "Contact"],
    headline: "Lightweight titanium frame, finished by hand",
    sub: "Pure titanium front and beta titanium temples. 14 g without lenses.",
    cta: "Request a sample", cta2: "Get wholesale price",
    points: [
      { k: "Material", v: "Pure titanium front, beta titanium temples" },
      { k: "Weight", v: "14 g without lenses" },
      { k: "Finish", v: "Final polishing by hand" }
    ],
    sec: { specs: "Key Specs", craft: "Craftsmanship & Origin", about: "About the Maker", terms: "Wholesale Terms", contact: "Contact" },
    lab: { size: "Size", lens: "Lens width", bridge: "Bridge", temple: "Temple length", weight: "Weight", material: "Material", colors: "Colors", mm: "mm" },
    weightText: "14 g (without lenses)",
    materials: [["Front", "pure titanium"], ["Temple", "beta titanium"], ["Nose pad", "silicone"]],
    colors: [["C1", "Black"], ["C2", "Silver"], ["C3", "Brown"]],
    craft: "The final polishing of every frame is done by hand by our founder.",
    sinceLabel: "SINCE",
    about: "{company} has made titanium frames since 2005. {brand} is our own brand, built on that experience.",
    terms: [["Minimum order", "30 pcs per order, colors can be mixed", 30], ["Lead time", "60 days after order confirmation", 60], ["Samples", "Paid samples available"], ["Wholesale price", "Available on request"]],
    // 틀의 빈칸 이름 (page_structure.md 2절 항목 이름). 값이 들어오면 이 자리를 채움
    slots: { logo: "Logo", tagline: "Brand one-line intro", point: "Design point", pointNote: "Shape or structure detail confirmed by the maker",
      sizeGuide: "Size guide (by frame width)", step: "Process step", origin: "Country of manufacture (only when confirmed by the maker)", region: "Production region",
      record: "Export record / trade fair", founder: "Founder or workshop photo", retail: "Suggested retail range", parts: "Spare parts & reorders",
      payment: "Payment terms", reply: "Reply time", fair: "Trade fair & booth", wearPhoto: "On-model photo", detailCap: "Detail photo caption" },
    secDesign: "Design & Fit", secColor: "Color",
    fit: "Beta titanium temples flex for a comfortable fit.",
    details: ["Hinge", "Bridge", "Temple tip"],
    termsMore: ["Suggested retail", "Spare parts & reorders", "Payment terms"],
    photo: { hero: "Product photo (front)", craft: "Process photo (from maker only)", wear: "On-model photo" }
  },
  ko: {
    demo: "디자인 시안 · 샘플 데이터",
    brandName: "브랜드명", productName: "상품명", companyName: "회사명", email: "이메일 주소", brandCopy: "브랜드 카피 문구",
    nav: ["핵심 사양", "만듦새", "브랜드", "거래 조건", "문의"],
    headline: "손으로 마무리한 가벼운 티타늄 안경테",
    sub: "앞테는 순티타늄, 다리는 베타티타늄. 렌즈 제외 14g.",
    cta: "샘플 요청", cta2: "도매가 문의",
    points: [
      { k: "소재", v: "앞테는 순티타늄, 다리는 베타티타늄" },
      { k: "무게", v: "렌즈 제외 14g" },
      { k: "마무리", v: "마지막 연마는 손으로" }
    ],
    sec: { specs: "핵심 사양", craft: "만듦새와 원산지", about: "브랜드", terms: "거래 조건", contact: "문의" },
    lab: { size: "사이즈", lens: "렌즈폭", bridge: "브릿지", temple: "다리 길이", weight: "무게", material: "소재", colors: "색상", mm: "mm" },
    weightText: "14g (렌즈 제외)",
    materials: [["앞테", "순티타늄"], ["다리", "베타티타늄"], ["코받침", "실리콘"]],
    colors: [["C1", "블랙"], ["C2", "실버"], ["C3", "브라운"]], // 사용자 결정 2026-12-09: 영문 색 이름과 같은 외래어로 통일
    craft: "모든 안경테의 마지막 연마는 대표가 직접 손으로 합니다.",
    sinceLabel: "창업 연도",
    about: "{company}은(는) 2005년부터 티타늄 안경테를 만들어 왔습니다. {brand}은(는) 그 경험으로 만든 자체 브랜드입니다.",
    terms: [["최소 주문 수량", "주문당 30장, 색상 혼합 가능", 30], ["납기", "주문 확정 후 60일", 60], ["샘플", "유료 샘플 제공"], ["도매가", "문의 시 안내"]],
    slots: { logo: "로고", tagline: "브랜드 한 줄 소개", point: "디자인 포인트", pointNote: "업체가 확인한 형태·구조 특징",
      sizeGuide: "크기 안내 (테 전체 폭 기준)", step: "공정 단계", origin: "제조국 (업체가 확인한 경우만)", region: "생산지",
      record: "수출 실적·전시 참가", founder: "대표·공방 사진", retail: "권장 소매가 범위", parts: "부품·재주문",
      payment: "결제 조건", reply: "답변 시간", fair: "전시회·부스 정보", wearPhoto: "착용 사진", detailCap: "상세 사진 설명" },
    secDesign: "디자인과 착용감", secColor: "색상",
    fit: "베타티타늄 다리가 휘어져 편하게 맞습니다.",
    details: ["힌지", "브릿지", "다리 끝"],
    termsMore: ["권장 소매가 범위", "부품·재주문", "결제 조건"],
    photo: { hero: "제품 사진 (정면)", craft: "공정 사진 (업체가 준 사진만)", wear: "착용 사진" }
  }
};
// 가상 이름(브랜드·상품·회사·이메일)은 비워 두고 자리 표시만 둡니다 (사용자 결정 2026-12-09)
// 언어: 주소 끝 ?lang=ko 또는 ?lang=en (기본 en)
window.LANG = /[?&]lang=ko\b/.test(location.search) ? "ko" : "en";
window.T = window.MOCK[window.LANG];
// 빈칸 자리 표시: 점선 밑줄로 보여 줌
(function(){var st=document.createElement("style");st.textContent=".slot{border-bottom:1.5px dashed currentColor;opacity:.75}";document.head.appendChild(st);})();
window.slot = function (t) { return '<span class="slot">' + t + "</span>"; };
window.T.aboutHtml = window.T.about.replace("{company}", slot(window.T.companyName)).replace("{brand}", slot(window.T.brandName));
document.documentElement.lang = window.LANG;
