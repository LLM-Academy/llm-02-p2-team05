-- Dalion 브랜드와 제품 6개를 옛 표(products_old_20261214 등)에서 새 표로 옮기는 SQL (2026-12-14).
-- 원본: 옛 표 조회 결과 CSV (brands_old, products_old). 시연용 브랜드이며 [가상]으로 표시된 소개 문장을 그대로 씁니다.
-- 실행 순서: products_v1.sql을 먼저 실행하고, 그다음 이 파일을 Supabase SQL Editor에 붙여 넣고 한 번만 실행합니다.
-- 두 번 실행하면 색상 행이 중복됩니다. 브랜드·제품·상세페이지는 다시 실행해도 됩니다 (on conflict do nothing).
--
-- 브랜드 계정: 옛 브랜드 행의 owner_id(2be5bc7f-...)는 이미 로그인 계정이므로 그 값을 brands.id로 씁니다.
--   그래서 시연용 FK 우회(session_replication_role)는 쓰지 않습니다.
-- 개인 이메일: 옛 브랜드 행의 email은 저장소에 넣지 않습니다 (빈 값).
-- 사진: 이 파일에는 사진 행이 없습니다. 사진은 Storage 'product-photos'에 올린 뒤 따로 넣습니다.
-- 도매몰 노출: 옛 표는 숨김 칸이 없었으므로 지금처럼 보이게 optician 판(pages)을 승인 상태로 넣습니다.
--   숨기려면 아래 pages의 approved_at 칸을 null로 바꾸거나, 실행 뒤 products.hidden_at을 now()로 바꿉니다.
--
-- 옛 칸 → 새 칸: kind→product_type, shape→frame_shape, rim→rim_type, material→front_material,
--   mat_group→material_group, lens_mm→lens_width_mm, temple_mm→temple_length_mm, lead_days→lead_time_days,
--   sample 유료→paid / 무료 1회→free, price(high/mid/low)→price_band, colors→product_colors.
--   옛 표에 없는 칸(무게 외 치수, 가격 원, 판매 포인트 등)은 비워 둡니다.

begin;

-- 1. 브랜드 (옛 owner_id를 그대로 씀)
insert into public.brands (id, name, target_ages, email, sales_channels, story, motto, quote, strengths)
values (
  '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef',
  'Dalion',
  array['30~50대'],
  '',
  '{}',
  '무게는 안경을 고를 때 가장 먼저 잊히고, 쓰고 나서 가장 늦게 불편해지는 것입니다. Dalion은 대구의 작은 공장에서 티타늄 테를 한 개씩 만듭니다. 마지막 연마는 사람 손으로 하고, 얼굴에 올렸을 때 쓰고 있는지 잊을 만큼 가벼운 테를 목표로 합니다. [가상]',
  '',
  '쓰고 있는 줄 잊을 만큼, 가볍게.',
  array['가벼움', '손으로 다듬음', '오래 쓰기']
)
on conflict (id) do nothing;

-- 2. 제품 6개 (옛 id를 그대로 씀)
insert into public.products (id, brand_id, model_name, product_type, frame_shape, rim_type,
  lens_width_mm, bridge_mm, temple_length_mm, front_material, material_group, weight_g,
  price_band, moq, lead_time_days, sample_policy, origin_status, created_at, hidden_at)
values
  ('7d0f8a4a-9972-4840-b9fa-6465cf8e0603', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef', 'DL-01', '안경테', '오벌', '풀림',
    48, 21, 145, '티타늄', 'titanium', 14, 'high', 30, 28, 'paid', '', now(), null),
  ('c6061ce1-9ef6-4d58-b138-a5ee494faafe', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef', 'DL-02', '안경테', '라운드', '풀림',
    46, 18, 140, '베타 티타늄', 'titanium', 20, 'mid', 30, 28, 'paid', '', now(), null),
  ('66c3412c-5064-4e43-9139-290ebdba4696', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef', 'DL-03', '안경테', '스퀘어', '풀림',
    50, 19, 145, '아세테이트', 'acetate', 31, 'low', 30, 30, 'free', '', now(), null),
  ('5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef', 'DL-04', '안경테', '라운드', '풀림',
    48, 18, 140, '스테인리스', 'metal', 15, 'low', 30, 32, 'free', '', now(), null),
  ('47468a17-2fc0-4154-bf0b-88f999f586f9', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef', 'DL-05', '안경테', '오벌', '풀림',
    50, 19, 145, '아세테이트 (뿔테)', 'acetate', 25, 'low', 30, 30, 'paid', '', now(), null),
  ('90585885-03e2-4b5f-a966-be8bd944ac62', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef', 'DL-06', '안경테', '스퀘어', '반무테',
    52, 17, 138, '티타늄', 'titanium', 19, 'mid', 30, 35, 'free', '', now(), null)
on conflict (id) do nothing;

-- 3. 색상 (옛 colors 배열을 한 줄씩)
insert into public.product_colors (product_id, color_group, color_name, color_code, sort) values
  ('7d0f8a4a-9972-4840-b9fa-6465cf8e0603', '블랙', '블랙', '', 0),
  ('7d0f8a4a-9972-4840-b9fa-6465cf8e0603', '실버', '실버', '', 1),
  ('7d0f8a4a-9972-4840-b9fa-6465cf8e0603', '브라운', '브라운', '', 2),
  ('c6061ce1-9ef6-4d58-b138-a5ee494faafe', '블랙', '블랙', '', 0),
  ('c6061ce1-9ef6-4d58-b138-a5ee494faafe', '그레이', '그레이', '', 1),
  ('66c3412c-5064-4e43-9139-290ebdba4696', '브라운', '브라운', '', 0),
  ('66c3412c-5064-4e43-9139-290ebdba4696', '블랙', '블랙', '', 1),
  ('5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2', '실버', '실버', '', 0),
  ('5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2', '그레이', '그레이', '', 1),
  ('47468a17-2fc0-4154-bf0b-88f999f586f9', '블랙', '블랙', '', 0),
  ('47468a17-2fc0-4154-bf0b-88f999f586f9', '브라운', '브라운', '', 1),
  ('90585885-03e2-4b5f-a966-be8bd944ac62', '실버', '실버', '', 0),
  ('90585885-03e2-4b5f-a966-be8bd944ac62', '블랙', '블랙', '', 1);

-- 4. 도매몰 노출용 상세페이지 (optician 판 1, 승인 상태)
insert into public.pages (product_id, listing_type, version, copy, approved_at) values
  ('7d0f8a4a-9972-4840-b9fa-6465cf8e0603', 'optician', 1, '{}'::jsonb, now()),
  ('c6061ce1-9ef6-4d58-b138-a5ee494faafe', 'optician', 1, '{}'::jsonb, now()),
  ('66c3412c-5064-4e43-9139-290ebdba4696', 'optician', 1, '{}'::jsonb, now()),
  ('5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2', 'optician', 1, '{}'::jsonb, now()),
  ('47468a17-2fc0-4154-bf0b-88f999f586f9', 'optician', 1, '{}'::jsonb, now()),
  ('90585885-03e2-4b5f-a966-be8bd944ac62', 'optician', 1, '{}'::jsonb, now())
on conflict (product_id, listing_type, version) do nothing;

commit;
