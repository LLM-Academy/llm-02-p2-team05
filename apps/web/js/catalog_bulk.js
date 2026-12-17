// 카탈로그: 제품샷 여러 장과 자료(테크팩·사양표·회사 소개)를 한꺼번에 올리면 AI가 제품·브랜드 정보를 채웁니다.
// AI가 채운 것은 바로 넣지 않고 "확인 전" 초안으로 둡니다. 대표가 확인한 뒤에만 내 제품·브랜드 정보에 들어갑니다.
// 기획: docs/plan/20261215_catalog_bulk_upload_v1.md
const BULK_MAX = 12; // 한 번에 올릴 제품 사진 수
const BULK_DOCS = 6; // 자료 파일 수 (서버가 한 번에 받는 수)
const BULK_COLS = [["shape", "테 모양"], ["colors", "색상"], ["size", "크기"], ["material", "소재"], ["weight", "무게(g)"]]; // 모델마다 다른 값
const BULK_SAME = ["moq", "lead", "sample", "price"]; // 공장마다 보통 같은 값
const BULK_BRAND = [["site", "브랜드 이름", true, "예: Dalion"], ["email", "연락받을 이메일", true, "예: hello@example.com"], ["motto", "한 줄 소개", false, "예: 대구 공장에서 만드는 가벼운 티타늄 안경"], ["year", "시작한 해", false, "예: 2005"], ["story", "브랜드 이야기", false, "왜 시작했는지 두세 문장"]];
let catDraft = null; // { brand: {k: 값}, src: {k: 어디서}, items: [초안 제품], reading: 남은 AI 일, note, err }
let catBusy = "", catNote = "", catErr = {};
let catBulkGroup = false; // 일괄로 넣은 직후: 보낼 안경원 그룹을 알리고 바꿀지 묻는 줄을 카탈로그 위에 보여 줍니다 (제품 목록과 같은 분기, menu.js pfCataHTML)

const bulkName = (f) => f.name.replace(/\.[^.]+$/, "").replace(/[_\s]+/g, " ").trim().slice(0, 30) || "이름 없는 제품";
// 이름 비교: 브랜드 이름, 공백·기호를 빼고 봅니다 (Dalion M-03 = m03)
const bulkKey = (t) => { const brand = (DB.site.name || "").toLowerCase(), s = String(t || "").toLowerCase().trim(); return (brand && s.startsWith(brand) ? s.slice(brand.length) : s).replace(/[^a-z0-9가-힣]/g, ""); };
const brandNow = (k) => { const v = k === "site" ? DB.site.name : DB.brand[k]; return v && v !== "skip" ? (k === "motto" || k === "story" ? mlSaid(k === "motto" ? MOTTOS : STORIES, v) : String(v)) : ""; };
const isPic = (f) => f.type.startsWith("image/");

/* 1. 올리기: 초안을 바로 만들고, AI가 읽는 대로 칸을 채웁니다. */
async function bulkAdd(files) {
  const all = [...files], pics = all.filter(isPic), docsIn = all.filter((f) => !isPic(f)), docs6 = docsIn.slice(0, BULK_DOCS);
  if (!all.length) return;
  const d = catDraft || (catDraft = { brand: Object.fromEntries(BULK_BRAND.map(([k]) => [k, brandNow(k)])), src: {}, items: [], reading: 0, note: "", err: "" });
  for (const [k] of BULK_BRAND) if (d.brand[k]) d.src[k] ||= "브랜드 정보";
  const room = BULK_MAX - d.items.filter((x) => x.photo).length, pics12 = pics.slice(0, Math.max(0, room));
  catBusy = pics12.length ? `사진 ${pics12.length}장을 정리하고 있습니다.` : ""; render();
  const skipped = [], added = [];
  for (const f of pics12) {
    const name = bulkName(f);
    if ([...d.items, ...DB.items].some((p) => bulkKey(p.a.name) === bulkKey(name))) { skipped.push(name); continue; }
    try { const x = { key: crypto.randomUUID(), file: f, photo: await preparePhoto(f), a: { photo: "upload", name, type: "optical" }, src: { name: "파일 이름" }, take: true }; d.items.push(x); added.push(x); } catch { skipped.push(f.name); }
  }
  catBusy = "";
  d.note = [pics.length > pics12.length ? `사진은 ${BULK_MAX}장까지라 ${pics.length - pics12.length}장은 넣지 않았습니다.` : "", docsIn.length > BULK_DOCS ? `자료는 ${BULK_DOCS}개까지라 ${docsIn.length - BULK_DOCS}개는 읽지 않았습니다.` : "", skipped.length ? `이미 있거나 열지 못해 건너뛴 것: ${skipped.join(", ")}` : ""].filter(Boolean).join(" ");
  if (!AI.text) { d.err = "AI 서버에 연결되지 않아 파일 이름만 넣었습니다. 아래 칸을 직접 채워 주세요."; return render(); }
  // 자료를 먼저 읽고(모델 이름과 사양), 사진은 한 장씩 따로 읽어 모델과 섞이지 않게 합니다.
  const jobs = [...(docs6.length ? [() => bulkReadDocs(docs6)] : []), ...added.map((x) => () => bulkReadPhoto(x))];
  d.reading += jobs.length; render();
  const run = async () => { while (jobs.length) { const job = jobs.shift(); try { await job(); } catch (e) { d.err = e.message; } d.reading--; if (catDraft === d) bulkRefresh(); } };
  await Promise.all([run(), run(), run()]); // 한 번에 셋씩
}

