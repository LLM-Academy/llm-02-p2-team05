// 안경원과의 대화방: 문의 카드, 글, 홍보, 첨부. 표와 함수는 apps/server/sql/chat_v1.sql에 있습니다 (웹은 rpc로만 씀).
// 남이 적은 값(안경원 이름, 문구, 파일 이름)은 모두 esc()를 거칩니다. 받은 문의 화면(market.js asksHTML)이 chatActive()일 때 이 화면을 대신 그립니다.
const CHAT_MISSING = ["PGRST202", "PGRST205", "42883", "42P01"]; // 함수·표가 아직 없음
const NO_CHAT = { state: "idle", convs: [], at: 0, open: "", msgs: {}, draft: {}, err: "", busy: false }; // state: idle, wait, ok, none(아직 준비 안 됨), fail
let CH = { ...NO_CHAT };
const chatActive = () => CH.state === "ok";
const chatUnread = () => CH.convs.reduce((n, c) => n + (Number(c.unread) || 0), 0);
function clearChat() { CH = { ...NO_CHAT, msgs: {}, draft: {} }; if (typeof quoteClear === "function") quoteClear(); }

const CARD_KIND = { sample: "샘플 문의", order: "본 주문", terms: "가격·조건 확인" };
const CARD_DELIVERY = { courier: "택배", visit: "방문 수령", any: "상관없음" };
const PURPOSE_NAME = { display: "진열용", customer: "손님 착용용", review: "검토용" };
const CARD_CONTACT = { phone: "전화", sms: "문자", email: "이메일" };
const KIND_LABEL = { inquiry_card: "문의 카드", promo: "홍보", attachment: "첨부", quote: "견적서", quote_reply: "견적서 답", text: "" };
const labelOf = (list, v) => (Array.isArray(list) ? list.find((t) => t[0] === v)?.[1] : "") || v;
const clock = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" }); };
const mdText = (s) => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(s || "")); return m ? `${+m[1]}/${+m[2]}` : ""; };
const sizeText = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`);

// 예시 화면(?screen=)용 지어낸 값
function demoChat() {
  const ago2 = (h) => new Date(Date.now() - h * 36e5).toISOString();
  const card = { shop_name: "담빛안경원", person: "홍길동", type: "sample", product_id: "m07", item: "무영 M-07", color: "검정, 갈색", colors: ["검정", "갈색"], ship_to: "대구 수성구 예시로 1, 1층", purpose: "display", qty: 2, want_date: "2026-12-24", asap: false, area: "대구 수성구", delivery: "courier",
    traits: { ages: ["middle"], price: "mid", styles: ["fit"] }, contact_method: "phone", contact: "010-0000-0000" };
  return { state: "ok", at: Infinity, open: "", err: "", busy: false, draft: {},
    convs: [
      { conversation_id: "c1", other_id: "s1", other_name: "담빛안경원", last_kind: "text", last_body: "납기가 어떻게 되나요?", last_at: ago2(1.9), unread: 2 },
      { conversation_id: "c2", other_id: "s2", other_name: "솔결안경", last_kind: "text", last_body: "답장 감사합니다", last_at: ago2(20), unread: 0 }],
    msgs: {
      c1: [{ id: "m1", sender_role: "shop", kind: "inquiry_card", body: "[샘플 문의] 무영 M-07 · 검정, 갈색 샘플 2개", payload: card, created_at: ago2(2), read_at: null, files: [] },
        { id: "m1b", sender_role: "shop", kind: "text", body: "납기가 어떻게 되나요?", payload: {}, created_at: ago2(1.9), read_at: null, files: [] }],
      c2: [{ id: "m2", sender_role: "shop", kind: "inquiry_card", body: "[가격·조건 확인] 무영 B-12 10장", payload: { ...card, type: "terms", item: "무영 B-12", color: "", colors: [], ship_to: "", purpose: "", qty: 10, want_date: null, asap: true, delivery: "any", traits: null, contact_method: "email", contact: "shop@example.com" }, created_at: ago2(30), read_at: ago2(28), files: [] },
        { id: "m3", sender_role: "maker", kind: "text", body: "도매가는 별도로 안내드리겠습니다.", payload: {}, created_at: ago2(26), read_at: ago2(25), files: [] },
        { id: "m4", sender_role: "shop", kind: "text", body: "답장 감사합니다", payload: {}, created_at: ago2(20), read_at: ago2(19), files: [] }] } };
}

const chatCall = async (fn, args) => { try { return await sb.rpc(fn, args); } catch (error) { return { error }; } };
async function chatLoad(force) {
  if (demo) { if (CH.state !== "ok") CH = demoChat(); return; }
  if (!sb || !USER || role() !== "maker" || CH.state === "wait" || (!force && Date.now() - CH.at < 3e4)) return;
  const id = USER.id, was = CH.state;
  CH.state = was === "ok" ? "ok" : "wait"; // 이미 불러온 화면은 그대로 두고 뒤에서 갱신
  const r = await chatCall("chat_list", {});
  if (USER?.id !== id) return;
  CH = r.error ? { ...CH, state: CHAT_MISSING.includes(r.error.code) ? "none" : "fail", at: Date.now() } : { ...CH, state: "ok", convs: r.data || [], at: Date.now() };
  paintMarket();
}
async function chatOpen(id) {
  CH.open = id; CH.err = ""; if (typeof quoteClear === "function") quoteClear(); paintMarket();
  if (!demo) {
    const r = await chatCall("chat_messages", { p_conv: id, p_limit: 100 });
    if (CH.open !== id) return;
    if (r.error) CH.err = "대화를 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요."; else CH.msgs[id] = r.data || [];
  }
  await chatMarkRead(id);
  paintMarket();
}
async function chatMarkRead(id) { // 안경원이 보낸 글을 열면 읽음으로 표시합니다
  const list = (CH.msgs[id] || []).filter((m) => m.sender_role === "shop" && !m.read_at), c = CH.convs.find((x) => x.conversation_id === id);
  if (!list.length) return;
  if (!demo && (await chatCall("chat_mark_read", { p_ids: list.map((m) => m.id) })).error) return;
  const now = new Date().toISOString();
  list.forEach((m) => { m.read_at = now; });
  if (c) c.unread = Math.max(0, (Number(c.unread) || 0) - list.length);
}
async function chatSendText(id) {
  const text = (CH.draft[id] || "").trim();
  if (!text || CH.busy) return;
  CH.busy = true; CH.err = ""; paintMarket();
  if (demo) {
    (CH.msgs[id] ||= []).push({ id: `d${Date.now()}`, sender_role: "maker", kind: "text", body: text, payload: {}, created_at: new Date().toISOString(), read_at: null, files: [] });
    CH.draft[id] = "";
  } else {
    const r = await chatCall("chat_send", { p_conv: id, p_kind: "text", p_body: text, p_payload: {}, p_files: [] });
    if (r.error) CH.err = "보내지 못했습니다. 잠시 뒤 다시 눌러 주세요.";
    else {
      CH.draft[id] = "";
      const m = await chatCall("chat_messages", { p_conv: id, p_limit: 100 });
      if (!m.error) CH.msgs[id] = m.data || [];
    }
  }
  CH.busy = false; paintMarket();
}
// 판매 기록: 카드마다 성사(몇 장)·불발을 표시하고 되돌릴 수 있습니다. 판매 현황(sales_dash.js)이 이 표시를 셉니다.
function dealHTML(m) {
  if (m.sender_role !== "shop") return "";
  const d = m.deal, q = Number(m.payload?.qty) || 1;
  if (d) return `<div class="ch-deal" data-st="${esc(d.status)}"><b>${d.status === "won" ? `성사 · ${Number(d.qty)}${m.payload?.type === "sample" ? "개" : "장"}${d.amount != null ? ` · ${krw(d.amount)}` : ""}` : "불발"}</b><button type="button" class="link" data-ch="deal-clear" data-id="${esc(m.id)}">되돌리기</button></div>`;
  return `<form class="ch-deal" novalidate data-ch-deal="${esc(m.id)}"><label>성사 수량 <input type="number" name="qty" min="1" max="100000" value="${q}" aria-label="성사 수량"></label><label>금액(원, 선택) <input type="number" name="amount" min="0" max="10000000000" step="1" placeholder="총액" aria-label="성사 금액 총액(원)"></label><button type="submit" class="sub">성사 표시</button><button type="button" class="link" data-ch="deal-lost" data-id="${esc(m.id)}">불발</button></form>`;
}
const krw = (n) => `${Number(n || 0).toLocaleString("ko-KR")}원`;
async function chatDeal(id, status, qty, amount) {
  const m = (CH.msgs[CH.open] || []).find((x) => x.id === id);
  if (!m || CH.busy) return;
  CH.busy = true; CH.err = ""; paintMarket();
  if (demo) m.deal = status ? { status, qty: status === "won" ? qty : null, amount: status === "won" ? amount : null } : null;
  else {
    const r = status ? await chatCall("deal_set", { p_message: id, p_status: status, p_qty: status === "won" ? qty : null, p_amount: status === "won" ? amount : null }) : await chatCall("deal_clear", { p_message: id });
    if (r.error) CH.err = r.error.code === "22023" ? "수량(1~100000)과 금액(0 이상)을 다시 확인해 주세요." : "표시하지 못했습니다. 잠시 뒤 다시 눌러 주세요.";
    else { const l = await chatCall("chat_messages", { p_conv: CH.open, p_limit: 100 }); if (!l.error) CH.msgs[CH.open] = l.data || []; }
  }
  if (typeof SD !== "undefined" && !demo) SD.state = "idle"; // 판매 현황은 다음에 열 때 다시 읽음
  CH.busy = false; paintMarket();
  if (status === "won" && !CH.err && typeof quoteOpen === "function") quoteOpen(id, "confirm"); // 성사 표시 뒤 확정서 초안을 바로 보여 줌
}
async function chatFileUrl(path) { // 비공개 파일: 60초짜리 링크로만 내려받음
  if (demo || !sb) return "";
  const { data, error } = await sb.storage.from("chat-files").createSignedUrl(path, 60);
  return error ? "" : data?.signedUrl || "";
}

/* 화면 */
const traitsText = (t) => (t && typeof t === "object" ? [...(Array.isArray(t.ages) ? t.ages : []).map((v) => labelOf(typeof TARGETS !== "undefined" ? TARGETS : [], v)), typeof t.price === "string" && labelOf(typeof PRICES !== "undefined" ? PRICES : [], t.price), ...(Array.isArray(t.styles) ? t.styles : []).map((v) => labelOf(typeof STYLES !== "undefined" ? STYLES : [], v))].filter(Boolean).join(" · ") : "");
function cardHTML(m) {
  const p = m.payload || {}, row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "");
  const when = p.asap ? "빠를수록 좋음" : mdText(p.want_date), tr = traitsText(p.traits);
  const title = `[${esc(CARD_KIND[p.type] || "문의")}] ${esc(p.item || p.product_id || "")}${p.color ? ` · ${esc(p.color)}` : ""}`;
  return `<div class="ch-card" data-type="${esc(p.type || "")}"><b class="ch-card-t">${title}</b><dl>${row(p.type === "sample" ? "샘플 개수" : "수량", p.qty ? `${Number(p.qty)}${p.type === "sample" ? "개" : "장"}` : "")}${row("안경원", esc([p.shop_name, p.person && `담당 ${p.person}`].filter(Boolean).join(" · ")))}${row("받고 싶은 날짜", esc(when))}${row("업체 위치", esc(p.area))}${row("샘플 받을 주소", esc(p.ship_to))}${row("샘플 용도", esc(PURPOSE_NAME[p.purpose] || ""))}${row("배송방식", esc(CARD_DELIVERY[p.delivery] || ""))}${row("업체 특성", esc(tr))}${row("연락", p.contact ? `${esc(CARD_CONTACT[p.contact_method] || "")} ${contactHTML(p.contact)}` : "")}${p.legacy ? row("문구", esc(m.body)) : ""}</dl></div>`;
}
function filesHTML(m) {
  const fs = m.files || [];
  return fs.length ? `<ul class="ch-files">${fs.map((f) => `<li>${String(f.mime).startsWith("image/") ? `<img data-ch-img="${esc(f.path)}" alt="${esc(f.name)}" hidden>` : ""}<button type="button" class="link" data-ch="file" data-path="${esc(f.path)}">${esc(f.name)} <small>${sizeText(Number(f.size_bytes) || 0)}</small></button></li>`).join("")}</ul>` : "";
}
function msgHTML(m) {
  const mine = m.sender_role === "maker", note = MK.notes?.[m.legacy_inquiry_id];
  let body;
  if (m.kind === "inquiry_card") body = cardHTML(m) + dealHTML(m) + (typeof quoteBtnHTML === "function" ? quoteBtnHTML(m) : "") + (note ? noteHTML(note) : "");
  else if (m.kind === "quote" && typeof quoteCardHTML === "function") body = quoteCardHTML(m) + (typeof quoteReplyHTML === "function" ? quoteReplyHTML(m, CH.msgs[CH.open]) : "");
  else if (m.kind === "quote_reply" && typeof quoteReplyLine === "function") body = quoteReplyLine(m);
  else if (m.kind === "promo") body = `<div class="ch-promo"><b>[홍보] ${esc(m.payload?.title || "")}</b></div>${filesHTML(m)}`;
  else body = `${m.body ? `<p class="ch-text">${esc(m.body)}</p>` : ""}${filesHTML(m)}`;
  const seen = mine ? `<span class="ch-read${m.read_at ? " on" : ""}">${m.read_at ? `읽음 ${clock(m.read_at)}` : "안읽음"}</span>` : "";
  return `<li class="ch-m ${mine ? "me" : "you"}"><div class="ch-bub">${body}</div><small>${dayText(m.created_at)} ${clock(m.created_at)} ${seen}</small></li>`;
}
function chatListHTML() {
  return `<nav class="ch-list" aria-label="안경원 대화 목록">${CH.convs.map((c) => `<button type="button" class="ch-row${CH.open === c.conversation_id ? " on" : ""}" data-ch="open" data-id="${esc(c.conversation_id)}" aria-pressed="${CH.open === c.conversation_id}"><span class="ch-av" aria-hidden="true">${esc([...(c.other_name || "?")][0])}</span><span class="ch-w"><b>${esc(c.other_name || "안경원")}</b><small>${KIND_LABEL[c.last_kind] ? `[${KIND_LABEL[c.last_kind]}] ` : ""}${esc(c.last_body)}</small></span>${Number(c.unread) ? `<em class="ask-n">${Number(c.unread)}<span class="sr">개 안 읽음</span></em>` : ""}</button>`).join("")}</nav>`;
}
function chatThreadHTML() {
  const c = CH.convs.find((x) => x.conversation_id === CH.open);
  if (!c) return `<section class="ch-thread ch-empty"><p>왼쪽에서 안경원을 고르면 주고받은 문의와 글이 보입니다.</p></section>`;
  const msgs = CH.msgs[c.conversation_id];
  return `<section class="ch-thread" aria-label="${esc(c.other_name)}와의 대화"><header><b>${esc(c.other_name)}</b></header>
    ${CH.err ? `<p class="error" role="alert">${esc(CH.err)}</p>` : ""}
    ${msgs ? (msgs.length ? `<ol class="ch-msgs">${msgs.map(msgHTML).join("")}</ol>` : `<p class="peek">아직 주고받은 글이 없습니다.</p>`) : `<p class="peek">불러오는 중입니다.</p>`}
    <form class="ch-form" data-ch-form="${esc(c.conversation_id)}"><label class="sr" for="ch-text">답장</label><textarea id="ch-text" data-ch-draft="${esc(c.conversation_id)}" maxlength="4000" placeholder="안경원에 답장을 적어 주세요">${esc(CH.draft[c.conversation_id] || "")}</textarea><button type="submit" class="main"${CH.busy ? " disabled" : ""}>${CH.busy ? "보내는 중..." : "보내기"}</button></form></section>`;
}
// market.js의 asksHTML이 부릅니다. page=false는 내 작업실 첫 화면의 미리보기(최근 3곳)입니다.
function chatAsksHTML(page) {
  const n = chatUnread();
  if (!page) {
    return `<section class="asks" id="asks" data-page="0" aria-labelledby="asks-t"><div class="asks-head"><h2 id="asks-t">받은 문의${n ? ` <em>${n}</em>` : ""}</h2>${CH.convs.length ? `<button type="button" class="link" data-look="asks">전체 보기</button>` : ""}</div>
      ${CH.convs.length ? `<ul class="ask-list">${CH.convs.slice(0, 3).map((c) => `<li class="${Number(c.unread) ? "new" : ""}"><b>${esc(c.other_name)}</b> <small>${esc(c.last_body)}</small></li>`).join("")}</ul>` : `<div class="ask-none"><b>아직 받은 문의가 없습니다</b></div>`}</section>`;
  }
  const dg = !demo && AI.text && MK.asks.length ? `<p class="acts"><button type="button" class="sub" data-mk="digest"${digestBusy ? " disabled" : ""}>${digestBusy ? "정리하는 중..." : "✦ AI로 이전 문의 정리하기"}</button>${digestMsg ? ` <span class="note" role="status">${esc(digestMsg)}</span>` : ""}</p>` : "";
  return `<section class="asks ch" id="asks" data-page="1">${dg}${askErr ? `<p class="error" role="alert">${esc(askErr)}</p>` : ""}${CH.convs.length ? `<div class="ch-split">${chatListHTML()}${chatThreadHTML()}</div>` : `<div class="ask-none"><b>아직 받은 문의가 없습니다</b><p>안경원이 샘플·주문·조건을 문의하면 카드로 여기에 쌓입니다.</p></div>`}</section>`;
}
async function hydrateChatImages() { // 이미지 첨부는 서명된 링크를 받은 뒤에 보입니다
  for (const img of document.querySelectorAll("img[data-ch-img]:not([src])")) {
    const url = await chatFileUrl(img.dataset.chImg);
    if (url) { img.src = url; img.hidden = false; }
  }
}

document.addEventListener("click", async (e) => {
  const b = e.target.closest?.("[data-ch]");
  if (!b) return;
  const { ch, id, path } = b.dataset;
  if (ch === "open") chatOpen(id);
  if (ch === "deal-lost") chatDeal(id, "lost");
  if (ch === "deal-clear") chatDeal(id, null);
  if (ch === "file") {
    if (demo) { CH.err = "예시 화면이라 파일을 받을 수 없습니다."; paintMarket(); return; }
    const url = await chatFileUrl(path);
    if (url) window.open(url, "_blank", "noopener"); else { CH.err = "파일을 받지 못했습니다. 잠시 뒤 다시 눌러 주세요."; paintMarket(); }
  }
});
document.addEventListener("input", (e) => { const t = e.target; if (t.matches?.("[data-ch-draft]")) CH.draft[t.dataset.chDraft] = t.value; });
document.addEventListener("submit", (e) => {
  const d = e.target.closest?.("[data-ch-deal]");
  if (d) { e.preventDefault(); const q = Number(d.elements.qty.value); if (!Number.isInteger(q) || q < 1 || q > 100000) { CH.err = "수량은 1~100000 사이 숫자로 적어 주세요."; paintMarket(); return; } const raw = d.elements.amount.value.trim(), a = raw === "" ? null : Number(raw); if (a !== null && (!Number.isInteger(a) || a < 0 || a > 1e10)) { CH.err = "금액은 0 이상의 숫자(원)로 적어 주세요."; paintMarket(); return; } chatDeal(d.dataset.chDeal, "won", q, a); return; }
  const f = e.target.closest?.("[data-ch-form]");
  if (!f) return;
  e.preventDefault();
  chatSendText(f.dataset.chForm);
});
