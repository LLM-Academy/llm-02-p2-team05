# 유저 스토리 초안 (4일차)

- 날짜: 2026-12-09
- 담당: 소형 (요청), Claude
- 도구: Claude Code (클라우드)
- 브랜치 / PR: `claude/project-thread-jnj3mn` / PR 생성 전 (소형님 결정 대기)

## 요청
- 소형님: "다음작업도 시작해". 조정 세션은 4일차 준비 중 다음 산출물인 유저 스토리 초안으로 해석.
- 협업 업체 내용은 넣지 않음 (2026-12-09 결정). 확정된 기획은 바꾸지 않음.

## 결정
- 기능 목록 v1은 `origin/docs/feature-list-v1` (eb3b7d3)의 핵심 8개(H1~H8)를 기준으로 함. 처음 쓴 초안은 다른 파일 기준의 F1~F10이었고, 기준 파일을 확인한 뒤 H1~H8로 다시 씀.
- 이용 흐름 v1의 US1~US8을 기능 단위로 나눠 다시 씀. 기존 문서는 고치지 않음.
- 확장 X8(사용자 계정과 이어 하기)은 핵심이 아니므로 완료 기준에서 뺌.
- 근거가 없는 값은 `[미검증]`, 팀이 정할 값은 `[결정 필요]`, 팀이 정한 값은 `[팀 기준]`으로 표시.
- 브랜치는 시스템 지정 브랜치 `claude/project-thread-jnj3mn`을 씀 (`dev`와 같은 커밋에서 시작).
- PR은 소형님 결정(카드) 전까지 올리지 않음. 클라우드에서 push가 403으로 막힘.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/plan/20261209_user_stories_v1.md` | 핵심 기능 H1~H8 유저 스토리와 인수 조건 |
| 추가 | `logs/conversations/20261209_user_stories_day4.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 근거 문서 경로 | `origin/dev`에서 명세, 이용 흐름 v1, 데일리 README 존재 확인 | 통과 |
| 기능 목록 핵심 개수와 이름 | `origin/docs/feature-list-v1`의 파일 읽기 | 통과 (8개, H1~H8) |
| 상대 링크 | 문서 내 링크 대상 존재 확인 | 미확인 (기능 목록 링크는 dev 병합 뒤 유효) |
| push | `git push -u origin claude/project-thread-jnj3mn` | 실패 (403, 클라우드 저장소 권한) |

## 남은 일
- push와 PR 생성: 소형님 결정 대기 (PC에서 push하는 방식)
- 기능 목록 v1이 dev에 병합되면 링크 확인
- `[결정 필요]` 항목: H2 "업체 확인" 표현, 검수 글자 수와 C9 방식, 사양 변경 시 공유 차단, 링크 공개 범위, 책자 우선순위, 합성 담당

## 출처
- `docs/plan/20261209_feature_list_v1.md` (`origin/docs/feature-list-v1`, eb3b7d3)
- `docs/plan/spec.md`, `docs/plan/flow/20261209_usage_flow_v1.md`, `docs/daily/20261209/README.md` (`origin/dev`)
