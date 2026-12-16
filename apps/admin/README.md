# apps/admin — 개발자용 관리자 앱

AI가 돌아가는 모습과 데이터를 개발자가 보고, 테스트(e2e·AI 하네스)를 실행하는 화면입니다. 사용자 웹(`apps/web`, `apps/optical`)과 **다른 Vercel 프로젝트**에 올립니다. 기획: [docs/plan/20261214_admin_page_needs_v1.md](../../docs/plan/20261214_admin_page_needs_v1.md)

## 왜 따로 두나

- 모두의 데이터를 읽고 지울 수 있는 Supabase 비밀 키와, GitHub Actions를 실행하는 토큰을 이 프로젝트에만 둡니다. 사용자 웹·AI 서버에는 이 키가 없습니다.
- 주소가 달라 사용자가 알 일이 없고, 관리자 앱 배포가 실패해도 사용자 웹은 그대로입니다.

## 화면

| 메뉴 | 화면 | 하는 일 |
| --- | --- | --- |
| AI | 대시보드 | 첫 화면. 5초마다 새로 봄. **접속자**(최근 5분 안에 AI를 쓴 사람과 실행 중인 기능), **에이전트**(기능 8개 카드, 실행 중이면 깜빡임, 오늘 횟수·오류·끊김), **키**(AI 키별 오늘 호출·성공·429, 모델별 사용/하루 한도/남은 횟수, 앱 한도 500/100), **최근 실행** 30건 (`ai_runs`, `ai_calls.key_slot`) |
| | 상태 | AI 서버가 켜져 있는지, 관리자 앱 환경 변수가 채워졌는지(이름만), 최근 하루 실제로 답한 모델 |
| | 호출 | `ai_calls`를 기능·지시문·모델·결과·기간으로 찾기. 줄을 누르면 같은 화면 요청에 딸린 호출(다시 묻기, 다음 모델)만 봄 |
| | 사용량 | 오늘 모두/한 사람 횟수와 한도(500/100), 날짜별 사용, 한도 80% 넘은 사람 |
| | 품질 | 지시문별 성공률, 다시 물은 비율, 다음 모델로 넘어간 비율, p50/p95 시간, 토큰, 유료일 때 비용, 지시문 버전 |
| 데이터 | 표 | 표별 줄 수와 최근 50줄. 문의 연락처는 가림. 고치기는 하지 않음 |
| | 정리 | 지우지 못한 업로드 파일(1시간 넘음), 오래된 AI 호출·실행 기록(기본 30일), 시험 계정의 오늘 사용 횟수 |
| | 시험 계정 | 지어낸 브랜드·안경원 계정 만들기(`@eyeon.test`), 한 번에 지우기 |
| | 작업 기록 | 누가 언제 무엇을 지우거나 만들었는지 (`admin_actions`, 덧붙이기만 함) |
| 테스트 | 실행 | e2e나 AI 하네스를 미리보기·운영 주소로 GitHub Actions에서 실행 |
| | 결과 | 결과, 항목별 통과/실패와 이유, Actions 실행 링크(스크린샷·로그) |
| | 비교 | 두 번의 하네스 결과를 항목별 점수로 비교 (지시문을 고치기 전·후) |

