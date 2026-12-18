# apps/

실제로 실행·배포되는 앱을 둡니다. 앱 하나 = 폴더 하나입니다. 웹 3개와 AI 에이전트 서버 1개가 있습니다.

## 앱 4개

| 폴더 | 이름 | 누가 쓰나 | 하는 일 | 배포 주소 | 내 컴퓨터 |
| --- | --- | --- | --- | --- | --- |
| [web/](web/README.md) | 아이웨어 웹 | 안경 제조사(브랜드) | 자료를 올리면 AI가 제품·브랜드 정보를 채우고, 맞는 안경원을 찾고, 상세페이지·카탈로그를 만들어 보냄 | <https://4sight-eyewear.vercel.app/> | `5173` |
| [optical/](optical/README.md) | 라인업 웹 | 안경원 | 브랜드·안경 둘러보기, 찾는 안경 적기, AI 맞춤 추천, 샘플 문의·대화 | <https://4sight-optical.vercel.app/> | `5174` |
| [admin/](admin/README.md) | 관리자 웹 (운영 콘솔) | 팀 | AI 실행 기록·사용량, 데이터 정리, E2E·AI 하네스 점검 실행과 승인 | <https://4sight-admin.vercel.app/> | `8810` |
| [server/](server/README.md) | AI 에이전트 서버 | 아이웨어 웹·라인업 웹이 부름 | 파일 읽기·자료 제작·매칭·영업 에이전트, 검수 AI, 모델 호출 | 아이웨어 웹과 같은 주소의 `/ai/*` | `8000` |

```text
            ┌──────────────┐        ┌──────────────┐
            │  아이웨어 웹  │        │   라인업 웹   │
            │   apps/web   │        │ apps/optical │
            └──────┬───────┘        └──────┬───────┘
                   │  /ai/* (로그인 토큰)    │
                   ▼                       ▼
            ┌──────────────────────────────────────┐      Gemini · Claude
            │   AI 에이전트 서버  apps/server       │ ───▶ Cloudflare Workers AI
            └──────────────────┬───────────────────┘
                               │ 로그인 확인 · 호출 기록 · 매칭 결과 저장
                               ▼
            ┌──────────────────────────────────────┐
            │  Supabase (Auth · DB · Storage)      │ ◀── 관리자 웹 apps/admin
            └──────────────────────────────────────┘      (비밀 키로 읽기·정리)
```

## 무엇을 먼저 켜나

| 하고 싶은 것 | 켤 것 | 순서 |
| --- | --- | --- |
| 화면만 둘러보기 | 아이웨어 웹 또는 라인업 웹 하나 | 각 README의 "실행" |
| AI 기능까지 써 보기 | AI 서버 + 웹 | 서버 `.env`에 `GEMINI_API_KEY`, `AI_LOGIN=off` → 서버 켜기 → 웹 켜기 |
| 로그인·저장까지 | 위 + 공개 키 | `python .github/scripts/set_login_key.py apps/server/.env` (바뀐 `auth_config.js`는 커밋 안 함) |
| 운영 기록 보기 | 관리자 웹 | [admin/README.md](admin/README.md)의 "처음 설정하는 순서" |

모든 명령은 저장소 맨 위에서, Python 3.12 기준입니다 (`.python-version`).

## 배포 구조

| Vercel 프로젝트 | 앱 | 설정 파일 | Root Directory |
| --- | --- | --- | --- |
| `4sight` | 아이웨어 웹 + AI 서버 | 루트 [vercel.json](../vercel.json), [api/index.py](../api/README.md) | (비움) |
| `4sight-optical` | 라인업 웹 | [optical/vercel.json](optical/vercel.json) | `apps/optical` |
| 관리자 프로젝트 | 관리자 웹 | [admin/vercel.json](admin/vercel.json) | `apps/admin` |

셋 다 `main`이 바뀌면 Vercel Git 연동이 운영에 배포합니다. `dev → main`은 하루 3번 자동 승격됩니다.

## 키를 어디에 두나

| 키 | 둘 곳 | 두면 안 되는 곳 |
| --- | --- | --- |
| LLM 키 (Gemini, Claude), Cloudflare 토큰 | `apps/server/.env`, Vercel `4sight` | 웹 코드(`web/`, `optical/`) |
| Supabase 비밀 키, GitHub 토큰, 로봇 열쇠 | `apps/admin/.env`, Vercel 관리자 프로젝트 | 사용자 웹·AI 서버 |
| Supabase 공개 키 (`sb_publishable_`) | 각 Vercel 프로젝트 환경 변수 → 빌드 때 웹에 들어감 | (공개 값이라 브라우저에 보여도 됨) |

실제 값은 `.env`에만 두고 `.env.example`에는 이름만 적습니다. `.env`는 git에 올리지 않습니다.

## 규칙

- 앱 안의 폴더는 각 앱 README의 "폴더" 표를 따릅니다 (저장소의 "2단계까지" 규칙의 예외). 테스트는 각 앱의 `tests/`에 둡니다.
- `apps/web/public/` 폴더는 만들지 않습니다. 있으면 Vercel이 그 폴더만 배포해 첫 화면이 404가 됩니다.
- 시스템 프롬프트(`server/src/agent/prompts/`)를 바꾸는 PR은 에이전트 동작을 바꾸는 것이므로 `feat`나 `fix`로 올리고, 바뀐 응답 예시를 PR의 "수용 기준 검증"에 적습니다.
- 앱끼리 같이 쓰는 파일(로고, 로그인 설정, 분류 값 사전 `vocab.js`)은 `web/`이 원본이고, 라인업 웹·관리자 웹은 빌드 때 복사해 씁니다 (`.github/scripts/add_shared_to_*.py`). 공용 코드가 더 커지면 최상위 `packages/`를 만들지 `결정 필요`로 올립니다.
