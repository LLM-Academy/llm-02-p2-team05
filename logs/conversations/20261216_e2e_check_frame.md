# 시험 공통 틀 (E2E 트랙 나누기, 단계별 화면 저장, 안경원 E2E)

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `test/tests-check-frame` / #308
- 앞 기록: [20261216_check_design_admin.md](20261216_check_design_admin.md) (완료 기준·관리자 웹 설계, PR #307)

## 요청
- 기능 완료 점검을 n8n·E2E·하네스로 10번 돌리려면 시험이 트랙(T1~T10)별로 나뉘고, 기준 번호와 이어지고, 단계마다 화면이 남아야 한다. 설계(done_criteria_v3 3-1의 0단계)에 맞춰 공통 틀부터 만들어 달라.
- 만들다 멈춘 틀을 커밋·푸시해 다른 창이 이어받을 수 있게 해 달라.

## 결정
- 시험은 `@case(track, items, ready, viewport)`로 등록하고, 이름이 같은 옛 시험 9개는 그대로 둠 (관리자 앱이 이미 그 이름으로 보여 줌).
- 기능이 아직 없는 시험은 실패가 아니라 `unimpl`(미구현)로 기록. 설계의 `ready:false`와 같은 뜻.
- 단계마다 화면을 찍어 두고(통과해도), 깨진 이미지는 모든 시험에서 모아 T9-03 하나로 판정.
- 안경원 웹 E2E는 별도 워크플로(`e2e_optical.yml`)와 별도 동시 실행 묶음(`e2e-optical`)으로 분리. 시험 계정이 없으면 로그인이 필요한 시험은 건너뜀(skipped).
- 고르지 않은 것: 시험 하나를 파일 하나로 나누기(트랙 창들이 같은 파일을 고치게 되어 충돌), 하네스까지 한 PR에 넣기(창2에서 이어서 함).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `.github/scripts/e2e_common.py` | 공통 틀: 시험 등록, 단계 화면 저장, 깨진 이미지 모으기, 미구현 처리, `--only`·`--list` |
| 수정 | `apps/web/tests/e2e/run_e2e.py` | 얇은 실행기로 바꿈 (시험 본문은 `cases/`로) |
| 추가 | `apps/web/tests/e2e/cases/t*.py` | 브랜드 웹 트랙 파일 (T1~T7, T9, T10) |
| 추가 | `apps/optical/tests/e2e/` | 안경원 웹 E2E 실행기와 트랙 파일, 로그인 보조 |
| 수정 | `.github/workflows/e2e.yml` | 트랙 선택 입력, 화면·결과 artifact |
| 추가 | `.github/workflows/e2e_optical.yml` | 안경원 웹 E2E 워크플로 |
| 추가 | `logs/conversations/20261216_e2e_check_frame.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 파이썬 문법 | 모든 새 파일 `py_compile` | 통과 |
| 워크플로 문법 | `e2e.yml`·`e2e_optical.yml` YAML 파싱 | 통과 |
| 비밀 값이 없음 | 키 모양 검색 | 통과 |
| 브랜드 웹 E2E (운영 주소, 2026-12-15, 트랙 T2·T3·T5·T6·T7) | 로컬에서 실행 | 9 통과, 미구현 2, 건너뜀 1 (시험 계정 없음), 깨진 이미지 0 |
| 안경원 웹 E2E (운영 주소, 2026-12-15) | 로컬에서 실행 | 홈·로그인·가입·제품·브랜드·화면 캡처 통과, 로그인 필요한 시험 건너뜀, 미구현 5, **깨진 이미지 6장으로 T9-03 실패** (운영 main의 Dalion 제품 사진 `product-photos` 경로 400, dev에는 고침 있음 `[확인 필요]`) |
| GitHub Actions에서 실행 | 병합 전이라 실행 안 함 | 미확인 |
| 하네스 쪽 트랙 분리 | 이 PR에 없음 | 미확인 |

## 이어서 한 일 (창2, 2026-12-16)
- 하네스를 트랙별 파일로 나눔: `apps/server/tests/harness/cases/_common.json` + `t1_match`·`t2_read`·`t3_page`·`t4_catalog`·`t5_mail`·`t8_shop_photo`·`t9_vocab`. 옛 5개 이름은 그대로 두고 기준 번호(`items`)만 붙임. `ready:false`는 AI를 안 부르고 `unimpl`로 기록 (`shop_look_fields`가 보기).
- AI 답 원문은 `harness-out.json`에만 남기고 `detail.output_ref`가 그 키. `ai-harness.yml`에 `tracks` 입력과 artifact 올리기 추가.
- `report_tests.py`가 모든 결과 칸을 `detail`(track, items, shots, broken_images, page_errors, output_ref)과 `unimpl`까지 3절 모양으로 맞춰 보냄.
- 시험 자료 `apps/server/tests/fixtures/`: 가상 안경원 A·B·C(`want`·`stock`, 웹 형식 입력, 기대 순서 A>B>C), 가상 사양서 txt와 정답표, 나머지 파일·사진 목록(`exists:false`는 해당 트랙 창이 만듦).
- E2E 시험의 `items`를 기준 목록에 맞춤 (`optical_login_screen`의 T7-05 제거, `optical_shop_photo_fill`의 T8-02 제거, 이미지 모으기용 두 시험은 `items` 비움 → 판정은 `images_optical`).
- `tests/test_check_frame.py`: 시험 이름·트랙·items가 `check_items_v1.json`과 같은지, 시험 자료가 지어낸 것인지, 보고 모양을 확인.
- 고르지 않은 것: 기준 목록의 모든 H·E 시험을 빈 껍데기로 미리 만들기 (트랙 창이 이름 그대로 만들고 pytest가 맞는지 확인함), 사진·큰 파일을 지금 만들기 (출처 표기 `[확인 필요]`).
- 검증: `apps/server` pytest 218 통과 (2026-12-16, 로컬). GitHub Actions 실행은 푸시 뒤 `[미확인]`.

## 남은 일
- 창2: 하네스를 트랙별 파일로 나누고, 결과 모양(`detail`)을 관리자 앱에 맞추고, 시험 자료(`apps/server/tests/fixtures/`)를 만듦. 시험 이름·`items`를 `apps/admin/sql/check_items_v1.json`에 맞추기 (예: 안경원 `images_optical`이 T9-03).
- 사람이 할 일: GitHub Secrets `TEST_SHOP_EMAIL`·`TEST_SHOP_PASSWORD` (안경원 시험 계정) 만들어 넣기.
