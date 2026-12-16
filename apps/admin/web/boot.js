// 시작: 초대·재설정 링크(?set-password=1)면 비밀번호 정하기, 아니면 로그인 세션을 보고 들어갑니다.
"use strict";
(function boot() {
  if (CFG.loginOff) { enter(); return; }
  if (!sb) { showLogin("관리자 앱에 SUPABASE_URL·SUPABASE_PUBLISHABLE_KEY가 없습니다."); return; }
  if (new URLSearchParams(location.search).get("set-password")) { startFromLink(); return; }
  sb.auth.getSession().then(({ data }) => (data.session ? enter() : showLogin()));
})();
