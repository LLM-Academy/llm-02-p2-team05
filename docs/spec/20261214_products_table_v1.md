# 제품 표 v1 (brands, products, product_colors, product_images, pages)

브랜드 웹에서 승인한 안경을 안경원 도매몰에 보여 주기 위한 Supabase 표 설계안입니다. [표 칸 목록 v1](../plan/20261210_db_columns_v1.csv)의 표 5개를 한 번에 만들어, 두 웹이 같은 표를 읽고 씁니다. 아직 만들지 않았습니다. `[결정 필요]` 표시가 있는 곳은 팀이 정한 뒤 SQL을 씁니다.

- 날짜: 2026-12-14
- 기준: `dev` 9aefdcf
- 관련: [표 칸 목록 v1](../plan/20261210_db_columns_v1.csv), [proposals_v1.sql](../../apps/server/sql/proposals_v1.sql), [안경원 도매몰 화면](../plan/flow/20261211_optical_mall_screens_v1.html)

## 1. 지금 상태

| 곳 | 제품을 어디에 두나 | 문제 |
| --- | --- | --- |
| 브랜드 웹 (`apps/web/js/studio.js`) | 그 브라우저의 `localStorage` 한 곳 (`DB.brand`, `DB.items`). 직접 올린 사진도 글자(data URL)로 같이 들어 있음 | 다른 사람(안경원)이 읽을 수 없음. 다른 컴퓨터에서 열면 없음 |
| 안경원 도매몰 (`apps/optical/js/mall_data.js`) | 코드에 적은 예시 안경 6개, 브랜드 3곳 | 실제 브랜드 안경이 안 나옴. 여기에 한 문의는 브랜드에 가지 않음 |
| 제안·문의 (`proposals`, `inquiries` 표) | Supabase | 제품 표가 없어서 제품 이름(`item`)과 번호(`item_key`)를 글자로 그대로 담음 |

이미 있는 연결 고리 두 가지:

- 브랜드가 제안을 보낼 때 제품마다 번호를 하나 만듭니다 (`S.id = crypto.randomUUID()`, `apps/web/js/market.js` 131줄). 이 번호가 `proposals.item_key`에 들어갑니다. `products.id`를 같은 번호로 쓰면 지금 쌓인 제안과 그대로 이어집니다.
- 브랜드 웹의 판매처 유형 고르기(`apps/web/js/screens.js` 435~437줄)가 이미 "안경 전문은 승인하면 맞는 브랜드에 나옵니다, 패션몰·종합몰은 나오지 않습니다"라고 안내합니다. 칸 목록의 `pages.listing_type`, `pages.approved_at` 규칙과 같습니다.

## 2. 고른 방식: 표 칸 목록대로 5개를 한 번에

| 방식 | 내용 | 판단 |
| --- | --- | --- |
| **C. 표 칸 목록대로 5개 표를 한 번에 (고름)** | `brands`, `products`, `product_colors`, `product_images`, `pages` | 두 웹이 같은 표를 봄. 브랜드 정보·색·사진·상세페이지가 제품마다 흩어지지 않음. 지금 웹이 묻지 않는 칸은 비워 두고, 묻게 되면 웹만 고치면 됨 (표를 다시 나누지 않아도 됨) |
| A. 승인한 내용을 `products` 하나에 올림 | 색은 글 목록, 사진은 1장, 브랜드는 글 | 처음엔 빠르지만, 색별 사진·여러 장 사진·브랜드관 정보가 필요해지면 표를 다시 나누고 옮겨야 함 |
| B. 브랜드 웹의 저장을 모두 표로 옮김 | 쓰는 중인 제품까지 모두 Supabase에 저장 | 저장·불러오기·충돌 처리를 새로 만들어야 해 시연 전에는 큼. C를 만든 뒤 언제든 이어서 할 수 있음 |

브랜드 웹은 지금처럼 브라우저에서 고치고, **승인할 때** 5개 표에 올립니다 (7절). 승인 뒤에 고치면 브랜드 웹에서는 "승인 전"으로 돌아가지만, 도매몰에는 마지막으로 승인한 판이 그대로 남습니다 (칸 목록 `pages.version` 비고 "안경원에는 마지막으로 승인한 판만 보임"). `[결정 필요]` 고치는 동안 도매몰에서 내릴지.

## 3. 표 5개

