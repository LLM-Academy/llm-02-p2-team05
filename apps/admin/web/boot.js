// 시작: 초대·재설정 링크(?set-password=1)면 비밀번호 정하기, 아니면 로그인 세션을 보고 들어갑니다.
"use strict";
// 로그인 확인(서버 두 번 왕복)을 기다리는 동안 빈 화면이 보이지 않게, 로그인한 적이 있으면 화면 틀(메뉴·홈 틀)을 먼저 보여 줍니다.
// 로그인 정보가 없거나 확인에 실패하면 show()가 다시 숨기고 로그인 화면을 보여 줍니다.
const hadLogin = () => { try { return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch { return false; } };
(function boot() {
  const link = new URLSearchParams(location.search).get("set-password");
  if (!link && (CFG.loginOff || hadLogin())) { buildMenu(); $("#app").hidden = false; $("#menu").hidden = false; }
  if (CFG.loginOff) { enter(); return; }
  if (!sb) { showLogin("관리자 앱에 SUPABASE_URL·SUPABASE_PUBLISHABLE_KEY가 없습니다."); return; }
  if (new URLSearchParams(location.search).get("set-password")) { startFromLink(); return; }
  sb.auth.getSession().then(({ data }) => (data.session ? enter() : showLogin()));
})();