// AI가 찾은 값을 초안에 넣습니다. 대표가 직접 고친 칸은 덮어쓰지 않고, 자료에서 찾은 값이 사진에서 본 값보다 먼저입니다.
const QUOTE = (f, from) => (f.quote ? `${from}: "${f.quote.slice(0, 60)}"` : from);
function bulkPut(x, f, from) {
  const now = x.src[f.key] || "";
  if (now === "직접" || (f.key === "name" && from === "사진") || (from === "사진" && now.startsWith("자료"))) return;
  const v = f.key === "colors" ? String(f.value).split(/[,\s]+/).filter((c) => COLORS.some(([k]) => k === c)) : f.value;
  if (f.key === "colors" && !v.length) return;
  x.a[f.key] = f.key === "name" ? String(v).slice(0, 40) : v;
  x.src[f.key] = QUOTE(f, from);
}
async function bulkReadPhoto(x) {
  const out = await readUpload([x.file], `이 사진은 모델 ${x.a.name}의 제품 사진입니다. 사진에서 보이는 것만 채워 주세요.`); // 4MB가 넘으면 저장소를 거침 (ai.js)
  (out.products[0] || []).forEach((f) => bulkPut(x, f, "사진"));
}
async function bulkReadDocs(list) {
  const out = await readUpload(list), d = catDraft; // 합계 4MB가 넘으면 저장소를 거침 (ai.js)
  if (!d) return;
  for (const fields of out.products) {
    const name = fields.find((f) => f.key === "name")?.value;
    if (!name) continue;
    let x = d.items.find((it) => bulkKey(it.a.name) === bulkKey(name));
    if (!x) { // 자료에만 있는 모델: 사진이 없어 처음에는 빼 둡니다
      x = { key: crypto.randomUUID(), a: { name: String(name).slice(0, 40), type: "optical" }, src: {}, take: false };
      d.items.push(x);
    }
    fields.forEach((f) => bulkPut(x, f, "자료"));
  }
  // 공장 조건(최소 주문·납기·샘플·가격대)이 자료의 모든 모델에서 같으면 자료에 없는 모델에도 넣습니다.
  for (const k of BULK_SAME) {
    const got = out.products.map((fields) => fields.find((f) => f.key === k)).filter(Boolean), vals = new Set(got.map((f) => String(f.value)));
    if (got.length && got.length === out.products.length && vals.size === 1) d.items.forEach((x) => { if (x.a[k] === undefined) bulkPut(x, { ...got[0], quote: "" }, "자료 (공통 조건)"); });
  }
  for (const f of out.brand) {
    const k = f.key;
    if (!BULK_BRAND.some(([b]) => b === k) || ["직접", "브랜드 정보"].includes(d.src[k])) continue; // 이미 확인한 브랜드 정보가 먼저
    d.brand[k] = String(f.value); d.src[k] = QUOTE(f, "자료");
  }
  if (out.email && !["직접", "브랜드 정보"].includes(d.src.email)) { d.brand.email = out.email; d.src.email = "자료: 글에서 찾은 이메일"; }
  if (out.dropped?.length) d.note = [d.note, `AI 검수에서 근거가 없어 뺀 값 ${out.dropped.length}개`].filter(Boolean).join(" ");
}
// AI 결과가 올 때마다 다시 그립니다. 칸에 적는 중이면 그 칸을 떠날 때(change) 그립니다.
function bulkRefresh() {
  const a = document.activeElement;
  if (a?.matches?.("[data-bulk], [data-bbrand]") && ["INPUT", "TEXTAREA"].includes(a.tagName)) return;
  if ($(".cat-draft")) catPaint();
}

