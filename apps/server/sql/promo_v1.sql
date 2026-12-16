-- 그룹 단위 카탈로그(promo_docs)와 맞춤 메일 초안(proposal_drafts), 도매몰 받은 제안 HTML 칸 (A5~A8·C3, F6).
-- 설계: docs/agent/20261215_agent_master_v7.md 1절 A5·C3, 3-3, 3-5, 10절 10·11단계 / docs/agent/20261216_shop_grouping_ops_v1.md 4절
-- 적용 순서 (한 번에 이 순서로, 다시 실행해도 됩니다):
--   products_v1.sql, proposals_v1.sql, match_notes_v1.sql, shop_wants_v1.sql, shop_groups_v1.sql → (이 파일) promo_v1.sql
--   shop_groups_v1.sql 6절·13절이 말한 대로, 이 표는 id·brand_id·sent_at(보내면 시각, 안 보냈으면 null)와 스냅샷 다섯 칸
--   (group_set_id, group_key, group_snapshot, group_change, resolution)을 직접 가집니다. 이 파일을 적용하면 그룹 화면의 "정리할 것" 목록이 이 표를 읽습니다.
-- 읽기는 브랜드 본인 줄만, 쓰기는 아래 함수로만 (웹에서 직접 쓰기 불가). 안경원 이름·연락처는 이 표에 두지 않습니다 (안경원 번호만).

-- 1. 카탈로그. 그룹 하나에 한 권. 만들 때의 그룹을 스냅샷으로 굳혀 둡니다 (그룹이 바뀌어도 "누구용이었나"가 남음).
create table if not exists public.promo_docs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'catalog' check (kind in ('catalog')),
  lead_product_id uuid references public.products (id) on delete set null,
  brief jsonb not null default '{}'::jsonb check (jsonb_typeof(brief) = 'object' and pg_column_size(brief) <= 4000),   -- A5 기획안 (message = 주 카드)
  doc jsonb not null default '{}'::jsonb check (jsonb_typeof(doc) = 'object' and pg_column_size(doc) <= 60000),       -- 디자인(틀·색)·글·제품 순서
  status text not null default 'draft' check (status in ('draft', 'approved', 'sent')),
  approved_at timestamptz,
  sent_at timestamptz,                      -- 안 보냈으면 null
  group_set_id uuid references public.shop_group_sets (id) on delete set null,
  group_key uuid,
  group_snapshot jsonb check (group_snapshot is null or jsonb_typeof(group_snapshot) = 'object'),
  group_change jsonb check (group_change is null or jsonb_typeof(group_change) = 'object'),
  resolution text not null default 'kept' check (resolution in ('pending', 'kept', 'remade', 'discarded')),
  created_at timestamptz not null default now()
);
create index if not exists promo_docs_brand on public.promo_docs (brand_id, created_at desc);
create index if not exists promo_docs_group on public.promo_docs (brand_id, group_key) where sent_at is null;

-- 2. 맞춤 메일 초안. 안경원 한 곳에 한 통. 카탈로그 한 권(promo_doc_id)에 딸림.
create table if not exists public.proposal_drafts (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references auth.users (id) on delete cascade,
  promo_doc_id uuid references public.promo_docs (id) on delete set null,
  shop_id uuid not null references public.shops (id) on delete cascade,
  subject text not null default '' check (char_length(subject) <= 120),
  body_text text not null default '' check (char_length(body_text) <= 4000),
  body_html text not null default '' check (char_length(body_html) <= 60000),
  sections jsonb not null default '[]'::jsonb check (jsonb_typeof(sections) = 'array' and pg_column_size(sections) <= 8000),  -- 카드마다 한 구역: [{want_id, label, products: [{id, name}], why}]
  source text not null default 'ai' check (source in ('ai', 'fallback', 'edited')),
  status text not null default 'draft' check (status in ('draft', 'approved', 'sent', 'discarded')),
  approved_at timestamptz,
  sent_at timestamptz,                      -- 안 보냈으면 null
  group_set_id uuid references public.shop_group_sets (id) on delete set null,
  group_key uuid,
  group_snapshot jsonb check (group_snapshot is null or jsonb_typeof(group_snapshot) = 'object'),
  group_change jsonb check (group_change is null or jsonb_typeof(group_change) = 'object'),
  resolution text not null default 'kept' check (resolution in ('pending', 'kept', 'remade', 'discarded')),
  created_at timestamptz not null default now()
);
create index if not exists proposal_drafts_doc on public.proposal_drafts (promo_doc_id, shop_id);
create index if not exists proposal_drafts_brand on public.proposal_drafts (brand_id, created_at desc);

