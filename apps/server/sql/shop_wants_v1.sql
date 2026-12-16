-- 안경원의 "찾는 안경": 매장 전체 1장 + 세부 카드 최대 6장 (shop_wants), 이야기 원문(shop_want_talks).
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 실행해 둘 것: proposals_v1.sql(shops 표), members_v1.sql, shops_guard_v1.sql(has_role 함수).
-- 설명: docs/agent/20261215_agent_master_v7.md 1-0절(찾는 안경), 9절(DB), 10절 5단계
--
-- 규칙
-- - 안경원은 본인 카드만 읽고 쓴다 (RLS, has_role('shop')). 브랜드는 표를 직접 읽지 못하고 brand_wants() 함수로 켜진(active) 카드만 읽는다.
-- - 참고 사진은 카드마다 안경원이 공개를 켠 것(ref_public = true)만 브랜드에게 번호가 보인다. 기본은 끔 [정함 2026-12-15].
-- - 지금 shops.want(한 묶음)는 아래 4절이 카드 1장으로 옮긴다. shops.want 칸은 그대로 두고(읽기 전용, 화면은 더 이상 안 씀), 정리는 나중 단계에서.
-- - 사용자가 쓴 글(story·note·talk)은 칸 길이를 check로 막는다. 연락처·이름은 적지 않게 화면에서 안내한다.

