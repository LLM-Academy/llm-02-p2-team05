-- 점검 기록·검토 기록 (10회 점검, Claude 검토, 보정, UI 평가). SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 admin_v1.sql, admin_v2.sql을 실행해 두어야 합니다.
-- 설계: docs/plan/20261215_admin_page_needs_v2.md 5절, docs/agent/20261215_done_criteria_v2.md 4절, v3 2·4절
-- 이 파일은 관리자 웹 구현(점검·검토 화면)을 시작할 때 실행합니다. 구현하면서 칸이 바뀌면 이 파일을 고친 뒤 실행합니다.
--
-- - 모든 표는 웹(공개 키, 로그인 토큰)에서 읽거나 쓸 수 없습니다. 관리자 앱이 비밀 키로만 씁니다.
-- - AI 답 원문은 넣지 않습니다. 원문은 GitHub Actions artifact(harness-out.json, 14일)에만 있고, 여기에는 그 파일 이름만 둡니다.
-- - 인용(quote_*, evidence)은 지어낸 시험 데이터에서만 200자까지.

-- 1. 점검: 10회 점검 한 번 = 한 줄 ------------------------------------------------
create table if not exists public.test_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  criteria_version text not null check (char_length(criteria_version) <= 40),   -- 예: check_items_v1
  rounds_planned int not null default 10 check (rounds_planned between 1 and 20),
  targets jsonb not null default '{}'::jsonb,        -- {"web": "https://..", "optical": "https://..", "ai": "https://.."}
  commit_sha text check (char_length(commit_sha) <= 40),
  status text not null default 'running' check (status in ('running', 'done', 'stopped')),
  verdict text check (verdict in ('complete', 'incomplete')),   -- 10라운드 뒤 종합 검토의 결론 (사람 확정 전)
  started_by text not null check (char_length(started_by) <= 200),   -- 팀원 이메일 또는 'n8n'
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  approved_by uuid,                                   -- [완료 확정]한 관리자 (admin_members.user_id)
  approved_at timestamptz,
  note text check (char_length(note) <= 500)
);
create index if not exists test_campaigns_started on public.test_campaigns (started_at desc);

-- 2. 실행·항목 넓히기 ------------------------------------------------------------
alter table public.test_runs add column if not exists campaign_id uuid references public.test_campaigns (id) on delete set null;
alter table public.test_runs add column if not exists round_no int check (round_no between 1 and 20);
alter table public.test_runs add column if not exists only_tracks text check (char_length(only_tracks) <= 60);   -- 예: T1,T5
alter table public.test_runs drop constraint if exists test_runs_kind_check;
alter table public.test_runs add constraint test_runs_kind_check check (kind in ('e2e', 'e2e_optical', 'harness', 'review'));
create index if not exists test_runs_campaign on public.test_runs (campaign_id, round_no);

-- unimpl: 기능이 아직 없어 돌리지 않음. detail에 track, items[], shots[], broken_images[], output_ref
alter table public.test_cases drop constraint if exists test_cases_status_check;
alter table public.test_cases add constraint test_cases_status_check check (status in ('passed', 'failed', 'skipped', 'error', 'unimpl'));

-- 3. 기준 목록: 원본은 저장소 apps/admin/sql/check_items_v1.json. 관리자 앱이 읽어 넣습니다 ------------
create table if not exists public.check_items (
  id text not null check (id ~ '^T([1-9]|10)-[0-9]{2}$'),     -- 예: T1-01
  criteria_version text not null check (char_length(criteria_version) <= 40),
  track text not null check (track ~ '^T([1-9]|10)$'),
  title text not null check (char_length(title) <= 200),
  methods text[] not null default '{}',                         -- E, EO, H, P, R, U, M
  case_names text[] not null default '{}',                      -- 이 기준을 채점하는 시험 이름
  rule text not null check (rule in ('10/10', '>=9/10', '>=8/10+no_critical', 'once')),   -- once: 수동 한 번
  importance text not null default 'must' check (importance in ('must', 'should')),
  ready boolean not null default true,                          -- false면 미구현 (칸이 ◌)
  primary key (criteria_version, id)
);

-- 4. 점검 기록: 기준 × 라운드 결과 -------------------------------------------------
create table if not exists public.check_results (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.test_campaigns (id) on delete cascade,
  round_no int not null check (round_no between 1 and 20),
  item_id text not null check (char_length(item_id) <= 10),
  result text not null check (result in ('pass', 'fail', 'skip', 'unimpl', 'hold')),   -- hold: 검토 보류 (통과 아님)
  source text not null check (source in ('test_case', 'review', 'manual')),
  test_case_id bigint references public.test_cases (id) on delete set null,
  entered_by uuid,                                     -- 수동일 때 넣은 팀원
  note text check (char_length(note) <= 300),
  at timestamptz not null default now(),
  unique (campaign_id, round_no, item_id, source)      -- 같은 출처는 마지막 값으로 바꿈. 바꾼 일은 admin_actions에 남김
);

