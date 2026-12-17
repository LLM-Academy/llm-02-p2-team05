# 에이전트 아닌 것 → 에이전트로 바꾸는 목록

도면: `presentation/20261218/backup/20261217_agent_blueprints_v1.html` (0 전체, 1~4 기능별).
기준: 2026-12-17 `apps/server` 코드 확인.

## "에이전트"의 기준 (코드 기준)

`registry.register`로 등록돼 `registry.run_agent`를 거치는 것. 그러면 공짜로 따라오는 것:
입력 모양 검사, 실행 기록(`agent_runs`, `agent_steps`), 쓴 지시문 해시, 도구 한도·중복 금지(`ctx.tool`), 출력 검사 어긋나면 다시 돌림, 실패하면 규칙으로 대신(fallback), 사람 확인에서 멈춤(`waits`).

## 현재 상태

- **등록된 에이전트 14개**: `frame`, `group`, `inquiry_digest`, `mail_plan`, `match`, `photo_analyze`, `promo_plan`, `wishes_chat`, `want_photo`, `shop_look`, `shop_read`, `intro_draft`, `inquiry_draft`, `shop_picks`.
- **함수로만 있는 AI 호출 (`tasks.py`)**: `read_files`, `look_photo`, `summary`, `strengths`, `live`, `shops`, `brands`, `copy`, `block_text`, `message`, `design`, `chat`, `brand_ideas`, `catalog`, 그리고 공통 `review`. `api/ai.py`가 `run(req, tasks.xxx, ...)`로 직접 부름 → 위의 "공짜" 기능이 없음.
- 덱에서 가장 내세우는 **파일 읽기·카피·디자인·카탈로그·말로 수정이 전부 여기에 속함.** 에이전트라고 말하려면 이쪽이 먼저 바뀌어야 함.
- `max_tool_calls`는 `inquiry_digest`만 3, 나머지 0. `ctx.tool(`을 부르는 곳은 없음. `chat`은 도구 루프가 있지만 등록 밖(자체 반복문).

## 변경 목록 (우선순위, 효과·규모)

| 순서 | 바꿀 것 | 하는 일 | 규모 |
| --- | --- | --- | --- |
| 1 | `read_files`를 에이전트로 | `@register("read_files", ...)`, `check`·`fallback`(규칙 값만) 작성, 도구 `parse_file`·`find_quote`·`check_value`를 `ctx.tool`로. 라우트를 `ai.agent(req, "read_files", ...)`로 | 중 (업로드 파일 입력 모양만 정하면 됨) |
| 2 | `chat`(말로 수정)을 에이전트로 | 지금 자체 반복문을 `ctx.tool`로 교체(한도 5번·중복 금지가 틀에 이미 있음). 도구 `check_page` 추가(= `rules.bad_page` + `bad_line`) | 중 |
| 3 | `copy`, `design`, `catalog`를 에이전트로 | 각각 `@register`, 출력 검사 = 지금의 `rules.check_rules`/`bad_page`, `fallback` = 틀 기본값. 도구 `get_rules`, `render_page`, `check_page` | 중~대 (`design`은 응답이 크고 스트리밍 `answer`를 씀) |
| 4 | `review`를 에이전트로 + 메일에 붙이기 | 공통 검수를 `@register("review")`로, `mail_plan` 결과에 검수 한 번 추가(지금 **메일 초안은 검수 AI를 안 거침**: `mail_plan.py`에 `review` 호출 없음) | 소 |
| 5 | `brands`, `shops` 정리 | `shops`(옛 매칭)는 `match`로 합치고 `brands`는 `shop_picks`와 합치거나 등록 | 중 |
| 6 | 매칭에 읽기 도구 | `match`에 `get_history`·`get_limits`를 `ctx.tool`로 (지금은 코드가 입력에 미리 넣어 줌). `max_tool_calls`를 0 → 3 | 소~중 |
| 7 | 나머지 정리 함수 | `summary`, `strengths`, `live`, `brand_ideas`, `message`, `look_photo`, `block_text` 등록 | 소 (각각 단순) |
| 8 | 상수 | `registry.RETRIES = 1` → 2 (그림의 "검수 재시도 최대 2번"과 맞추거나 그림을 1번으로 고침) | 아주 소 |

가장 적은 일로 발표 문장을 지킬 수 있는 조합: **1 + 2 + 4**. 이러면 덱에서 "AI가 도구를 호출해 읽고, 확인하고, 고친다"를 읽기·수정·메일 세 곳에서 말할 수 있음.

## 변환 방법 (한 개 기준, 예: `copy`)

1. `tasks.copy` 본문을 `agent/copy.py`로 옮기고 입력 모델(`In`)을 pydantic으로 만든다 (`facts`, `shop`, `now`, `note`, `brief`, `frame`).
2. `@register("copy", In, graph="g1", role="maker", max_tool_calls=3, fallback=by_rule, check=check, prompt="copy")`.
3. `check`는 지금 `copy` 안의 `rules.bad_line` 검사를 `rules.Problem` 목록으로 돌려주게 옮긴다 (`frame.py`·`mail_plan.py`의 `check`가 같은 모양).
4. 검수는 `review`를 그대로 부르거나 4번 에이전트로 뺀다.
5. 라우트: `return answer(req, accept, tasks.copy, ...)` → `agent(req, "copy", q)` (`api/ai.py`의 `agent` 헬퍼). 단 `copy`·`design`·`chat`은 `answer`(스트리밍/진행 표시)를 쓰므로 `run_agent`가 그 방식을 지원하는지 먼저 확인 `[확인 필요]`.
6. 시험: `tests/test_t3_design.py` 등 기존 시험과 하네스를 같은 이름으로 유지(README: 시험 이름은 바꾸지 말고 새 이름으로 더함).

## 도면에서 아직 비어 있는 것 `[확인 필요]`

- "소재 카드 vN(JSON)" 같은 버전 있는 카드는 코드에서 못 찾음. 가장 가까운 것은 제품 값 + `promo_briefs`/`promo_docs`(그룹 스냅샷). 도면에서는 "제품 값"으로 표기.
- `remove_bg`, 핏 그래프(mm/in), 착용 사진 합성(`wear_photo`는 있음)은 서버 코드에 없음: 구현할지 덱에서 뺄지 결정.
- `make_qr`은 서버가 아니라 웹(`screens.js`)에 있음.
