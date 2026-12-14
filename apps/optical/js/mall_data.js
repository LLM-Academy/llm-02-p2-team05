// 몰에 나오는 예시 브랜드와 안경. 모두 지어낸 값입니다 (docs/research/data/20261211_demo_factories_v2.csv를 바탕으로, 분류 값과 소재는 아래 기준에 맞게 고침).
// 브랜드가 승인한 실제 안경은 DB에 제품 표가 생긴 뒤에 나옵니다. 모르는 값은 비워 두고 화면에서 "문의"로 씁니다.
// 분류는 docs/research/category/20261210_eyewear_category_v1.md(테 모양, 림, 소재, 크기, 착용감, 색상)와
// docs/research/matching/20261211_daegu_matching_criteria_v1.md(용도, 생산지, 가격대)를 따릅니다.
// use: 용도, frame: 테 모양, rim: 림 형태, color: 대표색, origin: 생산지. fit: 업체가 확인한 착용감 (예시라 비어 있음)
const BRANDS = [
  { id: "F01", name: "예시 공장 가", origin: "대구 생산", price: "15만~30만 원", motto: "가볍고 오래 쓰는 티타늄 테", year: 2004 },
  { id: "F02", name: "예시 공장 나", origin: "대구 생산", price: "5만~15만 원", motto: "매일 쓰기 편한 가벼운 테", year: 2011 },
  { id: "F03", name: "예시 공장 다", origin: "국내 생산", price: "5만~15만 원", motto: "코와 귀에 닿는 곳을 부드럽게", year: 2016 },
];
const ITEMS = [ // size: 렌즈 폭, 코 다리, 다리 길이(mm). lead: 영업일. shape: 그림 모양
  { id: "G01", brand: "F01", name: "예시 모델 A", material: "티타늄", weight: 20, size: [46, 18, 140], colors: 3, moq: 30, lead: 28, sample: "유료 10,000원", shape: "round", use: "시력교정 안경", frame: "라운드", rim: "풀림", color: "블랙", origin: "대구 생산" },
  { id: "G02", brand: "F01", name: "예시 모델 B", material: "아세테이트", weight: 31, size: [50, 19, 145], colors: 4, moq: 30, lead: 30, sample: "1회 무료", shape: "square", use: "시력교정 안경", frame: "스퀘어", rim: "풀림", color: "호피", origin: "대구 생산" },
  { id: "G03", brand: "F02", name: "예시 모델 C", material: "TR90", weight: 14, size: [44, 17, 135], colors: 2, moq: 30, shape: "oval", use: "시력교정 안경", frame: "오벌", rim: "풀림", color: "투명", origin: "대구 생산" },
  { id: "G04", brand: "F02", name: "예시 모델 D", material: "스테인리스", weight: 15, size: [48, 18, 140], colors: 3, moq: 30, lead: 32, sample: "1회 무료", shape: "boston", use: "시력교정 안경", frame: "다각", rim: "풀림", color: "실버", origin: "대구 생산" },
  { id: "G05", brand: "F03", name: "예시 모델 E", material: "울템", weight: 15, size: [42, 16, 130], colors: 5, moq: 30, lead: 26, sample: "유료 5,000원", shape: "oval", use: "선글라스", frame: "오벌", rim: "풀림", color: "네이비", origin: "국내 생산" },
  { id: "G06", brand: "F03", name: "예시 모델 F", material: "티타늄", weight: 19, size: [52, 17, 138], colors: 2, moq: 30, lead: 35, sample: "1회 무료", shape: "half", use: "시력교정 안경", frame: "하금테", rim: "반무테", color: "골드", origin: "국내 생산" },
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
