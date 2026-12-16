# 에이전트 기반 F0 (서버 틀, 안경원 읽기 제한, 기록·한도 표)

- 날짜: 2026-12-16
- 담당: 서버 창 (총괄 창이 연 자식 창)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/서버-agent-base` / 이 파일과 같은 PR

## 요청
- 에이전트 설계 v7 10절 0단계: ① 안경원 회원 확인과 `shops` 읽기 제한 ② `agent_steps`·`agent_runs`·`prompt_versions`·`ai_limits` 표 ③ 서버의 에이전트 등록 틀, X3 `rules.mask`, X1 `check_rules` 뼈대 ④ 지금 `/ai/*`는 그대로, 기존 pytest 통과.
- 처음엔 SQL을 파일만 쓰고 적용하지 않기로 했으나, 이후 사용자가 "SQL 실행은 그냥 진행해"라고 해서 운영 Supabase에 적용함 (아래 검증). 테스트는 가짜 LLM·가짜 Supabase.

## 결정
- **`shops` 읽기: 본인 + 브랜드 회원(`maker`)만.** 요청 글에는 "안경원 회원만 읽게"로 적혀 있으나, 브랜드 웹 안경원 목록(`apps/web/js/market.js`의 `shops` 읽기)이 브랜드가 읽어야 동작하고 데이터 확정표 2-3 "읽기 범위"가 "브랜드(maker 역할)와 본인만"이라 이쪽을 따름 [확인 필요: 사용자 의도와 같은지].
- **`shops` 쓰기: 안경원 회원(`shop`)의 본인 줄만.** 회원 확인은 `members` 줄이 있는지만 봄 (`joined_at`이 빈 예시·옛 계정도 통과). 약관까지 마친 회원만 허용하는 줄은 주석으로 둠 `[결정 필요]`.
- **`use_ai()`가 `ai_limits`의 지금 모드를 읽게 바꿈** (v7 8-1). 인자 없이 부르는 기존 호출(`rpc/use_ai`, 빈 몸)과 반환값('ok','user','all')은 그대로. 역할은 내 `members`에 브랜드 줄이 있으면 maker, 아니면 shop. 시험 계정(`@eyeon.test`)은 항상 test 값. `ai_runs`·`ai_calls`의 `per_user constant 100`은 이번에 건드리지 않음 (줄 수 상한으로만 쓰여 더 느슨할 뿐).
- 한도 숫자: live는 v7 8-1 시작값 (브랜드 200, 안경원 30, 이미지 20, 전체 3000). test는 사용자 요청("무료 한도 기준으로")에 따라 예전 값 하루 100번·전체 500번, 이미지 5로 둠. 실제로 막는 것은 Gemini 무료 한도 `[확인 필요: 무료 한도 값]`. 전체 한도는 두 역할 줄에 같은 값.
- **역할 값 검증**: 보안 검토에서 `use_ai(p_role)`이 호출자가 보낸 역할을 그대로 믿는 문제가 나와, 값을 줄 때는 내 `members`에 그 역할 줄이 있어야 하고 아니면 `role mismatch`(42501)로 거부하도록 고침. 값을 안 주면 전과 같음.
- `agent_steps`는 덧붙이기만(트리거), 입력·출력은 300자 요약 칸만 있음. 서버는 값이 아니라 크기·모양(`<12자>`, `[3개]`)만 요약으로 남김. 웹에는 정책을 두지 않아 읽기·쓰기 불가, 쓰기는 `agent_run_start`·`agent_step_add`·`agent_run_end`·`prompt_version_add` 함수로만.
- 등록 틀은 새 파일 `src/agent/registry.py`. 기존 `tasks.py`·`/ai/*` 경로는 건드리지 않음. 검사에 걸리면 한 번만 다시, AI 실패·도구 한도·오류는 바로 규칙 대체.
- `rules.mask`는 이미 dev에 있어 그대로 두고, 사전·목록 안까지 가리는 `mask_all`만 더함.
- 고르지 않은 것: `/ai/*`를 새 틀로 옮기기 (F7 정리 단계), `agent_runs`와 `ai_runs`를 합치기 (관리자 앱이 `ai_runs`를 읽고 있어 나눠 둠).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/shops_guard_v1.sql` | `has_role()`, `shops` 읽기·쓰기 정책 |
| 추가 | `apps/server/sql/agent_base_v1.sql` | 표 5개, 기록·지시문 쓰기 함수, `use_ai(p_role)` |
| 추가 | `apps/server/src/agent/registry.py` | 등록 틀, `run_agent`, 도구 한도, 요약 |
| 수정 | `apps/server/src/agent/rules.py` | `mask_all`, `Problem`, `check_rules` |
| 수정 | `apps/server/src/supabase.py` | 에이전트 기록 함수 4개 (실패해도 일은 막지 않음) |
| 추가 | `apps/server/tests/test_agent_base.py` | 37개 시험 |
| 수정 | `apps/server/README.md` | 에이전트 기반 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 기존 pytest 그대로 통과 | `pytest` (작업 전 176개) | 통과 |
| 새 시험 포함 전체 | `pytest` | 213개 통과 |
| SQL 문법 | `pglast`(Postgres 파서)로 두 파일 해석 | 통과 (함수 본문은 문자열이라 실행 검증은 아님) |
| 운영 DB 적용 | `shops_guard_v1.sql` → `agent_base_v1.sql` 순서로 실행 (2026-12-16, 사용자 승인) | 통과 |
| 적용 결과 조회 | `shops` 정책 3개, 새 표 5개 모두 RLS 켜짐, 함수 6개, `ai_limits` 4줄, 모드 `test` | 통과 |
| 한도 조정 | test 줄을 100/500으로 갱신 후 조회 | 통과 |
| 안경원·브랜드 계정으로 `shops` 읽기 | - | **미확인** (SQL Editor는 RLS를 거치지 않음. 웹에서 안경원 목록·"내 매장 저장" 확인 필요) |
| `role mismatch` 거부 동작 | - | **미확인** (실제 로그인으로 호출해 봐야 함) |

## 남은 일
- (완료) SQL 운영 적용. 기록용 순서: `shops_guard_v1.sql` → `agent_base_v1.sql` → test 한도 100/500 갱신(파일 시드에 이미 반영).
- 개발 중 AI가 막히면 `ai_limit_mode`를 live로 바꾸거나 `ai_limits` 값을 고침.
- 관리자 앱이 `config.py`의 `PER_USER`·`PER_ALL`을 따로 들고 있음 → 창1(관리자 웹)이 `ai_limits`를 읽게 바꿀 것 (이 창은 `apps/admin`을 건드리지 않음).
- 관리자 앱의 `members`·`agent_runs`·`agent_steps` 둘러보기 허용 목록 추가는 창1 몫.
- 검사는 뼈대: 에이전트별 검사는 각 에이전트 PR에서.
- `shops` 읽기를 "브랜드 회원만"이 아니라 안경원까지 넓힐지는 `[확인 필요]`.
