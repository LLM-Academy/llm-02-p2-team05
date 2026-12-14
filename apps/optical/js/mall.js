// 안경원 도매몰 화면. 기획서: docs/plan/flow/20261211_optical_mall_screens_v1.html, 디자인 시안: docs/plan/flow/20261214_optical_mall_pages_v2.html
// 로그인과 내 페이지는 auth.js, 어느 화면을 보여 줄지는 auth.js의 gate()가 정합니다.
// 받은 제안과 샘플 문의는 Supabase 표(apps/server/sql/proposals_v1.sql)를 씁니다. 남이 적은 글은 모두 esc()를 거칩니다.
const brandOf = (id) => BRANDS.find((b) => b.id === id);
const itemsOf = (id) => ITEMS.filter((x) => x.brand === id);
const known = (v, unit = "") => (v === undefined || v === "" ? "문의" : `${v}${unit}`);
const dayOf = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("ko-KR", { month: "long", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };
const firstOf = (name) => esc([...String(name).replace(/^예시 공장 /, "")][0] || "");

/* 분류. docs/research/category/20261210_eyewear_category_v1.md 1절과 매칭 기준(용도, 생산지, 가격대).
   of(x)는 그 안경(브랜드)이 가진 값들. 화면에는 대분류 이름만 보이고, 펼치면 값이 나옵니다. */
const MAT_GROUP = { "티타늄": "금속", "베타 티타늄": "금속", "스테인리스": "금속", "아세테이트": "플라스틱", "TR90": "플라스틱", "울템": "플라스틱" };
const lensBand = (w) => (w <= 44 ? "44mm 이하" : w <= 48 ? "45~48mm" : w <= 52 ? "49~52mm" : "53mm 이상");
const USES = ["시력교정 안경", "선글라스", "기능성 안경", "스포츠"], ORIGINS = ["대구 생산", "국내 생산", "해외 OEM"];
const CAT_ITEM = [
  { k: "use", name: "용도", vals: USES, of: (x) => [x.use] },
  { k: "mat", name: "소재", vals: ["플라스틱", "금속", "콤비", "티타늄", "베타 티타늄", "스테인리스", "아세테이트", "TR90", "울템"], of: (x) => [MAT_GROUP[x.material], x.material], note: "플라스틱, 금속, 콤비는 큰 분류이고 나머지는 세부 소재입니다." },
  { k: "frame", name: "테 모양", vals: ["라운드", "오벌", "스퀘어", "직사각", "캣아이", "다각", "보잉", "하금테", "기타"], of: (x) => [x.frame] },
  { k: "rim", name: "림 형태", vals: ["풀림", "반무테", "무테"], of: (x) => [x.rim] },
  { k: "lens", name: "렌즈 폭", vals: ["44mm 이하", "45~48mm", "49~52mm", "53mm 이상"], of: (x) => [x.size && lensBand(x.size[0])] },
  { k: "fit", name: "착용감", vals: ["20g 이하", "낮은 콧대 맞춤", "코받침 조절", "다리 조절", "스프링 힌지"], of: (x) => [x.weight <= 20 && "20g 이하", ...(x.fit || [])], note: "무게 말고는 업체가 확인한 것만 표시합니다." },
  { k: "color", name: "색상", vals: ["블랙", "브라운", "그레이", "골드", "실버", "네이비", "투명", "호피", "기타"], of: (x) => [x.color] },
  { k: "origin", name: "생산지", vals: ORIGINS, of: (x) => [x.origin] },
];
const CAT_BRAND = [
  { k: "bmat", name: "주력 소재", vals: ["티타늄", "베타 티타늄", "스테인리스", "아세테이트", "TR90", "울템"], of: (b) => matsOf(b.id) },
  { k: "price", name: "가격대", vals: ["5만 원 미만", "5만~15만 원", "15만~30만 원", "30만 원 이상"], of: (b) => [b.price], note: "브랜드 판매가 기준. 구간은 아직 정하지 않은 팀 제안값입니다." },
  { k: "borigin", name: "생산지", vals: ORIGINS, of: (b) => [b.origin] },
  { k: "buse", name: "제품 용도", vals: USES, of: (b) => usesOf(b.id) },
];
const matsOf = (id) => [...new Set(itemsOf(id).map((x) => x.material).filter(Boolean))];
const usesOf = (id) => [...new Set(itemsOf(id).map((x) => x.use).filter(Boolean))];
const kindsOf = (id) => [...new Set(itemsOf(id).map((x) => x.short || x.material).filter(Boolean))].join(", ");
const OLD_M = { titanium: "티타늄", acetate: "아세테이트", metal: "금속", soft: "플라스틱" }; // 예전 주소 #items?m=
// 주소에서 고른 값. 분류마다 하나씩
const chosen = (cats, q) => Object.fromEntries(cats.map((c) => [c.k, q.get(c.k)]).filter(([k, v]) => v && cats.find((c) => c.k === k).vals.includes(v)));
const passes = (cats, pick, x) => Object.entries(pick).every(([k, v]) => cats.find((c) => c.k === k).of(x).includes(v));
const addr = (base, pick, extra = {}) => { const s = new URLSearchParams({ ...pick, ...extra }).toString(); return `${base}${s ? `?${s}` : ""}`; };
const flip = (pick, k, v) => { const n = { ...pick }; if (n[k] === v) delete n[k]; else n[k] = v; return n; };

/* 안경 그림. 사진이 있으면 사진, 예시 안경은 사진이 없어 그림으로 보여 줍니다. */
const SHADES = ["#161514", "#8a6a3b", "#4a5a6b", "#7b3f35", "#5c6b4f"];
const LENS = { round: `<circle cx="62" cy="62" r="31"/>`, square: `<rect x="26" y="36" width="72" height="52" rx="9"/>`, oval: `<rect x="28" y="40" width="68" height="44" rx="22"/>`, boston: `<path d="M34 36q28-7 56 0q10 2 6 18q-6 36-34 36t-34-36q-4-16 6-18z"/>`, half: `<path d="M26 56q0-20 20-20h32q20 0 20 20"/><path class="thin" d="M26 56q0 34 36 34t36-34"/>` };
const art = (x, color = 0) => x.photo ? `<img class="art" src="${esc(x.photo)}" alt="">` : `<svg class="art" viewBox="0 0 240 124" style="--c:${SHADES[color % SHADES.length]}" aria-hidden="true">${LENS[x.shape] || LENS.oval}<g transform="translate(240 0) scale(-1 1)">${LENS[x.shape] || LENS.oval}</g><path d="M96 54q24-16 48 0M28 48L10 40M212 48l18-8"/></svg>`;

/* 받은 제안과 보낸 문의 */
const NO_DB = { state: "idle", proposals: [], asks: [] }; // state: idle, wait, ok, none(표 없음), fail
let MD = { ...NO_DB };
const STORE = () => `eyeon-mall-asks-${USER.id}`; // 예시 안경에 한 문의는 이 브라우저에만 남김
const localAsks = () => { try { const v = JSON.parse(localStorage.getItem(STORE())); return Array.isArray(v) ? v.filter((x) => ITEMS.some((i) => i.id === x.itemId)) : []; } catch { return []; } };
async function loadMall(force) {
  if (demo) { if (MD.state !== "ok") MD = { state: "ok", ...DEMO_DB() }; return; }
  if (!sb || !USER || !joined() || MD.state === "wait" || (MD.state !== "idle" && !force)) return;
  const id = USER.id, now = { ...MD, state: "wait" };
  MD = now;
  const [p, q] = await Promise.all([
    sb.from("proposals").select("id,maker_id,brand,item_key,item,message,link,sent_at,seen_at").eq("shop_id", id).order("sent_at", { ascending: false }).limit(200),
    sb.from("inquiries").select("proposal_id,item,color,message,created_at,seen_at,replied_at,proposals(brand)").eq("shop_id", id).order("created_at", { ascending: false }).limit(200),
  ]).catch((e) => [{ error: e }, {}]);
  if (MD !== now) return; // 불러오는 사이에 로그아웃함
  const e = p.error || q.error;
  MD = e ? { ...NO_DB, state: ["PGRST205", "42P01"].includes(e.code) ? "none" : "fail", asks: localAsks() }
    : { state: "ok", proposals: p.data.map((x) => ({ ...x, itemId: x.id })), asks: [...q.data.map((x) => ({ ...x, itemId: x.proposal_id, brand: x.proposals?.brand || "브랜드" })), ...localAsks()] };
  paintMall();
}
const clearMall = () => { MD = { ...NO_DB }; };
const askOf = (itemId) => MD.asks.find((x) => x.itemId === itemId);
const newCount = () => MD.proposals.filter((x) => !x.seen_at).length;
// 예시 안경이거나, 브랜드가 실제로 보낸 제안의 안경(주소의 번호가 제안 번호)
function findItem(id) {
  const x = ITEMS.find((i) => i.id === id);
  if (x) return { ...x, brandName: brandOf(x.brand).name };
  const p = MD.proposals.find((i) => i.id === id && i.maker_id);
  return p ? { id, real: p, name: p.item, brandName: p.brand } : null;
}
// 브랜드가 제안을 보낼 수 있게 매장 정보를 올립니다. 연락처는 올리지 않습니다. 실패하면 이유를 돌려줍니다.
async function saveShop() {
  const { biz = {}, shop = {} } = meta();
  try {
    return (await sb.from("shops").upsert({ name: biz.shopName.slice(0, 60), area: (biz.area || "").slice(0, 60), ages: shop.ages || [], price: shop.price || "", styles: shop.style || [] }, { onConflict: "id" })).error;
  } catch (e) { return e; }
}

/* 화면 조각 */
const specLine = (x) => [x.short || x.material, x.weight && `${x.weight}g`].filter(Boolean).join(" ");
// why: 안경 번호마다 추천 (있으면 카드 아래에 이유와 근거)
const cards = (list, why = {}, cls = "") => `<ul class="goods ${cls}">${list.map((x) => `<li><a href="#item/${x.id}">${art(x)}${why[x.id] ? `<em class="fit">${esc(why[x.id].want || "매장에 맞음")}</em>` : ""}<b>${esc(x.name)}</b><span>${esc(brandOf(x.brand)?.name || "")}</span><span>${esc([specLine(x), x.price ? "등급 " + x.price : "도매가 문의"].filter(Boolean).join(", "))}</span></a>${why[x.id] ? `<div class="why-c">${reasonHTML(why[x.id])}</div>` : ""}</li>`).join("")}</ul>`;
const badge = (name, cls = "") => `<span class="mark ${cls}" aria-hidden="true">${firstOf(name)}</span>`;
const sec = (title, more, body, id = "") => `<section class="sec-m"${id ? ` id="${id}" tabindex="-1"` : ""}><div class="sec-h"><h2>${title}</h2>${more}</div>${body}</section>`;
const link = (href, text, cls = "more") => `<a class="${cls}" href="#${href}">${text}</a>`;
const empty = (title, text, buttons = "") => `<div class="empty"><h2>${title}</h2>${text ? `<p>${text}</p>` : ""}${buttons ? `<p class="go">${buttons}</p>` : ""}</div>`;
const pill = (t, cls = "") => `<span class="tag ${cls}">${esc(t)}</span>`;
// 배너형 제목
const ban = (title, line, right = "") => `<section class="ban"><div><h1>${title}</h1>${line ? `<p>${line}</p>` : ""}</div>${right}</section>`;
// 왼쪽 카테고리. 대분류만 보이고 ▾로 펼침. 브랜드관과 상세에서는 접혀 있음
const SIDE = { brands: true, items: true, brand: false, item: false };
const small = () => matchMedia("(max-width: 820px)").matches;
function tree(base, pick) {
  const group = (cats, to) => cats.map((c) => `<details class="cat"${pick[c.k] && base === to ? " open" : ""}><summary>${c.name}</summary><ul>${c.vals.map((v) => `<li><a href="#${esc(addr(to, { [c.k]: v }))}"${base === to && pick[c.k] === v ? ' aria-current="page"' : ""}>${v}</a></li>`).join("")}</ul></details>`).join("");
  const top = (to, t) => `<a class="tree-top" href="#${to}"${base === to && !Object.keys(pick).length ? ' aria-current="page"' : ""}>${t}</a>`;
  return `<nav class="tree" aria-label="카테고리"><div class="tree-h"><span>카테고리</span><button type="button" class="side-btn" data-side aria-expanded="true">닫기</button></div><p class="grp">브랜드</p>${top("brands", "전체 브랜드")}${group(CAT_BRAND, "brands")}<hr><p class="grp">제품</p>${top("items", "전체 제품")}${group(CAT_ITEM, "items")}</nav>`;
}
const side = (base, pick, body) => { const open = SIDE[base] && !small(); return `<div class="with-side${open ? "" : " closed"}"><div class="side-rail"><button type="button" class="side-btn" data-side aria-expanded="false">카테고리 열기</button></div>${tree(base, pick)}<div class="side-main">${body}</div></div>`; };
// 거르기 판. 대분류만 보이고 ▾로 펼침. 고른 값이 있으면 펼쳐 두고 이름 옆에 표시
const filters = (cats, pick, base, extra = {}) => `<div class="filters">${cats.map((c) => `<details class="frow"${pick[c.k] ? " open" : ""}><summary><b>${c.name}</b>${pick[c.k] ? pill(pick[c.k]) : ""}</summary><div class="fbody"><div class="chips">${c.vals.map((v) => `<a class="chip" href="#${esc(addr(base, flip(pick, c.k, v), extra))}"${pick[c.k] === v ? ' aria-current="true"' : ""}>${v}</a>`).join("")}</div>${c.note ? `<p class="peek">${c.note}</p>` : ""}</div></details>`).join("")}</div>`;
const picked = (pick, base, n, extra = {}) => `<p class="picked">${Object.keys(pick).length ? `고른 조건 ${Object.entries(pick).map(([k, v]) => `<a class="chip on" href="#${esc(addr(base, flip(pick, k, v), extra))}" aria-label="${esc(v)} 빼기">${esc(v)}</a>`).join("")}${link(addr(base, {}, extra), "모두 지우기", "clear")}` : "<span></span>"}<span class="peek">${n}</span></p>`;
const tile = (b, smallText) => `<li><a href="#brand/${b.id}">${badge(b.name)}<span><b>${esc(b.name)}</b><small>${smallText}</small></span></a></li>`;
function proposalRow(p, on, t) {
  const asked = askOf(p.itemId), st = asked ? "문의함" : p.seen_at ? "본 제안" : "새 제안";
  return `<li><a class="row${p.id === on ? " sel" : ""}${st === "새 제안" ? " new" : ""}" href="#proposals?${new URLSearchParams({ ...(t ? { t } : {}), p: p.id })}"${p.id === on ? ' aria-current="true"' : ""}>${badge(p.brand)}<span><b>${esc(p.brand)}</b> ${pill(st, st === "새 제안" ? "new" : st === "문의함" ? "ok" : "")}<span class="peek one">${esc(p.item)}, ${esc(p.message.split("\n")[0])}</span></span><small>${dayOf(p.sent_at)}</small></a></li>`;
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
  material: { ok: (x) => /티타늄/.test(x.material || ""), best: (a, b) => a.weight - b.weight, ev: (x) => `소재 ${x.material}`, why: (x) => `소재를 보신다면 ${x.name}의 소재가 ${x.material}입니다.` },
  fit: { ok: (x) => x.weight <= 20, best: (a, b) => a.weight - b.weight, ev: (x) => `무게 ${x.weight}g`, why: (x) => `착용감을 보신다면 ${x.name}의 무게가 ${x.weight}g입니다.` },
  design: { ok: (x) => x.colors >= 3, best: (a, b) => b.colors - a.colors, ev: (x) => `색 ${x.colors}가지`, why: (x) => `디자인을 보신다면 ${x.name}의 색이 ${x.colors}가지입니다.` },
  few: { ok: (x) => x.moq <= 30, best: (a, b) => a.moq - b.moq, ev: (x) => `최소 주문 ${x.moq}장`, why: (x) => `한정 생산이라면 ${x.name}의 최소 주문이 ${x.moq}장입니다.` },
};
function ruleWhy(list) { // 안경 목록에서 매장 기준에 맞는 것. 맞는 기준이 없으면 null
  const hits = meta().shop.style.map((k) => RULE[k] && [k, list.filter(RULE[k].ok).sort(RULE[k].best)[0]]).filter((h) => h && h[1]);
  if (!hits.length) return null;
  return { why: hits.map(([k, x]) => RULE[k].why(x)).join(" "), ev: hits.map(([k, x]) => ({ name: x.name, text: RULE[k].ev(x) })), want: styleName(hits[0][0]), n: hits.length };
}
const aiOn = () => REC.state === "ok" && REC.key === recKey();
const fromAI = (p) => ({ why: p.reason, ev: p.evidence || [], want: p.want || "", ai: true });
function picks() {
  if (!USER || !joined() || !infoDone()) return [];
  if (aiOn()) return REC.picks.map((p) => ({ b: brandOf(p.id), unknown: p.unknown, ...fromAI(p) }));
  return BRANDS.map((b) => ({ b, ...ruleWhy(itemsOf(b.id)) })).filter((x) => x.why).sort((a, b) => b.n - a.n);
}
function itemPicks() {
  if (!USER || !joined() || !infoDone()) return [];
  if (aiOn()) return REC.items.map((p) => ({ x: ITEMS.find((i) => i.id === p.id), ...fromAI(p) }));
  return ITEMS.map((x) => ({ x, ...ruleWhy([x]) })).filter((a) => a.why).sort((a, b) => b.n - a.n || a.x.weight - b.x.weight);
}
// 브랜드+안경 묶음. AI가 고른 묶음이 있으면 그것을, 아니면 추천 브랜드마다 규칙에 맞는 그 브랜드 안경 모두
function setPicks() {
  if (aiOn() && REC.sets.length) return REC.sets.map((p) => ({ b: brandOf(p.id), list: p.items.map((id) => ITEMS.find((i) => i.id === id)), ...fromAI(p) }));
  const fits = itemPicks().map((p) => p.x);
  return picks().map((p) => ({ ...p, list: fits.filter((x) => x.brand === p.b.id) })).filter((x) => x.list.length);
}
const whyOf = (list) => Object.fromEntries(list.map((p) => [p.x.id, p]));
// 근거: 매장 기준과, 이유에 쓴 안경 값
const proof = ({ ev = [], want = "" }) => (ev.length || want ? `<p class="proof">${want ? `<span class="want-tag">매장 기준: ${esc(want)}</span>` : ""}${ev.map((e) => `<span>${esc(e.name)}, ${esc(e.text)}</span>`).join("")}</p>` : "");
const reasonHTML = (p) => `<p class="reason">${esc(p.why)}</p>${proof(p)}`;
const firstLine = (t) => String(t || "").split(/(?<=[.다])\s/)[0];
// 누가 골랐는지
const byLine = () => (aiOn() ? `AI가 매장 정보와 안경 값을 보고 골랐습니다. ${REC.checked ? "검수 AI가 이유를 한 번 더 확인했습니다." : "검수 AI가 확인하지 못했습니다."}` : REC.state === "wait" ? "AI가 더 맞는 곳을 찾는 중입니다. 그동안 정해진 규칙으로 고른 것을 보여 드립니다." : "정해진 규칙으로 골랐습니다.");
// 매장 정보에서 고른 것 (추천 기준)
const wants = () => { const s = meta().shop || {}; return [...AGES.filter(([k]) => (s.ages || []).includes(k)), ...PRICES.filter(([k]) => k === s.price), ...STYLES.filter(([k]) => (s.style || []).includes(k))].map(([, t]) => t); };
const brandRow = (b, fit) => `<a class="b-row" href="#brand/${b.id}"><span class="who">${badge(b.name)}<span><b>${esc(b.name)}</b>${fit ? ` ${pill("매장에 맞음", "new")}` : ""}<span class="tags">${pill(b.origin)}${pill(kindsOf(b.id))}${pill(b.price)}</span></span></span><span class="two">${itemsOf(b.id).slice(0, 2).map((x) => art(x)).join("")}</span><span class="sub sm">브랜드관 보기</span></a>`;

/* 화면 */
const PAGE = {
  home() {
    if (!ITEMS.length) return empty("곧 안경이 올라옵니다");
    const mine = USER && joined(), rec = picks(), mineItems = itemPicks(), n = mine ? newCount() : 0;
    const hero = `<section class="hero"><div><h1>매장에 들일 안경을<br>찾는다면</h1><p>브랜드를 둘러보고 샘플을 문의하세요.</p><p class="acts">${rec.length || mineItems.length ? link("picks", "맞춤 추천 보기", "main") : link("items", "안경 보러 가기", "main")}${link("brands", "브랜드 둘러보기", "sub")}</p></div>${art(ITEMS[0])}</section>`;
    const lift = rec.length ? rec.map((p) => tile(p.b, esc(firstLine(p.why)))) : BRANDS.filter((b) => itemsOf(b.id).length).slice(0, 3).map((b) => tile(b, kindsOf(b.id)));
    const fresh = MD.proposals.filter((p) => !p.seen_at);
    const strip = n ? `<p class="strip"><span><b>새 제안 ${n}개</b>가 도착했습니다. ${esc([...new Set(fresh.map((p) => p.brand))].slice(0, 3).join(", "))}</span>${link("proposals", "받은 제안 보기", "main sm")}</p>`
      : mine && !infoDone() ? `<p class="strip"><span>매장 정보를 적으면 맞는 브랜드와 안경을 추천해 드립니다.</span>${link("my", "적으러 가기", "main sm")}</p>` : "";
    return hero + `<ul class="lift">${lift.join("")}</ul>` + strip
      + (mineItems.length ? sec("맞춤 안경", link("picks", "맞춤 추천 전체"), cards(mineItems.slice(0, 4).map((p) => p.x), whyOf(mineItems))) : "")
      + sec("새로 들어온 안경", link("items", "전체 제품"), cards(ITEMS.slice(0, 8)));
  },
  brands(_, q) {
    const pick = chosen(CAT_BRAND, q), all = BRANDS.filter((b) => itemsOf(b.id).length), list = all.filter((b) => passes(CAT_BRAND, pick, b)), fit = picks().map((x) => x.b.id);
    if (!all.length) return empty("곧 브랜드가 들어옵니다");
    return side("brands", pick, ban("브랜드", `승인한 안경이 있는 브랜드 ${all.length}곳입니다.`, `<div class="ban-art">${art(ITEMS[0])}</div>`) + filters(CAT_BRAND, pick, "brands") + picked(pick, "brands", `${list.length}곳`)
      + (list.length ? list.map((b) => brandRow(b, fit.includes(b.id))).join("") : empty("고른 조건에 맞는 브랜드가 없습니다", "", link("brands", "조건 지우기", "main"))));
  },
  items(_, q) {
    const pick = chosen(CAT_ITEM, q);
    if (!pick.mat && OLD_M[q.get("m")]) pick.mat = OLD_M[q.get("m")];
    const word = (q.get("q") || "").trim().slice(0, 40), low = word.toLowerCase(), extra = word ? { q: word } : {};
    const hit = (...t) => t.some((x) => String(x || "").toLowerCase().includes(low));
    const list = ITEMS.filter((x) => passes(CAT_ITEM, pick, x) && (!low || hit(x.name, x.material, x.short, x.frame, x.use, brandOf(x.brand)?.name)));
    const brands = low ? BRANDS.filter((b) => hit(b.name)) : [], vals = Object.values(pick);
    const title = word ? `'${esc(word)}' 검색 결과` : vals.length === 1 ? esc(vals[0]) : "전체 제품";
    return side("items", pick, ban(title, `안경 ${list.length}개입니다.`, `<div class="ban-art">${art(list[0] || ITEMS[0])}</div>`) + filters(CAT_ITEM, pick, "items", extra) + picked(pick, "items", `${list.length}개`, extra)
      + (brands.length ? `<ul class="tiles">${brands.map((b) => tile(b, "브랜드관 보기")).join("")}</ul>` : "")
      + (list.length ? cards(list) : empty("찾는 안경이 없습니다", "", link("items", "조건 지우기", "main"))));
  },
  picks() {
    if (!infoDone()) return ban("맞춤 추천", "매장 정보에 맞는 브랜드와 안경을 골라 드립니다.") + empty("매장 정보를 적으면 추천해 드립니다", "손님 나이대, 가격대, 손님이 중요하게 보는 것을 적어 주세요.", link("my", "매장 정보 적기", "main"));
    const brands = picks(), items = itemPicks(), sets = setPicks(), shop = esc(meta().biz?.shopName);
    const by = `<p class="ai-by" role="status">${byLine()}</p>`;
    if (!brands.length && !items.length) return ban(`${shop}에 맞춘 추천`, by) + empty("지금은 매장 정보에 맞는 브랜드와 안경이 없습니다", "새 브랜드가 들어오면 다시 찾아 드립니다.", link("my", "매장 정보 고치기", "sub") + link("brands", "브랜드 둘러보기", "main"));
    const crit = `<p class="crit">${wants().map((t) => pill(t)).join("")}</p>`;
    const head = ban(`${shop}에 맞춘 추천`, `매장 정보에 맞는 안경 ${items.length}개와 브랜드 ${brands.length}곳을 찾았습니다.${crit}${by}`, link("my", "기준 고치기", "sub"));
    const top = items.slice(0, 4), cols = top.map((p) => p.x); // 비교 표는 맞는 순서로 4개까지
    const rows = [["맞는 점", (p) => proof(p) || "-"], ["소재", (p) => esc(known(p.x.material))], ["무게", (p) => known(p.x.weight, "g")], ["크기", (p) => (p.x.size ? `${p.x.size.join(" / ")} mm` : "문의")], ["최소 주문", (p) => known(p.x.moq, "장")], ["납기", (p) => known(p.x.lead, p.x.colorNames ? "일" : "영업일")], ["샘플", (p) => esc(known(p.x.sample))]];
    const table = top.length ? sec("나란히 비교", `<span class="peek">맞는 순서로 ${top.length}개</span>`, `<div class="cmp-wrap"><table class="cmp"><thead><tr><td></td>${cols.map((x, i) => `<th scope="col"${i ? "" : ' class="best"'}><span class="rank">${i + 1}위</span><a href="#item/${x.id}">${art(x)}<b>${esc(x.name)}</b></a><small>${esc(brandOf(x.brand)?.name || "")}</small></th>`).join("")}</tr></thead><tbody>${rows.map(([k, f]) => `<tr><th scope="row">${k}</th>${top.map((p, i) => `<td${i ? "" : ' class="best"'}>${f(p)}</td>`).join("")}</tr>`).join("")}<tr><td></td>${cols.map((x, i) => `<td${i ? "" : ' class="best"'}>${askOf(x.id) ? link("my", "문의함", "sub sm") : link(`ask/${x.id}`, "샘플 문의", "main sm")}</td>`).join("")}</tr></tbody></table></div>`) : "";
    const set = (p) => `<li class="set"><div class="who">${badge(p.b.name)}<div><b>${esc(p.b.name)}</b>${reasonHTML(p)}</div></div>${cards(p.list.filter(Boolean))}${link(`brand/${p.b.id}`, "브랜드관 보기", "sub sm")}</li>`;
    const brandCard = (p) => `<li class="bcard"><a href="#brand/${p.b.id}">${badge(p.b.name)}<b>${esc(p.b.name)}</b></a>${reasonHTML(p)}<p class="peek">${esc(p.unknown || "가격대는 아직 모름")}, ${esc(kindsOf(p.b.id))} 안경 ${itemsOf(p.b.id).length}개</p></li>`;
    return head
      + (sets.length ? sec("브랜드와 함께 들일 안경", `<span class="peek">${sets.length}묶음</span>`, `<ul class="rail sets">${sets.map(set).join("")}</ul>`) : "")
      + (items.length ? sec("맞춤 안경", link("items", "전체 제품"), `<div class="rail">${cards(items.map((p) => p.x), whyOf(items))}</div>`) : "")
      + (brands.length ? sec("맞춤 브랜드", link("brands", "브랜드 전체"), `<ul class="rail bc">${brands.map(brandCard).join("")}</ul>`) : "")
      + table;
  },
  brand(id, q) {
    const b = brandOf(id);
    if (!b) return empty("없는 브랜드입니다", "", link("home", "첫 화면으로", "main"));
    const all = itemsOf(id), why = picks().find((x) => x.b.id === id);
    if (!all.length) return side("brand", {}, ban(esc(b.name), "") + empty("지금 볼 수 있는 안경이 없습니다", "", link("brands", "브랜드 목록", "main")));
    const m = matsOf(id).includes(q.get("mat")) ? q.get("mat") : "", list = all.filter((x) => !m || x.material === m);
    const span = (k, unit) => { // 안경마다 다르면 범위로
      const v = [...new Set(all.map((x) => x[k]))];
      if (v.length === 1) return known(v[0], unit);
      return v.includes(undefined) ? "상품마다 다름" : `${Math.min(...v)}~${Math.max(...v)}${unit}`;
    };
    const samples = [...new Set(all.map((x) => x.sample))];
    const about = [["한 줄 소개", b.motto], ["생산지", b.origin], ["주력 소재", kindsOf(id)], ["가격대", b.price], ["시작한 해", b.year && `${b.year}년`], ["시작한 이야기", b.story]].filter(([, v]) => v);
    const nav = `<nav class="bnav" aria-label="브랜드 안"><a href="#brand/${id}"${m ? "" : ' aria-current="true"'}>전체 제품<span>${all.length}</span></a>${matsOf(id).map((t) => `<a class="in" href="#brand/${id}?${new URLSearchParams({ mat: t })}"${m === t ? ' aria-current="true"' : ""}>${esc(t)}<span>${all.filter((x) => x.material === t).length}</span></a>`).join("")}<hr><button type="button" data-jump="b-about">브랜드 소개</button><button type="button" data-jump="b-terms">거래 조건</button></nav>`;
    return side("brand", {}, `<p class="crumb">${link("brands", "브랜드", "")} / ${esc(b.name)}</p>
      <section class="bhero">${badge(b.name, "lg")}<div><h1>${esc(b.name)}</h1><p>${esc(b.motto || `${kindsOf(id)} 안경테를 만듭니다.`)}</p><p class="tags">${[b.origin, kindsOf(id), b.price, ...usesOf(id)].filter(Boolean).map((t) => pill(t)).join("")}</p></div></section>
      ${why ? `<div class="why"><b>추천 이유</b>${reasonHTML(why)}</div>` : ""}
      <div class="binner">${nav}<div>${cards(list, {}, "c3")}
        ${sec("브랜드 소개", "", `<dl class="spec">${about.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`, "b-about")}
        ${sec("거래 조건", "", `<div class="terms"><div><small>최소 주문</small><b>${span("moq", "장")}</b></div><div><small>납기</small><b>${span("lead", all[0].colorNames ? "일" : "영업일")}</b></div><div><small>샘플</small><b>${samples.length === 1 ? esc(known(samples[0])) : "상품마다 다름"}</b></div><div><small>도매가</small><b>문의</b></div></div>`, "b-terms")}</div></div>`);
  },
  item(id, q) {
    const x = findItem(id);
    if (!x) return gone();
    const p = x.real || MD.proposals.find((i) => i.id === q.get("from") && i.itemId === id);
    const from = p ? `<section class="from"><p><b>${esc(x.brandName)}</b>의 제안, ${esc(x.name)}</p><p class="say">${esc(p.message)}</p></section>` : "";
    const buy = `<p class="buy">${askOf(id) ? link("my", "문의했습니다", "sub") : link(`ask/${id}`, "샘플 문의", "main")}</p>`;
    if (x.real) { // 실제로 받은 제안. 자세한 값은 브랜드가 만든 상세페이지에 있음. 다른 주소로 가는 링크는 보여 주지 않음
      const page = p.link?.startsWith(BRAND_WEB) ? `<p class="page"><a class="sub" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">브랜드가 만든 상세페이지 보기</a></p>` : "";
      return `${from}<div class="detail one"><div class="buybox"><p class="by">${esc(x.brandName)}</p><h1>${esc(x.name)}</h1><dl class="spec"><dt>도매가</dt><dd>${esc(x.price ? "등급 " + x.price : "문의")}</dd></dl>${page}${buy}</div></div>`;
    }
    const rest = itemsOf(x.brand).filter((i) => i.id !== id), mine = itemPicks(), rank = mine.findIndex((p) => p.x.id === id), fit = mine[rank];
    const colors = x.colorNames ? (x.colorNames.length ? `<div class="colors names">${x.colorNames.map((c) => `<span>${esc(c)}</span>`).join("")}</div>` : "") : x.colors > 1 ? `<div class="colors" role="group" aria-label="색 고르기">${Array.from({ length: x.colors }, (_, i) => `<button type="button" data-color="${i}" aria-pressed="${!i}">${art(x, i)}C${i + 1}</button>`).join("")}</div>` : "";
    const g = MAT_GROUP[x.material], opt = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : ""); // 분류 값은 있을 때만
    const crumb = `<p class="crumb">${link("items", "제품", "")} / ${x.material ? `${link(addr("items", MAT_GROUP[x.material] || CAT_ITEM[1].vals.includes(x.material) ? { mat: x.material } : {}), esc(x.material), "")} / ` : ""}${esc(x.name)}</p>`;
    const spec = `<dl class="spec">${opt("용도", esc(x.use || ""))}<dt>소재</dt><dd>${g ? `${g}<small>${esc(x.material)}</small>` : esc(known(x.material))}</dd>${opt("테 모양", esc(x.frame || ""))}${opt("림 형태", esc(x.rim || ""))}<dt>크기</dt><dd>${x.size ? `${x.size.join(" / ")} mm<small>렌즈 폭, 코 다리, 다리 길이</small>` : "문의"}</dd><dt>무게</dt><dd>${known(x.weight, "g")}${x.colorNames && (!x.weight || !x.lenses) ? "" : `<small>${x.lenses === "yes" ? "렌즈 포함한 값" : "렌즈 뺀 값"}</small>`}</dd>${opt("색상", x.color ? `${esc(x.color)}${x.colors > 1 ? ` 외 ${x.colors - 1}가지` : ""}` : "")}${opt("생산지", esc(x.origin || ""))}<dt>최소 주문</dt><dd>${known(x.moq, "장")}</dd><dt>납기</dt><dd>${known(x.lead, x.colorNames ? "일" : "영업일")}</dd><dt>샘플</dt><dd>${esc(known(x.sample))}</dd><dt>도매가</dt><dd>문의</dd></dl>`;
    return side("item", {}, `${crumb}${from}<div class="detail"><div><div class="big-art">${art(x)}</div>${colors}${x.photo ? "" : `<p class="peek">사진을 준비하고 있어 그림으로 보여 드립니다. 색은 예시입니다.</p>`}</div>
      <aside class="buybox"><p class="by">${link(`brand/${x.brand}`, esc(x.brandName), "")}</p><h1>${esc(x.name)}</h1>${rank >= 0 ? pill(`맞춤 안경 ${rank + 1}위`, "new") : ""}${fit ? `<div class="why"><b>추천 이유</b>${reasonHTML(fit)}</div>` : ""}${spec}${buy}</aside></div>
      ${sec("상세페이지", "", x.detail ? detailBody(x.detail, x.photos || [], x) : x.colorNames ? `<p class="page"><span class="sub">브랜드가 만든 상세페이지 보기</span></p>` : `<p class="blank">예시 안경이라 아직 상세페이지가 없습니다.</p>`)}${rest.length ? sec("이 브랜드의 다른 안경", link(`brand/${x.brand}`, "브랜드관"), cards(rest)) : ""}`);
  },
  proposals(_, q) {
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
      const acts = !x ? `<span class="peek">볼 수 없는 안경입니다</span>` : `${asked ? link("my", "문의 보기", "sub") : link(`ask/${p.itemId}`, "샘플 문의", "main")}${link(to, "안경 자세히", "sub")}${ex ? link(`brand/${ex.brand}`, "브랜드관", "soft") : ""}`;
      read = `<article class="read"><header>${badge(p.brand, "lg")}<div><h2>${esc(p.brand)}</h2><p class="peek">${dayOf(p.sent_at)}에 보냄</p></div></header><p class="msg">${esc(p.message)}</p><div class="item-box">${ex ? art(ex) : ""}<div><b>${esc(p.item)}</b>${ex ? `<p class="peek">${esc([specLine(ex), `최소 ${known(ex.moq, "장")}`, known(ex.lead, "영업일")].filter(Boolean).join(", "))}</p>` : ""}<p class="acts">${acts}</p></div></div></article>`;
    }
    return head + `<div class="mail"><div class="lst"><nav class="tabs" aria-label="나눠 보기">${tabs.map(([k, name]) => `<a href="#proposals${k ? `?t=${k}` : ""}"${k === t ? ' aria-current="true"' : ""}>${name} ${pick(k).length}</a>`).join("")}</nav><ul>${list.map((x) => proposalRow(x, p?.id, t)).join("")}</ul></div>${read}</div>`;
  },
  ask(id) {
    const x = findItem(id), asked = askOf(id);
    if (!x) return gone();
    const head = ban("샘플 문의", "답을 받을 연락처를 남기면 브랜드가 직접 연락합니다.");
    if (asked) return head + empty(asked.fresh ? "문의를 보냈습니다" : "이미 문의한 안경입니다", x.real ? `${esc(x.brandName)}에서 남기신 연락처로 답을 드립니다.` : "예시 안경이라 실제로 전달되지는 않았습니다.", link("my", "보낸 문의 보기", "main") + link("items", "다른 안경 보기", "sub"));
    const colors = x.real ? `<label class="f">보고 싶은 색 (선택)<input name="color" maxlength="40" placeholder="예: 검정"></label>` : x.colors > 1 ? `<fieldset class="sec"><legend>보고 싶은 색 <small>선택</small></legend>${chipsHTML("color", "radio", Array.from({ length: x.colors }, (_, i) => [`C${i + 1}`, `C${i + 1}`]), [])}</fieldset>` : "";
    const sum = x.real ? `<aside class="card warm">${badge(x.brandName, "lg")}<b class="nm">${esc(x.name)}</b><p class="peek">${esc(x.brandName)}</p><dl class="spec"><dt>샘플</dt><dd>문의</dd></dl></aside>`
      : `<aside class="card warm">${art(x)}<b class="nm">${esc(x.name)}</b><p class="peek">${esc(x.brandName)}</p><dl class="spec"><dt>샘플</dt><dd>${esc(known(x.sample))}</dd><dt>최소 주문</dt><dd>${known(x.moq, "장")}</dd><dt>납기</dt><dd>${known(x.lead, "영업일")}</dd></dl></aside>`;
    return head + `<div class="ask-grid"><div class="auth flat"><div class="auth-card"><form id="ask-form" data-id="${esc(id)}" novalidate>${colors}<label class="f"><span>답을 받을 연락처 ${req}</span><input name="contact" maxlength="80" autocomplete="tel" value="${esc(meta().biz?.phone)}"></label><label class="f">하고 싶은 말 (선택)<textarea name="message" maxlength="300" placeholder="예: 샘플 1장을 먼저 보고 싶습니다"></textarea></label>
      <p class="tell">${x.real ? `안경원 이름과 지역, 적은 연락처가 <b>${esc(x.brandName)}</b>에 전달됩니다.` : "예시 안경입니다. 보내기를 눌러도 실제로 전달되지 않습니다."}</p><button type="submit" class="main">문의 보내기</button></form></div></div>${sum}</div>`;
  },
};

