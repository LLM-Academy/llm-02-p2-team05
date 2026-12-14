# EyeOn 발표용 구조도·유저 플로우·화면 구성도

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/presentation-eyeon-structure` / PR 번호는 이 기록을 넣은 PR

## 요청
- 두 웹(브랜드 웹 `apps/web`, 안경원 웹 `apps/optical`)의 관계를 확인하고 구조도를 그려 달라.
- 글 위주 그림이 아니라 인포그래픽으로. "표와 연결 안 됨" 같은 문제 표시는 빼고, AI 서버는 두 웹이 같이 쓰는 것으로.
- 상세 글이 없는 간단본과, 하는 일(상세페이지·카탈로그 등)과 폴더(`apps/web` 등)를 적은 상세본 두 가지로. Admin도 AI 서버·Supabase처럼 두 웹이 같이 쓰는 곳으로 넣기.
- 오늘(12/14) 발표에 쓴다.
- 두 웹의 유저 플로우와 화면 구성도를 각각 그려 달라. 화면 구성도에는 화면 사이 흐름이 보이게. Admin 화면 구성도도 추가.

## 결정
- 모든 그림을 16:9(1280×720) `<section class="slide">` 한 장짜리 HTML로 만들어 `presentation/20261214/backup/`에 둠 (발표 자료 규칙).
- 구조도: 두 웹 아래에 "두 웹이 함께 쓰는 곳" 한 칸을 두고 AI 서버·Admin(예정)·Supabase를 나란히 놓음. Gemini·Cloudflare는 AI 서버 아래에 작게.
- 유저 플로우·화면 구성도의 화면 목록과 흐름은 12/11 기획서(팀 확인 전 초안)를 기준으로 함. 지금 코드에 없는 화면도 들어 있음 (안경원 도매몰은 다른 브랜치에서 만드는 중).
- Admin 화면은 `docs/plan-admin-page-needs` 브랜치의 관리자 앱 기획 v1을 기준으로 하고, P1 화면(품질·비용, 하네스 비교)은 "나중" 점선으로 표시.
- 고르지 않은 것: 처음 만든 문제점 카드가 있는 인포그래픽은 발표용이 아니라 빼고 저장소에 넣지 않음. 화면 썸네일만 나열한 첫 화면 구성도는 흐름이 안 보여 화살표를 넣은 판으로 바꿈.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `presentation/20261214/backup/20261214_eyeon_structure_simple_v1.html` | 서비스 구조도 간단본 |
| 추가 | `presentation/20261214/backup/20261214_eyeon_structure_detail_v1.html` | 서비스 구조도 상세본 |
| 추가 | `presentation/20261214/backup/20261214_brand_userflow_v1.html` | 브랜드 웹 유저 플로우 |
| 추가 | `presentation/20261214/backup/20261214_optical_userflow_v1.html` | 안경원 웹 유저 플로우 |
| 추가 | `presentation/20261214/backup/20261214_brand_screen_map_v1.html` | 브랜드 웹 화면 구성도 (흐름 포함) |
| 추가 | `presentation/20261214/backup/20261214_optical_screen_map_v1.html` | 안경원 웹 화면 구성도 (흐름 포함) |
| 추가 | `presentation/20261214/backup/20261214_admin_screen_map_v1.html` | Admin 화면 구성도 |
| 수정 | `presentation/README.md` | 발표 목록에 12/14 줄 추가 |
| 추가 | `logs/conversations/20261214_eyeon_structure_diagrams.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 그림 규칙(겹침·선·접근성 태그) | diagram-design 스킬의 `self_check.py`, `verify_geometry.py` | 통과 (7개 모두 0건) |
| 글자 겹침·잘림 | PNG로 그려 눈으로 확인 | 통과 (브랜드 유저 플로우는 맺음말 위치를 옮긴 마지막 수정본을 다시 그려 보지 않음) |
| PPT 내보내기 | `html_to_pptx.py` | 미확인 |
| Pages 발표 자료 탭 표시 | 병합 후 확인 | 미확인 |

## 남은 일
- 발표할 버전을 `backup/`에서 `presentation/20261214/` 바로 아래로 올리기.
- 같은 파일을 `dev`에도 PR로 넣기 (규칙).
- 기획서가 팀 확인으로 바뀌면 유저 플로우·화면 구성도를 v2로 다시 그리기.
- 별도 작업: 브랜드 웹의 안경원 화면 시안을 지우고 안경원 웹 안내로 바꾸는 코드(A안)는 아직 커밋하지 않음. 이 PR에는 넣지 않음.

## 출처
- `docs/plan/flow/20261211_brand_screens_v1.html`
- `docs/plan/flow/20261211_optical_mall_screens_v1.html`, `docs/plan/flow/20261211_optical_mall_userflow_v1.html`
- `docs/plan/20261214_admin_page_needs_v1.md` (`docs/plan-admin-page-needs` 브랜치, 12/14 확인)
- `apps/web/js/`, `apps/optical/js/`, `apps/server/` (`dev` 61125bc 기준으로 연결 관계 확인)
