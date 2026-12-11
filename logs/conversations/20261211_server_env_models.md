# 서버 환경 변수와 LLM별 모델 정리

- 날짜: 2026-12-11
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `chore/server-env-and-models` / (PR 번호는 열린 뒤 기록)

## 요청
- Gemini를 고르면 Gemini 모델, Claude를 고르면 Claude 모델을 쓰도록 `.env`를 다시 정리한다. 우선 Gemini를 무료로 쓴다.
- 쓸 수 있는 다른 모델도 적는다. 이미지는 Cloudflare 같은 무료부터 쓰고 그다음 유료로 간다.

## 결정
- `.env.example`을 `apps/server/`로 옮김. 키를 쓰는 곳이 서버뿐이기 때문.
- `LLM_PROVIDERS`의 기본은 `gemini`(무료). 글의 질이 중요한 AI 4개는 `SMART`, 나머지 10개는 `FAST` 모델.
- 먼저 병합된 AI 코드(#151)의 `EYEON_ENV_FILE`과 맨 위 폴더 `.env` 읽기는 그대로 둠.
- 설정 함수만 넣고 AI 코드(`llm.py`)와는 아직 연결하지 않음. 별도 작업으로 나눔.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동 | `.env.example` → `apps/server/.env.example` | 키와 모델 설명 추가 |
| 추가 | `docs/agent/20261211_api_keys_v1.md` | 받아 올 키 목록과 요금 |
| 수정 | `apps/server/src/config.py`, `apps/server/tests/test_server.py` | LLM·모델 고르기 |
| 수정 | `apps/server/README.md`, `docs/README.md` | 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 테스트 | `pytest` (최신 `dev` 기준) | 통과 |
| 실제 키로 각 API 호출 | - | 미확인 |

## 남은 일
- `docs/spec/20261211_login_v1.md`의 "루트 `.env.example`"을 새 위치로 고치기 (같은 문서를 고치는 #152 병합 뒤)
- `llm.py`가 `model_for`, `gemini_keys`를 쓰도록 연결
- `/ai`의 로그인 확인과 횟수 제한 (서버 배포 전)

## 출처
- [docs/agent/20261211_api_keys_v1.md](../../docs/agent/20261211_api_keys_v1.md)의 "출처"
