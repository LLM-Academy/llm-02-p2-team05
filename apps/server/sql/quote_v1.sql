-- 견적서·확정서: 브랜드가 문의 카드에 답하며 보내는 문서. 대화방에 kind='quote' 메시지로 올라갑니다.
-- 설계: docs/plan/20261217_quote_docs_design_v1.md
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 실행해 둘 것: chat_v1.sql
--
-- 규칙
-- - 견적서(doc=quote): 본 주문·가격 확인 카드에 답할 때. 단가 필수, 수량은 카드의 수량, 총액 = 수량 × 단가 (서버가 계산).
-- - 확정서(doc=confirm): 성사 표시(deal_set) 뒤에. 수량·금액은 성사 표시의 값 (금액을 안 적었으면 단가가 있을 때만 수량 × 단가). 샘플 문의도 보낼 수 있고 이때 금액은 비어도 됩니다.
-- - 제품·수량·날짜·배송지는 카드에서 서버가 채웁니다. 클라이언트가 보낸 값은 단가·납기·유효기간·조건·프로모션 문구뿐입니다.
-- - 보내는 쪽은 그 방의 브랜드뿐입니다. 안경원은 읽기만 합니다 (chat_messages로).

alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('text', 'inquiry_card', 'promo', 'attachment', 'quote', 'quote_reply'));

