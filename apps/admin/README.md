# apps/admin — 개발자용 관리자 앱

AI가 돌아가는 모습과 데이터를 개발자가 보고, 테스트(e2e·AI 하네스)를 실행하는 화면입니다. 배포는 브랜드 웹(`4sight`)과 **같은 Vercel 프로젝트·같은 주소의 `/admin/`** 아래입니다 (<https://4sight-eyewear.vercel.app/admin/>). 기획: [docs/plan/20261214_admin_page_needs_v1.md](../../docs/plan/20261214_admin_page_needs_v1.md)

## 어디에 붙나 (2026-12-14 결정: 브랜드 웹 안 `/admin`)

- 새 Vercel 프로젝트를 만들지 않고, 브랜드 웹 배포(`deploy-vercel.yml`)가 관리자 앱도 함께 올립니다. `.github/scripts/add_server_to_web.py`가 `apps/admin`을 `api/_admin/`으로 복사하고, 함수 `api/admin.py`가 `/admin/...`을 받습니다. AI 서버 함수(`api/index.py`)와는 코드를 서로 묶지 않습니다.
- 화면은 상대 경로만 씁니다. 내 컴퓨터에서는 `/`, 배포본에서는 `/admin/`에서 같이 동작합니다.
- **알아 둘 점:** 환경 변수는 프로젝트 하나에 함께 들어가므로, Supabase 비밀 키와 GitHub 토큰이 사용자 쪽 AI 서버 함수에도 환경 변수로는 보입니다. 그래서
  - AI 서버 코드는 이 이름들을 읽지 않습니다. `apps/server/tests/test_secrets.py`가 매번 확인합니다.
  - 관리자 앱 배포가 깨지면 같은 배포의 사용자 웹도 함께 멈춥니다 (배포 전에 두 앱의 테스트를 모두 돌림).
  - Vercel Deployment Protection은 사용자 웹까지 막으므로 쓰지 않습니다. 관리자 확인(Supabase 로그인 + `ADMIN_USER_IDS`)이 유일한 문입니다.
  - 브랜드 웹과 주소(origin)가 같아 브라우저 저장소를 함께 씁니다. 관리자 화면의 로그인은 브랜드 웹과 다른 이름으로, 그 탭의 sessionStorage에만 둡니다 (탭을 닫으면 다시 로그인). 그래도 브랜드 웹에 스크립트 주입(XSS) 문제가 생기면 같은 주소의 관리자 화면도 위험해집니다. **관리자 계정은 브랜드 웹에서 쓰지 않는 관리자 전용 계정**으로 두기를 권합니다.
- 나중에 분리하고 싶으면 `apps/admin`을 그대로 다른 Vercel 프로젝트에 올리면 됩니다 (기획 문서 D5).

## 화면

| 메뉴 | 화면 | 하는 일 |
| --- | --- | --- |
| AI 기록 | 상태판 | AI 서버가 켜져 있는지, 관리자 앱 키가 채워졌는지(이름만), 최근 하루 실제로 답한 모델 |
| | 호출 기록 | `ai_calls`를 기능·지시문·모델·결과·기간으로 찾기. 줄을 누르면 같은 화면 요청에 딸린 호출(다시 묻기, 다음 모델)만 봄 |
| | 사용량·한도 | 오늘 모두/한 사람 횟수와 한도(500/100), 날짜별 사용, 한도 80% 넘은 사람 |
| | 품질·비용 | 지시문별 성공률, 다시 물은 비율, 다음 모델로 넘어간 비율, p50/p95 시간, 토큰, 유료일 때 비용, 지시문 버전 |
| 데이터 관리 | 표 둘러보기 | 표별 줄 수와 최근 50줄. 문의 연락처는 가림. 고치기는 하지 않음 |
| | 정리 작업 | 지우지 못한 업로드 파일(1시간 넘음), 오래된 AI 호출 기록(기본 30일), 시험 계정의 오늘 사용 횟수 |
| | 시험 데이터 | 지어낸 브랜드·안경원 계정 만들기(`@eyeon.test`), 한 번에 지우기 |
| | 작업 기록 | 누가 언제 무엇을 지우거나 만들었는지 (`admin_actions`, 덧붙이기만 함) |
| 테스트 실행 | 실행하기 | e2e나 AI 하네스를 미리보기·운영 주소로 GitHub Actions에서 실행 |
| | 실행 목록·상세 | 결과, 항목별 통과/실패와 이유, Actions 실행 링크(스크린샷·로그) |
| | 하네스 비교 | 두 번의 하네스 결과를 항목별 점수로 비교 (지시문을 고치기 전·후) |

- 지우는 일은 두 번에 나눕니다. "몇 개인지 보기"로 숫자를 보고, 그 숫자를 그대로 보내야 지웁니다 (그 사이 바뀌면 거절). 지우기 **전에** 작업 기록을 남기고, 기록을 못 남기면 지우지 않습니다.
- 모든 값은 글자로만 화면에 넣습니다 (HTML로 해석하지 않음). 사용자가 넣은 글과 AI 답은 애초에 기록하지 않습니다.
- 실행하기는 GitHub Actions의 `e2e.yml`·`ai-harness.yml`을 부릅니다. 두 워크플로가 저장소에 없거나 토큰 권한이 없으면 GitHub 오류를 보여 주고, 그 실행은 error로 남습니다.

## 내 컴퓨터에서 실행

```powershell
cd apps/admin
python -m venv .venv
.venv\Scripts\pip install -r requirements-dev.txt
copy .env.example .env
.venv\Scripts\python -m uvicorn src.main:app --reload --port 8810
```

<http://localhost:8810/>을 엽니다. 로그인 없이 화면만 보려면 `.env`에 `ADMIN_LOGIN=off`를 넣습니다 (Vercel에서는 무시). 키가 비어 있으면 각 화면이 어떤 키가 없는지 알려 줍니다.

테스트 (실제 Supabase·GitHub를 부르지 않음):

```powershell
.venv\Scripts\python -m pytest -q
```

## Supabase 준비 (사람이 한 번)

SQL Editor에서 차례로 실행합니다. 다시 실행해도 됩니다.

1. `apps/server/sql/ai_server_v1.sql` (이미 했으면 건너뜀)
2. `apps/server/sql/ai_calls_v1.sql` (AI 호출 기록)
3. [sql/admin_v1.sql](sql/admin_v1.sql) (작업 기록, 테스트 실행·항목)

## 배포 (사람이 한 번)

1. 브랜드 웹 Vercel 프로젝트(`4sight`)의 환경 변수에 `.env.example`의 값을 넣습니다. **Production에만** 넣고 Preview에는 넣지 않습니다. 미리보기는 PR마다 새 주소가 생기므로 화면만 확인하고, 데이터는 운영 주소에서 봅니다.
2. `GITHUB_TOKEN`은 fine-grained 토큰으로 이 저장소만, 권한은 Actions: Read and write만 줍니다.
3. 테스트 실행용 GitHub Secrets (e2e·하네스 워크플로가 씀):

   | Secret | 값 |
   | --- | --- |
   | `ADMIN_URL` | `https://4sight-eyewear.vercel.app/admin`. 결과를 보낼 곳 |
   | `ADMIN_REPORT_TOKEN` | 관리자 앱 `TEST_REPORT_TOKEN`과 같은 값 |
   | `TEST_ACCOUNT_EMAIL`, `TEST_ACCOUNT_PASSWORD` | "시험 데이터"로 만든 계정 하나 (비밀번호는 `TEST_ACCOUNT_PASSWORD`로 정한 값) |
   | `SUPABASE_PUBLISHABLE_KEY` | 공개 키 (하네스가 시험 계정으로 로그인할 때) |

   워크플로는 `GITHUB_WORKFLOW_REF`(기본 `dev`) 브랜치의 파일로 돕니다. GitHub가 기본 브랜치(`main`)에도 그 워크플로 파일이 있어야 실행을 받는지는 `[확인 필요]`입니다. `dev → main` 자동 승격 뒤에는 둘 다 있습니다.

`main`에 들어가면 `.github/workflows/deploy-vercel.yml`이 AI 서버·관리자 앱 테스트를 돌린 뒤 브랜드 웹과 함께 운영으로 배포합니다. 브랜드 웹 배포가 되려면 GitHub Secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`가 `4sight` 프로젝트와 맞아야 합니다 (2026-12-14 지금 `Project not found`로 실패 중).

## 환경 변수

[.env.example](.env.example)에 이름과 설명이 있습니다. 아직 팀이 정하지 않은 값(관리자 정하는 방법 D4, 기록 보관 기간 D3, 시험 계정 도메인 D8, 서버가 비밀 키를 쓸지 D1)은 `[결정 필요]`로 표시했습니다.

## 폴더

| 위치 | 내용 |
| --- | --- |
| `src/main.py` | 앱 시작, 보안 헤더, 화면 파일 내기, `/config.js`(로그인 공개 값), `under("/admin")`(배포 때 붙는 모양) |
| `src/auth.py` | 관리자 확인 (Supabase 로그인 + `ADMIN_USER_IDS`), Actions 결과 받기 확인 |
| `src/supabase.py` | 비밀 키로 표·계정·파일 다루기 |
| `src/github.py` | 워크플로 실행, 실행 목록 |
| `src/actions.py` | 작업 기록 남기기 |
| `src/api/` | `ai.py`(AI 기록), `data.py`(데이터 관리), `tests.py`(테스트 실행) |
| `web/` | 화면 (`index.html`, `admin.css`, `admin.js`) |
| `sql/` | Supabase에서 한 번 실행할 SQL |
| `tests/` | 테스트 (가짜 Supabase·GitHub) |
