// 견적서·확정서 (브랜드 → 안경원): 받은 문의 카드 아래에서 자동으로 채워 미리보기를 거쳐 보냅니다. 함수는 apps/server/sql/quote_v1.sql의 quote_send·quote_defaults.
// - 견적서: 본 주문·가격 확인 카드에 답할 때 (단가 필수, 총액 = 수량 × 단가)
// - 확정서: 성사 표시 뒤 (수량·금액은 성사 표시의 값). 샘플은 금액 없는 확인서
// 제품 이름·수량·날짜·배송지는 카드에서 서버가 채우므로 여기서는 읽기만 합니다. 남이 적은 값은 모두 esc()를 거칩니다.
const DOC_NAME = { quote: "견적서", confirm: "확정서" };
const docLabel = (doc, type) => (doc === "confirm" && type === "sample" ? "확인서" : DOC_NAME[doc] || "문서"); // 샘플 문의는 금액 없는 확인서
let QD = null; // 작성 중인 문서: { id: 카드 메시지 번호, doc, step: edit|preview, v: 입력값, err, busy }
function quoteClear() { QD = null; }
const ymdToday = () => new Date().toLocaleDateString("sv-SE");
const cardOf = (id) => (CH.msgs[CH.open] || []).find((x) => x.id === id);

function quoteQty(m, doc) { return doc === "confirm" ? Number(m.deal?.qty) || 0 : Number(m.payload?.qty) || 0; }
function quoteTotal(m, doc, v) { // 총액: 확정서는 성사 표시의 금액이 우선, 없으면 수량 × 단가
  const up = v.unit_price === "" ? null : Number(v.unit_price), q = quoteQty(m, doc);
  if (m.payload?.type === "sample") return null; // 샘플은 금액 없는 확인서
  if (doc === "confirm" && m.deal?.amount != null) return Number(m.deal.amount);
  return up !== null && Number.isFinite(up) && q ? up * q : null;
}
function quoteCheck(m, doc, v) { // 틀린 곳이 있으면 안내 글, 맞으면 ""
  const num = (s) => (s === "" ? null : Number(s));
  const up = num(v.unit_price), ld = num(v.lead_days);
  const isSample = m.payload?.type === "sample", needPrice = doc === "quote" || (!isSample && m.deal?.amount == null);
  if (isSample) v = { ...v, unit_price: "" };
  if (up === null ? needPrice : !Number.isInteger(up) || up < 0 || up > 1e9) return "단가는 0 이상의 숫자(원)로 적어 주세요.";
  if (ld !== null && (!Number.isInteger(ld) || ld < 0 || ld > 365)) return "납기는 0~365일 사이 숫자로 적어 주세요.";
  if (v.valid_until && v.valid_until < ymdToday()) return "유효기간은 오늘 이후 날짜로 골라 주세요.";
  if (v.terms.length > 300) return "조건은 300자 안으로 적어 주세요.";
  if (v.promo.length > 60) return "프로모션 문구는 60자 안으로 적어 주세요.";
  return "";
}

// 문서 모양 (미리보기와 대화방에 올라간 문서가 같은 모양). d = { doc, item, color, qty, unit_price, total, want_date, asap, delivery, ship_to, lead_days, valid_until, terms, promo, type }
function docBodyHTML(d) {
  const row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "");
  const unit = d.type === "sample" ? "개" : "장";
  const when = d.asap ? "빠를수록 좋음" : mdText(d.want_date);
  return `<div class="ch-doc" data-doc="${esc(d.doc)}"><b class="ch-card-t">[${esc(docLabel(d.doc, d.type))}] ${esc(d.item || d.product_id || "")}${d.color ? ` · ${esc(d.color)}` : ""}</b>
    ${d.promo ? `<p class="ch-promo-line">${esc(d.promo)}</p>` : ""}
    <dl>${row("수량", d.qty ? `${Number(d.qty)}${unit}` : "")}${row("단가", d.unit_price != null ? krw(d.unit_price) : "")}${row("받고 싶은 날짜", esc(when))}${row("받는 방법", esc(CARD_DELIVERY[d.delivery] || ""))}${row("받을 곳", esc(d.ship_to))}${row("납기", d.lead_days != null ? `주문 후 ${Number(d.lead_days)}일` : "")}${row("유효기간", d.valid_until ? esc(d.valid_until) + "까지" : "")}${row("조건", esc(d.terms))}</dl>
    ${d.total != null ? `<p class="ch-total"><span>${d.doc === "confirm" ? "확정 금액" : "총액"}</span> <b>${krw(d.total)}</b></p>` : ""}</div>`;
}
const REPLY_NAME = { accept: "수락", revise: "수정 요청", decline: "거절" };
const lastReply = (m, msgs) => [...(msgs || [])].reverse().find((x) => x.kind === "quote_reply" && x.payload?.quote_id === m.id);
function quoteReplyHTML(m, msgs) { // 견적서 아래: 안경원의 가장 최근 답 (수락·수정 요청·거절)
  const r = m.payload?.doc === "quote" && lastReply(m, msgs);
  return r ? `<p class="ch-qreply" data-act="${esc(r.payload.action)}"><b>안경원 답: ${esc(REPLY_NAME[r.payload.action] || "")}</b>${r.payload.note ? ` · ${esc(r.payload.note)}` : ""}</p>` : "";
}
function quoteReplyLine(m) { // 대화에 올라온 답 글
  const p = m.payload || {};
  return `<p class="ch-text"><b>견적서 ${esc(REPLY_NAME[p.action] || "답")}</b> · ${esc(p.item || "")}${p.note ? `<br>${esc(p.note)}` : ""}</p>`;
}
function quoteCardHTML(m) { return docBodyHTML({ ...(m.payload || {}), doc: m.payload?.doc }); }

