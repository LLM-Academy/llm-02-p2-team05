// 제안·문의 페이지의 '대화'와 '홍보' 구역. 브랜드와 주고받은 글·문의 카드(대화)와 브랜드가 보낸 홍보(이미지·HTML·첨부)를 나눠 보여 줍니다.
// 표와 함수는 apps/server/sql/chat_v1.sql. 남이 적은 값은 모두 esc(), 홍보 HTML은 스크립트가 막힌 칸막이(sandbox) 안에서만 보입니다.
const NO_CHAT = { state: "idle", convs: [], msgs: {}, open: "", draft: {}, err: "", busy: false, promoOpen: "", replyOpen: "" }; // state: idle, wait, ok, none(함수 없음), fail
let CT = { ...NO_CHAT };
const clearChat = () => { CT = { ...NO_CHAT, msgs: {}, draft: {} }; PROMO_TRIED.clear(); IMG_URL.clear(); };
const chatRooms = () => (CT.state === "ok" ? CT.convs : []);
const clockOf = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" }); };
const sizeOf = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`);
const mdOf = (s) => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(s || "")); return m ? `${+m[1]}/${+m[2]}` : ""; };
const CARD_NAME = { sample: "샘플 문의", order: "본 주문", terms: "가격·조건 확인" };
const DELIV_NAME = { courier: "택배", visit: "방문 수령", any: "상관없음" };
const PURPOSE_NAME = { display: "진열용", customer: "손님 착용용", review: "검토용" };
const CONTACT_NAME = { phone: "전화", sms: "문자", email: "이메일" };

// 예시 안경원(?demo)용 지어낸 대화
function demoChat() {
  const ago = hoursAgo;
  const card = { type: "sample", product_id: "G04", item: "예시 모델 D", color: "C1, C2", colors: ["C1", "C2"], ship_to: "동네 A 예시로 1, 1층", purpose: "display", qty: 2, want_date: "2026-12-24", asap: false, area: "동네 A", delivery: "courier", traits: { ages: ["middle"], price: "high", styles: [] }, contact_method: "phone", contact: "010-0000-0000" };
  return { state: "ok", err: "", busy: false, draft: {}, open: "", promoOpen: "",
    convs: [{ conversation_id: "c1", other_id: "m1", other_name: "예시 공장 나", last_kind: "text", last_body: "샘플은 이번 주에 보내 드리겠습니다", last_at: ago(2), unread: 2 }],
    msgs: { c1: [
      { id: "a1", sender_role: "shop", kind: "inquiry_card", body: "[샘플 문의] 예시 모델 D · C1, C2 샘플 2개", payload: card, created_at: ago(30), read_at: ago(28), files: [] },
      { id: "a1b", sender_role: "shop", kind: "text", body: "납기가 어떻게 되나요?", payload: {}, created_at: ago(29.9), read_at: ago(28), files: [] },
      { id: "aq", sender_role: "maker", kind: "quote", body: "", payload: { doc: "quote", card_id: "a1", type: "order", item: "예시 모델 D", color: "C1", qty: 50, unit_price: 12000, total: 600000, want_date: "2026-12-24", asap: false, delivery: "courier", ship_to: "동네 A 예시로 1, 1층", lead_days: 14, valid_until: "2027-01-15", terms: "선입금 30%", promo: "12월 한정 5% 할인" }, created_at: ago(3), read_at: ago(2.5), files: [] },
      { id: "a2", sender_role: "maker", kind: "text", body: "샘플은 이번 주에 보내 드리겠습니다", payload: {}, created_at: ago(2), read_at: null, files: [] },
      { id: "a3", sender_role: "maker", kind: "promo", body: "", payload: { title: "겨울 신제품 안내", html: '<h2>겨울 신제품</h2><p>가벼운 티타늄 테를 소개합니다.</p><script>window.top.__x=1<\/script>', catalog_link: "https://example.com/catalog", pdf_link: null }, created_at: ago(5), read_at: null, files: [{ id: "f1", name: "catalog.pdf", path: "promo/m1/x.pdf", mime: "application/pdf", size_bytes: 204800 }] }] } };
}
const ctCall = async (fn, args) => { try { return await sb.rpc(fn, args); } catch (error) { return { error }; } };
async function loadChat(force) {
  if (demo) { if (CT.state !== "ok") CT = demoChat(); return; }
  if (!sb || !USER || !joined() || CT.state === "wait" || (CT.state !== "idle" && !force)) return;
  const id = USER.id, keep = CT.state === "ok";
  if (!keep) CT.state = "wait";
  const r = await ctCall("chat_list", {});
  if (USER?.id !== id) return;
  CT = r.error ? { ...CT, state: CHAT_MISSING.includes(r.error.code) ? "none" : "fail" } : { ...CT, state: "ok", convs: r.data || [] };
  paintMall();
  if (CT.state === "ok") loadRooms(force); // 보낸 문의 카드는 대화방 안에 있으므로 방마다 글을 읽어 옴
}
// 방마다 글을 읽음. force면 이미 읽은 방도 다시 읽음 (방금 카드를 보낸 뒤)
async function loadRooms(force) {
  if (demo) return;
  const todo = CT.convs.filter((c) => force || (!CT.msgs[c.conversation_id] && !PROMO_TRIED.has(c.conversation_id)));
  if (!todo.length) return;
  todo.forEach((c) => PROMO_TRIED.add(c.conversation_id));
  await Promise.all(todo.map((c) => loadRoom(c.conversation_id)));
  paintMall();
}
async function loadRoom(id) {
  if (demo) return;
  const r = await ctCall("chat_messages", { p_conv: id, p_limit: 100 });
  if (r.error) CT.err = "대화를 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요."; else CT.msgs[id] = r.data || [];
}
async function markRead(id, ids) { // 열어 본 글을 읽음으로 (브랜드가 보낸 글만, 서버가 한 번 더 거릅니다)
  const room = CT.convs.find((c) => c.conversation_id === id), list = (CT.msgs[id] || []).filter((m) => ids.includes(m.id) && m.sender_role === "maker" && !m.read_at);
  if (!list.length) return;
  if (!demo && (await ctCall("chat_mark_read", { p_ids: list.map((m) => m.id) })).error) return;
  const now = new Date().toISOString();
  list.forEach((m) => { m.read_at = now; });
  if (room) room.unread = Math.max(0, (Number(room.unread) || 0) - list.length);
}
const isPromo = (m) => m.kind === "promo";
async function openRoom(id) {
  CT.open = id; CT.err = ""; paintMall();
  await loadRoom(id);
  if (CT.open !== id) return;
  await markRead(id, (CT.msgs[id] || []).filter((m) => !isPromo(m)).map((m) => m.id)); // 홍보는 따로 열어야 읽음
  paintMall();
}
async function sendReply(id) {
  const text = (CT.draft[id] || "").trim();
  if (!text || CT.busy) return;
  CT.busy = true; CT.err = ""; paintMall();
  if (demo) { (CT.msgs[id] ||= []).push({ id: `d${Date.now()}`, sender_role: "shop", kind: "text", body: text, payload: {}, created_at: new Date().toISOString(), read_at: null, files: [] }); CT.draft[id] = ""; }
  else {
    const r = await ctCall("chat_send", { p_conv: id, p_kind: "text", p_body: text, p_payload: {}, p_files: [] });
    if (r.error) CT.err = "보내지 못했습니다. 잠시 뒤 다시 눌러 주세요."; else { CT.draft[id] = ""; await loadRoom(id); }
  }
  CT.busy = false; paintMall();
}
async function fileUrl(path) { // 비공개 파일은 60초짜리 링크로만 받습니다
  if (demo || !sb) return "";
  const { data, error } = await sb.storage.from("chat-files").createSignedUrl(path, 60);
  return error ? "" : data?.signedUrl || "";
}
// 홍보 구역은 열 때 방마다 글을 읽어 옵니다 (홍보만 골라 보여 줌)
const PROMO_TRIED = new Set(); // 한 방은 한 번만 읽어 봄 (실패해도 다시 읽지 않음. 그리기가 끝없이 되풀이되지 않게)
const loadPromos = () => loadRooms(false);
const promosOf = () => CT.convs.flatMap((c) => (CT.msgs[c.conversation_id] || []).filter(isPromo).map((m) => ({ ...m, room: c.conversation_id, from: c.other_name }))).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
const unreadPromos = () => promosOf().filter((m) => !m.read_at).length;
const roomUnread = (c) => Math.max(0, (Number(c.unread) || 0) - (CT.msgs[c.conversation_id] || []).filter((m) => isPromo(m) && !m.read_at).length); // 홍보는 홍보 구역에서 셈
const talkUnread = () => CT.convs.reduce((n, c) => n + roomUnread(c), 0);

/* 그리기 */
function filesList(m) {
  const fs = m.files || [];
  return fs.length ? `<ul class="ct-files">${fs.map((f) => `<li>${String(f.mime).startsWith("image/") ? `<img data-ct-img="${esc(f.path)}" alt="${esc(f.name)}" hidden>` : ""}<button type="button" class="back-btn" data-ct="file" data-path="${esc(f.path)}">${esc(f.name)} 받기 <small>${sizeOf(Number(f.size_bytes) || 0)}</small></button></li>`).join("")}</ul>` : "";
}
function cardView(m) {
  const p = m.payload || {}, row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "");
  const tr = typeof traitsLine === "function" ? traitsLine(p.traits) : "";
  return `<div class="ct-card"><b>[${esc(CARD_NAME[p.type] || "문의")}] ${esc(p.item || p.product_id || "")}${p.color ? ` · ${esc(p.color)}` : ""}</b><dl>${row(p.type === "sample" ? "샘플 개수" : "수량", p.qty ? `${Number(p.qty)}${p.type === "sample" ? "개" : "장"}` : "")}${row("받고 싶은 날짜", p.asap ? "빠를수록 좋음" : esc(mdOf(p.want_date)))}${row("업체 위치", esc(p.area))}${row("샘플 받을 주소", esc(p.ship_to))}${row("샘플 용도", esc(PURPOSE_NAME[p.purpose] || ""))}${row("받는 방법", esc(DELIV_NAME[p.delivery]))}${row("업체 특성", esc(tr))}${row("연락", p.contact ? `${esc(CONTACT_NAME[p.contact_method] || "")} ${esc(p.contact)}` : "")}${p.legacy ? row("문구", esc(m.body)) : ""}</dl>${m.deal ? `<p class="ct-deal" data-st="${esc(m.deal.status)}">${m.deal.status === "won" ? `성사 · ${Number(m.deal.qty)}장` : "불발"}</p>` : ""}</div>`;
}
// 브랜드가 보낸 견적서·확정서(kind=quote). 제품·수량·날짜·받을 곳은 서버가 문의 카드에서 채운 값입니다.
const wonText = (n) => `${Number(n || 0).toLocaleString("ko-KR")}원`;
function docView(m) {
  const p = m.payload || {}, row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "");
  const name = p.doc === "confirm" ? (p.type === "sample" ? "확인서" : "확정서") : "견적서";
  const when = p.asap ? "빠를수록 좋음" : mdOf(p.want_date);
  return `<div class="ct-card ct-doc" data-doc="${esc(p.doc || "")}"><b>[${esc(name)}] ${esc(p.item || p.product_id || "")}${p.color ? ` · ${esc(p.color)}` : ""}</b>${p.promo ? `<p class="ct-promo-line">${esc(p.promo)}</p>` : ""}
    <dl>${row("수량", p.qty ? `${Number(p.qty)}${p.type === "sample" ? "개" : "장"}` : "")}${row("단가", p.unit_price != null ? wonText(p.unit_price) : "")}${row("받고 싶은 날짜", esc(when))}${row("받는 방법", esc(DELIV_NAME[p.delivery] || ""))}${row("받을 곳", esc(p.ship_to))}${row("납기", p.lead_days != null ? `주문 후 ${Number(p.lead_days)}일` : "")}${row("유효기간", p.valid_until ? `${esc(p.valid_until)}까지` : "")}${row("조건", esc(p.terms))}</dl>
    ${p.total != null ? `<p class="ct-total"><span>${p.doc === "confirm" ? "확정 금액" : "총액"}</span> <b>${wonText(p.total)}</b></p>` : ""}</div>`;
}
const REPLY_TEXT = { accept: "수락", revise: "수정 요청", decline: "거절" };
const myReplyOf = (m) => [...(CT.msgs[CT.open] || [])].reverse().find((x) => x.kind === "quote_reply" && x.payload?.quote_id === m.id);
function replyLine(m) {
  const p = m.payload || {};
  return `<p class="ct-text"><b>견적서 ${esc(REPLY_TEXT[p.action] || "답")}</b> · ${esc(p.item || "")}${p.note ? `<br>${esc(p.note)}` : ""}</p>`;
}
// 견적서 아래: 안경원이 수락·수정 요청·거절로 답함 (브랜드가 보낸 견적서에만, 확정서에는 없음)
function quoteAnswer(m) {
  if (m.sender_role !== "maker" || m.payload?.doc !== "quote") return "";
  const r = myReplyOf(m), open = CT.replyOpen === m.id;
  const done = r ? `<p class="ct-qreply" data-act="${esc(r.payload.action)}">내 답: <b>${esc(REPLY_TEXT[r.payload.action] || "")}</b>${r.payload.note ? ` · ${esc(r.payload.note)}` : ""}</p>` : "";
  const form = open ? `<form class="ct-qform" data-ct-qr="${esc(m.id)}" novalidate><label>수정해 달라는 내용 <textarea name="note" maxlength="300" placeholder="예: 단가를 11,000원으로 부탁드립니다"></textarea></label><p class="acts"><button type="button" class="back-btn" data-ct="qr-close">취소</button> <button type="submit" class="sub">수정 요청 보내기</button></p></form>` : "";
  const buttons = `<p class="acts ct-qacts"><button type="button" class="sub" data-ct="qr" data-act="accept" data-id="${esc(m.id)}"${CT.busy ? " disabled" : ""}>수락</button> <button type="button" class="back-btn" data-ct="qr-open" data-id="${esc(m.id)}">수정 요청</button> <button type="button" class="back-btn" data-ct="qr" data-act="decline" data-id="${esc(m.id)}"${CT.busy ? " disabled" : ""}>거절</button></p>`;
  return done + (r ? "" : open ? form : buttons); // 답한 뒤에는 버튼을 숨김
}
async function quoteAnswerSend(id, action, note) {
  const q = (CT.msgs[CT.open] || []).find((x) => x.id === id);
  if (!q || CT.busy) return;
  CT.busy = true; CT.err = ""; paintMall();
  if (demo) (CT.msgs[CT.open] ||= []).push({ id: `r${Date.now()}`, sender_role: "shop", kind: "quote_reply", body: "", payload: { quote_id: id, action, note, item: q.payload?.item, total: q.payload?.total }, created_at: new Date().toISOString(), read_at: null, files: [] });
  else {
    const r = await ctCall("quote_reply", { p_quote: id, p_action: action, p_note: note });
    if (r.error) CT.err = r.error.code === "22023" ? "견적서 유효기간이 지났거나 내용이 맞지 않습니다. 수정 요청은 내용을 적어 주세요." : "보내지 못했습니다. 잠시 뒤 다시 눌러 주세요.";
    else await loadRoom(CT.open);
  }
  CT.replyOpen = ""; CT.busy = false; paintMall();
}
function bubble(m) {
  const mine = m.sender_role === "shop";
  const body = m.kind === "inquiry_card" ? cardView(m) : m.kind === "quote" ? docView(m) + quoteAnswer(m) : m.kind === "quote_reply" ? replyLine(m) : `${m.body ? `<p class="ct-text">${esc(m.body)}</p>` : ""}${filesList(m)}`;
  const seen = mine ? `<span class="ct-read${m.read_at ? " on" : ""}">${m.read_at ? `읽음 ${clockOf(m.read_at)}` : "안읽음"}</span>` : "";
  return `<li class="ct-m ${mine ? "me" : "you"}"><div class="ct-bub">${body}</div><small>${dayOf(m.created_at)} ${clockOf(m.created_at)} ${seen}</small></li>`;
}
function talkList() {
  if (CT.state !== "ok") return `<p class="peek" role="status">${{ idle: "불러오는 중입니다.", wait: "불러오는 중입니다.", fail: `불러오지 못했습니다. <button type="button" class="back-btn" data-ct="retry">다시 시도</button>`, none: "대화 기능을 준비하고 있습니다." }[CT.state]}</p>`;
  if (!CT.convs.length) return `<p class="peek">아직 주고받은 대화가 없습니다. 안경 상세에서 문의 카드를 보내 보세요.</p>`;
  const room = CT.convs.find((c) => c.conversation_id === CT.open), msgs = room && CT.msgs[room.conversation_id];
  const list = `<ul class="ct-rooms">${CT.convs.map((c) => `<li><button type="button" class="ct-room${CT.open === c.conversation_id ? " on" : ""}" data-ct="room" data-id="${esc(c.conversation_id)}" aria-pressed="${CT.open === c.conversation_id}"><b>${esc(c.other_name || "브랜드")}</b><small>${esc(c.last_body)}</small>${roomUnread(c) ? `<em>${roomUnread(c)}<span class="sr">개 안 읽음</span></em>` : ""}</button></li>`).join("")}</ul>`;
  const talk = (msgs || []).filter((m) => !isPromo(m));
  const thread = room ? `<section class="ct-thread" aria-label="${esc(room.other_name)}와의 대화"><h2>${esc(room.other_name)}</h2>${CT.err ? `<p class="error" role="alert">${esc(CT.err)}</p>` : ""}${msgs ? (talk.length ? `<ol class="ct-msgs">${talk.map(bubble).join("")}</ol>` : `<p class="peek">아직 주고받은 글이 없습니다.</p>`) : CT.err ? `<p class="peek"><button type="button" class="back-btn" data-ct="room" data-id="${esc(room.conversation_id)}">다시 시도</button></p>` : `<p class="peek">불러오는 중입니다.</p>`}
    <form class="ct-form" data-ct-form="${esc(room.conversation_id)}"><label class="sr" for="ct-text">답장</label><textarea id="ct-text" data-ct-draft="${esc(room.conversation_id)}" maxlength="4000" placeholder="브랜드에 보낼 글">${esc(CT.draft[room.conversation_id] || "")}</textarea><button type="submit" class="main"${CT.busy ? " disabled" : ""}>${CT.busy ? "보내는 중..." : "보내기"}</button></form></section>` : `<p class="peek">브랜드를 고르면 주고받은 문의와 글이 보입니다.</p>`;
  return `<div class="ct-split">${list}${thread}</div>`;
}
const httpsUrl = (u) => (typeof u === "string" && /^https:\/\//.test(u) ? u : "");
function promoList() {
  if (CT.state !== "ok") return talkList();
  const list = promosOf();
  if (!list.length) return `<p class="peek">브랜드가 보낸 홍보가 아직 없습니다.</p>`;
  return `<ul class="ct-promos">${list.map((m) => {
    const p = m.payload || {}, on = CT.promoOpen === m.id;
    const link = (u, t) => (httpsUrl(u) ? `<a class="sub" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : "");
    return `<li class="ct-promo${m.read_at ? "" : " new"}"><button type="button" class="ct-ph" data-ct="promo" data-id="${esc(m.id)}" data-room="${esc(m.room)}" aria-expanded="${on}"><b>${esc(p.title || "홍보")}</b><small>${esc(m.from)} · ${dayOf(m.created_at)}</small>${m.read_at ? "" : pill("새 홍보", "new")}</button>
      ${on ? `<div class="ct-pbody"><iframe sandbox="" referrerpolicy="no-referrer" title="${esc(p.title || "홍보")}" srcdoc="${esc(p.html || "")}"></iframe><p class="acts">${link(p.catalog_link, "카탈로그 보기")}${link(p.pdf_link, "PDF 보기")}</p>${filesList(m)}</div>` : ""}</li>`;
  }).join("")}</ul>`;
}
const IMG_URL = new Map(); // 경로 → [링크, 만든 시각]. 60초짜리 링크라 50초만 다시 씀 (그릴 때마다 새로 받지 않게)
async function hydrateImages() {
  for (const img of document.querySelectorAll("img[data-ct-img]:not([src])")) {
    const path = img.dataset.ctImg, hit = IMG_URL.get(path);
    const u = hit && Date.now() - hit[1] < 50000 ? hit[0] : await fileUrl(path);
    if (u) { IMG_URL.set(path, [u, hit && hit[0] === u ? hit[1] : Date.now()]); if (img.isConnected) { img.src = u; img.hidden = false; } }
  }
}

document.addEventListener("click", async (e) => {
  const b = e.target.closest?.("[data-ct]");
  if (!b) return;
  const { ct, id, path, room } = b.dataset;
  if (ct === "room") openRoom(id);
  if (ct === "retry") { CT.state = "idle"; CT.err = ""; paintMall(); loadChat(true); }
  if (ct === "qr") quoteAnswerSend(id, b.dataset.act, "");
  if (ct === "qr-open") { CT.replyOpen = id; paintMall(); }
  if (ct === "qr-close") { CT.replyOpen = ""; paintMall(); }
  if (ct === "promo") {
    CT.promoOpen = CT.promoOpen === id ? "" : id; paintMall();
    if (CT.promoOpen) { await markRead(room, [id]); paintMall(); }
  }
  if (ct === "file") {
    if (demo) { CT.err = "예시 화면이라 파일을 받을 수 없습니다."; paintMall(); return; }
    const u = await fileUrl(path);
    if (u) window.open(u, "_blank", "noopener"); else { CT.err = "파일을 받지 못했습니다. 잠시 뒤 다시 눌러 주세요."; paintMall(); }
  }
});
document.addEventListener("input", (e) => { const t = e.target; if (t.matches?.("[data-ct-draft]")) CT.draft[t.dataset.ctDraft] = t.value; });
document.addEventListener("submit", (e) => { const q = e.target.closest?.("[data-ct-qr]"); if (q) { e.preventDefault(); const note = q.elements.note.value.trim(); if (!note) { CT.err = "수정해 달라는 내용을 적어 주세요."; paintMall(); return; } quoteAnswerSend(q.dataset.ctQr, "revise", note); return; } const f = e.target.closest?.("[data-ct-form]"); if (f) { e.preventDefault(); sendReply(f.dataset.ctForm); } });
