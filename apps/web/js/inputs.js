// 정보 받기: 파일 올리기와 세부 정보를 다른 페이지로 나누고, 세부 정보는 적는 대로 옆의 정보 확인에 바로 보여 줍니다. 브랜드 정보와 제품 정보가 같은 방식입니다.
// 질문 칸은 screens.js의 brandFormHTML(), productFormHTML()이 그립니다. w는 어느 쪽인지: "b" 브랜드, "p" 제품
const IN = { db: null, of: null, brand: "", from: new WeakMap(), was: {}, at: "", hold: 0 };
// 꼭 채워야 하는 항목. 근거: docs/agent/20261211_prompts_v3.md 1-2절 표, docs/plan/20261210_data_spec_v2.md 2절
const MUST = ["photo", "name", "size", "colors", "material", "weight", "lenses", "b-site", "b-person", "b-phone", "b-target"]; // 담당자·연락처는 가입 때 받던 필수 칸
const MUST_HTML = ` <em class="in-must">필수</em>`, mustTag = (k) => (MUST.includes(k) ? MUST_HTML : "");
const mustLeft = (w) => MUST.filter((k) => k.startsWith("b-") === (w === "b")).filter((k) => { const v = w === "b" ? bGet(k.slice(2)) : S.a[k]; return (w === "b" || needed(k)) && (v === undefined || v === null || v === "" || v === "skip" || v.length === 0); });
const inKeys = () => FORM.flatMap((g) => g[1]).filter(needed);
// 파일에서 찾아 채운 칸. 고치면 빠집니다
const inFrom = (w) => { const of = w === "b" ? DB.brand : S; if (!IN.from.has(of)) IN.from.set(of, new Set()); return IN.from.get(of); };

/* 강점 직접 쓰기. 보기에 없는 것을 한 줄씩 더합니다 */
const own = (w) => (w === "b" ? DB.brand : S).own || [];
const setOwn = (w, list) => { const of = w === "b" ? DB.brand : S; if (list.length) of.own = list; else delete of.own; };
const ownHTML = (w) => `<div class="in-own"><label class="sr" for="own-${w}">강점 직접 쓰기</label><input id="own-${w}" data-own="${w}" type="text" maxlength="40" autocomplete="off" placeholder="${w === "b" ? "직접 쓰기 (예: 수리를 오래 맡아 드려요)" : "직접 쓰기 (예: 코받침을 손으로 맞춰요)"}"><button type="button" class="sub" data-in="own" data-v="${w}">추가</button></div>`;
function inAddOwn(w) {
  const f = document.querySelector(`#own-${w}`), t = f.value.trim();
  f.value = "";
  if (t && !own(w).includes(t)) { setOwn(w, [...own(w), t]); save(); liveSoon(); }
  inPaint(w); f.focus();
}

