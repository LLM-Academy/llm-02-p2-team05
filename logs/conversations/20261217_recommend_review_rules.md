# 추천 AI 검수 기준 정리 (옛 worktree에서 옮겨 올림)

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/server-recommend-review-rules` / #488

## 요청
- 로컬 브랜치·미커밋을 dev 기준으로 정리하다가, 병합이 끝난 `feat/server-agent-planner`(PR #471) worktree에 dev에 없는 미커밋 작업이 남아 있음을 찾음.
- "PR로 올려 줘": 그 작업을 새 브랜치로 옮겨 PR로 올림.

## 결정
- 옛 브랜치에 이어 붙이지 않고 최신 `origin/dev`에서 새 브랜치를 땀. 옛 브랜치는 이미 병합되어 원격이 지워짐.
- 옛 worktree의 미커밋 변경을 패치로 떠서 그대로 적용 (`git apply -3`, 충돌 없음). 내용은 고치지 않음.
- 조사 문서(`docs/research/20261217_review_criteria_recommend_v1.md`)와 코드 수정이 같은 일이라 PR 하나로 묶음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/agent/recommend.py` | 숫자는 그 줄의 근거 값에서만 인정, 추가 금칙어, 길이 넘으면 자르지 않고 버림, 빈 제품명·제품당 1건, 중복 제거, 문구는 브랜드 전체 근거만, 검수 AI에 종류·근거 값·연결표 전달, 검수 smart 모델, 검수 사실 가림 |
| 수정 | `apps/server/src/agent/prompts/recommend.md` | 추천 대상·홍보 문구 규칙 보강 |
| 수정 | `apps/server/tests/test_promo_maker.py` | 위 규칙별 시험 7개 추가, 기존 문구 시험의 근거를 브랜드 칸으로 |
| 추가 | `docs/research/20261217_review_criteria_recommend_v1.md` | 검수 기준 점검 문서 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 추천 시험 | `python -m pytest -q tests/test_promo_maker.py` (apps/server) | 통과 (27개) |
| 서버 전체 시험 | `python -m pytest -q` (apps/server) | 통과 (547개) |
| 실제 Gemini로 추천·검수 돌려 보기 | - | 미확인 |

## 남은 일
- 실제 AI로 추천을 돌려 버려지는 줄이 너무 많지 않은지 확인 `[미검증]`.
- 검수 AI에 보내는 줄의 근거 값도 가리도록 고침 (커밋 후 보안 검토 지적 반영, 시험에 확인 한 줄 추가).
- 다른 검수 호출도 사실을 가리지 않고 보내는지 `[확인 필요]` (문서 2절 #11).

## 출처
- `apps/server/src/agent/recommend.py`, `rules.py`, `review.py`, `tasks.py`의 `BRAND_HOW`
