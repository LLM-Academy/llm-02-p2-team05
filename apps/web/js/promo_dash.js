// 홍보 보내기와 결과 대시보드 (안경원 소통 > 홍보 결과). 함수는 apps/server/sql/chat_v1.sql의 promo_send·promo_dashboard 등.
// 전체 → 홍보별 → 안경원별로 들어갑니다. 안경원 이름·파일 이름은 모두 esc()를 거칩니다.
const PD_EXT = ["png", "jpg", "jpeg", "webp", "gif", "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "hwp", "hwpx", "txt"];
const PD_MAX = 10485760, PD_FILES = 5, PD_HTML = 60000;
const NO_PROMO = { state: "idle", range: "all", data: null, open: "", detail: {}, shop: "", shopDetail: {}, unreadOnly: false, compose: false, form: null, err: "", msg: "", busy: false };
let PD = { ...NO_PROMO };
function clearPromo() { PD = { ...NO_PROMO, detail: {}, shopDetail: {} }; }

// 비율: 나누는 수가 0이면 "-" (0/0을 퍼센트로 만들지 않음)
const ratio = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : "-");
const sinceOf = (r) => (r === "7" || r === "30" ? new Date(Date.now() - Number(r) * 864e5).toISOString() : null);
const STATUS_TEXT = { unread: "안 읽음", read: "읽음", replied: "답함" };

function demoPromo() {
  const ago3 = (h) => new Date(Date.now() - h * 36e5).toISOString();
  const rows = (id) => (id === "p1" ? [{ shop_id: "s1", shop_name: "담빛안경원", status: "replied", read_at: ago3(30), replied_at: ago3(28) }, { shop_id: "s2", shop_name: "솔결안경", status: "read", read_at: ago3(20), replied_at: null }, { shop_id: "s3", shop_name: "오름안경원", status: "unread", read_at: null, replied_at: null }]
    : [{ shop_id: "s1", shop_name: "담빛안경원", status: "read", read_at: ago3(3), replied_at: null }]);
  return { state: "ok", data: { total: { shops: 3, read: 2, replied: 1 }, campaigns: [{ id: "p2", title: "연말 안내", sent_at: ago3(4), shops: 1, read: 1, replied: 0 }, { id: "p1", title: "겨울 신제품", sent_at: ago3(48), shops: 3, read: 2, replied: 1 }] },
    detail: { p1: rows("p1"), p2: rows("p2") }, shopDetail: { s1: [{ campaign_id: "p2", title: "연말 안내", sent_at: ago3(4), status: "read", read_at: ago3(3), replied_at: null }, { campaign_id: "p1", title: "겨울 신제품", sent_at: ago3(48), status: "replied", read_at: ago3(30), replied_at: ago3(28) }] } };
}
async function promoLoad(force) {
  if (demo) { if (PD.state !== "ok") PD = { ...PD, ...demoPromo() }; return; }
  if (!sb || !USER || role() !== "maker" || PD.state === "wait" || (PD.state === "ok" && !force)) return;
  const id = USER.id;
  PD.state = "wait"; paintPromo();
  const range = PD.range, r = await chatCall("promo_dashboard", { p_since: sinceOf(range) });
  if (USER?.id !== id || PD.range !== range) return; // 기간을 바꾼 뒤 늦게 온 응답은 버림
  if (r.error) PD = { ...PD, state: CHAT_MISSING.includes(r.error.code) ? "none" : "fail" };
  else PD = { ...PD, state: "ok", data: r.data };
  paintPromo();
}
async function promoDetail(id) {
  PD.open = PD.open === id ? "" : id; paintPromo();
  if (!PD.open || PD.detail[id] || demo) return;
  const r = await chatCall("promo_campaign_detail", { p_campaign: id });
  if (!r.error) PD.detail[id] = r.data || [];
  paintPromo();
}
async function promoShop(id) {
  PD.shop = id; paintPromo();
  if (!id || PD.shopDetail[id] || demo) return;
  const r = await chatCall("promo_shop_detail", { p_shop: id });
  if (!r.error) PD.shopDetail[id] = r.data || [];
  paintPromo();
}

