-- 안경원이 확정한 매장 프로필 (B1 매장 사진 읽기 결과: 분위기, 진열, 한 줄 요약). 매장마다 1줄.
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 실행해 둘 것: proposals_v1.sql(shops 표), shops_guard_v1.sql(has_role 함수).
-- 설명: docs/agent/20261215_agent_master_v7.md 1절 B1, 9절.
--
-- 규칙
-- - 안경원은 본인 줄만 읽고 쓴다 (RLS, has_role('shop')). 브랜드는 읽지 못한다.
-- - AI가 읽은 값은 안경원이 [맞아요]를 눌러 확정한 것만 들어온다 (confirmed_at). 사진 원본은 저장하지 않는다.
-- - data는 객체이고 4000자 이하: {"vibe": [...], "display": {...}, "summary": "..."}
create table if not exists public.shop_profiles (
  shop_id uuid primary key references public.shops (id) on delete cascade,
  version int not null default 1,
  source text not null default 'photo' check (source in ('photo', 'doc', 'chips')),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and char_length(data::text) <= 4000),
  confirmed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.shop_profiles enable row level security;
revoke all on public.shop_profiles from anon, authenticated;
grant select, delete on public.shop_profiles to authenticated;
grant insert (shop_id, source, data, confirmed_at, updated_at), update (source, data, confirmed_at, updated_at) on public.shop_profiles to authenticated;
drop policy if exists "shop_profiles: own" on public.shop_profiles;
create policy "shop_profiles: own" on public.shop_profiles for all to authenticated
  using (shop_id = (select auth.uid()) and (select public.has_role('shop')))
  with check (shop_id = (select auth.uid()) and (select public.has_role('shop')));
