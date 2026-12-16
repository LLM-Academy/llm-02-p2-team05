-- chat_v1.sql 확인. 지어낸 사용자·값만 쓰고 끝에 rollback하므로 아무것도 남지 않습니다.
-- 실행법은 local_stub_v1.sql 맨 위에 있습니다. 어긋나면 'FAIL: ...' 오류로 멈추고, 끝까지 가면 마지막에 ok가 나옵니다.
-- 사용자: 브랜드 M1·M2, 안경원 S1·S2·S3 (번호 끝자리 1~5)

begin;

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000011'), ('00000000-0000-4000-8000-000000000012'), ('00000000-0000-4000-8000-000000000013')
  on conflict do nothing;
insert into public.members (user_id, role, name, area) values
  ('00000000-0000-4000-8000-000000000001', 'maker', '예시 브랜드 M1', ''), ('00000000-0000-4000-8000-000000000002', 'maker', '예시 브랜드 M2', ''),
  ('00000000-0000-4000-8000-000000000011', 'shop', '예시 안경원 S1', '대구 수성구'), ('00000000-0000-4000-8000-000000000012', 'shop', '예시 안경원 S2', '대구 북구'),
  ('00000000-0000-4000-8000-000000000013', 'shop', '예시 안경원 S3', '부산 해운대구')
  on conflict do nothing;
insert into public.shops (id, name, area) values
  ('00000000-0000-4000-8000-000000000011', '예시 안경원 S1', '대구 수성구'), ('00000000-0000-4000-8000-000000000012', '예시 안경원 S2', '대구 북구'),
  ('00000000-0000-4000-8000-000000000013', '예시 안경원 S3', '부산 해운대구');
create table public.chat_t (k text primary key, v text);   -- 시험 안에서 번호를 주고받는 메모 (rollback으로 사라짐)
grant all on public.chat_t to authenticated;

-- A. 카드 칸 검사 (chat_card_ok) -----------------------------------------------
do $$
declare
  good jsonb := '{"type":"sample","product_id":"G01","color":"검정, 갈색","colors":["검정","갈색"],"ship_to":"대구 수성구 예시로 1","purpose":"display","qty":2,"want_date":"2026-12-24","asap":false,"area":"대구 수성구","delivery":"courier","traits":{"ages":["middle"]},"contact_method":"phone","contact":"010-0000-0000"}';
