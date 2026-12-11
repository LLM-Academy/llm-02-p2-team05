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
    name: "가상 공장 A (무영광학)",     // 지어낸 이름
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
    size_mm: { lens_width: 48, bridge: 21, temple_length: 145 },
    weight_g: { value: 14, with_lenses: false },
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
    origin: { status: "unknown", note: "" },   // 도금 외주가 있어 원산지 문구는 쓰지 않음 (시연 값)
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
      sub: "앞테는 순티타늄, 다리는 베타티타늄. 렌즈 제외 14g.",
      cta: "샘플 문의"
    },
    features: [
      "렌즈 빼고 14g",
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

  // ── 안경원 사장님 입력 (명세 3절). 가상 안경원 5곳 ──
  stores: [
    { id: "S1", name: "가상 안경원 1", area: "동네 A", customer_age: "30~40대", price_range: "중저가", style: ["가벼운 티타늄", "심플"], type: "안경 전문" },
    { id: "S2", name: "가상 안경원 2", area: "동네 B", customer_age: "40대 이상", price_range: "중고가", style: ["착용감", "클래식"], type: "안경 전문" },
    { id: "S3", name: "가상 안경원 3", area: "동네 C", customer_age: "20~30대", price_range: "중저가", style: ["패션", "컬러"], type: "패션몰" },
    { id: "S4", name: "가상 안경원 4", area: "동네 D", customer_age: "50대 이상", price_range: "고가", style: ["착용감 상담", "기능"], type: "안경 전문" },
    { id: "S5", name: "가상 안경원 5", area: "동네 E", customer_age: "30대", price_range: "중고가", style: ["기능", "가벼움"], type: "종합몰" }
  ],

  // ── 판매처 목록 (명세 4절). 가상 판매처 CSV(R1~R4)를 한국어 형식으로 옮김. R5는 해외 유통이라 뺌 ──
  retailers: [
    { id: "R1", name: "예시 편집숍 A", kind: "온라인몰", type: "패션몰", price_range: "중저가", customer: "20대", fit_reason: "20대가 많이 찾는 편집숍. 착용 컷과 색상을 먼저 보여 줄 수 있음", source: "가상" },
    { id: "R2", name: "예시 안경 유통 B", kind: "안경원", type: "안경 전문", price_range: "중저가", customer: "30~50대", fit_reason: "안경 체인에 납품하는 유통. 착용감과 무게, 납기를 보여 줄 수 있음", source: "가상" },
    { id: "R3", name: "예시 셀렉트숍 C", kind: "온라인몰", type: "종합몰", price_range: "고가", customer: "30~40대", fit_reason: "고가 편집숍. 만듦새와 소재를 보여 줄 수 있음", source: "가상" },
    { id: "R4", name: "예시 전문점 D", kind: "안경원", type: "안경 전문", price_range: "고가", customer: "40대 이상", fit_reason: "착용감 상담 전문점. 핏 그래프와 부위 사진을 보여 줄 수 있음", source: "가상" }
  ]
};
