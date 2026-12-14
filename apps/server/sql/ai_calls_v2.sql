-- AI 호출 기록에 "몇 번째 키로 불렀는지"(key_slot)를 더합니다. ai_calls_v1.sql을 실행한 뒤 이 파일 전체를 한 번 실행합니다. 다시 실행해도 됩니다.
-- 서버는 GEMINI_API_KEY, _2, _3 ... 순서로 키를 쓰고, 한 키가 429면 다음 키로 넘어갑니다 (src/agent/llm.py).
-- 키 값은 담지 않습니다. 번호만 담습니다 (Gemini 1~20, Cloudflare 1).
-- 읽는 곳: 관리자 앱 대시보드 "키" (키별 오늘 사용량·한도).

alter table public.ai_calls add column if not exists key_slot smallint check (key_slot between 1 and 20);
create index if not exists ai_calls_key on public.ai_calls (provider, key_slot, at desc);

-- ai_calls_v1.sql의 log_ai_call과 같고, key_slot만 더 받습니다.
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
    where r ->> 'route' not in ('/ai/read', '/ai/summary', '/ai/shops', '/ai/copy', '/ai/design', '/ai/message', '/ai/chat', '/ai/wear')
       or r ->> 'provider' not in ('gemini', 'cloudflare', 'claude')
       or coalesce(r ->> 'prompt', 'read_files') not in ('read_files', 'summary', 'shops', 'copy', 'check', 'message', 'design',
                                                         'planner', 'wearing_plan', 'wearing_check')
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
