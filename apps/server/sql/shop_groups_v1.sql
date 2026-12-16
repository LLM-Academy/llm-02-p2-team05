-- 안경원 그룹 묶기(C2)의 표와 함수: 판(shop_group_sets), 그룹, 구성원, 브랜드 설정, 추천 카드, 그룹을 가리키는 기록의 스냅샷 칸.
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다 (표는 없을 때만 만들고 함수는 바꿔 씁니다).
-- 먼저 실행해 둘 것 (순서): proposals_v1.sql → members_v1.sql → shops_guard_v1.sql(has_role) → products_v1.sql → shop_wants_v1.sql → match_notes_v1.sql(match_results)
--   그다음 이 파일 → ai_calls_v12.sql. 카탈로그·메일 초안 표(promo_docs, proposal_drafts, F6)를 만드는 SQL은 이 파일 뒤에 실행합니다.
--   (F6 표가 먼저 있으면 아래 5절이 스냅샷 칸을 더하고, 나중에 만들어지면 F6 SQL이 같은 칸을 직접 가져야 합니다: 5절 끝 주석.)
-- 설명: docs/agent/20261216_shop_grouping_ops_v1.md 4절, docs/agent/20261215_agent_master_v7.md 3-3, 9절
--
-- 규칙
-- - 모든 표는 브랜드 본인만 읽는다 (RLS: brand_id = 로그인한 사람 + has_role('maker')). 쓰기는 아래 함수로만 한다 (웹이 표에 직접 쓰지 못함).
-- - 사실(누구에게 무엇을 보냈나)은 안 바뀌고 그룹은 "판"으로 바뀐다. 판은 지우지 않고 archived로 보관한다. 브랜드마다 approved 판은 하나.
-- - 안경원 이름·연락처는 이 표들에 담지 않는다 (shop_id만).

