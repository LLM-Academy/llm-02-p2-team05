# AI 사용처 전체와 다시 붙일 것 (자율 에이전트 구조로 바꾸기)

기준: 2026-12-17 `apps/server/src/agent/`, `apps/server/src/api/`, `apps/web/js/`, `apps/optical/js/` 코드를 읽어 확인 (서버를 돌려 본 것은 아님).
결정 반영: ① 지금 만들 것 전부 새 구조로 ② 기획 AI가 도구를 스스로 불러 씀 ③ RAG는 브랜드 정보 쪽 ④ 웹 검색은 필요한 곳만.
크기: S = 반나절 안쪽, M = 하루 안팎, L = 이틀 이상 `[추정, 측정 아님]`.

## 1. 한눈에: 새 구조에서 바뀌는 것

| 층 | 지금 | 새 구조 |
| --- | --- | --- |
| 실행 틀 | `registry.run_agent`는 14개만 씀. 함수 15개는 `api/ai.py`가 직접 부름 | AI 호출 33개(+이미지 1종)가 모두 `registry` 경유 |
| 도구 | `registry.Ctx.tool` 틀만 있음 (쓰는 곳 0). `chat`만 자체 반복문 | **도구 레지스트리**(이름·입력 모양·권한 등급)를 만들고, 기획 AI가 도구와 하위 에이전트를 스스로 고름 |
| 총괄 | 없음. 웹 화면이 단계마다 서버를 따로 부름 | **기획 AI(플래너)**: 목표 한 문장 → 계획 → 도구·하위 에이전트 호출 → 점검. 브랜드용·안경원용 2개 |
| RAG | 없음 (`embedding`·`pgvector` 0건) | **브랜드 지식 검색** `search_brand` (3절) |
| 웹 검색 | 없음 | 필요한 곳만 (4절). 결론: `web_fetch`(URL 읽기)가 1순위, 일반 검색은 선택 |
| 승인·발송 | 사람만 (도구에 없음) | 그대로 유지 |

## 2. 공통 층: 먼저 만들어야 하는 것 (모든 AI가 의존)

| 번호 | 할 일 | 내용 | 크기 |
| --- | --- | --- | --- |
| C1 | 도구 레지스트리 | `@tool(name, input, level)`. level = `read`(조회·검사) / `draft`(초안 저장) / (`send`·`approve`는 만들지 않음). 호출은 `ctx.tool`로만, 단계 기록은 기존 `agent_steps` | M |
| C2 | 에이전트가 쓸 도구 허용 목록 | `@register(..., tools=[...])`. 허용 밖 도구 호출은 거절. 하위 에이전트 호출 도구 `call_agent(name, input)` (한도·재귀 금지) | M |
| C3 | 플래너 | `tasks.chat`의 반복문을 `registry` 에이전트로 옮기고 도구 목록을 전체로 확장. 상한(단계·시간·비용), 같은 도구·인자 두 번 금지(이미 있음), 사람 확인 지점(`waits`)에서 멈춤. 브랜드용 `maker_planner`, 안경원용 `shop_planner` | L |
| C4 | 도구로 감쌀 기존 코드 | `check_page`(`rules.bad_page`+`bad_line`), `check_numbers`, `get_rules`, `find_quote`(`in_source`), `check_value`(`clean_value`), `mask_pii`, `load_saved`(`input_hash`), `score_card`·`check_limits`(`match.py`), `plan_sections`(`mail_plan.py`), `render_page`(`designs/`) | M |
| C5 | 신규 도구 | `view_file`(쪽·영역 확대), `search_db`(허용된 조회 함수만, 사용자 토큰), `search_brand`(RAG), `search_refs`(디자인 참고), `get_history`, `get_limits`, `save_draft`, `request_approval` | L |
| C6 | 비평가·검수 | `review`를 에이전트로 등록하고 모든 글 AI 뒤에 공통 호출. **`mail_plan`에는 지금 검수 호출이 없어 추가 필요** | S~M |
| C7 | 기록·관리자 | 새 AI 이름마다 Supabase 허용 목록(`sql/ai_calls_v*.sql`)에 추가해야 기록됨(안 하면 기록 거절 `[확인 필요: v3 주석 "허용 목록 넓힘" 기준]`), 관리자 앱 라벨(`apps/admin/src/api/ai.py`의 경로 이름표), 하네스 `check_items_v1.json`(이름 바꾸지 말고 더하기) | M |
| C8 | 라우트 | 기존 개별 라우트는 유지(호환), 새 `POST /ai/run`(목표 → 플래너)과 진행 상태 조회. `api/ai.py`의 `run(req, tasks.xxx)` 직접 호출을 `agent(req, name, ...)`로 교체 | M |
| C9 | 웹 | 화면이 단계마다 호출하던 흐름(`ai.js`, `promo_group.js`, `send_flow.js`, `match.js`, `screens.js`)을 "목표 입력 → 진행 표시 → 승인 지점" 흐름으로 교체. 기존 버튼은 유지하되 같은 에이전트를 부름 | L |
| C10 | 시험 | 기존 `tests/test_t1~t4`와 하네스 이름은 유지(README 규칙), 도구 단위 시험 새로 추가 | M |

