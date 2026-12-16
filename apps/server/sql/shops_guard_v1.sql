-- 안경원 표 shops를 회원 역할로 지킵니다. Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 proposals_v1.sql(shops 표), members_v1.sql(members 표)을 실행해 두어야 합니다. shops_match_v1.sql도 먼저.
-- 설명: docs/agent/20261215_data_and_features_v2.md 0절 6번, 2-3 "읽기 범위", docs/agent/20261215_agent_master_v7.md 10절 0단계
--
-- 지금(proposals_v1.sql 63-65줄)은 로그인한 누구나 shops를 읽고(using true), 누구나 자기 줄을 만들 수 있습니다.
-- members_v1.sql 14줄에 적힌 한계(역할을 확인하지 않음)가 그대로입니다. 소개글(intro)·요구 글(want)·stock이 모두에게 읽힙니다.
--
-- 바꾸는 것
--   읽기: 본인 줄 + 브랜드 회원(members.role = 'maker')만. 안경원끼리, 역할 없는 계정, 익명 로그인은 못 읽습니다.
--   쓰기(만들기·고치기): 안경원 회원(members.role = 'shop')의 본인 줄만.
-- 바뀌지 않는 것: 칸별 쓰기 권한(grant), shops 표의 칸, proposals·inquiries 정책.
--
-- 회원 확인은 members 줄이 있는지만 봅니다 (joined_at이 비어 있는 예시·옛 계정도 members_v1.sql 4절이 옮겨 담은 줄이면 통과).
-- 약관까지 마친 회원만 허용하려면 아래 has_role의 주석 자리를 바꿉니다 [결정 필요].
-- 관리자 앱(apps/admin)은 비밀 키라 이 정책을 거치지 않습니다.

-- 1. 내가 이 역할의 회원인지. 정책에서 쓰므로 members를 직접 읽을 수 있는 security definer로 둡니다.
create or replace function public.has_role(p_role text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.members m
    where m.user_id = (select auth.uid()) and m.role = p_role
      -- and m.joined_at is not null   -- 약관까지 마친 회원만 허용하려면 이 줄의 주석을 풉니다
  )
  and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;
revoke all on function public.has_role(text) from public, anon;
grant execute on function public.has_role(text) to authenticated;

-- 2. shops 정책 바꾸기
drop policy if exists "shops: read" on public.shops;
drop policy if exists "shops: own insert" on public.shops;
drop policy if exists "shops: own update" on public.shops;

create policy "shops: read" on public.shops for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role('maker')));
create policy "shops: own insert" on public.shops for insert to authenticated
  with check (id = (select auth.uid()) and (select public.has_role('shop')));
create policy "shops: own update" on public.shops for update to authenticated
  using (id = (select auth.uid()) and (select public.has_role('shop')))
  with check (id = (select auth.uid()) and (select public.has_role('shop')));

-- 확인 (SQL Editor에서 역할을 바꿔 가며):
--   안경원 계정  : select * from public.shops;  → 본인 줄만
--   브랜드 계정  : select * from public.shops;  → 전체 (안경원 목록 화면이 이것을 씀)
--   역할 없는 계정: select * from public.shops;  → 0줄, insert는 거부
