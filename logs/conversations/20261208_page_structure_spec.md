# 상세페이지 구성 규칙과 서비스 명세 v1

- 날짜: 2026-12-08
- 담당: 소형
- 도구: Claude Code (클라우드)
- 브랜치 / PR: `docs/plan-page-structure-spec` / #[PR 번호는 PR 생성 후 확인]

## 요청
- 현재 버전을 pull하고 다음 작업으로 넘어가자 (작업 중 dev를 한 번 더 받아 반영).
- 산출물 8번 상세페이지 구성 규칙: 7개 섹션 순서, 섹션별 필수 항목과 글자 수, 안경 사이즈 표기(렌즈폭·브릿지·다리 길이), 원산지 문구 기준.
- 산출물 9번 spec v1: 입력(사진·사양·강점·업력·타깃 국가), 출력(언어별 상세페이지), 흐름(입력 → v1 → 피드백 → v2 + 수정 기록), 에이전트 6개, 범위 제외 항목.
- 확인되지 않은 것은 `[확인 필요]`로 표시. 결과는 `docs/plan/page_structure.md`, `docs/plan/spec.md`.

## 결정
- 섹션 순서는 페르소나 상세 프로필의 바이어 읽는 순서를 따라 "제품 → 이야기 → 거래 조건 → 문의"로 정함 (첫 화면, 핵심 사양, 디자인과 착용감, 만듦새와 원산지, 브랜드, 거래 조건, 문의).
  - 고르지 않은 것: 업력·브랜드 이야기를 첫 화면에 두기. 바이어는 제품부터 본다는 설정(상세 프로필 4절)과 맞지 않음.
- 글자 수는 영어 기준 `[팀 기준]`으로 두고, 일본어·중국어 기준은 영어판 테스트 뒤 정함.
- 사이즈는 `48-21-145 mm` 한 줄과 항목별 표를 함께 씀. □ 기호는 웹에서 깨질 수 있어 하이픈으로 통일.
- 원산지는 업체가 기준 충족을 확인한 경우에만 `Made in Korea`. 모르면 원산지 문구를 빼고 공정만 사실대로 씀.
- spec 범위는 주제 피드백 v1(상세페이지 1종)을 따름. dev의 웹 소개 페이지(#12)가 착용 사진·책자·인스타 글까지 적고 있어 `[결정 필요]`로 남김.
- 파일명은 요청받은 경로(`page_structure.md`, `spec.md`)를 그대로 씀. CLAUDE.md의 `_v1` 규칙과 다를 수 있어 PR에서 확인 요청.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/plan/page_structure.md` | 상세페이지 구성 규칙 v1 |
| 추가 | `docs/plan/spec.md` | 서비스 명세 v1 |
| 추가 | `logs/conversations/20261208_page_structure_spec.md` | 이 대화 기록 |
| 수정 | `docs/README.md` | `plan/` 설명에 두 문서 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 문서 안 상대 링크가 깨지지 않음 | 링크 경로마다 파일 존재 확인 (스크립트) | 통과 |
| ISO 8624 용어 정의 | ISO 8624:2020 미리보기 PDF 열람 | 통과 (3.1.3, 3.1.6, 3.1.7) |
| ISO 12870 표시 형식(□) | 미리보기에 해당 절 없음 | 미확인 |
| 미국 안경테 원산지 표시 | CBP Informed Compliance Publication "Eyewear" 열람 | 통과 (11쪽) |
| 대외무역법 시행령·대외무역관리규정 조문 | JETRO 일본어 비공식 번역본 열람 | 미확인 (현행 조문 대조 필요) |
| 섹션 구성이 바이어에게 맞는지 | 협업 업체 테스트 | 미확인 |

## 남은 일
- 결과물 범위 `[결정 필요]`: 상세페이지 1종인지, 웹 소개 페이지처럼 착용 사진·책자·인스타 글까지인지.
- 대외무역관리규정 제76·86조 현행 조문 확인, 협업 업체의 실제 원산지 표기 확인.
- 일본어·중국어 사양 이름과 원산지 표기 원어민 검수.

## 출처
- `docs/plan/20261208_feedback_v1.md`, `docs/plan/20261208_persona_profile_v1.md`, `docs/research/20261208_persona_v1.md`, `docs/research/20261208_painpoint_v1.md`, `docs/research/20261208_export_journey_v1.md`, `docs/research/20261208_eyewear_export_marketing_valuechain_v1.md`, `docs/research/20261208_daegu_eyewear_valuechain_v0.md`, `docs/research/20261208_daegu_eyewear_voc_source_check.md`, `apps/web/index.html`
- https://cdn.standards.iteh.ai/samples/75385/59e6265d21874ffda836e446a9834774/ISO-8624-2020.pdf
- https://cdn.standards.iteh.ai/samples/2368/4655dc8765fd49e09a78949c9c4891d2/ISO-12870-1997.pdf
- https://cbp.gov/sites/default/files/assets/documents/2020-Feb/icp_eyewear_3.pdf
- https://www.jetro.go.jp/ext_images/jfile/country/kr/trade_02/pdfs/kr2B030_mark_of_origin.pdf