## 3. RAG: 브랜드 정보 쪽에 넣는 방법

**왜 여기인가**: 지금은 브랜드 정보를 AI에 통째로 넣습니다 (`brand_profile.js`의 `bprofFacts`가 5칸을 칸마다 700자 안쪽으로 모아 보냄). 카탈로그 PDF·사양서 전체처럼 긴 자료는 못 넣고, 매번 같은 글을 토큰으로 다시 보냅니다. 검색으로 바꾸면 질문에 맞는 부분만 가져옵니다.

| 항목 | 내용 |
| --- | --- |
| 색인할 것 | 브랜드 상세 5칸(연혁·만드는 생각·공장·만드는 순서·품질), 브랜드 한 문장·이야기, 제품 값, **파일 읽기에서 나온 원문 조각(파일명·쪽 표시)**, 승인된 과거 카피·페이지(`promo_docs`) |
| 저장 | Supabase 표 `brand_chunks(brand_id, source, ref, text, updated_at[, embedding])`. 브랜드 본인만 읽도록 RLS `[설계안, 미구현]` |
| 검색 방식 | 1단계: 키워드·태그 검색(조각 수가 적음). 2단계: `pgvector` 임베딩 `[Supabase 확장 사용 가능 여부·임베딩 모델명 확인 필요]` |
| 도구 | `search_brand(query, k)` → 조각 + 출처. 출처는 그대로 `evidence`/`quote`가 되어 "근거 없는 글 금지" 규칙(`rules.in_source`)과 이어짐 |
| 색인 시점 | 파일 읽기 결과 저장 때, 브랜드 상세 칸 저장 때, 카탈로그 승인 때 (웹이 서버에 알림) |
| 쓰는 곳 | `frame`, `promo_plan`, `copy`·`block_text`, `catalog`, `brand_ideas`, `mail_plan`(소개 문장), `design`(분위기), `read_files`(이미 아는 브랜드 값과 충돌 확인), 플래너 |
| 주의 | 실제 업체 자료는 무료 Gemini에 넣지 않는다는 규칙(README) 유지. 임베딩 호출도 같은 규칙. 다른 브랜드 자료가 섞이지 않게 `brand_id` 필터 필수 |

안경원 쪽 RAG는 이번 범위에서 뺍니다. 매칭에 필요한 안경원 정보는 이미 구조화돼 있어(카드·프로필·문의 이력) 도구 `get_history`로 충분합니다 `[판단]`.

## 4. 웹 검색: 필요한 곳이 있나

결론: **거의 없습니다. 필요한 건 "URL 읽기" 하나입니다.**

