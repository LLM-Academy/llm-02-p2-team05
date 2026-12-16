// 화면 방문 기록: 어느 화면이 많이 열리는지 관리자 앱에서 보려고, 화면이 바뀔 때마다 한 줄 남깁니다 (apps/server/sql/page_views_v1.sql).
// 담는 것은 앱 이름, 화면 이름, 탭을 닫으면 사라지는 임의 번호뿐입니다. 로그인 id·이메일·사용자가 넣은 글은 보내지 않습니다.
// 공개 키가 없거나(시안), 내 컴퓨터(localhost), 자동 시험 브라우저에서는 보내지 않습니다. 실패해도 화면에는 아무 일도 없습니다.
(() => {
  const TRACK_APP = "web";
  const cfg = typeof AUTH_CONFIG === "undefined" ? {} : AUTH_CONFIG;
  if (!cfg.url || !cfg.key || navigator.webdriver || ["localhost", "127.0.0.1"].includes(location.hostname)) return;
  let sid = "";
  try { sid = sessionStorage.getItem("eyeon-sid") || ""; if (!sid) sessionStorage.setItem("eyeon-sid", (sid = crypto.randomUUID())); } catch { sid = crypto.randomUUID(); }
  let last = "";
  const send = (screen) => {
    screen = String(screen || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
    if (!screen || screen === last) return;
    last = screen;
    try {
      fetch(`${cfg.url}/rest/v1/rpc/track_view`, {
        method: "POST", keepalive: true,
        headers: { apikey: cfg.key, "Content-Type": "application/json" },
        body: JSON.stringify({ p_app: TRACK_APP, p_screen: screen, p_session: sid }),
      }).catch(() => {});
    } catch { /* 기록하지 못해도 화면은 그대로 */ }
  };
  // 브랜드 웹: studio.js가 화면을 그릴 때마다 body의 data-screen을 바꿉니다.
  const seen = () => send(document.body.dataset.screen);
  new MutationObserver(seen).observe(document.body, { attributes: true, attributeFilter: ["data-screen"] });
  seen();
})();