/* 1. 파일 올리기 */
// 제품을 등록하는 순서. 브랜드 정보를 저장한 뒤 맨 먼저 보여 줍니다
const PF_STEPS = [
  ["제품 파일 올리기", "사양서·단가표·도면을 올리면 AI가 제품을 읽어 옵니다. 한 파일에 제품이 여러 개여도 됩니다."],
  ["제품별 세부 정보", "읽어 온 제품마다 맞는지 확인하고 등록합니다."],
  ["제품 목록", "등록한 제품이 한곳에 모입니다."],
  ["상세페이지 · 카탈로그", "제품마다 상세페이지를 쓰거나 카탈로그로 보낼 수 있습니다."],
];
const pfStepsHTML = (now) => `<ol class="in-flow" aria-label="제품 등록 순서">${PF_STEPS.map(([t, d], i) => `<li${i === now ? ' aria-current="step"' : ""}><span class="n">${i + 1}</span><b>${t}</b><small>${d}</small></li>`).join("")}</ol>`;
// 1. 파일 올리기 / 2. 세부 정보 탭 (브랜드 정보와 제품 정보가 같은 모양)
function stepTabsHTML(cur, pairs, act) { return `<div class="in-tabs" role="group" aria-label="순서">${pairs.map(([v, n], i) => `<button type="button" ${act(v)}${cur === v ? ' aria-current="step"' : ""}${i === 1 && cur === pairs[0][0] ? " disabled" : ""}>${n}</button>`).join("")}</div>`; }
const PSTEP_TABS = (cur) => stepTabsHTML(cur, [["form", "1. 파일 올리기"], ["info", "2. 세부 정보"]], (v) => `data-in="pstep" data-v="${v}"`);
function formHTML() {
  // 브랜드 정보에서 "저장하고 제품 등록하기"로 왔으면: 앞으로 할 일을 순서대로 먼저 알립니다
  const from = IN.fromBrand ? `<section class="in-from" role="status" aria-label="브랜드 정보 저장 뒤 안내"><b>브랜드 정보를 저장했습니다. 이제 제품을 등록합니다.</b><span>제품 등록은 아래 네 단계로 이어집니다. 지금은 1단계입니다.</span>${pfStepsHTML(0)}</section>` : "";
  return `<div class="wide in">${from}<div class="in-two in-file"><div class="in-lead"><div class="head in-head"><div><h1>제품 파일 올리기</h1><p class="in-sub">사양서·단가표·도면 중 하나를 올리세요.</p></div><button type="button" class="sub" data-mg="goods">목록</button></div>${PSTEP_TABS("form")}</div>
    <div class="in-step">${readHTML()}</div><aside class="in-note" aria-label="파일 안내">${LIMITS_HTML}</aside></div><div class="kd-bar"><p>${error ? `<span class="error" role="alert">${esc(error)}</span>` : ""}</p><p class="acts"><button type="button" class="sub" data-do="tidy-skip">직접 입력</button></p></div></div>`; // 다음 단추는 없앴고, 직접 입력이 세부 정보로 가는 길입니다 (AI가 채우면 자동으로 세부 정보)
}
// 정면 사진: 세부 정보 맨 위에 둡니다
function photoHTML() {
  const has = S.a.photo !== undefined;
  return `<section class="in-photo"><div class="pic">${has ? productImage() : "<span>정면 사진</span>"}</div><div><h2>안경 정면 사진${MUST_HTML}</h2><p>흰 종이 위에서 휴대폰으로 찍은 사진이면 됩니다.</p>
      <p class="acts"><button type="button" class="${has ? "sub" : "main"}" data-do="upload">${has ? "사진 바꾸기" : "사진 올리기"}</button><button type="button" class="link" data-fset="photo" data-v="sample" aria-pressed="${S.a.photo === "sample"}">예시 안경으로 해 보기</button></p>${error ? `<p class="error" role="alert">${esc(error)}</p>` : ""}${eyeHTML()}${shotsHTML()}</div></section>`;
}
// 파일에서 여러 제품을 읽었으면: 제품마다 세부 정보를 고를 수 있게 위에 한 줄로 둡니다 (피드백 10·12)
// 잠깐 보이는 알림 (몇 초 뒤 사라짐)
function inNote(text) {
  let n = document.querySelector("#in-note"); if (!n) { n = Object.assign(document.createElement("p"), { id: "in-note" }); n.setAttribute("role", "status"); document.body.append(n); }
  n.textContent = text; n.classList.add("on"); clearTimeout(inNote.t); inNote.t = setTimeout(() => n.classList.remove("on"), 4000);
}
// 파일에서 한꺼번에 읽은 제품들 (지금 보는 제품이 그 안에 있을 때만)
const inBatch = () => { const list = (IN.list || []).filter((p) => DB.items.includes(p)); return list.length >= 2 && list.includes(S) ? list : null; };
function readListHTML() {
  const list = inBatch();
  if (!list) return "";
  const ok = list.filter((p) => confirmed(p)).length;
  return `<nav class="in-plist" aria-label="파일에서 읽은 제품"><p><b>파일에서 읽은 제품 ${list.length}개</b> · 등록 ${ok}/${list.length}. 제품마다 맞는지 확인하고 “등록하기”를 누르세요. 모두 등록하면 AI 매칭으로 갑니다.</p>
    <ol>${list.map((p, n) => `<li><button type="button" data-in="open-p" data-v="${DB.items.indexOf(p)}"${p === S ? ' aria-current="true"' : ""}><span class="st${confirmed(p) ? " ok" : ""}" aria-hidden="true">${confirmed(p) ? "✓" : n + 1}</span>${esc(p.a.name || "새 제품")}<small>${confirmed(p) ? "등록함" : p === S ? "지금 확인 중" : "확인 전"}</small></button></li>`).join("")}</ol></nav>`;
}
// 다음에 확인할 제품 (지금 제품 뒤에서부터 돌아가며). 모두 확인했으면 null
const inNextLeft = () => { const list = inBatch(); if (!list) return null; const at = list.indexOf(S); return [...list.slice(at + 1), ...list.slice(0, at)].find((p) => !confirmed(p)) || null; };

