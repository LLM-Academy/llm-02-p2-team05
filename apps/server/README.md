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
| `GEMINI_MODEL_SMART`, `GEMINI_MODEL_FAST`, `GEMINI_MODEL_DESIGN`(디자인만), `CLOUDFLARE_IMAGE_MODEL` | 모델을 바꿀 때만 |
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
| `POST /ai/design` | 상세페이지 디자인 만들기 (색·글꼴과 새 배치 HTML·CSS). 글과 사진은 빈자리만 받고 화면이 채움 |
| `POST /ai/chat` | 말로 고치기. 기획 AI가 도구를 하나씩 골라 씀 (최대 5번, LangGraph 없이 반복문) |
| `POST /ai/message` | 판매처에 보낼 글 |
| `POST /ai/wear` | 착샷과 원본 비교 |

- 큰 모델이 20초 안에 답하지 못하면 작은 모델로 넘기고, 5분 동안 작은 모델만 씁니다 (`src/agent/llm.py`).
- 디자인은 `gemini-3.8-flash`, `3.6-flash`, `3.5-flash`, `3.5-flash-lite` 차례로 묻고(한 번에 45초까지), 쓸 수 있는 첫 답을 씁니다. 스크립트나 바깥 주소가 든 답은 버립니다.
- `/ai/status`를 뺀 모든 `/ai`는 로그인해야 쓸 수 있고, 하루 한 사람 100번, 모두 합쳐 500번까지입니다 `[결정 필요]`. 횟수는 `sql/ai_server_v1.sql`에서 바꿉니다.
- 내 컴퓨터에서 로그인 없이 시험하려면 `.env`에 `AI_LOGIN=off`를 넣습니다. Vercel에서는 off여도 로그인을 확인합니다.
- Vercel은 요청 한 번에 4.5MB까지만 받습니다. 4MB가 넘는 파일은 웹이 Supabase(`ai-uploads`)에 올리고 서버가 가져와 읽은 뒤 지웁니다.

## 배포 (Vercel)

웹과 다른 Vercel 프로젝트에 올립니다. `main`에 들어가면 `.github/workflows/deploy-server.yml`이 배포합니다. 아래는 사람이 한 번만 합니다.

1. Supabase `4sight` → SQL Editor에서 [sql/ai_server_v1.sql](sql/ai_server_v1.sql) 전체를 실행합니다.
2. 웹과 같은 Vercel 팀에 빈 프로젝트를 하나 만듭니다 (예: `4sight-ai`). Root Directory는 비워 둡니다.
3. 그 프로젝트의 환경 변수(Production)에 `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`을 넣습니다. 비밀 키는 **웹 프로젝트에 넣지 않습니다.**
4. GitHub Secrets에 `VERCEL_SERVER_PROJECT_ID`(새 프로젝트의 Project ID)를 넣습니다.
5. Actions → "AI 서버 배포 (Vercel)" → Run workflow(`main`). 끝나면 `<서버 주소>/health`가 열리는지 봅니다. 로그인 화면이 나오면 Deployment Protection을 확인합니다.
6. **웹** Vercel 프로젝트의 환경 변수에 `AI_SERVER_URL`(`https://...vercel.app`, Sensitive 끔, Production만)을 넣고 "웹 배포 (Vercel)"을 다시 실행합니다.

PR 미리보기 주소에서는 AI가 꺼져 있습니다 (서버가 운영 주소와 localhost만 허용).

## 폴더

| 폴더 | 내용 |
| --- | --- |
| `src/api/` | 웹이 부르는 주소 |
| `src/agent/` | AI 기능. `prompts/`는 지시문, `rules.py`는 코드로 막는 규칙(없는 숫자, 과장 표현, 연락처) |
| `src/supabase.py` | 로그인·사용 횟수 확인, 큰 파일 가져오기 |
| `sql/` | Supabase에서 한 번 실행할 SQL |
| `main.py`, `vercel.json` | Vercel 배포용 |
| `tests/` | 테스트 |
