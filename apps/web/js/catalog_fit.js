// 카탈로그 구성 정하기: 브랜드 + 보낼 안경원 그룹 + 담은 제품에 따라 표지, 제품 배치, 착용 사진 배치, 구역 순서를 바꿉니다.
// 다섯 가지 모양(catalog_tpl.js CAT_STYLES)은 예시일 뿐이고, 실제 구성은 여기서 나온 값(catLayout)을 씁니다.
// 우선순위: AI가 고른 구성(design.layout) → 그룹에 맞춘 규칙(catFit) → 예시 모양 그대로.
// 착용 사진도 여기서 다룹니다 (여러 장 올리기·만들기·고르기).

// 서버 apps/server/src/agent/tasks.py의 CATALOG_LAYOUT, CATALOG_ORDER와 같아야 합니다
const CF_SET = { cover: ["split", "band", "dark", "photo"], title: ["sans", "serif"], goods: ["1", "2", "4"], shots: ["full", "mosaic", "strip"] };
const CF_ORDER = ["brand", "wear", "goods", "terms"];
const CF_KEEP = ["items", "tpl", "design", "ai", "text", "lines", "cover", "points", "note", "edit", "wearOff"]; // 그룹마다 따로 두는 것. 착용 사진은 함께 쓰고, 뺀 것(wearOff)만 따로
const CF_WEAR_MAX = 8;

/* 1. 보낼 그룹 */
const catGroups = () => (demo ? GP_DEMO.groups.map((g, i) => ({ id: g.k, label: g.name, trait: g.feat, lead: DB.items[i]?.id || "", members: g.n })) : (PGRP.groups || []).map((g) => ({ ...g, lead: pgLocal(g.lead_product_id)?.id || "" })));
const groupBrief = (g) => ({ id: g.id, label: String(g.label || "").slice(0, 40), trait: String(g.trait || "").slice(0, 120), lead: g.lead || "" });
const groupReady = () => { if (!demo && !shared && pgOn() && PGRP.groups === null) queueMicrotask(pgLoad); };
function groupSelect(now, attr, busy) {
  const list = catGroups(), gone = now && !list.some((g) => g.id === now.id) ? [now] : []; // 그룹을 다시 묶어 없어졌어도, 만들어 둔 것은 볼 수 있게 둡니다
  return `<label class="cat-f"><span class="sr">보낼 안경원 그룹</span><select ${attr}${busy ? " disabled" : ""}><option value="">그룹 없이 (브랜드와 제품만 보고)</option>${[...gone, ...list].map((g) => `<option value="${esc(g.id)}"${now?.id === g.id ? " selected" : ""}>${esc(g.label)}${g.members ? ` · 안경원 ${g.members}곳` : ""}</option>`).join("")}</select></label>`;
}
function catGroupUse(gid) {
  const c = catNow(), g = catGroups().find((x) => x.id === gid), was = c.group || "";
  if (gid === was) return true;
  if (catAiBusy || (gid && !g && !c.vers[gid])) return false;
  c.vers[was] = structuredClone({ ...Object.fromEntries(CF_KEEP.map((k) => [k, c[k]])), info: c.groupInfo });
  const next = c.vers[gid];
  delete c.vers[gid];
  if (next) { const { info, ...rest } = next; Object.assign(c, rest, { groupInfo: g ? groupBrief(g) : info || null }); }
  else { // 처음 고른 그룹: 대표가 쓴 글과 고른 제품은 이어받고, AI가 만든 것은 새로 만듭니다
    const ids = catItems().map((p) => p.id), lead = ids.includes(g.lead) ? g.lead : "";
    Object.assign(c, { items: lead ? [lead, ...ids.filter((x) => x !== lead)] : c.items, cover: lead || c.cover, tpl: "a_swiss_mono", design: null, ai: null, edit: undefined, text: { ...c.text }, lines: { ...c.lines }, groupInfo: groupBrief(g) });
  }
  c.group = gid; catSteps = null;
  if (gid && PGRP.gid !== gid) Object.assign(PGRP, { gid, doc: null, drafts: null, skipped: [], approved: { catalog: false, mail: false }, done: "", err: "" });
  save();
  return true;
}
function catGroupHTML() {
  groupReady();
  const c = catNow(), g = c.groupInfo;
  if (!catGroups().length && !g) return pgOn() ? `<section class="cat-sec"><h2>2. 안경원 그룹 매칭</h2><p class="cat-note">${PGRP.groups === null || !PGRP.err ? "승인한 안경원 그룹이 생기면 그룹에 맞춘 카탈로그를 따로 만들 수 있습니다." : "그룹을 불러오지 못했습니다."}</p></section>` : "";
  return `<section class="cat-sec" aria-label="보낼 안경원 그룹"><h2>2. 안경원 그룹 매칭 <small>그룹마다 카탈로그가 따로 저장됩니다</small></h2>${groupSelect(g, "data-cat-group", catAiBusy || !!PGRP.busy)}
    ${g ? `<p class="cat-note">${g.trait ? `${esc(g.trait)}<br>` : ""}${esc(catFitWhy())} 그룹 이름은 카탈로그에 나오지 않습니다.</p>` : ""}</section>`;
}

