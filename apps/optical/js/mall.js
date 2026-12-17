// EYEON 라인업 화면. 기획서: docs/plan/flow/20261211_optical_mall_screens_v1.html, 디자인 시안: docs/plan/flow/20261214_optical_mall_pages_v2.html
// 로그인과 내 페이지는 auth.js, 어느 화면을 보여 줄지는 auth.js의 gate()가 정합니다.
// 받은 제안과 샘플 문의는 Supabase 표(apps/server/sql/proposals_v1.sql)를 씁니다. 남이 적은 글은 모두 esc()를 거칩니다.
const brandOf = (id) => BRANDS.find((b) => b.id === id);
const itemsOf = (id) => ITEMS.filter((x) => x.brand === id);
const known = (v, unit = "") => (v === undefined || v === "" ? "문의" : `${v}${unit}`);
const dayOf = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("ko-KR", { month: "long", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };
const firstOf = (name) => esc([...String(name).replace(/^예시 공장 /, "")][0] || "");
// 긴 글은 문장마다 한 줄씩 보이게 나눕니다 (줄 바꿈을 브라우저에 맡기면 글자가 어색하게 끊깁니다)
const sentsHTML = (t) => String(t || "").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean).map((s) => `<span class="sent">${esc(s)}</span>`).join("");

/* 분류. docs/research/category/20261210_eyewear_category_v1.md 1절과 매칭 기준(용도, 생산지, 가격대).
   of(x)는 그 안경(브랜드)이 가진 값들. 화면에는 대분류 이름만 보이고, 펼치면 값이 나옵니다. */