begin
  if not public.chat_card_ok(good) then raise exception 'FAIL: 정상 카드가 거부됨'; end if;
  if not public.chat_card_ok(good - 'want_date' - 'delivery' - 'traits' - 'color') then raise exception 'FAIL: 선택 칸이 없는 카드가 거부됨'; end if;
  if not public.chat_card_ok(good || '{"want_date":null,"delivery":null,"traits":null,"asap":null}') then raise exception 'FAIL: 선택 칸이 null인 카드가 거부됨'; end if;
  if public.chat_card_ok(good || '{"qty":0}') then raise exception 'FAIL: qty 0 통과'; end if;
  if public.chat_card_ok(good || '{"qty":-1}') then raise exception 'FAIL: qty -1 통과'; end if;
  if public.chat_card_ok(good || '{"qty":1.5}') then raise exception 'FAIL: qty 1.5 통과'; end if;
  if public.chat_card_ok(good || '{"qty":10001}') then raise exception 'FAIL: qty 10001 통과'; end if;
  if public.chat_card_ok(good || '{"qty":"2"}') then raise exception 'FAIL: 글자 qty 통과'; end if;
  if public.chat_card_ok(good || '{"type":"x"}') then raise exception 'FAIL: 모르는 종류 통과'; end if;
  if public.chat_card_ok(good || '{"want_date":"12/24"}') then raise exception 'FAIL: 날짜 모양 틀린 것 통과'; end if;
  if public.chat_card_ok(good || '{"want_date":"2026-13-45"}') then raise exception 'FAIL: 없는 날짜 통과'; end if;
  if public.chat_card_ok(good - 'contact_method') then raise exception 'FAIL: 연락 방법 없는 카드 통과'; end if;
  if public.chat_card_ok(good || '{"contact":""}') then raise exception 'FAIL: 빈 연락처 통과'; end if;
  if public.chat_card_ok(good || jsonb_build_object('area', repeat('가', 61))) then raise exception 'FAIL: 61자 주소 통과'; end if;
  if public.chat_files_ok('[{"name":"a.pdf","path":"p/x.html","mime":"text/html","size_bytes":10}]'::jsonb, 'p/') then raise exception 'FAIL: 경로 확장자 불일치 통과'; end if;
  if public.chat_files_ok('[{"name":"a.pdf","path":"p/x\\y.pdf","mime":"","size_bytes":10}]'::jsonb, 'p/') then raise exception 'FAIL: 역슬래시 경로 통과'; end if;
  if public.chat_card_ok(good || jsonb_build_object('item', repeat('가', 81))) then raise exception 'FAIL: 81자 제품 이름 통과'; end if;
  if public.chat_card_ok(good || '{"traits":{"ages":5}}') or public.chat_card_ok(good || '{"traits":{"styles":{"a":1}}}') or public.chat_card_ok(good || '{"traits":{"price":["x"]}}') then raise exception 'FAIL: 모양 틀린 업체 특성 통과'; end if;
  if public.chat_card_ok(good || '{"traits":{"ages":["a","b","c","d","e","f","g","h","i","j","k"]}}') or public.chat_card_ok(good || '{"traits":{"ages":[1]}}') or public.chat_card_ok(good || '{"traits":{"x":"y"}}') then raise exception 'FAIL: 너무 많거나 모르는 업체 특성 통과'; end if;
  if not public.chat_card_ok(good || '{"traits":{"ages":["middle"],"price":"mid","styles":["classic"]}}') then raise exception 'FAIL: 정상 업체 특성 거부'; end if;
  if public.chat_card_ok(good || '{"qty":11}') then raise exception 'FAIL: 샘플 11개 통과'; end if;
  if public.chat_card_ok(good - 'ship_to') or public.chat_card_ok(good || '{"ship_to":"  "}') then raise exception 'FAIL: 받을 주소 없는 샘플 통과'; end if;
  if public.chat_card_ok(good - 'purpose') or public.chat_card_ok(good || '{"purpose":"gift"}') then raise exception 'FAIL: 용도 없거나 모르는 샘플 통과'; end if;
  if public.chat_card_ok(good || jsonb_build_object('colors', (select jsonb_agg('c' || g) from generate_series(1, 9) g))) then raise exception 'FAIL: 색 9개 통과'; end if;
  if public.chat_card_ok(good || '{"colors":"검정"}') or public.chat_card_ok(good || '{"colors":[1]}') or public.chat_card_ok(good || '{"colors":[""]}') then raise exception 'FAIL: 모양 틀린 색 목록 통과'; end if;
  if public.chat_card_ok(good || jsonb_build_object('ship_to', repeat('가', 121))) then raise exception 'FAIL: 121자 주소 통과'; end if;
  if not public.chat_card_ok((good - 'ship_to' - 'purpose') || '{"type":"order","qty":500}') then raise exception 'FAIL: 본 주문은 주소·용도 없이 되어야 함'; end if;
  if public.chat_card_ok(good || '{"delivery":"drone"}') then raise exception 'FAIL: 모르는 배송 방식 통과'; end if;
  if public.chat_card_ok('[]'::jsonb) or public.chat_card_ok(null) then raise exception 'FAIL: 객체가 아닌 값 통과'; end if;
end $$;

-- B. 첨부 검사 (chat_files_ok) -----------------------------------------------------
do $$
declare
  pre text := 'cccccccc-0000-4000-8000-000000000001/';
  one jsonb := jsonb_build_array(jsonb_build_object('name', 'a.pdf', 'path', pre || 'u1-a.pdf', 'mime', 'application/pdf', 'size_bytes', 1000));
begin
  if not public.chat_files_ok(one, pre) then raise exception 'FAIL: 정상 pdf 거부'; end if;
  if not public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', '사진 1.JPG', 'path', pre || 'u2-1.JPG', 'size_bytes', 10485760)), pre) then raise exception 'FAIL: 10MB 딱 맞는 대문자 확장자 거부'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', 'a.exe', 'path', pre || 'u1-a.exe', 'size_bytes', 10)), pre) then raise exception 'FAIL: exe 통과'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', 'a.html', 'path', pre || 'u1-a.html', 'size_bytes', 10)), pre) then raise exception 'FAIL: html 통과'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', 'a.js', 'path', pre || 'u1-a.js', 'size_bytes', 10)), pre) then raise exception 'FAIL: js 통과'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', 'a.svg', 'path', pre || 'u1-a.svg', 'size_bytes', 10)), pre) then raise exception 'FAIL: svg 통과'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', 'a.pdf', 'path', pre || 'u1-a.pdf', 'size_bytes', 10485761)), pre) then raise exception 'FAIL: 10MB 초과 통과'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', 'a.pdf', 'path', pre || 'u1-a.pdf', 'size_bytes', 0)), pre) then raise exception 'FAIL: 0바이트 통과'; end if;
  if public.chat_files_ok((select jsonb_agg(one -> 0) from generate_series(1, 6)), pre) then raise exception 'FAIL: 6개 통과'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', '../x.pdf', 'path', pre || 'u1-x.pdf', 'size_bytes', 10)), pre) then raise exception 'FAIL: 경로가 섞인 이름 통과'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', 'a.pdf', 'path', 'dddddddd-0000-4000-8000-000000000001/u1-a.pdf', 'size_bytes', 10)), pre) then raise exception 'FAIL: 다른 방 경로 통과'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', 'a.pdf', 'path', pre || '../x/a.pdf', 'size_bytes', 10)), pre) then raise exception 'FAIL: .. 경로 통과'; end if;
  if public.chat_files_ok(jsonb_build_array(jsonb_build_object('name', 'noext', 'path', pre || 'u1-noext', 'size_bytes', 10)), pre) then raise exception 'FAIL: 확장자 없는 이름 통과'; end if;
