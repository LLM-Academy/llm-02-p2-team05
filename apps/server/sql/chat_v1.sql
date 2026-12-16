-- 대화방·메시지(문의 카드, 홍보, 첨부)·읽음·홍보 발송 결과. 안경원 웹(apps/optical)과 브랜드 웹(apps/web)이 브라우저에서 아래 함수를 rpc로 부릅니다.
-- 설계: docs/plan/20261216_inquiry_card_design_v1.md / 계획: docs/plan/20261216_inquiry_card_plan_v1.md
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 실행해 둘 것 (순서): proposals_v1.sql(shops·inquiries) → products_v1.sql(brands) → members_v1.sql → shops_guard_v1.sql(has_role) → promo_v1.sql(promo_docs)
-- 실행한 뒤 한 번: select public.chat_migrate_inquiries();  (옛 문의를 새 대화방으로 복사. 원본은 지우지 않음. 다시 실행하면 0)
--
-- 규칙
-- - 대화방 하나 = (브랜드, 안경원) 한 쌍. 같은 업체와의 문의·홍보·글은 모두 한 방에 쌓입니다.
-- - 웹은 표에 직접 쓰지 못합니다 (select만). 쓰기는 이 파일의 함수로만 합니다 (security definer, 방의 한쪽만 통과).
-- - 읽음은 메시지마다, 받는 쪽만 찍습니다 (보낸 사람이 자기 글을 읽음 처리해도 무시).
-- - 첨부 파일은 비공개 저장소 chat-files에 두고, 웹이 60초짜리 링크(createSignedUrl)로만 내려받습니다.
-- - 홍보 HTML은 웹이 sandbox iframe 안에서만 보여 줍니다 (스크립트 없음).
-- [미검증] storage.objects의 owner_id 칸(Supabase가 올린 사람 번호를 문자열로 넣는 칸)을 쓰는 정책은 실제 프로젝트에서 한 번 확인합니다 (맨 아래 확인 쿼리).

-- 1. 표 ------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  maker_id uuid not null references auth.users (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (maker_id, shop_id)
);
create index if not exists conversations_shop on public.conversations (shop_id);
create index if not exists conversations_maker on public.conversations (maker_id, last_message_at desc);

-- 홍보 한 번 보낸 묶음. 안경원 목록은 보낸 메시지들(campaign_id)이 곧 스냅샷입니다.
create table if not exists public.promo_campaigns (
  id uuid primary key default gen_random_uuid(),
  maker_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  promo_doc_id uuid,                                   -- 카탈로그(promo_docs)에서 보냈다면 그 번호 (표가 없어도 되게 외래키는 두지 않음)
  title text not null check (char_length(title) between 1 and 120),
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists promo_campaigns_maker on public.promo_campaigns (maker_id, created_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_role text not null check (sender_role in ('shop', 'maker')),
  kind text not null check (kind in ('text', 'inquiry_card', 'promo', 'attachment')),
  body text not null default '' check (char_length(body) <= 8000),
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object' and char_length(payload::text) <= 70000),
  campaign_id uuid references public.promo_campaigns (id) on delete set null,
  legacy_inquiry_id uuid unique references public.inquiries (id) on delete set null,
  created_at timestamptz not null default clock_timestamp()   -- now()는 한 트랜잭션 안에서 같은 값이라 순서가 흔들림
);
create index if not exists messages_conv on public.messages (conversation_id, created_at);
create index if not exists messages_campaign on public.messages (campaign_id) where campaign_id is not null;

create table if not exists public.message_reads (
  message_id uuid not null references public.messages (id) on delete cascade,
  reader_id uuid not null references auth.users (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (message_id, reader_id)
);

create table if not exists public.message_files (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  path text not null check (char_length(path) between 1 and 300),
  mime text not null default '' check (char_length(mime) <= 100),
  size_bytes bigint not null check (size_bytes between 1 and 10485760)
);
create index if not exists message_files_message on public.message_files (message_id);

-- 2. 읽기 권한 (쓰기는 함수로만) -------------------------------------------------
alter table public.conversations enable row level security;
alter table public.promo_campaigns enable row level security;
alter table public.messages enable row level security;
alter table public.message_reads enable row level security;
alter table public.message_files enable row level security;
revoke all on public.conversations, public.promo_campaigns, public.messages, public.message_reads, public.message_files from anon, authenticated;
grant select on public.conversations, public.promo_campaigns, public.messages, public.message_reads, public.message_files to authenticated;

drop policy if exists "conversations: read" on public.conversations;
create policy "conversations: read" on public.conversations for select to authenticated using ((select auth.uid()) in (maker_id, shop_id));
drop policy if exists "promo_campaigns: own read" on public.promo_campaigns;
create policy "promo_campaigns: own read" on public.promo_campaigns for select to authenticated using (maker_id = (select auth.uid()));
drop policy if exists "messages: read" on public.messages;
create policy "messages: read" on public.messages for select to authenticated
  using (exists (select 1 from public.conversations c where c.id = conversation_id and (select auth.uid()) in (c.maker_id, c.shop_id)));
drop policy if exists "message_reads: read" on public.message_reads;
create policy "message_reads: read" on public.message_reads for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id));
drop policy if exists "message_files: read" on public.message_files;
create policy "message_files: read" on public.message_files for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id));

