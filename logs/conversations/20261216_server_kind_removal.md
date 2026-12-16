# 서버 `/ai/kind` 삭제 (웹 전환 뒤)

- 날짜: 2026-12-16
- 담당: 서버 정리 창 (총괄 창이 시작)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `refactor/서버-legacy-cleanup` / PR 번호는 PR 설명 참고

## 요청
- 웹 전환(#362) 병합 뒤, 웹·안경원 웹이 부르지 않는 옛 코드를 서버에서 지운다. `/ai/shops`는 매칭 페이지를 다른 팀원이 따로 만드는 중이라 지우지 않는다.

## 결정
- 지움: `/ai/kind` (라우트, `KindIn`, `tasks.kind`, `tasks.KINDS`, `prompts/kind.md`, 시험 2개, README 줄). 지우기 직전 `apps/web`·`apps/optical`에서 `callAI("kind"`·`aiKind`·`/ai/kind` 검색: 호출 0건 (`t3_agent_path.py`의 설명 글만 남음).
- 안 지움 (틀 선택): `/ai/design`이 "지금처럼 기획안(brief)과 data-block 디자인을 만든다"로 확정됐고 그 지시문(`design.md`)이 틀(`ref`)을 전제로 쓰여 있어, 틀 코드를 지우면 디자인 지시문을 새로 써야 함(실제 AI로 품질 확인 필요, 미검증). 웹은 `/ai/design` 결과의 `tpl`을 읽지 않음(카탈로그의 `tpl`은 다른 틀).
- 안 지움 (`/ai/shops`): 다른 팀원이 만드는 매칭 페이지가 부를 수 있음.
- 안 건드림: 관리자 앱의 `/ai/kind` 이름표(과거 기록 표시용, 다른 창 파일), SQL 허용 목록의 `/ai/kind`(옛 기록 줄 때문에 남겨도 무해).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/api/ai.py`, `src/agent/tasks.py`, `tests/test_ai.py`, `README.md` | `/ai/kind` 삭제 |
| 삭제 | `apps/server/src/agent/prompts/kind.md` | |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 시험 | `python -m pytest -q` (가짜 LLM) | 499 통과, 1 실패 |
| 실패 1건 | `test_check_frame::test_items_and_track_match_check_items` | 이 PR과 무관: 최신 `dev`에서도 같은 실패 (웹 `t3_agent_path.py`의 `agent_path_match_page_catalog`가 `check_items_v1.json` T3-04의 `case_names`에 없음) |

## 남은 일
- 위 실패는 웹 전환(#362) 쪽 이름을 `check_items_v1.json`에 더하거나 시험 이름을 맞춰야 함 (다른 창 파일).
- `/ai/shops`, 틀 선택 삭제는 각각 매칭 페이지 완성·디자인 지시문 새로 쓰기 뒤.
