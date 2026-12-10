# 이전 VOC 파일을 backup 폴더로 이동

- 날짜: 2026-12-10
- 담당: jjining
- 도구: Claude Code (로컬)
- 브랜치 / PR: `rename/docs-voc-backup`

## 요청
- `docs/research/voc/`의 이전 파일은 backup 폴더에 두고 결과만 앞에 두기

## 결정
- 조사 파일 30개를 모두 `docs/research/voc/backup/`으로 옮김. 폴더 깊이가 3단계지만 사용자가 정함
- `archive/`는 폐기·보류한 문서를 두는 곳이라 쓰지 않음. 옮긴 파일은 결과의 근거로 계속 씀
- `logs/`의 옛 경로는 지난 기록이라 고치지 않음

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동 | `docs/research/voc/` → `docs/research/voc/backup/` | 30개 |
| 수정 | `docs/`, `archive/`의 문서 | 옮긴 파일을 가리키는 링크 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| VOC 파일 링크가 끊기지 않음 | Python으로 상대 링크 검사 | 통과. 이동 전부터 끊긴 2개 제외 (`archive/docs_research/20261208_daegu_eyewear_valuechain_v0.md`) |
| 팀 사이트 화면 | 로컬에 markdown 패키지가 없어 만들어 보지 못함 | 미확인 |

## 남은 일
- `backup` 파일은 팀 사이트에 배포되지 않음. 사이트에서 이 파일로 가는 링크가 있으면 열리지 않을 수 있음 `[확인 필요]`
