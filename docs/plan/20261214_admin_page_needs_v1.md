# 개발자용 관리자 앱: 필요한 것 v1

- 작성일: 2026-12-14
- 대상: EyeOn을 만들고 고치는 개발자 (사용자는 보지 않음)
- 목적: 한 곳에서 **AI가 어떻게 돌았는지 보고, 데이터를 관리하고, e2e·AI 하네스를 실행해 결과를 보기**
- 그림으로 보기 (발표용 화면 맵, 배포 구조, 에이전트 구조): [20261214_admin_page_needs_v1.html](20261214_admin_page_needs_v1.html)
- 근거: 2026-12-14 `dev`(61125bc)의 `apps/server/src/`, `apps/server/sql/`, `apps/server/tests/`, `apps/server/.env.example`, `.github/workflows/deploy-*.yml`을 직접 읽고 정리했습니다. 코드에서 확인하지 못한 것은 `[확인 필요]`, 팀이 정할 것은 `[결정 필요]`로 적었습니다.

## 1. 한 줄 결론

> **바뀜 (2026-12-14, D5):** 배포는 새 Vercel 프로젝트 대신 브랜드 웹(`4sight`) 배포에 함께 실어 `/admin`으로 엽니다. 아래 3절의 "새 프로젝트" 내용은 처음 제안이며, 지금 방식은 [apps/admin/README.md](../../apps/admin/README.md) "어디에 붙나"에 있습니다.

관리자 앱은 **사용자 웹과 다른 Vercel 프로젝트**(`apps/admin/`)로 배포하고, 메뉴 3개 **AI 기록 · 데이터 관리 · 테스트 실행**으로 나눕니다. 먼저 만들 화면은 11개입니다. 그 전에 두 가지가 있어야 합니다.

1. AI 호출 기록 표 `ai_calls`: 지금 서버는 AI 호출 기록을 어디에도 남기지 않습니다 (실패만 uvicorn 로그에 한 줄, `api/ai.py`의 `log.exception`).
2. e2e·AI 하네스: 지금 있는 테스트는 서버 단위 테스트(pytest 51개)뿐이고, 브라우저로 흐름을 따라가는 e2e와 실제 AI 답을 확인하는 하네스는 없습니다.

## 2. 지금 코드에 있는 것 / 없는 것

| 항목 | 지금 | 위치 |
| --- | --- | --- |
| AI 기능 주소 | `/ai/read`, `/summary`, `/shops`, `/copy`, `/design`, `/message`, `/chat`, `/wear` (모두 로그인 필요), `/ai/status`(로그인 없이) | `api/ai.py` |
| 글 AI 호출 | `llm.ask(name, ...)` 한 곳으로 모임. `name`은 지시문 파일 이름 10개 (`read_files`, `summary`, `shops`, `copy`, `check`, `message`, `design`, `planner`, `wearing_plan`, `wearing_check`) | `agent/llm.py`, `agent/tasks.py`, `agent/wearing.py` |
| 이미지 AI 호출 | `llm.draw()` 한 곳 (Cloudflare Workers AI) | `agent/llm.py` |
| 모델 바꾸기 | 큰 모델이 실패하면 300초 동안 작은 모델로. 디자인은 모델 4개를 차례로. 형식이 틀리면 3번까지 다시 묻기 | `agent/llm.py` |
| 하루 사용 횟수 | `ai_usage` 표. 한 사람 100번, 모두 500번 (둘 다 `[결정 필요]`로 적혀 있음). 사용자 토큰으로 RPC `use_ai()`를 불러 올림 | `sql/ai_server_v1.sql`, `supabase.py` |
| 서비스 데이터 | `shops`(안경원), `proposals`(제안), `inquiries`(문의), 업로드 파일 버킷 `ai-uploads`(읽은 뒤 지움) | `sql/proposals_v1.sql`, `sql/ai_server_v1.sql` |
| 시연 데이터 | 지어낸 업체 데이터 `demo_data.js`, `demo_data_ko.js` (DB에는 넣지 않음) | `apps/web/templates/` |
| 테스트 | pytest 51개. 실제 AI·Supabase를 부르지 않음 (`AI_LOGIN=off`). 배포 워크플로가 배포 전에 실행 | `apps/server/tests/`, `deploy-vercel.yml`, `deploy-server.yml` |
| 배포 | 브랜드 웹 + AI 서버를 Vercel `4sight` 한 프로젝트로 (`deploy-vercel.yml`), 안경원 웹은 다른 프로젝트 (`deploy-optical.yml`) | `.github/workflows/` |
| **호출 기록, 토큰·비용** | **없음** | — |
| **e2e, AI 하네스** | **없음** | — |
| **관리자 권한** | **없음** (누가 관리자인지 정하는 표·설정이 없음) | — |

