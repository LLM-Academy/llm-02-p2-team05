// 몰에 나오는 예시 브랜드와 안경. 모두 지어낸 값입니다 (docs/research/data/20261211_demo_factories_v2.csv).
// 브랜드가 승인한 실제 안경은 DB에 제품 표가 생긴 뒤에 나옵니다. 모르는 값은 비워 두고 화면에서 "문의"로 씁니다.
const MATERIALS = [["titanium", "티타늄"], ["acetate", "아세테이트"], ["metal", "메탈"], ["soft", "나일론·실리콘"]];
const BRANDS = [{ id: "F01", name: "예시 공장 가" }, { id: "F02", name: "예시 공장 나" }, { id: "F03", name: "예시 공장 다" }];
const ITEMS = [ // size: 렌즈 폭, 코 다리, 다리 길이(mm). lead: 영업일. shape: 그림 모양
  { id: "G01", brand: "F01", name: "예시 모델 A", group: "titanium", material: "티타늄", weight: 20, size: [46, 18, 140], colors: 3, moq: 30, lead: 28, sample: "유료 10,000원", shape: "round" },
  { id: "G02", brand: "F01", name: "예시 모델 B", group: "acetate", material: "아세테이트", weight: 31, size: [50, 19, 145], colors: 4, moq: 30, lead: 30, sample: "1회 무료", shape: "square" },
  { id: "G03", brand: "F02", name: "예시 모델 C", group: "soft", material: "나일론", weight: 14, size: [44, 17, 135], colors: 2, moq: 30, shape: "oval" },
  { id: "G04", brand: "F02", name: "예시 모델 D", group: "metal", material: "메탈", weight: 15, size: [48, 18, 140], colors: 3, moq: 30, lead: 32, sample: "1회 무료", shape: "boston" },
  { id: "G05", brand: "F03", name: "예시 모델 E", group: "soft", material: "실리콘", weight: 15, size: [42, 16, 130], colors: 5, moq: 30, lead: 26, sample: "유료 5,000원", shape: "oval" },
  { id: "G06", brand: "F03", name: "예시 모델 F", group: "titanium", material: "티타늄", weight: 19, size: [52, 17, 138], colors: 2, moq: 30, lead: 35, sample: "1회 무료", shape: "half" },
];
// 주소 끝에 ?demo를 붙이면 로그인한 것처럼 보여 주는 예시 안경원. 아무것도 저장하거나 보내지 않습니다.
const DEMO_USER = () => ({ id: "demo", identities: [], user_metadata: { role: "shop", joined: "2026-12-11", biz: { shopName: "예시 안경원 A", person: "홍길동", phone: "010-0000-0000", area: "동네 A" }, shop: { ages: ["middle"], price: "high", style: ["material", "fit"], intro: "" } } });
const hoursAgo = (h) => new Date(Date.now() - h * 36e5).toISOString();
const DEMO_DB = () => ({
  proposals: [
    { id: "P1", itemId: "G01", brand: "예시 공장 가", item: "예시 모델 A", message: "안녕하세요, 사장님. 티타늄으로 만든 20g 안경테를 소개합니다.\n샘플을 보여 드리고 싶습니다.", sent_at: hoursAgo(3), seen_at: null },
    { id: "P2", itemId: "G06", brand: "예시 공장 다", item: "예시 모델 F", message: "가벼운 티타늄 테를 찾으신다면 예시 모델 F를 권합니다.", sent_at: hoursAgo(26), seen_at: null },
    { id: "P3", itemId: "G04", brand: "예시 공장 나", item: "예시 모델 D", message: "예시 모델 D를 소개합니다. 샘플을 보내 드려도 될까요?", sent_at: hoursAgo(70), seen_at: hoursAgo(60) },
  ],
  asks: [{ itemId: "G04", brand: "예시 공장 나", item: "예시 모델 D", color: "C1", message: "샘플 1장을 먼저 보고 싶습니다.", created_at: hoursAgo(50), seen_at: hoursAgo(40), replied_at: null }],
});