-- 이미 만들어져 있던 경우(다시 실행)에도 다섯 칸이 있도록
do $$
declare t text;
begin
  foreach t in array array['promo_docs', 'proposal_drafts'] loop
    execute format('alter table public.%I add column if not exists group_set_id uuid references public.shop_group_sets (id) on delete set null', t);
    execute format('alter table public.%I add column if not exists group_key uuid', t);
    execute format('alter table public.%I add column if not exists group_snapshot jsonb check (group_snapshot is null or jsonb_typeof(group_snapshot) = ''object'')', t);
    execute format('alter table public.%I add column if not exists group_change jsonb check (group_change is null or jsonb_typeof(group_change) = ''object'')', t);
    execute format('alter table public.%I add column if not exists resolution text not null default ''kept'' check (resolution in (''pending'', ''kept'', ''remade'', ''discarded''))', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists "%s: own read" on public.%I', t, t);
    execute format('create policy "%s: own read" on public.%I for select to authenticated using (brand_id = (select auth.uid()) and (select public.has_role(''maker'')))', t, t);
  end loop;
end $$;

-- 3. 도매몰 받은 제안 HTML: 카탈로그 한 권(웹 링크) + 맞춤 메일 + PDF 링크. 안경원 웹은 mail_html을 칸막이 안(iframe sandbox)에서만 보여 줍니다.
alter table public.proposals add column if not exists mail_html text check (mail_html is null or char_length(mail_html) <= 60000);
alter table public.proposals add column if not exists catalog_link text check (catalog_link is null or (catalog_link ~ '^https?://' and char_length(catalog_link) <= 20000));
alter table public.proposals add column if not exists pdf_link text check (pdf_link is null or (pdf_link ~ '^https?://' and char_length(pdf_link) <= 20000));

-- 4. 서버가 읽는 입력: 그룹 하나의 구성원 번호·찾는 안경 카드·후보 제품과 저장된 카드별 맞음. 안경원 이름·연락처 없음.
create or replace function public.promo_group_inputs(p_group uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  g record;
  pids text[];
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select x.* into g from public.shop_groups x join public.shop_group_sets s on s.id = x.set_id where x.id = p_group and s.brand_id = me;
  if g.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  -- 후보 제품: 앞세우는 제품 + 구성원에게 저장된 점수가 높은 제품 (최대 8개)
  select coalesce(array_agg(t.pid), '{}') into pids from (
    select r.product_id as pid from public.match_results r
     where r.brand_id = me and r.shop_id in (select m.shop_id from public.shop_group_members m where m.group_id = g.id and m.left_at is null)
     group by r.product_id order by max(r.final) desc nulls last limit 8) t;
  if g.lead_product_id is not null and not (g.lead_product_id::text = any (pids)) then
    pids := array_append(pids[1:7], g.lead_product_id::text);
  end if;
  return jsonb_build_object(
    'group', jsonb_build_object('id', g.id, 'set_id', g.set_id, 'stable_key', g.stable_key, 'label', g.label, 'trait', g.trait, 'lead_product_id', g.lead_product_id),
    'members', coalesce((select jsonb_agg(m.shop_id) from public.shop_group_members m where m.group_id = g.id and m.left_at is null), '[]'::jsonb),
    'products', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id::text, 'name', p.model_name, 'type', p.product_type, 'shape', p.frame_shape, 'rim', p.rim_type, 'material_group', p.material_group,
        'weight', p.weight_g, 'moq', p.moq, 'lead', p.lead_time_days, 'sample', p.sample_policy, 'price_band', p.price_band,
        'selling_points', to_jsonb(p.selling_points),
        'colors', coalesce((select jsonb_agg(distinct c.color_group) from public.product_colors c where c.product_id = p.id), '[]'::jsonb),
        'image', (select i.image_url from public.product_images i where i.product_id = p.id order by (i.image_type = 'front') desc, i.sort limit 1))
        order by p.created_at) from public.products p where p.brand_id = me and p.hidden_at is null and p.id::text = any (pids)), '[]'::jsonb),
    'wants', coalesce((select jsonb_agg(jsonb_build_object('shop_id', w.shop_id, 'id', w.id, 'label', w.label, 'priority', w.priority, 'spec', w.spec) order by w.shop_id, w.priority nulls last, w.created_at)
                         from public.shop_wants w where w.level = 'item' and w.status = 'active'
                          and w.shop_id in (select m.shop_id from public.shop_group_members m where m.group_id = g.id and m.left_at is null)), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(jsonb_build_object('shop_id', r.shop_id, 'product_id', r.product_id, 'fit_by_want', r.fit_by_want, 'best_want_id', r.best_want_id, 'final', r.final))
                           from public.match_results r where r.brand_id = me and r.product_id = any (pids)
                            and r.shop_id in (select m.shop_id from public.shop_group_members m where m.group_id = g.id and m.left_at is null)), '[]'::jsonb),
    'sent', coalesce((select jsonb_agg(jsonb_build_object('shop_id', q.shop_id, 'item_key', q.item_key)) from public.proposals q where q.maker_id = me
                       and q.shop_id in (select m.shop_id from public.shop_group_members m where m.group_id = g.id and m.left_at is null)), '[]'::jsonb));
