# apps/server

EyeOn의 API 서버입니다. Python + FastAPI `[팀 확인 전]`. 서버가 켜졌는지 확인하는 `/health`와 AI 기능 `/ai/*`가 있습니다.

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

`EYEON_ENV_FILE`에 적은 파일 → `apps/server/.env` → 저장소 맨 위 `.env` 순서로 찾아 읽습니다. 이름과 발급하는 곳은 [.env.example](.env.example)에 있습니다. 키가 비어 있어도 서버는 켜지고, 비어 있는 이름을 알려 줍니다.

| 이름 | 쓰는 곳 |
| --- | --- |
| `GEMINI_API_KEY` | 글 AI 전부 (필수) |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | 착샷 (없으면 착샷만 꺼짐) |
| `GEMINI_MODEL_SMART`, `GEMINI_MODEL_FAST`, `CLOUDFLARE_IMAGE_MODEL` | 모델을 바꿀 때만 |
| `LLM_PROVIDERS`, `GEMINI_API_KEY_2`…, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL_*` | LLM 고르기. 설정(`src/config.py`)만 있고 AI 코드와 연결 전 |
| `SUPABASE_*`, `KAKAO_*`, `GOOGLE_*` | 로그인 키 보관용. 실제 설정은 Supabase에서 함 |
| `GEMINI_IMAGE_*`, `FASHN_*`, `PHOTTA_API_KEY`, `TAVILY_API_KEY`, `NAVER_*`, `DATA_GO_KR_SERVICE_KEY` | 나중에 쓸 키. 아직 안 씀 |

무료 Gemini에는 **지어낸 자료만** 넣습니다. 실제 업체 자료와 연락처는 넣지 않습니다.

## AI 기능

| 주소 | 하는 일 |
| --- | --- |
| `GET /ai/status` | 어떤 키가 있는지 (값은 보여 주지 않음) |
| `POST /ai/read` | 파일·글에서 제품·브랜드 정보 뽑기 (PDF, DOCX, XLSX, PPTX, HWPX, TXT, CSV, 사진) |
| `POST /ai/summary` | 정보 요약 |
| `POST /ai/shops` | 판매처 추천 (웹이 보낸 후보 안에서만) |
| `POST /ai/copy` | 홍보물 글 쓰기와 검수 |
| `POST /ai/design` | 디자인 정하기 (색, 글꼴, 여백, 사진 배치) |
| `POST /ai/chat` | 말로 고치기. 기획 AI가 도구를 하나씩 골라 씀 (최대 5번, LangGraph 없이 반복문) |
| `POST /ai/message` | 판매처에 보낼 글 |
| `POST /ai/wear` | 착샷과 원본 비교 |

- 큰 모델이 20초 안에 답하지 못하면 작은 모델로 넘기고, 5분 동안 작은 모델만 씁니다 (`src/agent/llm.py`).
- **배포 전에 꼭 할 일:** `/ai`에는 로그인 확인과 횟수 제한이 없습니다. 그대로 배포하면 누구나 우리 키를 쓸 수 있습니다.

## 폴더

| 폴더 | 내용 |
| --- | --- |
| `src/api/` | 웹이 부르는 주소 |
| `src/agent/` | AI 기능. `prompts/`는 지시문, `rules.py`는 코드로 막는 규칙(없는 숫자, 과장 표현, 연락처) |
| `tests/` | 테스트 |
