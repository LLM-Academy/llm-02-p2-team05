# 시연용 브랜드 DB v1 (2026-12-14)

팀 프로젝트(EyeOn) 내부 시연용입니다. 실제 브랜드 5곳 공식몰의 공개 상품 정보와 사진을 가져왔습니다. 저작권은 요청에 따라 따지지 않았습니다. 사진(`images/`, 약 198MB)은 저장소(git)에 올리지 않고, 팀이 정한 대로 Supabase Storage `product-photos` 상자에만 올립니다 (2026-12-14 팀 결정).

## 들어 있는 것
| 브랜드 | 출처 | 제품(모델) | 색상(판매 단위) | 사진 |
| --- | --- | --- | --- | --- |
| 네오테리아 | neoteria.net 안경 (cate_no=25) | 70 | 165 | 304 |
| 블루엘리펀트 | blueelephant.co 안경 (cate_no=43) | 170 | 514 | 854 |
| 프로젝트 프로덕트 | projektprodukt.co.kr/product/glasses.html | 152 | 806 | 1110 |
| 프랭크커스텀 | musinsa.com/brand/frankcustom (안경 65 + 선글라스 25 모델) | 90 | 260 | 440 |
| 오와미 (5번째 브랜드, 새로 고름) | owm-studio.com | 30 | 66 | 149 |
| 합계 | | 512 | 1811 | 2857 |

## 파일
- `demo_brand_db_v1.json`: 표 4개(brands, products, product_colors, product_images)를 한 파일로.
- `brands.csv`, `products.csv`, `product_colors.csv`, `product_images.csv`: 같은 내용 CSV (UTF-8 BOM, 엑셀에서 열림).
- `demo_brand_seed_v1.sql`: `apps/server/sql/products_v1.sql` 표 모양에 맞춘 INSERT. 먼저 products_v1.sql을 실행하고 이 파일을 실행합니다.
- `dalion_brand_seed_v1.sql`: Dalion 브랜드와 제품 6개를 옛 표에서 옮기는 INSERT. 위 시드와 별개로, 한 번만 실행합니다. 사진은 없습니다.
- `images/<브랜드>/<모델>-<id>/NN.jpg`: 사진. SQL의 image_url은 `demo/images/...` 경로입니다. Storage 'product-photos' 상자에 올릴 때 이 폴더를 그대로 올립니다.
- `upload_demo_photos.py`: 사진을 상자 `demo/images/` 아래로 올리는 스크립트. `--src`에 로컬 `images/` 폴더를 지정하고, 비밀 키(`SUPABASE_SECRET_KEY`)는 실행할 때만 입력합니다. 사용법은 파일 맨 위 주석을 보세요.
- 업로드 결과 (2026-12-15): 2,857장 중 2,799장 올라감, 5단계 확인 `storage.objects`에서 2799. 58장은 올리지 못했습니다. 한글 폴더명 57장 (`owm/akari-아카리-등불-f84eb4` 등 11개 폴더, `Invalid key` 오류 — 원인은 [확인 필요]), GIF 1장 (`projektprodukt/rm8-c25338/02.gif`, 상자가 gif를 허용하지 않음). 도매몰은 `demo/`로 시작하는 사진을 읽지 않으므로 화면에는 영향이 없습니다.
  - 한글 폴더 57장 처리 (2026-12-15): `upload_demo_photos.py`가 한글 폴더를 `owm/p_<끝 6자리 id>/`로 바꿔 올리도록 고쳤고, 올린 뒤 `owami_photos_ascii_v1.sql`을 실행하면 DB의 `image_url`이 새 경로로 바뀝니다 (파일이 있는 행만 바꿈). 업로드 실행은 `[미확인]`.

## 규칙
- 제품 1개 = 모델 1개, 색상은 product_colors에 한 줄씩. 사이트가 색상마다 상품을 따로 파는 곳(네오테리아, 블루엘리펀트, 프로젝트 프로덕트, 프랭크커스텀)은 이름 앞부분으로 모델을 묶었습니다 (`source_product_nos`에 원래 상품 번호).
- 사진: 색상마다 대표 사진 1장(front) + 모델당 앞 2장(mood). 오와미는 모델당 최대 6장. `image_type`은 정확히 분류한 것이 아니라 첫 장 = front, 나머지 = mood입니다.
- 길이는 mm. 프랭크커스텀은 무신사 실측(cm)을 mm로 바꿨습니다.
- price_band: 10만원 이하 low, 25만원 이하 mid, 초과 high (제가 임의로 정함 [결정 필요]).

## 비어 있는 칸 (사이트가 안 알려 줌)
- 무게: 블루엘리펀트만 있음. 나머지 4곳은 비어 있음 (네오테리아 상세에 보이는 26g은 다른 제품 이벤트 문구라서 뺌).
- 소재: 프랭크커스텀은 없음. 프로젝트 프로덕트는 "프론트·템플" 글을 규칙으로 쪼갠 값이라 틀릴 수 있음 (원문은 JSON의 material_raw).
- 렌즈 폭 등 치수: 네오테리아 9개 모델, 프랭크커스텀 선글라스 대부분은 없음.
- MOQ, 납기, 샘플 정책, 도매가: 소비자몰이라 없음 (모두 null, 화면에서 "문의"). 브랜드 소개는 프랭크커스텀만 채움.
- 네오테리아 price: 사이트의 판매가(정가) 기준. 사이트의 최적할인가는 넣지 않음.
- 가격은 2026-12-14 기준 소비자가입니다 (도매가 아님).
