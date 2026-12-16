-- 내 컴퓨터의 빈 Postgres에서 SQL을 시험하기 위한 Supabase 흉내 (운영 DB에는 실행하지 않음).
-- 실행 순서 (저장소 맨 위에서, Docker가 켜져 있어야 함):
--   docker run -d --name chatpg -e POSTGRES_PASSWORD=pw -p 55432:5432 postgres:17
--   cat apps/server/tests/sql/local_stub_v1.sql apps/server/sql/proposals_v1.sql apps/server/sql/products_v1.sql apps/server/sql/members_v1.sql apps/server/sql/shops_guard_v1.sql \
--       apps/server/tests/sql/local_stub_promo_v1.sql apps/server/sql/chat_v1.sql | docker exec -i chatpg psql -U postgres -v ON_ERROR_STOP=1
--   cat apps/server/tests/sql/chat_v1_check.sql | docker exec -i chatpg psql -U postgres -v ON_ERROR_STOP=1
-- 끝나면: docker rm -f chatpg

create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}', created_at timestamptz default now(), is_anonymous boolean default false);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif((coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb) ->> 'sub', '')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid(), auth.jwt() to anon, authenticated;

create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text, owner_id text, created_at timestamptz default now());
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language plpgsql immutable as $$
declare _parts text[];
begin
  select string_to_array(name, '/') into _parts;
  return _parts[1:array_length(_parts, 1) - 1];
end $$;
grant usage on schema storage to authenticated;
grant select, insert on storage.objects to authenticated;
grant select on storage.buckets to authenticated;
