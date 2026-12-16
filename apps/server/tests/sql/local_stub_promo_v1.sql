-- 로컬 시험용: promo_v1.sql 전체(그룹·매칭 표가 줄줄이 필요함) 대신 chat_v1.sql이 읽는 칸만 가진 promo_docs.
create table if not exists public.promo_docs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references auth.users (id) on delete cascade
);
