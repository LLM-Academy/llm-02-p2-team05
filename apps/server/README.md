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

`/ai/status`를 뺀 모든 주소는 로그인이 필요합니다. 전체 목록은 실행 후 `/docs`에서 봅니다.

## 실행

```powershell
cd apps/server
python -m venv .venv
.venv\Scripts\pip install -r requirements-dev.txt
copy .env.example .env
.venv\Scripts\python -m uvicorn src.main:app --reload
```

<http://localhost:8000/docs> 에서 API 목록을 봅니다. 테스트는 `.venv\Scripts\python -m pytest -q` (실제 AI는 부르지 않음).

## 환경 변수

| 이름 | 필수 | 값 얻는 곳 | 없으면 |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` (`_2`, `_3`…) | ✅ | [Google AI Studio](https://aistudio.google.com/api-keys) | 글 AI가 꺼짐 |
| `ANTHROPIC_API_KEY` | 선택 | [Claude Console](https://platform.claude.com) | 상세페이지·카탈로그도 Gemini가 함 |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | 선택 | Cloudflare → Workers AI | 착용샷만 꺼짐 |
| `SUPABASE_PUBLISHABLE_KEY` | 로그인 쓸 때 | Supabase → API Keys | 로그인·기록 안 됨 |
| `AI_LOGIN` | 선택 | `off` | 로컬에서도 로그인 필요 |

무료 Gemini 키에는 **지어낸 자료만** 넣습니다. 배포본은 Vercel `4sight` 프로젝트 환경 변수에 같은 이름으로 넣습니다.

## 폴더

| 위치 | 내용 |
| --- | --- |
| `src/api/` | 웹이 부르는 주소 |
| `src/agent/` | 에이전트: `prompts/` 지시문, `tools.py` 도구, `rules.py` 코드 검증, `review.py` 검수, `match.py` 매칭 점수, `llm.py` 모델 호출 |
| `sql/` | Supabase에서 한 번 실행할 SQL |
| `tests/` | 테스트, `harness/` 배포본 AI 채점 |

배포는 아이웨어 웹과 같은 Vercel 프로젝트(`4sight`)로, 루트 [vercel.json](../../vercel.json)과 [api/index.py](../../api/README.md)가 이 서버를 불러 씁니다.