```
brands 1 ─── n products 1 ─┬─ n product_colors
  (계정 하나 = 브랜드 하나)  ├─ n product_images (색 사진이면 product_colors와 이어짐)
                            └─ n pages (입점 유형마다, 판마다 한 행)
proposals.item_key, inquiries.item_key ──→ products.id
```

도매몰에 나오는 안경: `listing_type = 'optician'`이고 `approved_at`이 있는 `pages` 행이 하나라도 있고, `products.hidden_at`이 비어 있는 제품.

칸은 [표 칸 목록 v1](../plan/20261210_db_columns_v1.csv)을 그대로 따릅니다. 아래 "브랜드 웹"은 지금 브랜드 웹이 그 값을 묻는지, 묻는다면 어느 값(`S.a`, `DB.brand`)인지입니다. 묻지 않는 칸은 비워 둡니다 (필수 칸이어도 표에서는 비어도 되게 하고, "필수"는 웹이 승인 전에 확인).

### 3-1. brands (브랜드)

| 칸 | 형식 | 브랜드 웹 | 도매몰에서 쓰는 곳 |
| --- | --- | --- | --- |
| `id` | uuid = 브랜드 계정 `auth.users.id` | 로그인한 계정 | 브랜드관 주소 `#brand/번호` |
| `name` | 글 | `DB.site.name` | 카드, 브랜드관 |
| `target_ages` | 글 목록 | `target` | 추천 (안경원 나이대와 맞추기) |
| `email` | 글 | `email` | 상세페이지 |
| `sales_channels` | 글 목록 | 없음 | 추천 |
| `makes_own` | 예/아니오 | 없음 | 추천 |
| `monthly_capacity` | 정수 | 없음 | 추천 |
| `story` | 글 | `story` | 브랜드관 소개 |
| `founded_year` | 정수 | `year` | 브랜드관 |
| `motto` | 글 | `motto` | 브랜드관 맨 위 |
| `strengths` | 글 목록 | `strengths` | 추천, 브랜드관 |
| `quote` | 글 | `quote` | 브랜드관 |
| `updated_at` | 날짜·시각 | 자동 | 칸 목록에 없어 더함 |

### 3-2. products (제품)

| 칸 | 형식 | 브랜드 웹 | 도매몰에서 쓰는 곳 |
| --- | --- | --- | --- |
| `id` | uuid | `S.id` (없으면 승인할 때 만듦) | 주소 `#item/번호`. `proposals.item_key`와 같은 값 |
| `brand_id` | → `brands.id` | 자동 | 브랜드관 묶기 |
| `model_name` | 글 | `name` | 카드, 검색 |
| `product_type` | 글 | `type` (optical, sun, blue, sport) | 분류 |
| `frame_shape` | 글 | `shape` | 분류, 사진이 없을 때 그림 (4절) |
| `rim_type` | 글 | `rim` (full, half, rimless) | 안경 화면 |
| `lens_width_mm`, `bridge_mm`, `temple_length_mm` | 정수 | `size` "48-21-145"를 셋으로 나눔 | 안경 화면 크기 |
| `lens_height_mm`, `frame_width_mm` | 정수 | 없음 | 안경 화면 |
| `front_material`, `temple_material` | 글 | `material` 한 값을 둘로 나눔 (4절) | 안경 화면, 검색 |
| `material_group` | 글 | `front_material`에서 계산 | 목록의 소재 줄. 칸 목록에 없어 더함 (4절) |
| `nose_pad_material` | 글 | 없음 | 안경 화면 |
| `weight_g` | 정수 | `weight` | 카드, 추천 |
| `weight_with_lenses` | 예/아니오 | `lenses` | 안경 화면 |
| `selling_points` | 글 목록 | `pride` (다듬은 뒤) | 안경 화면, 추천 |
| `fit_features` | 글 목록 | 없음 | 안경 화면, 추천 |
| `target_gender` | 글 | 없음 | 추천. 칸 목록에서도 `[결정 필요]` |
| `hinge_type`, `lens_info` | 글 | 없음 | 안경 화면 |
| `package_items` | 글 목록 | 없음 (사진 종류 "구성품·케이스"만 있음) | 안경 화면 |
| `origin_status` | 글 | `origin` (ok, unsure, no) | 안경 화면 |
| `frame_marking` | 글 | 없음 | 검수 |
| `craft_steps` | 글 목록 | 없음 | 안경 화면 |
| `price_band` | 글 | `price` (low, mid, high) | 추천 (안경원 가격대와 맞추기) |
| `retail_price_krw` | 정수 | 없음 | 안경 화면 |
| `moq` | 정수, 비면 "문의" | `moq` ("ask"면 비움) | 카드, 추천 |
| `lead_time_days` | 정수, 비면 "문의" | `lead` | 안경 화면 |
| `sample_policy` | 글, 비면 "문의" | `sample` (paid, free) | 안경 화면 |
| `return_policy`, `warranty`, `reorder_parts` | 글 | 없음 | 안경 화면 |
| `info_confirmed_at` | 날짜·시각 | "맞아요"를 누른 때 (`okInfo`). 지금은 시각을 남기지 않으므로 승인 때 같이 기록 | 검수 |
| `summary_card` | 묶음 자료 (jsonb) | AI 요약 (`apps/server/src/agent/prompts/summary.md`) | 두 웹의 추천 |
| `created_at` | 날짜·시각 | 자동 | "새로 들어온 안경" 순서 |
| `hidden_at` | 날짜·시각 | "도매몰에서 내리기" | 비어 있지 않으면 안 보임. 지우지 않고 숨김 (지난 제안·문의가 깨지지 않게). 칸 목록에 없어 더함 |

