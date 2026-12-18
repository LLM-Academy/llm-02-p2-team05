# apps/admin — 관리자 웹 (운영 콘솔)

팀이 쓰는 운영·검증 화면입니다. 아이웨어 웹·라인업 웹에서 AI 에이전트가 어떻게 돌았는지 단계별로 보고, 데이터를 정리하고, E2E·AI 하네스 점검을 실행·승인합니다. 사용자는 이 웹을 볼 일이 없습니다.

| | |
| --- | --- |
| 배포 주소 | <https://4sight-admin.vercel.app/> (팀원 계정만 로그인) |
| 만든 방식 | FastAPI 하나가 화면(`web/`)과 관리 API(`/api/*`)를 함께 냄 |
| 배포 | 사용자 웹과 **다른 Vercel 프로젝트** |
| 기획 | [관리자 웹 필요 기능 v2](../../docs/plan/20261215_admin_page_needs_v2.md), [화면 구성](../../docs/plan/20261215_admin_page_screens_v1.md) |

**왜 따로 두나**: 모두의 데이터를 읽고 지울 수 있는 Supabase 비밀 키와, GitHub Actions를 실행하는 토큰을 이 프로젝트에만 둡니다. 사용자 웹·AI 서버에는 이 키가 없고, 관리자 웹 배포가 실패해도 사용자 웹은 그대로 돕니다.

## 처음 설정하는 순서 (사람이 한 번)

새 환경에 관리자 웹을 세울 때 이 순서대로 합니다. 각 단계의 자세한 값은 아래 절에 있습니다.

