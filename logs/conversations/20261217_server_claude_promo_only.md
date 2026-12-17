# Claude를 상세페이지·카탈로그 제작에만 쓰기

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/server-claude-promo-only` / PR 번호 미정
- 이전 기록: [20261217_server_claude_switch.md](20261217_server_claude_switch.md)

## 요청
- 문제 되는 것을 걷어 내고, 상세페이지·카탈로그 제작만 Claude로 하자. 나머지는 모두 Gemini.
- 배포하려면 어떻게 해야 하는지 알려 달라.

## 결정
- 이전 PR(#478)은 `LLM_PROVIDERS=claude`이면 모든 글 AI를 Claude로 보냈다. 이번에는 `LLM_PROVIDERS`를 읽지 않고, `llm.py`의 `CLAUDE_TASKS`에 든 일만 Claude로 부른다.
- Claude로 가는 일: `copy`, `design`, `design_fresh`, `design_pick`(상세페이지), `catalog`, `catalog_fresh`(카탈로그), `promo_plan`, `promo_director`, `promo_critic`(홍보물 기획·비평), `wearing_plan`, `wearing_check`(착용 사진).
- 나머지(파일 읽기, 요약, 매칭, 검수 `review`, 문의 초안 등)는 Gemini.
- `ANTHROPIC_API_KEY`가 없으면 위 일도 Gemini로 간다.
- Vercel `LLM_PROVIDERS`는 `gemini`로 되돌렸다. 새 코드는 이 값을 읽지 않지만, 옛 코드가 다시 배포돼도 전부 Claude로 가지 않게 하려는 것이다.
- 고르지 않은 것: 검수(`review`)까지 Claude로 보내기. 모든 기능이 함께 쓰는 검수라서 "나머지는 Gemini"에 넣었다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/agent/llm.py` | `CLAUDE_TASKS`, `_claude_on(name)` |
| 수정 | `apps/server/tests/test_llm_claude.py` | 제작 일만 Claude로 가는지 시험 |
| 수정 | `README.md`, `apps/server/README.md` | 설정 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 시험 | `python -m pytest` (apps/server) | 540개 통과 |
| 배포 사이트 | Vercel | 미확인 (병합·배포 전) |

## 남은 일
- 병합 뒤 운영 배포를 만들고, 카탈로그·상세페이지를 다시 만들어 `ai_calls`에서 provider가 `claude`인지 확인한다.
