# 서버 에이전트 기록 맞추기와 한도 확인 (A1 정리)

- 날짜: 2026-12-16
- 담당: 서버 정리 창 (총괄 창이 시작)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `refactor/서버-agent-cleanup` / PR 번호는 PR 설명 참고

## 요청
- ① 서버 쪽 에이전트 기록(agent_runs, agent_steps)을 맞춘다. 총괄 루프와 관리자 읽기 화면은 apps/admin 창 몫.
- ② kind 칸, 옛 /ai/shops, 틀 선택 코드를 지운다. 단, 지울 목록을 먼저 보여 주고 확인받은 뒤에.
- ③ ai_limits의 test·live 모드가 모든 에이전트에 적용되는지 확인한다.

## 결정
- ③ 확인 결과: 모든 AI 주소가 `supabase.login` → `use_ai()`를 거치고 `use_ai()`는 `ai_limit_mode`·`ai_limits`를 읽음(시험 계정은 항상 test). 다만 AI를 안 쓰는 그룹 주소(적용·버리기·목록 등 13곳)도 같은 길을 거쳐 하루 횟수를 깎고 있었음 → `login_free`(로그인만 확인)로 분리.
- ① 사람 확인 지점이 기록에 없었음(`human` 단계·`waiting_owner` 한 번도 안 씀, `suggested_by` 항상 비어 있음) → `run_agent(waits=)`, `registry.record_human`, `sql/agent_base_v2.sql`(`agent_human_add`), `suggested_by` 기본값 `user`.
  - `waits`는 서버를 거치는 사람 확인(그룹 적용·버리기, 메일 승인)에만 붙임. 안경원 화면이 DB에 직접 저장하는 확인(B1~B4 등)은 서버를 안 거쳐 멈춤 상태로 두면 닫을 길이 없어 붙이지 않음.
- ② 지우기는 하지 않음: 옛 /ai/shops(웹 match.js·aiShops), kind(웹 S.kind 18개 파일, /ai/kind), 틀 선택(/ai/design이 아직 사용)을 모두 apps/web이 부르고 있어 서버만 지우면 브랜드 웹이 깨짐. 지울 목록을 총괄 창에 보내고 확인을 기다림. 고르지 않은 대안: 웹과 상관없이 서버 코드만 먼저 삭제.
- 고르지 않음: `ai_calls_v13`의 `per_user constant 100`(로그 줄 수 상한)을 ai_limits에서 읽게 고치는 것 → 다른 창이 허용 목록을 같이 고치는 파일이라 덮어쓰기 위험. 후속으로 적음.

## 추가 결정 (사용자 지시)
- 사용자가 "웹은 건드리지 말고 서버만, 웹에서 바꿀 것은 정리"라고 해서 `/ai/kind`(라우트·`tasks.kind`·`KINDS`·`prompts/kind.md`·시험)를 서버에서 지움. 웹 변경 목록은 `docs/agent/20261216_web_changes_for_cleanup_v1.md`.
- `/ai/shops`는 T1 하네스 케이스(시험 이름은 못 바꿈)와 `tasks.shops` 시험이 얽혀 있고, 틀 선택은 `/ai/design`의 지시문(`design.md`)이 틀(`ref`)을 전제로 쓰여 있어 A7 없이 지우면 디자인이 깨짐 → 웹 전환 뒤로 미룸.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/supabase.py` | `login_free`, `agent_human` |
| 수정 | `apps/server/src/agent/registry.py` | `run_agent(waits=)`, `suggested_by` 기본 user, `record_human` |
| 수정 | `apps/server/src/agent/group.py`, `promo.py` | 그룹·메일 실행이 사람 확인에서 멈춤(`waits`) |
| 수정 | `apps/server/src/api/brand_group.py`, `src/main.py` | AI 안 쓰는 주소를 `free` 라우터로, 사람 확인 기록 |
| 추가 | `apps/server/sql/agent_base_v2.sql` | `agent_human_add` (적용은 총괄 창) |
| 추가 | `apps/server/tests/test_agent_records.py` | 한도·기록 시험 16개 |
| 수정 | `apps/server/README.md` | 위 내용 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 전체 시험 | `python -m pytest -q` (apps/server, 가짜 Supabase·LLM) | 495개 통과 (`/ai/kind` 시험 2개 삭제) |
| 모든 /ai 주소의 한도 경로 | 주소마다 빈 몸으로 불러 use_ai 호출 여부 확인 | 통과 |
| SQL(`agent_base_v2.sql`) 실제 실행 | - | 미확인 (총괄 창이 적용) |
| 지우기 | - | 미실행 (확인 대기) |

## 남은 일
- 지울 목록 확인 → 웹 창 작업 뒤 서버 코드 삭제.
- `image_per_user_day`는 어디서도 세지 않음(/ai/wear 등). 이미지 단계 창에서 붙임.
- `ai_calls_v13`의 `per_user constant 100`: live 브랜드 한도(200)보다 작아 100번째 요청 뒤 실행·호출 기록이 막힐 수 있음. 다음 ai_calls 개정(v14)에서 한도 표를 읽게.
- `agent_runs` 하루 300줄 상한: 그룹 다시 묶기(제품×안경원 묶음)가 많으면 먼저 닿음.