/* 2. 구성 */
// 그룹의 이름과 특징에서 무엇을 앞세울지 읽습니다. 안 나오면 브랜드 강점을 봅니다
const CF_TONES = [["premium", /고급|하이엔드|고가|프리미엄/], ["terms", /소량|신규|처음|샘플|최소/], ["design", /디자인|개성|사진|셀렉트|패션|트렌드|젊/], ["comfort", /가벼|경량|착용감|편안|편한|티타늄/]];
function groupTone(g) {
  const said = `${g?.label || ""} ${g?.trait || ""}`, hit = CF_TONES.find(([, re]) => re.test(said));
  if (hit) return hit[0];
  const strong = [].concat(DB.brand.strengths || []);
  return strong.includes("design") ? "design" : strong.includes("few") ? "terms" : "comfort";
}
const CF_FIT = {
  comfort: { cover: "photo", title: "sans", goods: "2", shots: "full", order: ["brand", "wear", "goods", "terms"], say: "착용 모습을 크게, 가벼움과 편안함을 앞에 둡니다." },
  design: { cover: "photo", title: "sans", goods: "1", shots: "mosaic", order: ["wear", "goods", "brand", "terms"], say: "착용 사진을 모아 먼저 보여 주고 제품을 크게 싣습니다." },
  terms: { cover: "split", title: "sans", goods: "4", shots: "strip", order: ["goods", "terms", "brand", "wear"], say: "제품을 모아 비교하게 하고 거래 조건을 앞으로 당깁니다." },
  premium: { cover: "dark", title: "serif", goods: "1", shots: "full", order: ["brand", "wear", "goods", "terms"], say: "어두운 표지에 제품을 한 쪽에 하나씩 싣습니다." },
};
function catFit() {
  const c = catNow(), ps = catItems();
  if (!c.groupInfo) return null;
  const tone = groupTone(c.groupInfo), metal = ps.filter((p) => /ti|metal|steel/.test([].concat(p.a.material || "").join())).length * 2 >= ps.length, colors = new Set(ps.flatMap((p) => p.a.colors || [])).size;
  const tpl = { comfort: metal ? "a_swiss_mono" : "d_wear_story", design: colors >= 4 ? "b_cobalt_pop" : "e_terra_index", terms: metal ? "a_swiss_mono" : "e_terra_index", premium: "c_night_spec" }[tone];
  return { ...CF_FIT[tone], tpl, tone };
}
const catFitWhy = () => (catNow().design?.layout ? catNow().design.why || "AI가 이 그룹에 맞춰 구성했습니다." : CF_FIT[groupTone(catNow().groupInfo)].say);
function catCleanLayout(x) { // AI의 답, 저장한 값, 링크에서 아는 값만
  if (!x || typeof x !== "object") return {};
  const out = Object.fromEntries(Object.entries(CF_SET).filter(([k, v]) => v.includes(x[k])).map(([k]) => [k, x[k]]));
  if (Array.isArray(x.order) && x.order.length === 4 && CF_ORDER.every((k) => x.order.includes(k))) out.order = [...x.order];
  return out;
}
// own: 그룹이나 AI가 구성을 정했는지. 아니면 예시 모양 그대로 (예전과 같은 쪽)
function catLayout() {
  const c = catNow(), fit = catFit(), got = catCleanLayout(c.design?.layout), tpl = c.design || !fit ? c.tpl : fit.tpl, base = CAT_STYLES[tpl] || CAT_STYLES.a_swiss_mono, n = catItems().length;
  const L = { cover: base.cover, title: base.serif ? "serif" : "sans", goods: n > 6 ? "4" : "2", shots: "mosaic", order: CF_ORDER, ...(fit && { cover: fit.cover, title: fit.title, goods: fit.goods, shots: fit.shots, order: fit.order }), ...got, tpl, own: !!fit || Object.keys(got).length > 0 };
  if (L.goods === "1" && n > 6) L.goods = "2"; // 제품이 많은데 한 쪽에 하나씩이면 책이 너무 두꺼워집니다
  if (L.cover === "photo" && !catWearPics().length) L.cover = base.cover; // 착용 사진이 없으면 예시 모양의 표지
  return L;
}
// 표지 한 줄: 대표가 카탈로그에 쓴 말 → (그룹을 골랐으면 그 그룹에 맞춰 AI가 쓴 말) → 브랜드 한 문장 → AI가 쓴 말
const catMotto = () => { const c = catNow(), ai = c.ai?.intro || ""; return (c.text.motto || "").trim() || (c.groupInfo && ai) || catShown("motto") || ai; };
const catStory = () => catShown("story") || catNow().ai?.brand_line || "";
const catLine = (p) => (catNow().lines[p.id] || "").trim() || catNow().ai?.lines?.[p.a.name] || "";

