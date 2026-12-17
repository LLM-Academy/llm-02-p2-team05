// 작업 자동 저장: 로그인한 계정의 브랜드 정보·제품·상세페이지·카탈로그를 DB(brand_works, brand_work_items)에 올립니다.
// 설명은 docs/spec/20261216_work_autosave_v1.md. 표와 함수는 apps/server/sql/brand_works_v1.sql.
// - 올리는 때: save()가 부르는 cloudSoon() 뒤 1.2초. 바뀐 제품만 올립니다 (제품마다 판 번호 rev로 충돌을 알아봄).
// - 사진(data:image)은 비공개 상자 work-photos에 올리고 글에는 "eyeon-photo:<이름>"만 남깁니다. 불러올 때 같은 data URL로 되돌립니다.
// - 불러오기는 로그인 직후, 화면을 그리기 전에 합니다 (auth.js onUser). 불러오지 못하면 서버를 덮어쓰지 않도록 올리기를 멈춥니다.
// - 시안(demo)·공유 링크·로그인 전·Supabase 설정이 비었을 때는 아무것도 하지 않습니다.
const CS = { rev: 0, itemRev: {}, sent: {}, workSent: "", urlRef: new Map(), refUrl: new Map(), timer: 0, busy: false, again: false, blocked: "", state: "", fails: 0 };
const CS_REF = "eyeon-photo:", CS_BOX = "work-photos", CS_EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const csOn = () => !!(sb && USER && authOn && !demo && !shared);
const csKey = () => `${SAVE}:sync:${USER.id}`;

function csState(state, text) {
  CS.state = state;
  let el = document.getElementById("cloud-state");
  if (!el) { el = document.createElement("div"); el.id = "cloud-state"; el.setAttribute("role", "status"); el.addEventListener("click", (e) => { if (e.target.closest("button")) csRetry(); }); document.body.append(el); }
  el.dataset.state = state;
  el.innerHTML = state === "fail" ? `${esc(text)} <button type="button">다시 시도</button>` : esc(text || "");
  el.hidden = !text;
}
function csRetry() { CS.fails = 0; if (CS.blocked) { csPull(USER.id).then(() => { location.reload(); }, () => csState("fail", "아직 불러오지 못했습니다.")); } else cloudSoon(0); }

// 이 계정 폴더에 이미 있는 사진 이름. 계정마다 한 번 읽습니다 (못 읽으면 빈 목록으로 두고 올릴 때 중복을 걸러 냄).
let csHaveP = null;
function csHave() {
  const uid = USER.id;
  if (!csHaveP || csHaveP.uid !== uid) {
    const p = sb.storage.from(CS_BOX).list(uid, { limit: 10000 }).then(({ data, error }) => new Set(error ? [] : (data || []).map((f) => f.name)), () => new Set());
    csHaveP = { uid, p };
  }
  return csHaveP.p;
}

