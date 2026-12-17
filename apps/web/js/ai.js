// AI 연결: 파일 읽어 채우기, 요약, 판매처 추천, 홍보물 글, 말로 고치기, 보낼 글, 착용샷.
// 키는 서버에만 있습니다. 서버가 꺼져 있으면 AI 없이 기존 화면 그대로 동작합니다.
const AT_HOME = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const AI_URL = AT_HOME ? "http://localhost:" + (/[?&]ai=(\d{4,5})\b/.exec(location.search)?.[1] || 8000) : ""; /* 내 컴퓨터에서 서버를 다른 번호로 켰으면 주소 뒤에 ?ai=8001 */ // 배포하면 웹과 AI 서버가 같은 주소입니다 (/ai/...)
const AI = { text: false, image: false, busy: {}, err: {}, read: null, note: "", shops: {}, coming: null, wear: { mode: "wear", model: "", shot: "face", angle: "front", pose: "front", scene: "studio", note: "", item: -1, src: "", shots: [], seed: 1 } };

// watch: 만드는 과정을 한 조각씩 받을 함수 (live.js)
async function callAI(path, body, watch) {
  const form = body instanceof FormData, headers = form || !body ? {} : { "Content-Type": "application/json" };
  const token = body && sb ? (await sb.auth.getSession()).data.session?.access_token : ""; // 서버가 로그인을 확인합니다
  if (token) headers.Authorization = "Bearer " + token;
  if (watch) headers.Accept = "application/x-ndjson, application/json";
  let r;
  try {
    r = await fetch(AI_URL + "/ai/" + path, body ? { method: "POST", body: form ? body : JSON.stringify(body), headers, signal: AbortSignal.timeout(295000) } : { signal: AbortSignal.timeout(20000) });
  } catch { throw new Error("AI 서버에 연결하지 못했습니다. " + (AT_HOME ? "서버가 켜져 있는지 확인해 주세요." : "잠시 뒤 다시 해 주세요.")); }
  if (watch && r.ok && r.headers.get("content-type")?.includes("ndjson")) return readLive(r, watch);
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof out.detail === "string" ? out.detail : "AI가 처리하지 못했습니다. 다시 해 주세요.");
  return out;
}
// 한 줄에 하나씩 오는 JSON. 마지막 줄이 결과(done)입니다.
async function readLive(r, watch) {
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let left = "", chunk;
  try {
    while (!(chunk = await reader.read()).done) {
      const rows = (left + chunk.value).split("\n");
      left = rows.pop();
      for (const row of rows) {
        const x = JSON.parse(row);
        if (x.t === "done") return x.out;
        if (x.t === "error") throw Object.assign(new Error(x.detail), { told: true });
        watch(x);
      }
    }
  } catch (e) { if (e.told) throw e; }
  throw new Error("AI의 답을 받다가 끊겼습니다. 다시 해 주세요.");
}
// 한 번에 하나씩. 끝나면 화면을 다시 그립니다.
async function withAI(name, job) {
  if (AI.busy[name]) return;
  AI.busy[name] = true; AI.err[name] = ""; render();
  try { return await job(); } catch (e) { AI.err[name] = e.message; } finally { AI.busy[name] = false; render(); }
}
const busyHTML = (text) => `<p class="ai-busy" role="status"><span aria-hidden="true"></span>${text}</p>`;
const errHTML = (name) => (AI.err[name] ? `<p class="bf-err" role="alert">${esc(AI.err[name])}</p>` : "");
const offHTML = (kind) => (AI[kind] ? "" : `<p class="inote">지금은 AI 서버에 연결되어 있지 않습니다. ${AT_HOME ? "서버를 켠 뒤" : "잠시 뒤"} 새로 고침해 주세요.</p>`);

// AI에 보내는 사실. 연락처는 보내지 않습니다.
function aiFacts(p = S) {
  return withProduct(p, () => {
    const out = {}, put = (k, v) => { if (v) out[k] = String(v); };
    for (const k of ORDER) {
      if (["photo", "email", "lenses", "pride", "origin", "year", "story"].includes(k) || S.a[k] === undefined || S.a[k] === "ask") continue;
      put(Q[k].cap, show(k));
    }
    put("자랑할 점", (S.a.pride || []).filter((x) => ["light", "flex"].includes(x)).map((x) => label(PRIDES, x)).join(", "));
    if (S.a.origin === "ok") put("원산지", "Made in Korea");
    put("대표가 직접 적은 강점", (S.own || []).join(", "));
    put("대표가 직접 적은 브랜드 강점", (DB.brand.own || []).join(", "));
    put("브랜드 이름", DB.site.name);
    for (const [k, q] of BQ()) { const v = DB.brand[k]; if (v && v !== "skip" && !["site", "email"].includes(k)) put({ motto: "브랜드 한 문장", target: "주 고객", story: "브랜드 이야기", strengths: "브랜드 강점", quote: "대표 한마디", year: "시작한 해" }[k] || q.cap, q.show(v)); }
    return out;
  });
}
// 글과 디자인은 판매처를 고르기 전에 만들므로, 고른 유형에 맞춥니다.
const shopFacts = () => { const x = KINDS.find(([k]) => k === S.kind); return x ? { 유형: x[1], 설명: x[2], 중요하게보는것: x[3], 글투: x[4] } : {}; };
// 보낼 그룹을 골랐으면 그 그룹이 찾는 점도 함께 (kinds.js pageUse). 상세페이지의 글과 디자인에만 씁니다. 이름은 prompts/copy.md, design.md와 같아야 합니다
const pageShop = (p = S) => ({ ...shopFacts(), ...(p.groupInfo ? { "보낼 그룹": p.groupInfo.label, "보낼 그룹 특징": p.groupInfo.trait } : {}) });
// 그룹 이름은 우리끼리 쓰는 말이라, AI가 글에 적었으면 그 문장을 뺍니다
function noGroupName(c, label) {
  if (!c || !label) return c;
  const ok = (x) => !x || !`${x.ko || ""} ${x.en || ""}`.includes(label);
  return { ...c, ...(ok(c.sub) ? {} : { sub: null }), ...Object.fromEntries(["points", "brand", "ads"].filter((k) => Array.isArray(c[k])).map((k) => [k, c[k].filter(ok)])) };
}
const copyKey = (p = S) => withProduct(p, () => JSON.stringify([aiFacts(), S.shop || S.kind])); // S.shop: 순서를 바꾸기 전에 저장한 제품의 글을 그대로 씀
// 정보가 바뀌면 예전 글은 쓰지 않습니다 (틀린 숫자가 남지 않게).
const copyNow = () => (S.copy && (shared || S.copyKey === copyKey()) ? S.copy : null);

