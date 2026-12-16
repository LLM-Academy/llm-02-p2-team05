-- quote_v1.sql 확인. 지어낸 사용자·값만 쓰고 끝에 rollback하므로 아무것도 남지 않습니다. 어긋나면 'FAIL: ...' 오류로 멈추고, 통과하면 'ok'.
-- 적재 순서는 local_stub_v1.sql 맨 위 + chat_v1.sql 뒤에 quote_v1.sql. 사용자: 브랜드 M1·M2, 안경원 S1·S2.
begin;

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000011'), ('00000000-0000-4000-8000-000000000012') on conflict do nothing;
insert into public.members (user_id, role, name, area) values
  ('00000000-0000-4000-8000-000000000001', 'maker', '예시 브랜드 M1', ''), ('00000000-0000-4000-8000-000000000002', 'maker', '예시 브랜드 M2', ''),
  ('00000000-0000-4000-8000-000000000011', 'shop', '예시 안경원 S1', '대구 수성구'), ('00000000-0000-4000-8000-000000000012', 'shop', '예시 안경원 S2', '대구 북구') on conflict do nothing;
insert into public.shops (id, name, area) values
  ('00000000-0000-4000-8000-000000000011', '예시 안경원 S1', '대구 수성구'), ('00000000-0000-4000-8000-000000000012', '예시 안경원 S2', '대구 북구');
insert into public.proposals (maker_id, shop_id, brand, item_key, item, message) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000011', '예시 브랜드 M1', 'G01', '서버 기록 G01', '안내');
create table public.q_t (k text primary key, v text);
grant all on public.q_t to authenticated;

-- 안경원 S1이 카드 3장: 본 주문 50장, 가격 확인 10장, 샘플 2개
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);
do $$
declare
  cid uuid := public.chat_open('00000000-0000-4000-8000-000000000001');
  base jsonb := '{"type":"order","product_id":"G01","color":"검정","qty":50,"want_date":"2099-01-01","asap":false,"area":"대구 수성구","delivery":"courier","contact_method":"phone","contact":"010-0000-0000"}';
begin
  insert into public.q_t values ('conv', cid::text),
    ('order', public.chat_send(cid, 'inquiry_card', '[본 주문]', base)::text),
    ('terms', public.chat_send(cid, 'inquiry_card', '[가격]', base || '{"type":"terms","qty":10}')::text),
    ('sample', public.chat_send(cid, 'inquiry_card', '[샘플]', base || '{"type":"sample","qty":2,"ship_to":"대구 수성구 예시로 1","purpose":"display"}')::text);
  begin perform public.chat_send(cid, 'quote', 'x'); raise exception 'FAIL: 안경원이 quote 글을 보냄'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send((select v::uuid from public.q_t where k = 'order'), 'quote', 10000); raise exception 'FAIL: 안경원이 견적서를 보냄'; exception when sqlstate '42501' then null; end;
  begin perform public.quote_defaults((select v::uuid from public.q_t where k = 'order')); raise exception 'FAIL: 안경원이 기본값을 봄'; exception when sqlstate '42501' then null; end;
  begin insert into public.messages (conversation_id, sender_role, kind) values (cid, 'maker', 'quote'); raise exception 'FAIL: 표에 직접 씀'; exception when insufficient_privilege then null; end;
end $$;

-- 남의 브랜드 M2는 못 보냄
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000002"}', true);
do $$ begin
  begin perform public.quote_send((select v::uuid from public.q_t where k = 'order'), 'quote', 10000); raise exception 'FAIL: 남의 브랜드가 견적서를 보냄'; exception when sqlstate '42501' then null; end;
end $$;

-- 브랜드 M1
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001"}', true);
do $$
declare
  o uuid := (select v::uuid from public.q_t where k = 'order');
  t uuid := (select v::uuid from public.q_t where k = 'terms');
  s uuid := (select v::uuid from public.q_t where k = 'sample');
  cid uuid := (select v::uuid from public.q_t where k = 'conv');
  q uuid;
  p jsonb;