-- 1. 브랜드 설정 (묶는 주기). 브랜드마다 한 줄
create table if not exists public.brand_settings (
  brand_id uuid primary key references auth.users (id) on delete cascade,
  group_cadence text not null default 'monthly' check (group_cadence in ('monthly', 'weekly', 'manual')),
  last_check_at timestamptz,
  last_regroup_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 2. 묶음의 판. 다시 묶기마다 새 판 (suggested → approved, 이전 판은 archived, 버리면 dismissed)
create table if not exists public.shop_group_sets (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references auth.users (id) on delete cascade,
  version int not null check (version >= 1),
  status text not null check (status in ('suggested', 'approved', 'archived', 'dismissed')),
  made_by text not null default 'ai' check (made_by in ('ai', 'fallback')),
  kind text not null default 'full' check (kind in ('full')),
  based_on uuid references public.shop_group_sets (id) on delete set null,   -- 제안을 만들 때의 지금 판
  stats jsonb not null default '{}'::jsonb check (jsonb_typeof(stats) = 'object' and char_length(stats::text) <= 4000),
    -- {same, renamed, merged, split, new, moved, total, moved_pct, big}
  input_hash text not null default '' check (char_length(input_hash) <= 80),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  archived_at timestamptz,
  unique (brand_id, version)
);
create unique index if not exists shop_group_sets_one_approved on public.shop_group_sets (brand_id) where status = 'approved';
create index if not exists shop_group_sets_brand on public.shop_group_sets (brand_id, version desc);

-- 3. 그룹. stable_key는 판을 넘어 이어지는 그룹 번호. kind=unassigned는 "새로 들어온 곳" 칸 (판마다 하나)
create table if not exists public.shop_groups (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references auth.users (id) on delete cascade,
  set_id uuid not null references public.shop_group_sets (id) on delete cascade,
  stable_key uuid not null default gen_random_uuid(),
  kind text not null default 'normal' check (kind in ('normal', 'unassigned')),
  label text not null default '' check (char_length(label) <= 40),
  trait text not null default '' check (char_length(trait) <= 120),
  lead_product_id text check (lead_product_id is null or char_length(lead_product_id) between 1 and 60),  -- 앞세울 제품 (제품이 지워져도 깨지지 않게 외래키 없음)
  basis jsonb not null default '[]'::jsonb check (jsonb_typeof(basis) = 'array' and char_length(basis::text) <= 600),  -- [{product_id, count}] 근거
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists shop_groups_set on public.shop_groups (set_id, sort);
create unique index if not exists shop_groups_one_unassigned on public.shop_groups (set_id) where kind = 'unassigned';
create unique index if not exists shop_groups_stable on public.shop_groups (set_id, stable_key);

-- 4. 구성원. 판마다 안경원은 한 그룹에만 (주 그룹 하나). 탈퇴·끄기는 지우지 않고 left_at
create table if not exists public.shop_group_members (
  set_id uuid not null references public.shop_group_sets (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  brand_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid not null references public.shop_groups (id) on delete cascade,
  source text not null default 'full' check (source in ('full', 'added', 'moved', 'pinned')),
  fit int check (fit is null or fit between 0 and 100),           -- 들어올 때 그 그룹의 앞세울 제품과의 점수 (fit_base)
  pinned boolean not null default false,
  added_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (set_id, shop_id)
);
create index if not exists shop_group_members_group on public.shop_group_members (group_id);

-- 5. 그룹 추천 카드 등 브랜드 화면 맨 위 카드 (v7 9절)
create table if not exists public.suggestion_cards (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('shop_changed', 'new_inquiries', 'interest_up', 'product_changed', 'group_check', 'group_shop_moved', 'group_regroup')),
  subject jsonb not null default '{}'::jsonb check (jsonb_typeof(subject) = 'object' and char_length(subject::text) <= 2000),
  group_set_id uuid references public.shop_group_sets (id) on delete cascade,   -- 그룹 카드는 그 판에 묶임. 새 판이 적용되면 열린 것은 dismissed
  status text not null default 'open' check (status in ('open', 'approved', 'dismissed')),
  created_at timestamptz not null default now(),
  acted_at timestamptz
);
create index if not exists suggestion_cards_brand on public.suggestion_cards (brand_id, status, created_at desc);

alter table public.brand_settings enable row level security;
alter table public.shop_group_sets enable row level security;
alter table public.shop_groups enable row level security;
alter table public.shop_group_members enable row level security;
alter table public.suggestion_cards enable row level security;
revoke all on public.brand_settings, public.shop_group_sets, public.shop_groups, public.shop_group_members, public.suggestion_cards from anon, authenticated;
grant select on public.brand_settings, public.shop_group_sets, public.shop_groups, public.shop_group_members, public.suggestion_cards to authenticated;
drop policy if exists "brand_settings: own" on public.brand_settings;
create policy "brand_settings: own" on public.brand_settings for select to authenticated using (brand_id = (select auth.uid()) and (select public.has_role('maker')));
drop policy if exists "shop_group_sets: own" on public.shop_group_sets;
create policy "shop_group_sets: own" on public.shop_group_sets for select to authenticated using (brand_id = (select auth.uid()) and (select public.has_role('maker')));
drop policy if exists "shop_groups: own" on public.shop_groups;
create policy "shop_groups: own" on public.shop_groups for select to authenticated using (brand_id = (select auth.uid()) and (select public.has_role('maker')));
drop policy if exists "shop_group_members: own" on public.shop_group_members;
create policy "shop_group_members: own" on public.shop_group_members for select to authenticated using (brand_id = (select auth.uid()) and (select public.has_role('maker')));
drop policy if exists "suggestion_cards: own" on public.suggestion_cards;
create policy "suggestion_cards: own" on public.suggestion_cards for select to authenticated using (brand_id = (select auth.uid()) and (select public.has_role('maker')));

-- 6. 그룹을 가리키는 기록에 스냅샷 칸 (카탈로그·메일 초안이 만들어지기 전에 칸부터. 나중에 넣으면 이미 만든 것의 "그때의 구성"을 복구할 수 없음).
--    group_snapshot = {label, lead_product, shop_ids[], taken_at}, group_change = {kind: members_changed·lead_changed·dissolved, added[], removed[], at}
--    resolution = pending(정리할 것) · kept(그대로 씀) · remade(다시 만듦) · discarded(버림). 기본은 kept: 그룹이 안 바뀐 기록은 정리할 것이 아님.
-- 보낸 기록(proposals)은 안경원도 읽는 표라서 그룹 칸을 거기에 더하지 않는다 (그룹 이름·판 번호가 안경원에게 새지 않게).
-- 대신 브랜드만 읽는 별도 표에 "보낼 때의 그룹 이름"을 굳은 값으로 적는다. 한 번 적으면 고치지 못한다 (insert만 허용, update·delete 권한 없음).
create table if not exists public.proposal_group_marks (
  proposal_id uuid primary key references public.proposals (id) on delete cascade,
  brand_id uuid not null references auth.users (id) on delete cascade,
  group_label_then text not null default '' check (char_length(group_label_then) <= 40),
  group_set_id uuid references public.shop_group_sets (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.proposal_group_marks enable row level security;
revoke all on public.proposal_group_marks from anon, authenticated;
grant select on public.proposal_group_marks to authenticated;
drop policy if exists "proposal_group_marks: own" on public.proposal_group_marks;
create policy "proposal_group_marks: own" on public.proposal_group_marks for select to authenticated using (brand_id = (select auth.uid()) and (select public.has_role('maker')));
create or replace function public.record_proposal_group(p_proposal uuid, p_label text, p_set uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from public.proposals q where q.id = p_proposal and q.maker_id = me) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_set is not null and not exists (select 1 from public.shop_group_sets s where s.id = p_set and s.brand_id = me) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.proposal_group_marks (proposal_id, brand_id, group_label_then, group_set_id) values (p_proposal, me, left(coalesce(p_label, ''), 40), p_set)
  on conflict (proposal_id) do nothing;
end $$;
revoke all on function public.record_proposal_group(uuid, text, uuid) from public, anon;
grant execute on function public.record_proposal_group(uuid, text, uuid) to authenticated;

-- 카탈로그·메일 초안(브랜드만 읽는 표)에는 스냅샷 칸을 그대로 더한다.
do $$
declare t text;
begin
  foreach t in array array['promo_docs', 'proposal_drafts'] loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I add column if not exists group_set_id uuid references public.shop_group_sets (id) on delete set null', t);
      execute format('alter table public.%I add column if not exists group_key uuid', t);
      execute format('alter table public.%I add column if not exists group_snapshot jsonb check (group_snapshot is null or jsonb_typeof(group_snapshot) = ''object'')', t);
      execute format('alter table public.%I add column if not exists group_change jsonb check (group_change is null or jsonb_typeof(group_change) = ''object'')', t);
      execute format('alter table public.%I add column if not exists resolution text not null default ''kept'' check (resolution in (''pending'', ''kept'', ''remade'', ''discarded''))', t);
    end if;
  end loop;
end $$;
-- F6 SQL(promo_docs, proposal_drafts)는 위와 같은 다섯 칸(group_set_id, group_key, group_snapshot, group_change, resolution)을 표를 만들 때 직접 가져야 합니다.

-- 7. 지금 판과 새 안경원 더하기 입력. 브랜드 본인만.
--    candidates = 켜진(active) 찾는 안경 카드가 있는 안경원 번호 (이름·연락처 없음). matches = 이 브랜드의 저장된 매칭 점수.
create or replace function public.brand_group_inputs() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  cur uuid;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select s.id into cur from public.shop_group_sets s where s.brand_id = me and s.status = 'approved';
  return jsonb_build_object(
    'set', (select jsonb_build_object('id', s.id, 'version', s.version, 'approved_at', s.approved_at) from public.shop_group_sets s where s.id = cur),
    'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'stable_key', g.stable_key, 'kind', g.kind, 'label', g.label, 'trait', g.trait,
                          'lead_product_id', g.lead_product_id, 'basis', g.basis,
                          'members', coalesce((select jsonb_agg(jsonb_build_object('shop_id', m.shop_id, 'source', m.source, 'fit', m.fit, 'pinned', m.pinned, 'added_at', m.added_at) order by m.added_at)
                                                 from public.shop_group_members m where m.group_id = g.id and m.left_at is null), '[]'::jsonb)) order by g.sort, g.created_at)
                          from public.shop_groups g where g.set_id = cur), '[]'::jsonb),
    'products', coalesce((select jsonb_agg(jsonb_build_object('id', p.id::text, 'name', p.model_name) order by p.created_at) from public.products p where p.brand_id = me and p.hidden_at is null), '[]'::jsonb),
    'candidates', coalesce((select jsonb_agg(x.shop_id) from (select distinct w.shop_id from public.shop_wants w where w.status = 'active') x), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(jsonb_build_object('shop_id', r.shop_id, 'product_id', r.product_id, 'fit_base', r.fit_base, 'final', r.final, 'best_want_id', r.best_want_id))
                           from (select * from public.match_results m where m.brand_id = me order by m.updated_at desc limit 3000) r), '[]'::jsonb),
    'suggested', (select jsonb_build_object('id', s.id, 'version', s.version, 'input_hash', s.input_hash) from public.shop_group_sets s
                   where s.brand_id = me and s.status = 'suggested' and s.based_on is not distinct from cur order by s.version desc limit 1),
    'settings', coalesce((select jsonb_build_object('group_cadence', b.group_cadence, 'last_check_at', b.last_check_at, 'last_regroup_at', b.last_regroup_at) from public.brand_settings b where b.brand_id = me),
                         jsonb_build_object('group_cadence', 'monthly', 'last_check_at', null, 'last_regroup_at', null)));