/* 파일에서 정보 채우기 */
const READ_TYPES = ".pdf,.docx,.xlsx,.pptx,.hwpx,.odt,.ods,.odp,.txt,.md,.markdown,.csv,.tsv,.json,.xml,.yaml,.yml,.html,.htm,.rtf,.dxf,.svg,.stl,.obj,.step,.stp,.jpg,.jpeg,.png,.webp,.gif,.bmp,.tif,.tiff";
const BCAP = { site: "브랜드 이름", motto: "한 문장", target: "고객층", story: "소개 글", strengths: "강점", year: "시작한 해", ...Object.fromEntries(BPROF.map(([k, n]) => [k, n])) };
const showAs = (k, v, brand) => (brand ? BQ().find((x) => x[0] === k)[1].show(v) : withProduct({ ...fresh(), a: { [k]: v } }, () => show(k)));
// 파일 올리기 안내 (요약 불렛). 브랜드 화면은 오른쪽 칸에 따로 둡니다
const LIMITS_HTML = `<ul class="ai-limits"><li>형식: PDF, 워드, 엑셀, PPT, HWPX, 마크다운·텍스트, 웹 문서, 사진, 도면(DXF·SVG), 3D(STL·OBJ·STEP). 끌어다 놓아도 됩니다</li><li>개수: 한 번에 6개, 파일마다 10MB까지</li><li>비밀 자료는 빼 주세요.</li><li>합계 4MB가 넘으면 저장소에 잠깐 올렸다가 읽은 뒤 지웁니다.</li></ul>`;
// 브랜드 파일 올리기: AI 자동 채우기와 직접 적기를 나눠 보입니다
function brandReadHTML() {
  return `<section class="ai-read" aria-labelledby="ai-read-t"><div class="ai-drop" data-drop-read>
      <div class="ai-head"><h2 id="ai-read-t">회사 소개서·카탈로그 올리기</h2><span class="ai-tag">AI가 자동으로 채움</span></div>
      <p class="acts"><button type="button" class="main" data-ai="pick-files"${AI.text ? "" : " disabled"}>파일 올리기</button></p>
      <details${AI.note ? " open" : ""}><summary>글을 붙여 넣어 채우기</summary><textarea id="ai-note" rows="4" maxlength="20000" aria-label="붙여 넣을 글" placeholder="회사 소개 글을 붙여 넣으세요.">${esc(AI.note)}</textarea><button type="button" class="sub" data-ai="read-note"${AI.text ? "" : " disabled"}>글 읽어서 채우기</button></details>
      ${errHTML("read")}${offHTML("text")}</div></section>`; // 직접 적기는 아래 "다음: 세부 정보" 줄 (inputs.js brandHTML)
}
function readHTML() {
  const r = AI.read, mine = r && (r.of === S || view === "brand") ? r : null;
  if (AI.busy.read) return `<section class="ai-read">${busyHTML("파일을 읽고 있습니다. 10~30초쯤 걸립니다.")}</section>`;
  if (mine) return reviewHTML(mine);
  const brand = view === "brand";
  if (brand) return brandReadHTML();
  return `<section class="ai-read" aria-labelledby="ai-read-t"><div class="ai-drop" data-drop-read><div class="ai-head"><h2 id="ai-read-t">${brand ? "회사 소개서·카탈로그" : "사양서·단가표"}</h2>${brand ? "" : `<span class="ai-tag">AI가 자동으로 채움</span>`}</div>
      <p>${brand ? "AI가 읽어 채웁니다. 끌어다 놓아도 됩니다." : "AI가 읽어 채웁니다. 끌어다 놓아도 됩니다."}</p>
      <p class="acts"><button type="button" class="main" data-ai="pick-files"${AI.text ? "" : " disabled"}>파일 올리기</button></p>
      <details${AI.note ? " open" : ""}><summary>글을 붙여 넣기</summary><textarea id="ai-note" rows="4" maxlength="20000" aria-label="붙여 넣을 글" placeholder="${brand ? "회사 소개 글을 붙여 넣으세요." : "제품 설명을 붙여 넣으세요."}">${esc(AI.note)}</textarea><button type="button" class="sub" data-ai="read-note"${AI.text ? "" : " disabled"}>글 읽어서 채우기</button></details>
      ${errHTML("read")}${offHTML("text")}</div></section>`;
}
// 파일마다 값이 다르게 읽힌 칸(서버 conflicts)을 AI가 되묻는 질문으로 보여 줍니다. 두 값 중 하나를 고르면 그 값으로 채웁니다.
const sameVal = (a, b) => String(a).replace(/\s+/g, "").toLowerCase() === String(b).replace(/\s+/g, "").toLowerCase();
function readAskHTML(r) {
  const open = (r.conflicts || []).map((c, i) => [c, i]).filter(([c]) => !c.done);
  if (!open.length) return "";
  const show = (c, v) => { const brand = r.brand.some((f) => f.key === c.key); try { return showAs(c.key, v, brand); } catch { return String(v); } };
  const cap = (c) => (r.brand.some((f) => f.key === c.key) ? BCAP[c.key] : Q[c.key]?.cap) || c.key;
  return `<div class="ai-ask" role="group" aria-label="AI의 질문"><h3>AI가 하나 물어봅니다</h3>${open.slice(0, 2).map(([c, i]) => `<p><b>${esc(cap(c))}</b> 값이 파일마다 다르게 적혀 있습니다. 어느 쪽이 맞나요?</p>
    <p class="acts"><button type="button" class="sub" data-ai="pick:${i}:0">${esc(show(c, c.kept))}</button><button type="button" class="sub" data-ai="pick:${i}:1">${esc(show(c, c.other))}</button></p>`).join("")}</div>`;
}
function readPick(v) { // v: "충돌 번호:0(지금 값)|1(다른 값)"
  const [i, which] = v.split(":").map(Number), r = AI.read, c = r?.conflicts?.[i];
  if (!c) return;
  if (which === 1) { // 다른 값으로 바꿉니다. 지금 값과 같은 칸만 찾아 바꿉니다
    for (const f of r.brand) if (f.key === c.key && sameVal(f.value, c.kept)) { f.value = c.other; f.sure = true; }
    for (const x of r.products) for (const f of x) if (f.key === c.key && sameVal(f.value, c.kept)) { f.value = c.other; f.sure = true; }
  }
  c.done = true;
  render();
}
function reviewHTML(r) {
  const form = view !== "brand", p = r.products[r.at];
  const row = (f, brand) => {
    const now = brand ? bGet(f.key) : S.a[f.key], same = JSON.stringify(now) === JSON.stringify(f.value), old = now && !same ? showAs(f.key, now, brand) : "";
    if (same) return "";
    return `<li><label><input type="checkbox" data-take="${brand ? "b" : "p"}:${f.key}"${old ? "" : " checked"}><b>${esc(brand ? BCAP[f.key] : Q[f.key].cap)}</b><span>${esc(showAs(f.key, f.value, brand))}${f.sure ? "" : ' <em>확인 필요</em>'}${old ? `<small>지금 적힌 값: ${esc(old)}. 바꾸려면 체크하세요.</small>` : f.quote ? `<small>“${esc(f.quote)}”</small>` : "<small>사진에서 보고 적었습니다. 맞는지 봐 주세요.</small>"}</span></label></li>`;
  };
  const prod = form && p ? p.map((f) => row(f)).join("") : "", brand = r.brand.map((f) => row(f, true)).join("");
  const nameOf = (x, i) => esc(x.find((f) => f.key === "name")?.value || `제품 ${i + 1}`);
  const others = r.products.map((x, i) => [x, i]).filter(([, i]) => !form || i !== r.at);
  const bad = r.files.filter((f) => f.error).map((f) => `<li>${esc(f.name)}: ${esc(f.error)}</li>`).join("");
  const none = !prod && !brand && !others.length && !r.photos.length;
  return `<section class="ai-read" aria-labelledby="ai-got"><h2 id="ai-got">${none ? "새로 채울 내용을 찾지 못했습니다" : "AI가 이렇게 읽었습니다"}</h2>${none ? "" : "<p>맞는 것만 남기고 채워 주세요.</p>"}${checkNote(r)}
    ${readAskHTML(r)}${bad ? `<ul class="ai-bad">${bad}</ul>` : ""}${r.over > 0 ? `<p class="bf-err" role="alert">한 번에 ${READ_MAX}개까지 올릴 수 있어요. 나머지 ${r.over}개는 다시 올려 주세요.</p>` : ""}
    ${form && r.products.length > 1 ? `<h3>이 화면에 채울 제품</h3><div class="bf-chips" role="group" aria-label="채울 제품">${r.products.map((x, i) => `<button type="button" data-ai="read-at:${i}" aria-pressed="${i === r.at}">${nameOf(x, i)}</button>`).join("")}</div>` : ""}
    ${prod ? `<h3>제품 정보</h3><ul class="ai-take">${prod}</ul>` : ""}
    ${brand ? `<h3>브랜드 정보</h3><ul class="ai-take">${brand}</ul>` : ""}
    ${form && r.photos.length ? `<h3>안경 사진</h3><ul class="ai-take"><li><label><input type="checkbox" data-take="photos"${S.a.photo === undefined ? " checked" : ""}><b>사진</b><span>안경 사진 ${r.photos.length}장을 넣습니다${S.a.photo === undefined ? "" : "<small>지금 사진이 바뀝니다.</small>"}</span></label></li></ul>` : ""}
    ${others.length ? `<h3>다른 제품</h3><ul class="ai-take">${others.map(([x, i]) => `<li><label><input type="checkbox" data-take="n:${i}"${DB.items.some((p) => p.a.name && p.a.name.toLowerCase().endsWith(String(x.find((f) => f.key === "name")?.value || "?").toLowerCase())) ? "" : " checked"}><b>${nameOf(x, i)}</b><span>작업실에 새 제품으로 넣기 (${x.length}칸)</span></label></li>`).join("")}</ul>` : ""}
    <p class="acts">${none ? "" : `<button type="button" class="main" data-ai="take">고른 것 채우기</button>`}<button type="button" class="sub" data-ai="read-close">${none ? "다시 올리기" : "그만두기"}</button></p></section>`;
}
// Vercel은 한 번에 4.5MB까지만 받습니다. 더 크면 Supabase에 올리고 AI 서버에는 위치만 보냅니다.
const DIRECT = 4_000_000;
async function readStored(list, body) {
  const box = sb.storage.from("ai-uploads"), paths = [];
  try {
    for (const f of list) {
      const path = `${USER.id}/${crypto.randomUUID()}`, { error } = await box.upload(path, f);
      if (error) throw new Error(`${f.name}: 파일을 올리지 못했습니다. 잠시 뒤 다시 해 주세요.`);
      paths.push(path); body.append("paths", path); body.append("names", f.name);
    }
    return await callAI("read", body);
  } finally { if (paths.length) await box.remove(paths).catch(() => {}); }
}
// 파일을 읽으러 보냅니다. 합계 4MB가 넘으면 저장소에 올렸다가 읽은 뒤 지웁니다. 일괄 올리기(catalog_bulk.js)도 같은 길을 씁니다 (T2-04).
async function readUpload(list, note = "") {
  const big = list.find((f) => f.size > 10_000_000);
  if (big) throw new Error(`${big.name}: 10MB보다 큽니다.`);
  if (list.reduce((sum, f) => sum + f.size, 0) > 14_000_000) throw new Error("파일을 모두 더해 14MB까지 올릴 수 있습니다.");
  const body = new FormData(), stored = list.reduce((sum, f) => sum + f.size, 0) > DIRECT && sb && USER;
  if (!stored) list.forEach((f) => body.append("files", f));
  if (note.trim()) body.append("note", note);
  return stored ? readStored(list, body) : callAI("read", body);
}
// 한 번에 6개까지. 넘는 파일은 말없이 버리지 않고 알립니다 (done_criteria_v3 9절 16).
const READ_MAX = 6;
function readFiles(files) {
  const of = S, all = [...files], list = all.slice(0, READ_MAX), over = all.length - list.length;
  return withAI("read", async () => {
    const out = await readUpload(list, AI.note);
    const order = [...out.glasses].sort((a, b) => (b.view === "front") - (a.view === "front"));
    AI.read = { ...out, of, at: 0, over, photos: order.map((g) => ({ file: list[g.file], kind: g.view })) };
  });
}
// 사진 파일 이름에 제품 이름(브랜드 이름을 뺀 모델명)이 들어 있으면 그 제품의 사진으로 봅니다. 공백·기호는 무시합니다
const photoKey = (t) => { const brand = (DB.site.name || "").toLowerCase(), s = String(t || "").toLowerCase().trim(); return (brand && s.startsWith(brand) ? s.slice(brand.length) : s).replace(/[^a-z0-9가-힣]/g, ""); };
// 읽은 사진을 제품에 나눕니다. 이름이 맞는 것이 먼저, 안 맞는 정면 사진은 사진이 없는 제품에 차례로, 나머지는 첫 제품에 붙입니다.
function splitPhotos(photos, targets) {
  const out = new Map(targets.map((t) => [t.p, []])), rest = [];
  for (const ph of photos) {
    const fk = photoKey(String(ph.file.name || "").replace(/\.[^.]+$/, "")), hit = targets.find((t) => { const k = photoKey(t.name); return k.length >= 2 && fk.includes(k); });
    (hit ? out.get(hit.p) : rest).push(ph);
  }
  const front = (list) => list.find((x) => x.kind === "front");
  for (const ph of [...rest.filter((x) => x.kind === "front"), ...rest.filter((x) => x.kind !== "front")]) {
    const t = targets.find((x) => !out.get(x.p).length);
    if (!t) break;
    out.get(t.p).push(ph); rest.splice(rest.indexOf(ph), 1);
  }
  out.get(targets[0].p).push(...rest);
  for (const [, list] of out) list.sort((a, b) => (b.kind === "front") - (a.kind === "front")); // 정면 사진이 맨 앞
  return out;
}
// 제품마다 첫 사진을 정면 사진으로, 나머지를 추가 사진으로. 배경을 못 지우는 사진은 그대로 줄여서 씁니다. 넣지 못한 장수를 돌려줍니다
async function putPhotos(photos, targets) {
  let failed = 0;
  for (const [p, list] of splitPhotos(photos, targets)) {
    const [first, ...more] = list;
    if (!first) continue;
    try { p.photo = await preparePhoto(first.file); } catch { try { p.photo = await shrinkPhoto(first.file); } catch { failed++; continue; } }
    p.a.photo = "upload";
    const extra = await Promise.all(more.slice(0, MAX_EXTRA).map(async (x) => { try { return { src: await shrinkPhoto(x.file), kind: x.kind === "front" ? "" : x.kind }; } catch { failed++; return null; } }));
    p.extra = extra.filter(Boolean);
  }
  return failed;
}
async function takeRead() {
  const r = AI.read, on = new Set([...document.querySelectorAll("[data-take]")].filter((x) => x.checked).map((x) => x.dataset.take));
  const put = (a, f) => { a[f.key] = f.key === "name" ? withBrand(f.value).slice(0, 40) : f.value; };
  for (const f of r.brand) if (on.has("b:" + f.key)) {
    if (f.key === "site") DB.site.name = f.value; else if (BRAND.includes(f.key)) setBrand(f.key, f.value); else DB.brand[f.key] = f.value;
    bSaved = true; inFrom("b").add(f.key);
  }
  (r.products[r.at] || []).forEach((f) => { if (on.has("p:" + f.key)) { put(S.a, f); delete fErr[f.key]; inFrom("p").add(f.key); } });
  const added = [];
  r.products.forEach((x, i) => { if (on.has("n:" + i)) { const p = newProduct(); x.forEach((f) => put(p.a, f)); p.a.name ||= withBrand(`제품 ${i + 1}`); p.step = "info"; DB.items.push(p); added.push(p); } });
  S.filed = true; added.forEach((p) => (p.filed = true)); // 파일 올리기(필수)를 마침
  IN.list = added.length ? [S, ...added] : null; // 세부 정보 위에 제품 줄로 보입니다
  AI.read = null; AI.note = "";
  // 파일에서 찾은 안경 사진: 읽은 제품마다 나눠 정면 사진부터 자동으로 넣습니다 (추가 제품에도). 지금 제품은 체크를 풀면 그대로 둡니다
  const targets = [...(on.has("photos") ? [{ p: S, name: S.a.name || "" }] : []), ...added.map((p) => ({ p, name: p.a.name || "" }))];
  if (targets.length && r.photos.length) {
    const failed = await putPhotos(r.photos, targets);
    if (failed) AI.err.read = `사진 ${failed}장은 넣지 못했습니다. 세부 정보에서 따로 올려 주세요.`;
  }
  if (view === "brand") { // 브랜드 정보: 채우면 바로 2단계 세부 정보로 넘어가 확인합니다
    IN.brand = "detail"; save(); render(); $("#full").scrollTop = 0;
    return inNote("파일에서 찾은 정보를 채웠습니다. 세부 정보에서 확인해 주세요.");
  }
  if (view) return render();
  go("info"); save(); // 채우면 바로 세부 정보로
  inNote(added.length ? `제품 ${added.length + 1}개를 내 제품에 등록했습니다.` : "파일에서 찾은 정보를 채웠습니다.");
  scrollTo(0, 0);
}

