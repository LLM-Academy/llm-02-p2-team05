-- 사이트별 회원 표 members: 같은 이메일(같은 로그인 계정)로 브랜드 웹과 안경원 웹에 따로 가입합니다.
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- products_v1.sql을 먼저 실행해야 합니다 (옮겨 담을 때 brands를 읽습니다).
-- 설명: docs/spec/20261211_login_v1.md "사이트별 가입"
--
-- - 로그인(이메일·비밀번호, 카카오·Google 연결)은 auth.users 하나를 두 웹이 같이 씁니다.
-- - 가입(약관 동의 시각, 소식 받기)과 업체 정보(선택)는 사이트마다 한 줄씩 둡니다. 키: (user_id, role)
--   role = 'maker': 브랜드 웹(apps/web), role = 'shop': 안경원 웹(apps/optical)
-- - 웹은 이 표에 직접 쓰지 못하고 join_site(가입), save_member(업체 정보 고치기) 함수로만 씁니다. 읽기는 자기 줄만 됩니다 (연락처가 있음).
-- - 예전에는 가입 정보를 계정의 user_metadata(role, biz, news, joined)에 적었습니다. 두 웹이 한 곳에 써서
--   한 사이트에 가입하면 다른 사이트의 상호가 덮이므로 여기로 옮깁니다. user_metadata의 그 값은 더 쓰지 않습니다.
--   (안경원의 추천 기준 user_metadata.shop은 안경원만 쓰므로 그대로 둡니다.)
--
-- 한계 [결정 필요]: 아직 shops·proposals·publish_product가 members를 확인하지 않습니다.
-- 확인하게 바꾸면 안경원 회원이 아닌 계정이 매장을 만들거나, 브랜드 회원이 아닌 계정이 제안·제품을 올리는 일을 막을 수 있습니다.

-- 1. 표 ------------------------------------------------------------------
create table if not exists public.members (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('shop', 'maker')),
  name text not null default '' check (char_length(name) <= 60),     -- 상호 (안경원 이름 또는 브랜드 이름)
  person text not null default '' check (char_length(person) <= 60), -- 담당자 이름
  phone text not null default '' check (char_length(phone) <= 60),
  area text not null default '' check (char_length(area) <= 60),
  news boolean not null default false,                               -- 소식 받기 (선택 약관)
  joined_at timestamptz,          -- 약관에 동의하고 이 사이트 가입을 마친 때. 비어 있으면 예전·예시 계정이라 웹이 "가입 마무리"를 보여 줌
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.members enable row level security;
revoke all on public.members from anon, authenticated;
grant select on public.members to authenticated;
drop policy if exists "members: own read" on public.members;
create policy "members: own read" on public.members for select to authenticated using (user_id = (select auth.uid()));

-- 2. 가입하기, 업체 정보 고치기 ---------------------------------------------------
-- 가입은 이메일·비밀번호·약관 동의만 받습니다. 업체 정보(상호, 담당자, 연락처, 지역)는 가입 뒤에 필요할 때 따로 적고, 비어 있어도 됩니다.
-- (안경원 이름은 브랜드가 보는 안경원 목록 shops에 필요해서, 안경원 웹이 "내 매장 정보"를 저장할 때 받아 shops에 올립니다.)

-- 가입하기: 로그인한 본인을 그 사이트 회원으로 만듭니다. 약관에 동의하고 부르며, 처음 부를 때가 가입(joined_at)입니다.
create or replace function public.join_site(p_role text, p_news boolean default false) returns public.members
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r public.members;
begin
  if uid is null then raise exception '로그인해야 가입할 수 있습니다.' using errcode = '42501'; end if;
  if p_role is null or p_role not in ('shop', 'maker') then raise exception '가입할 곳이 맞지 않습니다.' using errcode = '22023'; end if;
  insert into public.members as m (user_id, role, news, joined_at) values (uid, p_role, coalesce(p_news, false), now())
  on conflict (user_id, role) do update set news = excluded.news, joined_at = coalesce(m.joined_at, now()), updated_at = now()
  returning * into r;
  return r;
end $$;
revoke all on function public.join_site(text, boolean) from public, anon;
grant execute on function public.join_site(text, boolean) to authenticated;