### 3-3. product_colors (제품 색상)

| 칸 | 형식 | 브랜드 웹 | 도매몰에서 쓰는 곳 |
| --- | --- | --- | --- |
| `id` | uuid | 자동 | 문의의 색 |
| `product_id` | → `products.id` | 자동 | |
| `color_group` | 글 | `colors`의 각 값 (black, silver, brown, gold, navy) | 색 고르기, 추천 |
| `color_name` | 글 | 없음 | 안경 화면 |
| `color_code` | 글 | 지금 웹이 C1부터 자동으로 붙임 | 문의할 때 고르는 색 (`inquiries.color`) |
| `sort` | 정수 | 고른 순서 | 보여 주는 순서. 칸 목록에 없어 더함 |

### 3-4. product_images (제품 사진)

| 칸 | 형식 | 브랜드 웹 | 도매몰에서 쓰는 곳 |
| --- | --- | --- | --- |
| `id` | uuid | 자동 | |
| `product_id` | → `products.id` | 자동 | |
| `color_id` | → `product_colors.id`, 비어도 됨 | 없음 (사진 종류 "색상"만 있음) | 색을 고르면 그 색 사진 |
| `image_url` | 글 | 정면은 `S.photo`, 나머지는 `S.extra[].src` | 카드, 안경 화면. 5절 |
| `image_type` | 글 | 정면은 front, 나머지는 `S.extra[].kind` (a45, side, zoom, wear, color, case, mood) | 정면이 카드 사진 |
| `rights_confirmed` | 예/아니오 | 내보내기 화면의 체크 | 체크하지 않으면 승인이 안 되므로 올라온 사진은 모두 예 |
| `sort` | 정수 | 올린 순서 | 칸 목록에 없어 더함 |

### 3-5. pages (상세페이지)

| 칸 | 형식 | 브랜드 웹 | 도매몰에서 쓰는 곳 |
| --- | --- | --- | --- |
| `id` | uuid | 자동 | |
| `product_id` | → `products.id` | 자동 | |
| `listing_type` | 글 (optician, fashion, general) | 고른 판매처 유형 (`S.shop`의 유형) | optician만 도매몰에 나옴 |
| `version` | 정수 | 승인할 때마다 1씩 | 마지막 판만 보임 |
| `copy` | 묶음 자료 (jsonb) | AI가 쓴 문구 `S.copy`와 고친 것 | 안경 화면의 소개 글 |
| `approved_at` | 날짜·시각 | 승인한 때 (서버 시각) | 비어 있으면 안 보임 |
| `created_at` | 날짜·시각 | 자동 | |

`unique (product_id, listing_type, version)`. 지금 상세페이지 링크(`shareLink()`)는 내용을 주소 안에 담은 긴 링크입니다. `pages`가 생기면 `?page=번호` 같은 짧은 링크로 바꿀 수 있고, 직접 올린 사진이 있는 상세페이지도 QR로 열 수 있게 됩니다 (이번 작업 범위 밖).

## 4. 두 웹의 값이 맞지 않는 곳

