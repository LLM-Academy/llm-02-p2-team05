# apps/admin — 개발자용 관리자 앱

AI가 돌아가는 모습과 데이터를 개발자가 보고, 테스트(e2e·AI 하네스)를 실행하는 화면입니다. 사용자 웹(`apps/web`, `apps/optical`)과 **다른 Vercel 프로젝트**에 올립니다. 기획: [docs/plan/20261214_admin_page_needs_v1.md](../../docs/plan/20261214_admin_page_needs_v1.md)

## 왜 따로 두나

- 모두의 데이터를 읽고 지울 수 있는 Supabase 비밀 키와, GitHub Actions를 실행하는 토큰을 이 프로젝트에만 둡니다. 사용자 웹·AI 서버에는 이 키가 없습니다.
- 주소가 달라 사용자가 알 일이 없고, 관리자 앱 배포가 실패해도 사용자 웹은 그대로입니다.

## 화면과 역할

윗줄 메뉴는 `홈 · 점검 · 검토 · AI · 데이터 · 팀`입니다. 주소는 `#메뉴/탭/id`라 새로 고침해도 같은 화면입니다. 윗줄 오른쪽 표시: 운영 / 미리보기 / 내 컴퓨터 (미리보기에는 비밀 키가 없어 데이터가 비어 보일 수 있음).

| 메뉴 | 탭 | 하는 일 |
| --- | --- | --- |
| 홈 | 완료 현황 | 지금 점검(진행 막대), 내가 할 일(수동 확인·보정·승인), 트랙 카드(메인 4개 큼, 부가 2개 작음, 못 채운 기준), 최근 일 5개 |
| 점검 | 점검 | 10회 점검 시작(브랜드 웹·안경원 웹·AI 서버 주소와 라운드 수), 점검 목록. 줄을 누르면 **기준 × 라운드 표**: 칸 = ✓ 통과 · ✗ 실패 · – 건너뜀 · ◌ 미구현 · ? 보류 · · 아직 (색만으로 구분하지 않음). 시험·검토·수동 결과가 다르면 나쁜 쪽을 보이고 칸에 점. 칸을 누르면 오른쪽 판에 시험 결과·단계 화면·검토·수동 결과 입력. 진행 중인 점검에는 **[점검 끝내기]**(두 번 확인), 승인 화면에는 **[종합 검토 시작]**, UI 평가 탭 맨 아래에는 점수·지적 입력 폼 |
| | 한 번 실행 | e2e(브랜드/안경원)·AI 하네스·검토 작업을 한 번만 실행 (트랙 `only`, 검토 대상 실행 고르기) |
| | 실행 결과 / 비교 | 실행 목록과 항목별 결과(트랙·기준·미구현), 하네스 두 번 비교 |
| | UI 평가 | 0·5·10라운드 화면별·너비별(1280/768/375) 디자이너 평균, 사용자 과업 결과 |
| 검토 | 검토 기록 | Claude 검토 요약·심각도별 수·근거 없음 수, 검토표(칸을 누르면 오른쪽 판), 채점 코드 구멍 목록 |
| | 보정 | 1라운드에서 고른 시험 20개를 사람이 먼저 판정. Claude 판정은 20개를 다 넣어야 보임. 일치 18/20 이상이어야 승인 가능 |
| | 승인 | 승인 조건 체크, 트랙별 must, 못 채운 기준·미구현, 종합 검토. [완료 확정]·[다시 점검(사유 필수)] |
| AI | 대시보드 | 첫 화면. 5초마다 새로 봄. **접속자**, **에이전트**(기능 8개 카드), **키**(AI 키별 오늘 호출·429, 모델별 한도), **최근 실행** 30건 |
| | 상태 / 호출 / 사용량 / 품질 | AI 서버·환경 변수 상태, `ai_calls` 검색, 오늘 횟수와 한도, 지시문별 성공률·시간·비용 |
| | 실행 단계 | 에이전트 실행(`agent_runs`·`agent_steps`)의 단계별 도구·결과·시간. 표가 아직 없으면 안내만 |
| 데이터 | 표 / 정리 / 시험 계정 / 작업 기록 | 표별 줄 수와 최근 50줄(연락처 가림), 정리(미리 보기), 지어낸 계정 만들기·지우기, 작업 기록(실행자·역할 포함) |
| 팀 | 팀원 | 팀원 표, 역할 바꾸기·빼기, **초대 링크**(화면에 한 번만 보임, 메일은 보내지 않음), 있는 계정으로 더하기, 내 이름·비밀번호 |
| | 열쇠 | 로봇 열쇠 3개가 채워졌는지와 마지막으로 쓴 때 (값은 보이지 않음) |