begin
  if public.quote_defaults(o) is not null then raise exception 'FAIL: 첫 견적서인데 기본값이 있음'; end if;
  begin perform public.quote_send(o, 'quote'); raise exception 'FAIL: 단가 없이 견적서'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send(o, 'quote', -1); raise exception 'FAIL: 음수 단가'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send(o, 'quote', 10000, 366); raise exception 'FAIL: 납기 366일'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send(o, 'quote', 10000, 14, current_date - 3); raise exception 'FAIL: 지난 유효기간'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send(o, 'quote', 10000, 14, null, repeat('가', 301)); raise exception 'FAIL: 301자 조건'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send(o, 'quote', 10000, 14, null, '', repeat('가', 61)); raise exception 'FAIL: 61자 프로모션'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send(s, 'quote', 10000); raise exception 'FAIL: 샘플에 견적서'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send(o, 'bill', 10000); raise exception 'FAIL: 모르는 문서 종류'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send(o, 'confirm', 10000); raise exception 'FAIL: 성사 전 확정서'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_send(gen_random_uuid(), 'quote', 10000); raise exception 'FAIL: 없는 카드'; exception when sqlstate '42501' then null; end;

  q := public.quote_send(o, 'quote', 10000, 14, current_date + 30, '선입금 30%', '12월 한정 5% 할인');
  insert into public.q_t values ('quote', q::text);
  p := (select x -> 'payload' from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = q);
  if p ->> 'doc' <> 'quote' or (p ->> 'qty')::int <> 50 or (p ->> 'total')::bigint <> 500000 or (p ->> 'unit_price')::bigint <> 10000 or p ->> 'item' <> '서버 기록 G01'
     or p ->> 'ship_to' <> '대구 수성구' or p ->> 'promo' <> '12월 한정 5% 할인' or (p ->> 'lead_days')::int <> 14 or p ->> 'card_id' <> o::text then
    raise exception 'FAIL: 견적서 내용 %', p;
  end if;
  if (select x ->> 'kind' from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = q) <> 'quote' then raise exception 'FAIL: 종류가 quote가 아님'; end if;
  -- 같은 제품 다른 카드의 기본값
  if (public.quote_defaults(t) ->> 'unit_price')::bigint <> 10000 or public.quote_defaults(t) ->> 'terms' <> '선입금 30%' then raise exception 'FAIL: 기본값 %', public.quote_defaults(t); end if;
  -- 가격 확인 카드에도 견적서 (수량 10 × 9000)
  q := public.quote_send(t, 'quote', 9000);
  if (select (x -> 'payload' ->> 'total')::bigint from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = q) <> 90000 then raise exception 'FAIL: 가격 확인 견적서 총액'; end if;

  -- 확정서: 성사 표시 뒤
  perform public.deal_set(o, 'won', 60, 540000);
  q := public.quote_send(o, 'confirm', 10000, 14);
  insert into public.q_t values ('confirm', q::text);
  p := (select x -> 'payload' from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = q);
  if p ->> 'doc' <> 'confirm' or (p ->> 'qty')::int <> 60 or (p ->> 'total')::bigint <> 540000 then raise exception 'FAIL: 확정서 내용 %', p; end if;
  perform public.deal_set(t, 'won', 40);   -- 금액을 안 적은 성사: 단가가 있으면 수량 × 단가
  q := public.quote_send(t, 'confirm', 9000);
  if (select (x -> 'payload' ->> 'total')::bigint from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = q) <> 360000 then raise exception 'FAIL: 금액 없는 성사의 확정서 총액'; end if;
  perform public.deal_set(s, 'won', 2);   -- 샘플 확인서: 금액 없음
  q := public.quote_send(s, 'confirm');
  p := (select x -> 'payload' from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = q);
  if (p ->> 'qty')::int <> 2 or p -> 'total' <> 'null'::jsonb or p ->> 'type' <> 'sample' then raise exception 'FAIL: 샘플 확인서 %', p; end if;
  perform public.deal_set(t, 'lost');
  begin perform public.quote_send(t, 'confirm', 9000); raise exception 'FAIL: 불발 카드에 확정서'; exception when sqlstate '22023' then null; end;
end $$;

