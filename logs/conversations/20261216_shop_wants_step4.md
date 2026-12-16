# 안경원 AI 문의 초안 ④ B5 inquiry_draft

- 날짜: 2026-12-16
- 담당: 안경원 에이전트 창 (총괄 창이 연 자식 창)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/안경원-shop-agents-4` (3단계 PR 위에 쌓음) / 번호는 PR 설명 참고

## 요청
- 4단계: B5 문의 초안. F1의 `sendAsk`(이미 `mall.js`에 있음)가 들어온 뒤라 초안만 만들고 안경원이 고쳐 보냄. X1이 제품·색이 실제 목록에 있는지 확인.

## 결정
- 지시문은 설계 5-1을 따르되 글 길이를 **240자**로 줄임: `sendAsk`가 앞에 "[샘플] 제품 · 색" 줄을 붙여 전체를 300자로 자르기 때문(300자 초안은 끝이 잘림).
- X1(코드 검사): 길이, 고른 제품·색이 target에 있는지, 과장 표현, 연락처·`@`, 입력에 없는 숫자. 어긋나면 레지스트리가 문제를 알려 한 번만 다시 묻고, 또 어긋나면 빈 초안(`source=fallback`). 화면은 "직접 적어 주세요"라고 안내.
- 화면: `#ask`의 글 칸 아래 [AI 초안 만들기]. 글 칸이 비어 있지 않으면 바꾸기 전에 물음. 같은 안경의 색을 골랐으면 색 칸도 채움. 보내기는 건드리지 않음. `mall.js`는 한 줄만 고침.
- target은 지금 안경 + 같은 브랜드의 다른 안경 4개까지. AI가 다른 안경도 적었으면 화면이 확인하라고 알림.
- `tests/test_calls.py`의 "가장 새 ai_calls 파일" 찾기가 글자 순서(`v9 > v10`)라 숫자 순서로 고침(`ai_calls_v10.sql`이 생겨서).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/agent/shop_inquiry.py`, `prompts/inquiry_draft.md`, `api/shop_ai.py`(라우트 1개) | B5 |
| 추가 | `apps/server/sql/ai_calls_v10.sql` | 호출 기록 허용 이름 |
| 추가·수정 | `apps/server/tests/test_shop_inquiry.py`, `test_calls.py` | 서버 시험 5개, 새 파일 고르기 숫자 순서 |
| 추가 | `apps/optical/js/inquiry_ai.js`, `tests/local/test_inquiry_ai.py` | 화면, 시험 3개 |
| 수정 | `apps/optical/js/mall.js`(한 줄), `index.html`, READMEs | |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 | `cd apps/server; python -m pytest tests` (가짜 LLM) | 336개 통과 |
| 화면 | `python -m pytest apps/optical/tests/local` (가짜 서버 답) | 24개 통과 |
| SQL 문법 | `pglast` | 통과 |
| 실제 AI 초안 품질, T6-03 실제 환경 | 운영 적용 전 | 미확인 |

## 남은 일
- 총괄 창이 SQL 적용 후 실제 AI·DB로 하네스/E2E. 문의 요약·답장 초안(D1·D2)은 브랜드 쪽 몫.
