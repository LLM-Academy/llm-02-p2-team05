// 맞춤 추천 > 찾는 안경 카드마다 AI 추천 (B6 shop_picks). 서버: /ai/shop_picks, 저장: shop_picks 표 (apps/server/sql/shop_picks_v1.sql).
// AI는 입력(카드, 매장 정보, EYEON 라인업 안경 값)이 바뀌었을 때와 [다시 추천]에서만 부릅니다. 그 사이에는 저장본을 보여 줍니다 (input_hash).
// AI가 안 되면 서버가 규칙 추천(source=fallback)을 돌려주고, 서버에 닿지 못하면 저장본을 그대로 보여 줍니다. mall.js 다음에 불러옵니다.
const CP = { uid: "", state: "idle", rows: [], hash: "", src: "", checked: false, msg: "", store: null };
const BP = { uid: "", map: null }; // 브랜드 매칭(my_picks) 순위. 점수는 오지 않고 순위·이유 한 줄만 옴. 없으면 null
const CP_KINDS = ["optical", "sun", "blue", "sport"];

const cpHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16) + s.length.toString(16); };
/* 켜진 세부 카드에 전체 조건을 합쳐(mergeWant) 카드마다 한 줄. 세부 카드가 없으면 전체 1장 */
function cpWants() {
  const all = allCard(), cards = itemCards().filter((c) => c.status === "active");
  const list = cards.length ? cards.map((c) => mergeWant(all, c)) : all && all.status !== "off" ? [{ ...all, label: all.label || "매장 전체", spec: all.spec || {} }] : [];
  return list.map((w) => ({ id: w.id, label: String(w.label || "").slice(0, 40), spec: w.spec || {}, priority: w.priority || null, note: String(w.note || "").slice(0, 300) })).slice(0, 7);
}
const cpShop = () => { const { biz = {}, shop = {} } = meta(); return { area: biz.area || "", ages: shop.ages || [], price: shop.price || "", style: shop.style || [] }; };
const cpItems = () => ITEMS.slice(0, 120).map((x) => ({ id: x.id, brand: brandOf(x.brand)?.name || "", name: x.name, kind: CP_KINDS.includes(x.kind) ? x.kind : "", shape: x.frame || "", rim: x.rim || "", material: x.material || "",
  weight: x.weight, colors: x.colors, moq: x.moq, lead: x.lead, sample: x.sample || "" }));
const cpKey = (wants) => cpHash(JSON.stringify([wants.map((w) => [w.id, w.label, w.spec, w.note, w.priority]), cpShop(), ITEMS.map((x) => [x.id, x.material, x.weight, x.colors, x.moq, x.lead, x.frame, x.kind])]));

const cpStore = () => (demo ? { rows: CP.mem || (CP.mem = []), list: async function () { return { data: this.rows.map((r) => ({ ...r })) }; }, replace: async function (rows) { this.rows.splice(0, this.rows.length, ...rows); return {}; } }
  : { list: () => sb.from("shop_picks").select("*").eq("shop_id", USER.id).order("rank"),
      replace: async (rows) => { const d = await sb.from("shop_picks").delete().eq("shop_id", USER.id); if (d.error) return d; return rows.length ? sb.from("shop_picks").insert(rows.map((r) => ({ ...r, shop_id: USER.id }))) : {}; } });

/* 서버 답 → 저장할 줄들 (카드마다 안경 줄, 안경이 없으면 이유 한 줄) */
function cpRows(out, wants, hash, src) {
  const known = new Set(wants.map((w) => w.id)), rows = [];
  for (const r of out.by_want || []) {
    if (!known.has(r.want_id)) continue;
    const base = { want_id: r.want_id, source: src === "ai" ? "ai" : "fallback", checked: !!out.checked, input_hash: hash };
    if ((r.picks || []).length) r.picks.forEach((p, i) => rows.push({ ...base, product_id: String(p.id), rank: i + 1, reason: String(p.reason || "").slice(0, 200), evidence: p.evidence || [], unknown: String(p.unknown || "").slice(0, 120), none_reason: "" }));
    else rows.push({ ...base, product_id: null, rank: null, reason: "", evidence: [], unknown: "", none_reason: String(r.none_reason || "").slice(0, 120) });
  }
  return rows;
}

