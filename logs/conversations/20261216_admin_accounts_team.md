# 관리자 웹 A: 계정·역할·팀 (AW-01~03)

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `feat/관리자-계정팀` / (PR 번호는 열린 뒤 적음)
- 앞 기록: [20261216_admin_dashboard_error_text.md](20261216_admin_dashboard_error_text.md)

## 요청
- 이미 코드로 끝나 있던 관리자 웹(apps/admin) A~E를 확인하고, 0단계(대시보드 "불러오는 중...")와 A~E를 묶음별 PR로 나눠 쌓아 올린다 (앞 PR이 병합되면 다음 PR의 기준이 dev로 바뀜).
- 이 PR은 A 묶음: 로그인한 사람을 팀원 표와 역할로 가르고, 팀을 관리하고, 로그인·비밀번호 화면을 만든다. 기준: [관리자 웹 필요 정리 v2](../../docs/plan/20261215_admin_page_needs_v2.md) 8절·11절, [화면 정리 v1](../../docs/plan/20261215_admin_page_screens_v1.md) 9절.

## 결정
- 역할은 관리자(owner)·검토자(reviewer)·보기(viewer) 셋. 모든 `/api`는 서버가 역할로 다시 막고, 화면의 단추 숨김은 안내일 뿐이다.
- 팀원 표(`admin_members`, `sql/admin_v2.sql`은 dev에 이미 있고 운영에 적용됨)가 기준. `ADMIN_USER_IDS`는 **표가 비었거나 읽을 수 없을 때만** 통하는 비상 열쇠다. 운영 표에는 owner 1줄이 있어, 배포되면 이 줄이 기준이 된다 (그 줄이 본인 계정인지 배포 전에 사람이 확인).
- 초대는 Supabase가 만든 일회용 링크를 화면에 한 번만 보여 준다. 저장하지 않고 메일도 보내지 않는다. 마지막 관리자는 빼거나 낮출 수 없다.
- 작업 기록(`admin_actions`)에 실행자 종류(`actor_kind`)와 역할(`role`)을 같이 남긴다 (칸은 `sql/admin_v2.sql`에 있음).
- 윗줄 메뉴와 탭을 `#메뉴/탭/id` 주소로 바꿔 새로 고침해도 같은 화면이다. 기존 "테스트" 메뉴는 "점검" 메뉴 아래로 옮겼다 (`한 번 실행`·`실행 결과`·`비교`).
- 메일은 보내지 않는다 (Supabase 프로젝트의 메일 설정을 확인하지 못했다 `[확인 필요]`).
- 정리·시험 계정 탭의 역할별 단추 숨김은 이 PR에 넣었다 (역할이 생기는 PR이라 같이 보는 게 맞음).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/admin/src/auth.py`, `src/config.py`, `src/actions.py`, `src/supabase.py`, `src/main.py` | 팀원 표·역할 확인, 비상 열쇠, 초대 링크 만들기, 작업 기록에 실행자·역할 |
| 추가 | `apps/admin/src/api/team.py` | 내 정보, 팀원 보기·초대·역할·빼기, 이름 |
| 수정 | `apps/admin/src/api/data.py`, `src/api/tests.py` | 서버에서 역할로 막기 |
| 수정 | `apps/admin/web/index.html`, `admin.js`, `admin.css` | 로그인·비밀번호 잊음·비밀번호 정하기·팀원 아님 화면, 메뉴·오른쪽 판·주소 |
| 추가 | `apps/admin/web/screens_team.js`, `boot.js` | 팀원 탭, 시작 순서 |
| 수정·추가 | `apps/admin/tests/conftest.py`, `tests/test_team_checks.py` | 팀원 표·역할 시험 (AW-01~03, 08) |
| 수정 | `apps/admin/.env.example`, `apps/admin/README.md`, `README.md` | 비상 열쇠 설명, `ADMIN_BASE_URL`, 화면·역할 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| pytest | 가짜 Supabase·GitHub | 48개 통과 (이전 PR 39개 + 새 9개) |
| 화면 13개 | 로그인 끔 + 가짜 DB | 모두 열림, 오류 문구·콘솔 오류·가로 넘침 없음 |
| 로그인·비밀번호 잊음·비밀번호 정하기·팀원 아님, 역할별 단추 | 가짜 Supabase 인증으로 최종 코드(E)에서 확인 | 통과. 이 PR 단독으로는 다시 띄우지 않음 (같은 코드) `[미확인]` |
| 실제 Supabase 로그인·초대/재설정 메일 링크 | 운영 | 미확인 `[확인 필요]` |

## 남은 일
- 사람이 할 일: `admin_members`의 owner 줄이 본인 계정인지 확인, Supabase Redirect URLs에 `<관리자 주소>/?set-password=1` 추가, Vercel에 `ADMIN_BASE_URL`.
- 다음 PR: `feat/관리자-점검표` (로봇 열쇠·점검 서버).

## 출처
- [관리자 웹 필요 정리 v2](../../docs/plan/20261215_admin_page_needs_v2.md) 8절·11절, [화면 정리 v1](../../docs/plan/20261215_admin_page_screens_v1.md) 9절
