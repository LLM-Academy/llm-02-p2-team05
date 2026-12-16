// 안경원의 "찾는 안경": 매장 전체 1장 + 세부 카드 최대 6장 (shop_wants 표, apps/server/sql/shop_wants_v1.sql).
// 설계: docs/agent/20261215_agent_master_v7.md 1-0절. 세부 카드는 전체를 물려받고 카드에 적은 값이 이깁니다.
// 카드는 저장 단추 없이 바로 저장됩니다 (매장 정보의 [저장하기]와 따로). auth.js 다음에 불러옵니다 (WANT, AGES, PRICES, chipsHTML, esc, $를 씀).
const WANT_MAX = 6;
const WL = Object.fromEntries(WANT.map(([k, , list]) => [k, list])); // 보기 목록: type, shape, rim, material, color, weight, moq, lead, sample
const WANT_CHIPS = ["type", "shape", "rim", "material", "color"];
const STATUS_TEXT = { draft: "초안", active: "켜짐", off: "꺼짐" };
const PRIORITY = [[1, "1순위"], [2, "2순위"], [3, "3순위"]];
const NUM_PICK = [["weight_max", "무게", "weight", "g 이하"], ["moq_max", "최소 주문", "moq", "장 이하"], ["lead_max", "납기", "lead", "일 이하"]];
const nameOf = (list, v) => list.find(([k]) => String(k) === String(v))?.[1] || "";

/* 전체와 카드를 합치는 규칙 (매칭·추천이 같은 규칙을 씁니다): 전체의 공통 조건을 카드에 물려주고, 카드에 값이 있으면 카드가 이김 */
const INHERIT = ["price", "ages", "moq_max", "lead_max", "sample"];
const filled = (v) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== "");
function mergeWant(all, card) {
  const base = all?.spec || {}, own = card?.spec || {};
  const spec = { ...Object.fromEntries(INHERIT.filter((k) => filled(base[k])).map((k) => [k, base[k]])), ...Object.fromEntries(Object.entries(own).filter(([, v]) => filled(v))) };
  if (filled(base.avoid)) spec.avoid = base.avoid; // 피하고 싶은 것은 모든 카드에 적용
  return { ...card, spec, story: all?.story || "" };
}

/* 저장소: 로그인한 안경원은 Supabase, 예시(?demo)는 이 화면 안에만 */
const wantStore = (client, uid) => ({
  list: () => client.from("shop_wants").select("*").eq("shop_id", uid).order("created_at"),
  insert: (row) => client.from("shop_wants").insert({ ...row, shop_id: uid }).select().single(),
  update: (id, row) => client.from("shop_wants").update(row).eq("id", id).select().single(),
  remove: (id) => client.from("shop_wants").delete().eq("id", id),
});
function memWantStore(rows = []) {
  let n = 0;
  const now = () => new Date(Date.now() + n++).toISOString();
  return {
    list: async () => ({ data: rows.map((r) => ({ ...r })) }),
    insert: async (row) => { const r = { id: `m${n + 1}`, visual: {}, ref_photo_ids: [], ref_public: false, created_at: now(), ...row }; rows.push(r); return { data: { ...r } }; },
    update: async (id, row) => { const r = rows.find((x) => x.id === id); Object.assign(r, row); return { data: { ...r } }; },
    remove: async (id) => { rows.splice(rows.findIndex((x) => x.id === id), 1); return {}; },
  };
}
const DEMO_WANTS = () => [
  { id: "d0", level: "all", label: "", spec: { price: "high", ages: ["middle", "senior"], moq_max: 30, sample: "any", avoid: ["너무 화려한 색"] }, story: "중장년 손님이 많고 가벼운 테를 찾아요", note: "", status: "active", source: "chips" },
  { id: "d1", level: "item", label: "가벼운 티타늄 반무테", spec: { type: ["optical"], rim: ["half"], material: ["ti"], weight_max: 18 }, priority: 1, note: "코 자국이 없는 것", status: "active", source: "chips" },
  { id: "d2", level: "item", label: "투명 뿔테", spec: { shape: ["round", "oval"], rim: ["full"], material: ["ac"], color: [] }, priority: 2, ages: [], note: "", status: "active", source: "chips" },
];

const WS = { uid: "", state: "idle", rows: [], store: null, msg: "", bad: false, edit: null }; // state: idle, wait, ok, none(표 없음), fail
const allCard = () => WS.rows.find((r) => r.level === "all") || null;
const itemCards = () => WS.rows.filter((r) => r.level === "item");
const wantErr = (e) => (["PGRST205", "42P01"].includes(e?.code) ? "none" : e?.code === "23503" ? "shop" : e?.code === "23514" || /최대 6장/.test(e?.message || "") ? "max" : "fail");
const WANT_ERR_TEXT = { shop: "먼저 매장 정보(안경원 이름 등)를 저장해 주세요.", max: `세부 카드는 최대 ${WANT_MAX}장입니다. 안 쓰는 카드를 지워 주세요.`, fail: "저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요." };

