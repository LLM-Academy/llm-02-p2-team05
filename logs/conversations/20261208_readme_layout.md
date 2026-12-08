# README 첫 화면을 다른 프로젝트 README 형식으로 다시 쓰기

- 날짜: 2026-12-08
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `docs/plan-readme-layout` / PR 번호는 PR 본문 참고

## 요청
- 사용자가 보여 준 다른 프로젝트 README 캡처(가운데 로고·한 줄 소개·배지·링크 줄·소개 문단·주요 기능 표·기술 스택 배지 표)처럼 우리 README를 써 달라.

## 결정
- 최신 `dev`의 README를 바탕으로 고쳤다. 작업하던 브랜치(`chore/config-pages-results`)의 README는 `dev`보다 오래된 판이라 쓰지 않았다.
- 첫 화면: 가운데 정렬로 제목, 한 줄 소개, shields.io 배지 4개(기여자·이슈·PR·`dev` 마지막 커밋), 링크 줄, 웹페이지 그림.
- 소개 문단 + 3줄 요약(팀·기간, 대상, MVP 범위). 기간 12/7~12/17은 `docs/plan/20261208_deliverable_map_v1.md` 기준. MVP 범위는 분류표 C5가 아직 보류라 `[결정 필요]`.
- 주요 기능 표: 서비스 기획 v1의 기능 7개. 구현 전이라 모두 ⚪, 범위가 정해지지 않은 착용 사진·영문 책자·인스타 글은 `[결정 필요]`.
- 기술 스택 표: 저장소에서 확인되는 것만 배지로 넣음(HTML, Vercel, GitHub Pages, GitHub Actions, Python, Slack, Claude Code). 웹 프레임워크·서버·LLM은 `[결정 필요]`. 근거 파일 위치를 함께 적음.
- "지금 개발 중인 것", "볼 수 있는 곳", "실행 방법"은 `dev` 내용 그대로. 폴더 구조·협업 규칙은 `<details>`로 접음.
- 고르지 않은 것: 로고 그림 새로 만들기 → 저장소에 로고가 없고 브랜드가 정해지지 않아 웹페이지 화면 그림으로 대신함. 정하지 않은 LLM·프레임워크를 후보로 배지에 넣기 → 확인되지 않은 정보라 뺌.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `README.md` | 첫 화면·소개·주요 기능·기술 스택 절 추가, 폴더 구조·협업 규칙 접기 |
| 추가 | `logs/conversations/20261208_readme_layout.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| README 상대 링크 대상 파일이 있는지 | 링크한 경로를 `test -e`로 확인 | 통과 |
| 문서 안 위치 링크(`#웹-배포-vercel` 등) 제목이 있는지 | 해당 문서에서 제목 검색 | 통과 |
| 배지 그림이 GitHub에서 실제로 나오는지 | GitHub에서 보지 않음 | 미확인 |

## 남은 일
- MVP 범위(C5), 웹 프레임워크·서버·LLM이 정해지면 주요 기능 상태와 기술 스택 표를 고침
- 로고가 생기면 첫 화면 그림을 로고로 바꿈

## 출처
- `docs/plan/20261208_service_plan_v1.md`, `docs/plan/spec.md`, `docs/plan/feedback_triage_v1.md`, `docs/plan/20261208_deliverable_map_v1.md`, `apps/README.md`, `.github/workflows/`
