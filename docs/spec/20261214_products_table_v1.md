# 제품 표 (products) v1

브랜드 웹에서 승인한 안경을 안경원 도매몰에 보여 주기 위한 Supabase 표 설계안입니다. 아직 만들지 않았습니다. `[결정 필요]` 표시가 있는 곳은 팀이 정한 뒤 SQL을 씁니다.

- 날짜: 2026-12-14
- 기준: `dev` 9aefdcf
- 관련: [표 칸 목록 v1](../plan/20261210_db_columns_v1.csv), [proposals_v1.sql](../../apps/server/sql/proposals_v1.sql), [안경원 도매몰 화면](../plan/flow/20261211_optical_mall_screens_v1.html)

## 1. 지금 상태

| 곳 | 제품을 어디에 두나 | 문제 |
| --- | --- | --- |
| 브랜드 웹 (`apps/web/js/studio.js`) | 그 브라우저의 `localStorage` 한 곳 (`DB.items`). 직접 올린 사진도 글자(data URL)로 같이 들어 있음 | 다른 사람(안경원)이 읽을 수 없음. 다른 컴퓨터에서 열면 없음 |
| 안경원 도매몰 (`apps/optical/js/mall_data.js`) | 코드에 적은 예시 안경 6개, 브랜드 3곳 | 실제 브랜드 안경이 안 나옴. 여기에 한 문의는 브랜드에 가지 않음 |
| 제안·문의 (`proposals`, `inquiries` 표) | Supabase | 제품 표가 없어서 제품 이름(`item`)과 번호(`item_key`)를 글자로 그대로 담음 |

이미 있는 연결 고리: 브랜드가 제안을 보낼 때 제품마다 번호를 하나 만들어 둡니다 (`S.id = crypto.randomUUID()`, `apps/web/js/market.js` 131줄). 이 번호가 `proposals.item_key`에 들어갑니다. 제품 표의 `id`를 같은 번호로 쓰면 지금 쌓인 제안과 그대로 이어집니다.

## 2. 고른 방식: 승인하면 도매몰에 "올리기"

| 방식 | 내용 | 판단 |
| --- | --- | --- |
| **A. 승인한 내용만 표에 올림 (추천)** | 브랜드 웹은 지금처럼 브라우저에서 고치고, "보내도 됩니다"(승인)를 누를 때 그 순간의 내용을 `products`에 올림 | 브랜드 웹 고칠 곳이 승인 한 곳뿐. "승인해야 나간다"는 지금 약속과 같음 |
| B. 브랜드 웹의 저장을 모두 표로 옮김 | 쓰는 중인 제품까지 모두 Supabase에 저장 | 다른 컴퓨터에서도 이어서 쓸 수 있지만, 저장·불러오기·충돌 처리를 다 새로 만들어야 함. 시연 전에는 크다 |
| C. 표 칸 목록대로 5개 표를 한 번에 (`brands`, `products`, `product_colors`, `product_images`, `pages`) | 정규화 | 지금 화면이 쓰지 않는 칸이 대부분. 나중에 나눠도 됨 |

A로 시작하고, 색·사진·상세페이지 표(C)와 저장 이전(B)은 쓸 화면이 생길 때 나눕니다.

승인 뒤에 브랜드가 내용을 고치면 브랜드 웹에서는 "승인 전"으로 돌아가지만, 도매몰에는 **마지막으로 승인한 내용이 그대로 남습니다** (표 칸 목록의 `pages.approved_at` 규칙 "마지막으로 승인한 판만 보임"과 같음). 다시 승인하면 덮어씁니다. `[결정 필요]` 고치는 동안 도매몰에서 내릴지.

## 3. 표 칸

한 행 = 승인한 안경 하나. 칸 이름은 [표 칸 목록 v1](../plan/20261210_db_columns_v1.csv)의 `products`를 따르고, 지금 브랜드 웹이 묻는 것만 넣습니다.

