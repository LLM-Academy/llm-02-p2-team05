# 상세페이지 에이전트 2단계 (F2: A5 홍보 기획, A6 카피·A7 디자인 개정)

- 날짜: 2026-12-16
- 담당: 서버 창 (PR 320)
- 브랜치 / PR: `feat/서버-page-agents` (1단계 PR 315와 같은 브랜치) / PR 320 (브랜치는 `feat/서버-page-plan`, 1단계 PR 315 병합 뒤 새로 땀)

## 요청과 방향 바꿈
- F2 2단계: A5 홍보 기획, A6 카피, A7 디자인 HTML. 처음 지시는 "`/ai/copy`·`/ai/design`은 바꾸지 말고 새 길로". 사용자가 **"구현된 것들을 할 때 수정하면서 하면 된다"**고 해서, 새 병렬 길을 만들지 않고 기존 `copy`를 고쳐 가는 방식으로 바꿈. 다만 응답 모양은 그대로 두고 입력 칸만 더함 (화면·기존 시험이 깨지지 않게).

## 결정
- A5 `promo_plan`은 새 에이전트(원래 없음). v7은 "도구" 방식이지만 입력이 화면에 이미 있어 판단 방식으로 만듦 (모은 입력을 코드가 넘김).
- A6은 새 에이전트를 만들지 않고 `tasks.copy`에 `brief`·`frame`을 선택 입력으로 더함. 값이 없으면 입력도 지시문도 예전과 같음. 지시문(`copy.md`)에는 8·9번 규칙만 덧붙임 — 바꾸기 전 글은 1~7번 그대로. 변경 전후 응답 예시는 실제 AI를 불러야 해서 만들지 않음 `[미확인]`.
- 기획안은 판(version)으로 `promo_briefs`에 쌓고 10개만 남김. 읽기는 본인 줄만, 쓰기는 `save_promo_brief` 함수로만.
- 글을 만들 때마다(유형별로 여러 번) 기획안도 새로 받음: 요청이 1번씩 늘어남 `[확인 필요: 한도]`.
- A7도 새 에이전트 없이 `tasks.design`을 고침: `brief`·`frame`·`analysis`를 선택으로 받고, **기획안이 있을 때만** 바깥 section마다 `data-block`을 코드가 붙임 (AI가 이미 바르게 적은 이름은 두고, 없거나 겹치거나 틀린 곳만 기획안 순서로 채움, 모자라면 `extra`). 기획안이 없으면 기존 응답·시험이 그대로. 지시문 `design.md`에는 "기획안이 있을 때" 절만 덧붙임 (바꾸기 전 글은 그대로, 전후 응답 예시는 AI 호출이 필요해 못 붙임 `[미확인]`).
- `check_rules`에 `blocks` 검사를 더함 (v7 6-3 (a): 구역 표기 누락 검사).
- 웹 `free.js`가 조립한 구역에 `data-block`을 남김. 편집기 구역 모드 화면(구역별 글 고치기·이미지 바꾸기·순서 바꾸기)은 이번에 안 만듦 — `freeView()` 쪽 편집기 구조가 커서 따로 해야 함 `[결정 필요]`.
- 아직 안 한 것: 편집기 구역 모드, A8(이미지·자산 이력), X2.

## 바꾼 파일 (이 단계)
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/agent/promo_plan.py`, `prompts/promo_plan.md` | A5 |
| 수정 | `apps/server/src/agent/tasks.py`, `prompts/copy.md`, `prompts/design.md` | copy·design이 brief·frame(·analysis)을 선택으로 받음, `mark_blocks` |
| 수정 | `apps/server/src/agent/rules.py` | `top_sections`, `bad_blocks`, `check_rules(blocks=)` |
| 수정 | `apps/server/src/api/ai.py` | `/ai/promo_plan`, copy 입력 칸 |
| 추가 | `apps/server/sql/promo_briefs_v1.sql`, `ai_calls_v7.sql` | 표·저장 함수, 기록 허용 목록 |
| 수정 | `apps/web/js/ai.js`, `mall_link.js`, `free.js` | `aiPlan`, design에 넘기기, 승인 뒤 저장, `data-block` 유지 |
| 수정 | `apps/server/tests/*` | 새 시험 9개, `copy`를 가짜로 바꾼 시험 3곳이 더 받는 칸을 허용하게 |

## 검증
| 확인 | 결과 |
| --- | --- |
| 전체 pytest (232 → 247개) | 통과 |
| SQL 문법(`pglast`) | 통과 (실행 검증 아님) |
| 웹 JS 문법 | 통과 |
| 실제 Gemini로 기획안·카피 | **미확인** |
| SQL 운영 적용 | `promo_briefs_v1.sql` → `ai_calls_v7.sql` 순서로 실행 (2026-12-16, 사용자 승인) | 통과 |
| 적용 결과 조회 | 표 RLS 켜짐, 정책 1개(본인 읽기), 웹 쓰기 권한 0, 익명 권한 0, 저장 함수는 로그인 사용자만, 허용 목록에 새 길 포함 | 통과 |
| 로그인 계정으로 저장 함수 실행 | 실제 로그인 필요 | **미확인** |
| (이전 줄) SQL 운영 적용 |
| 브라우저에서 글 만들기 → 기획안 → 승인 뒤 저장 | **미확인** |
