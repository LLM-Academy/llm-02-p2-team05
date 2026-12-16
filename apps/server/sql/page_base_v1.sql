-- 상세페이지 에이전트 기반 (F2 1단계: A3 사진 분석, A4 공통 틀)
-- 설계: docs/agent/20261215_data_and_features_v2.md 2-1(brands.frame), 2-2(products.analysis)
-- 적용 전제: products_v1.sql (brands, products 표)
-- 칸을 더하고, 본인 줄에만 쓰는 저장 함수 둘을 둡니다. 읽기 범위는 표에 이미 있는 정책을 그대로 따릅니다.

alter table public.products add column if not exists analysis jsonb;
alter table public.brands add column if not exists frame jsonb;

comment on column public.products.analysis is
  'AI 시각 분석(photo_analyze): mood, target_gender, age_hint, suits_face, palette, finish, scenes, detail_notes, copy_seeds. 대표님이 확인한 값';
comment on column public.brands.frame is
  'AI 공통 틀(frame): order(강점 순서), tone, direction, story. 대표님이 고칠 수 있음';

-- 웹이 승인(publish_product) 뒤에 부르는 저장 함수. 본인 줄만 고칩니다. publish_product는 건드리지 않습니다.
create or replace function public.save_product_analysis(p_id uuid, p_analysis jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if p_analysis is not null and (jsonb_typeof(p_analysis) <> 'object' or pg_column_size(p_analysis) > 4000) then
    raise exception 'analysis must be a small object' using errcode = '22023';
  end if;
  update public.products set analysis = p_analysis where id = p_id and brand_id = auth.uid();
end $$;

create or replace function public.save_brand_frame(p_frame jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if p_frame is not null and (jsonb_typeof(p_frame) <> 'object' or pg_column_size(p_frame) > 4000) then
    raise exception 'frame must be a small object' using errcode = '22023';
  end if;
  update public.brands set frame = p_frame where id = auth.uid();
end $$;

revoke execute on function public.save_product_analysis(uuid, jsonb), public.save_brand_frame(jsonb) from public, anon;
grant execute on function public.save_product_analysis(uuid, jsonb), public.save_brand_frame(jsonb) to authenticated;

-- 확인 (적용 뒤)
-- select column_name, data_type from information_schema.columns
--  where table_schema='public' and ((table_name='products' and column_name='analysis') or (table_name='brands' and column_name='frame'));