| # | 할 일 | 어디서 | 자세히 |
| --- | --- | --- | --- |
| 1 | Supabase에 관리자용 표 만들기 | Supabase › SQL Editor | [Supabase 준비](#supabase-준비) |
| 2 | 첫 관리자 계정 만들고 팀원 표에 넣기 | Supabase › Authentication, SQL Editor | [첫 관리자](#첫-관리자-넣기) |
| 3 | 환경 변수 채우기 | 내 컴퓨터 `apps/admin/.env`, 배포는 Vercel | [환경 변수](#환경-변수) |
| 4 | 내 컴퓨터에서 켜 보기 | PowerShell | [내 컴퓨터에서 실행](#내-컴퓨터에서-실행) |
| 5 | Vercel 프로젝트 만들고 배포 | Vercel | [배포](#배포) |
| 6 | 점검(E2E·하네스)용 GitHub 토큰과 Secrets | GitHub | [배포](#배포) 5~6 |
| 7 | 다른 팀원 초대 | 관리자 웹 › 팀 › 팀원 › 초대 링크 | [화면](#화면과-하는-일) |

## 내 컴퓨터에서 실행

```powershell
cd apps/admin
python -m venv .venv
.venv\Scripts\pip install -r requirements-dev.txt
copy .env.example .env
.venv\Scripts\python -m uvicorn src.main:app --reload --port 8810
```

<http://localhost:8810/>을 엽니다. 파비콘(EyeOn 로고)은 아이웨어 웹 것을 복사해 씁니다: 저장소 맨 위에서 `python .github/scripts/add_shared_to_admin.py`를 한 번 실행합니다 (복사본은 git에 올리지 않음, 배포 때는 빌드가 실행).

| 보고 싶은 것 | `.env`에 넣을 것 | 결과 |
| --- | --- | --- |
| 화면 모양만 | `ADMIN_LOGIN=off` | 로그인 없이 들어감. 데이터 칸은 "어떤 키가 없다"는 안내로 비어 보임 |
| 실제 기록·데이터 | `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` + 팀원 표에 있는 계정으로 로그인 | 운영 DB의 기록을 봄 (비밀 키는 모두의 데이터를 읽고 지울 수 있으니 조심) |
| 점검 실행 | 위 + `GITHUB_TOKEN`, `TEST_REPORT_TOKEN` | GitHub Actions의 E2E·하네스를 실행 |

`ADMIN_LOGIN=off`는 Vercel에서는 무시합니다 (배포본은 항상 로그인 확인).

## 환경 변수

[.env.example](.env.example)을 `.env`로 복사해 채웁니다. 배포본은 Vercel **관리자 프로젝트**의 환경 변수에 같은 이름으로 넣습니다. 여기 키들은 아이웨어 웹·라인업 웹 프로젝트에는 넣지 않습니다. 화면(팀 › 열쇠, AI › 상태)에는 채워졌는지(○/×)만 보이고 값은 보이지 않습니다.

### 1. 로그인

| 이름 | 꼭 필요 | 값을 얻는 곳 | 하는 일 |
| --- | --- | --- | --- |
| `SUPABASE_URL` | 예 | 채워져 있음 (Supabase `4sight`) | 로그인·데이터 주소 |
| `SUPABASE_PUBLISHABLE_KEY` | 예 | Supabase › Project Settings › API Keys (`sb_publishable_`) | 화면의 로그인. 사용자 웹과 같은 값 |
| `ADMIN_USER_IDS` | 처음에만 | Supabase › Authentication › Users의 사용자 id(uuid). 쉼표로 여럿 | 비상 열쇠. 팀원 표(`admin_members`)가 비었거나 못 읽을 때만 관리자로 통함 |
| `ADMIN_LOGIN` | 아니요 | `off` | 내 컴퓨터에서 로그인 없이 보기 |

### 2. 데이터 읽기·정리

| 이름 | 꼭 필요 | 값을 얻는 곳 | 하는 일 |
| --- | --- | --- | --- |
| `SUPABASE_SECRET_KEY` | 예 | Supabase › Project Settings › API Keys (`sb_secret_`) | 모든 표 읽기·정리, 팀원·시험 계정 관리. **이 앱에만** 둠 |
| `AI_CALLS_KEEP_DAYS` | 아니요 (기본 30) | 정하는 값 `[결정 필요]` | AI 호출 기록을 두는 날 수 |
| `TEST_EMAIL_DOMAIN` | 아니요 (기본 `eyeon.test`) | 정하는 값 `[결정 필요]` | 이 끝으로 끝나는 계정만 "시험 데이터 지우기"로 지워짐 |
| `TEST_ACCOUNT_PASSWORD` | E2E 로그인 시험에 | 정하는 값 | 시험 계정 비밀번호. 비우면 임의로 만들고 보여 주지 않음 |

### 3. 점검 실행 (GitHub Actions)

| 이름 | 꼭 필요 | 값을 얻는 곳 | 하는 일 |
| --- | --- | --- | --- |
| `GITHUB_TOKEN` | 점검 실행에 | GitHub › Settings › Developer settings › Fine-grained token. 이 저장소만, Actions: Read and write만 | 워크플로 실행·목록 |
| `GITHUB_REPO` | 채워져 있음 | `LLM-Academy/llm-02-p2-team05` | 실행할 저장소 |
| `GITHUB_WORKFLOW_REF` | 아니요 (기본 `dev`) | 브랜치 이름 | 워크플로를 돌릴 브랜치 |
| `TEST_REPORT_TOKEN` | 점검 실행에 | 아무 긴 글자를 만들어 GitHub Secrets `ADMIN_REPORT_TOKEN`과 같게 | Actions가 결과를 보낼 때 쓰는 로봇 열쇠 |
| `CHECK_ROBOT_TOKEN` | n8n을 쓸 때 | 아무 긴 글자 | n8n이 점검 순서를 진행할 때 쓰는 로봇 열쇠 |
| `REVIEW_BOT_TOKEN` | Claude 검토를 쓸 때 | 아무 긴 글자, GitHub Secrets에도 같게 | Claude 검토 작업이 결과를 등록할 때 쓰는 로봇 열쇠 |
| `ADMIN_BASE_URL` | 초대 링크에 | 관리자 웹 주소 (예: `https://4sight-admin.vercel.app`) | 초대 링크가 돌아올 곳. Supabase Redirect URLs에 `주소/?set-password=1`도 넣음 `[확인 필요]` |
| `E2E_HOSTS` | 아니요 (기본 `.vercel.app`) | 주소 끝, 쉼표로 여럿 | E2E가 열어도 되는 주소 |
| `AI_SERVER_URL` | 채워져 있음 | `https://4sight-eyewear.vercel.app` | 상태판과 하네스가 부르는 AI 서버 |

로봇 열쇠 세 개(`TEST_REPORT_TOKEN`, `CHECK_ROBOT_TOKEN`, `REVIEW_BOT_TOKEN`)는 **서로 달라야** 합니다. 같으면 모든 로봇 요청을 503으로 거절합니다.

### 4. AI 키 한도 (대시보드 "키")

| 이름 | 값 | 하는 일 |
| --- | --- | --- |
| `GEMINI_RPD` | `모델=하루 횟수`를 쉼표로. <https://aistudio.google.com/rate-limit>에서 보고 넣음 `[확인 필요]` | 모델별 오늘 호출 / 한도. 비우면 "한도 모름" |
| `CLOUDFLARE_DAILY_IMAGES` | 기본 68 (하루 10,000뉴런, 사진 2장 기준 계산값) | 착용 사진 하루 장수 한도 |

Gemini 무료 한도는 키가 아니라 Google 프로젝트마다 세고, 하루 한도는 태평양 시간 0시에 다시 찹니다 (<https://aistudio.google.com/docs/rate-limits>, 2026-12-14 확인). 키 개수는 AI 서버 `/ai/status`의 `text_keys`로 압니다.

## Supabase 준비

SQL Editor에서 차례로 실행합니다. 다시 실행해도 됩니다. `4sight`에는 실행해 두었습니다.

1. `apps/server/sql/ai_server_v1.sql` (AI 서버 기본 표. 이미 했으면 건너뜀)
2. `apps/server/sql/ai_calls_v1.sql` (AI 호출 기록)
3. `apps/server/sql/ai_runs_v1.sql` (AI 실행 기록, 대시보드)
4. `apps/server/sql/page_views_v1.sql` (화면 방문 기록. 안 해도 홈은 뜨고 그 칸만 안내 문구)
5. `apps/server/sql/ai_calls_v2.sql` → `ai_calls_v3.sql` → `ai_calls_v4.sql` → `ai_calls_v5.sql` (키 번호, 기록하는 기능 목록 넓히기)
6. [sql/admin_v1.sql](sql/admin_v1.sql) (작업 기록, 테스트 실행·항목) → [sql/admin_v2.sql](sql/admin_v2.sql) (팀원 표, 점검 표) → [sql/admin_v3.sql](sql/admin_v3.sql) (검토·보정·UI 평가) → [sql/admin_v4.sql](sql/admin_v4.sql) (점검 기준 트랙 T1~T20)

### 첫 관리자 넣기

팀원 표가 비어 있으면 아무도 못 들어오므로 첫 한 명은 사람이 넣습니다 ([admin_v2.sql](sql/admin_v2.sql) 맨 위 안내).

1. Supabase › Authentication › Users › Add user (팀 이메일, Auto Confirm User 켬). 만든 사용자의 id를 복사합니다.
2. SQL Editor에서:

   ```sql
   insert into public.admin_members (user_id, email, role, status)
   values ('<1의 id>', '<이메일>', 'owner', 'active');
   ```

3. 그 계정으로 관리자 웹에 로그인합니다. 다른 팀원은 화면의 **팀 › 팀원 › 초대 링크**로 더합니다 (링크는 화면에 한 번만 보이고 메일은 보내지 않음).

표에 넣기 전에 급하면 `ADMIN_USER_IDS`에 그 id를 넣어 들어올 수 있습니다. 팀원 표에 한 명이라도 생기면 `ADMIN_USER_IDS`는 쓰이지 않습니다.

## 배포

1. Vercel에서 새 프로젝트를 만들고 Settings › Git에 이 저장소를 연결합니다 (Production Branch `main`).
2. Settings › Build and Deployment: **Root Directory `apps/admin`**, "Include files outside the root directory" 켬. 빌드 명령(파비콘 복사)은 [vercel.json](vercel.json)이 정합니다.
3. Settings › Environment Variables(**Production**)에 위 환경 변수를 넣습니다. 비밀 키(`SUPABASE_SECRET_KEY`, `GITHUB_TOKEN`, `TEST_REPORT_TOKEN`)는 **Preview에 넣지 않는 것**을 권장합니다. 미리보기는 PR마다 새 주소가 생기므로 화면만 확인하고 데이터는 운영 주소에서 봅니다.
4. Settings › Deployment Protection을 켭니다 (팀원만 열 수 있게, 로그인과 별개로 한 겹 더) `[확인 필요: 무료 요금제에서 되는 범위]`.
5. `GITHUB_TOKEN`은 fine-grained 토큰으로 이 저장소만, 권한은 Actions: Read and write만 줍니다.
6. 점검 워크플로가 쓰는 GitHub Secrets:

   | Secret | 값 |
   | --- | --- |
   | `ADMIN_URL` | 관리자 웹 운영 주소 (`https://...`). 결과를 보낼 곳 |
   | `ADMIN_REPORT_TOKEN` | 관리자 웹 `TEST_REPORT_TOKEN`과 같은 값 |
   | `TEST_ACCOUNT_EMAIL`, `TEST_ACCOUNT_PASSWORD` | 관리자 웹 › 데이터 › 시험 계정으로 만든 계정 하나 |
   | `SUPABASE_PUBLISHABLE_KEY` | 공개 키 (하네스가 시험 계정으로 로그인할 때) |

`main`이 바뀌면 Vercel Git 연동이 운영으로 배포합니다 (자동 승격 포함). 다시 올리려면 Vercel 대시보드 Deployments의 Redeploy를 씁니다. `.github/workflows/deploy-admin.yml`은 배포하지 않고 테스트만 합니다 (2026-12-17부터). 워크플로는 `GITHUB_WORKFLOW_REF`(기본 `dev`) 브랜치 파일로 돕니다.

## 화면과 하는 일

윗줄 메뉴는 `홈 · 점검 · 검토 · AI · 데이터 · 팀`입니다. 주소는 `#메뉴/탭/id`라 새로 고침해도 같은 화면입니다. 윗줄 오른쪽에 운영 / 미리보기 / 내 컴퓨터가 표시됩니다 (미리보기에는 비밀 키가 없어 데이터가 비어 보일 수 있음).

| 메뉴 | 탭 | 하는 일 |
| --- | --- | --- |
| 홈 | 서비스 현황 | 지금 실행 중·오늘 AI 요청·화면 방문·오류, 주의할 것(키 한도·끊김·AI 서버 꺼짐·확정 대기), AI 서버·응답 모델, **아이웨어 웹 / 라인업 웹 2단**(요청·성공률·오류·방문, 많이 쓴 기능), 많이 가는 화면(7일), 7일 추이, 품질 점검 요약. 15초마다 새로 읽음 |
| 점검 | 완료 현황 | 지금 점검(진행 막대), 내가 할 일(수동 확인·보정·승인), 트랙 카드, 최근 일 5개 |
| | 점검 | 10회 점검 시작(웹·AI 서버 주소와 라운드 수), 점검 목록. 줄을 누르면 **기준 × 라운드 표** (✓ 통과 · ✗ 실패 · – 건너뜀 · ◌ 미구현 · ? 보류 · · 아직). 칸을 누르면 시험 결과·단계 화면·검토·수동 결과 입력 |
| | 한 번 실행 | E2E(아이웨어/라인업)·AI 하네스·검토 작업을 한 번만 실행 |
| | 실행 결과 / 비교 | 실행 목록과 항목별 결과, 하네스 두 번 비교 (지시문 고치기 전·후) |
| | UI 평가 | 0·5·10라운드 화면별·너비별(1280/768/375) 디자이너 평균, 사용자 과업 결과 |
| 검토 | 검토 기록 | Claude 검토 요약·심각도별 수·근거 없음 수, 검토표, 채점 코드 구멍 목록 |
| | 보정 | 1라운드에서 고른 시험 20개를 사람이 먼저 판정. 일치 18/20 이상이어야 승인 가능 |
| | 승인 | 승인 조건, 트랙별 must, 못 채운 기준·미구현, 종합 검토. [완료 확정]·[다시 점검(사유 필수)] |
| AI | 대시보드 | 5초마다 새로 봄. **접속자**, **에이전트**(기능별 카드), **키**(키별 오늘 호출·429, 모델별 한도), **최근 실행** 30건 |
| | 상태 / 호출 / 사용량 / 품질 | AI 서버·환경 변수 상태, `ai_calls` 검색, 오늘 횟수와 한도, 지시문별 성공률·시간·비용 |
| | 실행 단계 | 에이전트 실행 하나의 단계별 도구·결과·시간 |
| 데이터 | 표 / 정리 / 시험 계정 / 작업 기록 | 표별 줄 수와 최근 50줄(연락처 가림), 정리(미리 보기), 지어낸 계정 만들기·지우기, 작업 기록 |
| 팀 | 팀원 | 팀원 표, 역할 바꾸기·빼기, 초대 링크, 있는 계정으로 더하기, 내 이름·비밀번호 |
| | 열쇠 | 로봇 열쇠 3개가 채워졌는지와 마지막으로 쓴 때 (값은 안 보임) |

| 역할 | 할 수 있는 일 |
| --- | --- |
| 관리자(owner) | 전부. 팀원 관리, 지우기, 시험 계정 지우기, 승인 |
| 검토자(reviewer) | 보기 + 점검·실행 시작, 수동 결과, 보정 판정, 시험 계정 만들기, 정리 미리 보기 |
| 보기(viewer) | 읽기만. 단추는 숨김 (서버도 다시 막음) |

## 동작 메모

- 로봇은 사람 로그인 대신 `X-Robot-Token` 머리글을 씁니다: `TEST_REPORT_TOKEN`(Actions 결과), `CHECK_ROBOT_TOKEN`(n8n), `REVIEW_BOT_TOKEN`(Claude 검토). 작업 기록(`admin_actions`)에 `actor_kind`(person·robot·emergency)와 `role`이 같이 남습니다.
- 지우는 일은 두 번에 나눕니다. "몇 개인지 보기"로 숫자를 보고 그 숫자를 그대로 보내야 지웁니다 (그 사이 바뀌면 거절). 지우기 **전에** 작업 기록을 남기고, 못 남기면 지우지 않습니다.
- 점검 기준은 [sql/check_items_v1.json](sql/check_items_v1.json)이 원본이고, `check_items` 표에는 앱이 처음 쓸 때 맞춰 넣습니다.
- 모든 값은 글자로만 화면에 넣습니다 (HTML로 해석하지 않음). 사용자가 넣은 글과 AI 답은 애초에 기록하지 않습니다.
- 화면 방문은 아이웨어 웹·라인업 웹의 `js/track.js`가 남깁니다 (앱·화면 이름과 탭마다 임의 번호만. 로그인 id·글은 안 보냄. 내 컴퓨터·자동 시험 브라우저에서는 안 보냄). "탭 수"는 사람 수가 아니라 브라우저 탭 수입니다.
- 기능이 어느 웹 것인지는 AI 서버 `src/api/ai.py`의 `OPTICAL_ROUTES`로 나눕니다 (실행 기록에 부른 웹이 남지 않음 `[확인 필요]`).
- 화면 요청은 30초 안에 답이 없으면 끊고 어느 요청인지 보여 줍니다. 탭의 고정된 틀은 `web/index.html`의 `<template data-frame="메뉴/탭">`에 있어 서버를 기다리지 않고 먼저 보이고, 값만 나중에 채웁니다. 새 탭을 만들면 그 틀도 같이 적습니다.
- 점검 실행은 GitHub Actions의 `e2e.yml`·`e2e_optical.yml`·`ai-harness.yml`·`test-review.yml`을 부릅니다. 워크플로가 없거나 토큰 권한이 없으면 GitHub 오류를 보여 주고 그 실행은 error로 남습니다.

## 테스트

```powershell
cd apps/admin
.venv\Scripts\python -m pytest -q
```

가짜 Supabase·GitHub로 돌아 실제 데이터를 건드리지 않습니다.

## 폴더

| 위치 | 내용 |
| --- | --- |
| `src/main.py` | 앱 시작, 보안 헤더, 화면 파일 내기, `/config.js`(로그인 공개 값) |
| `src/config.py` | 환경 변수 읽기(`apps/admin/.env`), 워크플로 이름, 로봇 열쇠 이름 |
| `src/auth.py` | 관리자 확인 (Supabase 로그인 + 팀원 표 역할, 비상 열쇠), 로봇 열쇠 확인 |
| `src/checkdata.py` | 점검 기준 불러오기, 시험 결과 모으기, 규칙(10/10 등) 판정 |
| `src/supabase.py` | 비밀 키로 표·계정·파일 다루기 |
| `src/github.py` | 워크플로 실행, 실행 목록 |
| `src/actions.py` | 작업 기록 남기기 |
| `src/api/` | `ai.py`(AI 기록), `data.py`(데이터 관리), `tests.py`(테스트 실행), `team.py`(팀·초대), `checks.py`(점검·홈), `reviews.py`(검토·보정·승인·UI 평가) |
| `web/` | 화면 (`index.html`, `admin.css`, `admin.js` 바탕·AI·데이터·테스트, `screens_home.js` 홈, `screens_checks.js` 점검·검토, `screens_team.js` 팀, `boot.js` 시작) |
| `sql/` | Supabase에서 한 번 실행할 SQL, 점검 기준 목록(`check_items_v1.json`) |
| `tests/` | 테스트 (가짜 Supabase·GitHub) |
| `main.py`, `vercel.json` | Vercel 배포용 |
