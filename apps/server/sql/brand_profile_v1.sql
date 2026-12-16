-- 브랜드 상세 소개(연혁, 만드는 생각, 공장, 만드는 순서, 품질)를 도매몰 브랜드관에 올립니다.
-- 브랜드 웹(apps/web/js/mall_link.js)이 제품을 올린 뒤 부르고, 도매몰(apps/optical/js/mall.js story())이 brands.public_profile에서 읽습니다.
-- 제품 올리기(publish_product)는 건드리지 않습니다. 본인 브랜드 행만 고치고, 정해 둔 칸만 받으며, 값이 null인 칸은 지웁니다.
-- 없는 칸은 그대로 둡니다 (이미 들어 있는 다른 칸을 지우지 않음). 적용: Supabase SQL editor 또는 apply_migration.
create or replace function public.save_brand_profile(profile jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  allowed text[] := array['story_long', 'quote', 'philosophy', 'history', 'process', 'factory', 'quality'];
  keep jsonb;
  drop_keys text[];
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if jsonb_typeof(profile) is distinct from 'object' then
    raise exception 'profile must be an object' using errcode = '22023';
  end if;
  if length(profile::text) > 20000 then
    raise exception 'profile too large' using errcode = '22023';
  end if;
  select coalesce(jsonb_object_agg(e.k, e.v), '{}'::jsonb) into keep from jsonb_each(profile) as e(k, v) where e.k = any (allowed) and jsonb_typeof(e.v) <> 'null';
  select coalesce(array_agg(k), '{}'::text[]) into drop_keys from jsonb_object_keys(profile) as k where k = any (allowed);
  update public.brands set public_profile = (coalesce(public_profile, '{}'::jsonb) - drop_keys) || keep, updated_at = now() where id = me;
end $$;

revoke execute on function public.save_brand_profile(jsonb) from public, anon;
grant execute on function public.save_brand_profile(jsonb) to authenticated;