async function loadWants(force) {
  if (!USER || !joined() || WS.state === "wait") return;
  if (WS.uid !== USER.id) Object.assign(WS, { uid: USER.id, state: "idle", rows: [], store: null, msg: "", edit: null });
  if (WS.state !== "idle" && !force) return;
  const id = USER.id;
  WS.store ||= demo ? memWantStore(DEMO_WANTS()) : sb ? wantStore(sb, id) : null;
  if (!WS.store) return;
  WS.state = "wait";
  let r;
  try { r = await WS.store.list(); } catch (e) { r = { error: e }; }
  if (WS.uid !== id) return; // 기다리는 사이에 다른 사람이 로그인함
  if (r.error) WS.state = wantErr(r.error) === "none" ? "none" : "fail"; else { WS.state = "ok"; WS.rows = r.data || []; }
  paintWants();
}

/* 화면 */
function specText(s = {}) {
  const parts = [...["shape", "rim", "material", "type"].flatMap((k) => (s[k] || []).map((v) => nameOf(WL[k], v))), ...(s.color || []).map((v) => nameOf(WL.color, v)),
    s.weight_max && `${s.weight_max}g 이하`, s.moq_max && `최소 주문 ${s.moq_max}장 이하`, s.lead_max && `납기 ${s.lead_max}일 이하`,
    s.sample && { free: "샘플 무료만", any: "샘플 유료도 OK" }[s.sample], s.price && nameOf(PRICES, s.price), (s.ages || []).length && (s.ages || []).map((v) => nameOf(AGES, v)).join("·")];
  return parts.filter(Boolean).join(" · ");
}
const autoLabel = (s) => ["shape", "rim", "material", "type"].map((k) => nameOf(WL[k], (s[k] || [])[0])).filter(Boolean).join(" ") || "찾는 안경";
function wantCard(r) {
  const on = r.status === "active", draft = r.status === "draft";
  return `<li class="wcard${on ? "" : " is-off"}" data-id="${esc(r.id)}"><div class="wc-top">${r.priority ? `<span class="wc-pri">${r.priority}순위</span>` : ""}<b>${esc(r.label || "찾는 안경")}</b><span class="wc-st ${r.status}">${STATUS_TEXT[r.status] || ""}</span></div>
    <p class="wc-spec">${esc(specText(r.spec)) || "조건 없음"}</p>${r.note ? `<p class="wc-note">${esc(r.note)}</p>` : ""}
    <div class="wc-acts"><button type="button" class="sub sm" data-want="edit:${esc(r.id)}">세부 고치기</button>${draft ? `<button type="button" class="sub sm" data-want="on:${esc(r.id)}">맞아요</button>` : on ? `<button type="button" class="sub sm" data-want="off:${esc(r.id)}">끄기</button>` : `<button type="button" class="sub sm" data-want="on:${esc(r.id)}">켜기</button>`}<button type="button" class="plain" data-want="del:${esc(r.id)}">지우기</button></div></li>`;
}
function wantsHTML() {
  if (WS.state === "none") return `<p class="w-note">찾는 안경 기능을 준비하고 있습니다. 조금만 기다려 주세요.</p>`;
  if (WS.state === "fail") return `<p class="w-note bad">찾는 안경을 불러오지 못했습니다. <button type="button" class="plain" data-want="reload">다시 불러오기</button></p>`;
  if (WS.state !== "ok") return `<p class="w-note" role="status">불러오는 중입니다…</p>`;
  const all = allCard(), cards = itemCards(), full = cards.length >= WANT_MAX;
  return `<p class="w-lead">매장이 찾는 안경을 적어 두면 맞춤 추천과 브랜드 매칭에 씁니다. 카드는 바로 저장됩니다.</p>
    <div class="w-all"><div><h3>전체 <small>모든 안경에 공통인 방향과 조건</small></h3>${all ? `<p class="w-story">${esc(all.story || "")}</p><p class="wc-spec">${esc(specText(all.spec)) || ""}${all.spec?.avoid?.length ? ` · 피하고 싶은 것: ${esc(all.spec.avoid.join(", "))}` : ""}</p>` : `<p class="w-note">아직 없습니다. 매장이 찾는 방향을 한두 문장으로 적어 두세요.</p>`}</div>
      <button type="button" class="sub sm" data-want="all">${all ? "고치기" : "적기"}</button></div>
    <div class="w-items"><h3>세부 <small>${cards.length}/${WANT_MAX}장</small></h3>${cards.length ? `<ul class="wcards">${cards.map(wantCard).join("")}</ul>` : `<p class="w-note">세부 카드가 없으면 전체를 카드 1장처럼 씁니다.</p>`}
      <p class="w-add"><button type="button" class="sub sm" data-want="new"${full ? " disabled" : ""}>+ 안경 더하기: 직접</button> ${typeof aiAddButtons === "function" ? aiAddButtons(full) : ""}${full ? ` <span class="w-note">가득 찼습니다</span>` : ""}</p></div>
    ${WS.msg ? `<p class="${WS.bad ? "error" : "info"}" role="${WS.bad ? "alert" : "status"}">${esc(WS.msg)}</p>` : ""}`;
}
function paintWants() {
  const box = $("#wants-box");
  if (!box) return;
  loadWants();
  box.innerHTML = wantsHTML();
}
// auth.js의 내 매장 화면이 부르는 자리. 화면 문자열을 돌려주고 칸은 바로 뒤에 채웁니다.
function wantsSlot() {
  setTimeout(paintWants);
  return `<section class="card wants" id="my-wants" aria-labelledby="wants-h"><div class="sec-h"><h2 id="wants-h">찾는 안경</h2></div><div id="wants-box"></div></section>`;
}

