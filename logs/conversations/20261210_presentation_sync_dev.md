# 발표 자료를 dev에도 올리기

- 날짜: 2026-12-10
- 담당: jjining
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/presentation-sync-dev` / PR 번호는 병합 뒤 개발 로그 참고

## 요청
- "지금 presentation 브랜치의 presentation 내용을 지금 dev에 다 올라가도록 해 줘"

## 결정
- `presentation` 브랜치(`d7e92d0`)의 `presentation/` 폴더 파일을 그대로 복사했다. 브랜치를 통째로 병합하지 않았다. 요청 범위(`presentation/` 폴더) 밖의 변경까지 섞이기 때문이다.
- `presentation/README.md`는 `dev` 본문을 유지하고 발표 목록 두 줄만 옮겼다. `presentation` 브랜치의 README 본문은 `dev`보다 옛 내용이다.
- 규칙("발표 자료는 `presentation` 브랜치에만", "`dev`에는 README만")과 어긋나지만, 규칙 문서는 팀이 정할 일이라 고치지 않았다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `presentation/20261208/` (1개) | 12/8 발표 PDF |
| 추가 | `presentation/20261210/` (13개) | 멘토링 발표 v7, 이미지 11개, `backup/`의 v6 |
| 수정 | `presentation/README.md` | 발표 목록 두 줄 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 추가한 14개 파일이 `presentation` 브랜치와 같음 | `git diff --cached --stat origin/presentation -- presentation` (README만 다름) | 통과 |
| 사이트가 만들어짐 | `build_site.py` 로컬 실행 | 통과 |
| 사진 위치 정보 없음 | 이미지와 html 안 이미지의 EXIF GPS 검사 | 통과 |
| 병합 뒤 Pages 화면 | 병합 전이라 확인하지 못함 | 미확인 |

## 남은 일
- `결정 필요`: 앞으로 발표 자료를 `dev`에도 둘지. 둔다면 `CLAUDE.md`, `docs/git-convention.md`, `presentation/README.md`의 규칙을 고친다.
- `presentation` 브랜치에만 있는 대화 기록 3개는 이번 범위에 넣지 않았다.