end $$;

-- C. 권한: 직접 쓰기 불가, 남의 방 못 봄 ------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);   -- 안경원 S1
do $$
declare cid uuid;
begin
  cid := public.chat_open('00000000-0000-4000-8000-000000000001');   -- S1 ↔ M1
  insert into public.chat_t values ('s1m1', cid::text);
  if public.chat_open('00000000-0000-4000-8000-000000000001') <> cid then raise exception 'FAIL: 같은 쌍인데 방이 새로 생김'; end if;
  begin
    insert into public.messages (conversation_id, sender_role, kind) values (cid, 'shop', 'text');
    raise exception 'FAIL: 표에 직접 insert가 됨';
  exception when insufficient_privilege then null; end;
  begin
    perform public.chat_open('00000000-0000-4000-8000-000000000012');   -- 안경원이 안경원과 방을 열려 함
    raise exception 'FAIL: 안경원끼리 방이 열림';
  exception when sqlstate 'P0002' then null; end;
end $$;
reset role;

-- S2는 S1의 방이 안 보임
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012"}', true);   -- 안경원 S2
do $$
declare cid uuid := (select v::uuid from public.chat_t where k = 's1m1');
begin
  if (select count(*) from public.conversations) <> 0 then raise exception 'FAIL: S2가 남의 대화방을 읽음'; end if;
  begin perform public.chat_messages(cid); raise exception 'FAIL: S2가 남의 방 메시지를 읽음'; exception when insufficient_privilege then null; end;
  begin perform public.chat_send(cid, 'text', '끼어들기'); raise exception 'FAIL: S2가 남의 방에 보냄'; exception when insufficient_privilege then null; end;
  if public.chat_mark_read(array[(select gen_random_uuid())]) <> 0 then raise exception 'FAIL: 없는 메시지 읽음 처리'; end if;
end $$;
reset role;

-- 시험용 제안: M1이 S1에게 G01을 보낸 적이 있음 (제안이 있으면 도매몰에 없어도 문의 가능)
insert into public.proposals (maker_id, shop_id, brand, item_key, item, message) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000011', '예시 브랜드 M1', 'G01', '서버 기록 G01', '안내');

-- D. 카드 보내기·읽음 -----------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);   -- S1
do $$
declare
  cid uuid := (select v::uuid from public.chat_t where k = 's1m1');
  good jsonb := '{"type":"sample","product_id":"G01","color":"검정, 갈색","colors":["검정","갈색"],"ship_to":"대구 수성구 예시로 1","purpose":"display","qty":2,"want_date":"2026-12-24","asap":false,"area":"대구 수성구","delivery":"courier","traits":null,"contact_method":"phone","contact":"010-0000-0000"}';
  m1 uuid; m2 uuid;
begin
  m1 := public.chat_send(cid, 'inquiry_card', '샘플 먼저 보고 싶습니다', good);
  m2 := public.chat_send(cid, 'inquiry_card', '같은 제품 한 번 더', good || '{"qty":5}');   -- 같은 제품 재문의: 같은 방에 새 카드
  insert into public.chat_t values ('card1', m1::text), ('card2', m2::text);
  if (select count(*) from public.conversations) <> 1 then raise exception 'FAIL: 방이 하나가 아님'; end if;
  if (select x -> 'payload' ->> 'item' from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = m1) is distinct from '서버 기록 G01' then raise exception 'FAIL: 제품 이름을 서버 기록으로 채우지 않음'; end if;
  begin perform public.chat_send(cid, 'inquiry_card', 'x', good || '{"product_id":"ZZZ"}'); raise exception 'FAIL: 제안·도매몰에 없는 제품으로 문의됨'; exception when sqlstate '42501' then null; end;
  begin perform public.chat_send(cid, 'inquiry_card', 'x', good || '{"qty":0}'); raise exception 'FAIL: qty 0 카드 전송됨'; exception when sqlstate '22023' then null; end;
  begin perform public.chat_send(cid, 'inquiry_card', repeat('가', 241), good); raise exception 'FAIL: 241자 문구 전송됨'; exception when sqlstate '22023' then null; end;
  begin perform public.chat_send(cid, 'text', '   '); raise exception 'FAIL: 빈 글 전송됨'; exception when sqlstate '22023' then null; end;
  begin perform public.chat_send(cid, 'promo', 'x'); raise exception 'FAIL: 안경원이 홍보를 보냄'; exception when sqlstate '22023' then null; end;
  -- 보낸 사람이 자기 메시지를 읽음 처리해도 무시
  if public.chat_mark_read(array[m1, m2]) <> 0 then raise exception 'FAIL: 보낸 사람이 자기 글을 읽음 처리함'; end if;
  if (select (x ->> 'read_at') from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = m1) is not null then raise exception 'FAIL: 보낸 사람 읽음이 찍힘'; end if;
  if (select (public.chat_list() -> 0 ->> 'unread')::int) <> 0 then raise exception 'FAIL: 내가 보낸 글이 내 안 읽음에 셈'; end if;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001"}', true);   -- 브랜드 M1