/* 고치는 창 */
const selHTML = (name, list, cur, blank) => `<select name="${name}" aria-label="${esc(blank)}"><option value="">${esc(blank)}</option>${list.map(([v, t]) => `<option value="${v}"${String(cur) === String(v) ? " selected" : ""}>${t}</option>`).join("")}</select>`;
function wantForm(r) {
  const s = r.spec || {}, isAll = r.level === "all", blank = isAll ? "상관없음" : "전체와 같음";
  const chips = WANT.filter(([k]) => WANT_CHIPS.includes(k)).map(([k, t, list]) => `<div class="want-row"><b>${t}</b>${chipsHTML(`c_${k}`, "checkbox", list, s[k] || [])}</div>`).join("");
  const nums = NUM_PICK.map(([k, t, src, unit]) => `<label class="f"><span>${t}</span>${selHTML(`c_${k}`, WL[src].filter(([v]) => v).map(([v]) => [Number(v), `${v}${unit}`]), s[k], isAll || k !== "weight_max" ? blank : "상관없음")}</label>`);
  const rest = `<label class="f"><span>샘플</span>${selHTML("c_sample", [["free", "무료만"], ["any", "유료도 괜찮음"]], s.sample, blank)}</label>
    <label class="f"><span>가격대</span>${selHTML("c_price", PRICES, s.price, blank)}</label>
    <div class="f"><span>손님 나이대</span>${chipsHTML("c_ages", "checkbox", AGES, s.ages || [])}</div>`;
  const head = isAll ? `<label class="f"><span>매장이 찾는 방향 <small>한두 문장</small></span><textarea name="story" maxlength="300" rows="2" placeholder="예: 중장년 손님이 많고 가벼운 테를 찾아요">${esc(r.story || "")}</textarea></label>`
    : `<label class="f"><span>이름 <small>비우면 고른 값으로 붙입니다</small></span><input name="label" maxlength="40" placeholder="예: 가벼운 티타늄 반무테" value="${esc(r.label || "")}"></label>
       <div class="w-two"><label class="f"><span>우선순위</span>${selHTML("priority", PRIORITY, r.priority, "정하지 않음")}</label><label class="f"><span>들이고 싶은 수량</span><input name="qty" type="number" min="1" max="100000" inputmode="numeric" placeholder="예: 50" value="${esc(r.qty || "")}"></label></div>`;
  const tail = isAll ? `<label class="f"><span>피하고 싶은 것 <small>쉼표로 나눠 5개까지</small></span><input name="avoid" maxlength="100" placeholder="예: 너무 화려한 색, 무거운 테" value="${esc((s.avoid || []).join(", "))}"></label>` : "";
  return `<form id="want-form" class="auth-form" data-level="${r.level}" data-id="${esc(r.id || "")}" novalidate><h2>${isAll ? "찾는 안경 전체" : r.id ? "세부 카드 고치기" : "안경 더하기"}</h2>
    <p class="w-note">${isAll ? "여기 적은 조건은 모든 카드가 물려받습니다. 카드에 따로 적으면 카드 값이 이깁니다." : "이 카드 안에서 고른 값은 \"또는\"입니다. 카드끼리는 섞이지 않습니다."}</p>
    ${head}${isAll ? "" : chips}<div class="w-grid">${nums.join("")}</div>${rest}${tail}
    <label class="f"><span>메모 <small>연락처는 적지 마세요. 브랜드에게 보입니다</small></span><textarea name="note" maxlength="300" rows="2">${esc(r.note || "")}</textarea></label>
    <p class="error" id="want-err" role="alert" hidden></p><div class="w-acts"><button type="button" class="sub" data-want="close">닫기</button><button type="submit" class="main-btn">저장하기</button></div></form>`;
}
function openWant(r) {
  let d = $("#want-dlg");
  if (!d) { d = document.createElement("dialog"); d.id = "want-dlg"; d.className = "want-dlg"; document.body.append(d); d.addEventListener("close", () => { WS.edit = null; }); }
  WS.edit = r;
  d.innerHTML = wantForm(r);
  d.showModal();
}
const closeWant = () => $("#want-dlg")?.close();

