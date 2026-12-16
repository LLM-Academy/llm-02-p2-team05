-- 에이전트 기반 표: 실행 기록(agent_runs, agent_steps), 지시문 버전(prompt_versions), 한도 설정(ai_limits).
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 ai_server_v1.sql(ai_usage, use_ai)과 members_v1.sql(members)을 실행해 두어야 합니다. shops_guard_v1.sql과는 순서 상관 없음.
-- 설명: docs/agent/20261215_agent_master_v7.md 6절(로그)·8-1(한도)·9절(DB)·10절 0단계
--
-- 규칙
-- - 네 표 모두 웹(공개 키, 로그인 토큰)에서는 읽거나 고칠 수 없습니다 (정책을 두지 않음). 쓰기는 아래 함수로만, 읽기는 관리자 앱(비밀 키)이 합니다.
-- - 사용자가 넣은 글·AI 답 원문은 담지 않습니다. 문의·소개·요구 글은 요약(300자 안쪽)만. 칸 길이를 check로 막습니다.
-- - agent_steps는 덧붙이기만 합니다 (고치기·지우기를 막음, admin_actions와 같은 방식).

-- 1. 실행: 에이전트 한 흐름(그래프 g1~g4 한 번) = 한 줄. 요청 여러 번에 걸치면 상태를 여기에 저장합니다.
create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  actor_role text not null default 'system' check (actor_role in ('shop', 'maker', 'system')),
  agent text not null check (char_length(agent) between 1 and 40),             -- 시작한 에이전트 이름 (등록 틀의 name)
  graph text check (graph in ('g1', 'g2', 'g3', 'g4')),                        -- 브랜드 제작·안경원 입력·맞춤 보내기·문의 루프
  subject jsonb not null default '{}'::jsonb check (jsonb_typeof(subject) = 'object' and char_length(subject::text) <= 500), -- {"kind":"product","id":"..."} 처럼 번호만
  suggested_by text check (suggested_by in ('card', 'user', 'planner')),
  status text not null default 'running' check (status in ('running', 'waiting_owner', 'done', 'failed', 'cancelled')),
  waiting_for text check (char_length(waiting_for) <= 80),
  state jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object' and char_length(state::text) <= 4000),   -- 이어 하기에 필요한 값. 원문 금지
  request_id uuid,                                                              -- ai_runs.request_id (같은 요청이면)
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists agent_runs_started on public.agent_runs (started_at desc);
create index if not exists agent_runs_user on public.agent_runs (user_id, started_at desc);
create index if not exists agent_runs_open on public.agent_runs (started_at) where status in ('running', 'waiting_owner');

-- 2. 단계: 에이전트가 쓴 도구, 입력·결과 요약, 걸린 시간, 모델, 사람의 승인·거절. 덧붙이기만.
create table if not exists public.agent_steps (
  id bigint generated always as identity primary key,
  run_id uuid not null references public.agent_runs (id),
  n int not null check (n >= 0),                                                -- 실행 안에서의 차례
  actor_role text not null default 'system' check (actor_role in ('shop', 'maker', 'system')),
  kind text not null check (kind in ('llm', 'tool', 'code', 'human')),
  agent text not null check (char_length(agent) between 1 and 40),
  tool text check (char_length(tool) <= 40),
  input_summary text not null default '' check (char_length(input_summary) <= 300),
  output_summary text not null default '' check (char_length(output_summary) <= 300),
  ms int check (ms >= 0),
  model text check (char_length(model) <= 80),
  tokens_in int check (tokens_in >= 0),
  tokens_out int check (tokens_out >= 0),
  human_action text check (human_action in ('approve', 'reject', 'edit')),
  ok boolean not null default true,
  error text check (char_length(error) <= 300),
  request_id uuid,                                                              -- ai_calls.request_id
  at timestamptz not null default now(),
  unique (run_id, n)
);
create index if not exists agent_steps_run on public.agent_steps (run_id, n);

create or replace function public.agent_steps_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'agent_steps는 덧붙이기만 합니다' using errcode = '42501';
end $$;
drop trigger if exists agent_steps_append_only on public.agent_steps;
create trigger agent_steps_append_only before update or delete on public.agent_steps
  for each row execute function public.agent_steps_append_only();

-- 3. 지시문 버전: 어떤 지시문·참고 자료로 불렀는지. hash가 같으면 한 줄 (지시문은 코드 저장소의 글이라 사용자 글이 아님).
create table if not exists public.prompt_versions (
  hash text primary key check (char_length(hash) between 8 and 64),
  name text not null check (char_length(name) between 1 and 60),
  body text not null check (char_length(body) <= 30000),
  refs jsonb not null default '[]'::jsonb check (jsonb_typeof(refs) = 'array' and char_length(refs::text) <= 4000),
  created_at timestamptz not null default now()
);
create index if not exists prompt_versions_name on public.prompt_versions (name, created_at desc);

