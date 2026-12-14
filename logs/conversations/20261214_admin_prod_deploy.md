# 관리자 웹 운영 배포 연결과 DB 오류 시 로그인 화면 문제

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/admin-prod-deploy` / #[PR 번호]

## 요청
- "지금 관리자웹 되는지 확인해 볼래", "로컬이 아니라 서버에서 어떻게 접속해?", "sql을 줄래?", "고쳐 줘"

## 결정
- 최신 `dev`의 `apps/admin`을 로컬(로그인 끔)로 띄워 확인했다. 첫 화면이 로그인 화면으로 넘어갔고, 원인은 Supabase에 `ai_calls` 표가 없어 `/api/status`가 502를 낸 것이었다. 사용자가 `ai_calls_v1.sql`, `admin_v1.sql`을 실행한 뒤 모든 조회 API가 200이 됐다.
- 운영 배포: `deploy-admin.yml`은 `main` push로 운영 배포하게 되어 있지만, 자동 승격은 `github.token`으로 push해서 다른 워크플로가 깨어나지 않는다. 승격 워크플로가 브랜드·안경원 웹은 직접 실행하는데 관리자 앱은 빠져 있었다. 그래서 `main`에서 관리자 운영 배포가 한 번도 돌지 않았다. → `promote-dev-to-main.yml`에 `gh workflow run deploy-admin.yml --ref main`을 넣었다.
- 화면: `enter()`가 `/api/status`의 어떤 실패든 로그인 화면으로 보내서, DB 설정 문제가 로그인 문제처럼 보였다. → 4xx(로그인·권한)만 로그인 화면에 두고, 5xx(서버·DB 오류)는 화면에 들어가 각 화면이 오류를 보여 주게 했다. 서버의 관리자 확인(`auth.admin`)은 그대로라 데이터 보호는 바뀌지 않는다.
- 고르지 않은 것: 자동 승격을 PAT로 push하게 바꾸기 (토큰을 하나 더 관리해야 하고, 다른 배포들과 방식이 달라짐).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `.github/workflows/promote-dev-to-main.yml` | 승격 뒤 `deploy-admin.yml`도 실행 |
| 수정 | `apps/admin/web/admin.js` | 상태 확인이 5xx면 로그인 화면 대신 화면에 들어가 오류 표시 |
| 수정 | `apps/admin/README.md` | 자동 승격과 수동 운영 배포 방법 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 관리자 앱 테스트 | `pytest -q` (apps/admin) | 통과 (28개) |
| admin.js 문법 | `node --check` | 통과 |
| 워크플로 YAML | `yaml.safe_load` | 통과 |
| 5xx일 때 화면 진입 | 로컬(로그인 끔)에서 `/api/status`를 502로 바꿔 `enter()` 실행 | 통과 (화면에 들어가 "시험 오류 502" 표시) |
| 4xx일 때 로그인 화면 | 같은 방법으로 403 | 통과 (로그인 화면에 메시지) |
| 실제 데이터 조회 | SQL 실행 뒤 `/api/status`, `/api/calls`, `/api/quality`, `/api/data/tables`, `/api/data/actions`, `/api/tests/runs` | 통과 (모두 200) |
| 운영 배포가 실제로 도는지 | 다음 자동 승격 | 미확인 |

## 남은 일
- 이 PR은 `.github/workflows/`를 바꾸므로, 자동 승격의 봇 push가 거절될 수 있다 (`promote-dev-to-main.yml`의 오류 안내). 그러면 사람이 `dev → main` PR로 올린다. `[확인 필요]`
- 운영 주소 확인과 `ADMIN_USER_IDS` 등 Vercel 관리자 프로젝트 환경 변수 채우기 (사람).
