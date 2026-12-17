# DB 데이터 구축 결과 v1 (2026-12-15)

대상: Supabase `4sight` (`yrxcpyiyzucprbswqwnz`). 설계는 `20261215_db_design_v1.md`.
방식: 제품 id는 그대로 두고, 칸을 추가한 뒤 빈 칸만 채움 (재업로드 안 함).

## 적용한 변경

| 구분 | 내용 | 출처 표시 |
| --- | --- | --- |
| 마이그레이션 `db_data_v1_columns_vocab` | `products`에 `attr_src`, `attrs_confirmed_at`, `data_source`, `terms_src`, `sold_out` 추가. `brands.data_source`, `shops.intro/want/stock/profile_src/profile_confirmed_at` 추가. 허용 값 사전 `attr_vocab` 신설 | - |
| 마이그레이션 `db_data_v1_brand_src` | `brands.attr_src` 추가, 크롤링 5개 브랜드 `strengths` 채움 | `rule` |
| 데이터 | `data_source` 표시: 크롤링 502개 `demo_scrape`, 가짜 168개 `demo_synthetic` | - |
| 데이터 | `material_group`: TR/Ultem/PC 표기 → `soft` (크롤링 53개) | `rule` |
| 데이터 | `sold_out`: 시드의 품절 100개 `true`. 나머지는 `null`(모름) | - |
| 데이터 | `frame_shape`, `rim_type` 502개 전부 채움 (대표 사진을 보고 판독) | `ai_vision` (애매한 70개는 `conf=low`) |
| 데이터 | `selling_points`: 소재·무게·림·모양 칸 값을 문장으로 옮김 | `rule` |
| 데이터 | `shops.profile_src._row`: 시연용 35곳 표시 | `demo_synthetic` |

## 채움 비율 (2026-12-15, 실제 DB 집계)

| 항목 | 크롤링 502 | 가짜 168 |
| --- | --- | --- |
| 모양 | 502 (전: 0) | 168 |
| 림 | 502 (전: 0) | 168 |
| 소재 분류됨 | 412 | 129 |
| 무게 | 170 | 168 |
| 장점 문구 | 484 | 168 |
| 최소 주문·납기·샘플 | 0 | 168 |
| 품절 표시 | 100 | 0 |

## 실제 브랜드 자료 추가 (2026-12-15)

| 자료 | 출처 | 상태 |
| --- | --- | --- |
| 대구 안경 업체 79곳 (A 4, B 19, C 56) | `docs/research/20261208_partner_inventory_v1.md` (크리너 업체 2곳 제외, 중복 합침) | `brand_candidates` 새 표에 입력 완료 |
| Dalion 브랜드 + 제품 6개 | 성지님 시드 `apps/server/sql/demo/dalion_brand_seed_v1.sql` (origin/dev) | 입력 완료 (마이그레이션 `db_data_v1_dalion`). 로그인 계정(`2be5bc7f-…`)이 `auth.users`에 없어, 사용자 허용을 받아 외래키 검사를 끄고 입력. 브랜드는 `demo_synthetic`, 제품 6개는 `maker_input`(최소 주문·납기·샘플 출처 `maker`) |

- `brand_candidates`는 로그인 계정이 없는 실제 업체용입니다. `brands`와 따로 둡니다. 연락처·대구 소재 여부 등 확인 못 한 칸은 문서대로 `[확인 필요]`이거나 `null`입니다. 이 표의 숫자(79곳)는 문서 표를 합친 것이고 사이트에서 다시 확인하지 않았습니다.
- Dalion 소개글에는 `[가상]` 표시가 있고, 사진은 Storage에 없습니다 (`dalion_photos_v2.sql`은 파일이 올라간 뒤에 실행. 브랜드 id가 바뀐 뒤라 v1은 쓰지 않음).

## 테스트 회원 연결 + 한글 라벨 수정 (2026-12-15)

