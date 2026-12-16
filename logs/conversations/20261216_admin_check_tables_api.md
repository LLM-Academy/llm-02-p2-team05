# 관리자 웹 B: 로봇 열쇠와 점검 표 서버 쪽 (AW-04·07)

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `feat/관리자-점검표` / (PR 번호는 열린 뒤 적음)
- 앞 기록: [20261216_admin_accounts_team.md](20261216_admin_accounts_team.md)

## 요청
- 이미 코드로 끝나 있던 관리자 웹(apps/admin) A~E를 확인하고, 0단계(대시보드 "불러오는 중...")와 A~E를 묶음별 PR로 나눠 쌓아 올린다 (앞 PR이 병합되면 다음 PR의 기준이 dev로 바뀜).
- 이 PR은 B 묶음: n8n·Claude 검토·Actions 같은 로봇이 쓰는 열쇠와, 10회 점검 표(기준 × 라운드)를 채우고 읽는 서버 쪽. 기준: [관리자 웹 필요 정리 v2](../../docs/plan/20261215_admin_page_needs_v2.md) 8절·11절, [화면 정리 v1](../../docs/plan/20261215_admin_page_screens_v1.md) 9절.

## 결정
- 로봇 열쇠는 셋(`TEST_REPORT_TOKEN`=actions, `CHECK_ROBOT_TOKEN`=n8n, `REVIEW_BOT_TOKEN`=review-bot)이고 헤더 `X-Robot-Token`으로 보낸다. 셋 중 둘이 같은 값이면 하나가 새면 다 새므로 로봇 요청을 모두 503으로 거절한다. 로봇마다 부를 수 있는 길만 열어 둔다 (n8n은 점검 시작·읽기·인증번호, review-bot은 검토 등록).
- 점검 기준 원본은 `sql/check_items_v1.json`(dev에 이미 있음). `check_items` 표는 지금 0줄이고, 첫 점검을 만들 때 코드가 비밀 키로 맞춰 넣는다.
- 결과 받기(`/api/tests/report`)가 점검에 딸린 실행이면 `check_results` 칸을 채운다. `unimpl`(아직 안 만든 기능)은 실패로 세지 않는다. 규칙(10/10, ≥9/10, once, no_critical 등)은 `checkdata.evaluate`가 판정한다.
- 시험 안경원·브랜드 계정의 일회용 인증번호(`/api/tests/otp`)는 n8n 전용, 시험 도메인만. 번호는 응답에만 있고 저장하지 않는다.
- 실행 종류를 `e2e`·`e2e_optical`·`harness`·`review`로 넓혔다. `review` 종류가 부르는 `test-review.yml`은 **저장소에 아직 없다** `[확인 필요]` (없으면 GitHub 오류를 화면에 보이고 그 실행은 error로 남음).
- 화면은 `한 번 실행`(종류·트랙·검토 대상)·`실행 결과`(점검·라운드 칸, 미구현, 오른쪽 판)와 팀의 `열쇠` 탭(채워졌는지 ○/×만, 값은 안 보임)까지. 점검 화면(목록·표)은 다음 PR.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/admin/src/auth.py`, `src/config.py`, `src/supabase.py`, `src/main.py` | 로봇 열쇠 3개, `member_or`·`writer_or`·`robot_only`, 기준 파일 경로, upsert |
| 추가 | `apps/admin/src/checkdata.py`, `src/api/checks.py` | 기준 불러오기·결과 모으기·규칙 판정, 점검 만들기·읽기·라운드·중지·마침·수동 결과 |
| 수정 | `apps/admin/src/api/tests.py`, `src/api/team.py` | 실행 종류·트랙·점검 라운드, `unimpl`, 결과→점검 표, 인증번호, 열쇠 상태 |
| 수정 | `apps/admin/web/admin.js`, `screens_team.js` | 한 번 실행·실행 결과 확장, 열쇠 탭 |
| 수정 | `apps/admin/tests/conftest.py`, `tests/test_team_checks.py`, `.env.example`, `apps/admin/README.md`, `README.md` | 시험 (AW-04·07), 환경 변수, 문서 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| pytest | 가짜 Supabase·GitHub | 59개 통과 (이전 PR 48개 + 새 11개) |
| 화면 14개 | 로그인 끔 + 가짜 DB | 모두 열림, 오류 문구·콘솔 오류·가로 넘침 없음 |
| 로봇 열쇠가 서로 못 넘나듦, 같은 값이면 503 | pytest | 통과 |
| n8n·GitHub Actions·Claude 검토가 실제로 부름 | 운영 | 미확인 `[확인 필요]` |

## 남은 일
- 사람이 할 일: Vercel 관리자 프로젝트에 `CHECK_ROBOT_TOKEN`·`REVIEW_BOT_TOKEN`(세 열쇠는 서로 다른 값), GitHub Secrets에도 같은 값.
- `test-review.yml`(Claude 검토 워크플로) 만들기.
- 다음 PR: `feat/관리자-홈점검화면`.

## 출처
- [관리자 웹 필요 정리 v2](../../docs/plan/20261215_admin_page_needs_v2.md) 8절·11절, [화면 정리 v1](../../docs/plan/20261215_admin_page_screens_v1.md) 9절, [빌드 세션 v1](../../docs/agent/20261215_build_sessions_v1.md) 0절·3절 (결과 JSON 모양)