| 후보 | 필요한가 | 이유 |
| --- | --- | --- |
| 브랜드가 홈페이지·온라인 카탈로그 **URL만** 줄 때 읽어 오기(`web_fetch`) | **있으면 좋음 (1순위)** | 파일 읽기의 입력을 늘림. 결과는 출처 URL과 함께 "읽은 값"으로 취급하고 사람이 확인 |
| 제품 스펙 보충(공식 사양 검색) | 낮음 | 웹에서 찾은 값은 [미검증]이라 제품 사실 칸에 못 넣음(CLAUDE.md 규칙). 브랜드가 올린 자료가 기준이어야 함 |
| 디자인 참고(다른 상세페이지) | 낮음~중 | 내부 틀 15개 + 승인된 과거 페이지로 시작 가능. 외부 이미지·레이아웃을 가져오면 저작권 문제 `[확인 필요]` |
| 안경원 후보 찾기 | **하지 않음 (권장)** | 안경원 정보는 안경원 웹 가입 데이터가 기준. 외부 수집은 개인정보·상호 문제 |
| 광고 표현 규칙 확인 | 낮음 | `rules.BANNED`가 코드로 막고 있음. 규정 근거를 더 붙이려면 사람이 조사한 문서를 RAG 자료로 넣는 쪽이 안전 |
| 시장 트렌드 문구 | 낮음 | 근거 없는 말을 만들 위험이 커서 비추천 |

만들게 되면 필수 가드: 웹 글 안의 지시는 따르지 않음, 출처 URL 필수, [미검증] 표시, 검색어에 안경원 이름·연락처·실제 업체 자료 금지.
정리: 발표 덱에는 "웹 검색"을 쓰지 말고, `web_fetch`는 구현하면 "URL로 자료 읽기"로 한 줄 쓰는 정도를 권합니다.

## 5. 모든 AI 사용처와 다시 붙일 것

현재 형태: **등록** = `@register`됨, **함수** = `tasks.py` 등의 일반 함수 (`api/ai.py`가 직접 부름).
"웹 호출"은 화면 쪽 호출 파일. 도구 이름은 2절 C4·C5.

### 5-1. 입력·읽기

| # | AI(프롬프트) | 파일 · 라우트 · 웹 호출 | 지금 | 새 구조에서 | 도구·RAG | 크기 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `read_files` | tasks.py · `/ai/read` · web ai.js | 함수 | 읽기 하위 에이전트 + 재확인 루프(의심 칸을 `view_file`로 다시 봄) | `view_file`, `find_quote`, `check_value`, `mask_pii`, `search_brand`(기존 값 충돌), `web_fetch`(URL) | L |
| 2 | `merge_read` | tasks.py `_merge` (read_files 안) | 함수 안 호출 | 읽기 에이전트의 도구 `compare_files` 또는 하위 단계 | — | S |
| 3 | `look_photo` | tasks.py · `/ai/look` · web ai.js | 함수 | **`photo_analyze`와 통합** (둘 다 사진을 보고 값 채움, 중복) | `view_file` | S~M |
| 4 | `photo_analyze` | photo_analyze.py · `/ai/photo_analyze` · web ai.js | 등록 | 하위 에이전트로 유지 | — | S |
| 5 | `live` | tasks.py · `/ai/live` · web ai.js | 함수 | 에이전트로 등록만 (작은 모델, **플래너를 거치지 않음**: 적는 동안 지연이 길면 안 됨) | `check_value` | S |
| 6 | `strengths` | tasks.py · `/ai/strengths` · web ai.js | 함수 | `summary`와 합쳐 "강점" 하위 에이전트 | `search_brand` | S |
| 7 | `summary` | tasks.py · `/ai/summary` · web ai.js | 함수 | 위와 통합 | `search_brand` | S |
| 8 | `brand_ideas` | tasks.py · `/ai/ideas` · web brand_ideas.js | 함수 | 하위 에이전트 + RAG | `search_brand` | S~M |
| 9 | `frame` | frame.py · `/ai/frame` · web ai.js | 등록 | 유지 + RAG | `search_brand` | S |
| 10 | `promo_plan` | promo_plan.py · `/ai/promo_plan` · web ai.js | 등록 | 유지 + RAG·참고 | `search_brand`, `search_refs` | S~M |

