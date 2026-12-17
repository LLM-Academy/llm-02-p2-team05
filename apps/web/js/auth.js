// 로그인 (Supabase Auth). 비밀번호와 계정은 Supabase가 맡고, 이 코드는 저장하지 않습니다.
// 여기의 화면 막기와 역할 구분은 안내용입니다. 서버·DB를 붙일 때는 그쪽에서 다시 확인해야 합니다.
const authOn = !!(AUTH_CONFIG.url && AUTH_CONFIG.key);
const PUBLIC = ["home", "about", "signup"]; // 로그인 없이 보는 화면
const back = new URLSearchParams(location.search + "&" + location.hash.slice(1));
const returned = back.has("code") || back.has("error"); // 카카오·Google이나 확인 메일에서 돌아왔는지
let sb = null, USER = null, afterDemo = false, guestExample = false, mockEmail = "";
// 시안 로그인 상태는 새로고침 뒤에도 이어집니다 (인사말이 저장된 이메일을 쓰므로 헤더도 같은 기준)
let mockIn = !authOn && (() => { try { return !!localStorage.getItem("eyeon-mock-email"); } catch { return false; } })(); // mockIn: Supabase 없이 시안에서 로그인한 것처럼 연 상태
const inAccount = () => !!USER || mockIn; // 로그인한 상태: 내 작업실·계정 관리를 보임 // guestExample: 로그인 없이 예시로 연 흐름 (저장하지 않음)
const SOCIAL = ["google", "kakao"];
let social = authOn ? [] : SOCIAL; // 보여 줄 간편 로그인 버튼. 시안에서는 모두

// 가입 정보(업체 정보, 소식 받기, 가입 마친 때)는 DB members 표의 브랜드 회원 줄(MEM)에 있습니다 (apps/server/sql/members_v1.sql).
// 같은 계정으로 안경원 웹에도 따로 가입할 수 있어서, 두 웹이 같이 쓰는 계정의 user_metadata(role, biz, news, joined)는 더 읽지 않습니다.
let MEM = null, memWait = Promise.resolve(); // memWait: 로그인한 사람의 MEM을 다 읽으면 끝남
const role = () => (MEM?.joined_at ? "maker" : undefined); // 이 웹은 브랜드만 가입받음
const joined = () => !!MEM?.joined_at; // 약관에 동의해 브랜드 가입을 마쳤는지
const memBiz = () => ({ shopName: MEM?.name || "", person: MEM?.person || "", phone: MEM?.phone || "", area: MEM?.area || "", news: !!MEM?.news });
// 가입하기: 약관에 동의한 본인을 브랜드 회원으로 만듦 (업체 정보는 받지 않음)
const joinSite = (client) => client.rpc("join_site", { p_role: "maker", p_news: !!sBiz.news });
// 업체 정보 저장: 브랜드 이름과 브랜드 정보 화면의 담당자·연락처·지역. news를 주면 소식 받기도 (null이면 그대로)
const saveMember = (news = null) => sb.rpc("save_member", { p_role: "maker", p_biz: { shopName: DB.site.name || "", ...Object.fromEntries(CONTACT.map((k) => [k, DB.contact?.[k] || ""])) }, p_news: news });
let memTimer = 0; // 브랜드 정보를 고치면 1초 쉬었다가 저장
function memSoon() {
  if (!sb || !USER || !joined()) return;
  clearTimeout(memTimer);
  const id = USER.id;
  memTimer = setTimeout(async () => { try { const { data, error } = await saveMember(); if (!error && USER?.id === id) MEM = data; } catch { /* 다음에 고칠 때 다시 저장 */ } }, 1000);
}
async function loadMem(id) { // 실패하면 가입을 마치지 않은 것으로 봄
  try {
    const { data, error } = await sb.from("members").select("name,person,phone,area,news,joined_at").eq("user_id", id).eq("role", "maker").maybeSingle();
    return error ? null : data;
  } catch { return null; }
}
// 가입할 때 적은 브랜드 이름을 브랜드 정보에 미리 채움. auto: 아직 브랜드 정보 화면에서 확인하지 않음
function fillBiz() {
  const name = MEM?.name;
  if (role() === "maker" && name && !DB.site.name) DB.site = { ...DB.site, name, auto: true };
  if (role() === "maker") DB.contact = { ...DB.contact, ...Object.fromEntries(CONTACT.filter((k) => MEM?.[k]).map((k) => [k, MEM[k]])) }; // 담당자·연락처는 DB 것이 먼저
}
const saveKey = () => !authOn ? SAVE : USER ? `${SAVE}:${USER.id}` : null; // 계정마다 따로 저장. 로그인 전에는 저장하지 않음
const wantsLogin = () => authOn && !USER;

