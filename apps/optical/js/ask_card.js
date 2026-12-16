// 문의 카드: 안경원이 브랜드에 샘플·주문·조건을 물을 때 적는 칸과 보내기. 카드 모양은 apps/server/sql/chat_v1.sql의 chat_card_ok와 같습니다.
// 화면 그리기는 mall.js의 ask 화면이 cardFormHTML()을 부릅니다. 대화방이 아직 없으면(함수 없음) 옛 문의(inquiries)로 보냅니다.
const CARD_TYPES = [["sample", "샘플 문의"], ["order", "본 주문"], ["terms", "가격·조건 확인"]];
const CARD_DELIV = [["courier", "택배"], ["visit", "방문 수령"], ["any", "상관없음"]];
const CARD_CONTACT = [["phone", "전화"], ["sms", "문자"], ["email", "이메일"]];
const MSG_MAX = 240;
const CHAT_MISSING = ["PGRST202", "PGRST205", "42883", "42P01"]; // 함수·표가 아직 없음

const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const areaDefault = () => String(meta().biz?.area || "").slice(0, 60); // 회원가입 때 적은 지역을 미리 채움
const traitsOf = () => { // 업체 특성: 매장 정보의 나이대·가격대·스타일 (적지 않았으면 비움)
  const s = meta().shop || {};
  const t = { ages: (s.ages || []).filter((v) => AGES.some(([k]) => k === v)), price: PRICES.some(([k]) => k === s.price) ? s.price : "", styles: (s.style || []).filter((v) => STYLES.some(([k]) => k === v)) };
  return t.ages.length || t.price || t.styles.length ? t : null;
};
const traitsLine = (t) => (t ? [...AGES.filter(([k]) => (Array.isArray(t.ages) ? t.ages : []).includes(k)), ...PRICES.filter(([k]) => k === t.price), ...STYLES.filter(([k]) => (Array.isArray(t.styles) ? t.styles : []).includes(k))].map(([, v]) => v).join(" · ") : "");

const PURPOSES = [["display", "진열용"], ["customer", "손님 착용용"], ["review", "검토용"]];
const SAMPLE_MAX = 10;
// 입력 → 카드. 틀린 곳이 있으면 { error, field }, 맞으면 { card, body, question }.
// body = 카드와 함께 올라가는 한 줄 요약 (대화 목록에 보임), question = 문의사항 (카드 다음에 따로 한 번 더 보내는 글, 없을 수 있음)
function validateCard(v, x, today = todayStr()) {
  const type = CARD_TYPES.some(([k]) => k === v.type) ? v.type : "";
  if (!type) return { error: "문의 종류를 골라 주세요.", field: "type" };
  const sample = type === "sample", qty = Number(v.qty);
  if (!Number.isInteger(qty) || qty < 1 || qty > (sample ? SAMPLE_MAX : 10000)) return { error: sample ? `샘플 개수는 1~${SAMPLE_MAX} 사이 숫자로 적어 주세요.` : "수량은 1~10000 사이 숫자로 적어 주세요.", field: "qty" };
  const asap = !!v.asap, date = String(v.want_date || "");
  if (!asap) {
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "받고 싶은 날짜를 다시 골라 주세요.", field: "want_date" };
    if (date && date < today) return { error: "받고 싶은 날짜는 오늘 이후로 골라 주세요.", field: "want_date" };
    if (!date) return { error: "받고 싶은 날짜를 고르거나 '빠를수록 좋음'을 눌러 주세요.", field: "want_date" };
  }
  const colors = [...new Set((Array.isArray(v.colors) ? v.colors : String(v.color || "").split(",")).map((c) => String(c).trim()).filter(Boolean))];
  if (colors.length > 8) return { error: "받고 싶은 색은 8개까지 고를 수 있습니다.", field: "color" };
  if (colors.some((c) => c.length > 40)) return { error: "색 이름은 하나에 40자 안으로 적어 주세요.", field: "color" };
  const shipTo = String(v.ship_to || "").trim(), purpose = PURPOSES.some(([k]) => k === v.purpose) ? v.purpose : "";
  if (sample) {
    if (!shipTo) return { error: "샘플을 받을 주소를 적어 주세요.", field: "ship_to" };
    if (!purpose) return { error: "샘플 용도를 골라 주세요.", field: "purpose" };
  }
  if (shipTo.length > 120) return { error: "샘플 받을 주소는 120자 안으로 적어 주세요.", field: "ship_to" };
  const method = CARD_CONTACT.some(([k]) => k === v.contact_method) ? v.contact_method : "";
  if (!method) return { error: "연락 방법을 골라 주세요.", field: "contact_method" };
  const contact = String(v.contact || "").trim();
  if (!contact) return { error: "답을 받을 연락처를 적어 주세요.", field: "contact" };
  if (contact.length > 80) return { error: "연락처는 80자 안으로 적어 주세요.", field: "contact" };
  const question = String(v.message || "").trim();
  if (question.length > MSG_MAX) return { error: `문의사항은 ${MSG_MAX}자 안으로 적어 주세요.`, field: "message" };
  const delivery = CARD_DELIV.some(([k]) => k === v.delivery) ? v.delivery : null;
  const card = { type, product_id: String(v.product_id || "").slice(0, 60), item: String(v.item || "").slice(0, 80), color: colors.join(", ").slice(0, 120), colors, qty,
    want_date: asap ? null : date, asap, area: String(v.area || "").trim().slice(0, 60), delivery, traits: v.traits || null, contact_method: method, contact };
  if (sample) Object.assign(card, { ship_to: shipTo, purpose });
  if (!card.product_id) return { error: "안경을 찾지 못했습니다. 목록에서 다시 골라 주세요.", field: "" };
  const kind = (CARD_TYPES.find(([k]) => k === type) || [])[1];
  return { card, body: `[${kind}] ${card.item}${card.color ? ` · ${card.color}` : ""} ${sample ? `샘플 ${qty}개` : `${qty}장`}`.slice(0, MSG_MAX), question };
}
function cardFromForm(form, x) { // x = findItem(id)의 결과
  const f = new FormData(form), colors = f.getAll("color").flatMap((c) => String(c).split(","));
  return { type: f.get("type"), qty: f.get("qty"), asap: f.get("asap") === "on", want_date: f.get("want_date"), area: f.get("area"), delivery: f.get("delivery"), contact_method: f.get("contact_method"), contact: f.get("contact"), message: f.get("message"), colors,
    ship_to: f.get("ship_to"), purpose: f.get("purpose"), product_id: x.real ? x.real.item_key : x.id, item: x.real ? x.real.item : x.name, traits: traitsOf() };
}