/* 2. 세부 정보: 왼쪽에 적으면 오른쪽에 바로 */
const inRow = (k, cap, v, w) => {
  const isNew = IN.was[k] !== undefined && IN.was[k] !== v && v, need = MUST.includes(k), none = "-"; IN.was[k] = v;
  return `<div data-row="${k}" class="${v ? "" : "no"}${isNew ? " new" : ""}"><dt>${esc(cap)}${need ? '<span class="need-mark">*</span>' : ""}</dt><dd><button type="button" data-in="to" data-v="${k}" aria-label="${esc(cap)}: ${v ? esc(v) : none}, 고치기">${v ? esc(v) : none}</button>${v && inFrom(w).has(k.replace("b-", "")) ? "<small>파일에서</small>" : v && w === "p" && fromEye(k) ? "<small>사진에서</small>" : ""}</dd></div>`;
};
// 강점: 적은 값에서 바로 뽑습니다. 근거가 없는 말은 근거를 적어 달라고 알립니다. [강점, 근거, 직접 적은 것의 번호]
function inStrong() {
  const a = S.a, out = [], w = a.weight ? `${a.weight}g${a.lenses === "no" ? ", 렌즈 빼고" : a.lenses === "yes" ? ", 렌즈 포함" : ""}` : "";
  if (["ti", "tiall", "mix"].includes(a.material)) out.push(["티타늄 소재", show("material")]);
  if (a.origin === "ok") out.push(["Made in Korea", "원산지 기준 확인함"]);
  if (a.colors?.length > 1) out.push([`색상 ${a.colors.length}가지`, show("colors")]);
  for (const p of a.pride || []) if (!FOLLOW[p]) out.push([label(PRIDES, p), p === "light" ? w : p === "flex" && a.material === "ti" ? "다리 베타티타늄" : ""]);
  return [...out, ...own("p").map((t, i) => [t, "직접 적음", i])];
}
function inStr(list, w) {
  const text = document.querySelector(`#own-${w}`)?.value.trim() || "", seen = IN.was["str" + w];
  IN.was["str" + w] = list.map((x) => x[0]);
  const row = ([t, ev, i]) => `<li class="${seen && !seen.includes(t) ? "new" : ""}"><b>${esc(t)}</b>${ev ? `<span>${esc(ev)}</span>` : ev === "" ? `<span class="need">근거를 적어 주세요</span>` : ""}${i === undefined ? "" : `<button type="button" class="link" data-in="unown" data-v="${w}:${i}" aria-label="${esc(t)} 빼기">빼기</button>`}</li>`;
  return `<h3 data-row="${w === "b" ? "b-strengths" : "pride"}">강점 <small>${list.length}개</small></h3>${list.length || text ? `<ul class="in-str">${list.map(row).join("")}${text ? `<li class="typing"><b>${esc(text)}</b><span>적는 중</span></li>` : ""}</ul>` : `<p class="in-none">적거나 고르면 여기에 바로 더해집니다.</p>`}`;
}
// 바이어가 믿지 않는 자랑("피부에도 좋아요", "절대 안 부러져요")은 어떻게 할지 먼저 정합니다
const inAsk = () => (S.a.pride || []).find((x) => FOLLOW[x]);
const inAskHTML = () => { const k = inAsk(); return k ? `<div class="in-ask" role="group" aria-label="확인할 것"><p>${esc(FOLLOW[k].ask)}</p><div class="bf-chips">${FOLLOW[k].chips.map(([v, t]) => `<button type="button" data-in="ask" data-v="${k}:${v}">${esc(t)}</button>`).join("")}</div></div>` : ""; };
const regHTML = (cls) => inBatch() ? `<button type="button" class="${cls}" data-do="confirm">${inNextLeft() ? "등록하고 다음 제품" : "모두 등록하기"}</button>` : `<button type="button" class="${cls}" data-do="confirm">등록하기</button>`;
function inLive(w) {
  const must = mustLeft(w).length;
  if (w === "b") {
    const rows = [["site", "이름"], ["person", "담당자"], ["phone", "연락처"], ["motto", "한 문장"], ["target", "주 고객층"], ["story", "소개 글"], ["quote", "한마디"], ["year", "시작한 해"], ["email", "이메일"], ["area", "지역"], ...BPROF.map(([k, n]) => [k, n])], q = Object.fromEntries(BQ());
    const val = (k) => { const v = bGet(k); return !v || v === "skip" ? "" : q[k].show ? q[k].show(v) : k === "year" ? `${v}년` : String(v); };
    const strong = [...(bGet("strengths") || []).map((k) => [label(STRENGTHS, k)]), ...own("b").map((t, i) => [t, "직접 적음", i])];
    return `<h2>브랜드 정보 확인</h2>${inStr(strong, "b")}<dl class="in-dl">${rows.map(([k, c]) => inRow("b-" + k, c, val(k), "b")).join("")}</dl>${liveHTML()}`; // 저장한 뒤 바로 상세페이지(제품 등록부터)로 이어 가거나, 저장만 하고 작업실로
  }
  const left = inKeys().filter((k) => S.a[k] === undefined && k !== "pride").length;
  const reg = regHTML; // 등록하기는 위에 두고, 아래 것은 확인 칸 밖에 둡니다
  return `<div class="in-top"><div class="pic">${productImage()}</div><h2>정보 확인<small class="in-name">${esc(nameOf(S))}</small></h2></div>${inAskHTML()}${inStr(inStrong(), "p")}<dl class="in-dl">${inKeys().filter((k) => !["pride", "lenses"].includes(k)).map((k) => inRow(k, Q[k].cap, S.a[k] === undefined ? "" : show(k), "p")).join("")}</dl>
    <p class="in-left">${must ? `필수 ${must}개가 남았습니다.` : left ? `${left}개가 비어 있습니다. 빈 것은 “문의 주세요”로 씁니다.` : "모두 채웠습니다."}</p>${liveHTML()}`;
}
const inBox = () => document.querySelector("#in-live");
const inPaint = (w) => { const box = inBox(); if (!box) return; const top = box.scrollTop; box.innerHTML = inLive(w); box.scrollTop = top; inMark(); if (w === "p") sumSoon(); };