/* 사진 판독: 정면 사진을 올리자마자 AI가 종류, 테 모양, 림, 색, 소재를 읽어 빈 칸에 채웁니다. 채운 칸은 "사진에서"로 표시하고 대표님이 확인합니다. */
const eyeKey = (src) => `${src.length}:${src.slice(-48)}`;
async function smallJpeg(src, side = 1024) { // 보내는 크기를 줄입니다 (투명한 배경은 흰색으로)
  const img = new Image(); img.src = src; await img.decode();
  const k = Math.min(1, side / Math.max(img.width, img.height)), cv = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.86).split(",")[1];
}
function aiLook(of = S) {
  if (!AI.text || demo || !of.photo || of.eye?.key === eyeKey(of.photo)) return;
  const key = eyeKey(of.photo);
  return withAI("look", async () => {
    const out = await callAI("look", { photo: await smallJpeg(of.photo) });
    if (!of.photo || eyeKey(of.photo) !== key) return; // 그사이 사진을 바꿈
    of.eye = { key, glasses: out.glasses, why: out.why, got: {}, filled: [] };
    for (const f of out.fields) {
      of.eye.got[f.key] = f.value;
      if (of.a[f.key] === undefined) { of.a[f.key] = f.value; of.eye.filled.push(f.key); }
    }
    save(); if (of === S) liveSoon();
    aiAnalyze(of, key); // 이어서 분위기·어울리는 사람·문구 씨앗도 읽습니다 (실패해도 위 결과는 그대로)
  });
}
/* 시각 분석(A3): 사진에서 분위기·성별·얼굴형·색·장면·문구 씨앗을 읽어 제품에 붙여 둡니다. 승인(올리기) 때 products.analysis로 저장됩니다. */
async function aiAnalyze(of = S, key = of.photo && eyeKey(of.photo)) {
  if (!AI.text || demo || !of.photo || of.analysis?.key === key) return;
  try {
    const out = await callAI("photo_analyze", { photo: await smallJpeg(of.photo) });
    if (!of.photo || eyeKey(of.photo) !== key) return; // 그사이 사진을 바꿈
    of.analysis = out.out?.analysis?.glasses ? { key, ...out.out.analysis } : null;
    save();
  } catch { /* 분석은 보조입니다. 못 읽으면 칸을 비워 둡니다 */ }
}
// 이 칸의 지금 값이 사진에서 읽은 값 그대로인지
const fromEye = (k, p = S) => p.eye?.got && k in p.eye.got && JSON.stringify(p.eye.got[k]) === JSON.stringify(p.a[k]);
function eyeHTML() {
  if (!S.photo) return "";
  if (AI.busy.look) return busyHTML("AI가 사진을 보고 테 모양, 림, 색, 소재를 읽고 있습니다.");
  if (AI.err.look) return errHTML("look") + `<p class="acts"><button type="button" class="sub" data-ai="look">사진 다시 읽기</button></p>`;
  const e = S.eye;
  if (!e || e.key !== eyeKey(S.photo)) return AI.text ? `<p class="acts"><button type="button" class="sub" data-ai="look">AI로 사진 읽기</button></p>` : "";
  if (!e.glasses) return `<p class="eye-note">사진에서 안경을 찾지 못했습니다. 안경이 크게 보이는 정면 사진을 올려 주세요.</p>`;
  const keys = Object.keys(e.got);
  if (!keys.length) return `<p class="eye-note">사진만으로는 모양과 소재를 알기 어려웠습니다. 세부 정보에서 골라 주세요.</p>`;
  const row = (k) => `<li><span>${esc(Q[k].cap)}</span><b>${esc(showAs(k, e.got[k]))}</b>${fromEye(k) ? "<small>채움</small>" : S.a[k] !== undefined ? "<small>직접 적은 값을 그대로 둠</small>" : ""}</li>`;
  return `<section class="eye" aria-labelledby="eye-t"><h3 id="eye-t">AI가 사진에서 읽은 것</h3><ul>${keys.map(row).join("")}</ul>${e.why ? `<p class="eye-why">${esc(e.why)}</p>` : ""}<p class="eye-note">사진으로 짐작한 값입니다. 세부 정보에서 맞는지 봐 주세요. 소재는 티타늄인지까지 알 수 없어 확인이 필요합니다.</p></section>`;
}

