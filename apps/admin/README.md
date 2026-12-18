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

Supabase 비밀 키를 쓰므로 사용자 웹과 **다른 Vercel 프로젝트**로 배포합니다.

## 실행

```powershell
cd apps/admin
python -m venv .venv
.venv\Scripts\pip install -r requirements-dev.txt
copy .env.example .env
.venv\Scripts\python -m uvicorn src.main:app --reload --port 8810
```

화면만 보려면 `.env`에 `ADMIN_LOGIN=off` (내 컴퓨터에서만 됨).

## 환경 변수

| 이름 | 필수 | 값 얻는 곳 |
| --- | --- | --- |
| `SUPABASE_PUBLISHABLE_KEY` | ✅ | Supabase → Project Settings → API Keys (`sb_publishable_`) |
| `SUPABASE_SECRET_KEY` | ✅ | 같은 곳 (`sb_secret_`). **이 앱에만** |
| `GITHUB_TOKEN` | 점검 실행 | GitHub fine-grained 토큰 (이 저장소, Actions 읽기·쓰기) |
| `TEST_REPORT_TOKEN` | 점검 실행 | 아무 긴 글자. GitHub Secret `ADMIN_REPORT_TOKEN`과 같게 |
| `CHECK_ROBOT_TOKEN`, `REVIEW_BOT_TOKEN` | 선택 | 아무 긴 글자 (n8n, Claude 검토용). 로봇 열쇠 3개는 서로 달라야 함 |
| `ADMIN_USER_IDS` | 처음만 | 첫 관리자의 Supabase 사용자 id (팀원 표가 비었을 때만 씀) |
| `ADMIN_LOGIN` | 선택 | `off`면 로컬에서 로그인 없이 |
| 그 밖 | 선택 | `SUPABASE_URL`·`GITHUB_REPO`·`AI_SERVER_URL`은 채워져 있음. 기본값 있는 값은 [.env.example](.env.example) |

## 처음 한 번

1. **Supabase 표** · SQL Editor에서 `apps/server/sql/`의 `ai_calls_v1`~`v5`, `ai_runs_v1`, `page_views_v1`, 그다음 [sql/](sql/)의 `admin_v1`~`v4`를 차례로 실행
2. **첫 관리자** · Supabase에서 사용자를 만들고 `admin_members`에 `owner`로 한 줄 넣기 ([admin_v2.sql](sql/admin_v2.sql) 맨 위)
3. **Vercel** · 새 프로젝트, Root Directory `apps/admin`, 위 환경 변수는 Production에만
4. **GitHub Secrets** · `ADMIN_URL`, `ADMIN_REPORT_TOKEN`, `TEST_ACCOUNT_EMAIL`, `TEST_ACCOUNT_PASSWORD`, `SUPABASE_PUBLISHABLE_KEY`
5. **팀원** · 관리자 웹 → 팀 → 초대 링크

## 폴더

| 위치 | 내용 |
| --- | --- |
| `src/` | FastAPI: `main.py` 시작, `auth.py` 권한, `api/` 관리 API |
| `web/` | 화면 |
| `sql/` | Supabase SQL, 점검 기준 `check_items_v1.json` |
| `tests/` | 테스트 (가짜 Supabase·GitHub) |