-- 5. 검토 기록 (덧붙이기만) -----------------------------------------------------
create table if not exists public.test_reviews (
  id bigint generated always as identity primary key,
  campaign_id uuid references public.test_campaigns (id) on delete cascade,
  round_no int check (round_no between 1 and 20),     -- 종합 검토는 비어 있음
  reviewer text not null check (char_length(reviewer) <= 100),   -- review-bot:<모델>, 사람 이메일
  scope text not null check (scope in ('round', 'final', 'recheck', 'ui')),
  prompt_hash text check (char_length(prompt_hash) <= 64),      -- 어떤 검토 지시문으로 했는지
  verdict text not null check (verdict in ('pass', 'fail', 'hold')),
  summary text check (char_length(summary) <= 1000),
  findings jsonb not null default '[]'::jsonb,        -- [{item_id, case, severity(critical|warn|note), what, evidence(≤200), suggest}]
  gh_run_id bigint,
  created_at timestamptz not null default now()
);
create index if not exists test_reviews_campaign on public.test_reviews (campaign_id, round_no);

-- 시험 하나 × 기준 하나의 검토표 한 줄. 인용 없는 yes는 화면에 "근거 없음"으로 보임
create table if not exists public.review_sheets (
  id bigint generated always as identity primary key,
  review_id bigint not null references public.test_reviews (id) on delete cascade,
  case_name text not null check (char_length(case_name) <= 200),
  item_id text not null check (char_length(item_id) <= 10),
  answer text not null check (answer in ('yes', 'no', 'hold')),
  quote_input text check (char_length(quote_input) <= 200),
  quote_output text check (char_length(quote_output) <= 200),
  severity text check (severity in ('critical', 'warn', 'note')),
  note text check (char_length(note) <= 300),
  recheck boolean not null default false              -- true: 심각 지적을 다시 본 결과
);
create index if not exists review_sheets_review on public.review_sheets (review_id);

-- 덧붙이기만 (admin_v1.sql의 admin_actions와 같은 함수). 다시 검토하면 새 줄
drop trigger if exists test_reviews_append_only on public.test_reviews;
create trigger test_reviews_append_only before update or delete on public.test_reviews
  for each row execute function public.admin_actions_append_only();
drop trigger if exists review_sheets_append_only on public.review_sheets;
create trigger review_sheets_append_only before update or delete on public.review_sheets
  for each row execute function public.admin_actions_append_only();

-- 6. 보정: 사람 판정과 Claude 판정 맞춰 보기 -------------------------------------
create table if not exists public.calibrations (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.test_campaigns (id) on delete cascade,
  case_name text not null check (char_length(case_name) <= 200),
  human_id uuid not null,                              -- admin_members.user_id
  human_verdict text not null check (human_verdict in ('pass', 'fail', 'critical')),
  claude_verdict text check (claude_verdict in ('pass', 'fail', 'critical', 'hold')),   -- 사람이 20개를 다 넣은 뒤에 채움
  note text check (char_length(note) <= 300),
  at timestamptz not null default now(),
  unique (campaign_id, case_name, human_id)
);

-- 7. UI 평가 -------------------------------------------------------------------
create table if not exists public.ui_reviews (
  id bigint generated always as identity primary key,
  campaign_id uuid references public.test_campaigns (id) on delete cascade,
  round_no int check (round_no between 0 and 20),     -- 0: 고치기 전 기준선
  web text not null check (web in ('web', 'optical')),
  screen text not null check (char_length(screen) <= 40),
  viewport int not null check (viewport in (1280, 768, 375)),
  role text not null check (role in ('user', 'designer')),   -- 사용자 입장(과업) · 디자이너 입장(화면)
  scores jsonb not null default '{}'::jsonb,          -- 디자이너 9항목 1~5 (done_criteria_v3 4-3)
  task_result text check (task_result in ('pass', 'helped', 'fail', 'na')),   -- 사용자 과업 (4-2): 성공·도움 있으면 성공·실패
  findings jsonb not null default '[]'::jsonb,        -- [{severity, where(캡처 위 위치), what}]
  low_items text[] not null default '{}',             -- 1~2점 항목
  shot_ref text check (char_length(shot_ref) <= 300), -- artifact 안 캡처 이름
  reviewer text not null check (char_length(reviewer) <= 100),
  at timestamptz not null default now()
);
create index if not exists ui_reviews_campaign on public.ui_reviews (campaign_id, round_no);
drop trigger if exists ui_reviews_append_only on public.ui_reviews;
create trigger ui_reviews_append_only before update or delete on public.ui_reviews
  for each row execute function public.admin_actions_append_only();

-- 8. 웹에서 막기 -----------------------------------------------------------------
alter table public.test_campaigns enable row level security;
alter table public.check_items enable row level security;
alter table public.check_results enable row level security;
alter table public.test_reviews enable row level security;
alter table public.review_sheets enable row level security;
alter table public.calibrations enable row level security;
alter table public.ui_reviews enable row level security;
revoke all on public.test_campaigns, public.check_items, public.check_results, public.test_reviews,
  public.review_sheets, public.calibrations, public.ui_reviews from anon, authenticated;