/* 강점 추천: 적은 브랜드·제품 정보로 강점 보기를 미리 골라 둡니다. 서버(AI)가 없으면 규칙으로 고릅니다. 고르는 것은 대표님입니다. */
const REC = { key: "", picks: null, by: "", err: "", more: {} }; // more: "다른 보기"를 펼쳐 둔 칸
function strengthFacts() {
  const out = {}, put = (k, v) => { if (v) out[k] = String(v).slice(0, 300); };
  for (const [k, q] of BQ()) { const v = DB.brand[k]; if (v && v !== "skip" && ["motto", "target", "story", "quote", "year"].includes(k)) put({ motto: "브랜드 한 문장", target: "주 고객", story: "브랜드 소개", quote: "대표 한마디", year: "시작한 해" }[k], q.show(v)); }
  DB.items.filter((p) => started(p)).slice(0, 12).forEach((p, i) => withProduct(p, () => {
    const one = ["shape", "material", "weight", "colors", "price", "moq"].filter((k) => S.a[k] !== undefined && S.a[k] !== "ask").map((k) => `${Q[k].cap} ${show(k)}`).join(" · ");
    put(`제품 ${i + 1} ${S.a.name || ""}`.trim(), one);
  }));
  return out;
}
// 규칙으로 고르기 (서버가 없을 때). [강점 키, 이유]
function strengthRules() {
  const items = DB.items.filter((p) => started(p)).map((p) => p.a), out = [];
  const w = items.map((a) => Number(a.weight)).filter((n) => n > 0), light = w.length ? Math.min(...w) : 0;
  const mat = items.find((a) => MATERIALS.some((m) => m[0] === a.material));
  if (mat) out.push(["material", `소재: ${label(MATERIALS, mat.material)}`]);
  if (light && light <= 18) out.push(["fit", `가장 가벼운 제품 ${light}g`]);
  const colors = Math.max(0, ...items.map((a) => a.colors?.length || 0)), shapes = new Set(items.map((a) => a.shape).filter(Boolean)).size;
  if (colors >= 3 || shapes >= 2) out.push(["design", colors >= 3 ? `색상 ${colors}가지` : `테 모양 ${shapes}가지`]);
  if (items.some((a) => a.price === "low")) out.push(["price", "가격대 10만 원 아래"]);
  const moq = items.map((a) => Number(a.moq)).filter((n) => n > 0);
  if (moq.length && Math.min(...moq) <= 30) out.push(["few", `최소 주문 ${Math.min(...moq)}장`]);
  const said = [DB.brand.motto, DB.brand.story].filter((v) => typeof v === "string").join(" ");
  for (const s of STRENGTHS) if (!out.some((x) => x[0] === s[0]) && s[3].test(said)) out.push([s[0], "브랜드 소개에 적음"]);
  return out.slice(0, 3).map(([key, why]) => ({ key, why }));
}
function strengthRec() {
  const facts = strengthFacts(), key = JSON.stringify(facts);
  if (!Object.keys(facts).length) return null;
  if (REC.key === key && REC.picks) return REC;
  const rules = { key, picks: strengthRules(), by: "rules", err: "" };
  if (!AI.text || demo || AI.busy.strengths || REC.err === key) return rules;
  setTimeout(() => withAI("strengths", async () => {
    try {
      const out = await callAI("strengths", { facts });
      Object.assign(REC, { key, picks: out.picks, by: "ai", err: "" });
    } catch (e) { REC.err = key; throw e; }
  }), 0);
  return rules;
}
// 제품의 자랑할 점(가벼워요, 탄성이 좋아요)은 적은 값으로 바로 고릅니다
function prideRec() {
  const a = S.a, out = [];
  if (Number(a.weight) > 0 && Number(a.weight) <= 18) out.push({ key: "light", why: `무게 ${a.weight}g` });
  if (a.material === "ti") out.push({ key: "flex", why: "다리 베타티타늄" });
  return { picks: out, by: "rules" };
}
// 추천한 보기를 위에, 나머지는 "다른 보기"에 접어 둡니다. attr: data-btog(브랜드) / data-ftog(제품)
function recChipsHTML(k, chips, rec, picked, attr) {
  const want = rec?.picks?.filter((p) => chips.some(([v]) => v === p.key)) || [];
  const btn = ([v, t], why) => `<button type="button" ${attr}="${k}" data-v="${esc(v)}" aria-pressed="${picked.includes(v)}"${why ? ` class="rec"` : ""}>${why ? `<i class="rec-tag">추천</i>` : ""}${esc(t)}${why ? `<small>${esc(why)}</small>` : ""}</button>`;
  if (!want.length) return `<div class="bf-chips" role="group">${chips.map((c) => btn(c)).join("")}</div>${k === "strengths" && AI.busy.strengths ? busyHTML("AI가 적은 정보로 강점을 고르고 있습니다.") : ""}`;
  const top = want.map((p) => btn(chips.find(([v]) => v === p.key), p.why || "추천")).join(""), rest = chips.filter(([v]) => !want.some((p) => p.key === v));
  const all = want.every((p) => picked.includes(p.key)), open = rest.some(([v]) => picked.includes(v)) || REC.more?.[k];
  return `<p class="rec-cap">${rec.by === "ai" ? "AI가 적은 정보를 보고 골랐습니다" : "적은 정보로 골랐습니다"}${k === "strengths" && AI.busy.strengths ? " · AI가 다시 보는 중" : ""}</p>
    <div class="bf-chips rec-list" role="group" aria-label="추천">${top}</div>${all ? "" : `<p class="acts"><button type="button" class="sub" data-in="rec-take" data-v="${k}">추천대로 모두 고르기</button></p>`}
    ${rest.length ? `<details class="rec-more" data-rec-more="${k}"${open ? " open" : ""}><summary>다른 보기 ${rest.length}개</summary><div class="bf-chips" role="group">${rest.map((c) => btn(c)).join("")}</div></details>` : ""}`;
}

/* 요약 */
function aiSummary() {
  const of = S, key = factsKey();
  return withAI("summary", async () => {
    of.sum = { key, ...(await callAI("summary", { facts: aiFacts(of) })) };
    aiFrame(of); // 요약의 강점으로 브랜드 공통 틀(순서·말투·방향)을 만듭니다 (실패해도 요약은 그대로)
  });
}

// 요약은 버튼을 누르지 않아도 돕니다: 세부 정보에 들어오거나 적은 값이 바뀌고 잠깐 쉬면, 지금 값으로 정리한 요약이 없을 때 AI가 정리합니다 (aiLook의 key 비교와 같은 방식).
// 같은 값으로는 한 번만 자동으로 돌리고 (실패해도), 그다음은 "다시 정리" 단추입니다. 적은 것이 너무 적으면 기다립니다.
const SUM = { tried: new WeakMap(), wait: 0 };
function sumSoon() { clearTimeout(SUM.wait); SUM.wait = setTimeout(autoSum, 1200); }
function autoSum() {
  const of = S;
  if (!AI.text || demo || shared || AI.busy.summary || document.body.dataset.screen !== "info" || !started(of)) return;
  const key = factsKey(of);
  if (of.sum?.key === key || SUM.tried.get(of) === key || Object.keys(aiFacts(of)).length < 3) return;
  SUM.tried.set(of, key);
  aiSummary();
}

/* 공통 틀(A4): 요약에서 확인된 강점 이름을 받아 순서·말투·방향·이야기 씨앗을 정합니다. 브랜드마다 하나(DB.frame), 승인(올리기) 때 brands.frame으로 저장됩니다. */
async function aiFrame(of = S) {
  if (!AI.text || demo || shared) return;
  const names = (of.sum?.strengths || []).map((x) => x.name).filter(Boolean).slice(0, 10);
  if (!names.length) return;
  try {
    const analyses = DB.items.map((p) => p.analysis).filter(Boolean).slice(0, 10).map(({ key, ...a }) => a);
    const out = await callAI("frame", { facts: aiFacts(of), strengths: names, analyses });
    if (out.out?.frame) { DB.frame = out.out.frame; save(); }
  } catch { /* 공통 틀은 보조입니다. 없으면 기획·카피가 기본값으로 갑니다 */ }
}

/* 적는 동안 확인 (브랜드 정보·제품 정보 화면): 값을 바꾸고 1초 쉬면 AI가 값끼리 맞는지, 더 적을 것, 쓸 만한 문구를 알려 줍니다.
   바뀐 것은 AI 없이 바로 보여 줍니다. 결과가 오면 이 칸만 다시 그려서 적던 글이 지워지지 않습니다.
   기획: docs/agent/20261210_agent_plan_v3.md 2-1절 "입력을 잠시 멈추거나 칸을 옮길 때". */
