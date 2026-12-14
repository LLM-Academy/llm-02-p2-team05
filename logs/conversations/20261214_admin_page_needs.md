# 개발자용 관리자 앱에 필요한 것 정리

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `docs/plan-admin-page-needs` / PR 번호는 올린 뒤 확인

## 요청
- AI가 돌아갈 때 그 정보와 데이터를 보는 관리자 페이지가 필요하다. 개발자가 보는 페이지이고, 무엇이 필요한지 찾아 달라.
- 발표에 쓸 수 있게 HTML로, `docs/plan/flow/20261208_screen_map_v1.html` 같은 구조로 그려 달라. 에이전트도 같은 방식으로 그려 달라.
- 데이터 관리, e2e·하네스를 실행하고 결과를 보는 화면도 있어야 한다. 웹 배포와 분리하는 것을 바탕으로 해 달라.
- "다른 프로젝트"가 무엇인지 물음 → Vercel 프로젝트(주소·환경 변수·배포가 따로인 단위)라고 설명.

## 결정
- 관리자 앱은 메뉴 3개(AI 기록, 데이터 관리, 테스트 실행)로 나누고, 먼저 만들 화면은 11개, 나중 화면은 2개(품질·비용 분석, 하네스 비교)로 정리.
- 지금 서버는 AI 호출 기록을 남기지 않으므로 `ai_calls` 표가 가장 먼저. 기록 지점은 `llm.py`의 `_gemini`, `draw` 두 곳.
- 관리자 앱은 안경원 웹처럼 다른 Vercel 프로젝트(`apps/admin/`, `deploy-admin.yml`)로 배포하는 안을 제안. Supabase 비밀 키와 GitHub 토큰은 관리자 앱에만 둠.
- AI 서버는 비밀 키 없이 두고, 기록은 사용자 토큰으로 RPC `log_ai_call()`을 불러 남기는 안 (지금 `use_ai()`와 같은 방식).
- e2e·AI 하네스는 관리자 앱이 GitHub Actions(`workflow_dispatch`)를 실행하는 방식으로 제안.
- 사용자가 넣은 글과 AI 답은 처음엔 남기지 않고 호출 정보만 남기는 안.
- 고르지 않은 것:
  - 관리자 화면을 `apps/web/admin.html`로 사용자 웹 안에 두는 안 → 강한 키가 사용자 쪽 프로젝트에 들어가므로 뺌 (첫 초안에서 바꿈).
  - LLM 기록 전용 외부 도구(Langfuse, Helicone 등) → 무료 범위·데이터 보관 위치를 확인하지 않았고, 호출 지점이 두 곳뿐이라 표를 직접 두는 쪽을 제안. `[미검증]`으로 표시.
- 문서 위치: 기획 문서라 `docs/plan/`. 같은 내용의 md와 html은 같은 폴더에 둠. 발표 슬라이드(`presentation/`)로 옮기는 것은 하지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/plan/20261214_admin_page_needs_v1.md` | 필요한 것, 지금 코드 현황, 배포 분리, 화면 13개, 표·코드, 만드는 순서, 정할 것 D1~D9 |
| 추가 | `docs/plan/20261214_admin_page_needs_v1.html` | 화면 맵, 배포 구조, AI 에이전트 구조 그림 3장 (화면 맵 v1과 같은 형식) |
| 추가 | `logs/conversations/20261214_admin_page_needs.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 그림 3장이 겹치지 않고 그려짐 | 앱 안 브라우저로 html을 1500px 폭에서 열어 캡처 | 통과 |
| 체크 상자로 나중 화면 켜기, 화면 수 바뀜 | 4번 체크 후 "만들 화면 12개" 확인 | 통과 |
| 문서의 코드 사실 (호출 지점, 표, 테스트 수, 배포 워크플로) | `apps/server/src`, `sql`, `tests`, `.github/workflows` 직접 읽음 | 통과 |
| Gemini 응답의 토큰 수 칸, Vercel에서 메모리 값 유지, Vercel 함수에서 브라우저 실행 | 확인하지 않음 | 미확인 |

## 남은 일
- 팀이 정할 것 D1~D9 (문서 7절).
- AI 서버 배포가 두 갈래(`deploy-vercel.yml`로 `4sight`에 합침, `deploy-server.yml`로 따로)인데 지금 어느 쪽을 쓰는지 `[확인 필요]`.
- `config.py`의 AI별 모델·여러 키·Claude 설정을 `llm.py`가 쓰지 않음 → 별도 PR로 고칠지 결정.
- 관리자 앱을 만들면 `apps/README.md`, `CLAUDE.md` 폴더 표에 `apps/admin/` 추가, Vercel 새 프로젝트와 Secrets `VERCEL_ADMIN_PROJECT_ID` 등록.

## 출처
- `apps/server/src/agent/llm.py`, `apps/server/src/api/ai.py`, `apps/server/src/supabase.py`, `apps/server/src/config.py`
- `apps/server/sql/ai_server_v1.sql`, `apps/server/sql/proposals_v1.sql`, `apps/server/.env.example`, `apps/server/tests/`
- `.github/workflows/deploy-vercel.yml`, `deploy-optical.yml`, `deploy-server.yml`
- `docs/plan/flow/20261208_screen_map_v1.html` (그림 형식)
