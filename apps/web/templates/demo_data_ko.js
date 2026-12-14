// 시연용 데이터 · 한국어판 (지어낸 공장과 판매처). 실제 업체 정보가 아닙니다.
// 근거: docs/plan/20261210_data_spec_v2.md (12/10 UPDATE), docs/plan/service/20261210_day4_plan_v1.md
// 기존 demo_data.js(수출 영어판, 12/09)는 그대로 둡니다. 이 파일은 명세 v2 모양을 한국어로 채운 것입니다.
// 틀(detail_page.js)은 아직 field.en을 먼저 읽습니다. 한국어를 먼저 보이게 하려면 틀 수정이 필요합니다 [결정 필요].
window.EYEON_DEMO_KO = {
  _demo: true,
  _lang: "ko",

  // ── 공장 사장님 입력 (명세 2절) ──
  factory: {
    id: "F1",
    name: "무영광학",     // 지어낸 이름
    area: "대구",
    brand: {
      name: "무영",
      story: "2005년부터 티타늄 안경테를 만들어 왔습니다. 무영은 그 경험으로 만든 자체 브랜드입니다.",
      customer: "가볍고 편한 안경을 찾는 30~50대",
      tone: "담백하고 믿음이 가는 말투"
    }
  },

  // ── 제품 정보 (명세 2-2절, 사실 항목) ──
  product: {
    name: "무영 M-07",
    size_mm: { lens_width: 46, bridge: 18, temple_length: 140 },  // CSV G01 값 (20261211_demo_factories_v2.csv)
    weight_g: { value: 20, with_lenses: false },
    materials: [
      { part: "front", material: "순티타늄" },
      { part: "temple", material: "베타티타늄" },
      { part: "nose_pad", material: "실리콘" }
    ],
    colors: [
      { code: "C1", name: "검정" },
      { code: "C2", name: "은색" },
      { code: "C3", name: "브라운" }
    ],
    supply: {
      moq: "주문당 30장, 색상 혼합 가능",
      lead_time_days: 28,
      sample: "paid",
      wholesale_price: "on_request"       // 도매가는 공개하지 않고 "문의"로 표시
    },
    origin: { status: "confirmed", note: "대구" },   // 시연 값 (CSV G01 원산지)
    craft_steps: ["마지막 연마를 손으로 함"],
    confirmed_by_maker: ["size_mm", "weight_g", "materials", "colors", "craft_steps", "supply", "origin"]
  },

  // ── 사진 자리 (src가 비면 회색 칸) ──
  images: {
    hero: { src: "", alt: "무영 M-07 정면" },
    details: [
      { src: "", caption: "힌지" },
      { src: "", caption: "브릿지" },
      { src: "", caption: "다리 끝" }
    ],
    craft: []
  },

  // ── 문구 (한국어, 명세 6절). 영어판은 확장 ──
  copy: {
    hero: {
      headline: "손으로 마무리한 가벼운 티타늄 안경테",
      sub: "앞테는 순티타늄, 다리는 베타티타늄. 렌즈 제외 20g.",
      cta: "샘플 문의"
    },
    features: [
      "렌즈 빼고 20g",
      "다리가 휘어져 편하게 맞음",
      "마지막 연마를 손으로 함"
    ],
    fit: "베타티타늄 다리가 휘어져 편하게 맞습니다.",
    craft_steps: ["모든 안경테의 마지막 연마는 대표가 직접 손으로 합니다."],
    about: "무영은 2005년부터 대구에서 티타늄 안경테를 만들어 왔습니다.",
    terms: {
      moq: "주문당 30장, 색상 혼합 가능",
      lead_time: "주문 확정 후 28 영업일",
      sample: "유료 샘플 제공",
      wholesale: "문의 시 안내"
    },
    contact: {
      buttons: ["샘플 문의", "도매가 문의"],
      email: "sample@example.com"        // 시연용 예시 주소
    }
  },

  // ── 제품 목록 (CSV 기준, 가상 6개). 시험 경로 확인용. 원본은 docs/research/data/20261211_demo_factories_v2.csv ──
  products: [
    {"id": "G01", "name": "무영 M-07 둥근 메탈", "factory": "무영광학", "brand": "무영", "material": "티타늄", "weight_g": 20, "lens_width_mm": 46, "bridge_mm": 18, "temple_mm": 140, "colors": 3, "moq": 30, "lead_time_days": 28, "sample": "유료 10000원", "certification": "없음", "origin": "대구", "path": "기본 경로 (모든 칸이 찬 제품)", "photo": "촬영 예정 (흰 배경, 정면·측면)"},
    {"id": "G02", "name": "무영 B-12 사각 아세테이트", "factory": "무영광학", "brand": "무영", "material": "아세테이트", "weight_g": 31, "lens_width_mm": 50, "bridge_mm": 19, "temple_mm": 145, "colors": 4, "moq": 30, "lead_time_days": 30, "sample": "무료", "certification": "없음", "origin": "대구", "path": "충돌 경로 (브랜드 이야기에 가벼움이 있으면 무게와 어긋남)", "photo": "촬영 예정 (흰 배경, 정면·측면)"},
    {"id": "G03", "name": "해담 C-3 가벼운 나일론", "factory": "해담안경공방", "brand": "해담", "material": "나일론", "weight_g": 14, "lens_width_mm": 44, "bridge_mm": 17, "temple_mm": 135, "colors": 2, "moq": 30, "lead_time_days": null, "sample": "빈 칸", "certification": "없음", "origin": "", "path": "빈 칸 경로 (납기와 샘플 정책이 비어 missing으로 나옴)", "photo": "촬영 예정 (흰 배경, 정면·측면)"},
    {"id": "G04", "name": "해담 D-5 클래식 보스턴", "factory": "해담안경공방", "brand": "해담", "material": "메탈", "weight_g": 15, "lens_width_mm": 48, "bridge_mm": 18, "temple_mm": 140, "colors": 3, "moq": 30, "lead_time_days": 32, "sample": "무료", "certification": "예시 인증 A (가상)", "origin": "일본", "path": "인증 경로 (인증 값이 있는 제품)", "photo": "촬영 예정 (흰 배경, 정면·측면)"},
    {"id": "G05", "name": "은결 E-1 유연 실리콘", "factory": "은결테공장", "brand": "은결", "material": "실리콘", "weight_g": 15, "lens_width_mm": 42, "bridge_mm": 16, "temple_mm": 130, "colors": 5, "moq": 30, "lead_time_days": 26, "sample": "유료 5000원", "certification": "없음", "origin": "베트남", "path": "색상 많음 (색상 5개)", "photo": "촬영 예정 (흰 배경, 정면·측면)"},
    {"id": "G06", "name": "은결 F-9 세미 림리스", "factory": "은결테공장", "brand": "은결", "material": "티타늄", "weight_g": 19, "lens_width_mm": 52, "bridge_mm": 17, "temple_mm": 138, "colors": 2, "moq": 30, "lead_time_days": 35, "sample": "무료", "certification": "없음", "origin": "중국", "path": "렌즈 폭 큼 (52mm)", "photo": "촬영 예정 (흰 배경, 정면·측면)"}
  ],

  // ── 안경원 사장님 입력 (명세 3절). 가상 안경원 5곳 ──
  stores: [
    { id: "S1", name: "담빛안경원", area: "동네 A", customer_age: "40~50대", price_range: "고가", style: ["착용감", "소재"], type: "안경 전문" },
    { id: "S2", name: "솔결안경", area: "동네 B", customer_age: "30~40대", price_range: "중저가", style: ["패션", "기능"], type: "안경 전문" },
    { id: "S3", name: "오름안경원", area: "동네 C", customer_age: "60대 이상", price_range: "중저가", style: ["가벼움", "조절 쉬움"], type: "안경 전문" },
    { id: "S4", name: "차은안경", area: "동네 D", customer_age: "20~30대", price_range: "중저가", style: ["디자인", "둥근 테와 색상"], type: "안경 전문" },
    { id: "S5", name: "길벗안경원", area: "동네 E", customer_age: "40대 이상", price_range: "고가", style: ["소재", "마감"], type: "안경 전문" }
  ],

  // ── 판매처 목록 (명세 4절). 가상 판매처 CSV(R1~R4)를 한국어 형식으로 옮김. R5는 12/11 점검 뒤 국내 가상 종합몰로 바꿈. E1·E2는 가상 값 [미검증] ──
  retailers: [
    { id: "R1", name: "소소편집숍", kind: "온라인몰", type: "패션몰", price_range: "중저가", customer: "20대", fit_reason: "20대가 많이 찾는 편집숍. 착용 컷과 색상을 먼저 보여 줄 수 있음", source: "가상" },
    { id: "R2", name: "해온안경유통", kind: "안경원", type: "안경 전문", price_range: "중저가", customer: "30~50대", fit_reason: "안경 체인에 납품하는 유통. 착용감과 무게, 납기를 보여 줄 수 있음", source: "가상" },
    { id: "R3", name: "루아셀렉트", kind: "온라인몰", type: "패션몰", price_range: "고가", customer: "30~40대", fit_reason: "고가 편집숍. 만듦새와 소재를 보여 줄 수 있음", source: "가상" },
    { id: "R4", name: "로하안경센터", kind: "안경원", type: "안경 전문", price_range: "고가", customer: "40대 이상", fit_reason: "착용감 상담 전문점. 핏 그래프와 부위 사진을 보여 줄 수 있음", source: "가상" },
    { id: "R5", name: "아이모아몰", kind: "온라인몰", type: "종합몰", price_range: "중저가", customer: "30~40대", fit_reason: "국내 온라인 종합몰. 사양, 무게, 최소 주문을 먼저 보여 줄 수 있음", source: "가상" },
    { id: "E1", name: "눈결몰", kind: "온라인몰", type: "안경 전문", price_range: "중저가", customer: "30~40대", fit_reason: "온라인 안경 전문몰. 사양, 무게, 착용감을 먼저 보여 줄 수 있음", source: "시연용 값 [미검증]" },
    { id: "E2", name: "한바구니몰", kind: "온라인몰", type: "종합몰", price_range: "중저가", customer: "20~40대", fit_reason: "온라인 종합몰. 사양과 최소 주문을 먼저 보여 줄 수 있음", source: "시연용 값 [미검증]" }
  ]
};
