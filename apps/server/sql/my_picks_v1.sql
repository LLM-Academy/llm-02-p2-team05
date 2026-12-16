-- 안경원이 "브랜드도 추천"을 읽는 길: my_picks(). match_results(match_notes_v1.sql)가 먼저 있어야 합니다.
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 실행해 둘 것: match_notes_v1.sql (match_results), shops_guard_v1.sql (has_role).
-- 설명: docs/agent/20261215_agent_master_v7.md 9절 (함수 my_picks)
--
-- 규칙
-- - match_results는 브랜드 본인만 읽는다(RLS). 안경원은 이 함수로만, 자기 줄(shop_id = 로그인한 사람)의 제품·순위·이유 한 문장만 읽는다.
-- - 점수(fit_base, interest, final)와 브랜드용 이유(reason), 브랜드 id는 돌려주지 않는다. 순위는 final 내림차순으로 매긴 것이다.
-- - 두 웹이 같은 점수를 쓰는 방식: 브랜드 웹은 final을 보고, 안경원 웹은 같은 final로 매긴 순위만 본다.

create or replace function public.my_picks() returns table (product_id text, rank int, best_want_id text, reason_shop text)
language sql stable security definer set search_path = '' as $$
  select m.product_id, (row_number() over (order by m.final desc, m.updated_at desc))::int as rank, m.best_want_id, m.reason_shop
    from public.match_results m
   where m.shop_id = (select auth.uid())
     and (select public.has_role('shop'))
   order by m.final desc, m.updated_at desc
   limit 60;
$$;
revoke all on function public.my_picks() from public, anon;
grant execute on function public.my_picks() to authenticated;
