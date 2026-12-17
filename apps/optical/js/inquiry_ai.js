// 샘플 문의 쓰기(#ask) > AI 초안 만들기 (B5 inquiry_draft, 서버 /ai/inquiry_draft). 초안만 글 칸에 채우고, 읽고 고쳐서 [문의 보내기]는 안경원이 누릅니다 (보내기는 mall.js의 sendAsk).
// 글은 240자까지: 보낼 때 앞에 "[샘플] 제품 · 색" 줄이 붙어 모두 300자를 넘지 않게 합니다. shop_ai.js의 aiCall을 씁니다. mall.js보다 먼저 불러옵니다.
const IQ = { busy: false, id: "", asked: [] }; // asked: AI가 되물은 질문과 사장님의 대답 (제품마다 새로, 최대 2번)
const IQ_NOTE = "AI가 지금 초안을 만들지 못했습니다. 직접 적어 주세요.";
const iqName = (x) => String(x?.name || "").slice(0, 80);
const iqProduct = (x) => ({ id: String(x.id), name: iqName(x), material: String(x.material || "").slice(0, 40), moq: Number.isFinite(x.moq) ? x.moq : null, lead: Number.isFinite(x.lead) ? x.lead : null,
  sample: String(x.sample || "").slice(0, 40), colors: (x.colorNames || []).map((c) => String(c).slice(0, 40)).slice(0, 20) });

function inquiryDraftBtn() {
  if (!USER || !joined()) return "";
  return `<p class="ai-row"><button type="button" class="sub sm" data-iq="draft">AI 초안 만들기</button> <small>초안만 만듭니다. 읽고 고쳐서 직접 보내 주세요.</small></p><p class="peek" id="iq-msg" role="status" hidden></p><div class="ai-ask" id="iq-q" hidden></div>`;
}
function iqAsk(q) { // AI의 질문 한 개를 글칸 아래에 보여 줍니다 (비우면 숨김)
  const el = $("#iq-q");
  if (!el) return;
  el.hidden = !q;
  el.innerHTML = q ? `<label for="iq-ans"><b>AI가 하나 물어봅니다</b> ${esc(q)}</label><input id="iq-ans" maxlength="300" placeholder="한 줄로 답해 주세요"><p class="acts"><button type="button" class="sub sm" data-iq="answer" data-q="${esc(q)}">답하고 다시 쓰기</button> <button type="button" class="sub sm" data-iq="skip">묻지 않기</button></p>` : "";
}
const iqSay = (t) => { const el = $("#iq-msg"); if (el) { el.textContent = t; el.hidden = !t; } };

async function inquiryDraft(form, again = false) { // again: 되물음에 답하고 다시 쓰는 경우 (적던 글을 다시 묻지 않고 앞의 대답을 이어 보냄)
  const x = findItem(form.dataset.id);
  if (!x || IQ.busy) return;
  const msg = form.elements.message;
  if (!again && msg.value.trim() && !confirm("적던 글을 AI 초안으로 바꿀까요?")) return;
  if (!again || IQ.id !== form.dataset.id) IQ.asked = [];
  IQ.id = form.dataset.id;
  IQ.busy = true; iqAsk(""); iqSay("초안을 만드는 중입니다…");
  try {
    await loadWants();
    const all = allCard(), cards = itemCards().filter((c) => c.status === "active");
    const wishes = [all?.story, ...cards.map((c) => `${c.label}${c.note ? `: ${c.note}` : ""}`)].filter(Boolean).map((t) => String(t).slice(0, 200)).slice(0, 8);
    const { biz = {}, shop = {} } = meta(), same = ITEMS.filter((i) => i.brand === x.brand && i.id !== x.id).slice(0, 4);
    const r = await aiCall("inquiry_draft", { shop: { area: biz.area || "", ages: shop.ages || [], price: shop.price || "", style: shop.style || [] }, wishes,
      target: { brand: String(x.brandName || "").slice(0, 60), products: [x, ...same].map(iqProduct) }, reason: "", ...(IQ.asked.length ? { asked: IQ.asked.slice(0, 2) } : {}) });
    const out = r.out || {};
    if (!out.message) return iqSay(IQ_NOTE);
    msg.value = out.message.slice(0, 240);
    const mine = (out.picks || []).find((p) => p.product_id === String(x.id));
    if (mine?.color) { // 같은 안경의 색이면 색 칸도 채움
      const boxes = [...form.querySelectorAll("input[name=color]")], pick = boxes.find((i) => i.type !== "text" && i.value === mine.color); // 색 칸은 checkbox(여러 개) 또는 글칸(쉼표)
      if (pick) pick.checked = true;
      else { const t = boxes.find((i) => i.type === "text"); if (t && !t.value.split(",").map((c) => c.trim()).includes(mine.color)) t.value = [t.value.trim(), mine.color.slice(0, 40)].filter(Boolean).join(", ").slice(0, 120); }
    }
    if (IQ.asked.length < 2) iqAsk(out.question || ""); // 글은 이미 채웠고, 모자란 한 가지를 묻습니다
    const other = (out.picks || []).filter((p) => p.product_id !== String(x.id)).length;
    iqSay(`초안을 채웠습니다. 읽고 고쳐서 보내 주세요.${other ? " 이 안경 말고 다른 안경도 함께 적었을 수 있으니 확인해 주세요." : ""}${(out.missing || []).length ? ` AI가 못 쓴 것: ${out.missing.join(", ")}` : ""}`);
  } catch { iqSay(IQ_NOTE); } finally { IQ.busy = false; }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-iq]");
  if (!b || b.disabled) return;
  const form = b.closest("form"), kind = b.dataset.iq;
  if (kind === "skip") return iqAsk("");
  if (kind === "answer") {
    const a = ($("#iq-ans")?.value || "").trim().slice(0, 300);
    if (!a) return iqSay("질문에 한 줄로 답해 주세요.");
    IQ.asked.push({ q: String(b.dataset.q || "").slice(0, 100), a });
    return inquiryDraft(form, true);
  }
  inquiryDraft(form);
});
