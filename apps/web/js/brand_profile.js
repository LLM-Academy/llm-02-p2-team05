// 브랜드 상세 소개: 연혁, 만드는 생각, 공장, 만드는 순서, 품질 검사와 불량 대응.
// 근거: 현직자 면담(2026-12-16, 설문 PDF) — 판매처는 샘플을 직접 보고 고르며, 브랜드 소개 자료를 "항상 보여 준다"고 했고
//       새 제품과 기존 제품을 함께 보여 줘야 거래가 이어진다고 했습니다. 안경원 브랜드관(apps/optical/js/mall.js story())과 같은 항목입니다.
// 값은 대표가 적거나 AI가 올린 자료에서 찾은 글이며 DB.brand[키]에 문자열로 둡니다. 카탈로그와 상세페이지는 이 글을 그대로 옮겨 싣습니다 (AI가 새로 지어 쓰지 않음).
// [키, 이름, 영어 제목, 안내, 예시, 칸 수]
const BPROF = [
  ["history", "브랜드 연혁", "Our history", "연도 한 줄에 사건 하나씩 적어 주세요. 판매처가 오래 믿고 거래할 곳인지 볼 때 가장 먼저 찾습니다.", "2012 통영 도남동 18평 작업장에서 시작\n2016 TR90 사출기를 들여 가벼운 보잉형 추가\n2024 62평 공장, 직원 13명, 월 850개 생산", 5],
  ["philosophy", "만드는 생각", "How we make", "브랜드가 지키는 원칙을 서너 가지로 적어 주세요. 예: 새 색은 계절마다, 재고 모델은 4영업일 안에 출고", "첫째, 색은 바다에서 가져온다. 둘째, 약속한 날짜를 지킨다.", 4],
  ["factory", "공장과 생산 능력", "Factory", "위치, 규모, 인원, 월 생산량, 주요 설비, 바쁜 달에 늦어지는 점까지 솔직하게 적어 주세요.", "경남 통영시 자사 공장, 62평, 직원 13명, 월 약 850개. 병목은 연마 공정, 6~8월은 납기 평균 3일 늦어짐", 5],
  ["process", "만드는 순서", "How it is made", "공정을 한 줄에 하나씩 순서대로 적어 주세요.", "판재 선별과 색 확인\n절삭과 사출\n드럼 연마\n조립과 힌지 매립", 5],
  ["quality", "품질 검사와 불량 대응", "Quality and returns", "검사하는 단계, 불량일 때 교체·반품 기준, 기간을 적어 주세요. 판매처가 꼭 묻는 내용입니다.", "출고 후 12개월 안의 제조 결함은 사진과 로트 번호를 받아 4영업일 안에 교체", 4],
];
const BPROF_MAX = 700; // 칸마다 글자 수 제한
const bprofText = (k) => { const v = typeof DB !== "undefined" ? DB.brand?.[k] : ""; return typeof v === "string" && v !== "skip" ? v.trim() : ""; };
const bprofKeys = () => BPROF.filter(([k]) => bprofText(k)).map(([k]) => k);
const bprofLines = (t) => String(t || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
// "2012 내용", "2012년: 내용", "2012년 - 내용"을 연도와 내용으로 가름. 연도가 없으면 null
const bprofYear = (line) => { const m = line.match(/^(\d{4})\s*년?\s*[:\-·.]?\s*(.+)$/); return m ? [m[1], m[2]] : null; };
const bprofStep = (line) => line.replace(/^\s*(?:\d{1,2}\s*[.)]|[-·•])\s*/, "");

// 한 칸의 본문 HTML. 연혁은 연도와 사건, 만드는 순서는 번호 목록, 나머지는 문단
function bprofBody(k, e = esc) {
  const lines = bprofLines(bprofText(k));
  if (k === "history") return `<ol class="bp-tl">${lines.map((l) => { const y = bprofYear(l); return y ? `<li><b>${e(y[0])}</b><span>${e(y[1])}</span></li>` : `<li><span>${e(l)}</span></li>`; }).join("")}</ol>`;
  if (k === "process") return `<ol class="bp-steps">${lines.map((l) => `<li>${e(bprofStep(l))}</li>`).join("")}</ol>`;
  return lines.map((l) => `<p>${e(l)}</p>`).join("");
}
// 글자만 (AI에 자리를 알릴 때와 편집 화면 설명용)
const bprofPlain = (k) => bprofLines(bprofText(k)).join(" / ");

// 카탈로그 한 장에 들어갈 만큼 줄이기 위한 자르기 (연혁은 앞 6개, 나머지는 앞 3줄)
const bprofCut = (k) => bprofLines(bprofText(k)).slice(0, k === "history" ? 6 : k === "process" ? 5 : 3).map((x) => (x.length > 220 ? x.slice(0, 219) + "…" : x));

// AI에 보낼 브랜드 정보에 상세 소개를 더합니다 (이름은 화면 글자). 카탈로그 AI와 아이디어 AI가 씁니다
const bprofFacts = (into) => { for (const [k, name] of BPROF) if (bprofText(k)) into[name] = bprofText(k); return into; };
