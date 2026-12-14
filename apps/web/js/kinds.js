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
function kvCatchUp(of, kind) {
  setTimeout(() => { if (S !== of || S.kind === kind || view || S.step !== "page") return; aiCopy(); if (!S.look) aiDesign(); });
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
// 홍보물을 고치는 화면 위쪽: 보는 유형 바꾸기
function kvSwitchHTML() {
  const made = kvMade(S);
  return `<div class="kv-sw"><select data-kv-pick aria-label="보는 상세페이지">${made.map((k) => `<option value="${k}"${k === S.kind ? " selected" : ""}>${kvName(k)}용, ${kvOk(S, k) ? "승인함" : "승인 전"}</option>`).join("")}</select>${made.length < KINDS.length ? `<button type="button" data-kv-add>+ 유형 더하기</button>` : ""}</div>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-kv], [data-kv-send], [data-kv-add]");
  if (!b) return;
  if (b.dataset.kvAdd !== undefined) return go("type");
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