/* 2. 확인 화면 */
const bulkOptions = (chips, now, empty) => `<option value="">${empty}</option>${now && !chips.some(([v]) => v === String(now)) ? `<option value="${esc(now)}" selected>${esc(now)}</option>` : ""}${chips.map(([v, t]) => `<option value="${esc(v)}"${String(now) === v ? " selected" : ""}>${esc(t)}</option>`).join("")}`;
const bulkTag = (src) => !src ? "" : src === "직접" ? `<small class="cat-src me">직접 고침</small>` : ["브랜드 정보", "파일 이름"].includes(src) ? `<small class="cat-src">${esc(src)}</small>` : `<small class="cat-src ai" title="${esc(src)}">AI · ${esc(src.split(":")[0])}</small>`;

function bulkCell(x, k) {
  const a = x.a, name = esc(a.name || "이름 없는 제품"), at = `${x.key}:${k}`, lab = (t) => `aria-label="${name} ${t}"`, bad = catErr[at];
  const sel = (chips, now, t) => `<select data-bulk="${at}" ${lab(t)}>${bulkOptions(chips, now, "모름")}</select>`;
  const box = k === "shape" ? sel(SHAPES, a.shape, "테 모양") : k === "material" ? sel(MATERIALS, a.material, "소재") : k === "colors" ? sel(COLORS, (a.colors || [])[0] || "", "대표 색상") + ((a.colors || []).length > 1 ? `<small>외 ${labels(COLORS, a.colors.slice(1))}</small>` : "")
    : `<input data-bulk="${at}" value="${esc(bad ?? a[k] ?? "")}" placeholder="${{ size: "48-21-145", weight: "14" }[k]}" ${lab({ size: "크기", weight: "무게" }[k])}${bad !== undefined ? ' aria-invalid="true"' : ""}>${bad !== undefined ? `<small class="bf-err">${esc(Q[k].retry)}</small>` : ""}`;
  return box + bulkTag(x.src[k]);
}

function bulkMust(d) {
  const on = d.items.filter((x) => x.take), noPic = on.filter((x) => !x.photo).length, noName = on.filter((x) => !x.a.name).length;
  return [["브랜드 이름", !!d.brand.site], ["연락받을 이메일", !!d.brand.email], [`넣을 제품 ${on.length}개`, on.length > 0], [`제품 사진${noPic ? ` (${noPic}개 없음)` : ""}`, on.length > 0 && !noPic], [`모델 이름${noName ? ` (${noName}개 없음)` : ""}`, on.length > 0 && !noName]];
}

