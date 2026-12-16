# T2 파일 → 글 뽑기 → 추천: 시험과 고침

- 날짜: 2026-12-16
- 담당: 총괄 창이 연 자식 창 (T2)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `test/t2-file-to-recommend` / PR 번호는 PR 본문 참고

## 요청
- 트랙 T2 기준 7개(T2-01~07)의 시험을 `case_names` 이름 그대로 만들고, 실패 예상(7개째 파일이 조용히 빠짐, 일괄 올리기가 4MB 넘는 파일의 저장소 저장을 건너뜀, 연도 상한 2026)을 고친다.
- T9-02 미구현(`LOOK_MATERIAL`)과 사진 읽기 채점은 이 트랙 몫.

## 결정
- 7개째 파일: 6개까지 읽고 "한 번에 6개까지 올릴 수 있어요. 나머지 N개는 다시 올려 주세요"를 확인 화면에 보임 (done_criteria_v3 9절 16).
- 일괄 올리기: 올리는 길을 `ai.js`의 `readUpload` 하나로 모아 일괄 올리기도 같이 씀 (크기 검사와 저장소 경유가 한 곳).
- 연도 상한: 올해 + 1 (9절 17). 서버 `rules.py`와 웹 `studio.js` 한 곳씩.
- 금속 소재 읽기: `"금속테 (티타늄인지 확인 필요)"` 대신 분류표 값 `"금속"` (9절 22).
- 하네스: 파일 올리기(multipart)와 요청 여러 번 보내기, 기대 상태 번호를 `run_harness.py`에 최소로 더함. 채점은 새 `checks_t2.py`(T1·T8 방식).
- 고르지 않은 것: 11MB·합계 15MB를 배포 서버에 직접 올리는 하네스 시험. Vercel이 한 번에 4.5MB까지만 받아 그 크기는 보낼 수 없음 → 서버 코드를 부르는 pytest로 확인.
- T9 시험 `look_values_in_vocab`의 `ready:false`는 T9 파일이라 고치지 않음 (채점 `look`은 T2가 둠).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/js/ai.js`, `catalog_bulk.js` | 7개째 안내, 저장소 경유를 `readUpload`로 통합 |
| 수정 | `apps/web/js/studio.js` | 연도 상한 (한 줄) |
| 수정 | `apps/server/src/agent/rules.py`, `tasks.py` | 연도 상한, 금속 소재 값 |
| 수정 | `apps/server/tests/harness/run_harness.py`, `tests/test_harness.py` | 파일 올리기·여러 번 보내기, T2 읽기 시험은 GOOD 답 하나로 채점하지 않음 |
| 추가 | `apps/server/tests/harness/checks_t2.py`, `cases/t2_read.json`(채움), `tests/test_t2_read.py` | 하네스 시험과 채점 확인 |
| 수정 | `apps/server/tests/test_ai.py` | 금속 소재 기대 값 |
| 수정 | `apps/web/tests/e2e/cases/t2_read.py` | E2E 6개 |
| 수정 | `docs/agent/20261215_test_features_v1.md` | T2 상태 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 시험 전체 | `python -m pytest tests -q` (apps/server) | 통과 (364개) |
| 화면 시험 T2 | 로컬 정적 서버 + 가짜 AI·저장소 | 통과 6개. 고치기 전 dev 코드에서는 upload_limits_web, bulk_big_via_storage 실패 |
| 실제 AI 하네스 | 실행 안 함 (비용·키) | 미확인 |

## 남은 일
- 실제 AI로 하네스 `read_spec_*`, `look_*` 실행 (한도 하루 600).
- T9가 `look_values_in_vocab`의 `ready`를 켬.
