// 로컬 시험용 가짜 Supabase (local_work_sync.py). 진짜 서버에는 아무것도 보내지 않습니다.
// 표와 사진은 Python 쪽(window.fakeCall)에 있어서 새로고침하거나 다른 브라우저로 열어도 남습니다.
// save_brand_work의 규칙은 apps/server/sql/brand_works_v1.sql과 같게 흉내 냅니다 (진짜 함수는 SQL로 따로 확인).
(() => {
  const b64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.readAsDataURL(blob); });
  const slow = Number(localStorage.getItem("fake-delay") || 0); // 서버가 늦게 답하는 상황
  const call = async (op, arg) => { if (slow) await new Promise((ok) => setTimeout(ok, slow)); return JSON.parse(await window.fakeCall(JSON.stringify({ op, user: user?.id, arg }))); };
  const id = localStorage.getItem("fake-user"), user = id ? { id, email: `${id}@eyeon.test`, identities: [], app_metadata: { provider: "email", providers: ["email"] } } : null;
  let hear = () => {};
  const query = (table) => {
    const q = { select: () => q, eq: () => q, order: () => q, in: () => q, limit: () => q, is: () => q, gte: () => q, range: () => q,
      maybeSingle: () => call("one", table), single: () => call("one", table), then: (ok, no) => call("all", table).then(ok, no) };
    return q;
  };
  window.supabase = { createClient: () => ({
    auth: {
      onAuthStateChange: (fn) => { hear = fn; setTimeout(() => fn("INITIAL_SESSION", user ? { user, access_token: "t" } : null), 0); return { data: { subscription: { unsubscribe() {} } } }; },
      getSession: async () => ({ data: { session: user ? { user, access_token: "t" } : null } }),
      signOut: async () => { localStorage.removeItem("fake-user"); return {}; },
    },
    from: query,
    rpc: (name, arg) => call("rpc", { name, arg }),
    storage: { from: (box) => ({
      upload: async (path, file, opt) => call("upload", { box, path, type: opt?.contentType || file.type, data: await b64(file) }),
      download: async (path) => { const r = await call("download", { box, path }); if (r.error) return r; const bin = atob(r.data.data); return { data: new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))], { type: r.data.type }), error: null }; },
      remove: async () => ({ data: [], error: null }),
    }) },
  }) };
})();
