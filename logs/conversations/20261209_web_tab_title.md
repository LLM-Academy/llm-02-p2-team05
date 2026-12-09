# 브라우저 탭 제목을 "EYEON 아이온"으로 바꾸기

- 날짜: 2026-12-09
- 담당: 소형 (결정), Claude
- 도구: Claude Code
- 브랜치 / PR: `fix/web-tab-title` / 생성 후 기입

## 요청
- 첫 화면 탭 제목 "EyeOn 아이온 (화면 시안)"을 "EYEON 아이온"으로 바꾸고 커밋·푸시·PR.

## 결정
- `apps/web/index.html`의 `<title>`만 바꿈. "(화면 시안)"도 뺌.
- `screens.html`("EyeOn 전체 화면")과 `templates/detail_page.html`("Product details")은 "EyeOn 아이온" 제목이 아니라 그대로 둠. 본문 글자도 바꾸지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/index.html` | `<title>` |
| 추가 | `logs/conversations/20261209_web_tab_title.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| apps/web 안에 "EyeOn 아이온" 제목이 더 없음 | `<title>` 검색 | 통과 |

## 남은 일
- 없음
