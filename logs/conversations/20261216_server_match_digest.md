# 서버: 브랜드 매칭(C1)과 받은 문의 정리(D1)

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 총괄 창이 연 구현 창)
- 브랜치 / PR: `feat/서버-match-digest` / PR 번호는 PR 본문에

## 요청
- 브랜드 웹의 매칭(C1)과 받은 문의 정리(D1)를 만든다. 기존 브라우저 PageRank 매칭과 `/ai/shops`는 지우지 않는다. D2 답장 초안은 만들지 않는다.
- C1: 제품 1 × 안경원 10곳을 한 호출로, 카드별 `fit_by_want`·`best_want`로 `match_results` 저장. 카드 priority 가중치(1:1.0, 2:0.85, 3:0.7)와 전체 avoid는 코드가 적용. 같은 입력이면 `input_hash`로 저장본 재사용.
- D1: 문의 ≤20건을 요약·의도(want_id 포함)·우선순위로 `inquiry_notes`에 저장. 브랜드만 읽음, 원문 재저장 없음, 열 때만 실행, 의도는 브랜드 요청에서만.
- SQL은 `apps/server/sql/match_notes_v1.sql`. 켜지는 기준 T1-01~07. `apps/admin`·`apps/optical`은 건드리지 않음.

## 결정
- **입력은 서버가 DB에서 읽는다.** 화면이 보낸 글·의도는 AI 입력에 쓰지 않는다 (보안 정의 함수 `brand_match_inputs`, `brand_digest_inputs`를 브랜드 로그인 토큰으로 호출). 안경원이 의도를 꾸미거나 브랜드가 요구 글을 바꿔 보내는 길을 없애기 위함 (v7 5-4).
- 쓰기는 함수로만(`save_match_results`, `save_inquiry_notes`), 표는 브랜드 본인 select만. 함수 안에서 `has_role('maker')`와 소유(제품 `brand_id`, 문의 `maker_id`)를 확인.
- 코드 몫과 AI 몫을 나눔: AI는 카드별 fit·avoid_hit·interest·이유, 코드는 전체→카드 물려주기, priority 가중치, avoid·카드 제한(무게·최소 주문·납기·종류)으로 점수 낮추기(상한 20·40, `[가설]`), interest 규칙(이력 없으면 0, 같은 제품 문의가 아니면 7까지), final 합산, 숫자·장담 검사, 해시 재사용.
- AI가 빠뜨린 안경원·카드에는 점수를 만들지 않는다 (T1-06과 같은 규칙, 가짜 50점 없음).
- AI 결과만 저장한다. 규칙 대체(fallback)는 저장하지 않아 다음에 AI가 되면 다시 계산된다.
- D1의 "새 문의 N건 중 우선 볼 것 ○건" 한 줄은 숫자라서 AI가 아니라 코드가 만든다 (설계 5-2는 AI 출력). 의도의 이유는 `intent.reason`에 둔다 (`inquiry_notes`에 reason 칸이 없어서).
- D1 코드 검사가 첫 답에서 걸리면 이유를 붙여 한 번 다시 묻고, 두 번째 답은 코드가 어긋난 칸을 고쳐 쓴다 (한 건 때문에 20건을 버리지 않기 위함).
- 고르지 않은 것: 웹 JS(`apps/web`)를 새 길로 바꾸기. 시험할 E2E가 없고 PageRank·`/ai/shops` 흐름(T1-01·07)을 깨뜨릴 수 있어 서버만 먼저 둔다. 웹 연결은 후속.
- 고르지 않은 것: 브랜드 로그인으로 이야기 원문(`shop_want_talks.talk`)과 매장 프로필 전체를 읽게 하기. 자동 보안 검토가 짚은 대로, 함수는 브랜드 계정이면 누구나 부를 수 있어 안경원 본인만 읽는 표를 우회하게 됨. 그래서 `talk`는 빼고 매장 프로필은 `vibe`·`summary`만 돌려줌. 원문까지 읽게 할지는 `[결정 필요]`.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/match_notes_v1.sql` | `match_results`, `inquiry_notes`와 함수 4개 |
| 추가 | `apps/server/sql/ai_calls_v11.sql` | 호출 기록 허용 목록에 `/ai/match`, `/ai/inquiry_digest`, 지시문 `match`, `inquiry_digest` |
| 추가 | `apps/server/src/agent/match.py`, `inquiry_digest.py` | C1, D1 에이전트와 부르는 쪽 |
| 추가 | `apps/server/src/agent/prompts/match.md`, `inquiry_digest.md` | 지시문 |
| 추가 | `apps/server/src/api/brand_ai.py` | `POST /ai/match`, `POST /ai/inquiry_digest` |
| 수정 | `apps/server/src/main.py`, `src/supabase.py` | 라우터 연결, `rpc_json` |
| 추가 | `apps/server/tests/test_match_digest.py` | 36개 시험 (가짜 LLM·가짜 Supabase) |
| 수정 | `apps/server/README.md` | 주소 표 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 전체 pytest | `python -m pytest -q` (apps/server) | 통과 (379개) |
| 새 시험 | `tests/test_match_digest.py` | 통과 (36개) |
| SQL 구문 | `pglast`로 구문·plpgsql 본문 분석 | 구문 통과, 실제 DB 실행은 미확인 |
| 실제 AI·실제 DB | - | 미확인 (가짜로만 시험) |

## 남은 일
- 총괄 창이 SQL 적용 (`match_notes_v1.sql` → `ai_calls_v11.sql`), 그 뒤 실제 브랜드 계정으로 `/ai/match`·`/ai/inquiry_digest` 확인.
- 브랜드 웹이 새 주소를 부르게 연결 (PageRank·`/ai/shops` 옆에 이어붙이기), 안경원 웹의 `my_picks()`(`reason_shop`)는 후속.
- 점수 가중치·상한(20·40)·`NO_FIT` 30은 `[가설]`.

## 출처
- `docs/agent/20261215_agent_master_v7.md` 1절 C1·D1, 3-3~3-5, 4절, 5-2, 5-4, 9절, 10절
- `docs/agent/20261215_agent_master_v5.md` 3-G (interest 규칙)
