# T7 계정 시험 만들기

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `test/t7-account` / PR 번호는 PR 본문 참고

## 요청
- 트랙 T7(계정)의 시험을 `check_items_v1.json`의 case_names 이름 그대로 두 웹에 만들고, "실패 예상" 중 이 트랙 것을 고치고, 기능이 없는 기준은 `ready=False`로 둔다.

## 결정
- 안경원 아이디 찾기 안내(T7-04)와 비밀번호 규칙(T7-06)은 dev에 이미 고쳐져 있어서 시험만 추가했다. test_features_v1의 "실패 예상"은 낡은 내용.
- 안경원 웹에 `PASSWORD_RECOVERY` 처리(`auth.js`)와 아이디 찾기 화면의 카카오·Google 안내 한 줄을 추가했다 (done_criteria_v3 9절 6·8).
- 탈퇴(T7-03)는 두 웹 모두 `ready=False`(미구현). SQL·화면을 만들지 않았다.
- `logout_both`, `password_rule_same`은 case_names에 이름이 하나라(시험 이름은 두 웹을 통틀어 유일해야 함: test_check_frame) 브랜드 웹 파일에만 두고 `E2E_OPTICAL_TARGET`(안경원 주소)이 있을 때 두 웹을 함께 본다. 없으면 skipped. 처음에 두 파일에 같은 이름으로 넣었다가 CI(`test_names_are_unique_across_suites`)가 실패해 고침. `e2e.yml`에 `E2E_OPTICAL_TARGET`을 넣어야 CI에서 돈다 (창2 몫).
- 인증번호가 필요한 시험은 `TEST_OTP_URL`·`TEST_OTP_TOKEN`(관리자 앱 `/api/tests/otp`)이 없으면 skipped. 비밀번호가 바뀌는 시험은 따로 `TEST_RESET_EMAIL`(@eyeon.test)을 쓴다.
- 안경원 `_login.py`는 낡은 선택자라 고치지 않고 `_account.py`에 새 로그인 도우미를 만들었다.

## 바꾼 파일
- `apps/web/tests/e2e/cases/t7_account.py`, `_account.py`
- `apps/optical/tests/e2e/cases/t7_account.py`, `_account.py`
- `apps/optical/js/auth.js` (PASSWORD_RECOVERY, 찾기 안내)

## 검증
- 로컬 시안 모드(Supabase 키 없음) E2E `--only T7`: 브랜드 웹 모두 통과·skipped·unimpl만, 실패 없음. 안경원 T7도 같음.
- 안경원 `images_optical`은 로컬에 공용 로고가 없어 실패 (T9 문제).
- 인증번호·로그인·비밀번호 재설정 흐름과 링크로 오는 `PASSWORD_RECOVERY`는 실행하지 못함 (미확인).

## 남은 일
- 탈퇴 기능(`delete_my_account()` SQL과 두 웹 화면).
- 시험 계정·`TEST_OTP_*`·`TEST_RESET_EMAIL` Secrets가 생기면 skipped 시험을 실제로 돌려 선택자 확인.
- `[확인 필요]` generate_link로 받은 번호가 recovery·가입 인증에 맞는지.
