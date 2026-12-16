# 회원 탈퇴 구현 (두 웹)

- 날짜: 2026-12-17
- 담당: LEE SOJUNG (Claude Code로 작업)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/account-withdraw` / 아직 없음 (커밋만 함, 푸시 안 함)

## 요청
- "탈퇴부분 되도록 기능 구현되었나? 지금 구현해야 할 게 있을까?" → 탈퇴 버튼만 있고 처리 코드가 없다고 확인함.
- "Build it" → 탈퇴 구현.
- "Commit on this branch" → 커밋 요청. 로컬 `dev`에 직접 두지 않고 `origin/dev` 기준 새 브랜치에 커밋함 (저장소 규칙: 파일 수정 전 새 브랜치).

## 결정
- 기본값(완료 기준 v3 9절 5번)을 따름: DB 함수 `delete_my_account()`, 확인 문구 `탈퇴합니다`, 본인 `auth.uid()`만, 두 웹 모두 [탈퇴하기].
- 파일을 먼저 지우고 계정을 지움. Supabase는 storage 표를 SQL로 지우지 못하게 막아 두므로, 브라우저가 Storage API로 지운 뒤 DB 함수를 부름. DB 함수는 남은 파일이 있으면 거부해 순서를 강제함.
- 계정 삭제는 `auth.users` 한 줄 삭제. 나머지는 기존 `on delete cascade`에 맡김. 대화·AI 기록은 `user_id`만 비움(`on delete set null`)해 남김.
- 고려했으나 고르지 않은 것: 탈퇴 버튼 숨기기(문서의 대안). 기능을 만드는 쪽을 택함.
- 시험(E2E) 탈퇴 케이스는 켜지 않음: 실제 계정을 지우므로 전용 시험 계정으로만 켜야 함.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/withdraw_v1.sql` | `my_upload_paths()`, `delete_my_account(p_confirm)` |
| 수정 | `apps/web/js/auth.js` | `withdrawAccount()`: 파일 삭제 → DB 함수 호출 → 이 기기 로그아웃 |
| 수정 | `apps/web/js/screens.js` | 계정 관리 탈퇴 안내와 [탈퇴하기] 버튼, 확인 창 `#withdrawform`, `submitWithdraw` |
| 수정 | `apps/web/js/studio.js` | `#withdrawform` 제출 연결 |
| 수정 | `apps/optical/js/auth.js` | 내 매장에 [회원 탈퇴] 버튼과 확인 창 `#withdraw-form`, 같은 흐름 |
| 수정 | `apps/web/tests/e2e/cases/t7_account.py` | 설명을 현재 상태로 고침. 케이스는 `ready=False` 유지 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| JS 문법 | `node --check` 네 파일 | 통과 |
| Python 문법 | `py_compile` t7_account.py | 통과 |
| 브랜드 웹 확인 창 | 로컬 시안 모드(8798)에서 계정 관리 → [탈퇴하기] | 통과 (확인 창이 뜸) |
| SQL 실행 | Supabase SQL Editor | 미확인 |
| 실제 탈퇴(두 웹, 재로그인 불가) | 전용 시험 계정 | 미확인 |
| 안경원 웹 확인 창 | 브라우저 | 미확인 |

## 남은 일
- Supabase SQL Editor에서 `apps/server/sql/withdraw_v1.sql` 실행.
- 확인 필요: `storage.objects.owner_id`가 업로드 때 채워지는지, Storage 정책이 본인 파일 삭제를 허용하는지, `delete from auth.users`가 함수 안에서 되는지.
- 전용 시험 계정으로 두 웹 탈퇴 흐름 확인 후 E2E 케이스(`withdraw_account`) 켜기.
- 안경원 웹 확인 창은 화면으로 아직 보지 않음.

## 출처
- 완료 기준: `docs/agent/20261215_done_criteria_v3.md` 9절 5번, 2절 T7-03
- 기존 점검 기록: `docs/agent/20261215_data_and_features_v2.md` 6-4절 2번
