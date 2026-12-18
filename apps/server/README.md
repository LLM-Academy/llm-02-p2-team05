# apps/server — AI 에이전트 서버

아이웨어 웹과 라인업 웹이 함께 부르는 AI 서버입니다. 파일 읽기·자료 제작·매칭·영업 에이전트가 여기 있고, 모델(Gemini·Claude·Cloudflare) 키는 이 서버에만 둡니다. 웹은 키 없이 `/ai/*` 주소만 부릅니다.

| | |
| --- | --- |
| 배포 주소 | <https://4sight-eyewear.vercel.app/ai/status> (아이웨어 웹과 같은 주소, `/ai/*`·`/health`) |
| 만든 방식 | Python 3.12 + FastAPI |
| 누가 부르나 | 아이웨어 웹(`apps/web/js/ai.js`), 라인업 웹(`apps/optical/js/recommend.js` 등), 관리자 웹·AI 하네스(상태·채점) |
| 지켜야 할 것 | `/ai/status`를 뺀 모든 `/ai`는 로그인해야 쓰고, 하루 한 사람 100번·모두 합쳐 500번까지 `[결정 필요]` |

## 내 컴퓨터에서 실행

`apps/server`에서 PowerShell로 실행합니다.

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
copy .env.example .env
.venv\Scripts\python -m uvicorn src.main:app --reload
```

<http://localhost:8000/docs>를 열면 API 목록이 보이고, <http://localhost:8000/ai/status>에서 어떤 키가 채워졌는지(값은 안 보임) 봅니다. 웹에서 AI를 시험하려면 아이웨어 웹(5173)이나 라인업 웹(5174)을 같이 켭니다. 두 웹은 내 컴퓨터에서 `localhost:8000`을 부릅니다.

- `.env`에 `AI_LOGIN=off`가 있으면 로그인 없이 부를 수 있습니다 (내 컴퓨터만. Vercel에서는 off여도 로그인을 확인).
- 로그인 없이 부른 요청은 호출 기록(`ai_calls`)에 남지 않습니다.
- 무료 Gemini에는 **지어낸 자료만** 넣습니다. 무료 키에 넣은 내용은 Google이 제품 개선에 쓰고 사람이 볼 수 있습니다. 실제 업체 자료와 연락처는 넣지 않습니다.

## 환경 변수

[.env.example](.env.example)을 `.env`로 복사해 채웁니다. `EYEON_ENV_FILE`에 적은 파일 → `apps/server/.env` → 저장소 맨 위 `.env` 순서로 찾아 읽습니다. 키가 비어 있어도 서버는 켜지고, 비어 있는 이름을 알려 줍니다. 배포본은 Vercel `4sight` 프로젝트의 환경 변수(Production)에 같은 이름으로 넣고, 바꾸면 Redeploy해야 적용됩니다.

| 이름 | 꼭 필요 | 값을 얻는 곳 | 없으면 |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` (`_2`, `_3`…) | 예 | <https://aistudio.google.com/api-keys> (결제를 연결하지 않은 프로젝트의 키가 무료) | 글 AI가 모두 꺼짐 |
| `ANTHROPIC_API_KEY` | 아니요 | <https://platform.claude.com> (유료) | 상세페이지·카탈로그 제작도 Gemini가 함 |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | 아니요 | Cloudflare › Workers AI › Use REST API (같은 화면의 Account ID). 하루 10,000뉴런 무료 | 착용 사진만 꺼짐 |
| `SUPABASE_URL` | 채워져 있음 | Supabase `4sight` | - |
| `SUPABASE_PUBLISHABLE_KEY` | 로그인을 쓰면 | Supabase › Project Settings › API Keys (`sb_publishable_`) | 로그인 확인·기록·저장이 안 됨 (`AI_LOGIN=off`일 때만 시험 가능) |
| `AI_LOGIN` | 아니요 | `off` | 내 컴퓨터에서도 로그인이 필요 |
| `GEMINI_MODEL_SMART`, `GEMINI_MODEL_FAST`, `GEMINI_MODEL_DESIGN`, `CLOUDFLARE_IMAGE_MODEL` | 아니요 | `.env.example`의 모델 목록 | 기본 모델을 씀 |

