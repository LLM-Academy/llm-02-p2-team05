# 관리자 웹 D: 검토 기록·보정·승인·UI 평가 (AW-05·06)

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `feat/관리자-검토승인` / (PR 번호는 열린 뒤 적음)
- 앞 기록: [20261216_admin_home_check_screens.md](20261216_admin_home_check_screens.md)

## 요청
- 이미 코드로 끝나 있던 관리자 웹(apps/admin) A~E를 확인하고, 0단계(대시보드 "불러오는 중...")와 A~E를 묶음별 PR로 나눠 쌓아 올린다 (앞 PR이 병합되면 다음 PR의 기준이 dev로 바뀜).
- 이 PR은 D 묶음: Claude 검토를 받아 두고, 사람이 먼저 판정해 일치를 보고, 관리자가 완료를 확정하는 흐름과 UI 평가. 기준: [관리자 웹 필요 정리 v2](../../docs/plan/20261215_admin_page_needs_v2.md) 8절·11절, [화면 정리 v1](../../docs/plan/20261215_admin_page_screens_v1.md) 9절.

## 결정
- 검토·검토표·UI 평가는 **등록만 있고 고치기·지우기 API가 없다** (표에도 막는 트리거가 있음, `sql/admin_v3.sql`). 다시 확인한 검토(`recheck`)는 앞 검토표를 덮어 쓴다.
- 보정: 1라운드에서 고른 시험 20개를 사람이 먼저 판정한다. Claude 판정은 20개를 다 판정해야 보이고, 일치가 18/20 이상이어야 승인할 수 있다.
- 승인은 관리자만. 승인 조건을 체크하고, 완료 확정 또는 다시 점검(사유 필수)을 고른다.
- 검토 등록(`/api/reviews`)·UI 평가 등록은 review-bot 열쇠로 한다. n8n 열쇠로는 못 한다.
- 근거 인용이 없는 "예" 답은 "근거 없음"으로 세어 따로 보인다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/admin/src/api/reviews.py` | 검토 등록·목록·검토표, 보정, 승인, UI 평가 |
| 수정 | `apps/admin/src/main.py` | 검토 API 연결 |
| 수정 | `apps/admin/web/admin.js`, `screens_checks.js` | 검토 메뉴(기록·보정·승인), 점검의 UI 평가 탭 |
| 수정 | `apps/admin/tests/test_team_checks.py`, `apps/admin/README.md`, `README.md` | 시험 (AW-05·06), 문서 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| pytest | 가짜 Supabase·GitHub | 82개 통과 (이전 PR 60개 + 새 22개, 고치기·지우기가 막혔는지 확인하는 시험 15개 포함) |
| 화면 20개 | 로그인 끔 + 가짜 DB | 모두 열림, 오류 문구·콘솔 오류·가로 넘침 없음 |
| 채워진 검토·보정·승인 화면 | 검토 기록이 없는 가짜 DB라 빈 상태만 확인 | 빈 상태 통과, 채워진 모양은 미확인 `[확인 필요]` |
| 운영에서 Claude 검토 등록 | review-bot 열쇠 | 미확인 |

## 남은 일
- 다음 PR: `feat/관리자-ai데이터정리`.

## 출처
- [관리자 웹 필요 정리 v2](../../docs/plan/20261215_admin_page_needs_v2.md) 8절·11절, [화면 정리 v1](../../docs/plan/20261215_admin_page_screens_v1.md) 9절, `apps/admin/sql/admin_v3.sql`
