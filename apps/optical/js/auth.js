// 안경원 웹의 로그인과 내 매장 (Supabase Auth). 브랜드 웹(apps/web/js/auth.js)과 계정을 같이 씁니다.
// 비밀번호와 계정은 Supabase가 맡습니다. 여기의 화면 막기는 안내용이라, DB를 붙일 때는 그쪽에서 다시 확인해야 합니다.
const CONFIG = typeof AUTH_CONFIG === "undefined" ? { url: "", key: "" } : AUTH_CONFIG;
const demo = new URLSearchParams(location.search).has("demo"); // 예시 안경원으로 둘러보기 (mall_data.js). 실제로 로그인하지 않음
const authOn = !demo && !!(CONFIG.url && CONFIG.key); // 꺼져 있으면(공개 키 없음) 둘러보기만 됨
const BRAND_WEB = "https://4sight-eyewear.vercel.app/";
const NEED_LOGIN = ["proposals", "my", "ask", "picks", "inbox"]; // 로그인해야 보는 화면
const back = new URLSearchParams(location.search + "&" + location.hash.slice(1));
const returned = back.has("code") || back.has("error"); // 카카오·Google에서 돌아왔는지
const $ = (q) => document.querySelector(q);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let sb = null, USER = null, ready = !authOn; // ready: 로그인한 상태인지 알아봤는지
let mode = "login"; // login, join(가입), find(비밀번호 찾기), code(인증번호), newpw(새 비밀번호)
let email = "", error = "", info = "", after = ""; // after: 로그인한 뒤 갈 화면
let check = null; // 가입할 때의 이메일 인증. step: "sent"(번호 보냄) | "done"(확인함)
let draft = {}; // 가입 화면에 적던 내용
let social = []; // Supabase에서 켜 둔 간편 로그인
let vsb = null; // 가입할 때만 쓰는 연결. 인증만 하고 그만둬도 로그인된 채 남지 않게 저장하지 않음
let MEM = null; // DB members 표의 안경원 회원 줄 (apps/server/sql/members_v1.sql). 같은 계정으로 브랜드 웹에도 따로 가입할 수 있음
let sessionSeen = false; // 처음 로그인 상태를 받았는지

// 가입 정보(역할, 업체 정보, 소식 받기, 가입 마친 때)는 members 표에서, 추천 기준(shop)만 계정의 user_metadata에서 읽습니다.
// user_metadata의 role·biz·news·joined는 두 웹이 같이 쓰던 예전 값이라 읽지 않습니다.
const memMeta = (m) => ({ role: m ? "shop" : undefined, joined: m?.joined_at || undefined, biz: m ? { shopName: m.name, person: m.person, phone: m.phone, area: m.area } : undefined, news: !!m?.news });
const meta = () => (demo ? USER?.user_metadata || {} : { ...(USER?.user_metadata || {}), ...memMeta(MEM) });
const joined = () => meta().role === "shop" && !!meta().joined;
const joinSite = (client, news) => client.rpc("join_site", { p_role: "shop", p_news: news }); // 가입은 약관 동의만 (매장 정보는 받지 않음)
const saveMember = (biz, news) => sb.rpc("save_member", { p_role: "shop", p_biz: biz, p_news: news }); // 내 매장의 기본 정보 저장
async function loadMem(id) { // 실패하면 가입을 마치지 않은 것으로 봄
  try {
    const { data, error: e } = await sb.from("members").select("name,person,phone,area,news,joined_at").eq("user_id", id).eq("role", "shop").maybeSingle();
    return e ? null : data;
  } catch { return null; }
}

/* 칸 이름과 고르는 값은 브랜드 웹(BIZ, TARGETS, PRICES, STYLES)과 같습니다 */
const BIZ = [["shopName", "안경원 이름", "예: 밝은안경원", true, "organization"], ["person", "담당자 이름", "예: 홍길동", true, "name"], ["phone", "연락처", "010-0000-0000", true, "tel"], ["area", "주소지", "예: 대구 북구", false, "address-level2"]]; // 가입 때 받던 필수 칸. 가입 뒤 "내 매장 정보"에서 받음
const AGREE = [["terms", "이용약관 동의 (필수)"], ["privacy", "개인정보 수집·이용 동의 (필수)"], ["news", "제안 소식 받기 (선택)"]];
const AGES = [["kids", "어린이·학생"], ["young", "20~30대"], ["middle", "40~50대"], ["senior", "60대 이상"]];
const PRICES = [["low", "10만 원 아래"], ["mid", "10만~20만 원"], ["high", "20만 원 넘게"]];
const STYLES = [["design", "디자인"], ["fit", "착용감"], ["material", "소재"], ["price", "가격"], ["few", "한정 생산"]];
// 지금 들이는 안경(stock)과 더 필요한 안경(want). 값은 브랜드 웹의 안경 항목과 같아야 비교됩니다 (apps/web/js/studio.js, match.js)
const WANT = [
  ["type", "종류", [["optical", "안경테"], ["sun", "선글라스"], ["blue", "블루라이트 안경"], ["sport", "스포츠 고글"]]],
  ["shape", "테 모양", [["round", "라운드"], ["oval", "오벌"], ["square", "스퀘어"], ["rect", "직사각"], ["cat", "캣아이"], ["poly", "다각"], ["aviator", "보잉"], ["browline", "하금테"]]],
  ["rim", "림 형태", [["full", "풀림"], ["half", "반무테"], ["rimless", "무테"]]],
  ["material", "소재", [["ti", "티타늄"], ["ac", "아세테이트"], ["metal", "금속"], ["tr", "TR90·울템"]]],
  ["color", "색상", [["black", "검정"], ["silver", "은색"], ["brown", "브라운"], ["gold", "금색"], ["navy", "네이비"]]],
  ["weight", "무게", [["14", "14g 이하"], ["18", "18g 이하"], ["22", "22g 이하"], ["", "상관없음"]], true],
  ["moq", "최소 주문", [["30", "30장 이하"], ["50", "50장 이하"], ["100", "100장 이하"], ["", "상관없음"]], true],
  ["lead", "납기", [["30", "30일 이하"], ["60", "60일 이하"], ["90", "90일 이하"], ["", "상관없음"]], true],
  ["sample", "샘플", [["free", "무료만"], ["any", "유료도 괜찮음"], ["", "상관없음"]], true],
];
const wantHTML = (want = {}) => `<fieldset class="sec"><legend>더 필요한 안경 <small>고른 것만 브랜드와 비교합니다</small></legend>${WANT.map(([k, t, list, one]) => `<div class="want-row"><b>${t}</b>${chipsHTML(`w_${k}`, one ? "radio" : "checkbox", list, [want[k] || ""].flat())}</div>`).join("")}</fieldset>`;
const readWant = (f) => Object.fromEntries(WANT.map(([k, , , one]) => [k, one ? f.get(`w_${k}`) || "" : f.getAll(`w_${k}`)]).filter(([, v]) => v.length));
const STOCK = WANT.slice(0, 5); // 종류, 테 모양, 림 형태, 소재, 색상
const stockHTML = (stock = {}) => `<fieldset class="sec"><legend>지금 들이는 안경 <small>매장에 있는 것을 모두 골라 주세요</small></legend>${STOCK.map(([k, t, list]) => `<div class="want-row"><b>${t}</b>${chipsHTML(`s_${k}`, "checkbox", list, stock[k] || [])}</div>`).join("")}</fieldset>`;
const readStock = (f) => Object.fromEntries(STOCK.map(([k]) => [k, f.getAll(`s_${k}`)]).filter(([, v]) => v.length));
const SNS = { kakao: "카카오", google: "Google" };

