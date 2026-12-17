// 안경원 브랜드관 소개: 안경원 사장님이 처음 보는 브랜드 이야기. 제품은 여기에 넣지 않고 "안경원 상품 등록"에서 따로 올립니다.
// 소개 글·눈여겨볼 강점·만드는 생각은 AI가 사실만으로 초안을 쓰고(서버 brand_intro), 연혁·공장·만드는 순서·품질은 대표가 적습니다 (brand_profile.js).
// 올리기는 save_brand_profile (apps/server/sql/brand_profile_v1.sql). 이름·한 줄 소개·시작한 해는 제품을 올릴 때 함께 올라갑니다.
const MB = { busy: false, draft: null, err: "", note: "", bad: "", done: "", up: false, asked: [], q: "" }; // asked/q: AI가 되물은 질문과 대표의 대답 (최대 2번)
const MB_INTRO_MAX = 700;
const mbHL = () => (Array.isArray(DB.brand.hl) ? DB.brand.hl.filter((x) => x?.title && x?.body) : []);
const mbIntro = () => (typeof DB.brand.intro === "string" ? DB.brand.intro.trim() : "");

// 서버에 보낼 브랜드 사실. 제품 정보는 보내지 않고, 제품 이름은 "쓰면 안 되는 말"로만 넘깁니다
function mbFacts() {
  const f = {}, names = (v) => [].concat(v || []).map((x) => label(TARGETS, x)).filter(Boolean).join(", ");
  for (const [k, t] of [["site", "브랜드 이름"], ["motto", "브랜드 한 문장"], ["story", "브랜드 이야기"], ["year", "시작한 해"], ["strengths", "브랜드 강점"]]) { const v = k === "site" ? DB.site.name : catPart(k); if (v) f[t] = String(v); }
  const who = names(bGet("target")); if (who) f["주 손님"] = who;
  return bprofFacts(f);
}
async function mbAsk() {
  if (MB.busy || !AI.text) return;
  MB.busy = true; MB.err = ""; MB.draft = null; MB.q = ""; mbPaint();
  try {
    const strengths = (DB.brand.strengths && DB.brand.strengths !== "skip" ? labels(STRENGTHS, DB.brand.strengths).split(", ") : []).concat(DB.brand.own || []).filter(Boolean).slice(0, 10);
    const r = await callAI("brand_intro", { facts: mbFacts(), strengths, asked: MB.asked.slice(0, 2), frame: DB.frame || {}, products: DB.items.map((p) => p.a.name).filter(Boolean) });
    MB.draft = { ...r.out.draft, source: r.source };
    MB.q = MB.asked.length < 2 ? r.out.question || "" : "";
    if (!MB.draft.intro && !MB.draft.philosophy?.length) MB.err = "쓸 수 있는 사실이 부족해 초안을 만들지 못했습니다. 브랜드 정보를 먼저 채워 주세요.";
  } catch (e) { MB.err = e.message; }
  MB.busy = false; mbPaint();
}
function mbAnswer() { // 되물음에 한 줄로 답하고 그 답을 넣어 다시 씁니다
  const ans = ($("#mb-ans")?.value || "").trim().slice(0, 300);
  if (!ans) { MB.err = "질문에 한 줄로 답해 주세요."; return mbPaint(); }
  MB.asked.push({ q: MB.q, a: ans });
  mbAsk();
}
function mbUse() {
  const d = MB.draft;
  if (!d) return;
  if ((mbIntro() || mbHL().length || bprofText("philosophy")) && !confirm("지금 적어 둔 소개 글·강점·만드는 생각이 초안으로 바뀝니다. 계속할까요?")) return;
  if (d.intro) DB.brand.intro = d.intro;
  DB.brand.hl = (d.highlights || []).map(({ title, body }) => ({ title, body }));
  if (d.philosophy?.length) DB.brand.philosophy = d.philosophy.join("\n");
  if (d.tagline && !mlBrandVal("motto")) DB.brand.motto = d.tagline;
  MB.draft = null; MB.q = ""; MB.asked = []; MB.done = ""; save(); mbPaint();
}

/* 안경원 사장님이 보는 모양 (제품 없음) */
function mbPreviewHTML() {
  const b = mallBrand(), pf = mallProfile(), intro = mbIntro() || b.story, hl = mbHL();
  const sec = (title, inner) => (inner ? `<section><h3>${title}</h3>${inner}</section>` : "");
  const para = (t) => String(t || "").split(/\n+/).filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join("");
  return `<article class="mb-page"><header><h2>${esc(b.name)}</h2>${b.motto ? `<p class="mb-motto">${esc(b.motto)}</p>` : ""}${b.year ? `<p class="mb-year">${esc(b.year)}년부터</p>` : ""}</header>
    ${pf.quote ? `<blockquote>${esc(pf.quote)}</blockquote>` : ""}
    ${sec("브랜드 소개", para(intro))}
    ${hl.length ? sec("눈여겨볼 강점", `<ul class="mb-hl">${hl.map((h) => `<li><b>${esc(h.title)}</b><span>${esc(h.body)}</span></li>`).join("")}</ul>`) : ""}
    ${BPROF.map(([k, name]) => sec(name, bprofText(k) ? `<div class="bp-body">${bprofBody(k)}</div>` : "")).join("")}
    ${intro || hl.length || bprofKeys().length ? "" : `<p class="mb-empty">아직 적은 내용이 없습니다. 오른쪽에서 AI 초안을 받아 보세요.</p>`}</article>`;
}

