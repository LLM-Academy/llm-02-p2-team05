# 관리자 웹 A~E 마무리 확인과 PR 분리

- 날짜: 2026-12-16
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: 묶음별로 나눈 브랜치 / 번호는 PR을 연 뒤 `[확인 필요]`

## 요청
- 이미 코드로 끝난 관리자 웹(apps/admin) A~E를 확인하고, 0단계(대시보드 "불러오는 중...")와 A~E를 묶음별 PR로 나눈다.
- 로그인·역할·빈 상태·주소 유지 화면을 확인하고, 0단계 진짜 원인은 운영 DB를 읽기 전용으로만 보고 정한다.

## 결정
- 운영 DB에서는 표 목록·줄 수·칸 이름·역할 칸만 읽었고 값은 바꾸지 않았다. 계정 이메일 같은 값은 읽지 않았다.
- 0단계 진짜 원인은 확정하지 못했다. 운영 DB에는 `ai_usage`(7줄), `ai_runs`(88줄), `ai_calls`(132줄) 표가 있고 칸도 코드와 맞아, DB 쪽은 원인이 아닌 것으로 본다. 남은 후보는 브라우저의 로그인 정보 읽기 지연과 AI 서버 응답 지연이다 `[확인 필요]`. 배포 후 화면에 나오는 요청 주소가 붙은 오류 문구로 확정한다.
- 실행 단계 화면(ai/steps)은 칸 이름을 추측으로 써서 운영 표와 맞지 않았다. 운영 표의 실제 칸(agent·graph·subject·input_summary 등)으로 고쳤고, 표가 없을 때(404)만 "없음"으로 보이게 했다. 진행 상태 원문(`state`)은 읽지 않는다.
- 시험 `test_table_browse_hides_contact_and_refuses_unknown`이 가끔 실패했다. 시각 글자에 "010"이 들어 있으면 연락처 검사가 걸렸다. 연락처 전체 값(`010-1234-5678`)이 없는지 보도록 고쳤다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/admin/src/api/reviews.py`, `apps/admin/web/screens_checks.js` | 실행 단계 칸 이름을 운영 표에 맞춤 |
| 수정 | `apps/admin/tests/test_admin.py`, `apps/admin/tests/test_team_checks.py` | 흔들리는 시험 고침, 실행 단계 시험 추가 |
| 수정 | `README.md` | 관리자 앱 확인 내용 갱신 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| pytest | 가짜 Supabase·GitHub | 84개 통과 |
| 메뉴 6개·탭 21개 + 주소 전용 화면 | 가짜 Supabase, 로그인 끔, 1280px·768px | 열림, 콘솔 오류 없음, 가로 넘침 없음 |
| 로그인·비밀번호 잊음·비밀번호 정하기·팀원 아님 | 가짜 Supabase 인증 | 통과 (링크 만료·규칙 위반·불일치 문구 포함) |
| 역할별 단추와 서버 막기 | viewer·reviewer·owner로 같은 요청 | 화면과 서버가 같음 |
| 운영 화면 | 배포 전 | 미확인 |

## 남은 일
- 사람이 할 일: `admin_members` 첫 관리자(운영에 owner 1줄 있음), Vercel `CHECK_ROBOT_TOKEN`·`REVIEW_BOT_TOKEN`·`ADMIN_BASE_URL`(세 로봇 열쇠는 서로 다른 값), Supabase Redirect URLs에 `<관리자 주소>/?set-password=1`.
- 시험 안경원의 `intro`·`want`·`stock` 칸 모양은 추측이다 `[확인 필요]`.