| 칸 | 형식 | 브랜드 웹 값 (`S.a`) | 도매몰에서 쓰는 곳 | 비고 |
| --- | --- | --- | --- | --- |
| `id` | uuid, 기본 키 | `S.id` (없으면 승인할 때 만듦) | 주소 `#item/번호` | `proposals.item_key`와 같은 값 |
| `maker_id` | uuid → `auth.users` | 로그인한 브랜드 | 브랜드관 묶기 | 기본값 `auth.uid()` |
| `brand` | 글, 1~60자 | `DB.site.name` | 카드, 브랜드관 이름 | 브랜드 표가 생기기 전까지 글로 담음 |
| `model_name` | 글, 1~80자 | `name` | 카드, 검색 | |
| `product_type` | 글 | `type` (optical, sun, blue, sport) | 분류 | |
| `frame_shape` | 글 | `shape` (round, oval, square …) | 그림, 분류 | 도매몰 그림 모양(boston, half)과 이름이 다름. 4절 |
| `rim_type` | 글 | `rim` (full, half, rimless) | 안경 화면 | |
| `lens_width_mm`, `bridge_mm`, `temple_length_mm` | 정수 | `size` "48-21-145"를 셋으로 나눔 | 안경 화면 크기 | |
| `material` | 글, ~60자 | `material` (ti, tiall, ac, mix 또는 직접 쓴 글) | 안경 화면 | 원래 값 그대로 |
| `material_group` | 글 | `material`에서 계산 | 목록의 소재 줄 | 4절 `[결정 필요]` |
| `weight_g` | 정수, 3~80 | `weight` | 카드, 추천 | |
| `weight_with_lenses` | 예/아니오 | `lenses` | 안경 화면 | |
| `colors` | 글 목록 | `colors` (black, silver …) | 색 고르기 C1, C2 … | 색 표는 나중에 |
| `selling_points` | 글 목록 | `pride` (다듬은 뒤) | 안경 화면 | |
| `origin_status` | 글 | `origin` (ok, unsure, no) | 안경 화면 | |
| `price_band` | 글 | `price` (low, mid, high) | 추천 (안경원 가격대와 맞추기) | |
| `moq` | 정수, 비면 "문의" | `moq` ("ask"면 비움) | 카드, 추천 | |
| `lead_time_days` | 정수, 비면 "문의" | `lead` | 안경 화면 | |
| `sample_policy` | 글, 비면 "문의" | `sample` (paid, free) | 안경 화면 | |
| `photo_path` | 글 | 정면 사진 | 카드, 안경 화면 | 예시 사진이면 `sample:s2`처럼, 올린 사진이면 Storage 경로. 5절 |
| `page_link` | 글, 비어도 됨 | `shareLink()` | "상세페이지 보기" | `proposals.link`와 같은 검사 |
| `approved_at` | 날짜·시각 | 승인한 때 | "새로 들어온 안경" 순서 | 서버 시각 |
| `hidden_at` | 날짜·시각, 비어 있음 | "도매몰에서 내리기" | 비어 있지 않으면 안 보임 | 지우지 않고 숨김 (지난 제안·문의가 깨지지 않게) |

넣지 않는 것 (지금 브랜드 웹이 묻지 않음): 렌즈 높이, 테 전체 폭, 다리·코받침 소재, 착용감, 구성품, 반품·보증, 권장 소비자가, 요약 카드(`summary_card`). 브랜드 웹이 묻게 되면 칸을 더합니다.

## 4. 두 웹의 값이 맞지 않는 곳

| 항목 | 브랜드 웹 | 도매몰 예시 | 제안 |
| --- | --- | --- | --- |
| 소재 묶음 | ti, tiall, ac, mix, 직접 쓴 글 | titanium, acetate, metal, soft | ti·tiall → titanium, ac → acetate, mix(앞테 아세테이트) → acetate, 직접 쓴 글 → other("기타" 줄 추가). metal, soft는 브랜드 웹이 고를 수 없음 `[결정 필요]` 브랜드 웹에 메탈·나일론을 더할지 |
| 테 모양 | round, oval, square, rect, cat, poly, aviator, browline, other | round, square, oval, boston, half(그림용) | 표에는 브랜드 웹 값을 그대로 넣고, 사진이 없을 때만 도매몰 그림이 가까운 모양으로 바꿔 그림 |
| 색 | black, silver, brown, gold, navy | 개수만 (C1, C2 …) | 표에는 이름을 넣고 도매몰이 "검정", "은색"으로 보여 줌 |
| 샘플 | paid, free, ask | "유료 10,000원" 같은 글 | 금액은 브랜드 웹이 묻지 않으므로 "유료", "무료", "문의"만 |

