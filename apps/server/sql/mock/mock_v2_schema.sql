-- 목업 데이터 v2 (2026-12-15): 긴 글을 담기 위한 칸 변경.
-- 대상: Supabase 4sight. 먼저 products_v1.sql, db_data_v1 마이그레이션이 적용돼 있어야 합니다. 다시 실행해도 됩니다.
-- 바꾸는 것:
--   1) brands.story 400자 제한 → 6000자 (브랜드 이야기를 길게 쓰기 위해)
--   2) brands.profile (jsonb) 새 칸: 공장·공정·품질·거래 조건·FAQ 등 구조화된 긴 소개
--   3) products 의 반품·보증·재주문·렌즈 안내 글자 수 제한을 2000자로 (원래 300·200자)
-- 되돌리기: 제한을 다시 거는 것은 긴 글이 들어 있으면 실패하므로, 목업 브랜드(attr_src._batch = 'mock_v2')를 먼저 지웁니다.

alter table public.brands add column if not exists profile jsonb;
alter table public.brands drop constraint if exists brands_profile_size;
alter table public.brands add constraint brands_profile_size check (profile is null or pg_column_size(profile) <= 60000);

do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass::text as t, c.conname, pg_get_constraintdef(c.oid) as d
    from pg_constraint c
    where c.contype = 'c' and c.conrelid in ('public.brands'::regclass, 'public.products'::regclass)
      and (pg_get_constraintdef(c.oid) like '%char_length(story)%'
        or pg_get_constraintdef(c.oid) like '%char_length(return_policy)%'
        or pg_get_constraintdef(c.oid) like '%char_length(warranty)%'
        or pg_get_constraintdef(c.oid) like '%char_length(reorder_parts)%'
        or pg_get_constraintdef(c.oid) like '%char_length(lens_info)%')
  loop
    execute format('alter table %s drop constraint %I', r.t, r.conname);
  end loop;
end $$;

alter table public.brands add constraint brands_story_len check (char_length(story) <= 6000);
alter table public.products add constraint products_return_policy_len check (char_length(return_policy) <= 2000);
alter table public.products add constraint products_warranty_len check (char_length(warranty) <= 2000);
alter table public.products add constraint products_reorder_parts_len check (char_length(reorder_parts) <= 2000);
alter table public.products add constraint products_lens_info_len check (char_length(lens_info) <= 2000);

-- 4) brands.profile 은 로그인한 사람(안경원·브랜드)만 읽습니다. 거래 조건이 들어 있어 비로그인(anon)에는 열지 않습니다.
--    (brands 는 칸마다 읽기 권한을 따로 줍니다. 새 칸은 이 줄이 있어야 읽힙니다.)
grant select (profile) on public.brands to authenticated;