-- 4. 한도 설정: 모드(test·live) x 역할(maker·shop). 숫자는 시작값. test는 예전 값(100·500)으로 두어 실제 한도는 모델(Gemini 무료)이 정합니다 [확인 필요: 무료 한도 값]. 테스트 동안 사용량을 보고 live 값을 정합니다.
create table if not exists public.ai_limits (
  mode text not null check (mode in ('test', 'live')),
  role text not null check (role in ('maker', 'shop')),
  per_user_day int not null check (per_user_day >= 0),         -- 아이디 하나가 하루에 부를 수 있는 AI 요청 수
  image_per_user_day int not null check (image_per_user_day >= 0), -- 이미지 만들기 (센 곳은 이미지 단계 창에서 붙임)
  per_all_day int not null check (per_all_day >= 0),           -- 모두 합쳐 하루. 두 역할 줄에 같은 값을 둡니다 (고칠 때 둘 다)
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (mode, role)
);
insert into public.ai_limits (mode, role, per_user_day, image_per_user_day, per_all_day) values
  ('test', 'maker', 100, 5, 500),
  ('test', 'shop', 100, 5, 500),
  ('live', 'maker', 200, 20, 3000),
  ('live', 'shop', 30, 20, 3000)
on conflict (mode, role) do nothing;   -- 이미 고친 값은 덮지 않음

