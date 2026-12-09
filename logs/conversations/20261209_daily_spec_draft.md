# 12/9 정리 자료(서비스 명세 초안)를 데일리 3일차 목록에 연결

- 날짜: 2026-12-09
- 담당: LEE SOJUNG (요청자)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/daily-20261209-spec-draft` / (PR 생성 후 기록)

## 요청
- 정리 자료를 지금 데일리에 올려 달라.

## 결정
- "정리 자료"는 12/9에 만든 서비스 명세 초안(`docs/spec/20261209_spec_plan_draft_v1.md`)으로 읽었다. 확정 명세가 아니라 검토용 초안이라 `docs/spec/`에 두고, 확정 명세 `plan/spec.md`와 분리했다.
- 데일리 3일차 목록(`docs/daily/20261209/README.md`)에 링크 한 줄을 추가했다. 파일은 복사하지 않았다.
- `docs/README.md` 들어 있는 것 표에 `spec/` 줄을 추가했다 (폴더를 새로 만들었으므로).
- 고려했지만 고르지 않은 것: 초안을 `docs/plan/`으로 옮기기 (초안 폴더를 따로 두기로 한 로컬 결정을 따름).
- 사용자 PC의 미커밋 변경(`docs/README.md`, `docs/spec/`)은 지우지 않고 그대로 두었다. 이 PR은 같은 내용을 dev에 올린다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/spec/20261209_spec_plan_draft_v1.md` | 서비스 명세 초안 (12/9) |
| 수정 | `docs/daily/20261209/README.md` | 정리 자료 행 추가 |
| 수정 | `docs/README.md` | `spec/` 줄 추가 |
| 추가 | `logs/conversations/20261209_daily_spec_draft.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 링크 대상 존재 | `docs/spec/20261209_spec_plan_draft_v1.md` 파일 확인 | 통과 |
| 사이트 목차 | 미리보기 빌드에서 데일리 탭에 12/9 목록이 나오는지 | 미확인 |

## 남은 일
- 초안 2~6절을 `plan/spec.md`로 옮기는 작업 (팀 결정 후)

## 출처
- `docs/spec/20261209_spec_plan_draft_v1.md` (작성 2026-12-09, 초안)