function quoteBtnHTML(m) { // 카드 아래: 작성 중이면 폼, 아니면 버튼과 보낸 기록
  if (m.sender_role !== "shop") return "";
  if (QD && QD.id === m.id) return quoteFormHTML(m);
  const type = m.payload?.type, sent = (CH.msgs[CH.open] || []).filter((x) => x.kind === "quote" && x.payload?.card_id === m.id);
  const n = (doc) => sent.filter((x) => x.payload?.doc === doc).length;
  const btn = (doc, text) => `<button type="button" class="sub" data-qd="open" data-doc="${doc}" data-id="${esc(m.id)}">${text}</button>`;
  const acts = (type !== "sample" ? btn("quote", "견적서 보내기") : "") + (m.deal?.status === "won" ? btn("confirm", type === "sample" ? "확인서 보내기" : "확정서 보내기") : "");
  const hist = sent.length ? `<small class="ch-sent">${n("quote") ? `견적서 ${n("quote")}회` : ""}${n("quote") && n("confirm") ? " · " : ""}${n("confirm") ? `${type === "sample" ? "확인서" : "확정서"} ${n("confirm")}회` : ""} 보냄</small>` : "";
  return acts || hist ? `<div class="ch-qd-acts">${acts}${hist}</div>` : "";
}
function quoteFormHTML(m) {
  const { doc, step, v } = QD, type = m.payload?.type, label = docLabel(doc, type);
  const sum = { doc, type, item: m.payload?.item, color: m.payload?.color, qty: quoteQty(m, doc), unit_price: v.unit_price === "" ? null : Number(v.unit_price), total: quoteTotal(m, doc, v),
    want_date: m.payload?.want_date, asap: m.payload?.asap, delivery: m.payload?.delivery, ship_to: m.payload?.ship_to || m.payload?.area,
    lead_days: v.lead_days === "" ? null : Number(v.lead_days), valid_until: v.valid_until, terms: v.terms, promo: v.promo };
  const err = QD.err ? `<p class="error" role="alert">${esc(QD.err)}</p>` : "";
  if (step === "preview") {
    return `<div class="ch-qd" data-qd-step="preview"><p class="peek">${esc(label)}를 이 내용으로 안경원에 보냅니다. 확인해 주세요.</p>${docBodyHTML(sum)}${err}
      <p class="acts"><button type="button" class="sub" data-qd="edit"${QD.busy ? " disabled" : ""}>수정</button><button type="button" class="main" data-qd="send"${QD.busy ? " disabled" : ""}>${QD.busy ? "보내는 중..." : "보내기"}</button></p></div>`;
  }
  const priceNote = doc === "confirm" && m.deal?.amount != null ? `<p class="peek">성사 표시에 적은 금액 ${krw(m.deal.amount)}을 총액으로 씁니다. 단가는 적지 않아도 됩니다.</p>` : "";
  return `<form class="ch-qd" data-qd-form novalidate><p class="peek">${esc(label)} 초안입니다. 카드의 내용이 자동으로 채워졌습니다.</p>
    <dl class="ch-qd-sum"><div><dt>제품</dt><dd>${esc(m.payload?.item || "")}${m.payload?.color ? ` · ${esc(m.payload.color)}` : ""}</dd></div><div><dt>수량</dt><dd>${sum.qty}${type === "sample" ? "개" : "장"}${doc === "confirm" ? " (성사 수량)" : ""}</dd></div>${m.payload?.asap || m.payload?.want_date ? `<div><dt>받고 싶은 날짜</dt><dd>${esc(m.payload.asap ? "빠를수록 좋음" : mdText(m.payload.want_date))}</dd></div>` : ""}${sum.ship_to ? `<div><dt>받을 곳</dt><dd>${esc(sum.ship_to)}</dd></div>` : ""}</dl>${priceNote}
    ${type === "sample" ? "" : `<label>단가(원) <input type="number" name="unit_price" min="0" max="1000000000" step="1" value="${esc(v.unit_price)}"></label>`}
    <label>납기(주문 후 며칠, 선택) <input type="number" name="lead_days" min="0" max="365" value="${esc(v.lead_days)}"></label>
    <label>유효기간(선택) <input type="date" name="valid_until" min="${ymdToday()}" value="${esc(v.valid_until)}"></label>
    <label>조건(선택, 300자까지) <textarea name="terms" maxlength="300" placeholder="예: 선입금 30%, 택배비 별도">${esc(v.terms)}</textarea></label>
    <label>프로모션 문구(선택, 한 줄) <input name="promo" maxlength="60" value="${esc(v.promo)}" placeholder="예: 12월 한정 5% 할인"></label>
    <p class="ch-total" aria-live="polite"><span>${doc === "confirm" ? "확정 금액" : "총액"}</span> <b data-qd-total>${sum.total != null ? krw(sum.total) : "-"}</b></p>${err}
    <p class="acts"><button type="button" class="link" data-qd="cancel">취소</button><button type="submit" class="main">미리보기</button></p></form>`;
}

