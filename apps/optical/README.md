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

## 실행

```powershell
python .github/scripts/add_shared_to_optical.py
python -m http.server 5174 --directory apps/optical
```

- 첫 줄은 아이웨어 웹의 로고·로그인 설정·분류 값을 복사합니다 (복사본은 커밋 안 함).
- AI는 `localhost:8000`의 [AI 서버](../server/README.md)를 부릅니다.
- 계정은 아이웨어 웹과 같은 Supabase를 쓰고, 사이트별로 따로 가입합니다.

## 폴더

| 위치 | 내용 |
| --- | --- |
| `index.html` | 한 페이지 앱 |
| `js/` | `mall.js` 화면, `wants.js` 찾는 안경, `shop_ai.js`·`picks_ai.js` AI 도우미, `auth.js` 로그인 |
| `css/` | 화면 모양 |
| `tests/` | 화면 시험(`local/`), 배포본 E2E(`e2e/`) |

배포는 Vercel `4sight-optical` 프로젝트, Root Directory `apps/optical`입니다 ([vercel.json](vercel.json)).