const AUTH_ERROR = {
  invalid_credentials: "이메일이나 비밀번호가 맞지 않습니다.",
  email_not_confirmed: "이메일 인증을 마치지 않은 계정입니다. 회원가입에서 같은 이메일로 인증해 주세요.",
  otp_expired: "인증번호가 맞지 않거나 시간이 지났습니다. 다시 확인해 주세요.",
  weak_password: "더 안전한 비밀번호를 정해 주세요.",
  email_address_invalid: "사용할 수 없는 이메일 주소입니다.",
  email_address_not_authorized: "지금은 이 주소로 확인 메일을 보낼 수 없습니다. 팀에 알려 주세요.",
  same_password: "지금 쓰는 비밀번호와 같습니다. 다른 비밀번호를 정해 주세요.",
  over_email_send_rate_limit: "메일을 너무 많이 보냈습니다. 잠시 뒤 다시 시도해 주세요.",
  over_request_rate_limit: "너무 여러 번 시도했습니다. 잠시 뒤 다시 시도해 주세요.",
  identity_already_exists: "이미 다른 EyeOn 계정에서 쓰고 있는 계정입니다.",
  manual_linking_disabled: "계정 연결 기능이 아직 꺼져 있습니다. 팀에 알려 주세요.",
  access_denied: "연결을 취소했습니다.",
  session_not_found: "로그인이 끝났습니다. 로그아웃한 뒤 다시 로그인해 주세요.",
};
const ALREADY = "이미 가입된 이메일입니다. 로그인해 주세요.";
const EMAIL_FIRST = "EYEON_EMAIL_FIRST"; // docs/spec/20261211_social_hook_v1.sql의 문구와 같아야 함
const NOT_LINKED = "아직 연결하지 않은 계정입니다. 이메일로 로그인한 뒤 내 매장에서 연결해 주세요. 처음이라면 이메일로 회원가입해 주세요.";
function errorText(e) {
  if (AUTH_ERROR[e?.code]) return AUTH_ERROR[e.code];
  if (e?.name === "AuthSessionMissingError") return AUTH_ERROR.session_not_found;
  if (/sending .*email/i.test(e?.message || "")) return "인증 메일을 보내지 못했습니다. 팀에 알려 주세요.";
  return "로그인 서버에서 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
}
// Supabase를 부르고, 실패하면 안내 문구를 error에 담고 null을 돌려줍니다.
async function ask(fn) {
  try {
    const { data, error: e } = await fn();
    if (e) throw e;
    return data || {};
  } catch (e) { error = errorText(e); return null; }
}

/* 어느 화면을 보여 줄지 */
function gate(want) {
  if (want === "join") { mode = "join"; error = info = ""; history.replaceState(null, "", "#login"); want = "login"; } // #join: 가입 화면으로 바로
  const { base } = readHash(want), need = NEED_LOGIN.includes(base);
  if (!ready) return need || base === "login" ? "" : "page"; // 로그인 확인 중: 잠깐 비워 둠
  if (!USER) {
    if (need) after = want; else if (base !== "login") { after = ""; return "page"; }
    drawLogin();
    return "login";
  }
  if (["code", "newpw"].includes(mode)) { drawLogin(); return "login"; } // 새 비밀번호를 정하는 중
  if (!joined() && (need || base === "login")) { if (need) after = want; drawFinish(); return "login"; }
  if (base === "login") { // 로그인을 마침: 하던 일로 돌려보냄
    const next = after || (infoDone() ? "home" : "my");
    history.replaceState(null, "", `#${next}`);
    return gate(next);
  }
  after = "";
  if (base !== "my") return "page";
  if (!dirty) drawMy(); // 저장하지 않은 내용이 있으면 그대로 둠
  return "my";
}
// 가입하면 내 페이지부터. 샘플 문의를 하다가 왔으면 그 안경의 문의로
const toMy = () => history.replaceState(null, "", `#${[after, here()].find((x) => x.startsWith("ask/")) || "my"}`);
function go(screen) { if (location.hash === `#${screen}`) show(); else location.hash = screen; }

