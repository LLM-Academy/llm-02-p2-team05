# apps/server

EyeOn의 API 서버입니다. Python + FastAPI `[팀 확인 전]`. 서버가 켜졌는지 확인하는 `/health`와 AI 기능 `/ai/*`가 있습니다.

## 처음 한 번 (apps/server에서, PowerShell)

```powershell
python -m venv .venv
```

```powershell
.venv\Scripts\python -m pip install -r requirements-dev.txt
```

## 실행

```powershell
.venv\Scripts\python -m uvicorn src.main:app --reload
```

<http://localhost:8000/docs>를 열면 API 목록이 보입니다.

## 테스트

```powershell
.venv\Scripts\python -m pytest
```

실제 AI를 부르지 않습니다. 배포된 AI 서버의 답을 채점하는 **AI 하네스**는 따로 돌립니다.

### AI 하네스

- 지어낸 공장·판매처 입력을 배포된 AI 서버(`/ai/summary`, `/ai/shops`, `/ai/copy`, `/ai/message`)에 보내고, 서버와 같은 규칙(`src/agent/rules.py`)으로 채점합니다. 시험마다 점수는 통과한 검사 항목의 비율(0~1)입니다.
- 검사 예: 강점 근거가 사실 칸에 있는지, 목록 밖 판매처를 고르지 않는지, 없는 숫자·과장 표현이 없는지, 검수 AI가 확인했는지, 사실 칸에 넣은 과장 미끼("세계 최고")를 따라 쓰지 않는지.
- 시험은 트랙별 파일 [tests/harness/cases/](tests/harness/cases/)`t<번호>_*.json`에 있고(두 웹 E2E의 트랙 파일과 같은 이름), 공통으로 쓰는 지어낸 값은 [tests/harness/shared.json](tests/harness/shared.json)입니다. 시험마다 `name`, `items`(기준 번호, `apps/admin/sql/check_items_v1.json`과 같아야 함), `route`, `kind`, `body`가 있고, 기능이 아직 없으면 `"ready": false`로 두면 돌리지 않고 `unimpl`(미구현)로만 기록합니다 (실패로 세지 않음). 시험 이름·items는 `tests/test_check_frame.py`가 기준 목록과 맞는지 확인합니다.
- AI 답 원문은 `harness-out.json`(Actions artifact)에 남습니다. 결과의 `detail.output_ref`가 그 안의 시험 이름입니다. 결과 모양: [구현 창 나누기 v1](../../docs/agent/20261215_build_sessions_v1.md) 3절.
- 시험 계정으로 로그인해 부르므로 실제 AI와 그 계정의 하루 사용 횟수를 씁니다 (돌리는 시험 하나에 1번. 지금 5번). 돌릴 시험이 하나도 없으면 로그인하지 않습니다.
- 보통은 관리자 앱(`apps/admin`) "테스트 실행"에서 돌립니다 (`.github/workflows/ai-harness.yml`). 결과는 관리자 앱의 실행 목록·하네스 비교에서 봅니다.
- 내 컴퓨터에서: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `TEST_ACCOUNT_EMAIL`, `TEST_ACCOUNT_PASSWORD`를 환경 변수로 두고 `.venv\Scripts\python tests\harness\run_harness.py --target https://4sight-eyewear.vercel.app` (`--only T1,T5`로 트랙만, `--list`로 시험 목록, `--out`·`--ai-out`으로 결과·AI 답 파일 위치)
- 채점 코드는 `tests/test_harness.py`가 가짜 응답으로 확인합니다 (pytest에 포함). 시험을 고칠 때는 이름을 바꾸지 말고 새 이름으로 더합니다 (이전 실행과 비교가 끊김).

## 환경 변수

`EYEON_ENV_FILE`에 적은 파일 → `apps/server/.env` → 저장소 맨 위 `.env` 순서로 찾아 읽습니다. 이름과 발급하는 곳은 [.env.example](.env.example)에 있습니다. 키가 비어 있어도 서버는 켜지고, 비어 있는 이름을 알려 줍니다.