-- 문의 카드에 안경원 이름·담당자가 서버에서 채워짐 (클라이언트가 보낸 값은 덮어씀)
do $$
declare cid uuid := (select v::uuid from public.q_t where k = 'conv'); p jsonb;
begin
  p := (select x -> 'payload' from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = (select v::uuid from public.q_t where k = 'order'));
  if p ->> 'shop_name' <> '예시 안경원 S1' or p ->> 'person' is null then raise exception 'FAIL: 카드에 안경원 이름 없음 %', p; end if;
end $$;

-- 견적서에 안경원이 답하기
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012"}', true);
do $$ begin
  begin perform public.quote_reply((select v::uuid from public.q_t where k = 'quote'), 'accept'); raise exception 'FAIL: 남의 안경원이 답함'; exception when sqlstate '42501' then null; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001"}', true);
do $$ begin
  begin perform public.quote_reply((select v::uuid from public.q_t where k = 'quote'), 'accept'); raise exception 'FAIL: 브랜드가 견적서에 답함'; exception when sqlstate '42501' then null; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);
do $$
declare
  cid uuid := (select v::uuid from public.q_t where k = 'conv');
  qid uuid := (select (x ->> 'id')::uuid from jsonb_array_elements(public.chat_messages(cid)) x where x -> 'payload' ->> 'doc' = 'quote' and x -> 'payload' ->> 'card_id' = (select v from public.q_t where k = 'order'));
  cfm uuid := (select (x ->> 'id')::uuid from jsonb_array_elements(public.chat_messages(cid)) x where x -> 'payload' ->> 'doc' = 'confirm' limit 1);
  r uuid; p jsonb;
begin
  begin perform public.quote_reply(qid, 'bill'); raise exception 'FAIL: 모르는 답'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_reply(qid, 'revise'); raise exception 'FAIL: 내용 없는 수정 요청'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_reply(qid, 'revise', repeat('가', 301)); raise exception 'FAIL: 301자 수정 요청'; exception when sqlstate '22023' then null; end;
  begin perform public.quote_reply(cfm, 'accept'); raise exception 'FAIL: 확정서에 수락'; exception when sqlstate '42501' then null; end;
  begin perform public.chat_send(cid, 'quote_reply', 'x'); raise exception 'FAIL: chat_send로 답 글'; exception when sqlstate '22023' then null; end;
  r := public.quote_reply(qid, 'revise', '단가를 11,000원으로 부탁드립니다');
  r := public.quote_reply(qid, 'accept');
  p := (select x -> 'payload' from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = r);
  if p ->> 'action' <> 'accept' or p ->> 'quote_id' <> qid::text or (p ->> 'total')::bigint <> 500000 then raise exception 'FAIL: 답 내용 %', p; end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001"}', true);
do $$
declare cid uuid := (select v::uuid from public.q_t where k = 'conv');
begin
  if (select count(*) from jsonb_array_elements(public.chat_messages(cid)) x where x ->> 'kind' = 'quote_reply') <> 2 then raise exception 'FAIL: 브랜드가 본 답 수'; end if;
  if (select unread from jsonb_to_recordset(public.chat_list()) as t(conversation_id uuid, unread int) where conversation_id = cid) < 2 then raise exception 'FAIL: 브랜드 안 읽음에 답이 안 잡힘'; end if;
end $$;

-- 안경원 S1은 문서를 읽고 읽음 처리, S2는 못 봄
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);
do $$
declare cid uuid := (select v::uuid from public.q_t where k = 'conv');
begin
  if (select count(*) from jsonb_array_elements(public.chat_messages(cid)) x where x ->> 'kind' = 'quote') <> 5 then raise exception 'FAIL: 안경원이 본 문서 수'; end if;
  if public.chat_mark_read((select array_agg((x ->> 'id')::uuid) from jsonb_array_elements(public.chat_messages(cid)) x where x ->> 'kind' = 'quote')) <> 5 then raise exception 'FAIL: 문서 읽음 처리'; end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012"}', true);
do $$
declare cid uuid := (select v::uuid from public.q_t where k = 'conv');
begin
  begin perform public.chat_messages(cid); raise exception 'FAIL: 다른 안경원이 문서를 봄'; exception when sqlstate '42501' then null; end;
end $$;
reset role;

select 'ok' as result;
rollback;