-- 3. 검사 함수 -----------------------------------------------------------------
-- 문의 카드 칸 검사. 과거 날짜는 화면이 막고(오늘 날짜는 함수가 모름), 여기서는 모양과 범위만 봅니다.
create or replace function public.chat_card_ok(p jsonb) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  if jsonb_typeof(p) is distinct from 'object' then return false; end if;
  if coalesce(p ->> 'type', '') not in ('sample', 'order', 'terms') then return false; end if;
  if char_length(coalesce(p ->> 'product_id', '')) not between 1 and 60 then return false; end if;
  if char_length(coalesce(p ->> 'color', '')) > 120 then return false; end if;   -- 고른 색들을 쉼표로 이은 글 (옛 카드는 색 하나)
  if p -> 'colors' is not null and jsonb_typeof(p -> 'colors') <> 'null' then   -- 받을 색 여러 개: 8개까지, 하나는 40자까지
    if jsonb_typeof(p -> 'colors') <> 'array' or jsonb_array_length(p -> 'colors') > 8 then return false; end if;
    if exists (select 1 from jsonb_array_elements(p -> 'colors') c where jsonb_typeof(c) <> 'string' or char_length(c #>> '{}') not between 1 and 40) then return false; end if;
  end if;
  if char_length(coalesce(p ->> 'ship_to', '')) > 120 then return false; end if;      -- 샘플 받을 주소
  if p ->> 'purpose' is not null and (p ->> 'purpose') not in ('display', 'customer', 'review') then return false; end if;   -- 샘플 용도: 진열·손님 착용·검토
  if p ->> 'type' = 'sample' then   -- 샘플 문의는 개수(10개까지), 받을 주소, 용도가 꼭 있어야 함
    if (p ->> 'qty')::int > 10 or char_length(btrim(coalesce(p ->> 'ship_to', ''))) = 0 or p ->> 'purpose' is null then return false; end if;
  end if;
  if char_length(coalesce(p ->> 'item', '')) > 80 then return false; end if;   -- 제품 이름 (화면에 보이는 값)
  if jsonb_typeof(p -> 'qty') is distinct from 'number' or coalesce(p ->> 'qty', '') !~ '^[0-9]{1,5}$' or (p ->> 'qty')::int not between 1 and 10000 then return false; end if;
  if p ->> 'want_date' is not null then
    if (p ->> 'want_date') !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
    perform (p ->> 'want_date')::date;
  end if;
  if p -> 'asap' is not null and jsonb_typeof(p -> 'asap') not in ('boolean', 'null') then return false; end if;
  if char_length(coalesce(p ->> 'area', '')) > 60 then return false; end if;
  if p ->> 'delivery' is not null and (p ->> 'delivery') not in ('courier', 'visit', 'any') then return false; end if;
  if p -> 'traits' is not null and jsonb_typeof(p -> 'traits') not in ('object', 'null') then return false; end if;
  if jsonb_typeof(p -> 'traits') = 'object' then   -- 업체 특성: ages·styles는 짧은 글 배열, price는 짧은 글. 다른 칸은 받지 않음 (화면이 그대로 펼치므로)
    if exists (select 1 from jsonb_object_keys(p -> 'traits') k where k not in ('ages', 'price', 'styles')) then return false; end if;
    if exists (select 1 from unnest(array['ages', 'styles']) k where p -> 'traits' -> k is not null and jsonb_typeof(p -> 'traits' -> k) <> 'null'
                 and (jsonb_typeof(p -> 'traits' -> k) <> 'array' or jsonb_array_length(p -> 'traits' -> k) > 10
                      or exists (select 1 from jsonb_array_elements(p -> 'traits' -> k) e where jsonb_typeof(e) <> 'string' or char_length(e #>> '{}') not between 1 and 30))) then return false; end if;
    if p -> 'traits' -> 'price' is not null and jsonb_typeof(p -> 'traits' -> 'price') not in ('string', 'null') then return false; end if;
    if char_length(coalesce(p -> 'traits' ->> 'price', '')) > 30 then return false; end if;
  end if;
  if coalesce(p ->> 'contact_method', '') not in ('phone', 'sms', 'email') then return false; end if;
  if char_length(coalesce(p ->> 'contact', '')) not between 1 and 80 then return false; end if;
  return true;
exception when others then
  return false;  -- 날짜 모양이 틀린 경우 등
end $$;

-- 첨부 목록 검사. p_prefix는 올릴 수 있는 경로의 앞부분 ('<대화방 번호>/' 또는 'promo/<내 번호>/').
create or replace function public.chat_files_ok(p_files jsonb, p_prefix text) returns boolean
language plpgsql stable set search_path = '' as $$
declare
  f jsonb;
  nm text;
  pa text;
  ext text;
begin
  if jsonb_typeof(p_files) is distinct from 'array' or jsonb_array_length(p_files) > 5 then return false; end if;
  for f in select * from jsonb_array_elements(p_files) loop
    if jsonb_typeof(f) is distinct from 'object' then return false; end if;
    nm := f ->> 'name';
    pa := f ->> 'path';
    if nm is null or pa is null or char_length(nm) not between 1 and 120 or char_length(pa) not between 1 and 300 then return false; end if;
    if nm ~ '[/\\]' or nm like '%..%' or nm ~ '[[:cntrl:]]' then return false; end if;
    if pa like '%..%' or position(E'\\' in pa) > 0 or left(pa, char_length(p_prefix)) <> p_prefix then return false; end if;
    if lower(substring(pa from '\.([A-Za-z0-9]{2,5})$')) is distinct from lower(substring(nm from '\.([A-Za-z0-9]{2,5})$')) then return false; end if;  -- 저장 경로의 확장자도 이름과 같아야 함
    if nm !~ '\.[A-Za-z0-9]{2,5}$' then return false; end if;
    ext := lower(substring(nm from '\.([A-Za-z0-9]{2,5})$'));
    if ext not in ('png', 'jpg', 'jpeg', 'webp', 'gif', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'hwp', 'hwpx', 'txt') then return false; end if;  -- svg·html·js 등 스크립트가 들어갈 수 있는 것은 뺌
    if coalesce(f ->> 'size_bytes', '') !~ '^[0-9]{1,8}$' or (f ->> 'size_bytes')::bigint not between 1 and 10485760 then return false; end if;
    if char_length(coalesce(f ->> 'mime', '')) > 100 then return false; end if;
  end loop;
  return true;
end $$;

-- 내가 이 방의 어느 쪽인지 ('shop' | 'maker' | null). 함수 안에서만 씁니다.
create or replace function public.chat_role(p_conv uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case when c.shop_id = (select auth.uid()) then 'shop' when c.maker_id = (select auth.uid()) then 'maker' end
  from public.conversations c where c.id = p_conv;
$$;
revoke all on function public.chat_role(uuid) from public, anon, authenticated;

-- 4. 대화 함수 -----------------------------------------------------------------
-- 상대와의 대화방 번호. 없으면 만듭니다. 안경원은 브랜드 번호를, 브랜드는 안경원 번호를 넘깁니다.
create or replace function public.chat_open(p_other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  mk uuid;
  sh uuid;
  cid uuid;
begin
  if me is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if (select public.has_role('shop')) and exists (select 1 from public.members m where m.user_id = p_other and m.role = 'maker') then
    sh := me; mk := p_other;
  elsif (select public.has_role('maker')) and exists (select 1 from public.shops s where s.id = p_other) then
    mk := me; sh := p_other;
  elsif (select public.has_role('shop')) or (select public.has_role('maker')) then
    raise exception 'not_found' using errcode = 'P0002';
  else
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.conversations (maker_id, shop_id) values (mk, sh)
    on conflict (maker_id, shop_id) do update set maker_id = excluded.maker_id
    returning id into cid;
  return cid;
end $$;
revoke all on function public.chat_open(uuid) from public, anon;
grant execute on function public.chat_open(uuid) to authenticated;

-- 글·문의 카드·첨부 보내기. 홍보는 promo_send로만 보냅니다.
create or replace function public.chat_send(p_conv uuid, p_kind text, p_body text, p_payload jsonb default '{}'::jsonb, p_files jsonb default '[]'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r text;
  mid uuid;
  body text := coalesce(p_body, '');
  files jsonb := coalesce(p_files, '[]'::jsonb);
  pay jsonb := coalesce(p_payload, '{}'::jsonb);
  pname text;
begin
  if me is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  r := public.chat_role(p_conv);
  if r is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_kind not in ('text', 'inquiry_card', 'attachment') or char_length(body) > 4000 then
    raise exception 'bad value' using errcode = '22023';
  end if;
  if p_kind = 'inquiry_card' then
    if r <> 'shop' then
      raise exception 'forbidden' using errcode = '42501';
    end if;
    if char_length(body) > 240 or not public.chat_card_ok(pay) then
      raise exception 'bad card' using errcode = '22023';
    end if;
    -- 문의할 수 있는 제품: 이 브랜드가 도매몰에 올린 제품, 또는 이 브랜드가 이 안경원에 보낸 제안 (옛 문의 정책 "inquiries: send"와 같은 기준).
    -- 제품 이름은 클라이언트가 보낸 값 대신 서버 기록으로 채웁니다.
    select coalesce(
             (select x.model_name from public.products x join public.conversations c on c.id = p_conv
               where x.id::text = pay ->> 'product_id' and x.brand_id = c.maker_id and public.in_mall(x.id)),
             (select pr.item from public.proposals pr join public.conversations c on c.id = p_conv
               where pr.item_key = pay ->> 'product_id' and pr.maker_id = c.maker_id and pr.shop_id = c.shop_id)) into pname;
    if pname is null then
      raise exception 'forbidden' using errcode = '42501';
    end if;
    pay := jsonb_set(pay, '{item}', to_jsonb(left(pname, 80)));
  else
    pay := '{}'::jsonb;
    if p_kind = 'text' and btrim(body) = '' then
      raise exception 'empty' using errcode = '22023';
    end if;
  end if;
  if jsonb_typeof(files) is distinct from 'array' or (p_kind = 'attachment' and jsonb_array_length(files) = 0) then
    raise exception 'bad files' using errcode = '22023';
  end if;
  if jsonb_array_length(files) > 0 and not public.chat_files_ok(files, p_conv::text || '/') then
    raise exception 'bad files' using errcode = '22023';
  end if;
  insert into public.messages (conversation_id, sender_role, kind, body, payload) values (p_conv, r, p_kind, body, pay) returning id into mid;
  insert into public.message_files (message_id, name, path, mime, size_bytes)
    select mid, f ->> 'name', f ->> 'path', coalesce(f ->> 'mime', ''), (f ->> 'size_bytes')::bigint from jsonb_array_elements(files) f;
  update public.conversations set last_message_at = clock_timestamp() where id = p_conv;
  return mid;
end $$;
revoke all on function public.chat_send(uuid, text, text, jsonb, jsonb) from public, anon;
grant execute on function public.chat_send(uuid, text, text, jsonb, jsonb) to authenticated;

-- 내 대화방 목록 (최근 순). 안 읽은 수는 상대가 보낸 것 가운데 내가 안 읽은 것.
create or replace function public.chat_list() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(t.j order by t.last_at desc) from (
      select coalesce(l.created_at, c.last_message_at) as last_at, jsonb_build_object(
        'conversation_id', c.id,
        'other_id', case when me = c.shop_id then c.maker_id else c.shop_id end,
        'other_name', case when me = c.shop_id
            then coalesce((select b.name from public.brands b where b.id = c.maker_id), (select m.name from public.members m where m.user_id = c.maker_id and m.role = 'maker'), '')
            else coalesce((select s.name from public.shops s where s.id = c.shop_id), (select m.name from public.members m where m.user_id = c.shop_id and m.role = 'shop'), '') end,
        'last_kind', l.kind, 'last_body', left(coalesce(l.body, ''), 120), 'last_at', coalesce(l.created_at, c.last_message_at),
        'unread', (select count(*) from public.messages m
                    where m.conversation_id = c.id and m.sender_role <> case when me = c.shop_id then 'shop' else 'maker' end
                      and not exists (select 1 from public.message_reads r where r.message_id = m.id and r.reader_id = me))) as j
      from public.conversations c
      left join lateral (select m.kind, m.body, m.created_at from public.messages m where m.conversation_id = c.id order by m.created_at desc limit 1) l on true
      where me in (c.maker_id, c.shop_id)) t), '[]'::jsonb);
end $$;
revoke all on function public.chat_list() from public, anon;
grant execute on function public.chat_list() to authenticated;

-- 한 방의 메시지 (오래된 것부터). read_at = 받은 쪽이 읽은 시각 (안 읽었으면 null).
create or replace function public.chat_messages(p_conv uuid, p_before timestamptz default null, p_limit int default 50) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.chat_role(p_conv) is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', t.id, 'sender_role', t.sender_role, 'kind', t.kind, 'body', t.body, 'payload', t.payload, 'campaign_id', t.campaign_id, 'legacy_inquiry_id', t.legacy_inquiry_id, 'created_at', t.created_at,
        'read_at', (select max(r.read_at) from public.message_reads r where r.message_id = t.id),
        'deal', (select jsonb_build_object('status', d.status, 'qty', d.qty, 'amount', d.amount) from public.card_deals d where d.message_id = t.id),
        'files', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'path', f.path, 'mime', f.mime, 'size_bytes', f.size_bytes) order by f.name)
                             from public.message_files f where f.message_id = t.id), '[]'::jsonb)) order by t.created_at, t.id)
    from (select m.* from public.messages m where m.conversation_id = p_conv and (p_before is null or m.created_at < p_before)
           order by m.created_at desc, m.id desc limit least(greatest(coalesce(p_limit, 50), 1), 200)) t), '[]'::jsonb);