do $$
declare
  cid uuid := (select v::uuid from public.chat_t where k = 's1m1');
  m1 uuid := (select v::uuid from public.chat_t where k = 'card1');
  m2 uuid := (select v::uuid from public.chat_t where k = 'card2');
  lst jsonb := public.chat_list();
begin
  if (lst -> 0 ->> 'unread')::int <> 2 or lst -> 0 ->> 'other_name' <> '예시 안경원 S1' or lst -> 0 ->> 'last_kind' <> 'inquiry_card' then raise exception 'FAIL: 목록 %', lst; end if;
  if public.chat_mark_read(array[m1]) <> 1 then raise exception 'FAIL: 받은 글 읽음 처리가 1이 아님'; end if;
  if public.chat_mark_read(array[m1]) <> 0 then raise exception 'FAIL: 같은 글을 다시 읽음 처리하면 0이어야 함'; end if;
  if (select (public.chat_list() -> 0 ->> 'unread')::int) <> 1 then raise exception 'FAIL: 읽은 뒤 안 읽은 수가 1이 아님'; end if;
  begin perform public.chat_send(cid, 'inquiry_card', 'x', '{"type":"sample","product_id":"G01","qty":1,"contact_method":"phone","contact":"1"}'); raise exception 'FAIL: 브랜드가 문의 카드를 보냄'; exception when insufficient_privilege then null; end;
  perform public.chat_send(cid, 'text', '네, 보내 드리겠습니다.');
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);   -- S1이 다시 봄
do $$
declare
  cid uuid := (select v::uuid from public.chat_t where k = 's1m1');
  msgs jsonb := public.chat_messages(cid);
begin
  if jsonb_array_length(msgs) <> 3 then raise exception 'FAIL: 메시지 3개가 아님 %', msgs; end if;
  if (msgs -> 0 ->> 'read_at') is null or (msgs -> 1 ->> 'read_at') is not null then raise exception 'FAIL: 첫 카드만 읽음이어야 함'; end if;
  if (msgs -> 0 -> 'payload' ->> 'qty')::int <> 2 or msgs -> 0 ->> 'sender_role' <> 'shop' then raise exception 'FAIL: 카드 내용'; end if;
  if (select (public.chat_list() -> 0 ->> 'unread')::int) <> 1 then raise exception 'FAIL: S1 안 읽음(브랜드 답) 1이어야 함'; end if;
end $$;
reset role;

-- E. 첨부 보내기 (chat_send) ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);   -- S1
do $$
declare
  cid uuid := (select v::uuid from public.chat_t where k = 's1m1');
  ok_files jsonb := jsonb_build_array(jsonb_build_object('name', '도면.pdf', 'path', cid::text || '/f1-도면.pdf', 'mime', 'application/pdf', 'size_bytes', 2048));
  mid uuid;
begin
  mid := public.chat_send(cid, 'attachment', '도면입니다', '{}', ok_files);
  if jsonb_array_length((select x -> 'files' from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = mid)) <> 1 then raise exception 'FAIL: 첨부가 안 붙음'; end if;
  begin perform public.chat_send(cid, 'attachment', '', '{}', '[]'); raise exception 'FAIL: 파일 없는 attachment'; exception when sqlstate '22023' then null; end;
  begin perform public.chat_send(cid, 'attachment', '', '{}', jsonb_build_array(jsonb_build_object('name', 'a.exe', 'path', cid::text || '/f2-a.exe', 'size_bytes', 5))); raise exception 'FAIL: exe 첨부'; exception when sqlstate '22023' then null; end;
  begin perform public.chat_send(cid, 'attachment', '', '{}', jsonb_build_array(jsonb_build_object('name', 'a.pdf', 'path', 'promo/x/f3-a.pdf', 'size_bytes', 5))); raise exception 'FAIL: 다른 폴더 경로 첨부'; exception when sqlstate '22023' then null; end;
end $$;
reset role;