function cardFormHTML(id, x, colors, tell = "") {
  const radio = (name, list, def) => list.map(([k, t]) => `<label class="chip"><input type="radio" name="${name}" value="${k}"${k === def ? " checked" : ""}><span>${t}</span></label>`).join("");
  const tr = traitsLine(traitsOf());
  return `<form id="ask-form" class="ask-card-form" data-id="${esc(id)}" novalidate>
    <fieldset class="sec"><legend>문의 종류</legend><div class="chips">${radio("type", CARD_TYPES, "sample")}</div></fieldset>
    ${colors}
    <label class="f"><span><b class="only-sample">샘플 개수</b><b class="not-sample">수량 (장)</b> <b class="req">필수</b></span><input name="qty" type="number" inputmode="numeric" min="1" max="10000" value="1"></label>
    <div class="f"><label for="ask-date"><span>받고 싶은 날짜 <b class="req">필수</b></span></label><input id="ask-date" name="want_date" type="date" min="${todayStr()}"><label class="chip"><input type="checkbox" name="asap"><span>빠를수록 좋음</span></label></div>
    <label class="f only-sample"><span>샘플 받을 주소 <b class="req">필수</b></span><input name="ship_to" maxlength="120" value="${esc(areaDefault())}" autocomplete="street-address" placeholder="예: 대구 수성구 ○○로 12, 1층"></label>
    <fieldset class="sec only-sample"><legend>샘플 용도 <b class="req">필수</b></legend><div class="chips">${radio("purpose", PURPOSES, "")}</div></fieldset>
    <label class="f"><span>업체 위치 (지역)</span><input name="area" maxlength="60" value="${esc(areaDefault())}" placeholder="예: 대구 수성구"></label>
    <fieldset class="sec"><legend>받는 방법 <small>선택</small></legend><div class="chips">${radio("delivery", CARD_DELIV, "any")}</div></fieldset>
    <p class="peek">${tr ? `업체 특성: ${esc(tr)} (매장 정보에서 가져옵니다)` : "매장 정보를 적으면 나이대·가격대·스타일이 함께 전달됩니다."}</p>
    <fieldset class="sec"><legend>연락 방법</legend><div class="chips">${radio("contact_method", CARD_CONTACT, "phone")}</div></fieldset>
    <label class="f"><span>답을 받을 연락처 <b class="req">필수</b></span><input name="contact" maxlength="80" autocomplete="tel" value="${esc(meta().biz?.phone)}"></label>
    <label class="f"><span>문의사항 (선택, ${MSG_MAX}자까지) <small>카드를 보낸 다음 대화에 글로 한 번 더 올라갑니다</small></span><textarea name="message" maxlength="${MSG_MAX}" placeholder="예: 납기가 어떻게 되나요?"></textarea></label>${typeof inquiryDraftBtn === "function" ? inquiryDraftBtn() : ""}
    <p class="error" id="ask-err" role="alert" hidden></p>${tell}
    <button type="submit" class="main">문의 보내기</button></form>`;
}

// 카드를 대화방으로 보냄. 결과: { ok: true } | { error }. 대화방 함수가 없으면 옛 문의로 보냅니다 (legacy: 호출한 쪽이 넘긴 함수)
async function sendCard(x, v, legacy) {
  const r = validateCard(v, x);
  if (r.error) return r;
  if (demo || !x.live) return { ok: true, card: r.card, local: true };
  if (!sb || !USER) return { error: "로그인한 뒤에 보낼 수 있습니다." };
  const maker = x.real ? x.real.maker_id : x.makerId;
  try {
    const o = await sb.rpc("chat_open", { p_other: maker });
    if (o.error) throw o.error;
    const s = await sb.rpc("chat_send", { p_conv: o.data, p_kind: "inquiry_card", p_body: r.body, p_payload: r.card, p_files: [] });
    if (s.error) throw s.error;
    if (r.question) { // 문의사항은 카드 다음에 글로 한 번 더 보냄. 이것만 실패해도 카드는 이미 갔으므로 알려 줌
      const t = await sb.rpc("chat_send", { p_conv: o.data, p_kind: "text", p_body: r.question, p_payload: {}, p_files: [] });
      if (t.error) return { ok: true, card: r.card, warn: "카드는 보냈지만 문의사항은 보내지 못했습니다. 대화에서 다시 보내 주세요." };
    }
    return { ok: true, card: r.card };
  } catch (e) {
    if (CHAT_MISSING.includes(e?.code) && legacy) return legacy(r);
    return { error: e?.code === "42501" ? "이 안경에는 문의를 보낼 수 없습니다." : e?.code === "22023" ? "입력을 다시 확인해 주세요." : "문의를 보내지 못했습니다. 적은 글은 그대로 두었으니 잠시 뒤 다시 눌러 주세요." };
  }
}
