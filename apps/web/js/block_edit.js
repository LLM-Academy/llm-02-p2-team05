// 편집기 구역 모드 2차: AI가 만든 디자인의 구역(data-block) 하나만 글을 고치거나 사진을 바꿉니다.
// 고친 내용은 그 구역의 HTML 안에 적습니다 (글: data-en·data-ko, 사진: data-photo와 data-was). 그래서 다른 구역과 /ai/copy의 글 전체는 그대로이고,
// 구역 순서를 바꾸거나 공유 링크로 보내도 따라갑니다. 읽는 쪽은 free.js (freeSections). 서버: POST /ai/block_text (글 다시 쓰기만)

const SLOT_NAMES = { name: "이름", lead: "첫 문장", sub: "덧붙인 문장", points_title: "특징 제목", colors_title: "색상 제목", colors: "색상", size_title: "치수 제목", specs_title: "사양 제목", terms_title: "거래 조건 제목", contact_title: "문의 제목" };
const PHOTO_NAMES = { front: "정면", wear: "착용", mood: "분위기", angle: "45도", side: "측면", zoom: "확대", color: "색상", case: "케이스", crop: "확대 조각" };
const SLOT_MAX = 240;

const slotName = (k) => SLOT_NAMES[k] || (/^point(\d+)$/.test(k) ? `특징 ${k.slice(5)}` : /^story(\d+)$/.test(k) ? `이야기 ${k.slice(5)}` : k);
// 구역 i의 글 칸(바꿀 수 있는 글만)과 사진 자리
function blockInfo(i) {
  const doc = blockDoc(), top = blockTops(doc)[i];
  if (!top) return null;
  const parts = freeParts(), slots = {}, pics = [];
  for (const el of top.querySelectorAll("[data-slot]")) {
    const k = el.getAttribute("data-slot");
    if (!Object.hasOwn(parts.slots, k) || parts.slots[k].box || el.getAttribute("aria-hidden") === "true" || slots[k]) continue;
    const h = document.createElement("div"); h.innerHTML = parts.slots[k].html;
    const base = { en: [...h.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(""), ko: h.querySelector(".ko")?.textContent || "" };
    slots[k] = { base, en: el.getAttribute("data-en") ?? base.en, ko: el.getAttribute("data-ko") ?? base.ko };
  }
  for (const el of top.querySelectorAll("img[data-photo]")) if (el.getAttribute("aria-hidden") !== "true") pics.push({ was: el.getAttribute("data-was") || el.getAttribute("data-photo"), key: el.getAttribute("data-photo") });
  return { doc, top, key: top.getAttribute("data-block") || "", slots, pics, parts };
}
// 그림 자리 하나의 후보: 정면 사진과 만들어 넣은 사진 (확대 조각은 뺌). 이력은 올릴 때 남긴 product_assets
async function assetRows() {
  if (typeof sb === "undefined" || !sb || typeof USER === "undefined" || !USER || demo || shared) return {};
  try {
    const { data } = await sb.from("product_assets").select("ref,view,check_status,guessed").eq("product_id", mlId(S));
    return Object.fromEntries((data || []).map((r) => [r.ref, r]));
  } catch { return {}; }
}
const checkText = (st, guessed) => (st === "same" ? "원본과 같음" : st === "different" ? "원본과 다름" : "확인 못 함") + (guessed ? " · 짐작" : "");

function openBlockEdit(i, kind) {
  const info = blockInfo(i);
  if (!info) return;
  const name = BLOCK_NAMES[info.key.replace(/\d+$/, "")] || info.key, box = document.createElement("dialog");
  const text = Object.fromEntries(Object.entries(info.slots).map(([k, v]) => [k, { en: v.en, ko: v.ko }]));
  const pick = info.pics.map((p) => p.key); // 자리마다 고른 사진
  let busy = false, msg = "", note = "", rows = {};
  const cands = Object.entries(info.parts.photos).filter(([k, v]) => v.src && !/^crop/.test(k));
  const draw = () => {
    if (!box.isConnected) return;
    if (kind === "text") {
      const keys = Object.keys(info.slots);
      box.innerHTML = `<h2>${esc(name)} 구역 글 고치기</h2><p class="ai-small">이 구역의 글만 바뀝니다. 다른 구역과 처음 만든 글은 그대로입니다.</p>
        ${keys.length ? keys.map((k) => `<fieldset class="be-slot"><legend>${esc(slotName(k))}</legend>
          <label>영어<input data-be="en:${k}" maxlength="${SLOT_MAX}" value="${esc(text[k].en)}"></label>
          <label>한국어<input data-be="ko:${k}" maxlength="${SLOT_MAX}" value="${esc(text[k].ko)}"></label></fieldset>`).join("") : "<p>이 구역에는 고칠 수 있는 글이 없습니다.</p>"}
        ${keys.length ? `<div class="be-ai"><label>AI에게 부탁할 말<input id="be-note" maxlength="200" value="${esc(note)}" placeholder="예: 더 짧게, 가벼움을 앞에"></label>
          <button type="button" class="sub" data-be="ai"${busy || !AI.text ? " disabled" : ""}>이 구역 글만 AI로 다시 쓰기</button></div>${AI.text ? "" : offHTML("text")}` : ""}
        ${busy ? busyHTML("이 구역의 글만 다시 쓰고 있습니다.") : ""}${msg ? `<p class="ai-small" role="status">${msg}</p>` : ""}
        <p class="acts"><button type="button" class="main" data-be="save"${keys.length && !busy ? "" : " disabled"}>이 구역에 적용</button><button type="button" class="sub" data-be="close">닫기</button></p>`;
    } else {
      box.innerHTML = `<h2>${esc(name)} 구역 사진 바꾸기</h2><p class="ai-small">이 구역의 사진만 바뀝니다. 새 사진은 왼쪽 '이미지'에서 만들어 넣으면 여기에 나타납니다.</p>
        ${info.pics.length ? info.pics.map((p, n) => `<fieldset class="be-pic"><legend>사진 ${n + 1}</legend><div class="be-cands">${cands.map(([k, v]) => {
          const r = v.asset ? rows[v.asset.ref] : null, st = r ? r.check_status : v.asset?.status, g = r ? r.guessed : v.asset?.guessed;
          return `<button type="button" data-be="pic:${n}:${k}" aria-pressed="${pick[n] === k}" class="${pick[n] === k ? "on" : ""}"><img src="${esc(v.src)}" alt="${esc(PHOTO_NAMES[v.kind] || "사진")}"><span>${esc(PHOTO_NAMES[v.kind] || "사진")}${v.ai ? " · AI" : ""}</span>${v.asset ? `<small class="${st === "same" ? "ok" : "warn"}">${checkText(st, g)}</small>` : ""}</button>`;
        }).join("")}</div></fieldset>`).join("") : "<p>이 구역에는 바꿀 사진이 없습니다.</p>"}
        ${msg ? `<p class="ai-small" role="status">${msg}</p>` : ""}
        <p class="acts"><button type="button" class="main" data-be="save"${info.pics.length ? "" : " disabled"}>이 구역에 적용</button><button type="button" class="sub" data-be="close">닫기</button></p>`;
    }
  };
  const save = () => {
    const fresh = blockInfo(i);
    if (!fresh || fresh.key !== info.key) { msg = "그사이 구역이 바뀌었습니다. 닫고 다시 열어 주세요."; return draw(); }
    const { doc, top } = fresh;
    if (kind === "text") {
      for (const [k, v] of Object.entries(text)) for (const el of top.querySelectorAll(`[data-slot="${k}"]`)) {
        const same = v.en === info.slots[k].base.en && v.ko === info.slots[k].base.ko;
        if (same) { el.removeAttribute("data-en"); el.removeAttribute("data-ko"); } else { el.setAttribute("data-en", v.en.slice(0, SLOT_MAX)); el.setAttribute("data-ko", v.ko.slice(0, SLOT_MAX)); }
      }
    } else {
      const imgs = [...top.querySelectorAll("img[data-photo]")].filter((el) => el.getAttribute("aria-hidden") !== "true");
      imgs.forEach((el, n) => {
        const to = pick[n], was = info.pics[n]?.was;
        if (!to || !was) return;
        el.setAttribute("data-photo", to);
        if (to === was) el.removeAttribute("data-was"); else el.setAttribute("data-was", was);
      });
    }
    commitBlockDoc(doc);
    box.close();
  };
  const rewrite = async () => {
    if (busy || !AI.text) return;
    busy = true; msg = ""; draw();
    try {
      const slots = Object.fromEntries(Object.entries(text).map(([k, v]) => [k, { en: v.en, ko: v.ko }]));
      const r = await callAI("block_text", { facts: aiFacts(), shop: shopFacts(), block: info.key, slots, note });
      for (const l of r.lines || []) if (text[l.slot]) text[l.slot] = { en: l.en, ko: l.ko };
      msg = (r.lines?.length ? `${r.lines.length}칸을 다시 썼습니다. 읽어 보고 '이 구역에 적용'을 눌러 주세요.` : "바꿀 수 있는 글이 없었습니다.") + (r.dropped?.length ? ` 근거가 맞지 않아 뺀 글 ${r.dropped.length}칸은 그대로 둡니다.` : "") + (r.checked ? "" : " 검수 AI가 확인하지 못했습니다.");
    } catch (e) { msg = esc(e.message); }
    busy = false; draw();
  };
  box.className = "cutbox be"; box.setAttribute("aria-label", `${name} 구역 ${kind === "text" ? "글 고치기" : "사진 바꾸기"}`);
  box.addEventListener("close", () => box.remove());
  box.addEventListener("input", (e) => {
    const f = e.target.dataset.be;
    if (e.target.id === "be-note") note = e.target.value;
    if (f && /^(en|ko):/.test(f)) { const [w, k] = f.split(":"); text[k][w] = e.target.value; }
  });
  box.addEventListener("click", (e) => {
    const f = e.target.closest("[data-be]")?.dataset.be;
    if (!f) return;
    if (f === "close") box.close();
    if (f === "save") save();
    if (f === "ai") rewrite();
    if (f.startsWith("pic:")) {
      const [, n, k] = f.split(":"), v = info.parts.photos[k], st = v?.asset ? (rows[v.asset.ref]?.check_status ?? v.asset.status) : "";
      if (st === "different" && !confirm("이 사진은 원본과 다른 안경으로 확인되었습니다. 그래도 이 구역에 쓸까요?")) return;
      pick[Number(n)] = k; draw();
    }
  });
  document.body.append(box); box.showModal(); draw();
  if (kind === "photo") assetRows().then((r) => { rows = r; draw(); });
}