/* 화면 */
function summaryHTML(t) {
  const tile = (k, n, sub) => `<li><small>${k}</small><strong>${n}<span>곳</span></strong>${sub ? `<em>${sub}</em>` : ""}</li>`;
  return `<ul class="pd-tiles">${tile("보낸 곳", t.shops, "")}${tile("읽음", t.read, ratio(t.read, t.shops))}${tile("답함", t.replied, ratio(t.replied, t.shops))}</ul>`;
}
const statusPill = (r) => `<span class="pd-st" data-st="${esc(r.status)}">${STATUS_TEXT[r.status] || ""}${r.status === "replied" && r.replied_at ? ` ${dayText(r.replied_at)}` : r.read_at ? ` ${dayText(r.read_at)}` : ""}</span>`;
function shopRows(rows) {
  const list = PD.unreadOnly ? rows.filter((r) => r.status === "unread") : rows;
  return list.length ? `<ul class="pd-shops">${list.map((r) => `<li><button type="button" class="link" data-pd="shop" data-id="${esc(r.shop_id)}">${esc(r.shop_name || "안경원")}</button>${statusPill(r)}</li>`).join("")}</ul>` : `<p class="peek">${PD.unreadOnly ? "안 읽은 곳이 없습니다." : "보낸 곳이 없습니다."}</p>`;
}
function campaignsHTML(d) {
  if (!d.campaigns.length) return `<div class="ask-none"><b>아직 보낸 홍보가 없습니다</b><p>위의 '새 홍보 보내기'로 안경원에 글과 파일을 보내 보세요.</p></div>`;
  return `<ul class="pd-camps">${d.campaigns.map((c) => {
    const on = PD.open === c.id, rows = PD.detail[c.id];
    return `<li><button type="button" class="pd-camp${on ? " on" : ""}" data-pd="camp" data-id="${esc(c.id)}" aria-expanded="${on}"><b>${esc(c.title)}</b><small>${dayText(c.sent_at)}</small><span>보낸 ${c.shops} · 읽음 ${c.read} (${ratio(c.read, c.shops)}) · 답함 ${c.replied} (${ratio(c.replied, c.shops)})</span></button>
      ${on ? `<div class="pd-detail"><p class="acts"><button type="button" class="sub" data-pd="unread" aria-pressed="${PD.unreadOnly}">${PD.unreadOnly ? "전체 보기" : "안 읽은 곳만 보기"}</button></p>${rows ? shopRows(rows) : `<p class="peek">불러오는 중입니다.</p>`}</div>` : ""}</li>`;
  }).join("")}</ul>`;
}
function shopDetailHTML() {
  const rows = PD.shopDetail[PD.shop], name = (Object.values(PD.detail).flat().find((r) => r.shop_id === PD.shop) || {}).shop_name || "안경원";
  return `<div class="pd-shop"><p class="acts"><button type="button" class="sub" data-pd="back">← 홍보 결과로</button></p><h3>${esc(name)}에 보낸 홍보</h3>${rows ? (rows.length ? `<ul class="pd-shops">${rows.map((r) => `<li><b>${esc(r.title)}</b><small>${dayText(r.sent_at)}</small>${statusPill(r)}</li>`).join("")}</ul>` : `<p class="peek">보낸 홍보가 없습니다.</p>`) : `<p class="peek">불러오는 중입니다.</p>`}</div>`;
}
function composeHTML() {
  const f = PD.form, shops = MK.shops || [];
  return `<form class="pd-form" data-pd-form novalidate><h3>새 홍보 보내기</h3>
    <label class="f">제목 (안경원 목록에 보입니다)<input name="title" maxlength="120" value="${esc(f.title)}" data-pd-in="title"></label>
    <label class="f">본문 (글 또는 HTML, ${PD_HTML.toLocaleString()}자까지)<textarea name="html" rows="8" data-pd-in="html" placeholder="안녕하세요. 새 제품을 소개합니다...">${esc(f.html)}</textarea></label>
    <p class="acts"><label class="sub pd-pick">HTML 파일 불러오기<input type="file" accept=".html,.htm,text/html" data-pd-html hidden></label><small>파일 내용이 본문 칸에 들어갑니다. 안경원에서는 스크립트 없이 안전한 칸 안에서만 보입니다.</small></p>
    <label class="f">카탈로그 링크 (선택)<input name="catalog" type="url" maxlength="2000" value="${esc(f.catalog)}" data-pd-in="catalog" placeholder="https://"></label>
    <label class="f">PDF 링크 (선택)<input name="pdf" type="url" maxlength="2000" value="${esc(f.pdf)}" data-pd-in="pdf" placeholder="https://"></label>
    <div class="f"><span>첨부 (이미지·PDF·문서, 파일당 10MB, ${PD_FILES}개까지)</span><input type="file" multiple data-pd-files accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.hwp,.hwpx,.txt">
      <ul class="ch-files">${f.files.map((x, i) => `<li>${esc(x.name)} <small>${sizeText(x.size)}</small> <button type="button" class="link" data-pd="rmfile" data-id="${i}">빼기</button></li>`).join("")}</ul></div>
    <fieldset class="f"><legend>받을 안경원 ${f.shops.size}곳</legend><p class="acts"><button type="button" class="sub" data-pd="all">${f.shops.size === shops.length && shops.length ? "모두 빼기" : "모두 고르기"}</button></p>
      <ul class="pd-pick-list">${shops.map((s) => `<li><label><input type="checkbox" data-pd-shop="${esc(s.id)}"${f.shops.has(s.id) ? " checked" : ""}> ${esc(s.name)} <small>${esc(s.area || "")}</small></label></li>`).join("") || `<li class="peek">보낼 수 있는 안경원이 없습니다.</li>`}</ul></fieldset>
    ${PD.err ? `<p class="error" role="alert">${esc(PD.err)}</p>` : ""}
    <p class="acts"><button type="button" class="sub" data-pd="cancel">취소</button><button type="submit" class="main"${PD.busy ? " disabled" : ""}>${PD.busy ? "보내는 중..." : "보내기"}</button></p></form>`;
}
function promoHTML() {
  if (PD.state === "idle") promoLoad();
  if (loadMarketNeeded()) loadMarket();
  let body;
  if (PD.state === "none") body = `<div class="ask-none"><b>홍보 보내기를 준비하고 있습니다</b></div>`;
  else if (PD.state === "fail") body = `<div class="ask-none"><b>불러오지 못했습니다</b><p class="acts"><button type="button" class="sub" data-pd="retry">다시 시도</button></p></div>`;
  else if (!PD.data) body = `<p class="peek">불러오는 중입니다.</p>`;
  else if (PD.shop) body = shopDetailHTML();
  else {
    const range = [["7", "최근 7일"], ["30", "최근 30일"], ["all", "전체"]];
    body = `<div class="pd-range" role="group" aria-label="기간">${range.map(([k, t]) => `<button type="button" class="bf-chip" data-pd="range" data-id="${k}" aria-pressed="${PD.range === k}">${t}</button>`).join("")}</div>${summaryHTML(PD.data.total)}${campaignsHTML(PD.data)}`;
  }
  return `<section class="pd" id="pd-root"><div class="pd-head"><h2>홍보 결과</h2>${PD.compose ? "" : `<button type="button" class="main" data-pd="compose">새 홍보 보내기</button>`}</div>
    ${PD.msg ? `<p class="tip" role="status">${esc(PD.msg)}</p>` : ""}${PD.compose ? composeHTML() : body}</section>`;
}
const loadMarketNeeded = () => !demo && MK.state === "idle" && !!sb && !!USER && role() === "maker";
function paintPromo() { const r = $("#pd-root"); if (r) r.outerHTML = promoHTML(); }

