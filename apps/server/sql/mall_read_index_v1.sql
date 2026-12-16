-- 도매몰 읽기 부하 줄이기 (2026-12-16 시간 초과 조사). Supabase 4sight SQL Editor에서 실행합니다. 다시 실행해도 됩니다.
-- 도매몰에 보이는 쪽(승인된 안경원용 페이지)만 담은 작은 색인. in_mall()과 pages 읽기 정책이 찾는 조건과 같습니다.
-- 정책·제한 시간은 바꾸지 않습니다. 지우려면:  drop index if exists public.pages_in_mall;
create index if not exists pages_in_mall on public.pages (product_id) where listing_type = 'optician' and approved_at is not null;
