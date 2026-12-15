-- 안경원 도매몰: 제품별 문의 수 (정렬 "문의 많은 순"에 씀)
-- 실행: Supabase SQL Editor에서 한 번 실행. 여러 번 실행해도 됨.
-- 브랜드 고객층은 brands.target_ages(이미 있는 칸)를 씀. 새 브랜드 칸은 추가하지 않음.

-- 제품별 문의 수. 문의 내용은 읽지 않고, 제품 번호와 개수만 돌려줍니다.
create or replace function public.product_inquiry_counts()
returns table (item_key text, n bigint)
language sql stable security definer set search_path = public
as $$
  select i.item_key, count(*) from public.inquiries i group by i.item_key;
$$;
grant execute on function public.product_inquiry_counts() to anon, authenticated;