/* 보내기 */
const extOf = (name) => (/\.([A-Za-z0-9]{2,5})$/.exec(name) || [])[1]?.toLowerCase() || "";
function fileProblem(file, have) {
  if (!PD_EXT.includes(extOf(file.name))) return `${file.name}: 보낼 수 없는 파일입니다. 이미지·PDF·문서만 보낼 수 있어요.`;
  if (file.size < 1 || file.size > PD_MAX) return `${file.name}: 파일당 10MB 이하만 보낼 수 있어요.`;
  if (/[\\/]|\.\./.test(file.name)) return `${file.name}: 파일 이름에 쓸 수 없는 글자가 있어요.`;
  if (have >= PD_FILES) return `첨부는 ${PD_FILES}개까지입니다.`;
  return "";
}
const bodyToHtml = (t) => (/<[a-z!/]/i.test(t) ? t : `<p>${esc(t).replace(/\n/g, "<br>")}</p>`);
function sendProblem(f) {
  if (!f.title.trim()) return "제목을 적어 주세요.";
  if (!f.html.trim()) return "본문을 적어 주세요.";
  if (bodyToHtml(f.html).length > PD_HTML) return `본문이 ${PD_HTML.toLocaleString()}자를 넘습니다.`;
  if ([f.catalog, f.pdf].some((u) => u.trim() && !/^https:\/\//.test(u.trim()))) return "링크는 https://로 시작해야 합니다.";
  if (!f.shops.size) return "받을 안경원을 골라 주세요.";
  return "";
}
async function promoSend() {
  const f = PD.form, bad = sendProblem(f);
  if (bad) { PD.err = bad; paintPromo(); return; }
  PD.busy = true; PD.err = ""; paintPromo();
  const files = [];
  try {
    if (!demo) for (const file of f.files) {
      const ext = extOf(file.name), path = `promo/${USER.id}/${crypto.randomUUID()}.${ext}`;
      const up = await sb.storage.from("chat-files").upload(path, file, { contentType: file.type || undefined });
      if (up.error) throw new Error("파일을 올리지 못했습니다. 잠시 뒤 다시 눌러 주세요.");
      files.push({ name: file.name, path, mime: file.type || "", size_bytes: file.size });
    }
    const links = { catalog_link: f.catalog.trim() || null, pdf_link: f.pdf.trim() || null };
    if (demo) { const n = f.shops.size; PD.data.campaigns.unshift({ id: `d${Date.now()}`, title: f.title, sent_at: new Date().toISOString(), shops: n, read: 0, replied: 0 }); PD.data.total.shops = Math.max(PD.data.total.shops, n); }
    else {
      const r = await chatCall("promo_send", { p_doc: null, p_title: f.title.trim(), p_body_html: bodyToHtml(f.html), p_links: links, p_shop_ids: [...f.shops], p_files: files });
      if (r.error) throw new Error("보내지 못했습니다. 입력을 확인하고 잠시 뒤 다시 눌러 주세요.");
    }
    PD.msg = `${f.shops.size}곳에 보냈습니다.`; PD.compose = false; PD.form = null; if (!demo) PD.state = "idle"; // 예시는 목록을 다시 받지 않고 그대로 둠
  } catch (e) { PD.err = e.message; }
  PD.busy = false;
  if (!PD.err && !demo) promoLoad(true); else paintPromo();
  if (typeof chatLoad === "function") chatLoad(true);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-pd]");
  if (!b) return;
  const { pd, id } = b.dataset;
  if (pd === "compose") { PD.compose = true; PD.msg = PD.err = ""; PD.form = { title: "", html: "", catalog: "", pdf: "", files: [], shops: new Set() }; paintPromo(); }
  if (pd === "cancel") { PD.compose = false; PD.form = null; PD.err = ""; paintPromo(); }
  if (pd === "range") { PD.range = id; PD.state = "idle"; PD.open = ""; PD.detail = {}; if (demo) PD.state = "ok"; paintPromo(); promoLoad(true); }
  if (pd === "camp") promoDetail(id);
  if (pd === "unread") { PD.unreadOnly = !PD.unreadOnly; paintPromo(); }
  if (pd === "shop") promoShop(id);
  if (pd === "back") { PD.shop = ""; paintPromo(); }
  if (pd === "retry") { PD.state = "idle"; paintPromo(); }
  if (pd === "all") { const s = MK.shops || []; PD.form.shops = PD.form.shops.size === s.length ? new Set() : new Set(s.map((x) => x.id)); paintPromo(); }
  if (pd === "rmfile") { PD.form.files.splice(Number(id), 1); paintPromo(); }
});
document.addEventListener("input", (e) => { const t = e.target; if (PD.form && t.dataset?.pdIn) PD.form[t.dataset.pdIn] = t.value; });
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (!PD.form) return;
  if (t.dataset?.pdShop) { t.checked ? PD.form.shops.add(t.dataset.pdShop) : PD.form.shops.delete(t.dataset.pdShop); paintPromo(); }
  if (t.matches?.("[data-pd-files]")) {
    PD.err = "";
    for (const file of t.files) { const bad = fileProblem(file, PD.form.files.length); if (bad) { PD.err = bad; break; } PD.form.files.push(file); }
    paintPromo();
  }
  if (t.matches?.("[data-pd-html]") && t.files[0]) {
    const text = await t.files[0].text();
    if (text.length > PD_HTML) PD.err = `HTML 파일이 ${PD_HTML.toLocaleString()}자를 넘습니다.`; else { PD.form.html = text; PD.err = ""; }
    paintPromo();
  }
});
document.addEventListener("submit", (e) => { if (e.target.closest?.("[data-pd-form]")) { e.preventDefault(); promoSend(); } });
