# T1 매칭 시험과 고침

- 날짜: 2026-12-16
- 담당: T1 창 (Claude Code, 로컬)
- 브랜치 / PR: `test/t1-matching` / [PR 번호는 PR 본문 참조]

## 요청
- 트랙 T1(매칭) 기준 12개의 시험을 `case_names` 그대로 만들고, "실패 예상" 중 T1 것(T1-05·06·07)을 고치고, 기능이 없는 기준(T1-08~12)은 `ready=False`로 둠.

## 결정
- T1-06: AI가 점수를 안 준 안경원은 50점 대신 `judged:false`, `needs·see·score=None`, `fit="AI 판단 없음"`으로 목록 끝에 둠 (done_criteria_v3 9절 19번). 웹 `match.js`는 이런 곳에 선을 만들지 않음.
- T1-07: 매칭 키(`matchKey`)에 안경원 목록(`shopRow`)을 넣음. 목록이나 매장 정보가 바뀌면 "다시 매칭" 안내.
- T1-05: 안경원 웹 `recommend.js`가 `/ai/brands`에 `want`·`stock`을 보내고, 추천 키에도 넣음. 브랜드 웹 쪽(`/ai/shops`)은 이미 `더필요한것`·`지금들이는것`을 보냄.
- T1-02: 하네스 입력을 웹이 보내는 모양(가격대·나이대가 글)으로 바꿈. 옛 입력(`price`·`ages` 코드)은 서버가 읽는 칸이 아니라 `price_hit`이 100이 될 수 없었음. `shared.json`은 고치지 않고 T1 시험 파일에 입력을 직접 적음.
- 시험 이름은 세 곳(브랜드 E2E, 안경원 E2E, 하네스)에서 겹치면 안 되므로 (`test_check_frame.py`) T1-03은 `brand_match_style_comfort`=안경원 E2E, `brand_match_style_material`=하네스로 나눔. `group_incremental_add`는 하네스에만 둠.
- 하네스에 T1 전용 채점이 필요해 공통 틀에 최소 변경 두 곳: `run_harness.py`가 `checks_t*.py`를 읽어 CHECKS에 합침(10줄), `test_harness.py`가 GOOD 답 하나로 채점되는 종류만 돌림. 둘 다 내용 변경 없이 확장 지점만 더함.
- 고르지 않은 것: 결정 18번(맞음 = 조건 2개 이상, 1개면 "참고")은 "실패 예상"에 없어서 하지 않음. `mall.js`의 가격만 고른 매장 규칙(0건)은 T6 파일이라 고치지 않음.
- 프롬프트는 바꾸지 않음. `brand_match.md`에 want·stock 설명을 더하는 일은 바뀌기 전후 응답을 보고 확인받은 뒤에 함 `[결정 필요]`.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/agent/tasks.py` | `shops()` 빠뜨린 곳에 가짜 50점 없음 |
| 수정 | `apps/web/js/match.js` | 매칭 키에 안경원 목록, 판단 없는 곳 선 없음 |
| 수정 | `apps/optical/js/recommend.js` | `/ai/brands`에 want·stock |
| 추가·수정 | `apps/web/tests/e2e/cases/t1_match.py`, `apps/optical/tests/e2e/cases/t1_match.py` | E2E 시험 |
| 추가·수정 | `apps/server/tests/harness/cases/t1_match.json`, `checks_t1.py` | 하네스 시험과 채점 |
| 수정 | `run_harness.py`, `test_harness.py`, `test_ai.py` | 채점 확장 지점, 옛 50점 단언 갱신 |
| 추가 | `apps/server/tests/test_t1_match.py` | 가짜 AI로 서버·채점 확인 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| apps/server pytest | `python -m pytest` | 292 통과 |
| 브랜드 웹 E2E T1 | 로컬 정적 서버, Playwright | match_order_abc·match_stale_notice 통과, 그룹핑 3개 unimpl |
| 안경원 웹 E2E T1 | 로컬 정적 서버, `?demo` | brand_match_style_comfort 통과 (images_optical은 로컬에 공용 로고 파일이 없어 실패, T1 아님) |
| 실제 AI를 부르는 하네스 | 돌리지 않음 | 미확인 (가짜 AI 답으로만 채점 확인) |

## 남은 일
- 그룹핑 운영(T1-08~12) 기능이 생기면 `ready=True`. 카탈로그·메일 초안 표를 만들 때 스냅샷 칸(`group_set_id`, `group_key`, `group_snapshot`, `group_change`, `resolution`)을 처음부터 넣을 것.
- `screens.js` `shopPicks`가 `fit:"AI 판단 없음"` 곳을 제외하도록 한 줄 고침 (T1 파일이 아님).
- 가격만 고른 안경원 규칙 추천 (`mall.js` RULE에 price).