-- 업체 정보 고치기: 가입을 마친 본인 줄만 고칩니다. p_biz는 웹의 업체 정보 칸 그대로 { shopName, person, phone, area }, 빈칸 허용
create or replace function public.save_member(p_role text, p_biz jsonb, p_news boolean default null) returns public.members
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); b jsonb := coalesce(p_biz, '{}'::jsonb); r public.members;
begin
  if uid is null then raise exception '로그인해야 고칠 수 있습니다.' using errcode = '42501'; end if;
  update public.members set
    name = left(btrim(coalesce(b ->> 'shopName', name)), 60), person = left(btrim(coalesce(b ->> 'person', person)), 60),
    phone = left(btrim(coalesce(b ->> 'phone', phone)), 60), area = left(btrim(coalesce(b ->> 'area', area)), 60),
    news = coalesce(p_news, news), updated_at = now()
  where user_id = uid and role = p_role and joined_at is not null
  returning * into r;
  if r.user_id is null then raise exception '이 사이트에 가입한 뒤에 고칠 수 있습니다.' using errcode = '42501'; end if;
  return r;
end $$;
revoke all on function public.save_member(text, jsonb, boolean) from public, anon;
grant execute on function public.save_member(text, jsonb, boolean) to authenticated;

-- 3. 관리자 앱이 만드는 시험 계정 ----------------------------------------------------
-- apps/admin(시험 데이터 넣기)은 Supabase 관리 API로 계정을 만들면서 user_metadata에 role·biz·joined를 함께 넣습니다.
-- 그 계정도 바로 회원으로 쓰이게, 계정이 처음 생길 때 한 번만 옮겨 적습니다. 웹 가입은 빈 계정부터 만들므로 여기에 걸리지 않습니다.
create or replace function public.members_from_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if m ->> 'role' in ('shop', 'maker') then
    insert into public.members (user_id, role, name, person, phone, area, news, joined_at)
    values (new.id, m ->> 'role', left(coalesce(m -> 'biz' ->> 'shopName', ''), 60), left(coalesce(m -> 'biz' ->> 'person', ''), 60),
      left(coalesce(m -> 'biz' ->> 'phone', ''), 60), left(coalesce(m -> 'biz' ->> 'area', ''), 60), coalesce(m -> 'news' = 'true'::jsonb, false),
      case when m ->> 'joined' ~ '^\d{4}-\d{2}-\d{2}' then (m ->> 'joined')::timestamptz end)
    on conflict (user_id, role) do nothing;
  end if;
  return new;
exception when others then
  raise warning 'members 기록 실패 (%): %', new.id, sqlerrm; -- 계정 만들기는 막지 않음
  return new;
end $$;
revoke all on function public.members_from_new_user() from public, anon, authenticated;
drop trigger if exists members_from_new_user on auth.users;
create trigger members_from_new_user after insert on auth.users for each row execute function public.members_from_new_user();

-- 4. 이미 있는 계정 옮겨 담기 (다시 실행해도 있는 줄은 그대로) ------------------------------
-- user_metadata에 role이 있는 계정: 그 역할로. joined가 있으면 가입을 마친 것으로, 없으면 예시·예전 계정(joined_at 비움)
insert into public.members (user_id, role, name, person, phone, area, news, joined_at)
select u.id, m ->> 'role',
  left(coalesce(m -> 'biz' ->> 'shopName', ''), 60), left(coalesce(m -> 'biz' ->> 'person', ''), 60),
  left(coalesce(m -> 'biz' ->> 'phone', ''), 60), left(coalesce(m -> 'biz' ->> 'area', ''), 60),
  coalesce(m -> 'news' = 'true'::jsonb, false),
  case when m ->> 'joined' ~ '^\d{4}-\d{2}-\d{2}' then (m ->> 'joined')::timestamptz end
from auth.users u, lateral (select coalesce(u.raw_user_meta_data, '{}'::jsonb) as m) x
where m ->> 'role' in ('shop', 'maker')
on conflict (user_id, role) do nothing;
-- role이 없지만 brands에 있는 계정(예시·시험 브랜드): 브랜드 회원으로, 가입은 마치지 않은 상태
insert into public.members (user_id, role, name)
select b.id, 'maker', left(b.name, 60) from public.brands b join auth.users u on u.id = b.id
on conflict (user_id, role) do nothing;
