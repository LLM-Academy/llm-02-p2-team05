// 그룹으로 보내기: 승인한 안경원 그룹 하나에 카탈로그 한 권 + 안경원마다 맞춤 메일을 만들고, 그룹 한 번에 승인한 뒤 도매몰 안경원에 보냅니다.
// 서버 /ai/group/{list,catalog,mail,promo/*} (apps/server/src/agent/promo.py, sql/promo_v1.sql). 카탈로그 화면(catalog.js) 아래쪽 칸에 붙습니다.
// 순서는 사람이 누릅니다: 카탈로그 만들기 → 카탈로그 승인 → 메일 초안 만들기 → 메일 한 번에 승인 → 보내기. 메일 초안 글에는 안경원 이름이 없고, 이름은 이 화면이 시장 목록에서 붙입니다.
// PDF는 웹 카탈로그 링크 화면의 "PDF로 저장·인쇄"로 만듭니다 (서버는 PDF 파일을 만들지 않음).
const PGRP = { groups: null, setId: null, gid: "", doc: null, drafts: null, skipped: [], busy: "", err: "", done: "", approved: { catalog: false, mail: false } };
const pgOn = () => !demo && !!sb && !!USER && role() === "maker" && AI.text;
const pgName = (id) => MK.shops.find((s) => s.id === id)?.name || "안경원";
const pgLocal = (sid) => DB.items.find((p) => mlId(p) === sid);
const pgPost = (path, body) => callAI("group/" + path, body);

async function pgLoad() {
  if (PGRP.groups !== null) return;
  PGRP.groups = [];
  try { const out = await pgPost("list", {}); PGRP.groups = out.groups; PGRP.setId = out.set_id || null; if (!PGRP.groups.some((x) => x.id === PGRP.gid)) PGRP.gid = PGRP.groups.find((x) => x.id === catNow().group)?.id || PGRP.groups[0]?.id || ""; } catch (e) { PGRP.err = e.message; }
  if (view === "cata") catPaint(); else if (!ED.text && !ED.busy) render(); // 상세페이지의 그룹 고르기도 씁니다 (kinds.js)
}
// 카탈로그 웹 링크: 공개 주소(https)일 때만 메일에 넣습니다 (내 컴퓨터 주소는 받는 사람이 못 엶, T5-04와 같은 이유)
const pgLink = () => {
  const ids = (PGRP.doc?.doc.product_ids || []).map(pgLocal).filter(Boolean).map((p) => p.id);
  if (!ids.length) return "";
  const u = catLink(ids);
  return u.startsWith("https://") ? u : "";
};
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
    PGRP.drafts = null; PGRP.skipped = []; PGRP.approved = { catalog: false, mail: false };
  }),
  "approve-catalog": () => pgRun("승인하는 중", async () => { await pgPost("promo/approve", { doc_id: PGRP.doc.id, what: "catalog" }); PGRP.approved.catalog = true; PGRP.done = "카탈로그를 승인했습니다."; }),
  mail: () => pgRun("안경원마다 메일을 만드는 중", async () => {
    catGroupUse(PGRP.gid); // 메일에 넣는 링크가 이 그룹의 카탈로그를 가리키게
    const out = await pgPost("mail", { group_id: PGRP.gid, doc_id: PGRP.doc.id, brand_name: (DB.site.name || "").slice(0, 60), catalog_link: pgLink() });
    PGRP.skipped = out.skipped;
    PGRP.drafts = (await pgPost("promo/drafts", { doc_id: PGRP.doc.id })).drafts;
    PGRP.approved.mail = false;
  }),
  "approve-mail": () => pgRun("승인하는 중", async () => { await pgPost("promo/approve", { doc_id: PGRP.doc.id, what: "mail" }); PGRP.drafts = (await pgPost("promo/drafts", { doc_id: PGRP.doc.id })).drafts; PGRP.approved.mail = true; PGRP.done = `메일 ${PGRP.drafts.length}통을 한 번에 승인했습니다.`; }),
  send: () => pgRun("보내는 중", async () => {
    catGroupUse(PGRP.gid);
    const todo = PGRP.drafts.filter((d) => d.status === "approved"), link = pgLink(), key = `catalog:${PGRP.doc.id}`.slice(0, 60), sent = [];
    for (const d of todo) {
      const { data: row, error } = await sb.from("proposals").insert({ shop_id: d.shop_id, brand: (DB.site.name || "브랜드").slice(0, 60), item_key: key, item: (PGRP.doc.doc.text.collection || "맞춤 제안").slice(0, 80),
        message: (d.body_text || d.subject || "맞춤 제안").slice(0, 600), link: link || "", mail_html: d.body_html, catalog_link: link || null, pdf_link: link || null }).select("id").single();
      if (error && error.code !== "23505") throw new Error(error.message); // 23505: 이미 보낸 안경원은 건너뜀
      // 보낼 당시의 그룹 이름을 브랜드만 보는 표에 굳혀 둠 (보낸 기록 화면용). 실패해도 보내기는 그대로
      if (row?.id) await sb.rpc("record_proposal_group", { p_proposal: row.id, p_label: (PGRP.groups.find((x) => x.id === PGRP.gid)?.label || "").slice(0, 40), p_set: PGRP.setId }).then(() => {}, () => {});
      sent.push(d.id);
    }
    if (sent.length) await pgPost("promo/sent", { ids: sent });
    PGRP.drafts = (await pgPost("promo/drafts", { doc_id: PGRP.doc.id })).drafts;
    PGRP.done = `${sent.length}곳에 보냈습니다.`;
    window.loadMarket?.(true);
  }),
};