const CHECK = { of: null, base: null, key: "", out: null, changes: [], busy: false, err: "", wait: 0 };
const diffFacts = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).map((k) => ({ name: k, from: a[k] || "", to: b[k] || "" }));
function liveSoon() {
  if (!AI.text || demo) return;
  clearTimeout(CHECK.wait);
  CHECK.wait = setTimeout(liveCheck, 1000);
}
async function liveCheck() {
  const of = S, facts = aiFacts(of), key = JSON.stringify(facts);
  if (CHECK.of !== of) Object.assign(CHECK, { of, base: null, key: "", out: null, changes: [] });
  if (key === CHECK.key || CHECK.busy) return;
  const before = CHECK.base;
  CHECK.busy = true; CHECK.err = ""; paintLive();
  try {
    const out = await callAI("live", { facts, changed: before ? diffFacts(before, facts).map((x) => x.name) : [] });
    if (CHECK.of === of) Object.assign(CHECK, { key, base: facts, out, changes: before ? diffFacts(before, facts) : [] });
  } catch (e) { CHECK.err = e.message; CHECK.key = key; }
  CHECK.busy = false; paintLive();
  if (CHECK.of === of && JSON.stringify(aiFacts(of)) !== key) liveSoon(); // 기다리는 동안 또 바꿨으면 한 번 더
}
function liveHTML() {
  if (!AI.text || demo) return "";
  const mine = CHECK.of === S, x = mine ? CHECK.out : null, now = mine && CHECK.base ? diffFacts(CHECK.base, aiFacts()) : [];
  const ch = (list) => `<ul class="lv-ch">${list.map((c) => `<li><span>${esc(c.name)}</span>${c.from ? `<s>${esc(c.from)}</s>` : `<i>새로 적음</i>`}<b>${c.to ? esc(c.to) : "지움"}</b></li>`).join("")}</ul>`;
  let body = "";
  if (now.length) body += `<h3>확인 전에 바뀐 것</h3>${ch(now)}`;
  else if (mine && CHECK.changes.length) body += `<h3>방금 바뀐 것</h3>${ch(CHECK.changes)}`;
  if (x) {
    body += x.problems.length ? `<h3>확인해 주세요</h3><ul class="lv-bad">${x.problems.map((p) => `<li><b>${esc(p.name)}</b>${esc(p.why)}</li>`).join("")}</ul>` : `<p class="lv-ok">적은 값끼리 어긋나는 곳은 찾지 못했습니다.</p>`;
    if (x.tips.length) body += `<h3>더 적으면 좋은 것</h3><ul class="lv-tip">${x.tips.map((t) => `<li><b>${esc(t.name)}</b>${esc(t.why)}</li>`).join("")}</ul>`;
    if (x.lines.length) body += `<h3>추천 문구</h3><ul class="lv-line">${x.lines.map((l) => `<li>${esc(l.ko)}<small>근거: ${esc(l.evidence.join(", "))}</small></li>`).join("")}</ul>`;
  }
  // 결과도 확인 중도 없으면 카드를 아예 보이지 않습니다 (빈 안내 문구는 두지 않음)
  if (!body && !(CHECK.busy && mine) && !(mine && CHECK.err)) return "";
  const state = CHECK.busy && mine ? busyHTML("AI가 확인하고 있습니다.") : mine && CHECK.err ? `<p class="bf-err" role="alert">${esc(CHECK.err)}</p>` : "";
  return `<section class="ai-live" id="ai-live" aria-labelledby="ai-live-t" aria-live="polite"><p class="pv-cap" id="ai-live-t"><span class="pv-dot" aria-hidden="true"></span>적는 동안 AI 확인</p><div class="pf-card">${state}${body}</div></section>`;
}
function paintLive() {
  const old = document.getElementById("ai-live"), box = document.getElementById("in-live");
  if (!old) { if (box) box.insertAdjacentHTML("beforeend", liveHTML()); return; } // 카드가 아직 없으면 정보 확인 끝에 붙임
  const t = document.createElement("template"); t.innerHTML = liveHTML();
  old.replaceWith(t.content);
}
// 칸에 글을 쓰다가 1.5초 멈추면 그 칸을 저장한 것으로 칩니다 (칸을 옮길 때까지 기다리지 않음). 다시 그린 뒤 그 칸에 커서를 돌려놓습니다.
let typeWait = 0;
function liveTyping(e) {
  const f = e.target, form = f.form?.id;
  if (!["pform", "bcards"].includes(form) || !f.name || f.tagName !== "INPUT" || f.type !== "text") return;
  clearTimeout(typeWait);
  typeWait = setTimeout(() => {
    if (document.activeElement !== f || f.dataset.typing === "1") return;
    const at = f.selectionStart;
    (form === "pform" ? setField : setBrandField)(f.name, f.value);
    const back = document.querySelector(`#${form} [name="${f.name}"]`);
    if (back) { back.focus(); back.setSelectionRange(at, at); }
  }, 1500);
}

/* 요약·강점이 어느 제품 정보로 만든 것인지 가르는 키 (정보가 바뀌면 다시 만듭니다) */
const factsKey = (p = S) => withProduct(p, () => JSON.stringify(aiFacts()));

/* 홍보물 글과 말로 고치기 */
// 검수 AI(서버 review.py)의 결과. 모든 AI 답에 dropped(뺀 글과 이유)와 checked(검수했는지)가 옵니다.
const droppedText = (r) => (r?.dropped?.length ? ` 근거를 확인하지 못한 문장 ${r.dropped.length}개는 뺐습니다.` : "") + (r?.checked === false ? " 다만 AI 검수를 하지 못했으니 글을 한 번 더 봐 주세요." : "");
const checkNote = (r) => (droppedText(r) ? `<p class="bf-hint ai-check">${esc(droppedText(r).trim())}</p>` : "");
function aiCopy(again = false) { // again: "다시 생성하기"는 글이 있어도 새로 씁니다
  if (!AI.text || demo || (copyNow() && !again)) return;
  const of = S, kind = S.kind, key = copyKey(), was = confirmed();
  return withAI("copy", () => liveRun("copy", of, async (j) => {
    const brief = await aiPlan(of), frame = DB.frame || null; // 홍보 기획안(A5)과 공통 틀(A4)이 있으면 글이 그 방향을 따릅니다. 없으면 예전처럼
    const r = await callAI("copy", { facts: aiFacts(of), shop: pageShop(of), ...(brief ? { brief } : {}), ...(frame ? { frame } : {}) }, (x) => liveNote(j, x));
    j.dropped = r.dropped;
    inVer(of, kind, () => { of.copy = noGroupName(r.copy, of.groupInfo?.label); of.copyKey = key; of.changed = ["hero", "design"]; });
    if (was) of.okInfo = infoKey(of);
    of.log.push({ who: "agent", text: `상세페이지 글을 썼습니다.${droppedText(r)} 고칠 곳을 말로 알려 주세요.` });
  })).then(() => kvCatchUp(of, kind)); // 실패해도 다음 유형은 이어서 만듭니다
}
/* 홍보 기획(A5): 공통 틀·사진 분석·확인된 강점으로 상세페이지의 메시지·근거·구역 순서를 정합니다. 글(copy)이 이것을 읽습니다.
   못 만들어도 글은 예전처럼 만듭니다. 승인(올리기) 때 promo_briefs로 저장됩니다. */
