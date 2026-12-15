// 짧은 링크: 메일에 넣는 카탈로그(#c=)·상세페이지(#b=) 긴 링크를 https://<웹 주소>/?s=<번호>로 바꿉니다.
// 긴 링크의 # 뒤 내용을 Supabase share_links 표에 저장합니다 (apps/server/sql/share_links_v1.sql, 설명 docs/spec/20261215_short_link_v1.md).
// 로그인했을 때만 만듭니다. 못 만들면(예시 화면, 로그인 전, 인터넷 끊김, 표를 아직 안 만듦) 긴 링크를 그대로 씁니다.
const SHORT_KEY = "eyeon-short";
const SHORT = (() => { try { return JSON.parse(localStorage.getItem(SHORT_KEY)) || {}; } catch { return {}; } })(); // 긴 링크 → 짧은 링크
const shortWait = new Set();
let shortTimer = 0;
const shortOf = (long) => SHORT[long] || "";
// 긴 링크를 넘기면, 짧은 링크가 있으면 그것을, 없으면 만들기를 시작하고 일단 긴 링크를 돌려줍니다
function shortLink(long) {
  if (!long || SHORT[long]) return SHORT[long] || long;
  const m = long.match(/#([cb])=(.+)$/);
  if (!m || shortWait.has(long) || typeof sb === "undefined" || !sb || !USER) return long;
  shortWait.add(long);
  sb.rpc("make_share_link", { kind: m[1], body: m[2] }).then(({ data, error }) => {
    shortWait.delete(long);
    if (error || !/^[0-9a-f]{15}$/.test(data || "")) return;
    SHORT[long] = `${long.split(/[?#]/)[0]}?s=${data}`;
    try { const keep = Object.entries(SHORT).slice(-200); localStorage.setItem(SHORT_KEY, JSON.stringify(Object.fromEntries(keep))); } catch { /* 저장 공간이 없으면 이번 창에서만 기억 */ }
    clearTimeout(shortTimer);
    shortTimer = setTimeout(() => { if (document.activeElement?.id !== "sf-mail") render(); }, 150); // 메일을 고치는 중이면 다시 그리지 않음
  }, () => shortWait.delete(long));
  return long;
}
// 글 안의 긴 링크를 아는 만큼 짧은 링크로 바꿉니다 (메일을 고친 뒤 짧은 링크가 생겼을 때 등)
const shortSwap = (t) => t.replace(/https?:\/\/[^"'\s<>]+#[cb]=[A-Za-z0-9_.\-]+/g, (u) => SHORT[u] || u);
// 짧은 링크로 열었을 때: 번호로 내용을 받아 긴 링크 모양(#c= / #b=)으로 바꾼 뒤 평소처럼 엽니다
async function shortOpen(id) {
  if (!/^[0-9a-f]{15}$/.test(id) || !AUTH_CONFIG.url || !AUTH_CONFIG.key || !window.supabase) return false;
  try {
    const anon = window.supabase.createClient(AUTH_CONFIG.url, AUTH_CONFIG.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "eyeon-short" } });
    const { data, error } = await anon.rpc("open_share_link", { link: id });
    const row = !error && Array.isArray(data) ? data[0] : null;
    if (!row || !["c", "b"].includes(row.kind)) return false;
    history.replaceState(null, "", `${location.pathname}?s=${id}#${row.kind}=${row.body}`);
    return true;
  } catch { return false; }
}