end $$;
revoke all on function public.brand_group_inputs() from public, anon;
grant execute on function public.brand_group_inputs() to authenticated;

-- 8. 새 안경원 더하기 저장. p_rows = [{shop_id, group_id | null, fit}]. group_id가 비면 "새로 들어온 곳" 칸.
--    지금 판에 구성원 줄만 넣는다: 그룹의 이름·앞세울 제품·다른 구성원은 한 글자도 안 바뀐다 (T1-08). 이미 구성원인 안경원은 건너뜀. 승인한 판이 없으면 아무것도 안 함.
create or replace function public.save_group_additions(p_rows jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  cur uuid;
  r jsonb;
  gid uuid;
  n int := 0;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 200 then
    raise exception 'rows' using errcode = 'check_violation';
  end if;
  select s.id into cur from public.shop_group_sets s where s.brand_id = me and s.status = 'approved' for update;
  if cur is null then
    return 0;
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    if exists (select 1 from public.shop_group_members m where m.set_id = cur and m.shop_id = (r ->> 'shop_id')::uuid and m.left_at is null) then
      continue;
    end if;
    gid := nullif(r ->> 'group_id', '')::uuid;
    if gid is not null and not exists (select 1 from public.shop_groups g where g.id = gid and g.set_id = cur and g.brand_id = me and g.kind = 'normal') then
      raise exception 'forbidden' using errcode = '42501';
    end if;
    if gid is null then
      select g.id into gid from public.shop_groups g where g.set_id = cur and g.kind = 'unassigned';
      if gid is null then
        insert into public.shop_groups (brand_id, set_id, kind, label, sort) values (me, cur, 'unassigned', '새로 들어온 곳', 9999) returning id into gid;
      end if;
    end if;
    insert into public.shop_group_members (set_id, shop_id, brand_id, group_id, source, fit)
    values (cur, (r ->> 'shop_id')::uuid, me, gid, 'added', nullif(r ->> 'fit', '')::int)
    on conflict (set_id, shop_id) do update set group_id = excluded.group_id, source = 'added', fit = excluded.fit, added_at = now(), left_at = null;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.save_group_additions(jsonb) from public, anon;
grant execute on function public.save_group_additions(jsonb) to authenticated;

-- ==== 다시 묶기 (그룹 ②) ====================================================================================

-- 9. 제안 저장: 새 판을 suggested로 만든다. 지금 판(approved)·그룹·구성원은 한 글자도 안 바뀐다. 이전 제안(suggested)은 dismissed로.
--    p_groups = [{key(이어받은 stable_key, 새 그룹이면 코드가 정한 uuid), kind, label, trait, lead_product_id, members:[{shop_id, source, fit, pinned}]}]
create or replace function public.save_group_set(p_based_on uuid, p_made_by text, p_input_hash text, p_stats jsonb, p_groups jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  cur uuid;
  ver int;
  sid uuid;
  g jsonb;
  m jsonb;
  gid uuid;
  n int := 0;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_groups) <> 'array' or jsonb_array_length(p_groups) > 31 or p_made_by not in ('ai', 'fallback') then
    raise exception 'rows' using errcode = 'check_violation';
  end if;
  perform pg_advisory_xact_lock(hashtext('shop_group_sets:' || me::text));
  select s.id into cur from public.shop_group_sets s where s.brand_id = me and s.status = 'approved';
  if cur is distinct from p_based_on then
    raise exception 'stale' using errcode = 'check_violation';   -- 제안을 만드는 사이에 지금 판이 바뀜
  end if;
  select s.id into sid from public.shop_group_sets s where s.brand_id = me and s.status = 'suggested' and s.input_hash = p_input_hash and s.based_on is not distinct from cur;
  if sid is not null then
    return jsonb_build_object('id', sid, 'reused', true);
  end if;
  update public.shop_group_sets set status = 'dismissed' where brand_id = me and status = 'suggested';
  select coalesce(max(s.version), 0) + 1 into ver from public.shop_group_sets s where s.brand_id = me;
  insert into public.shop_group_sets (brand_id, version, status, made_by, based_on, stats, input_hash)
  values (me, ver, 'suggested', p_made_by, cur, coalesce(p_stats, '{}'::jsonb), left(p_input_hash, 80)) returning id into sid;
  for g in select * from jsonb_array_elements(p_groups) loop
    insert into public.shop_groups (brand_id, set_id, stable_key, kind, label, trait, lead_product_id, sort)
    values (me, sid, (g ->> 'key')::uuid, coalesce(g ->> 'kind', 'normal'), left(coalesce(g ->> 'label', ''), 40), left(coalesce(g ->> 'trait', ''), 120),
            nullif(g ->> 'lead_product_id', ''), case when g ->> 'kind' = 'unassigned' then 9999 else n end)
    returning id into gid;
    n := n + 1;
    for m in select * from jsonb_array_elements(coalesce(g -> 'members', '[]'::jsonb)) loop
      insert into public.shop_group_members (set_id, shop_id, brand_id, group_id, source, fit, pinned)
      values (sid, (m ->> 'shop_id')::uuid, me, gid, coalesce(nullif(m ->> 'source', ''), 'full'), nullif(m ->> 'fit', '')::int, coalesce((m ->> 'pinned')::boolean, false));
    end loop;
  end loop;
  return jsonb_build_object('id', sid, 'version', ver, 'reused', false);
end $$;
revoke all on function public.save_group_set(uuid, text, text, jsonb, jsonb) from public, anon;
grant execute on function public.save_group_set(uuid, text, text, jsonb, jsonb) to authenticated;

-- 10. 변경 비교 읽기: 제안(또는 지금) 판과 그 판이 기준으로 삼은 지금 판. 안경원은 번호만.
create or replace function public.brand_group_compare(p_set_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  s public.shop_group_sets;
  base uuid;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into s from public.shop_group_sets x where x.id = p_set_id and x.brand_id = me;
  if s.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  base := coalesce(s.based_on, (select x.id from public.shop_group_sets x where x.brand_id = me and x.status = 'approved' and x.id <> s.id));
  return jsonb_build_object(
    'new', (select jsonb_build_object('id', s.id, 'version', s.version, 'status', s.status, 'made_by', s.made_by, 'stats', s.stats, 'groups', public.group_set_groups(s.id))),
    'old', (select jsonb_build_object('id', o.id, 'version', o.version, 'status', o.status, 'groups', public.group_set_groups(o.id)) from public.shop_group_sets o where o.id = base and o.brand_id = me));
end $$;
revoke all on function public.brand_group_compare(uuid) from public, anon;
grant execute on function public.brand_group_compare(uuid) to authenticated;

-- 판 하나의 그룹과 구성원 (안쪽 도우미. 직접 부르지 못하게 권한을 거둠)
create or replace function public.group_set_groups(p_set uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'stable_key', g.stable_key, 'kind', g.kind, 'label', g.label, 'trait', g.trait, 'lead_product_id', g.lead_product_id,
           'members', coalesce((select jsonb_agg(jsonb_build_object('shop_id', m.shop_id, 'source', m.source, 'fit', m.fit, 'pinned', m.pinned) order by m.shop_id)
                                  from public.shop_group_members m where m.group_id = g.id and m.left_at is null), '[]'::jsonb)) order by g.sort, g.created_at), '[]'::jsonb)
  from public.shop_groups g where g.set_id = p_set;
