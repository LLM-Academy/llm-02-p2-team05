-- 브랜드 제안과 안경원 샘플 문의. Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 칸 이름은 docs/plan/20261210_db_columns_v1.csv를 따르되, 제품·상세페이지 표가 생기기 전이라 제품 이름과 링크를 그대로 담습니다.
-- 한계: 누가 브랜드이고 안경원인지는 아직 확인하지 않습니다. 로그인한 사람은 누구나 제안을 보낼 수 있습니다 (accounts 표를 만들면 막음).

-- 1. 안경원. 내 페이지에 적은 매장 정보. 연락처는 모두에게 보이므로 여기에 두지 않습니다.
create table if not exists public.shops (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  area text not null default '' check (char_length(area) <= 60),
  ages text[] not null default '{}',
  price text not null default '',
  styles text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- 2. 브랜드가 안경원에 보낸 제안. 같은 제품은 한 안경원에 한 번만 보냅니다.
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  maker_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  brand text not null check (char_length(brand) between 1 and 60),
  item_key text not null check (char_length(item_key) between 1 and 60),
  item text not null check (char_length(item) between 1 and 80),
  message text not null check (char_length(message) between 1 and 600),
  link text not null default '' check (link = '' or (link ~ '^https?://' and char_length(link) <= 20000)),
  sent_at timestamptz not null default now(),
  seen_at timestamptz,
  unique (maker_id, shop_id, item_key)
);
create index if not exists proposals_shop on public.proposals (shop_id, sent_at desc);

-- 3. 안경원의 샘플 문의. 받은 제안 없이 문의하면 proposal_id가 비어 있습니다.
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  maker_id uuid not null references auth.users (id) on delete cascade,
  shop_id uuid not null default auth.uid() references public.shops (id) on delete cascade,
  proposal_id uuid references public.proposals (id) on delete set null,
  item_key text not null check (char_length(item_key) between 1 and 60),
  item text not null check (char_length(item) between 1 and 80),
  color text not null default '' check (char_length(color) <= 40),
  message text not null default '' check (char_length(message) <= 300),
  contact text not null check (char_length(contact) between 1 and 80),
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  replied_at timestamptz,
  unique (maker_id, shop_id, item_key)
);

alter table public.shops enable row level security;
alter table public.proposals enable row level security;
alter table public.inquiries enable row level security;

-- 쓸 수 있는 칸을 정합니다. 보낸 글은 고칠 수 없고, 보낸 때는 웹이 정하지 못합니다.
revoke all on public.shops, public.proposals, public.inquiries from anon, authenticated;
grant select on public.shops, public.proposals, public.inquiries to authenticated;
grant insert (name, area, ages, price, styles), update (name, area, ages, price, styles, updated_at) on public.shops to authenticated;
grant insert (shop_id, brand, item_key, item, message, link), update (seen_at) on public.proposals to authenticated;
grant insert (maker_id, proposal_id, item_key, item, color, message, contact), update (seen_at, replied_at) on public.inquiries to authenticated;

drop policy if exists "shops: read" on public.shops;
drop policy if exists "shops: own insert" on public.shops;
drop policy if exists "shops: own update" on public.shops;
create policy "shops: read" on public.shops for select to authenticated using (true);
create policy "shops: own insert" on public.shops for insert to authenticated with check (id = (select auth.uid()));
create policy "shops: own update" on public.shops for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- 제안: 보낸 브랜드와 받은 안경원만 봅니다. 봤다는 표시는 안경원만 합니다.
drop policy if exists "proposals: read" on public.proposals;
drop policy if exists "proposals: send" on public.proposals;
drop policy if exists "proposals: seen" on public.proposals;
create policy "proposals: read" on public.proposals for select to authenticated using ((select auth.uid()) in (maker_id, shop_id));
create policy "proposals: send" on public.proposals for insert to authenticated with check (maker_id = (select auth.uid()));
create policy "proposals: seen" on public.proposals for update to authenticated using (shop_id = (select auth.uid())) with check (shop_id = (select auth.uid()));

-- 문의: 보낸 안경원과 받은 브랜드만 봅니다. 확인·답장 표시는 브랜드만 합니다.
drop policy if exists "inquiries: read" on public.inquiries;
drop policy if exists "inquiries: send" on public.inquiries;
drop policy if exists "inquiries: handle" on public.inquiries;
create policy "inquiries: read" on public.inquiries for select to authenticated using ((select auth.uid()) in (maker_id, shop_id));
create policy "inquiries: send" on public.inquiries for insert to authenticated with check (
  shop_id = (select auth.uid()) and (proposal_id is null or exists (
    select 1 from public.proposals p
    where p.id = proposal_id and p.shop_id = inquiries.shop_id and p.maker_id = inquiries.maker_id and p.item_key = inquiries.item_key)));
create policy "inquiries: handle" on public.inquiries for update to authenticated using (maker_id = (select auth.uid())) with check (maker_id = (select auth.uid()));
