-- 관리자 앱이 쓰는 표. Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 apps/server/sql/ai_server_v1.sql, ai_calls_v1.sql을 실행해 두어야 합니다.
-- 세 표 모두 웹(공개 키, 로그인 토큰)에서는 읽거나 쓸 수 없습니다. 관리자 앱이 비밀 키로만 씁니다.

-- 1. 작업 기록: 관리자가 지우거나 바꾼 일. 덧붙이기만 합니다 (고치기·지우기를 막음).
create table if not exists public.admin_actions (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin_id uuid,                                      -- 내 컴퓨터에서 로그인 없이(ADMIN_LOGIN=off) 하면 비어 있음
  admin_email text check (char_length(admin_email) <= 200),
  action text not null check (char_length(action) <= 40),   -- 예: cleanup.uploads, seed.create, test.run
  target text check (char_length(target) <= 200),
  detail jsonb not null default '{}'::jsonb          -- 몇 개를 지웠는지 등. 개인정보는 넣지 않음
);
create index if not exists admin_actions_at on public.admin_actions (at desc);

create or replace function public.admin_actions_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'admin_actions는 덧붙이기만 합니다' using errcode = '42501';
end $$;
drop trigger if exists admin_actions_append_only on public.admin_actions;
create trigger admin_actions_append_only before update or delete on public.admin_actions
  for each row execute function public.admin_actions_append_only();

-- 2. 테스트 실행: e2e·AI 하네스 한 번 = 한 줄. 관리자 앱이 실행을 요청할 때 만들고, GitHub Actions가 결과를 채웁니다.
create table if not exists public.test_runs (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('e2e', 'harness')),
  target text not null check (char_length(target) <= 200),   -- 시험한 주소 (미리보기·운영)
  status text not null default 'queued' check (status in ('queued', 'running', 'passed', 'failed', 'error')),
  requested_by uuid,
  requested_email text check (char_length(requested_email) <= 200),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  gh_run_id bigint,                                   -- GitHub Actions 실행 번호 (스크린샷은 그 실행의 artifact)
  commit_sha text check (char_length(commit_sha) <= 40),
  passed int not null default 0 check (passed >= 0),
  failed int not null default 0 check (failed >= 0),
  note text check (char_length(note) <= 500)
);
create index if not exists test_runs_started on public.test_runs (started_at desc);

-- 3. 테스트 항목: 실행 하나에 딸린 시험 하나 = 한 줄.
create table if not exists public.test_cases (
  id bigint generated always as identity primary key,
  run_id uuid not null references public.test_runs (id) on delete cascade,
  name text not null check (char_length(name) <= 200),
  status text not null check (status in ('passed', 'failed', 'skipped', 'error')),
  ms int check (ms >= 0),
  message text check (char_length(message) <= 2000),  -- 실패 이유. 지어낸 시험 데이터만 씀
  score numeric check (score between 0 and 1),         -- 하네스 점수 (e2e는 비어 있음)
  detail jsonb not null default '{}'::jsonb
);
create index if not exists test_cases_run on public.test_cases (run_id);

alter table public.admin_actions enable row level security;
alter table public.test_runs enable row level security;
alter table public.test_cases enable row level security;
revoke all on public.admin_actions, public.test_runs, public.test_cases from anon, authenticated;