### 코드에서 찾은 어긋남

- `config.py`에는 AI별 모델(`model_for`), 여러 Gemini 키(`gemini_keys`), Claude 선택(`LLM_PROVIDERS`)이 있지만, 실제로 부르는 `llm.py`는 `GEMINI_MODEL_SMART` / `FAST` / `DESIGN`과 `GEMINI_API_KEY` 하나만 씁니다. `model_for`를 부르는 곳이 없습니다. 상태판에 "설정한 모델"과 "실제로 답한 모델"을 나란히 보여 주면 바로 드러납니다.
- AI 서버 배포가 두 갈래입니다. `deploy-vercel.yml`은 서버를 웹의 `api/`에 합쳐 `4sight`에 올리고, `deploy-server.yml`은 `apps/server`를 다른 프로젝트(`VERCEL_SERVER_PROJECT_ID`)에 올립니다. `apps/server/README.md`는 앞의 방식을 설명합니다. 지금 실제로 어느 쪽이 쓰이는지 `[확인 필요]`.

## 3. 배포: 사용자 웹과 분리

> 처음 제안입니다. 팀 결정으로 브랜드 웹 안 `/admin`으로 바꿨습니다 (7절 D5).

안경원 웹(`apps/optical/`)을 브랜드 웹과 다른 Vercel 프로젝트로 올린 방식을 그대로 따릅니다.

| 무엇 | 사용자 웹·AI 서버 (지금) | 관리자 앱 (새로) |
| --- | --- | --- |
| 폴더 | `apps/web/`, `apps/optical/`, `apps/server/` | `apps/admin/` (화면 + 관리자 API) |
| Vercel 프로젝트 | `4sight`, 안경원 프로젝트 | 새 프로젝트. Secrets `VERCEL_ADMIN_PROJECT_ID` |
| 배포 워크플로 | `deploy-vercel.yml`, `deploy-optical.yml` | `deploy-admin.yml` (dev PR → 미리보기, main → 운영) |
| 누가 씀 | 브랜드, 안경원 | 팀 개발자만 |
| 가진 키 | Supabase 공개 키, Gemini·Cloudflare 키 | Supabase 비밀 키, GitHub 토큰(Actions 실행만) |

분리하는 까닭:

- **강한 키를 사용자 쪽에 두지 않기 위해서입니다.** 모두의 데이터를 읽고 지울 수 있는 Supabase 비밀 키와 Actions를 실행할 수 있는 GitHub 토큰은 관리자 앱에만 둡니다. 사용자 웹·AI 서버가 뚫려도 이 키는 새지 않습니다.
- AI 서버는 지금처럼 비밀 키 없이 둡니다. 기록은 `use_ai()`와 같은 방식으로 **사용자 토큰으로 RPC `log_ai_call()`을 불러** 남깁니다 (함수는 `security definer`, 웹에서 표를 직접 읽지 못함).
- 관리자 앱 배포·장애가 사용자 웹에 영향을 주지 않습니다.

들어오는 사람 막기:

- 로그인은 사용자 웹과 같은 Supabase 로그인을 씁니다. 관리자 API가 토큰으로 사용자 id를 확인하고, `ADMIN_USER_IDS`(환경 변수)에 있을 때만 답합니다.
- 화면 HTML에는 키를 두지 않습니다. 화면은 관리자 API만 부릅니다.
- 검색에 나오지 않게 `noindex`. Vercel 배포 보호(비밀번호·팀 로그인)를 더 걸 수 있는지는 요금제 `[확인 필요]`.

## 4. 화면 (메뉴 3개, 먼저 만들 11개 + 나중 2개)

### 0. 관리자 확인 (P0)

로그인 → 관리자 id 확인. 아니면 "관리자가 아닙니다"만 보여 줌.

### 메뉴 1. AI 기록

| 번호 | 화면 | 내용 | 우선 |
| --- | --- | --- | --- |
| 1 | 상태판 | 서버 켜짐, 키가 채워졌는지(이름과 ○/× 만, 값은 절대 안 보임), AI(지시문)별 설정 모델 vs 최근 실제로 답한 모델, 최근 10분 큰 모델 실패 | P0 |
| 2 | 호출 기록 | 한 줄 = AI 호출 한 번. 시각, 요청 묶음, 기능, 지시문, 모델, 시도, 걸린 시간(전체·첫 글자), 결과, 오류 문구, 사용자(앞 8자). 누르면 상세 | P0 |
| 3 | 사용량·한도 | 오늘 전체 n/500, 사람별 n/100 (`ai_usage`), 최근 7일 호출 수·실패율, 오늘 받은 429 횟수. Cloudflare 하루 10,000뉴런 (`.env.example`) | P0 |
| 4 | 품질·비용 분석 | 형식 오류로 다시 물은 비율, 디자인이 마지막 모델까지 간 비율, 검수(`check`)가 거른 문장 수, 토큰 × 단가 | P1 |