/* 화면 조각 */
const req = `<span class="req" aria-hidden="true">*</span>`;
const msgHTML = () => (error ? `<p class="error" role="alert">${esc(error)}</p>` : info ? `<p class="info" role="status">${esc(info)}</p>` : "");
const card = (kind, title, lead, body) => `<div class="auth"><div class="auth-card ${kind}"><h1>${title}</h1><p class="lead">${lead}</p>${body}</div></div>`;
const pwHTML = (name, label, ac) => `<label class="f"><span>${label} ${req}</span><input name="${name}" type="password" autocomplete="${ac}"></label>`;
const GOOGLE_MARK = `<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;
const KAKAO_MARK = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 3C6.2 3 1.5 6.6 1.5 11.1c0 2.9 2 5.4 4.9 6.9l-1 3.7c-.1.4.3.7.6.5l4.4-2.9c.5.1 1 .1 1.6.1 5.8 0 10.5-3.7 10.5-8.3S17.8 3 12 3z"/></svg>`;
const SNS_MARK = { google: GOOGLE_MARK, kakao: KAKAO_MARK };
// 이메일 칸: 아이디 @ 주소 고르기 (브랜드 웹 mailHTML과 같음). must면 가입 화면이라 인증 칸도 함께 둠
const mailHTML = (must) => {
  const at = email.indexOf("@"), id = at < 0 ? email : email.slice(0, at), dom = at < 0 ? "" : email.slice(at + 1);
  const pick = MAIL_DOMAINS.includes(dom) ? dom : dom ? "own" : mDomain;
  const off = must && check?.step; // 인증하는 동안에는 이메일을 바꾸지 못하게 함
  return `<div class="f full mail-f${must ? "" : " mail-plain"}"><span>이메일 ${must ? req : ""}</span>
    <div class="mail-row"><input name="emailId" aria-label="이메일 아이디" autocomplete="username" spellcheck="false" autocapitalize="off" placeholder="아이디" value="${esc(id)}"${off ? " readonly" : ""}><span class="at" aria-hidden="true">@</span>
    <select name="emailDomain" aria-label="이메일 주소 고르기"${off ? " disabled" : ""}><option value=""${pick ? "" : " selected"}>이메일</option>${MAIL_DOMAINS.map((d) => `<option${pick === d ? " selected" : ""}>${d}</option>`).join("")}<option value="own"${pick === "own" ? " selected" : ""}>직접 입력</option></select></div>
    <input name="emailOwn" aria-label="이메일 주소 직접 입력" spellcheck="false" autocapitalize="off" placeholder="예: company.co.kr" value="${esc(pick === "own" ? dom : "")}"${pick === "own" ? "" : " hidden"}${off ? " readonly" : ""}>${must ? checkHTML() : ""}</div>`;
};
// 가입 화면의 이메일 인증 칸 (브랜드 웹 checkHTML과 같은 자리). 인증번호 칸은 늘 두고 버튼만 바뀜
function checkHTML() {
  const { step = "", msg = "", bad } = check || {};
  const sent = step === "sent", done = step === "done";
  const text = msg ? `<p class="${bad ? "error" : "info"}" role="${bad ? "alert" : "status"}">${esc(msg)}</p>` : "";
  const links = sent ? `<button type="button" class="plain" data-do="mail-send">인증번호 다시 받기</button><button type="button" class="plain" data-do="mail-edit">이메일 고치기</button>`
    : done ? `<button type="button" class="plain" data-do="mail-edit">다른 이메일 쓰기</button>` : "";
  const button = done ? `<button type="button" class="done" disabled>인증완료</button>`
    : sent ? `<button type="button" data-do="mail-check">확인</button>`
    : `<button type="button" data-do="mail-send">인증하기</button>`;
  return `<div class="check-wrap"><div class="check"><div class="check-row"><input name="mailCode" class="code" aria-label="인증번호" inputmode="numeric" autocomplete="one-time-code" maxlength="12" placeholder="인증번호"${sent ? "" : " disabled"}>${button}</div><p class="check-acts${links ? "" : " is-empty"}">${links}</p></div>${text ? `<div class="check-note">${text}</div>` : ""}</div>`;
}
const bizHTML = (v) => `<div class="grid">${BIZ.map(([k, t, ph, must, ac]) => `<label class="f"><span>${t} ${must ? req : ""}</span><input name="${k}" placeholder="${ph}" maxlength="60" autocomplete="${ac}"${k === "phone" ? ' type="tel"' : ""} value="${esc(v[k])}"></label>`).join("")}</div>`;
const agreeHTML = (v) => `<fieldset class="sec"><legend>약관 동의</legend><div class="agree"><label><input type="checkbox" data-all${AGREE.every(([k]) => v[k]) ? " checked" : ""}>전체 동의</label>${AGREE.map(([k, t]) => `<label><input type="checkbox" name="${k}"${v[k] ? " checked" : ""}>${t}</label>`).join("")}</div></fieldset>`;
const chipsHTML = (name, type, list, on) => `<div class="chips">${list.map(([v, t]) => `<label><input type="${type}" name="${name}" value="${v}"${on.includes(v) ? " checked" : ""}>${t}</label>`).join("")}</div>`;
const to = (m, text) => `<button type="button" data-mode="${m}">${text}</button>`;

