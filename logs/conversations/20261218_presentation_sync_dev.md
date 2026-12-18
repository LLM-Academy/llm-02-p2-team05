# presentation 브랜치의 발표 자료를 dev에 맞추기

- 날짜: 2026-12-18
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/presentation-sync-dev` / #510, `chore/presentation-only-slides` / #511 (presentation 브랜치로)

## 요청
- "지금 presentation에 올라온 것도 dev에 올리고 presentation은 presentation만 놔두고 싶어"

## 결정
- `presentation` 브랜치의 `presentation/` 폴더를 dev에 그대로 가져옴. dev에만 있던 backup 파일 10개(`20261215/backup/` 기획 근거 자료)는 지우지 않고 둠.
- presentation 브랜치에서 옮긴 파일은 dev에서도 같은 위치로 맞춤.
  - `20261215_planning_infographic_v4.html`: `backup/` → 날짜 폴더 바로 아래 (presentation 쪽이 12/16 수정본으로 더 새것)
  - `20261217_ppt_deck_v34` pptx·pdf: 날짜 폴더 → `backup/` (최종본은 v38)
- presentation 브랜치 PR에서 쓴 대화 기록 12개를 `logs/conversations/`로 가져옴. 이 기록이 dev에 없었음.
- 가져오지 않은 것: presentation 브랜치의 `docs/plan/feedback_triage_v1.md`. dev에서는 이미 `docs/plan/feedback/backup/`으로 옮겨 놓았으므로 가져오지 않음.
- backup 문서 본문에 남은 옛 경로(`backup/20261215_planning_infographic_v4.html`)는 이번 PR에서 고치지 않음. 맞추기 PR에 내용 수정을 섞지 않기 위해서임.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `presentation/20261218/20261217_ppt_deck_v38.pptx`, `.pdf` | 최종본 |
| 추가 | `presentation/20261218/backup/20261217_ppt_deck_v35~v37` | 이전 판 |
| 이동 | `presentation/20261218/20261217_ppt_deck_v34.*` → `backup/` | |
| 이동 | `presentation/20261215/backup/..._infographic_v4.html` → `presentation/20261215/` | presentation 쪽 수정본 |
| 추가 | `presentation/20261215/assets/` (로고 3개), `presentation/20261215/backup/20261216_*` (3개) | |
| 추가 | `logs/conversations/` (12개) | presentation 브랜치 작업 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| dev의 `presentation/`이 presentation 브랜치 내용을 모두 담음 | `git diff --name-status origin/presentation` (차이는 dev에만 있는 backup 10개뿐) | 통과 |
| 발표 html 화면 | 브라우저로 열어 보기 | 미확인 |

## 남은 일
- presentation 브랜치에서 `presentation/` 밖의 파일 102개를 지우는 PR #511을 엶. `.github/`는 남김(발표 탭 배포 워크플로가 이 브랜치 푸시로 돎). 그 브랜치에 `logs/`가 없어 대화 기록은 이 파일에 함께 적음.
- `CLAUDE.md`에 presentation 브랜치는 `presentation/`과 `.github/`만 둔다는 규칙 추가.
- dev에만 있는 backup 10개를 presentation 브랜치에도 넣을지 결정.
