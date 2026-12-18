<div align="center">

# 👓 아이웨어 웹

**안경 제조사가 제품을 등록하고, 맞는 안경원을 찾고, 홍보물을 만들어 보내는 웹**

[배포본](https://4sight-eyewear.vercel.app/) · [화면 모음](https://4sight-eyewear.vercel.app/screens.html)

<img src="../../docs/images/readme_shot_web_v1.jpg" alt="아이웨어 웹 첫 화면" width="720">

</div>

## 주요 기능

| 메뉴 | 기능 |
| --- | --- |
| 📎 내 브랜드 | 소개서·사양서를 올리면 AI가 브랜드·제품 정보를 채움 |
| 🤝 AI 매칭 | 제품에 맞는 안경원 순위와 이유, 비슷한 안경원 그룹 |
| 🖼️ 홍보물 만들기 | 카탈로그, 상세페이지, 착용샷. 채팅으로 고치기 |
| 📨 홍보하기 | 안경원별 제안 글과 파일 보내기 |
| 🏪 라인업 등록 | 라인업 웹 브랜드관에 제품 올리기 |
| 🗂️ 내 작업실 | 받은 문의·대화·견적서, 홍보 결과, 판매 현황 |

## 로컬에서 실행

저장소 맨 위에서 실행합니다. 빌드 없이 파일 그대로 엽니다.

```powershell
python -m http.server 5173 --directory apps/web
```

<http://localhost:5173> 을 엽니다.

| 쓰고 싶은 것 | 할 일 |
| --- | --- |
| 화면만 | 위 명령만. 로그인 화면은 시안으로 동작 |
| AI 기능 | [AI 서버](../server/README.md#로컬에서-실행)를 8000으로 켬. 다른 번호면 주소 끝에 `?ai=8001` |
| 로그인·저장 | `python .github/scripts/set_login_key.py apps/server/.env` 한 번 (바뀐 `js/auth_config.js`는 커밋 안 함) |
| 라인업 등록 미리보기 | [라인업 웹](../optical/README.md#로컬에서-실행)을 5174로 켬 |

## 환경 변수

웹은 `.env`를 읽지 않습니다. 브라우저에 보여도 되는 **공개 값만** 씁니다.

| 이름 | 둘 곳 | 설명 |
| --- | --- | --- |
| `SUPABASE_PUBLISHABLE_KEY` | Vercel `4sight` 프로젝트 | 공개 키(`sb_publishable_`). 빌드 때 `js/auth_config.js`에 들어감 |
| `url` | `js/auth_config.js` | Supabase 주소 (적혀 있음) |
| `googleClientId` | `js/auth_config.js` | Gmail 임시보관함 만들기용 (공개 값). 비우면 그 버튼만 꺼짐 |

LLM 키, Supabase 비밀 키는 이 폴더에 넣지 않습니다.

## 시험

```powershell
pip install -r apps/web/tests/e2e/requirements.txt
python -m playwright install chromium
python -m pytest apps/web/tests/local
```

배포본 E2E는 GitHub Actions `e2e.yml` 또는 관리자 웹 → 점검에서 돌립니다.

## 폴더

| 위치 | 내용 |
| --- | --- |
| `index.html`, `screens.html` | 작업실, 화면 모음 |
| `js/`, `css/` | 화면 동작과 모양 (`ai.js` AI 연결, `match.js` 매칭, `auth.js` 로그인) |
| `assets/` | 로고, 사진, 시연 제품 |
| `templates/` | 상세페이지·카탈로그 틀 ([README](templates/README.md)) |
| `tests/` | 화면 시험(`local/`), 배포본 E2E(`e2e/`) |

배포는 AI 서버와 같은 Vercel 프로젝트(`4sight`), 설정은 루트 [vercel.json](../../vercel.json). `public/` 폴더는 만들지 않습니다 (첫 화면이 404가 됨).

## 관련 문서

[화면 기획서](../../docs/plan/flow/20261211_brand_screens_v1.html) · [AI 안경원 매칭](../../docs/agent/20261215_shop_match_v1.md) · [안경원 그룹](../../docs/agent/20261216_shop_grouping_ops_v1.md) · [로그인](../../docs/spec/20261211_login_v1.md) · [제품 표](../../docs/spec/20261214_products_table_v1.md) · [Gmail 임시 메일](../../docs/spec/20261215_gmail_draft_v1.md)
