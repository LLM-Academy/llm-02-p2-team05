// 그룹으로 만들기: 승인한 안경원 그룹 하나에 맞춘 카탈로그 한 권을 만들고 승인합니다. (맞춤 메일 기능은 없어졌습니다. 보내기는 카탈로그 저장 뒤의 "안경원에 보내기"가 합니다.)
// 서버 /ai/group/{list,catalog,promo/approve} (apps/server/src/agent/promo.py, sql/promo_v1.sql). 카탈로그 화면(catalog.js) 아래쪽 칸에 붙습니다.
// 순서는 사람이 누릅니다: 카탈로그 만들기 → 카탈로그 승인.
// PDF는 웹 카탈로그 링크 화면의 "PDF로 저장·인쇄"로 만듭니다 (서버는 PDF 파일을 만들지 않음).
const PGRP = { groups: null, setId: null, gid: "", doc: null, busy: "", err: "", done: "", approved: { catalog: false } };
const pgOn = () => !demo && !!sb && !!USER && role() === "maker" && AI.text;
const pgLocal = (sid) => DB.items.find((p) => mlId(p) === sid);
const pgPost = (path, body) => callAI("group/" + path, body);

async function pgLoad() {
  if (PGRP.groups !== null) return;
  PGRP.groups = [];
  try { const out = await pgPost("list", {}); PGRP.groups = out.groups; PGRP.setId = out.set_id || null; if (!PGRP.groups.some((x) => x.id === PGRP.gid)) PGRP.gid = PGRP.groups.find((x) => x.id === catNow().group)?.id || PGRP.groups[0]?.id || ""; } catch (e) { PGRP.err = e.message; }
  if (view === "cata") catPaint(); else if (!ED.text && !ED.busy) render(); // 상세페이지의 그룹 고르기도 씁니다 (kinds.js)
}
async function pgRun(label, fn) {
  PGRP.busy = label; PGRP.err = ""; PGRP.done = ""; catPaint();
  try { await fn(); } catch (e) { PGRP.err = e.message || "처리하지 못했습니다. 다시 해 주세요."; }
  PGRP.busy = ""; catPaint();
}
// 서버가 만든 그룹 카탈로그(글, 디자인, 담은 제품 순서)를 지금 카탈로그에 넣습니다. 대표가 직접 쓴 글은 그대로 앞섭니다
function pgApply(doc) {
  const c = catNow(), ids = (doc.product_ids || []).map(pgLocal).filter((p) => p && confirmed(p)).map((p) => p.id);
  if (ids.length) Object.assign(c, { items: ids, cover: ids[0] });
  if (doc.text) c.ai = doc.text;
  if (doc.design) Object.assign(c, { design: doc.design, tpl: Object.keys(CAT_STYLES).find((k) => k.startsWith(doc.design.tpl + "_")) || "a_swiss_mono" });
  delete c.edit; save();
}
const pgStep = {
  catalog: () => pgRun("카탈로그를 만드는 중", async () => {
    if (!catGroupUse(PGRP.gid)) throw new Error("다른 작업이 끝난 뒤 다시 해 주세요."); // 미리보기·PDF·링크도 이 그룹의 카탈로그로 바꿉니다
    if (edited("cata") && !confirm("다시 만들면 직접 고친 것이 지워집니다. 계속할까요?")) return;
    const brand = { 이름: DB.site.name || "", 한줄소개: catShown("motto"), 이야기: catShown("story") };
    PGRP.doc = await pgPost("catalog", { group_id: PGRP.gid, brand: Object.fromEntries(Object.entries(brand).filter(([, v]) => v)), note: (catNow().note || "").slice(0, 200) });
    pgApply(PGRP.doc.doc);
    PGRP.approved = { catalog: false };
  }),
  "approve-catalog": () => pgRun("승인하는 중", async () => { await pgPost("promo/approve", { doc_id: PGRP.doc.id, what: "catalog" }); PGRP.approved.catalog = true; PGRP.done = "카탈로그를 승인했습니다."; }),
};

function pgHTML() {
  if (!pgOn()) return "";
  if (PGRP.groups === null) queueMicrotask(pgLoad);
  const btn = (k, t, ok = true) => `<button type="button" class="${k === "catalog" ? "sub" : "main"}" data-pg="${k}"${ok && !PGRP.busy ? "" : " disabled"}>${t}</button>`;
  const g = (PGRP.groups || []).find((x) => x.id === PGRP.gid);
  const names = (PGRP.doc?.doc.product_ids || []).map((id) => esc(pgLocal(id)?.a?.name || "제품")).join(", ");
  const doc = PGRP.doc ? `<p class="cat-done"><b>${esc(PGRP.doc.brief.message || PGRP.doc.doc.lead_card)}</b><br>담은 제품: ${names}<br>${PGRP.approved.catalog ? "승인함" : "아직 승인 전"}${PGRP.doc.source === "fallback" ? " (AI 없이 기본 문장으로 만듦)" : ""}</p>` : "";
  return `<section class="cat-sec pg" aria-label="그룹으로 만들기"><h2>그룹으로 만들기 <small>안경원 그룹에 맞춘 카탈로그 한 권</small></h2>
    ${PGRP.groups === null ? `<p class="cat-note">그룹을 불러오는 중입니다.</p>` : !PGRP.groups.length ? `<p class="cat-note">승인한 안경원 그룹이 아직 없습니다. 안경원 그룹을 먼저 묶고 승인해 주세요.</p>` : `
    <label class="cat-f"><span class="sr">그룹 고르기</span><select data-pg-group>${PGRP.groups.map((x) => `<option value="${esc(x.id)}"${x.id === PGRP.gid ? " selected" : ""}>${esc(x.label)} · 안경원 ${x.members}곳</option>`).join("")}</select></label>
    ${g?.trait ? `<p class="cat-note">${esc(g.trait)}</p>` : ""}
    <p class="acts">${btn("catalog", PGRP.doc ? "카탈로그 다시 만들기" : "카탈로그 만들기")}${PGRP.doc && !PGRP.approved.catalog ? btn("approve-catalog", "카탈로그 승인") : ""}</p>
    ${doc}`}
    ${PGRP.busy ? `<p class="cat-note" role="status">${PGRP.busy}</p>` : ""}${PGRP.done ? `<p class="cat-done" role="status">${esc(PGRP.done)}</p>` : ""}${PGRP.err ? `<p class="bf-err" role="alert">${esc(PGRP.err)}</p>` : ""}</section>`;
}
function startPromoGroup() {
  const full = $("#full");
  full.addEventListener("click", (e) => { const b = e.target.closest("button[data-pg]"); if (b && pgStep[b.dataset.pg]) pgStep[b.dataset.pg](); });
  full.addEventListener("change", (e) => { if (e.target.matches("[data-pg-group]")) { if (!catGroupUse(e.target.value)) return catPaint(); PGRP.gid = e.target.value; PGRP.doc = null; PGRP.approved = { catalog: false }; PGRP.done = PGRP.err = ""; catPaint(); } });
}