const PLANS = new WeakMap(); // 같은 제품의 기획을 글과 사진이 동시에 부르면 한 번만 물어봅니다
function aiPlan(of = S) {
  if (PLANS.has(of)) return PLANS.get(of);
  const run = planRun(of).finally(() => PLANS.delete(of));
  PLANS.set(of, run);
  return run;
}
async function planRun(of) {
  if (!AI.text || demo) return null;
  const key = copyKey(of);
  try {
    const { key: _k, ...analysis } = of.analysis || {};
    const names = (of.sum?.strengths || []).map((x) => x.name).filter(Boolean).slice(0, 10);
    const asked = (of.planAsked || []).slice(0, 2);
    const out = await callAI("promo_plan", { facts: aiFacts(of), ...(asked.length ? { asked } : {}), frame: DB.frame || {}, analysis, strengths: names, ...(of.groupInfo ? { group: { label: of.groupInfo.label, trait: of.groupInfo.trait } } : {}) });
    of.brief = out.out?.brief ? { key, source: out.source, ...out.out.brief } : null;
    const q = asked.length < 2 && of.brief ? out.out?.question || "" : ""; // AI가 되묻는 질문 한 개 (최대 2번). 다음 채팅 입력이 그 답이 됩니다
    if (q && q !== of.planQ) of.log.push({ who: "agent", text: `기획을 더 정확히 하려고 하나 여쭤볼게요. ${q} 아래 입력칸에 답해 주세요. 건너뛰려면 "건너뛰기"라고 적어 주세요.` });
    of.planQ = q;
    save();
  } catch { of.brief = null; }
  return briefOf(of);
}
// 기획 되묻기에 대한 답: 채팅 입력을 답으로 받아 기획과 글을 다시 씁니다. "건너뛰기"면 지금 기획 그대로 둡니다
function aiPlanAnswer(text) {
  const of = S, q = of.planQ, skip = /^건너\s*뛰기$/.test(text.trim());
  me(text);
  of.planQ = "";
  if (skip) { of.log.push({ who: "agent", text: "알겠습니다. 지금 정보 그대로 진행합니다." }); save(); return render(); }
  of.planAsked = [...(of.planAsked || []), { q, a: text.trim().slice(0, 300) }].slice(0, 2);
  of.log.push({ who: "agent", text: "답을 넣어 기획과 글을 다시 씁니다." });
  save(); render();
  return aiCopy(true); // 글을 쓰기 전에 기획(aiPlan)을 새로 짭니다
}
// 서버에 보내는 기획안 (key·source는 화면이 붙인 표시라 뺍니다)
const briefOf = (of = S) => { if (!of.brief) return null; const { key: _a, source: _b, ...brief } = of.brief; return brief; };
// 디자인 AI: 상세페이지를 HTML로 새로 만듭니다. 1~2분 걸립니다. 실패하면 지금 디자인 그대로 둡니다.
function aiDesign(note = "") {
  if (!AI.text || demo || shared || AI.busy.design) return;
  const of = S, kind = S.kind, shop = pageShop(), first = !of.look, hand = edited("page");
  if (hand && !confirm("새로 디자인하면 상세페이지에서 직접 고친 것이 사라집니다. 계속할까요?")) return;
  return withAI("design", () => liveRun("design", of, async (j) => {
    const now = of.look ? { ...cleanLook(of.look), css: of.look.css || "", html: of.look.html || "" } : {};
    const [ask, photo] = await Promise.all([freeAsk(), frontJpg()]);
    const brief = briefOf(of) || await aiPlan(of), frame = DB.frame || null, { key: _k, ...analysis } = of.analysis || {}; // 기획안(A5)이 있어야 서버가 구역(data-block)을 붙인 HTML(A7)을 돌려줍니다. 기획안·공통 틀·사진 분석은 구역 순서와 분위기를 따릅니다
    const r = await callAI("design", { facts: aiFacts(of), shop, note, now, photo, ...ask, ...(brief ? { brief } : {}), ...(frame ? { frame } : {}), ...(of.analysis ? { analysis } : {}) }, (x) => liveNote(j, x));
    const next = { ...cleanLook(r.look), ...(r.html ? { css: r.css, html: r.html, z: await packFree(r.css, r.html) } : {}) };
    if (!first && of === S && of.kind === kind) keepUndo();
    inVer(of, kind, () => {
      if (!first) of.undo = [...of.undo, { a: structuredClone(of.a), page: { ...of.page }, history: [...of.history], copy: of.copy, copyKey: of.copyKey, look: of.look }].slice(-10);
      if (hand) of.edit.page = blankEdit();
      of.look = next; of.lookWhy = r.why; of.lookMissed = r.missed;
    });
    ED.loose = null;
    const noBlocks = r.html && !r.blocks?.length ? "구역 표기가 없는 디자인이라 구역 단위로 옮기지 못합니다. 홍보 기획안을 만든 뒤 다시 생성해 주세요." : "";
    const flagged = r.dropped?.length ? `검수 AI가 근거를 확인하지 못한 글이 있습니다. 고쳐 주세요: ${r.dropped.map((x) => `"${x.text}"(${x.why})`).join(", ")}` : "";
    of.log.push({ who: "agent", text: [r.why, r.missed && `못 한 것: ${r.missed}`, noBlocks, flagged, r.checked === false && "다만 AI 검수를 하지 못했으니 페이지 글을 한 번 더 봐 주세요."].filter(Boolean).join(" ") });
  })).then(() => kvCatchUp(of, kind)); // 실패해도 다음 유형은 이어서 만듭니다
}
function aiRevise(text) {
  const of = S, kind = S.kind, was = confirmed(), before = { a: structuredClone(S.a), page: { ...S.page }, history: [...S.history], copy: S.copy, copyKey: S.copyKey, look: S.look };
  const body = { text, facts: aiFacts(), shop: pageShop(), page: { look: cleanLook(S.look), big: S.page.big, minimal: S.page.minimal, short: S.page.short }, now: copyNow() };
  me(text);
  return withAI("chat", async () => {
    let r, j = null;
    const watch = (x) => { if (x.t === "ai" && x.name === "copy") j ??= liveStart("copy", of); if (j) liveNote(j, x); }; // 글을 다시 쓸 때만 과정을 보여 줍니다
    try { r = await callAI("chat", body, watch); if (j) { j.dropped = r.dropped; liveEnd(j); } } catch (e) { if (j) liveEnd(j, e.message); of.log.push({ who: "agent", text: e.message }); return; }
    let fact = false;
    inVer(of, kind, () => {
    for (const x of r.actions) {
      if (x.do === "copy") of.copy = x.copy;
      if (x.do === "design" && of === S) setTimeout(() => of === S && of.kind === kind && aiDesign(x.note));
      if (x.do === "toggle") of.page[x.value] = x.on;
      if (x.do === "fact") { of.a[x.key] = x.value; fact = true; }
    }
    if (r.actions.some((x) => x.do !== "design")) {
      if (r.actions.some((x) => x.do === "copy")) of.copyKey = copyKey(of);
      if (was) of.okInfo = infoKey(of);
      of.undo = [...of.undo, before].slice(-10);
      of.history = [...of.history, { what: r.reply || "AI가 고침", text }];
      of.changed = fact ? ["specs", "terms"] : ["hero", "design"];
    }
    });
    of.log.push({ who: "agent", text: (r.reply || (r.actions.length ? "고쳤습니다." : "이 요청은 처리하지 못했습니다. 다르게 말씀해 주세요.")) + droppedText(r) });
    if (fact && of === S) setTimeout(aiCopy); // 숫자가 바뀌면 글도 다시 씁니다
  });
}