async function loadCardPicks(force) {
  if (!USER || !joined() || CP.state === "wait") return;
  if (CP.uid !== USER.id) Object.assign(CP, { uid: USER.id, state: "idle", rows: [], hash: "", msg: "", mem: null });
  CP.state = "wait"; CP.msg = ""; paintCardPicks();
  await loadWants();
  const wants = WS.state === "ok" ? cpWants() : [];
  if (!wants.length || !ITEMS.length) { CP.state = WS.state === "none" || WS.state === "fail" ? "fail" : "nowant"; return paintCardPicks(); }
  const hash = cpKey(wants);
  let saved = [];
  try { saved = (await cpStore().list()).data || []; } catch { /* 표가 없으면 저장 없이 보여 줌 */ }
  saved = saved.filter((r) => wants.some((w) => w.id === r.want_id));
  if (!force && saved.length && saved.every((r) => r.input_hash === hash)) { Object.assign(CP, { state: "ok", rows: saved, hash, src: saved[0].source, checked: saved[0].checked }); return paintCardPicks(); }
  try {
    const r = await aiCall("shop_picks", { shop: cpShop(), wants, items: cpItems() });
    const rows = cpRows(r.out || {}, wants, hash, r.source);
    Object.assign(CP, { state: "ok", rows, hash, src: r.source, checked: !!r.out?.checked });
    try { await cpStore().replace(rows); } catch { /* 저장이 안 돼도 이번 화면에는 보임 */ }
  } catch {
    if (saved.length) Object.assign(CP, { state: "ok", rows: saved, hash: saved[0].input_hash, src: saved[0].source, checked: saved[0].checked, msg: "지금은 새로 추천을 받지 못해 저장해 둔 추천을 보여 드립니다." });
    else Object.assign(CP, { state: "fail" });
  }
  paintCardPicks();
}

/* 브랜드가 매칭을 돌려 둔 제품의 순위 (서버 match_results.final 순서). 표나 함수가 없으면 조용히 건너뜀. 데모는 없음 */
async function loadBrandPicks() {
  if (demo || !USER || BP.uid === USER.id) return;
  BP.uid = USER.id;
  try { const r = await sb.rpc("my_picks"); BP.map = r.error ? null : new Map((r.data || []).map((p) => [String(p.product_id), p])); } catch { BP.map = null; }
  if (BP.map) paintCardPicks();
}
const bpOf = (id) => BP.map?.get(String(id));
const bpSort = (rows) => (BP.map ? [...rows].sort((a, b) => (bpOf(a.product_id)?.rank ?? 999) - (bpOf(b.product_id)?.rank ?? 999)) : rows);

