# 입력 정리 흐름 그림(agent_intake_v1.svg)을 archive로 옮김

- 날짜: 2026-12-09
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `rename/archive-agent-intake` / #100

## 요청

- `docs/spec/images/agent_intake_v1.svg`를 archive로 옮겨 달라.

## 결정

- 에이전트 구조 설계가 바뀌면서(#99) 입력 정리 흐름이 제품 에이전트(점검 + 대화형)로 대체되었고, 설계 문서는 이 그림을 더 쓰지 않는다. 지우지 않고 `archive/`로 옮긴다.
- 새 위치는 archive 규칙(원래 경로를 `_`로 이음)에 따라 `archive/docs_spec_images/`.
- 대체 문서 위치는 `archive/README.md` 보관 목록에만 적었다. archive 규칙은 옮긴 문서 맨 위에 대체 위치를 적으라고 하지만, 이동 PR에 내용 수정을 섞지 않는다는 규칙을 따라 SVG 안은 고치지 않았다.
- 병합 순서: `dev`의 설계 문서가 아직 이 그림을 쓰고 있어서, #99가 먼저 병합되어야 링크가 깨지지 않는다.

## 바꾼 파일

| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동 | `docs/spec/images/agent_intake_v1.svg` → `archive/docs_spec_images/agent_intake_v1.svg` | `git mv` |
| 수정 | `archive/README.md` | 보관 목록에 한 줄 |
| 추가 | `logs/conversations/20261209_archive_agent_intake.md` | 이 기록 |

## 검증

| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 다른 문서가 옛 경로를 인용하는지 | `origin/dev`와 #99 브랜치에서 `agent_intake_v1` 검색 | `dev`의 설계 문서 1곳(#99에서 지워짐), 그 밖에 없음 |
| 이동이 이름 변경으로 기록되는지 | `git status`에서 `R` 표시 확인 | 통과 |
| 다른 브랜치가 같은 파일을 바꾸는지 | 원격 브랜치의 변경 파일 검색 | 없음 |

## 남은 일

- #99를 먼저 병합한 뒤 이 PR을 병합한다.

## 출처

- `archive/README.md` 규칙, `CLAUDE.md` "폐기·보류" · "이동·이름 변경"