- 지우는 일은 두 번에 나눕니다. "몇 개인지 보기"로 숫자를 보고, 그 숫자를 그대로 보내야 지웁니다 (그 사이 바뀌면 거절). 지우기 **전에** 작업 기록을 남기고, 기록을 못 남기면 지우지 않습니다.
- 화면 요청은 30초 안에 답이 없으면 끊고 "/api/live: 30초 동안 응답이 없습니다"처럼 어느 요청인지 보여 줍니다. 불러오는 동안은 "불러오는 중... N초"로 몇 초째인지 보입니다. 로그인 정보(supabase-js `getSession`)가 8초 넘게 응답하지 않아도 같은 방식으로 이유를 보여 줍니다.
- 모든 값은 글자로만 화면에 넣습니다 (HTML로 해석하지 않음). 사용자가 넣은 글과 AI 답은 애초에 기록하지 않습니다.
- 키 한도: Gemini 무료 한도는 키가 아니라 Google 프로젝트마다 세고, 하루 한도는 태평양 시간 0시에 다시 찹니다 (https://aistudio.google.com/docs/rate-limits, 2026-12-14 확인). 모델별 하루 횟수는 로그인해야 보이는 https://aistudio.google.com/rate-limit 에 있어서, 보고 `GEMINI_RPD`에 넣습니다 `[확인 필요]`. 넣지 않으면 "한도 모름"으로 나옵니다. 넣은 모델은 오늘 호출이 없어도 "0 / 한도"로 보입니다. Cloudflare는 모델 구분 없이 "(그림)" 한 줄로 셉니다. Cloudflare는 하루 그림 장수 `CLOUDFLARE_DAILY_IMAGES`(기본 68, 계산값)로 셉니다. 키 개수는 AI 서버 `/ai/status`의 `text_keys`로 압니다.
- 실행하기는 GitHub Actions의 `e2e.yml`·`ai-harness.yml`을 부릅니다. 두 워크플로가 저장소에 없거나 토큰 권한이 없으면 GitHub 오류를 보여 주고, 그 실행은 error로 남습니다.

## 내 컴퓨터에서 실행

```powershell
cd apps/admin
python -m venv .venv
.venv\Scripts\pip install -r requirements-dev.txt
copy .env.example .env
.venv\Scripts\python -m uvicorn src.main:app --reload --port 8810
```

파비콘(EyeOn 로고)은 브랜드 웹 것을 복사해 씁니다. 저장소 맨 위에서 `python .github/scripts/add_shared_to_admin.py`를 한 번 실행합니다 (복사본은 git에 올리지 않음, 배포할 때는 워크플로가 실행).

<http://localhost:8810/>을 엽니다. 로그인 없이 화면만 보려면 `.env`에 `ADMIN_LOGIN=off`를 넣습니다 (Vercel에서는 무시). 키가 비어 있으면 각 화면이 어떤 키가 없는지 알려 줍니다.

테스트 (실제 Supabase·GitHub를 부르지 않음):

```powershell
.venv\Scripts\python -m pytest -q
```

## Supabase 준비 (사람이 한 번)

SQL Editor에서 차례로 실행합니다. 다시 실행해도 됩니다.

1. `apps/server/sql/ai_server_v1.sql` (이미 했으면 건너뜀)
2. `apps/server/sql/ai_calls_v1.sql` (AI 호출 기록)
3. `apps/server/sql/ai_runs_v1.sql` (AI 실행 기록, 대시보드)
4. `apps/server/sql/ai_calls_v2.sql` (호출 기록에 키 번호, 대시보드 "키")
5. `apps/server/sql/ai_calls_v3.sql` (유형 추천, 적는 동안 확인, 브랜드·안경 추천, 검수 AI도 기록되게 허용 목록 넓힘)
6. [sql/admin_v1.sql](sql/admin_v1.sql) (작업 기록, 테스트 실행·항목)
7. `apps/server/sql/ai_calls_v5.sql` (`ai_calls_v4.sql`까지 실행한 뒤. 카탈로그·브랜드 추천도 기록되게 허용 목록 넓힘)

## 배포 (사람이 한 번)

1. Vercel에서 새 프로젝트를 만듭니다 (Root Directory는 비워 둠. 워크플로가 `apps/admin`을 올림).
2. 프로젝트 id를 GitHub Secrets `VERCEL_ADMIN_PROJECT_ID`에 넣습니다. `VERCEL_TOKEN`, `VERCEL_ORG_ID`는 브랜드 웹과 같습니다.
3. Vercel 관리자 프로젝트의 환경 변수(**Production**)에 `.env.example`의 값을 넣습니다. 비밀 키(`SUPABASE_SECRET_KEY`, `GITHUB_TOKEN`, `TEST_REPORT_TOKEN`)는 **Preview에 넣지 않는 것**을 권장합니다. 미리보기는 PR마다 새 주소가 생기므로, 화면만 확인하고 데이터는 운영 주소에서 봅니다.
4. Vercel 프로젝트 Settings → Deployment Protection을 켭니다 (팀원만 열 수 있게). 관리자 확인(ADMIN_USER_IDS)과 별개로 한 겹 더 막습니다 `[확인 필요: 무료 요금제에서 되는 범위]`.
5. `GITHUB_TOKEN`은 fine-grained 토큰으로 이 저장소만, 권한은 Actions: Read and write만 줍니다.
6. 테스트 실행용 GitHub Secrets (e2e·하네스 워크플로가 씀):

   | Secret | 값 |
   | --- | --- |
   | `ADMIN_URL` | 관리자 앱 운영 주소 (`https://...`). 결과를 보낼 곳 |
   | `ADMIN_REPORT_TOKEN` | 관리자 앱 `TEST_REPORT_TOKEN`과 같은 값 |
   | `TEST_ACCOUNT_EMAIL`, `TEST_ACCOUNT_PASSWORD` | "시험 데이터"로 만든 계정 하나 (비밀번호는 `TEST_ACCOUNT_PASSWORD`로 정한 값) |
   | `SUPABASE_PUBLISHABLE_KEY` | 공개 키 (하네스가 시험 계정으로 로그인할 때) |

   워크플로는 `GITHUB_WORKFLOW_REF`(기본 `dev`) 브랜치의 파일로 돕니다. GitHub가 기본 브랜치(`main`)에도 그 워크플로 파일이 있어야 실행을 받는지는 `[확인 필요]`입니다. `dev → main` 자동 승격 뒤에는 둘 다 있습니다.

`main`에 들어가면 `.github/workflows/deploy-admin.yml`이 테스트를 돌린 뒤 운영으로 배포합니다. `dev`로 가는 PR은 미리보기로 배포합니다.

- `dev → main` 자동 승격의 push는 다른 워크플로를 깨우지 않으므로, `promote-dev-to-main.yml`이 브랜드·안경원 웹과 함께 `deploy-admin.yml`도 직접 실행합니다.
- 바로 운영에 올리려면 GitHub Actions → "관리자 앱 배포 (Vercel)" → Run workflow에서 브랜치를 `main`으로 실행합니다. 운영 주소는 그 실행의 요약(Summary)에 나옵니다.

## 환경 변수

[.env.example](.env.example)에 이름과 설명이 있습니다. 아직 팀이 정하지 않은 값(관리자 정하는 방법 D4, 기록 보관 기간 D3, 시험 계정 도메인 D8, 서버가 비밀 키를 쓸지 D1)은 `[결정 필요]`로 표시했습니다.

## 폴더

| 위치 | 내용 |
| --- | --- |
| `src/main.py` | 앱 시작, 보안 헤더, 화면 파일 내기, `/config.js`(로그인 공개 값) |
| `src/auth.py` | 관리자 확인 (Supabase 로그인 + `ADMIN_USER_IDS`), Actions 결과 받기 확인 |
| `src/supabase.py` | 비밀 키로 표·계정·파일 다루기 |
| `src/github.py` | 워크플로 실행, 실행 목록 |
| `src/actions.py` | 작업 기록 남기기 |
| `src/api/` | `ai.py`(AI 기록), `data.py`(데이터 관리), `tests.py`(테스트 실행) |
| `web/` | 화면 (`index.html`, `admin.css`, `admin.js`) |
| `sql/` | Supabase에서 한 번 실행할 SQL |
| `tests/` | 테스트 (가짜 Supabase·GitHub) |