end $$;
revoke all on function public.chat_messages(uuid, timestamptz, int) from public, anon;
grant execute on function public.chat_messages(uuid, timestamptz, int) to authenticated;

-- 읽음 표시. 내가 받은 메시지만 찍고, 새로 찍힌 수를 돌려줍니다 (내가 보낸 글·남의 방 글은 무시).
create or replace function public.chat_mark_read(p_ids uuid[]) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n int;
begin
  if me is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.message_reads (message_id, reader_id)
    select m.id, me from public.messages m join public.conversations c on c.id = m.conversation_id
     where m.id = any (p_ids) and me in (c.maker_id, c.shop_id)
       and m.sender_role <> case when me = c.shop_id then 'shop' else 'maker' end
    on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.chat_mark_read(uuid[]) from public, anon;
grant execute on function public.chat_mark_read(uuid[]) to authenticated;

-- 5. 홍보 보내기와 결과 --------------------------------------------------------
-- 브랜드가 안경원 여러 곳에 홍보를 보냅니다. 방이 없으면 만들고, 곳마다 홍보 메시지 하나. 돌려주는 값은 묶음(campaign) 번호.
-- 첨부는 올리기 전에 'promo/<내 번호>/' 아래에 올려 두고, p_files에 그 경로를 넘깁니다.
create or replace function public.promo_send(p_doc uuid, p_title text, p_body_html text, p_links jsonb, p_shop_ids uuid[], p_files jsonb default '[]'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  cid uuid;
  sid uuid;
  conv uuid;
  mid uuid;
  links jsonb := coalesce(p_links, '{}'::jsonb);
  files jsonb := coalesce(p_files, '[]'::jsonb);
  k text;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if char_length(coalesce(p_title, '')) not between 1 and 120 or char_length(coalesce(p_body_html, '')) > 60000
     or p_shop_ids is null or cardinality(p_shop_ids) not between 1 and 200 or jsonb_typeof(links) is distinct from 'object' then
    raise exception 'bad value' using errcode = '22023';
  end if;
  for k in select jsonb_object_keys(links) loop
    if k not in ('catalog_link', 'pdf_link') or (jsonb_typeof(links -> k) <> 'null' and not (jsonb_typeof(links -> k) = 'string' and (links ->> k) ~ '^https://' and char_length(links ->> k) <= 20000)) then
      raise exception 'bad link' using errcode = '22023';
    end if;
  end loop;
  if jsonb_array_length(files) > 0 and not public.chat_files_ok(files, 'promo/' || me::text || '/') then
    raise exception 'bad files' using errcode = '22023';
  end if;
  if p_doc is not null and not exists (select 1 from public.promo_docs d where d.id = p_doc and d.brand_id = me) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  insert into public.promo_campaigns (maker_id, promo_doc_id, title) values (me, p_doc, p_title) returning id into cid;
  for sid in select distinct x from unnest(p_shop_ids) x loop
    continue when not exists (select 1 from public.shops s where s.id = sid);
    insert into public.conversations (maker_id, shop_id) values (me, sid)
      on conflict (maker_id, shop_id) do update set maker_id = excluded.maker_id returning id into conv;
    insert into public.messages (conversation_id, sender_role, kind, body, payload, campaign_id)
      values (conv, 'maker', 'promo', '', jsonb_build_object('title', p_title, 'html', coalesce(p_body_html, ''), 'catalog_link', links -> 'catalog_link', 'pdf_link', links -> 'pdf_link'), cid)
      returning id into mid;
    insert into public.message_files (message_id, name, path, mime, size_bytes)
      select mid, f ->> 'name', f ->> 'path', coalesce(f ->> 'mime', ''), (f ->> 'size_bytes')::bigint from jsonb_array_elements(files) f;
    update public.conversations set last_message_at = clock_timestamp() where id = conv;
  end loop;
  return cid;
end $$;
revoke all on function public.promo_send(uuid, text, text, jsonb, uuid[], jsonb) from public, anon;
grant execute on function public.promo_send(uuid, text, text, jsonb, uuid[], jsonb) to authenticated;

-- 상태 계산에 쓰는 한 줄: 홍보 메시지마다 (안경원, 읽은 시각, 답한 시각).
-- 답함 = 그 홍보를 보낸 뒤 같은 방에서 안경원이 보낸 첫 메시지의 시각 [결정 필요: 홍보에 직접 답한 것만 셀지]
create or replace function public.promo_rows(p_campaign uuid default null, p_shop uuid default null, p_since timestamptz default null) returns table (
  campaign_id uuid, title text, sent_at timestamptz, shop_id uuid, read_at timestamptz, replied_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select pc.id, pc.title, pc.created_at, c.shop_id,
         (select min(r.read_at) from public.message_reads r where r.message_id = m.id),
         (select min(a.created_at) from public.messages a where a.conversation_id = m.conversation_id and a.sender_role = 'shop' and a.created_at > m.created_at)
    from public.promo_campaigns pc
    join public.messages m on m.campaign_id = pc.id and m.kind = 'promo'
    join public.conversations c on c.id = m.conversation_id
   where pc.maker_id = (select auth.uid())
     and (p_campaign is null or pc.id = p_campaign) and (p_shop is null or c.shop_id = p_shop)
     and (p_since is null or pc.created_at >= p_since);
$$;
revoke all on function public.promo_rows(uuid, uuid, timestamptz) from public, anon, authenticated;

-- 대시보드: 전체(곳 수는 중복 없이) + 홍보별. 읽음·답함 모두 "곳 수".
create or replace function public.promo_dashboard(p_since timestamptz default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'total', (select jsonb_build_object('shops', count(distinct shop_id), 'read', count(distinct shop_id) filter (where read_at is not null),
                                         'replied', count(distinct shop_id) filter (where replied_at is not null)) from public.promo_rows(null, null, p_since)),
    'campaigns', coalesce((select jsonb_agg(jsonb_build_object('id', pc.id, 'title', pc.title, 'sent_at', pc.created_at,
                                  'shops', coalesce(s.n, 0), 'read', coalesce(s.rd, 0), 'replied', coalesce(s.rp, 0)) order by pc.created_at desc)
                             from public.promo_campaigns pc
                             left join (select campaign_id, count(*) n, count(*) filter (where read_at is not null) rd, count(*) filter (where replied_at is not null) rp
                                          from public.promo_rows(null, null, p_since) group by campaign_id) s on s.campaign_id = pc.id
                            where pc.maker_id = auth.uid() and (p_since is null or pc.created_at >= p_since)), '[]'::jsonb));
end $$;
revoke all on function public.promo_dashboard(timestamptz) from public, anon;
grant execute on function public.promo_dashboard(timestamptz) to authenticated;

-- 한 홍보의 안경원별 상태. status = unread | read | replied
create or replace function public.promo_campaign_detail(p_campaign uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('shop_id', r.shop_id,
            'shop_name', coalesce((select s.name from public.shops s where s.id = r.shop_id), (select m.name from public.members m where m.user_id = r.shop_id and m.role = 'shop'), ''),
            'status', case when r.replied_at is not null then 'replied' when r.read_at is not null then 'read' else 'unread' end,
            'read_at', r.read_at, 'replied_at', r.replied_at) order by r.shop_id)
          from public.promo_rows(p_campaign, null, null) r), '[]'::jsonb);
