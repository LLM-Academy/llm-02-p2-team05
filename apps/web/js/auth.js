// 로그인 (Supabase Auth). 비밀번호와 계정은 Supabase가 맡고, 이 코드는 저장하지 않습니다.
// 여기의 화면 막기와 역할 구분은 안내용입니다. 서버·DB를 붙일 때는 그쪽에서 다시 확인해야 합니다.
const authOn = !!(AUTH_CONFIG.url && AUTH_CONFIG.key);
const PUBLIC = ["home", "about", "signup"]; // 로그인 없이 보는 화면
const back = new URLSearchParams(location.search + "&" + location.hash.slice(1));
const returned = back.has("code") || back.has("error"); // 카카오·Google이나 확인 메일에서 돌아왔는지
let sb = null, USER = null, afterDemo = false;
const SOCIAL = ["google", "kakao"];
let social = authOn ? [] : SOCIAL; // 보여 줄 간편 로그인 버튼. 시안에서는 모두

const role = () => USER?.user_metadata?.role;
const saveKey = () => !authOn ? SAVE : USER ? `${SAVE}:${USER.id}` : null; // 계정마다 따로 저장. 로그인 전에는 저장하지 않음
const wantsLogin = () => authOn && !USER;

// 보려는 화면 대신 보여 줄 화면. 그대로 봐도 되면 null
function gate(screen) {
  if (!authOn || shared || demo || PUBLIC.includes(screen)) return null;
  if (!USER) return "signup";
  if (!role()) return "role";
  return role() === "shop" ? "retail" : null;
}

const AUTH_ERROR = {
  invalid_credentials: "이메일이나 비밀번호가 맞지 않습니다.",
  user_already_exists: "이미 가입된 이메일입니다. 로그인해 주세요.",
  email_exists: "이미 가입된 이메일입니다. 로그인해 주세요.",
  otp_expired: "인증번호가 맞지 않거나 시간이 지났습니다. 다시 확인해 주세요.",
  weak_password: "더 안전한 비밀번호를 정해 주세요.",
  email_address_invalid: "사용할 수 없는 이메일 주소입니다.",
  email_address_not_authorized: "지금은 이 주소로 확인 메일을 보낼 수 없습니다. 팀에 알려 주세요.",
  same_password: "지금 쓰는 비밀번호와 같습니다. 다른 비밀번호를 정해 주세요.",
  session_not_found: "시간이 지나 다시 확인해야 합니다. 비밀번호 찾기에서 인증번호를 다시 받아 주세요.",
  over_email_send_rate_limit: "메일을 너무 많이 보냈습니다. 잠시 뒤 다시 시도해 주세요.",
  over_request_rate_limit: "너무 여러 번 시도했습니다. 잠시 뒤 다시 시도해 주세요.",
};
const authText = (e) => AUTH_ERROR[e?.code] || "로그인 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
function signupError(text) { sError = text; look("signup"); }

// 이메일 가입·로그인. 성공하면 onUser()가 다음 화면으로 보냅니다.
async function emailAuth(mode, email, password, userRole) {
  if (!sb) return signupError(authText());
  try {
    const { data, error } = mode === "signup"
      ? await sb.auth.signUp({ email, password, options: { data: { role: userRole }, emailRedirectTo: location.origin + location.pathname } })
      : await sb.auth.signInWithPassword({ email, password });
    if (error?.code === "email_not_confirmed") { sMode = "code"; return resendCode(); } // 인증을 안 끝낸 계정이면 번호를 새로 보냄
    if (error) return signupError(authText(error));
    if (data.session) return;
    // 확인 메일이 켜져 있으면 이미 있는 이메일도 오류 없이 빈 identities로 옵니다.
    if (data.user?.identities?.length === 0) return signupError(AUTH_ERROR.user_already_exists);
    sMode = "code"; signupError("");
  } catch { signupError(authText()); }
}

// 메일로 받은 인증번호를 확인합니다. 맞으면 로그인되고 onAuthStateChange가 다음 화면으로 보냅니다.
// (가입은 작업실, 비밀번호 찾기는 PASSWORD_RECOVERY를 받아 새 비밀번호 화면)
async function checkCode(token) {
  if (!sb) return signupError(authText());
  try {
    const { error } = await sb.auth.verifyOtp({ email: sEmail, token, type: sMode === "sent" ? "recovery" : "email" });
    if (error) signupError(authText(error));
  } catch { signupError(authText()); }
}

async function resendCode() {
  if (!sb) return signupError(authText());
  try {
    const { error } = sMode === "sent" ? await sb.auth.resetPasswordForEmail(sEmail)
      : await sb.auth.resend({ type: "signup", email: sEmail });
    if (error) return signupError(authText(error));
    sInfo = "인증번호를 새로 보냈습니다. 가장 최근 메일의 번호를 적어 주세요."; signupError("");
  } catch { signupError(authText()); }
}

