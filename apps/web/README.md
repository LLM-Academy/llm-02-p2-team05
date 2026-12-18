# apps/web — 아이웨어 웹 (제조사용)

안경 제조사(브랜드)가 쓰는 웹입니다. 제품 정보를 올리면 AI가 읽어 채우고, 맞는 안경원을 찾고, 상세페이지·카탈로그를 만들어 안경원에 보냅니다.

| | |
| --- | --- |
| 배포 주소 | <https://4sight-eyewear.vercel.app/> |
| 로그인 없이 보기 | <https://4sight-eyewear.vercel.app/screens.html> (화면 모음) |
| 만든 방식 | 빌드 없는 HTML·CSS·JavaScript (프레임워크 없음). 3D 예시 안경만 three.js(CDN) |
| AI | 같은 주소의 AI 에이전트 서버(`/ai/*`, 코드는 [apps/server](../server/README.md))를 부름 |
| 데이터 | Supabase (로그인, 브랜드·제품·작업 저장, 제안·문의·대화) |

## 화면과 하는 일

왼쪽 메뉴 순서대로입니다.

| 메뉴 | 하는 일 | 주요 파일 |
| --- | --- | --- |
| 내 브랜드 › 브랜드 정보 | 회사 소개서·카탈로그를 올리면 AI가 브랜드 칸을 채움. 근거 문장을 보고 고른 것만 채움 | `js/inputs.js`, `js/brand_ideas.js`, `js/brand_profile.js` |
| 내 브랜드 › 제품 정보 | 사양서·사진을 올리면 제품 칸을 채움. 파일 하나에 제품이 여럿이면 하나씩 등록 | `js/inputs.js`, `js/catalog_bulk.js`, `js/drop.js` |
| AI 매칭 › 안경원 매칭 | 제품 하나를 골라 맞는 안경원 순위와 이유를 봄 | `js/match.js` |
| AI 매칭 › 그룹 | 비슷한 안경원을 묶은 그룹을 승인 | `js/groups.js` |
| 홍보물 만들기 › 카탈로그 | 그룹마다 한 권. 인쇄용 PDF, 메일용 PNG | `js/catalog*.js`, `js/promo_group.js` |
| 홍보물 만들기 › 상세페이지 | 제품마다 한 장. AI가 디자인을 짜고, 채팅창에 말로 고침 | `js/page_list.js`, `js/detail.js`, `js/free.js`, `js/editor.js`, `js/live.js` |
| 홍보물 만들기 › 착용샷 | 제품 사진으로 착용 사진을 그림 | `js/ai.js`, `js/eyewear3d.js` |
| 홍보하기 | 받을 안경원과 보낼 글·파일을 확인해 보냄. 짧은 링크, Gmail 임시보관함 만들기 | `js/send_flow.js`, `js/share_link.js`, `js/flow.js` |
| 라인업 등록 | 라인업 웹(안경원용) 브랜드관에 제품을 올리고 내림. 미리보기는 라인업 웹을 불러 보여 줌 | `js/mall_link.js`, `js/mall_brand.js` |
| 내 작업실 | 내 제품, 만든 홍보물, 받은 문의·대화·견적서, 홍보 결과, 판매 현황 | `js/screens.js`, `js/chat.js`, `js/quote_doc.js`, `js/promo_dash.js`, `js/sales_dash.js` |

공용: `js/ai.js`(AI 서버 부르기), `js/auth.js`·`js/auth_config.js`(로그인), `js/cloud_save.js`(작업 자동 저장), `js/vocab.js`(라인업 웹과 같이 쓰는 분류 값), `js/track.js`(화면 방문 기록, 관리자 웹에서 봄).

## 내 컴퓨터에서 실행

저장소 맨 위에서 실행하고 <http://localhost:5173/>을 엽니다.

```powershell
python -m http.server 5173 --directory apps/web
```

