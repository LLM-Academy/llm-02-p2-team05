// 만드는 과정 보기: AI가 글을 쓰고, 사진을 그리고, HTML을 짜는 모습을 상세페이지 자리에 그대로 보여 줍니다.
// 서버가 한 조각씩 보내는 것(callAI의 세 번째 값)을 받아 적습니다. 흉내 내는 움직임은 없습니다.
// 사진 AI는 그리다 만 그림을 주지 않아, 다 그린 뒤 원본과 비교하기 전에 먼저 보여 줍니다.

const LIVE = { of: null, open: false, jobs: {}, at: 0, end: 0, timer: 0, tick: 0, hands: false };
const LIVE_STEPS = [["copy", "글 쓰기"], ["shots", "사진 만들기"], ["design", "페이지 디자인"]];
const liveBusy = () => Object.values(LIVE.jobs).some((j) => j.state === "run");

/* 1. 일 하나의 시작과 끝. kind: copy, shots, design */
function liveStart(kind, of, more = {}) {
  if (LIVE.of !== of || !liveBusy()) {
    // 글 다음에 사진, 디자인이 잇따라 오면 한 번에 만드는 것으로 봅니다
    if (LIVE.of !== of || Date.now() - LIVE.end > 1500 || LIVE.jobs[kind]) Object.assign(LIVE, { of, jobs: {}, at: Date.now(), open: true, hands: false });
  }
  const j = LIVE.jobs[kind] = { kind, state: "run", text: "", ai: "", tiles: [], dropped: [], ...more };
  clearInterval(LIVE.tick);
  LIVE.tick = setInterval(liveDraw, 1000);
  liveSync();
  return j;
}
function liveEnd(j, error = "") {
  j.state = error ? "fail" : "done"; j.error = error;
  if (!liveBusy()) { LIVE.end = Date.now(); clearInterval(LIVE.tick); }
  liveDraw();
}
// job은 받은 조각을 적을 j를 받습니다
async function liveRun(kind, of, job, more) {
  const j = liveStart(kind, of, more);
  try { const out = await job(j); liveEnd(j); return out; } catch (e) { liveEnd(j, e.message); throw e; }
}
// 글과 디자인: 서버가 보낸 한 줄
function liveNote(j, x) {
  if (x.t === "ai") j.ai = x.name;
  const mine = j.ai === j.kind;
  if (x.t === "model" && mine) { j.again = !!j.text || !!j.asked; j.asked = true; j.text = ""; } // 다른 모델에게 다시 물으면 처음부터 새로 씁니다
  if (x.t === "ai" && mine) j.asked = false;
  if (x.t === "text" && mine) j.text += x.text;
  if (x.t === "rules") j.dropped = x.dropped;
  liveDraw();
}
// 사진 한 장
function shotNote(tile, x) {
  if (x.t === "ai" && x.name === "wearing_plan") tile.state = "plan";
  if (x.t === "draw") tile.state = "draw";
  if (x.t === "image") { tile.image = x.image; tile.state = "check"; }
}
const shotTiles = (src, jobs, rest) => jobs.map(([mode, , shot, model]) => ({ state: "wait", image: "", src, mode, shot, cut: (CUTS.find((c) => c[0] === shot) || [])[1] || "", model: model || rest.model }));
const TILE_SAYS = { wait: "준비하는 중", plan: "적은 글을 읽는 중", draw: "그리는 중", check: "원본 안경과 비교하는 중", same: "원본과 비슷함", different: "원본과 달라 뺌", unknown: "비교하지 못해 뺌", fail: "만들지 못함" };
function tilesHTML(tiles) {
  return tiles.map((t) => `<li class="t-${t.state}"><div class="lv-pic">${t.image ? `<img class="lv-made" src="${esc(t.image)}" alt="AI가 만든 사진">` : `${t.mode === "wear" ? `<img src="assets/models/model_${esc(t.model)}.jpg" alt="모델">` : ""}<img src="${esc(t.src)}" alt="안경">`}</div><b>${t.mode === "wear" ? esc(t.cut) : "제품컷"}</b><small>${TILE_SAYS[t.state]}</small></li>`).join("");
}

