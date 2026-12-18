<div align="center">

# 🤖 AI 에이전트 서버

**두 웹이 부르는 AI 서버. 읽기·제작·매칭·영업 에이전트와 검수가 여기 있습니다**

[상태 보기](https://4sight-eyewear.vercel.app/ai/status) · [에이전트 구조](../../README.md#ai-에이전트-워크플로)

<img src="../../docs/images/readme_agents_v1.png" alt="AI 에이전트 기능 4개: 파일 읽기, 자료 제작, 양방향 AI 매칭, 영업" width="720">

</div>

## 에이전트

| 에이전트 | 주소 | 하는 일 |
| --- | --- | --- |
| 📎 파일 읽기 | `/ai/read`, `/ai/look`, `/ai/shop_read` | 소개서·사양서·사진에서 정보를 뽑고 원문 근거를 붙임 |
| 🖼️ 자료 제작 | `/ai/promo`, `/ai/design`, `/ai/chat`, `/ai/wear` | 상세페이지·카탈로그·착용샷, 말로 고치기 |
| 🤝 매칭 | `/ai/match`, `/ai/group/*`, `/ai/shop_picks` | 제품 ↔ 안경원 맞는 정도와 이유. 코드가 상한·가중치 적용 |
| 📨 영업 | `/ai/message`, `/ai/inquiry_draft`, `/ai/inquiry_digest` | 제안 글, 문의 초안, 받은 문의 정리 |
| 🔍 검수 | (모든 글 AI 뒤) | 자료에 없는 숫자·과장 표현을 거름 |

`/ai/status`를 뺀 모든 주소는 로그인이 필요하고, 하루 한 사람 100번·전체 500번까지입니다. 전체 목록은 실행 후 `/docs`.

## 로컬에서 실행

Python 3.12. `apps/server`에서 실행합니다.

```powershell
cd apps/server
python -m venv .venv
.venv\Scripts\pip install -r requirements-dev.txt
copy .env.example .env
```

`.env`에 `GEMINI_API_KEY`를 넣고 `AI_LOGIN=off`인지 확인한 뒤 켭니다.

```powershell
.venv\Scripts\python -m uvicorn src.main:app --reload
```

| 주소 | 확인 |
| --- | --- |
| <http://localhost:8000/health> | `{"status":"ok"}` |
| <http://localhost:8000/ai/status> | 어떤 키가 채워졌는지 (값은 안 보임) |
| <http://localhost:8000/docs> | API 목록 |

웹에서 쓰려면 [아이웨어 웹](../web/README.md#로컬에서-실행)(5173)이나 [라인업 웹](../optical/README.md#로컬에서-실행)(5174)을 같이 켭니다.

## 환경 변수

`.env.example`을 `.env`로 복사해 채웁니다. 배포본은 Vercel `4sight` 프로젝트 환경 변수에 같은 이름으로 넣고 Redeploy합니다.

| 이름 | 필수 | 값 얻는 곳 | 없으면 |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` (`_2`, `_3`…) | ✅ | [Google AI Studio](https://aistudio.google.com/api-keys) | 글 AI가 꺼짐 |
| `ANTHROPIC_API_KEY` | | [Claude Console](https://platform.claude.com) | 상세페이지·카탈로그 제작도 Gemini가 함 |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | | Cloudflare → Workers AI → Use REST API | 착용샷만 꺼짐 |
| `SUPABASE_URL` | | 채워져 있음 | |
| `SUPABASE_PUBLISHABLE_KEY` | 로그인 쓸 때 | Supabase → Project Settings → API Keys | 로그인 확인·기록·저장 안 됨 |
| `AI_LOGIN` | | `off` (로컬만 됨) | 로컬에서도 로그인 필요 |
| `GEMINI_MODEL_SMART`, `GEMINI_MODEL_FAST`, `GEMINI_MODEL_DESIGN`, `CLOUDFLARE_IMAGE_MODEL` | | `.env.example`의 모델 목록 | 기본 모델 |
| `EYEON_ENV_FILE` | | 다른 `.env` 파일 경로 | `apps/server/.env` → 루트 `.env` 순서로 읽음 |

- Gemini 키를 여러 개 넣으면 한 키가 한도(429)에 걸릴 때 다음 키로 넘어갑니다. 한도는 Google 프로젝트마다 세므로 다른 프로젝트의 키를 씁니다.
- Cloudflare 계정도 쉼표로 여러 개 넣을 수 있습니다 (ID와 토큰 개수가 같아야 함).
- 무료 Gemini 키에는 **지어낸 자료만** 넣습니다.
- `.env.example`의 `KAKAO_*`, `GOOGLE_*`, `TAVILY_*`, `NAVER_*` 등은 지금 서버가 읽지 않습니다.

## 시험

```powershell
.venv\Scripts\python -m pytest -q
```

가짜 AI·가짜 DB로 돕니다. 배포본 AI 답을 채점하는 **AI 하네스**(`tests/harness/`)는 관리자 웹 → 점검 또는 GitHub Actions `ai-harness.yml`로 돌립니다.

## 배포

아이웨어 웹과 같은 Vercel 프로젝트(`4sight`)입니다. 루트 [vercel.json](../../vercel.json)이 `/ai/*`, `/health`를 [api/index.py](../../api/README.md)로 보내 이 서버를 불러 씁니다.

새 Supabase에 세울 때는 SQL Editor에서 [sql/](sql/)을 실행합니다. `ai_server_v1`(로그인·사용 횟수)을 먼저, 그다음 `members_v1`(회원)과 기능별 파일, 같은 이름은 번호 순(`ai_calls_v1` → `v19`)입니다. 파일 맨 위에 앞에 실행할 파일이 적혀 있습니다. 운영 `4sight`에는 실행해 두었습니다. 전체 순서는 `[확인 필요]`.

## 폴더

| 위치 | 내용 |
| --- | --- |
| `src/api/` | 웹이 부르는 주소 |
| `src/agent/` | `prompts/` 지시문, `tools.py` 도구, `rules.py` 코드 검증, `review.py` 검수, `match.py` 매칭 점수, `llm.py` 모델 호출 |
| `sql/` | Supabase에서 한 번 실행할 SQL |
| `tests/` | 테스트, `harness/` 배포본 AI 채점, `fixtures/` 지어낸 시험 자료 |

## 관련 문서

[에이전트 마스터 v7](../../docs/agent/20261215_agent_master_v7.md) · [에이전트 구조](../../docs/agent/20261211_agent_architecture_v1.md) · [AI 안경원 매칭](../../docs/agent/20261215_shop_match_v1.md) · [브랜드·안경 추천](../../docs/agent/20261214_brand_recommend_v1.md) · [완료 점검 기준](../../docs/agent/20261215_done_criteria_v3.md) · [받아 올 키](../../docs/agent/20261211_api_keys_v1.md)