## 5. 사진

- 지금 직접 올린 사진은 `localStorage`에만 있어서 링크·QR에도 못 넣고 있습니다 (`screens.js` "직접 올린 사진은 서버를 만든 뒤에 QR로 열 수 있습니다").
- Supabase Storage에 공개 읽기 상자 `product-photos`를 만들고, 승인할 때 정면 사진을 `<maker_id>/<product_id>/front.jpg`로 올립니다. 쓰기는 자기 폴더만 (이미 있는 `ai-uploads` 상자와 같은 규칙, `apps/server/sql/ai_server_v1.sql`).
- 예시 안경 사진(`sample`, `s2`, `s3`)은 올리지 않고 `photo_path`에 `sample:s2`처럼 적어 도매몰이 자기 그림을 씁니다.
- 사진을 쓸 권리 확인(내보내기 화면 체크)을 통과해야 승인되므로, 올리는 사진은 모두 확인을 거친 것입니다.
- 파일 크기 한도 `[확인 필요]` (Supabase 무료 요금제의 Storage 한도를 확인하지 않았음).

## 6. 권한

| 누가 | 무엇을 | 조건 |
| --- | --- | --- |
| 누구나 (로그인 안 해도) | 읽기 | `hidden_at`이 비어 있는 행만. `[결정 필요]` 로그인한 사람만 보게 할지 (12/11 도매몰 화면 기획의 "로그인 없이 안경을 보여 줄지"와 같은 질문). 지금 도매몰은 로그인 없이 예시 안경을 보여 줌 |
| 브랜드 | 올리기·덮어쓰기·내리기 | `maker_id = auth.uid()`인 자기 행만. `approved_at`은 웹이 정하지 못하고 서버 시각 |
| 브랜드 | 자기 숨긴 행 읽기 | 브랜드 웹 "내 제품"에서 내린 것을 보여 주려면 |

`proposals_v1.sql`과 같은 한계가 있습니다: 누가 브랜드인지는 아직 표로 확인하지 않습니다. 안경원 계정도 자기 이름으로 제품을 올릴 수는 있습니다 (accounts 표를 만들면 막음).

함께 고칠 곳: 지금 `inquiries`는 받은 제안 없이 문의하면 `maker_id`를 아무 값이나 넣을 수 있습니다. 제품 표가 생기면 "그 제품을 올린 브랜드에게만 문의할 수 있다"는 조건을 더합니다.

## 7. SQL 초안

아래는 위 결정이 "추천"대로 났을 때의 초안입니다. 실제 파일은 `apps/server/sql/products_v1.sql`로 만들고, 결정이 나면 고칩니다. 실행해 보지 않았습니다 `[미검증]`.