$$;
revoke all on function public.group_set_groups(uuid) from public, anon, authenticated;

-- 11. [적용]: 제안 판을 새 지금 판으로. 이전 판은 archived로 보관 (지우지 않음). 제안을 만든 뒤 지금 판에 더해진 안경원은 "새로 들어온 곳"으로 옮겨 담는다.
--     열려 있던 그룹 카드는 dismissed. 안 보낸 카탈로그·메일 초안의 "그룹이 바뀜" 표시는 서버(group.mark_unsent)가 적용 뒤 13·14절 함수로 한다.
create or replace function public.apply_group_set(p_set_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  s public.shop_group_sets;
  cur uuid;
  added int := 0;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('shop_group_sets:' || me::text));
  select * into s from public.shop_group_sets x where x.id = p_set_id and x.brand_id = me for update;
  if s.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if s.status <> 'suggested' then
    raise exception 'not a suggestion' using errcode = 'check_violation';
  end if;
  select x.id into cur from public.shop_group_sets x where x.brand_id = me and x.status = 'approved';
  if cur is distinct from s.based_on then
    raise exception 'stale' using errcode = 'check_violation';
  end if;
  if cur is not null then
    -- 제안 뒤에 지금 판에 더해진 안경원 (제안에 없음) → 새 판의 "새로 들어온 곳"
    insert into public.shop_groups (brand_id, set_id, kind, label, sort)
    select me, s.id, 'unassigned', '새로 들어온 곳', 9999
    where not exists (select 1 from public.shop_groups g where g.set_id = s.id and g.kind = 'unassigned')
      and exists (select 1 from public.shop_group_members o where o.set_id = cur and o.left_at is null and not exists (select 1 from public.shop_group_members n where n.set_id = s.id and n.shop_id = o.shop_id));
    insert into public.shop_group_members (set_id, shop_id, brand_id, group_id, source, fit)
    select s.id, o.shop_id, me, (select g.id from public.shop_groups g where g.set_id = s.id and g.kind = 'unassigned'), 'added', null
    from public.shop_group_members o
    where o.set_id = cur and o.left_at is null and not exists (select 1 from public.shop_group_members n where n.set_id = s.id and n.shop_id = o.shop_id);
    get diagnostics added = row_count;
    update public.shop_group_sets set status = 'archived', archived_at = now() where id = cur;
  end if;
  update public.shop_group_sets set status = 'approved', approved_at = now() where id = s.id;
  update public.suggestion_cards c set status = 'dismissed', acted_at = now() where c.brand_id = me and c.status = 'open' and c.group_set_id is not null and c.group_set_id <> s.id;
  insert into public.brand_settings (brand_id, last_regroup_at) values (me, now())
  on conflict (brand_id) do update set last_regroup_at = now(), updated_at = now();
  return jsonb_build_object('id', s.id, 'version', s.version, 'archived', cur, 'late_added', added);
