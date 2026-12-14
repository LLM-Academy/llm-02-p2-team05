-- 제품 표 5개: 브랜드 웹에서 승인한 안경을 안경원 도매몰에 보여 줍니다. 설계는 docs/spec/20261214_products_table_v1.md (PR #208).
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다. proposals_v1.sql을 먼저 실행해야 합니다 (6번이 inquiries를 고침).
-- 칸 이름은 docs/plan/20261210_db_columns_v1.csv를 따릅니다. 지금 브랜드 웹이 묻지 않는 칸은 비어 있어도 됩니다.
--
-- 쓰기는 함수 두 개로만 합니다: publish_product(승인할 때 5개 표에 한 번에 올림), set_product_hidden(도매몰에서 내리기·다시 올리기).
-- 웹이 표에 직접 쓰지 못하게 해서, 승인한 때(approved_at)와 판 번호(version)를 서버만 정합니다.
-- 설계안 7절은 함수를 부른 사람 권한(security invoker)으로 돌린다고 했으나, 그러면 웹이 표에 직접 쓰는 길도 열어야 해서 security definer로 바꾸고 함수 안에서 본인 것만 고치게 했습니다.
--
-- 팀이 정하기 전이라 설계안의 추천대로 둔 것 [결정 필요]:
--   - 로그인하지 않은 사람도 도매몰 안경을 읽음 (아래 grant ... to anon). 막으려면 anon을 빼면 됩니다.
--   - 승인한 뒤 브랜드가 고치는 동안에도 마지막 승인본이 도매몰에 남음.
-- 한계: 누가 브랜드인지는 아직 표로 확인하지 않습니다. 안경원 계정도 자기 이름으로 제품을 올릴 수 있습니다 (accounts 표를 만들면 막음).

-- 1. 표 ------------------------------------------------------------------

-- 브랜드. 계정 하나가 브랜드 하나입니다 (id = 브랜드 계정).
create table if not exists public.brands (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  target_ages text[] not null default '{}',
  email text not null default '' check (char_length(email) <= 120),
  sales_channels text[] not null default '{}',
  makes_own boolean,
  monthly_capacity integer check (monthly_capacity between 1 and 1000000),
  story text not null default '' check (char_length(story) <= 400),
  founded_year smallint check (founded_year between 1940 and 2100),
  motto text not null default '' check (char_length(motto) <= 60),
  strengths text[] not null default '{}',
  quote text not null default '' check (char_length(quote) <= 120),
  updated_at timestamptz not null default now()
);

-- 제품. id는 브랜드 웹의 제품 번호(S.id)라서 proposals.item_key, inquiries.item_key와 같은 값입니다.
create table if not exists public.products (
  id uuid primary key,
  brand_id uuid not null references public.brands (id) on delete cascade,
  model_name text not null check (char_length(model_name) between 1 and 80),
  product_type text not null default '' check (char_length(product_type) <= 20),
  frame_shape text not null default '' check (char_length(frame_shape) <= 20),
  rim_type text not null default '' check (char_length(rim_type) <= 20),
  lens_width_mm smallint check (lens_width_mm between 30 and 70),
  bridge_mm smallint check (bridge_mm between 10 and 30),
  temple_length_mm smallint check (temple_length_mm between 100 and 170),
  lens_height_mm smallint check (lens_height_mm between 15 and 70),
  frame_width_mm smallint check (frame_width_mm between 100 and 170),
  front_material text not null default '' check (char_length(front_material) <= 60),
  temple_material text not null default '' check (char_length(temple_material) <= 60),
  material_group text not null default 'other' check (material_group in ('titanium', 'acetate', 'metal', 'soft', 'other')),
  nose_pad_material text not null default '' check (char_length(nose_pad_material) <= 60),
  weight_g smallint check (weight_g between 3 and 80),
  weight_with_lenses boolean,
  selling_points text[] not null default '{}',
  fit_features text[] not null default '{}',
  target_gender text not null default '' check (char_length(target_gender) <= 20),
  hinge_type text not null default '' check (char_length(hinge_type) <= 60),
  lens_info text not null default '' check (char_length(lens_info) <= 200),
  package_items text[] not null default '{}',
  origin_status text not null default '' check (origin_status in ('', 'ok', 'unsure', 'no')),
  frame_marking text not null default '' check (char_length(frame_marking) <= 60),
  craft_steps text[] not null default '{}',
  price_band text not null default '' check (price_band in ('', 'low', 'mid', 'high')),
  retail_price_krw integer check (retail_price_krw between 1 and 100000000),
  moq integer check (moq between 1 and 10000),                -- 비면 '문의'
  lead_time_days smallint check (lead_time_days between 1 and 365), -- 비면 '문의'
  sample_policy text check (sample_policy in ('paid', 'free')),     -- 비면 '문의'
  return_policy text not null default '' check (char_length(return_policy) <= 300),
  warranty text not null default '' check (char_length(warranty) <= 300),
  reorder_parts text not null default '' check (char_length(reorder_parts) <= 300),
  info_confirmed_at timestamptz,
  summary_card jsonb,
  created_at timestamptz not null default now(),
  hidden_at timestamptz,
  check (cardinality(selling_points) <= 10 and cardinality(fit_features) <= 10 and cardinality(package_items) <= 10 and cardinality(craft_steps) <= 10),
  check (summary_card is null or pg_column_size(summary_card) <= 20000)
);
create index if not exists products_brand on public.products (brand_id);
create index if not exists products_new on public.products (created_at desc) where hidden_at is null;

-- 색상. 다시 승인하면 그 제품의 색을 모두 지우고 새로 넣습니다.
create table if not exists public.product_colors (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_group text not null check (char_length(color_group) between 1 and 20),
  color_name text not null default '' check (char_length(color_name) <= 40),
  color_code text not null default '' check (char_length(color_code) <= 20),
  sort smallint not null default 0
);
create index if not exists product_colors_product on public.product_colors (product_id, sort);

-- 사진. image_url은 Storage 'product-photos' 상자 안 경로이거나, 예시 안경이면 'sample:s2' 같은 이름입니다.
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_id uuid references public.product_colors (id) on delete set null,
  image_url text not null check (char_length(image_url) between 1 and 300),
  image_type text not null check (image_type in ('front', 'a45', 'side', 'zoom', 'wear', 'color', 'case', 'mood')),
  rights_confirmed boolean not null default false,
  sort smallint not null default 0
);
create index if not exists product_images_product on public.product_images (product_id, sort);