// 보려는 화면 대신 보여 줄 화면. 그대로 봐도 되면 null
function gate(screen) {
  if (!authOn || shared || demo || !USER || PUBLIC.includes(screen)) return null; // 로그인 없이도 화면은 모두 봅니다. 올리기·추가는 loginGuard가 막음
  if (!joined()) return "role";
  return role() === "shop" && !["biz", "link"].includes(screen) && !screen.startsWith("retail") ? "retail" : null; // 안경원은 안경원 화면과 업체 정보만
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
  reauthentication_needed: "로그인한 지 오래됐습니다. 로그아웃한 뒤 다시 로그인해 주세요.",
  session_not_found: "시간이 지나 다시 확인해야 합니다. 비밀번호 찾기에서 인증번호를 다시 받아 주세요.",
  unexpected_failure: "로그인 서버에서 처리하지 못했습니다. 인증 메일을 보내지 못했을 수 있으니 잠시 뒤 다시 시도해 주세요. 계속되면 팀에 알려 주세요.",
  over_email_send_rate_limit: "메일을 너무 많이 보냈습니다. 잠시 뒤 다시 시도해 주세요.",
  over_request_rate_limit: "너무 여러 번 시도했습니다. 잠시 뒤 다시 시도해 주세요.",
};
// 서버 안에서 난 오류(500번대)는 supabase-js가 code 없이 상태와 문구만 줍니다. 그래서 메일을 못 보낸 것인지는 문구로 알아봅니다.
function authText(e) {
  if (AUTH_ERROR[e?.code]) return AUTH_ERROR[e.code];
  if (/sending .*email/i.test(e?.message || "")) return "인증 메일을 보내지 못했습니다. 메일 보내기 설정에 문제가 있을 수 있으니 팀에 알려 주세요.";
  if (e?.status >= 500) return `로그인 서버에서 처리하지 못했습니다. 잠시 뒤 다시 시도하고, 계속되면 팀에 알려 주세요. (오류 ${e.status})`;
  return "로그인 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
}
function signupError(text) { sError = text; look("signup"); }

// 이메일 로그인. 성공하면 onUser()가 다음 화면으로 보냅니다.
async function emailLogin(email, password) {
  if (!sb) return signupError(authText());
  try {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error?.code === "email_not_confirmed") { sMode = "code"; return resendCode(); } // 인증을 안 끝낸 계정이면 번호를 새로 보냄
    if (error) signupError(authText(error));
  } catch { signupError(authText()); }
}

