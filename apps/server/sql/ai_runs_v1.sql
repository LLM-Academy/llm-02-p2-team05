-- AI 실행 기록 (지금 도는 중인지). Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 ai_server_v1.sql을 실행해 두어야 합니다 (ai_usage 표를 씀).
-- 화면 요청(예: /ai/design) 하나마다 한 줄. 서버(src/api/ai.py)가 일을 시작할 때 running으로 넣고, 끝나면 ok·error로 바꿉니다.
-- AI 서버는 Vercel에서 요청마다 따로 떠서 메모리로는 "지금 몇 건 도는지" 알 수 없으므로 여기에 남깁니다.
-- 읽는 곳: 관리자 앱(apps/admin) 대시보드 (비밀 키로). 단계별 기록은 ai_calls_v1.sql (같은 request_id).
-- 사용자가 넣은 글과 AI 답은 담지 않습니다.

create table if not exists public.ai_runs (
  request_id uuid primary key,                       -- ai_calls.request_id와 같은 값
  user_id uuid references auth.users (id) on delete set null,
  route text not null check (char_length(route) <= 40),
  started_at timestamptz not null default now(),     -- 서버가 정함
  ended_at timestamptz,
  status text not null default 'running' check (status in ('running', 'ok', 'error')),
  ms_total int check (ms_total >= 0)
);
create index if not exists ai_runs_started on public.ai_runs (started_at desc);
create index if not exists ai_runs_running on public.ai_runs (started_at) where status = 'running';
create index if not exists ai_runs_user on public.ai_runs (user_id, started_at desc);

-- 웹에서는 읽거나 고칠 수 없습니다. 쓰기는 아래 두 함수로만.
alter table public.ai_runs enable row level security;
revoke all on public.ai_runs from anon, authenticated;

-- 시작. 서버가 사용자 토큰으로 부릅니다. 누가 불렀는지는 토큰으로 정합니다.
-- 한계: 로그인한 사람이 직접 불러 가짜 줄을 넣을 수 있습니다. 그래서 하루 줄 수를 오늘 AI 사용 횟수까지로 줄입니다
-- (서버는 요청마다 use_ai()로 횟수를 1 올린 뒤 이 함수를 부름. 횟수는 한 사람 한도 100까지만 셈).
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
  if p_route not in ('/ai/read', '/ai/summary', '/ai/shops', '/ai/copy', '/ai/design', '/ai/message', '/ai/chat', '/ai/wear') then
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

-- 끝. 본인의 running 줄만 바꿉니다.
create or replace function public.ai_run_end(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'login required' using errcode = '42501';
  end if;
  if p_status not in ('ok', 'error') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  update public.ai_runs r
  set status = p_status, ended_at = now(),
      ms_total = greatest(0, (extract(epoch from (now() - r.started_at)) * 1000)::int)
  where r.request_id = p_id and r.user_id = me and r.status = 'running';
end $$;

revoke execute on function public.ai_run_start(uuid, text) from public, anon;
revoke execute on function public.ai_run_end(uuid, text) from public, anon;
grant execute on function public.ai_run_start(uuid, text) to authenticated;
grant execute on function public.ai_run_end(uuid, text) to authenticated;
