// 제품 하나에 유형별 상세페이지를 여러 장. 지금 보는 유형은 제품에 그대로 두고, 나머지는 p.vers[유형]에 넣어 둡니다.
// 제품 정보(사양·사진)는 한 벌이고, 글·디자인·고친 내용·승인만 유형마다 따로입니다. 유형 목록은 screens.js의 KINDS
const KV_KEYS = ["page", "copy", "copyKey", "look", "lookWhy", "lookMissed", "edit", "okPage", "history", "undo", "changed", "day"];
const KV_LOOK = { // AI가 꺼져 있을 때 유형마다 달라 보이게 하는 기본 디자인. 켜져 있으면 AI가 유형에 맞춰 디자인합니다
  highend: { ...LOOK0, tint: "#ececea", accent: "#14181b", dark: "#14181b", font: "batang", air: "wide", hero: "full", feat: "cards" },
  select: { ...LOOK0, tint: "#eef0f2", accent: "#51626f", dark: "#51626f", font: "serif", air: "normal", hero: "split", feat: "rows", wear: "grid" },
  fashion: { ...LOOK0, tint: "#eef0f2", accent: "#51626f", dark: "#2b343b", font: "sans", air: "wide", hero: "title", feat: "cards", wear: "grid" },
  general: { ...LOOK0, tint: "#f5f6f7", accent: "#27396b", dark: "#27396b", font: "dodum", air: "tight", hero: "split", feat: "rows" },
  funding: { ...LOOK0, tint: "#f1f4f1", accent: "#2f6b4f", dark: "#2f4a3d", font: "dodum", air: "normal", hero: "title", feat: "cards" },
};
const kvSnap = (p) => Object.fromEntries(KV_KEYS.map((k) => [k, p[k]]));
const kvBlank = (k) => { const f = fresh(); return { ...Object.fromEntries(KV_KEYS.map((x) => [x, f[x]])), look: KV_LOOK[k] && !AI.text ? { ...KV_LOOK[k] } : null, day: Date.now() }; };
const kvName = (k) => (KINDS.find(([x]) => x === k) || ["", "판매처"])[1];
const kvHas = (p, k) => !!k && (p.kind === k || !!p.vers?.[k]);
const kvMade = (p) => KINDS.map(([k]) => k).filter((k) => kvHas(p, k));
function kvUse(p, k) { // 보는 유형 바꾸기. 처음이면 새로 만듭니다
  if (p.kind === k) return;
  p.vers ||= {};
  if (p.kind) p.vers[p.kind] = { ...kvSnap(p), undo: [] }; // 되돌리기 기록은 커서 보는 유형에만 둡니다
  Object.assign(p, p.vers[k] || kvBlank(k)); delete p.vers[k];
  p.kind = k; if (ED.of === p) ED.of = null;
}
function inVer(p, k, job, keep = true) { // 잠깐 그 유형으로 바꿔서 하기. keep: 그동안 바꾼 것을 그 유형에 저장
  if (p.kind === k || !p.vers?.[k]) return job();
  const now = kvSnap(p), was = p.kind;
  Object.assign(p, p.vers[k]); p.kind = k;
  try { return job(); } finally { if (keep) p.vers[k] = { ...kvSnap(p), undo: [] }; Object.assign(p, now); p.kind = was; }
}
const withVer = (p, k, draw) => inVer(p, k, () => withProduct(p, draw), false); // 그려 보기만
const kvOk = (p, k) => kvHas(p, k) && withVer(p, k, () => approved());
const kvOks = (p) => kvMade(p).filter((k) => kvOk(p, k));
const kvChip = (p, k) => { const ok = kvOk(p, k); return `<span class="state${ok ? "" : " info"}">${kvName(k)}용 ${ok ? "승인함" : "승인 전"}</span>`; };
// AI가 한 유형을 만드는 사이 다른 유형을 열었으면, 끝난 뒤 지금 보는 유형도 이어서 만듭니다
// 여러 유형을 한 번에 고르면 한 장씩 이어서 만듭니다. 한 장의 글과 디자인이 끝나면 다음 장으로 넘어가고, 다 되면 첫 장으로 돌아옵니다
const KV_Q = { of: null, rest: [], first: "" };
function kvMake(p, ks) {
  for (const k of ks) kvUse(p, k);
  kvUse(p, ks[0]);
  Object.assign(KV_Q, AI.text && !demo ? { of: p, rest: ks.slice(1), first: ks[0] } : { of: null, rest: [], first: "" }); // AI가 없으면 기본 디자인이라 차례가 없습니다
  return act("page");
}
function kvCatchUp(of, kind) {
  setTimeout(() => {
    if (S !== of || view || S.step !== "page") return;
    if (S.kind !== kind) { aiCopy(); if (!S.look) aiDesign(); return; } // 만드는 사이에 다른 유형을 열었으면 그 장을 만듭니다
    if (KV_Q.of !== of || !KV_Q.first || AI.busy.copy || AI.busy.design) return;
    const next = KV_Q.rest.shift() || KV_Q.first;
    if (next === KV_Q.first) KV_Q.first = "";
    if (next !== S.kind) { kvUse(S, next); act("page"); }
  });
}