end $$;
revoke all on function public.promo_campaign_detail(uuid) from public, anon;
grant execute on function public.promo_campaign_detail(uuid) to authenticated;

-- 한 안경원에 보낸 모든 홍보
create or replace function public.promo_shop_detail(p_shop uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('campaign_id', r.campaign_id, 'title', r.title, 'sent_at', r.sent_at,
            'status', case when r.replied_at is not null then 'replied' when r.read_at is not null then 'read' else 'unread' end,
            'read_at', r.read_at, 'replied_at', r.replied_at) order by r.sent_at desc)
          from public.promo_rows(null, p_shop, null) r), '[]'::jsonb);
end $$;
revoke all on function public.promo_shop_detail(uuid) from public, anon;
grant execute on function public.promo_shop_detail(uuid) to authenticated;

-- 5-1. 판매 기록 (성사 표시) -----------------------------------------------------
-- 브랜드가 문의 카드 한 장에 "성사(몇 장)" 또는 "불발"을 표시합니다. 표시는 언제든 지우고 다시 할 수 있습니다.
-- 판매 현황(sales_dashboard)은 이 표시만 세므로 브랜드가 표시한 만큼만 판매로 잡힙니다 (결제·배송 연동은 없음).
create table if not exists public.card_deals (
  message_id uuid primary key references public.messages (id) on delete cascade,
  maker_id uuid not null references auth.users (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  product_id text not null check (char_length(product_id) between 1 and 60),
  item text not null default '' check (char_length(item) <= 80),
  status text not null check (status in ('won', 'lost')),
  qty int check (qty between 1 and 100000),
  amount bigint check (amount between 0 and 10000000000),   -- 성사 금액 합계(원). 비워 둘 수 있음
  closed_at timestamptz not null default clock_timestamp(),
  check ((status = 'won') = (qty is not null)),
  check (status = 'won' or amount is null)
);
alter table public.card_deals add column if not exists amount bigint check (amount between 0 and 10000000000);
create index if not exists card_deals_maker on public.card_deals (maker_id, closed_at desc);
alter table public.card_deals enable row level security;
revoke all on public.card_deals from anon, authenticated;
grant select on public.card_deals to authenticated;
drop policy if exists "card_deals: read" on public.card_deals;
create policy "card_deals: read" on public.card_deals for select to authenticated using ((select auth.uid()) in (maker_id, shop_id));

-- 성사 표시. p_status = won(p_qty 필수) | lost. 내 방의 문의 카드에만 할 수 있고, 다시 부르면 고쳐 씁니다.
drop function if exists public.deal_set(uuid, text, int);
create or replace function public.deal_set(p_message uuid, p_status text, p_qty int default null, p_amount bigint default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  m record;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_status not in ('won', 'lost') or (p_status = 'won' and (p_qty is null or p_qty not between 1 and 100000)) or (p_amount is not null and (p_status <> 'won' or p_amount not between 0 and 10000000000)) then
    raise exception 'bad deal' using errcode = '22023';
  end if;
  select ms.payload, c.shop_id into m from public.messages ms join public.conversations c on c.id = ms.conversation_id
   where ms.id = p_message and ms.kind = 'inquiry_card' and c.maker_id = me;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.card_deals (message_id, maker_id, shop_id, product_id, item, status, qty, amount)
    values (p_message, me, m.shop_id, left(coalesce(m.payload ->> 'product_id', ''), 60), left(coalesce(m.payload ->> 'item', ''), 80), p_status, case when p_status = 'won' then p_qty end, p_amount)
    on conflict (message_id) do update set status = excluded.status, qty = excluded.qty, amount = excluded.amount, closed_at = clock_timestamp();
end $$;
revoke all on function public.deal_set(uuid, text, int, bigint) from public, anon;
grant execute on function public.deal_set(uuid, text, int, bigint) to authenticated;

create or replace function public.deal_clear(p_message uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.card_deals where message_id = p_message and maker_id = auth.uid();
end $$;
revoke all on function public.deal_clear(uuid) from public, anon;
grant execute on function public.deal_clear(uuid) to authenticated;

-- 판매 현황: 기간 안에 받은 문의 카드 기준. total = 카드 수·성사·불발·미정·성사 수량·성사한 안경원 수, products = 제품별.
create or replace function public.sales_dashboard(p_since timestamptz default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return (
    with cards as (
      select ms.id, c.shop_id, coalesce(ms.payload ->> 'product_id', '') pid, coalesce(ms.payload ->> 'item', '') item, ms.payload ->> 'type' typ,
             case when ms.payload ->> 'qty' ~ '^[0-9]{1,5}$' then (ms.payload ->> 'qty')::int else 0 end asked,
             d.status, d.qty, d.amount
        from public.messages ms join public.conversations c on c.id = ms.conversation_id
        left join public.card_deals d on d.message_id = ms.id
       where c.maker_id = auth.uid() and ms.kind = 'inquiry_card' and (p_since is null or ms.created_at >= p_since))
    select jsonb_build_object(
      'total', (select jsonb_build_object('cards', count(*), 'won', count(*) filter (where status = 'won'), 'lost', count(*) filter (where status = 'lost'),
                       'open', count(*) filter (where status is null), 'qty_won', coalesce(sum(qty) filter (where status = 'won'), 0), 'amount_won', coalesce(sum(amount) filter (where status = 'won'), 0), 'won_no_amount', count(*) filter (where status = 'won' and amount is null),
                       'shops_won', count(distinct shop_id) filter (where status = 'won'), 'by_type', jsonb_build_object('sample', jsonb_build_object('cards', count(*) filter (where typ = 'sample'), 'won', count(*) filter (where typ = 'sample' and status = 'won'), 'lost', count(*) filter (where typ = 'sample' and status = 'lost'), 'qty_asked', coalesce(sum(asked) filter (where typ = 'sample'), 0), 'qty_won', coalesce(sum(qty) filter (where typ = 'sample' and status = 'won'), 0), 'amount_won', coalesce(sum(amount) filter (where typ = 'sample' and status = 'won'), 0)), 'order', jsonb_build_object('cards', count(*) filter (where typ = 'order'), 'won', count(*) filter (where typ = 'order' and status = 'won'), 'lost', count(*) filter (where typ = 'order' and status = 'lost'), 'qty_asked', coalesce(sum(asked) filter (where typ = 'order'), 0), 'qty_won', coalesce(sum(qty) filter (where typ = 'order' and status = 'won'), 0), 'amount_won', coalesce(sum(amount) filter (where typ = 'order' and status = 'won'), 0)), 'terms', jsonb_build_object('cards', count(*) filter (where typ = 'terms'), 'won', count(*) filter (where typ = 'terms' and status = 'won'), 'lost', count(*) filter (where typ = 'terms' and status = 'lost'), 'qty_asked', coalesce(sum(asked) filter (where typ = 'terms'), 0), 'qty_won', coalesce(sum(qty) filter (where typ = 'terms' and status = 'won'), 0), 'amount_won', coalesce(sum(amount) filter (where typ = 'terms' and status = 'won'), 0)))) from cards),   -- by_type: 종류(샘플·본 주문·조건 확인)별. 수량은 샘플은 개, 본 주문은 장
      'products', coalesce((select jsonb_agg(x order by (x ->> 'qty_won')::int desc, (x ->> 'cards')::int desc) from (
          select jsonb_build_object('product_id', pid, 'item', max(item), 'cards', count(*), 'sample', count(*) filter (where typ = 'sample'),
                   'order', count(*) filter (where typ = 'order'), 'terms', count(*) filter (where typ = 'terms'), 'qty_asked', sum(asked),
                   'won', count(*) filter (where status = 'won'), 'lost', count(*) filter (where status = 'lost'),
                   'qty_won', coalesce(sum(qty) filter (where status = 'won'), 0), 'amount_won', coalesce(sum(amount) filter (where status = 'won'), 0), 'shops', count(distinct shop_id), 'by_type', jsonb_build_object('sample', jsonb_build_object('cards', count(*) filter (where typ = 'sample'), 'won', count(*) filter (where typ = 'sample' and status = 'won'), 'lost', count(*) filter (where typ = 'sample' and status = 'lost'), 'qty_asked', coalesce(sum(asked) filter (where typ = 'sample'), 0), 'qty_won', coalesce(sum(qty) filter (where typ = 'sample' and status = 'won'), 0), 'amount_won', coalesce(sum(amount) filter (where typ = 'sample' and status = 'won'), 0)), 'order', jsonb_build_object('cards', count(*) filter (where typ = 'order'), 'won', count(*) filter (where typ = 'order' and status = 'won'), 'lost', count(*) filter (where typ = 'order' and status = 'lost'), 'qty_asked', coalesce(sum(asked) filter (where typ = 'order'), 0), 'qty_won', coalesce(sum(qty) filter (where typ = 'order' and status = 'won'), 0), 'amount_won', coalesce(sum(amount) filter (where typ = 'order' and status = 'won'), 0)), 'terms', jsonb_build_object('cards', count(*) filter (where typ = 'terms'), 'won', count(*) filter (where typ = 'terms' and status = 'won'), 'lost', count(*) filter (where typ = 'terms' and status = 'lost'), 'qty_asked', coalesce(sum(asked) filter (where typ = 'terms'), 0), 'qty_won', coalesce(sum(qty) filter (where typ = 'terms' and status = 'won'), 0), 'amount_won', coalesce(sum(amount) filter (where typ = 'terms' and status = 'won'), 0)))) x
            from cards group by pid) t), '[]'::jsonb)));
end $$;
revoke all on function public.sales_dashboard(timestamptz) from public, anon;
grant execute on function public.sales_dashboard(timestamptz) to authenticated;

-- 6. 첨부 저장소 (비공개) ---------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit) values ('chat-files', 'chat-files', false, 10485760)
  on conflict (id) do update set public = false, file_size_limit = 10485760;

-- 읽기: 올린 사람, 또는 그 파일이 붙은 메시지의 방에 있는 사람
drop policy if exists "chat-files: read" on storage.objects;
create policy "chat-files: read" on storage.objects for select to authenticated using (
  bucket_id = 'chat-files' and (
    owner_id = (select auth.uid())::text
    or exists (select 1 from public.message_files f join public.messages m on m.id = f.message_id join public.conversations c on c.id = m.conversation_id
                where f.path = storage.objects.name and (select auth.uid()) in (c.maker_id, c.shop_id))));

-- 올리기: 내가 속한 방의 폴더, 또는 브랜드의 홍보 폴더 promo/<내 번호>/. 고치기·지우기는 없음
drop policy if exists "chat-files: upload" on storage.objects;
create policy "chat-files: upload" on storage.objects for insert to authenticated with check (
  bucket_id = 'chat-files' and (
    ((storage.foldername(name))[1] = 'promo' and (storage.foldername(name))[2] = (select auth.uid())::text and (select public.has_role('maker')))
    or exists (select 1 from public.conversations c where c.id::text = (storage.foldername(name))[1] and (select auth.uid()) in (c.maker_id, c.shop_id))));

-- 7. 옛 문의(inquiries)를 새 대화방으로 복사 -----------------------------------------
-- 관리자(SQL Editor)만 부릅니다. 문의 한 줄 → 그 (브랜드, 안경원) 방의 문의 카드 한 장. 새 칸(수량·날짜 등)은 비움, 원본은 그대로.
-- 읽음(seen_at)이 있으면 브랜드가 읽은 것으로 옮김. 다시 실행하면 이미 옮긴 것은 건너뛰고 0을 돌려줍니다.
create or replace function public.chat_migrate_inquiries() returns int
language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  insert into public.conversations (maker_id, shop_id, created_at)
    select i.maker_id, i.shop_id, min(i.created_at) from public.inquiries i group by i.maker_id, i.shop_id
    on conflict (maker_id, shop_id) do nothing;
  insert into public.messages (conversation_id, sender_role, kind, body, payload, legacy_inquiry_id, created_at)
    select c.id, 'shop', 'inquiry_card', i.message,
           jsonb_build_object('type', 'sample', 'product_id', i.item_key, 'item', i.item, 'color', i.color, 'contact', i.contact, 'contact_method', 'phone', 'legacy', true),
           i.id, i.created_at
      from public.inquiries i join public.conversations c on c.maker_id = i.maker_id and c.shop_id = i.shop_id
     where not exists (select 1 from public.messages m where m.legacy_inquiry_id = i.id);
  get diagnostics n = row_count;
  insert into public.message_reads (message_id, reader_id, read_at)
    select m.id, i.maker_id, i.seen_at from public.messages m join public.inquiries i on i.id = m.legacy_inquiry_id where i.seen_at is not null
    on conflict do nothing;
  update public.conversations c set last_message_at = greatest(c.last_message_at, coalesce((select max(m.created_at) from public.messages m where m.conversation_id = c.id), c.last_message_at));
  return n;
end $$;
revoke all on function public.chat_migrate_inquiries() from public, anon, authenticated;

-- 확인 (적용 뒤)
-- select relname, relrowsecurity from pg_class where oid in ('public.conversations'::regclass, 'public.messages'::regclass, 'public.message_reads'::regclass, 'public.message_files'::regclass, 'public.promo_campaigns'::regclass);
-- select proname from pg_proc where proname in ('chat_open', 'chat_send', 'chat_list', 'chat_messages', 'chat_mark_read', 'promo_send', 'promo_dashboard', 'promo_campaign_detail', 'promo_shop_detail');
-- select id, public, file_size_limit from storage.buckets where id = 'chat-files';
-- select column_name from information_schema.columns where table_schema = 'storage' and table_name = 'objects' and column_name = 'owner_id';  -- 있어야 함