const MAT_GROUP = VOCAB.materialGroup; // 분류 값은 vocab.js(브랜드 웹과 같은 사전)에서 가져옵니다
// 중량 구간 (g): 15g 이하, 15g~20g, 20g 이상. 무게 값이 없으면 빈 값
const weightBand = (w) => (w == null ? "" : w <= 15 ? "15g 이하" : w <= 20 ? "15g~20g" : "20g 이상");
const lensBand = (w) => (w <= 44 ? "44mm 이하" : w <= 48 ? "45~48mm" : w <= 52 ? "49~52mm" : "53mm 이상");
// DB 제품의 origin_status 코드를 화면 글자로 (ok/no/unsure 그대로 보이던 것을 고침)
// 브랜드 이야기: brands.public_profile (긴 글). 브랜드관에는 전부, 제품 상세에는 앞부분만 보여 줍니다.
const story = (pf, full) => {
  if (!pf || !(pf.story_long || pf.history || pf.factory || pf.process || pf.quality || pf.philosophy)) return "";
  const li = (a) => (Array.isArray(a) ? a : []).filter(Boolean);
  const hist = li(pf.history).map((h) => `<li><b>${esc(h.year || "")}</b><span>${esc(h.event || "")}</span></li>`).join("");
  const proc = li(pf.process).map((h, i) => `<li><b>${String(i + 1).padStart(2, "0")} ${esc(h.step || "")}</b><span>${esc(h.detail || "")}</span></li>`).join("");
  const f = pf.factory || {}, q = pf.quality || {};
  const fac = [["공장 소개", f.summary], ["위치", f.location], ["규모", f.size], ["인원", f.staff], ["생산 능력", f.monthly_capacity_note]].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("");
  const eq = li(f.equipment).map((e) => `<li>${esc(e)}</li>`).join("");
  const insp = li(q.inspection_steps).map((e) => `<li><b>${esc(e.stage || "")}</b><span>${esc(e.check || "")}</span></li>`).join("");
  const std = li(q.internal_standards).map((e) => `<li>${esc(e)}</li>`).join("");
  const faq = li(pf.faq).map((e) => `<details><summary>${esc(e.q || "")}</summary><p>${esc(e.a || "")}</p></details>`).join("");
  const para = (t) => (t ? `<p>${sentsHTML(t)}</p>` : "");
  const head = `${pf.quote ? `<blockquote class="bq">${esc(pf.quote)}</blockquote>` : ""}${para(pf.story_long)}`;
  if (!full) return `<div class="bstory">${head}</div>`;
  return `<div class="bstory">${head}
    ${pf.philosophy ? `<h3>만드는 생각</h3>${para(pf.philosophy)}` : ""}
    ${hist ? `<h3>걸어 온 길</h3><ol class="tl">${hist}</ol>` : ""}
    ${fac ? `<h3>공장</h3><dl class="spec">${fac}</dl>${eq ? `<ul class="bullets">${eq}</ul>` : ""}` : ""}
    ${proc ? `<h3>만드는 순서</h3><ol class="steps">${proc}</ol>` : ""}
    ${pf.materials_policy ? `<h3>소재를 고르는 기준</h3>${para(pf.materials_policy)}` : ""}
    ${insp || q.defect_policy ? `<h3>품질 검사와 불량 대응</h3>${insp ? `<ol class="steps">${insp}</ol>` : ""}${para(q.defect_policy)}${std ? `<ul class="bullets">${std}</ul>` : ""}` : ""}
    ${pf.design_team ? `<h3>디자인 팀</h3>${para(pf.design_team)}` : ""}
    ${pf.signature_lineup ? `<h3>대표 라인업</h3>${para(pf.signature_lineup)}` : ""}
    ${faq ? `<h3>자주 묻는 질문</h3>${faq}` : ""}</div>`;
};
const ORIGIN_TEXT = { ok: "국내 제조 확인", no: "해외 제조", unsure: "확인 중" };
const USES = VOCAB.use, ORIGINS = VOCAB.origin;
const CAT_ITEM = [
  { k: "use", name: "용도", vals: USES, of: (x) => [x.use] },
  { k: "mat", name: "소재", vals: VOCAB.material, of: (x) => [MAT_GROUP[x.material], x.material], note: "플라스틱, 금속, 콤비는 큰 분류이고 나머지는 세부 소재입니다." },
  { k: "frame", name: "테 모양", vals: ["라운드", "오벌", "스퀘어", "직사각", "캣아이", "다각", "보잉", "하금테", "기타"], of: (x) => [x.frame] },
  { k: "rim", name: "림 형태", vals: ["풀림", "반무테", "무테"], of: (x) => [x.rim] },
  { k: "lens", name: "렌즈 폭", vals: ["44mm 이하", "45~48mm", "49~52mm", "53mm 이상"], of: (x) => [x.size && lensBand(x.size[0])] },
  { k: "fit", name: "착용감", vals: ["20g 이하", "낮은 콧대 맞춤", "코받침 조절", "다리 조절", "스프링 힌지"], of: (x) => [x.weight <= 20 && "20g 이하", ...(x.fit || [])], note: "무게 말고는 업체가 확인한 것만 표시합니다." },
  { k: "color", name: "색상", vals: VOCAB.color, of: (x) => x.colorCats || [x.color] },
  { k: "origin", name: "생산지", vals: ORIGINS, of: (x) => [x.origin] },
  { k: "wbin", name: "중량", vals: ["15g 이하", "15g~20g", "20g 이상"], of: (x) => [weightBand(x.weight)] }, // 소재 분류 안에 들어감 (맨 뒤에 둬서 위 번호가 그대로)
];
// 브랜드 분류 3개: 가격대(제품 등급), 고객층(브랜드 주 손님 나이대), 생산지(제품의 원산지 확인 상태)
const GRADE_VALS = ["고가", "중가", "저가"];
const AGE_VALS = ["어린이·학생", "20~30대", "40~50대", "60대 이상"];
const MADE = ["국내 제조", "국내+해외", "해외 제조", "미확인"];
// 브랜드의 생산지 (제품 원산지 확인 상태 origin: ok 한국산 확인, no 아님, unsure 모름, 빈칸):
// 모두 한국산 확인 → 국내 제조 / 모두 아님 → 해외 제조 / 한국산과 아님이 섞임 → 국내+해외 / 그 밖(모르거나 빈칸이 끼임) → 미확인
const madeOf = (id) => {
  const s = itemsOf(id).map((x) => x.origin || "");
  if (!s.length) return "미확인";
  if (s.every((v) => v === "ok")) return "국내 제조";
  if (s.every((v) => v === "no")) return "해외 제조";
  if (s.includes("ok") && s.includes("no")) return "국내+해외";
  return "미확인";
};
const CAT_BRAND = [
  { k: "bprice", name: "가격대", vals: GRADE_VALS, of: (b) => [...new Set(itemsOf(b.id).map((x) => x.price).filter(Boolean))] },
  { k: "ages", name: "고객층", vals: AGE_VALS, of: (b) => b.ages || [] },
  { k: "borigin", name: "생산지", vals: MADE, of: (b) => [madeOf(b.id)] },
];
const matsOf = (id) => [...new Set(itemsOf(id).map((x) => x.material).filter(Boolean))];
const usesOf = (id) => [...new Set(itemsOf(id).map((x) => x.use).filter(Boolean))];
const kindsOf = (id) => [...new Set(itemsOf(id).map((x) => x.short || x.material).filter(Boolean))].join(", ");
// 주요 소재: 제품 수가 많은 소재 순으로 최대 2개
const mainKinds = (id) => { const c = {}; itemsOf(id).forEach((x) => { const m = x.short || x.material; if (m) c[m] = (c[m] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k).join(", "); };
const OLD_M = { titanium: "티타늄", acetate: "아세테이트", metal: "금속", soft: "플라스틱" }; // 예전 주소 #items?m=
// 주소에서 고른 값. 분류마다 하나씩

/* 안경 그림. 사진이 있으면 사진, 예시 안경은 사진이 없어 그림으로 보여 줍니다. */
const SHADES = ["#14181b", "#4e5d69", "#4a5a6b", "#7b3f35", "#5c6b4f"];
const LENS = { round: `<circle cx="62" cy="62" r="31"/>`, square: `<rect x="26" y="36" width="72" height="52" rx="9"/>`, oval: `<rect x="28" y="40" width="68" height="44" rx="22"/>`, boston: `<path d="M34 36q28-7 56 0q10 2 6 18q-6 36-34 36t-34-36q-4-16 6-18z"/>`, half: `<path d="M26 56q0-20 20-20h32q20 0 20 20"/><path class="thin" d="M26 56q0 34 36 34t36-34"/>` };
const art = (x, color = 0) => x.photo ? `<img class="art" src="${esc(x.photo)}" alt="" onerror="this.remove()">` : `<svg class="art" viewBox="0 0 240 124" style="--c:${SHADES[color % SHADES.length]}" aria-hidden="true">${LENS[x.shape] || LENS.oval}<g transform="translate(240 0) scale(-1 1)">${LENS[x.shape] || LENS.oval}</g><path d="M96 54q24-16 48 0M28 48L10 40M212 48l18-8"/></svg>`;

/* 받은 제안과 보낸 문의 */
const NO_DB = { state: "idle", proposals: [], asks: [] }; // state: idle, wait, ok, none(표 없음), fail
let MD = { ...NO_DB };
const STORE = () => `eyeon-mall-asks-${USER.id}`; // 예시 안경에 한 문의는 이 브라우저에만 남김
const FRESH = new Set(); // 방금 보낸 문의의 안경 번호. "문의를 보냈습니다"와 "이미 문의한 안경입니다"를 가름
const localAsks = () => { try { const v = JSON.parse(localStorage.getItem(STORE())); return Array.isArray(v) ? v.filter((x) => ITEMS.some((i) => i.id === x.itemId)).map((x) => ({ ...x, fresh: FRESH.has(x.itemId) })) : []; } catch { return []; } };
async function loadMall(force) {
  if (typeof loadChat === "function") loadChat(); // 대화(카드로 보낸 문의 포함)도 함께 읽어 두어야 보낸 문의·알림 배지가 맞음
  if (demo) { if (MD.state !== "ok") MD = { state: "ok", ...DEMO_DB() }; return; }
  if (!sb || !USER || !joined() || MD.state === "wait" || (MD.state !== "idle" && !force)) return;
  const id = USER.id, now = { ...MD, state: "wait" };
  MD = now;
  const [p, q, more] = await Promise.all([
    sb.from("proposals").select("id,maker_id,brand,item_key,item,message,link,sent_at,seen_at").eq("shop_id", id).order("sent_at", { ascending: false }).limit(200),
    sb.from("inquiries").select("proposal_id,item_key,item,color,message,created_at,seen_at,replied_at,proposals(brand)").eq("shop_id", id).order("created_at", { ascending: false }).limit(200),
    // 맞춤 메일·카탈로그 링크 칸(apps/server/sql/promo_v1.sql). 아직 만들지 않았으면 실패하므로 따로 읽고, 실패하면 없는 것으로 봅니다
    (async () => { try { return await sb.from("proposals").select("id,mail_html,catalog_link,pdf_link").eq("shop_id", id).not("mail_html", "is", null).limit(200); } catch { return { data: [] }; } })(),
  ]).catch((e) => [{ error: e }, {}, { data: [] }]);
  if (MD !== now) return; // 불러오는 사이에 로그아웃함
  const e = p.error || q.error;
  MD = e ? { ...NO_DB, state: ["PGRST205", "42P01"].includes(e.code) ? "none" : "fail", asks: localAsks() }
    : { state: "ok", proposals: p.data.map((x) => ({ ...x, ...((more?.data || []).find((m) => m.id === x.id) || {}), itemId: x.id })), asks: [...q.data.map((x) => { const itemId = x.proposal_id || x.item_key; return { ...x, itemId, fresh: FRESH.has(itemId), brand: x.proposals?.brand || brandOf(ITEMS.find((i) => i.id === x.item_key)?.brand)?.name || "브랜드" }; }), ...localAsks()] };
  paintMall();
}
const clearMall = () => { MD = { ...NO_DB }; };
// 카드로 보낸 문의는 대화방(chat_messages)에 있으므로 거기서 읽어 '보낸 문의'에 합침. 같은 안경은 가장 최근 카드 하나만. 예시 화면(demo)은 합치지 않음
function cardAsks() {
  if (demo || typeof CT === "undefined" || CT.state !== "ok") return [];
  const out = new Map();
  for (const c of CT.convs) {
    const ms = CT.msgs[c.conversation_id] || [];
    for (const m of ms) {
      const p = m.payload || {};
      if (m.kind !== "inquiry_card" || m.sender_role !== "shop" || !p.product_id) continue;
      const key = `${c.other_id} ${p.product_id}`, old = out.get(key);
      if (old && old.created_at > m.created_at) continue;
      const replied = ms.some((r) => r.sender_role === "maker" && r.kind !== "promo" && r.created_at > m.created_at);
      out.set(key, { itemId: String(p.product_id), item: p.item || p.product_id, color: p.color || "", message: m.body || "", created_at: m.created_at, seen_at: m.read_at, replied_at: replied ? m.created_at : null, brand: c.other_name || "브랜드", maker_id: c.other_id, room: c.conversation_id, card: true, fresh: FRESH.has(String(p.product_id)) });
    }
  }
  return [...out.values()];
}
const allAsks = () => [...MD.asks, ...cardAsks().filter((a) => !MD.asks.some((x) => x.itemId === a.itemId))].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
const askOf = (itemId) => {
  const all = allAsks(), hit = all.find((x) => x.itemId === itemId);
  if (hit) return hit;
  const p = MD.proposals.find((i) => i.id === itemId && i.maker_id); // 받은 제안: 카드의 제품 번호는 제안 번호가 아니라 item_key
  return p ? all.find((x) => x.card && x.itemId === String(p.item_key) && x.maker_id === p.maker_id) : undefined;
};
// 이미 보낸 문의가 가는 곳: 카드(대화)는 대화 탭, 옛 문의·예시는 보낸 문의 탭
const askTab = (a) => (a?.card ? "talk" : "sent");
const askedBtn = (a) => link(`inbox?tab=${askTab(a)}`, a?.card ? "문의 보냄 · 대화 보기" : "문의 보냄 · 보낸 문의 보기", "sub");
// 브랜드가 그룹에 맞춰 보낸 제안: 카탈로그 한 권 + 맞춤 메일 + PDF 링크. 메일 글은 스크립트·주소 이동이 막힌 칸막이(sandbox) 안에서만 보여 줍니다
const httpsOnly = (u) => (typeof u === "string" && /^https:\/\//.test(u) ? u : "");
function customMail(p) {
  if (!p.mail_html) return "";
  const a = (u, t) => (httpsOnly(u) ? `<a class="sub" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : "");
  return `<section class="pm" aria-label="브랜드가 보낸 맞춤 메일"><iframe sandbox="" referrerpolicy="no-referrer" title="브랜드가 보낸 맞춤 메일" srcdoc="${esc(p.mail_html)}"></iframe><p class="acts">${a(p.catalog_link, "카탈로그 한 권 보기")}${a(p.pdf_link, "PDF로 저장")}</p></section>`;
}
const newCount = () => MD.proposals.filter((x) => !x.seen_at).length;
// 예시 안경이거나, 브랜드가 실제로 보낸 제안의 안경(주소의 번호가 제안 번호)
function findItem(id) {
  const x = ITEMS.find((i) => i.id === id);
  if (x) return { ...x, brandName: brandOf(x.brand).name, live: !!x.makerId }; // makerId가 있으면 products 표에서 온 제품(실제로 전달됨)
  const p = MD.proposals.find((i) => i.id === id && i.maker_id);
  return p ? { id, real: p, live: true, name: p.item, brandName: p.brand } : null;
}
// 브랜드가 제안을 보낼 수 있게 매장 정보를 올립니다. 연락처는 올리지 않습니다. 실패하면 이유를 돌려줍니다.
async function saveShop() {
  const { biz = {}, shop = {} } = meta();
  try {
    const row = { name: biz.shopName.slice(0, 60), area: (biz.area || "").slice(0, 60), ages: shop.ages || [], price: shop.price || "", styles: shop.style || [] };
    const put = (x) => sb.from("shops").upsert(x, { onConflict: "id" });
    const { error } = await put({ ...row, intro: (shop.intro || "").slice(0, 200), want: shop.want || {}, stock: shop.stock || {} });
    // 소개 글·들이는 안경·필요한 안경 칸(apps/server/sql/shops_match_v1.sql)이 아직 없으면 빼고 저장합니다
    return ["PGRST204", "42703"].includes(error?.code) ? (await put(row)).error : error;
  } catch (e) { return e; }
}

/* 화면 조각 */
const specLine = (x) => [x.short || x.material, x.weight && `${x.weight}g`].filter(Boolean).join(" ");
// why: 안경 번호마다 추천 (있으면 카드 아래에 이유와 근거)
const cards = (list, why = {}, cls = "") => `<ul class="goods ${cls}">${list.map((x) => `<li><a href="#item/${x.id}">${art(x)}${why[x.id] ? `<em class="fit">${esc(why[x.id].want || "매장에 맞음")}</em>` : ""}<b>${esc(x.name)}</b><span>${esc(brandOf(x.brand)?.name || "")}</span></a>${why[x.id] ? `<div class="why-c">${reasonHTML(why[x.id])}</div>` : ""}</li>`).join("")}</ul>`;
// 브랜드 로고가 있으면 글자 원 대신 로고를 씁니다 (products_db.js가 BRANDS.logo를 채웁니다)
const badge = (name, cls = "") => {
  const logo = (typeof BRANDS !== "undefined" && BRANDS.find((b) => b.name === name)?.logo) || "";
  return logo ? `<span class="mark logo ${cls}" aria-hidden="true"><img src="${esc(logo)}" alt=""></span>` : `<span class="mark ${cls}" aria-hidden="true">${firstOf(name)}</span>`;
};
const sec = (title, more, body, id = "") => `<section class="sec-m"${id ? ` id="${id}" tabindex="-1"` : ""}><div class="sec-h"><h2>${title}</h2>${more}</div>${body}</section>`;
const link = (href, text, cls = "more") => `<a class="${cls}" href="#${href}">${text}</a>`;
const empty = (title, text, buttons = "") => `<div class="empty"><h2>${title}</h2>${text ? `<p>${text}</p>` : ""}${buttons ? `<p class="go">${buttons}</p>` : ""}</div>`;
const pill = (t, cls = "") => `<span class="tag ${cls}">${esc(t)}</span>`;
// 배너형 제목
const ban = (title, line, right = "") => `<section class="ban"><div><h1>${title}</h1>${line ? `<p>${line}</p>` : ""}</div>${right}</section>`;
// 왼쪽 카테고리. 대분류만 보이고 ▾로 펼침. 브랜드관과 상세에서는 접혀 있음
// 데스크톱에서 왼쪽 카테고리를 항상 보여 주는 목록 화면 (프로토타입의 brand·item·reco). 나머지 화면은 ☰ 버튼으로 서랍을 엽니다.
const TREE_COL = ["home", "picks", "brands", "items", "brand", "item"]; // 데스크톱에서 왼쪽에 카테고리를 고정해 두는 화면 (홈 카드로 들어가는 화면). 나머지 화면은 ☰ 서랍으로 연다.
const small = () => matchMedia("(max-width: 820px)").matches;
// 왼쪽 카테고리와 목록 (재구성안, 프로토타입 v2 2026-12-14). 주소 예: #items?cat=mat&mat=금속&sort=weight&page=2
// 같은 키를 여러 번 쓰면 여러 값을 함께 고릅니다 (같은 키 안은 "또는", 다른 키는 "그리고").
const LIST = {
  items: {
    cats: [
      { id: "mat", label: "소재", groups: [{ h: "금속", k: "mat", vals: ["티타늄", "베타 티타늄", "스테인리스"] }, { h: "플라스틱", k: "mat", vals: ["아세테이트", "TR90", "울템"] }, { h: "중량", k: "wbin", vals: CAT_ITEM[8].vals }] },
      { id: "design", label: "디자인", groups: [{ h: "테 모양", k: "frame", vals: CAT_ITEM[2].vals }, { h: "테 색상", k: "color", vals: CAT_ITEM[6].vals }, { h: "림 형태", k: "rim", vals: CAT_ITEM[3].vals }, { h: "렌즈 폭", k: "lens", vals: CAT_ITEM[4].vals }] },
      { id: "use", label: "용도", groups: [{ h: null, k: "use", vals: CAT_ITEM[0].vals }] },
    ],
    sorts: [["default", "추천순"], ["name", "글자순"], ["grade", "가격 등급 순"], ["inquiry", "문의 많은 순"], ["count", "제품 많은 순"], ["newest", "최근 등록 순"]],
    ofs: CAT_ITEM,
  },
  brands: {
    cats: [
      { id: "bprice", label: "가격대", groups: [{ h: null, k: "bprice", vals: CAT_BRAND[0].vals }] },
      { id: "ages", label: "고객층", groups: [{ h: null, k: "ages", vals: CAT_BRAND[1].vals }] },
      { id: "borigin", label: "생산지", groups: [{ h: null, k: "borigin", vals: CAT_BRAND[2].vals }] },
    ],
    sorts: [["default", "추천순"], ["name", "글자순"], ["inquiry", "문의 많은 순"], ["count", "제품 많은 순"], ["newest", "최근 등록 순"]],
    ofs: CAT_BRAND,
  },
};
const ofOf = (view, k) => LIST[view].ofs.find((c) => c.k === k).of;
const allOf = (view) => (view === "brands" ? BRANDS.filter((b) => itemsOf(b.id).length) : ITEMS);
const countOf = (view, k, v) => allOf(view).filter((o) => ofOf(view, k)(o).includes(v)).length;
// 브랜드 정렬 값: 브랜드에는 가격·등록일·문의 수가 따로 없으므로 제품 값으로 정함 (제품 목록과 같은 네 가지 기준)
const brandInq = (b) => itemsOf(b.id).reduce((s, x) => s + (x.inq || 0), 0);
const brandNewest = (b) => String(b.joined || ""); // 최근 등록 순 = 브랜드 웹 가입 날짜
const NUM = (v) => (v === undefined || v === null ? 1e9 : v);
const GRADE_RANK = { "고가": 0, "중가": 1, "저가": 2 };
const GRADE_LOW = { "저가": 0, "중가": 1, "고가": 2 };
const GRADE_MID = { "중가": 0, "고가": 1, "저가": 2 };
// 가격 등급 순은 맨 위에 둘 등급(dir)을 고름: 고가(기본), 중가, 저가
const GRADE_SUB = [["high", "고가"], ["mid", "중가"], ["low", "저가"]];
const sortKeyOf = (st) => (st.sort === "grade" && st.dir !== "high" ? `grade_${st.dir}` : st.sort);
function sortBy(view, key, list) {
  const cmp = {
    items: {
      name: (a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ko"), // 글자순
      grade: (a, b) => (GRADE_RANK[a.price] ?? 9) - (GRADE_RANK[b.price] ?? 9), // 고가 → 중가 → 저가
      grade_mid: (a, b) => (GRADE_MID[a.price] ?? 9) - (GRADE_MID[b.price] ?? 9), // 중가 → 고가 → 저가
      grade_low: (a, b) => (GRADE_LOW[a.price] ?? 9) - (GRADE_LOW[b.price] ?? 9), // 저가 → 중가 → 고가
      inquiry: (a, b) => (b.inq || 0) - (a.inq || 0), // 문의 많은 순
      count: (a, b) => itemsOf(b.brand).length - itemsOf(a.brand).length, // 제품 많은 순 (그 제품을 만든 브랜드의 제품 수)
      newest: (a, b) => String(b.created || "").localeCompare(String(a.created || "")), // 최근 등록 순
    },
    brands: {
      name: (a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ko"), // 글자순
      inquiry: (a, b) => brandInq(b) - brandInq(a), // 문의 많은 순
      newest: (a, b) => brandNewest(b).localeCompare(brandNewest(a)), // 최근 등록 순 (가장 최근 제품 등록일)
      count: (a, b) => itemsOf(b.id).length - itemsOf(a.id).length, // 제품 많은 순
    },
  }[view][key];
  return cmp ? [...list].sort(cmp) : list;
}
// 브랜드 가나다 찾기: 이름의 첫 글자 초성. 한글이 아니면 "기타"
const INI_ORDER = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const CHO_BASE = { "ㄲ": "ㄱ", "ㄸ": "ㄷ", "ㅃ": "ㅂ", "ㅆ": "ㅅ", "ㅉ": "ㅈ" };
const ALPHA = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const INI_ALL = [...INI_ORDER, ...ALPHA, "기타"];
const iniOf = (name) => {
  const s = String(name || "").trim(), code = s.charCodeAt(0);
  if (code >= 0xAC00 && code <= 0xD7A3) { const c = CHO[Math.floor((code - 0xAC00) / 588)]; return CHO_BASE[c] || c; }
  if (/^[A-Za-z]/.test(s)) return s[0].toUpperCase();
  return "기타";
};
function listState(view, q) {
  const L = LIST[view], allowed = {};
  for (const c of L.cats) for (const g of c.groups) allowed[g.k] = [...(allowed[g.k] || []), ...g.vals];
  const sel = {};
  for (const k of Object.keys(allowed)) { const vs = [...new Set(q.getAll(k))].filter((v) => allowed[k].includes(v)); if (vs.length) sel[k] = vs; }
  if (view === "items" && !sel.mat && OLD_M[q.get("m")]) sel.mat = [OLD_M[q.get("m")]];
  const sort = L.sorts.some(([k]) => k === q.get("sort")) ? q.get("sort") : "default";
  const dir = GRADE_SUB.some(([d]) => d === q.get("dir")) ? q.get("dir") : "high";
  const page = Math.max(1, parseInt(q.get("page"), 10) || 1);
  const topBrands = view === "brands" && !L.cats.some((c) => c.id === q.get("cat")); // 브랜드 큰 카테고리일 때만 가나다 칸과 이름 검색
  const ini = sort === "name" && INI_ALL.includes(q.get("ini")) ? q.get("ini") : ""; // 글자순을 고른 화면에서만 가나다·알파벳 칸
  const bq = topBrands ? String(q.get("bq") || "").trim().slice(0, 40) : ""; // 브랜드 이름 검색
  return { cat: L.cats.some((c) => c.id === q.get("cat")) ? q.get("cat") : "", sel, sort, dir, page, ini, bq };
}
function listHref(view, st) {
  const p = [];
  if (st.cat) p.push(["cat", st.cat]);
  if (st.ini) p.push(["ini", st.ini]);
  if (st.bq) p.push(["bq", st.bq]);
  for (const k in st.sel) for (const v of st.sel[k]) p.push([k, v]);
  if (st.sort !== "default") p.push(["sort", st.sort]);
  if (st.sort === "grade" && st.dir !== "high") p.push(["dir", st.dir]);
  if (st.page > 1) p.push(["page", String(st.page)]);
  const s = new URLSearchParams(p).toString();
  return `#${view}${s ? `?${s}` : ""}`;
}
const toggled = (st, k, v) => { const sel = { ...st.sel }, cur = sel[k] || [], nx = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]; if (nx.length) sel[k] = nx; else delete sel[k]; return { ...st, sel, page: 1 }; };
let DRAWER_OPEN = false; // 카테고리 창이 열려 있는지. 같은 화면이 다시 그려져도 유지됨
let COL_SHUT = false; // 왼쪽에 고정된 카테고리를 ☰로 접었는지. 화면을 옮기면 다시 펼침
let SORT_OPEN = false; // 정렬 메뉴가 열렸는지 (바깥을 누르면 닫음)
function sortControl(view, st) {
  const L = LIST[view], base = L.sorts.find(([k]) => k === st.sort)[1];
  const rows = L.sorts.map(([k, l]) => `<a class="sopt${k === st.sort ? " on" : ""}" href="${esc(listHref(view, { ...st, sort: k, dir: "high", page: 1 }))}">${l}</a>`).join("");
  const menu = SORT_OPEN ? `<div class="sortmenu">${rows}</div>` : "";
  // 가격 등급 순을 고르면 고가·중가·저가 버튼을 정렬 버튼 옆에 따로 보여 줌
  const grade = st.sort === "grade" ? `<div class="fgroup grade-sub" aria-label="가격 등급 고르기">${GRADE_SUB.map(([d, t]) => `<a class="fchip${st.dir === d ? " on" : ""}" href="${esc(listHref(view, { ...st, dir: d, page: 1 }))}"${st.dir === d ? ' aria-current="true"' : ""}>${t}</a>`).join("")}</div>` : "";
  return `<div class="sortwrap"><button type="button" class="sortbtn" data-sortopen aria-expanded="${SORT_OPEN}">${base} ▾</button>${menu}</div>${grade}`;
}
const TREE_SUB = (base, cat, view, L) => L.cats.map((c) => `<a class="tlink tsub" href="#${view}?cat=${c.id}"${base === view && cat === c.id ? ' aria-current="page"' : ""}>${c.label}</a>`).join("");
function tree(base, cat, count) {
  const grp = (view, name) => `<a class="grp-link" href="#${view}"${base === view && !cat ? ' aria-current="page"' : ""}>${name}</a>`;
  return `<nav class="tree" aria-label="카테고리"><div class="tree-h"><span>카테고리</span><button type="button" class="x-btn" data-side aria-label="카테고리 닫기"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>`
    + ""
    + `${grp("picks", "AI 추천")}<hr>${grp("brands", "브랜드")}${TREE_SUB(base, cat, "brands", LIST.brands)}<hr>${grp("items", "제품")}${TREE_SUB(base, cat, "items", LIST.items)}`
    + (count === undefined ? "" : `<div class="sheet-f"><button type="button" class="hbtn primary" data-side>결과 ${count}개 보기</button></div>`) + `</nav>`;
}
const shownSide = (q = ".with-side") => [...document.querySelectorAll(q)].find((x) => x.offsetParent !== null); // 지금 보이는 화면의 카테고리 창 (숨은 화면의 것은 건너뜀)
function setSide(w, shut) { if (w.classList.contains("col")) COL_SHUT = shut; else DRAWER_OPEN = !shut; w.classList.toggle("closed", shut); $("#category-toggle")?.setAttribute("aria-expanded", String(!shut)); w.querySelectorAll("[data-side]").forEach((x) => x.setAttribute("aria-expanded", String(!shut))); }
const side = (base, cat, body, count) => { const mob = small(), col = !mob && TREE_COL.includes(base); const rail = mob ? `<div class="side-rail"><button type="button" class="side-btn" data-side aria-expanded="false">카테고리 열기</button></div>` : ""; return `<div class="with-side${col ? (COL_SHUT ? " col closed" : " col") : DRAWER_OPEN ? " drawer-page" : " closed drawer-page"}">${rail}${tree(base, cat, count)}<div class="side-main">${body}</div></div>`; };
function listPage(view, q) {
  const L = LIST[view], st = listState(view, q), word = view === "items" ? (q.get("q") || "").trim().slice(0, 40) : "", low = word.toLowerCase();
  const hit = (...t) => t.some((x) => String(x || "").toLowerCase().includes(low));
  const cat = L.cats.find((c) => c.id === st.cat), hasSel = Object.keys(st.sel).length > 0, fit = picks().map((x) => x.b.id);
  const pool = (word ? ITEMS.filter((x) => hit(x.name, x.material, x.short, x.frame, x.use, brandOf(x.brand)?.name)) : allOf(view)).filter((o) => !st.ini || iniOf(o.name) === st.ini).filter((o) => !st.bq || String(o.name).toLowerCase().includes(st.bq.toLowerCase()));
  // 브랜드 가나다·알파벳 칸: 브랜드가 없는 글자도 모두 보여 줌
  const iniChip = (k, t) => `<a class="fchip${st.ini === k ? " on" : ""}" href="${esc(listHref(view, { ...st, ini: k, page: 1 }))}"${st.ini === k ? ' aria-current="true"' : ""}>${t}</a>`;
  const iniBar = st.sort === "name" ?`<nav class="ini-bar" aria-label="가나다 찾기"><div class="ini-row">${iniChip("", "전체")}${INI_ORDER.map((k) => iniChip(k, k)).join("")}</div><div class="ini-row alpha">${iniChip("기타", "기타")}${ALPHA.map((k) => iniChip(k, k)).join("")}</div></nav>` : "";
  const list = sortBy(view, sortKeyOf(st), pool.filter((o) => Object.entries(st.sel).every(([k, vs]) => vs.some((v) => ofOf(view, k)(o).includes(v)))));
  const brandHits = word ? BRANDS.filter((b) => hit(b.name)) : [];
  const home = view === "items" ? "제품" : "브랜드";
  const title = word ? `'${esc(word)}' 검색 결과` : cat ? cat.label : home;
  const count = word ? `안경 ${list.length}개` : hasSel ? `전체 ${allOf(view).length}개 중 ${list.length}개` : "";
  const crumb = cat && !word ? `<p class="crumb">${home} › ${cat.label}</p>` : "";
  const fchips = cat && !word ? cat.groups.map((g) => {
    const chips = g.vals.map((v) => {
      const n = countOf(view, g.k, v), on = (st.sel[g.k] || []).includes(v);
      return n || on || view === "brands" ? `<a class="fchip${on ? " on" : ""}" href="${esc(listHref(view, toggled(st, g.k, v)))}">${v} <i>${n}</i></a>` : "";
    }).join("");
    return chips ? `<div class="fgroup">${g.h ? `<span class="fh">${g.h}</span>` : ""}${chips}</div>` : "";
  }).join("") : "";
  const panel = fchips ? `<div class="fpanel">${hasSel ? `<div class="fhead"><a class="chip-clear" href="${esc(listHref(view, { ...st, sel: {}, page: 1 }))}">초기화</a></div>` : ""}${fchips}</div>` : "";
  // 정렬: 항목 이름(제목) 아래 왼쪽에 둠. 소분류 칩이 있는 화면은 칩 아래에 둠
  const underChips = cat && !word;
  const head = `${crumb}<div class="thead"><div class="tl"><h2>${title}</h2>${count ? `<p class="count">${count}</p>` : ""}</div></div>`;
  const sortRow = `<div class="sort-under">${sortControl(view, st)}</div>`;
  let body;
  // 대분류(가격대·고객층·생산지·소재·디자인·용도 등)도 브랜드·제품 목록과 같이 12개씩 나눠 보여 줌 (이전·다음으로 넘김)
  {
    const per = 12, pages = Math.max(1, Math.ceil(list.length / per)), page = Math.min(st.page, pages), mobile = small();
    const shown = mobile ? list.slice(0, page * per) : list.slice((page - 1) * per, page * per);
    const rows = !list.length ? (brandHits.length ? "" : empty("찾는 안경이 없습니다", "", link(listHref(view, { ...st, sel: {}, cat: "", page: 1 }), "조건 지우기", "main")))
      : view === "items" ? cards(shown) : `<ul class="btiles">${shown.map(brandTile).join("")}</ul>`;
    body = (brandHits.length ? `<ul class="tiles">${brandHits.map((b) => tile(b, "브랜드관 보기")).join("")}</ul>` : "") + rows
      + (pages > 1 && !mobile ? `<nav class="pager">${page > 1 ? `<a class="pg pg-step" href="${esc(listHref(view, { ...st, page: page - 1 }))}" aria-label="이전 페이지">‹ 이전</a>` : ""}${page < pages ? `<a class="pg pg-step" href="${esc(listHref(view, { ...st, page: page + 1 }))}" aria-label="다음 페이지">다음 ›</a>` : ""}</nav>` : "")
      + (page < pages && mobile ? `<a class="more-btn" href="${esc(listHref(view, { ...st, page: page + 1 }))}">더 보기 (${list.length - shown.length}개)</a>` : "");
  }
  return side(view, st.cat, `${head}${underChips ? "" : sortRow}${panel}${underChips ? sortRow : ""}${iniBar}${body}`, list.length);
}

/* 홈 배너 (프로토타입 v2): 3장이 5초마다 넘어가고, 화살표·점으로 넘기거나 끌어서 넘김. 가리키고 있거나 끌 때는 멈춤 */
// 홈 카드: 원래 배너의 색(#5a3d3d·#3a4a44·#2b2a27 계열)을 그라데이션 없이 연하게 한 단색. shape는 안경 선그림(art)의 모양
const SLIDES = [
  { t: "내 매장에 맞는 안경", d: "매장 정보를 적으면 맞춤 추천을 받을 수 있어요.", go: "picks", cta: "AI 추천 보기", bg: "#14181b", fg: "#ffffff", img: "assets/illustrations/picks.png" },
  { t: "새로 들어온 안경", d: "다양한 브랜드의 신제품을 확인하세요.", go: "items", cta: "제품 보기", bg: "#51626f", fg: "#ffffff", img: "assets/illustrations/items.png" },
  { t: "매장에 들일 안경", d: "브랜드를 둘러보고 샘플을 문의하세요.", go: "brands", cta: "브랜드 보기", bg: "#e8f1f7", fg: "#14181b", img: "assets/illustrations/brands.png" },
];
const NS = SLIDES.length;
const SL = { pos: 1, hover: false, drag: null, moved: false }; // pos: 트랙 위치 (1~3이 실제 배너, 0과 4는 복제)
const trackX = (pos, dx = 0) => `translateX(calc(${-pos * 100}% - ${pos * 16}px${dx ? ` + ${dx}px` : ""}))`;
const dotIdx = (pos) => ((pos - 1) % NS + NS) % NS;
function bannerHTML() {
  const pos = SL.pos === 0 ? NS : SL.pos === NS + 1 ? 1 : SL.pos;
  SL.pos = pos;
  const list = [SLIDES[NS - 1], ...SLIDES, SLIDES[0]];
  const slides = list.map((sl) => `<div class="bslide" style="background:${sl.bg}"><div class="bcopy"><h1>${sl.t}</h1><p>${sl.d}</p><a class="bcta" href="#${sl.go}">${sl.cta} →</a></div></div>`).join("");
  const dots = SLIDES.map((_, k) => `<button type="button" class="dot${k === dotIdx(pos) ? " on" : ""}" data-slide="${k}" aria-label="${k + 1}번 배너">${k + 1}</button>`).join("");
  return `<section class="banner"><div class="btrack" style="transform:${trackX(pos)}">${slides}</div><button type="button" class="barrow prev" data-slide="prev" aria-label="이전">‹</button><button type="button" class="barrow next" data-slide="next" aria-label="다음">›</button><div class="dots">${dots}</div></section>`;
}
const setDots = (bn, i) => bn.querySelectorAll(".dot").forEach((d, k) => d.classList.toggle("on", k === i));
function slideTo(bn, target) {
  const tr = bn.querySelector(".btrack");
  if (!tr) return;
  SL.pos = target;
  tr.style.transition = "transform .45s ease";
  tr.style.transform = trackX(target);
  setDots(bn, dotIdx(target));
  if (target === 0 || target === NS + 1) setTimeout(() => { // 복제 칸에 닿으면 말없이 실제 첫(끝) 칸으로
    const np = target === 0 ? NS : 1;
    SL.pos = np;
    tr.style.transition = "none";
    tr.style.transform = trackX(np);
    void tr.offsetWidth;
    tr.style.transition = "transform .45s ease";
    setDots(bn, dotIdx(np));
  }, 470);
}
function step(bn, act) {
  if (act === "next") return slideTo(bn, SL.pos + 1);
  if (act === "prev") return slideTo(bn, SL.pos - 1);
  slideTo(bn, +act + 1);
}

const tile = (b, smallText) => `<li><a href="#brand/${b.id}">${badge(b.name)}<span><b>${esc(b.name)}</b><small>${smallText}</small></span></a></li>`;
function proposalRow(p, on, t) {
  const asked = askOf(p.itemId), st = asked ? "문의함" : p.seen_at ? "본 제안" : "새 제안";
  return `<li><a class="row${p.id === on ? " sel" : ""}${st === "새 제안" ? " new" : ""}" href="#proposals?${new URLSearchParams({ ...(t ? { t } : {}), p: p.id })}"${p.id === on ? ' aria-current="true"' : ""}>${badge(p.brand)}<span><b>${esc(p.brand)}</b> ${pill(st, st === "새 제안" ? "fresh" : st === "문의함" ? "ok" : st === "본 제안" ? "seen" : "")}<span class="peek one">${esc(p.item)}, ${esc(p.message.split("\n")[0])}</span></span><small>${dayOf(p.sent_at)}</small></a></li>`;
}
// 아직 보여 줄 수 없을 때의 안내. 다 불러왔으면 빈 글
function waiting() {
  if (MD.state === "ok") return "";
  if (MD.state === "none") return empty("제안과 문의를 준비하고 있습니다", "준비가 끝나면 여기에 나옵니다.", link("home", "브랜드 둘러보기", "main"));
  if (MD.state === "fail") return empty("불러오지 못했습니다", "인터넷 연결을 확인해 주세요.", `<button type="button" class="main" data-mall="retry">다시 시도</button>`);
  return `<p class="wait" role="status">불러오는 중입니다.</p>`;
}
// 주소의 안경을 찾지 못함. 받은 제안을 아직 불러오는 중일 수 있음
const gone = () => (USER && joined() && ["idle", "wait", "fail"].includes(MD.state) ? waiting() : empty("더는 볼 수 없는 안경입니다", "", link("brands", "브랜드관 보기", "main")));

/* 4. 추천. AI 서버가 고른 것(recommend.js)이 오면 그것을, 아니면 매장 정보와 제품 값으로 정한 규칙을 씁니다.
   추천마다 이유(why), 근거(ev: 어느 안경의 어떤 값), 매장 기준(want)을 함께 둡니다. 개수는 정하지 않고 맞는 만큼. */
const infoDone = () => { const s = meta().shop || {}; return !!(s.ages?.length && s.price && s.style?.length); };
const styleName = (k) => STYLES.find(([v]) => v === k)?.[1] || "";
// 규칙: 매장 기준마다 맞는 안경 값. best: 여러 안경 가운데 가장 맞는 것. 확인된 값(소재, 무게, 색 수, 최소 주문)만 봅니다.
const RULE = {
  material: { ok: (x) => /티타늄/.test(x.material || ""), best: (a, b) => a.weight - b.weight, ev: (x) => `소재 ${x.material}`, clause: (x) => `${x.material} 소재` },
  fit: { ok: (x) => x.weight <= 20, best: (a, b) => a.weight - b.weight, ev: (x) => `무게 ${x.weight}g`, clause: (x) => `무게 ${x.weight}g` },
  design: { ok: (x) => x.colors >= 3, best: (a, b) => b.colors - a.colors, ev: (x) => `색 ${x.colors}가지`, clause: (x) => `${x.frame ? `${x.frame} 테, ` : ""}색 ${x.colors}가지` },
  few: { ok: (x) => x.moq <= 30, best: (a, b) => a.moq - b.moq, ev: (x) => `최소 주문 ${x.moq}장`, clause: (x) => `최소 주문 ${x.moq}장` },
};
// 조사 고르기: 받침이 있으면 a, 없으면 b
const josa = (w, a = "은", b = "는") => { const c = String(w ?? "").trim().slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : b; };
// 매장의 손님 나이대를 이유 문장 앞에 쓸 말로 바꿈 (항목을 그대로 나열하지 않음)
// 매장 소개 글에서 키워드를 찾아 짧은 말로 바꿈 (글을 그대로 옮기지 않음). 맞는 키워드가 없으면 빈 말
const LEAD_CUES = [[/가볍|가벼/, "가벼운 안경을 찾는 매장이라"], [/튼튼|잘 부러|안 부러|오래/, "오래 쓸 안경을 찾는 매장이라"], [/디자인|색|패션/, "디자인을 중시하는 매장이라"], [/학생|어린이/, "학생이 많이 찾는 매장이라"]];
// 이유 첫 문장 앞에 붙이는 말: 손님 나이대(선택값)와 매장 소개 키워드
const leadOf = () => {
  const { shop = {} } = meta(), ages = labels(AGES, shop.ages), cue = (LEAD_CUES.find(([re]) => re.test(String(shop.intro || ""))) || [])[1];
  const parts = [ages.length ? `${ages.join("·")} 손님이 많은 곳이고` : "", cue || ""].filter(Boolean);
  return parts.length ? `${parts.join(", ")}, ` : "";
};
// 안경 목록에서 매장 기준에 맞는 것. 맞는 기준이 없으면 null. brand가 있으면 브랜드 글, 없으면 안경 한 개의 글
function ruleWhy(list, brand = null) {
  const hits = meta().shop.style.map((k) => RULE[k] && [k, list.filter(RULE[k].ok).sort(RULE[k].best)[0]]).filter((h) => h && h[1]);
  if (!hits.length) return null;
  const lead = leadOf();
  const why = brand
    ? (() => { // 브랜드: 매장 쪽 이유와 맞는 안경 수만 씀 (제품 설명은 넣지 않음)
        const ok = [...new Set(hits.flatMap(([k]) => list.filter(RULE[k].ok)))];
        return `${lead}${brand.name}에는 맞는 안경이 ${ok.length}개 있습니다.`;
      })()
    : `${lead}${list[0].name}${josa(list[0].name)} ${hits.map(([k]) => styleName(k)).join("·")} 기준에 맞춰 고른 안경입니다.`; // 제품 사양 숫자는 쓰지 않음
  return { why, ev: hits.map(([k, x]) => ({ name: x.name, text: RULE[k].ev(x) })), want: styleName(hits[0][0]), n: hits.length };
}
const aiOn = () => REC.state === "ok" && REC.key === recKey();
const fromAI = (p) => ({ why: p.reason, ev: p.evidence || [], want: p.want || "", ai: true });
// 제품 추천 이유는 AI가 쓴 것만 보여 줌. 찾는 안경 추천 줄(CP)이나 AI 제품 목록(REC)에 든 제품만 해당
const aiItemWhy = (id) => {
  const row = CP.state === "ok" ? CP.rows.find((r) => String(r.product_id) === String(id) && r.reason) : null;
  if (row) return { why: row.reason, ev: row.evidence || [], want: "", ai: true };
  const p = aiOn() ? REC.items.find((i) => i.id === id) : null;
  return p ? fromAI(p) : null;
};
function picks() {
  if (!USER || !joined() || !infoDone()) return [];
  // 브랜드 목록이 DB에서 다시 불려온 뒤에는 AI 추천에 든 옛 브랜드가 없을 수 있어, 없는 브랜드는 건너뜀
  if (aiOn()) return REC.picks.map((p) => ({ b: brandOf(p.id), unknown: p.unknown, ...fromAI(p) })).filter((p) => p.b);
  return BRANDS.map((b) => ({ b, ...ruleWhy(itemsOf(b.id), b) })).filter((x) => x.why).sort((a, b) => b.n - a.n);
}
function itemPicks() {
  if (!USER || !joined() || !infoDone()) return [];
  if (aiOn()) return REC.items.map((p) => ({ x: ITEMS.find((i) => i.id === p.id), ...fromAI(p) })).filter((p) => p.x);
  return ITEMS.map((x) => ({ x, ...ruleWhy([x]) })).filter((a) => a.why).sort((a, b) => b.n - a.n || a.x.weight - b.x.weight);
}
// 브랜드+안경 묶음. AI가 고른 묶음이 있으면 그것을, 아니면 추천 브랜드마다 규칙에 맞는 그 브랜드 안경 모두
function setPicks() {
  if (aiOn() && REC.sets.length) return REC.sets.map((p) => ({ b: brandOf(p.id), list: p.items.map((id) => ITEMS.find((i) => i.id === id)).filter(Boolean), ...fromAI(p) })).filter((p) => p.b && p.list.length);
  const fits = itemPicks().map((p) => p.x);
  return picks().map((p) => ({ ...p, list: fits.filter((x) => x.brand === p.b.id) })).filter((x) => x.list.length);
}
const whyOf = (list) => Object.fromEntries(list.map((p) => [p.x.id, p]));
// 맞춤 브랜드·브랜드와 함께 들일 안경: '매장이 찾는 안경 추천'에 나온 제품을 브랜드별로 묶음 (많이 나온 브랜드 먼저)
function cpBrandPicks() {
  const byBrand = new Map();
  cardPool().forEach((p) => {
    const id = p.x.brand, e = byBrand.get(id) || { b: brandOf(id), list: [], ev: [], n: 0 };
    e.list.push(p.x); e.ev.push(...p.ev); e.n += p.n; byBrand.set(id, e);
  });
  return [...byBrand.values()].filter((e) => e.b).sort((a, b) => b.n - a.n)
    .map((e) => ({ b: e.b, list: e.list, want: [...new Set(e.ev.map((x) => criterionOf(String(x.text || ""))).filter(Boolean))].join(", ") }));
}
// 한눈에 비교에서 고른 후보 제품 id 목록 (사장님이 "후보 바꾸기"로 고른 것). 없으면 자동으로 앞의 4개
let CMP_PICK = null;
// 찾는 안경 카드별 추천에 나온 제품 전부. 여러 카드에 든 제품부터, 같으면 카드 순서
function cardPool() {
  if (typeof CP === "undefined" || CP.state !== "ok") return [];
  const seen = new Map();
  CP.rows.filter((r) => r.product_id && ITEMS.some((x) => x.id === r.product_id)).forEach((r) => {
    const e = seen.get(r.product_id) || { x: ITEMS.find((i) => i.id === r.product_id), ev: [], n: 0 };
    e.n += 1; e.ev.push(...(r.evidence || [])); seen.set(r.product_id, e);
  });
  return [...seen.values()].sort((a, b) => b.n - a.n);
}
// 한눈에 비교에 넣을 제품: 사장님이 고른 후보가 있으면 그것, 없으면 앞의 4개
function cardFour() {
  const pool = cardPool();
  const picked = CMP_PICK ? CMP_PICK.map((id) => pool.find((p) => p.x.id === id)).filter(Boolean) : [];
  return picked.length ? picked : pool.slice(0, 4);
}
// 한눈에 비교 표. 매칭 기준 칸에는 맞은 기준 이름만 적습니다 (예: 소재, 무게). 자세한 값은 아래 칸에 있습니다
const CRITERIA = ["최소 주문", "소재", "무게", "색", "납기", "샘플", "크기"];
const criterionOf = (text) => CRITERIA.find((c) => text.startsWith(c)) || text.split(" ")[0];
function compareHTML(list) {
  if (!list.length) return "";
  const cols = list.map((p) => p.x);
  const matchCell = (p) => { const t = [...new Set((p.ev || []).map((e) => criterionOf(String(e.text || ""))).filter(Boolean))]; return t.length ? t.map((x) => `<span class="mt">${esc(x)}</span>`).join("") : "-"; };
  const rows = [["매칭 기준", matchCell], ["소재", (p) => esc(known(p.x.material))], ["무게", (p) => known(p.x.weight, "g")], ["크기", (p) => (p.x.size ? `${p.x.size.join(" / ")} mm` : "문의")], ["최소 주문", (p) => known(p.x.moq, "장")], ["납기", (p) => known(p.x.lead, p.x.colorNames ? "일" : "영업일")], ["샘플", (p) => esc(known(p.x.sample))]];
  return sec("한눈에 비교", `<button type="button" class="plain cmp-pick" data-cmp="pick">후보 바꾸기</button>`,`<div class="cmp-wrap"><table class="cmp"><thead><tr><td></td>${cols.map((x) => `<th scope="col"><a href="#item/${x.id}">${art(x)}<b>${esc(x.name)}</b></a><small>${esc(brandOf(x.brand)?.name || "")}</small></th>`).join("")}</tr></thead><tbody>${rows.map(([k, f]) => `<tr><th scope="row">${k}</th>${list.map((p) => `<td>${f(p)}</td>`).join("")}</tr>`).join("")}<tr><td></td>${cols.map((x) => `<td>${askOf(x.id) ? link(`inbox?tab=${askTab(askOf(x.id))}`, "문의함", "sub sm") : link(`ask/${x.id}`, "문의하기", "main sm")}</td>`).join("")}</tr></tbody></table></div>`);
}
// 근거: 매장 기준과, 이유에 쓴 안경 값
const proof = ({ ev = [], want = "" }) => (ev.length || want ? `<p class="proof">${want ? `<span class="want-tag">매장 기준: ${esc(want)}</span>` : ""}${ev.map((e) => `<span>${esc(e.name)}, ${esc(e.text)}</span>`).join("")}</p>` : "");
const reasonHTML = (p) => `<p class="reason">${esc(p.why)}</p>${proof(p)}`;
const firstLine = (t) => String(t || "").split(/(?<=[.다])\s/)[0];
// 누가 골랐는지
const byLine = () => (aiOn() ? `AI가 매장 정보와 안경 값을 보고 골랐습니다. ${REC.checked ? "검수 AI가 이유를 한 번 더 확인했습니다." : "검수 AI가 확인하지 못했습니다."}` : REC.state === "wait" ? "AI가 더 맞는 곳을 찾는 중입니다. 그동안 정해진 규칙으로 고른 것을 보여 드립니다." : "정해진 규칙으로 골랐습니다.");
// 매장 정보에서 고른 것 (추천 기준)
const factRows = () => { const s = meta().shop || {}, b = meta().biz || {}; const pick = (list, ks) => list.filter(([k]) => ks.includes(k)).map(([, t]) => t).join(" · ");
  return [["지역", b.area], ["손님 나이대", pick(AGES, s.ages || [])], ["주로 찾는 가격대", pick(PRICES, s.price ? [s.price] : [])], ["중요하게 보는 것", pick(STYLES, s.style || [])]].filter(([, v]) => v); };
const facts = () => { const r = factRows(); return r.length ? `<dl class="facts">${r.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""; };
const wants = () => { const s = meta().shop || {}; return [...AGES.filter(([k]) => (s.ages || []).includes(k)), ...PRICES.filter(([k]) => k === s.price), ...STYLES.filter(([k]) => (s.style || []).includes(k))].map(([, t]) => t); };
// 브랜드 목록 칸: 로고와 이름만. 누르면 브랜드관으로 감
const brandTile = (b) => `<li><a class="btile" href="#brand/${b.id}">${badge(b.name, "lg")}<b>${esc(b.name)}</b></a></li>`;
const brandRow = (b, fit) => `<a class="b-row" href="#brand/${b.id}"><span class="who">${badge(b.name)}<span><b>${esc(b.name)}</b>${fit ? ` ${pill("매장에 맞음", "new")}` : ""}<span class="tags">${pill(b.origin)}${pill(kindsOf(b.id))}${pill(b.price)}</span></span></span><span class="two">${itemsOf(b.id).slice(0, 2).map((x) => art(x)).join("")}</span><span class="sub sm">브랜드관 보기</span></a>`;

/* 화면 */
const PAGE = {
  home() {
    if (!ITEMS.length) return empty("곧 안경이 올라옵니다");
    // 배너 3개를 카드로 바꿈 (SLIDES와 같은 글·색). 카드 아래에 검색창을 둠 (placeSearch)
    return side("home", "", `<ul class="home-cards">${SLIDES.map((sl) => `<li><a class="home-card" href="#${sl.go}" style="background:${sl.bg};color:${sl.fg}"><b>${sl.t}</b><small>${sl.d}</small><img class="home-art" src="${sl.img}" alt="" loading="lazy"><span>${sl.cta} →</span></a></li>`).join("")}</ul><p class="home-msg">매장에 맞는 안경, 여기서 찾아보세요.</p><div class="home-search" id="home-search"></div>`);
  },
  inbox(_, q) { // 제안·문의 페이지: 받은 제안, 보낸 샘플 문의
    const cur = INBOX_TABS.find(([k]) => k === q.get("tab")) || INBOX_TABS[0];
    if (typeof loadChat === "function") { loadChat(); if (cur[0] === "promo" && CT.state === "ok") loadPromos(); }
    const count = { new: MD.state === "ok" ? newCount() : 0, talk: typeof talkUnread === "function" ? talkUnread() : 0, promo: typeof unreadPromos === "function" ? unreadPromos() : 0, sent: allAsks().length };
    return `<div class="ib-head"><h1>제안·문의</h1><a class="back-btn" href="#my">내 매장으로</a></div>`
      + `<div class="dash"><nav class="ib-tabs" aria-label="제안·문의 구분">${INBOX_TABS.map(([k, tt, body]) => `<a class="ib-tab${k === cur[0] ? " on" : ""}" href="#inbox?tab=${k}"${k === cur[0] ? ' aria-current="page"' : ""}><span>${tt}</span><b>${count[k]}</b></a>`).join("")}</nav>`
      + `<section class="ib-body"><div class="inbox-cards">${cur[2]()}</div></section></div>`;
  },
  brands(_, q) { return listPage("brands", q); },
  items(_, q) { return listPage("items", q); },
  picks() { return side("picks", "", this.pickBody()); },
  pickBody() {
    if (!infoDone()) return ban("맞춤 추천", "매장 정보에 맞는 브랜드와 안경을 골라 드립니다.") + empty("매장 정보를 적으면 추천해 드립니다", "손님 나이대, 가격대, 손님이 중요하게 보는 것을 적어 주세요.", link("my", "매장 정보 적기", "main"));
    // 맞춤 브랜드와 함께 들일 안경은 '매장이 찾는 안경 추천'에 나온 제품에서 만듭니다
    const cpb = cpBrandPicks(), brands = cpb, items = itemPicks(), sets = cpb.filter((p) => p.list.length), shop = esc(meta().biz?.shopName);
    const by = `<p class="ai-by" role="status">${byLine()}</p>`;
    if (!brands.length && !items.length) return ban(`${shop}에 맞춘 추천`, by) + empty("지금은 매장 정보에 맞는 브랜드와 안경이 없습니다", "새 브랜드가 들어오면 다시 찾아 드립니다.", link("my", "매장 정보 고치기", "sub") + link("brands", "브랜드 둘러보기", "main"));
    const head = `<section class="reco-hero"><div class="rh-top"><h1>${shop}에 맞춘 추천</h1><button type="button" class="back-btn" data-do="shop-edit">내 매장에서 정보 수정</button></div><dl class="rh-grid">${[["맞는 안경", `${items.length}개`], ["맞는 브랜드", `${brands.length}개`], ...factRows()].map(([k, v]) => `<div class="rh-cell"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></section>`;
    // 한눈에 비교 표는 찾는 안경 카드별 추천이 끝나면 채웁니다 (compareHTML, 아래 cardFour)
    const table = `<div id="compare-slot">${compareHTML(cardFour())}</div>`;
    const set = (p) => `<li class="set"><div class="who">${badge(p.b.name)}<div><b>${esc(p.b.name)}</b>${matchTag(p)}</div></div>${cards(p.list.filter(Boolean).slice(0, 2))}${link(`brand/${p.b.id}`, "브랜드관 보기", "sub sm")}</li>`;
    // 브랜드 카드: 이름과 매칭 기준만 보입니다 (이유·근거·가격 설명은 숨김)
    const matchTag = (p) => (p.want ? `<p class="proof"><span class="want-tag">매칭 기준: ${esc(p.want)}</span></p>` : "");
    const brandCard = (p) => `<li class="bcard"><a href="#brand/${p.b.id}">${badge(p.b.name)}<b>${esc(p.b.name)}</b></a>${matchTag(p)}</li>`;
    // 목록은 4개만 보이고, 나머지는 "더보기" 접기 안에 둡니다 (펼치면 전부 보임)
    const SHOW = 4;
    // 더보기는 항목 이름 줄 오른쪽 버튼으로 펼치고 접습니다 (나머지는 숨겨 둠)
    const moreBtn = (n) => (n > SHOW ? `<button type="button" class="sub sm more-toggle" data-more-toggle aria-expanded="false">더보기</button>` : "");
    const capped = (list, render) => render(list.slice(0, SHOW)) + (list.length > SHOW ? `<div class="more-rest" hidden>${render(list.slice(SHOW))}</div>` : "");
    const setsHTML = capped(sets, (xs) => `<ul class="rail sets">${xs.map(set).join("")}</ul>`);
    const brandsHTML = capped(brands, (xs) => `<ul class="pick-brands">${xs.map(brandCard).join("")}</ul>`);
    // 순서: 요약 → 매장이 찾는 안경 추천 → 한눈에 비교 → 맞춤 브랜드 → 브랜드와 함께 들일 안경
    return head + (typeof cardPicksSlot === "function" ? cardPicksSlot() : "") + table
      + (brands.length ? sec("맞춤 브랜드", moreBtn(brands.length), brandsHTML) : "")
      + (sets.length ? sec("브랜드와 함께 들일 안경", moreBtn(sets.length), setsHTML) : "");
  },
  brand(id, q) {
    const b = brandOf(id);
    if (!b) return empty("없는 브랜드입니다", "", link("home", "첫 화면으로", "main"));
    const all = itemsOf(id), why = aiOn() ? picks().find((x) => x.b.id === id) : undefined; // 브랜드 추천 이유도 AI가 쓴 것만
    if (!all.length) return side("brand", "", ban(esc(b.name), "") + empty("지금 볼 수 있는 안경이 없습니다", "", link("brands", "브랜드 목록", "main")));
    const m = matsOf(id).includes(q.get("mat")) ? q.get("mat") : "", list = all.filter((x) => !m || x.material === m);
    // 제품은 한 쪽에 3개씩 3줄(9개)로 나눠 보여 줍니다. 쪽 번호는 주소의 page 값
    const pages = Math.max(1, Math.ceil(list.length / 9)), pg = Math.min(Math.max(1, parseInt(q.get("page"), 10) || 1), pages), shown = list.slice((pg - 1) * 9, pg * 9);
    const pageHref = (n) => { const qs = new URLSearchParams([...(m ? [["mat", m]] : []), ...(n > 1 ? [["page", String(n)]] : [])]).toString(); return `#brand/${id}${qs ? `?${qs}` : ""}`; };
    const pager = pages > 1 ? `<nav class="pager bpager" aria-label="제품 쪽 나눔">${pg > 1 ? `<a class="pg pg-step" href="${esc(pageHref(pg - 1))}" aria-label="이전 페이지">‹ 이전</a>` : ""}${Array.from({ length: pages }, (_, i) => `<a class="pg${i + 1 === pg ? " on" : ""}" href="${esc(pageHref(i + 1))}"${i + 1 === pg ? ' aria-current="page"' : ""} aria-label="${i + 1}쪽">${i + 1}</a>`).join("")}${pg < pages ? `<a class="pg pg-step" href="${esc(pageHref(pg + 1))}" aria-label="다음 페이지">다음 ›</a>` : ""}</nav>` : "";
    const sel = m ? `#brand/${id}?${new URLSearchParams({ mat: m })}` : `#brand/${id}`; // 지금 고른 분류 링크 (왼쪽 메뉴를 되돌릴 때 씀)
    const span = (k, unit) => { // 안경마다 다르면 범위로
      const v = [...new Set(all.map((x) => x[k]))];
      if (v.length === 1) return known(v[0], unit);
      return v.includes(undefined) ? "상품마다 다름" : `${Math.min(...v)}~${Math.max(...v)}${unit}`;
    };
    const samples = [...new Set(all.map((x) => x.sample))];
    const about = [["한 줄 소개", b.motto], ["생산지", b.origin], ["주력 소재", kindsOf(id)], ["가격대", b.price], ["시작한 해", b.year && `${b.year}년`], ["시작한 이야기", String(b.story || "").split(/(?<=[.!?])\s+/).slice(0, 2).join(" ")]].filter(([, v]) => v);
    const nav = `<nav class="bnav" data-sel="${esc(sel)}" aria-label="브랜드 안"><a href="#brand/${id}"${m ? "" : ' aria-current="true"'}>전체 제품<span>${all.length}</span></a>${matsOf(id).map((t) => `<a class="in" href="#brand/${id}?${new URLSearchParams({ mat: t })}"${m === t ? ' aria-current="true"' : ""}>${esc(t)}<span>${all.filter((x) => x.material === t).length}</span></a>`).join("")}<hr>${b.profile ? `<button type="button" data-jump="b-story">브랜드 이야기</button>` : ""}<button type="button" data-jump="b-about">브랜드 소개</button><button type="button" data-jump="b-terms">거래 조건</button></nav>`;
    return side("brand", "", `<p class="crumb">${link("brands", "브랜드", "")} / ${esc(b.name)}</p>
      <section class="bhero">${badge(b.name, "lg")}<div><h1>${esc(b.name)}</h1><p>${esc(b.motto || `${kindsOf(id)} 안경테를 만듭니다.`)}</p><p class="tags">${[b.origin, kindsOf(id), b.price, ...usesOf(id)].filter(Boolean).map((t) => pill(t)).join("")}</p></div></section>
      ${why ? `<div class="why"><b>추천 이유</b><p class="reason">${esc(why.why)}</p></div>` : ""}
      <div class="binner">${nav}<div>${cards(shown, {}, "c3")}${pager}
        ${b.profile ? sec("브랜드 이야기", "", story(b.profile, true), "b-story") : ""}
        ${sec("브랜드 소개", "", `<dl class="spec">${about.map(([k, v]) => `<dt>${k}</dt><dd>${sentsHTML(v)}</dd>`).join("")}</dl>`, "b-about")}
        ${sec("거래 조건", "", `<div class="terms"><div><small>최소 주문</small><b>${span("moq", "장")}</b></div><div><small>납기</small><b>${span("lead", all[0].colorNames ? "일" : "영업일")}</b></div><div><small>샘플</small><b>${samples.length === 1 ? esc(known(samples[0])) : "상품마다 다름"}</b></div><div><small>도매가</small><b>문의</b></div></div>`, "b-terms")}</div></div>`);
  },
  item(id, q) {
    const x = findItem(id);
    if (!x) return gone();
    const loadingPage = x.hasPage && x.detail === undefined; // 상세 글은 열 때 읽어 옴
    if (loadingPage) window.loadItemDetail?.(id);
    const p = x.real || MD.proposals.find((i) => i.id === q.get("from") && i.itemId === id);
    const from = p ? `<section class="from"><p><b>${esc(x.brandName)}</b>의 제안, ${esc(x.name)}</p><p class="say">${esc(p.message)}</p></section>` : "";
    const buy = `<p class="buy">${askOf(id) ? askedBtn(askOf(id)) : link(`ask/${id}`, "문의하기", "main")}${askOf(id) ? "" : `<small class="peek">샘플 · 본 주문 · 가격·조건 확인을 한 장의 카드로 보냅니다.</small>`}</p>`;
    if (x.real) { // 실제로 받은 제안. 자세한 값은 브랜드가 만든 상세페이지에 있음. 다른 주소로 가는 링크는 보여 주지 않음
      const page = p.link?.startsWith(BRAND_WEB) ? `<p class="page"><a class="sub" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">브랜드가 만든 상세페이지 보기</a></p>` : "";
      return `${from}<div class="detail one"><div class="buybox"><p class="by">${esc(x.brandName)}</p><h1>${esc(x.name)}</h1><dl class="spec"><dt>도매가</dt><dd>${esc(x.price ? "등급 " + x.price : "문의")}</dd></dl>${page}${buy}</div></div>`;
    }
    const rest = itemsOf(x.brand).filter((i) => i.id !== id), fit = aiItemWhy(id);
    const g = MAT_GROUP[x.material], opt = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : ""); // 분류 값은 있을 때만
    const crumb = `<p class="crumb">${link("items", "제품", "")} / ${x.material ? `${link(MAT_GROUP[x.material] || CAT_ITEM[1].vals.includes(x.material) ? `items?mat=${encodeURIComponent(x.material)}` : "items", esc(x.material), "")} / ` : ""}${esc(x.name)}</p>`;
    const spec = `<dl class="spec">${opt("용도", esc(x.use || ""))}<dt>소재</dt><dd>${g ? `${g}<small>${esc(x.material)}</small>` : esc(known(x.material))}</dd>${opt("테 모양", esc(x.frame || ""))}${opt("림 형태", esc(x.rim || ""))}<dt>크기</dt><dd>${x.size ? `${x.size.join(" / ")} mm<small>렌즈 폭, 코 다리, 다리 길이</small>` : "문의"}</dd><dt>무게</dt><dd>${known(x.weight, "g")}${x.colorNames && (!x.weight || !x.lenses) ? "" : `<small>${x.lenses === "yes" ? "렌즈 포함한 값" : "렌즈 뺀 값"}</small>`}</dd>${opt("색상", x.color ? `${esc(x.color)}${x.colors > 1 ? ` 외 ${x.colors - 1}가지` : ""}` : "")}${opt("생산지", esc(ORIGIN_TEXT[x.origin] || x.origin || ""))}<dt>최소 주문</dt><dd>${known(x.moq, "장")}</dd><dt>납기</dt><dd>${known(x.lead, x.colorNames ? "일" : "영업일")}</dd><dt>샘플</dt><dd>${esc(known(x.sample))}</dd><dt>도매가</dt><dd>문의</dd></dl>`;
    return side("item", "", `${crumb}${from}<div class="detail"><div><div class="big-art">${art(x)}</div>${x.photo ? "" : `<p class="peek">사진을 준비하고 있어 그림으로 보여 드립니다. 색은 예시입니다.</p>`}</div>
      <aside class="buybox"><p class="by">${link(`brand/${x.brand}`, esc(x.brandName), "")}</p><h1>${esc(x.name)}</h1>${fit ? `<div class="why"><b>추천 이유</b><p class="reason">${esc(fit.why)}</p></div>` : ""}${spec}${buy}</aside>
      ${sec("상세페이지", "", x.detail ? detailBody(x.detail, x.photos || [], x) : loadingPage ? `<p class="blank">상세페이지를 불러오는 중입니다.</p>` : x.colorNames ? `<p class="page"><span class="sub">브랜드가 만든 상세페이지 보기</span></p>` : `<p class="blank">예시 안경이라 아직 상세페이지가 없습니다.</p>`)}${rest.length ? sec("이 브랜드의 다른 안경", link(`brand/${x.brand}`, "브랜드관"), cards(rest.slice(0, 4))) : ""}</div>`);
  },
  proposals(_, q) {
    // 제안 목록(왼쪽 목록 화면)은 제안·문의의 "받은 제안" 탭과 같으므로 그쪽으로 보냄. 제안 한 건(p)만 여기서 보여 줌
    if (!q.get("p")) { location.hash = "#inbox?tab=new"; return ""; }
    const w = waiting(), n = newCount();
    const head = ban("받은 제안", MD.state === "ok" && MD.proposals.length ? `브랜드가 매장에 보낸 안경 제안입니다.${n ? ` 새 제안 ${n}개.` : ""}` : "브랜드가 매장에 보낸 안경 제안입니다.");
    if (w) return head + w;
    if (!MD.proposals.length) return head + empty("아직 받은 제안이 없습니다", "내 매장에서 매장 정보를 저장해 두면 브랜드가 제안을 보낼 수 있습니다.", link("brands", "브랜드 둘러보기", "main"));
    const kind = (p) => (askOf(p.itemId) ? "asked" : p.seen_at ? "seen" : "new"), rank = (p) => (p.seen_at ? 1 : 0);
    const tabs = [["", "전체"], ["new", "새 제안"], ["seen", "본 제안"], ["asked", "문의함"]], t = tabs.some(([k]) => k === q.get("t")) ? q.get("t") : "";
    const pick = (k) => MD.proposals.filter((p) => !k || kind(p) === k), list = pick(t).sort((a, b) => rank(a) - rank(b) || b.sent_at.localeCompare(a.sent_at));
    const p = list.find((x) => x.id === q.get("p")) || list[0];
    let read = `<p class="blank">해당하는 제안이 없습니다.</p>`;
    if (p) {
      const x = findItem(p.itemId), asked = askOf(p.itemId), ex = ITEMS.find((i) => i.id === p.itemId);
      const to = p.maker_id ? `item/${p.id}` : `item/${p.itemId}?from=${p.id}`;
      const acts = !x ? `<span class="peek">볼 수 없는 안경입니다</span>` : `${asked ? askedBtn(asked) : link(`ask/${p.itemId}`, "문의하기", "main")}${link(to, "제품 정보", "sub")}${ex ? link(`brand/${ex.brand}`, "브랜드관", "soft") : ""}`;
      read = `<article class="read"><header>${badge(p.brand, "lg")}<div><h2>${esc(p.brand)}</h2><p class="peek">${dayOf(p.sent_at)}에 보냄</p></div></header><p class="msg">${esc(p.message)}</p>${customMail(p)}<div class="item-box">${ex ? art(ex) : ""}<div><b>${esc(p.item)}</b>${ex ? `<p class="peek">${esc([specLine(ex), `최소 ${known(ex.moq, "장")}`, known(ex.lead, "영업일")].filter(Boolean).join(", "))}</p>` : ""}<p class="acts">${acts}</p></div></div></article>`;
    }
    // 받은 제안 한 건을 열었을 때: 왼쪽 목록 없이 그 제안의 내용만 보임 (목록으로 돌아가는 링크만 둠)
    if (q.get("p") && p) return `<p class="back-row"><a class="back-btn" href="#inbox?tab=new">제안·문의 목록으로</a></p><div class="mail one">${read}</div>`;
    return head + `<div class="mail"><div class="lst"><nav class="tabs" aria-label="나눠 보기">${tabs.map(([k, name]) => `<a href="#proposals${k ? `?t=${k}` : ""}"${k === t ? ' aria-current="true"' : ""}>${name} ${pick(k).length}</a>`).join("")}</nav><ul>${list.map((x) => proposalRow(x, p?.id, t)).join("")}</ul></div>${read}</div>`;
  },
  ask(id) {
    const x = findItem(id), asked = askOf(id);
    if (!x) return gone();
    const back = `<p class="back-row">${link(`item/${id}`, "← 제품 상세로", "back-btn")} ${link("items", "제품 목록", "back-btn")}</p>`;
    const head = back + ban("문의 카드", "샘플·본 주문·가격 조건을 한 장의 카드로 적어 보내면 브랜드가 대화방으로 답합니다.");
    if (SENT_CARD.has(id) || (asked && asked.fresh)) { // 카드(대화방)로 갔으면 대화 탭, 옛 문의·예시 안경은 보낸 문의 탭
      const tab = SENT_TAB.get(id) || askTab(asked), where = tab === "talk" ? "답은 대화에서 확인할 수 있어요." : "보낸 문의에서 확인할 수 있어요.";
      return head + empty("문의를 보냈습니다", x.live ? `문의를 ${esc(x.brandName)}에 보냈습니다. ${where}${SENT_CARD.get(id) ? ` ${esc(SENT_CARD.get(id))}` : ""}` : "예시 안경이라 실제로 전달되지는 않았습니다. 보낸 문의에서 확인할 수 있어요.", link(`inbox?tab=${tab}`, tab === "talk" ? "대화 보기" : "보낸 문의 보기", "main") + link(`item/${id}`, "제품 상세로", "sub") + link("items", "다른 안경 보기", "sub"));
    }
    const colors = x.real || (x.live && !x.colorNames?.length) ? `<label class="f">받고 싶은 색 (선택, 여러 개는 쉼표로)<input name="color" maxlength="120" placeholder="예: 검정, 갈색"></label>` : x.colors > 1 ? `<fieldset class="sec"><legend>받고 싶은 색 <small>여러 개 골라도 됩니다</small></legend>${chipsHTML("color", "checkbox", x.colorNames?.length ? x.colorNames.map((c) => [esc(c), esc(c)]) : Array.from({ length: x.colors }, (_, i) => [`C${i + 1}`, `C${i + 1}`]), [])}</fieldset>` : "";
    const sum = x.real ? `<aside class="card warm">${badge(x.brandName, "lg")}<b class="nm">${esc(x.name)}</b><p class="peek">${esc(x.brandName)}</p><dl class="spec"><dt>샘플</dt><dd>문의</dd></dl></aside>`
      : `<aside class="card warm">${art(x)}<b class="nm">${esc(x.name)}</b><p class="peek">${esc(x.brandName)}</p><dl class="spec"><dt>샘플</dt><dd>${esc(known(x.sample))}</dd><dt>최소 주문</dt><dd>${known(x.moq, "장")}</dd><dt>납기</dt><dd>${known(x.lead, "영업일")}</dd></dl></aside>`;
    return head + `<div class="ask-grid"><div class="auth flat"><div class="auth-card">${cardFormHTML(id, x, colors, `<p class="tell">${x.live ? `안경원 이름과 지역, 적은 연락처가 <b>${esc(x.brandName)}</b>에 전달됩니다.` : "예시 안경입니다. 보내기를 눌러도 실제로 전달되지 않습니다."}</p>`)}</div></div>${sum}</div>`;
  },
};

/* 내 매장: 숫자 칸, 보낸 샘플 문의, 받은 제안 (auth.js의 drawMy가 틀을 그림) */
const waitText = () => ({ idle: "불러오는 중입니다.", wait: "불러오는 중입니다.", fail: "불러오지 못했습니다.", none: "문의 기능을 준비하고 있습니다." }[MD.state]);
let OPEN_MENU = ""; // 열린 드롭다운: "inbox"(제안·문의), "match"(맞춤 추천), ""(닫힘)
const MAIL_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const MATCH_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.1 1.2 6-5.4-3.1-5.4 3.1 1.2-6-4.5-4.1 6.1-.7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
function paintSent() { // 내 매장: 받은 제안, 보낸 샘플 문의 칸을 채움 (매장 정보 위쪽)
  const pr = $("#my-proposals"), as = $("#my-asks"), ib = $("#my-inbox");
  if (ib && !$("#my-inbox-links")) ib.insertAdjacentHTML("beforebegin", `<nav class="ib-quick" id="my-inbox-links" aria-label="제안·문의 바로가기"></nav>`); // auth.js가 그린 틀 위에 바로가기를 둠
  const quick = $("#my-inbox-links");
  if (quick && USER && joined()) {
    const n = { new: MD.state === "ok" ? newCount() : 0, talk: typeof talkUnread === "function" ? talkUnread() : 0, promo: typeof unreadPromos === "function" ? unreadPromos() : 0 };
    quick.innerHTML = INBOX_TABS.map(([k, tt]) => `<a class="back-btn" href="#inbox?tab=${k}">${tt}${n[k] ? ` <em>${n[k]}<span class="sr">개 새 소식</span></em>` : ""}</a>`).join("");
  }
  if (pr) pr.innerHTML = propList(PREVIEW);
  if (as) as.innerHTML = sentList(PREVIEW);
  // 더 보기는 각 박스 제목 줄의 오른쪽 위에 둠
  const prMore = $("#my-proposals-more"), asMore = $("#my-asks-more");
  if (prMore) prMore.innerHTML = moreBtn("new", MD.proposals.length);
  if (asMore) asMore.innerHTML = moreBtn("sent", allAsks().length);
}
// 검색창은 홈에서만 카드 아래로 옮기고, 다른 화면에서는 위쪽 줄(헤더)에 둠
function restoreSearch() { const f = $("#search"), tools = $(".tools"); if (f && tools && f.parentElement !== tools.parentElement) tools.before(f); }
function placeSearch(base) { const f = $("#search"), slot = $("#home-search"); if (!f) return; f.hidden = base !== "home"; if (base === "home" && slot) slot.appendChild(f); } // 검색창은 메인화면에만
const sentList = (limit = Infinity) => {
  const row = (a) => `<li>${ITEMS.find((i) => i.id === a.itemId) ? art(ITEMS.find((i) => i.id === a.itemId)) : ""}<div><b>${esc(a.brand)}</b><div class="sent-t"><b>${findItem(a.itemId) ? link(`item/${a.itemId}`, esc(a.item), "") : esc(a.item)}</b>${a.card ? ` ${link("inbox?tab=talk", "대화 보기", "more")}` : ""}</div></div><span class="tag-br">${a.replied_at ? pill("답함", "ok") : a.seen_at ? pill("읽음", "seen") : pill("안읽음")}</span></li>`;
  const asks = allAsks();
  return asks.length ? `<ul class="sent">${asks.slice(0, limit).map(row).join("")}</ul>` : `<p class="peek">${waitText() || "아직 보낸 문의가 없습니다."}</p>`;
};
// 내 매장 미리보기: 처음에는 2개만 보이고 "더 보기"로 전체를 봄. 제안·문의 페이지는 전부 보임
const PREVIEW = 2;
const moreBtn = (key, n) => (n > PREVIEW ? `<a class="my-more" href="#inbox?tab=${key}">더 보기</a>` : ""); // 제안·문의 페이지의 그 탭(받은 제안 또는 보낸 문의)으로 감
const propList = (limit = Infinity) => MD.proposals.length ? `<ul class="plist">${MD.proposals.slice(0, limit).map((p) => `<li><a href="#proposals?p=${esc(p.id)}">${badge(p.brand)}<span><b>${esc(p.brand)}</b><b class="pl-item">${esc(p.item)}</b></span></a><span class="tag-tr">${askOf(p.itemId) ? pill("문의함", "ok") : p.seen_at ? pill("본 제안", "seen") : pill("새 제안", "fresh")}</span></li>`).join("")}</ul>` :`<p class="peek">${waitText() || "아직 받은 제안이 없습니다."}</p>`;
const itemsPopList = () => { const xs = itemPicks().map((p) => p.x); return xs.length ? `<ul class="pop-list">${xs.map((x) => `<li><a href="#item/${x.id}">${art(x)}<span><b>${esc(x.name)}</b><small>${esc(brandOf(x.brand)?.name || "")} · ${esc(known(x.material))}</small></span></a></li>`).join("")}</ul>` : `<p class="peek">맞는 안경이 아직 없습니다. 매장 정보를 더 적어 주세요.</p>`; };
const brandsPopList = () => { const ps = picks(); return ps.length ? `<ul class="pop-list">${ps.map((p) => `<li><a href="#brand/${p.b.id}">${badge(p.b.name)}<span><b>${esc(p.b.name)}</b><small>${esc(kindsOf(p.b.id))}</small></span></a></li>`).join("")}</ul>` : `<p class="peek">맞는 브랜드가 아직 없습니다. 매장 정보를 더 적어 주세요.</p>`; };
const INBOX_TABS = [["new", "받은 제안", propList], ["talk", "대화", () => talkList()], ["promo", "홍보", () => promoList()], ["sent", "보낸 문의", sentList]]; // 제안·문의 페이지의 구역 (대화·홍보는 chat.js)
// 제안을 본 것으로 표시. 저장에 실패하면 새 제안으로 되돌립니다.
async function see(p) {
  if (p.seen_at) return;
  p.seen_at = new Date().toISOString();
  paintTop();
  if (demo) return;
  let e;
  try { e = (await sb.from("proposals").update({ seen_at: p.seen_at }).eq("id", p.id)).error; } catch (err) { e = err; }
  if (e) { p.seen_at = null; paintTop(); }
}

// 샘플 문의 보내기 (설계: docs/agent/20261215_data_and_features_v2.md 6-5-1)
const askErr = (f, t) => { const el = f.querySelector("#ask-err"); if (el) { el.textContent = t; el.hidden = !t; } };
const SENT_TAB = new Map(); // 방금 보낸 안경 → 보낸 곳의 탭 ("talk": 대화방 카드, "sent": 옛 문의·예시 안경)
const SENT_CARD = new Map(); // 방금 카드를 보낸 안경 → 덧붙일 안내 (문의사항만 못 보낸 경우) (같은 안경을 또 문의하려면 다른 화면에 다녀오면 됨)
window.addEventListener("hashchange", () => { SENT_CARD.clear(); SENT_TAB.clear(); });
// 대화방 함수가 아직 없을 때만 쓰는 옛 문의 보내기 (apps/server/sql/proposals_v1.sql의 inquiries)
async function legacyAsk(x, id, { card, question }) {
  // inquiries.color는 40자까지 (apps/server/sql/proposals_v1.sql). 넘치는 색은 줄여 저장하고, 색 전체는 message에 남깁니다
  let color = "";
  for (const c of card.colors || []) { const next = color ? `${color}, ${c}` : c; if (next.length > 40) break; color = next; }
  const note = `[샘플] ${x.name}${card.color ? ` · ${card.color}` : ""}`, extra = `수량 ${card.qty}장 / ${card.asap ? "빠를수록 좋음" : card.want_date}`;
  const message = [note, extra, question].filter(Boolean).join("\n").slice(0, 300), contact = card.contact;
  const row = x.real
    ? { maker_id: x.real.maker_id, proposal_id: x.real.id, item_key: String(x.real.item_key).slice(0, 60), item: String(x.real.item).slice(0, 80), color, message, contact }
    : { maker_id: x.makerId, proposal_id: null, item_key: String(id).slice(0, 60), item: String(x.name).slice(0, 80), color, message, contact };
  let e;
  try { e = (await sb.from("inquiries").insert(row)).error; } catch (err) { e = err; }
  if (e && e.code !== "23505") return { error: ["PGRST205", "42P01"].includes(e.code) ? "문의를 준비하고 있습니다. 조금 뒤에 다시 시도해 주세요." : e.code === "42501" ? "이 안경에는 문의를 보낼 수 없습니다." : "문의를 보내지 못했습니다. 적은 글은 그대로 두었으니 잠시 뒤 다시 눌러 주세요." };
  if (e) return { error: "이미 문의한 안경입니다. 보낸 문의에서 확인해 주세요." };
  return { ok: true, legacy: true };
}
// 문의 카드 보내기 (카드 칸 검사와 전송은 ask_card.js, 설계: docs/plan/20261216_inquiry_card_design_v1.md)
async function sendAsk(form) {
  const id = form.dataset.id, x = findItem(id);
  if (!x) return askErr(form, "안경을 찾지 못했습니다. 목록에서 다시 골라 주세요.");
  const v = cardFromForm(form, x), r = await sendCard(x, v, (c) => legacyAsk(x, id, c));
  if (r.error) return askErr(form, r.error);
  askErr(form, "");
  const done = () => { FRESH.add(id); SENT_CARD.set(id, r.warn || ""); SENT_TAB.set(id, r.local || r.legacy ? "sent" : "talk"); asking = ""; paintMall(true); };
  if (r.local) { // 예시 안경: 이 브라우저에만 남기고 실제로는 전달하지 않습니다
    const rec = { itemId: id, item: x.name, brand: x.brandName, color: r.card.color, message: String(v.message || "").trim().slice(0, 300), created_at: new Date().toISOString() };
    if (!demo) { try { localStorage.setItem(STORE(), JSON.stringify([...localAsks().map(({ fresh, ...q }) => q), rec])); } catch {} }
    MD.asks = [...MD.asks.filter((a) => a.itemId !== id), { ...rec, fresh: true }];
    return done();
  }
  if (r.legacy) await loadMall(true); // 옛 문의는 보낸 문의 목록을 다시 읽음
  else if (typeof loadChat === "function") await loadChat(true); // 카드는 대화방에 들어감
  done();
}

/* 그리기 */
const OLD = { 11: "my", 12: "proposals", 13: "home", 14: "items" }; // 예전 주소
const here = () => { const h = location.hash.slice(1); return OLD[h] || h || "home"; };
function readHash(at = here()) {
  const [path, query = ""] = at.split("?"), [base, id = ""] = path.split("/");
  return { base: Object.hasOwn(PAGE, base) || ["my", "login"].includes(base) ? base : "home", id, q: new URLSearchParams(query) };
}
let asking = ""; // 문의를 적는 중인 안경과 사람
function paintMall(force) {
  loadRec(); // 매장 정보가 바뀌었을 때만 AI에 다시 묻습니다
  paintTop();
  paintSent();
  const { base, id, q } = readHash(), page = $("#page");
  if (!PAGE[base] || page.hidden) return;
  const key = base === "ask" ? `${id} ${USER?.id}` : "";
  if (key && key === asking && !force && $("#ask-form")) return; // 적던 글이 지워지지 않게
  asking = key;
  const p = (base === "item" && MD.proposals.find((x) => x.id === (q.get("from") || id))) || (base === "proposals" && q.get("p") && MD.proposals.find((x) => x.id === q.get("p"))); // 열어 본 제안
  if (p) see(p);
  const html = PAGE[base](id, q);
  restoreSearch(); // 검색창이 지워지지 않게 먼저 헤더로 빼 둠
  page.innerHTML = html.includes("with-side") ? html : side("", "", html); // 모든 화면에 카테고리 서랍을 둠
  placeSearch(base);
  const w = page.querySelector(".with-side");
  $("#category-toggle")?.setAttribute("aria-expanded", String(!!w && !w.classList.contains("closed")));
  if (typeof hydrateImages === "function") hydrateImages(); // 대화에 첨부된 이미지 (60초짜리 링크로 불러옴)
}
function paintTop() {
  const mine = USER && joined(), n = mine ? newCount() : 0, name = mine ? meta().biz?.shopName : "";
  $("#who").textContent = name ? `${name}님` : "";
  $("#who").hidden = !name;
  const np = $("#nav-props"); // 제안·문의 상시 진입 링크 (받은 제안·대화·홍보·보낸 문의). 배지 = 새 제안 + 안 읽은 대화 + 새 홍보
  const unread = n + (mine && typeof talkUnread === "function" ? talkUnread() + unreadPromos() : 0);
  if (np) { np.hidden = !mine; np.innerHTML = `제안·문의${unread ? ` <em>${unread}<span class="sr">개 새 소식</span></em>` : ""}`; }
  $("#nav-my").hidden = !USER; // 내 매장은 로그인한 뒤에만
  $("#join").hidden = !!USER; // 로그인하면 로그인·회원가입 버튼은 숨김
  $("#signup").hidden = !!USER;
  const { base, q } = readHash(), at = base === "inbox" ? "inbox?tab=new" : base === "items" ? (q.get("q") ? "" : "items") : base === "item" ? "items" : base === "brand" ? "brands" : base;
  document.querySelectorAll(".tools a, .cats > a").forEach((a) => { if (a.getAttribute("href") === `#${at}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
}
let last = null;
function show() {
  SORT_OPEN = false;
  if (last !== location.hash) { DRAWER_OPEN = false; COL_SHUT = false; } // 화면을 옮기면 닫음
  const n = gate(here());
  document.querySelectorAll(".screen").forEach((s) => { s.hidden = s.dataset.screen !== n; });
  loadMall();
  paintMall();
  if (last === location.hash) return;
  last = location.hash;
  const { base, q } = readHash();
  $("#search input").value = base === "items" ? q.get("q") || "" : "";
  scrollTo(0, 0);
}
// 브랜드관 왼쪽 메뉴: 고른 절(브랜드 이야기·소개·거래 조건)을 표시합니다. cur가 비면 고른 분류 링크를 표시합니다.
function markBrandNav(cur) {
  const nav = document.querySelector(".bnav");
  if (!nav) return;
  nav.dataset.cur = cur;
  nav.querySelectorAll("[data-jump]").forEach((b) => b.classList.toggle("on", b.dataset.jump === cur));
  const links = [...nav.querySelectorAll("a")];
  links.forEach((a) => a.removeAttribute("aria-current"));
  if (!cur) links.find((a) => a.getAttribute("href") === nav.dataset.sel)?.setAttribute("aria-current", "true");
}
// 스크롤하면 지금 보고 있는 절을 왼쪽 메뉴에 표시 (맨 아래에서는 맨 마지막 절)
function brandNavSpy() {
  const nav = document.querySelector(".bnav");
  if (!nav || !nav.querySelector("[data-jump]")) return;
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  let cur = "";
  for (const b of nav.querySelectorAll("[data-jump]")) {
    const s = document.getElementById(b.dataset.jump);
    if (s && (atEnd || s.getBoundingClientRect().top < 160)) cur = b.dataset.jump;
  }
  if (cur !== (nav.dataset.cur || "")) markBrandNav(cur);
}
function startMall() {
  // 위쪽 줄은 검색과 계정만 둡니다. 맞춤 추천·브랜드·제품 목록은 왼쪽 카테고리에 있습니다. 모바일 두 번째 줄에는 맞춤 추천만 둡니다.
  $(".cats").innerHTML = `<a href="#picks">맞춤 추천</a>`;
  $("#foot").innerHTML = demo ? `예시 안경원으로 둘러보는 중입니다. 아무것도 저장하거나 보내지 않습니다. <a href="${esc(location.pathname)}">그만 보기</a>` : `지금 보이는 브랜드와 안경은 모두 지어낸 예시입니다. <a href="?demo">예시 안경원으로 둘러보기</a>`;
  if (demo) USER = DEMO_USER();
  window.addEventListener("hashchange", show);
  window.addEventListener("scroll", () => requestAnimationFrame(brandNavSpy), { passive: true });
  // 이미 보고 있는 주소를 다시 누르면 hashchange가 없으므로, 맨 위로 올려 처음 화면과 같게 맞춤
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); scrollTo(0, 0); }
  });
  // 배너: 화살표·점, 끌어서 넘기기, 5초마다 넘김 (홈에서만, 가리키거나 끌 때는 멈춤)
  document.addEventListener("click", (e) => {
    const bn = e.target.closest(".banner");
    if (bn && SL.moved) { e.preventDefault(); SL.moved = false; return; } // 끈 뒤의 클릭은 무시
    const b = e.target.closest("[data-slide]");
    if (b && bn) step(bn, b.dataset.slide);
  }, true);
  document.addEventListener("pointerover", (e) => { SL.hover = !!e.target.closest(".banner"); });
  document.addEventListener("pointerdown", (e) => {
    const tr = e.target.closest(".btrack");
    if (!tr) return;
    SL.drag = { x: e.clientX, dx: 0, tr };
    SL.moved = false;
    tr.style.transition = "none";
  });
  document.addEventListener("pointermove", (e) => {
    if (!SL.drag) return;
    SL.drag.dx = e.clientX - SL.drag.x;
    if (Math.abs(SL.drag.dx) > 4) SL.moved = true;
    SL.drag.tr.style.transform = trackX(SL.pos, SL.drag.dx);
  });
  const endDrag = () => {
    const d = SL.drag;
    if (!d) return;
    SL.drag = null;
    const bn = d.tr.closest(".banner");
    if (d.dx < -60) step(bn, "next");
    else if (d.dx > 60) step(bn, "prev");
    else { d.tr.style.transition = "transform .3s ease"; d.tr.style.transform = trackX(SL.pos); }
  };
  document.addEventListener("pointerup", endDrag);
  document.addEventListener("pointercancel", endDrag);
  setInterval(() => {
    const bn = document.querySelector(".banner");
    if (!bn || here() !== "home" || SL.hover || SL.drag) return;
    slideTo(bn, SL.pos + 1);
  }, 3000); // 3초마다 다음 배너
  document.addEventListener("click", (e) => { // 데스크톱 서랍: 바깥을 누르면 닫음
    const dw = shownSide(".with-side.drawer-page:not(.closed)");
    if (dw && !e.target.closest(".tree, #category-toggle")) setSide(dw, true);
  });
  document.addEventListener("click", (e) => { // 버튼: 그 드롭다운을 펼치고, 바깥을 누르면 접음
    const btn = e.target.closest("[data-menu]");
    if (btn) { const k = btn.dataset.menu; OPEN_MENU = OPEN_MENU === k ? "" : k; return paintSent(); }
    if (OPEN_MENU && !e.target.closest(".inbox-group")) { OPEN_MENU = ""; paintSent(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && OPEN_MENU) { OPEN_MENU = ""; paintSent(); } });
  window.addEventListener("hashchange", () => { OPEN_MENU = ""; });
  // 정렬 메뉴: 누르면 열고, 바깥을 누르면 닫음
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-sortopen]")) { SORT_OPEN = !SORT_OPEN; paintMall(); return; }
    if (SORT_OPEN && !e.target.closest(".sortwrap")) { SORT_OPEN = false; paintMall(); }
  });
  document.addEventListener("submit", async (e) => {
    if (e.target.id === "search") { e.preventDefault(); const w = e.target.elements.q.value.trim(); go(w ? `items?${new URLSearchParams({ q: w })}` : "items"); }
    if (e.target.id !== "ask-form") return;
    e.preventDefault();
    const b = e.target.querySelector("[type=submit]");
    if (b.disabled) return;
    b.disabled = true; // 두 번 눌리지 않게
    await sendAsk(e.target);
    b.disabled = false;
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mall], [data-jump], [data-color], [data-side], #category-toggle");
    if (!b) return;
    if (b.id === "category-toggle") {
      const w = shownSide(".with-side");
      if (!w) return go("items");
      return setSide(w, !w.classList.contains("closed"));
    }
    if (b.dataset.side !== undefined) { // 카테고리 열고 닫기 (휴대폰 시트, 데스크톱 서랍)
      const w = b.closest(".with-side");
      setSide(w, !w.classList.contains("closed"));
    }
    if (b.dataset.mall) { loadMall(true); paintMall(); }
    if (b.dataset.jump) { const s = $(`#${b.dataset.jump}`); markBrandNav(b.dataset.jump); s.scrollIntoView(); s.focus({ preventScroll: true }); }
    if (b.dataset.color) { $(".big-art").innerHTML = art(findItem(readHash().id), Number(b.dataset.color)); b.parentNode.querySelectorAll("button").forEach((c) => c.setAttribute("aria-pressed", c === b)); }
  });
  startAuth();
  paintUser();
  show();
}
startMall();

// 상세페이지 본문(pages.copy). 브랜드별 템플릿(brand_page.template)마다 레이아웃이 다릅니다.
// 사진은 상품의 사진을 모두 씁니다. 사양은 치수 그림 + 5칸 띠.
function specFigure(spec) {
  const num = (v) => { const m = String(v || "").match(/[\d.]+/); return m ? m[0] : ""; };
  const lens = num(spec?.["렌즈 폭"]), bridge = num(spec?.["브릿지"]), temple = num(spec?.["다리 길이"]);
  if (!lens || !bridge || !temple) return "";
  return `<figure class="dim"><svg viewBox="0 0 640 400" fill="none" stroke="currentColor" stroke-width="2.2" role="img" aria-label="치수 그림">
    <rect x="70" y="70" width="190" height="130" rx="44"/><rect x="380" y="70" width="190" height="130" rx="44"/>
    <path d="M260 108 Q320 80 380 108"/><path d="M70 98 L28 92"/><path d="M570 98 L612 92"/>
    <g stroke-width="1.2" opacity=".75"><line x1="70" y1="228" x2="260" y2="228"/><line x1="260" y1="42" x2="380" y2="42"/></g>
    <path d="M70 310 H470 Q520 310 548 330 L578 352"/>
    <g stroke-width="1.2" opacity=".75"><line x1="69" y1="372" x2="578" y2="372"/></g>
    <g stroke="none" text-anchor="middle" fill="currentColor" font-size="22" font-weight="600">
    <text x="165" y="262">렌즈 폭 ${esc(lens)} mm</text><text x="320" y="24">브릿지 ${esc(bridge)} mm</text><text x="323" y="398">다리 길이 ${esc(temple)} mm</text></g></svg></figure>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-fold]");
  if (!b) return;
  const box = b.closest(".pdp");
  box?.querySelectorAll("details.fold").forEach((d) => { d.open = b.dataset.fold === "open"; });
});
/* 사진 바탕을 흰색으로 맞춤. 사진 네 귀퉁이의 색(바탕)에 가까운 픽셀을 흰색으로 바꾸고, 가장자리는 조금씩 섞습니다.
   바탕이 어두운 사진(검정 배경)과 주소가 다른 곳에서 읽을 수 없는 사진은 그대로 둡니다. 원본 파일은 바꾸지 않습니다. */
async function whitenPhoto(img) {
  if (img.dataset.white || !img.src || /^(data|blob):/.test(img.src)) return;
  img.dataset.white = "1";
  try {
    // 사진을 CORS로 다시 받아 캔버스에 올려야 픽셀을 읽을 수 있습니다 (받을 수 없는 주소면 원래대로 둠)
    const blob = await (await fetch(img.src, { mode: "cors" })).blob();
    const url = URL.createObjectURL(blob);
    const pic = new Image();
    pic.src = url;
    await pic.decode();
    URL.revokeObjectURL(url);
    const k = Math.min(1, 1000 / Math.max(pic.naturalWidth, pic.naturalHeight)), w = Math.round(pic.naturalWidth * k), h = Math.round(pic.naturalHeight * k);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(pic, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h), p = id.data;
    const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
    let r = 0, g = 0, b = 0;
    for (const i of corners) { r += p[i]; g += p[i + 1]; b += p[i + 2]; }
    r /= 4; g /= 4; b /= 4;
    if (Math.min(r, g, b) < 200) return; // 어두운 바탕은 그대로 둠
    for (let i = 0; i < p.length; i += 4) {
      const dist = Math.hypot(p[i] - r, p[i + 1] - g, p[i + 2] - b);
      if (dist <= 10) { p[i] = p[i + 1] = p[i + 2] = 255; }
      else if (dist <= 26) {
        const t = (dist - 10) / 16;
        p[i] += (255 - p[i]) * (1 - t); p[i + 1] += (255 - p[i + 1]) * (1 - t); p[i + 2] += (255 - p[i + 2]) * (1 - t);
      }
    }
    ctx.putImageData(id, 0, 0);
    img.src = c.toDataURL("image/png");
  } catch { /* 읽을 수 없는 사진은 원래대로 둠 */ }
}
// 제품 사진(목록 그림, 상세 사진)이 불러와질 때마다 흰 바탕으로 맞춤. 로고와 아이콘은 건드리지 않음
document.addEventListener("load", (e) => {
  const t = e.target;
  if (t instanceof HTMLImageElement && t.matches(".art, .dph img")) whitenPhoto(t);
}, true);
function detailBody(d, photos, x) {
  const bp = d.brand_page || {};
  const tpl = (bp.template || "").split("/").pop() || "default";
  const sp = d.spec || {}, o = d.order || {};
  const img = (i, cls = "") => (photos[i] ? `<figure class="dph ${cls}"><img src="${esc(photos[i])}" alt="제품 사진 ${i + 1}" loading="lazy" onerror="this.closest('figure').remove()"></figure>` : "");
  const imgs = (from = 0, cls = "") => photos.slice(from).map((_, k) => img(from + k, cls)).join("");
  const ck = (c, i) => `<div class="ck"><b>0${i + 1}</b><h4>${esc(c.title)}</h4><p>${esc(c.body)}</p></div>`;
  const cks = (bp.checkpoints || []).map(ck).join("");
  // 브랜드 이야기(긴 글): 상세페이지 첫머리에 바로 보여 주고, 전체는 브랜드관 링크로
  const brandStory = ""; // 브랜드 이야기는 상세페이지가 아니라 브랜드관에만 둔다
  // 브랜드 이야기: 문장마다 한 줄씩 보이고, 첫 문장만 먼저 보입니다. 나머지는 접기 안에 둡니다.
  const sents = String(bp.story || "").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const storyBody = sents.length ? `<div class="story-1"><p>${esc(sents[0])}</p>${sents.length > 1 ? `<details class="fold story-more"><summary>브랜드 이야기 더 읽기</summary><div class="fold-b">${sents.slice(1).map((s) => `<p>${esc(s)}</p>`).join("")}</div></details>` : ""}</div>` : "";
  const hero = `<div class="pdp-hero">${bp.logo ? `<img class="brand-logo" src="${esc(bp.logo)}" alt="${esc(x?.brand || "")} 로고" loading="lazy">` : ""}<p class="motto">${esc(bp.motto || "")}</p>${bp.quote ? `<p class="quote">${esc(bp.quote)}</p>` : ""}${storyBody}</div>${brandStory}`;
  const strip = `<div class="strip">
    <div><small>크기</small><b>${esc(sp["렌즈 폭"] || "")} / ${esc(sp["브릿지"] || "")} / ${esc(sp["다리 길이"] || "")}</b><span>렌즈 폭 / 브릿지 / 다리 길이</span></div>
    <div><small>소재</small><b>${esc(sp["소재(앞)"] || "")}</b><span>다리 ${esc(sp["소재(다리)"] || "")}</span></div>
    <div><small>무게</small><b>${esc(sp["무게"] || "")}</b></div>
    <div><small>색상</small><b>${x?.colorNames?.length ? esc(x.colorNames.join(" · ")) : "문의"}</b></div>
    <div><small>최소 주문</small><b>${esc(o["최소 주문 수량(MOQ)"] || "")}</b><span>납기 ${esc(o["납기"] || "")}</span></div></div>`;
  const fold = (title, body, open = false) => `<details class="fold"${open ? " open" : ""}><summary>${esc(title)}</summary><div class="fold-b">${body}</div></details>`;
  const dl = (obj) => `<dl class="spec">${Object.entries(obj || {}).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
  const care = fold("관리와 보증", `<p>${esc(d.care || "")}</p>${Object.values(d.policy || {}).length ? `<p>${esc(Object.values(d.policy).join(" · "))}</p>` : ""}<p class="credit">${esc(d.photo_credit || "")}</p>`);
  // 긴 상세 글(pages.copy.sections, faq): 있으면 소개 뒤에 이어서 보여 줍니다. 없으면 아무것도 안 나옵니다.
  // 긴 글은 접을 수 있게: 사진을 보고 쓴 "디테일"·"스타일링"만 펼쳐 두고 나머지는 접어 둡니다.
  const OPEN_SEC = new Set(["디테일", "스타일링"]);
  const more = `${(d.sections || []).map((x) => fold(x.title, `<p>${esc(x.body)}</p>`, OPEN_SEC.has(x.title))).join("")}${(d.faq || []).length ? fold("자주 묻는 질문", d.faq.map((f) => `<p><b>${esc(f.q)}</b><br>${esc(f.a)}</p>`).join("")) : ""}`;
  const pts = (d.product_points || []).length ? `<ul class="pdp-points">${d.product_points.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const lead = `${d.intro ? `<p class="lead">${esc(d.intro)}</p>` : ""}${pts}${d.material_note ? `<p>${esc(d.material_note)}</p>` : ""}${d.fit_tip ? `<p class="tip">${esc(d.fit_tip)}</p>` : ""}${more}`;
  // 상세 순서는 모든 제품 공통: 브랜드 로고 → 브랜드 소개 → 제품 이미지 → 제품 사양. 제품 설명과 접기 글은 그 뒤에 둡니다.
  // 제품마다 사진 배치 형태(템플릿)는 그대로 두고, 순서만 맞춥니다.
  const SPEC = `${specFigure(sp)}${strip}${fold("사양", dl(sp), true)}${fold("주문 정보", dl(o), true)}`;
  // 체크포인트 1개 → 사진 1개씩 세로로 (모든 형태 공통). 체크포인트보다 남은 사진은 각 형태의 배치로 이어서 보여 줌
  const cps = bp.checkpoints || [];
  const stack = cps.length ? `<div class="pair-stack">${cps.map((c, i) => `<div class="zig">${ck(c, i)}</div>${img(i, "wide")}`).join("")}</div>` : "";
  const rest = (cls, imgCls = "") => (cps.length < photos.length ? `<div class="${cls}">${imgs(cps.length, imgCls)}</div>` : "");
  const body = {
    // 가온아이: 브랜드 소개 → 체크포인트·사진 세로 → 남은 사진 2열 → 사양
    c_night_spec: () => `${hero}${stack}${rest("grid-2")}${SPEC}${lead}${care}`,
    // 루미나: 체크포인트·사진 세로 → 사양
    d_wear_story: () => `${hero}${stack}${rest("", "wide")}${SPEC}${lead}${care}`,
    // 다솜광학: 체크포인트·사진 세로 → 남은 사진 3열 → 사양
    a_swiss_mono: () => `${hero}${stack}${rest("grid-3")}${SPEC}${lead}${care}`,
    // 모아프레임: 체크포인트·사진 세로 → 남은 사진 띠 → 사양
    b_cobalt_pop: () => `${hero}${stack}${rest("rail")}${SPEC}${lead}${care}`,
    // 빛결아이: 체크포인트·사진 세로 → 남은 사진 2열 (위가 둥근) → 사양
    c_atelier: () => `${hero}${stack}${rest("grid-2 arch")}${SPEC}${lead}${care}`,
    // 소나무안경: 체크포인트·사진 세로 → 남은 사진 설계도 타일 (첫 사진은 가로 2칸) → 사양
    b_blueprint: () => `${hero}${stack}${cps.length < photos.length ? `<div class="bento-p">${photos.slice(cps.length).map((_, k) => img(cps.length + k, k === 0 ? "span2" : "")).join("")}</div>` : ""}${SPEC}${lead}${care}`,
    // 하늘결: 체크포인트·사진 세로 → 남은 사진 번호 타일 3열 → 사양
    e_terra_index: () => `${hero}${stack}${cps.length < photos.length ? `<div class="grid-3 idx">${photos.slice(cps.length).map((_, k) => `<div class="cell"><b>${String(cps.length + k + 1).padStart(2, "0")}</b>${img(cps.length + k)}</div>`).join("")}</div>` : ""}${SPEC}${lead}${care}`,
    // 유채아이웨어: 체크포인트·사진 세로 → 남은 사진은 한 장씩 전체 폭, 그다음 두 장씩 → 사양
    a_gallery: () => `${hero}${stack}${photos.slice(cps.length).map((_, k) => img(cps.length + k, k % 3 === 0 ? "wide" : "")).join("")}${SPEC}${lead}${care}`,
  }[tpl] || (() => `${hero}${stack}${rest("grid-2")}${SPEC}${lead}${care}`);
  return `<div class="pdp lay-${esc(tpl)}">${body()}</div>`;
}
// 맞춤 추천의 "더보기": 항목 이름 줄의 버튼으로 숨긴 카드를 펼치고 접음
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-more-toggle]"); if (!b) return;
  const rest = b.closest("section")?.querySelector(".more-rest"); if (!rest) return;
  rest.hidden = !rest.hidden; b.setAttribute("aria-expanded", String(!rest.hidden)); b.textContent = rest.hidden ? "더보기" : "접기";
});
