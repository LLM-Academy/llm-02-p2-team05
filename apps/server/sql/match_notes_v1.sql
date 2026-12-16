-- 브랜드 매칭 결과(match_results, C1)와 받은 문의 정리(inquiry_notes, D1). 서버(apps/server)가 브랜드 로그인 토큰으로 아래 함수를 부릅니다.
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 실행해 둘 것 (순서): proposals_v1.sql(shops·proposals·inquiries) → members_v1.sql → shops_guard_v1.sql(has_role) → products_v1.sql(brands·products·product_colors)
--   → shop_wants_v1.sql(shop_wants·shop_want_talks) → shop_profiles_v1.sql(shop_profiles).
-- 설명: docs/agent/20261215_agent_master_v7.md 1절 C1·D1, 3-5, 4절, 5-4, 9절
--
-- 규칙
-- - 두 표 모두 브랜드 본인만 읽는다 (RLS: brand_id = 로그인한 사람 + has_role('maker')). 안경원은 읽지 못한다. 쓰기는 아래 함수로만 한다 (웹이 표에 직접 쓰지 못함).
-- - 문의 원문(inquiries.message)은 다시 저장하지 않는다. inquiry_notes에는 요약(≤40자)·의도·우선순위만 둔다 (파생물).
-- - 의도(intent)는 브랜드 로그인으로 부른 서버 요청에서만 쓴다: save_inquiry_notes는 해당 문의의 maker_id가 부른 사람일 때만 받는다 (안경원이 의도를 꾸며 낼 수 없게, v7 5-4).
-- - brand_match_inputs는 서버가 AI에 넣을 안경원 입력을 읽는 길이다. 안경원 이름·연락처는 돌려주지 않고, 요구 글(talk)은 이메일·전화번호를 가려서 돌려준다 [결정 필요: talk를 브랜드 로그인으로 읽게 두는지].

-- 1. 매칭 결과: 제품 하나 × 안경원 한 곳 = 한 줄. 같은 입력(input_hash)이면 다시 AI를 부르지 않고 이 줄을 쓴다.
create table if not exists public.match_results (
  id bigint generated always as identity primary key,
  brand_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null check (char_length(product_id) between 1 and 60),   -- products.id를 글자로 (제품이 지워져도 저장본이 깨지지 않게 외래키는 걸지 않음)
  shop_id uuid not null references public.shops (id) on delete cascade,
  fit_by_want jsonb not null default '[]'::jsonb check (jsonb_typeof(fit_by_want) = 'array' and char_length(fit_by_want::text) <= 8000),  -- [{want_id, fit, reason, limits[]}]
  best_want_id text check (best_want_id is null or char_length(best_want_id) between 1 and 60),  -- 가장 맞는 카드. 어느 카드에도 안 맞으면 비움
  fit_base int not null check (fit_base between 0 and 100),
  interest int not null default 0 check (interest between 0 and 15),
  final int not null check (final between 0 and 100),                           -- min(100, fit_base + interest). 안경원 웹도 이 값으로 순서를 냄
  parts jsonb not null default '[]'::jsonb check (jsonb_typeof(parts) = 'array' and char_length(parts::text) <= 1000),
  reason text not null default '' check (char_length(reason) <= 300),
  reason_shop text not null default '' check (char_length(reason_shop) <= 300), -- 안경원에게 보일 이유 (점수 없이)
  unknown text not null default '' check (char_length(unknown) <= 200),
  limits jsonb not null default '[]'::jsonb check (jsonb_typeof(limits) = 'array' and char_length(limits::text) <= 1000),
  input_hash text not null check (char_length(input_hash) between 1 and 80),
  model text not null default '' check (char_length(model) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, product_id, shop_id)
);
create index if not exists match_results_brand on public.match_results (brand_id, product_id, final desc);