호출 상세의 **입력·출력 본문은 개인정보가 섞이므로 기본으로 남기지 않습니다** (D2). 무료 Gemini 키에 넣은 내용은 구글이 쓸 수 있다고 `.env.example`에 적혀 있으므로, 실제 사용자 데이터 정책도 함께 정해야 합니다.

### 메뉴 2. 데이터 관리

| 번호 | 화면 | 내용 | 우선 |
| --- | --- | --- | --- |
| 5 | 표 둘러보기 | `shops`, `proposals`, `inquiries`, `ai_usage`, `ai_calls`의 개수와 최근 줄. 사용자 id로 찾기. 문의의 연락처(`contact`)는 가려서 보여 줌 | P0 |
| 6 | 정리 작업 | ① 읽은 뒤 지워졌어야 할 `ai-uploads` 남은 파일 (`supabase.py`가 지우기 실패 시 경고만 남김) ② 보관 기간 지난 `ai_calls` ③ 시험 계정의 오늘 사용 횟수 풀기. 누르기 전에 무엇을 몇 개 지우는지 한 번 더 보여 줌 | P0 |
| 7 | 시험 데이터 | 지어낸 공장·안경원·판매처를 넣고 지우기 (`demo_data_ko.js` 모양: 공장 1, 안경원 5, 판매처 4). 시연과 e2e가 씀. 시험 데이터만 지울 수 있게 표시 (D8) | P0 |
| 8 | 작업 기록 | 누가 언제 무엇을 넣고 지웠나 (`admin_actions` 표). 관리자도 고치거나 지울 수 없게 | P0 |

하지 않는 것: 실제 사용자 글 고치기, 표 구조 바꾸기 (표 구조는 지금처럼 `apps/server/sql/*.sql` 파일과 PR로만).

### 메뉴 3. 테스트 실행 (e2e · AI 하네스)

두 가지를 돌립니다.

| 종류 | 무엇을 확인 | 어디서 | 데이터 |
| --- | --- | --- | --- |
| e2e | 브라우저로 실제 흐름: 시험 계정 로그인 → 브랜드 정보 → 상세페이지 만들기 → 공유 → 안경원 웹에서 제안 보기 → 문의 | 미리보기 또는 운영 주소 | 7번 시험 데이터, 끝나면 지움 |
| AI 하네스 | 지시문별로 정해 둔 지어낸 입력을 실제 모델에 넣고 확인: 답의 모양(JSON), 사실과 맞는지(`check`), 금지 표현, 걸린 시간, 답한 모델 | AI 서버 코드를 그대로 불러 실행 | 지어낸 입력만 (실제 사용자 데이터 금지) |

돌리는 방법:

- 관리자 앱의 "실행" → 관리자 API → GitHub Actions `workflow_dispatch` (`e2e.yml`, `ai-harness.yml`, 새로 만듦). 브라우저를 띄우는 일은 Vercel 함수보다 Actions가 맞습니다 `[확인 필요: Vercel 함수 제한]`.
- 결과 요약(종류, 주소, 커밋, 통과/실패, 걸린 시간, 단계·케이스별 결과)은 Supabase `test_runs`, `test_cases` 표에 쓰고, 실패 스크린샷·로그는 Actions 실행 기록에 둡니다. 관리자 앱은 두 곳을 읽습니다.
- 하네스는 무료 AI 횟수를 씁니다. 지시문을 고친 PR에서 손으로, 그리고 하루 1번 정도로 시작 (D7).

| 번호 | 화면 | 내용 | 우선 |
| --- | --- | --- | --- |
| 9 | 실행하기 | e2e / AI 하네스 고르기, 주소(미리보기·운영) 고르기, 실행. 같은 종류가 돌고 있으면 막음 | P0 |
| 10 | 실행 목록 | 종류, 주소, 커밋, 결과, 걸린 시간. 배포 워크플로의 pytest 결과도 함께 | P0 |
| 11 | 실행 상세 | 단계·케이스별 통과/실패, 실패 스크린샷(Actions 링크), 하네스의 AI 답 | P0 |
| 12 | 하네스 비교 | 지시문 파일 해시별 점수·시간 비교 (지시문을 고치기 전·후) | P1 |

## 5. 만들려면 필요한 표와 코드

### 5-1. 표 (모두 RLS 켜고 웹에서는 못 읽음)