/* 유형 고르기: 여러 개를 골라 한 번에 만듭니다 */
const kvPick = new Set();
function typeHTML() {
  for (const k of [...kvPick]) if (kvHas(S, k)) kvPick.delete(k);
  const ai = aiKind(), made = kvMade(S), n = kvPick.size, i = DB.items.indexOf(S);
  const group = (g) => KINDS.filter(([k]) => KIND_GROUP[k] === g).map(([, t]) => t).join(", ");
  const card = ([k, name, where, order, tone, send]) => {
    const has = made.includes(k), on = has || kvPick.has(k);
    return `<li><button type="button" class="kd${on ? " on" : ""}" ${has ? `data-kv="${i}:${k}"` : `data-do="kind-${k}" aria-pressed="${on}"`}>
      <span class="kd-top"><strong>${name}</strong>${ai && KIND_GROUP[k] === ai.pick ? `<span class="kd-ai">AI 추천</span>` : ""}</span><span class="kd-where">${where}</span>
      ${has ? `<span class="kv-has">${kvOk(S, k) ? "승인함" : "승인 전"}. 눌러서 보기</span>` : `<span class="kd-check" aria-hidden="true"></span>`}
      <dl><div><dt>앞에 오는 내용</dt><dd>${order}</dd></div><div><dt>글</dt><dd>${tone}</dd></div><div><dt>보내는 글</dt><dd>${send}</dd></div></dl></button></li>`;
  };
  const wait = AI.busy.summary ? "AI가 강점을 정리하고 있습니다. 끝나면 맞는 유형을 추천합니다." : AI.busy.kind ? "AI가 맞는 유형을 고르고 있습니다." : "";
  return `<div class="wide kpage"><div class="head"><h1>유형 고르기${MUST_HTML}</h1></div><p class="tip">한 곳 이상 골라 주세요. 같은 제품 정보로 유형마다 상세페이지를 한 장씩 만듭니다.</p>
    ${wait ? busyHTML(wait) : errHTML("kind")}
    ${ai ? `<div class="kd-why"><p><b>AI 추천: ${esc(GROUP_NAME[ai.pick] || "")} 쪽 (${group(ai.pick)})</b>${esc(ai.why)}${ai.evidence?.length ? `<small>근거: ${esc(ai.evidence.join(", "))}</small>` : ""}</p>${ai.others?.length ? `<ul>${ai.others.map((o) => `<li><b>${esc(GROUP_NAME[o.kind] || "")}</b>${esc(o.fit)}</li>`).join("")}</ul>` : ""}</div>` : ""}
    <ul class="kinds">${KINDS.map(card).join("")}</ul>
    <div class="kd-bar"><p>${made.length === KINDS.length ? "모든 유형을 만들었습니다." : "나중에 유형을 더할 수 있습니다."}</p><p class="acts"><button type="button" class="main" data-do="kind-go"${n ? "" : " disabled"}>${n ? `${n > 1 ? `상세페이지 ${n}장` : `${kvName([...kvPick][0])}용`} 만들기` : "유형을 골라 주세요"}</button></p></div></div>`;
}
const kvCataState = () => (catAiBusy ? "만드는 중" : Object.values(catSteps || {}).some(([s]) => s === "fail") ? "일부 실패" : catNow().ai ? "만듦" : "기본 디자인");
/* 상세페이지 한 화면. 카탈로그 화면처럼 왼쪽에 AI 생성과 정보, 오른쪽에 미리보기를 둡니다. "수정하기"를 누를 때만 편집 화면입니다 */
const DT = { edit: false };
let pgNote = "";
const dtBusy = () => AI.busy.copy || AI.busy.design || AI.busy.shots;
function dtStepsHTML() {
  if (!dtBusy()) return "";
  const steps = [["글", AI.busy.copy], ["사진", AI.busy.shots], ["디자인", AI.busy.design]];
  return `<ol class="cat-steps" role="status">${steps.map(([t, run]) => `<li><p><b>${t}</b> ${run ? "만드는 중" : "끝"}</p></li>`).join("")}</ol>`;
}
function detailHTML() {
  if (!S.kind) { queueMicrotask(() => go("type")); return ""; }
  const i = DB.items.indexOf(S), made = DB.items.map((p, k) => [p, k]).filter(([p]) => kvMade(p).length), busy = dtBusy(), ok = approved();
  const specs = [["material", "소재"], ["weight", "무게"], ["colors", "색상"]].map(([k, t]) => [t, S.a[k] === undefined || S.a[k] === "ask" ? "" : show(k)]).filter(([, v]) => v);
  const pick = made.length > 1 ? `<select data-dt-item aria-label="제품 고르기">${made.map(([p, k]) => `<option value="${k}"${k === i ? " selected" : ""}>${esc(nameOf(p))}</option>`).join("")}</select>` : `<b>${esc(nameOf(S))}</b>`;
  queueMicrotask(dtPaint);
  return `<div class="wide mn cat dt"><div class="head"><h1>상세페이지</h1><span class="acts">${pick}</span></div>${kvSwitchHTML()}
    <div class="cat cat-two"><section class="cat-view" aria-label="미리보기">
        <div class="cat-bar"><h2>미리보기 <small>${kvName(S.kind)}용 · ${ok ? "승인함" : "승인 전"}</small></h2><span class="acts"><button type="button" class="sub" data-dt="edit">수정하기</button>${ok ? `<button type="button" class="main" data-kv-send="${i}">보내기</button>` : `<button type="button" class="main" data-dt="approve"${busy ? " disabled" : ""}>승인하기</button>`}</span></div>
        ${dtStepsHTML()}${errHTML("copy")}${errHTML("design")}
        <div class="dt-view"><div class="dt-paper" inert></div></div></section>
      <div class="cat-set dt-set">
        <section class="cat-sec"><button type="button" class="main" data-dt="ai"${AI.text && !demo && !busy ? "" : " disabled"}>${busy ? "만드는 중" : S.look ? "AI로 다시 생성하기" : "AI 생성하기"}</button>
          <label class="cat-f"><span>원하는 느낌 (선택)</span><input data-pgnote value="${esc(pgNote)}" placeholder="예: 고급스럽게"></label>
          ${AI.text ? "" : `<p class="cat-note">AI 서버에 연결되면 누를 수 있습니다.</p>`}</section>
        ${dtCopyHTML()}
        <section class="cat-sec"><h2>담긴 제품 정보</h2><dl class="cat-info">${specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
          <button type="button" class="link" data-open="name">제품 정보 고치기</button></section>
      </div></div></div>`;
}
// AI가 쓴 홍보 문구와 강점. 미리보기에 들어가는 말을 왼쪽에서 글로 확인합니다
function dtCopyHTML() {
  const c = copyNow(), strong = catPart("strengths");
  const line = (x, cls = "") => (x?.ko ? `<p class="${cls}">${esc(x.ko)}<small lang="en">${esc(x.en)}</small></p>` : "");
  const ads = c?.ads?.length ? `<h3>광고 카피</h3>${c.ads.map((x) => line(x, "ad")).join("")}<h3>상세페이지 글</h3>` : "";
  return `<section class="cat-sec dt-copy"><h2>AI가 쓴 홍보 문구</h2>${c ? `${ads}${line(c.lead, "lead")}${line(c.sub)}
      ${c.points?.length ? `<h3>내세우는 점</h3><ul>${c.points.map((x) => `<li>${line(x)}</li>`).join("")}</ul>` : ""}
      ${c.brand?.length ? `<h3>브랜드 이야기</h3>${c.brand.map((x) => line(x)).join("")}` : ""}` : `<p class="cat-note">${AI.busy.copy ? "AI가 쓰고 있습니다." : "AI 생성하기를 누르면 여기에 보입니다."}</p>`}
    ${strong ? `<h3>브랜드 강점 (브랜드 정보)</h3><p>${esc(strong)}</p>` : ""}</section>`;
}
// 미리보기 칸을 채웁니다. AI가 만드는 동안에는 지금까지 만든 것을 보여 줍니다 (live.js)
function dtPaint() {
  const paper = $(".dt-paper");
  if (!paper || document.body.dataset.screen !== "detail") return;
  const html = LIVE.of === S && liveBusy() ? livePage() : viewHTML("page");
  if (paper.dataset.html !== html) { paper.dataset.html = html; paper.innerHTML = html; fitFree(paper); }
  paper.style.zoom = Math.min(1, paper.parentElement.clientWidth / Math.max(900, paper.scrollWidth));
}
addEventListener("resize", () => dtPaint());
document.addEventListener("click", (e) => {
  const what = e.target.closest?.("[data-dt]")?.dataset.dt;
  if (what === "ai") { aiCopy(true); pageShots(); aiDesign(pgNote.trim()); }
  if (what === "edit") { DT.edit = true; go("page"); }
  if (what === "done") { DT.edit = false; go("page"); }
  if (what === "approve") approvePage();
});
document.addEventListener("change", (e) => { if (e.target.matches?.("[data-dt-item]")) { DB.at = Number(e.target.value); S = DB.items[DB.at]; go("page"); } });
document.addEventListener("input", (e) => { if (e.target.dataset?.pgnote !== undefined) pgNote = e.target.value; });