-- 2. 문의 정리: 받은 문의 한 건마다 한 줄 (D1). reply_draft 칸은 2차(D2)용으로 비워 둔다.
create table if not exists public.inquiry_notes (
  inquiry_id uuid primary key references public.inquiries (id) on delete cascade,
  brand_id uuid not null references auth.users (id) on delete cascade,
  intent jsonb not null default '{}'::jsonb check (jsonb_typeof(intent) = 'object' and char_length(intent::text) <= 2000),  -- {wants:[{product_id,color,want_id}], urgency, signals[], questions[], reason}
  summary text not null default '' check (char_length(summary) <= 40),
  priority int not null default 3 check (priority between 1 and 5),
  urgency text not null default 'unknown' check (urgency in ('high', 'unknown')),
  reply_draft text check (reply_draft is null or char_length(reply_draft) <= 1000),
  input_hash text not null check (char_length(input_hash) between 1 and 80),
  model text not null default '' check (char_length(model) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists inquiry_notes_brand on public.inquiry_notes (brand_id, priority);

alter table public.match_results enable row level security;
alter table public.inquiry_notes enable row level security;
revoke all on public.match_results, public.inquiry_notes from anon, authenticated;
grant select on public.match_results, public.inquiry_notes to authenticated;
drop policy if exists "match_results: own" on public.match_results;
create policy "match_results: own" on public.match_results for select to authenticated
  using (brand_id = (select auth.uid()) and (select public.has_role('maker')));
drop policy if exists "inquiry_notes: own" on public.inquiry_notes;
create policy "inquiry_notes: own" on public.inquiry_notes for select to authenticated
  using (brand_id = (select auth.uid()) and (select public.has_role('maker')));

-- 3. C1 입력 읽기: 제품 하나(내 것)와 안경원 ≤10곳의 AI 입력, 그리고 저장된 결과.
create or replace function public.brand_match_inputs(p_product text, p_shop_ids uuid[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  prod jsonb;
  shops jsonb;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if coalesce(cardinality(p_shop_ids), 0) not between 1 and 10 then
    raise exception '안경원은 한 번에 1~10곳' using errcode = 'check_violation';
  end if;
  select jsonb_build_object(
           'id', p.id::text, 'name', p.model_name, 'type', p.product_type, 'shape', p.frame_shape, 'rim', p.rim_type,
           'material_group', p.material_group, 'front_material', p.front_material, 'weight', p.weight_g,
           'moq', p.moq, 'lead', p.lead_time_days, 'sample', p.sample_policy, 'price_band', p.price_band,
           'target_gender', p.target_gender, 'selling_points', to_jsonb(p.selling_points),
           'colors', coalesce((select jsonb_agg(distinct c.color_group) from public.product_colors c where c.product_id = p.id), '[]'::jsonb))
    into prod
    from public.products p
   where p.id::text = p_product and p.brand_id = me and p.hidden_at is null;
  if prod is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id,
      'profile', jsonb_build_object('area', s.area, 'ages', to_jsonb(s.ages), 'price', s.price, 'styles', to_jsonb(s.styles),
                                    'intro', s.intro, 'stock', s.stock, 'store', coalesce((select sp.data from public.shop_profiles sp where sp.shop_id = s.id), '{}'::jsonb)),
      'all', (select jsonb_build_object('spec', w.spec, 'story', w.story) from public.shop_wants w where w.shop_id = s.id and w.level = 'all' and w.status = 'active'),
      'wants', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'label', w.label, 'spec', w.spec, 'priority', w.priority, 'note', w.note, 'visual', w.visual)
                                          order by w.priority nulls last, w.created_at)
                           from public.shop_wants w where w.shop_id = s.id and w.level = 'item' and w.status = 'active'), '[]'::jsonb),
      'talk', regexp_replace(regexp_replace(coalesce((select t.talk from public.shop_want_talks t where t.shop_id = s.id order by t.created_at desc limit 1), ''),
                 '[[:alnum:]_.+-]+@[[:alnum:]-]+\.[[:alnum:].-]*[[:alnum:]]', '[이메일]', 'g'),
                 '(\+82[-[:space:]]?|0)[0-9]{1,2}[-.[:space:]]?[0-9]{3,4}[-.[:space:]]?[0-9]{4}', '[전화번호]', 'g'),
      'history', jsonb_build_object(
        'inquiries', (select count(*) from public.inquiries i where i.maker_id = me and i.shop_id = s.id),
        'same_product', exists (select 1 from public.inquiries i where i.maker_id = me and i.shop_id = s.id and i.item_key = p_product),
        'proposals', (select count(*) from public.proposals q where q.maker_id = me and q.shop_id = s.id),
        'notes', coalesce((select jsonb_agg(jsonb_build_object('summary', n.summary, 'wants', n.intent -> 'wants', 'urgency', n.urgency) order by n.created_at desc)
                             from (select n2.* from public.inquiry_notes n2 join public.inquiries i2 on i2.id = n2.inquiry_id
                                    where n2.brand_id = me and i2.shop_id = s.id order by n2.created_at desc limit 3) n), '[]'::jsonb)),
      'saved', (select jsonb_build_object('input_hash', m.input_hash, 'fit_by_want', m.fit_by_want, 'best_want_id', m.best_want_id, 'fit_base', m.fit_base,
                                          'interest', m.interest, 'final', m.final, 'reason', m.reason, 'unknown', m.unknown, 'limits', m.limits)
                  from public.match_results m where m.brand_id = me and m.product_id = p_product and m.shop_id = s.id)
    )), '[]'::jsonb)
    into shops
    from public.shops s
   where s.id = any (p_shop_ids);
  return jsonb_build_object('product', prod, 'shops', shops);