/* 2. 쓰다 만 JSON 읽기. 열린 따옴표와 괄호를 닫아 봅니다 */
function halfJSON(t) {
  const close = [];
  let str = false, skip = false;
  for (const c of t) {
    if (skip) { skip = false; continue; }
    if (str) { if (c === "\\") skip = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true;
    else if (c === "{") close.unshift("}"); else if (c === "[") close.unshift("]");
    else if (c === "}" || c === "]") close.shift();
  }
  let s = t;
  if (str) s = (skip ? s.slice(0, -1) : s).replace(/\\u[0-9a-fA-F]{0,3}$/, "") + '"';
  s = s.trimEnd();
  for (const x of [s, s.replace(/,$/, ""), s + ":null", s + "null"]) try { return JSON.parse(x + close.join("")); } catch { /* 다음 방법으로 */ }
  return null;
}
// 조각이 숫자나 낱말 중간에서 끊겨 못 읽으면 바로 앞에 읽은 것을 씁니다
function liveSaid(j) {
  if (j.readText !== j.text) { j.readText = j.text; j.read = j.text ? halfJSON(j.text) || j.read : null; }
  return j.read || {};
}
function copyLines(c) {
  return [["첫 문장", c.lead], ["설명", c.sub], ...(c.points || []).map((x, i) => [`특징 ${i + 1}`, x]), ...(c.brand || []).map((x) => ["브랜드", x]), ...(c.ads || []).map((x) => ["광고 카피", x])].filter(([, x]) => x && (x.en || x.ko));
}

/* 3. 지금까지 만든 것으로 그린 상세페이지 */
function livePage() {
  const { copy, shots, design } = LIVE.jobs;
  return withProduct(LIVE.of, () => {
    const keep = { copy: S.copy, copyKey: S.copyKey, extra: S.extra, look: S.look };
    let html = "";
    try {
      if (copy?.state === "run") {
        const c = liveSaid(copy), full = (x) => x?.en && x.ko && Array.isArray(x.evidence), bad = new Set(copy.dropped.map((x) => x.text)), ok = (x) => full(x) && !bad.has(x.ko);
        const some = (list, n) => (list || []).filter(ok).slice(0, n), one = (x) => (ok(x) ? x : null);
        if (full(c.lead)) { S.copy = { lead: one(c.lead), sub: one(c.sub), points: some(c.points, 5), brand: some(c.brand, 3), ads: some(c.ads, 3) }; S.copyKey = copyKey(); }
      }
      if (shots?.state === "run") S.extra = [...S.extra, ...shots.tiles.filter((t) => t.state === "same").map((t) => ({ src: t.image, kind: shotKind(t), ai: true, cut: t.shot }))].slice(0, MAX_EXTRA);
      if (design?.state === "run") {
        const d = liveSaid(design);
        if (typeof d.css === "string" && typeof d.html === "string") { S.look = { ...LOOK0, ...cleanLook(S.look), css: d.css, html: d.html }; html = freeHTML(S.korean, true); S.look = keep.look; }
      }
      return html || pageHTML(S.korean);
    } finally { Object.assign(S, keep); }
  });
}
// HTML은 몇 초 만에 다 올 때가 많아, 온 구역을 0.6초에 하나씩 보여 줍니다
function oneByOne(html) {
  const { design } = LIVE.jobs;
  if (!design || design.state === "fail" || !liveSaid(design).html) return html;
  const t = document.createElement("template");
  t.innerHTML = html;
  const secs = t.content.querySelectorAll(".fd > section");
  if (!secs.length) return html;
  if (design.shown !== "all" && Date.now() - (design.shownAt || 0) >= 600) { design.shown = Math.min((design.shown || 0) + 1, secs.length); design.shownAt = Date.now(); }
  if (design.shown === secs.length && design.state === "done") design.shown = "all";
  if (design.shown === "all") return html;
  [...secs].slice(design.shown).forEach((x) => x.remove());
  liveDraw();
  return t.innerHTML;
}
// 바뀐 곳만 고칩니다. 통째로 다시 그리면 사진이 깜빡이고 움직임이 처음부터 다시 시작합니다.
function morph(a, b, fresh = []) {
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  const was = [...a.childNodes], now = [...b.childNodes];
  now.forEach((n, i) => {
    const o = was[i];
    if (!o) { a.append(n); fresh.push(n); }
    else if (o.isEqualNode(n)) return;
    else if (o.nodeName !== n.nodeName) { o.replaceWith(n); fresh.push(n); }
    else if (o.nodeType === 1) morph(o, n, fresh);
    else o.nodeValue = n.nodeValue;
  });
  was.slice(now.length).forEach((o) => o.remove());
  return fresh;
}
function morphIn(box, html) {
  const next = box.cloneNode(false);
  next.innerHTML = html;
  return morph(box, next);
}

/* 4. 화면 */
function liveNow() {
  const { copy, shots, design } = LIVE.jobs, said = [];
  if (copy?.state === "run") said.push(copy.ai === "review" ? "쓴 글에 지어낸 말이 없는지 검수하고 있습니다" : "판매처에 맞춰 글을 쓰고 있습니다");
  if (shots?.state === "run") said.push(`사진 ${shots.tiles.length}장 가운데 ${shots.tiles.filter((t) => t.image).length}장을 그렸습니다`);
  if (design?.state === "run") {
    const d = liveSaid(design);
    said.push(design.ai === "review" ? "페이지 글에 지어낸 말이 없는지 검수하고 있습니다" : d.html ? "페이지를 위에서부터 쌓고 있습니다" : d.css ? "색과 배치를 짜고 있습니다" : d.plan ? "디자인 계획을 세우고 있습니다" : design.again ? "다른 AI에게 다시 부탁했습니다" : "안경 사진을 보고 디자인을 구상하고 있습니다");
  }
  if (said.length) return said.join(". ") + ".";
  const failed = LIVE_STEPS.filter(([k]) => LIVE.jobs[k]?.state === "fail").map(([, t]) => t);
  return failed.length ? `${failed.join(", ")}를 마치지 못했습니다. 나머지는 편집 화면에 들어 있습니다.` : "다 만들었습니다. 편집 화면에서 고칠 수 있습니다.";
}
const JOB_SAYS = { run: "하는 중", done: "끝", fail: "못 했음" };
function liveDraw() {
  if (LIVE.timer) return;
  LIVE.timer = setTimeout(() => { LIVE.timer = 0; livePaint(); }, 200);
}
function livePaint() {
  dtPaint(); // 상세페이지 한 화면의 미리보기
  const box = $("#live"), wearBox = $(".wear-live");
  if (wearBox && AI.wear.tiles) morphIn(wearBox, tilesHTML(AI.wear.tiles));
  if (box.hidden) return;
  document.body.classList.toggle("live-busy", liveBusy());
  const { copy, shots, design } = LIVE.jobs, busy = liveBusy(), sec = Math.round(((busy ? Date.now() : LIVE.end) - LIVE.at) / 1000);
  $(".lv-title").textContent = busy ? "AI가 상세페이지를 만들고 있습니다" : "AI가 만든 과정";
  const now = liveNow();
  if ($(".lv-now").textContent !== now) $(".lv-now").textContent = now; // 화면 읽기 프로그램이 같은 말을 되풀이하지 않게
  $(".lv-sec").textContent = sec + "초";
  $(".lv-close").textContent = busy ? "편집 화면 보기" : "편집 화면으로 가기";
  $(".lv-close").className = `lv-close ${busy ? "sub" : "main"}`;
  morphIn($(".lv-steps"), LIVE_STEPS.map(([k, t]) => { const j = LIVE.jobs[k]; return `<li class="s-${j ? j.state : "wait"}"><b>${t}</b><small>${j ? (j.error ? esc(j.error) : JOB_SAYS[j.state]) : busy ? "기다리는 중" : "이번에는 하지 않음"}</small></li>`; }).join(""));

  $(".lv-words").hidden = !copy; $(".lv-shots").hidden = !shots; $(".lv-design").hidden = !design;
  if (copy) {
    const why = new Map(copy.dropped.map((x) => [x.text, x.why])), lines = copyLines(liveSaid(copy)), last = copy.state === "run" && copy.ai === "copy" ? lines.length - 1 : -1;
    morphIn($(".lv-words ul"), lines.map(([k, x], i) => { const bad = why.get(x.ko); return `<li class="${bad ? "bad" : i === last ? "typing" : ""}"><small>${k}</small><p lang="en">${esc(x.en || "")}</p>${x.ko ? `<p class="lv-ko">${esc(x.ko)}</p>` : ""}${bad ? `<em>뺌: ${esc(bad)}</em>` : ""}</li>`; }).join("") || "<li>첫 문장을 생각하고 있습니다.</li>");
  }
  if (shots) morphIn($(".lv-shots ul"), tilesHTML(shots.tiles));
  if (design) {
    const d = liveSaid(design), say = (x) => (typeof x === "string" ? x : ""), colors = [...new Set((say(d.css).match(/#[0-9a-f]{6}\b/gi) || []).map((c) => c.toLowerCase()))].slice(0, 8);
    $(".lv-plan").textContent = say(d.plan);
    morphIn($(".lv-colors"), colors.map((c) => `<i style="background:${c}" title="${c}"></i>`).join(""));
    const code = (d.css ? `/* CSS: 색과 배치 */\n${say(d.css)}` : "") + (d.html ? `\n\n<!-- HTML: 페이지 뼈대 -->\n${say(d.html)}` : ""), pre = $(".lv-code");
    pre.hidden = !code;
    if (pre.textContent !== code) { pre.textContent = code; pre.scrollTop = pre.scrollHeight; }
  }

  const view = $(".lv-view"), paper = $(".lv-paper");
  paper.style.zoom = Math.min(1, (view.clientWidth - 40) / 900);
  const html = oneByOne(livePage()), growing = design && design.state !== "fail" && design.shown && design.shown !== "all";
  if (LIVE.html !== html) {
    LIVE.html = html;
    const inner = paper.firstElementChild || paper.appendChild(document.createElement("div"));
    const fresh = morphIn(inner, html);
    fitFree(inner);
    const secs = fresh.flatMap((n) => (n.nodeType !== 1 ? [] : n.matches("section") ? [n] : [...n.querySelectorAll("section")]));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches; // 움직임을 줄인 컴퓨터에서는 흐렸다가 또렷해지기만 합니다
    for (const s of secs) s.animate([{ opacity: 0, transform: still ? "none" : "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "ease-out" });
    const tail = [...inner.querySelectorAll("section")].pop();
    if (growing && !LIVE.hands && tail) view.scrollTop += tail.getBoundingClientRect().bottom - view.getBoundingClientRect().bottom + 20; // 새로 생기는 쪽을 따라갑니다
    else if (!busy && !LIVE.hands) view.scrollTop = 0;
  }
}
// render()가 부릅니다. 상세페이지 화면이고 닫지 않았을 때만 보여 줍니다.
function liveSync() {
  const here = !!LIVE.of && LIVE.of === S && !view && !shared && DT.edit && S.step === "page" && tabNow() === "page", show = here && LIVE.open && Object.keys(LIVE.jobs).length > 0;
  document.body.classList.toggle("live-on", show);
  if (!show) document.body.classList.remove("live-busy");
  $("#live").hidden = !show;
  $("#live-open").hidden = !(here && !LIVE.open && liveBusy());
  if (show) livePaint();
}
// studio.js가 처음 열 때 한 번 부릅니다
function startLive() {
  $(".lv-close").addEventListener("click", () => { LIVE.open = false; render(); });
  $("#live-open").addEventListener("click", () => { LIVE.open = true; render(); });
  addEventListener("resize", liveDraw);
  for (const type of ["wheel", "touchmove", "keydown"]) $(".lv-view").addEventListener(type, () => { LIVE.hands = true; }, { passive: true });
}