// 사진 → 저장소. data URL 하나를 올리고 참조 글을 돌려줍니다 (올릴 수 없는 모양이면 그대로 둠).
async function csUpload(url) {
  if (CS.urlRef.has(url)) return CS.urlRef.get(url);
  const m = /^data:(image\/(?:png|jpeg|webp));base64,/.exec(url);
  if (!m) return url;
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(url)))].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
  const name = `${hash}.${CS_EXT[m[1]]}`, have = await csHave();
  // 이름이 내용으로 만든 값이라 같은 이름이면 같은 사진입니다. 이미 있으면 올리지 않습니다.
  // 덮어쓰지 않습니다 (upsert는 수정 권한이 필요한데 상자에 수정 권한이 없어 400이 남). 이미 있다는 400(409)은 성공으로 봅니다.
  if (!have.has(name)) {
    const blob = await (await fetch(url)).blob();
    const { error } = await sb.storage.from(CS_BOX).upload(`${USER.id}/${name}`, blob, { contentType: m[1], upsert: false });
    if (error && !/exists|Duplicate|409/i.test(`${error.message || ""} ${error.statusCode || ""}`)) throw error;
    have.add(name);
  }
  CS.urlRef.set(url, CS_REF + name); CS.refUrl.set(CS_REF + name, url);
  return CS_REF + name;
}
function csUrls(v, out = new Set()) {
  if (typeof v === "string") { if (v.startsWith("data:image/")) out.add(v); }
  else if (Array.isArray(v)) v.forEach((x) => csUrls(x, out));
  else if (v && typeof v === "object") for (const k in v) csUrls(v[k], out);
  return out;
}
// 글로 바꾼 모양 (사진은 참조로). 올릴 사진은 먼저 모두 올립니다.
async function csPack(v) {
  await Promise.all([...csUrls(v)].map(csUpload));
  return JSON.stringify(v, (k, x) => (typeof x === "string" && CS.urlRef.has(x) ? CS.urlRef.get(x) : x));
}
async function csDown(ref) {
  if (CS.refUrl.has(ref)) return CS.refUrl.get(ref);
  const { data, error } = await sb.storage.from(CS_BOX).download(`${USER.id}/${ref.slice(CS_REF.length)}`);
  if (error || !data) throw error || new Error("photo");
  const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(data); });
  CS.refUrl.set(ref, url); CS.urlRef.set(url, ref);
  return url;
}
async function csUnpack(text) {
  const refs = [...new Set(text.match(/eyeon-photo:[0-9a-f]{24}\.(?:png|jpg|webp)/g) || [])];
  await Promise.all(refs.map(csDown));
  return JSON.parse(text, (k, x) => (typeof x === "string" && x.startsWith(CS_REF) && CS.refUrl.has(x) ? CS.refUrl.get(x) : x));
}

// 지금 화면의 작업을 서버 모양으로 나눕니다.
async function csSplit() {
  DB.items[DB.at] = S;
  const ids = DB.items.map(mlId), items = {};
  for (const p of DB.items) { const { undo, ...rest } = p; items[mlId(p)] = await csPack(rest); }
  const { items: _, ...rest } = DB;
  return { work: await csPack({ ...rest, order: ids, at: DB.at }), items };
}
const csLoad = () => { try { Object.assign(CS, JSON.parse(localStorage.getItem(csKey())) || {}); } catch {} };
const csSave = () => { try { localStorage.setItem(csKey(), JSON.stringify({ rev: CS.rev, itemRev: CS.itemRev, sent: CS.sent, workSent: CS.workSent })); } catch {} };

async function csFlush() {
  if (!csOn() || CS.blocked) return;
  if (CS.busy) { CS.again = true; return; }
  CS.busy = true; CS.again = false;
  const id = USER.id;
  try {
    csState("saving", "저장 중…");
    const { work, items } = await csSplit();
    if (USER?.id !== id) return;
    const send = Object.entries(items).filter(([k, v]) => CS.sent[k] !== v).map(([k, v]) => ({ id: k, rev: CS.itemRev[k] || 0, body: v }));
    const gone = Object.keys(CS.itemRev).filter((k) => !(k in items));
    if (work === CS.workSent && !send.length && !gone.length) { csState("ok", CS.state === "fail" ? "" : "저장됨"); return; }
    const { data, error } = await sb.rpc("save_brand_work", { p_work: work === CS.workSent ? null : work, p_rev: CS.rev, p_items: send, p_gone: gone });
    if (error) throw error;
    if (USER?.id !== id) return;
    if (data.work_conflict || data.conflicts.length) { CS.blocked = "conflict"; csState("fail", "다른 기기에서 먼저 바뀐 내용이 있어 저장을 멈췄습니다."); return; }
    CS.rev = data.rev;
    if (work !== CS.workSent) CS.workSent = work;
    for (const [k, r] of Object.entries(data.items)) { CS.itemRev[k] = r; CS.sent[k] = items[k]; }
    for (const k of gone) { delete CS.itemRev[k]; delete CS.sent[k]; }
    csSave(); CS.fails = 0; csState("ok", "저장됨");
  } catch (e) {
    CS.fails++; csState("fail", "서버에 저장하지 못했습니다. 이 브라우저에는 저장돼 있습니다.");
    CS.timer = setTimeout(csFlush, Math.min(60000, 5000 * 2 ** CS.fails));
  } finally { CS.busy = false; if (CS.again) cloudSoon(); }
}
function cloudSoon(ms = 1200) { if (!csOn() || CS.blocked || DBKEY !== saveKey()) return; clearTimeout(CS.timer); CS.timer = setTimeout(csFlush, ms); }
addEventListener("beforeunload", (e) => { if (csOn() && !CS.blocked && (CS.timer || CS.busy || CS.state === "fail")) { e.preventDefault(); e.returnValue = ""; } });