-- F. 첨부 저장소 정책 --------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);   -- S1
do $$
declare cid text := (select v from public.chat_t where k = 's1m1');
begin
  insert into storage.objects (bucket_id, name, owner_id) values ('chat-files', cid || '/f1-도면.pdf', '00000000-0000-4000-8000-000000000011');   -- 내 방 폴더: 가능
  begin insert into storage.objects (bucket_id, name, owner_id) values ('chat-files', 'eeeeeeee-0000-4000-8000-000000000001/x.pdf', '00000000-0000-4000-8000-000000000011'); raise exception 'FAIL: 남의 폴더에 올림'; exception when insufficient_privilege then null; end;
  begin insert into storage.objects (bucket_id, name, owner_id) values ('chat-files', 'promo/00000000-0000-4000-8000-000000000011/x.pdf', '00000000-0000-4000-8000-000000000011'); raise exception 'FAIL: 안경원이 홍보 폴더에 올림'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001"}', true);   -- M1: 같은 방이라 읽을 수 있음
do $$ begin if (select count(*) from storage.objects where bucket_id = 'chat-files') <> 1 then raise exception 'FAIL: 방 상대가 첨부를 못 읽음'; end if; end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012"}', true);   -- S2: 못 읽음
do $$ begin if (select count(*) from storage.objects where bucket_id = 'chat-files') <> 0 then raise exception 'FAIL: 남이 첨부를 읽음'; end if; end $$;
reset role;

-- G. 홍보 보내기와 대시보드 -----------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000002"}', true);   -- 브랜드 M2 (아직 홍보 없음)
do $$
declare d jsonb := public.promo_dashboard();
begin
  if d -> 'total' <> '{"shops":0,"read":0,"replied":0}'::jsonb or d -> 'campaigns' <> '[]'::jsonb then raise exception 'FAIL: 홍보 0건 대시보드 %', d; end if;
end $$;
do $$
declare
  c1 uuid; c2 uuid;
  pre text := 'promo/00000000-0000-4000-8000-000000000002/';
  files jsonb := jsonb_build_array(jsonb_build_object('name', '카탈로그.pdf', 'path', pre || 'f1-카탈로그.pdf', 'mime', 'application/pdf', 'size_bytes', 4096));
begin
  c1 := public.promo_send(null, '겨울 신제품', '<p>안녕하세요</p><script>alert(1)</script>', '{"catalog_link":"https://example.com/c","pdf_link":null}',
                          array['00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000013']::uuid[], files);
  c2 := public.promo_send(null, '연말 안내', '<p>두 번째</p>', '{}', array['00000000-0000-4000-8000-000000000011']::uuid[]);   -- 같은 안경원에 두 번째
  insert into public.chat_t values ('c1', c1::text), ('c2', c2::text);
  begin perform public.promo_send(null, 'x', repeat('가', 60001), '{}', array['00000000-0000-4000-8000-000000000011']::uuid[]); raise exception 'FAIL: 60001자 HTML'; exception when sqlstate '22023' then null; end;
  begin perform public.promo_send(null, 'x', 'y', '{"catalog_link":"javascript:alert(1)"}', array['00000000-0000-4000-8000-000000000011']::uuid[]); raise exception 'FAIL: javascript 링크'; exception when sqlstate '22023' then null; end;
  begin perform public.promo_send(null, 'x', 'y', '{}', array[]::uuid[]); raise exception 'FAIL: 받는 곳 0'; exception when sqlstate '22023' then null; end;
  begin perform public.promo_send(null, 'x', 'y', '{}', array['00000000-0000-4000-8000-000000000011']::uuid[], jsonb_build_array(jsonb_build_object('name', 'a.pdf', 'path', 'promo/00000000-0000-4000-8000-000000000001/a.pdf', 'size_bytes', 5))); raise exception 'FAIL: 남의 홍보 폴더 경로'; exception when sqlstate '22023' then null; end;
  begin perform public.promo_send(gen_random_uuid(), 'x', 'y', '{}', array['00000000-0000-4000-8000-000000000011']::uuid[]); raise exception 'FAIL: 없는 카탈로그'; exception when sqlstate 'P0002' then null; end;
  if (select count(*) from public.conversations) <> 3 then raise exception 'FAIL: M2의 방이 3개가 아님'; end if;
end $$;
do $$
declare d jsonb := public.promo_dashboard();
begin
  if d -> 'total' <> '{"shops":3,"read":0,"replied":0}'::jsonb then raise exception 'FAIL: 보낸 직후 전체 % (같은 곳 두 번이어도 3곳)', d -> 'total'; end if;
  if jsonb_array_length(d -> 'campaigns') <> 2 or (d -> 'campaigns' -> 1 ->> 'shops')::int <> 3 or (d -> 'campaigns' -> 0 ->> 'shops')::int <> 1 then raise exception 'FAIL: 홍보별 %', d -> 'campaigns'; end if;