create or replace function public.quote_send(p_card uuid, p_doc text, p_unit_price bigint default null, p_lead_days int default null,
                                             p_valid_until date default null, p_terms text default '', p_promo text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c record;
  d record;
  qty int;
  total bigint;
  terms text := btrim(coalesce(p_terms, ''));
  promo text := btrim(coalesce(p_promo, ''));
  pay jsonb;
  mid uuid;
  label text;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_doc not in ('quote', 'confirm')
     or (p_unit_price is not null and p_unit_price not between 0 and 1000000000)
     or (p_lead_days is not null and p_lead_days not between 0 and 365)
     or (p_valid_until is not null and p_valid_until < (now() at time zone 'Asia/Seoul')::date)
     or char_length(terms) > 300 or char_length(promo) > 60 then
    raise exception 'bad quote' using errcode = '22023';
  end if;
  select ms.conversation_id, ms.payload into c from public.messages ms join public.conversations cv on cv.id = ms.conversation_id
   where ms.id = p_card and ms.kind = 'inquiry_card' and cv.maker_id = me;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_doc = 'quote' then
    if coalesce(c.payload ->> 'type', '') not in ('order', 'terms') or p_unit_price is null then
      raise exception 'bad quote' using errcode = '22023';
    end if;
    qty := case when c.payload ->> 'qty' ~ '^[0-9]{1,5}$' then (c.payload ->> 'qty')::int end;
    total := qty * p_unit_price;
    label := '견적서';
  else
    select dl.status, dl.qty, dl.amount into d from public.card_deals dl where dl.message_id = p_card;
    if not found or d.status <> 'won' then
      raise exception 'not won' using errcode = '22023';
    end if;
    qty := d.qty;
    total := coalesce(d.amount, qty * p_unit_price);
    label := '확정서';
  end if;
  if qty is null or qty < 1 then
    raise exception 'bad quote' using errcode = '22023';
  end if;
  pay := jsonb_build_object('doc', p_doc, 'card_id', p_card, 'type', c.payload ->> 'type', 'product_id', c.payload ->> 'product_id', 'item', c.payload ->> 'item',
           'color', c.payload ->> 'color', 'qty', qty, 'unit_price', p_unit_price, 'total', total,
           'want_date', c.payload ->> 'want_date', 'asap', coalesce((c.payload ->> 'asap')::boolean, false), 'delivery', c.payload ->> 'delivery',
           'ship_to', coalesce(nullif(c.payload ->> 'ship_to', ''), c.payload ->> 'area'), 'lead_days', p_lead_days, 'valid_until', p_valid_until,
           'terms', terms, 'promo', promo);
  insert into public.messages (conversation_id, sender_role, kind, body, payload)
    values (c.conversation_id, 'maker', 'quote',
            left('[' || label || '] ' || coalesce(c.payload ->> 'item', '') || ' ' || qty || case when c.payload ->> 'type' = 'sample' then '개' else '장' end
                 || case when total is not null then ' · ' || total || '원' else '' end, 240), pay)
    returning id into mid;
  update public.conversations set last_message_at = clock_timestamp() where id = c.conversation_id;
  return mid;
end $$;
revoke all on function public.quote_send(uuid, text, bigint, int, date, text, text) from public, anon;
grant execute on function public.quote_send(uuid, text, bigint, int, date, text, text) to authenticated;

-- 같은 제품에 보낸 지난 견적서의 단가·납기·조건 (다음 견적서 칸을 미리 채우는 데 씁니다). 없으면 null.
create or replace function public.quote_defaults(p_card uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  pid text;
begin
  if me is null or not (select public.has_role('maker')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select ms.payload ->> 'product_id' into pid from public.messages ms join public.conversations cv on cv.id = ms.conversation_id
   where ms.id = p_card and ms.kind = 'inquiry_card' and cv.maker_id = me;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return (select jsonb_build_object('unit_price', q.payload -> 'unit_price', 'lead_days', q.payload -> 'lead_days', 'terms', q.payload -> 'terms')
            from public.messages q join public.conversations cv on cv.id = q.conversation_id
           where q.kind = 'quote' and cv.maker_id = me and q.payload ->> 'doc' = 'quote' and q.payload ->> 'product_id' = pid and q.payload -> 'unit_price' is not null
           order by q.created_at desc limit 1);
end $$;
revoke all on function public.quote_defaults(uuid) from public, anon;
grant execute on function public.quote_defaults(uuid) to authenticated;

-- 문의 카드에 안경원 이름·담당자 이름을 서버가 채워 넣습니다 (회원 정보 기준, 클라이언트가 보낸 값은 덮어씀).
create or replace function public.messages_card_who() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m record;
begin
  if new.kind = 'inquiry_card' then
    select mb.name, mb.person into m from public.members mb join public.conversations c on c.shop_id = mb.user_id
     where c.id = new.conversation_id and mb.role = 'shop';
    new.payload := (coalesce(new.payload, '{}'::jsonb) - 'shop_name' - 'person')
                   || jsonb_build_object('shop_name', left(coalesce(m.name, ''), 60), 'person', left(coalesce(m.person, ''), 40));
  end if;
  return new;
end $$;
revoke all on function public.messages_card_who() from public, anon, authenticated;   -- 트리거로만 쓰는 함수라 호출 권한을 모두 뺍니다
drop trigger if exists messages_card_who on public.messages;
create trigger messages_card_who before insert on public.messages for each row execute function public.messages_card_who();

-- 견적서에 안경원이 답하기: accept(수락), revise(수정 요청, 내용 필수), decline(거절). 대화방에 kind='quote_reply' 글로 남고 브랜드에게 안 읽은 글로 보입니다.
-- 여러 번 답할 수 있고 화면은 가장 최근 답을 보여 줍니다. 유효기간이 지난 견적서는 수락할 수 없습니다.
create or replace function public.quote_reply(p_quote uuid, p_action text, p_note text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  q record;
  note text := btrim(coalesce(p_note, ''));
  mid uuid;
  label text;
begin
  if me is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_action not in ('accept', 'revise', 'decline') or char_length(note) > 300 or (p_action = 'revise' and note = '') then
    raise exception 'bad reply' using errcode = '22023';
  end if;
  select ms.conversation_id, ms.payload into q from public.messages ms join public.conversations cv on cv.id = ms.conversation_id
   where ms.id = p_quote and ms.kind = 'quote' and ms.payload ->> 'doc' = 'quote' and cv.shop_id = me;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_action = 'accept' and q.payload ->> 'valid_until' is not null and (q.payload ->> 'valid_until')::date < (now() at time zone 'Asia/Seoul')::date then
    raise exception 'expired' using errcode = '22023';
  end if;
  label := case p_action when 'accept' then '견적서 수락' when 'revise' then '견적서 수정 요청' else '견적서 거절' end;
  insert into public.messages (conversation_id, sender_role, kind, body, payload)
    values (q.conversation_id, 'shop', 'quote_reply', left('[' || label || '] ' || coalesce(q.payload ->> 'item', ''), 240),
            jsonb_build_object('quote_id', p_quote, 'action', p_action, 'note', note, 'item', q.payload ->> 'item', 'total', q.payload -> 'total'))
    returning id into mid;
  update public.conversations set last_message_at = clock_timestamp() where id = q.conversation_id;
  return mid;
end $$;
revoke all on function public.quote_reply(uuid, text, text) from public, anon;
grant execute on function public.quote_reply(uuid, text, text) to authenticated;
