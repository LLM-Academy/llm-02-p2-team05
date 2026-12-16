-- 도매몰 브랜드 정렬용: 브랜드 웹 가입 날짜만 읽게 합니다 (members.role = 'maker'의 joined_at).
-- 이름·연락처·이메일 같은 정보는 주지 않고, 브랜드 id와 가입 날짜만 돌려줍니다.
-- 도매몰(apps/optical/js/products_db.js)이 부르고, mall.js의 브랜드 "최근 등록 순"에 씁니다.
-- Supabase SQL 편집기에서 한 번 실행해야 합니다. 실행 전에는 가입 날짜를 못 읽어 최근 등록 순이 추천순과 같게 보입니다.

create or replace function public.brand_joined_dates()
returns table (brand_id uuid, joined_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.user_id, m.joined_at
  from public.members m
  where m.role = 'maker' and m.joined_at is not null
$$;

revoke all on function public.brand_joined_dates() from public;
grant execute on function public.brand_joined_dates() to anon, authenticated;
