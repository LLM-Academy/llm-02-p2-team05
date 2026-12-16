# 안경원 AI 맞춤 추천 ③ B6 shop_picks

- 날짜: 2026-12-16
- 담당: 안경원 에이전트 창 (총괄 창이 연 자식 창)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/안경원-shop-agents-3` (2단계 PR 위에 쌓음) / 번호는 PR 설명 참고

## 요청
- 3단계: B6 AI 맞춤 추천. `/ai/brands`를 키워 찾는 안경 카드마다 추천을 `shop_picks`로. 입력이 바뀌었을 때와 [다시 추천]에서만 AI를 부르고 그 사이는 저장본, 실패하면 규칙 추천.

## 결정
- `/ai/brands`(브랜드·안경·묶음, 매장 전체 기준)는 **그대로 두고** 새 `/ai/shop_picks`를 더함. 이유: 기존 화면(맞춤 안경·브랜드·묶음·비교표)이 그 답에 기대고 있고 mall.js·recommend.js는 다른 창 소유라 한 번에 바꾸면 겹침. 카드별 추천은 맞춤 추천 화면 위쪽에 새 칸으로 붙임(mall.js 한 줄).
- 후보 거르기는 코드(무게·최소 주문·납기·종류, 카드당 30개), AI는 그 안에서 고름. 코드가 후보 밖 안경·없는 근거·이유 속 모르는 숫자·과장을 뺀 뒤 검수 AI(`review.py`)가 한 번 더 봄. AI가 안 되면 서버가 같은 조건의 규칙 추천(`source=fallback`).
- 저장은 화면이(`shop_picks`, 안경원 본인만). 입력이 같은지는 카드·매장 정보·안경 값의 해시(`input_hash`)로 봄. 서버에 닿지 못하면 저장본을 보여 줌.
- 카드마다 안경이 없으면 `product_id`가 빈 줄에 `none_reason`을 저장.
- 하지 않음 `[미구현]`: 브랜드 매칭(C1)의 `reason_shop`·`my_picks()`와 "브랜드도 추천" 표시는 C1이 다른 창 소유라 하지 않음. 기존 `/ai/brands`를 `shop_picks`로 대체·삭제하는 일도 하지 않음 (삭제 전에 목록 확인이 필요).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/agent/shop_picks.py`, `prompts/shop_picks.md`, `api/shop_ai.py`(라우트 1개) | B6 |
| 추가 | `apps/server/sql/shop_picks_v1.sql`, `ai_calls_v9.sql` | 저장 표, 호출 기록 허용 이름 |
| 추가 | `apps/server/tests/test_shop_picks.py` | 8개 |
| 추가 | `apps/optical/js/picks_ai.js`, `tests/local/test_picks_ai.py`, `css/wants.css` 덧붙임 | 화면, 시험 5개 |
| 수정 | `apps/optical/js/mall.js`(맞춤 추천 화면에 칸 한 줄), `index.html`, READMEs | |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 | `cd apps/server; python -m pytest tests` (가짜 LLM, 호출 기록 이름 검사 포함) | 324개 통과 |
| 화면 | `python -m pytest apps/optical/tests/local` (가짜 서버 답) | 21개 통과 |
| SQL 문법 | `pglast` | 통과 |
| 실제 AI 추천 품질, RLS | 운영 적용 전 | 미확인 |

## 남은 일
- 총괄 창이 SQL 적용. 4단계 B5 문의 초안. C1 쪽 `reason_shop`·`my_picks()`.