const inTwo = (form, w, cap) => `<div class="in-two">${form}<aside id="in-live" aria-label="${cap}">${inLive(w)}</aside></div>`;
const inHead = (t) => `<div class="head"><h1>${t}</h1><p class="in-sub">적으면 정보 확인에 바로 나옵니다. 필수가 아닌 것은 비워 두어도 됩니다.</p></div>`;
function infoHTML() {
  if (IN.of !== S) { IN.of = S; IN.was = {}; } // 다른 제품으로 바꾸면 "방금 적음" 표시를 처음부터
  // 강점 요약 카드는 질문 칸과 같은 왼쪽 열에 둡니다. 오른쪽 정보 확인은 스크롤해도 따라 내려옵니다
  return `<div class="wide in brandchat"><div class="in-two in-detail"><div class="in-lead">${inHead("세부 정보")}${PSTEP_TABS("info")}</div><div class="in-form"><p class="in-cur">지금 적는 제품 <b>${esc(S.a.name || "새 제품")}</b></p>${readListHTML()}${photoHTML()}${productFormHTML()}${AI.text || S.sum ? sumCardHTML() : ""}</div><div class="in-side"><aside id="in-live" aria-label="정보 확인">${inLive("p")}</aside><div class="in-save">${regHTML("main")}</div></div></div></div>`;
}
function brandHTML() {
  if (IN.db !== DB) Object.assign(IN, { db: DB, was: {}, brand: "" }); // 다른 계정으로 로그인함
  if (!IN.brand) IN.brand = hasBrand() ? "detail" : "file"; // 저장한 브랜드 정보가 있으면 세부 정보(내 브랜드 정보)부터
  const brandTabs = stepTabsHTML(IN.brand, [["file", "1. 파일 올리기"], ["detail", "2. 세부 정보"]], (v) => `data-in="brand" data-v="${v}"`);
  // 제목과 탭은 왼쪽 위에, 정보 확인은 그 옆 맨 위에서 시작해 처음부터 모든 줄이 보이게 합니다
  // 두 단계 모두 제목 → 탭 순서로 같은 자리에 둡니다. 탭이 단계마다 위치를 바꾸지 않게 합니다
  const head = `<div class="head"><h1>브랜드 정보</h1><p class="in-sub">한 번만 적으면 모든 제품에 들어갑니다.</p></div>`; // 두 단계의 문구 길이가 같아야 탭 높이가 같습니다
  // 제목·탭은 왼쪽 열 맨 위에 둡니다. 오른쪽 칸은 그 줄에서 시작하므로 처음부터 화면 위에 온전히 보입니다
  // 2단계: 제목·탭은 왼쪽 맨 위, 질문 칸은 그 아래, 브랜드 정보 확인은 질문 칸과 같은 줄에 둡니다
  if (IN.brand === "detail") return `<div class="wide in brandchat"><div class="in-two in-detail"><div class="in-lead">${head}${brandTabs}</div><div class="in-form">${ideaBarHTML()}${brandFormHTML()}</div><div class="in-side"><aside id="in-live" aria-label="브랜드 정보 확인">${inLive("b")}</aside><div class="in-save"><button type="button" class="main" data-do="brand-next">${brandThenNew ? "저장하고 제품 등록하기" : "저장하기"}</button></div></div></div></div>`;
  // 파일 안내는 올리기 카드와 같은 줄(맨 위)에 맞춥니다
  // 직접 입력은 제품 정보와 같이 화면 맨 아래 오른쪽에 둡니다 (kd-bar, 읽은 뒤 확인 카드가 떠 있을 땐 숨김)
  const bar = AI.read || AI.busy.read ? "" : `<div class="kd-bar in-next"><p></p><p class="acts"><button type="button" class="sub" data-in="brand" data-v="detail">직접 입력</button></p></div>`;
  return `<div class="wide in"><div class="in-two in-file"><div class="in-lead">${head}${brandTabs}</div><div class="in-step">${readHTML()}</div><aside class="in-note" aria-label="파일 안내">${LIMITS_HTML}</aside></div>${bar}</div>`;
}

