-- Dalion 제품 사진 10장을 제품 사진 표(product_images)에 연결합니다 (2026-12-14).
-- 전제 1: 사진 10장을 Storage 상자 'product-photos'의 폴더 "2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/"에 먼저 올렸어야 합니다.
--   올린 파일 이름은 apps/web/assets/products/dalion/ 안의 파일과 같습니다 (dl01_side.png ~ dl06_side.png).
--   DL-01 정면 사진은 아직 없어서 올리지 않습니다.
-- 전제 2: dalion_brand_seed_v1.sql을 먼저 실행해서 제품 6개가 있어야 합니다.
-- 여러 번 실행해도 됩니다. 먼저 이 제품들의 사진 행을 지우고 다시 넣습니다.
-- 사진 주소(image_url)는 상자 안의 경로입니다. 도매몰 주소는 products_db.js가 만듭니다.
-- 사진은 직접 찍은 것이라고 확인되어 rights_confirmed = true로 넣습니다 (logs/conversations/20261214_dalion_product_images.md).

begin;

delete from public.product_images
where product_id in (
  '7d0f8a4a-9972-4840-b9fa-6465cf8e0603',
  'c6061ce1-9ef6-4d58-b138-a5ee494faafe',
  '66c3412c-5064-4e43-9139-290ebdba4696',
  '5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2',
  '47468a17-2fc0-4154-bf0b-88f999f586f9',
  '90585885-03e2-4b5f-a966-be8bd944ac62'
)
and image_url like '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/%';

insert into public.product_images (product_id, image_url, image_type, rights_confirmed, sort) values
  ('7d0f8a4a-9972-4840-b9fa-6465cf8e0603', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl01_side.png', 'side', true, 0),
  ('c6061ce1-9ef6-4d58-b138-a5ee494faafe', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl02_front.png', 'front', true, 0),
  ('66c3412c-5064-4e43-9139-290ebdba4696', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl03_front.png', 'front', true, 0),
  ('66c3412c-5064-4e43-9139-290ebdba4696', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl03_side.png', 'side', true, 1),
  ('5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl04_front.png', 'front', true, 0),
  ('5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl04_side.png', 'side', true, 1),
  ('47468a17-2fc0-4154-bf0b-88f999f586f9', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl05_front.png', 'front', true, 0),
  ('47468a17-2fc0-4154-bf0b-88f999f586f9', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl05_side.png', 'side', true, 1),
  ('90585885-03e2-4b5f-a966-be8bd944ac62', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl06_front.png', 'front', true, 0),
  ('90585885-03e2-4b5f-a966-be8bd944ac62', '2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef/dalion/dl06_side.png', 'side', true, 1);

commit;
