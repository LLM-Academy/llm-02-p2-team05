# 안경원 AI 도우미 ② B4·B7·B1·B2·B3

- 날짜: 2026-12-16
- 담당: 안경원 에이전트 창 (총괄 창이 연 자식 창)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/안경원-shop-agents-2` / 번호는 PR 설명 참고

## 요청
- 2단계: B4 이야기로 찾는 안경(되묻기 2번까지), B7 사진으로 찾는 안경, B1 매장 사진 읽기, B2 자료·폼 읽기, B3 소개글 초안. AI 초안은 안경원이 [맞아요]를 눌러야 적용.
- SQL은 파일만, 적용은 총괄 창. 목소리 입력 없음, 참고 사진 공개 기본 끔, 글은 X3(`rules.mask`) 거친 뒤 AI에.

## 결정
- 서버는 `shop_agents.py`(에이전트 5개, 그래프 g2, 역할 shop), `shop_vocab.py`(보기 목록·값 거르기), `api/shop_ai.py`(로그인 필요 라우트), `prompts/` 5개. 값은 AI 말을 믿지 않고 목록·원문과 맞춰 코드가 거름(숫자는 글에 있어야, 인용문은 원문에 있어야, 사람·브랜드 이름은 뺌).
- 화면은 새 파일 `js/shop_ai.js`에 둠. `auth.js`는 자료 올리기 칸의 막아 둔 단추·글 칸을 살리고 단추 2개를 더한 것만, `wants.js`는 단추 자리 한 줄만 고침(T7 창과 겹침 줄이려고).
- 사진은 화면에서 줄이고 다시 그려 위치 정보를 지운 뒤 보내며 서버에도 저장하지 않음. 그래서 `ref_photo_ids`는 이번에 쓰지 않음.
- B1 확정 결과는 `shop_profiles`(새 SQL)에 저장하고, 적어 보이는 안경(gaps)은 `photo_gap` 초안 카드로. 켜는 것은 안경원이.
- B4 원문은 첫 [맞아요] 때만 `shop_want_talks`에 남김(저장 안 하면 보관 안 함).
- 고르지 않은 대안: B1 결과를 `user_metadata.shop`에 넣기(내 매장 [저장하기]가 `shop`을 새로 만들어 덮어씀) → 별도 표.
- `test_calls.py`는 다른 창 소유지만 새 라우트·프롬프트 이름을 `ai_calls` SQL과 맞추는 시험이라 `shop_ai.py`도 훑게 한 줄만 고침.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/agent/shop_agents.py`, `shop_vocab.py`, `prompts/{wishes_chat,want_photo,shop_look,shop_read,intro_draft}.md` | 에이전트 5개 |
| 추가 | `apps/server/src/api/shop_ai.py`, 수정 `main.py` | 라우트 5개 |
| 추가 | `apps/server/sql/ai_calls_v8.sql`, `shop_profiles_v1.sql` | 호출 기록 허용 이름 추가, 매장 프로필 표 |
| 추가 | `apps/server/tests/test_shop_agents.py` | 22개 |
| 수정 | `apps/server/tests/test_calls.py` | `shop_ai.py`도 훑음 |
| 추가 | `apps/optical/js/shop_ai.js`, `css/wants.css` 덧붙임 | 화면 |
| 수정 | `apps/optical/js/auth.js`, `js/wants.js`, `index.html` | 자리 연결 |
| 추가 | `apps/optical/tests/local/test_shop_ai.py` | 화면 시험 8개 (서버 답은 가짜) |
| 수정 | READMEs | 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 | `cd apps/server; python -m pytest tests` (가짜 LLM) | 316개 통과 |
| 화면 | `python -m pytest apps/optical/tests/local` (가짜 서버 답) | 16개 통과 (1단계 8 + 2단계 8) |
| SQL 문법 | `pglast` | `ai_calls_v8.sql`, `shop_profiles_v1.sql` 통과 |
| 실제 AI 품질, 실제 DB·RLS | 운영에 적용·호출 전 | 미확인 (T8-01/02 하네스는 `ready:false` 그대로) |

## 남은 일
- 총괄 창이 SQL 적용 → 배포 서버로 하네스 T8-01·T8-02 실행.
- 3단계 B6 `shop_picks`, 4단계 B5 문의 초안.
