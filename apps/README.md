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

## 키는 어디에

| 키 | 두는 곳 |
| --- | --- |
| Gemini·Claude·Cloudflare 키 | `server/.env`, Vercel `4sight` |
| Supabase 비밀 키, GitHub 토큰 | `admin/.env`, Vercel 관리자 프로젝트 |
| Supabase 공개 키 | 각 Vercel 프로젝트 (빌드 때 웹에 들어감) |

웹 코드(`web/`, `optical/`)에는 비밀 키를 넣지 않습니다. `.env`는 git에 올리지 않고 `.env.example`에 이름만 둡니다.
