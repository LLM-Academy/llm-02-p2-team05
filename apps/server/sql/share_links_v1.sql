-- 짧은 링크: 메일에 넣는 카탈로그(#c=)·상세페이지(#b=) 링크를 짧게 만듭니다. 설명은 docs/spec/20261215_short_link_v1.md.
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
--
-- 긴 링크의 # 뒤 내용(body)을 그대로 저장하고, 번호(id)만 링크에 넣습니다: https://<웹 주소>/?s=<id>
-- 보낸 순간의 내용을 저장하므로, 나중에 카탈로그나 상세페이지를 고쳐도 이미 보낸 링크는 보낸 그대로 보입니다.
-- 표는 웹이 직접 읽거나 쓰지 못하게 막고, 함수 두 개로만 씁니다:
--   make_share_link(로그인한 사람만, 같은 사람·같은 내용이면 같은 번호를 돌려줌), open_share_link(번호를 아는 사람 누구나).
-- 번호를 모르는 사람은 목록을 볼 수 없습니다 (표를 직접 읽는 권한이 없음).
-- 한계: 로그인한 사람은 누구나 링크를 만들 수 있습니다 (브랜드인지 확인은 accounts 표를 만들면 함).

-- 1. 표 ------------------------------------------------------------------
create table if not exists public.share_links (
  id text primary key check (id ~ '^[0-9a-f]{15}$'),
  kind text not null check (kind in ('c', 'b')), -- c: 웹 카탈로그, b: 상세페이지
  body text not null check (char_length(body) between 1 and 100000),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists share_links_owner on public.share_links (owner_id, kind, md5(body));

alter table public.share_links enable row level security;
revoke all on public.share_links from anon, authenticated; -- 규칙(policy)을 두지 않아 표를 직접 읽고 쓰는 길은 닫힘

-- 2. 만들기 ----------------------------------------------------------------
-- 번호는 gen_random_uuid()의 무작위 자리 15개(16진수, 60비트)입니다. 13번째 자리는 늘 '4'라 뺍니다.
create or replace function public.make_share_link(kind text, body text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  k text;
  tries int := 0;
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다'; end if;
  if make_share_link.kind not in ('c', 'b') then raise exception '링크 종류가 맞지 않습니다'; end if;
  if char_length(make_share_link.body) not between 1 and 100000 then raise exception '링크 내용이 너무 깁니다'; end if;
  select s.id into k from public.share_links s
    where s.owner_id = auth.uid() and s.kind = make_share_link.kind and md5(s.body) = md5(make_share_link.body) and s.body = make_share_link.body
    limit 1;
  if k is not null then return k; end if;
  loop
    k := replace(gen_random_uuid()::text, '-', '');
    k := substr(k, 1, 12) || substr(k, 14, 3);
    begin
      insert into public.share_links (id, kind, body) values (k, make_share_link.kind, make_share_link.body);
      return k;
    exception when unique_violation then
      tries := tries + 1;
      if tries > 5 then raise; end if;
    end;
  end loop;
end $$;

-- 3. 열기 ------------------------------------------------------------------
create or replace function public.open_share_link(link text) returns table (kind text, body text)
language sql stable security definer set search_path = '' as $$
  select s.kind, s.body from public.share_links s where s.id = open_share_link.link
$$;

-- 4. 권한 ------------------------------------------------------------------
-- Supabase는 새 함수를 누구나 부를 수 있게 두므로 먼저 거두고 필요한 사람에게만 줍니다.
revoke all on function public.make_share_link(text, text) from public, anon;
grant execute on function public.make_share_link(text, text) to authenticated;
revoke all on function public.open_share_link(text) from public;
grant execute on function public.open_share_link(text) to anon, authenticated;
