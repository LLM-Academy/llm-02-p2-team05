<div align="center">

# 🛠️ 관리자 웹

**AI 에이전트가 어떻게 돌았는지 보고, 데이터를 정리하고, 품질 점검을 돌리는 팀 운영 콘솔**

[배포본](https://4sight-admin.vercel.app/) (팀원 계정만)

<img src="../../docs/images/readme_shot_admin_ai_v1.jpg" alt="관리자 웹 AI 대시보드 (가짜 데이터)" width="720">

</div>

## 주요 기능

| 메뉴 | 기능 |
| --- | --- |
| 🏠 홈 | 두 웹의 AI 요청·오류·방문 현황 |
| 🤖 AI | 실행 중인 에이전트, 단계별 실행 기록, 키별 사용량 |
| ✅ 점검 | E2E·AI 하네스 실행, 기준 × 라운드 결과표 |
| 🔍 검토 | Claude 검토, 사람 보정, 완료 승인 |
| 🗃️ 데이터 | 표 보기·정리, 시험 계정 만들기·지우기 |
| 👥 팀 | 팀원 초대, 역할(관리자·검토자·보기) |

Supabase 비밀 키와 GitHub 토큰을 쓰므로 사용자 웹과 **다른 Vercel 프로젝트**로 배포합니다.

## 로컬에서 실행

Python 3.12. 저장소 맨 위에서 파비콘을 한 번 복사하고, `apps/admin`에서 설치합니다.

```powershell
python .github/scripts/add_shared_to_admin.py
cd apps/admin
python -m venv .venv
.venv\Scripts\pip install -r requirements-dev.txt
copy .env.example .env
.venv\Scripts\python -m uvicorn src.main:app --reload --port 8810
```

<http://localhost:8810> 을 엽니다.

| 보고 싶은 것 | `.env`에 넣을 것 |
| --- | --- |
| 화면만 | `ADMIN_LOGIN=off` (데이터 칸은 "키 없음" 안내로 비어 보임) |
| 실제 기록·데이터 | `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` + 팀원 표에 있는 계정으로 로그인 |
| 점검 실행 | 위 + `GITHUB_TOKEN`, `TEST_REPORT_TOKEN` |

## 환경 변수

`.env.example`을 `.env`로 복사해 채웁니다. 배포본은 Vercel **관리자 프로젝트**에만 넣습니다 (사용자 웹·AI 서버 프로젝트에는 넣지 않음). 화면에는 채워졌는지(○/×)만 보이고 값은 안 보입니다.

| 이름 | 필수 | 값 얻는 곳 / 기본값 | 하는 일 |
| --- | --- | --- | --- |
| **로그인** | | | |
| `SUPABASE_URL` | ✅ | 채워져 있음 | Supabase 주소 |
| `SUPABASE_PUBLISHABLE_KEY` | ✅ | Supabase → Project Settings → API Keys (`sb_publishable_`) | 로그인 |
| `ADMIN_USER_IDS` | 처음만 | Supabase → Authentication → Users의 사용자 id | 팀원 표가 비었을 때만 쓰는 비상 열쇠 |
| `ADMIN_LOGIN` | | `off` (로컬만 됨) | 로그인 없이 보기 |
| **데이터** | | | |
| `SUPABASE_SECRET_KEY` | ✅ | 같은 화면 (`sb_secret_`) | 모든 표 읽기·정리. **이 앱에만** |
| `AI_CALLS_KEEP_DAYS` | | 30 | AI 호출 기록을 두는 날 수 |
| `TEST_EMAIL_DOMAIN` | | `eyeon.test` | 이 끝의 계정만 시험 계정으로 지움 |
| `TEST_ACCOUNT_PASSWORD` | | 정하는 값 | 시험 계정 비밀번호 (비우면 임의) |
| **점검 실행** | | | |
| `GITHUB_TOKEN` | 점검 | GitHub fine-grained 토큰 (이 저장소, Actions 읽기·쓰기만) | 워크플로 실행 |
| `GITHUB_REPO` | | 채워져 있음 | 실행할 저장소 |
| `GITHUB_WORKFLOW_REF` | | `dev` | 워크플로를 돌릴 브랜치 |
| `TEST_REPORT_TOKEN` | 점검 | 아무 긴 글자. GitHub Secret `ADMIN_REPORT_TOKEN`과 같게 | Actions가 결과를 보낼 때 |
| `CHECK_ROBOT_TOKEN` | | 아무 긴 글자 | n8n이 점검을 진행할 때 |
| `REVIEW_BOT_TOKEN` | | 아무 긴 글자 | Claude 검토가 결과를 올릴 때 |
| `ADMIN_BASE_URL` | 초대 | 관리자 웹 주소 | 초대 링크가 돌아올 곳 |
| `E2E_HOSTS` | | `.vercel.app` | E2E가 열어도 되는 주소 |
| `AI_SERVER_URL` | | 채워져 있음 | 상태판·하네스가 부르는 AI 서버 |
| **한도 표시** | | | |
| `GEMINI_RPD` | | `모델=하루 횟수`, 쉼표로 | 모델별 오늘 호출 / 한도 |
| `CLOUDFLARE_DAILY_IMAGES` | | 68 | 착용샷 하루 한도 |

로봇 열쇠 3개(`TEST_REPORT_TOKEN`, `CHECK_ROBOT_TOKEN`, `REVIEW_BOT_TOKEN`)는 **서로 달라야** 합니다. 같으면 로봇 요청을 모두 거절합니다.

## 처음 한 번 (새 환경에 세울 때)

1. **Supabase 표** · SQL Editor에서 `apps/server/sql/`의 `ai_server_v1`, `ai_calls_v1`부터 최신 번호까지, `ai_runs_v1`, `page_views_v1`을 실행하고, [sql/](sql/)의 `admin_v1` → `v4`를 실행
2. **첫 관리자** · Supabase → Authentication → Users → Add user로 계정을 만들고 SQL로 넣기

   ```sql
   insert into public.admin_members (user_id, email, role, status)
   values ('<사용자 id>', '<이메일>', 'owner', 'active');
   ```

3. **Vercel** · 새 프로젝트, Root Directory `apps/admin`, "Include files outside the root directory" 켬, 위 환경 변수는 Production에만
4. **GitHub Secrets** · `ADMIN_URL`(관리자 웹 주소), `ADMIN_REPORT_TOKEN`, `TEST_ACCOUNT_EMAIL`, `TEST_ACCOUNT_PASSWORD`(데이터 → 시험 계정으로 만든 계정), `SUPABASE_PUBLISHABLE_KEY`
5. **팀원** · 관리자 웹 → 팀 → 초대 링크

## 시험

```powershell
.venv\Scripts\python -m pytest -q
```

가짜 Supabase·GitHub로 돌아 실제 데이터를 건드리지 않습니다.

## 폴더

| 위치 | 내용 |
| --- | --- |
| `src/` | FastAPI: `main.py` 시작, `config.py` 환경 변수, `auth.py` 권한, `api/` 관리 API |
| `web/` | 화면 |
| `sql/` | Supabase SQL, 점검 기준 `check_items_v1.json` |
| `tests/` | 테스트 |

## 관련 문서

[관리자 웹 필요 기능 v2](../../docs/plan/20261215_admin_page_needs_v2.md) · [화면 구성](../../docs/plan/20261215_admin_page_screens_v1.md) · [홈 대시보드](../../docs/plan/20261217_admin_home_dashboard_v1.md) · [완료 점검 기준](../../docs/agent/20261215_done_criteria_v3.md) · [10회 점검 구조](../../docs/plan/20261217_test_round10_structure_v1.md)