// 비밀번호 찾기: 인증번호 메일을 보냅니다. 가입하지 않은 이메일이어도 Supabase는 똑같이 답합니다.
async function sendReset(email) {
  if (!sb) return signupError(authText());
  try {
    const { error } = await sb.auth.resetPasswordForEmail(email);
    if (error) return signupError(authText(error));
    sMode = "sent"; signupError("");
  } catch { signupError(authText()); }
}

// 인증번호를 확인한 뒤 새 비밀번호를 저장합니다.
async function saveNewPassword(password) {
  if (!sb || !USER) return signupError(AUTH_ERROR.session_not_found);
  try {
    const { error } = await sb.auth.updateUser({ password });
    if (error) return signupError(authText(error));
    await sb.auth.signOut({ scope: "others" }); // 다른 기기에 남아 있는 로그인을 끊음
    sMode = "changed"; signupError("");
  } catch { signupError(authText()); }
}

async function socialAuth(provider) {
  if (!sb || !SOCIAL.includes(provider)) return signupError(authText());
  const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } });
  if (error) signupError(authText(error));
}

async function chooseRole(value) {
  if (!USER) return look("signup");
  const { data, error } = await sb.auth.updateUser({ data: { role: value } });
  if (error) { sError = "역할을 저장하지 못했습니다. 다시 눌러 주세요."; return look("role"); }
  USER = data.user; sError = "";
  afterLogin();
}

async function logout() {
  if (sb) await sb.auth.signOut({ scope: "local" }); // 이 기기에서만 로그아웃
  onUser(null);
}

// 로그인한 사람이 바뀔 때마다 부릅니다. 탭을 다시 열 때도 같은 사람으로 여러 번 불립니다.
function onUser(user) {
  const before = USER?.id;
  USER = user || null;
  if (before === USER?.id) return;
  if (USER) adoptOldWork();
  loadDB(); // 앞사람의 작업이 화면에 남지 않게 새로 읽음
  brandThenNew = false; sError = "";
  if (!USER) { afterDemo = false; sMode = "login"; return look("home"); }
  if (afterDemo) { afterDemo = false; return fillExample(); }
  if (before || view === "signup" || returned) return afterLogin();
  render();
}

// 로그인이 생기기 전에 이 브라우저에서 하던 작업은 처음 로그인한 계정으로 옮깁니다.
function adoptOldWork() {
  try {
    const old = localStorage.getItem(SAVE) || null;
    if (!old || localStorage.getItem(saveKey())) return;
    localStorage.setItem(saveKey(), old);
    localStorage.removeItem(SAVE);
  } catch { /* 저장 공간이 모자라면 원래 것을 그대로 둠 */ }
}

// Supabase에서 켜 둔 간편 로그인을 알아봅니다. 실패하면 버튼 없이 이메일만 씁니다.
async function loadSocial() {
  try {
    const r = await fetch(`${AUTH_CONFIG.url}/auth/v1/settings`, { headers: { apikey: AUTH_CONFIG.key } });
    const on = (await r.json()).external || {};
    social = SOCIAL.filter((k) => on[k]);
    showSocial(); // 이미 가입 화면을 보고 있으면 적던 내용은 두고 버튼만 보여 줌
  } catch { /* 이메일만 */ }
}
function showSocial() {
  document.querySelectorAll("[data-sns]").forEach((b) => { b.hidden = !social.includes(b.dataset.sns); });
  const box = document.querySelector("#social");
  if (box) box.hidden = !social.length;
}

// 페이지를 열 때 한 번 부름
function startAuth() {
  if (!authOn || shared || demo) return;
  if (!window.supabase) return;
  sb = window.supabase.createClient(AUTH_CONFIG.url, AUTH_CONFIG.key, { auth: { flowType: "pkce" } });
  loadSocial();
  // 이 안에서는 다른 sb.auth 함수를 기다리면 안 됩니다 (Supabase 안내: 서로 기다리다 멈춤).
  sb.auth.onAuthStateChange((event, session) => {
    onUser(session?.user);
    if (event === "PASSWORD_RECOVERY") { sMode = "newpw"; signupError(""); } // 비밀번호 찾기의 인증번호가 맞음
    if (event !== "INITIAL_SESSION" || !returned) return;
    history.replaceState(null, "", location.pathname);
    if (!USER) {
      sMode = "login";
      signupError(back.get("error_code") === "otp_expired"
        ? "메일 링크가 만료됐거나 이미 쓴 링크입니다. 메일을 다시 받아 주세요."
        : "로그인을 마치지 못했습니다. 다시 시도해 주세요. 메일 링크는 메일을 요청한 브라우저에서 열어야 합니다.");
    }
  });
}
