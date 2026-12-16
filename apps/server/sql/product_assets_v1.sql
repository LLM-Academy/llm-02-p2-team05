-- F2 3단계 (v7 A8, X2): AI가 만든 이미지의 이력.
-- 이미지 파일은 여기에 넣지 않습니다. 상세페이지에 쓴 사진은 올리기 때 product-photos 저장소에 올라가고, 이 표는 "어떤 조건으로 만들었고 원본과 같다고 확인됐는지"만 적습니다.
-- 읽기는 본인(브랜드) 줄만, 쓰기는 save_product_asset 함수로만. 적용 순서: 이 파일 하나. 다시 실행해도 됩니다.

create table if not exists public.product_assets (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  ref text not null check (length(ref) between 8 and 64),
  kind text not null default 'generated' check (kind in ('original', 'generated', 'edited')),
  view text not null check (view in ('front', 'a45', 'side', 'zoom', 'wear', 'scene')),
  check_status text not null default 'unknown' check (check_status in ('same', 'different', 'unknown')),
  check_diff jsonb not null default '[]' check (jsonb_typeof(check_diff) = 'array' and pg_column_size(check_diff) <= 600),
  guessed boolean not null default false,
  params jsonb not null default '{}' check (jsonb_typeof(params) = 'object' and pg_column_size(params) <= 600),
  brief_version integer check (brief_version is null or brief_version >= 1),
  created_at timestamptz not null default now(),
  unique (product_id, ref)
);
create index if not exists product_assets_product on public.product_assets (product_id, created_at desc);
alter table public.product_assets enable row level security;
revoke all on public.product_assets from anon, authenticated;
grant select on public.product_assets to authenticated;
drop policy if exists "product_assets: own read" on public.product_assets;
create policy "product_assets: own read" on public.product_assets for select to authenticated using (brand_id = (select auth.uid()));

create or replace function public.save_product_asset(p_product uuid, p_ref text, p_view text, p_status text, p_diff jsonb default '[]', p_params jsonb default '{}',
                                                      p_guessed boolean default false, p_kind text default 'generated') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v uuid;
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if p_kind not in ('original', 'generated', 'edited') or p_view not in ('front', 'a45', 'side', 'zoom', 'wear', 'scene') or p_status not in ('same', 'different', 'unknown') then
    raise exception 'bad value' using errcode = '22023';
  end if;
  if length(coalesce(p_ref, '')) not between 8 and 64 or jsonb_typeof(p_diff) is distinct from 'array' or jsonb_typeof(p_params) is distinct from 'object'
     or pg_column_size(p_diff) > 600 or pg_column_size(p_params) > 600 then
    raise exception 'bad shape' using errcode = '22023';
  end if;
  if not exists (select 1 from public.products x where x.id = p_product and x.brand_id = me) then
    raise exception 'not your product' using errcode = '42501';
  end if;
  insert into public.product_assets (brand_id, product_id, ref, kind, view, check_status, check_diff, guessed, params, brief_version)
  values (me, p_product, p_ref, p_kind, p_view, p_status, p_diff, p_guessed, p_params,
          (select max(b.version) from public.promo_briefs b where b.product_id = p_product and b.kind = 'detail'))
  on conflict (product_id, ref) do nothing
  returning id into v;
  delete from public.product_assets a where a.product_id = p_product and a.id in (
    select id from public.product_assets where product_id = p_product order by created_at desc offset 40);  -- 제품마다 최근 40개만
  return v;
end $$;
revoke execute on function public.save_product_asset(uuid, text, text, text, jsonb, jsonb, boolean, text) from public, anon;
grant execute on function public.save_product_asset(uuid, text, text, text, jsonb, jsonb, boolean, text) to authenticated;