// 이메일 가입: 이메일 인증 → 인증번호 확인 → 가입하기
// 인증만 하고 그만둬도 로그인된 채 남지 않게, 저장하지 않는 로그인 연결(vsb)을 따로 씁니다.
// 비밀번호와 업체 정보는 인증을 마친 사람이 "가입하기"를 누를 때 저장합니다.
let sCheck = null; // 가입 화면의 이메일 인증. { email, step: ""(아직) | "sent"(번호 보냄) | "done"(확인함), msg, bad }
let vsb = null;
function setCheck(email, step, msg = "", bad = false) { sCheck = { email, step, msg, bad }; paintCheck(); }
async function sendMailCode(email) {
  const before = sCheck?.step || "";
  const fail = (e) => setCheck(email, before, authText(e), true);
  if (!authOn) return setCheck(email, "sent"); // 시안: 메일은 가지 않고, 아무 6자리나 맞는 것으로 봄
  if (!sb) return fail();
  try {
    vsb = window.supabase.createClient(AUTH_CONFIG.url, AUTH_CONFIG.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "eyeon-verify" } });
    const { error } = await vsb.auth.signInWithOtp({ email });
    if (error) return fail(error);
    setCheck(email, "sent", before === "sent" ? "인증번호를 새로 보냈습니다. 가장 최근 메일의 번호를 적어 주세요." : "메일로 보낸 인증번호를 적어 주세요. 안 보이면 스팸함을 확인해 주세요.");
  } catch { fail(); }
}
async function checkMailCode(token) {
  const { email } = sCheck;
  if (!authOn) return setCheck(email, "done");
  try {
    const { data, error } = await vsb.auth.verifyOtp({ email, token, type: "email" });
    if (error) return setCheck(email, "sent", authText(error), true);
    // 이미 있는 계정인지 봅니다. 브랜드로 가입했으면 로그인으로, 안경원 웹에만 가입했으면 그 비밀번호로 로그인한 뒤 브랜드 가입을 마칩니다.
    const rows = (await vsb.from("members").select("role,joined_at").eq("user_id", data.user.id)).data || [];
    const makerJoined = rows.some((r) => r.role === "maker" && r.joined_at), other = rows.some((r) => r.joined_at) || !!data.user?.user_metadata?.joined;
    if (makerJoined || other) {
      await vsb.auth.signOut({ scope: "local" });
      if (makerJoined) return setCheck(email, "", AUTH_ERROR.user_already_exists, true);
      sCheck = vsb = null; sMode = "login"; sEmail = email;
      return signupError("이미 EyeOn 계정이 있는 이메일입니다. 안경원 웹에서 쓰는 비밀번호로 로그인하면 브랜드 가입을 이어서 마칩니다.");
    }
    setCheck(email, "done"); // 성공 문구는 두지 않음: 버튼이 인증완료로 바뀜
  } catch { setCheck(email, "sent", authText(), true); }
}
async function finishSignup(password, userRole) {
  const fail = (e) => { signupError(authText(e)); refillPw(password, password); };
  try {
    let { error } = await vsb.auth.updateUser({ password });
    if (error?.code === "same_password") error = null; // 예전 계정이 같은 비밀번호를 적음
    if (!error) ({ error } = await joinSite(vsb)); // 브랜드 회원 줄 만들기 (userRole은 언제나 maker)
    if (error?.name === "AuthSessionMissingError" || error?.code === "session_expired" || error?.code === "bad_jwt") { // 인증한 지 오래됨
      setCheck(sCheck.email, "", "시간이 지나 이메일 인증을 다시 해야 합니다.", true);
      sError = ""; showError("signup"); return refillPw(password, password);
    }
    if (error) return fail(error);
    const { data: { session } } = await vsb.auth.getSession();
    askLink = !!social.length; // 가입이 끝나면 카카오·Google 연결부터 보여 줌
    sCheck = vsb = null;
    const r = await sb.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token }); // 로그인. onAuthStateChange가 다음 화면으로 보냄
    if (!r.error) return;
  } catch (e) { if (sCheck) return fail(e); }
  askLink = false; sMode = "login"; signupError("가입이 끝났습니다. 이메일과 비밀번호로 로그인해 주세요.");
}

