# AI 서버를 웹 Vercel 프로젝트에 합치기

- 날짜: 2026-12-11
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/server-merge-into-web` / 미정

## 요청
- Vercel 서버 연결과 AI 서버가 이상하니 다시 봐 달라.
- 서버를 따로 두지 말고 웹 Vercel 프로젝트에 합쳐 달라.

## 결정
- 원인: AI 서버가 배포된 적이 없고(`VERCEL_SERVER_PROJECT_ID` 없음), 웹에 서버 주소도 비어 있었다.
- 웹과 AI 서버를 `4sight` 프로젝트 하나, 같은 주소로 배포한다. 키가 이미 그 프로젝트에 있고 설정할 것이 적다.
- 배포할 때 `apps/server`를 `apps/web/api`로 복사한다. 프로젝트의 Root Directory(`apps/web`)를 바꾸지 않아도 된다.
- 고르지 않은 것: 프로젝트 따로 두기(설정이 많음), Vercel Services(베타이고 Root Directory를 바꿔야 함).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `.github/scripts/add_server_to_web.py` | AI 서버를 웹에 합침 |
| 수정 | `.github/workflows/deploy-vercel.yml` | 서버 테스트, 합치기 단계 |
| 수정 | `.github/workflows/promote-dev-to-main.yml` | 따로 하던 AI 서버 배포 실행을 뺌 |
| 수정 | `.github/scripts/set_login_key.py`, `apps/web/js/ai.js` | `AI_SERVER_URL`을 없애고 같은 주소 사용 |
| 수정 | `apps/server/src/agent/wearing.py` | 주석 |
| 수정 | `README.md`, `apps/README.md`, `apps/server/README.md`, `docs/git-convention.md` | 배포 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 테스트 | pytest 70개 | 통과 |
| 미리보기 배포 | Vercel CLI로 소스 배포 | 통과 |
| 주소 연결 | 미리보기의 `/ai/status`, `/health`, 첫 화면 | 통과 |
| 로그인 없이 막힘 | `/ai/summary` 401 | 통과 |
| 서버 코드가 주소로 안 보임 | `/api/_server/...` 404 | 통과 |
| GitHub Actions 배포 | PR에서 확인 | 미확인 |
| 운영에서 로그인 후 AI 사용 | SQL 실행과 운영 배포 뒤 | 미확인 |

## 남은 일
- Supabase에서 `apps/server/sql/ai_server_v1.sql` 실행
- 안 쓰게 된 파일 4개 삭제 여부 `결정 필요`: `.github/workflows/deploy-server.yml`, `apps/server/vercel.json`, `apps/server/.vercelignore`, `apps/server/main.py`