-- 상세페이지. 입점 유형마다, 승인할 때마다 한 행씩 쌓입니다. 도매몰은 optician의 마지막 판만 씁니다.
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  listing_type text not null check (listing_type in ('optician', 'fashion', 'general')),
  version integer not null check (version > 0),
  copy jsonb not null default '{}' check (pg_column_size(copy) <= 100000),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_id, listing_type, version)
);

-- 2. 읽기 권한 --------------------------------------------------------------

-- 도매몰에 나오는 제품: optician 판을 승인했고 숨기지 않은 것.
-- 읽기 규칙 안에서 표를 다시 읽으므로, 규칙이 서로를 부르며 맴돌지 않게 security definer로 둡니다.
create or replace function public.in_mall(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.products x join public.pages g on g.product_id = x.id
    where x.id = p and x.hidden_at is null and g.listing_type = 'optician' and g.approved_at is not null)
$$;

-- 이 제품을 올린 브랜드가 지금 로그인한 사람인지.
create or replace function public.owns_product(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.products x where x.id = p and x.brand_id = (select auth.uid()))
$$;

revoke execute on function public.in_mall(uuid), public.owns_product(uuid) from public;
grant execute on function public.in_mall(uuid), public.owns_product(uuid) to anon, authenticated;

alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_colors enable row level security;
alter table public.product_images enable row level security;
alter table public.pages enable row level security;

-- 읽기만 줍니다. 쓰기는 아래 함수로만 합니다.
revoke all on public.brands, public.products, public.product_colors, public.product_images, public.pages from anon, authenticated;
grant select on public.products, public.product_colors, public.product_images, public.pages to anon, authenticated;
-- 브랜드 이메일 칸은 아무도 표에서 바로 읽지 못합니다 (모르는 사람이 모아 가지 못하게). 그래서 brands는 이메일 칸을 빼고 골라 읽어야 합니다.
-- 이메일은 아래 brand_email()로 한 브랜드씩 읽습니다. 익명 로그인 계정도 authenticated 역할이라, 역할만으로는 막지 못하기 때문입니다.
grant select (id, name, target_ages, sales_channels, makes_own, monthly_capacity, story, founded_year, motto, strengths, quote, updated_at) on public.brands to anon, authenticated;

drop policy if exists "brands: read" on public.brands;
drop policy if exists "products: read" on public.products;
drop policy if exists "product_colors: read" on public.product_colors;
drop policy if exists "product_images: read" on public.product_images;
drop policy if exists "pages: read" on public.pages;
-- 브랜드: 본인, 또는 도매몰에 나오는 제품이 하나라도 있는 브랜드
create policy "brands: read" on public.brands for select to anon, authenticated
  using (id = (select auth.uid()) or exists (select 1 from public.products x where x.brand_id = brands.id and public.in_mall(x.id)));
