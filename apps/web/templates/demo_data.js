// 시연용 데이터 (지어낸 업체). 실제 업체 정보가 아닙니다.
// 근거: docs/plan/spec.md 5-1 제품 정보 JSON,
//       docs/plan/persona/20261208_persona_profile_v1.md 1절 "시연용 입력 예시" (박 대표의 답)
// 나중에 에이전트가 같은 모양의 JSON을 내주면 detail_page.js가 그대로 그립니다.
// 문구(copy)는 ③ 카피 에이전트가 쓸 자리입니다. 지금 값은 틀 시험용으로 사람이 쓴 것입니다.
window.EYEON_DEMO = {
  _demo: true,

  // ── 제품 정보 (spec.md 5-1과 같은 키) ──
  product: {
    brand: "MUYEONG",            // 페르소나 문서 표기. spec.md 5-1도 이 표기로 맞춤 (2026-12-09)
    model: "M-07",
    size_mm: { lens_width: 48, bridge: 21, temple_length: 145 },
    weight_g: { value: 14, with_lenses: false },          // "렌즈 빼고요"
    materials: [
      { part: "front", material: "pure titanium" },       // "앞테는 순티타늄"
      { part: "temple", material: "beta titanium" },      // "다리는 베타티타늄"
      { part: "nose_pad", material: "silicone" }          // "코받침은 실리콘"
    ],
    colors: [                                             // 메모: 검정, 은색, 브라운. 색상 코드는 시연용
      { code: "C1", name: "Black" },
      { code: "C2", name: "Silver" },
      { code: "C3", name: "Brown" }
    ],
    // "도금만 근처 업체에 맡기고 다 대구에서 해요" → 부품 수입 여부를 모름 → 원산지 문구를 쓰지 않음 (page_structure.md 4-3)
    origin: { status: "unknown", frame_marking: "", imported_parts: [] },
    craft_steps: ["final_polishing_by_hand"],             // "마지막 연마는 제가 직접 합니다". 코드로 적고, 바이어가 읽는 문장은 copy.craft.steps
    founded_year: 2005,                                   // spec.md 5-1과 같은 값. 팀이 이 값으로 정함 (2026-12-09)
    trade_terms: {                                        // "첫 주문은 색 섞어서 30장, 납기 28 영업일, 샘플은 유료"
      moq: "30 pcs, mixed colors",
      lead_time_days: 28,
      sample: "paid",
      wholesale_price: "on_request"                       // "48달러인데 문의 온 사람한테만" → 숨김
    },
    target: { country: "US", language: "en" },            // "미국부터요"
    confirmed_by_maker: ["size_mm", "weight_g", "materials", "colors", "craft_steps", "trade_terms", "founded_year"]
  },

  // ── 사진 자리 (src가 비면 회색 칸) ──
  images: {
    hero: { src: "", alt: "MUYEONG M-07 front view" },
    wearing: { src: "", alt: "Virtual model wearing M-07" },   // 착용 사진: 가상 모델 + 실제 제품 사진 합성
    details: [
      { src: "", caption: { en: "Hinge", ko: "힌지" } },
      { src: "", caption: { en: "Bridge", ko: "브릿지" } },
      { src: "", caption: { en: "Temple tip", ko: "다리 끝" } }
    ],
    craft: [],      // 공정 사진: 업체가 준 사진만 (생성 이미지 금지)
    logo: ""
  },

  // ── 섹션별 문구 (en: 바이어가 보는 글, ko: 업체가 확인하는 한국어 대조문) ──
  copy: {
    hero: {
      headline: { en: "Lightweight titanium frame, finished by hand", ko: "손으로 마무리한 가벼운 티타늄 안경테" },
      sub: { en: "Pure titanium front and beta titanium temples. 14 g without lenses.", ko: "앞테는 순티타늄, 다리는 베타티타늄. 렌즈 제외 14g." },
      cta: { en: "Request a sample", ko: "샘플 요청" }
    },
    design: {
      // 디자인 포인트는 시연 입력에 없음 → 비워 둠. 비면 섹션 3은 바이어 화면에서 빠짐 (page_structure.md 1절)
      points: [],
      fit: { en: "Beta titanium temples flex for a comfortable fit.", ko: "베타티타늄 다리가 휘어져 편하게 맞습니다." },  // "탄성이 좋다고 해 주세요"
      size_guide: null
    },
    craft: {
      origin_line: null,   // origin.status가 confirmed일 때만 씀
      steps: [
        { en: "The final polishing of every frame is done by hand by our founder.", ko: "모든 안경테의 마지막 연마는 대표가 직접 손으로 합니다." }
      ],
      region: null
    },
    about: {
      intro: {
        en: "Muyeong Optical has made titanium frames since 2005. MUYEONG is our own brand, built on that experience.",
        ko: "무영광학은 2005년부터 티타늄 안경테를 만들어 왔습니다. 무영은 그 경험으로 만든 자체 브랜드입니다."
      },
      records: []          // 수출 실적·전시 참가: 업체가 확인한 것만
    },
    terms: {
      moq: { en: "30 pcs per order, colors can be mixed", ko: "주문당 30장, 색상 혼합 가능" },
      lead_time: { en: "28 business days after order confirmation", ko: "주문 확정 후 28 영업일" },
      sample: { en: "Paid samples available", ko: "유료 샘플 제공" },
      wholesale: { en: "Available on request", ko: "문의 시 안내" },
      retail_range: null,
      parts: null,
      payment: null
    },
    contact: {
      buttons: [
        { en: "Request a sample", ko: "샘플 요청" },
        { en: "Get wholesale price", ko: "도매가 문의" }   // page_structure.md 예시 "Ask for wholesale price"는 23자라 20자 기준을 넘음
      ],
      email: "sales@example.com",   // 시연용 주소 (example.com은 예시 전용 도메인)
      reply_time: null,
      fair: null
    }
  }
};
