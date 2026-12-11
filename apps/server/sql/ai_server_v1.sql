-- AI 서버 준비. Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.

-- 1. 큰 파일(PDF 등)을 잠깐 두는 곳. 본인 폴더만 쓰고, 파일마다 10MB까지.
insert into storage.buckets (id, name, public, file_size_limit)
values ('ai-uploads', 'ai-uploads', false, 10000000)
on conflict (id) do update set public = false, file_size_limit = 10000000;

drop policy if exists "ai uploads: own insert" on storage.objects;
drop policy if exists "ai uploads: own select" on storage.objects;
drop policy if exists "ai uploads: own delete" on storage.objects;
create policy "ai uploads: own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'ai-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ai uploads: own select" on storage.objects for select to authenticated
  using (bucket_id = 'ai-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ai uploads: own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'ai-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 2. 하루 사용 횟수. 정책을 만들지 않아 웹에서는 이 표를 읽거나 고칠 수 없습니다.
create table if not exists public.ai_usage (
  day date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  calls int not null default 0,
  primary key (day, user_id)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- 부를 때마다 1회 올리고 'ok', 'user'(내 횟수를 다 씀), 'all'(모두의 횟수를 다 씀)을 돌려줍니다.
create or replace function public.use_ai() returns text
language plpgsql security definer set search_path = '' as $$
declare
  per_user constant int := 100;  -- 한 사람이 하루에 [결정 필요]
  per_all constant int := 500;   -- 모두 합쳐 하루에 [결정 필요]
  me uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
  mine int;
  total int;
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  insert into public.ai_usage as u (day, user_id, calls) values (today, me, 1)
  on conflict (day, user_id) do update set calls = u.calls + 1
  returning u.calls into mine;
  if mine > per_user then return 'user'; end if;
  select sum(least(calls, per_user)) into total from public.ai_usage where day = today;
  if total > per_all then return 'all'; end if;
  return 'ok';
end $$;
revoke execute on function public.use_ai() from public, anon;
grant execute on function public.use_ai() to authenticated;
