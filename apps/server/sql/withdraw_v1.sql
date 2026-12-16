-- 회원 탈퇴 (두 웹 공통). Supabase SQL Editor에서 이 파일 전체를 한 번 실행합니다. 다시 실행해도 됩니다.
-- 순서 (두 웹의 화면이 지킵니다):
--   1. my_upload_paths()로 내 업로드 파일 목록을 받음
--   2. 브라우저가 Storage API로 그 파일을 지움 (Supabase는 storage 표를 SQL로 지우지 못하게 막아 둠)
--   3. delete_my_account('탈퇴합니다')가 계정을 지움. 남은 파일이 있으면 거부합니다.
-- auth.users를 지우면 members, brands, products, shops, proposals, conversations 등 on delete cascade 표의 내 줄이 함께 지워집니다.
-- 대화·AI 기록(ai_calls, ai_runs, agent_runs)은 user_id만 비워 남깁니다 (on delete set null).
-- 같은 계정이 두 웹 모두에서 쓰이므로 한 번 지우면 두 웹 모두에서 탈퇴됩니다.
-- [확인 필요: 실제 Supabase 프로젝트에서 storage.objects의 owner_id가 채워지는지 (chat_v1.sql 맨 아래 확인 쿼리)]

-- 내 업로드 파일 목록: [{"bucket": "...", "name": "..."}]
create or replace function public.my_upload_paths() returns jsonb
language sql security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('bucket', o.bucket_id, 'name', o.name)), '[]'::jsonb)
    from storage.objects o
   where o.owner_id = (select auth.uid())::text
      or (storage.foldername(o.name))[1] = (select auth.uid())::text;
$$;

-- 계정 삭제. 확인 문구가 맞고, 로그인한 본인이고, 남은 업로드 파일이 없을 때만 지웁니다.
create or replace function public.delete_my_account(p_confirm text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'login required' using errcode = '42501';
  end if;
  if p_confirm is distinct from '탈퇴합니다' then
    raise exception 'confirm text mismatch' using errcode = '22023';
  end if;
  if exists (
    select 1 from storage.objects o
     where o.owner_id = uid::text or (storage.foldername(o.name))[1] = uid::text
  ) then
    raise exception 'upload files remain' using errcode = 'P0001';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.my_upload_paths() from public, anon;
revoke all on function public.delete_my_account(text) from public, anon;
grant execute on function public.my_upload_paths() to authenticated;
grant execute on function public.delete_my_account(text) to authenticated;
