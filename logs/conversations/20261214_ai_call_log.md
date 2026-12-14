# AI 호출 기록 남기기 (관리자 앱 1단계)

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `feat/server-ai-call-log` / PR 번호는 올린 뒤 확인

## 요청
- 개발자용 관리자 앱 기획(`docs/plan/20261214_admin_page_needs_v1.md`, PR #198)을 구현하자. 범위는 전부(AI 기록, 데이터 관리, 테스트 실행).
- 저장소 규칙(작업 하나 = PR 하나)에 따라 세 PR로 나눔. 이 PR은 ① AI 호출 기록.

## 결정
- AI를 부를 때마다(다시 묻기 포함) 한 줄. 요청 안에서 모아 두었다가 요청이 끝날 때 Supabase에 한 번에 보냄 (시도마다 보내면 응답이 느려짐).
- 흘려보내는 응답(`/ai/copy`, `/design`, `/chat`, `/wear`)은 마지막 줄(done/error)을 보내기 **전에** 기록을 보냄. 응답이 끝난 뒤에는 Vercel 함수가 멈출 수 있어서 `[확인 필요]`.
- 비밀 키 없이 사용자 토큰으로 RPC `log_ai_call()`을 부름 (D1 제안, 지금 `use_ai()`와 같은 방식). 사용자 id는 Supabase가 토큰으로 정함.
- 직접 RPC를 불러 가짜 줄을 넣는 것을 줄이려고 "오늘 AI를 쓴 사람만, 한 번에 50줄"로 막음. 완전히 막지는 못함 (SQL 주석에 한계로 적음).
- 사용자가 넣은 글과 AI 답은 남기지 않음 (D2 제안). 오류는 사용자에게 보인 문구만.
- 기록을 남기지 못해도 AI 답은 막지 않고 경고 로그만.
- 지시문 해시(12자)를 남겨 지시문을 고치기 전·후를 비교할 수 있게 함.
- 테스트 가짜 함수(`_gemini`를 바꿔 끼우는 기존 테스트)를 깨지 않으려고 `_gemini`의 인자는 바꾸지 않고, 지시문 이름은 ContextVar로 넘김.
- 고르지 않은 것: 서버에 Supabase 비밀 키를 두고 표에 바로 쓰기 → 사용자 쪽 서버에 강한 키를 두지 않기로 한 기획과 어긋남.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/agent/calls.py` | 기록 모으기 (요청 묶음 id, 한 요청 50줄까지) |
| 수정 | `apps/server/src/agent/llm.py` | `_gemini`·`_gemini_live`·`draw`에서 시도마다 결과·시간·토큰 기록, 디자인의 쓸 수 없는 답은 low_quality |
| 수정 | `apps/server/src/api/ai.py` | 요청마다 기록 시작, 끝날 때 보냄 |
| 수정 | `apps/server/src/supabase.py` | `token_of`, `save_calls` |
| 추가 | `apps/server/sql/ai_calls_v1.sql` | `ai_calls` 표와 `log_ai_call()` |
| 추가 | `apps/server/tests/test_calls.py` | 기록 테스트 13개 |
| 수정 | `README.md`, `apps/server/README.md` | 기능 표, SQL 실행 순서 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 기존 테스트가 깨지지 않음, 새 테스트 통과 | `python -m pytest -q` (apps/server) | 통과 (101개) |
| SQL이 Supabase에서 실행됨, 실제 요청에서 줄이 쌓임 | Supabase에서 실행하지 않음 | 미확인 |
| Gemini 응답의 `usageMetadata`로 토큰 수가 들어옴 | 실제 Gemini를 부르지 않음 (가짜 응답으로만) | 미확인 |

## 남은 일
- 사람이 Supabase SQL Editor에서 `apps/server/sql/ai_calls_v1.sql` 실행.
- ② 관리자 앱, ③ e2e·AI 하네스는 다른 PR.
- 오래된 기록 지우기(보관 30일, D3)는 관리자 앱의 정리 작업에서.

## 출처
- `apps/server/src/agent/llm.py`, `apps/server/src/api/ai.py`, `apps/server/src/supabase.py`, `apps/server/sql/ai_server_v1.sql`
- `docs/plan/20261214_admin_page_needs_v1.md` (PR #198)
