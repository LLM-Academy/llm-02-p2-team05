-- 한글 폴더명 때문에 Storage에 올라가지 못한 오와미 사진 57장의 image_url을 ASCII 경로로 바꿉니다.
-- 규칙(upload_demo_photos.py의 ascii_key와 같음): 한글이 든 폴더 'owm/akari-아카리-등불-f84eb4' -> 'owm/p_f84eb4'
-- 순서: 1) upload_demo_photos.py로 사진을 올린다(새 경로로 올라감)  2) 이 SQL을 실행한다.
-- 안전장치: 새 경로의 파일이 product-photos 상자에 실제로 있는 행만 바꿉니다. 올리기 전에 실행해도 아무것도 바뀌지 않고,
--          다시 실행해도 됩니다.

with m as (
  select pi.id,
         'demo/images/' || split_part(pi.image_url, '/', 3) || '/p_' ||
         (regexp_match(split_part(pi.image_url, '/', 4), '-([0-9a-f]{6})$'))[1] || '/' ||
         split_part(pi.image_url, '/', 5) as new_url
  from public.product_images pi
  where pi.image_url like 'demo/images/%' and pi.image_url ~ '[^\x20-\x7e]'
)
update public.product_images pi
set image_url = m.new_url
from m
where pi.id = m.id
  and exists (select 1 from storage.objects o where o.bucket_id = 'product-photos' and o.name = m.new_url);

-- 확인: 아직 파일이 없는 행 (모두 올린 뒤에는 0이어야 합니다)
select count(*) as still_missing
from public.product_images pi
where pi.image_url not like 'product-images/%'
  and not exists (select 1 from storage.objects o where o.bucket_id = 'product-photos' and o.name = pi.image_url);