function pgHTML() {
  if (!pgOn()) return "";
  if (PGRP.groups === null) queueMicrotask(pgLoad);
  const btn = (k, t, ok = true) => `<button type="button" class="${k === "catalog" || k === "mail" ? "sub" : "main"}" data-pg="${k}"${ok && !PGRP.busy ? "" : " disabled"}>${t}</button>`;
  const g = (PGRP.groups || []).find((x) => x.id === PGRP.gid);
  const names = (PGRP.doc?.doc.product_ids || []).map((id) => esc(pgLocal(id)?.a?.name || "제품")).join(", ");
  const doc = PGRP.doc ? `<p class="cat-done"><b>${esc(PGRP.doc.brief.message || PGRP.doc.doc.lead_card)}</b><br>담은 제품: ${names}<br>${PGRP.approved.catalog ? "승인함" : "아직 승인 전"}${PGRP.doc.source === "fallback" ? " (AI 없이 기본 문장으로 만듦)" : ""}</p>` : "";
  const sec = (s) => `${esc(s.label)}: ${s.products.map((p) => esc(p.name)).join(", ")}`;
  const drafts = PGRP.drafts ? `<ul class="pg-list">${PGRP.drafts.map((d) => `<li><b>${esc(pgName(d.shop_id))}</b> <small>${d.status === "sent" ? "보냄" : d.status === "approved" ? "승인함" : "초안"}</small><br>${esc(d.subject)}<br><small>${(d.sections || []).map(sec).join(" / ")}</small></li>`).join("")}</ul>${PGRP.skipped.length ? `<p class="cat-note">맞는 제품이 없어 메일을 만들지 않은 안경원 ${PGRP.skipped.length}곳</p>` : ""}` : "";
  const hasDraft = PGRP.drafts?.some((d) => d.status === "draft"), hasApproved = PGRP.drafts?.some((d) => d.status === "approved");
  return `<section class="cat-sec pg" aria-label="그룹으로 보내기"><h2>그룹으로 보내기 <small>카탈로그 한 권과 안경원마다 맞춤 메일</small></h2>
    ${PGRP.groups === null ? `<p class="cat-note">그룹을 불러오는 중입니다.</p>` : !PGRP.groups.length ? `<p class="cat-note">승인한 안경원 그룹이 아직 없습니다. 안경원 그룹을 먼저 묶고 승인해 주세요.</p>` : `
    <label class="cat-f"><span class="sr">그룹 고르기</span><select data-pg-group>${PGRP.groups.map((x) => `<option value="${esc(x.id)}"${x.id === PGRP.gid ? " selected" : ""}>${esc(x.label)} · 안경원 ${x.members}곳</option>`).join("")}</select></label>
    ${g?.trait ? `<p class="cat-note">${esc(g.trait)}</p>` : ""}
    <p class="acts">${btn("catalog", PGRP.doc ? "카탈로그 다시 만들기" : "카탈로그 만들기")}${PGRP.doc && !PGRP.approved.catalog ? btn("approve-catalog", "카탈로그 승인") : ""}${PGRP.doc && PGRP.approved.catalog ? btn("mail", PGRP.drafts ? "메일 다시 만들기" : "맞춤 메일 만들기") : ""}</p>
    ${doc}${drafts}
    <p class="acts">${hasDraft ? btn("approve-mail", `이 그룹 메일 ${PGRP.drafts.filter((d) => d.status === "draft").length}통 한 번에 승인`) : ""}${hasApproved ? btn("send", `승인한 ${PGRP.drafts.filter((d) => d.status === "approved").length}곳에 보내기`) : ""}</p>`}
    ${PGRP.busy ? `<p class="cat-note" role="status">${PGRP.busy}</p>` : ""}${PGRP.done ? `<p class="cat-done" role="status">${esc(PGRP.done)}</p>` : ""}${PGRP.err ? `<p class="bf-err" role="alert">${esc(PGRP.err)}</p>` : ""}</section>`;
}
function startPromoGroup() {
  const full = $("#full");
  full.addEventListener("click", (e) => { const b = e.target.closest("button[data-pg]"); if (b && pgStep[b.dataset.pg]) pgStep[b.dataset.pg](); });
  full.addEventListener("change", (e) => { if (e.target.matches("[data-pg-group]")) { if (!catGroupUse(e.target.value)) return catPaint(); PGRP.gid = e.target.value; PGRP.doc = PGRP.drafts = null; PGRP.skipped = []; PGRP.approved = { catalog: false, mail: false }; PGRP.done = PGRP.err = ""; catPaint(); } });
}