end $$;
revoke all on function public.brand_match_inputs(text, uuid[]) from public, anon;
grant execute on function public.brand_match_inputs(text, uuid[]) to authenticated;

-- 4. C1 저장: 부른 브랜드의 줄로만 넣는다. p_rows = [{shop_id, fit_by_want, best_want_id, fit_base, interest, final, reason, reason_shop, unknown, limits, input_hash, model}]
create or replace function public.save_match_results(p_product text, p_rows jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r jsonb;
  n int := 0;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 10 then
    raise exception '한 번에 10줄까지' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.products p where p.id::text = p_product and p.brand_id = me) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    insert into public.match_results (brand_id, product_id, shop_id, fit_by_want, best_want_id, fit_base, interest, final, reason, reason_shop, unknown, limits, input_hash, model)
    values (me, p_product, (r ->> 'shop_id')::uuid, coalesce(r -> 'fit_by_want', '[]'::jsonb), nullif(r ->> 'best_want_id', ''),
            (r ->> 'fit_base')::int, coalesce((r ->> 'interest')::int, 0), (r ->> 'final')::int, coalesce(r ->> 'reason', ''), coalesce(r ->> 'reason_shop', ''),
            coalesce(r ->> 'unknown', ''), coalesce(r -> 'limits', '[]'::jsonb), r ->> 'input_hash', coalesce(r ->> 'model', ''))
    on conflict (brand_id, product_id, shop_id) do update set
      fit_by_want = excluded.fit_by_want, best_want_id = excluded.best_want_id, fit_base = excluded.fit_base, interest = excluded.interest, final = excluded.final,
      reason = excluded.reason, reason_shop = excluded.reason_shop, unknown = excluded.unknown, limits = excluded.limits,
      input_hash = excluded.input_hash, model = excluded.model, updated_at = now();
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.save_match_results(text, jsonb) from public, anon;
grant execute on function public.save_match_results(text, jsonb) to authenticated;

