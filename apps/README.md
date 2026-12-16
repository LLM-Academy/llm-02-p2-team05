# apps/

실제로 실행·배포되는 앱을 둡니다. 앱 하나 = 폴더 하나입니다.

근거: Turborepo 문서 "Structuring a repository" — 앱과 서비스는 `apps/`, 그 밖의 공용 코드는 `packages/`로 나누기를 권장.

## 하위 폴더

| 폴더 | 내용 | 상태 |
| --- | --- | --- |
| `web/` | 웹페이지 (화면). 사용자가 브라우저에서 보는 부분과 에이전트 대화 화면 | `css/`·`js/`(화면 스타일·스크립트. 첫 화면 모양은 `css/home.css`), `assets/`(로고·파비콘, 첫 화면 사진 `hero_light.jpg`·`brand_temple.jpg`·`end_light.jpg`와 손글씨 `eyeon_script.webp`, 결과물 예시 그림 `result_*.png`. `favicon.ico`만 바로 아래), `templates/`(상세페이지 틀 v0, 시연 데이터, `mockups/` 디자인 시안 3종), 첫 화면 `index.html`은 EyeOn 웹사이트 시안(검정 안경 사진 첫 화면과 결과물 예시·EyeOn 소개 구역, EyeOn 소개, 가입·로그인, 관리자, 브랜드 정보 카드 입력, 브랜드 홈페이지, 이전 `studio.html`)이고, 긴 상세페이지와 디자인 `js/detail.js`, AI가 짠 상세페이지 배치 `js/free.js`, AI 연결 `js/ai.js`(파일 읽기, 추천, 글, 착샷. 서버가 꺼져 있으면 시안으로 동작), 착샷용 가상 모델 사진 `assets/models/`, 왼쪽 메뉴와 내 제품·상세페이지 목록 `js/menu.js`, 카탈로그 `js/catalog.js`, 안경원 도매몰 미리보기·올리기 `js/mall_link.js`, 로그인 `js/auth.js`·`js/auth_config.js`(Supabase 방식. 주소·키가 비어 있어 아직 시안으로 동작), 한눈에 보기 `screens.html`. 이전 소개 한 장은 `archive/apps_web/index.html`. Vercel 배포 시험용. 배포본 e2e는 `tests/e2e/`(Playwright, GitHub Actions `e2e.yml`). 프레임워크는 [결정 필요] |
| `optical/` | 안경원 사장님이 보는 웹페이지. `web/`과 따로 배포 | 로그인과 내 페이지(매장 정보), 브랜드·안경 둘러보기(예시 값), 받은 제안과 샘플 문의. 로고·파비콘·로그인 설정은 배포할 때 `web/`에서 복사. 설명: [optical/README.md](optical/README.md) |
| `admin/` | 개발자용 관리자 앱. AI 호출 기록·사용량, 데이터 관리, 테스트(e2e·AI 하네스) 실행. 사용자 웹과 따로 배포 | FastAPI가 화면(`web/`)과 `/api`를 함께 냄. Supabase 비밀 키와 GitHub 토큰은 이 앱에만 둠. 배포 전. 설명: [admin/README.md](admin/README.md) |
| `server/` | API 서버와 AI 에이전트. LLM 호출, 도구(tool) 실행, 키 관리 | FastAPI. `/health`와 AI 기능 `/ai/*` (파일 읽기, 요약, 판매처 추천, 글, 디자인, 말로 고치기, 보낼 글, 착샷. 로그인해야 쓸 수 있음). 웹과 같은 Vercel 프로젝트로 배포 준비됨, 운영 배포 전. 서버 언어는 팀 확인 전 `[결정 필요]` |

## 앱 안의 구조 (권장)

```
apps/web/
├── README.md        실행 방법, 환경 변수 목록
├── .env.example     필요한 환경 변수 이름 (값은 비움)
├── public/          화면에 쓰는 이미지·아이콘 등 정적 파일
├── src/             화면 코드 (페이지, 컴포넌트)
└── tests/

apps/server/
├── README.md
├── .env.example
├── src/
│   ├── api/         웹이 부르는 API
│   └── agent/       AI 에이전트
│       ├── prompts/    시스템 프롬프트 (코드 안 문자열이 아니라 파일로)
│       └── tools/      에이전트가 부르는 도구
└── tests/
```

- 앱 내부 폴더는 프레임워크가 정한 구조를 따르므로 "2단계까지" 규칙의 예외입니다. 프레임워크 기본 구조와 위 권장이 다르면 프레임워크를 따릅니다.
- 프레임워크 초기화 도구(예: `create-next-app`)가 만든 README가 있으면, 위 내용(실행 방법, 환경 변수)으로 고쳐 씁니다.

## 규칙

- **LLM API 키는 서버 쪽에만 둡니다.** 브라우저로 내려가는 웹 코드에 키를 넣지 않습니다. 웹은 서버 API를 거쳐 에이전트를 부릅니다.
- 실제 키는 `.env`에 두고 `.env.example`에는 이름만 적습니다. `.env`는 git에 올리지 않습니다.
- 시스템 프롬프트를 바꾸는 PR은 에이전트 동작을 바꾸는 것이므로 `feat`나 `fix`로 올리고, 바뀐 응답 예시를 PR의 "수용 기준 검증"에 적습니다.
- 두 앱이 같이 쓰는 코드(타입, 공용 함수)가 생기면 최상위 `packages/`를 만들지 `결정 필요`로 올립니다.