function bulkHTML() {
  const d = catDraft, on = d.items.filter((x) => x.take), must = bulkMust(d), ready = must.every(([, ok]) => ok) && !d.reading;
  const same = (k) => { const vs = new Set(on.map((x) => JSON.stringify(x.a[k] ?? null))), now = vs.size === 1 && on[0] ? on[0].a[k] ?? "" : ""; return `<label class="cat-f"><span>${Q[k].cap}</span><select data-bulk="all:${k}">${bulkOptions(k === "price" ? PRICES : Q[k].chips, now, vs.size > 1 ? "제품마다 다름" : "모름")}</select></label>`; };
  const brandField = ([k, t, req, ph]) => { const bad = catErr["brand:" + k]; return `<label class="cat-f${k === "story" ? " wide2" : ""}"><span>${t} ${req ? `<em class="cat-req">꼭 필요</em>` : `<small>선택</small>`} ${bulkTag(d.src[k])}</span>${k === "story" ? `<textarea data-bbrand="${k}" rows="2" maxlength="200" placeholder="${ph}">${esc(d.brand[k] || "")}</textarea>` : `<input data-bbrand="${k}" value="${esc(bad ?? d.brand[k] ?? "")}" placeholder="${ph}"${bad !== undefined ? ' aria-invalid="true"' : ""}>`}${bad !== undefined ? `<small class="bf-err">${esc(Q[k].retry)}</small>` : ""}</label>`; };
  const row = (x) => `<tr class="${x.take ? "" : "off"}"><td><label class="cat-take"><input type="checkbox" data-btake="${x.key}"${x.take ? " checked" : ""} aria-label="${esc(x.a.name || "이름 없는 제품")} 넣기"></label></td>
    <td><span class="mn-pic">${x.photo ? `<img src="${x.photo}" alt="">` : `<span class="cat-nopic">사진 없음</span>`}</span></td>
    <td><input data-bulk="${x.key}:name" value="${esc(x.a.name || "")}" maxlength="40" aria-label="모델 이름">${bulkTag(x.src.name)}</td>${BULK_COLS.map(([k]) => `<td>${bulkCell(x, k)}</td>`).join("")}</tr>`;
  return `<div class="wide mn cat cat-draft"><div class="head"><h1>AI가 채운 내용 확인</h1><button type="button" class="sub" data-cat="b-cancel">그만두기</button></div>
    <p class="tip">AI가 올린 사진과 자료를 읽고 채웠습니다. <b>아직 저장되지 않았습니다.</b> 맞는지 보고 고친 뒤 "확인하고 넣기"를 눌러야 내 제품과 브랜드 정보에 들어갑니다.</p>
    ${d.reading ? `<div class="cat-done" role="status">${busyHTML(`AI가 읽고 있습니다. 남은 일 ${d.reading}개`)}</div>` : ""}
    ${d.err ? `<p class="bf-err" role="alert">${esc(d.err)}</p>` : ""}${d.note ? `<p class="cat-done" role="status">${esc(d.note)}</p>` : ""}
    <section class="cat-must" aria-label="꼭 필요한 것"><h2>꼭 필요한 것</h2><ul>${must.map(([t, ok]) => `<li class="${ok ? "ok" : ""}"><span aria-hidden="true">${ok ? "✓" : "!"}</span>${esc(t)}<small>${ok ? "됨" : "아직"}</small></li>`).join("")}</ul></section>
    <section class="cat-same"><h2>브랜드 정보</h2><p class="cat-note">카탈로그 표지와 마지막 쪽에 들어갑니다. 확인하면 브랜드 정보 화면에도 같이 저장됩니다.</p><div class="cat-brandf">${BULK_BRAND.map(brandField).join("")}</div></section>
    <section class="cat-same"><h2>모든 제품에 같게 <small>선택</small></h2><p class="cat-note">공장 조건은 보통 모델마다 같습니다. 고르면 넣을 제품 모두에 들어갑니다.</p><div>${BULK_SAME.map(same).join("")}</div></section>
    <section><h2>제품 <small>${on.length}개 넣음 / ${d.items.length}개 읽음</small></h2>
    <div class="cat-table"><table><thead><tr><th scope="col">넣기</th><th scope="col">사진 <em class="cat-req">꼭 필요</em></th><th scope="col">이름 <em class="cat-req">꼭 필요</em></th>${BULK_COLS.map(([, t]) => `<th scope="col">${t} <small>선택</small></th>`).join("")}</tr></thead><tbody>${d.items.map(row).join("")}</tbody></table></div>
    <p class="cat-note"><small class="cat-src ai">AI · 사진</small> 사진에서 본 값, <small class="cat-src ai">AI · 자료</small> 올린 자료에서 찾은 값입니다. 자료 값에 마우스를 올리면 원문이 보입니다.</p>
    ${bulkAddHTML()}</section>
    <p class="acts"><button type="button" class="main" data-cat="b-ok"${ready ? "" : " disabled"}>확인하고 넣기 (${on.length}개)</button>${ready ? "" : `<small class="cat-note">${d.reading ? "AI가 다 읽으면 누를 수 있습니다." : "꼭 필요한 것을 채우면 누를 수 있습니다."}</small>`}</p></div>`;
}

const bulkAddHTML = () => catBusy
  ? `<div class="cat-drop" role="status">${busyHTML(catBusy)}</div>`
  : `<div class="cat-drop" data-catdrop><div class="cat-drop-main"><span class="ai-tag">AI가 자동으로 채움</span><p class="cat-drop-h"><b>제품 사진과 자료를 함께 올리기</b></p><ul class="cat-hint"><li>제품 사진: 모델마다 정면 사진 한 장 (${BULK_MAX}장까지)</li><li>자료: 테크팩·사양표·회사 소개 (${BULK_DOCS}개까지)</li></ul><p class="cat-note">AI가 읽어 채운 뒤 확인하고 넣습니다.</p></div><button type="button" class="sub" data-cat="b-files">파일 고르기</button><input type="file" id="cat-files" accept="image/*,.pdf,.docx,.xlsx,.pptx,.hwpx,.txt,.csv" multiple hidden></div>`;