function drawLogin() {
  const box = $('[data-screen="login"]');
  if (mode === "join") return drawJoin(box);
  if (mode === "find") box.innerHTML = card("login-card", "아이디·비밀번호 찾기", "아이디는 가입할 때 쓴 이메일입니다. 가입한 이메일로 인증번호를 보냅니다. 카카오·Google을 연결했다면 로그인 화면의 그 버튼으로도 로그인할 수 있습니다.",
    `<form id="find" novalidate>${mailHTML(false)}${msgHTML()}<button type="submit" class="main">인증번호 받기</button></form><p class="switch">${to("login", "로그인으로 돌아가기")}</p>`);
  else if (mode === "code") box.innerHTML = card("login-card", "인증번호 적기", `<b>${esc(email)}</b>로 가입한 계정이 있으면 인증번호가 도착합니다.`,
    `<form id="code" novalidate><label class="f">인증번호<input name="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="12"></label>${msgHTML()}<button type="submit" class="main">확인</button></form><p class="switch">${to("find", "인증번호 다시 받기")} ${to("login", "로그인으로 돌아가기")}</p>`);
  else if (mode === "newpw") box.innerHTML = card("login-card", "새 비밀번호 정하기", "앞으로 쓸 비밀번호를 넣어 주세요.",
    `<form id="newpw" novalidate>${pwHTML("pw", "새 비밀번호", "new-password")}${pwHTML("pw2", "새 비밀번호 확인", "new-password")}${msgHTML()}<button type="submit" class="main">비밀번호 바꾸기</button></form>`);
  else box.innerHTML = card("login-card", "로그인", "이메일이나 연결해 둔 카카오·Google로 로그인해 주세요.",
    `${social.length ? `<div id="social"><div class="sns">${social.map((k) => `<button type="button" class="${k}" data-sns="${k}">${SNS_MARK[k]}${SNS[k]}로 로그인</button>`).join("")}</div><p class="or"><span>또는 이메일로</span></p></div>` : ""}
    <form id="login" novalidate>${mailHTML(false)}${pwHTML("pw", "비밀번호", "current-password")}${msgHTML()}<button type="submit" class="main">로그인</button></form>
    <p class="switch">${to("find", "아이디·비밀번호 찾기")}</p><p class="switch">아직 계정이 없나요? ${to("join", "회원가입")}</p>${authOn ? "" : `<p class="note">화면 시안입니다. 로그인 서버에 연결하기 전이라 로그인되지 않습니다. <a href="?demo">예시 안경원으로 둘러보기</a></p>`}`);
}
function drawJoin(box) {
  box.innerHTML = card("join-card", "안경원 회원가입", "이메일로 가입합니다. 카카오·Google은 가입한 뒤에 연결할 수 있습니다.",
    `<form id="join-form" novalidate>
      <fieldset class="sec"><div class="grid acct">
        ${mailHTML(true)}
        <label class="f pw-f"><span>비밀번호 ${req}<small class="pw-tip" id="pw-hint">※ 8~20자의 영문, 숫자, 특수문자를 모두 섞어 주세요.</small></span><input name="pw" type="password" autocomplete="new-password" aria-describedby="pw-hint"><p class="pw-msg is-empty" role="alert"></p></label>
        <label class="f"><span>비밀번호 확인 ${req}</span><input name="pw2" type="password" autocomplete="new-password"><p class="pw-warn is-empty" role="alert"></p></label>
      </div></fieldset>
      ${agreeHTML(draft)}${msgHTML()}<button type="submit" class="main">가입하기</button>
    </form>
    <p class="switch">이미 계정이 있나요? ${to("login", "로그인")}</p>
    <p class="switch to-mall">브랜드 회원이신가요? <a href="${BRAND_WEB}" target="_blank" rel="noopener">EYEON 아이웨어로 가기 <span aria-hidden="true">↗</span></a></p>`);
  for (const k of ["pw", "pw2"]) box.querySelector(`[name="${k}"]`).value = draft[k] || ""; // 다시 그려도 적던 비밀번호를 이어 씀
}
// 로그인했지만 안경원으로 가입을 마치지 않은 계정
function drawFinish() {
  const out = `<p class="switch">다른 계정을 쓰시나요? <button type="button" data-do="logout">로그아웃</button></p>`;
  $('[data-screen="login"]').innerHTML = card("join-card", "안경원 가입 마무리", "약관에 동의하면 이 계정으로 EYEON 라인업에 가입합니다. 브랜드 웹에 가입한 계정도 같이 쓸 수 있습니다.",
    `<form id="finish" novalidate>${agreeHTML(draft)}${msgHTML()}<button type="submit" class="main">가입 마치기</button></form>${out}`);
}
// 세부 정보 창의 본문: 내 매장 화면의 창과 추천 화면의 팝업이 같이 씁니다. withAi는 내 매장 화면에서만 (AI 초안은 매장 화면의 form을 읽음)
function shopDetailHTML(shop = {}, withAi = false) {
  return `<p class="w-note">나이대, 가격대, 스타일, 재고, 매장 소개를 적습니다.<br>저장하기를 누르면 매장 정보와 함께 저장됩니다.</p>
    <fieldset class="sec"><legend>주 손님 나이대 <small>여러 개 골라도 됩니다</small></legend>${chipsHTML("ages", "checkbox", AGES, shop.ages || [])}</fieldset>
    <fieldset class="sec"><legend>파는 가격대</legend>${chipsHTML("price", "radio", PRICES, [shop.price])}</fieldset>
    <fieldset class="sec"><legend>찾는 스타일 <small>여러 개 골라도 됩니다</small></legend>${chipsHTML("style", "checkbox", STYLES, shop.style || [])}</fieldset>
    ${stockHTML(shop.stock)}
    <label class="f">매장 소개<textarea name="intro" maxlength="200" placeholder="예: 중장년 손님이 많아 가벼운 테를 찾습니다 (200자까지)">${esc(shop.intro)}</textarea><small>브랜드와 맞춰 보는 데 씁니다.</small>${withAi ? `<span class="ai-row"><button type="button" class="sub sm" data-ai="intro">AI 초안 만들기</button></span>` : ""}</label>
      <div class="dlg-msg" aria-live="polite"></div>`;
}
// 추천 화면의 "내 매장에서 정보 수정": 기본 정보와 세부 정보를 팝업에서 바로 고칩니다. 저장은 내 매장 저장과 같은 함수(SUBMIT["my-form"])를 씁니다
function openShopEditor() {
  document.querySelector("#shop-pop")?.remove();
  const { biz = {}, shop = {}, news } = meta();
  document.body.insertAdjacentHTML("beforeend", `<dialog id="shop-pop" class="want-dlg shop-dlg shop-pop" aria-labelledby="shop-pop-h">
    <form id="shop-pop-form" novalidate>
      <div class="pop-top"><h2 id="shop-pop-h">세부 정보 수정</h2><button type="button" class="pop-x" data-do="shop-close" aria-label="닫기">✕</button></div>
      <div class="dlg-body">
        <fieldset class="sec"><legend>기본 정보</legend>${bizHTML(biz)}</fieldset>
        ${shopDetailHTML(shop)}
        <label class="one"><input type="checkbox" name="news"${news ? " checked" : ""}>${AGREE[2][1]}</label>
      </div>
      <div class="w-acts"><button type="submit" class="main-btn">저장하기</button></div>
    </form></dialog>`);
  $("#shop-pop").showModal();
}
function drawMy() {
  const { biz = {}, shop = {}, news } = meta(), on = (USER.identities || []).map((x) => x.provider);
  const rows = ["kakao", "google"].filter((k) => social.includes(k) || on.includes(k));
  // 위: 매장 정보(추천 기준)를 가장 먼저, 오른쪽 위 작은 숫자 줄. 아래: 보낸 문의와 받은 제안(mall.js의 paintSent가 채움), 로그인 방법
  $("#my").innerHTML = side("my", "", `<div class="mall dash"><div class="my-top"><h1>${esc(biz.shopName || "내 매장")}님, 안녕하세요</h1><nav class="my-inbox-links" aria-label="제안·문의 바로가기"><a href="#inbox?tab=new">받은 제안</a> <a href="#inbox?tab=talk">대화</a> <a href="#inbox?tab=promo">홍보</a> <a href="#inbox?tab=sent">보낸 문의</a></nav></div>
    <div class="inbox-pair grid" id="my-inbox"><section class="card"><div class="sec-h"><h2>받은 제안</h2><span id="my-proposals-more"></span></div><div id="my-proposals"></div></section><section class="card"><div class="sec-h"><h2>보낸 문의</h2><span id="my-asks-more"></span></div><div id="my-asks"></div></section></div>
    <div class="dash-grid auth flat"><div class="inbox-pair my-pair"><details class="card pair-card" id="my-info" open><summary class="sec-h"><h2>매장 정보</h2></summary>
    <form id="my-form" tabindex="-1" novalidate><fieldset class="sec"><legend>기본 정보</legend>${bizHTML(biz)}</fieldset>
    <section class="my-upload" aria-labelledby="my-up-t"><h3 id="my-up-t">매장 소개 자료가 있으면 올려 주세요</h3>
      <p>AI가 매장 정보(지역, 나이대, 가격대, 중요하게 보는 것, 소개)를 찾아 채워 드립니다. 여기에 끌어다 놓아도 됩니다.</p>
      <p class="acts"><button type="button" class="main" data-ai="upload">파일 올리기</button><input type="file" id="ai-files" multiple hidden accept=".pdf,.docx,.xlsx,.pptx,.hwpx,.odt,.ods,.odp,.txt,.md,.markdown,.csv,.tsv,.json,.xml,.yaml,.yml,.html,.htm,.rtf,.dxf,.svg,.stl,.obj,.step,.stp,.jpg,.jpeg,.png,.webp,.gif,.bmp,.tif,.tiff"> <button type="button" class="sub sm" data-ai="look">매장 사진으로 분위기 읽기</button></p>
      <details><summary>글을 붙여 넣기</summary><textarea id="ai-paste" rows="4" maxlength="20000" aria-label="붙여 넣을 글" placeholder="카톡이나 메모에 있던 매장 소개를 붙여 넣으세요…"></textarea><p class="acts"><button type="button" class="sub sm" data-ai="paste">글 읽기</button></p></details>
      <ul class="ai-limits"><li>형식: PDF, 워드, 엑셀, PPT, HWPX, 마크다운·텍스트, 웹 문서, 사진, 도면(DXF·SVG), 3D(STL·OBJ·STEP). 끌어다 놓아도 됩니다</li><li>개수: 한 번에 6개, 파일마다 10MB까지</li><li>비밀 자료는 빼 주세요. 올린 자료는 Google의 무료 AI로 보냅니다.</li><li>합계 4MB가 넘으면 저장소에 잠깐 올렸다가 읽은 뒤 지웁니다.</li></ul></section>
      <p class="acts"><button type="button" class="sub sm" data-do="shop-open">세부 정보 수정</button></p>
      <dialog id="shop-dlg" class="want-dlg shop-dlg shop-pop" aria-labelledby="shop-dlg-h"><div class="pop-top"><h2 id="shop-dlg-h">세부 정보 수정</h2><button type="button" class="pop-x" data-do="shop-close" aria-label="닫기">✕</button></div>
      <div class="dlg-body">${shopDetailHTML(shop, true)}</div>
      <div class="w-acts"><button type="submit" class="main-btn">저장하기</button></div></dialog>
    <label class="one"><input type="checkbox" name="news"${news ? " checked" : ""}>${AGREE[2][1]}</label>
    ${msgHTML()}<button type="submit" class="main">저장하기</button></form></details>
    ${wantsSlot()}</div><details class="card links"><summary class="sec-h"><h2>로그인 방법</h2></summary><p>연결해 두면 어느 방법으로 로그인해도 같은 계정이 열립니다.</p><ul>${USER.email ? `<li><b>이메일</b><span class="on">${esc(USER.email)}</span></li>` : ""}${rows.map((k) => `<li><b>${SNS[k]}</b>${on.includes(k) ? `<span class="on">연결됨</span>` : `<button type="button" data-link="${k}" aria-label="${SNS[k]} 연결하기">연결하기</button>`}</li>`).join("")}</ul></details></div><div class="logout-row"><button type="button" class="sub sm" data-do="withdraw-open">회원 탈퇴</button> <button type="button" class="sub sm" data-do="logout">로그아웃</button></div>
    <dialog id="withdraw-dlg" class="want-dlg" aria-labelledby="withdraw-h"><form id="withdraw-form" novalidate><div class="pop-top"><h2 id="withdraw-h">회원 탈퇴</h2><button type="button" class="pop-x" data-do="withdraw-close" aria-label="닫기">✕</button></div>
      <div class="dlg-body"><p>계정과 올린 자료가 모두 지워지고 되돌릴 수 없습니다. 같은 계정으로 쓰는 브랜드 웹에서도 탈퇴됩니다. 계속하려면 <b>탈퇴합니다</b>라고 적어 주세요.</p>
      <label class="f">확인 문구<input name="confirm" type="text" autocomplete="off"></label><div class="dlg-msg" aria-live="polite"></div></div>
      <div class="w-acts"><button type="submit" class="main-btn">탈퇴하기</button></div></form></dialog></div>`);
  paintSent(); // 받은 제안·보낸 문의 칸을 채움
}

