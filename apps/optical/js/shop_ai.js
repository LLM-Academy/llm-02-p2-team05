// 안경원 AI 도우미 (2단계): B4 이야기로 찾는 안경, B7 사진으로 찾는 안경, B1 매장 사진 읽기, B2 자료·글 읽기, B3 소개글 초안.
// 설계: docs/agent/20261215_agent_master_v7.md 1절, 7절. AI는 초안만 만들고, 안경원이 [맞아요]를 눌러야 저장·적용됩니다.
// 서버: apps/server/src/api/shop_ai.py (/ai/wishes_chat, want_photo, shop_look, shop_read, intro_draft). wants.js 다음에 불러옵니다.
// 사진은 이 화면에서 줄이고 다시 그려(위치 정보 제거) 보내며 저장하지 않습니다. 목소리 입력은 없습니다.
const AI = { mode: "", busy: false, msg: "", talk: "", asked: [], q: "", draft: null, done: {}, photo: null, look: null, read: null, intro: "", iq: "", iasked: [], saved: false, talkSaved: false, profile: null };
const AI_NOTE = "AI가 지금 답하지 못했습니다. 잠시 뒤 다시 해 보시거나 직접 적어 주세요.";
/* 왜 못 답했는지 사람이 알아볼 말로 (서버가 준 설명이 있으면 그대로). 어느 경우든 직접 적는 길을 함께 알립니다 */
function aiWhy(e) {
  const s = e?.status, tail = " 급하면 아래 칸에 직접 적어 주세요.";
  if (s === 401 || s === 403) return "로그인이 끝났습니다. 다시 로그인한 뒤 해 주세요.";
  if (s === 413) return "올린 파일이 너무 큽니다. 파일마다 10MB, 모두 더해 14MB 안으로 줄여 주세요.";
  if (s === 503 || s === 429) return `${e.detail || "AI가 붐비거나 오늘 쓸 수 있는 횟수를 다 썼습니다. 잠시 뒤 다시 해 주세요."}${tail}`;
  if (e?.message === "timeout") return `AI가 90초 안에 답하지 못했습니다. 자료를 줄이거나 잠시 뒤 다시 해 주세요.${tail}`;
  if (e?.message === "network") return `AI 서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 새로 고침해 주세요.${tail}`;
  return `AI 서버가 오류를 냈습니다${s ? ` (${s})` : ""}. 잠시 뒤 다시 해 주세요.${tail}`;
}
const AI_PHOTO_NOTE = "사진은 AI에 보내기 전에 크기를 줄이고 위치 정보를 지웁니다. 보낸 사진은 저장하지 않습니다. 사람 얼굴이 나오지 않게 찍어 주세요.";

