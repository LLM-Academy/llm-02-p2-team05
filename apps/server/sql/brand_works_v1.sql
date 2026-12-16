-- 브랜드 웹의 작업 저장: 브랜드 정보, 제품, 상세페이지, 카탈로그, 보내기 준비를 계정마다 자동으로 저장합니다.
-- 설명은 docs/spec/20261216_work_autosave_v1.md. Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
--
-- 여기 있는 것은 "작업 중인 내용"이라 본인만 읽습니다. 안경원 도매몰에는 나오지 않습니다 (도매몰은 publish_product로 올린 products 표만 읽음).
-- 쓰기는 save_brand_work 하나로만 합니다. 판 번호(rev)는 서버가 정하고, 다른 기기에서 먼저 바꾼 제품은 덮어쓰지 않고 알려 줍니다.
-- body는 jsonb가 아니라 json입니다. jsonb는 칸 순서를 바꾸는데, 웹의 승인 기록(okPage)이 칸 순서까지 비교하기 때문입니다.

-- 1. 표 ------------------------------------------------------------------
create table if not exists public.brand_works (
  user_id uuid primary key references auth.users (id) on delete cascade,
  body json not null,
  rev integer not null default 1,
  updated_at timestamptz not null default now()
);
create table if not exists public.brand_work_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  id uuid not null, -- 브랜드 웹의 제품 번호. 도매몰에 올리면 products.id와 같습니다
  body json not null,
  rev integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.brand_works enable row level security;
alter table public.brand_work_items enable row level security;
revoke all on public.brand_works, public.brand_work_items from anon, authenticated;
grant select on public.brand_works, public.brand_work_items to authenticated;
drop policy if exists "brand_works: own read" on public.brand_works;
create policy "brand_works: own read" on public.brand_works for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "brand_work_items: own read" on public.brand_work_items;
create policy "brand_work_items: own read" on public.brand_work_items for select to authenticated using (user_id = (select auth.uid()));

-- 2. 저장 ------------------------------------------------------------------
-- p_work: 제품 말고 나머지 (글로 된 JSON). 바뀐 것이 없으면 null. p_rev: 웹이 마지막으로 본 판 번호 (처음이면 0)
-- p_items: [{id, rev, body}] 바뀐 제품만. p_gone: 지운 제품 번호
-- 돌려주는 값: { rev, work_conflict, items: {번호: 새 판 번호}, conflicts: [번호] }. conflicts에 든 것은 저장하지 않았습니다.
create or replace function public.save_brand_work(p_work text, p_rev integer, p_items jsonb default '[]', p_gone uuid[] default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  now_rev integer;
  work_conflict boolean := false;
  i jsonb;
  pid uuid;
  r integer;
  saved jsonb := '{}';
  conflicts jsonb := '[]';
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if jsonb_typeof(coalesce(p_items, '[]')) <> 'array' or jsonb_array_length(coalesce(p_items, '[]')) > 200 then
    raise exception 'too many items' using errcode = '22023';
  end if;
  if octet_length(p_work) > 3000000 then raise exception 'work too large' using errcode = '22023'; end if;
  -- 같은 계정의 저장이 겹치면 차례로 처리합니다 (트랜잭션이 끝나면 풀림).
  perform pg_advisory_xact_lock(hashtextextended('brand_work:' || me::text, 0));

  select w.rev into now_rev from public.brand_works w where w.user_id = me;
  if p_work is not null then
    if coalesce(now_rev, 0) <> coalesce(p_rev, 0) then
      work_conflict := true;
    else
      insert into public.brand_works as w (user_id, body) values (me, p_work::json)
      on conflict (user_id) do update set body = excluded.body, rev = w.rev + 1, updated_at = now()
      returning w.rev into now_rev;
    end if;
  end if;

  delete from public.brand_work_items x where x.user_id = me and x.id = any (coalesce(p_gone, '{}'));

  for i in select * from jsonb_array_elements(coalesce(p_items, '[]')) loop
    pid := (i ->> 'id')::uuid;
    if pid is null or i ->> 'body' is null then raise exception 'id and body are required' using errcode = '22023'; end if;
    if octet_length(i ->> 'body') > 3000000 then raise exception 'item too large' using errcode = '22023'; end if;
    select x.rev into r from public.brand_work_items x where x.user_id = me and x.id = pid;
    if found and r <> coalesce((i ->> 'rev')::integer, 0) then
      conflicts := conflicts || to_jsonb(pid);
      continue;
    end if;
    insert into public.brand_work_items as x (user_id, id, body) values (me, pid, (i ->> 'body')::json)
    on conflict (user_id, id) do update set body = excluded.body, rev = x.rev + 1, updated_at = now()
    returning x.rev into r;
    saved := saved || jsonb_build_object(pid::text, r);
  end loop;
  if (select count(*) from public.brand_work_items x where x.user_id = me) > 1000 then
    raise exception 'too many items' using errcode = '22023';
  end if;

  return jsonb_build_object('rev', coalesce(now_rev, 0), 'work_conflict', work_conflict, 'items', saved, 'conflicts', conflicts);
end $$;
revoke all on function public.save_brand_work(text, integer, jsonb, uuid[]) from public, anon;
grant execute on function public.save_brand_work(text, integer, jsonb, uuid[]) to authenticated;

-- 3. 작업 중인 사진 ------------------------------------------------------------
-- 아직 승인하지 않은 사진이라 비공개 상자에 둡니다. 경로는 <계정 번호>/<내용으로 만든 이름>.<png|jpg|webp>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('work-photos', 'work-photos', false, 10000000, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "work photos: own select" on storage.objects;
create policy "work photos: own select" on storage.objects for select to authenticated
  using (bucket_id = 'work-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "work photos: own insert" on storage.objects;
create policy "work photos: own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'work-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false));
drop policy if exists "work photos: own delete" on storage.objects;
create policy "work photos: own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'work-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