-- 제품·색·사진: 도매몰에 나오는 것, 또는 본인 것(숨긴 것 포함)
create policy "products: read" on public.products for select to anon, authenticated
  using (brand_id = (select auth.uid()) or public.in_mall(id));
create policy "product_colors: read" on public.product_colors for select to anon, authenticated
  using (public.in_mall(product_id) or public.owns_product(product_id));
create policy "product_images: read" on public.product_images for select to anon, authenticated
  using (public.in_mall(product_id) or public.owns_product(product_id));
-- 브랜드 이메일: 정식으로 로그인한 사람(익명 계정 아님)에게, 본인 브랜드나 도매몰에 안경이 나오는 브랜드만 돌려줍니다. 아니면 빈 값.
create or replace function public.brand_email(brand uuid) returns text
language sql stable security definer set search_path = '' as $$
  select b.email from public.brands b
  where b.id = brand and (select auth.uid()) is not null
    and not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false)
    and (b.id = (select auth.uid()) or exists (select 1 from public.products x where x.brand_id = b.id and public.in_mall(x.id)))
$$;
revoke execute on function public.brand_email(uuid) from public, anon;
grant execute on function public.brand_email(uuid) to authenticated;

-- 판: 도매몰용(optician)으로 승인한 판, 또는 본인 것(패션몰·종합몰용 포함)
create policy "pages: read" on public.pages for select to anon, authenticated
  using ((listing_type = 'optician' and approved_at is not null and public.in_mall(product_id)) or public.owns_product(product_id));

-- 3. 승인할 때 올리기 ---------------------------------------------------------

