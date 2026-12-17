-- 홍보물 만들기(promo_director·design_fresh·catalog_fresh·promo_critic)와 추천(recommend)을 쓰는 지시문·주소를 더해 호출 기록(log_ai_call)과 실행 기록(ai_run_start)의 허용 목록을 넓힙니다.
-- ai_calls_v16.sql을 실행한 뒤 이 파일 전체를 한 번 실행합니다. 다시 실행해도 됩니다. 표는 바꾸지 않습니다.
--   더한 지시문: promo_director, design_fresh, catalog_fresh, promo_critic, recommend / 더한 주소: /ai/promo, /ai/recommend



-- ai_calls_v4.sql의 log_ai_call과 같고, 허용 목록만 넓힘
create or replace function public.log_ai_call(rows jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
  per_user constant int := 100;  -- ai_server_v1.sql의 use_ai()와 같게
  used int;
  kept int;
  n int;
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if jsonb_typeof(rows) is distinct from 'array' or jsonb_array_length(rows) > 50 then
    raise exception 'rows must be an array of at most 50' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('log_ai_call:' || me::text));  -- 같은 사람의 동시 호출을 차례로
  select least(u.calls, per_user) into used from public.ai_usage u where u.day = today and u.user_id = me;
  if used is null then
    raise exception 'no ai use today' using errcode = '42501';
  end if;
  select count(*) into kept from public.ai_calls c
  where c.user_id = me and c.at >= (today::timestamp at time zone 'Asia/Seoul');
  if kept + jsonb_array_length(rows) > used * 20 then
    raise exception 'too many rows today' using errcode = '54000';
  end if;
  if exists (
    select 1 from jsonb_array_elements(rows) as r
    where r ->> 'route' not in ('/ai/read', '/ai/summary', '/ai/shops', '/ai/kind', '/ai/live', '/ai/brands', '/ai/look', '/ai/strengths', '/ai/copy', '/ai/design', '/ai/message', '/ai/chat', '/ai/wear', '/ai/catalog', '/ai/ideas', '/ai/photo_analyze', '/ai/frame', '/ai/promo_plan', '/ai/wishes_chat', '/ai/want_photo', '/ai/shop_look', '/ai/shop_read', '/ai/intro_draft', '/ai/shop_picks', '/ai/inquiry_draft', '/ai/match', '/ai/inquiry_digest', '/ai/group/add', '/ai/group/regroup', '/ai/group/catalog', '/ai/group/mail', '/ai/block_text', '/ai/brand_intro', '/ai/promo', '/ai/recommend')
       or r ->> 'provider' not in ('gemini', 'cloudflare', 'claude')
       or coalesce(r ->> 'prompt', 'read_files') not in ('read_files', 'summary', 'shops', 'kind', 'live', 'brand_match', 'review', 'look_photo', 'strengths',
                                                         'copy', 'check', 'message', 'design', 'design_pick',
                                                         'planner', 'wearing_plan', 'wearing_check', 'catalog', 'brand_ideas', 'photo_analyze', 'frame', 'promo_plan', 'wishes_chat', 'want_photo', 'shop_look', 'shop_read', 'intro_draft', 'shop_picks', 'inquiry_draft', 'match', 'inquiry_digest', 'group', 'mail_plan', 'block_text', 'merge_read', 'brand_intro', 'promo_director', 'design_fresh', 'promo_critic', 'recommend', 'catalog_fresh')
       or r ->> 'status' is null
       or coalesce((r ->> 'key_slot')::int, 1) not between 1 and 20
  ) then
    raise exception 'unknown value' using errcode = '22023';
  end if;
  insert into public.ai_calls (request_id, user_id, route, prompt, provider, model, attempt,
                               ms_total, ms_first, status, http_status, error, tokens_in, tokens_out, prompt_hash, key_slot)
  select (r ->> 'request_id')::uuid, me, r ->> 'route', r ->> 'prompt', r ->> 'provider', r ->> 'model',
         coalesce((r ->> 'attempt')::int, 1), (r ->> 'ms_total')::int, (r ->> 'ms_first')::int, r ->> 'status',
         (r ->> 'http_status')::int, left(r ->> 'error', 300), (r ->> 'tokens_in')::int, (r ->> 'tokens_out')::int,
         r ->> 'prompt_hash', (r ->> 'key_slot')::smallint
  from jsonb_array_elements(rows) as r;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.log_ai_call(jsonb) from public, anon;
grant execute on function public.log_ai_call(jsonb) to authenticated;

-- ai_calls_v4.sql의 ai_run_start와 같고, 허용 주소만 넓힘
create or replace function public.ai_run_start(p_id uuid, p_route text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
  per_user constant int := 100;  -- ai_server_v1.sql의 use_ai()와 같게
  used int;
  kept int;
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if p_route not in ('/ai/read', '/ai/summary', '/ai/shops', '/ai/kind', '/ai/live', '/ai/brands', '/ai/look', '/ai/strengths', '/ai/copy', '/ai/design', '/ai/message', '/ai/chat', '/ai/wear', '/ai/catalog', '/ai/ideas', '/ai/photo_analyze', '/ai/frame', '/ai/promo_plan', '/ai/wishes_chat', '/ai/want_photo', '/ai/shop_look', '/ai/shop_read', '/ai/intro_draft', '/ai/shop_picks', '/ai/inquiry_draft', '/ai/match', '/ai/inquiry_digest', '/ai/group/add', '/ai/group/regroup', '/ai/group/catalog', '/ai/group/mail', '/ai/block_text', '/ai/brand_intro', '/ai/promo', '/ai/recommend') then
    raise exception 'unknown route' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('ai_run_start:' || me::text));  -- 같은 사람의 동시 호출을 차례로
  select least(u.calls, per_user) into used from public.ai_usage u where u.day = today and u.user_id = me;
  if used is null then
    raise exception 'no ai use today' using errcode = '42501';
  end if;
  select count(*) into kept from public.ai_runs r
  where r.user_id = me and r.started_at >= (today::timestamp at time zone 'Asia/Seoul');
  if kept >= used then
    raise exception 'too many runs today' using errcode = '54000';
  end if;
  insert into public.ai_runs (request_id, user_id, route) values (p_id, me, p_route)
  on conflict (request_id) do nothing;
end $$;
revoke execute on function public.ai_run_start(uuid, text) from public, anon;
grant execute on function public.ai_run_start(uuid, text) to authenticated;