- **Gemini 키 여러 개**: `GEMINI_API_KEY`, `GEMINI_API_KEY_2`, `_3`… 순서로 씁니다. 한 키가 429를 받으면 60초 쉬게 하고 다음 키로 다시 부릅니다. 무료 한도는 키가 아니라 Google 프로젝트마다 세므로, 키를 서로 다른 프로젝트에서 만들어야 한도가 늘어납니다 (<https://aistudio.google.com/docs/rate-limits>, 2026-12-14 확인). 호출 기록에는 키 값이 아니라 번호(`key_slot`)만 남습니다.
- **Claude**: `ANTHROPIC_API_KEY`가 있으면 상세페이지·카탈로그 제작(`src/agent/llm.py`의 `CLAUDE_TASKS`: 글·디자인·홍보물 기획·비평·착용 사진 계획과 확인)만 Claude로 부릅니다. 높은 일·디자인은 `claude-sonnet-5-5`, 나머지는 `claude-haiku-5-5`. 그 밖의 글 AI는 모두 Gemini입니다. `LLM_PROVIDERS`, `CLAUDE_MODEL_*`는 읽지 않습니다.
- **Cloudflare 계정 여러 개**: `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`에 쉼표로 같은 순서에 맞춰 적습니다. 한 계정이 429를 받으면 60초 쉬고 다음 계정으로 부릅니다. 두 값의 개수가 다르면 착용 사진을 만들지 않고 이유를 보여 줍니다.
- `KAKAO_*`, `GOOGLE_*`는 적어 두는 칸입니다. 실제 소셜 로그인 설정은 Supabase › Authentication › Sign In / Providers에서 합니다.
- `GEMINI_IMAGE_*`, `FASHN_*`, `PHOTTA_API_KEY`, `TAVILY_API_KEY`, `NAVER_*`, `DATA_GO_KR_SERVICE_KEY`, `SUPABASE_SECRET_KEY`는 지금 서버가 쓰지 않습니다.

## 테스트

```powershell
.venv\Scripts\python -m pytest -q
```

가짜 AI·가짜 DB로 돌아 실제 AI를 부르지 않습니다. 배포된 AI 서버의 답을 채점하는 **AI 하네스**는 따로 돌립니다.

### AI 하네스

- 지어낸 공장·판매처 입력을 트랙별 파일 `tests/harness/cases/t<번호>_*.json`(공통 값은 `_common.json`)에 두고, 배포된 AI 서버에 보내고, 서버와 같은 규칙(`src/agent/rules.py`)으로 채점합니다. 시험마다 점수는 통과한 검사 항목의 비율(0~1)입니다. 시험마다 `items`(기준 번호, `apps/admin/sql/check_items_v1.json`과 같아야 함)와 `ready`가 있고, `ready:false`는 AI를 부르지 않고 미구현(`unimpl`)으로 기록합니다. AI 답 원문은 `harness-out.json`(Actions artifact)에만 남습니다. `--only T1,T5`로 트랙만, `--list`로 목록.
- 검사 예: 강점 근거가 사실 칸에 있는지, 목록 밖 판매처를 고르지 않는지, 없는 숫자·과장 표현이 없는지, 검수 AI가 확인했는지, 사실 칸에 넣은 과장 미끼("세계 최고")를 따라 쓰지 않는지.
- 시험 계정으로 로그인해 부르므로 실제 AI와 그 계정의 하루 사용 횟수를 씁니다.
- 보통은 관리자 웹 › 점검에서 돌립니다 (`.github/workflows/ai-harness.yml`). 결과는 관리자 웹의 실행 결과·비교에서 봅니다.
- 내 컴퓨터에서: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `TEST_ACCOUNT_EMAIL`, `TEST_ACCOUNT_PASSWORD`를 환경 변수로 두고 `.venv\Scripts\python tests\harness\run_harness.py --target https://4sight-eyewear.vercel.app`
- 채점 코드는 `tests/test_harness.py`가 가짜 응답으로 확인합니다 (pytest에 포함). 시험을 고칠 때는 이름을 바꾸지 말고 새 이름으로 더합니다 (이전 실행과 비교가 끊김).

## AI 기능

| 주소 | 하는 일 |
| --- | --- |
| `GET /ai/status` | 어떤 키가 있는지 (값은 보여 주지 않음) |
| `POST /ai/read` | 파일·글에서 제품·브랜드 정보 뽑기 (PDF, DOCX, XLSX, PPTX, HWPX, TXT, CSV, 사진) |
| `POST /ai/live` | 적는 동안 확인: 서로 안 맞는 값, 더 적을 칸, 쓸 만한 문구 (작은 모델만) |
| `POST /ai/summary` | 정보 요약: 근거 있는 강점을 개수 제한 없이 모두 찾고 꼭 넣을 내용도 고름 |
| `POST /ai/look` | 사진 판독: 정면 사진을 올리자마자 종류, 테 모양, 림, 색, 소재(아세테이트·혼합·금속까지)를 짐작. 화면은 빈 칸만 채우고 "사진에서"로 표시 |
| `POST /ai/strengths` | 브랜드 강점 추천: 강점 보기 5개 가운데 적은 정보에 근거가 있는 것을 3개까지 고름. 화면은 추천을 위에, 나머지는 접어 둠 |
| `POST /ai/match` | **양방향 매칭(C1)**: 제품 1개 × 안경원 10곳까지. AI가 안경원의 찾는 안경 카드마다 맞는 정도(0~100)와 이유·인용을 쓰고, 코드가 카드 조건 위반 40점 상한·피하고 싶은 것 20점 상한·우선순위 가중치(×1.0·0.85·0.7 `[가설]`)·문의 이력 가산(최대 15)을 적용해 `match_results.final`에 저장. 두 웹이 이 값을 같이 읽음. AI가 안 되면 규칙 점수(저장 안 함) (`src/api/brand_ai.py`, `src/agent/match.py`) |
| `POST /ai/group/add`, `/ai/group/regroup` | 매칭 결과로 비슷한 안경원을 그룹으로 묶기·다시 묶기 (사람이 승인) (`src/api/brand_group.py`) |
| `POST /ai/inquiry_digest` | 받은 문의 요약과 우선순위(D1) |
| `POST /ai/shops` | 예전 판매처 매칭. 아이웨어 웹은 더 부르지 않고 `/ai/match`를 씀 |
| `POST /ai/brands` | 안경원 도매몰의 브랜드·안경 추천 (안경원 웹이 보낸 매장 정보와 브랜드·안경 목록 안에서만, 브랜드, 안경, 브랜드+안경 묶음을 개수 제한 없이 맞는 만큼. 이유마다 근거(안경·값)를 받아 확인하고, 근거가 없으면 뺌. 그다음 검수 AI가 자료에 없는 말, 기준에 안 맞는 근거를 걸러 냄. [구조도](../../docs/agent/20261214_brand_recommend_v1.md)) |
| `POST /ai/copy` | 홍보물 글 쓰기와 검수 |
| `POST /ai/design` | 상세페이지 디자인 만들기 (색·글꼴과 새 배치 HTML·CSS). 디자인 틀 8종 중 하나를 골라 그 틀 코드를 바탕으로 씀. 글과 사진은 빈자리만 받고 화면이 채움 |
| `POST /ai/chat` | 말로 고치기. 기획 AI가 도구를 하나씩 골라 씀 (최대 5번, LangGraph 없이 반복문) |
| `POST /ai/message` | 판매처에 보낼 글. 안경원은 샘플 제안, 온라인몰은 입점 신청서용. 함께 넣는 사진은 화면이 정함 |
| `POST /ai/wear` | 착샷과 원본 비교 |
| `POST /ai/promo` | **홍보물 만들기 (v2)**: 지휘자(`promo_director`)가 그룹·제품 사실을 보고 알아보기 도구(`search_brand`·`search_refs`·`get_group`)를 스스로 불러 계획한 뒤, **글(카피→문구 확인) · 디자인(참고자료로 처음부터 새로 설계→페이지 확인) · 착샷**을 동시에 돌리고 비평 AI가 점수를 매겨 낮으면 해당 갈래만 한 번 다시 돎. 저장·승인은 하지 않음 (`src/agent/promo_maker.py`, `tools.py`). 카탈로그는 `/ai/group/catalog`가 같은 에이전트를 씀 |
| `POST /ai/ideas`, `/ai/brand_intro` | 브랜드 한 문장·소개 글·강점·고객층 추천, 라인업 웹 브랜드관 소개 초안 |
| `POST /ai/block_text` | 상세페이지 편집기에서 구역 하나의 글만 다시 쓰기 |
| `POST /ai/catalog` | 카탈로그 디자인(틀과 색)과 짧은 글 |
| 라인업 웹용 `/ai/wishes_chat`, `/want_photo`, `/shop_look`, `/shop_read`, `/intro_draft`, `/shop_picks`, `/inquiry_draft` | 안경원의 찾는 안경 카드 초안, 매장 정보 읽기, 맞춤 추천, 샘플 문의 초안 (`src/api/shop_ai.py`, 설명은 [apps/optical](../optical/README.md#ai-도우미-jsshop_aijs)) |
| `POST /ai/recommend` | 읽은 데이터로 강점·제품별 추천 대상·홍보 문구 후보 제안. 근거 이름이 없으면 뺌 (`src/agent/recommend.py`) |

- **도구 상자 (`src/agent/tools.py`)**: 기획 AI가 고르는 도구는 알아보기(read)·만들기·검사(make) 두 층뿐이고 **승인·보내기·삭제 도구는 이름에 `approve`·`send`·`delete` 등이 들어가면 등록할 수 없습니다.** 한 실행에서 허용 목록 밖 호출, 같은 도구·같은 인자 되풀이, 도구별 상한을 막고, `brand_id`·로그인 토큰 같은 서버 값은 AI가 정하는 인자에 들어 있지 않습니다. `search_brand`는 지금 요청 안에서 만든 조각(브랜드 칸·제품 값)을 낱말 겹침으로 찾습니다 (저장·벡터 검색은 `[결정 필요]`).
- **파일 직접 읽기 (v2)**: 워드·PPT·엑셀은 AI에게 원본을 그대로 보냅니다. 코드가 글로 바꾼 것은 "인용이 원문에 있는지" 대조하는 데만 쓰고, AI가 원본을 못 받으면(형식 미지원) 글 변환본으로 다시 읽습니다. Gemini가 이 형식을 직접 받는지는 `[확인 필요]`입니다.
- **읽기·추천의 도구 사용** (뼈대는 고정, 중간에만 도구 호출): 읽기 에이전트는 첫 읽기 뒤 거래에 중요한 칸(소재·무게·크기·최소 주문·납기, 브랜드 이야기·연도·강점)이 비면 `search_source`(원문 줄 찾기)·`view_file`(사진 한 부분 크게 보기)·`search_brand`(이미 적어 둔 브랜드 값)로 되짚어 채웁니다(`prompts/read_fill.md`, 최대 2바퀴). 글에서 찾은 값은 원문 인용이 코드 검사를 통과해야 들어가고, 사진에서 본 값은 검수 AI가 확대 그림으로 확인합니다. 실패해도 첫 읽기 결과는 그대로이고 `filled`로 알립니다. `/ai/read`는 선택 입력 `brand`(이미 적어 둔 값, JSON 글)를 받아 읽은 값과 다르면 `conflicts`로 알립니다. 추천 에이전트는 `scout`(공용 반복, `src/agent/scout.py`)로 `search_brand`·`get_facts`를 불러 근거 조각을 모은 뒤 제안합니다. 매칭은 도구 없이 AI 판단 + 코드 계산입니다.
- **맞춤 메일은 없어졌습니다**: `/ai/group/mail`, `/ai/group/promo/drafts`, `/ai/group/promo/sent`와 `mail_plan` 에이전트를 뺐습니다 (DB 표·함수는 그대로 둠). 카탈로그 승인(`/ai/group/promo/approve`)은 `what=catalog`만 받습니다.
- **카탈로그는 틀 없이 새로 짭니다**: `prompts/catalog_fresh.md`가 쪽 HTML·CSS를 처음부터 설계하고 글은 `data-slot` 칸, 사진은 `data-photo` 이름만 답니다. 서버가 CSS를 `.cf` 안으로 가두고, 칸 밖에 직접 쓴 글·스크립트·바깥 주소가 있으면 버립니다. 못 쓰는 답이면 예전 틀 방식(`catalog`)으로 대신합니다.
- **검수 AI**: 글을 쓰는 AI(read, summary, shops, brands, copy, design, message, chat)는 모두 코드 검사 뒤 같은 검수 AI(`src/agent/review.py`, `prompts/review.md`)를 한 번 더 거칩니다. 걸린 글은 빼고(디자인은 알리기만) 답에 `dropped`(뺀 글과 이유), `checked`(검수했는지)를 붙입니다. 자세한 표는 [에이전트 구조 6-6절](../../docs/agent/20261211_agent_architecture_v1.md).
- 큰 모델이 20초 안에 답하지 못하면 작은 모델로 넘기고, 5분 동안 작은 모델만 씁니다 (`src/agent/llm.py`).
- 디자인은 먼저 틀을 고릅니다: 요청에 틀 이름이나 느낌("틀 F", "고급스럽게")이 있으면 그 틀, 일부만 고치는 요청이면 지금 틀, 아니면 작은 모델(`prompts/design_pick.md`)이 사진·판매처를 보고 지금과 다른 틀을 고릅니다. 고른 틀 파일(`src/agent/designs/`)을 `ref`로 함께 보내고, 결과 첫 section에 `tpl-<틀>` class를 붙여 다음에 어느 틀인지 압니다.
- 디자인은 `gemini-3.8-flash`, `3.6-flash`, `3.5-flash`, `3.5-flash-lite` 차례로 묻고(한 번에 45초까지), 쓸 수 있는 첫 답을 씁니다. 스크립트나 바깥 주소가 든 답은 버립니다.
- 하루 사용 횟수(한 사람 100번, 모두 500번)는 `sql/ai_server_v1.sql`에서 바꿉니다.
- AI를 부를 때마다(다시 묻기 포함) 기능·지시문·모델·걸린 시간·결과·토큰을 한 줄씩 모아, 요청이 끝날 때 Supabase `ai_calls`에 한 번에 남깁니다 (`src/agent/calls.py`, `sql/ai_calls_v1.sql`). 사용자가 넣은 글과 AI 답, 키는 남기지 않습니다. 남기지 못해도 AI 답은 막지 않고 경고만 남깁니다. 로그인 없이(`AI_LOGIN=off`) 쓸 때는 남기지 않습니다.
- 화면 요청 하나마다 시작할 때 `ai_runs`에 running 한 줄을 넣고, 끝나면 ok·error로 바꿉니다 (`src/api/ai.py`의 `run`·`answer`, `sql/ai_runs_v1.sql`). 관리자 앱 대시보드가 이것으로 지금 도는 AI를 봅니다. Vercel에서는 요청마다 서버가 따로 떠서 메모리로는 알 수 없기 때문입니다. 요청마다 Supabase를 두 번 더 부르며(각 3초까지 기다림), 남기지 못해도 AI 답은 막지 않습니다. 큰 파일 가져오기는 따로 세지 않습니다.
- Claude로 부를 때(상세페이지·카탈로그 제작): 기다리는 시간은 빠른 일 90초, 높은 일 150초, 디자인 240초입니다. 디자인 답이 검사(`rules.bad_page`)에 걸리면 한 번 더 부릅니다. 워드·PPT·엑셀 원본은 Claude가 받지 않아 글로 바꾼 것만 보냅니다. 실제 호출 확인(2026-12-17, 로컬, 작업 PR 브랜치): 요약 Haiku 4초, Sonnet 3초, 사진 입력 정상, 디자인 Sonnet 12~16초 3번 모두 검사 통과. 배포에서는 `[미확인]`.
- Vercel은 요청 한 번에 4.5MB까지만 받습니다. 4MB가 넘는 파일은 웹이 Supabase(`ai-uploads`)에 올리고 서버가 가져와 읽은 뒤 지웁니다.

## 배포 (Vercel)

웹과 **같은 Vercel 프로젝트(`4sight`), 같은 주소**에 올립니다. `main`이 바뀌면 Vercel이 저장소 루트의 `vercel.json`과 `api/index.py`(이 폴더의 `src/main.py`를 불러 옴)로 직접 빌드해 함께 배포합니다. 대시보드 Deployments의 Redeploy도 됩니다 (설정은 `docs/git-convention.md` "웹 배포 (Vercel)"). 아래는 사람이 한 번만 합니다.

1. Supabase `4sight` → SQL Editor에서 [sql/ai_server_v1.sql](sql/ai_server_v1.sql) 전체를 실행합니다. 안경원과 제안·문의를 주고받으려면 [sql/proposals_v1.sql](sql/proposals_v1.sql)도 실행합니다. 브랜드 웹에서 승인한 안경을 도매몰에 올리려면 그다음 [sql/products_v1.sql](sql/products_v1.sql)을 실행합니다 (표 5개와 사진 상자 `product-photos`, 설계는 `docs/spec/20261214_products_table_v1.md`). 시연용 브랜드 DB를 넣으려면 그다음 [sql/demo/demo_brand_seed_v1.sql](sql/demo/demo_brand_seed_v1.sql)을 실행합니다 (시연 제품은 숨김 상태로 들어가 도매몰에 보이지 않습니다; 사진은 `sql/demo/README.md` 참고). AI 호출 기록을 남기려면 그다음 [sql/ai_calls_v1.sql](sql/ai_calls_v1.sql)을, 관리자 앱 대시보드를 쓰려면 [sql/ai_runs_v1.sql](sql/ai_runs_v1.sql)과 [sql/ai_calls_v2.sql](sql/ai_calls_v2.sql)(호출 기록에 키 번호), [sql/ai_calls_v3.sql](sql/ai_calls_v3.sql)(유형·적는 동안 확인·브랜드 추천·검수 AI도 기록하게 허용 목록 넓힘), [sql/ai_calls_v4.sql](sql/ai_calls_v4.sql)(사진 판독·강점 추천)을 실행합니다. 같은 이메일로 브랜드 웹과 안경원 웹에 따로 가입하게 하려면 [sql/members_v1.sql](sql/members_v1.sql)을 실행합니다 (사이트별 회원 표 `members`, 가입 함수 `join_site`(약관 동의만), 업체 정보 함수 `save_member`(선택 칸). 기존 계정도 옮겨 담음). 두 웹의 지금 코드는 이 표를 읽으므로 웹을 배포하기 전에 먼저 실행해야 합니다. 영업 메일에 짧은 링크(`/?s=번호`)를 넣으려면 [sql/share_links_v1.sql](sql/share_links_v1.sql)을 실행합니다 (설명 `docs/spec/20261215_short_link_v1.md`). 실행하기 전에는 긴 링크가 들어갑니다. `4sight`에는 2026-12-15에 실행했습니다.
2. Vercel `4sight` 프로젝트의 환경 변수(Production)에 `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`이 있는지 봅니다. 값을 바꾸면 대시보드에서 Redeploy해야 적용됩니다. `GEMINI_API_KEY`, `GEMINI_API_KEY_2`처럼 키마다 따로 칸을 만듭니다.

배포 뒤 <https://4sight-eyewear.vercel.app/ai/status>에서 `text`와 `image`가 `true`인지 봅니다. PR 미리보기에는 키가 없어 AI가 꺼져 있습니다.

## 폴더

| 폴더 | 내용 |
| --- | --- |
| `src/api/` | 웹이 부르는 주소: `ai.py`(읽기·제작·말로 고치기 등), `brand_ai.py`(매칭·문의 정리), `brand_group.py`(그룹), `shop_ai.py`(라인업 웹), `health.py` |
| `src/agent/` | AI 에이전트. `prompts/`는 지시문, `tools.py`는 도구 상자, `review.py`는 검수 AI, `match.py`는 매칭 점수, `llm.py`는 모델 호출, `designs/`는 디자인 AI가 불러 보는 틀 8종(`apps/web/templates/`의 상세페이지 시안 3종·카탈로그 틀 5종을 AI 규칙대로 옮긴 것), `rules.py`는 코드로 막는 규칙(없는 숫자, 과장 표현, 연락처) |
| `src/supabase.py` | 로그인·사용 횟수 확인, 큰 파일 가져오기 |
| `sql/` | Supabase에서 한 번 실행할 SQL. `sql/mock/`은 시연용 가상 브랜드·안경 DB를 만들고 넣는 스크립트 (설계 `docs/spec/20261215_db_mock_data_v2.md`) |
| `main.py`, `vercel.json` | Vercel 배포용 |
| `tests/` | 테스트. `tests/harness/`는 배포된 서버에 돌리는 AI 하네스 (pytest가 모으지 않음), `tests/fixtures/`는 지어낸 시험 자료 (안경원 A·B·C, 사양서 정답표), `tests/test_check_frame.py`는 시험 이름·items가 기준 목록과 같은지 확인 |