/* 3. 착용 사진. 카탈로그용으로 만들거나 올린 것 → 제품에 넣어 둔 착용·분위기 사진. [{ id, src, ai, own }] */
function catWearAll() {
  const seen = new Set(), own = (catNow().wear || []).map((x) => (typeof x === "string" ? { src: x, ai: true, own: true } : { ...x, own: true })); // 예전에 저장한 것은 글자(모두 AI가 만든 것)
  return [...own, ...catItems().flatMap((p) => (p.extra || []).filter((x) => x.kind === "wear" || x.kind === "mood").map((x) => ({ src: x.src, ai: !!x.ai })))]
    .map((x) => ({ ...x, id: eyeKey(x.src) })).filter((x) => !seen.has(x.id) && seen.add(x.id));
}
const catWearPics = () => (catNow().web ? catNow().web.wear : catWearAll().filter((x) => !catNow().wearOff.includes(x.id)));
const catOwnWear = () => catWearAll().filter((x) => x.own).map(({ src, ai }) => ({ src, ai })); // 다시 저장할 모양
const CF_AI_NOTE = "AI로 만든 사진이 들어 있습니다. 실제 제품과 다를 수 있습니다.";

// AI 추천 모델: 대표 제품의 홍보 기획(brief.wear_shots)이 정한 모델. 기획이 없으면 주 고객층의 기본 모델과 그 짝
function catWearRec() {
  const c = catNow(), list = catItems().filter(photoOf), cover = list.find((p) => p.id === c.cover) || list[0];
  if (!cover) return [];
  const ws = (cover.brief?.wear_shots || []).map((x) => x.model).filter((m) => MODELS.some((y) => y[0] === m)), base = pageLook(cover).model;
  return [...new Set(ws.length ? ws : [base, PAIR[base]])];
}
// 한 번에 만들 장수: 직접 고르지 않았으면(0) 추천(또는 고른) 모델 수만큼, 2~6장
const catShotN = () => catNow().shots || Math.min(Math.max(catWearModels().length, 2), 6);
const catWearModels = () => (catNow().wearModels?.length ? catNow().wearModels : catWearRec());
// 만들 때마다 다른 제품, 다른 구도로. 모델과 배경은 제품마다 정해 둔 것을 씁니다 (ai.js pageLook)
const CF_CUTS = [["front", "wide"], ["turn", "face"], ["front", "half", 1], ["tilt", "close"], ["turn", "half"], ["front", "face", 1], ["temple", "half"], ["chin", "wide", 1]];
function catCut(n) {
  const c = catNow(), list = catItems().filter(photoOf), cover = list.find((p) => p.id === c.cover), ps = cover ? [cover, ...list.filter((p) => p !== cover)] : list, p = ps[n % ps.length];
  if (!p) return null;
  const { scene } = pageLook(p), [pose, shot] = CF_CUTS[n % CF_CUTS.length], models = catWearModels(), model = models[n % models.length] || pageLook(p).model; // 모델은 추천(또는 고른) 모델을 돌아가며
  return [p, { mode: "wear", pose, shot, model, scene }];
}
// 원본과 같다고 확인된 것만 씁니다. 제품 상세페이지에는 넣지 않아 승인한 것이 풀리지 않습니다
async function catShoot(n) {
  const cut = catCut(n);
  if (!cut) throw new Error("제품 사진이 없습니다.");
  const x = await shoot(photoOf(cut[0]), cut[1]);
  if (x.check.status !== "same") throw new Error("원본 안경과 다르게 나와 넣지 않았습니다.");
  catNow().wear = [...catOwnWear(), { src: await smaller(x.image), ai: true }].slice(0, CF_WEAR_MAX);
}
// 여러 장은 한 장씩 이어서 만듭니다 (무료 한도). 몇 장 실패해도 된 것은 씁니다
async function catShootMany(want) {
  const from = catOwnWear().length, room = Math.min(want, CF_WEAR_MAX - from);
  if (room < 1) return `${CF_WEAR_MAX}장이 차서 더 만들지 않았습니다`;
  let ok = 0, why = "";
  for (let i = 0; i < room; i++) try { await catShoot(from + i); ok++; } catch (e) { why = e.message; }
  if (!ok) throw new Error(why);
  return ok < want ? `${want}장 중 ${ok}장` : `${ok}장`;
}
// 착용샷은 선택이라 접어 두고, 펼친 뒤에는 다시 그려도 펼친 채로 둡니다
let catWearOpen = false;
document.addEventListener("toggle", (e) => { if (e.target.matches?.("details.cat-wears")) catWearOpen = e.target.open; }, true);
function catWearHTML() {
  const c = catNow(), all = catWearAll(), n = all.filter((x) => x.own).length, full = n >= CF_WEAR_MAX, can = AI.image && !demo && !catAiBusy && !full && catItems().some(photoOf);
  return `<details class="cat-sec cat-wears" aria-label="착용샷"${all.length || catWearOpen ? " open" : ""}><summary><h2>4. 착용샷 <small>선택 · ${all.length ? `${catWearPics().length}장 넣음` : "넣지 않아도 만들 수 있습니다"}</small></h2></summary>
    <div class="wear-models cat-models" role="group" aria-label="착용 사진 모델">${MODELS.map(([v, t, age]) => `<button type="button" data-cat="wear-model" data-v="${v}" aria-pressed="${catWearModels().includes(v)}"${catAiBusy ? " disabled" : ""}><img src="assets/models/model_${v}.jpg" alt="" loading="lazy"><b>${t}</b><small>${age}${!catNow().wearModels?.length && catWearRec().includes(v) ? " · AI 추천" : ""}</small></button>`).join("")}</div>
    <p class="cat-note">AI가 제품과 주 고객층을 보고 모델을 골라 두었습니다. 눌러서 바꿀 수 있고, 고른 모델이 돌아가며 나옵니다.${catNow().wearModels?.length ? ` <button type="button" class="link" data-cat="wear-model" data-v="">AI 추천대로</button>` : ""}</p>
    ${all.length ? `<ul class="cat-wearlist">${all.map((x, i) => { const on = !c.wearOff.includes(x.id); return `<li class="${on ? "" : "off"}"><label><input type="checkbox" data-cat-wear="${i}"${on ? " checked" : ""}${catAiBusy ? " disabled" : ""}><img src="${esc(x.src)}" alt="착용 사진 ${i + 1}"></label><p><small>${x.ai ? "AI" : "올린 사진"}${x.own ? "" : " · 상세페이지"}</small>${x.own ? `<button type="button" class="link" data-cat="wear-drop" data-v="${i}" aria-label="착용 사진 ${i + 1} 지우기"${catAiBusy ? " disabled" : ""}>지우기</button>` : ""}</p></li>`; }).join("")}</ul>` : `<p class="cat-note">얼굴에 쓴 사진을 올리거나 AI로 만들면 표지와 착용 쪽에 들어갑니다.</p>`}
    <p class="acts"><button type="button" class="sub" data-cat="wear-add"${full || catAiBusy ? " disabled" : ""}>사진 여러 장 올리기</button><button type="button" class="sub" data-cat="wear-make"${can ? "" : " disabled"}>AI로 만들기</button></p>
    <label class="cat-f cat-shotn"><span>AI가 한 번에 만들 장수</span><select data-cat-shots${catAiBusy ? " disabled" : ""}>${[1, 2, 3, 4, 5, 6].map((k) => `<option${k === catShotN() ? " selected" : ""}>${k}</option>`).join("")}</select></label>
    <p class="cat-note">직접 넣은 사진 ${n}/${CF_WEAR_MAX}장. 체크를 빼면 지금 카탈로그에서만 빠집니다.</p></details>`;
}
function catWearModel(v) {
  const c = catNow(), now = catWearModels();
  c.wearModels = !v ? [] : now.includes(v) ? (now.length > 1 ? now.filter((m) => m !== v) : now) : [...now, v].slice(0, 3);
  save(); catPaint();
}
function catWearAdd() {
  if (!catDropEdit("착용 사진이")) return;
  pickAny("image/*", true, async (files) => {
    const left = CF_WEAR_MAX - catOwnWear().length;
    if (files.length > left) alert(`착용 사진은 ${CF_WEAR_MAX}장까지입니다. 앞의 ${left}장만 넣습니다.`);
    try { const got = await Promise.all([...files].slice(0, left).map(shrinkPhoto)); catNow().wear = [...catOwnWear(), ...got.map((src) => ({ src, ai: false }))]; save(); } catch { alert("사진을 열지 못했습니다. JPG나 PNG를 올려 주세요."); }
    catPaint();
  });
}
async function catWearMake() {
  if (catAiBusy || !catDropEdit("착용 사진이")) return;
  catAiBusy = true; catSteps = { image: ["run"] }; catPaint();
  try { catSteps = { image: ["ok", await catShootMany(catShotN())] }; } catch (e) { catSteps = { image: ["fail", e.message] }; }
  save(); catAiBusy = false; catPaint();
}
function catWearDrop(i) {
  const x = catWearAll()[i];
  if (!x?.own || !catDropEdit("착용 사진이")) return;
  if (!confirm("이 사진을 지울까요? 다른 그룹의 카탈로그에서도 빠집니다.")) return;
  catNow().wear = catOwnWear().filter((y) => eyeKey(y.src) !== x.id); delete catNow().wearShare[x.id];
  save(); catPaint();
}

