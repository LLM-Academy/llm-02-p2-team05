-- 안경원 AI 맞춤 추천(B6) 결과 보관: 찾는 안경 카드마다 맞는 안경, 이유, 근거.
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 실행해 둘 것: shop_wants_v1.sql(shop_wants 표), shops_guard_v1.sql(has_role 함수).
-- 설명: docs/agent/20261215_agent_master_v7.md 1절 B6, 7-1, 9절
--
-- 규칙
-- - 안경원은 본인 줄만 읽고 쓴다 (RLS, has_role('shop')). 브랜드는 읽지 못한다.
-- - AI는 입력(카드, 매장 정보, 도매몰 안경 값)이 바뀌었을 때와 [다시 추천]에서만 부르고, 그 사이에는 이 표의 저장본을 보여 준다 (input_hash).
-- - 결과는 카드가 바뀔 때마다 통째로 바뀌므로 화면이 지우고 다시 넣는다 (매장 전체 한 번에).
-- - product_id는 도매몰 안경의 번호를 글자로 그대로 둔다 (제품 표가 지워져도 저장본이 깨지지 않게 외래키는 걸지 않음).
create table if not exists public.shop_picks (
  id bigint generated always as identity primary key,
  shop_id uuid not null references public.shops (id) on delete cascade,
  want_id uuid not null references public.shop_wants (id) on delete cascade,
  product_id text check (product_id is null or char_length(product_id) between 1 and 60),  -- 비어 있으면 "맞는 안경 없음" 줄 (none_reason)
  rank int check (rank is null or rank between 1 and 6),
  reason text not null default '' check (char_length(reason) <= 200),
  evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array' and char_length(evidence::text) <= 2000),
  unknown text not null default '' check (char_length(unknown) <= 120),
  none_reason text not null default '' check (char_length(none_reason) <= 120),
  source text not null default 'ai' check (source in ('ai', 'fallback')),
  checked boolean not null default false,
  input_hash text not null check (char_length(input_hash) between 1 and 80),
  created_at timestamptz not null default now()
);
create index if not exists shop_picks_shop on public.shop_picks (shop_id, want_id, rank);
alter table public.shop_picks enable row level security;
revoke all on public.shop_picks from anon, authenticated;
grant select, delete on public.shop_picks to authenticated;
grant insert (shop_id, want_id, product_id, rank, reason, evidence, unknown, none_reason, source, checked, input_hash) on public.shop_picks to authenticated;
drop policy if exists "shop_picks: own" on public.shop_picks;
create policy "shop_picks: own" on public.shop_picks for all to authenticated
  using (shop_id = (select auth.uid()) and (select public.has_role('shop')))
  with check (shop_id = (select auth.uid()) and (select public.has_role('shop')));