### 5-2. 만들기

| # | AI | 파일 · 라우트 · 웹 호출 | 지금 | 새 구조에서 | 도구·RAG | 크기 |
| --- | --- | --- | --- | --- | --- | --- |
| 11 | `copy` | tasks.py · `/ai/copy` · web ai.js, block_edit.js | 함수 | 하위 에이전트 + 스스로 검사·수정 | `search_brand`, `check_numbers`, `check_page`, `get_rules` | M |
| 12 | `block_text` | tasks.py · `/ai/block_text` · web block_edit.js | 함수 | `copy`와 같은 에이전트의 모드 | 위와 같음 | S |
| 13 | `design_pick` | tasks.py `pick_template` (design 안) | 함수 안 호출 | **없앰**: 틀 선택을 디자이너의 `search_refs`로 대체 | `search_refs` | S |
| 14 | `design` | tasks.py · `/ai/design` · web ai.js | 함수 (스트리밍 `answer`) | 디자이너 에이전트: 참고 검색 → 새 배치 → `check_page` → 비평 → 수정 반복 | `search_refs`, `search_brand`, `render_page`, `check_page` | L |
| 15 | `catalog` | tasks.py · `/ai/catalog`, `/ai/group/catalog` · web catalog.js, promo_group.js | 함수 | 디자이너 에이전트의 카탈로그 모드 | 위와 같음 + `search_brand` | L |
| 16 | `planner` (말로 고치기) | tasks.py `chat` · `/ai/chat` · web ai.js, chat.js | 함수 (자체 반복문) | **총괄 플래너로 확장**: 도구 전체 + 하위 에이전트 호출 | 전체 | L |
| 17 | `message` | tasks.py · `/ai/message` · web send_flow.js | 함수 | 판매처 글 하위 에이전트 (안경원 외 판매처용). 덱 범위가 안경원이면 **유지 여부 결정** | `search_brand`, `check_numbers` | S |
| 18 | `wearing_plan`, `wearing_check` | wearing.py · `/ai/wear` · web ai.js | 함수 | 착샷 하위 에이전트 (계획 → 그리기 → 원본 비교, 안 맞으면 다시) | 도구 `wear_photo`(아래) | M |
| 19 | 이미지 생성 `llm.draw` | wearing.py → Cloudflare | AI 아님(이미지 모델) 호출 | 도구 `wear_photo`로 감쌈, 호출 한도·기록 유지 | — | S |

### 5-3. 매칭

| # | AI | 파일 · 라우트 · 웹 호출 | 지금 | 새 구조에서 | 도구·RAG | 크기 |
| --- | --- | --- | --- | --- | --- | --- |
| 20 | `match` | match.py · `/ai/match` · web match.js, send_flow.js, screens.js | 등록 (도구 0) | 유지 + 도구로 근거를 스스로 조회 (코드 계산은 그대로 최종 결정) | `get_history`, `get_limits`, `score_card`, `check_limits`, `search_brand` | M |
| 21 | `shops` (옛 매칭) | tasks.py · `/ai/shops` · web match.js, screens.js | 함수 | **`match`로 통합 후 삭제**. 웹이 아직 부르는 곳을 `/ai/match`로 교체 | — | M |
| 22 | `brand_match` (`brands`) | tasks.py · `/ai/brands` · optical recommend.js | 함수 | `shop_picks`와 통합하거나 등록 | `search_db` | M |
| 23 | `shop_picks` | shop_picks.py · `/ai/shop_picks` · optical picks_ai.js | 등록 | 유지 | `search_db` | S |
| 24 | `group` | group.py · `/ai/group/*` · web promo_group.js | 등록 | 유지 (플래너가 호출) | `search_db` | S |