| 역할 | 할 수 있는 일 |
| --- | --- |
| 관리자(owner) | 전부. 팀원 관리, 지우기, 시험 계정 지우기, 승인 |
| 검토자(reviewer) | 보기 + 점검·실행 시작, 수동 결과, 보정 판정, 시험 계정 만들기, 정리 미리 보기 |
| 보기(viewer) | 읽기만. 단추는 숨김 (서버도 다시 막음) |

- 팀원 표(`admin_members`)가 비어 있거나 읽을 수 없을 때만 `ADMIN_USER_IDS`가 비상 열쇠로 통합니다 (관리자 역할, 화면에 안내). 팀원 표에 한 명이라도 있으면 표에 있는 사람만 들어옵니다.
- 로봇은 사람 로그인 대신 `X-Robot-Token` 머리글을 씁니다: `TEST_REPORT_TOKEN`(Actions 결과 보내기), `CHECK_ROBOT_TOKEN`(n8n의 점검 순서), `REVIEW_BOT_TOKEN`(Claude 검토 등록). 셋이 서로 같으면 모든 로봇 요청을 503으로 거절합니다.
- 점검 기준은 [sql/check_items_v1.json](sql/check_items_v1.json)이 원본이고, `check_items` 표에는 앱이 처음 쓸 때 맞춰 넣습니다.
- 작업 기록(`admin_actions`)에는 `actor_kind`(person·robot·emergency)와 `role`이 같이 남습니다.