async function quoteOpen(id, doc) {
  const m = cardOf(id);
  if (!m) return;
  QD = { id, doc, step: "edit", v: { unit_price: "", lead_days: "", valid_until: "", terms: "", promo: "" }, err: "", busy: false };
  if (m.payload?.type === "sample") QD.v.unit_price = "";
  else if (demo) { QD.v.unit_price = "10000"; QD.v.lead_days = "14"; QD.v.terms = "선입금 30%"; }
  paintMarket();
  if (!demo && m.payload?.type !== "sample") { // 같은 제품에 보낸 지난 견적서의 단가·납기·조건으로 미리 채움
    const r = await chatCall("quote_defaults", { p_card: id });
    if (QD && QD.id === id && !r.error && r.data) { const v = QD.v; if (v.unit_price === "") v.unit_price = r.data.unit_price ?? ""; if (v.lead_days === "") v.lead_days = r.data.lead_days ?? ""; if (!v.terms) v.terms = r.data.terms || ""; paintMarket(); }
  }
}
async function quoteSend() {
  const m = QD && cardOf(QD.id);
  if (!m || QD.busy) return;
  const { doc, v } = QD;
  QD.busy = true; QD.err = ""; paintMarket();
  const total = quoteTotal(m, doc, v);
  if (demo) {
    CH.msgs[CH.open].push({ id: `q${Date.now()}`, sender_role: "maker", kind: "quote", body: "", read_at: null, files: [], created_at: new Date().toISOString(),
      payload: { doc, card_id: m.id, type: m.payload.type, item: m.payload.item, color: m.payload.color, qty: quoteQty(m, doc), unit_price: v.unit_price === "" ? null : Number(v.unit_price), total,
        want_date: m.payload.want_date, asap: m.payload.asap, delivery: m.payload.delivery, ship_to: m.payload.ship_to || m.payload.area, lead_days: v.lead_days === "" ? null : Number(v.lead_days), valid_until: v.valid_until || null, terms: v.terms, promo: v.promo } });
    QD = null; paintMarket(); return;
  }
  const r = await chatCall("quote_send", { p_card: m.id, p_doc: doc, p_unit_price: v.unit_price === "" ? null : Number(v.unit_price), p_lead_days: v.lead_days === "" ? null : Number(v.lead_days),
    p_valid_until: v.valid_until || null, p_terms: v.terms, p_promo: v.promo });
  if (!QD) return;
  if (r.error) { QD.busy = false; QD.err = r.error.code === "22023" ? "입력을 다시 확인해 주세요. (성사 전 확정서, 유효기간 지남 등)" : CHAT_MISSING.includes(r.error.code) ? "견적서 기능이 아직 준비되지 않았습니다." : "보내지 못했습니다. 잠시 뒤 다시 눌러 주세요."; paintMarket(); return; }
  const l = await chatCall("chat_messages", { p_conv: CH.open, p_limit: 100 });
  if (!l.error) CH.msgs[CH.open] = l.data || [];
  QD = null; paintMarket();
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-qd]");
  if (!b) return;
  const a = b.dataset.qd;
  if (a === "open") quoteOpen(b.dataset.id, b.dataset.doc);
  else if (a === "cancel") { QD = null; paintMarket(); }
  else if (a === "edit" && QD) { QD.step = "edit"; QD.err = ""; paintMarket(); }
  else if (a === "send") quoteSend();
});
document.addEventListener("input", (e) => { // 글자를 칠 때는 화면을 다시 그리지 않고 값과 총액만 갱신 (커서가 튀지 않도록)
  const t = e.target;
  if (!QD || !t.closest?.("[data-qd-form]") || !(t.name in QD.v)) return;
  QD.v[t.name] = t.value;
  const m = cardOf(QD.id), out = document.querySelector("[data-qd-total]");
  if (m && out) { const total = quoteTotal(m, QD.doc, QD.v); out.textContent = total != null ? krw(total) : "-"; }
});
document.addEventListener("submit", (e) => {
  const f = e.target.closest?.("[data-qd-form]");
  if (!f || !QD) return;
  e.preventDefault();
  const m = cardOf(QD.id), err = m ? quoteCheck(m, QD.doc, QD.v) : "카드를 찾지 못했습니다.";
  QD.err = err; if (!err) QD.step = "preview";
  paintMarket();
});