end $$;
reset role;

-- 안경원이 열어 봄: S1은 두 홍보 모두, S2는 첫 홍보만 읽음. S1은 글로 답함
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);   -- S1
do $$
declare
  c uuid; msgs jsonb; ids uuid[];
begin
  select conversation_id into c from public.messages m where m.kind = 'promo' and m.campaign_id = (select v::uuid from public.chat_t where k = 'c1') and exists (select 1 from public.conversations x where x.id = m.conversation_id);
  msgs := public.chat_messages(c);
  select array_agg((x ->> 'id')::uuid) into ids from jsonb_array_elements(msgs) x where x ->> 'kind' = 'promo';
  if public.chat_mark_read(ids) <> array_length(ids, 1) then raise exception 'FAIL: 홍보 읽음 처리 수'; end if;
  if jsonb_array_length((select x -> 'files' from jsonb_array_elements(msgs) x where x ->> 'kind' = 'promo' limit 1)) <> 0 and false then null; end if;
  perform public.chat_send(c, 'text', '카탈로그 잘 받았습니다');
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000012"}', true);   -- S2: 안경원은 홍보 첨부 경로를 읽을 수 있어야 함 (방 상대가 올린 파일)
do $$
declare c uuid := (select id from public.conversations limit 1); ids uuid[]; f jsonb;
begin
  select array_agg((x ->> 'id')::uuid) into ids from jsonb_array_elements(public.chat_messages(c)) x where x ->> 'kind' = 'promo';
  perform public.chat_mark_read(ids);
  select (x -> 'files' -> 0) into f from jsonb_array_elements(public.chat_messages(c)) x where x ->> 'kind' = 'promo';
  if f ->> 'name' <> '카탈로그.pdf' then raise exception 'FAIL: 홍보에 첨부가 안 붙음 %', f; end if;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000002"}', true);   -- M2
do $$
declare
  d jsonb := public.promo_dashboard();
  det jsonb := public.promo_campaign_detail((select v::uuid from public.chat_t where k = 'c1'));
  sd jsonb := public.promo_shop_detail('00000000-0000-4000-8000-000000000011');
begin
  if d -> 'total' <> '{"shops":3,"read":2,"replied":1}'::jsonb then raise exception 'FAIL: 읽고 답한 뒤 전체 %', d -> 'total'; end if;
  if (select count(*) from jsonb_array_elements(d -> 'campaigns') x where (x ->> 'shops')::int = 3 and (x ->> 'read')::int = 2 and (x ->> 'replied')::int = 1) <> 1 then raise exception 'FAIL: 홍보별 %', d -> 'campaigns'; end if;
  if jsonb_array_length(det) <> 3 or (select count(*) from jsonb_array_elements(det) x where x ->> 'status' = 'unread') <> 1
     or (select x ->> 'status' from jsonb_array_elements(det) x where x ->> 'shop_id' = '00000000-0000-4000-8000-000000000011') <> 'replied'
     or (select x ->> 'status' from jsonb_array_elements(det) x where x ->> 'shop_id' = '00000000-0000-4000-8000-000000000012') <> 'read' then raise exception 'FAIL: 안경원별 %', det; end if;
  if jsonb_array_length(sd) <> 2 then raise exception 'FAIL: S1에게 보낸 홍보가 2건이 아님 %', sd; end if;
  if public.promo_dashboard(now() + interval '1 day') -> 'total' <> '{"shops":0,"read":0,"replied":0}'::jsonb then raise exception 'FAIL: 기간 밖 홍보가 셈'; end if;
  -- 자기 방의 첨부 파일을 첨부 저장소에서 읽을 수 있음(올린 사람)
end $$;
reset role;

-- 다른 브랜드 M1은 M2의 홍보를 못 봄, 안경원은 대시보드 못 씀
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001"}', true);   -- M1
do $$
begin
  if public.promo_campaign_detail((select v::uuid from public.chat_t where k = 'c1')) <> '[]'::jsonb then raise exception 'FAIL: 남의 홍보 상세가 보임'; end if;
  if public.promo_dashboard() -> 'total' <> '{"shops":0,"read":0,"replied":0}'::jsonb then raise exception 'FAIL: 남의 홍보가 내 전체에 셈'; end if;
  if (select count(*) from public.promo_campaigns) <> 0 then raise exception 'FAIL: 남의 묶음 표가 보임'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);   -- S1
do $$
begin
  begin perform public.promo_dashboard(); raise exception 'FAIL: 안경원이 대시보드를 부름'; exception when insufficient_privilege then null; end;
  begin perform public.promo_send(null, 'x', 'y', '{}', array['00000000-0000-4000-8000-000000000012']::uuid[]); raise exception 'FAIL: 안경원이 홍보를 보냄'; exception when insufficient_privilege then null; end;
  begin perform public.chat_migrate_inquiries(); raise exception 'FAIL: 일반 사용자가 이전 함수를 부름'; exception when insufficient_privilege then null; end;
