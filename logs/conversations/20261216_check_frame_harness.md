# 시험 공통 틀 이어서: 하네스 트랙 분리, 결과 보내기, 시험 자료, 이름 맞추기

- 날짜: 2026-12-16
- 담당: 창2 (시험 공통 틀), 총괄 창이 연 자식 창
- 도구: Claude Code (로컬)
- 브랜치 / PR: `test/공통틀-하네스-보고` / 미정 (커밋·PR은 사용자가 말할 때)

## 요청
- PR #308(E2E 공통 틀)을 이어서 ① 하네스를 트랙별 파일로 나누고 AI 답을 `harness-out.json`으로 남기고 `ready:false`는 `unimpl`로 기록 ② `report_tests.py`가 detail·unimpl을 그대로 보내게 ③ 시험 자료(`apps/server/tests/fixtures/`) ④ 시험 이름·items를 `check_items_v1.json`에 맞추기. 옛 하네스 이름 5개는 그대로. `apps/admin/**`·기능 코드는 건드리지 않음.

## 결정
- 하네스 시험은 `harness/cases/t<번호>_*.json`(E2E 트랙 파일과 같은 이름), 공통 지어낸 값은 `harness/shared.json`. 옛 `cases_v1.json`은 `git mv`로 `shared.json`이 되고 시험 5개는 트랙 파일로 옮김(이름·입력·채점 그대로).
- 기능이 없는 H 시험(`group_incremental_add`, `group_regroup_stable`, `shop_look_fields`, `shop_look_no_people`)은 이름만 `ready:false`로 미리 둠 → `unimpl`. 본문은 그 트랙 창이 채움.
- 돌릴 시험이 없으면 하네스는 로그인하지 않음. 전체 결과는 돌린 시험(unimpl 제외)이 모두 passed여야 passed.
- `report_tests.py`는 시험을 그대로 보내되 빠진 칸만 채움(detail 여섯 칸, score null), 모르는 status는 error. 알려진 status 5개(`unimpl` 포함)는 그대로.
- 시험 이름·items 맞추기는 사람이 보는 목록이 아니라 pytest(`test_check_frame.py`)로 지킴 (ast로 읽어 playwright 없이 확인).
- 안경원 `optical_items`·`optical_brands`는 기준 목록에 없는 보조 화면이라 items를 비움(T9-03은 `images_optical`이 모아 판정). `optical_login_screen`은 T7-02만, `optical_shop_photo_fill`은 T8-01만.
- 사진은 Pillow로 직접 그린 그림(저작권 없음). 글자 PDF는 표준 글꼴 한계로 영어·숫자만. 4MB·11MB 넘는 PDF와 암호 PDF는 저장소에 올리지 않고 `make_fixtures.py --big`로 만듦.
- 고르지 않은 것: 큰 파일을 저장소에 올리기(용량), 한글 PDF에 글꼴 넣기(라이선스·용량 `[결정 필요]`), 하네스 한 파일에 트랙을 모두 두기(트랙 창끼리 충돌).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동·수정 | `apps/server/tests/harness/cases_v1.json` → `shared.json` | 공통 값만 남김 |
| 추가 | `apps/server/tests/harness/cases/t1,t2,t3,t4,t5,t8,t9_*.json` | 트랙별 하네스 시험 |
| 수정 | `apps/server/tests/harness/run_harness.py` | 트랙 파일 읽기, `--only`·`--list`·`--ai-out`, `unimpl`, detail 여섯 칸 |
| 수정 | `.github/scripts/report_tests.py` | 시험 모양 맞추기(`norm_case`) |
| 수정 | `.github/scripts/e2e_common.py` | 결과 모양을 약속대로(score, detail 여섯 칸), `fixture()` |
| 수정 | `.github/workflows/ai-harness.yml` | `only` 입력, `harness-out` artifact, 트랙 열 |
| 수정 | `apps/optical/tests/e2e/cases/t7_account.py`, `t8_shop_photo.py`, `t9_vocab.py` | items를 기준 목록에 맞춤 |
| 추가 | `apps/server/tests/fixtures/` | 사양서 5종·hwp, 사진 7장, 정답표, 안경원 A·B·C, 만드는 스크립트 |
| 추가 | `apps/server/tests/test_check_frame.py`, `test_report_tests.py`, `test_e2e_common.py`, `test_fixtures.py`, `test_harness.py` 보강 | 확인 |
| 수정 | `README.md`, `apps/server/README.md` | 현재 상태 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| `apps/server` pytest | 가상환경에서 `pytest` | 208 통과 |
| 하네스 끝까지 (가짜 서버) | `run_harness.main`을 MockTransport로 | 결과·AI 답 파일 모양 통과 (실제 AI는 부르지 않음) |
| 브랜드 웹 E2E | 로컬 정적 서버 | 통과 9, 미구현 2, 건너뜀 1, **`send_flow` 실패**(로컬 정적 서버에서만. 같은 시험은 운영 주소에서 통과) |
| 안경원 웹 E2E | 로컬 정적 서버(+공용 파일 복사) | 전부 통과, 미구현 5, 건너뜀 2 (시험 계정 없음) |
| GitHub Actions `workflow_dispatch` | 푸시 전이라 실행 안 함 | 미확인 |

## 남은 일
- 사람이 푸시를 허락하면 Actions에서 한 번 실행해 PR에 결과를 적음 (`TEST_SHOP_EMAIL`·`TEST_SHOP_PASSWORD`가 없으면 안경원 로그인 시험은 skipped가 정상).
- T1 창: `shops_abc.json`의 `expected`를 실제 `match.js`로 맞춰 보기 `[미검증]`.
