# 카탈로그·상세페이지에서 빠진 CSS 되살리기

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/web-catalog-css` / (PR 번호는 병합 뒤 개발 로그 참고)

## 요청
- `7496182`(#280)에서 넣은 카탈로그·상세페이지 CSS가 병합 `c84c49d`(#299) 때 빠짐. 지금 `apps/web/js`가 쓰는 규칙만 되살릴 것.
- #299에서 일부러 바꾼 메뉴 규칙은 되돌리지 않을 것.
- 폭 1500과 390에서 확인하고 e2e T3·T4를 통과시킬 것.

## 결정
- 규칙을 `menu.css`의 원래 자리(왼쪽 메뉴 라벨 규칙 앞)에 되살림.
- `.cat-two` 좌우 배치도 이 PR에 넣음. 처음에는 `feat/web-page-by-group`에 맡기려 했으나 그쪽이 아직 커밋 전이고, `.cat-two` 없이 나머지만 넣으면 메일 미리보기가 154px에서 630px로 커져 [AI 생성하기]를 덮고 T4 시험 하나가 실패함 (폭 1440, 4번 중 4번).
- 되살리지 않음: 지금 코드가 안 쓰는 `.cat-why`, `.idea-tag`, `.idea-more`, `.idea-rec`. 새 규칙이 이미 있는 `.idea-bar`(`inputs.css`), `.cat-hint`(`menu.css`). #299에서 바꾼 `.side`, `.mg-*`.
- 폭 1500에서 펼친 왼쪽 메뉴가 본문 왼쪽을 덮는 것은 `studio.css`에 일부러 넣은 동작이라 고치지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/css/menu.css` | 빠진 규칙 69줄 되살림 |
| 추가 | `logs/conversations/20261216_web_catalog_css_restore.md` | 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 폭 1500 (왼쪽 메뉴 접음) | 로컬 서버, Chromium. `?screen=cata`, `?screen=page`에서 단추·입력 칸의 가운데를 가리는 것이 있는지 잼 | 통과 |
| 폭 1500 (왼쪽 메뉴 펼침, 처음 기본값) | 같은 방법 | 실패: 메뉴가 왼쪽 264px을 덮어 체크박스와 단추 일부가 가려짐 (전부터 있던 동작) |
| 폭 390 | 같은 방법 | 통과 |
| e2e T3·T4 | `apps/web/tests/e2e/run_e2e.py --only T3,T4`를 로컬 서버로 3번 | 통과 (`page_reopen_same`은 미구현이라 돌리지 않음) |
| 실제 AI 서버로 생성 | - | 미확인 |

## 남은 일
- `feat/web-page-by-group`에 같은 `.cat-two` 규칙이 있음. 먼저 병합되는 쪽에만 남기고 나머지에서 뺄 것.
- `결정 필요`: PC에서 왼쪽 메뉴를 처음부터 접어 둘지.

## 출처
- 커밋 `7496182`, 병합 커밋 `c84c49d`
- `apps/web/css/menu.css`, `apps/web/css/studio.css`, `apps/web/js/catalog.js`, `apps/web/js/kinds.js`, `apps/web/js/brand_ideas.js`
