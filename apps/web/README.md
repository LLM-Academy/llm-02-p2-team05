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

## 실행

```powershell
python -m http.server 5173 --directory apps/web
```

- AI는 `localhost:8000`의 [AI 서버](../server/README.md)를 부릅니다.
- 로그인을 쓰려면 `python .github/scripts/set_login_key.py apps/server/.env` (바뀐 `js/auth_config.js`는 커밋 안 함)

## 폴더

| 위치 | 내용 |
| --- | --- |
| `index.html`, `screens.html` | 작업실, 화면 모음 |
| `js/`, `css/` | 화면 동작과 모양 (`ai.js` AI 연결, `match.js` 매칭, `auth.js` 로그인) |
| `assets/` | 로고, 사진, 시연 제품 |
| `templates/` | 상세페이지·카탈로그 틀 ([README](templates/README.md)) |
| `tests/` | 화면 시험(`local/`), 배포본 E2E(`e2e/`) |

배포는 AI 서버와 같은 Vercel 프로젝트(`4sight`)로, 설정은 루트 [vercel.json](../../vercel.json)입니다. `public/` 폴더는 만들지 않습니다 (첫 화면이 404가 됨).