/* 스크롤 위치에 따라: 왼쪽에서 보고 있는 질문의 줄을 오른쪽에 표시하고, 그 줄이 보이게 블록 안도 같이 움직입니다 */
const inKeyOf = (bf) => { // 질문 칸 → 정보 확인의 줄
  if (bf.id) return "b-" + bf.id.replace("bf-", "");
  const f = bf.querySelector("[name], [data-fset], [data-ftog]"), k = f && (f.name || f.dataset.fset || f.dataset.ftog);
  return k === "lenses" ? "weight" : k;
};
function inMark() {
  const box = inBox(); let on = null;
  for (const r of box?.querySelectorAll("[data-row]") || []) { r.classList.toggle("on", r.dataset.row === IN.at); if (r.dataset.row === IN.at) on = r; }
  return [box, on];
}
function inGo(key, smooth) {
  IN.at = key; const [box, on] = inMark();
  if (!on) return;
  const top = on.tagName === "H3" ? (innerWidth > 900 ? 0 : on.offsetTop - 8) : on.offsetTop - (box.clientHeight - (box.querySelector(":scope > :is(.main, .in-acts)")?.offsetHeight || 0) - on.offsetHeight) / 2; // 아래 단추에 가리지 않는 가운데
  box.scrollTo({ top, behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
}
function inSync(smooth) {
  const full = $("#full"), box = inBox(), two = document.querySelector(".in-two");
  if (!box) return;
  // 맨 위에서는 첫 질문, 맨 아래에서는 마지막 질문이 잡히도록 읽는 선을 조금씩 내립니다
  const r = full.getBoundingClientRect(), max = two.offsetTop + two.offsetHeight - full.clientHeight, part = max > 0 ? Math.min(1, full.scrollTop / max) : 0;
  const end = innerWidth > 900 ? r.bottom : box.getBoundingClientRect().top, line = r.top + (end - r.top) * (0.3 + 0.65 * part ** 4);
  const all = [...document.querySelectorAll(".in-two .bf")].filter((x) => x.checkVisibility());
  const bf = all.filter((x) => x.getBoundingClientRect().top <= line).pop() || all[0], key = bf && inKeyOf(bf);
  if (key && (key !== IN.at || !smooth)) inGo(key, smooth);
}
function inAfter() { if (inBox()) inMark()[1] ? inGo(IN.at) : inSync(); } // 화면을 다시 그린 뒤 보던 줄로

/* 정보 확인의 줄 → 그 질문으로 */
function inTo(v) {
  const k = v.replace("b-", ""), f = v.startsWith("b-") ? document.querySelector(`#bf-${k}`) : document.querySelector(`#pform [name="${k}"], #pform [data-fset="${k}"], #pform [data-ftog="${k}"]`)?.closest(".bf");
  f?.closest("details")?.setAttribute("open", ""); f?.scrollIntoView({ block: "center" });
  f?.querySelector("input, textarea, .bf-chips button")?.focus({ preventScroll: true });
  IN.hold = Date.now() + 300; inGo(v === "lenses" ? "weight" : v, true);
}
// 필수가 비어 있거나 정할 것이 남았으면 true. 그 질문으로 데려갑니다
function inStop(w) {
  const left = mustLeft(w);
  if (left[0] === "photo") { error = ""; go("info"); error = "정면 사진을 올려 주세요. 필수 항목입니다."; render(); const b = document.querySelector(".in-photo button"); b?.scrollIntoView({ block: "center" }); b?.focus({ preventScroll: true }); return true; }
  if (!left.length && (w === "b" || !inAsk())) return false;
  if (!left.length) { inPaint("p"); inBox().scrollTop = 0; document.querySelector(".in-ask button").focus(); return true; }
  for (const k of left) (w === "b" ? bErr : fErr)[k.replace("b-", "")] = "필수 항목입니다. 고르거나 적어 주세요.";
  render(); inTo(left[0]);
  return true;
}

function startInputs() {
  $("#full").addEventListener("scroll", (e) => { if (e.target === $("#full") && Date.now() > IN.hold) inSync(true); }, { passive: true });
  document.addEventListener("focusin", (e) => { const bf = e.target.closest?.(".in-two .bf"), k = bf && inKeyOf(bf); if (k) { IN.hold = Date.now() + 300; if (k !== IN.at) inGo(k, true); } }); // 칸을 누르면 잠깐은 그 칸이 먼저
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-in]");
  if (!b) return;
  const { in: what, v } = b.dataset, [w, i] = v.split(":");
  if (what === "open-p") { openItem(Number(v), "info"); return scrollTo(0, 0); } // 읽은 제품 중 다른 것의 세부 정보로
  if (what === "own") return inAddOwn(v);
  if (what === "rec-take") { // 추천한 보기를 모두 고릅니다
    const rec = v === "strengths" ? strengthRec() : prideRec(), now = (v === "strengths" ? bGet(v) : S.a[v]) || [], add = rec.picks.map((p) => p.key).filter((x) => !now.includes(x));
    return v === "strengths" ? setBrandField(v, [...now, ...add]) : setField(v, [...now, ...add]);
  }
  if (what === "unown") { setOwn(w, own(w).filter((_, n) => n !== Number(i))); save(); liveSoon(); return inPaint(w); }
  if (what === "to") return inTo(v);
  if (what === "ask") { // 성적서가 있어도 확인하기 전까지는 홍보물에 쓰지 않습니다
    const rest = S.a.pride.filter((x) => x !== w);
    return setField("pride", i === "swap" && !rest.includes("flex") ? [...rest, "flex"] : rest);
  }
  if (what === "pstep") { go(v); return scrollTo(0, 0); }
  if (what === "brand") { IN.brand = v; render(); $("#full").scrollTop = 0; document.querySelector(`.in-tabs [data-v="${v}"]`)?.focus({ preventScroll: true }); }
});
document.addEventListener("change", (e) => { if (e.target.dataset?.own) e.stopPropagation(); }, true);
document.addEventListener("toggle", (e) => { const k = e.target.dataset?.recMore; if (k) REC.more[k] = e.target.open; }, true); // "다른 보기"를 펼쳐 둔 채로 다시 그립니다 // 강점 칸은 "추가"를 눌러야 저장
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && e.target.dataset?.own) { e.preventDefault(); e.stopPropagation(); inAddOwn(e.target.dataset.own); } }, true);
document.addEventListener("input", (e) => { // 글자를 칠 때마다 오른쪽만 다시 그립니다
  const f = e.target, id = f.form?.id, k = f.name;
  if (f.dataset?.own) return inPaint(f.dataset.own);
  if (!["pform", "bcards"].includes(id) || !k) return;
  const t = f.value.trim(), w = id === "pform" ? "p" : "b";
  inFrom(w).delete(k);
  if (w === "p") { const v = t && Q[k].parse(t); if (v) S.a[k] = v; else if (!t) delete S.a[k]; return inPaint("p"); }
  const v = t && BQ().find(([x]) => x === k)[1].parse(t);
  if (k === "site") DB.site.name = v || "";
  else if (CONTACT.includes(k)) { if (v || !t) DB.contact = { ...DB.contact, [k]: v || "" }; }
  else if (v) DB.brand[k] = v; else if (!t) delete DB.brand[k];
  inPaint("b");
});
