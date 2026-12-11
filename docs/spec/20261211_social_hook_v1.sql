-- 가입은 이메일로만 받기: 카카오·Google이 새 계정을 만들지 못하게 막습니다.
-- 이미 계정에 연결한 카카오·Google 로그인과, 로그인한 뒤 연결하기는 막지 않습니다.
-- 넣는 곳과 순서: docs/spec/20261211_login_v1.md "간편 로그인으로 새 계정 막기"
-- 근거: https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook (2026-12-11 확인)

create or replace function public.hook_email_signup_only(event jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(event->'user'->'app_metadata'->>'provider', 'email') in ('kakao', 'google') then
    -- 이 문구는 apps/web/js/auth.js의 EMAIL_FIRST와 같아야 합니다.
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'EYEON_EMAIL_FIRST'));
  end if;
  return '{}'::jsonb;
end;
$$;

-- 로그인 서버(supabase_auth_admin)만 부를 수 있게 합니다.
grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_email_signup_only to supabase_auth_admin;
revoke execute on function public.hook_email_signup_only from authenticated, anon, public;
