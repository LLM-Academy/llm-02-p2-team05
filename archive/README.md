<div align="center">

# 🗄️ archive

**폐기·보류한 문서를 지우지 않고 옮겨 두는 곳**

</div>

## 보관 목록

| 날짜 | 원래 경로 | 이유 | 대체 문서 |
| --- | --- | --- | --- |
| 2026-12-08 | `docs/plan/20261208_persona_journey_valuechain_v1.html` | 기획 보드 페이지 5개로 나뉨 | [기획 보드 홈](../docs/plan/board/20261208_board_home_v1.html) |
| 2026-12-08 | `docs/research/20261208_daegu_eyewear_valuechain_v0.md` | v1이 최신 판 | [밸류체인 맵 v1](../docs/research/valuechain/20261208_daegu_eyewear_valuechain_v1.md) |
| 2026-12-09 | `apps/web/index.html` (소개 한 장) | 화면 시안을 첫 화면으로 옮김 | [apps/web/index.html](../apps/web/index.html) |
| 2026-12-09 | `docs/plan/20261208_opportunity_matrix_v1.csv` | PC판 매트릭스를 최신본으로 정함 | [AX 기회 매트릭스 v1](../docs/plan/ax/20261209_ax_opportunity_matrix_v1.md) |
| 2026-12-09 | `docs/spec/images/agent_intake_v1.svg` | 제품 에이전트가 점검 + 대화형으로 바뀜 | [제품 에이전트 그림](../docs/spec/images/agent_product_v1.svg) |
| 2026-12-10 | `docs/research/reference/backup/` 레퍼런스 조사 21개 | 91곳 레퍼런스와 착용 사진 비교로 기준을 모음 (목록은 `git log`) | [91곳 상세페이지 레퍼런스](../docs/research/reference/20261210_eyewear_detail_page_reference_v1.html) |

## 폴더

| 폴더 | 원래 위치 |
| --- | --- |
| `apps_web/` | `apps/web/` |
| `docs_plan/` | `docs/plan/` |
| `docs_research/` | `docs/research/` |
| `docs_spec_images/` | `docs/spec/images/` |

## 규칙

- `git mv`로 옮기고, 원래 경로를 `_`로 이은 폴더에 둡니다 (예: `docs/plan/` → `archive/docs_plan/`).
- 대체 문서가 있으면 옮긴 문서 맨 위에 대체 문서 위치를 적습니다.
- 넣을 때 같은 PR에서 위 목록에 한 줄 더합니다.
- 코드는 여기로 옮기지 않고 지웁니다 (git 이력에 남음).
