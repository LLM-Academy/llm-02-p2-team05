-- 브랜드 이야기 공개 칸 (mock_v2_schema.sql 다음에 실행). 4sight 에는 2026-12-15에 마이그레이션으로 적용함.
-- profile 은 로그인한 사람만 읽는 칸(거래 조건 포함), public_profile 은 anon 도 읽는 칸(이야기·공정·검사·FAQ 등).
alter table public.brands add column if not exists public_profile jsonb;
alter table public.brands drop constraint if exists brands_public_profile_size;
alter table public.brands add constraint brands_public_profile_size check (public_profile is null or pg_column_size(public_profile) <= 40000);
update public.brands b set public_profile = (
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(b.profile) as t(k, v)
  where k in ('story_long','philosophy','history','factory','process','materials_policy','quality','design_team','signature_lineup','faq','quote','strengths')
) where b.profile is not null and b.public_profile is null;
grant select (public_profile) on public.brands to anon, authenticated;