-- 5. D1 입력 읽기: 내가 받은 문의(최근 p_limit건)와 이미 정리된 줄, 안경원 번호(S1, S2...), 번호별 찾는 안경 카드와 이력, 내 제품 목록.
--    안경원 이름·연락처(inquiries.contact)는 돌려주지 않는다. 번호는 이 브랜드 안에서만 뜻이 있다.
create or replace function public.brand_digest_inputs(p_limit int default 60) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  res jsonb;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  with recent as (
    select i.* from public.inquiries i where i.maker_id = me order by i.created_at desc limit least(greatest(coalesce(p_limit, 60), 1), 100)
  ), refs as (
    select shop_id, 'S' || row_number() over (order by min(created_at)) as ref from public.inquiries where maker_id = me group by shop_id
  )
  select jsonb_build_object(
    'inquiries', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'shop_ref', f.ref, 'item_key', r.item_key, 'product', r.item, 'color', r.color, 'message', r.message,
        'created_at', r.created_at, 'seen', r.seen_at is not null, 'replied', r.replied_at is not null,
        'note', (select jsonb_build_object('input_hash', n.input_hash, 'summary', n.summary, 'intent', n.intent, 'priority', n.priority, 'urgency', n.urgency)
                   from public.inquiry_notes n where n.inquiry_id = r.id and n.brand_id = me)) order by r.created_at desc)
        from recent r join refs f on f.shop_id = r.shop_id), '[]'::jsonb),
    'cards', coalesce((select jsonb_object_agg(f.ref, c.cards) from refs f
        join lateral (select jsonb_agg(jsonb_build_object('want_id', w.id, 'label', w.label, 'spec', w.spec) order by w.priority nulls last, w.created_at) as cards
                        from public.shop_wants w where w.shop_id = f.shop_id and w.level = 'item' and w.status = 'active') c on c.cards is not null), '{}'::jsonb),
    'history', coalesce((select jsonb_object_agg(f.ref, jsonb_build_object(
        'inquiries', (select count(*) from public.inquiries i where i.maker_id = me and i.shop_id = f.shop_id),
        'proposals', (select count(*) from public.proposals q where q.maker_id = me and q.shop_id = f.shop_id),
        'prior_final', (select max(m.final) from public.match_results m where m.brand_id = me and m.shop_id = f.shop_id))) from refs f), '{}'::jsonb),
    'products', coalesce((select jsonb_agg(jsonb_build_object('id', p.id::text, 'name', p.model_name, 'moq', p.moq, 'lead', p.lead_time_days, 'sample', p.sample_policy))
                            from public.products p where p.brand_id = me and p.hidden_at is null), '[]'::jsonb)
  ) into res;
  return res;
end $$;
revoke all on function public.brand_digest_inputs(int) from public, anon;
grant execute on function public.brand_digest_inputs(int) to authenticated;

-- 6. D1 저장: 내가 받은 문의에만. p_rows = [{inquiry_id, intent, summary, priority, urgency, input_hash, model}]
create or replace function public.save_inquiry_notes(p_rows jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r jsonb;
  n int := 0;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 20 then
    raise exception '한 번에 20건까지' using errcode = 'check_violation';
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    if not exists (select 1 from public.inquiries i where i.id = (r ->> 'inquiry_id')::uuid and i.maker_id = me) then
      raise exception 'forbidden' using errcode = '42501';
    end if;
    insert into public.inquiry_notes (inquiry_id, brand_id, intent, summary, priority, urgency, input_hash, model)
    values ((r ->> 'inquiry_id')::uuid, me, coalesce(r -> 'intent', '{}'::jsonb), coalesce(r ->> 'summary', ''), coalesce((r ->> 'priority')::int, 3),
            coalesce(nullif(r ->> 'urgency', ''), 'unknown'), r ->> 'input_hash', coalesce(r ->> 'model', ''))
    on conflict (inquiry_id) do update set
      intent = excluded.intent, summary = excluded.summary, priority = excluded.priority, urgency = excluded.urgency,
      input_hash = excluded.input_hash, model = excluded.model, updated_at = now();   -- reply_draft는 건드리지 않음 (D2)
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.save_inquiry_notes(jsonb) from public, anon;
grant execute on function public.save_inquiry_notes(jsonb) to authenticated;

-- 확인 (SQL Editor에서):
--   select * from public.match_results;     -- 브랜드 계정이 아니면 0줄 (RLS)
--   select public.brand_match_inputs('<내 제품 id>', array['<안경원 id>']::uuid[]);   -- 브랜드 계정으로. 안경원 계정이면 forbidden
--   select public.brand_digest_inputs(60);