/* 서버 부르기. 로그인한 사람의 표를 Authorization에 실어 보냅니다 */
async function aiCall(path, body, form) {
  let token = "";
  try { token = (await sb?.auth.getSession())?.data?.session?.access_token || ""; } catch { /* 예시 화면 */ }
  let r;
  try {
    r = await fetch(`${AI_URL}/ai/${path}`, { method: "POST", body: form ? body : JSON.stringify(body), signal: AbortSignal.timeout(90000),
      headers: { ...(form ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  } catch (e) { // 서버까지 가지 못함: 시간 초과(90초)와 연결 실패를 나눕니다
    throw Object.assign(new Error(e?.name === "TimeoutError" ? "timeout" : "network"), { status: 0 });
  }
  if (!r.ok) {
    let detail = "";
    try { const j = await r.json(); detail = typeof j.detail === "string" ? j.detail : ""; } catch { /* 본문이 없으면 상태 번호만 */ }
    throw Object.assign(new Error(String(r.status)), { status: r.status, detail });
  }
  return r.json();
}
/* 사진 줄이기: 긴 쪽 1024px, JPEG로 다시 그려 EXIF(위치 정보)를 없앱니다 */
async function shrinkPhoto(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8).split(",")[1];
}
const aiPhotos = (files, max) => Promise.all([...files].filter((f) => /^image\//.test(f.type)).slice(0, max).map(shrinkPhoto));

/* 찾는 안경 칸의 [+ 말로] [+ 사진으로] (wants.js가 부름) */
function aiAddButtons(full) {
  return `<button type="button" class="sub sm" data-ai="talk"${full ? " disabled" : ""}>+ 말로 알려 주기</button> <button type="button" class="sub sm" data-ai="photo"${full ? " disabled" : ""}>+ 사진으로</button>`;
}

/* 창 */
function aiDlg() {
  let d = $("#ai-dlg");
  if (!d) { d = document.createElement("dialog"); d.id = "ai-dlg"; d.className = "want-dlg ai-dlg"; document.body.append(d); d.addEventListener("close", () => { AI.mode = ""; }); }
  return d;
}
const aiClose = () => $("#ai-dlg")?.close();
const aiOpen = (mode, init = {}) => { Object.assign(AI, { mode, busy: false, msg: "", draft: null, done: {}, saved: false, talkSaved: false }, init); aiDraw(); const d = aiDlg(); if (!d.open) d.showModal(); };
const aiHead = (t, lead) => `<h2>${t}</h2>${lead ? `<p class="w-note">${lead}</p>` : ""}`;
const aiFoot = (extra = "") => `<p class="error" id="ai-err" role="alert"${AI.msg ? "" : " hidden"}>${esc(AI.msg)}</p><div class="w-acts">${extra}<button type="button" class="sub" data-ai="close">닫기</button></div>`;
const aiBusy = (t) => `<p class="w-note" role="status">${t}</p>`;
function aiDraw() {
  const d = aiDlg(), m = AI.mode;
  const body = m === "talk" ? drawTalk() : m === "photo" ? drawPhoto() : m === "look" ? drawLook() : m === "read" ? drawRead() : m === "intro" ? drawIntro() : "";
  d.innerHTML = `<div class="ai-body">${body}</div>`;
}

/* ① B4 이야기로 찾는 안경 */
const wantLine = (s) => specText(s || {}) || "조건 없음";
function itemRow(c, i) {
  const st = AI.done[`c${i}`], hit = c.match_card_id && WS.rows.find((r) => r.id === c.match_card_id);
  return `<li class="wcard ${st ? "is-off" : ""}"><div class="wc-top">${c.priority ? `<span class="wc-pri">${c.priority}순위</span>` : ""}<b>${esc(c.label)}</b>${st ? `<span class="wc-st">${st === "saved" ? "저장함" : st === "draft" ? "초안으로 둠" : "건너뜀"}</span>` : ""}</div>
    <p class="wc-spec">${esc(wantLine(c.spec))}</p>${c.note ? `<p class="wc-note">${esc(c.note)}</p>` : ""}${hit ? `<p class="w-note">지금 있는 카드 "${esc(hit.label)}"을 고칩니다.</p>` : ""}
    ${st ? "" : `<div class="wc-acts"><button type="button" class="sub sm" data-ai="yes:c${i}">맞아요</button><button type="button" class="plain" data-ai="skip:c${i}">건너뛰기</button></div>`}</li>`;
}
function drawTalk() {
  const out = AI.draft, asking = AI.q && AI.asked.length < 2;
  let h = aiHead("말로 알려 주기", "찾는 안경을 말하듯 적어 주세요. 연락처는 적지 마세요. AI가 읽고 카드 초안을 만듭니다. [맞아요]를 눌러야 저장됩니다.");
  h += `<form id="ai-talk" novalidate><label class="f"><span>찾는 안경 <small>2000자까지</small></span><textarea name="talk" rows="4" maxlength="2000" placeholder="예: 요즘 중장년 손님이 많아서 가벼운 티타늄 반무테를 제일 찾고, 투명 뿔테 라운드도 조금 필요해요.">${esc(AI.talk)}</textarea></label>
    ${asking ? `<label class="f"><span>${esc(AI.q)}</span><input name="ans" maxlength="500" placeholder="한 줄로 답해 주세요"></label>` : ""}
    <div class="w-acts"><button type="submit" class="main-btn"${AI.busy ? " disabled" : ""}>${AI.busy ? "읽는 중…" : asking ? "답하고 다시 읽기" : out ? "다시 읽기" : "읽어 보기"}</button></div></form>`;
  if (AI.asked.length) h += `<ul class="ai-asked">${AI.asked.map((a) => `<li><small>${esc(a.q)}</small> ${esc(a.a)}</li>`).join("")}</ul>`;
  if (out) {
    const o = out.overall || {}, has = o.story || Object.keys(o.spec || {}).length || o.note, empty = !has && !out.cards.length;
    if (empty) h += `<p class="w-note">${AI.src && AI.src !== "ai" ? AI_NOTE : "글에서 찾는 안경을 읽지 못했습니다. 종류나 모양을 조금 더 적어 주세요."}</p>`;
    if (has) h += `<div class="w-all"><div><h3>전체 <small>모든 안경에 공통</small></h3>${o.story ? `<p class="w-story">${esc(o.story)}</p>` : ""}<p class="wc-spec">${esc(wantLine(o.spec))}${o.spec?.avoid?.length ? ` · 피하고 싶은 것: ${esc(o.spec.avoid.join(", "))}` : ""}</p>${AI.done.all ? `<span class="wc-st">${AI.done.all === "saved" ? "저장함" : "건너뜀"}</span>` : ""}</div>
      ${AI.done.all ? "" : `<div class="wc-acts"><button type="button" class="sub sm" data-ai="yes:all">${allCard() ? "전체에 적용" : "맞아요"}</button><button type="button" class="plain" data-ai="skip:all">건너뛰기</button></div>`}</div>`;
    if (out.cards.length) h += `<ul class="wcards">${out.cards.map(itemRow).join("")}</ul>`;
  }
  const left = out ? out.cards.filter((_, i) => !AI.done[`c${i}`]).length : 0;
  return h + aiFoot(left ? `<button type="button" class="sub" data-ai="drafts">나머지는 초안으로 두기</button>` : "");
}
const mergeSpec = (old, next) => ({ ...(old || {}), ...Object.fromEntries(Object.entries(next || {}).filter(([, v]) => filled(v))) });
async function rememberTalk() {
  if (AI.talkSaved || demo || !sb || !USER) return;
  AI.talkSaved = true;
  try { await sb.from("shop_want_talks").insert({ shop_id: USER.id, talk: AI.talk.slice(0, 2000), asked: AI.asked }); } catch { /* 원문 보관은 없어도 됨 */ }
}
async function talkSave(key, status) {
  const out = AI.draft, fail = (e) => { AI.msg = WANT_ERR_TEXT[wantErr(e)] || WANT_ERR_TEXT.fail; };
  let r;
  if (key === "all") {
    const o = out.overall, old = allCard(), row = { spec: mergeSpec(old?.spec, o.spec), story: o.story || old?.story || "", note: o.note || old?.note || "", label: "" };
    r = await runWant(() => (old ? WS.store.update(old.id, row) : WS.store.insert({ level: "all", status: "active", source: "talk", ...row })));
  } else {
    const c = out.cards[+key.slice(1)], old = c.match_card_id && WS.rows.find((x) => x.id === c.match_card_id);
    if (!old && itemCards().length >= WANT_MAX) { AI.msg = WANT_ERR_TEXT.max; return false; }
    const row = { spec: mergeSpec(old?.spec, c.spec), note: c.note || old?.note || "", priority: c.priority || old?.priority || null, label: old?.label || c.label };
    r = await runWant(() => (old ? WS.store.update(old.id, row) : WS.store.insert({ level: "item", status, source: "talk", ...row })));
  }
  if (r.error) { fail(r.error); return false; }
  WS.rows = WS.rows.some((x) => x.id === r.data.id) ? WS.rows.map((x) => (x.id === r.data.id ? r.data : x)) : [...WS.rows, r.data];
  AI.msg = ""; rememberTalk(); paintWants();
  return true;
}
async function talkRead(form) {
  const f = new FormData(form), talk = String(f.get("talk") || "").trim(), ans = String(f.get("ans") || "").trim();
  if (!talk) { AI.msg = "찾는 안경을 한두 문장 적어 주세요."; return aiDraw(); }
  if (AI.q && AI.asked.length < 2) { if (!ans) { AI.msg = "질문에 한 줄로 답해 주세요."; AI.talk = talk; return aiDraw(); } AI.asked = [...AI.asked, { q: AI.q, a: ans }]; }
  if (talk !== AI.talk) AI.asked = AI.asked.filter((a) => a.q === AI.q && a.a === ans); // 글을 고쳤으면 앞의 질문·대답은 새 글에 맞지 않을 수 있음
  Object.assign(AI, { talk, busy: true, msg: "", q: "" }); aiDraw();
  const now = { overall: allCard() ? { story: allCard().story || "", spec: allCard().spec || {} } : {}, cards: itemCards().map((c) => ({ id: c.id, label: c.label, spec: c.spec })) };
  try {
    const r = await aiCall("wishes_chat", { talk, now, asked: AI.asked.slice(0, 2) });
    Object.assign(AI, { draft: r.out || { overall: {}, cards: [] }, src: r.source, q: r.out?.question || "", done: {} });
  } catch (e) { AI.msg = aiWhy(e); }
  AI.busy = false; aiDraw();
}

/* ② B7 사진으로 찾는 안경 */
function drawPhoto() {
  const o = AI.photo, c = o?.card;
  let h = aiHead("사진으로 찾는 안경", `찾는 안경과 닮은 사진 1~3장을 골라 주세요. ${AI_PHOTO_NOTE}`);
  h += `<form id="ai-photo" novalidate><label class="f"><span>사진 <small>3장까지</small></span><input type="file" name="photos" accept="image/*" multiple></label>
    <label class="f"><span>한마디 <small>선택, 100자까지</small></span><input name="hint" maxlength="100" placeholder="예: 이 느낌인데 조금 더 가벼운 것"></label>
    <div class="w-acts"><button type="submit" class="main-btn"${AI.busy ? " disabled" : ""}>${AI.busy ? "읽는 중…" : "읽어 보기"}</button></div></form>`;
  if (o && !c) h += `<p class="w-note">${AI.src && AI.src !== "ai" ? AI_NOTE : "안경이 잘 보이지 않아 카드를 만들지 못했습니다. 안경이 크게 나오게 다시 찍어 주세요."}</p>`;
  if (c) h += `<ul class="wcards"><li class="wcard"><div class="wc-top"><b>${esc(c.label)}</b></div><p class="wc-spec">${esc(wantLine(c.spec))}</p>${c.note ? `<p class="wc-note">${esc(c.note)}</p>` : ""}${o.unclear?.length ? `<p class="w-note">잘 안 보여 비워 둔 것: ${esc(o.unclear.join(", "))}</p>` : ""}
    <p class="w-note">참고 사진은 저장하지 않고, 브랜드에게도 보이지 않습니다.</p>
    ${AI.saved ? `<span class="wc-st active">저장함</span>` : `<div class="wc-acts"><button type="button" class="sub sm" data-ai="pyes:active">맞아요</button><button type="button" class="plain" data-ai="pyes:draft">초안으로 두기</button></div>`}</li></ul>`;
  return h + aiFoot();
}
async function photoRead(form) {
  const files = form.elements.photos.files;
  if (!files.length) { AI.msg = "사진을 1장 이상 골라 주세요."; return aiDraw(); }
  Object.assign(AI, { busy: true, msg: "", photo: null, saved: false }); aiDraw();
  try {
    const photos = await aiPhotos(files, 3);
    if (!photos.length) throw new Error("none");
    const r = await aiCall("want_photo", { photos, hint: String(new FormData(form).get("hint") || "").slice(0, 100) });
    AI.photo = r.out || { card: null, visual: {}, unclear: [] }; AI.src = r.source;
  } catch (e) { AI.msg = e.status === 400 ? "사진을 읽지 못했습니다. 사진 파일(JPG, PNG)인지 확인해 주세요." : aiWhy(e); }
  AI.busy = false; aiDraw();
}
async function photoSave(status) {
  const o = AI.photo, c = o.card;
  if (itemCards().length >= WANT_MAX) { AI.msg = WANT_ERR_TEXT.max; return aiDraw(); }
  const r = await runWant(() => WS.store.insert({ level: "item", status, source: "photo", label: c.label, spec: c.spec, note: c.note || "", visual: o.visual || {}, ref_public: false }));
  if (r.error) AI.msg = WANT_ERR_TEXT[wantErr(r.error)] || WANT_ERR_TEXT.fail; else { WS.rows = [...WS.rows, r.data]; AI.saved = true; AI.msg = ""; paintWants(); }
  aiDraw();
}

/* ③ B1 매장 사진 읽기 (확정해야 매장 정보에 저장) */
const profStore = () => (demo ? { get: async () => ({ data: AI.profile }), put: async (data) => { AI.profile = { data }; return {}; } }
  : { get: () => sb.from("shop_profiles").select("data").eq("shop_id", USER.id).maybeSingle(),
      put: (data) => sb.from("shop_profiles").upsert({ shop_id: USER.id, source: "photo", data, confirmed_at: new Date().toISOString(), updated_at: new Date().toISOString() }) });
async function shopVibe() { try { return ((await profStore().get())?.data?.data || {}).vibe || []; } catch { return []; } }
function drawLook() {
  const o = AI.look;
  let h = aiHead("매장 사진으로 분위기 읽기", `매장 안쪽, 진열대 사진을 1~6장 골라 주세요. ${AI_PHOTO_NOTE}`);
  h += `<form id="ai-look" novalidate><label class="f"><span>매장 사진 <small>6장까지</small></span><input type="file" name="photos" accept="image/*" multiple></label>
    <div class="w-acts"><button type="submit" class="main-btn"${AI.busy ? " disabled" : ""}>${AI.busy ? "읽는 중…" : "읽어 보기"}</button></div></form>`;
  if (o) {
    const none = !o.vibe.length && !o.summary && !Object.keys(o.display || {}).length && !o.gaps.length;
    if (none) h += `<p class="w-note">${AI.src && AI.src !== "ai" ? AI_NOTE : "사진에서 안경 진열을 읽지 못했습니다. 진열대가 보이게 다시 찍어 주세요."}</p>`;
    else {
      h += `<div class="w-all"><div><h3>읽은 것 <small>맞는지 봐 주세요</small></h3>${o.summary ? `<p class="w-story">${esc(o.summary)}</p>` : ""}${o.vibe.length ? `<p class="wc-spec">분위기: ${esc(o.vibe.join(", "))}</p>` : ""}${Object.keys(o.display || {}).length ? `<p class="wc-spec">많이 보이는 안경: ${esc(wantLine(o.display))}</p>` : ""}${o.unclear?.length ? `<p class="w-note">잘 안 보여 비워 둔 것: ${esc(o.unclear.join(", "))}</p>` : ""}</div></div>`;
      if (o.gaps.length) h += `<h3>진열이 적어 보이는 안경 <small>초안 카드로 둘 수 있습니다</small></h3><ul class="wcards">${o.gaps.map((g, i) => `<li class="wcard"><b>${esc(g.label)}</b><p class="wc-spec">${esc(wantLine(g.spec))}</p></li>`).join("")}</ul>`;
      h += AI.saved ? `<p class="info" role="status">매장 정보에 저장했습니다.</p>` : `<div class="w-acts"><button type="button" class="main-btn" data-ai="lyes">맞아요, 저장하기</button></div>`;
    }
  }
  return h + aiFoot();
}
async function lookRead(form) {
  const files = form.elements.photos.files;
  if (!files.length) { AI.msg = "사진을 1장 이상 골라 주세요."; return aiDraw(); }
  Object.assign(AI, { busy: true, msg: "", look: null, saved: false }); aiDraw();
  try {
    const photos = await aiPhotos(files, 6);
    if (!photos.length) throw new Error("none");
    const r = await aiCall("shop_look", { photos });
    AI.look = { vibe: [], display: {}, gaps: [], summary: "", unclear: [], ...(r.out || {}) }; AI.src = r.source;
  } catch (e) { AI.msg = e.status === 400 ? "사진을 읽지 못했습니다. 사진 파일(JPG, PNG)인지 확인해 주세요." : aiWhy(e); }
  AI.busy = false; aiDraw();
}
async function lookSave() {
  const o = AI.look, r = await runWant(() => profStore().put({ vibe: o.vibe, display: o.display, summary: o.summary }));
  if (r.error) { AI.msg = r.error.code === "PGRST205" || r.error.code === "42P01" ? "매장 정보 저장 기능을 준비하고 있습니다." : WANT_ERR_TEXT.fail; return aiDraw(); }
  const room = Math.max(0, WANT_MAX - itemCards().length);
  for (const g of o.gaps.slice(0, room)) { // 적어 보이는 안경은 초안 카드로 (켜는 것은 안경원이)
    const w = await runWant(() => WS.store.insert({ level: "item", status: "draft", source: "photo_gap", label: g.label, spec: g.spec, note: "" }));
    if (!w.error) WS.rows = [...WS.rows, w.data];
  }
  AI.saved = true; AI.msg = ""; paintWants(); aiDraw();
}

/* ④ B2 자료·글 읽기 → 폼 칸 채우기 (저장은 [저장하기]) */
const KEY_TEXT = { area: "지역", ages: "손님 나이대", price: "가격대", style: "찾는 스타일", intro: "매장 소개" };
const valText = (k, v) => (k === "ages" ? v.map((x) => nameOf(AGES, x)).join(", ") : k === "style" ? v.map((x) => nameOf(STYLES, x)).join(", ") : k === "price" ? nameOf(PRICES, v) : v);
function drawRead() {
  const o = AI.read;
  let h = aiHead("자료에서 매장 정보 찾기", "AI가 찾은 값을 보여 드립니다. 맞는 것만 골라 폼에 채우세요. 채운 뒤 [저장하기]를 눌러야 저장됩니다.");
  if (AI.busy) return h + aiBusy("자료를 읽는 중입니다…") + aiFoot();
  if (o) {
    const rows = ["area", "ages", "price", "style"].filter((k) => filled(o[k]));
    if (!rows.length && !AI.msg) h += `<p class="w-note">${AI.src && AI.src !== "ai" ? AI_NOTE : "자료에서 찾은 값이 없습니다. 지역, 손님 나이대, 가격대가 적힌 글이 있으면 다시 올려 주세요."}</p>`;
    else h += `<form id="ai-read" novalidate><ul class="ai-found">${rows.map((k) => { const q = (o.found || []).find((f) => f.key === k); return `<li><label><input type="checkbox" name="k" value="${k}" checked> <b>${KEY_TEXT[k]}</b> ${esc(valText(k, o[k]))}</label>${q?.quote ? `<small>원문: ${esc(q.quote)}</small>` : `<small>원문 근거 없음: 직접 확인해 주세요</small>`}</li>`; }).join("")}</ul>
      <div class="w-acts"><button type="submit" class="main-btn">맞아요, 폼에 채우기</button></div></form>`;
  }
  return h + aiFoot();
}
async function readStart(files, note) {
  Object.assign(AI, { busy: true, msg: "", read: null }); aiOpen("read", { busy: true, read: null });
  try {
    const fd = new FormData();
    [...files].slice(0, 6).forEach((f) => fd.append("files", f));
    if (note) fd.append("note", note.slice(0, 20000));
    const r = await aiCall("shop_read", fd, true);
    AI.read = r.out || {}; AI.src = r.source;
  } catch (e) { AI.msg = e.message === "400" ? "올린 파일을 읽을 수 없습니다. 파일 종류(HWP 제외)와 크기(10MB)를 확인해 주세요." : aiWhy(e); AI.read = {}; }
  AI.busy = false; aiDraw();
}
function readFill(keys) {
  const f = $("#my-form"), o = AI.read;
  if (!f) return;
  $("#my-info")?.setAttribute("open", "");
  const tick = (name, vals) => f.querySelectorAll(`[name="${name}"]`).forEach((i) => { i.checked = vals.includes(i.value); });
  if (keys.includes("area") && f.elements.area) f.elements.area.value = o.area;
  if (keys.includes("ages")) tick("ages", o.ages);
  if (keys.includes("price")) tick("price", [o.price]);
  if (keys.includes("style")) tick("style", o.style);
  aiClose();
  openShopDlg(); // 채운 값은 세부 정보 창에서 바로 보고 고칩니다
  f.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ⑤ B3 소개글 초안 (칸에 채울 뿐 저장은 [저장하기]) */
function drawIntro() {
  let h = aiHead("소개글 초안", "폼에 적은 지역·나이대·가격대·찾는 안경으로 소개글을 만듭니다. 마음에 들면 [맞아요]로 칸에 채우세요. [저장하기]를 눌러야 저장됩니다.");
  if (AI.busy) return h + aiBusy("초안을 만드는 중입니다…") + aiFoot();
  if (AI.intro && AI.iq && AI.iasked.length < 2) h += `<div class="ai-ask"><label for="ai-ians"><b>AI가 하나 물어봅니다</b> ${esc(AI.iq)}</label><input id="ai-ians" maxlength="300" placeholder="한 줄로 답해 주세요"><div class="w-acts"><button type="button" class="main-btn" data-ai="ianswer">답하고 다시 쓰기</button><button type="button" class="sub" data-ai="iskip">묻지 않고 이 초안 쓰기</button></div></div>`;
  if (AI.intro && AI.iasked.length) h += `<ul class="ai-asked">${AI.iasked.map((a) => `<li><small>${esc(a.q)}</small> ${esc(a.a)}</li>`).join("")}</ul>`;
  if (AI.intro) h += `<blockquote class="ai-intro">${esc(AI.intro)}</blockquote><p class="w-note">연락처나 없는 사실이 들어 있지 않은지 읽어 보세요.</p><div class="w-acts"><button type="button" class="sub" data-ai="intro">다시 만들기</button><button type="button" class="main-btn" data-ai="iyes">맞아요</button></div>`;
  else if (!AI.msg) h += `<p class="w-note">${AI_NOTE}</p>`;
  return h + aiFoot();
}
async function introStart(again = false) { // again: 되물음에 답하고 다시 쓰는 경우 (앞의 질문·대답을 이어 보냄)
  const f = $("#my-form");
  if (!f) return;
  if (!again) AI.iasked = [];
  const fd = new FormData(f), vibe = await shopVibe();
  Object.assign(AI, { busy: true, msg: "", intro: "", iq: "" }); aiOpen("intro", { busy: true, intro: "" });
  try {
    const r = await aiCall("intro_draft", { area: String(fd.get("area") || "").slice(0, 60), ages: fd.getAll("ages"), price: String(fd.get("price") || ""), style: fd.getAll("style"),
      vibe: vibe.slice(0, 4), wants: itemCards().filter((c) => c.status !== "off").map((c) => c.label).slice(0, 6), ...(AI.iasked.length ? { asked: AI.iasked.slice(0, 2) } : {}) });
    AI.intro = r.out?.intro || "";
    AI.iq = AI.intro && AI.iasked.length < 2 ? r.out?.question || "" : ""; // AI가 되묻는 질문 한 개 (최대 2번)
  } catch (e) { AI.intro = ""; AI.msg = e?.status === 422 ? "고른 항목이 너무 많거나 형식이 맞지 않아 초안을 만들지 못했습니다. 항목을 줄여서 다시 눌러 주세요." : aiWhy(e); }
  AI.busy = false; aiDraw();
}

/* 화면 연결 */
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-ai]");
  if (!b || b.disabled) return;
  const [what, arg] = b.dataset.ai.split(":");
  if (what === "close") return aiClose();
  if (what === "talk") { if (WS.state === "ok") aiOpen("talk", { talk: "", asked: [], q: "" }); return; }
  if (what === "photo") { if (WS.state === "ok") aiOpen("photo", { photo: null }); return; }
  if (what === "look") return aiOpen("look", { look: null });
  if (what === "upload") return $("#ai-files")?.click();
  if (what === "paste") { const t = $("#ai-paste")?.value.trim(); return t ? readStart([], t) : null; }
  if (what === "intro") return introStart();
  if (what === "ianswer") { const a = ($("#ai-ians")?.value || "").trim().slice(0, 300); if (!a) { AI.msg = "질문에 한 줄로 답해 주세요."; return aiDraw(); } AI.msg = ""; AI.iasked.push({ q: AI.iq, a }); return introStart(true); }
  if (what === "iskip") { AI.iq = ""; return aiDraw(); }
  if (what === "iyes") { const t = $("#my-form [name=intro]"); if (t) t.value = AI.intro.slice(0, 200); aiClose(); return openShopDlg(); }
  if (what === "lyes") return lookSave();
  if (what === "pyes") return photoSave(arg);
  if (what === "skip") { AI.done[arg] = "skip"; return aiDraw(); }
  if (what === "yes") { b.disabled = true; const ok = await talkSave(arg, "active"); if (ok) AI.done[arg] = "saved"; return aiDraw(); }
  if (what === "drafts") {
    for (const [i, c] of AI.draft.cards.entries()) { if (AI.done[`c${i}`]) continue; if (!(await talkSave(`c${i}`, "draft"))) break; AI.done[`c${i}`] = "draft"; }
    return aiDraw();
  }
});
document.addEventListener("submit", (e) => {
  const id = e.target.id, run = { "ai-talk": talkRead, "ai-photo": photoRead, "ai-look": lookRead }[id];
  if (run) { e.preventDefault(); if (!AI.busy) run(e.target); return; }
  if (id === "ai-read") { e.preventDefault(); readFill(new FormData(e.target).getAll("k")); }
});
document.addEventListener("change", (e) => { if (e.target.id === "ai-files" && e.target.files.length) { readStart(e.target.files, ""); e.target.value = ""; } });