-- 1. 찾는 안경 카드. level=all은 매장마다 1장(전체), level=item은 세부 카드 (전체에서 물려받고 카드 값이 이김)
create table if not exists public.shop_wants (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  level text not null check (level in ('all', 'item')),
  label text not null default '' check (char_length(label) <= 40),
  spec jsonb not null default '{}'::jsonb check (jsonb_typeof(spec) = 'object' and char_length(spec::text) <= 2000),
    -- type[], shape[], rim[], material[], color[], weight_max, price, ages[], moq_max, lead_max, sample, avoid[](전체만)
  story text not null default '' check (char_length(story) <= 300),            -- 전체(level=all)만 씀: 매장이 찾는 방향 한두 문장
  visual jsonb not null default '{}'::jsonb check (jsonb_typeof(visual) = 'object' and char_length(visual::text) <= 1000),  -- 사진에서 읽은 겉모습 (B7)
  ref_photo_ids uuid[] not null default '{}' check (cardinality(ref_photo_ids) <= 3),  -- 참고 사진 (shop-photos 저장소, 카드마다 최대 3장)
  ref_public boolean not null default false,                                    -- 참고 사진을 브랜드에게 보일지. 기본 끔
  priority int check (priority between 1 and 3),                                -- 1이 가장 먼저
  qty int check (qty between 1 and 100000),
  note text not null default '' check (char_length(note) <= 300),
  source text not null default 'chips' check (source in ('chips', 'talk', 'photo', 'photo_gap', 'inquiry')),
  status text not null default 'active' check (status in ('draft', 'active', 'off')),  -- AI가 만든 카드는 draft로 시작, 안경원이 [맞아요]를 눌러야 active
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists shop_wants_one_all on public.shop_wants (shop_id) where level = 'all';
create index if not exists shop_wants_shop on public.shop_wants (shop_id, created_at);

-- 세부 카드는 매장마다 최대 6장 (꺼 둔 카드도 센다) [가설: 6장]
create or replace function public.shop_wants_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.level = 'item'
     and (select count(*) from public.shop_wants w where w.shop_id = new.shop_id and w.level = 'item') >= 6 then
    raise exception '찾는 안경 세부 카드는 최대 6장입니다' using errcode = 'check_violation';
  end if;
  if tg_op = 'UPDATE' then
    new.shop_id := old.shop_id;   -- 주인과 종류는 바꾸지 못함
    new.level := old.level;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists shop_wants_guard on public.shop_wants;
create trigger shop_wants_guard before insert or update on public.shop_wants
  for each row execute function public.shop_wants_guard();

alter table public.shop_wants enable row level security;
revoke all on public.shop_wants from anon, authenticated;
grant select, delete on public.shop_wants to authenticated;
grant insert (shop_id, level, label, spec, story, visual, ref_photo_ids, ref_public, priority, qty, note, source, status),
      update (label, spec, story, visual, ref_photo_ids, ref_public, priority, qty, note, source, status)
  on public.shop_wants to authenticated;
drop policy if exists "shop_wants: own" on public.shop_wants;
create policy "shop_wants: own" on public.shop_wants for all to authenticated
  using (shop_id = (select auth.uid()) and (select public.has_role('shop')))
  with check (shop_id = (select auth.uid()) and (select public.has_role('shop')));

-- 2. 이야기로 찾는 안경(B4)의 원문과 되물음. 안경원 본인만 읽고 쓴다. 매칭 AI는 서버가 읽는다.
create table if not exists public.shop_want_talks (
  id bigint generated always as identity primary key,
  shop_id uuid not null references public.shops (id) on delete cascade,
  talk text not null check (char_length(talk) between 1 and 2000),
  asked jsonb not null default '[]'::jsonb check (jsonb_typeof(asked) = 'array' and char_length(asked::text) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists shop_want_talks_shop on public.shop_want_talks (shop_id, created_at desc);
alter table public.shop_want_talks enable row level security;
revoke all on public.shop_want_talks from anon, authenticated;
grant select, insert (shop_id, talk, asked), delete on public.shop_want_talks to authenticated;
drop policy if exists "shop_want_talks: own" on public.shop_want_talks;
create policy "shop_want_talks: own" on public.shop_want_talks for all to authenticated
  using (shop_id = (select auth.uid()) and (select public.has_role('shop')))
  with check (shop_id = (select auth.uid()) and (select public.has_role('shop')));

-- 3. 브랜드가 읽는 길: 켜진(active) 카드만, 매장 이름·연락처 없이 번호로만. 참고 사진 번호는 공개를 켠 카드만.
create or replace function public.brand_wants(p_shop_ids uuid[]) returns table (
  shop_id uuid, id uuid, level text, label text, spec jsonb, story text, visual jsonb,
  priority int, qty int, note text, ref_photo_ids uuid[]
) language sql stable security definer set search_path = '' as $$
  select w.shop_id, w.id, w.level, w.label, w.spec, w.story, w.visual, w.priority, w.qty, w.note,
         case when w.ref_public then w.ref_photo_ids else '{}'::uuid[] end
  from public.shop_wants w
  where w.status = 'active'
    and w.shop_id = any (p_shop_ids)
    and (select public.has_role('maker'))
  order by w.shop_id, w.level, w.priority nulls last, w.created_at;
$$;
revoke all on function public.brand_wants(uuid[]) from public, anon;
grant execute on function public.brand_wants(uuid[]) to authenticated;

-- 4. 지금 shops.want(한 묶음)를 세부 카드 1장으로 옮긴다. 이미 카드가 있는 안경원은 건너뛰므로 다시 실행해도 된다.
--    값 모양: want = {type[], shape[], rim[], material[], color[], weight:"14", moq:"30", lead:"60", sample:"free"} (apps/optical/js/auth.js의 WANT)
with m as (
  select s.id as shop_id,
         jsonb_strip_nulls(jsonb_build_object(
           'type', s.want -> 'type', 'shape', s.want -> 'shape', 'rim', s.want -> 'rim',
           'material', s.want -> 'material', 'color', s.want -> 'color',
           'weight_max', case when (s.want ->> 'weight') ~ '^\d{1,3}$' then (s.want ->> 'weight')::int end,
           'moq_max', case when (s.want ->> 'moq') ~ '^\d{1,5}$' then (s.want ->> 'moq')::int end,
           'lead_max', case when (s.want ->> 'lead') ~ '^\d{1,3}$' then (s.want ->> 'lead')::int end,
           'sample', nullif(s.want ->> 'sample', ''))) as spec
  from public.shops s
  where s.want is not null and s.want <> '{}'::jsonb
)
insert into public.shop_wants (shop_id, level, label, spec, source, status, priority)
select m.shop_id, 'item', '기존 찾는 안경', m.spec, 'chips', 'active', 1
from m
where m.spec <> '{}'::jsonb
  and not exists (select 1 from public.shop_wants w where w.shop_id = m.shop_id);

-- 확인 (SQL Editor에서):
--   select level, label, status, spec from public.shop_wants where shop_id = '<안경원 id>';   -- 본인 카드만 (안경원 계정으로)
--   select * from public.brand_wants(array['<안경원 id>']::uuid[]);                          -- 브랜드 계정으로: 켜진 카드만
--   안경원 계정으로 insert를 7번째 세부 카드에 하면 "최대 6장" 오류