- **AI를 쓰려면** AI 서버를 같이 켭니다 ([apps/server](../server/README.md#내-컴퓨터에서-실행)). 웹은 내 컴퓨터에서 `http://localhost:8000`을 부르고, 다른 번호로 켰으면 주소 끝에 `?ai=8001`을 붙입니다.
- **로그인을 쓰려면** 공개 키를 넣습니다. 비어 있으면 로그인 화면이 시안으로 동작합니다(바로 작업실로 들어감).

  ```powershell
  python .github/scripts/set_login_key.py apps/server/.env
  ```

  이 명령이 `js/auth_config.js`의 `key`를 채웁니다. **이 변경은 커밋하지 않습니다.**
- **라인업 등록 미리보기**는 라인업 웹을 5174로 함께 켜야 보입니다 ([apps/optical](../optical/README.md#실행)).
- 사진·글꼴·3D 안경·QR은 인터넷이 있어야 나옵니다.

## 설정 값

웹은 환경 변수를 직접 읽지 못해서, 브라우저에 보여도 되는 **공개 값만** `js/auth_config.js`에 둡니다. 비밀 키(Supabase secret, LLM 키, 카카오·Google Client Secret)는 절대 넣지 않습니다.

| 값 | 어디에 | 내용 |
| --- | --- | --- |
| `url` | `js/auth_config.js` | Supabase 프로젝트 주소 (적혀 있음) |
| `key` | Vercel 환경 변수 `SUPABASE_PUBLISHABLE_KEY` | 공개 키(`sb_publishable_`). 배포할 때 빌드 명령이 `auth_config.js`에 채움 |
| `googleClientId` | `js/auth_config.js` | Gmail 임시보관함 만들기용 OAuth 클라이언트 ID(공개 값). 비우면 그 버튼만 꺼짐 ([설정](../../docs/spec/20261215_gmail_draft_v1.md)) |

## 데이터 (Supabase)

기능마다 필요한 표는 [apps/server/sql/](../server/sql/)에 있고, 실행 순서는 [apps/server README의 배포](../server/README.md#배포-vercel)에 있습니다. 표가 없으면 그 기능만 "준비 중"으로 안내하거나 예시 값으로 보여 줍니다.

## 배포

AI 서버와 **같은 Vercel 프로젝트(`4sight`)** 로 배포합니다. 설정은 저장소 맨 위 [vercel.json](../../vercel.json)에 있습니다.

- 빌드: `set_login_key.py -`가 Vercel 환경 변수의 공개 키를 `auth_config.js`에 넣음
- 출력 폴더: `apps/web` (이 폴더가 그대로 사이트가 됨)
- `/ai/*`, `/health`는 [api/index.py](../../api/README.md)로 넘어가 AI 서버가 받음
- `main`이 바뀌면 Vercel Git 연동이 운영에 배포합니다. PR마다 미리보기 주소가 생기지만 AI 키가 없어 AI는 꺼져 있습니다.
- `apps/web/public/` 폴더는 만들지 않습니다. 있으면 Vercel이 그 폴더만 배포해 첫 화면이 404가 됩니다.

## 시험

| 종류 | 실행 | 내용 |
| --- | --- | --- |
| 화면 시험 (로컬) | `pip install -r apps/web/tests/e2e/requirements.txt`, `python -m playwright install chromium` 뒤 `python -m pytest apps/web/tests/local` | 이 폴더를 정적 서버로 열고 대화방·견적서 화면을 확인. 실제 서버·키·AI는 쓰지 않음 |
| E2E (배포본) | GitHub Actions `e2e.yml` 또는 관리자 웹 › 점검 › 한 번 실행 | 배포된 웹을 Playwright로 열어 화면 흐름 확인. 직접 돌리는 법은 [tests/e2e/run_e2e.py](tests/e2e/run_e2e.py) 맨 위 |

## 폴더

| 위치 | 내용 |
| --- | --- |
| `index.html` | 첫 화면과 작업실 (한 페이지 앱) |
| `screens.html` | 로그인 없이 보는 화면 모음 |
| `js/` | 화면 동작 (위 표) |
| `css/` | 화면 모양. 첫 화면은 `home.css`, 작업실 바탕은 `studio.css` |
| `assets/` | 로고·첫 화면 사진·결과물 예시 그림, 시연 제품 사진(`products/`), 착용샷용 가상 모델(`models/`). `favicon.ico`만 이 폴더 바로 아래 |
| `templates/` | 상세페이지·카탈로그 틀과 시안 ([templates/README.md](templates/README.md)) |
| `tests/` | `local/` 화면 시험, `e2e/` 배포본 E2E |