// 찾는 안경 카드의 제품 칸에는 매칭 기준 이름만 씁니다 (예: 매칭 기준: 소재, 무게). 근거 문장은 아래 비교표에 있습니다
const criteriaTag = (ev = []) => { const t = [...new Set(ev.map((e) => criterionOf(String(e.text || ""))).filter(Boolean))]; return t.length ? `<p class="proof"><span class="want-tag">매칭 기준: ${t.map((x) => esc(x)).join(", ")}</span></p>` : ""; };
function cardPicksHTML() {
  if (CP.state === "wait" || CP.state === "idle") return `<p class="w-note" role="status">찾는 안경 카드에 맞는 안경을 찾는 중입니다…</p>`;
  if (CP.state === "nowant") return `<p class="w-note">내 매장의 "찾는 안경"을 적으면 카드마다 맞는 안경을 골라 드립니다. <a href="#my">찾는 안경 적으러 가기</a></p>`;
  if (CP.state === "fail") return `<p class="w-note bad">카드별 추천을 불러오지 못했습니다. <button type="button" class="plain" data-cp="again">다시 해 보기</button></p>`;
  const wants = cpWants(), by = (id) => CP.rows.filter((r) => r.want_id === id);
  const body = wants.map((w) => {
    const rows = by(w.id).filter((r) => r.product_id && ITEMS.some((x) => x.id === r.product_id)), none = by(w.id).find((r) => !r.product_id)?.none_reason;
    return `<li class="cp-want">${w.label && w.label !== "매장 전체" ? `<h3>${esc(w.label)}</h3>` : ""}${rows.length ? `<ul class="cp-items">${bpSort(rows).map((r) => { const x = ITEMS.find((i) => i.id === r.product_id);
      return `<li><a href="#item/${esc(x.id)}">${art(x)}<b>${esc(x.name)}</b></a>${criteriaTag(r.evidence)}</li>`; }).join("")}</ul>`
      : `<p class="w-note">${esc(none || "이 카드에 맞는 안경이 아직 없습니다.")}</p>`}</li>`;
  }).join("");
  return `${CP.msg ? `<p class="w-note bad" role="status">${esc(CP.msg)}</p>` : ""}<ul class="cp-list">${body}</ul>`;
}
function paintCardPicks() {
  const el = $("#card-picks"); if (el) el.innerHTML = cardPicksHTML();
  const cs = $("#compare-slot"); if (cs) cs.innerHTML = compareHTML(cardFour()); // 한눈에 비교도 같은 결과에서 채움
}
// mall.js의 맞춤 추천 화면이 부르는 자리. 문자열을 돌려주고 칸은 바로 뒤에 채웁니다.
function cardPicksSlot() {
  if (!USER || !joined()) return "";
  loadBrandPicks();
  setTimeout(() => (CP.state === "idle" || CP.state === "nowant" || CP.state === "fail" || CP.hash !== cpKeySafe() ? loadCardPicks() : paintCardPicks()));
  return `<section class="sec-m cp" id="card-picks-sec"><div class="sec-h cp-head"><h2>매장이 찾는 안경 추천</h2><button type="button" class="sub sm cp-again" data-cp="again"><span aria-hidden="true">↻</span> 다시 추천</button></div><div id="card-picks">${cardPicksHTML()}</div></section>`;
}
const cpKeySafe = () => { try { return WS.state === "ok" && ITEMS.length ? cpKey(cpWants()) : ""; } catch { return ""; } };
document.addEventListener("click", (e) => { const b = e.target.closest("[data-cp]"); if (b && !b.disabled) loadCardPicks(true); });
// 한눈에 비교: "후보 바꾸기" 팝업. 찾는 안경 추천에 나온 안경 가운데 비교할 만큼(최대 4개) 고름
function openCmpPick() {
  const pool = cardPool(), need = Math.min(4, pool.length);
  if (!need) return;
  let d = $("#cmp-dlg");
  if (!d) { d = document.createElement("dialog"); d.id = "cmp-dlg"; d.className = "want-dlg"; document.body.append(d); }
  const cur = new Set(cardFour().map((p) => p.x.id));
  d.innerHTML = `<form id="cmp-form" novalidate><div class="pop-top"><h2>비교할 안경 고르기</h2><button type="button" class="pop-x" data-cmp-close aria-label="닫기">✕</button></div>
    <p class="peek">매장이 찾는 안경 추천에 나온 안경 가운데 ${need}개를 고르세요.</p>
    <ul class="cmp-pick-list">${pool.map((p) => `<li><label><input type="checkbox" name="pid" value="${esc(p.x.id)}"${cur.has(p.x.id) ? " checked" : ""}>${art(p.x)}<span><b>${esc(p.x.name)}</b><small>${esc(brandOf(p.x.brand)?.name || "")}</small></span></label></li>`).join("")}</ul>
    <p class="error" id="cmp-err" role="alert" hidden></p>
    <div class="w-acts"><button type="submit" class="main-btn">적용하기</button></div></form>`;
  const form = d.querySelector("#cmp-form"), boxes = [...form.querySelectorAll('input[name="pid"]')], err = form.querySelector("#cmp-err");
  const sync = () => { const n = boxes.filter((b) => b.checked).length; boxes.forEach((b) => { b.disabled = !b.checked && n >= need; }); };
  boxes.forEach((b) => b.addEventListener("change", () => { err.hidden = true; sync(); }));
  sync();
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const picked = boxes.filter((b) => b.checked).map((b) => b.value);
    if (picked.length !== need) { err.textContent = `${need}개를 골라 주세요.`; err.hidden = false; return; }
    CMP_PICK = picked; d.close();
    const cs = $("#compare-slot"); if (cs) cs.innerHTML = compareHTML(cardFour());
  });
  d.querySelector("[data-cmp-close]").addEventListener("click", () => d.close());
  d.showModal();
}
document.addEventListener("click", (e) => { if (e.target.closest("[data-cmp='pick']")) openCmpPick(); });
