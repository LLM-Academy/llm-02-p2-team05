# 시험 공통 틀 (E2E 트랙 나누기, 단계별 화면 저장, 안경원 E2E)

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `test/tests-check-frame` / (PR 번호는 열린 뒤 적음)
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

## 남은 일
- 창2: 하네스를 트랙별 파일로 나누고, 결과 모양(`detail`)을 관리자 앱에 맞추고, 시험 자료(`apps/server/tests/fixtures/`)를 만듦. 시험 이름·`items`를 `apps/admin/sql/check_items_v1.json`에 맞추기 (예: 안경원 `images_optical`이 T9-03).
- 사람이 할 일: GitHub Secrets `TEST_SHOP_EMAIL`·`TEST_SHOP_PASSWORD` (안경원 시험 계정) 만들어 넣기.