end $$;
revoke all on function public.promo_group_inputs(uuid) from public, anon;
grant execute on function public.promo_group_inputs(uuid) to authenticated;

-- 5. 카탈로그 저장: 지금 그룹의 스냅샷을 굳혀 함께 적음. 같은 그룹의 아직 안 보낸 옛 카탈로그는 "다시 만듦"(remade)으로 표시.
create or replace function public.save_promo_doc(p_group uuid, p_lead_product uuid, p_brief jsonb, p_doc jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  g record;
  snap jsonb;
  nid uuid;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select x.* into g from public.shop_groups x join public.shop_group_sets s on s.id = x.set_id where x.id = p_group and s.brand_id = me;
  if g.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if p_lead_product is not null and not exists (select 1 from public.products x where x.id = p_lead_product and x.brand_id = me) then
    raise exception 'not your product' using errcode = '42501';
  end if;
  snap := jsonb_build_object('label', g.label, 'lead_product', g.lead_product_id,
                             'shop_ids', coalesce((select jsonb_agg(m.shop_id) from public.shop_group_members m where m.group_id = g.id and m.left_at is null), '[]'::jsonb), 'taken_at', now());
  update public.promo_docs set resolution = 'remade' where brand_id = me and group_key = g.stable_key and sent_at is null and resolution in ('kept', 'pending');
  insert into public.promo_docs (brand_id, lead_product_id, brief, doc, group_set_id, group_key, group_snapshot)
    values (me, p_lead_product, coalesce(p_brief, '{}'::jsonb), coalesce(p_doc, '{}'::jsonb), g.set_id, g.stable_key, snap) returning id into nid;
  return jsonb_build_object('id', nid, 'group_snapshot', snap);
end $$;
revoke all on function public.save_promo_doc(uuid, uuid, jsonb, jsonb) from public, anon;
grant execute on function public.save_promo_doc(uuid, uuid, jsonb, jsonb) to authenticated;

-- 6. 메일 초안 저장. p_rows = [{shop_id, subject, body_text, body_html, sections, source}]. 그 카탈로그의 그룹 구성원인 안경원만, 안경원마다 아직 안 보낸 옛 초안은 지우고 새로 넣음.
create or replace function public.save_proposal_drafts(p_doc uuid, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  d record;
  r jsonb;
  ids jsonb := '[]'::jsonb;
  nid uuid;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into d from public.promo_docs where id = p_doc and brand_id = me;
  if d.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 60 then
    raise exception 'rows must be an array of at most 60' using errcode = '22023';
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    if not coalesce((d.group_snapshot -> 'shop_ids') ? (r ->> 'shop_id'), false) then
      continue;  -- 만들 때의 그룹 구성원이 아니면 건너뜀
    end if;
    delete from public.proposal_drafts where brand_id = me and promo_doc_id = p_doc and shop_id = (r ->> 'shop_id')::uuid and sent_at is null;
    insert into public.proposal_drafts (brand_id, promo_doc_id, shop_id, subject, body_text, body_html, sections, source, group_set_id, group_key, group_snapshot)
      values (me, p_doc, (r ->> 'shop_id')::uuid, coalesce(r ->> 'subject', ''), coalesce(r ->> 'body_text', ''), coalesce(r ->> 'body_html', ''),
              coalesce(r -> 'sections', '[]'::jsonb), coalesce(nullif(r ->> 'source', ''), 'ai'), d.group_set_id, d.group_key, d.group_snapshot) returning id into nid;
    ids := ids || to_jsonb(nid);
  end loop;
  return jsonb_build_object('ids', ids);
end $$;
revoke all on function public.save_proposal_drafts(uuid, jsonb) from public, anon;
grant execute on function public.save_proposal_drafts(uuid, jsonb) to authenticated;

-- 7. 승인: 카탈로그 한 권 또는 그 카탈로그의 메일 초안 전부를 한 번에. 안 보낸 것만.
create or replace function public.approve_promo(p_doc uuid, p_what text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n int := 0;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_what not in ('catalog', 'mail') then
    raise exception 'bad value' using errcode = '22023';
  end if;
  if not exists (select 1 from public.promo_docs where id = p_doc and brand_id = me) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if p_what = 'catalog' then
    update public.promo_docs set status = 'approved', approved_at = now() where id = p_doc and brand_id = me and sent_at is null and status = 'draft';
  else
    if not exists (select 1 from public.promo_docs where id = p_doc and brand_id = me and status in ('approved', 'sent')) then
      raise exception 'catalog not approved' using errcode = '55000';  -- 카탈로그 승인 뒤에 메일을 승인
    end if;
    update public.proposal_drafts set status = 'approved', approved_at = now() where promo_doc_id = p_doc and brand_id = me and sent_at is null and status = 'draft';
    get diagnostics n = row_count;
  end if;
  return jsonb_build_object('approved', n);
end $$;
revoke all on function public.approve_promo(uuid, text) from public, anon;
grant execute on function public.approve_promo(uuid, text) to authenticated;

-- 8. 보냄 표시: 승인된 초안만 sent_at을 찍음 (승인 전엔 못 보냄). 보낸 초안이 하나라도 있으면 그 카탈로그도 보낸 것으로 표시.
create or replace function public.mark_drafts_sent(p_ids uuid[]) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n int;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.proposal_drafts set status = 'sent', sent_at = now() where id = any (p_ids) and brand_id = me and status = 'approved' and sent_at is null;
  get diagnostics n = row_count;
  update public.promo_docs d set status = 'sent', sent_at = now()
   where d.brand_id = me and d.sent_at is null and exists (select 1 from public.proposal_drafts x where x.promo_doc_id = d.id and x.id = any (p_ids) and x.status = 'sent');
  return n;
end $$;
revoke all on function public.mark_drafts_sent(uuid[]) from public, anon;
grant execute on function public.mark_drafts_sent(uuid[]) to authenticated;

-- 9. 한 카탈로그의 초안 읽기 (웹 미리보기용)
create or replace function public.promo_drafts_of(p_doc uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'shop_id', x.shop_id, 'subject', x.subject, 'body_text', x.body_text, 'body_html', x.body_html,
                                                       'sections', x.sections, 'status', x.status, 'sent_at', x.sent_at, 'source', x.source) order by x.created_at)
                     from public.proposal_drafts x where x.promo_doc_id = p_doc and x.brand_id = me and x.status <> 'discarded'), '[]'::jsonb);
end $$;
revoke all on function public.promo_drafts_of(uuid) from public, anon;
grant execute on function public.promo_drafts_of(uuid) to authenticated;

-- 확인 (적용 뒤)
-- select relname, relrowsecurity from pg_class where oid in ('public.promo_docs'::regclass, 'public.proposal_drafts'::regclass);
-- select proname from pg_proc where proname in ('promo_group_inputs', 'save_promo_doc', 'save_proposal_drafts', 'approve_promo', 'mark_drafts_sent', 'promo_drafts_of');
-- select column_name from information_schema.columns where table_name = 'proposals' and column_name in ('mail_html', 'catalog_link', 'pdf_link');
-- select brand_group_refs();  -- 두 표를 읽을 수 있으면 오류 없이 빈 목록