| 항목 | 브랜드 웹 | 도매몰 예시 | 제안 |
| --- | --- | --- | --- |
| 소재 | 한 값: ti(앞 순티타늄·다리 베타티타늄), tiall(모두 티타늄), ac(모두 아세테이트), mix(앞 아세테이트·다리 티타늄), 직접 쓴 글 | 묶음: titanium, acetate, metal, soft | 표에는 칸 목록대로 `front_material`, `temple_material` 둘로 나눠 넣음. 직접 쓴 글은 `front_material`에만. `material_group`은 앞테 기준: 티타늄 → titanium, 아세테이트 → acetate, 그 밖 → other("기타" 줄 추가). `[결정 필요]` metal, soft는 브랜드 웹이 고를 수 없음. 브랜드 웹에 메탈·나일론·실리콘을 더할지 |
| 테 모양 | round, oval, square, rect, cat, poly, aviator, browline, other | round, square, oval, boston, half(그림용) | 표에는 브랜드 웹 값. 사진이 없을 때만 도매몰 그림이 가까운 모양으로 바꿔 그림 |
| 색 | black, silver, brown, gold, navy | 개수만 (C1, C2 …) | `product_colors`에 대표색과 C1… 번호를 넣고 도매몰이 "검정", "은색"으로 보여 줌 |
| 샘플 | paid, free, ask | "유료 10,000원" 같은 글 | 금액은 브랜드 웹이 묻지 않으므로 "유료", "무료", "문의"만 |
| 가격대 | low, mid, high (3구간) | 안경원 `shops.price`도 같은 값 | 그대로. 칸 목록의 "조사는 4구간·웹은 3구간" `[결정 필요]`는 남음 |

## 5. 사진

- 지금 직접 올린 사진은 `localStorage`에만 있어서 링크·QR에도 못 넣고 있습니다 (`screens.js` "직접 올린 사진은 서버를 만든 뒤에 QR로 열 수 있습니다").
- Supabase Storage에 공개 읽기 상자 `product-photos`를 만들고, 승인할 때 사진을 `<brand_id>/<product_id>/<image_id>.jpg`로 올려 `image_url`에 경로를 적습니다. 쓰기는 자기 폴더만 (이미 있는 `ai-uploads` 상자와 같은 규칙, `apps/server/sql/ai_server_v1.sql`).
- 예시 안경 사진(`sample`, `s2`, `s3`)은 올리지 않고 `image_url`에 `sample:s2`처럼 적어 도매몰이 자기 그림을 씁니다.
- 다시 승인할 때 바뀌지 않은 사진은 다시 올리지 않습니다 (크기와 종류가 같으면 건너뜀. 지금 `infoKey`도 길이와 종류로 비교함).
- 파일 크기 한도 `[확인 필요]` (Supabase 무료 요금제의 Storage 한도를 확인하지 않았음).

## 6. 권한

| 누가 | 무엇을 | 조건 |
| --- | --- | --- |
| 누구나 (로그인 안 해도) | 5개 표 읽기 | 도매몰에 나오는 제품(3절)과 그 브랜드·색·사진·승인한 optician 판만. `[결정 필요]` 로그인한 사람만 보게 할지 (12/11 도매몰 화면 기획의 "로그인 없이 안경을 보여 줄지"와 같은 질문). 지금 도매몰은 로그인 없이 예시 안경을 보여 줌 |
| 브랜드 | 자기 브랜드·제품·색·사진·판 쓰기, 내리기 | `brands.id = auth.uid()`, 나머지는 그 브랜드의 제품만. `approved_at`, `version`은 웹이 정하지 못하고 서버가 정함 |
| 브랜드 | 자기 것은 숨긴 것·패션몰용 판까지 읽기 | 브랜드 웹 "내 제품"에 보여 주려면 |

- 승인하지 않은 패션몰·종합몰용 판(`pages`)은 그 브랜드만 봅니다. 바이어는 지금처럼 링크로 봅니다.
- `brands.email`은 상세페이지에 이미 나오는 값이라 공개합니다. 사람 이름·전화번호는 이 표들에 넣지 않습니다.
- `proposals_v1.sql`과 같은 한계가 있습니다: 누가 브랜드인지는 아직 표로 확인하지 않습니다. 안경원 계정도 자기 이름으로 브랜드·제품을 올릴 수는 있습니다 (accounts 표를 만들면 막음).
- 함께 고칠 곳: 지금 `inquiries`는 받은 제안 없이 문의하면 `maker_id`를 아무 값이나 넣을 수 있습니다. "그 제품을 올린 브랜드에게만 문의할 수 있다"는 조건을 더합니다.