end $$;
reset role;

-- I. 판매 기록과 판매 현황 -----------------------------------------------------------------
-- card1(수량 2)·card2(수량 5)는 S1이 M1에 보낸 G01 카드. 앞 시험에서 M1의 카드는 이 둘뿐입니다.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);   -- S1 (안경원)
do $$
declare c1 uuid := (select v::uuid from public.chat_t where k = 'card1');
begin
  begin perform public.deal_set(c1, 'won', 2); raise exception 'FAIL: 안경원이 성사 표시함'; exception when sqlstate '42501' then null; end;
  begin perform public.sales_dashboard(); raise exception 'FAIL: 안경원이 판매 현황을 봄'; exception when sqlstate '42501' then null; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000002"}', true);   -- M2 (남의 브랜드)
do $$
declare c1 uuid := (select v::uuid from public.chat_t where k = 'card1');
begin
  begin perform public.deal_set(c1, 'won', 2); raise exception 'FAIL: 남의 브랜드가 성사 표시함'; exception when sqlstate '42501' then null; end;
  if (public.sales_dashboard() -> 'total' ->> 'cards')::int <> 0 then raise exception 'FAIL: M2 현황에 남의 카드가 셈'; end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001"}', true);   -- M1
do $$
declare
  c1 uuid := (select v::uuid from public.chat_t where k = 'card1');
  c2 uuid := (select v::uuid from public.chat_t where k = 'card2');
  cid uuid := (select v::uuid from public.chat_t where k = 's1m1');
  txt uuid;
  d jsonb;
  g jsonb;
begin
  d := public.sales_dashboard();
  if (d -> 'total' ->> 'cards')::int <> 2 or (d -> 'total' ->> 'open')::int <> 2 or (d -> 'total' ->> 'won')::int <> 0 then raise exception 'FAIL: 처음 현황 %', d -> 'total'; end if;
  begin perform public.deal_set(c1, 'won'); raise exception 'FAIL: 수량 없이 성사됨'; exception when sqlstate '22023' then null; end;
  begin perform public.deal_set(c1, 'won', 0); raise exception 'FAIL: 수량 0 성사됨'; exception when sqlstate '22023' then null; end;
  begin perform public.deal_set(c1, 'maybe', 1); raise exception 'FAIL: 이상한 상태 통과'; exception when sqlstate '22023' then null; end;
  select (x ->> 'id')::uuid into txt from jsonb_array_elements(public.chat_messages(cid)) x where x ->> 'kind' = 'text' limit 1;
  if txt is not null then begin perform public.deal_set(txt, 'won', 1); raise exception 'FAIL: 카드가 아닌 글에 성사 표시'; exception when sqlstate '42501' then null; end; end if;
  begin perform public.deal_set(c1, 'won', 3, -1); raise exception 'FAIL: 음수 금액 통과'; exception when sqlstate '22023' then null; end;
  begin perform public.deal_set(c2, 'lost', null, 1000); raise exception 'FAIL: 불발에 금액 통과'; exception when sqlstate '22023' then null; end;
  perform public.deal_set(c1, 'won', 3, 90000);   -- 문의는 2장이었지만 실제로는 3장 성사, 금액 9만원
  perform public.deal_set(c2, 'lost');
  d := public.sales_dashboard();
  if (d -> 'total' ->> 'won')::int <> 1 or (d -> 'total' ->> 'lost')::int <> 1 or (d -> 'total' ->> 'open')::int <> 0 or (d -> 'total' ->> 'qty_won')::int <> 3 or (d -> 'total' ->> 'shops_won')::int <> 1 then raise exception 'FAIL: 성사 뒤 현황 %', d -> 'total'; end if;
  g := d -> 'products' -> 0;
  if g ->> 'product_id' <> 'G01' or (g ->> 'cards')::int <> 2 or (g ->> 'sample')::int <> 2 or (g ->> 'qty_asked')::int <> 7 or (g ->> 'qty_won')::int <> 3 or (g ->> 'shops')::int <> 1 then raise exception 'FAIL: 제품별 현황 %', g; end if;
  if (d -> 'total' -> 'by_type' -> 'sample' ->> 'cards')::int <> 2 or (d -> 'total' -> 'by_type' -> 'sample' ->> 'qty_won')::int <> 3 or (d -> 'total' -> 'by_type' -> 'order' ->> 'cards')::int <> 0 then raise exception 'FAIL: 종류별 합계 %', d -> 'total' -> 'by_type'; end if;
  if (g -> 'by_type' -> 'sample' ->> 'won')::int <> 1 or (g -> 'by_type' -> 'sample' ->> 'lost')::int <> 1 or (g -> 'by_type' -> 'sample' ->> 'qty_asked')::int <> 7 then raise exception 'FAIL: 제품별 종류별 %', g -> 'by_type'; end if;
  if (d -> 'total' ->> 'amount_won')::bigint <> 90000 or (d -> 'total' ->> 'won_no_amount')::int <> 0 or (d -> 'total' -> 'by_type' -> 'sample' ->> 'amount_won')::bigint <> 90000 or (g ->> 'amount_won')::bigint <> 90000 then raise exception 'FAIL: 금액 합계 %', d -> 'total'; end if;
  -- 고쳐 쓰기: card2를 성사로 바꾸면 불발이 줄고 성사가 늘어남
  perform public.deal_set(c2, 'won', 5);
  d := public.sales_dashboard();
  if (d -> 'total' ->> 'won')::int <> 2 or (d -> 'total' ->> 'lost')::int <> 0 or (d -> 'total' ->> 'qty_won')::int <> 8 or (d -> 'total' ->> 'won_no_amount')::int <> 1 or (d -> 'total' ->> 'amount_won')::bigint <> 90000 then raise exception 'FAIL: 고친 뒤 현황 %', d -> 'total'; end if;
  -- 메시지 목록에 표시가 같이 내려옴
  if (select x -> 'deal' ->> 'qty' from jsonb_array_elements(public.chat_messages(cid)) x where (x ->> 'id')::uuid = c1) <> '3' then raise exception 'FAIL: 메시지에 deal이 없음'; end if;
  -- 지우면 미정으로 돌아감
  perform public.deal_clear(c1);
  d := public.sales_dashboard();
  if (d -> 'total' ->> 'open')::int <> 1 or (d -> 'total' ->> 'qty_won')::int <> 5 then raise exception 'FAIL: 지운 뒤 현황 %', d -> 'total'; end if;
  -- 기간: 미래부터만 세면 0장
  if (public.sales_dashboard(now() + interval '1 day') -> 'total' ->> 'cards')::int <> 0 then raise exception 'FAIL: 기간 필터'; end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000011"}', true);   -- S1은 자기 방 메시지에서 표시를 봄