/* 착용샷 만들기 */
const MODELS = [["7", "밝은 여학생", "10대"], ["8", "씩씩한 남학생", "10대"], ["1", "도시적인 단발", "20대"], ["2", "산뜻한 짧은 머리", "20대"], ["3", "청순한 긴 머리", "30대"], ["4", "단정한 재킷", "30대"], ["5", "차분한 묶음 머리", "40대"], ["6", "멋진 은발", "60대"]];
const PAIR = { 1: "2", 2: "1", 3: "4", 4: "3", 5: "6", 6: "5", 7: "8", 8: "7" }; // 상세페이지에 함께 나오는 다른 성별 모델
const CUTS = [["zoom", "눈가 확대"], ["close", "얼굴 크게"], ["face", "어깨 위"], ["half", "상반신"], ["wide", "대표 화보"], ["full", "전신"]];
const POSES = [["front", "정면"], ["tilt", "고개 기울이기"], ["turn", "살짝 옆"], ["temple", "안경 잡기"], ["chin", "턱 괴기"], ["cup", "컵 들기"], ["pocket", "주머니에 손"], ["walk", "걷기"]];
// 구도마다 어울리는 포즈. 서버(wearing.py)의 FITS와 같아야 합니다.
const FITS = { zoom: ["front", "turn"], close: ["front", "tilt", "turn"], face: ["front", "tilt", "turn", "temple"], half: ["front", "turn", "temple", "chin", "cup", "pocket"], wide: ["front", "turn", "chin", "cup", "pocket"], full: ["front", "pocket", "walk"] };
const ANGLES = [["front", "정면"], ["a45", "45도"], ["side", "측면"], ["zoom", "확대"]]; // 안경만 찍은 컷. 서버(wearing.py)의 ANGLES와 같아야 합니다.
const SCENES = [["studio", "연회색"], ["beige", "베이지"], ["sky", "하늘색"], ["dark", "검정"], ["white", "흰색"], ["cafe", "카페"], ["street", "거리"], ["office", "사무실"]];
const AI_NOTE = "AI로 만든 이미지입니다. 실제 제품과 다를 수 있습니다.";
const wearModel = () => AI.wear.model || { young: "1", middle: "5", senior: "6", kids: "7" }[(DB.brand.target || [])[0]] || "3";
const photoOf = (p) => p.photo || (Object.hasOwn(SAMPLES, p.a.photo || "") ? samplePhoto(p.a.photo, 900) : "");
function wearSource() {
  const w = AI.wear;
  if (w.item === -2) return w.src;
  if (!photoOf(DB.items[w.item] || fresh())) w.item = photoOf(S) ? DB.items.indexOf(S) : DB.items.findIndex(photoOf);
  return w.item >= 0 ? photoOf(DB.items[w.item]) : "";
}
const shotCheck = (x) => (x.guess ? `<em class="warn">원본에 안 보이는 옆모습은 AI가 짐작했습니다. 실물과 꼭 비교해 주세요</em>` : { same: `<em class="ok">원본과 비슷합니다</em>`, different: `<em class="warn">원본과 다를 수 있습니다</em>`, unknown: `<em class="warn">비교하지 못했습니다</em>` }[x.check.status]) + (x.check.diff.length ? `<small>${esc(x.check.diff.join(" / "))}</small>` : "");
function wearHTML() {
  const w = AI.wear, src = wearSource(), wear = w.mode === "wear", now = wearModel();
  const chips = (k, list) => `<div class="bf-chips" role="group">${list.map(([v, t]) => `<button type="button" data-ai="w-${k}:${v}" aria-pressed="${w[k] === v}">${t}</button>`).join("")}</div>`;
  const have = DB.items.map((p, i) => [p, i]).filter(([p]) => photoOf(p));
  const target = w.item >= 0 ? DB.items[w.item] : null, gallery = DB.shots || [];
  const shot = (x, i) => `<li><img src="${x.image}" alt="AI ${x.mode === "wear" ? "착용샷" : "제품컷"} ${i + 1}"><div>${shotCheck(x)}<p class="acts">${target ? `<button type="button" class="main" data-ai="w-use:${i}"${x.used ? " disabled" : ""}>${x.used ? "넣었습니다" : "상세페이지에 쓰기"}</button>` : ""}<button type="button" class="sub" data-ai="w-keep:${i}"${x.kept ? " disabled" : ""}>${x.kept ? "담았습니다" : "사진함에 담기"}</button><a class="sub" href="${x.image}" download="eyeon_shot_${i + 1}.jpg">내려받기</a></p></div></li>`;
  return `<div class="wide wear"><div class="head"><h1>착용샷</h1></div>${mkTabs("wear")}<p class="tip">안경 사진 한 장으로 모델 착용샷과 제품컷을 만듭니다.</p>
    <div class="wear-grid"><div class="wear-set">
      <section><div class="wear-h"><h2>1. 안경 사진</h2><button type="button" class="sub" data-ai="w-file">사진 올리기</button></div><div class="wear-src" data-drop-wear>${src ? `<img src="${src}" alt="고른 안경">` : `<p>정면 사진을 올리거나 끌어다 놓으세요</p>`}</div>
        <div class="bf-chips" role="group" aria-label="안경 사진">${have.map(([p, i]) => `<button type="button" data-ai="w-item:${i}" aria-pressed="${w.item === i}">${esc(p.a.name || "이름 없는 제품")}</button>`).join("")}${w.src ? `<button type="button" data-ai="w-item:-2" aria-pressed="${w.item === -2}">방금 올린 사진</button>` : ""}</div></section>
      <section><h2>2. 만들 사진</h2>${chips("mode", [["wear", "모델 착용샷"], ["product", "제품만"]])}</section>
      ${wear ? `<section><h2>3. 모델</h2><div class="wear-models" role="group" aria-label="모델">${MODELS.map(([v, t, age]) => `<button type="button" data-ai="w-model:${v}" aria-pressed="${now === v}"><img src="assets/models/model_${v}.jpg" alt="" loading="lazy"><b>${t}</b><small>${age}${!w.model && now === v ? " · 추천" : ""}</small></button>`).join("")}</div></section><section><h2>4. 구도</h2>${chips("shot", CUTS)}</section><section><h2>5. 포즈</h2>${chips("pose", POSES.filter(([v]) => FITS[w.shot].includes(v)))}</section>` : `<section><h2>3. 컷</h2><p class="tip">정면 사진만 있으면 45도와 측면의 안 보이는 곳은 AI가 짐작합니다.</p>${chips("angle", ANGLES)}</section>`}
      <section><h2>${wear ? "6. 상황" : "4. 배경"}</h2>${wear ? `<p class="tip">단색 배경은 브랜드 화보처럼, 장소는 일상 사진처럼 나옵니다. 옷도 함께 바뀝니다.</p>` : ""}${chips("scene", SCENES)}</section>
      ${wear ? `<section><h2>7. 직접 적기 (선택)</h2><p class="tip">원하는 장면을 적으면 위에서 선택한 항목보다 우선적으로 반영합니다.</p><label class="sr" for="w-note">원하는 장면</label><textarea id="w-note" rows="3" maxlength="300" placeholder="예: 벚꽃 핀 공원 벤치에서 책을 들고 웃는 모습, 하늘색 셔츠">${esc(w.note)}</textarea></section>` : ""}
    </div><div class="wear-out" aria-live="polite">
      ${errHTML("wear")}${offHTML("image")}${AI.busy.wear ? busyHTML("사진을 만들고 원본과 비교하고 있습니다. 30초쯤 걸립니다.") + `<ul class="lv-tiles wear-live">${w.tiles ? tilesHTML(w.tiles) : ""}</ul>` : ""}
      ${w.shots.length ? `<figure class="wear-ref"><img src="${w.from}" alt="원본 안경"><figcaption>원본 안경. 테 모양, 색, 다리가 같은지 비교해 주세요.</figcaption></figure><ul class="wear-shots">${w.shots.map(shot).join("")}</ul><p class="ai-small">${AI_NOTE}</p>` : AI.busy.wear ? "" : `<div class="wear-empty">${wear ? `<img src="assets/models/model_${now}.jpg" alt="고른 모델">` : ""}<p>${src ? "준비됐습니다. 위의 버튼을 누르면 여기에 나옵니다." : "먼저 안경 사진을 골라 주세요."}</p></div>`}
            <p class="acts acts-c"><button type="button" class="main" data-ai="wear"${src && AI.image && !AI.busy.wear ? "" : " disabled"}>${w.shots.length ? "한 장 더 만들기" : "사진 한 장 만들기"}</button></p>
    </div></div>
    ${gallery.length ? `<section class="wear-box"><h2>사진함 ${gallery.length}/8</h2><ul>${gallery.map((x, i) => `<li><img src="${x}" alt="담아 둔 사진 ${i + 1}" loading="lazy"><a href="${x}" download="eyeon_box_${i + 1}.webp">내려받기</a><button type="button" class="link" data-ai="w-drop:${i}">빼기</button></li>`).join("")}</ul></section>` : ""}</div>`;
}
async function smaller(src) { // 브라우저에 저장할 수 있게 줄입니다
  const bmp = await createImageBitmap(await (await fetch(src)).blob()), k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const cv = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/webp", 0.82);
}
// 사진 한 장 만들기. job: { mode, pose, shot, angle, model, scene, note }
// tile: 어디까지 됐는지 적을 칸 (live.js). 없으면 다 된 뒤에 한 번에 받습니다.
async function shoot(src, job, tile) {
  let photo;
  try { photo = await (await fetch(src)).blob(); } catch { throw new Error("안경 사진을 불러오지 못했습니다. 직접 올려 주세요."); }
  const body = new FormData();
  for (const [k, v] of Object.entries({ ...job, seed: AI.wear.seed++ })) body.append(k, v);
  body.append("photo", photo, "glasses.jpg");
  try {
    const got = await callAI("wear", body, tile && ((x) => { shotNote(tile, x); liveDraw(); }));
    if (tile) { tile.image = got.image; tile.state = got.check.status; }
    return { ...got, mode: job.mode, shot: job.shot, angle: job.angle, of: src };
  } catch (e) { if (tile) tile.state = "fail"; throw e; } finally { if (tile) liveDraw(); }
}
const jobTile = (src, job) => shotTiles(src, [[job.mode, job.pose, job.shot, job.model]], job)[0]; // 진행 칸 하나 (live.js)
const shotKind = (x) => (x.mode === "wear" ? { zoom: "zoom", wide: "mood" }[x.shot] || "wear" : { a45: "a45", side: "side", zoom: "zoom" }[x.angle] || "mood");
function makeShot() {
  const w = AI.wear, src = wearSource(), wear = w.mode === "wear";
  if (!src) return;
  return withAI("wear", async () => {
    const job = { mode: w.mode, pose: w.pose, shot: w.shot, angle: w.angle, model: wearModel(), scene: w.scene, note: wear ? w.note.trim() : "" };
    w.tiles = [jobTile(src, job)];
    liveDraw();
    const x = await shoot(src, job, w.tiles[0]);
    w.shots = [x, ...w.shots.filter((y) => y.of === src)].slice(0, 6); // 먼저 만든 것도 견줘 볼 수 있게 둡니다
    w.from = src;
  });
}