- 마이그레이션 `db_data_v1_test_brand_accounts`: 로그인 계정이 없던 브랜드 6곳(네오테리아, 블루엘리펀트, 프로젝트 프로덕트, 프랭크커스텀, 오와미, Dalion)에 `testbrand_<이름>@example.test` 회원을 만들고 `members`(role=maker)가 트리거로 생김. 비밀번호는 임의 잠금 값이라 로그인은 안 됨 (데이터 연결용). 브랜드 행의 id를 새 회원 id로 옮기고 제품의 `brand_id`만 바꿈. 제품·사진·색상 id는 그대로. 이후 브랜드 18곳 모두 로그인 계정과 `members` 있음, 고아 제품 0.
- `brands.email`: 6곳은 위 테스트 주소. 나머지 12곳(가짜)은 아직 빈 칸.
- `apps/web/js/mall_link.js`: 모양·림·종류를 코드(`round`, `full`, `optical`)가 아니라 DB 값(`라운드`, `풀림`, `안경`)으로 보내도록 수정. 문법 검사만 했고 화면에서 올려 보는 시험은 안 함 `[미검증]`.
- `products.product_type`: `안경테` 78개를 `안경`으로 통일 (안경 619, 선글라스 57).

## 도매몰 브랜드·사진 누락 수정 (2026-12-15)

- 원인 1: `apps/optical/js/products_db.js`가 제품을 최신순 `limit=200`개만 읽어, 네오테리아·블루엘리펀트·프로젝트 프로덕트가 통째로 빠졌음 → `limit=1000`으로 변경.
- 원인 2: 같은 파일이 `demo/` 사진을 제외하고 있어 크롤링 4개 브랜드의 사진 2,799장이 안 보였음 → 제외 조건 삭제. 오와미 한글 폴더 사진 57장은 영문 경로(`owm/p_<id>/NN.jpg`)로 올리고 `owami_photos_ascii_v1.sql`로 DB 경로를 바꿈(2026-12-15, 57행 갱신, 샘플 14장 HTTP 200 확인). 남은 1장(GIF)은 `mall.js`의 `onerror`로 숨김.
- Dalion 사진 10개: `product-photos`에 파일이 없어 v2 SQL은 멈춤. 대신 이미 올라가 있는 `product-images` 상자의 파일을 가리키는 행 10개를 직접 넣음 (`image_url = 'product-images/2be5bc7f-…/dlNN_*.png'`). `products_db.js`가 앞에 `product-images/`가 붙은 경로는 그 상자에서 읽도록 수정. `dalion_photos_v2.sql`은 쓰지 않음 (나중에 `product-photos`로 옮길 때만 사용).
- 확인: 로컬 도매몰 화면에 공개용 키로 연결해 브랜드 18, 제품 676, 사진 주소 676개를 확인. 표본 130장 중 2장이 400 (오와미 한글 경로). 제품 상세 화면의 사진 배치는 직접 눈으로 보지 않음 `[미검증]`.

## 일부러 채우지 않은 것

- 최소 주문·납기·샘플: 소비자몰에 없는 정보라 지어내지 않음. 시연에 필요하면 `terms_src='assumed'`로 넣고 화면에 "가정"을 표시.
- 브랜드 이메일, 타깃 나이대: 근거 없음.
- 안경원 취향·소개·원하는 것: 37곳 중 35곳이 시연용이고 근거 없음.
- 무게 332개 중 162개는 값이 없어 그대로 `null`.

## 확인 필요

- 모양·림은 AI가 사진으로 읽은 값입니다. `attrs_confirmed_at`이 비어 있으면 "사람이 확인 안 함"입니다. 표본 확인 권장 (특히 `conf=low` 70개).
- 소재 `other`가 아직 90개(대부분 프랭크커스텀, 원문에 소재 표기 없음) + 가짜 39개 있습니다.
- (해결) `apps/web/js/mall_link.js` 한글 라벨 불일치는 수정했습니다. 위 변경 내용 참고.
- 빈 테이블 3개 `*_old_20261214`는 지우지 않았습니다.
- Storage에 못 올라간 사진은 GIF 1장(프로젝트 프로덕트, 상자가 GIF를 받지 않음)만 남았습니다. 오와미 57장은 처리했습니다.
- 아직 안 만든 테이블: `product_reads`, `shop_reads`, `match_scores`, `shop_groups`, `shop_group_members`.
