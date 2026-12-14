# 착샷 Cloudflare 계정 돌려 쓰기

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/server-cloudflare-key-rotation` / (PR 열면 채움)

## 요청
- 에이전트에 키 여러 개를 돌려 쓰는 기능이 있는지 확인 → Gemini 글 AI만 있음 확인
- 이미지(착샷)도 같은 방식으로 해 달라. 키는 쉼표로 여러 개 넣어 둠

## 결정
- 착샷은 Cloudflare Workers AI를 씀. `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`에 쉼표 개수가 맞게 들어 있어서 이 둘을 대상으로 함 (`GEMINI_IMAGE_API_KEY`는 아직 안 쓰는 키라서 제외)
- 짝은 같은 순서끼리 맞춤. 개수가 다르면 착샷을 만들지 않고 이유를 알림 (엉뚱한 계정 호출 방지)
- 429를 받은 계정은 60초 쉬고 다음 계정으로 다시 부름. 다시 부른 것은 횟수에 넣지 않음 (Gemini와 같은 규칙)
- 요청마다 번갈아 쓰는 라운드 로빈은 하지 않음 (Gemini 방식과 맞춤)
- Gemini `_pick_key`는 공용 `_pick`으로 빼서 동작 그대로 둠

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/config.py` | `cloudflare_pairs()` 추가 (쉼표 나눔, 짝 맞춤) |
| 수정 | `apps/server/src/agent/llm.py` | `_pick` 공용화, `draw()`에 계정 돌려 쓰기 |
| 수정 | `apps/server/tests/test_calls.py` | 429 시 다음 계정, 개수 불일치 테스트 추가 |
| 수정 | `apps/server/README.md` | 착샷 계정 규칙 적음 |
| 수정 | `apps/server/.env.example` | 쉼표 규칙 주석 |
| 수정 | `README.md` | 기능 표 "AI 키 넘기기" 행 갱신 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 전체 테스트 (추가 Gemini 키 없음) | `apps/server`에서 pytest (171개) | 통과 |
| 서버 전체 테스트 (로컬 `.env`의 `GEMINI_API_KEY_2`, `_3` 그대로) | 같은 명령 | 3개 실패. 테스트가 키 하나를 가정하는데 `.env`의 추가 키가 섞임. 이번 변경과 무관한 기존 테스트 격리 문제 |
| 착샷 계정 429 → 다음 계정 | 단위 테스트 `test_draw_hands_a_rate_limited_account_to_the_next` | 통과 |
| 쉼표 개수 불일치 | 단위 테스트 `test_draw_says_when_comma_counts_differ` | 통과 |
| 실제 Cloudflare 호출 | 미확인 (키 값 노출 없이 실행하지 않음) | 미확인 |

## 남은 일
- 테스트 격리: `GEMINI_API_KEY_2`, `_3`을 테스트마다 비우는 장치 추가 (별도 PR 후보)
- 실제 Cloudflare 여러 계정으로 429 전환을 한 번 확인 `[확인 필요]`
- `GEMINI_IMAGE_API_KEY`는 아직 쓰지 않음 (나중에 쓰면 같은 방식 검토)

## 출처
- 코드: `apps/server/src/agent/llm.py`, `apps/server/src/config.py`
- 설정 이름과 쉼표 개수: 로컬 `apps/server/.env`를 값 없이 이름과 쉼표 수만 확인