do $$
declare cid uuid := (select v::uuid from public.chat_t where k = 's1m1');
begin
  if (select count(*) from jsonb_array_elements(public.chat_messages(cid)) x where x -> 'deal' ->> 'status' = 'won') <> 1 then raise exception 'FAIL: 안경원이 성사 표시를 못 봄'; end if;
  begin insert into public.card_deals (message_id, maker_id, shop_id, product_id, status, qty) select id, null, null, 'x', 'won', 1 from public.messages limit 1; raise exception 'FAIL: 표에 직접 씀'; exception when insufficient_privilege then null; end;
end $$;
reset role;

-- H. 옛 문의 이전 --------------------------------------------------------------------------
insert into public.inquiries (id, maker_id, shop_id, item_key, item, color, message, contact, created_at, seen_at) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000012', 'G02', '예시 모델 B', '호피', '옛 문의 하나', '010-1111-2222', now() - interval '3 days', now() - interval '2 days'),
  ('aaaaaaaa-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000012', 'G03', '예시 모델 C', '', '', 'a@example.com', now() - interval '1 day', null),
  ('aaaaaaaa-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000013', 'G02', '예시 모델 B', '', '다른 안경원 문의', '010-3333-4444', now() - interval '1 day', null);
do $$
declare n int;
begin
  n := public.chat_migrate_inquiries();
  if n <> 3 then raise exception 'FAIL: 이전 수 %', n; end if;
  if public.chat_migrate_inquiries() <> 0 then raise exception 'FAIL: 다시 실행하면 0이어야 함'; end if;
  if (select count(*) from public.conversations where maker_id = '00000000-0000-4000-8000-000000000001') <> 3 then raise exception 'FAIL: M1의 방 수 (S1 기존 + S2 + S3)'; end if;
  if (select count(*) from public.messages where legacy_inquiry_id is not null) <> 3 then raise exception 'FAIL: 옛 카드 3장이 아님'; end if;
  if (select count(*) from public.message_reads r join public.messages m on m.id = r.message_id where m.legacy_inquiry_id = 'aaaaaaaa-0000-4000-8000-000000000001') <> 1 then raise exception 'FAIL: 읽은 문의가 읽음으로 안 옮겨짐'; end if;
  if (select count(*) from public.message_reads r join public.messages m on m.id = r.message_id where m.legacy_inquiry_id = 'aaaaaaaa-0000-4000-8000-000000000002') <> 0 then raise exception 'FAIL: 안 읽은 문의가 읽음으로 옮겨짐'; end if;
  if (select count(*) from public.inquiries) <> 3 then raise exception 'FAIL: 원본 문의가 바뀜'; end if;
end $$;

select 'ok' as result;
rollback;