## 7. 승인할 때 올리는 순서

표 5개에 따로 쓰면 중간에 끊겼을 때 반쯤 올라간 제품이 생깁니다. 그래서 Supabase에 함수 하나(`publish_product`)를 두고, 브랜드 웹은 그 함수를 한 번 부릅니다 (`sb.rpc("publish_product", {...})`). 함수 안에서 한 번에(트랜잭션) 처리하고, 실패하면 아무것도 바뀌지 않습니다.

1. 브랜드 웹이 사진을 Storage에 먼저 올림 (5절)
2. `publish_product` 호출: 브랜드, 제품, 색, 사진 목록, 판 내용을 한 묶음으로 보냄
3. 함수가 하는 일: `brands` 덮어쓰기 → `products` 덮어쓰기(`hidden_at` 비움) → 그 제품의 `product_colors`, `product_images`를 지우고 다시 넣기 → `pages`에 새 판 추가(`version` +1, `approved_at` = 지금)
4. 실패하면 브랜드 웹은 승인을 그대로 두고 "도매몰에는 아직 안 올라갔습니다. 다시 올리기"를 보여 줌

함수는 부른 사람의 권한으로 돌게(`security invoker`) 해서 6절 규칙을 그대로 따릅니다.

## 8. SQL 초안

아래는 표와 읽기 권한의 초안입니다. 실제 파일은 `apps/server/sql/products_v1.sql`로 만들고, 결정이 나면 고칩니다. 실행해 보지 않았습니다 `[미검증]`. 쓰기 권한, `publish_product` 함수, Storage 상자, `inquiries` 조건 보강은 파일을 쓸 때 넣습니다.

```sql
create table if not exists public.brands (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  target_ages text[] not null default '{}',
  email text not null default '' check (char_length(email) <= 120),
  sales_channels text[] not null default '{}',
  makes_own boolean,
  monthly_capacity integer check (monthly_capacity > 0),
  story text not null default '' check (char_length(story) <= 400),
  founded_year smallint check (founded_year between 1940 and 2100),
  motto text not null default '' check (char_length(motto) <= 60),
  strengths text[] not null default '{}',
  quote text not null default '' check (char_length(quote) <= 120),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key,
  brand_id uuid not null default auth.uid() references public.brands (id) on delete cascade,
  model_name text not null check (char_length(model_name) between 1 and 80),
  product_type text not null default '',
  frame_shape text not null default '',
  rim_type text not null default '',
  lens_width_mm smallint check (lens_width_mm between 30 and 70),
  bridge_mm smallint check (bridge_mm between 10 and 30),
  temple_length_mm smallint check (temple_length_mm between 100 and 170),
  lens_height_mm smallint check (lens_height_mm between 15 and 70),
  frame_width_mm smallint check (frame_width_mm between 100 and 170),
  front_material text not null default '' check (char_length(front_material) <= 60),
  temple_material text not null default '' check (char_length(temple_material) <= 60),
  material_group text not null default 'other' check (material_group in ('titanium', 'acetate', 'metal', 'soft', 'other')),
  nose_pad_material text not null default '',
  weight_g smallint check (weight_g between 3 and 80),
  weight_with_lenses boolean,
  selling_points text[] not null default '{}',
  fit_features text[] not null default '{}',
  target_gender text not null default '',
  hinge_type text not null default '',
  lens_info text not null default '',
  package_items text[] not null default '{}',
  origin_status text not null default '',
  frame_marking text not null default '',
  craft_steps text[] not null default '{}',
  price_band text not null default '',
  retail_price_krw integer check (retail_price_krw > 0),
  moq integer check (moq between 1 and 10000),
  lead_time_days smallint check (lead_time_days between 1 and 365),
  sample_policy text check (sample_policy in ('paid', 'free')),
  return_policy text not null default '',
  warranty text not null default '',
  reorder_parts text not null default '',
  info_confirmed_at timestamptz,
  summary_card jsonb,
  created_at timestamptz not null default now(),
  hidden_at timestamptz
);
create index if not exists products_brand on public.products (brand_id);

create table if not exists public.product_colors (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_group text not null,
  color_name text not null default '',
  color_code text not null default '' check (char_length(color_code) <= 20),
  sort smallint not null default 0
);
create index if not exists product_colors_product on public.product_colors (product_id, sort);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_id uuid references public.product_colors (id) on delete set null,
  image_url text not null check (char_length(image_url) <= 300),
  image_type text not null check (image_type in ('front', 'a45', 'side', 'zoom', 'wear', 'color', 'case', 'mood')),
  rights_confirmed boolean not null default false,
  sort smallint not null default 0
);
create index if not exists product_images_product on public.product_images (product_id, sort);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  listing_type text not null check (listing_type in ('optician', 'fashion', 'general')),
  version integer not null check (version > 0),
  copy jsonb not null default '{}',
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_id, listing_type, version)
);

-- 도매몰에 나오는 제품: optician 판을 승인했고 숨기지 않은 것
create or replace function public.in_mall(p uuid) returns boolean language sql stable as $$
  select exists (
    select 1 from public.products x join public.pages g on g.product_id = x.id
    where x.id = p and x.hidden_at is null and g.listing_type = 'optician' and g.approved_at is not null)
$$;

alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_colors enable row level security;
alter table public.product_images enable row level security;
alter table public.pages enable row level security;

create policy "brands: read" on public.brands for select to anon, authenticated
  using (id = (select auth.uid()) or exists (select 1 from public.products x where x.brand_id = brands.id and public.in_mall(x.id)));
create policy "products: read" on public.products for select to anon, authenticated
  using (brand_id = (select auth.uid()) or public.in_mall(id));
create policy "product_colors: read" on public.product_colors for select to anon, authenticated
  using (public.in_mall(product_id) or exists (select 1 from public.products x where x.id = product_id and x.brand_id = (select auth.uid())));
create policy "product_images: read" on public.product_images for select to anon, authenticated
  using (public.in_mall(product_id) or exists (select 1 from public.products x where x.id = product_id and x.brand_id = (select auth.uid())));
create policy "pages: read" on public.pages for select to anon, authenticated
  using ((listing_type = 'optician' and approved_at is not null and public.in_mall(product_id))
    or exists (select 1 from public.products x where x.id = product_id and x.brand_id = (select auth.uid())));
```