- 지우는 일은 두 번에 나눕니다. "몇 개인지 보기"로 숫자를 보고, 그 숫자를 그대로 보내야 지웁니다 (그 사이 바뀌면 거절). 지우기 **전에** 작업 기록을 남기고, 기록을 못 남기면 지우지 않습니다.
- 화면 요청은 30초 안에 답이 없으면 끊고 "/api/live: 30초 동안 응답이 없습니다"처럼 어느 요청인지 보여 줍니다. 불러오는 동안은 "불러오는 중... N초"로 몇 초째인지 보입니다. 로그인 정보(supabase-js `getSession`)가 8초 넘게 응답하지 않아도 같은 방식으로 이유를 보여 줍니다.
- 홈은 서비스 현황 대시보드입니다 (`GET /api/overview` 하나로 그림, `web/screens_home.js`): 지금 실행 중·오늘 AI 요청·오늘 화면 방문·오늘 오류, 주의할 것(키 한도·끊김·AI 서버 꺼짐·확정 대기), 맨 위는 **전체**, 그 아래 AI 서버·응답 모델(마지막 성공 시각), 이어서 **브랜드 웹 / 안경원 웹 2단**(각각 오늘 요청·성공률·오류·방문, 많이 쓴 기능 3개, 접어 둔 전체 기능 표와 기능별 마지막 성공 시각), 어느 화면에 사람이 많이 가나(7일), 최근 7일 추이, 품질 점검 요약. 화면 틀은 `index.html`의 `<template data-frame="home/overview">`에 HTML로 있고 JS는 값만 채웁니다. 기능이 어느 웹 것인지는 `src/api/ai.py`의 `OPTICAL_ROUTES`(서버 파일 기준, 실행 기록에는 부른 웹이 남지 않음 `[확인 필요]`)로 나눕니다. 15초마다 새로 읽습니다. 예전 홈(점검 완료 현황)은 점검 메뉴 > 완료 현황으로 옮겼습니다. 화면 방문은 브랜드 웹·안경원 웹의 `js/track.js`가 화면이 바뀔 때 `track_view()`로 남깁니다 (앱 이름·화면 이름·탭마다 임의 번호만. 로그인 id·글은 안 보냄. 내 컴퓨터·자동 시험 브라우저에서는 안 보냄). "탭 수"는 사람 수가 아니라 브라우저 탭 수입니다.
- 탭은 바로 뜹니다. 로그인하면 다른 탭을 뒤에서 미리 읽어 두고(`warm`), 한 번 본 화면은 기억해 두었다가 다시 열면 먼저 보여 준 뒤 새 값으로 바꿉니다. 화면의 고정된 틀(카드 제목, 표 머리, T1~T10 칸)은 `web/index.html`에 HTML로 적어 두었고(`<template data-frame="메뉴/탭">`), 탭을 누르면 서버를 기다리지 않고 먼저 보여 준 뒤 값만 채웁니다. 새 탭을 만들면 그 틀도 같이 적습니다. "불러오는 중"은 틀이 없는 화면(id가 붙는 상세, 필터를 건 호출 기록)에서만 나옵니다. 로그인 정보는 `onAuthStateChange`로 기억해 요청마다 `getSession`을 기다리지 않습니다. 로그아웃하면 기억한 화면을 비웁니다.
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
3-1. `apps/server/sql/page_views_v1.sql` (화면 방문 기록. 홈의 "어디에 사람이 많이 가나"가 이것을 읽음. 안 해도 홈은 뜨고 그 칸만 안내 문구가 나옴)
4. `apps/server/sql/ai_calls_v2.sql` (호출 기록에 키 번호, 대시보드 "키")
5. `apps/server/sql/ai_calls_v3.sql` (유형 추천, 적는 동안 확인, 브랜드·안경 추천, 검수 AI도 기록되게 허용 목록 넓힘)
6. [sql/admin_v1.sql](sql/admin_v1.sql) (작업 기록, 테스트 실행·항목)
   [sql/admin_v2.sql](sql/admin_v2.sql) (팀원 표, 점검 표) → [sql/admin_v3.sql](sql/admin_v3.sql) (검토·보정·UI 평가) → [sql/admin_v4.sql](sql/admin_v4.sql) (점검 기준 트랙을 T1~T10에서 T1~T20으로 넓힘. 2026-12-17 `4sight`에 실행함). **첫 관리자 한 줄은 사람이 `admin_members`에 직접 넣습니다** (admin_v2.sql 안내). 그 전에는 `ADMIN_USER_IDS`로 들어옵니다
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
| `src/auth.py` | 관리자 확인 (Supabase 로그인 + 팀원 표 역할, 비상 열쇠 `ADMIN_USER_IDS`), 로봇 열쇠 확인 |
| `src/checkdata.py` | 점검 기준 불러오기, 시험 결과 모으기, 규칙(10/10 등) 판정 |
| `src/supabase.py` | 비밀 키로 표·계정·파일 다루기 |
| `src/github.py` | 워크플로 실행, 실행 목록 |
| `src/actions.py` | 작업 기록 남기기 |
| `src/api/` | `ai.py`(AI 기록), `data.py`(데이터 관리), `tests.py`(테스트 실행), `team.py`(팀·초대), `checks.py`(점검·홈), `reviews.py`(검토·보정·승인·UI 평가) |
| `web/` | 화면 (`index.html`, `admin.css`, `admin.js` 바탕·AI·데이터·테스트, `screens_checks.js` 홈·점검·검토, `screens_team.js` 팀, `boot.js` 시작) |
| `sql/` | Supabase에서 한 번 실행할 SQL, 점검 기준 목록(`check_items_v1.json`) |
| `tests/` | 테스트 (가짜 Supabase·GitHub) |
