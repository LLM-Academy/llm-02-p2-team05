# apps/optical/

안경원 사장님이 보는 웹페이지입니다. 브랜드용 웹(`apps/web/`)과 따로 배포합니다. 브랜드와 안경을 둘러보고 샘플을 문의하는 도매몰입니다. 화면 기획은 [안경원 도매몰 화면](../../docs/plan/flow/20261211_optical_mall_screens_v1.html)입니다.

| 주소 | 화면 |
| --- | --- |
| `#login` | 로그인, 회원가입, 비밀번호 찾기 |
| `#home` | 첫 화면. 로그인하고 매장 정보를 적으면 맞는 브랜드·안경과 새 제안이 나옴 |
| `#items`, `#brands` | 안경 목록(소재, 검색), 브랜드 목록 |
| `#brand/번호`, `#item/번호` | 브랜드관, 안경 |
| `#proposals` | 받은 제안. 로그인해야 보임 |
| `#ask/번호` | 샘플 문의. 로그인해야 보임 |
| `#my` | 내 페이지 (매장 정보, 보낸 문의, 로그인 방법). 로그인해야 보임 |

로그인 없이 안쪽 화면까지 보려면 주소 끝에 `?demo`를 붙입니다. 예시 안경원으로 보이고, 아무것도 저장하거나 보내지 않습니다.

## 실제와 예시

- 안경 6개와 브랜드 3곳(`js/mall_data.js`)은 지어낸 예시입니다. 여기에 한 문의는 브랜드에 가지 않고 그 브라우저에만 남습니다. 브랜드 웹에서 승인한 안경은 아직 여기 나오지 않습니다 (제품 표 필요).
- 받은 제안과 그 제안에 하는 문의는 Supabase 표를 씁니다. 먼저 [proposals_v1.sql](../server/sql/proposals_v1.sql)을 실행해야 합니다. 실제 연결은 `[미확인]`입니다.
- 추천은 AI 서버의 브랜드 추천 AI(`/ai/brands`, `js/recommend.js`)가 매장 정보(지역, 나이대, 가격대, 중요하게 보는 것, 소개)와 안경 값(소재, 무게, 색 수, 최소 주문, 납기, 샘플)을 보고 맞는 브랜드, 안경, 브랜드+안경 묶음을 이유(2~3문장)와 근거(매장 기준, 어느 안경의 어떤 값)와 함께 고릅니다. 근거 값은 서버가 목록에서 다시 확인하고, 검수 AI가 이유를 한 번 더 봅니다. 개수는 정하지 않고 맞는 만큼 보여 줍니다. 첫 화면 추천은 "브랜드+안경"(기본), "브랜드", "안경" 탭으로 나눠 보고(`#home?r=set|brand|item`), 안경 화면에도 추천 이유가 나옵니다. 구조도: [브랜드·안경 추천 구조](../../docs/agent/20261214_brand_recommend_v1.md). 이름·담당자·연락처는 보내지 않습니다. AI 답이 오기 전, 서버가 꺼져 있을 때, 실패했을 때, 예시 안경원(`?demo`)일 때는 소재·무게·색 수·최소 주문만 보는 정해진 규칙으로 고릅니다.
- 내 컴퓨터에서는 AI 서버를 `http://localhost:8000`에서 찾습니다 (다른 번호면 주소 끝에 `?ai=8003`). 배포본은 브랜드 웹 주소(`4sight-eyewear.vercel.app`)의 AI 서버를 부르는데, 그 서버는 아직 꺼져 있습니다 `[확인 필요]`.

## 브랜드 웹의 미리보기

브랜드 웹의 "안경원 도매몰" 화면이 이 웹을 `?demo&preview`로 불러와 보여 줍니다 (`js/preview.js`, `css/preview.css`).

- 안경 값은 브랜드 웹이 `postMessage`로 넘깁니다. 받는 곳은 브랜드 웹 주소(`js/auth.js`의 `BRAND_WEB`)와, 내 컴퓨터에서 볼 때의 같은 컴퓨터 주소뿐입니다. 저장하지 않습니다.
- 그래서 PR 미리보기 주소끼리는 이어지지 않습니다. 브랜드 웹의 PR 미리보기에서는 "미리보기를 불러오지 못했습니다"가 나옵니다.
- 이 웹이 먼저 배포되어 있어야 브랜드 웹에서 미리보기가 나옵니다.

## 실행

저장소 루트에서 실행하고 <http://localhost:5174/>를 엽니다.

```
python .github/scripts/add_shared_to_optical.py
python -m http.server 5174 --directory apps/optical
```

첫 줄은 `apps/web`의 로고·파비콘, 로그인 설정을 복사합니다. 복사본(`assets/`, `favicon.ico`, `js/auth_config.js`)은 git에 올리지 않습니다.

## 로그인

브랜드 웹과 같은 Supabase를 써서 계정이 같습니다. 주소가 달라 로그인은 따로 합니다. 코드는 `js/auth.js`, 설명은 [로그인 v1](../../docs/spec/20261211_login_v1.md)입니다.

- 공개 키가 없으면(내 컴퓨터의 기본 상태) 로그인 없이 둘러보기만 됩니다. 키를 넣어 보려면 위의 복사 명령보다 먼저 `python .github/scripts/set_login_key.py apps/server/.env`를 실행합니다. 이때 바뀐 `apps/web/js/auth_config.js`는 커밋하지 않습니다.
- 안경원으로 가입한 계정만 씁니다. 브랜드 계정이면 브랜드 웹으로 안내합니다.
- 내 페이지의 이름·담당자·연락처·지역은 `user_metadata.biz`(브랜드 웹과 같은 칸), 나이대·가격대·스타일·소개는 `user_metadata.shop`에 저장합니다. 저장할 때 이름·지역·나이대·가격대·스타일은 브랜드가 보는 `shops` 표에도 올립니다 (연락처 제외). 본인이 바꿀 수 있는 값이라 권한 판단에는 쓰지 않습니다.
- 카카오·Google을 쓰려면 Supabase → Authentication → URL Configuration → Redirect URLs에 `https://4sight-optical.vercel.app/`와 `http://localhost:5174/`를 넣습니다. 넣지 않으면 로그인한 뒤 브랜드 웹으로 갑니다.

## 배포

`.github/workflows/deploy-optical.yml`이 합니다. 처음 한 번은 사람이 준비합니다.

1. Vercel에 안경원용 프로젝트를 새로 만듭니다. Framework Preset은 Other, Root Directory는 비워 둡니다.
2. 그 프로젝트의 ID를 GitHub Secrets에 `VERCEL_OPTICAL_PROJECT_ID`로 넣습니다.

ID가 없으면 배포를 건너뛰고 경고만 남깁니다.
