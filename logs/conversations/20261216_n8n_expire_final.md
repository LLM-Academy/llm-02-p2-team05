# n8n 후속: 시간 초과 정리·종합 검토·검토 대기 정리

- 날짜: 2026-12-16
- 담당: LEE SOJUNG (Claude Code가 작성)
- 도구: Claude Code (로컬, 총괄 창 요청)
- 브랜치 / PR: `feat/n8n-expire-final` / PR 번호는 PR 설명에서 확인
- 앞선 기록: [20261216_n8n_rounds.md](20261216_n8n_rounds.md)

## 요청
- 관리자 앱 #372 병합에 맞춰 n8n 워크플로가 (1) 시간이 넘으면 `POST /api/tests/expire`, (2) 10라운드 뒤 `POST /api/tests/run`(`kind=review`, `scope=final`, `campaign_id`)을 부르게, (3) 검토 상태 변화를 반영해 60분을 다 기다리지 않게. 가짜 API·시뮬레이터·pytest도 맞추고, `review_bot.py`가 검토 본문에 `run_id`를 보내게.

## 결정
- 실행(25분)·라운드 검토(60분)·종합 검토(60분) 모두 시간이 넘으면 expire(`older_than_min`=그 대기 시간, `campaign_id`)로 정리. 실행 대기에도 expire를 쓴 것은 요청 범위를 조금 넓힌 것(설계 6-1의 "25분 넘으면 error 표시"에 맞춤).
- 검토 대기 루프는 그대로 두되 이제 상태가 `passed/failed/error`로 바뀌면 바로 빠져나옴. 60분은 상한으로만 남김.
- 종합 검토는 `점검 끝내기` 앞에서 요청해 기다림 (끝내기 뒤여도 되지만 요약에 결과를 넣기 위해).
- 버그 수정: 반복 노드의 끝 출력은 항목 10개를 한꺼번에 내보내 뒤 노드가 10번 되풀이됨(종합 검토 10번 요청, 끝내기 10번 호출). `라운드 모두 끝` 코드 노드로 한 항목으로 줄임. 앞 PR의 `점검 끝내기`도 같은 문제가 있었음.
- `review_bot.py`: 매니페스트에 `run_id`가 있을 때만 본문에 넣음 (없으면 지금 동작 그대로).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `.github/n8n/eyeon_check_rounds_v1.json` | expire·종합 검토 노드 추가 (48 노드) |
| 수정 | `.github/n8n/fake_admin_api.py`, `test_workflow_sim.py`, `README.md` | 새 동작 반영, 시험 6개 |
| 수정 | `.github/review/review_bot.py`, `test_review_bot.py` | `run_id` 전송, 시험 1개 |
| 추가 | `logs/conversations/20261216_n8n_expire_final.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 10라운드 + 종합 검토 1번(scope=final), expire 호출 없음 | `python -m pytest .github/n8n .github/review -q` (가짜 API, 시뮬레이터) | 통과 (31개) |
| 검토가 끝나지 않으면 expire(older_than_min, campaign_id) 3번(라운드 2 + 종합) 후 계속 | 같은 시험 (`FAKE_REVIEW_STUCK`) | 통과 |
| `review_bot`이 `run_id`를 있을 때만 전송 | 같은 시험 | 통과 |
| 진짜 n8n·관리자 앱 | - | 미확인 |