-- 지금 모드: 한 줄만 둡니다. 처음은 test (v7 8-1).
create table if not exists public.ai_limit_mode (
  only_row boolean primary key default true check (only_row),
  mode text not null default 'test' check (mode in ('test', 'live')),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.ai_limit_mode (only_row, mode) values (true, 'test') on conflict (only_row) do nothing;

-- 네 표 + 모드 표: 웹에서는 못 읽고 못 고침
alter table public.agent_runs enable row level security;
alter table public.agent_steps enable row level security;
alter table public.prompt_versions enable row level security;
alter table public.ai_limits enable row level security;
alter table public.ai_limit_mode enable row level security;
revoke all on public.agent_runs, public.agent_steps, public.prompt_versions, public.ai_limits, public.ai_limit_mode from anon, authenticated;

-- 5. 쓰기 함수. 서버가 사용자 토큰으로 부르고, 누가 불렀는지는 토큰으로 정합니다 (ai_runs_v1.sql과 같은 방식).
-- 한계: 로그인한 사람이 직접 불러 가짜 줄을 넣을 수 있습니다. 하루에 만들 수 있는 실행 수와 실행당 단계 수를 막아 둡니다.

-- 실행 시작
create or replace function public.agent_run_start(
  p_id uuid, p_agent text, p_graph text default null, p_subject jsonb default '{}'::jsonb,
  p_suggested_by text default null, p_actor_role text default 'system', p_request_id uuid default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  today_start timestamptz := (((now() at time zone 'Asia/Seoul')::date)::timestamp at time zone 'Asia/Seoul');
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if (select count(*) from public.agent_runs r where r.user_id = me and r.started_at >= today_start) >= 300 then
    raise exception 'too many runs today' using errcode = '54000';
  end if;
  insert into public.agent_runs (id, user_id, actor_role, agent, graph, subject, suggested_by, request_id)
  values (p_id, me, coalesce(p_actor_role, 'system'), left(p_agent, 40), p_graph, coalesce(p_subject, '{}'::jsonb), p_suggested_by, p_request_id)
  on conflict (id) do nothing;
end $$;

-- 단계 남기기. rows는 칸 이름이 agent_steps와 같은 배열. 본인 실행에만, 한 실행에 200단계까지.
create or replace function public.agent_step_add(p_run uuid, p_rows jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  have int;
  added int := 0;
  x jsonb;
begin
  if me is null then raise exception 'login required' using errcode = '42501'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 50 then
    raise exception 'bad rows' using errcode = '22023';
  end if;
  if not exists (select 1 from public.agent_runs r where r.id = p_run and r.user_id = me) then
    raise exception 'unknown run' using errcode = '42501';
  end if;
  select count(*) into have from public.agent_steps s where s.run_id = p_run;
  if have + jsonb_array_length(p_rows) > 200 then raise exception 'too many steps' using errcode = '54000'; end if;
  for x in select * from jsonb_array_elements(p_rows) loop
    insert into public.agent_steps (run_id, n, actor_role, kind, agent, tool, input_summary, output_summary, ms, model,
                                    tokens_in, tokens_out, human_action, ok, error, request_id)
    values (p_run, (x ->> 'n')::int, coalesce(x ->> 'actor_role', 'system'), x ->> 'kind', left(x ->> 'agent', 40), left(x ->> 'tool', 40),
            left(coalesce(x ->> 'input_summary', ''), 300), left(coalesce(x ->> 'output_summary', ''), 300), (x ->> 'ms')::int,
            left(x ->> 'model', 80), (x ->> 'tokens_in')::int, (x ->> 'tokens_out')::int, x ->> 'human_action',
            coalesce((x ->> 'ok')::boolean, true), left(x ->> 'error', 300), (x ->> 'request_id')::uuid)
    on conflict (run_id, n) do nothing;
    added := added + 1;
  end loop;
  return added;
end $$;

-- 실행 끝 (또는 사람 확인에서 멈춤). 본인 실행만.
create or replace function public.agent_run_end(p_id uuid, p_status text, p_waiting_for text default null, p_state jsonb default null) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'login required' using errcode = '42501'; end if;
  if p_status not in ('waiting_owner', 'done', 'failed', 'cancelled') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  update public.agent_runs r
  set status = p_status, waiting_for = left(p_waiting_for, 80), state = coalesce(p_state, r.state), updated_at = now()
  where r.id = p_id and r.user_id = me and r.status in ('running', 'waiting_owner');
end $$;

-- 지시문 버전 남기기 (같은 hash는 그대로)
create or replace function public.prompt_version_add(p_hash text, p_name text, p_body text, p_refs jsonb default '[]'::jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login required' using errcode = '42501'; end if;
  insert into public.prompt_versions (hash, name, body, refs) values (p_hash, left(p_name, 60), p_body, coalesce(p_refs, '[]'::jsonb))
  on conflict (hash) do nothing;
end $$;

revoke execute on function public.agent_run_start(uuid, text, text, jsonb, text, text, uuid) from public, anon;
revoke execute on function public.agent_step_add(uuid, jsonb) from public, anon;
revoke execute on function public.agent_run_end(uuid, text, text, jsonb) from public, anon;
revoke execute on function public.prompt_version_add(text, text, text, jsonb) from public, anon;
grant execute on function public.agent_run_start(uuid, text, text, jsonb, text, text, uuid) to authenticated;
grant execute on function public.agent_step_add(uuid, jsonb) to authenticated;
grant execute on function public.agent_run_end(uuid, text, text, jsonb) to authenticated;
grant execute on function public.prompt_version_add(text, text, text, jsonb) to authenticated;

-- 6. use_ai()가 ai_limits의 지금 모드 값을 읽게 바꿉니다 (v7 8-1). 상수 100·500 대신.
--    역할 p_role은 내 members에 그 줄이 있을 때만 인정(없으면 role mismatch). 안 주면 내 members 줄로 정합니다 (브랜드 줄이 있으면 maker, 아니면 shop).
--    시험 계정(@eyeon.test)은 모드와 상관없이 test 값. 반환값('ok','user','all')과 웹·서버 호출 방식(rpc/use_ai, 빈 몸)은 그대로.
--    ai_runs_v1.sql·ai_calls_v*.sql의 per_user constant 100은 "하루 줄 수 상한"으로만 쓰이므로 이번에는 그대로 둡니다 (더 느슨할 뿐 막지 않음).
drop function if exists public.use_ai();
create or replace function public.use_ai(p_role text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
  r text := p_role;
  m text;
  lim public.ai_limits;
  mine int;
  total int;
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if r is not null then  -- 호출한 쪽이 역할을 알려 줘도, 내 members에 그 역할 줄이 있을 때만 인정 (큰 한도를 마음대로 고르지 못하게)
    if r not in ('maker', 'shop') or not exists (select 1 from public.members x where x.user_id = me and x.role = r) then
      raise exception 'role mismatch' using errcode = '42501';
    end if;
  else
    r := case when exists (select 1 from public.members x where x.user_id = me and x.role = 'maker') then 'maker' else 'shop' end;
  end if;
  select l.mode into m from public.ai_limit_mode l where l.only_row;
  if coalesce(auth.jwt() ->> 'email', '') like '%@eyeon.test' then m := 'test'; end if;
  select * into lim from public.ai_limits where mode = coalesce(m, 'test') and role = r;
  if not found then  -- 설정이 없으면 예전 값으로
    lim.per_user_day := 100; lim.per_all_day := 500;
  end if;
  insert into public.ai_usage as u (day, user_id, calls) values (today, me, 1)
  on conflict (day, user_id) do update set calls = u.calls + 1
  returning u.calls into mine;
  if mine > lim.per_user_day then return 'user'; end if;
  select sum(least(calls, lim.per_user_day)) into total from public.ai_usage where day = today;
  if total > lim.per_all_day then return 'all'; end if;
  return 'ok';
end $$;
revoke execute on function public.use_ai(text) from public, anon;
grant execute on function public.use_ai(text) to authenticated;
