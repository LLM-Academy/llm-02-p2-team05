// 간편 로그인 흐름 (OAuth 2.0 인가 코드 방식). 세 회사 모두 같은 순서입니다.
// 1. 버튼을 누르면 그 회사 로그인 화면으로 이동 (state 값을 만들어 이 탭에 잠깐 보관)
// 2. 로그인 뒤 이 페이지로 ?code=...&state=... 를 붙여 돌아옴
// 3. state가 맞으면 code를 우리 서버(AUTH_CONFIG.server)로 보냄. 토큰 교환과 판매자 계정 처리는 서버가 함
// 브라우저는 토큰이나 비밀 값을 다루지 않습니다.

const AUTH_URL = {
  google: (c, back, state) => `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: c.clientId, redirect_uri: back, response_type: "code", scope: "openid email profile", state })}`,
  kakao: (c, back, state) => `https://kauth.kakao.com/oauth/authorize?${new URLSearchParams({ client_id: c.restKey, redirect_uri: back, response_type: "code", state })}`,
  naver: (c, back, state) => `https://nid.naver.com/oauth2.0/authorize?${new URLSearchParams({ client_id: c.clientId, redirect_uri: back, response_type: "code", state })}`,
};
const authBack = () => location.origin + location.pathname; // 각 회사에 Redirect URI로 등록할 주소
const authReady = (who) => Object.values(AUTH_CONFIG[who] || {}).every(Boolean);

// 버튼을 눌렀을 때. 키가 없으면 false를 돌려주고, 부른 쪽이 시안 동작(작업실로 이동)을 합니다.
function startLogin(who) {
  if (!AUTH_URL[who] || !authReady(who)) return false;
  const state = crypto.getRandomValues(new Uint32Array(4)).join("-");
  sessionStorage.setItem("eyeon-auth", JSON.stringify({ who, state }));
  location.assign(AUTH_URL[who](AUTH_CONFIG[who], authBack(), state));
  return true;
}

// 회사 로그인 화면에서 돌아왔을 때 (페이지를 열 때 한 번 부름). 처리했으면 true.
async function finishLogin() {
  const q = new URLSearchParams(location.search);
  if (!q.has("code") && !q.has("error")) return false;
  const saved = JSON.parse(sessionStorage.getItem("eyeon-auth") || "null");
  sessionStorage.removeItem("eyeon-auth");
  history.replaceState(null, "", authBack()); // 주소창에서 code를 지움
  const fail = (msg) => { sMode = "signup"; sError = msg; look("signup"); return true; };
  if (q.has("error")) return fail("로그인을 취소했거나 실패했습니다. 다시 시도해 주세요.");
  if (!saved || saved.state !== q.get("state")) return fail("로그인 확인 값이 맞지 않습니다. 처음부터 다시 시도해 주세요.");
  if (!AUTH_CONFIG.server) return fail("로그인 서버가 아직 연결되지 않아 로그인을 마칠 수 없습니다.");
  try {
    const r = await fetch(`${AUTH_CONFIG.server}/auth/${saved.who}`, {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: q.get("code"), state: q.get("state"), redirect_uri: authBack() }),
    });
    if (!r.ok) throw new Error(String(r.status));
    look("list");
  } catch {
    fail("로그인 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
  }
  return true;
}
