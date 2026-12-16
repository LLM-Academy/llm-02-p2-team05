-- 홍보 기획안 (F2 2단계: A5 promo_plan). 설계: docs/agent/20261215_agent_master_v7.md 9절, 데이터 확정표 2-5
-- 적용 전제: products_v1.sql (products 표). 적용 순서: 이 파일 → ai_calls_v7.sql
-- 기획안은 제품 하나·종류(detail)마다 판(version)으로 쌓습니다. 읽기는 본인 줄만, 쓰기는 함수로만 (웹에서 직접 쓰기 불가).

create table if not exists public.promo_briefs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  kind text not null default 'detail' check (kind in ('detail', 'catalog', 'mail')),
  version integer not null check (version >= 1),
  brief jsonb not null check (jsonb_typeof(brief) = 'object' and pg_column_size(brief) <= 4000),
  source text not null default 'ai' check (source in ('ai', 'fallback', 'edited')),
  created_at timestamptz not null default now(),
  unique (product_id, kind, version)
);
create index if not exists promo_briefs_brand on public.promo_briefs (brand_id, created_at desc);

alter table public.promo_briefs enable row level security;
revoke all on public.promo_briefs from anon, authenticated;
grant select on public.promo_briefs to authenticated;
drop policy if exists "promo_briefs: own read" on public.promo_briefs;
create policy "promo_briefs: own read" on public.promo_briefs for select to authenticated using (brand_id = (select auth.uid()));

-- 승인(올리기) 뒤 웹이 부릅니다. 내 제품에만, 다음 판 번호로 쌓고 오래된 판은 10개만 남깁니다.
create or replace function public.save_promo_brief(p_product uuid, p_kind text, p_brief jsonb, p_source text default 'ai') returns integer
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v integer;
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if p_kind not in ('detail', 'catalog', 'mail') or p_source not in ('ai', 'fallback', 'edited') then
    raise exception 'bad kind or source' using errcode = '22023';
  end if;
  if jsonb_typeof(p_brief) is distinct from 'object' or pg_column_size(p_brief) > 4000 then
    raise exception 'brief must be a small object' using errcode = '22023';
  end if;
  if not exists (select 1 from public.products x where x.id = p_product and x.brand_id = me) then
    raise exception 'not your product' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_product::text || p_kind, 0));
  select coalesce(max(b.version), 0) + 1 into v from public.promo_briefs b where b.product_id = p_product and b.kind = p_kind;
  insert into public.promo_briefs (brand_id, product_id, kind, version, brief, source) values (me, p_product, p_kind, v, p_brief, p_source);
  delete from public.promo_briefs b where b.product_id = p_product and b.kind = p_kind and b.version <= v - 10;
  return v;
end $$;
revoke execute on function public.save_promo_brief(uuid, text, jsonb, text) from public, anon;
grant execute on function public.save_promo_brief(uuid, text, jsonb, text) to authenticated;

-- 확인 (적용 뒤)
-- select relrowsecurity from pg_class where oid = 'public.promo_briefs'::regclass;
-- select proname from pg_proc where proname = 'save_promo_brief';