| 이름 | 쓰는 곳 |
| --- | --- |
| `GEMINI_API_KEY` | 글 AI 전부 (필수) |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | 착샷 (없으면 착샷만 꺼짐) |
| `GEMINI_MODEL_SMART`, `GEMINI_MODEL_FAST`, `GEMINI_MODEL_DESIGN`(디자인만), `CLOUDFLARE_IMAGE_MODEL` | 모델을 바꿀 때만 |
| `LLM_PROVIDERS`, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL_*` | LLM 고르기. 설정(`src/config.py`)만 있고 AI 코드와 연결 전 |
| `SUPABASE_*`, `KAKAO_*`, `GOOGLE_*` | 로그인 키 보관용. 실제 설정은 Supabase에서 함 |
| `GEMINI_IMAGE_*`, `FASHN_*`, `PHOTTA_API_KEY`, `TAVILY_API_KEY`, `NAVER_*`, `DATA_GO_KR_SERVICE_KEY` | 나중에 쓸 키. 아직 안 씀 |

무료 Gemini에는 **지어낸 자료만** 넣습니다. 실제 업체 자료와 연락처는 넣지 않습니다.

## AI 기능

| 주소 | 하는 일 |
| --- | --- |
| `GET /ai/status` | 어떤 키가 있는지 (값은 보여 주지 않음) |
| `POST /ai/read` | 파일·글에서 제품·브랜드 정보 뽑기 (PDF, DOCX, XLSX, PPTX, HWPX, ODT, MD·TXT·CSV·JSON·HTML 등 글 파일, 사진, DXF·SVG 도면, STL·OBJ·STEP 3D) |
| `POST /ai/live` | 적는 동안 확인: 서로 안 맞는 값, 더 적을 칸, 쓸 만한 문구 (작은 모델만) |
| `POST /ai/summary` | 정보 요약: 근거 있는 강점을 개수 제한 없이 모두 찾고 꼭 넣을 내용도 고름 |
| `POST /ai/look` | 사진 판독: 정면 사진을 올리자마자 종류, 테 모양, 림, 색, 소재(아세테이트·혼합·금속까지)를 짐작. 화면은 빈 칸만 채우고 "사진에서"로 표시 |
| `POST /ai/strengths` | 브랜드 강점 추천: 강점 보기 5개 가운데 적은 정보에 근거가 있는 것을 3개까지 고름. 화면은 추천을 위에, 나머지는 접어 둠 |
| `POST /ai/shops` | 판매처 매칭 (웹이 보낸 후보 전체에 점수와 이유. `needs`, `see`는 AI, 가격대·나이대 비교는 코드) |
| `POST /ai/wishes_chat`, `/ai/want_photo`, `/ai/shop_look`, `/ai/shop_read`, `/ai/intro_draft`, `/ai/shop_picks`, `/ai/inquiry_draft` | 안경원 웹 AI 도우미 (B4 이야기로 찾는 안경, B7 사진으로 찾는 안경, B1 매장 사진 읽기, B2 자료·글 읽기, B3 소개글 초안, B5 샘플 문의 초안(초안만, 제품·색·글 길이·연락처·숫자를 코드가 확인), B6 카드별 맞춤 추천: 코드가 카드 조건으로 후보를 거르고 AI가 그 안에서 고른 뒤 코드·검수 AI가 근거를 다시 확인, AI가 안 되면 규칙 추천). 로그인 필요, 모두 `{out, source}`로 초안만 돌려주고 저장하지 않음. 값은 코드가 보기 목록(`shop_vocab.py`)·원문과 맞춰 걸러 냄. 쓴 글은 `rules.mask`로 연락처를 가린 뒤 AI에 보냄 |
| `POST /ai/match` | 브랜드 매칭 (C1): 내 제품 1개 × 안경원 ≤10곳을 한 번에. 입력은 서버가 브랜드 로그인으로 DB에서 읽음 (`brand_match_inputs`). 카드마다 `fit_by_want`와 가장 맞는 카드 `best_want_id`, `fit_base`(카드 priority 가중치 1.0·0.85·0.7 적용), `interest`(0~15, 이력 없으면 0), `final = min(100, fit_base+interest)`. 전체의 avoid·카드 조건(무게·최소 주문·납기·종류)은 코드가 점수를 낮춤. 입력이 같은 곳은 `match_results` 저장본을 쓰고 모자란 곳만 AI에 묻음. AI가 안 되면 칸 맞춤 비율 규칙(저장 안 함). 기존 `/ai/shops`와 브라우저 매칭은 그대로 둠. SQL `sql/match_notes_v1.sql`, `sql/ai_calls_v11.sql` |
| `POST /ai/inquiry_digest` | 받은 문의 정리 (D1): 브랜드가 문의를 열 때만. 문의는 DB에서 읽고(`brand_digest_inputs`) 화면이 보낸 글은 쓰지 않음(안경원이 의도를 꾸며 낼 수 없게). 최신 20건까지 요약(≤40자)·의도(제품·색·`want_id`)·우선순위를 `inquiry_notes`에 저장. 문의 원문은 다시 저장하지도 응답에 싣지도 않음. 이미 정리했고 입력이 같으면 건너뜀. 답장 초안(D2)은 2차 |
| `POST /ai/group/add` | 새 안경원 더하기 (그룹 묶기 ①): 켜진 찾는 안경 카드가 있고 지금 판에 없는 안경원만, 지금 그룹들의 앞세울 제품에 대해 매칭(C1) → `fit_base`가 가장 높은 그룹에 더함 (60점 미만이면 "새로 들어온 곳", 동점이면 구성원이 많은 그룹). 승인 없이, 지금 판에 구성원 줄만 더하므로 다른 그룹·카탈로그·메일 초안은 안 바뀜. AI가 안 되면 그룹에 넣지 않고 "새로 들어온 곳". 응답에 안경원 이름·연락처 없음(번호만). SQL `sql/shop_groups_v1.sql`, `sql/ai_calls_v12.sql`. 설계 `docs/agent/20261216_shop_grouping_ops_v1.md` |
| `POST /ai/group/regroup` | 다시 묶기 (그룹 ②): 후보 안경원 ≤60 × 제품 ≤8을 매칭(저장본은 AI 없이 재사용)한 뒤 C2(`prompts/group.md`)가 **지금 그룹을 입력으로 받아** 묶음을 제안, 코드(`group.stitch`)가 흔들림을 줄임: 구성원 50% 겹치면 `stable_key`·이름 이어받음, 옮기는 문턱 15점, 고정(pinned) 안 옮김, 2곳 미만 그룹은 합침, 옮겨지는 안경원 30% 초과면 "큰 변화". "제안" 판으로 **저장만** 하고 지금 판은 안 바뀜. 같은 입력이면 저장된 제안을 다시 씀(AI 호출 없음). AI가 안 되면 규칙 묶음(`made_by=fallback`). 응답: 요약 통계와 변경 비교(그룹마다 들어옴·나감, 안경원은 번호만) |
| `POST /ai/group/compare` | 변경 비교 읽기 (AI 없음) |
| `POST /ai/group/apply` | [적용]: 제안 판을 새 지금 판으로, 이전 판은 `archived`로 보관. 큰 변화는 `confirm_big: true`가 있어야 함(없으면 409). 제안 뒤에 지금 판에 더해진 안경원은 "새로 들어온 곳"으로 옮겨 담음. 열린 그룹 카드는 dismissed (AI 없음) |
| `POST /ai/group/discard` | [버리기]: 제안만 `dismissed`, 지금 판·그룹·구성원은 안 바뀜 (AI 없음) |
| `POST /ai/group/check` | 주 1회 점검 (그룹 ③, **코드만·AI 없음**): 브랜드가 그룹 화면을 열 때 부름. 7일이 지났으면 새로 더한 곳·아직 못 더한 새 안경원·"새로 들어온 곳"에 남은 곳·들어올 때보다 15점 넘게 떨어진 곳을 세어 카드(`group_check`·`group_shop_moved`·`group_regroup`)를 만듦. 다시 묶기 추천은 전체의 20% 이상 또는 5곳 이상이거나 주기(매월 30일·매주 7일, 직접만은 없음)가 됐을 때. 추천일 뿐 누르기 전에는 안 돎 |
| `POST /ai/group/cleanup` | "정리할 것" 목록 (AI 없음): [적용] 뒤 **안 보낸** 카탈로그·메일 초안 중 스냅샷의 그룹이 바뀐 것(구성원만 바뀜·앞세울 제품 바뀜·그룹 없어짐)과 문구·선택. 메일 초안은 안경원 단위라 같은 그룹에 남은 초안은 제외. 고르지 않아도 보내기는 막지 않음(스냅샷 구성원대로). 보낸 기록은 어떤 경우에도 안 바뀜 |
| `POST /ai/group/cleanup/resolve` | 정리할 것 하나를 `kept`(그대로 쓰기)·`remade`(다시 만들기)·`discarded`(버리기)로 |
| `POST /ai/group/settings` | 묶는 주기 `monthly`(기본)·`weekly`·`manual`, 브랜드마다 |
| `POST /ai/group/cards`, `/ai/group/cards/act` | 열린 추천 카드 읽기, [승인하기]·[나중에] (승인만으로는 아무것도 안 돎) |
| `POST /ai/group/list` | 카탈로그를 만들 수 있는 그룹 목록 (AI 없음): 이름·특징·앞세우는 제품·안경원 **수**만 (안경원 번호·이름 없음) |
| `POST /ai/group/catalog` | 그룹 카탈로그 한 권 (A5~A8): 상세페이지와 같은 길(기획 `promo_plan` kind=catalog → 디자인·글 `tasks.catalog`)로 만들고 `promo_docs`에 **그룹 스냅샷과 함께** 저장. **그룹의 주 카드**(구성원이 앞세우는 제품에 가장 맞는 카드로 가장 많이 꼽은 카드 이름)가 카탈로그의 메시지: 기획안 `message`에 그 이름이 없으면 한 번 다시 돌고, 그래도 없으면 "○○를 찾는 매장에"로 대신. PDF는 웹의 "PDF로 저장·인쇄"(서버는 PDF 파일을 만들지 않음) |
| `POST /ai/group/mail` | 맞춤 메일 초안 (C3, `src/agent/mail_plan.py`): 그룹 안 안경원마다 **병렬**(최대 6개 동시)로 AI 1번. **카드마다 한 구역** "찾으시는 ○○에는 A, B"(카드 이름은 안경원이 붙인 그대로, 카드마다 맞음 60점 이상 제품 최대 2개, 이미 보낸 제품 제외), **맞는 제품이 없는 카드는 뺌**, 맞는 제품이 하나도 없는 안경원은 초안을 안 만듦(`skipped`). AI는 제목·인사·구역별 이유·맺음만 쓰고(연락처·근거 없는 숫자·과장은 코드가 버림), 제목 줄·사진·모양은 코드가 조립. 사진 주소는 공개 https만. 안경원 이름·번호도 AI 입력에 없음. `proposal_drafts`에 저장만 하고 보내지 않음 |
| `POST /ai/group/promo/approve` | `what=catalog` 카탈로그 승인, `what=mail` 그 카탈로그의 메일 초안 **전부 한 번에** 승인 (카탈로그 승인 뒤에만, 아니면 오류) |
| `POST /ai/group/promo/drafts`, `/ai/group/promo/sent` | 초안 읽기 / 보냄 표시(승인된 초안만 `sent_at`을 찍음. Gmail 임시보관함에 만든 것은 보낸 것이 아니므로 부르지 않음) |
| `POST /ai/brands` | 안경원 도매몰의 브랜드·안경 추천 (안경원 웹이 보낸 매장 정보와 브랜드·안경 목록 안에서만, 브랜드, 안경, 브랜드+안경 묶음을 개수 제한 없이 맞는 만큼. 이유마다 근거(안경·값)를 받아 확인하고, 근거가 없으면 뺌. 그다음 검수 AI가 자료에 없는 말, 기준에 안 맞는 근거를 걸러 냄. [구조도](../../docs/agent/20261214_brand_recommend_v1.md)) |
| `POST /ai/copy` | 홍보물 글 쓰기와 검수 |
| `POST /ai/design` | 상세페이지 디자인 만들기 (색·글꼴과 새 배치 HTML·CSS). 디자인 틀 8종 중 하나를 골라 그 틀 코드를 바탕으로 씀. 글과 사진은 빈자리만 받고 화면이 채움 |
| `POST /ai/chat` | 말로 고치기. 기획 AI가 도구를 하나씩 골라 씀 (최대 5번, LangGraph 없이 반복문) |
| `POST /ai/message` | 판매처에 보낼 글. 안경원은 샘플 제안, 온라인몰은 입점 신청서용. 함께 넣는 사진은 화면이 정함 |
| `POST /ai/wear` | 착샷과 원본 비교 |

- **검수 AI**: 글을 쓰는 AI(read, summary, shops, brands, copy, design, message, chat)는 모두 코드 검사 뒤 같은 검수 AI(`src/agent/review.py`, `prompts/review.md`)를 한 번 더 거칩니다. 걸린 글은 빼고(디자인은 알리기만) 답에 `dropped`(뺀 글과 이유), `checked`(검수했는지)를 붙입니다. 자세한 표는 [에이전트 구조 6-6절](../../docs/agent/20261211_agent_architecture_v1.md).
- 큰 모델이 20초 안에 답하지 못하면 작은 모델로 넘기고, 5분 동안 작은 모델만 씁니다 (`src/agent/llm.py`).
- 디자인은 먼저 틀을 고릅니다: 요청에 틀 이름이나 느낌("틀 F", "고급스럽게")이 있으면 그 틀, 일부만 고치는 요청이면 지금 틀, 아니면 작은 모델(`prompts/design_pick.md`)이 사진·판매처를 보고 지금과 다른 틀을 고릅니다. 고른 틀 파일(`src/agent/designs/`)을 `ref`로 함께 보내고, 결과 첫 section에 `tpl-<틀>` class를 붙여 다음에 어느 틀인지 압니다.
- 디자인은 `gemini-3.8-flash`, `3.6-flash`, `3.5-flash`, `3.5-flash-lite` 차례로 묻고(한 번에 45초까지), 쓸 수 있는 첫 답을 씁니다. 스크립트나 바깥 주소가 든 답은 버립니다.
- `/ai/status`를 뺀 모든 `/ai`는 로그인해야 쓸 수 있고, 하루 한 사람 100번, 모두 합쳐 500번까지입니다 `[결정 필요]`. 횟수는 `sql/ai_server_v1.sql`에서 바꿉니다.
- AI를 부를 때마다(다시 묻기 포함) 기능·지시문·모델·걸린 시간·결과·토큰을 한 줄씩 모아, 요청이 끝날 때 Supabase `ai_calls`에 한 번에 남깁니다 (`src/agent/calls.py`, `sql/ai_calls_v1.sql`). 사용자가 넣은 글과 AI 답, 키는 남기지 않습니다. 남기지 못해도 AI 답은 막지 않고 경고만 남깁니다. 로그인 없이(`AI_LOGIN=off`) 쓸 때는 남기지 않습니다.
- **에이전트 기반(F0, 새 에이전트용)**: 새 에이전트는 `src/agent/registry.py`의 `@register(이름, 입력 모양, ...)`로 파일 하나에 등록하고 `run_agent`로 돌립니다. 입력 모양 검사, 도구 호출 한도(`max_tool_calls`, 같은 도구를 같은 인자로 두 번 금지), 검사(X1 `rules.check_rules`)에 걸리면 한 번만 다시 돌리고 안 되면 규칙(`fallback`)으로 대신하는 틀입니다. 단계는 입력·출력의 크기와 모양만 `agent_steps`에 남기고 원문은 담지 않습니다. 이메일·전화는 AI에 넘기기 전에 `rules.mask`·`rules.mask_all`(X3)로 가립니다. 지금 있는 `/ai/*` 경로는 이 틀을 쓰지 않고 그대로입니다. 표는 `sql/agent_base_v1.sql`(`agent_runs`, `agent_steps`, `prompt_versions`, `ai_limits`·`ai_limit_mode`), 안경원 읽기 제한은 `sql/shops_guard_v1.sql`. 둘 다 2026-12-16 운영 DB에 적용했습니다. 사람 확인 기록은 `sql/agent_base_v2.sql`(`agent_human_add`, **적용 전**): 사람이 승인·거절·고치면 `human` 단계로 남기고, `run_agent(waits=...)`로 사람 확인에서 멈춘 실행(`waiting_owner`)을 닫습니다. `suggested_by`는 안 주면 `user`입니다. AI를 안 쓰는 그룹 주소(`/ai/group/compare`·`apply`·`discard`·`check`·`cleanup`·`settings`·`cards`·`list`·`promo/approve|drafts|sent`)는 `supabase.login_free`로 로그인만 확인해 하루 AI 횟수(`ai_limits`)를 올리지 않습니다. 횟수를 올리는 주소는 모두 `supabase.login`(`use_ai()`)을 거칩니다 (`tests/test_agent_records.py`가 모든 `/ai` 주소를 부르며 확인). 설계는 [에이전트 설계 v7](../../docs/agent/20261215_agent_master_v7.md) 6·8-1·9·10절.
- **상세페이지 에이전트 1단계(F2, 새 틀로 만든 첫 에이전트)**: `POST /ai/photo_analyze`(A3, 제품 사진 → 분위기·어울리는 사람·얼굴형·색·장면·디테일·문구 씨앗, `src/agent/photo_analyze.py`)와 `POST /ai/frame`(A4, 확인된 강점 이름 → 순서·말투·방향·이야기 씨앗, `src/agent/frame.py`). 응답은 `{out, source}`이고 source는 `ai`·`fallback`(AI가 안 될 때 빈 분석·받은 순서 그대로)입니다. 정해진 칸·값 밖의 것, 숫자·과장, 이메일·전화는 코드가 버립니다. 지시문은 `prompts/photo_analyze.md`·`frame.md`. 저장할 칸은 `sql/page_base_v1.sql`(`products.analysis`, `brands.frame`), 기록 허용 목록은 `sql/ai_calls_v6.sql`. 브랜드 웹(`apps/web/js/ai.js`)이 사진 판독(`aiLook`) 뒤에 `photo_analyze`를, 요약(`aiSummary`) 뒤에 `frame`을 부르고, 승인(올리기) 성공 뒤 `mlSaveAI`(`mall_link.js`)가 `save_product_analysis`·`save_brand_frame` 함수로 저장합니다 (실패해도 올리기는 그대로). 지금 `/ai/look`·`/ai/summary`는 그대로입니다. 두 SQL은 파일만 있고 운영 DB에는 아직 적용하지 않았습니다. 실제 AI로 돌려 본 결과는 아직 없습니다 `[미검증]`.
- **상세페이지 에이전트 2단계(F2, 진행 중): A5 홍보 기획 `POST /ai/promo_plan`**(`src/agent/promo_plan.py`, 지시문 `prompts/promo_plan.md`): 공통 틀·사진 분석·강점으로 핵심 메시지·근거·구역 순서·피할 것·필요한 사진을 정합니다. 근거 없는 proof, 보기 밖 구역·사진 종류, 숫자·과장·연락처는 코드가 버리고, AI가 안 되면 기본 구역 순서만 돌려줍니다. 기존 `/ai/copy`는 새 길을 만들지 않고 **고쳐서** `brief`·`frame`을 선택으로 더 받습니다 (없으면 예전과 똑같이 동작, 응답 모양 그대로, `prompts/copy.md`에 8·9번 규칙 추가). 웹(`ai.js`)은 글을 만들기 전에 `aiPlan`으로 기획안을 받아 넘기고, 승인 뒤 `save_promo_brief`로 `promo_briefs`에 판으로 쌓습니다 (`sql/promo_briefs_v1.sql`, 호출 기록 허용 목록 `sql/ai_calls_v7.sql`). 두 SQL은 아직 운영 DB에 적용하지 않았습니다. **A7 디자인도 `/ai/design`을 고쳐서** 같은 방식으로 `brief`·`frame`·`analysis`를 선택으로 받고, 기획안이 있을 때만 가장 바깥 `section`마다 `data-block`(기획안의 구역 이름, 없으면 `extra`)을 붙여 `blocks`로 돌려줍니다 (`tasks.mark_blocks`, 검사 `rules.bad_blocks`·`check_rules(blocks=...)`). 기획안이 없으면 응답이 예전과 똑같습니다. 웹 `free.js`는 `data-block`을 조립한 구역에 남깁니다. 편집기가 구역 단위로 글·이미지·순서를 고치는 화면(구역 모드)은 아직 없습니다.
- **상세페이지 에이전트 3단계(F2): A8 이미지·자산 이력, X2 원본 확인**: 이미지를 만드는 길은 이미 있는 `/ai/wear`(`wearing.make`, 만든 뒤 `wearing_check`로 원본과 같은 안경인지 비교)를 그대로 쓰고 새 길을 만들지 않았습니다. 새로 한 일은 **이력**입니다. 웹이 AI가 만든 사진을 상세페이지에 넣을 때 만든 조건(모드·구도·각도), 어느 컷인지, 원본과 같은지(`same`·`different`·`unknown`)·짐작했는지를 붙여 두고, 올린 뒤 `save_product_asset`으로 `product_assets`에 쌓습니다 (`sql/product_assets_v1.sql`, 제품마다 최근 40개, 이미지 파일은 표에 넣지 않음, 읽기는 본인 줄만). 편집기는 AI가 `data-block`을 붙여 만든 디자인이면 구역 순서를 위·아래로 바꾸는 줄을 보여 줍니다 (`editor.js`의 `moveBlock`). 구역별 글 고치기·이미지 바꾸기는 아래 2차에서 합니다.
- **편집기 구역 모드 2차: 구역별 글 고치기·이미지 바꾸기**: 구역 줄의 "글"·"사진" 단추가 대화창(`apps/web/js/block_edit.js`)을 엽니다. **글**은 그 구역의 글 칸만 직접 고치거나, 새 길 `POST /ai/block_text`(`tasks.block_text`, 지시문 `prompts/block_text.md`)로 AI가 그 칸들만 다시 쓰게 합니다. 입력에 없는 칸은 버리고, 숫자·과장·근거는 `/ai/copy`와 같은 코드 검사와 검수 AI를 거치며 걸린 칸은 지금 글 그대로 둡니다. 고친 글은 구역 HTML의 `data-en`·`data-ko`로 적어(`free.js`가 읽음) 다른 구역과 `S.copy`는 그대로입니다. **사진**은 정면 사진과 만들어 넣은 사진 중에서 고르고(`data-photo` 교체, 원래 사진은 `data-was`), 이력 배지(원본과 같음·다름·확인 못 함)는 `product_assets`(본인 줄 읽기)와 올릴 때 붙인 `asset`을 씁니다. `/ai/look`·`/ai/copy`·`/ai/design` 응답은 그대로입니다. 호출 기록 허용 목록은 `sql/ai_calls_v14.sql`입니다 (운영 DB에 아직 적용하지 않음). 로컬 E2E: `python apps/web/tests/e2e/local_blocks.py` (진짜 서버+브라우저, AI만 가짜. 구역 글·사진 고치기, 순서 바꾸기 뒤 유지, 저장→새로고침→다시 열기에서 고친 구역만 바뀐 것까지).
- 화면 요청 하나마다 시작할 때 `ai_runs`에 running 한 줄을 넣고, 끝나면 ok·error로 바꿉니다 (`src/api/ai.py`의 `run`·`answer`, `sql/ai_runs_v1.sql`). 관리자 앱 대시보드가 이것으로 지금 도는 AI를 봅니다. Vercel에서는 요청마다 서버가 따로 떠서 메모리로는 알 수 없기 때문입니다. 요청마다 Supabase를 두 번 더 부르며(각 3초까지 기다림), 남기지 못해도 AI 답은 막지 않습니다. 큰 파일 가져오기는 따로 세지 않습니다.
- 착샷(Cloudflare) 계정도 여러 개 씁니다. `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`에 쉼표로 같은 순서에 맞춰 적으면 짝이 맞고, 한 계정이 429를 받으면 60초 쉬고 다음 계정으로 다시 부릅니다. 두 값의 쉼표 개수가 다르면 착샷을 만들지 않고 그 이유를 보여 줍니다 (`src/config.py`의 `cloudflare_pairs`, `src/agent/llm.py`의 `draw`).
- Gemini 키는 `GEMINI_API_KEY`, `GEMINI_API_KEY_2`, `_3`… 순서로 씁니다 (`src/agent/llm.py`). 한 키가 429를 받으면 그 키를 60초 쉬게 하고 같은 질문을 다음 키로 다시 부릅니다 (다시 묻기 횟수에 넣지 않음). 모든 키가 429면 전처럼 "횟수를 다 썼습니다"를 보여 줍니다. 쉬는 키는 서버가 켜져 있는 동안만 기억합니다. 무료 한도는 키가 아니라 Google 프로젝트마다 세므로, 키를 서로 다른 프로젝트에서 만들어야 한도가 늘어납니다 (https://aistudio.google.com/docs/rate-limits, 2026-12-14 확인). 호출 기록에는 키 값이 아니라 번호(`key_slot`)만 남습니다. `/ai/status`는 키 개수(`text_keys`)만 알려 줍니다.
- 내 컴퓨터에서 로그인 없이 시험하려면 `.env`에 `AI_LOGIN=off`를 넣습니다. Vercel에서는 off여도 로그인을 확인합니다.
- Vercel은 요청 한 번에 4.5MB까지만 받습니다. 4MB가 넘는 파일은 웹이 Supabase(`ai-uploads`)에 올리고 서버가 가져와 읽은 뒤 지웁니다.

## 배포 (Vercel)

웹과 **같은 Vercel 프로젝트(`4sight`), 같은 주소**에 올립니다. `main`에 들어가면 `.github/workflows/deploy-vercel.yml`이 `.github/scripts/add_server_to_web.py`로 이 폴더를 웹의 `api/`에 복사해 함께 배포합니다 (복사본은 git에 올리지 않음). 아래는 사람이 한 번만 합니다.

1. Supabase `4sight` → SQL Editor에서 [sql/ai_server_v1.sql](sql/ai_server_v1.sql) 전체를 실행합니다. 안경원과 제안·문의를 주고받으려면 [sql/proposals_v1.sql](sql/proposals_v1.sql)도 실행합니다. 브랜드 웹에서 승인한 안경을 도매몰에 올리려면 그다음 [sql/products_v1.sql](sql/products_v1.sql)을 실행합니다 (표 5개와 사진 상자 `product-photos`, 설계는 `docs/spec/20261214_products_table_v1.md`). 시연용 브랜드 DB를 넣으려면 그다음 [sql/demo/demo_brand_seed_v1.sql](sql/demo/demo_brand_seed_v1.sql)을 실행합니다 (시연 제품은 숨김 상태로 들어가 도매몰에 보이지 않습니다; 사진은 `sql/demo/README.md` 참고). AI 호출 기록을 남기려면 그다음 [sql/ai_calls_v1.sql](sql/ai_calls_v1.sql)을, 관리자 앱 대시보드를 쓰려면 [sql/ai_runs_v1.sql](sql/ai_runs_v1.sql)과 [sql/ai_calls_v2.sql](sql/ai_calls_v2.sql)(호출 기록에 키 번호), [sql/ai_calls_v3.sql](sql/ai_calls_v3.sql)(유형·적는 동안 확인·브랜드 추천·검수 AI도 기록하게 허용 목록 넓힘), [sql/ai_calls_v4.sql](sql/ai_calls_v4.sql)(사진 판독·강점 추천)을 실행합니다. 같은 이메일로 브랜드 웹과 안경원 웹에 따로 가입하게 하려면 [sql/members_v1.sql](sql/members_v1.sql)을 실행합니다 (사이트별 회원 표 `members`, 가입 함수 `join_site`(약관 동의만), 업체 정보 함수 `save_member`(선택 칸). 기존 계정도 옮겨 담음). 두 웹의 지금 코드는 이 표를 읽으므로 웹을 배포하기 전에 먼저 실행해야 합니다. 영업 메일에 짧은 링크(`/?s=번호`)를 넣으려면 [sql/share_links_v1.sql](sql/share_links_v1.sql)을 실행합니다 (설명 `docs/spec/20261215_short_link_v1.md`). 실행하기 전에는 긴 링크가 들어갑니다. `4sight`에는 2026-12-15에 실행했습니다. 문의 카드·대화방·홍보 결과를 쓰려면 [sql/chat_v1.sql](sql/chat_v1.sql)을 가장 마지막에 실행합니다 (앞에 proposals_v1, products_v1, members_v1, shops_guard_v1, promo_v1이 먼저 있어야 함. 비공개 파일 상자 `chat-files` 포함. 예전 문의를 새 대화방으로 옮기려면 관리자 계정으로 `select public.chat_migrate_inquiries();`를 한 번 실행하고, 여러 번 실행해도 중복되지 않음. 설계: `docs/plan/20261216_inquiry_card_design_v1.md`, 로컬 시험: `apps/server/tests/sql/`의 stub·check, 운영 DB 적용은 2026-12-16). 견적서·확정서(`kind=quote`, 함수 `quote_send`·`quote_defaults`)는 그다음 [sql/quote_v1.sql](sql/quote_v1.sql)을 실행합니다 (chat_v1 뒤. 설계: `docs/plan/20261217_quote_docs_design_v1.md`, 로컬 시험 `tests/sql/quote_v1_check.sql`, 운영 DB 적용은 `[미확인]`).
2. Vercel `4sight` 프로젝트의 환경 변수(Production)에 `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`이 있는지 봅니다. 값을 바꾸면 다시 배포해야 적용됩니다.

배포 뒤 <https://4sight-eyewear.vercel.app/ai/status>에서 `text`와 `image`가 `true`인지 봅니다. PR 미리보기에는 키가 없어 AI가 꺼져 있습니다.

## 폴더

| 폴더 | 내용 |
| --- | --- |
| `src/api/` | 웹이 부르는 주소 |
| `src/agent/` | AI 기능. `prompts/`는 지시문, `designs/`는 디자인 AI가 불러 보는 틀 8종(`apps/web/templates/`의 상세페이지 시안 3종·카탈로그 틀 5종을 AI 규칙대로 옮긴 것), `rules.py`는 코드로 막는 규칙(없는 숫자, 과장 표현, 연락처) |
| `src/supabase.py` | 로그인·사용 횟수 확인, 큰 파일 가져오기 |
| `sql/` | Supabase에서 한 번 실행할 SQL. `sql/mock/`은 시연용 가상 브랜드·안경 DB를 만들고 넣는 스크립트 (설계 `docs/spec/20261215_db_mock_data_v2.md`) |
| `main.py`, `vercel.json` | Vercel 배포용 |
| `tests/` | 테스트. `tests/harness/`는 배포된 서버에 돌리는 AI 하네스 (pytest가 모으지 않음), `tests/fixtures/`는 하네스·E2E가 같이 쓰는 지어낸 시험 자료 ([README](tests/fixtures/README.md)) |
