# 문서 이동 뒤 dev와 presentation 브랜치의 presentation/ 맞추기

- 날짜: 2026-12-21
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/presentation-dev-sync-v50` → `dev`, `chore/presentation-sync-after-move` → `presentation`

## 요청
- #512(중간발표 v50, presentation)와 #513(backup 문서 이동, dev)이 병합된 뒤 남은 두 PR을 만든다.

## 결정
- `dev` PR: #512에서 넣은 파일 3개, 발표 목록 표 두 줄, 그 대화 기록을 `presentation` 브랜치에서 그대로 가져왔다.
- `presentation` PR: #513으로 `dev`에서 옮긴 문서 21개를 지웠다. 이 문서들은 이제 `docs/`에 있다.
- `presentation` PR에서는 #513이 고친 인용 파일 4개도 `dev`와 같게 맞췄다.
- `presentation` PR에는 `dev`에만 있던 발표 backup 4개(`20261215_planning_backup_v1.md`, 인포그래픽 v1~v3)도 넣었다. 두 브랜치의 `presentation/`을 같게 하라는 규칙을 따르려는 것이다. 이렇게 해서 두 PR이 모두 병합되면 `presentation/`이 완전히 같아진다.
- 고르지 않은 것: `dev`에만 있던 4개를 빼는 안. 이 안으로는 두 브랜치가 끝내 달라서 고르지 않았다.

## 바꾼 파일
| PR | 구분 | 경로 |
| --- | --- | --- |
| dev | 추가 | `presentation/20261214/20261214_mid_presentation_v50.pptx`, `.pdf`, `presentation/20261218/backup/20261217_ppt_deck_v11.pptx`, `logs/conversations/20261221_mid_presentation_v50.md` |
| dev | 수정 | `presentation/README.md` (발표 목록 두 줄) |
| presentation | 삭제 | `presentation/2026121[458]/backup/`의 옮긴 문서 21개 |
| presentation | 수정 | 인용을 고친 4개 (`20261214_mid_presentation_v43.html`, 근거 점검 v1·v2, `20261216_ppt_page_plan_v1.md`) |
| presentation | 추가 | `20261215_planning_backup_v1.md`, 인포그래픽 v1~v3 |
| 둘 다 | 추가 | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 두 PR 병합 뒤 `presentation/`이 같은지 | 두 작업 브랜치의 `git ls-files -s presentation/` 비교 | 통과 (완전히 같음) |

## 남은 일
- 없음
