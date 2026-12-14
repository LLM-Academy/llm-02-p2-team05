// 안경원 도매몰 화면. 기획서: docs/plan/flow/20261211_optical_mall_screens_v1.html
// 로그인과 내 페이지는 auth.js, 어느 화면을 보여 줄지는 auth.js의 gate()가 정합니다.
// 받은 제안과 샘플 문의는 Supabase 표(apps/server/sql/proposals_v1.sql)를 씁니다. 남이 적은 글은 모두 esc()를 거칩니다.
const brandOf = (id) => BRANDS.find((b) => b.id === id);
const itemsOf = (id) => ITEMS.filter((x) => x.brand === id);
const groupName = (k) => MATERIALS.find(([v]) => v === k)?.[1];
const known = (v, unit = "") => (v === undefined || v === "" ? "문의" : `${v}${unit}`);
const dayOf = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("ko-KR", { month: "long", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };
const firstOf = (name) => esc([...String(name).replace(/^예시 공장 /, "")][0] || "");

/* 안경 그림. 예시 안경은 사진이 없어 그림으로 보여 줍니다. */
const SHADES = ["#2b2a28", "#8a6a3b", "#4a5a6b", "#7b3f35", "#5c6b4f"];
const LENS = { round: `<circle cx="62" cy="62" r="31"/>`, square: `<rect x="26" y="36" width="72" height="52" rx="9"/>`, oval: `<rect x="28" y="40" width="68" height="44" rx="22"/>`, boston: `<path d="M34 36q28-7 56 0q10 2 6 18q-6 36-34 36t-34-36q-4-16 6-18z"/>`, half: `<path d="M26 56q0-20 20-20h32q20 0 20 20"/><path class="thin" d="M26 56q0 34 36 34t36-34"/>` };
const art = (x, color = 0) => x.photo ? `<img class="art" src="${esc(x.photo)}" alt="">` : `<svg class="art" viewBox="0 0 240 124" style="--c:${SHADES[color % SHADES.length]}" aria-hidden="true">${LENS[x.shape]}<g transform="translate(240 0) scale(-1 1)">${LENS[x.shape]}</g><path d="M96 54q24-16 48 0M28 48L10 40M212 48l18-8"/></svg>`;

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
// why: 안경 번호마다 추천 (있으면 카드 아래에 이유와 근거)
const cards = (list, why = {}) => `<ul class="goods">${list.map((x) => `<li><a href="#item/${x.id}">${art(x)}<b>${esc(x.name)}</b><span>${esc(brandOf(x.brand).name)}</span><span>${esc([x.short || x.material, x.weight && `${x.weight}g`].filter(Boolean).join(", "))}</span><span class="price">도매가 문의</span></a>${why[x.id] ? `<div class="fit">${reasonHTML(why[x.id])}</div>` : ""}</li>`).join("")}</ul>`;
const badge = (name) => `<span class="mark" aria-hidden="true">${firstOf(name)}</span>`;
const kindsOf = (id) => [...new Set(itemsOf(id).map((x) => x.short || x.material))].join("·");
const sec = (title, more, body) => `<section class="sec-m"><div class="sec-h"><h2>${title}</h2>${more}</div>${body}</section>`;
const link = (href, text, cls = "more") => `<a class="${cls}" href="#${href}">${text}</a>`;
const empty = (title, text, buttons = "") => `<div class="empty"><h2>${title}</h2>${text ? `<p>${text}</p>` : ""}${buttons ? `<p class="go">${buttons}</p>` : ""}</div>`;
const tile = (b, small) => `<li><a href="#brand/${b.id}">${badge(b.name)}<span><b>${esc(b.name)}</b><small>${small}</small></span></a></li>`;
function proposalRow(p) {
  const asked = askOf(p.itemId), st = asked ? "문의한 제안" : p.seen_at ? "본 제안" : "새 제안";
  const act = !findItem(p.itemId) ? `<span class="state">볼 수 없는 안경</span>` : asked ? link("my", "문의 보기", "sub") : link(p.maker_id ? `item/${p.id}` : `item/${p.itemId}?from=${p.id}`, "제안 보기", "sub");
  return `<li class="${st === "새 제안" ? "new" : ""}">${badge(p.brand)}<div><b>${esc(p.brand)}</b> <span class="state">${st}</span><p>${esc(p.item)}</p><p class="peek">${esc(p.message.split("\n")[0])}</p></div><span class="day">${dayOf(p.sent_at)}</span>${act}</li>`;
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
// 규칙: 매장 기준마다 맞는 안경 값. best: 여러 안경 가운데 가장 맞는 것
const RULE = {
  material: { ok: (x) => x.group === "titanium", best: (a, b) => a.weight - b.weight, ev: (x) => `소재 ${x.material}`, why: (x) => `소재를 보신다면 ${x.name}의 소재가 ${x.material}입니다.` },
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
  return ITEMS.map((x) => ({ x, ...ruleWhy([x]) })).filter((a) => a.why).sort((a, b) => b.n - a.n);
}
// 브랜드+안경 묶음. AI가 고른 묶음이 있으면 그것을, 아니면 추천 브랜드마다 규칙에 맞는 그 브랜드 안경 모두.
function setPicks() {
  if (aiOn() && REC.sets.length) return REC.sets.map((p) => ({ b: brandOf(p.id), list: p.items.map((id) => ITEMS.find((i) => i.id === id)), ...fromAI(p) }));
  const fits = itemPicks().map((p) => p.x);
  return picks().map((p) => ({ ...p, list: fits.filter((x) => x.brand === p.b.id) })).filter((x) => x.list.length);
}
const whyOf = (list) => Object.fromEntries(list.map((p) => [p.x.id, p]));
// 근거: 매장 기준과, 이유에 쓴 안경 값
const proof = ({ ev = [], want = "" }) => (ev.length || want ? `<p class="proof">${want ? `<span class="want-tag">매장 기준: ${esc(want)}</span>` : ""}${ev.map((e) => `<span>${esc(e.name)} · ${esc(e.text)}</span>`).join("")}</p>` : "");
const reasonHTML = (p) => `<p class="reason">${esc(p.why)}</p>${proof(p)}`;
// 추천 묶음은 세 가지로 나눠 봅니다: 브랜드+안경(기본), 브랜드, 안경
const REC_TABS = [["set", "브랜드+안경"], ["brand", "브랜드"], ["item", "안경"]];
function pickHTML(tab) {
  const list = picks();
  const fits = itemPicks(), sets = setPicks();
  if (!list.length && !fits.length && !sets.length) return "";
  const fallback = sets.length ? "set" : list.length ? "brand" : "item";
  const t = REC_TABS.some(([k]) => k === tab) ? tab : fallback;
  const count = { set: sets.length, brand: list.length, item: fits.length }; // 개수는 정하지 않고 맞는 만큼
  const s = meta().shop, want = [...AGES.filter(([k]) => s.ages.includes(k)), ...PRICES.filter(([k]) => k === s.price), ...STYLES.filter(([k]) => s.style.includes(k))].map(([, x]) => x).join(", ");
  const by = aiOn() ? `AI가 매장 정보와 안경 값을 보고 골랐습니다. ${REC.checked ? "검수 AI가 이유를 한 번 더 확인했고, " : "검수 AI가 확인하지 못했습니다. "}이유 아래에 근거가 된 값이 있습니다` : REC.state === "wait" ? "AI가 더 맞는 곳을 찾는 중입니다" : "정해진 규칙으로 골랐습니다";
  const head = (p, more = "") => `<div class="who">${badge(p.b.name)}<div><h2>${esc(p.b.name)}</h2>${reasonHTML(p)}${more}</div></div>`;
  const body = {
    set: () => (!sets.length ? `<p class="blank">함께 들일 묶음을 찾지 못했습니다.</p>` : `<div class="pick-list">${sets.map((p) => `<article>${head(p)}${cards(p.list)}${link(`brand/${p.b.id}`, "브랜드관 보기", "sub")}</article>`).join("")}</div>`),
    brand: () => `<div class="pick-list">${list.map((p) => `<article>${head(p, `<p class="peek">${esc(p.unknown || "가격대는 아직 모름")} · ${kindsOf(p.b.id)} 안경 ${itemsOf(p.b.id).length}개</p>`)}${link(`brand/${p.b.id}`, "브랜드관 보기", "sub")}</article>`).join("")}</div>`,
    item: () => (fits.length ? cards(fits.map((p) => p.x), whyOf(fits)) : `<p class="blank">맞는 안경을 찾지 못했습니다.</p>`),
  }[t]();
  return `<section class="picks"><h1>${esc(meta().biz?.shopName)}에 맞는 추천</h1><a class="want" href="#my">${esc(want)} 기준. 고치기</a><p class="ai-by" role="status">${by}</p>
    <nav class="filter rec-tabs" aria-label="추천 나눠 보기">${REC_TABS.map(([k, x]) => `<a href="#home?r=${k}"${k === t ? ' aria-current="true"' : ""}>${x} ${count[k]}</a>`).join("")}</nav>${body}</section>`;
}

/* 화면 */
const PAGE = {
  home(_, q) {
    if (!ITEMS.length) return empty("곧 안경이 올라옵니다");
    const mine = USER && joined(), rec = pickHTML(q.get("r")), fresh = mine ? MD.proposals.filter((p) => !p.seen_at).slice(0, 3) : [];
    const hero = `<section class="hero"><div><h1>매장에 들일 안경을<br>찾는다면</h1><p>브랜드를 둘러보고 샘플을 문의하세요</p>${link("items", "안경 보러 가기", "main")}</div>${art(ITEMS[0], 1)}</section>`;
    const fill = mine && !infoDone() ? `<p class="strip"><span>매장 정보를 적으면 브랜드를 추천해 드립니다.</span>${link("my", "적으러 가기", "sub")}</p>` : "";
    const props = fresh.length ? sec(`새로 들어온 제안 ${newCount()}`, link("proposals", "모아 보기"), `<ul class="props">${fresh.map(proposalRow).join("")}</ul>`) : "";
    const brands = rec ? "" : sec("입점 브랜드", link("brands", "전체 보기"), `<ul class="tiles">${BRANDS.filter((b) => itemsOf(b.id).length).slice(0, 6).map((b) => tile(b, kindsOf(b.id))).join("")}</ul>`);
    return (rec || hero) + fill + props + brands + sec("새로 들어온 안경", link("items", "전체 보기"), cards(ITEMS.slice(0, 8)));
  },
  items(_, q) {
    const m = groupName(q.get("m")) ? q.get("m") : "", word = (q.get("q") || "").trim().slice(0, 40), low = word.toLowerCase();
    const hit = (...t) => t.some((x) => (x || "").toLowerCase().includes(low));
    const list = ITEMS.filter((x) => (!m || x.group === m) && (!low || hit(x.name, x.material, groupName(x.group), brandOf(x.brand).name)));
    const brands = low ? BRANDS.filter((b) => hit(b.name)) : [];
    const address = (k) => { const s = new URLSearchParams({ ...(k ? { m: k } : {}), ...(word ? { q: word } : {}) }).toString(); return `items${s ? `?${s}` : ""}`; };
    return `<h1>${word ? `'${esc(word)}' 검색 결과` : groupName(m) || "전체 상품"} <small>${list.length}개</small></h1><nav class="filter" aria-label="소재로 거르기">${[["", "전체"], ...MATERIALS].map(([k, t]) => `<a href="#${esc(address(k))}"${k === m ? ' aria-current="true"' : ""}>${t}</a>`).join("")}</nav>
      ${brands.length ? `<ul class="tiles">${brands.map((b) => tile(b, "브랜드관 보기")).join("")}</ul>` : ""}${list.length ? cards(list) : empty("찾는 안경이 없습니다", "", link("items", "전체 보기", "main"))}`;
  },
  brands() {
    const list = BRANDS.filter((b) => itemsOf(b.id).length);
    return list.length ? `<h1>브랜드관 <small>${list.length}곳</small></h1>${list.map((b) => `<section class="b-row"><a class="who" href="#brand/${b.id}">${badge(b.name)}<span><b>${esc(b.name)}</b><small>${kindsOf(b.id)}</small></span></a>${cards(itemsOf(b.id).slice(0, 2))}</section>`).join("")}` : empty("곧 브랜드가 들어옵니다");
  },
  brand(id) {
    const b = brandOf(id);
    if (!b) return empty("없는 브랜드입니다", "", link("home", "첫 화면으로", "main"));
    const list = itemsOf(id), why = picks().find((x) => x.b.id === id);
    if (!list.length) return `<h1>${esc(b.name)}</h1>${empty("지금 볼 수 있는 안경이 없습니다", "", link("brands", "브랜드 목록", "main"))}`;
    const span = (k, unit) => { // 안경마다 다르면 범위로
      const v = [...new Set(list.map((x) => x[k]))];
      if (v.length === 1) return known(v[0], unit);
      return v.includes(undefined) ? "상품마다 다름" : `${Math.min(...v)}~${Math.max(...v)}${unit}`;
    };
    const samples = [...new Set(list.map((x) => x.sample))];
    const about = [["한 줄 소개", b.motto], ["시작한 해", b.year && `${b.year}년`], ["시작한 이야기", b.story]].filter(([, v]) => v);
    return `<header class="who big">${badge(b.name)}<div><h1>${esc(b.name)}</h1><p>${kindsOf(id)} 안경테</p>${why ? `<div class="why"><b>추천 이유</b>${reasonHTML(why)}</div>` : ""}</div></header>
      <nav class="filter" aria-label="브랜드관 안에서 이동"><button type="button" data-jump="b-about">브랜드 소개</button><button type="button" data-jump="b-items">안경 ${list.length}</button><button type="button" data-jump="b-terms">거래 조건</button></nav>
      <section class="b-about" id="b-about" tabindex="-1">${art(list[0])}<div><h2>브랜드 소개</h2>${about.length ? `<dl class="spec">${about.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : `<p>${kindsOf(id)} 안경테를 만듭니다.</p>`}</div></section>
      <section class="sec-m" id="b-items" tabindex="-1"><h2>안경</h2>${cards(list)}</section>
      <section class="sec-m" id="b-terms" tabindex="-1"><h2>거래 조건</h2><dl class="spec"><dt>최소 주문</dt><dd>${span("moq", "장")}</dd><dt>납기</dt><dd>${span("lead", list[0].colorNames ? "일" : "영업일")}</dd><dt>샘플</dt><dd>${samples.length === 1 ? known(samples[0]) : "상품마다 다름"}</dd><dt>도매가</dt><dd>문의</dd></dl></section>`;
  },
  item(id, q) {
    const x = findItem(id);
    if (!x) return gone();
    const p = x.real || MD.proposals.find((i) => i.id === q.get("from") && i.itemId === id);
    const from = p ? `<section class="from"><p><b>${esc(x.brandName)}</b>의 제안 · ${esc(x.name)}</p><p class="say">${esc(p.message)}</p></section>` : "";
    const buy = `<p class="buy">${askOf(id) ? link("my", "문의했습니다", "sub") : link(`ask/${id}`, "샘플 문의", "main")}</p>`;
    if (x.real) { // 실제로 받은 제안. 자세한 값은 브랜드가 만든 상세페이지에 있음. 다른 주소로 가는 링크는 보여 주지 않음
      const page = p.link?.startsWith(BRAND_WEB) ? `<p class="page"><a class="sub" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">브랜드가 만든 상세페이지 보기</a></p>` : "";
      return `${from}<div class="detail one"><div><p class="by">${esc(x.brandName)}</p><h1>${esc(x.name)}</h1><dl class="spec"><dt>도매가</dt><dd>문의</dd></dl>${page}${buy}</div></div>`;
    }
    const rest = itemsOf(x.brand).filter((i) => i.id !== id), fit = itemPicks().find((p) => p.x.id === id);
    const colors = x.colorNames ? (x.colorNames.length ? `<div class="colors names">${x.colorNames.map((c) => `<span>${esc(c)}</span>`).join("")}</div>` : "") : x.colors > 1 ? `<div class="colors" role="group" aria-label="색 고르기">${Array.from({ length: x.colors }, (_, i) => `<button type="button" data-color="${i}" aria-pressed="${!i}">${art(x, i)}C${i + 1}</button>`).join("")}</div>` : "";
    return `${from}<div class="detail"><div><div class="big-art">${art(x)}</div>${colors}${x.photo ? "" : `<p class="peek">사진을 준비하고 있어 그림으로 보여 드립니다. 색은 예시입니다.</p>`}</div>
      <div><p class="by">${link(`brand/${x.brand}`, esc(x.brandName))}</p><h1>${esc(x.name)}</h1>${fit ? `<div class="why"><b>추천 이유</b>${reasonHTML(fit)}</div>` : ""}<dl class="spec"><dt>크기</dt><dd>${x.size ? `${x.size.join(" / ")} mm<small>렌즈 폭 / 코 다리 / 다리 길이</small>` : "문의"}</dd><dt>무게</dt><dd>${known(x.weight, "g")}${x.colorNames && (!x.weight || !x.lenses) ? "" : `<small>${x.lenses === "yes" ? "렌즈 포함한 값" : "렌즈 뺀 값"}</small>`}</dd><dt>소재</dt><dd>${esc(known(x.material))}</dd><dt>최소 주문</dt><dd>${known(x.moq, "장")}</dd><dt>납기</dt><dd>${known(x.lead, x.colorNames ? "일" : "영업일")}</dd><dt>샘플</dt><dd>${known(x.sample)}</dd><dt>도매가</dt><dd>문의</dd></dl>${buy}</div></div>
      ${sec("브랜드가 만든 상세페이지", "", x.colorNames ? `<p class="page"><span class="sub">브랜드가 만든 상세페이지 보기</span></p>` : `<p class="blank">예시 안경이라 아직 상세페이지가 없습니다.</p>`)}${rest.length ? sec("이 브랜드의 다른 안경", "", cards(rest)) : ""}`;
  },
  proposals(_, q) {
    const w = waiting();
    if (w) return `<h1>받은 제안</h1>${w}`;
    if (!MD.proposals.length) return `<h1>받은 제안</h1>${empty("아직 받은 제안이 없습니다", "내 페이지를 저장해 두면 브랜드가 제안을 보낼 수 있습니다.", link("brands", "브랜드 둘러보기", "main"))}`;
    const kind = (p) => (askOf(p.itemId) ? "asked" : p.seen_at ? "seen" : "new"), rank = (p) => (p.seen_at ? 1 : 0);
    const tabs = [["", "전체"], ["new", "새 제안"], ["seen", "본 제안"], ["asked", "문의한 제안"]], t = tabs.some(([k]) => k === q.get("t")) ? q.get("t") : "";
    const pick = (k) => MD.proposals.filter((p) => !k || kind(p) === k), list = pick(t).sort((a, b) => rank(a) - rank(b) || b.sent_at.localeCompare(a.sent_at));
    return `<h1>받은 제안</h1><nav class="filter" aria-label="나눠 보기">${tabs.map(([k, n]) => `<a href="#proposals${k ? `?t=${k}` : ""}"${k === t ? ' aria-current="true"' : ""}>${n} ${pick(k).length}</a>`).join("")}</nav>${list.length ? `<ul class="props">${list.map(proposalRow).join("")}</ul>` : `<p class="blank">해당하는 제안이 없습니다.</p>`}`;
  },
  ask(id) {
    const x = findItem(id), asked = askOf(id);
    if (!x) return gone();
    if (asked) return empty(asked.fresh ? "문의를 보냈습니다" : "이미 문의한 안경입니다", x.real ? `${esc(x.brandName)}에서 남기신 연락처로 답을 드립니다.` : "예시 안경이라 실제로 전달되지는 않았습니다.", link("my", "보낸 문의 보기", "main") + link("items", "다른 안경 보기", "sub"));
    const colors = x.real ? `<label class="f">보고 싶은 색 (선택)<input name="color" maxlength="40" placeholder="예: 검정"></label>` : x.colors > 1 ? `<fieldset class="sec"><legend>보고 싶은 색 <small>선택</small></legend>${chipsHTML("color", "radio", Array.from({ length: x.colors }, (_, i) => [`C${i + 1}`, `C${i + 1}`]), [])}</fieldset>` : "";
    return `<div class="auth flat"><div class="auth-card login-card"><h1>샘플 문의</h1><div class="what">${x.real ? badge(x.brandName) : art(x)}<div><b>${esc(x.name)}</b><p>${esc(x.brandName)} · 샘플 ${x.real ? "조건은 문의" : known(x.sample)}</p></div></div>
      <form id="ask-form" data-id="${esc(id)}" novalidate>${colors}<label class="f"><span>답을 받을 연락처 ${req}</span><input name="contact" maxlength="80" autocomplete="tel" value="${esc(meta().biz?.phone)}"></label><label class="f">하고 싶은 말 (선택)<textarea name="message" maxlength="300" placeholder="예: 샘플 1장을 먼저 보고 싶습니다"></textarea></label>
      <p class="tell">${x.real ? `안경원 이름과 지역, 적은 연락처가 <b>${esc(x.brandName)}</b>에 전달됩니다.` : "예시 안경입니다. 보내기를 눌러도 실제로 전달되지 않습니다."}</p><button type="submit" class="main">문의 보내기</button></form></div></div>`;
  },
};

/* 보낸 문의 (내 페이지) */
function paintSent() {
  const box = $("#sent");
  if (!box) return;
  const row = (a) => `<li><div><b>${findItem(a.itemId) ? link(`item/${a.itemId}`, esc(a.item), "") : esc(a.item)}</b><p>${esc(a.brand)}, ${dayOf(a.created_at)}${a.color ? `, ${esc(a.color)}` : ""}</p>${a.message ? `<p>${esc(a.message)}</p>` : ""}</div><span class="state">${a.local ? "예시, 전달 안 됨" : a.replied_at ? "브랜드가 답장함" : a.seen_at ? "브랜드가 확인함" : "보냄"}</span></li>`;
  box.innerHTML = `<h2>보낸 샘플 문의 ${MD.asks.length || ""}</h2>${MD.asks.length ? `<ul class="sent">${MD.asks.map(row).join("")}</ul>` : `<p>${{ idle: "불러오는 중입니다.", wait: "불러오는 중입니다.", fail: "불러오지 못했습니다.", none: "문의 기능을 준비하고 있습니다." }[MD.state] || "아직 보낸 문의가 없습니다."}</p>`}`;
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
  const p = base === "item" && MD.proposals.find((x) => x.id === (q.get("from") || id));
  if (p) see(p);
  page.innerHTML = PAGE[base](id, q);
}
function paintTop() {
  const mine = USER && joined(), n = mine ? newCount() : 0, name = mine ? meta().biz?.shopName : "";
  $("#who").textContent = name ? `${name}님` : "";
  $("#who").hidden = !name;
  $("#nav-props").innerHTML = `받은 제안${n ? ` <em>${n}<span class="sr">개 새 제안</span></em>` : ""}`;
  const { base, q } = readHash(), at = base === "items" ? (q.get("q") ? "" : `items${q.get("m") ? `?m=${q.get("m")}` : ""}`) : base === "brand" ? "brands" : base;
  document.querySelectorAll(".tools a, .cats a").forEach((a) => { if (a.getAttribute("href") === `#${at}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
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
  $(".cats").innerHTML = [["items", "전체 상품"], ["brands", "브랜드관"], ...MATERIALS.map(([k, t]) => [`items?m=${k}`, t])].map(([h, t]) => `<a href="#${h}">${t}</a>`).join("");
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
    const b = e.target.closest("[data-mall], [data-jump], [data-color]");
    if (!b) return;
    if (b.dataset.mall) { loadMall(true); paintMall(); }
    if (b.dataset.jump) { const s = $(`#${b.dataset.jump}`); s.scrollIntoView(); s.focus({ preventScroll: true }); }
    if (b.dataset.color) { $(".big-art").innerHTML = art(findItem(readHash().id), Number(b.dataset.color)); b.parentNode.querySelectorAll("button").forEach((c) => c.setAttribute("aria-pressed", c === b)); }
  });
  startAuth();
  paintUser();
  show();
}
startMall();