/* 읽기·저장 */
function readWantForm(f, level) {
  const spec = {};
  for (const k of WANT_CHIPS) { const v = f.getAll(`c_${k}`); if (v.length) spec[k] = v; }
  const ages = f.getAll("c_ages"); if (ages.length) spec.ages = ages;
  for (const k of ["price", "sample"]) if (f.get(`c_${k}`)) spec[k] = String(f.get(`c_${k}`));
  for (const [k] of NUM_PICK) { const n = parseInt(f.get(`c_${k}`), 10); if (n > 0) spec[k] = n; }
  if (level === "all") { const avoid = String(f.get("avoid") || "").split(/[,\n]/).map((x) => x.trim().slice(0, 20)).filter(Boolean).slice(0, 5); if (avoid.length) spec.avoid = avoid; }
  const qty = parseInt(f.get("qty"), 10), pri = parseInt(f.get("priority"), 10), note = String(f.get("note") || "").trim().slice(0, 300);
  return { spec, note, qty: qty > 0 ? Math.min(qty, 100000) : null, priority: pri >= 1 && pri <= 3 ? pri : null,
    label: String(f.get("label") || "").trim().slice(0, 40), story: String(f.get("story") || "").trim().slice(0, 300) };
}
async function submitWant(form) {
  const { level, id } = form.dataset, v = readWantForm(new FormData(form), level), err = $("#want-err");
  const bad = level === "all" ? (v.story || Object.keys(v.spec).length || v.note ? "" : "방향을 한 줄 적거나 조건을 하나 골라 주세요.")
    : (WANT_CHIPS.some((k) => v.spec[k]) || v.spec.weight_max || v.note ? "" : "종류나 모양, 림, 소재, 색, 무게 가운데 하나는 골라 주세요.");
  const say = (t) => { err.textContent = t; err.hidden = !t; };
  if (bad) return say(bad);
  if (!id && level === "item" && itemCards().length >= WANT_MAX) return say(WANT_ERR_TEXT.max);
  const row = level === "all" ? { spec: v.spec, story: v.story, note: v.note, label: "" }
    : { spec: v.spec, note: v.note, qty: v.qty, priority: v.priority, label: v.label || autoLabel(v.spec) };
  const r = await runWant(() => (id ? WS.store.update(id, row) : WS.store.insert({ level, status: "active", source: "chips", ...row })));
  if (r.error) return say(WANT_ERR_TEXT[wantErr(r.error)] || WANT_ERR_TEXT.fail);
  WS.rows = id ? WS.rows.map((x) => (x.id === id ? r.data : x)) : [...WS.rows, r.data];
  WS.msg = ""; closeWant(); paintWants();
}
async function runWant(fn) { try { return (await fn()) || {}; } catch (e) { return { error: e }; } }
async function actWant(act) {
  const [what, id] = act.split(":"), row = WS.rows.find((x) => x.id === id);
  if (what === "close") return closeWant();
  if (what === "reload") return loadWants(true);
  if (what === "all") return openWant(allCard() || { level: "all", spec: {} });
  if (what === "new") return itemCards().length >= WANT_MAX ? null : openWant({ level: "item", spec: {} });
  if (what === "edit" && row) return openWant(row);
  if (!row) return;
  if (what === "del" && !confirm(`"${row.label || "이 카드"}"를 지울까요?`)) return;
  const r = await runWant(() => (what === "del" ? WS.store.remove(id) : WS.store.update(id, { status: what === "on" ? "active" : "off" })));
  if (r.error) { WS.msg = WANT_ERR_TEXT.fail; WS.bad = true; } else { WS.msg = ""; WS.rows = what === "del" ? WS.rows.filter((x) => x.id !== id) : WS.rows.map((x) => (x.id === id ? r.data : x)); }
  paintWants();
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-want]"); if (b && !b.disabled) actWant(b.dataset.want); });
document.addEventListener("submit", (e) => {
  if (e.target.id !== "want-form") return;
  e.preventDefault();
  const b = e.target.querySelector("[type=submit]");
  if (b.disabled) return;
  b.disabled = true;
  submitWant(e.target).finally(() => { b.disabled = false; });
});
