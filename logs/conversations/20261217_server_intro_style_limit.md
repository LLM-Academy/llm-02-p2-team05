# 소개글 AI 스타일 한도를 선택지 수에 맞춤

- 날짜: 2026-12-17
- 담당: 팀 (Claude Code 작업)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/server-intro-style-limit` / PR 번호는 PR 본문 참고

## 요청
- 끊긴 버튼을 모두 찾아 먼저 고치기. 그중 안경원 소개글 AI 초안이 스타일을 5개 다 고르면 422로 실패하는 문제.

## 결정
- 서버 `IntroIn.style`의 최대 길이를 4에서 5로 늘림 (안경원 웹 선택지가 5개이고, 서버를 늘리는 쪽이 웹을 줄이는 것보다 안전).
- 고르지 않은 대안: 웹에서 4개까지만 고르게 막기 (사용자가 원한 선택을 막음).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/agent/shop_agents.py` | `IntroIn.style` max_length 4 → 5 |
| 수정 | `apps/server/tests/test_shop_agents.py` | 스타일 5개 입력 테스트 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 테스트 | `python -m pytest apps/server/tests` | 통과 (515개) |
| 실제 AI 호출로 초안이 나오는지 | - | 미확인 |

## 남은 일
- 안경원 웹의 422 안내 문구는 안경원 웹 PR에서 고침

## 출처
- `docs/research/20261217_button_map_v1.md` O7
