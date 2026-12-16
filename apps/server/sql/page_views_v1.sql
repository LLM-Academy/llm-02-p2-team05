-- 화면 방문 기록 (어느 화면에 사람이 많이 가는지). Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 한 줄 = 화면 하나를 연 것. 브랜드 웹(web)과 안경원 웹(optical)의 track.js가 화면이 바뀔 때 track_view()를 부릅니다.
-- 사람을 알아보는 값은 담지 않습니다: 로그인 id·이메일 없이, 탭을 닫으면 사라지는 임의 번호(session)만 둡니다. 사용자가 넣은 글도 담지 않습니다.
-- 읽는 곳: 관리자 앱(apps/admin) 첫 화면 (비밀 키로). 오래된 줄은 관리자 앱 데이터 > 정리("오래된 AI 호출·실행·화면 방문 기록")에서 AI 기록과 함께 지웁니다.

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),             -- 서버가 정함
  app text not null check (app in ('web', 'optical')),
  screen text not null check (char_length(screen) between 1 and 40 and screen ~ '^[a-z0-9_-]+$'),
  session text not null check (char_length(session) between 8 and 36)
);
create index if not exists page_views_at on public.page_views (at desc);
create index if not exists page_views_screen on public.page_views (app, screen, at desc);

-- 웹에서는 읽거나 고칠 수 없습니다. 쓰기는 아래 함수로만.
alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;

-- 방문 하나 남기기. 로그인하지 않아도 부를 수 있습니다.
-- 한계: 누구나 불러 가짜 줄을 넣을 수 있습니다. 그래서 같은 session은 1시간에 120줄까지만 받고, 화면 이름은 모양만 맞으면 받습니다.
-- (통계용이라 정확한 인원이 아니라 "어디가 많이 열리나"의 경향으로 봅니다.)
create or replace function public.track_view(p_app text, p_screen text, p_session text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_app not in ('web', 'optical') or p_screen !~ '^[a-z0-9_-]{1,40}$' or char_length(coalesce(p_session, '')) not between 8 and 36 then
    return;  -- 모양이 틀리면 조용히 버림 (화면을 막지 않으려고 오류를 내지 않음)
  end if;
  if (select count(*) from public.page_views where session = p_session and at > now() - interval '1 hour') >= 120 then
    return;
  end if;
  insert into public.page_views (app, screen, session) values (p_app, p_screen, p_session);
end $$;
revoke all on function public.track_view(text, text, text) from public;
grant execute on function public.track_view(text, text, text) to anon, authenticated;
