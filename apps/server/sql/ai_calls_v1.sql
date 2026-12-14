-- AI 호출 기록. Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 ai_server_v1.sql을 실행해 두어야 합니다 (ai_usage 표를 씀).
-- AI를 한 번 부를 때(다시 묻기 포함)마다 한 줄. 서버(src/agent/calls.py)가 요청이 끝날 때 한 번에 보냅니다.
-- 읽는 곳: 관리자 앱(apps/admin, 비밀 키로). 설계: docs/plan/20261214_admin_page_needs_v1.md 5-1
-- 사용자가 넣은 글과 AI 답은 담지 않습니다 (D2 [결정 필요]: 처음엔 호출 정보만).

create table if not exists public.ai_calls (
  id bigint generated always as identity primary key,
  request_id uuid not null,                          -- 한 화면 요청(예: /ai/copy)에 딸린 호출을 묶음
  at timestamptz not null default now(),             -- 서버가 정함
  user_id uuid references auth.users (id) on delete set null,
  route text not null check (char_length(route) <= 40),
  prompt text check (char_length(prompt) <= 40),     -- 지시문 이름 (착샷 그림은 비어 있음)
  provider text not null check (char_length(provider) <= 20),
  model text not null check (char_length(model) <= 80),
  attempt int not null default 1 check (attempt between 1 and 20),
  ms_total int check (ms_total >= 0),
  ms_first int check (ms_first >= 0),                -- 첫 글자까지 (흘려받을 때만)
  status text not null check (status in ('ok', 'rate_limit', 'busy', 'timeout', 'bad_shape', 'low_quality', 'error')),
  http_status int,
  error text check (char_length(error) <= 300),      -- 사용자에게 보인 문구만
  tokens_in int check (tokens_in >= 0),
  tokens_out int check (tokens_out >= 0),
  prompt_hash text check (char_length(prompt_hash) <= 16)
);
create index if not exists ai_calls_at on public.ai_calls (at desc);
create index if not exists ai_calls_request on public.ai_calls (request_id);
create index if not exists ai_calls_user on public.ai_calls (user_id, at desc);

-- 웹에서는 읽거나 고칠 수 없습니다. 쓰기는 아래 함수로만.
alter table public.ai_calls enable row level security;
revoke all on public.ai_calls from anon, authenticated;

-- 서버가 사용자 토큰으로 부릅니다. 누가 불렀는지는 토큰으로 정합니다.
-- 한계: 로그인한 사람이 이 함수를 직접 불러 가짜 줄을 넣을 수 있습니다. 그래서 아래로 줄입니다.
--   - 오늘 AI를 쓴 사람만, 하루 줄 수는 오늘 AI 사용 횟수 × 20까지 (한 요청에 다시 묻기·모델 바꾸기를 합쳐 20번이면 넉넉함)
--     사용 횟수는 한 사람 한도(100)까지만 셈하므로 하루 2,000줄을 넘지 못함. 같은 사람이 동시에 불러도 차례로 셈
--   - 기능 주소·공급자·지시문 이름·결과는 정해 둔 값만
--   - 관리자 앱은 오류 문구 등 모든 값을 글자로만 보여 줍니다 (HTML로 해석하지 않음)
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
  ) then
    raise exception 'unknown value' using errcode = '22023';
  end if;
  insert into public.ai_calls (request_id, user_id, route, prompt, provider, model, attempt,
                               ms_total, ms_first, status, http_status, error, tokens_in, tokens_out, prompt_hash)
  select (r ->> 'request_id')::uuid, me, r ->> 'route', r ->> 'prompt', r ->> 'provider', r ->> 'model',
         coalesce((r ->> 'attempt')::int, 1), (r ->> 'ms_total')::int, (r ->> 'ms_first')::int, r ->> 'status',
         (r ->> 'http_status')::int, left(r ->> 'error', 300), (r ->> 'tokens_in')::int, (r ->> 'tokens_out')::int,
         r ->> 'prompt_hash'
  from jsonb_array_elements(rows) as r;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.log_ai_call(jsonb) from public, anon;
grant execute on function public.log_ai_call(jsonb) to authenticated;