const bulkEmptyHTML = () => `<div class="wide mn cat"><div class="head"><h1>카탈로그</h1></div>${mkTabs("cata")}
  <div class="empty"><h2>카탈로그에 넣을 제품부터 올려 주세요</h2><p>제품샷 폴더와 테크팩·사양표를 한꺼번에 올리면 AI가 모델마다 정보를 자동으로 채웁니다.</p>${bulkAddHTML()}<p class="acts"><button type="button" class="link" data-do="new">한 개씩 자세히 등록하기</button></p></div></div>`;

/* 3. 고치기와 확인 */
function bulkSet(id, k, v) {
  const d = catDraft, list = id === "all" ? d.items.filter((x) => x.take) : d.items.filter((x) => x.key === id);
  for (const x of list) {
    const at = `${x.key}:${k}`;
    delete catErr[at];
    x.src[k] = "직접";
    if (v === "") { delete x.a[k]; continue; }
    if (k === "colors") { x.a.colors = [v, ...(x.a.colors || []).filter((c) => c !== v)]; continue; }
    const val = ["size", "weight"].includes(k) ? Q[k].parse(v) : k === "name" ? v.slice(0, 40) : v;
    if (val === null) { catErr[at] = v; continue; }
    x.a[k] = val;
    if (k === "weight" && !x.a.lenses) x.a.lenses = "no";
  }
}
function bulkBrand(k, v) {
  const d = catDraft;
  delete catErr["brand:" + k];
  if (v && ["email", "year"].includes(k) && Q[k].parse(v) === null) { catErr["brand:" + k] = v; return; }
  d.brand[k] = v; d.src[k] = "직접";
}
// 확인: 브랜드 정보를 먼저 저장하고, 넣기로 고른 제품을 확인된 제품으로 만듭니다.
function bulkCommit() {
  const d = catDraft, c = catNow(), b = d.brand;
  if (b.site) DB.site.name = b.site.trim();
  for (const k of ["email", "year", "story"]) if (b[k] && b[k] !== brandNow(k)) setBrand(k, b[k]);
  if (b.motto && b.motto !== brandNow("motto")) DB.brand.motto = b.motto;
  const made = d.items.filter((x) => x.take && x.photo && x.a.name).map((x) => {
    const p = newProduct();
    Object.assign(p.a, x.a, { name: withBrand(x.a.name).slice(0, 40) });
    p.photo = x.photo; mlId(p); p.okInfo = infoKey(p);
    return p;
  });
  DB.items = DB.items.filter((p) => started(p));
  DB.items.push(...made);
  DB.at = Math.max(0, DB.items.indexOf(S)); S = DB.items[DB.at];
  if (c.items) c.items = [...c.items, ...made.map((p) => p.id)];
  catDraft = null; catErr = {}; catOpen.add("goods"); catOpen.add("look");
  catNote = `${made.length}개를 확인하고 넣었습니다.`;
  catBulkGroup = true;
  c.ai = null; c.design = null; delete c.edit; // 제품이 바뀌었으니 'AI로 생성하기'를 다시 누릅니다
  save(); $("#full").scrollTop = 0; render();
}

function startBulk() {
  const full = $("#full");
  full.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-cat^='b-']");
    if (!b) return;
    const cat = b.dataset.cat;
    if (cat === "b-files") return $("#cat-files")?.click();
    if (cat === "b-cancel") { catBulkGroup = false; catDraft = null; catErr = {}; full.scrollTop = 0; return render(); }
    if (cat === "b-ok") return bulkCommit();
  });
  full.addEventListener("change", (e) => {
    const t = e.target, { bulk, bbrand, btake } = t.dataset;
    if (t.id === "cat-files") { bulkAdd(t.files); t.value = ""; return; }
    if (!catDraft) return;
    if (btake) { catDraft.items.find((i) => i.key === btake).take = t.checked; return catPaint(`[data-btake="${btake}"]`); }
    if (bbrand) { bulkBrand(bbrand, t.value.trim()); return catPaint(`[data-bbrand="${bbrand}"]`); }
    if (bulk) { const [id, k] = bulk.split(":"); bulkSet(id, k, t.value.trim()); return catPaint(`[data-bulk="${bulk}"]`); }
  });
  full.addEventListener("dragover", (e) => { const d = e.target.closest?.("[data-catdrop]"); if (d) { e.preventDefault(); d.classList.add("on"); } });
  full.addEventListener("dragleave", (e) => e.target.closest?.("[data-catdrop]")?.classList.remove("on"));
  full.addEventListener("drop", (e) => { if (e.target.closest?.("[data-catdrop]")) { e.preventDefault(); bulkAdd(e.dataTransfer.files); } });
}