- `ai_calls`: `request_id`, `at`, `user_id`, `route`, `prompt`, `provider`, `model`, `attempt`, `ms_total`, `ms_first`, `status`(ok, rate_limit, busy, timeout, bad_shape, low_quality, error), `http_status`, `error`(사용자에게 보인 문구만), `tokens_in`, `tokens_out`, `prompt_hash`. 쓰기는 RPC `log_ai_call()`로만
- `admin_actions`: `at`, `admin_id`, `action`, `target`, `count`. 넣기만 됨
- `test_runs`, `test_cases`: 실행 1번과 그 안의 단계·케이스

토큰 수는 Gemini 응답의 사용량 칸(`usageMetadata`)에서 읽을 수 있을 것으로 보임 `[확인 필요: 실제 응답으로 확인]`.

### 5-2. 코드

- `llm._gemini`, `llm.draw`: 시도 한 번이 끝날 때마다 기록 (성공·실패 모두). 기록이 실패해도 AI 답은 막지 않고 경고만
- `api/ai.py`: 요청 묶음 id를 만들고 기능 주소·사용자 토큰을 `ContextVar`로 넘김 (`watch`와 같은 방식)
- 키·토큰·주소는 기록에 넣지 않음 (`AIError` 원칙과 같음)
- `apps/admin/`: 화면 + 관리자 API (`/admin/status`, `/admin/calls`, `/admin/usage`, `/admin/data/*`, `/admin/tests/*`)
- `.github/workflows/`: `deploy-admin.yml`, `e2e.yml`, `ai-harness.yml`
- 하네스 케이스: `apps/server/tests/harness/` (지어낸 입력과 기대 조건) `[결정 필요: 위치]`

### 5-3. 직접 만들지 않는 길 (비교용)

LLM 호출 기록 전용 외부 도구(예: Langfuse, Helicone)를 붙이는 방법도 있습니다. 무료 범위, 데이터 보관 위치, Gemini 지원 여부는 확인하지 않았습니다 `[미검증]`. 우리 데이터가 이미 Supabase에 있고 호출 지점이 `llm.py` 두 곳뿐이라, 표를 직접 두는 쪽이 작업이 가장 작다고 봅니다.

## 6. 만드는 순서 (제안)

1. `ai_calls` 표·`log_ai_call()`과 `llm.py` 기록 코드 + 테스트 (화면 없이도 SQL Editor로 볼 수 있음)
2. `apps/admin/` 뼈대와 `deploy-admin.yml`, 관리자 확인
3. AI 기록 화면 1~3
4. 데이터 관리 5~8 (`admin_actions` 먼저)
5. 시험 데이터(7)를 쓰는 e2e 한 흐름 + `e2e.yml`, 테스트 실행 화면 9~11
6. AI 하네스 (지시문 2~3개부터), 그다음 P1 화면 4, 12

## 7. 팀이 정할 것

| 번호 | 정할 것 | 제안 |
| --- | --- | --- |
| D1 | AI 기록을 어떻게 쓰나 | AI 서버는 사용자 토큰으로 RPC (비밀 키 없이). 비밀 키는 관리자 앱에만 |
| D2 | 사용자가 넣은 글과 AI 답을 남기나 | 처음엔 호출 정보만 |
| D3 | 기록 보관 기간 | 30일 |
| D4 | 관리자 판단 방법 | `ADMIN_USER_IDS` 환경 변수로 시작, 계정 표가 생기면 역할로 |
| D5 | 관리자 앱 위치·배포 | ~~`apps/admin/`, 새 Vercel 프로젝트~~ → **정함 (2026-12-14): `apps/admin/` 코드를 브랜드 웹(`4sight`) 배포에 함께 실어 `/admin`으로 연다.** 새 프로젝트·Secrets 설정이 필요 없는 대신, 비밀 키가 같은 프로젝트 환경 변수에 들어간다 (AI 서버 코드는 읽지 않음을 테스트로 확인). 나중에 분리하려면 `apps/admin`을 그대로 다른 프로젝트에 올림 |
| D6 | e2e 도구 | 후보: Playwright (Python으로도 쓸 수 있어 서버 테스트와 언어가 같음) |
| D7 | 하네스를 언제, 어떤 키로 | 지시문 PR에서 손으로 + 하루 1번. 하네스 전용 Gemini 키 |
| D8 | 시험 데이터 표시 | 시험 계정을 정해 두고, 그 계정이 만든 줄만 시험 데이터로 봄 |
| D9 | AI별 모델 설정을 실제로 쓰게 고칠지, 서버 배포를 한 갈래로 할지 | 관리자 앱과 다른 PR |
