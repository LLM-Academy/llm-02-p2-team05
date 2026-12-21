# 발표 backup의 기획·에이전트 설계·조사 문서를 docs로 옮기기

- 날짜: 2026-12-21
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `rename/docs-backup-docs-move` → `dev`

## 요청
- `presentation/*/backup/`에 섞여 있는 기획 문서(기획·명세·흐름 등 발표 자료가 아닌 md/html)를 기획 폴더로 옮긴다. 옮기기 전에 `원래 경로 → 새 경로 → 함께 고칠 인용 위치` 목록을 보고 확인받는다.

## 결정
- 목록을 먼저 보여 주고 사용자가 추천안을 골랐다.
- 옮길 곳은 성격대로 나눴다. CLAUDE.md "나누지 않기" 규칙에 따라 에이전트 설계는 `docs/agent/`, 조사는 `docs/research/`에 둔다.
  - 화면 흐름·화면 구성도는 `docs/plan/flow/`로 옮겼다.
  - 서비스 구조도는 `docs/plan/service/`로 옮겼다.
  - 가설 보강안은 원래 있던 `docs/plan/feedback/`으로 돌렸다.
  - 에이전트 구조도·도면은 `docs/agent/`로 옮겼다.
  - 수치 정리·원자료·근거 자료·조사 메모는 `docs/research/valuechain/`으로 옮겼다.
  - 고르지 않은 대안: 모두 `docs/plan/`에 넣는 안.
- 2026-12-15에 일부러 발표 backup으로 옮겼던 4개도 함께 옮겼다. 가설 보강안, 수치 정리 v1·v2, 원자료 csv다 (`20261215_planning_files_move.md`). 사용자가 함께 옮기는 안을 골랐다.
- 발표 자료는 그대로 두었다. 중간발표 html, 구조·산업·기술 장표, 인포그래픽, 발표 Backup 자료, 발표 근거 점검, 발표 이야기, 장표 구성안·대본, pptx·pdf, 빌드 스크립트가 여기에 들어간다.
- 이동 커밋과 인용 고침 커밋을 나눴다. 이동 커밋에는 내용 수정이 없다.
- `logs/conversations/`의 옛 경로는 덧붙이기만 하는 기록이라 고치지 않았다.

## 바꾼 파일
| 구분 | 이전 경로 | 새 경로 |
| --- | --- | --- |
| 이동 | `presentation/20261214/backup/` 화면 흐름·구성도 5개, `presentation/20261215/backup/20261215_screen_flow_ai_v1.html` | `docs/plan/flow/` |
| 이동 | `presentation/20261214/backup/20261214_eyeon_structure_*` 2개, `presentation/20261215/backup/` 구조도 4개 | `docs/plan/service/` |
| 이동 | `presentation/20261215/backup/20261215_daegu_hypothesis_v1.md` | `docs/plan/feedback/` |
| 이동 | `presentation/20261214/backup/20261214_agent_structure_v1·v2.html`, `presentation/20261215/backup/20261215_agent_set_dev_v1.html`, `presentation/20261218/backup/20261217_agent_autonomy_v1·blueprints_v1.html` | `docs/agent/` |
| 이동 | `presentation/20261215/backup/` 수치 정리 v1·v2, 원자료 csv, 근거 자료 html·pdf, `presentation/20261218/backup/` 조사 메모 4개 | `docs/research/valuechain/` |
| 수정 | 옮긴 문서와 그 문서를 가리키던 문서 14개 | 옛 경로 인용, 상대 링크 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 이동이 순수 이동인지 | 이동 커밋의 `git status` 27개 모두 R(이름 변경) | 통과 |
| 옛 경로 잔존 | `logs/` 밖의 md·html·py·txt에서 옛 경로 검색 | 통과 (0건) |
| 상대 링크 | 바뀐 파일 34개의 상대 링크 66개 존재 확인 | 60개 통과. 6개는 `20261215_optical_shop_sourcing_v1.md`를 가리키는데, 어느 브랜치에도 없는 파일이라 이번 이동 전에도 깨져 있었다 |
| 다른 브랜치 충돌 | `git branch -r` 중 같은 파일을 건드리는 브랜치 확인 | `docs/plan-planning-data-infographic`(오래된 브랜치)가 옮긴 파일을 고침. 병합하면 충돌 |

## 남은 일
- `docs/`로 나온 문서는 GitHub Pages에 배포된다. 각 폴더 README의 문서 표에 새 문서를 넣을지는 따로 정한다.
- `presentation` 브랜치에도 같은 backup 파일이 남아 있다. 이 PR 병합 뒤 `presentation` 브랜치에서 옮긴 파일을 지우는 PR을 하나 더 내야 두 브랜치의 `presentation/`이 같아진다.
- `20261215_optical_shop_sourcing_v1.md`를 가리키는 깨진 링크는 파일이 생기거나 링크를 지울 때 고친다. `[결정 필요]`
