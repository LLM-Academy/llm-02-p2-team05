# AI 에이전트 v2 서버 구현 (기획 AI·도구·병렬 홍보물·추천·제안 글)

- 날짜: 2026-12-17
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/server-agent-planner` / 아직 없음 (커밋 전)

## 요청
- 설계서 v2(`docs/agent/20261217_ai_design_docs_v2.html`)를 그대로 구현: 기획 AI가 도구를 골라 카피·디자인·착샷을 병렬로 만들기, 디자인은 참고자료로 처음부터, 파일은 AI가 직접 읽고 채운 뒤 강점·추천 대상·홍보 문구 추천, 메일과 문의는 한 흐름, AI의 구역 고르기 제거.

## 결정
- 지휘자(`promo_director`)는 알아보기 도구만 부르고 계획(받는 사람·디자인 방향·참고 검색어·착샷)을 냅니다. 구역·메시지·근거는 검증이 있는 기존 `promo_plan`이 정합니다 (새로 만들지 않고 재사용).
- 승인·보내기·삭제 도구는 등록 자체를 막았습니다 (이름 검사).
- 비평 점수가 낮으면 해당 갈래만 1번 다시 돕니다 (임시값). 갈래 하나가 실패해도 나머지는 남깁니다. 카탈로그는 글·디자인 중 하나라도 실패하면 저장하지 않고 503으로 이유를 알립니다 (반쪽 카탈로그 승인 방지).
- (후속 요청) 카탈로그 인쇄 틀을 고정하지 않고 AI가 쪽 HTML을 처음부터 짭니다 (`catalog_fresh`). 웹은 `catFreshBook()`이 칸을 채움. 못 쓰는 답이면 예전 틀로 대신.
- (후속 요청) 맞춤 메일 기능을 서버·웹(`promo_group.js`)에서 뺌. `ai_calls_v17.sql`은 Supabase에 직접 적용함.
- 워드·PPT·엑셀은 원본을 AI에 직접 보내고, 못 받으면 글 변환본으로 다시 읽습니다. 글 변환본은 인용 대조용으로 남깁니다.
- 제안 글: `mail_plan.plan_sections`(점수로 카드·제품 고르기)를 없애고 사람이 고른 안경원·제품만 담습니다.
- 고르지 않은 것: `brand_chunks` 저장·벡터 검색(Supabase 확장 확인 전이라 요청 안 낱말 검색으로만), 웹 화면 연결, 메일과 문의 DB 합치기.

- (후속 요청) 읽기에 빈 칸 다시 찾기(`read_fill`, 도구 `search_source`) 추가. 매칭은 도구 없이 유지(진행 중이던 구조도에서 `get_history`·`get_limits`를 뺀다고 정함). 착샷은 `/ai/promo`가 글·디자인과 함께 만들고 웹이 통과분만 씀. `ai_calls_v18.sql` 적용.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/agent/tools.py` | 도구 상자(허용 목록·중복·상한·서버 값 차단), 도구 8개 |
| 추가 | `apps/server/src/agent/promo_maker.py` | 지휘자 + 병렬 갈래 + 비평 (`/ai/promo`, 카탈로그) |
| 추가 | `apps/server/src/agent/recommend.py` | 강점·추천 대상·홍보 문구 (`/ai/recommend`) |
| 추가 | `apps/server/src/agent/prompts/` | `promo_director`, `design_fresh`, `promo_critic`, `recommend` |
| 추가 | `apps/server/sql/ai_calls_v17.sql` | 새 지시문·주소 허용 목록 |
| 추가 | `apps/server/tests/test_promo_maker.py` | 20개 시험 |
| 수정 | `agent/tasks.py`, `files.py` | `design(fresh=)`, 원본 직접 읽기 |
| 수정 | `agent/promo.py`, `mail_plan.py`, `registry.py`, `api/ai.py`, `api/brand_group.py` | 카탈로그→promo_maker, 구역 고르기 제거, Ctx.token, 새 주소 |
| 수정 | `tests/test_promo.py`, `apps/server/README.md` | 새 동작에 맞춤 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 전체 시험 | `python -m pytest -q` (가짜 AI·가짜 DB) | 534개 통과 |
| 실제 Gemini·Supabase | 부르지 않음 | 미확인 |
| `ai_calls_v17.sql` 실행 | Supabase MCP로 적용 (success) | 통과 |
| 웹 화면 | `node --check`만 함, 브라우저에서 못 열어 봄 | 미확인 |
| 워드·PPT·엑셀 원본을 Gemini가 받는지 | 확인 못 함 | [확인 필요] |

## 남은 일
- 웹(`apps/web`) 화면을 `/ai/promo`, `/ai/recommend`, 메일의 `shop_ids`·`product_ids`에 연결 (지금 화면은 옛 주소를 그대로 부름).
- `[결정 필요]` 비평 AI에 줄 화면 이미지(웹 캡처), 긴 실행의 Vercel 시간 제한, `brand_chunks` 저장과 벡터 검색.

- (v4 구조도 기준 구현) 읽기에 `view_file`·`search_brand` 도구와 기존 값 충돌 확인 추가, 추천에 `scout` 도구 반복 추가(`src/agent/scout.py`, `prompts/scout.md`). `ai_calls_v19.sql` 적용. 매칭·문의 글은 v4 구조도가 이미 코드와 같아 변경 없음. 설계안 표시는 이제 PPT에서 풀 수 있음 `[미검증: 실제 Gemini로 도구 호출은 아직 돌려 보지 않음]`.
