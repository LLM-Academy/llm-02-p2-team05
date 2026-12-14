# presentation 브랜치의 20261214 발표 자료를 dev에도 반영

- 날짜: 2026-12-14
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/presentation-sync-20261214` / #(PR 번호는 연 뒤 채움)

## 요청
- dev 기준으로 발표 자료(`presentation/`)를 보고 싶다.
- `presentation` 브랜치에 올라간 내용을 `dev`에도 올려 달라.

## 결정
- `presentation` 브랜치를 통째로 병합하지 않고, `dev`에 없는 파일만 가져왔다. `presentation` 브랜치는 `dev`보다 746커밋 뒤에 있어 통째로 병합하면 범위가 불필요하게 커지기 때문. 규칙(`CLAUDE.md` "발표 자료와 배포": 같은 파일을 dev에도 PR로 둠)에도 이 방식이 맞다.
- `presentation/README.md`는 `presentation` 브랜치 것을 그대로 덮어쓰지 않았다. `presentation` 브랜치의 README는 배포 규칙 문단이 `dev`보다 오래된 상태라, `dev`의 본문을 두고 발표 목록에 2026-12-14 행만 추가했다.
- `presentation` 브랜치 PR #205, #225의 대화 기록 2건도 `dev`에 없어서 함께 가져왔다 (#228은 대화 기록이 없음).
- 작업 전 `feat/server-design-prompt-templates`의 미커밋 변경은 `git stash`로 보관했다 (stash 메시지에 브랜치 이름 포함). 삭제하지 않았다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `presentation/20261214/backup/20261214_mid_presentation_v42.html` | 중간발표 HTML 초안 v42 (presentation #228) |
| 추가 | `presentation/20261214/backup/20261214_agent_structure_v1.html`, `_v2.html` | 웹별 에이전트 구조도 (presentation #225) |
| 추가 | `presentation/20261214/backup/20261214_eyeon_structure_simple_v1.html`, `_detail_v1.html` | EyeOn 서비스 구조도 (presentation #205) |
| 추가 | `presentation/20261214/backup/20261214_brand_userflow_v1.html`, `20261214_optical_userflow_v1.html` | 두 웹 유저 플로우 (presentation #205) |
| 추가 | `presentation/20261214/backup/20261214_brand_screen_map_v1.html`, `20261214_optical_screen_map_v1.html`, `20261214_admin_screen_map_v1.html` | 화면 구성도 (presentation #205) |
| 수정 | `presentation/README.md` | 발표 목록에 2026-12-14 행 추가 |
| 추가 | `logs/conversations/20261214_eyeon_structure_diagrams.md`, `20261214_agent_structure_diagrams.md` | presentation 브랜치 PR의 대화 기록 |
| 추가 | `logs/conversations/20261214_presentation_sync_dev.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| `presentation/20261214/`가 두 브랜치에서 같음 | `git diff origin/presentation -- presentation/20261214/` 가 비어 있음 | 통과 |
| 가져온 파일이 `presentation` 브랜치 커밋과 바이트 단위로 같음 | `git checkout origin/presentation -- <경로>`로 가져옴 | 통과 |
| HTML이 브라우저에서 열림 | 실행하지 않음 | 미확인 |

## 남은 일
- `presentation` 브랜치의 `presentation/README.md`는 배포 규칙 문단이 `dev`보다 오래됐다. `presentation` 브랜치로 PR을 열어 `dev`의 README와 맞출지 `결정 필요`.
- 중간발표 최종본이 정해지면 `backup/`에서 `presentation/20261214/` 바로 아래로 `git mv`하고 발표 목록 행을 고친다.

## 출처
- `CLAUDE.md` "발표 자료와 배포"
- `presentation/README.md`
- `git log origin/dev..origin/presentation` (2026-12-14 확인)
