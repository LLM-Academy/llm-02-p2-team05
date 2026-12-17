# 서버 글 AI를 Claude로 바꾸기

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/server-claude-switch` / PR 번호 미정

## 요청
- 배포 사이트에서 카탈로그 만들기의 글·착용 사진·디자인이 모두 실패함. 원인을 찾아 달라.
- Claude로 바꾸자. 높은 일은 Sonnet, 나머지는 Haiku. 글과 디자인에 기다리는 시간도 늘려 달라.

## 결정
- 원인: Vercel 서버 로그와 Supabase `ai_calls`에서 Gemini 호출이 모델과 상관없이 `400 API key not valid`로 실패했다. `GEMINI_API_KEY`가 2026-12-17 05:23(KST)쯤 바뀐 뒤부터다. 착용 사진은 그림은 만들어졌지만, 원본과 같은지 보는 Gemini 확인이 실패해 넣지 않았다.
- `src/agent/llm.py`의 `ask()` 하나만 고쳤다. 모든 글 AI가 이 함수를 거치므로 한 곳만 바꾸면 된다. `LLM_PROVIDERS` 맨 앞이 `claude`이고 `ANTHROPIC_API_KEY`가 있으면 Claude를 부른다. 높은 일(`smart`)과 디자인은 `claude-sonnet-5-5`, 나머지는 `claude-haiku-5-5`를 쓴다.
- Claude는 공식 Python SDK(`anthropic`)로 부르고, 스트리밍과 구조화 출력(JSON Schema)을 쓴다. Sonnet에는 거절됐을 때 다른 모델로 이어 답하는 서버 측 fallback을 켰다.
- 기다리는 시간: 빠른 일 90초, 높은 일 150초, 디자인 240초. 웹 요청 제한은 240초에서 295초로 늘렸다 (서버 함수 제한은 300초).
- 디자인 답이 검사에 걸리면 한 번 더 부른다. Gemini 때 다음 모델로 다시 묻던 방식을 대신한다.
- Vercel에 있는 `CLAUDE_MODEL_*` 환경 변수는 값을 확인할 수 없어서 읽지 않는다. 사용자가 말한 Sonnet·Haiku로 고정했다.
- 고르지 않은 것:
  - Gemini 키만 바꾸기: 더 빠르지만 사용자가 Claude 전환을 골랐다.
  - 400 키 오류 때 예비 키로 넘기기: 이번에는 하지 않았다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/agent/llm.py` | Claude 호출(`_claude`), JSON Schema 변환, 사진·PDF 변환, 기다리는 시간 |
| 수정 | `apps/server/requirements.txt`, `requirements.txt` | `anthropic==1.17.0` |
| 수정 | `apps/web/js/ai.js` | 서버 요청 제한 240초 → 295초 |
| 추가 | `apps/server/tests/test_llm_claude.py` | 변환과 켜짐 조건 시험 3개 |
| 수정 | `README.md`, `apps/server/README.md` | Claude 설정과 확인 결과 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 시험 | `python -m pytest` (apps/server) | 540개 통과 |
| Haiku 요약 | 로컬 키로 실제 호출 | 통과 (4초) |
| Sonnet 요약 | 로컬 키로 실제 호출 | 통과 (3초) |
| 사진 입력 | 로컬 키로 실제 호출 | 통과 |
| 디자인 HTML | `tasks.design` 실제 호출 3번 | 3번 모두 검사 통과 (12~16초) |
| 배포 사이트 | Vercel | 미확인 (병합·배포 전) |

## 남은 일
- Vercel `4sight` 프로젝트 Production에 `LLM_PROVIDERS=claude`를 넣고 다시 배포한다. 값을 넣기 전까지는 Gemini를 부른다.
- 배포 뒤 카탈로그 만들기를 다시 시험한다.
- Claude는 유료다. 호출량을 `ai_calls`에서 본다.
