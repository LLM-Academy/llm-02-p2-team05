# 기획 근거 자료 5개를 발표 backup으로 이동

- 날짜: 2026-12-15
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/rename-planning-evidence` / (PR 생성 후 기재)

## 요청
- 기획 근거 자료를 발표 폴더(`presentation/20261215/backup/`)에 두고, 카톡으로 보낼 수 있게 정리. 이 PR은 이동만 하고, 공유용 PDF는 별도 PR로 나눔.

## 결정
- 앞선 PR #292가 이동 전에 병합돼, 이미 `dev`에 있는 파일을 `git mv`로 옮기는 별도 PR로 처리함 (이동과 내용 수정을 섞지 않는 규칙).
- 함께 고친 인용 위치: `docs/README.md`의 두 행, `planning_data_v2.md` 안의 CSV 경로 두 곳, `daegu_hypothesis_v1.md`의 상대 링크 9개(이동 전에도 폴더가 맞지 않아 깨져 있던 것 포함).
- 이전 대화 기록(`20261215_planning_infographic.md`)은 병합된 기록이라 고치지 않음. 거기 적힌 옛 경로는 이 PR이 바꾼 것이 현재 위치.

## 바꾼 파일
| 구분 | 이전 경로 | 새 경로 |
| --- | --- | --- |
| 이동 | `docs/plan/feedback/20261215_daegu_hypothesis_v1.md` | `presentation/20261215/backup/` |
| 이동 | `docs/research/valuechain/20261215_planning_data_v1.md`, `_v2.md` | `presentation/20261215/backup/` |
| 이동 | `docs/research/valuechain/20261215_planning_backup_v1.md` | `presentation/20261215/backup/` |
| 이동 | `docs/research/valuechain/20261215_planning_raw_v1.csv` | `presentation/20261215/backup/` |
| 수정 | `docs/README.md` | 위 두 행 정리 |
| 수정 | `presentation/20261215/backup/20261215_planning_data_v2.md` | CSV 경로 두 곳 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 옛 경로 잔존 | md·html·py·yml에서 파일명 검색 | 통과 (이전 대화 기록만 남음, 병합된 기록이라 둠) |
| 상대 링크 | 가설 보강안의 상대 링크 9개를 새 위치 기준으로 고치고 파일 존재 확인 | 7개 통과, 2개는 `dev`에 파일이 아직 없음(`docs/agent/20261215_agent_redesign_v1.md`, `docs/research/valuechain/20261215_optical_shop_sourcing_v1.md`) |
| 다른 브랜치 충돌 | `git branch -r`로 같은 폴더 변경 확인 | 미확인 |