// 로그인 직후 서버의 작업을 읽어 이 브라우저 저장 칸(localStorage)에 합칩니다. 던지면 CS.blocked를 두고 올리기를 멈춥니다.
async function csPull(id) {
  if (!csOn()) return;
  Object.assign(CS, { rev: 0, itemRev: {}, sent: {}, workSent: "", blocked: "load" });
  csLoad();
  // 두 표는 서로 기다릴 이유가 없어 동시에 읽습니다 (요청 한 번이 0.6초쯤 걸려 차례로 읽으면 그만큼 더 기다림, 2026-12-17 측정)
  const [w, it] = await Promise.all([sb.from("brand_works").select("body,rev").maybeSingle(), sb.from("brand_work_items").select("id,body,rev")]);
  if (w.error || it.error) throw w.error || it.error;
  if (USER?.id !== id) return;
  const serverItems = it.data || [];
  if (!w.data && !serverItems.length) { CS.blocked = ""; return; } // 서버에 아직 없음: 이 브라우저 것을 올립니다
  const key = saveKey();
  let local = null; try { local = JSON.parse(localStorage.getItem(key)); } catch {}
  const localItems = new Map((local?.items || []).map((p) => [p.id, p]));
  const merged = new Map(), extra = [];
  for (const row of serverItems) {
    const text = typeof row.body === "string" ? row.body : JSON.stringify(row.body), mine = localItems.get(row.id);
    const synced = CS.itemRev[row.id];
    let useServer = true;
    if (mine && synced === row.rev) useServer = false; // 서버가 그대로면 이 브라우저 것이 최신
    else if (mine && synced !== undefined) { // 양쪽이 바뀜: 서버 것을 쓰고 이 브라우저 것은 따로 보존
      const { undo, ...rest } = mine;
      if ((await csPack(rest)) !== CS.sent[row.id]) extra.push({ ...mine, id: crypto.randomUUID(), a: { ...mine.a, name: `${mine.a?.name || "제품"} (이 브라우저)` } });
    }
    if (useServer) { merged.set(row.id, await csUnpack(text)); CS.itemRev[row.id] = row.rev; CS.sent[row.id] = text; }
    else merged.set(row.id, mine);
  }
  for (const [k, p] of localItems) if (!merged.has(k) && !(k in CS.itemRev)) merged.set(k, p); // 서버에 없는 새 제품은 올립니다 (서버에서 지운 것은 CS.itemRev에 남아 있어 버립니다)
  for (const k of Object.keys(CS.itemRev)) if (!serverItems.some((r) => r.id === k)) { delete CS.itemRev[k]; delete CS.sent[k]; }
  const wk = w.data ? await csUnpack(typeof w.data.body === "string" ? w.data.body : JSON.stringify(w.data.body)) : {};
  const order = (wk.order || []).filter((k) => merged.has(k));
  for (const k of merged.keys()) if (!order.includes(k)) order.push(k);
  const list = [...order.map((k) => merged.get(k)), ...extra];
  const { order: _o, at, ...rest } = wk;
  const use = w.data && w.data.rev !== CS.rev; // 서버의 브랜드 정보가 더 새로우면 서버 것
  const db = { ...(local || {}), ...(use || !local ? rest : {}), items: list, at: Math.min(use || !local ? at || 0 : local.at || 0, Math.max(0, list.length - 1)) };
  if (w.data) { CS.rev = w.data.rev; CS.workSent = typeof w.data.body === "string" ? w.data.body : JSON.stringify(w.data.body); }
  if (list.length) localStorage.setItem(key, JSON.stringify(db));
  csSave(); CS.blocked = "";
}
async function cloudLoad(id) { // 실패해도 화면은 열되, 서버를 덮어쓰지 않도록 올리기를 멈춥니다
  try { await csPull(id); csState("ok", ""); } catch { if (USER?.id === id) csState("fail", "서버의 작업을 불러오지 못했습니다. 저장을 멈췄습니다."); }
}
