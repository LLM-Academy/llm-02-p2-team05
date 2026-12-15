-- 관리자 웹 팀원(아이디·역할). Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 admin_v1.sql을 실행해 두어야 합니다. 설계: docs/plan/20261215_admin_page_needs_v2.md 2절, 5-1
--
-- - 로그인 계정은 사용자 웹과 같은 auth.users를 씁니다. "관리자 웹 팀원인가, 역할은 무엇인가"만 이 표에 둡니다.
-- - 회원 표 members에 role='admin'을 더하지 않습니다. members에는 사용자가 부를 수 있는 join_site와
--   user_metadata.role을 옮겨 적는 트리거가 붙어 있어, 목록을 한 번 잘못 고치면 누구나 스스로 관리자가 될 수 있기 때문입니다.
-- - 이 표는 웹(공개 키, 로그인 토큰)에서 읽지도 쓰지도 못합니다 (정책 없음). 관리자 앱이 비밀 키로만 씁니다.
--
-- 처음 한 번 (사람이):
--   1) Supabase > Authentication > Users > Add user (팀 이메일, Auto Confirm User 켬)
--   2) 이 파일 실행
--   3) insert into public.admin_members (user_id, email, role, status) values ('<1의 id>', '<이메일>', 'owner', 'active');

-- 1. 팀원 ------------------------------------------------------------------
create table if not exists public.admin_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null check (char_length(email) <= 200),
  display_name text not null default '' check (char_length(display_name) <= 30),
  role text not null check (role in ('owner', 'reviewer', 'viewer')),        -- 관리자 · 검토자 · 보기
  status text not null default 'invited' check (status in ('invited', 'active', 'removed')),
  added_by uuid,                                                             -- 처음 한 줄은 비어 있음 (SQL로 넣음)
  added_at timestamptz not null default now(),
  last_seen_at timestamptz
);

-- 마지막 관리자(owner, active)를 빼거나 강등하거나 지우지 못하게 합니다. 화면·API 확인과 별개로 한 겹 더.
create or replace function public.admin_members_keep_owner() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.role = 'owner' and old.status = 'active'
     and (tg_op = 'DELETE' or new.role <> 'owner' or new.status <> 'active')
     and not exists (select 1 from public.admin_members m
                     where m.role = 'owner' and m.status = 'active' and m.user_id <> old.user_id) then
    raise exception '마지막 관리자는 빼거나 바꿀 수 없습니다' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists admin_members_keep_owner on public.admin_members;
create trigger admin_members_keep_owner before update or delete on public.admin_members
  for each row execute function public.admin_members_keep_owner();

alter table public.admin_members enable row level security;
revoke all on public.admin_members from anon, authenticated;

-- 2. 작업 기록에 실행자 종류와 역할 --------------------------------------------
-- person: 사람(팀원), n8n: 점검 순서 로봇, review-bot: Claude 검토 작업, actions: GitHub Actions 결과 보내기
alter table public.admin_actions add column if not exists actor_kind text not null default 'person';
alter table public.admin_actions drop constraint if exists admin_actions_actor_kind_check;
alter table public.admin_actions add constraint admin_actions_actor_kind_check
  check (actor_kind in ('person', 'n8n', 'review-bot', 'actions'));
alter table public.admin_actions add column if not exists role text check (role is null or role in ('owner', 'reviewer', 'viewer'));
