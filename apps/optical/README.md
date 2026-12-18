<div align="center">

# 🏪 라인업 웹

**안경원이 매장에 맞는 브랜드·안경을 추천받고 샘플을 문의하는 도매몰**

[배포본](https://4sight-optical.vercel.app/) · [로그인 없이 보기](https://4sight-optical.vercel.app/?demo#picks)

<img src="../../docs/images/readme_shot_optical_v1.jpg" alt="라인업 웹 첫 화면" width="720">

</div>

## 주요 기능

| 화면 | 기능 |
| --- | --- |
| 🔎 브랜드·제품 | 소재·디자인·가격대로 거르기, 브랜드관, 제품 상세 |
| 🎯 맞춤 추천 | 매장 조건과 찾는 안경에 맞는 브랜드·안경, 이유, 한눈에 비교 |
| 📝 내 매장 | 매장 정보와 찾는 안경 카드. 말·사진·파일로 AI가 초안 작성 |
| 💬 제안·문의 | 받은 제안, 샘플 문의(AI 초안), 브랜드와 대화·견적서 |

AI는 초안만 만들고, 안경원이 **[맞아요]** 를 눌러야 저장됩니다.

## 로컬에서 실행

저장소 맨 위에서 실행합니다.

```powershell
python .github/scripts/add_shared_to_optical.py
python -m http.server 5174 --directory apps/optical
```

<http://localhost:5174> 를 엽니다. 첫 줄은 아이웨어 웹의 로고·로그인 설정·분류 값(`vocab.js`)을 복사합니다 (복사본은 커밋 안 함).

| 쓰고 싶은 것 | 할 일 |
| --- | --- |
| 화면만 | 위 명령만. `/?demo#picks`처럼 `?demo`를 붙이면 예시 안경원으로 안쪽 화면까지 봄 |
| AI 기능 | [AI 서버](../server/README.md#로컬에서-실행)를 8000으로 켬. 다른 번호면 주소 끝에 `?ai=8003` |
| 로그인·저장 | 복사 명령 **전에** `python .github/scripts/set_login_key.py apps/server/.env` |

## 환경 변수

웹은 `.env`를 읽지 않습니다. 공개 값만 씁니다.

| 이름 | 둘 곳 | 설명 |
| --- | --- | --- |
| `SUPABASE_PUBLISHABLE_KEY` | Vercel `4sight-optical` 프로젝트 | 아이웨어 웹과 같은 공개 키. 없으면 로그인 없이 시안으로 배포 |

카카오·Google 로그인은 Supabase → Authentication → URL Configuration의 Redirect URLs에 `https://4sight-optical.vercel.app/`, `http://localhost:5174/`를 넣어야 이 웹으로 돌아옵니다.

## 시험

```powershell
python -m pytest apps/optical/tests/local
```

정적 서버와 Playwright로 예시 안경원을 둘러봅니다 (서버 답은 가짜). 배포본 E2E는 GitHub Actions `e2e_optical.yml`.

## 폴더

| 위치 | 내용 |
| --- | --- |
| `index.html` | 한 페이지 앱 |
| `js/` | `mall.js` 화면, `wants.js` 찾는 안경, `shop_ai.js`·`picks_ai.js` AI 도우미, `auth.js` 로그인 |
| `css/` | 화면 모양 |
| `tests/` | 화면 시험(`local/`), 배포본 E2E(`e2e/`) |

배포는 Vercel `4sight-optical` 프로젝트, Root Directory `apps/optical`, "Include files outside the root directory" 켬 ([vercel.json](vercel.json)).

## 관련 문서

[화면 기획서](../../docs/plan/flow/20261211_optical_mall_screens_v1.html) · [브랜드·안경 추천 구조](../../docs/agent/20261214_brand_recommend_v1.md) · [에이전트 마스터 v7 (찾는 안경)](../../docs/agent/20261215_agent_master_v7.md) · [로그인](../../docs/spec/20261211_login_v1.md)