// 메일로 받은 인증번호를 확인합니다. 맞으면 로그인되고 onAuthStateChange가 다음 화면으로 보냅니다.
// (인증을 안 끝낸 예전 계정은 작업실, 비밀번호 찾기는 PASSWORD_RECOVERY를 받아 새 비밀번호 화면)
async function checkCode(token) {
  if (!sb) return signupError(authText());
  try {
    askLink = sMode === "code" && !!social.length; // 가입이 끝나면 카카오·Google 연결부터 보여 줌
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

// 로그인한 뒤 계정 관리에서 비밀번호를 바꿉니다. 실패하면 안내 문구를 돌려줍니다.
async function changePassword(password) {
  if (!sb || !USER) return "로그인 정보가 없습니다. 다시 로그인해 주세요.";
  try {
    const { error } = await sb.auth.updateUser({ password });
    return error ? authText(error) : "";
  } catch { return authText(); }
}

// 회원 탈퇴: 내 업로드 파일을 먼저 지우고 (DB 함수가 남은 파일이 있으면 거부), 계정을 지웁니다.
// 순서와 근거: apps/server/sql/withdraw_v1.sql. 실패하면 던집니다 (화면이 안내).
async function withdrawAccount() {
  if (!sb || !USER) throw new Error("no session");
  const { data: files, error: listError } = await sb.rpc("my_upload_paths");
  if (listError) throw listError;
  const byBucket = {};
  for (const f of files || []) (byBucket[f.bucket] ||= []).push(f.name);
  for (const [bucket, names] of Object.entries(byBucket)) {
    for (let i = 0; i < names.length; i += 100) {
      const { error } = await sb.storage.from(bucket).remove(names.slice(i, i + 100));
      if (error) throw error;
    }
  }
  const { error } = await sb.rpc("delete_my_account", { p_confirm: "탈퇴합니다" });
  if (error) throw error;
  await sb.auth.signOut({ scope: "local" }).catch(() => {}); // 계정은 이미 지워졌으므로 이 기기의 로그인만 끊음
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

// Supabase는 카카오에 이메일(account_email)도 요청하는데, 비즈 앱이 아니면 카카오가 KOE205로 막습니다. 로그인에는 회원번호만 있으면 되므로 동의 항목을 비워서 요청합니다.
const socialOptions = (provider) => ({
  redirectTo: location.origin + location.pathname,
  ...(provider === "kakao" ? { queryParams: { scope: "" } } : {}),
});
// 가입은 이메일로만 하고, 카카오·Google은 연결한 사람만 로그인에 씁니다. 연결하지 않은 채 누르면 Supabase의 가입 전 검사(Before User Created)가 막습니다.
const EMAIL_FIRST = "EYEON_EMAIL_FIRST"; // docs/spec/20261211_social_hook_v1.sql의 문구와 같아야 함
const NOT_LINKED = "아직 연결하지 않은 계정입니다. 이메일로 로그인한 뒤 업체 정보에서 연결해 주세요. 처음이라면 이메일로 회원가입해 주세요.";
const socialOnly = (user) => { const m = user?.app_metadata || {}, on = m.providers || [m.provider]; return !on.includes("email") && on.some((x) => SOCIAL.includes(x)); };
async function socialAuth(provider) {
  if (!sb || !SOCIAL.includes(provider)) return signupError(authText());
  const { error } = await sb.auth.signInWithOAuth({ provider, options: socialOptions(provider) });
  if (error) signupError(authText(error));
}

// 로그인한 계정에 카카오·Google을 연결합니다. 이메일이 서로 달라도 됩니다. Supabase에서 Manual linking을 켜야 합니다.
const LINK_KEY = "eyeon-link"; // 연결하러 나갔다는 표시 (돌아오면 업체 정보 화면을 보여 줌)
const SNS_NAME = { google: "Google", kakao: "카카오" };
const linked = () => (USER?.identities || []).map((x) => x.provider);
const LINK_ERROR = {
  identity_already_exists: "이미 다른 EyeOn 계정에서 쓰고 있는 계정입니다. 그 계정으로 로그인하거나 다른 계정을 연결해 주세요.",
  manual_linking_disabled: "계정 연결 기능이 아직 꺼져 있습니다. 팀에 알려 주세요.",
  access_denied: "연결을 취소했습니다.",
};
const linkError = (code) => LINK_ERROR[code] || "연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
async function socialLink(provider) {
  if (!sb || !USER || !SOCIAL.includes(provider)) return;
  let code = "";
  try {
    sessionStorage.setItem(LINK_KEY, `${provider} ${view === "link" ? "link" : "biz"}`);
    const { error } = await sb.auth.linkIdentity({ provider, options: socialOptions(provider) });
    if (!error) return; // 카카오·Google 창으로 넘어감
    code = error.code;
  } catch { /* 아래에서 안내 */ }
  takeLink();
  showLink(linkError(code), true);
}
// 연결하러 나갔다 온 것인지 알아보고 표시를 지웁니다.
let linkFrom = ""; // 연결하러 나간 화면: link(가입 직후) 또는 biz(업체 정보)
function takeLink() {
  try {
    const [provider, from] = (sessionStorage.getItem(LINK_KEY) || "").split(" ");
    sessionStorage.removeItem(LINK_KEY);
    linkFrom = from || "";
    return SOCIAL.includes(provider) ? provider : "";
  } catch { return ""; }
}
// 연결하고 돌아온 뒤: 정말 연결됐는지 Supabase에 확인하고 알려 줍니다.
async function afterLink(provider) {
  const id = USER.id, failed = back.get("error_code") || back.get("error");
  if (!failed) try {
    const { data } = await sb.auth.getUser();
    if (USER?.id !== id) return;
    if (data?.user?.id === id) USER = data.user;
  } catch { /* 가지고 있는 정보로 알려 줌 */ }
  if (USER?.id !== id) return;
  if (failed || !linked().includes(provider)) showLink(linkError(failed), true);
  else showLink(`${SNS_NAME[provider]}을 연결했습니다. 다음부터 ${SNS_NAME[provider]}로도 로그인할 수 있습니다.`.replace("카카오을", "카카오를"));
}

// 역할이나 약관 동의가 없는 예전 계정의 가입을 마칩니다.
async function finishJoin(value) {
  if (!sb || !USER) return look("signup");
  try {
    const id = USER.id, { data, error } = await joinSite(sb);
    if (error) throw error;
    if (USER?.id !== id) return;
    MEM = data; sError = ""; sBiz = {}; sRole = "";
    fillBiz(); afterLogin();
  } catch (e) {
    sError = AUTH_ERROR[e?.code] || "가입을 마치지 못했습니다. 잠시 뒤 다시 눌러 주세요.";
    look("role");
  }
}

// 업체 정보 고치기
async function saveBiz() {
  const id = USER.id;
  try {
    const { data, error } = await saveMember(!!sBiz.news);
    if (error) throw error;
    if (USER?.id !== id) return; // 저장하는 사이에 로그아웃함
    MEM = data; sInfo = "저장했습니다.";
  } catch { if (USER?.id !== id) return; sError = "저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요."; }
  if (view === "biz") showError("biz"); else sError = sInfo = "";
}

async function logout() {
  mockIn = false; mockEmail = "";
  try { localStorage.removeItem("eyeon-mock-email"); } catch {}
  if (sb) await sb.auth.signOut({ scope: "local" }); // 이 기기에서만 로그아웃
  onUser(null);
  if (!sb) { sMode = "login"; look("home"); } // 시안 로그인은 onUser가 바뀐 것이 없어 다시 그리지 않으므로 직접 홈으로
}

// 로그인한 사람이 바뀔 때마다 부릅니다. 탭을 다시 열 때도 같은 사람으로 여러 번 불립니다.
function onUser(user) {
  const before = USER?.id;
  USER = user || null;
  if (before === USER?.id) return;
  MEM = null;
  if (before) { sBiz = {}; sRole = ""; sCheck = vsb = null; askLink = false; } // 앞사람이 적던 내용이 남지 않게
  if (!USER) return userReady(before);
  // members 표에서 브랜드 가입 정보를 읽은 뒤 화면을 정합니다. onAuthStateChange 안에서 기다리지 않게 미룹니다.
  const id = USER.id;
  memWait = new Promise((done) => setTimeout(async () => {
    if (USER?.id !== id) return done();
    // 가입 정보와 서버의 작업은 서로 기다릴 이유가 없어 동시에 읽습니다 (예전에는 차례로 읽어 요청 시간이 더해졌음)
    const [m] = await Promise.all([loadMem(id), cloudLoad(id)]); // 서버의 작업을 먼저 합친 뒤 화면을 그림
    if (USER?.id === id) { MEM = m; userReady(before); }
    done();
  }));
}
function userReady(before) {
  if (USER) adoptOldWork();
  clearMarket(); loadDB(); // 앞사람의 작업이 화면에 남지 않게 새로 읽음
  fillBiz();
  brandThenNew = false; sError = "";
  if (!USER) { afterDemo = false; sMode = "login"; return look("home"); }
  if (afterDemo) { afterDemo = false; return fillExample(); }
  if (sMode === "newpw") return look("signup"); // 비밀번호 찾기의 인증번호가 맞아 새 비밀번호를 정하는 중
  if (before || view === "signup" || returned) return afterLogin();
  if (routeBoot()) return; // 주소에 ?w= 로 적힌 화면이 있으면 로그인 확인 뒤 그 화면으로
  if (view === "home") return afterLogin(); // 로그인한 채로 첫 주소를 열면 소개 화면 대신 내 작업실로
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
  document.querySelectorAll("[data-link-row]").forEach((x) => { x.hidden = !social.includes(x.dataset.linkRow) && !linked().includes(x.dataset.linkRow); });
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
    if (socialOnly(session?.user)) { // 가입 전 검사를 켜기 전에 카카오·Google로 만든 계정
      takeLink();
      if (returned) history.replaceState(null, "", location.pathname);
      setTimeout(() => sb.auth.signOut({ scope: "local" }));
      sMode = "login"; return signupError(NOT_LINKED);
    }
    onUser(session?.user);
    if (event === "PASSWORD_RECOVERY") { sMode = "newpw"; signupError(""); } // 비밀번호 찾기의 인증번호가 맞음
    if (event !== "INITIAL_SESSION") return;
    const link = takeLink();
    if (!returned) return;
    history.replaceState(null, "", location.pathname);
    if (USER && link) return void setTimeout(async () => { await memWait; afterLink(link); }); // 이 함수가 끝나고 가입 정보를 읽은 뒤에 확인
    if (!USER) {
      sMode = "login";
      signupError((back.get("error_description") || "").includes(EMAIL_FIRST) ? NOT_LINKED
        : back.get("error_code") === "otp_expired"
        ? "메일 링크가 만료됐거나 이미 쓴 링크입니다. 메일을 다시 받아 주세요."
        : "로그인을 마치지 못했습니다. 다시 시도해 주세요. 메일 링크는 메일을 요청한 브라우저에서 열어야 합니다.");
    }
  });
}

// 로그인 없이도 화면은 모두 볼 수 있습니다. 파일을 올리거나 제품을 추가·저장하는 동작만 막고 팝업을 띄웁니다.
const LOGIN_NEEDED = 'input[type="file"], [data-do="new"], [data-do="upload"], [data-do="brand-next"], [data-do="confirm"], [data-do="approve"], [data-ai="pick-files"], [data-ai="w-file"], [data-ai="take"], [data-add="file"]';
function loginPop() {
  if (document.querySelector(".login-pop")) return;
  const d = document.createElement("div");
  d.className = "pw-back login-pop";
  d.innerHTML = '<div class="pw-modal" role="alertdialog" aria-modal="true" aria-describedby="login-pop-msg"><p id="login-pop-msg">로그인 후 사용할 수 있는 기능입니다.</p><p class="pw-acts"><button type="button" class="main" data-pop-ok>확인</button></p></div>';
  const close = () => { d.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-pop-ok]")) close(); });
  document.addEventListener("keydown", onKey);
  document.body.appendChild(d);
  d.querySelector("[data-pop-ok]").focus();
}
document.addEventListener("click", (e) => {
  if (inAccount() || !e.target.closest || !e.target.closest(LOGIN_NEEDED)) return;
  e.preventDefault(); e.stopPropagation(); loginPop();
}, true);
document.addEventListener("drop", (e) => {
  if (inAccount() || !e.dataTransfer?.files?.length) return;
  e.preventDefault(); e.stopPropagation(); loginPop();
}, true);