/* 입력 읽기와 확인 */
const readBiz = (f) => Object.fromEntries(BIZ.map(([k]) => [k, String(f.get(k) || "").trim()]));
const missBiz = (b) => (!b.shopName ? "안경원 이름을 적어 주세요." : !b.person ? "담당자 이름을 적어 주세요." : b.phone.replace(/\D/g, "").length < 8 ? "연락처를 확인해 주세요. 예: 010-1234-5678" : "");
const missAgree = (f) => (f.get("terms") && f.get("privacy") ? "" : "이용약관과 개인정보 수집·이용에 동의해 주세요.");
// 비밀번호 규칙은 브랜드 웹(apps/web/js/screens.js의 missPw)과 같습니다: 8~20자, 영문·숫자·특수문자를 모두 씀
const pwRule = (pw) => (pw.length < 8 || pw.length > 20 ? "비밀번호를 8~20자로 정해 주세요." : /[a-z]/i.test(pw) && /[0-9]/.test(pw) && /[!-/:-@[-`{-~]/.test(pw) ? "" : "비밀번호에 영문, 숫자, 특수문자를 모두 넣어 주세요.");
const missPw = (pw, pw2) => pwRule(pw) || (pw !== pw2 ? "비밀번호 확인이 맞지 않습니다." : "");
// 이메일은 "아이디 @ 주소 고르기"로 나눠 받습니다 (브랜드 웹과 같음). 목록에 없는 주소는 "직접 입력"
const MAIL_DOMAINS = ["naver.com", "gmail.com", "daum.net", "hanmail.net", "kakao.com", "nate.com"];
let mDomain = ""; // 고른 주소 (다시 그릴 때 유지)
function readMail(form) { // 아이디 칸에 주소까지 다 적으면 그대로 쓰고, 아니면 고른 주소를 붙임
  const val = (k) => String(form?.elements[k]?.value ?? "").trim();
  const id = val("emailId"), pick = val("emailDomain"), dom = pick === "own" ? val("emailOwn").replace(/^@/, "") : pick;
  const mail = id.includes("@") ? id : id && dom ? `${id}@${dom}` : id;
  const err = !id ? "이메일 아이디를 적어 주세요."
    : !id.includes("@") && !pick ? "이메일 주소를 골라 주세요. 목록에 없으면 \"직접 입력\"을 고르세요."
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? "이메일 주소를 확인해 주세요. 예: hello@naver.com" : "";
  return { email: mail, pick, err };
}
function keepDraft() {
  const form = $("#join-form") || $("#finish");
  if (!form) return;
  const f = new FormData(form);
  draft = { ...Object.fromEntries(f), ...Object.fromEntries(AGREE.map(([k]) => [k, !!f.get(k)])) };
  if (form.id === "join-form" && !check?.step) { const r = readMail(form); email = r.email; mDomain = r.pick; } // 다시 그려도 적던 이메일을 남김
}
function fail(text) { error = text; info = ""; show(); $(".auth .error")?.scrollIntoView({ block: "center" }); }
const offline = () => (sb ? "" : authOn ? "로그인 서버에 연결하지 못했습니다. 새로 고친 뒤 다시 시도해 주세요." : "화면 시안이라 아직 로그인할 수 없습니다.");

/* 버튼과 양식이 하는 일 */
const SUBMIT = {
  async login(f, form) {
    const pw = String(f.get("pw"));
    const r = readMail(form); email = r.email;
    const bad = r.err || (pw ? "" : "비밀번호를 입력해 주세요.") || offline();
    if (bad) return fail(bad);
    if (!await ask(() => sb.auth.signInWithPassword({ email, password: pw }))) fail(error);
  },
  async find(f, form) {
    const r = readMail(form); email = r.email;
    const bad = r.err || offline();
    if (bad) return fail(bad);
    if (!await ask(() => sb.auth.resetPasswordForEmail(email))) return fail(error);
    mode = "code"; show();
  },
  async code(f) {
    const token = String(f.get("code")).replace(/\D/g, "");
    if (token.length < 6) return fail("메일에 적힌 인증번호를 모두 적어 주세요.");
    if (!await ask(() => sb.auth.verifyOtp({ email, token, type: "recovery" }))) return fail(error);
    mode = "newpw"; show();
  },
  async newpw(f) {
    const pw = String(f.get("pw")), bad = missPw(pw, String(f.get("pw2")));
    if (bad) return fail(bad);
    if (!await ask(() => sb.auth.updateUser({ password: pw }))) return fail(error);
    await ask(() => sb.auth.signOut({ scope: "others" })); // 다른 기기에 남아 있는 로그인을 끊음
    mode = "login"; error = ""; after = "my"; info = "비밀번호를 바꿨습니다."; go("my");
  },
  async "join-form"(f) {
    const pw = String(f.get("pw"));
    const bad = (check?.step === "done" ? "" : "이메일 인증을 먼저 마쳐 주세요.") || missPw(pw, String(f.get("pw2"))) || missAgree(f);
    if (bad) return fail(bad);
    const done = await ask(async () => {
      const r = await vsb.auth.updateUser({ password: pw });
      return r.error?.code === "same_password" ? { data: {} } : r; // 예전 계정이 같은 비밀번호를 적음
    });
    if (!done || !await ask(() => joinSite(vsb, !!f.get("news")))) return fail(error);
    const got = await ask(() => vsb.auth.getSession());
    check = vsb = null; draft = {}; mode = "login"; toMy(); info = "가입이 끝났습니다. 매장 정보를 적어 저장해 주세요. 저장하면 브랜드가 매장을 찾을 수 있습니다.";
    const s = got?.session;
    if (!s || !await ask(() => sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token }))) { error = ""; info = "가입이 끝났습니다. 로그인해 주세요."; show(); }
  },
  async finish(f) {
    const bad = missAgree(f);
    if (bad) return fail(bad);
    const id = USER.id, m = await ask(() => joinSite(sb, !!f.get("news")));
    if (USER?.id !== id) return;
    if (!m) return fail(error);
    MEM = m; draft = {}; info = "가입이 끝났습니다. 매장 정보를 적어 저장해 주세요. 저장하면 브랜드가 매장을 찾을 수 있습니다."; toMy(); paintUser(); show();
  },
  async "withdraw-form"(f, form) {
    const msg = form.querySelector(".dlg-msg");
    if (String(f.get("confirm") || "").trim() !== "탈퇴합니다") { msg.textContent = '확인 문구 "탈퇴합니다"를 그대로 적어 주세요.'; return; }
    if (!sb) { msg.textContent = "화면 시안이라 실제로 탈퇴되지 않습니다."; return; }
    try { await withdrawAccount(); }
    catch { msg.textContent = "탈퇴하지 못했습니다. 잠시 뒤 다시 눌러 주세요. 계속 안 되면 팀에 알려 주세요."; return; }
    $("#withdraw-dlg")?.close();
    onUser(null);
  },
  async "my-form"(f, form) {
    const biz = readBiz(f), bad = missBiz(biz);
    if (bad) return note(form, bad, true);
    const shop = { ages: f.getAll("ages"), price: f.get("price") || "", style: f.getAll("style"), intro: String(f.get("intro")).trim(), want: (meta().shop || {}).want || {}, stock: readStock(f) };
    const news = !!f.get("news"), id = USER.id;
    // 업체 정보는 members 표(join_site), 추천 기준은 계정의 user_metadata.shop에 저장합니다
    const m = demo || await ask(() => saveMember(biz, news));
    const d = demo ? { user: { ...USER, user_metadata: { ...meta(), biz, shop, news } } } : m && await ask(() => sb.auth.updateUser({ data: { shop } }));
    if (USER?.id !== id) return; // 저장하는 사이에 로그아웃함
    if (!demo && m) MEM = m;
    if (d) { USER = d.user; dirty = false; paintUser(); }
    // shops 표(추천·제안에 쓰는 매장 목록) 저장 결과를 확인합니다. 실패하면 창을 닫지 않고 알려서 [저장하기]로 다시 시도하게 합니다
    const shopErr = d && !demo ? await saveShop() : null;
    if (USER?.id !== id) return;
    if (shopErr) return note(form, "매장 정보는 저장했지만 추천에 쓰는 매장 목록에는 저장하지 못했습니다. 잠시 뒤 [저장하기]를 다시 눌러 주세요.", true);
    if (d) closeShopDlgs();
    note(form, d ? (demo ? "바꿨습니다. 예시라 새로 고치면 사라집니다." : "저장했습니다.") : error, !d); // 적던 내용이 사라지지 않게 다시 그리지 않음
  },
  async "shop-pop-form"(f, form) { // 추천 화면의 팝업 저장: 내 매장 저장과 같고, 끝나면 추천을 다시 그림
    await SUBMIT["my-form"](f, form);
    if (location.hash === "#picks") show();
  },
};
const closeShopDlgs = () => document.querySelectorAll("dialog.shop-dlg[open]").forEach((d) => d.close());
function note(form, text, bad) {
  error = info = "";
  const p = `<p class="${bad ? "error" : "info"}" role="${bad ? "alert" : "status"}">${esc(text)}</p>`;
  const box = document.querySelector("dialog.shop-dlg[open] .dlg-msg"); // 세부 정보 창(매장 화면·추천 팝업)이 열려 있으면 그 안에 적음
  if (box) return (box.innerHTML = p);
  form.querySelectorAll(":scope > .error, :scope > .info, :scope > .next-go").forEach((x) => x.remove());
  (form.querySelector(":scope > [type=submit]") || form.querySelector("[type=submit]")).insertAdjacentHTML("beforebegin", p);
}
// 세부 정보 창: 매장 정보 칸과 같은 form(#my-form)에 있어서 저장하기가 같은 함수로 저장됩니다
function openShopDlg() {
  const d = $("#shop-dlg"); if (!d) return;
  d.querySelector(".dlg-msg").innerHTML = "";
  if (!d.open) d.showModal();
}
// 회원 탈퇴: 내 업로드 파일을 먼저 지우고 (DB 함수가 남은 파일이 있으면 거부), 계정을 지웁니다.
// 순서와 근거: apps/server/sql/withdraw_v1.sql (브랜드 웹 apps/web/js/auth.js의 withdrawAccount와 같음). 실패하면 던집니다.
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
const ACT = {
  async "mail-send"() {
    const r = check?.step ? { email, err: "" } : readMail($("#join-form"));
    const mail = r.email, step = check?.step || "", bad = r.err || offline();
    email = mail;
    const back = (text) => { check = { step, msg: text, bad: true }; show(); };
    if (bad) return back(bad);
    vsb = window.supabase.createClient(CONFIG.url, CONFIG.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "eyeon-verify" } });
    const ok = await ask(() => vsb.auth.signInWithOtp({ email }));
    keepDraft();
    if (!ok) { const t = error; error = ""; return back(t); }
    check = { step: "sent", msg: "메일로 보낸 인증번호를 적어 주세요. 안 보이면 스팸함을 확인해 주세요." }; show();
  },
  async "mail-check"() {
    const token = $('[name="mailCode"]').value.replace(/\D/g, "");
    const d = token.length < 6 ? null : await ask(() => vsb.auth.verifyOtp({ email, token, type: "email" }));
    keepDraft();
    if (!d) { check = { step: "sent", msg: error || "메일에 적힌 인증번호를 모두 적어 주세요.", bad: true }; error = ""; return show(); }
    // 이미 있는 계정인지 봅니다. 안경원에 가입했으면 로그인으로, 브랜드 웹에만 가입했으면 그 비밀번호로 로그인한 뒤 가입을 마칩니다.
    const rows = (await vsb.from("members").select("role,joined_at").eq("user_id", d.user.id)).data || [];
    const shopJoined = rows.some((r) => r.role === "shop" && r.joined_at), other = rows.some((r) => r.joined_at) || !!d.user?.user_metadata?.joined;
    if (shopJoined || other) {
      await ask(() => vsb.auth.signOut({ scope: "local" }));
      if (shopJoined) check = { step: "", msg: ALREADY, bad: true };
      else { check = vsb = null; draft = {}; mode = "login"; error = ""; info = "이미 EyeOn 계정이 있는 이메일입니다. 브랜드 웹에서 쓰는 비밀번호로 로그인하면 안경원 가입을 이어서 마칩니다."; }
    } else check = { step: "done", msg: "인증했습니다." };
    show();
  },
  "mail-edit"() { check = null; show(); },
  "shop-open"() { openShopDlg(); },
  "shop-close"() { closeShopDlgs(); },
  "shop-edit"() { openShopEditor(); }, // 추천 화면의 "내 매장에서 정보 수정"
  "withdraw-open"() { const d = $("#withdraw-dlg"); if (d && !d.open) { d.querySelector(".dlg-msg").textContent = ""; d.showModal(); } },
  "withdraw-close"() { $("#withdraw-dlg")?.close(); },
  async logout() { if (demo) { location.href = location.pathname; return; } if (sb) await ask(() => sb.auth.signOut({ scope: "local" })); onUser(null); }, // 이 기기에서만
};
// Supabase 기본값은 카카오에 이메일까지 요청해 막히므로(KOE205) 동의 항목을 비워 요청합니다. 설명: docs/spec/20261211_login_v1.md
const socialOptions = (provider) => ({ redirectTo: location.origin + location.pathname, ...(provider === "kakao" ? { queryParams: { scope: "" } } : {}) });
const LINK_KEY = "eyeon-link"; // 연결하러 나갔다는 표시
const AFTER_KEY = "eyeon-after"; // 카카오·Google로 나가기 전에 하려던 일

document.addEventListener("click", async (e) => {
  if (e.target.closest('a[href^="#"]')) error = info = "";
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "signup") { mode = "join"; error = info = ""; check = null; draft = {}; return go("login"); } // 윗줄의 회원가입
  if (b.id === "join") { if (USER) return ACT.logout(); mode = "login"; error = info = ""; return go("login"); }
  if (b.dataset.mode) {
    if (["code", "newpw"].includes(mode) && USER) return ACT.logout();
    mode = b.dataset.mode; error = info = ""; check = null; draft = {}; return show();
  }
  if (b.dataset.do) { keepDraft(); error = info = ""; b.disabled = true; await ACT[b.dataset.do](); b.disabled = false; return; }
  if (b.dataset.sns) {
    const bad = offline();
    if (bad) return fail(bad);
    try { sessionStorage.setItem(AFTER_KEY, after); } catch { /* 첫 화면으로 돌아옴 */ }
    if (!await ask(() => sb.auth.signInWithOAuth({ provider: b.dataset.sns, options: socialOptions(b.dataset.sns) }))) fail(error);
  }
  if (b.dataset.link) {
    if (dirty && !confirm("저장하지 않은 매장 정보가 사라집니다. 계속할까요?")) return;
    try { sessionStorage.setItem(LINK_KEY, b.dataset.link); } catch { /* 안내만 못 함 */ }
    if (!await ask(() => sb.auth.linkIdentity({ provider: b.dataset.link, options: socialOptions(b.dataset.link) }))) { takeLink(); dirty = false; fail(error); }
  }
});
document.addEventListener("submit", async (e) => {
  if (!SUBMIT[e.target.id]) return;
  e.preventDefault();
  const form = e.target, button = e.submitter || form.querySelector("[type=submit]");
  if (button.disabled) return;
  keepDraft(); error = info = "";
  button.disabled = true; // 두 번 눌리지 않게
  await SUBMIT[form.id](new FormData(form), form);
  button.disabled = false;
});
// 가입 화면: 비밀번호 규칙은 칸 아래에 빨간 글로, 확인 칸은 맞을 때만 초록 글로 (브랜드 웹과 같음)
document.addEventListener("input", (e) => {
  const f = e.target.form;
  if (!f || f.id !== "join-form" || !["pw", "pw2"].includes(e.target.name)) return;
  const pw = f.elements.pw.value, v2 = f.elements.pw2.value;
  const ruleBox = f.querySelector(".pw-msg"), warn = f.querySelector(".pw-warn");
  const rule = pw ? pwRule(pw) : "";
  ruleBox.textContent = rule;
  ruleBox.classList.toggle("is-empty", !rule);
  const same = v2 === pw, msg = !v2 || rule ? "" : same ? "비밀번호가 일치합니다." : "비밀번호가 맞지 않습니다.";
  warn.textContent = msg;
  warn.classList.toggle("is-empty", !msg);
  warn.classList.toggle("ok", !!msg && same);
});
document.addEventListener("keydown", (e) => { // 인증번호 칸의 Enter는 가입이 아니라 확인
  if (e.target.name === "mailCode" && e.key === "Enter") { e.preventDefault(); $('[data-do="mail-check"]').click(); }
});
let dirty = false; // 내 페이지에 저장하지 않은 내용이 있는지
document.addEventListener("input", (e) => {
  if (e.target.form?.id === "my-form") dirty = true;
  const box = e.target.closest(".agree");
  if (!box) return;
  const all = box.querySelector("[data-all]"), each = [...box.querySelectorAll("[name]")];
  if (e.target === all) each.forEach((x) => { x.checked = all.checked; }); else all.checked = each.every((x) => x.checked);
});

/* 로그인 상태 */
function paintUser() { // 윗줄: 로그인하면 회원가입·로그인은 숨기고 내 매장을 보임 (로그아웃은 내 매장 맨 아래)
  paintTop();
}
// 탭을 다시 열 때도 같은 사람으로 여러 번 불립니다.
function onUser(user) {
  const before = USER?.id, first = !sessionSeen;
  sessionSeen = true;
  if (!first && before === user?.id) return; // 적던 내용이 지워지지 않게
  USER = user || null; MEM = null;
  if (before) { draft = {}; check = vsb = null; error = info = ""; mode = "login"; email = ""; after = ""; $("#my").innerHTML = ""; } // 앞사람의 내용이 남지 않게
  dirty = false;
  clearMall(); if (typeof clearChat === "function") clearChat();
  if (!USER) { ready = true; paintUser(); return before ? go("home") : show(); }
  // members 표에서 안경원 가입 정보를 읽는 동안은 로그인 화면을 비워 둡니다. onAuthStateChange 안에서 기다리지 않게 미룹니다.
  ready = false; paintUser(); show();
  const id = USER.id;
  setTimeout(async () => { const m = await loadMem(id); if (USER?.id !== id) return; MEM = m; ready = true; paintUser(); show(); });
}
function takeLink() {
  try { const p = sessionStorage.getItem(LINK_KEY); sessionStorage.removeItem(LINK_KEY); return SNS[p] ? p : ""; } catch { return ""; }
}
function takeAfter() { // 남의 값이 들어와도 아는 화면으로만 보냄
  try { const a = sessionStorage.getItem(AFTER_KEY) || ""; sessionStorage.removeItem(AFTER_KEY); return /^(ask\/[\w-]+|proposals|my|picks)$/.test(a) ? `#${a}` : "#login"; } catch { return "#login"; }
}
async function afterLink(provider) {
  const code = back.get("error_code") || back.get("error"), d = code ? null : await ask(() => sb.auth.getUser());
  if (d?.user && d.user.id === USER?.id) USER = d.user;
  if (!USER) return;
  const ok = (USER.identities || []).some((x) => x.provider === provider);
  error = ok && !code ? "" : AUTH_ERROR[code] || "연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
  info = `${SNS[provider]} 계정을 연결했습니다.`;
  go("my");
}
async function loadSocial() { // 실패하면 버튼 없이 이메일만
  try {
    const r = await fetch(`${CONFIG.url}/auth/v1/settings`, { headers: { apikey: CONFIG.key } });
    const on = (await r.json()).external || {};
    social = ["google", "kakao"].filter((k) => on[k]); // 브랜드 웹과 같은 순서
    keepDraft();
    if (!$("#login")?.querySelector('[name="emailId"]').value && !dirty) show(); // 적던 내용이 있으면 그대로 둠
  } catch { /* 이메일만 */ }
}
function startAuth() {
  if (!authOn) return;
  if (!window.supabase) { ready = true; return; }
  sb = window.supabase.createClient(CONFIG.url, CONFIG.key, { auth: { flowType: "pkce" } });
  // 이 안에서는 다른 sb.auth 함수를 기다리면 안 됩니다 (Supabase 안내: 서로 기다리다 멈춤).
  sb.auth.onAuthStateChange((event, session) => {
    const a = session?.user?.app_metadata || {}, by = a.providers || [a.provider];
    if (session && !by.includes("email") && by.some((x) => SNS[x])) { // 연결하지 않은 채 카카오·Google로 만든 계정
      takeLink(); ready = true; error = NOT_LINKED; mode = "login";
      if (returned) history.replaceState(null, "", location.pathname);
      setTimeout(() => sb.auth.signOut({ scope: "local" }));
      return go("login");
    }
    const first = event === "INITIAL_SESSION";
    if (first && returned) history.replaceState(null, "", location.pathname + takeAfter());
    if (first && returned && !session) {
      ready = true; takeLink();
      error = (back.get("error_description") || "").includes(EMAIL_FIRST) ? NOT_LINKED : "로그인을 마치지 못했습니다. 다시 시도해 주세요.";
      return go("login");
    }
    onUser(session?.user);
    if (event === "PASSWORD_RECOVERY") { mode = "newpw"; error = info = ""; show(); } // 비밀번호 찾기 메일의 링크로 옴: 새 비밀번호 화면 (브랜드 웹과 같음)
    const link = first ? takeLink() : "";
    if (link && returned && USER) setTimeout(() => afterLink(link)); // 이 함수가 끝난 뒤에 확인
  });
  loadSocial();
}
