# 관리자 웹 E: AI 실행 단계와 데이터 정리, 마무리 확인

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `feat/관리자-ai데이터정리` / (PR 번호는 열린 뒤 적음)
- 앞 기록: [20261216_admin_review_approval.md](20261216_admin_review_approval.md)

## 요청
- 이미 코드로 끝나 있던 관리자 웹(apps/admin) A~E를 확인하고, 0단계(대시보드 "불러오는 중...")와 A~E를 묶음별 PR로 나눠 쌓아 올린다 (앞 PR이 병합되면 다음 PR의 기준이 dev로 바뀜).
- 이 PR은 E 묶음: AI 실행 단계 화면, 시험 안경원 데이터, 마무리 문서. 마무리로 화면·역할·주소 유지를 확인한다.

## 결정
- 운영 DB에서는 표 목록·줄 수·칸 이름·역할 칸만 읽었고 값은 바꾸지 않았다. 계정 이메일은 읽지 않았다.
- 실행 단계 화면(`ai/steps`)은 칸 이름을 추측으로 써서 운영 표와 맞지 않았다. 운영 표의 실제 칸(agent·graph·subject·input_summary 등)으로 고쳤고, 표가 없을 때(404)만 "없음"으로 보이게 했다. 진행 상태 원문(`state`)은 읽지 않는다. 운영의 `agent_runs`·`agent_steps`는 지금 0줄이다.
- 시험 안경원에 소개·찾는 안경(`want`)·들이는 안경(`stock`)과 가입을 마친 회원 줄(`members`)을 넣어 매칭 시험에 쓰게 했다. `want`·`stock`의 모양은 지어낸 값이다 `[확인 필요: apps/optical 저장 모양]`.
- 둘러보기 표에 `members`·`brands`·`products`·`pages`·`share_links`를 더하고, `members`의 이름·연락처는 가린다.
- 자동 보안 검토가 짚어서 가림 칸을 더했다: `brands.email`(이메일), `share_links.id`(공유 주소 자체가 비밀 번호)와 `share_links.body`(사용자가 만든 글). 둘러보기는 팀원이면 누구나 볼 수 있어서(보기 역할 포함) 값을 화면에 내보내지 않는다. 다른 표의 칸을 허용 목록으로 바꾸는 일은 이 PR에 넣지 않았다 `[결정 필요]`.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/admin/src/api/reviews.py`, `web/screens_checks.js`, `web/admin.js` | 실행 단계(`/api/agent/runs`, 단계) 화면과 탭 |
| 수정 | `apps/admin/src/api/data.py`, `src/config.py` | 시험 안경원 칸·회원 줄, 둘러볼 표 |
| 수정 | `apps/admin/tests/test_team_checks.py`, `apps/admin/README.md`, `README.md` | 실행 단계 시험 2개, 문서 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| pytest | 가짜 Supabase·GitHub | 85개 통과 (이전 PR 82개 + 새 3개, 가림 시험 1개 포함) |
| 메뉴 6개·탭 21개 + 주소 전용 화면(점검 표) | 로그인 끔 + 가짜 DB, 1280px·768px | 열림, 콘솔 오류 없음, 가로 넘침 없음. 새로 고침해도 같은 화면 |
| 로그인·비밀번호 잊음·비밀번호 정하기·팀원 아님 | 가짜 Supabase 인증 | 통과 (틀린 비밀번호, 링크 만료, 불일치, 규칙 위반 문구, 정하면 들어가고 주소 토큰 지워짐) |
| 역할별 단추와 서버 막기 | viewer·reviewer·owner로 같은 요청 | 화면과 서버가 같고 pytest `test_roles_limit...`과도 같음 |
| 빈 상태 문구 | 화면 | "아직 점검이 없습니다", "남은 일이 없습니다", "없음" 나옴 |
| 실제 Supabase 로그인·메일 링크, 운영 화면 | 운영 | 미확인 `[확인 필요]` |

## 남은 일
- 사람이 할 일: `admin_members`의 owner 줄이 본인 계정인지 확인, Vercel `CHECK_ROBOT_TOKEN`·`REVIEW_BOT_TOKEN`·`ADMIN_BASE_URL`(세 로봇 열쇠는 서로 다른 값), Supabase Redirect URLs에 `<관리자 주소>/?set-password=1`.
- 0단계 대시보드 멈춤의 진짜 원인은 배포 후 화면 문구로 확정 (0단계 PR 참고).
- `test-review.yml` 워크플로 만들기 (B에서 적음).

## 출처
- [관리자 웹 필요 정리 v2](../../docs/plan/20261215_admin_page_needs_v2.md) 8절·11절, [화면 정리 v1](../../docs/plan/20261215_admin_page_screens_v1.md) 9절, `apps/server/sql`의 에이전트 표 정의 (운영 칸 목록과 대조, 2026-12-16)