// 브랜드·제품 정보(가격대, 주 손님)에 가장 잘 맞는 유형. 첫 상세페이지와 카탈로그의 강조점에 씁니다
function bestKind(p) {
  const fits = withProduct(p, () => KINDS.flatMap(([k]) => shopPicks(null, k).map((x) => ({ score: x.score, kind: k }))));
  const max = Math.max(0, ...fits.map((x) => x.score)), top = fits.filter((x) => x.score === max), n = (k) => top.filter((x) => x.kind === k).length;
  return top.map((x) => x.kind).sort((a, b) => n(b) - n(a))[0] || KINDS[0][0];
}

// 상세페이지 위쪽: 만든 유형을 눌러 바꿔 보고, 새 유형을 더합니다
function kvSwitchHTML() {
  const made = kvMade(S), waiting = (k) => KV_Q.of === S && KV_Q.rest.includes(k);
  return `<div class="kv-sw" role="group" aria-label="보는 상세페이지">${made.map((k) => `<button type="button" data-kv-tab="${k}" aria-pressed="${k === S.kind}"><b>${kvName(k)}</b><small>${waiting(k) ? "만들 차례를 기다림" : kvOk(S, k) ? "승인함" : "승인 전"}</small></button>`).join("")}<button type="button" data-kv-cata><b>카탈로그</b><small>${kvCataState()}</small></button>${made.length < KINDS.length ? `<button type="button" data-kv-add>+ 유형 더하기</button>` : ""}</div>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-kv], [data-kv-send], [data-kv-add], [data-kv-tab], [data-kv-cata]");
  if (!b) return;
  if (b.dataset.kvAdd !== undefined) return go("type");
  if (b.dataset.kvCata !== undefined) return look("cata");
  if (b.dataset.kvTab) { kvUse(S, b.dataset.kvTab); return act("page"); }
  if (b.dataset.kvSend) { const ps = b.dataset.kvSend.split(",").map((i) => DB.items[Number(i)]); return ps.length > 1 ? sfStart(ps) : sfOne(ps[0]); }
  const [i, k] = b.dataset.kv.split(":"), p = DB.items[Number(i)];
  DB.at = Number(i); S = p; kvUse(p, k);
  act("page"); // 아직 글이나 디자인이 없으면 AI가 만듭니다
});

// 예시 화면(?screen=): 제품 4개에 상세페이지 10장
function kvDemo(screen) {
  if (!["list", "goods", "pages", "send", "sent", "ready"].includes(screen)) return;
  const [a, b, c, d] = DB.items, put = (p, k, ok, ago) => { kvUse(p, k); p.okPage = ok ? pageKey(p) : ""; p.day = Date.now() - ago * 864e5; };
  b.a.price = "low"; c.a.price = "high"; for (const p of [b, c]) p.okInfo = infoKey(p);
  b.kind = "select"; b.look = { ...KV_LOOK.select };
  put(a, "fashion", false, 0); put(a, "select", true, 2); put(a, "optician", true, 4);
  put(b, "general", false, 1); put(b, "fashion", true, 2); put(b, "select", true, 3);
  put(c, "funding", false, 0); put(c, "highend", true, 1); put(c, "optician", true, 5);
  put(d, "optician", false, 0);
}