function mbGenHTML() {
  const d = MB.draft, can = AI.text && !MB.busy;
  const draft = d ? `<div class="mb-draft"><h3>AI 초안 <small>${d.source === "ai" ? "검수를 거쳤습니다" : "AI 없이 적은 사실만 이은 초안입니다"}</small></h3>
    ${d.tagline ? `<p><b>한 줄</b> ${esc(d.tagline)}</p>` : ""}${d.intro ? `<p>${esc(d.intro)}</p>` : ""}
    ${d.philosophy?.length ? `<ul>${d.philosophy.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    ${d.highlights?.length ? `<ul class="mb-hl">${d.highlights.map((h) => `<li><b>${esc(h.title)}</b><span>${esc(h.body)}</span></li>`).join("")}</ul>` : ""}
    ${MB.q && MB.asked.length < 2 ? `<div class="mb-q"><label for="mb-ans"><b>AI가 하나 물어봅니다</b> ${esc(MB.q)}</label><input id="mb-ans" maxlength="300" placeholder="한 줄로 답해 주세요"><p class="acts"><button type="button" class="main" data-mb="answer"${can ? "" : " disabled"}>답하고 다시 쓰기</button><button type="button" class="sub" data-mb="skipq">묻지 않고 이 초안 쓰기</button></p></div>` : ""}
    ${MB.asked.length ? `<ul class="ai-asked">${MB.asked.map((a) => `<li><small>${esc(a.q)}</small> ${esc(a.a)}</li>`).join("")}</ul>` : ""}
    <p class="acts"><button type="button" class="main" data-mb="use">이 초안으로 채우기</button><button type="button" class="sub" data-mb="ask">다시 쓰기</button></p></div>` : "";
  return `<section class="mb-sec"><h2>1. AI로 브랜드 소개 쓰기</h2><p class="ml-hint">적어 둔 브랜드 정보만 근거로 소개 글, 눈여겨볼 강점, 만드는 생각을 씁니다. 없는 연도·숫자·제품 이야기는 쓰지 않습니다. 읽고 고친 뒤 올려 주세요.</p>
    ${MB.busy ? busyHTML("브랜드 정보를 읽고 소개를 쓰고 있습니다.") : ""}${MB.err ? `<p class="bf-err" role="alert">${esc(MB.err)}</p>` : ""}${AI.text ? "" : offHTML("text")}
    ${d ? draft : `<p class="acts"><button type="button" class="main" data-mb="ask"${can ? "" : " disabled"}>${mbIntro() ? "AI로 다시 쓰기" : "AI로 소개 초안 받기"}</button></p>`}</section>`;
}
function mbEditHTML() {
  const need = BPROF.filter(([k]) => !bprofText(k));
  return `<section class="mb-sec"><h2>2. 소개 글과 강점 <small>직접 고칠 수 있습니다</small></h2>
    <label class="cat-f"><span>브랜드 소개 글</span><textarea data-mbin="intro" rows="6" maxlength="${MB_INTRO_MAX}" placeholder="어떤 브랜드이고 무엇을 중요하게 여기는지 적어 주세요">${esc(mbIntro())}</textarea></label>
    <label class="cat-f"><span>만드는 생각 (한 줄에 하나)</span><textarea data-mbin="philosophy" rows="4" maxlength="${BPROF_MAX}">${esc(bprofText("philosophy"))}</textarea></label>
    ${mbHL().length ? `<p class="ml-sub">눈여겨볼 강점</p><ul class="mb-hl edit">${mbHL().map((h, i) => `<li><b>${esc(h.title)}</b><span>${esc(h.body)}</span><button type="button" class="link" data-mb="hl-drop" data-v="${i}">지우기</button></li>`).join("")}</ul>` : ""}</section>
    <section class="mb-sec"><h2>3. 적으면 더 탄탄해지는 칸</h2><p class="ml-hint">사실을 AI가 지어낼 수 없어서 대표님이 적어야 합니다. 안경원은 연혁과 공장, 불량 대응을 가장 먼저 봅니다.</p>
    <ul class="mb-need">${BPROF.map(([k, name, , hint]) => `<li class="${bprofText(k) ? "on" : ""}"><b>${bprofText(k) ? "✓" : "·"} ${name}</b><small>${bprofText(k) ? "적었습니다" : esc(hint.split(". ")[0])}</small></li>`).join("")}</ul>
    <p class="acts"><button type="button" class="${need.length ? "main" : "sub"}" data-look="brand">${need.length ? `비어 있는 ${need.length}칸 적으러 가기` : "브랜드 정보 고치기"}</button></p></section>`;
}
function mbGoHTML() {
  const ready = !!DB.site.name, busy = MB.up ? " disabled" : "";
  return `<section class="mb-sec"><h2>4. 안경원 브랜드관에 올리기</h2>
    ${MB.bad ? `<p class="error" role="alert">${esc(MB.bad)}</p>` : MB.done ? `<p class="ml-ok" role="status">${esc(MB.done)}</p>` : ""}
    <p class="ml-hint">소개 글, 만드는 생각, 연혁, 공장, 만드는 순서, 품질이 올라갑니다. 브랜드 이름·한 줄 소개·시작한 해는 제품을 올릴 때 함께 올라갑니다.</p>
    <p class="acts"><button type="button" class="main" data-mb="up"${ready && !busy ? "" : " disabled"}>${MB.up ? "올리는 중" : "브랜드관 올리기"}</button><a class="sub" href="${MALL_SITE}" target="_blank" rel="noopener">EYEON 라인업 열기 <span aria-hidden="true">↗</span></a></p>
    ${ready ? "" : `<p class="ml-hint">브랜드 이름을 먼저 적어 주세요. <button type="button" class="link" data-look="brand">브랜드 정보 적기</button></p>`}</section>`;
}
function mallbrandHTML() {
  return `<div class="wide ml mb"><div class="head"><h1>안경원 브랜드관</h1><a class="sub" href="${MALL_SITE}" target="_blank" rel="noopener">EYEON 라인업 열기 <span aria-hidden="true">↗</span></a></div>
    <p class="tip">안경원 사장님이 거래를 정하기 전에 읽는 브랜드 소개입니다. 제품은 여기에 넣지 않고 <button type="button" class="link" data-look="mall">안경원 상품 등록</button>에서 따로 올립니다.</p>
    <div class="mb-grid"><section class="mb-view" aria-label="브랜드관 미리보기"><p class="ml-note">안경원에게 이렇게 보입니다</p><div class="mb-prev"></div></section><aside class="mb-side"></aside></div></div>`;
}
function mbPaint() {
  const side = $(".mb-side");
  if (!side) return;
  const at = side.scrollTop, focus = document.activeElement?.dataset?.mbin;
  $(".mb-prev").innerHTML = mbPreviewHTML();
  if (document.activeElement?.closest?.(".mb-side") && document.activeElement.tagName === "TEXTAREA") return; // 글을 쓰는 중에는 오른쪽을 다시 그리지 않음 (미리보기만 바꿈)
  side.innerHTML = mbGenHTML() + mbEditHTML() + mbGoHTML();
  side.scrollTop = at;
  if (focus) $(`[data-mbin="${focus}"]`)?.focus({ preventScroll: true });
}
async function mbPublish() {
  if (MB.up || !DB.site.name) return;
  MB.bad = MB.done = ""; MB.up = true; mbPaint();
  const me = USER?.id; let error = null;
  if (!mlMock()) try { ({ error } = await sb.rpc("save_brand_profile", { profile: mallProfile() })); } catch (e) { error = e; }
  MB.up = false;
  if (!mlMock() && USER?.id !== me) return;
  if (error) MB.bad = mlWhy(error); else MB.done = "브랜드관에 올렸습니다." + (mlMock() ? " 예시 화면이라 실제로 올라가지는 않습니다." : "");
  mbPaint();
}
function startMallBrand() {
  const full = $("#full");
  full.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mb]");
    if (!b || !$(".mb-side")) return;
    const { mb, v } = b.dataset;
    if (mb === "ask") mbAsk();
    if (mb === "answer") mbAnswer();
    if (mb === "skipq") { MB.q = ""; mbPaint(); }
    if (mb === "use") mbUse();
    if (mb === "up") mbPublish();
    if (mb === "hl-drop") { DB.brand.hl = mbHL().filter((_, i) => i !== Number(v)); save(); MB.done = ""; mbPaint(); }
  });
  full.addEventListener("input", (e) => {
    const k = e.target.dataset.mbin;
    if (!k || !$(".mb-side")) return;
    DB.brand[k] = k === "philosophy" ? e.target.value.slice(0, BPROF_MAX) : e.target.value.slice(0, MB_INTRO_MAX);
    MB.done = ""; save();
    $(".mb-prev").innerHTML = mbPreviewHTML();
  });
}
