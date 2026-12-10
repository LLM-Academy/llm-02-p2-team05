# archive/

폐기·보류한 문서를 지우지 않고 옮겨 두는 곳입니다.

## 규칙
- `git mv`로 옮깁니다. 원래 위치를 알 수 있게 원래 경로를 `_`로 이은 폴더에 둡니다 (예: `docs/plan/` → `archive/docs_plan/`).
- 대체 문서가 있으면, 옮긴 문서 맨 위에 대체 문서 위치를 적습니다.
- 코드는 여기로 옮기지 않고 지웁니다 (git 이력에 남습니다).

## 보관 목록
| 날짜 | 원래 경로 | 이유 | 대체 문서 |
| --- | --- | --- | --- |
| 2026-12-08 | `docs/plan/20261208_persona_journey_valuechain_v1.html` | 기획 보드 페이지 5개로 나뉘어 대체됨 | [기획 보드 홈](../docs/plan/board/20261208_board_home_v1.html) |
| 2026-12-08 | `docs/research/20261208_daegu_eyewear_valuechain_v0.md` | v1이 최신 판 (v0에서 바뀐 것은 v1 8장) | [밸류체인 맵 v1](../docs/research/valuechain/20261208_daegu_eyewear_valuechain_v1.md) |
| 2026-12-09 | `apps/web/index.html` (소개 한 장, 준비 중) | 화면 시안 `studio.html`을 첫 화면으로 옮기면서 보관 (`archive/apps_web/`) | [apps/web/index.html](../apps/web/index.html) |
| 2026-12-09 | `docs/plan/20261208_opportunity_matrix_v1.csv` | PC판 매트릭스(A01~A10)를 최신본으로 정함 | [AX 기회 매트릭스 v1 (PC판)](../docs/plan/ax/20261209_ax_opportunity_matrix_v1.md) |
| 2026-12-09 | `docs/spec/images/agent_intake_v1.svg` | 제품 에이전트가 점검 + 대화형으로 바뀌어 설계 문서에서 쓰지 않음 (`archive/docs_spec_images/`) | [제품 에이전트 그림](../docs/spec/images/agent_product_v1.svg) |
| 2026-12-10 | `docs/research/reference/` 레퍼런스 조사 자료 21개 (상세페이지 경쟁사·보드·VOC·쇼핑몰 필터·구성 분석·통합 문서 v1·v2 등, 파일 목록은 `git log` 이력 참고) | 91곳 상세페이지 레퍼런스 HTML과 착용 사진 비교 HTML로 기준을 모음 | [91곳 상세페이지 레퍼런스](../docs/research/reference/20261210_eyewear_detail_page_reference_v1.html) |
| 2026-12-10 | `docs/research/reference/20261209_wearing_photo_methods_v1.html` 및 이 HTML이 참조하지 않는 이미지 109개 (`docs/research/reference/images/`) | 현행 상세페이지 레퍼런스 HTML이 쓰지 않는 자료라 옮김 (`archive/docs_research/reference/`) | [91곳 상세페이지 레퍼런스](../docs/research/reference/20261210_eyewear_detail_page_reference_v1.html) |
