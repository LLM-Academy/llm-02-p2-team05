# apps/server

EyeOn의 API 서버입니다. Python + FastAPI `[팀 확인 전]`. 지금은 서버가 켜졌는지 확인하는 `/health`만 있고, 안경원 추천은 다음에 붙입니다.

## 처음 한 번 (apps/server에서, PowerShell)

```powershell
python -m venv .venv
```

```powershell
.venv\Scripts\python -m pip install -r requirements-dev.txt
```

## 실행

```powershell
.venv\Scripts\python -m uvicorn src.main:app --reload
```

<http://localhost:8000/docs>를 열면 API 목록이 보입니다.

## 테스트

```powershell
.venv\Scripts\python -m pytest
```

## 환경 변수

저장소 맨 위 폴더의 `.env`에서 읽습니다. 키가 비어 있어도 서버는 켜지고, 비어 있는 이름을 알려 줍니다.

| 이름 | 쓰는 곳 |
| --- | --- |
| `ANTHROPIC_API_KEY` | Claude |
| `GEMINI_API_KEY` | Gemini, 이미지 생성 |

## 폴더

| 폴더 | 내용 |
| --- | --- |
| `src/api/` | 웹이 부르는 주소 |
| `tests/` | 테스트 |

`src/agent/prompts/`(LLM 지시문)와 `src/agent/tools/`(도구)는 안경원 추천을 만들 때 추가합니다.
