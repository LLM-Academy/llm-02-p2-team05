-- Dalion 제품 사진 10장을 제품 사진 표(product_images)에 연결합니다 (2026-12-15). dalion_photos_v1.sql의 새 버전입니다.
-- v1과 다른 점: 테스트 회원 연결(db_data_v1_test_brand_accounts) 뒤로 Dalion 브랜드 id가 바뀌었습니다.
--   옛 id 2be5bc7f-5d87-4ca7-a2a4-fcc2c03262ef → 새 id 9700cbd1-fd9e-4d70-9a70-18013ac8a70d. 제품 id는 그대로입니다.
-- 전제: 사진 10장을 Storage 상자 'product-photos'의 폴더 "9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/"에 먼저 올립니다.
--   파일은 apps/web/assets/products/dalion/ 안의 dl01_side.png ~ dl06_side.png 10개입니다 (DL-01 정면 사진은 없음).
--   지금 파일은 상자 'product-images'의 옛 폴더에만 있고, 도매몰은 'product-photos'에서만 읽습니다.
-- 올리지 않고 실행하면 아래 검사에서 멈춥니다 (깨진 사진 주소가 들어가는 것을 막기 위함).
-- 여러 번 실행해도 됩니다. 먼저 이 제품들의 사진 행(이 폴더 것)을 지우고 다시 넣습니다.
-- 사진은 직접 찍은 것이라고 확인되어 rights_confirmed = true로 넣습니다 (logs/conversations/20261214_dalion_product_images.md).

begin;

do $$
begin
  if (select count(*) from storage.objects
      where bucket_id = 'product-photos'
        and name like '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl0%.png') < 10 then
    raise exception 'product-photos 상자의 9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/ 폴더에 사진 10장이 아직 없습니다. 먼저 올려 주세요.';
  end if;
end $$;

delete from public.product_images
where product_id in (
  '7d0f8a4a-9972-4840-b9fa-6465cf8e0603',
  'c6061ce1-9ef6-4d58-b138-a5ee494faafe',
  '66c3412c-5064-4e43-9139-290ebdba4696',
  '5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2',
  '47468a17-2fc0-4154-bf0b-88f999f586f9',
  '90585885-03e2-4b5f-a966-be8bd944ac62'
)
and image_url like '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/%';

insert into public.product_images (product_id, image_url, image_type, rights_confirmed, sort) values
  ('7d0f8a4a-9972-4840-b9fa-6465cf8e0603', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl01_side.png', 'side', true, 0),
  ('c6061ce1-9ef6-4d58-b138-a5ee494faafe', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl02_front.png', 'front', true, 0),
  ('66c3412c-5064-4e43-9139-290ebdba4696', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl03_front.png', 'front', true, 0),
  ('66c3412c-5064-4e43-9139-290ebdba4696', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl03_side.png', 'side', true, 1),
  ('5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl04_front.png', 'front', true, 0),
  ('5cb6308c-f425-4fc8-8dbb-2b0fdb3317a2', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl04_side.png', 'side', true, 1),
  ('47468a17-2fc0-4154-bf0b-88f999f586f9', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl05_front.png', 'front', true, 0),
  ('47468a17-2fc0-4154-bf0b-88f999f586f9', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl05_side.png', 'side', true, 1),
  ('90585885-03e2-4b5f-a966-be8bd944ac62', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl06_front.png', 'front', true, 0),
  ('90585885-03e2-4b5f-a966-be8bd944ac62', '9700cbd1-fd9e-4d70-9a70-18013ac8a70d/dalion/dl06_side.png', 'side', true, 1);

commit;