`in_mall`은 읽기 규칙 안에서 표를 다시 읽으므로, 규칙이 서로를 부르며 맴돌지 않게 `security definer`로 둘지 SQL 파일을 쓸 때 확인합니다 `[확인 필요]`.

## 9. 작업 순서 (PR 나누기)

| 순서 | 브랜치 (예) | 하는 일 | 확인 |
| --- | --- | --- | --- |
| 1 | `feat/server-products-table` | `apps/server/sql/products_v1.sql`: 표 5개, 읽기·쓰기 권한, `publish_product` 함수, `product-photos` 상자, `inquiries` 문의 조건 보강 | Supabase SQL Editor에서 두 번 실행해도 오류 없음. 로그인하지 않은 사람이 숨긴 제품·패션몰 판을 못 읽음. 남의 브랜드 행 수정이 막힘 |
| 2 | `feat/web-publish-product` | 브랜드 웹: 승인할 때 사진 올리고 `publish_product` 부르기. "도매몰에서 내리기" 버튼. 실패하면 "다시 올리기" | 안경 전문으로 승인 → 5개 표에 행이 생기고 도매몰 조건에 맞음. 패션몰로 승인 → 도매몰에 안 나옴. 고친 뒤 다시 승인 → `version` 2 |
| 3 | `feat/optical-mall-products` | 도매몰: `ITEMS`, `BRANDS`를 표에서 읽기. 브랜드관에 `brands` 소개. 받은 제안의 `item_key`로 안경 화면 열기. 문의를 실제 브랜드에 보내기. `mall_data.js`는 `?demo`와 표가 없을 때만 씀 | 브랜드 웹에서 승인한 안경이 도매몰 목록·검색·브랜드관에 나옴. 안경원 문의가 브랜드 웹 "받은 문의"에 들어옴 |

1이 먼저이고, 2와 3은 1이 병합된 뒤 따로 할 수 있습니다.

## 10. 팀이 정할 것

1. 로그인 없이 도매몰에서 안경을 보여 줄지 (6절)
2. 브랜드가 승인한 뒤 고치는 동안 도매몰에서 내릴지, 마지막 승인본을 둘지 (2절, 추천: 둠)
3. 소재 묶음: 브랜드 웹에 메탈·나일론·실리콘을 더할지 (4절)
4. 칸 목록에서 이미 `[결정 필요]`인 것: `target_gender` 필수 여부, 가격대 3구간·4구간, `craft_steps`를 웹이 물을지