/* 상세페이지 맞춤 사진: 구역마다 어울리는 컷을 한 장씩. 모델과 배경은 제품마다 하나로 정해 한 번에 찍은 것처럼 이어집니다 */
const CUT_KINDS = { mood: "분위기", wear: "착용", a45: "45도", side: "측면", zoom: "확대" };
const pageLook = (p) => (p.shotLook ||= { model: wearModel(), scene: { kids: "sky", young: "studio", middle: "beige", senior: "dark" }[(DB.brand.target || [])[0]] || "studio" });
function cutJob(p, kind) {
  const { model, scene } = pageLook(p), n = p.extra.filter((x) => x.ai && x.kind === kind).length;
  if (kind === "mood") return { mode: "wear", pose: "front", shot: "wide", model, scene };
  if (kind === "wear") { const [pose, shot, other] = [["front", "face"], ["turn", "face"], ["tilt", "close"], ["front", "face", 1]][n % 4]; return { mode: "wear", pose, shot, model: other ? PAIR[model] : model, scene }; } // 만들 때마다 다른 구도로
  return { mode: "product", angle: kind, scene };
}
async function addShot(p, x) {
  const src = await smaller(x.image), was = confirmed(p);
  if (p.extra.length >= MAX_EXTRA) return false;
  // asset: 만든 조건과 원본 확인 결과 (올린 뒤 save_product_asset으로 이력에 남깁니다, apps/server/sql/product_assets_v1.sql)
  const view = { mood: "scene" }[shotKind(x)] || shotKind(x), ref = `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const asset = { ref, view, status: x.check?.status || "unknown", diff: (x.check?.diff || []).slice(0, 3).map((d) => String(d).slice(0, 80)), guessed: !!x.guess, params: Object.fromEntries(Object.entries({ mode: x.mode, shot: x.shot, angle: x.angle }).filter(([, v]) => v)) };
  p.extra = [...p.extra, { src, kind: shotKind(x), ai: true, cut: x.shot, asset }];
  if (was) p.okInfo = infoKey(p); // 사진만 더한 것이라 정보 확인은 이어집니다. 홍보물 승인은 다시 받습니다.
  return true;
}
// 만든 사진을 원본과 나란히 보여 주고, 대표님이 확인해야 상세페이지에 넣습니다.
function openCut(kind) {
  const p = S, src = photoOf(p), box = document.createElement("dialog");
  let x = null, busy = false, err = "";
  const draw = () => {
    if (!box.isConnected) return;
    box.innerHTML = `<h2>${CUT_KINDS[kind]} 사진 만들기</h2>${busy ? busyHTML("사진 한 장을 만들고 원본과 비교하고 있습니다. 30초쯤 걸립니다.") : ""}${err ? `<p class="bf-err" role="alert">${esc(err)}</p>` : ""}${!src ? "<p>제품 정보에서 안경 정면 사진을 먼저 올려 주세요.</p>" : offHTML("image")}
      ${src ? `<div class="cut-pair"><figure><img src="${esc(src)}" alt="원본 안경"><figcaption>원본</figcaption></figure>${x ? `<figure><img src="${x.image}" alt="AI가 만든 ${CUT_KINDS[kind]} 사진"><figcaption>AI가 만든 사진</figcaption></figure>` : ""}</div>` : ""}
      ${x ? `<p>${shotCheck(x)}</p><p class="ai-small">${AI_NOTE}</p>` : ""}
      <p class="acts">${x ? `<button type="button" class="main" data-cut="use"${busy ? " disabled" : ""}>확인했습니다. 상세페이지에 넣기</button>` : ""}${src && AI.image ? `<button type="button" class="sub" data-cut="make"${busy ? " disabled" : ""}>${x ? "다시 만들기" : "한 장 만들기"}</button>` : ""}<button type="button" class="sub" data-cut="close">닫기</button></p>`;
  };
  const make = async () => {
    if (busy || !src || !AI.image) return;
    busy = true; err = ""; draw();
    try { x = await shoot(src, cutJob(p, kind)); } catch (e) { err = e.message; }
    busy = false; draw();
  };
  box.className = "cutbox"; box.setAttribute("aria-label", CUT_KINDS[kind] + " 사진 만들기");
  box.addEventListener("close", () => box.remove());
  box.addEventListener("click", async (e) => {
    const what = e.target.closest("[data-cut]")?.dataset.cut;
    if (what === "close") box.close();
    if (what === "make") make();
    if (what === "use" && x && !busy) {
      busy = true; draw();
      try {
        if (photoOf(p) !== src) err = "그사이 안경 사진이 바뀌었습니다. 닫고 다시 만들어 주세요.";
        else if (await addShot(p, x)) { box.close(); return render(); }
        else err = `추가 사진은 ${MAX_EXTRA}장까지입니다. 제품 정보에서 한 장을 빼 주세요.`;
      } catch { err = "사진을 넣지 못했습니다. 다시 눌러 주세요."; }
      busy = false; draw();
    }
  });
  document.body.append(box); box.showModal(); draw();
  if (p.extra.length >= MAX_EXTRA) { err = `추가 사진은 ${MAX_EXTRA}장까지입니다. 제품 정보에서 한 장을 빼 주세요.`; return draw(); }
  make();
}
// 상세페이지를 처음 만들 때 착용 사진을 홍보 기획대로 자동으로 만듭니다 (대표 화보 + 기획이 정한 장수, 2~6장).
// 모델과 배경은 기획안(brief.wear_shots)이 정합니다. 기획이 없으면 주 고객층의 기본 모델 하나로 만듭니다.
const photoMark = (src) => src.length + src.slice(-40); // 사진을 통째로 저장하지 않고 같은 사진인지만 알아봅니다
const WEAR_CUTS = [["front", "face"], ["turn", "face"], ["tilt", "close"], ["front", "half"], ["turn", "half"], ["temple", "face"]]; // 화보 다음 착용 사진의 포즈와 구도 (장마다 다르게)
function shotPlan(of) {
  const look = pageLook(of), ws = (of.brief?.wear_shots || []).filter((x) => MODELS.some((m) => m[0] === x.model));
  const pick = (i) => ({ model: ws[i]?.model || (i % 2 ? PAIR[look.model] : look.model), scene: ws[i]?.scene || look.scene });
  const total = Math.min(Math.max(ws.length, 2), WEAR_CUTS.length + 1, MAX_EXTRA - of.extra.length);
  return Array.from({ length: Math.max(total, 0) }, (_, i) => (i === 0 ? { ...cutJob(of, "mood"), ...pick(0) } : { mode: "wear", pose: WEAR_CUTS[i - 1][0], shot: WEAR_CUTS[i - 1][1], ...pick(i) }));
}
function pageShots() {
  const of = S, src = photoOf(of);
  if (!AI.image || demo || shared || !src || of.shotsDone || of.shotsTried === photoMark(src) || AI.busy.shots || of.extra.length >= MAX_EXTRA || of.extra.some((x) => x.kind === "mood")) return;
  AI.coming = { of, kinds: ["mood", "wear"] }; // 디자인 AI가 자리를 비워 둘 사진 (기획이 나오면 아래에서 장수에 맞춥니다)
  return withAI("shots", async () => {
    if (!of.brief && AI.text && !demo) await aiPlan(of);
    const jobs = shotPlan(of);
    if (!jobs.length) return;
    AI.coming = { of, kinds: jobs.map((x, i) => (i === 0 ? "mood" : "wear")) };
    of.shotsTried = photoMark(src); // 넣지 못해도 같은 안경 사진으로 또 만들지 않음 (무료 한도)
    return liveRun("shots", of, async (j) => {
      let made = 0, err = "";
      for (const [i, job] of jobs.entries()) {
        try {
          const x = await shoot(src, job, j.tiles[i]);
          if (x.check.status !== "same") { err ||= (x.check.status === "unknown" ? "원본 안경과 같은지 AI가 비교하지 못해 넣지 않은 사진이 있습니다." : "원본 안경과 다르거나 어색해서 넣지 않은 사진이 있습니다.") + " 왼쪽 '이미지 넣기'에서 다시 만들 수 있습니다."; continue; }
          while (ED.text || ED.busy) await new Promise((r) => setTimeout(r, 400)); // 글을 고치는 중이면 기다림
          if (photoOf(of) !== src) return; // 그사이 안경 사진을 바꿨으면 버림
          if (await addShot(of, x)) made++;
        } catch (e) { err ||= e.message; } // 한 장이 실패해도 다음 사진은 이어서 만듭니다
      }
      if (made) of.shotsDone = true;
      else throw new Error(err || "착용 사진을 만들지 못했습니다.");
    }, { tiles: jobs.map((job) => jobTile(src, job)) });
  });
}
async function useShot(x) {
  const p = DB.items[AI.wear.item];
  if (!p || x.used) return;
  if (!(await addShot(p, x))) { AI.err.wear = `추가 사진은 ${MAX_EXTRA}장까지입니다. 제품 정보에서 한 장을 빼 주세요.`; return render(); }
  x.used = true; render();
}
async function wearFile(file) {
  if (!file) return;
  try { AI.wear.src = await shrinkPhoto(file); AI.wear.item = -2; AI.wear.shots = []; AI.err.wear = ""; } catch { AI.err.wear = "사진을 열지 못했습니다. JPG나 PNG를 올려 주세요."; }
  render();
}

/* 누르기 */
function pickAny(accept, multiple, then) {
  const f = Object.assign(document.createElement("input"), { type: "file", accept, multiple });
  f.onchange = () => f.files.length && then(f.files);
  f.click();
}
async function aiClick(what, button) {
  const i = what.indexOf(":"), name = i < 0 ? what : what.slice(0, i), v = i < 0 ? "" : what.slice(i + 1), w = AI.wear;
  if (name === "pick-files") return pickAny(READ_TYPES, true, readFiles);
  if (name === "read-note") { if (AI.note.trim()) return readFiles([]); AI.err.read = "글을 먼저 붙여 넣어 주세요."; return render(); }
  if (name === "read-at") { AI.read.at = Number(v); return render(); }
  if (name === "read-close") { AI.read = null; return render(); }
  if (name === "pick") return readPick(v);
  if (name === "take") return takeRead();
  if (name === "summary") return aiSummary();
  if (name === "look") return aiLook();
  if (name === "msg") return sfAI(v); // 판매처에 보낼 글 (send_flow.js)
  if (name === "wear") return makeShot();
  if (name === "w-file") return pickAny("image/*", false, (f) => wearFile(f[0]));
  if (name === "w-item") { w.item = Number(v); w.shots = []; return render(); }
  if (name === "w-use") return useShot(w.shots[v]);
  if (name === "w-keep") {
    if ((DB.shots || []).length >= 8) { AI.err.wear = "사진함은 8장까지입니다. 아래에서 한 장을 빼 주세요."; return render(); }
    const x = w.shots[v]; x.kept = true; DB.shots = [await smaller(x.image), ...(DB.shots || [])]; return render();
  }
  if (name === "w-drop") { DB.shots.splice(Number(v), 1); return render(); }
  if (name.startsWith("w-")) { w[name.slice(2)] = v; if (!FITS[w.shot].includes(w.pose)) w.pose = "front"; return render(); }
}

async function startAI() {
  const full = $("#full");
  full.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-ai]");
    if (!b || b.disabled) return;
    // 착용샷 선택 단추를 누르면 아래 칸(모델·포즈 등)의 높이가 바뀝니다. 누른 단추가 같은 자리에 남도록 스크롤을 보정합니다.
    const keep = b.dataset.ai.startsWith("w-") ? b.getBoundingClientRect().top : null;
    await aiClick(b.dataset.ai, b);
    const again = document.querySelector(`[data-ai="${CSS.escape(b.dataset.ai)}"]`);
    if (keep !== null && again) full.scrollTop += again.getBoundingClientRect().top - keep;
    again?.focus({ preventScroll: true });
  });
  full.addEventListener("input", (e) => { if (e.target.id === "ai-note") AI.note = e.target.value; if (e.target.id === "w-note") AI.wear.note = e.target.value; liveTyping(e); });
  full.addEventListener("compositionstart", (e) => { e.target.dataset.typing = "1"; }); // 한글을 조합하는 중에는 저장하지 않음
  full.addEventListener("compositionend", (e) => { e.target.dataset.typing = ""; liveTyping(e); });
  for (const type of ["dragover", "drop"]) full.addEventListener(type, (e) => {
    const box = e.target.closest("[data-drop-read], [data-drop-wear]");
    if (!box || !e.dataTransfer?.types.includes("Files")) return;
    e.preventDefault();
    if (type === "dragover" || !e.dataTransfer.files.length) return;
    if (box.dataset.dropWear !== undefined) wearFile(e.dataTransfer.files[0]); else if (AI.text) readFiles(e.dataTransfer.files);
  });
  if (shared || demo) return;
  try { Object.assign(AI, await callAI("status")); } catch { return; /* 서버가 꺼져 있으면 AI 없이 씁니다 */ }
  if (AI.text) $(".note").textContent = "AI가 쓴 글은 틀릴 수 있습니다. 승인하기 전에 확인해 주세요.";
  rerender();
}
