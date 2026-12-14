# 중간 발표 자료 초안 (구성안·원고·예상 질문)

- 날짜: 2026-12-13
- 담당: 소형 (요청), Claude Code (클라우드)
- 도구: Claude Code (클라우드)
- 브랜치 / PR: `docs/pitch-draft-1213` / (PR 생성 후 기입)

## 요청
- 프로젝트 스레드에서 승인된 작업: 중간 발표 구성안, 원고, 예상 질문 초안을 `docs/pitch/`에 올려 PR로 넣기.
- 근거는 기획 문서와 12/11 결정 기록에서만 쓰고, 확인되지 않은 수치는 쓰지 않기.

## 결정
- 파일 위치: `docs/pitch/` (새 하위 폴더). 팀 확인 필요.
- 파일명: `outline.md`, `script.md`, `qa.md`. CLAUDE.md의 날짜 접두어 규칙은 따르지 않음 (팀 확인 필요).
- 인스타 제외는 12/11 결정(D01)을 기준으로 씀. 멘토링 권고(인스타 우선)와 다르므로 QA에 표시.
- BM과 시장 규모는 근거가 없어 `[근거 없음]`으로 표시하고 숫자 없이 씀.
- 서비스 이름은 팀 안내의 EyeOn을 씀. 프로젝트명 4SIGHT와 다르므로 `[결정 필요]`.
- 고려했지만 고르지 않은 것: 전달받은 base64 패치 적용. 파일 원본이 이 PC에 없어 긴 base64를 손으로 옮기는 과정에서 오류 위험이 커서, 프로젝트 스레드 coordinator가 보낸 파일 본문을 그대로 쓰는 쪽을 택함.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/pitch/outline.md` | 중간 발표 구성안 v1 (7장 구성) |
| 추가 | `docs/pitch/script.md` | 중간 발표 원고 v1 (장당 약 2분) |
| 추가 | `docs/pitch/qa.md` | 예상 질문 v1 (22개) |
| 추가 | `logs/conversations/20261213_pitch_draft.md` | 이 대화 기록 |
| 수정 | `docs/README.md` | 들어 있는 것 표에 `pitch/` 행 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 4개 파일 존재 | `ls docs/pitch logs/conversations` | 통과 |
| 근거 파일 경로가 저장소에 있는지 | 경로 확인 | 미확인 (이번 PR에서 검사하지 않음, 원고의 근거 경로는 coordinator가 적은 값을 그대로 씀) |
| 근거 없는 숫자 없음 | 원고·질의응답 검토 | 통과 (시장 규모 등은 `[근거 없음]`) |

## 남은 일
- 발표 전 `[결정 필요]` 항목 팀 확인 (서비스 이름, 착용샷 AI 위치, 카탈로그 범위, 성공 기준 숫자)
- 시장 규모와 BM 근거 조사
- 대구 사업체 수 출처 확인 (멘토링 발언이며 공식 통계 아님)
- 근거 경로 전수 확인 (`docs/pitch/*.md`의 `docs/...` 링크)

## 출처
- `docs/plan/service/20261211_decision_log_v1.md`, `docs/plan/service/20261211_mvp_definition_v2.md`, `docs/plan/feedback/20261211_presentation_feedback_v1.md` 등 PR 본문과 `docs/pitch/outline.md`에 적은 경로 (이 PR에서 열어 확인하지 않음)
