# 점검 기준 T11~T20 추가와 관리자 점검 화면 3개

- 날짜: 2026-12-17
- 담당: 팀 (Claude Code 작업)
- 도구: Claude Code (로컬), 하위 에이전트로 영역별 병렬 작업
- 브랜치 / PR: `fix/admin-check-tracks` / PR 번호는 PR 본문 참고

## 요청
- 기능별로 10번씩 돌려 관리자 웹에 보이게 하고(Supabase 사용), 연결 안 된 버튼을 찾고, "싹다" 점검 범위에 넣어 달라고 함. 완료 기준을 같이 보고, 끊긴 곳은 먼저 고치기로 함.

## 결정
- 기존 완료 기준(`docs/agent/20261215_done_criteria_v3.md`)이 설계의 원본이라 그 위에 새 트랙 T11~T20을 더함 (문의하기, 문의 AI, 대화, 안경원 AI, 착용, 그룹 묶기, 라이브, 부가 기능, 흐름 점검, 끊긴 버튼).
- 새 기준은 시험 이름이 아직 없어 모두 `ready: false`. 시험 파일을 만들면 켠다.
- `admin_v4.sql`을 Supabase `4sight`에 바로 적용 (check_items 0행이라 영향 없음). 시험 데이터는 운영 DB와 분리하지 않기로 함 (사용자 결정).
- `ensure_items`: 기준 개수가 파일과 다르면 파일 기준으로 upsert. 고르지 않은 대안: `criteria_version`을 올려 새 파일로 만들기 (라운드 비교가 끊겨서).
- 정규식 3곳(checks·reviews·tests)을 T1~T20으로 넓힘.
- 화면 3개: 점검 끝내기(두 번 확인), 종합 검토 시작, UI 평가 입력 폼.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/admin/sql/admin_v4.sql` | check_items 제약 T1~T20 |
| 수정 | `apps/admin/sql/check_items_v1.json` | T11~T20 트랙과 기준 36개, 메인 트랙에 T4 |
| 수정 | `apps/admin/src/api/{checks,reviews,tests}.py`, `src/checkdata.py` | 트랙 정규식, 기준 동기화 |
| 수정 | `apps/admin/web/screens_checks.js` | 점검 끝내기·종합 검토 시작·UI 평가 입력 |
| 수정 | `apps/admin/tests/test_team_checks.py` | 트랙 수를 파일에서 읽음, 새 테스트 3개 |
| 추가 | `docs/plan/20261217_test_round10_structure_v1.md`, `docs/research/20261217_button_map_v1.md` | 점검 구조, 끊긴 버튼 지도 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 관리자 앱 테스트 | `python -m pytest apps/admin/tests` | 통과 (102개) |
| 화면 JS 문법 | `node --check` | 통과 |
| Supabase 제약 | `pg_get_constraintdef`로 확인 | 통과 |
| 화면을 브라우저에서 눌러 봄 | - | 미확인 |
| 종합 검토 자동 실행이 실제로 결과를 등록하는지 | GitHub Actions | 미확인 |

## 남은 일
- T11~T20 시험 파일(하네스·E2E)을 만들고 `ready`를 켬
- 시험 계정·AI 호출 기록이 운영 DB에 쌓임 (분리하지 않기로 함). 점검 뒤 정리 방법 `[결정 필요]`
- dev 배포 주소 (`done_criteria_v3` 9절 1번)가 아직 없음

## 출처
- `docs/agent/20261215_done_criteria_v3.md`, `apps/admin/sql/admin_v3.sql`, 하위 에이전트 조사(코드 읽기)
