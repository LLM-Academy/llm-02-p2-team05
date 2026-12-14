# 디자인 AI가 상세페이지·카탈로그 틀을 불러와 쓰게 하기

- 날짜: 2026-12-14
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/server-design-prompt-templates` / [확인 필요]

## 요청
- 올라가 있는 카탈로그 틀과 상세페이지 시안을 바탕으로, AI가 상세페이지 HTML을 만들 때 읽는 지시문을 고치자.
- 지시문을 더 구체적으로 쓰고, 틀에 있는 것을 AI가 불러와서 볼 수 있게 하자.
- 실제 AI로 돌려서 틀을 따르는지 확인하자.

## 결정
- 틀 8종: 상세페이지 시안 3종(`apps/web/templates/mockups/`)을 A~C, 카탈로그 틀 5종(`apps/web/templates/catalog/`)을 D~H로 둔다.
- 틀 파일은 서버 안(`apps/server/src/agent/designs/`)에 둔다. 서버는 `apps/server`만 배포되어 `apps/web`의 파일을 읽을 수 없기 때문이다.
- 틀 파일은 원본을 그대로 복사하지 않고, 디자인 AI 규칙(쓸 수 있는 태그·글꼴, `cqw`, `@container`, `data-slot`·`data-photo` 빈자리)대로 다시 쓴다. AI가 그대로 따라 써도 화면에서 지워지는 곳이 없게 하려는 것이다. 카탈로그는 가로 펼침면이라 세로 상세페이지 구조로 옮겼다.
- 틀 고르기는 코드가 한다: 요청에 틀 이름이나 느낌이 있으면 그 틀("틀 F", "고급스럽게" → F), 일부만 고치는 요청이면 지금 틀, 아니면 작은 모델(`prompts/design_pick.md`)이 사진·판매처를 보고 지금과 다른 틀을 고른다. 고른 틀의 CSS·HTML을 `ref`로 디자인 AI에게 함께 보낸다.
- 지금 틀은 결과 첫 section의 class `tpl-<틀>`로 남긴다. 화면 코드(`apps/web/js/`)를 고치지 않아도 다음 요청 때 `now.html`에서 읽을 수 있다.
- 번호 장식(01, 02)은 CSS `counter()`로 만들게 했다. 따옴표 안 글은 화면에서 지워지지만 counter는 남는다.
- 고르지 않은 것:
  - 틀 8종을 모두 한 번에 보내기: 입력이 너무 길어진다 (틀 하나가 CSS·HTML 합쳐 약 5~7천 자).
  - 디자인 AI가 틀을 직접 고르게 하기: 고르는 것과 쓰는 것을 한 번에 하면 틀을 섞을 수 있고, 틀 코드를 미리 보여 줄 수 없다.
  - `apps/web/templates/`의 원본 파일을 그대로 보내기: 원본은 style 속성, px 크기, 쓸 수 없는 글꼴(Arial Black, Impact, 바탕체, Consolas)을 써서 AI가 따라 쓰면 지워진다.
  - 화면 코드에 틀 값을 따로 저장하기: 이번에는 서버만 고친다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/agent/designs/` (8개) | 디자인 틀 8종 (AI 규칙대로 옮긴 CSS·HTML) |
| 추가 | `apps/server/src/agent/prompts/design_pick.md` | 틀 고르기 지시문 |
| 수정 | `apps/server/src/agent/prompts/design.md` | 틀별 기준(색·글꼴·꼭 보여야 할 것·하지 않을 것), 빈자리 맞추기, ref 사용법 |
| 수정 | `apps/server/src/agent/tasks.py` | 틀 고르기·불러오기·표시(`template`, `named_template`, `pick_template`, `mark_template`), 결과에 `tpl` |
| 수정 | `apps/server/tests/test_ai.py` | 틀 파일 규칙 검사, 틀 고르기·표시 테스트 |
| 수정 | `apps/server/README.md`, `apps/web/templates/README.md`, `README.md` | 틀 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 테스트 | `apps/server`에서 `pytest` | 통과 (106개) |
| 틀 8종이 디자인 규칙을 지킴 | 테스트: `bad_page`, 쓸 수 있는 태그·속성, 빈자리 이름, 길이, `@container` | 통과 |
| 틀 8종이 원본 틀처럼 보임 | 예시 글·사진을 넣어 브라우저로 1100px·380px 폭에서 봄 | 통과 |
| 실제 AI가 틀을 고르고 따름 | Gemini로 4가지 요청 (지어낸 제품, 대표 사진 `apps/web/assets/hero_eyewear.jpg`) | 통과: 빈 요청 → B, "좀 더 고급스럽게" → F, "틀 E로" → E, "제품 이름을 더 크게" → B 유지(이름만 7.4cqw → 11cqw). 넷 다 빈자리 이름을 빼거나 지어내지 않고 틀 색을 유지. 28~40초 (2026-12-14, `gemini-3.8-flash`가 늦어 `3.6-flash`로 넘어감) |
| 앱 화면(편집·판매처 화면)에서 결과 보기 | - | 미확인 |

## 남은 일
- 앱 화면에서 직접 "AI로 새로 디자인"을 눌러 확인.
- `apps/web/templates/`의 틀을 고치면 `apps/server/src/agent/designs/`의 같은 틀도 함께 고쳐야 함.
- 카탈로그 화면은 고정 코드라 지금은 색만 틀을 따름. 칸 구조까지 틀대로 하려면 따로 작업 `[결정 필요]`.

## 출처
- `apps/web/templates/mockups/a_gallery.html`, `b_blueprint.html`, `c_atelier.html`
- `apps/web/templates/catalog/*_8p.html`
- `apps/web/js/free.js` (AI HTML을 화면에 넣는 규칙), `apps/web/css/studio.css` (`.fd` 기본 모양)