/* 4. 웹 링크(#c=)에 담는 착용 사진. 정면 사진과 같은 공개 상자에 올리고 경로만 담습니다 (send_flow.js sharePhoto) */
const cfSending = new Set();
function catWearPaths() {
  const c = catNow(), out = [];
  for (const x of catWearPics().slice(0, CF_WEAR_MAX)) {
    const path = c.wearShare[x.id];
    if (path && SHARE_PATH.test(path)) { out.push([path, x.ai ? 1 : 0]); continue; }
    if (demo || typeof sb === "undefined" || !sb || !USER || cfSending.has(x.id)) continue;
    cfSending.add(x.id);
    sharePhoto({ photo: x.src }).then((got) => { if (got) { cfSending.delete(x.id); c.wearShare[x.id] = got; save(); if (document.activeElement?.id !== "sf-mail") render(); } }); // 못 올린 것은 다시 열 때까지 그대로 둡니다 (계속 다시 올리지 않게)
  }
  return out;
}

// 링크의 마지막 칸: 색, 제목 글꼴, 구성, 착용 사진 경로. 그룹의 이름과 특징은 담지 않습니다 (받는 안경원이 볼 수 있으므로)
function catWebTail() {
  const P = catLayout(), l = P.own || catNow().design ? catLook() : null;
  return [l ? [l.main, l.accent, l.paper] : 0, P.title === "serif" ? 1 : 0, P.own ? [P.cover, P.goods, P.order] : 0, catWearPaths()];
}
// 링크는 누구나 바꿀 수 있으므로 아는 값만 받습니다. 예전 링크에는 이 칸이 없습니다
function catWebRead(d) {
  const [colors, serif, lay, wear] = Array.isArray(d) ? d : [], L = Array.isArray(lay) ? catCleanLayout({ cover: lay[0], goods: lay[1], order: lay[2] }) : {};
  return {
    colors: Array.isArray(colors) && colors.length === 3 && colors.every((x) => /^#[0-9a-f]{6}$/i.test(x)) ? colors : null, serif: serif === 1,
    cover: "split", goods: "2", order: CF_ORDER, ...L, own: !!(L.cover && L.goods && L.order),
    wear: (Array.isArray(wear) && AUTH_CONFIG.url ? wear : []).filter((x) => Array.isArray(x) && typeof x[0] === "string" && SHARE_PATH.test(x[0])).slice(0, CF_WEAR_MAX).map(([path, ai]) => ({ src: `${AUTH_CONFIG.url}/storage/v1/object/public/product-photos/${path}`, ai: ai === 1 })),
  };
}
const catWebStyle = () => { const w = catNow().web; return w?.colors ? ` style="--cm:${w.colors[0]};--ca:${w.colors[1]};--cp:${w.colors[2]};--cf:${w.serif ? "'Nanum Myeongjo',serif" : "inherit"}"` : ""; };

function startFit() {
  const full = $("#full");
  full.addEventListener("click", (e) => {
    const what = e.target.closest("button[data-cat^='wear-']");
    if (!what || ED.cat) return;
    ({ "wear-add": catWearAdd, "wear-make": catWearMake, "wear-drop": () => catWearDrop(Number(what.dataset.v)), "wear-model": () => catWearModel(what.dataset.v) })[what.dataset.cat]?.();
  });
  full.addEventListener("change", (e) => {
    const t = e.target, c = catNow();
    if (t.matches("[data-cat-group]")) { catGroupUse(t.value); return catPaint("[data-cat-group]"); }
    if (t.matches("[data-cat-shots]")) { c.shots = Number(t.value); return save(); }
    if (!t.matches("[data-cat-wear]")) return;
    const x = catWearAll()[Number(t.dataset.catWear)];
    if (x && catDropEdit("착용 사진이")) { c.wearOff = t.checked ? c.wearOff.filter((id) => id !== x.id) : [...c.wearOff, x.id]; save(); }
    catPaint(`[data-cat-wear="${t.dataset.catWear}"]`);
  });
}