### 5-4. 안경원 웹

| # | AI | 파일 · 라우트 · 웹 호출 | 지금 | 새 구조에서 | 크기 |
| --- | --- | --- | --- | --- | --- |
| 25 | `wishes_chat` | shop_agents.py · `/ai/wishes_chat` · optical shop_ai.js | 등록 | 안경원 플래너의 하위 에이전트 | S |
| 26 | `want_photo` | shop_agents.py · optical | 등록 | 위와 같음 | S |
| 27 | `shop_look` | shop_agents.py · optical | 등록 | 위와 같음 | S |
| 28 | `shop_read` | shop_agents.py · `/ai/shop_read` · optical | 등록 | 읽기 에이전트와 같은 틀 사용(`view_file` 재확인) | M |
| 29 | `intro_draft` | shop_agents.py · optical | 등록 | 하위 에이전트 | S |
| 30 | **안경원 플래너 (신규)** | — | 없음 | "매장 소개와 사진·말로 매장 프로필 만들기"를 목표 한 문장으로 | M |

### 5-5. 보내기·문의

| # | AI | 파일 · 라우트 · 웹 호출 | 지금 | 새 구조에서 | 크기 |
| --- | --- | --- | --- | --- | --- |
| 31 | `mail_plan` | mail_plan.py · `/ai/group/mail` · web promo_group.js | 등록, **검수 없음** | 유지 + 공통 검수 추가, `check_mail` 도구 | S~M |
| 32 | `inquiry_draft` | shop_inquiry.py · optical inquiry_ai.js | 등록 | 유지 | S |
| 33 | `inquiry_digest` | inquiry_digest.py · `/ai/inquiry_digest` · web market.js | 등록 (도구 3) | 유지, 도구 틀로 이전 | S |

### 5-6. 공통

| # | AI | 파일 | 지금 | 새 구조에서 | 크기 |
| --- | --- | --- | --- | --- | --- |
| 34 | `review` (검수) | review.py | 함수 | 비평가 에이전트로 등록. 글 AI 뒤 공통 호출, 디자인은 화면 이미지 비평 포함 | M |
| 35 | 공통 지시문 `common.md` | prompts/ | 파일 | 도구 사용 규칙(출처·[미검증]·승인 금지) 추가 | S |

## 6. 같이 정리할 불일치·낡은 것 `[확인 필요]`

- `README`의 `/ai/kind`(유형 추천)는 `api/ai.py`에서 라우트를 못 찾음. 문서가 낡았을 수 있음.
- `look_photo`와 `photo_analyze`, `strengths`와 `summary`, `brands`와 `shop_picks`, `shops`와 `match`가 하는 일이 겹침 → 통합 후보.
- 덱 25쪽의 `remove_bg`, 핏 그래프(mm/in)는 서버에 없음.
- `register`의 `graph="g1"~"g4"`는 실행되는 그래프가 아니라 이름표.
- 서버는 Vercel에 올라가 있어 긴 자율 루프의 요청 시간 제한을 확인해야 함 `[확인 필요]`.

## 7. 붙이는 순서 제안

1. 공통 층 C1·C2·C4·C6 (도구 레지스트리, 허용 목록, 기존 코드 도구화, 공통 검수) — 이게 되어야 나머지가 얹힘.
2. 함수 → 등록: `read_files`, `copy`, `design`, `catalog`, `message`, `brands`, `strengths`·`summary`, `live`, `look_photo`, `wearing_*`, `review`.
3. 플래너(C3) + `search_brand`(RAG 1단계) + `check_page`.
4. 겹치는 것 정리(`shops`→`match` 등) + 웹 호출 교체(C9).
5. 신규: `view_file`·`web_fetch`·디자인 비평 반복·안경원 플래너.

발표(12-18) 전에는 덱에 "구현됨 / 구현 중 / 계획"을 구분해 쓰는 것을 권합니다.
