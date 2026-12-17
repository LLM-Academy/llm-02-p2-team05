// 분류 값 사전: 브랜드 웹과 안경원 웹(EYEON 라인업)이 같은 분류 값을 쓰게 하는 한 곳입니다.
// 기준: EYEON 라인업이 거르는 값 (docs/agent/20261215_done_criteria_v3.md 9절 9번). 고칠 때는 이 파일만 고칩니다.
// - apps/web/js/vocab.js가 원본이고, 안경원 웹에는 .github/scripts/add_shared_to_optical.py가 복사합니다 (복사본은 git에 올리지 않음).
// - 브랜드 웹은 제품을 올릴 때 이 사전으로 값을 바꿔 저장하고(mall_link.js), EYEON 라인업은 DB에서 읽을 때 한 번 더 바꿉니다(products_db.js).
//   그래서 옛 값("안경", "검정", "순티타늄")으로 올라간 제품도 필터에 걸립니다.
// - 사진 AI가 읽은 값도 이 사전으로 확인합니다 (하네스 T9-02).
// - 아래 JSON 덩어리는 파이썬 시험도 읽습니다. 표시(<vocab-json>)와 JSON 모양(큰따옴표, 쉼표)을 지켜 주세요.
// <vocab-json>
const VOCAB = {
  "use": ["시력교정 안경", "선글라스", "기능성 안경", "스포츠"],
  "material": ["플라스틱", "금속", "콤비", "티타늄", "베타 티타늄", "스테인리스", "아세테이트", "TR90", "울템"],
  "materialGroup": {"티타늄": "금속", "베타 티타늄": "금속", "스테인리스": "금속", "아세테이트": "플라스틱", "TR90": "플라스틱", "울템": "플라스틱"},
  "color": ["블랙", "브라운", "그레이", "골드", "실버", "네이비", "투명", "호피", "기타"],
  "origin": ["대구 생산", "국내 생산", "해외 OEM"],
  "frame": ["라운드", "오벌", "스퀘어", "직사각", "캣아이", "다각", "보잉", "하금테", "기타"],
  "rim": ["풀림", "반무테", "무테"],
  "alias": {
    "use": {
      "optical": "시력교정 안경", "안경": "시력교정 안경", "안경테": "시력교정 안경", "시력교정": "시력교정 안경",
      "sun": "선글라스", "blue": "기능성 안경", "블루라이트": "기능성 안경", "블루라이트 안경": "기능성 안경",
      "sport": "스포츠", "스포츠 고글": "스포츠"
    },
    "material": {
      "ti": "티타늄", "tiall": "티타늄", "순티타늄": "티타늄", "순 티타늄": "티타늄", "베타티타늄": "베타 티타늄",
      "ac": "아세테이트", "mix": "콤비", "metal": "금속", "금속테": "금속", "금속(확인 필요)": "금속", "금속테 (티타늄인지 확인 필요)": "금속",
      "tr90": "TR90", "스텐": "스테인리스"
    },
    "color": {
      "black": "블랙", "검정": "블랙", "검은색": "블랙", "silver": "실버", "은색": "실버", "brown": "브라운",
      "gold": "골드", "금색": "골드", "navy": "네이비", "gray": "그레이", "grey": "그레이", "회색": "그레이",
      "clear": "투명", "tortoise": "호피", "거북이": "호피"
    },
    "origin": {"ok": "국내 생산", "no": "해외 OEM"},
    "frame": {
      "round": "라운드", "oval": "오벌", "square": "스퀘어", "rect": "직사각", "cat": "캣아이", "poly": "다각",
      "aviator": "보잉", "browline": "하금테", "other": "기타"
    },
    "rim": {"full": "풀림", "half": "반무테", "rimless": "무테"}
  }
};
// </vocab-json>

// 값 하나를 사전 값으로: 사전 값이면 그대로, 별칭이면 바꾸고, 모르면 빈 글자 ("" = 필터에 안 걸리고 화면에는 "문의"로 보임).
function vocabOf(kind, value) {
  const v = String(value ?? "").trim();
  if (!v) return "";
  if (VOCAB[kind].includes(v)) return v;
  return VOCAB.alias[kind][v] || VOCAB.alias[kind][v.toLowerCase()] || "";
}
const vocabUse = (v) => vocabOf("use", v);
const vocabMaterial = (v) => vocabOf("material", v);
// 색은 제품이 가진 색 전부 (브랜드 웹의 black, 은색, 옛 DB의 검정 모두). 모르는 색은 "기타", 같은 색은 한 번만.
const vocabColors = (list) => [...new Set([].concat(list ?? []).filter((c) => String(c ?? "").trim()).map((c) => vocabOf("color", c) || "기타"))];
const vocabOrigin = (status) => vocabOf("origin", status);
// 소재의 큰 분류 (금속, 플라스틱). 콤비와 모르는 값은 빈 글자.
const vocabGroup = (material) => VOCAB.materialGroup[vocabMaterial(material)] || "";
// 사진 AI가 읽은 값이 사전으로 설명되는지. 칸 이름은 서버 답(fields[].key)과 같음: type, shape, rim, colors, material
const VOCAB_LOOK = { type: "use", shape: "frame", rim: "rim", colors: "color", material: "material" };
function vocabLookOk(key, value) {
  const kind = VOCAB_LOOK[key];
  if (!kind) return false;
  return [].concat(value ?? []).every((v) => !!vocabOf(kind, v));
}
if (typeof module !== "undefined") module.exports = { VOCAB, vocabOf, vocabUse, vocabMaterial, vocabColors, vocabOrigin, vocabGroup, vocabLookOk };