```sql
create table if not exists public.products (
  id uuid primary key,
  maker_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  brand text not null check (char_length(brand) between 1 and 60),
  model_name text not null check (char_length(model_name) between 1 and 80),
  product_type text not null default '',
  frame_shape text not null default '',
  rim_type text not null default '',
  lens_width_mm smallint check (lens_width_mm between 30 and 70),
  bridge_mm smallint check (bridge_mm between 10 and 30),
  temple_length_mm smallint check (temple_length_mm between 100 and 170),
  material text not null default '' check (char_length(material) <= 60),
  material_group text not null default 'other' check (material_group in ('titanium', 'acetate', 'metal', 'soft', 'other')),
  weight_g smallint check (weight_g between 3 and 80),
  weight_with_lenses boolean,
  colors text[] not null default '{}',
  selling_points text[] not null default '{}',
  origin_status text not null default '',
  price_band text not null default '',
  moq integer check (moq between 1 and 10000),
  lead_time_days smallint check (lead_time_days between 1 and 365),
  sample_policy text check (sample_policy in ('paid', 'free')),
  photo_path text not null default '' check (char_length(photo_path) <= 200),
  page_link text not null default '' check (page_link = '' or (page_link ~ '^https?://' and char_length(page_link) <= 20000)),
  approved_at timestamptz not null default now(),
  hidden_at timestamptz
);
create index if not exists products_new on public.products (approved_at desc) where hidden_at is null;
create index if not exists products_maker on public.products (maker_id);

alter table public.products enable row level security;
revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;
-- approved_at은 웹이 쓸 수 없게 칸 목록에서 뺌. 처음에는 기본값, 다시 승인할 때는 트리거가 서버 시각으로 바꿈
grant insert (id, brand, model_name, product_type, frame_shape, rim_type, lens_width_mm, bridge_mm, temple_length_mm, material, material_group, weight_g, weight_with_lenses, colors, selling_points, origin_status, price_band, moq, lead_time_days, sample_policy, photo_path, page_link),
      update (brand, model_name, product_type, frame_shape, rim_type, lens_width_mm, bridge_mm, temple_length_mm, material, material_group, weight_g, weight_with_lenses, colors, selling_points, origin_status, price_band, moq, lead_time_days, sample_policy, photo_path, page_link, hidden_at)
  on public.products to authenticated;

create policy "products: read" on public.products for select to anon, authenticated
  using (hidden_at is null or maker_id = (select auth.uid()));
create policy "products: publish" on public.products for insert to authenticated with check (maker_id = (select auth.uid()));
create policy "products: update" on public.products for update to authenticated
  using (maker_id = (select auth.uid())) with check (maker_id = (select auth.uid()));
```

다시 승인할 때 `approved_at`을 서버 시각으로 바꾸는 트리거와, 숨긴 것을 다시 올릴 때 `hidden_at`을 비우는 처리는 SQL 파일을 쓸 때 넣습니다.

## 8. 작업 순서 (PR 나누기)

| 순서 | 브랜치 (예) | 하는 일 | 확인 |
| --- | --- | --- | --- |
| 1 | `feat/server-products-table` | `apps/server/sql/products_v1.sql` (표, 권한, 트리거, `product-photos` 상자). `inquiries` 문의 조건 보강 | Supabase SQL Editor에서 두 번 실행해도 오류 없음. 안경원 계정으로 남의 행 수정이 막힘 |
| 2 | `feat/web-publish-product` | 브랜드 웹: 승인할 때 사진 올리고 `products`에 올리기(upsert). "도매몰에서 내리기" 버튼. 올리지 못하면 승인은 그대로 두고 "도매몰에는 아직 안 올라감" 안내 | 승인 → 표에 행 생김. 고친 뒤 다시 승인 → 같은 행이 바뀜 |
| 3 | `feat/optical-mall-products` | 도매몰: `ITEMS`, `BRANDS`를 표에서 읽기. 브랜드관은 `maker_id`로 묶기. 받은 제안의 `item_key`로 안경 화면 열기. 문의를 실제 브랜드에 보내기. `mall_data.js`는 `?demo`와 표가 없을 때만 씀 | 브랜드 웹에서 승인한 안경이 도매몰 목록·검색·브랜드관에 나옴. 안경원 문의가 브랜드 웹 "받은 문의"에 들어옴 |

1이 먼저이고, 2와 3은 1이 병합된 뒤 따로 할 수 있습니다.

## 9. 팀이 정할 것

1. 로그인 없이 도매몰에서 안경을 보여 줄지 (6절)
2. 브랜드가 승인한 뒤 고치는 동안 도매몰에서 내릴지, 마지막 승인본을 둘지 (2절, 추천: 둠)
3. 소재 묶음: 브랜드 웹에 메탈·나일론·실리콘을 더할지 (4절)
4. 브랜드 표(`brands`)를 지금 같이 만들지 (추천: 나중에. 지금은 `brand` 글과 `maker_id`로 충분)