-- 브랜드 웹이 승인할 때 한 번 부릅니다: sb.rpc("publish_product", { body: {...} })
-- body = {
--   brand:   { name, target_ages, email, story, founded_year, motto, strengths, quote, ... brands 칸 },
--   product: { id, model_name, product_type, ... products 칸 },
--   colors:  [{ color_group, color_name, color_code }, ...]         -- 순서대로 sort
--   images:  [{ image_url, image_type, color_code, rights_confirmed }, ...]  -- 첫 장은 front
--   page:    { listing_type, copy }
-- }
-- 한 번에(트랜잭션) 처리해서, 중간에 실패하면 아무것도 바뀌지 않습니다. 돌려주는 값: { product_id, listing_type, version }
create or replace function public.publish_product(body jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  b public.brands;
  p public.products;
  pid uuid;
  owner uuid;
  kind text := body #>> '{page,listing_type}';
  next_version integer;
  c jsonb;
  i jsonb;
  n integer := 0;
  photo_dir text;
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if jsonb_typeof(body -> 'brand') is distinct from 'object' or jsonb_typeof(body -> 'product') is distinct from 'object' then
    raise exception 'brand and product are required' using errcode = '22023';
  end if;
  if jsonb_array_length(coalesce(body -> 'colors', '[]')) > 20 or jsonb_array_length(coalesce(body -> 'images', '[]')) > 20 then
    raise exception 'too many colors or images' using errcode = '22023';
  end if;

  pid := (body #>> '{product,id}')::uuid;
  if pid is null then raise exception 'product.id is required' using errcode = '22023'; end if;
  -- 같은 번호를 동시에 올리는 것을 막으려고 이 번호로 잠급니다 (트랜잭션이 끝나면 풀림).
  perform pg_advisory_xact_lock(hashtextextended(pid::text, 0));
  select x.brand_id into owner from public.products x where x.id = pid;
  if found and owner <> me then raise exception 'not your product' using errcode = '42501'; end if;
  -- 제품 번호는 브랜드 웹이 만들어 제안(item_key)으로 안경원에 보낸 적이 있습니다. 그 번호를 본 다른 사람이 먼저 차지하지 못하게,
  -- 그 번호로 가장 먼저 제안을 보낸 사람만 처음 올릴 수 있게 합니다. 보낸 때(sent_at)는 서버가 정하므로, 번호를 나중에 안 사람이 제안을 더 보내도 주인이 되지 못합니다.
  if not found then
    select q.maker_id into owner from public.proposals q where q.item_key = pid::text order by q.sent_at, q.id limit 1;
    if found and owner <> me then raise exception 'not your product' using errcode = '42501'; end if;
  end if;

  -- 브랜드: 웹이 보낸 칸을 표의 형식으로 읽고, 번호와 시각은 서버가 정합니다.
  b := jsonb_populate_record(null::public.brands, body -> 'brand');
  insert into public.brands as t (id, name, target_ages, email, sales_channels, makes_own, monthly_capacity, story, founded_year, motto, strengths, quote, updated_at)
  values (me, b.name, coalesce(b.target_ages, '{}'), coalesce(b.email, ''), coalesce(b.sales_channels, '{}'), b.makes_own, b.monthly_capacity,
          coalesce(b.story, ''), b.founded_year, coalesce(b.motto, ''), coalesce(b.strengths, '{}'), coalesce(b.quote, ''), now())
  on conflict (id) do update set
    name = excluded.name, target_ages = excluded.target_ages, email = excluded.email, sales_channels = excluded.sales_channels,
    makes_own = excluded.makes_own, monthly_capacity = excluded.monthly_capacity, story = excluded.story, founded_year = excluded.founded_year,
    motto = excluded.motto, strengths = excluded.strengths, quote = excluded.quote, updated_at = now();

  -- 제품: 다시 승인하면 덮어쓰고, 내렸던 것이면 다시 올립니다.
  p := jsonb_populate_record(null::public.products, body -> 'product');
  insert into public.products as t (
    id, brand_id, model_name, product_type, frame_shape, rim_type, lens_width_mm, bridge_mm, temple_length_mm, lens_height_mm, frame_width_mm,
    front_material, temple_material, material_group, nose_pad_material, weight_g, weight_with_lenses, selling_points, fit_features, target_gender,
    hinge_type, lens_info, package_items, origin_status, frame_marking, craft_steps, price_band, retail_price_krw, moq, lead_time_days,
    sample_policy, return_policy, warranty, reorder_parts, info_confirmed_at, summary_card, created_at, hidden_at)
  values (
    pid, me, p.model_name, coalesce(p.product_type, ''), coalesce(p.frame_shape, ''), coalesce(p.rim_type, ''), p.lens_width_mm, p.bridge_mm, p.temple_length_mm,
    p.lens_height_mm, p.frame_width_mm, coalesce(p.front_material, ''), coalesce(p.temple_material, ''), coalesce(p.material_group, 'other'),
    coalesce(p.nose_pad_material, ''), p.weight_g, p.weight_with_lenses, coalesce(p.selling_points, '{}'), coalesce(p.fit_features, '{}'),
    coalesce(p.target_gender, ''), coalesce(p.hinge_type, ''), coalesce(p.lens_info, ''), coalesce(p.package_items, '{}'), coalesce(p.origin_status, ''),
    coalesce(p.frame_marking, ''), coalesce(p.craft_steps, '{}'), coalesce(p.price_band, ''), p.retail_price_krw, p.moq, p.lead_time_days,
    p.sample_policy, coalesce(p.return_policy, ''), coalesce(p.warranty, ''), coalesce(p.reorder_parts, ''),
    coalesce(p.info_confirmed_at, now()), p.summary_card, now(), null)
  on conflict (id) do update set
    model_name = excluded.model_name, product_type = excluded.product_type, frame_shape = excluded.frame_shape, rim_type = excluded.rim_type,
    lens_width_mm = excluded.lens_width_mm, bridge_mm = excluded.bridge_mm, temple_length_mm = excluded.temple_length_mm,
    lens_height_mm = excluded.lens_height_mm, frame_width_mm = excluded.frame_width_mm, front_material = excluded.front_material,
    temple_material = excluded.temple_material, material_group = excluded.material_group, nose_pad_material = excluded.nose_pad_material,
    weight_g = excluded.weight_g, weight_with_lenses = excluded.weight_with_lenses, selling_points = excluded.selling_points,
    fit_features = excluded.fit_features, target_gender = excluded.target_gender, hinge_type = excluded.hinge_type, lens_info = excluded.lens_info,
    package_items = excluded.package_items, origin_status = excluded.origin_status, frame_marking = excluded.frame_marking,
    craft_steps = excluded.craft_steps, price_band = excluded.price_band, retail_price_krw = excluded.retail_price_krw, moq = excluded.moq,
    lead_time_days = excluded.lead_time_days, sample_policy = excluded.sample_policy, return_policy = excluded.return_policy,
    warranty = excluded.warranty, reorder_parts = excluded.reorder_parts, info_confirmed_at = excluded.info_confirmed_at,
    summary_card = excluded.summary_card, hidden_at = null
  where t.brand_id = me
  returning t.brand_id into owner;
  -- 덮어쓰지 못했으면(남의 제품) 색·사진을 지우기 전에 멈춥니다.
  if owner is distinct from me then raise exception 'not your product' using errcode = '42501'; end if;

  -- 색과 사진은 모두 지우고 새로 넣습니다.
  delete from public.product_images where product_id = pid;
  delete from public.product_colors where product_id = pid;
  for c in select * from jsonb_array_elements(coalesce(body -> 'colors', '[]')) loop
    insert into public.product_colors (product_id, color_group, color_name, color_code, sort)
    values (pid, c ->> 'color_group', coalesce(c ->> 'color_name', ''), coalesce(c ->> 'color_code', 'C' || (n + 1)), n);
    n := n + 1;
  end loop;

  -- 사진은 본인 폴더(<브랜드 번호>/<제품 번호>/) 안이거나 예시 안경('sample:')만 받습니다. 쓸 권리를 확인한 사진만 받습니다.
  photo_dir := me::text || '/' || pid::text || '/';
  n := 0;
  for i in select * from jsonb_array_elements(coalesce(body -> 'images', '[]')) loop
    if not (i ->> 'image_url' like 'sample:%' or (left(i ->> 'image_url', length(photo_dir)) = photo_dir and i ->> 'image_url' not like '%..%')) then
      raise exception 'image_url must be in your own folder' using errcode = '42501';
    end if;
    if coalesce((i ->> 'rights_confirmed')::boolean, false) is not true then
      raise exception 'image rights are not confirmed' using errcode = '22023';
    end if;
    insert into public.product_images (product_id, color_id, image_url, image_type, rights_confirmed, sort)
    values (pid, (select k.id from public.product_colors k where k.product_id = pid and k.color_code = i ->> 'color_code' limit 1),
            i ->> 'image_url', coalesce(i ->> 'image_type', case when n = 0 then 'front' end), true, n);
    n := n + 1;
  end loop;

  -- 판: 번호는 서버가 1씩 올리고, 승인한 때는 서버 시각입니다.
  select coalesce(max(g.version), 0) + 1 into next_version from public.pages g where g.product_id = pid and g.listing_type = kind;
  insert into public.pages (product_id, listing_type, version, copy, approved_at)
  values (pid, kind, next_version, coalesce(body #> '{page,copy}', '{}'), now());

  return jsonb_build_object('product_id', pid, 'listing_type', kind, 'version', next_version);
end $$;

-- 도매몰에서 내리기(hide = true)와 다시 올리기(false). 지우지 않아서 지난 제안·문의가 깨지지 않습니다.
create or replace function public.set_product_hidden(product uuid, hide boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login required' using errcode = '42501'; end if;
  update public.products set hidden_at = case when hide then now() end where id = product and brand_id = auth.uid();
  if not found then raise exception 'not your product' using errcode = '42501'; end if;
end $$;

revoke execute on function public.publish_product(jsonb), public.set_product_hidden(uuid, boolean) from public, anon;
grant execute on function public.publish_product(jsonb), public.set_product_hidden(uuid, boolean) to authenticated;

-- 4. 사진 상자 -------------------------------------------------------------

-- 누구나 볼 수 있고(도매몰 카드), 쓰기는 본인 폴더만. 파일마다 5MB까지 [확인 필요] 요금제 한도.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5000000, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5000000, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- 익명 로그인(Supabase anonymous sign-in) 계정은 올리지 못합니다. publish_product와 같은 조건입니다.
-- 폴더 둘째 칸(제품 번호)은 확인하지 않습니다: 처음 승인할 때는 사진을 먼저 올리고 제품을 나중에 만들기 때문입니다.
drop policy if exists "product photos: own insert" on storage.objects;
drop policy if exists "product photos: own update" on storage.objects;
drop policy if exists "product photos: own delete" on storage.objects;
create policy "product photos: own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false));
create policy "product photos: own update" on storage.objects for update to authenticated
  using (bucket_id = 'product-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'product-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false));
create policy "product photos: own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 5. 문의 조건 보강 ------------------------------------------------------------

-- 받은 제안 없이 문의할 때는, 도매몰에 나오는 그 제품을 올린 브랜드에게만 보낼 수 있습니다.
-- (전에는 maker_id에 아무 값이나 넣을 수 있었습니다. 받은 제안으로 하는 문의는 그대로입니다.)
drop policy if exists "inquiries: send" on public.inquiries;
create policy "inquiries: send" on public.inquiries for insert to authenticated with check (
  shop_id = (select auth.uid()) and (
    (proposal_id is null and exists (
      select 1 from public.products x
      where x.id::text = inquiries.item_key and x.brand_id = inquiries.maker_id and public.in_mall(x.id)))
    or (proposal_id is not null and exists (
      select 1 from public.proposals p
      where p.id = proposal_id and p.shop_id = inquiries.shop_id and p.maker_id = inquiries.maker_id and p.item_key = inquiries.item_key))));
