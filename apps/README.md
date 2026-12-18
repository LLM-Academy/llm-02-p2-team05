<div align="center">

# apps

**EyeOn을 이루는 웹 3개와 AI 에이전트 서버**

<img src="../docs/images/readme_service_structure_v1.png" alt="서비스 구조: 아이웨어 웹·라인업 웹·운영 콘솔이 AI 에이전트 서버와 통합 데이터베이스(Supabase)를 함께 씀" width="760">

</div>

## 앱 4개

| 폴더 | 앱 | 누가 | 하는 일 | 주소 | 로컬 |
| --- | --- | --- | --- | --- | --- |
| [web/](web/README.md) | 👓 아이웨어 웹 | 제조사 | 정보 등록, 안경원 매칭, 홍보물 제작·발송 | [4sight-eyewear](https://4sight-eyewear.vercel.app/) | 5173 |
| [optical/](optical/README.md) | 🏪 라인업 웹 | 안경원 | 브랜드·안경 둘러보기, AI 추천, 샘플 문의 | [4sight-optical](https://4sight-optical.vercel.app/) | 5174 |
| [admin/](admin/README.md) | 🛠️ 관리자 웹 | 팀 | AI 실행 기록, 데이터 정리, 품질 점검 | [4sight-admin](https://4sight-admin.vercel.app/) | 8810 |
| [server/](server/README.md) | 🤖 AI 서버 | 두 웹이 부름 | 읽기·제작·매칭·영업 에이전트, 검수 | 아이웨어 웹 주소의 `/ai/*` | 8000 |

## 로컬에서 한 번에 켜기

Python 3.12, 저장소 맨 위 기준. 창 3개에서 하나씩 켭니다.

```powershell
cd apps/server; python -m venv .venv; .venv\Scripts\pip install -r requirements-dev.txt; copy .env.example .env
```

`apps/server/.env`에 `GEMINI_API_KEY`를 넣은 뒤:

| 창 | 명령 | 주소 |
| --- | --- | --- |
| 1. AI 서버 | `cd apps/server; .venv\Scripts\python -m uvicorn src.main:app --reload` | <http://localhost:8000/docs> |
| 2. 아이웨어 웹 | `python -m http.server 5173 --directory apps/web` | <http://localhost:5173> |
| 3. 라인업 웹 | `python .github/scripts/add_shared_to_optical.py; python -m http.server 5174 --directory apps/optical` | <http://localhost:5174> |

로그인까지 쓰려면 웹을 켜기 전에 `python .github/scripts/set_login_key.py apps/server/.env`를 한 번 실행합니다 (바뀐 `apps/web/js/auth_config.js`는 커밋 안 함). 관리자 웹은 [admin/README.md](admin/README.md#로컬에서-실행)를 따릅니다.

## 환경 변수는 어디에

| 앱 | 파일 | 꼭 필요한 것 | 전체 표 |
| --- | --- | --- | --- |
| AI 서버 | `server/.env`, Vercel `4sight` | `GEMINI_API_KEY` | [server](server/README.md#환경-변수) |
| 관리자 웹 | `admin/.env`, Vercel 관리자 프로젝트 | `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | [admin](admin/README.md#환경-변수) |
| 아이웨어 웹 | Vercel `4sight` | `SUPABASE_PUBLISHABLE_KEY` (공개 키) | [web](web/README.md#환경-변수) |
| 라인업 웹 | Vercel `4sight-optical` | `SUPABASE_PUBLISHABLE_KEY` (공개 키) | [optical](optical/README.md#환경-변수) |

LLM 키는 AI 서버에만, Supabase 비밀 키는 관리자 웹에만 둡니다. 웹 코드(`web/`, `optical/`)에는 비밀 키를 넣지 않고, `.env`는 git에 올리지 않습니다.