/* 내 매장: 숫자 칸, 보낸 샘플 문의, 받은 제안 (auth.js의 drawMy가 틀을 그림) */
function paintSent() {
  const box = $("#sent");
  if (!box) return;
  const wait = { idle: "불러오는 중입니다.", wait: "불러오는 중입니다.", fail: "불러오지 못했습니다.", none: "문의 기능을 준비하고 있습니다." }[MD.state];
  const stat = $("#my-stats");
  if (stat) stat.innerHTML = [["새 제안", MD.state === "ok" ? newCount() : "-", "hot"], ["맞춤 안경", itemPicks().length], ["맞춤 브랜드", picks().length], ["보낸 샘플 문의", MD.asks.length]].map(([k, v, c]) => `<div class="${c || ""}"><small>${k}</small><b>${v}</b></div>`).join("");
  const row = (a) => `<li>${findItem(a.itemId) && ITEMS.find((i) => i.id === a.itemId) ? art(ITEMS.find((i) => i.id === a.itemId)) : ""}<div><b>${findItem(a.itemId) ? link(`item/${a.itemId}`, esc(a.item), "") : esc(a.item)}</b><p class="peek">${esc(a.brand)}, ${dayOf(a.created_at)}${a.color ? `, ${esc(a.color)}` : ""}</p>${a.message ? `<p class="peek">${esc(a.message)}</p>` : ""}</div>${pill(a.local ? "예시, 전달 안 됨" : a.replied_at ? "브랜드가 답장함" : a.seen_at ? "브랜드가 확인함" : "보냄", a.seen_at || a.replied_at ? "ok" : "")}</li>`;
  box.innerHTML = `<div class="sec-h"><h2>보낸 샘플 문의 ${MD.asks.length || ""}</h2></div>${MD.asks.length ? `<ul class="sent">${MD.asks.map(row).join("")}</ul>` : `<p class="peek">${wait || "아직 보낸 문의가 없습니다."}</p>`}`;
  const props = $("#my-props");
  if (props) props.innerHTML = `<div class="sec-h"><h2>받은 제안</h2>${link("proposals", "모아 보기")}</div>${MD.proposals.length ? `<ul class="plist">${MD.proposals.slice(0, 4).map((p) => `<li><a href="#proposals?p=${esc(p.id)}">${badge(p.brand)}<span><b>${esc(p.brand)}</b> ${askOf(p.itemId) ? pill("문의함", "ok") : p.seen_at ? pill("본 제안") : pill("새 제안", "new")}<small class="peek">${esc(p.item)}, ${dayOf(p.sent_at)}</small></span></a></li>`).join("")}</ul>` : `<p class="peek">${wait || "아직 받은 제안이 없습니다."}</p>`}`;
}
async function sendAsk(form) {
  const id = form.dataset.id, x = findItem(id), f = new FormData(form), me = USER?.id, text = (k) => String(f.get(k) || "").trim();
  const again = (msg) => { note(form, msg, true); form.querySelector("[type=submit]").textContent = "다시 보내기"; };
  if (!x) return note(form, "더는 문의할 수 없는 안경입니다.", true);
  const contact = text("contact");
  if (contact.replace(/\D/g, "").length < 8 && missMail(contact)) { note(form, "답을 받을 연락처를 확인해 주세요. 예: 010-1234-5678", true); return form.elements.contact.focus(); }
  const a = { itemId: id, item: x.name, brand: x.brandName, color: text("color"), message: text("message"), created_at: new Date().toISOString() };
  if (x.real) {
    let e;
    try {
      e = await saveShop() || (await sb.from("inquiries").insert({ maker_id: x.real.maker_id, proposal_id: x.real.id, item_key: x.real.item_key, item: x.name, color: a.color, message: a.message, contact })).error;
    } catch (err) { e = err; }
    if (USER?.id !== me) return; // 보내는 사이에 로그아웃함
    if (["23503", "42501"].includes(e?.code)) return note(form, "더는 문의할 수 없는 안경입니다.", true);
    if (e && e.code !== "23505") return again("보내지 못했습니다. 적은 내용은 그대로 있으니 다시 눌러 주세요."); // 23505: 이미 보냄
  } else {
    a.local = true;
    try { if (!demo) localStorage.setItem(STORE(), JSON.stringify([a, ...localAsks()])); } catch { return again("이 브라우저에 저장하지 못했습니다."); }
  }
  MD.asks = [{ ...a, fresh: true }, ...MD.asks];
  const p = MD.proposals.find((i) => i.itemId === id);
  if (p) see(p);
  paintMall(true);
  scrollTo(0, 0);
}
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
  page.innerHTML = PAGE[base](id, q);
  const w = page.querySelector(".with-side");
  $("#category-toggle")?.setAttribute("aria-expanded", String(!!w && !w.classList.contains("closed")));
}
function paintTop() {
  const mine = USER && joined(), n = mine ? newCount() : 0, name = mine ? meta().biz?.shopName : "";
  $("#who").textContent = name ? `${name}님` : "";
  $("#who").hidden = !name;
  const np = $("#nav-props"); // 상단에서 뺐으면 없음. 받은 제안은 내 매장에서도 봄
  if (np) np.innerHTML = `받은 제안${n ? ` <em>${n}<span class="sr">개 새 제안</span></em>` : ""}`;
  // 제품 위에 마우스를 올리면 펼침 메뉴: 대분류 3개와 맞춤 1위(없으면 새 안경)
  const top1 = itemPicks()[0], first = top1?.x || ITEMS[0];
  $(".mega").innerHTML = CAT_ITEM.slice(0, 3).map((c) => `<div><h3>${c.name}</h3>${c.vals.slice(0, 4).map((v) => `<a href="#${esc(addr("items", { [c.k]: v }))}">${v}</a>`).join("")}<a class="mlink" href="#items">${c.name} 전체</a></div>`).join("")
    + (first ? `<a class="feat" href="#item/${first.id}">${art(first)}<span>${pill(top1 ? "맞춤 1위" : "새로 들어온 안경", "new")}<b>${esc(first.name)}</b><small>${esc([specLine(first), brandOf(first.brand)?.name].filter(Boolean).join(", "))}</small></span></a>` : "");
  const { base, q } = readHash(), at = base === "items" ? (q.get("q") ? "" : "items") : base === "item" ? "items" : base === "brand" ? "brands" : base;
  document.querySelectorAll(".tools a, .cats > a, .cats .has-mega > a").forEach((a) => { if (a.getAttribute("href") === `#${at}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
}
let last = null;
function show() {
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
function startMall() {
  // 큰 분류만 둡니다. 세부(소재, 테 모양 등)는 제품·브랜드 화면의 카테고리와 거르기에서 고릅니다.
  $(".cats").innerHTML = `<a href="#brands">브랜드</a><div class="has-mega"><a href="#items">제품</a><div class="mega"></div></div><a href="#picks">맞춤 추천</a>`;
  $("#foot").innerHTML = demo ? `예시 안경원으로 둘러보는 중입니다. 아무것도 저장하거나 보내지 않습니다. <a href="${esc(location.pathname)}">그만 보기</a>` : `지금 보이는 브랜드와 안경은 모두 지어낸 예시입니다. <a href="?demo">예시 안경원으로 둘러보기</a>`;
  if (demo) USER = DEMO_USER();
  window.addEventListener("hashchange", show);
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
      const w = $(".with-side");
      if (!w) { SIDE.items = true; return go("items"); }
      return w.querySelector(w.classList.contains("closed") ? ".side-rail [data-side]" : ".tree [data-side]")?.click();
    }
    if (b.dataset.side !== undefined) { // 카테고리 열고 닫기. 같은 화면 종류에서는 기억함
      const w = b.closest(".with-side"), shut = w.classList.toggle("closed"), { base } = readHash();
      SIDE[base] = !shut;
      $("#category-toggle")?.setAttribute("aria-expanded", String(!shut));
      w.querySelectorAll("[data-side]").forEach((x) => x.setAttribute("aria-expanded", String(!shut)));
      (shut ? w.querySelector(".side-rail [data-side]") : w.querySelector(".tree [data-side]"))?.focus();
    }
    if (b.dataset.mall) { loadMall(true); paintMall(); }
    if (b.dataset.jump) { const s = $(`#${b.dataset.jump}`); s.scrollIntoView(); s.focus({ preventScroll: true }); }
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
function detailBody(d, photos, x) {
  const bp = d.brand_page || {};
  const tpl = (bp.template || "").split("/").pop() || "default";
  const sp = d.spec || {}, o = d.order || {};
  const img = (i, cls = "") => (photos[i] ? `<figure class="dph ${cls}"><img src="${esc(photos[i])}" alt="제품 사진 ${i + 1}" loading="lazy"></figure>` : "");
  const imgs = (from = 0, cls = "") => photos.slice(from).map((_, k) => img(from + k, cls)).join("");
  const ck = (c, i) => `<div class="ck"><b>0${i + 1}</b><h4>${esc(c.title)}</h4><p>${esc(c.body)}</p></div>`;
  const cks = (bp.checkpoints || []).map(ck).join("");
  const hero = `<div class="pdp-hero">${bp.logo ? `<img class="brand-logo" src="${esc(bp.logo)}" alt="${esc(x?.brand || "")} 로고" loading="lazy">` : ""}<p class="motto">${esc(bp.motto || "")}</p>${bp.quote ? `<p class="quote">${esc(bp.quote)}</p>` : ""}${bp.story ? `<p>${esc(bp.story)}</p>` : ""}</div>`;
  const strip = `<div class="strip">
    <div><small>크기</small><b>${esc(sp["렌즈 폭"] || "")} / ${esc(sp["브릿지"] || "")} / ${esc(sp["다리 길이"] || "")}</b><span>렌즈 폭 / 브릿지 / 다리 길이</span></div>
    <div><small>소재</small><b>${esc(sp["소재(앞)"] || "")}</b><span>다리 ${esc(sp["소재(다리)"] || "")}</span></div>
    <div><small>무게</small><b>${esc(sp["무게"] || "")}</b></div>
    <div><small>색상</small><b>${x?.colorNames?.length ? esc(x.colorNames.join(" · ")) : "문의"}</b></div>
    <div><small>최소 주문</small><b>${esc(o["최소 주문 수량(MOQ)"] || "")}</b><span>납기 ${esc(o["납기"] || "")}</span></div></div>`;
  const dl = (obj) => `<dl class="spec">${Object.entries(obj || {}).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
  const care = `<h3>관리와 보증</h3><p>${esc(d.care || "")}</p>${Object.values(d.policy || {}).length ? `<p>${esc(Object.values(d.policy).join(" · "))}</p>` : ""}<p class="credit">${esc(d.photo_credit || "")}</p>`;
  const lead = `${d.intro ? `<p class="lead">${esc(d.intro)}</p>` : ""}${d.material_note ? `<p>${esc(d.material_note)}</p>` : ""}${d.fit_tip ? `<p class="tip">${esc(d.fit_tip)}</p>` : ""}`;
  const body = {
    // 가온아이: 큰 치수 그림, 띠, 체크포인트 2열, 사진 2열
    c_night_spec: () => `${hero}${specFigure(sp)}${strip}<div class="ck-row">${cks}</div><div class="grid-2">${imgs()}</div>${lead}<h3>사양</h3>${dl(sp)}<h3>주문 정보</h3>${dl(o)}${care}`,
    // 루미나: 사진과 체크포인트를 번갈아 한 줄씩
    d_wear_story: () => `${hero}${(bp.checkpoints || []).map((c, i) => `${img(i, "wide")}<div class="zig">${ck(c, i)}</div>`).join("")}${imgs((bp.checkpoints || []).length, "wide")}${lead}${specFigure(sp)}${strip}<h3>사양</h3>${dl(sp)}<h3>주문 정보</h3>${dl(o)}${care}`,
    // 다솜광학: 왼쪽에 글, 오른쪽 3열 사진 (시스템 느낌)
    a_swiss_mono: () => `${hero}<div class="split"><div class="side">${lead}${specFigure(sp)}${strip}</div><div class="grid-3">${imgs()}</div></div><h3>사양</h3>${dl(sp)}<h3>주문 정보</h3>${dl(o)}${cks ? `<div class="ck-row">${cks}</div>` : ""}${care}`,
    // 모아프레임: 가로로 넘겨 보는 사진 띠, 체크포인트는 알약형
    b_cobalt_pop: () => `${hero}<div class="rail">${imgs()}</div><div class="ck-row">${cks}</div>${lead}${specFigure(sp)}${strip}<h3>사양</h3>${dl(sp)}<h3>주문 정보</h3>${dl(o)}${care}`,
    // 빛결아이: 위쪽이 둥근 사진 2열
    c_atelier: () => `${hero}<div class="grid-2 arch">${imgs()}</div>${lead}${specFigure(sp)}${strip}<div class="ck-row">${cks}</div><h3>사양</h3>${dl(sp)}<h3>주문 정보</h3>${dl(o)}${care}`,
    // 소나무안경: 설계도 타일 (첫 사진은 가로 2칸, 나머지 3열)
    b_blueprint: () => `${hero}<div class="bento-p">${photos.map((_, i) => img(i, i === 0 ? "span2" : "")).join("")}</div>${specFigure(sp)}${strip}<div class="ck-row">${cks}</div>${lead}<h3>사양</h3>${dl(sp)}<h3>주문 정보</h3>${dl(o)}${care}`,
    // 하늘결: 번호 목록 타일 3열
    e_terra_index: () => `${hero}<div class="grid-3 idx">${photos.map((_, i) => `<div class="cell"><b>${String(i + 1).padStart(2, "0")}</b>${img(i)}</div>`).join("")}</div>${(bp.checkpoints || []).map(ck).join("")}${lead}${specFigure(sp)}${strip}<h3>사양</h3>${dl(sp)}<h3>주문 정보</h3>${dl(o)}${care}`,
    // 유채아이웨어: 사진 한 장씩 전체 폭, 그다음 두 장씩
    a_gallery: () => `${hero}${photos.map((_, i) => img(i, i % 3 === 0 ? "wide" : "")).join("")}${lead}${specFigure(sp)}${strip}<h3>사양</h3>${dl(sp)}<h3>주문 정보</h3>${dl(o)}${care}`,
  }[tpl] || (() => `${hero}${imgs()}${lead}${strip}${dl(sp)}${dl(o)}${care}`);
  return `<div class="pdp lay-${esc(tpl)}">${body()}</div>`;
}