end $$;
revoke all on function public.apply_group_set(uuid) from public, anon;
grant execute on function public.apply_group_set(uuid) to authenticated;

-- 12. [버리기]: 제안 판만 dismissed로. 지금 판·그룹·구성원은 하나도 안 바뀐다 (T1-12).
create or replace function public.discard_group_set(p_set_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n int;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.shop_group_sets set status = 'dismissed' where id = p_set_id and brand_id = me and status = 'suggested';
  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  return jsonb_build_object('id', p_set_id, 'status', 'dismissed');
end $$;
revoke all on function public.discard_group_set(uuid) from public, anon;
grant execute on function public.discard_group_set(uuid) to authenticated;

-- ==== 정리할 것·점검 카드·주기 설정 (그룹 ③) ================================================================

-- 13. 아직 안 보낸 카탈로그·메일 초안 중 그룹을 가리키는 것. F6 표(promo_docs, proposal_drafts)는 id·brand_id·sent_at(보내면 시각, 안 보냈으면 null)와
--     스냅샷 다섯 칸을 가져야 한다 (없는 표·칸이면 건너뜀: F6 표가 생기기 전에는 빈 목록). proposal_drafts는 안경원 단위라 shop_id가 있으면 같이 돌려준다.
create or replace function public.brand_group_refs() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  t text;
  part jsonb;
  res jsonb := '[]'::jsonb;
  has_shop boolean;
  cur uuid;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  foreach t in array array['promo_docs', 'proposal_drafts'] loop
    if to_regclass('public.' || t) is not null
       and not exists (select 1 from (values ('id'), ('brand_id'), ('sent_at'), ('group_set_id'), ('group_key'), ('group_snapshot'), ('group_change'), ('resolution')) v (c)
                        where not exists (select 1 from information_schema.columns k where k.table_schema = 'public' and k.table_name = t and k.column_name = v.c)) then
      has_shop := exists (select 1 from information_schema.columns k where k.table_schema = 'public' and k.table_name = t and k.column_name = 'shop_id');
      execute format('select coalesce(jsonb_agg(jsonb_build_object(''table'', %L, ''id'', x.id, ''group_key'', x.group_key, ''group_set_id'', x.group_set_id, ''snapshot'', x.group_snapshot, '
                     || '''change'', x.group_change, ''resolution'', x.resolution, ''shop_id'', %s)), ''[]''::jsonb) from public.%I x '
                     || 'where x.brand_id = $1 and x.sent_at is null and x.group_key is not null and x.group_snapshot is not null', t,
                     case when has_shop then 'x.shop_id' else 'null' end, t) into part using me;
      res := res || part;
    end if;
  end loop;
  select s.id into cur from public.shop_group_sets s where s.brand_id = me and s.status = 'approved';
  return jsonb_build_object('items', res, 'set', cur, 'groups', case when cur is null then '[]'::jsonb else public.group_set_groups(cur) end);
end $$;
revoke all on function public.brand_group_refs() from public, anon;
grant execute on function public.brand_group_refs() to authenticated;

-- 14. "그룹이 바뀜" 표시 저장과 브랜드의 선택. 보낸 것(sent_at 있음)은 어떤 경우에도 안 바뀐다. 이미 브랜드가 고른 것(remade·discarded)은 덮지 않는다.
--     p_rows = [{table, id, change(jsonb|null), pending(bool)}]
create or replace function public.save_group_changes(p_rows jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r jsonb;
  n int := 0;
  k int;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then
    raise exception 'rows' using errcode = 'check_violation';
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    if r ->> 'table' not in ('promo_docs', 'proposal_drafts') or to_regclass('public.' || (r ->> 'table')) is null then
      continue;
    end if;
    execute format('update public.%I set group_change = $1, resolution = $2 where brand_id = $3 and id::text = $4 and sent_at is null and resolution in (''kept'', ''pending'')', r ->> 'table')
      using case when jsonb_typeof(r -> 'change') = 'object' then r -> 'change' else null end, case when coalesce((r ->> 'pending')::boolean, false) then 'pending' else 'kept' end, me, r ->> 'id';
    get diagnostics k = row_count;
    n := n + k;
  end loop;
  return n;
end $$;
revoke all on function public.save_group_changes(jsonb) from public, anon;
grant execute on function public.save_group_changes(jsonb) to authenticated;

create or replace function public.resolve_group_item(p_table text, p_id text, p_resolution text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  k int;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_table not in ('promo_docs', 'proposal_drafts') or p_resolution not in ('kept', 'remade', 'discarded') or to_regclass('public.' || p_table) is null then
    raise exception 'rows' using errcode = 'check_violation';
  end if;
  execute format('update public.%I set resolution = $1 where brand_id = $2 and id::text = $3 and sent_at is null', p_table) using p_resolution, me, p_id;
  get diagnostics k = row_count;
  if k = 0 then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public.resolve_group_item(text, text, text) from public, anon;
grant execute on function public.resolve_group_item(text, text, text) to authenticated;

-- 15. 주 1회 점검 결과 저장 (코드만, AI 없음): 카드 만들기(같은 종류의 열린 카드가 이 판에 있으면 내용만 고침) + last_check_at.
--     p_cards = [{kind, subject}], kind는 group_check·group_regroup·group_shop_moved만.
create or replace function public.save_group_check(p_cards jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  cur uuid;
  c jsonb;
  ids jsonb := '[]'::jsonb;
  cid uuid;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_cards) <> 'array' or jsonb_array_length(p_cards) > 5 then
    raise exception 'rows' using errcode = 'check_violation';
  end if;
  select s.id into cur from public.shop_group_sets s where s.brand_id = me and s.status = 'approved';
  for c in select * from jsonb_array_elements(p_cards) loop
    if c ->> 'kind' not in ('group_check', 'group_regroup', 'group_shop_moved') then
      raise exception 'rows' using errcode = 'check_violation';
    end if;
    cid := null;
    select x.id into cid from public.suggestion_cards x
     where x.brand_id = me and x.status = 'open' and x.kind = c ->> 'kind' and x.group_set_id is not distinct from cur limit 1;
    if cid is null then
      insert into public.suggestion_cards (brand_id, kind, subject, group_set_id) values (me, c ->> 'kind', coalesce(c -> 'subject', '{}'::jsonb), cur) returning id into cid;
    else
      update public.suggestion_cards set subject = coalesce(c -> 'subject', '{}'::jsonb), created_at = now() where id = cid;
    end if;
    ids := ids || to_jsonb(cid);
  end loop;
  insert into public.brand_settings (brand_id, last_check_at) values (me, now())
  on conflict (brand_id) do update set last_check_at = now(), updated_at = now();
  return jsonb_build_object('cards', ids);
end $$;
revoke all on function public.save_group_check(jsonb) from public, anon;
grant execute on function public.save_group_check(jsonb) to authenticated;

-- 16. 열린 추천 카드 읽기와 [승인하기]·[나중에]
create or replace function public.brand_suggestion_cards() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'subject', c.subject, 'group_set_id', c.group_set_id, 'created_at', c.created_at) order by c.created_at desc)
                     from (select * from public.suggestion_cards x where x.brand_id = me and x.status = 'open' order by x.created_at desc limit 20) c), '[]'::jsonb);
end $$;
revoke all on function public.brand_suggestion_cards() from public, anon;
grant execute on function public.brand_suggestion_cards() to authenticated;

create or replace function public.act_suggestion_card(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  k int;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_status not in ('approved', 'dismissed') then
    raise exception 'rows' using errcode = 'check_violation';
  end if;
  update public.suggestion_cards set status = p_status, acted_at = now() where id = p_id and brand_id = me and status = 'open';
  get diagnostics k = row_count;
  if k = 0 then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public.act_suggestion_card(uuid, text) from public, anon;
grant execute on function public.act_suggestion_card(uuid, text) to authenticated;

-- 17. 묶는 주기 (브랜드마다)
create or replace function public.set_group_cadence(p_cadence text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_cadence not in ('monthly', 'weekly', 'manual') then
    raise exception 'rows' using errcode = 'check_violation';
  end if;
  insert into public.brand_settings (brand_id, group_cadence) values (me, p_cadence)
  on conflict (brand_id) do update set group_cadence = excluded.group_cadence, updated_at = now();
end $$;
revoke all on function public.set_group_cadence(text) from public, anon;
grant execute on function public.set_group_cadence(text) to authenticated;
