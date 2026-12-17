// 브랜드 정보 AI 추천: 한 문장·소개 글·강점·고객층을 적어 둔 정보와 제품으로 추천합니다.
// 추천 값(catNow().idea)은 'AI 추천'으로 표시해 보여 주고, 'AI로 생성하기'를 누르거나 직접 고를 때 브랜드 정보에 저장합니다.
// 카탈로그 화면의 브랜드 정보 칸과 브랜드 정보 화면의 'AI 추천' 단추가 같이 씁니다.
const IDEA = { busy: false, err: "", tried: false };
const IDEA_KEYS = ["motto", "story", "strengths", "target", "own"];
const ideaSaved = (k) => { if (k === "own") return DB.brand.own?.length ? DB.brand.own : ""; const v = bGet(k); return v === "skip" ? "" : v; };
const ideaGot = (k) => { const x = catNow().idea, v = k === "motto" ? x?.mottos?.[0] : x?.[k]; return v?.length ? v : ""; };
const ideaVal = (k) => ideaSaved(k);
const ideaText = (k, v = ideaVal(k)) => { return k === "motto" ? (MOTTOS.find((x) => x[0] === v) || [, v])[1] : k === "story" ? (STORIES.find((x) => x[0] === v) || [, v])[1] : v; };

function ideaPut(k, v) {
  const ok = DB.items.filter((p) => confirmed(p)); // 브랜드 칸은 제품 사양이 아니라서, 바꿔도 제품 확인은 그대로 둡니다
  const empty = !v || !v.length;
  if (k === "site") { DB.site.name = v || ""; delete DB.site.auto; }
  else if (empty) { delete DB.brand[k]; if (BRAND.includes(k)) DB.items.forEach((p) => delete p.a[k]); }
  else if (BRAND.includes(k)) setBrand(k, v);
  else DB.brand[k] = v;
  ok.forEach((p) => (p.okInfo = infoKey(p)));
  save();
}
// 아직 비어 있는 칸에 추천 값을 저장합니다
function ideaCommit() { for (const k of IDEA_KEYS) { const v = ideaGot(k); if (!ideaSaved(k) && v) ideaPut(k, v); } }

async function ideaAsk() {
  if (IDEA.busy || !AI.text) return false;
  const brand = {};
  for (const [k, t] of [["site", "브랜드 이름"], ["motto", "브랜드 한 문장"], ["story", "브랜드 이야기"], ["year", "시작한 해"], ["strengths", "브랜드 강점"]]) { const v = k === "site" ? DB.site.name : catPart(k); if (v) brand[t] = String(v); }
  bprofFacts(brand);
  const products = DB.items.filter((p) => started(p) && confirmed(p)).slice(0, 30).map((p) => ({ name: p.a.name || "", ...Object.fromEntries(Object.entries(aiFacts(p)).filter(([k]) => !k.startsWith("대표가") && !k.startsWith("브랜드"))) }));
  Object.assign(IDEA, { busy: true, err: "", tried: true }); ideaRepaint();
  try { catNow().idea = await callAI("ideas", { brand, products }); save(); } catch (e) { IDEA.err = e.message; }
  IDEA.busy = false; ideaRepaint();
  return !IDEA.err;
}
function ideaRepaint() { if (view === "cata" && !ED.cat) catPaint(); else if (view === "brand") look("brand"); }

/* 카탈로그 화면: 브랜드 정보는 확인만 하고, AI가 내세울 점을 추천합니다. 넣을지는 대표가 고릅니다 (catNow().points) */
const catPoints = () => (catNow().points || []).filter((x) => x.on).map((x) => x.text);
function pointsMerge() { // 직접 쓴 것은 두고, AI 추천만 새로 바꿉니다
  const mine = (catNow().points || []).filter((x) => x.mine), got = (catNow().idea?.points || []).map((x) => ({ ...x, on: true }));
  catNow().points = [...got, ...mine.filter((m) => !got.some((g) => g.text === m.text))];
  save();
}
function pointsHTML() {
  if (AI.text && !IDEA.tried && !catNow().points && !catOnly && catItems().length) { IDEA.tried = true; queueMicrotask(async () => { if (await ideaAsk()) { pointsMerge(); catPaint(); } }); }
  const list = catNow().points || [];
  return `<section class="cat-sec"><h2>3. AI 에이전트 추천: 내세울 점 <small>체크한 것이 카탈로그에 들어갑니다</small></h2>
    ${IDEA.busy ? `<div class="cat-done" role="status">${busyHTML("AI가 브랜드와 제품 정보를 보고 고르고 있습니다.")}</div>` : ""}${IDEA.err ? `<p class="bf-err" role="alert">${esc(IDEA.err)}</p>` : ""}
    <ul class="cat-points">${list.map((x, i) => `<li><label><input type="checkbox" data-point="${i}"${x.on ? " checked" : ""}><span><b>${esc(x.text)}</b>${x.why ? `<small>${esc(x.why)}</small>` : ""}</span></label></li>`).join("")}</ul>
    <label class="cat-f"><span>직접 추가</span><input data-pointadd maxlength="24" placeholder="쓰고 Enter. 예: 수리를 오래 맡아 드려요"></label>
    ${AI.text ? `<p class="acts"><button type="button" class="sub" data-cat="i-ask"${IDEA.busy ? " disabled" : ""}>다시 추천받기</button></p>` : ""}</section>`;
}
function brandCheckHTML() {
  const names = (v) => [].concat(v || []).map((x) => label(TARGETS, x)).join(", ");
  const rows = [["브랜드 이름", DB.site.name], ["한 문장", catPart("motto")], ["소개 글", catPart("story")], ["강점", catPart("strengths")], ["주 손님", names(bGet("target"))], ["시작한 해", catPart("year")], ["이메일", catPart("email")]];
  return `<section class="cat-sec"><h2>4. 브랜드 정보 확인</h2><dl class="cat-info">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd${v ? "" : ' class="none"'}>${v ? esc(v) : "아직 없음"}</dd></div>`).join("")}</dl>
    <p class="acts"><button type="button" class="sub" data-look="brand">브랜드 정보 수정하기</button><button type="button" class="link" data-cat="i-file">회사 소개서 올려서 채우기</button></p></section>`;
}
// 브랜드 정보 화면 위쪽의 추천 단추
const ideaBarHTML = () => (AI.text ? `<div class="idea-bar"><p>무엇을 적을지 막막하면 AI가 제품을 보고 빈칸을 추천해 드립니다.${IDEA.err ? ` <b>${esc(IDEA.err)}</b>` : ""}</p><button type="button" class="main" data-idea="fill"${IDEA.busy ? " disabled" : ""}>${IDEA.busy ? "추천하는 중…" : "AI로 빈칸 추천받기"}</button></div>` : "");

function startIdeas() {
  const full = $("#full");
  full.addEventListener("click", async (e) => {
    if (e.target.closest('[data-idea="fill"]')) { if (await ideaAsk()) { ideaCommit(); look("brand"); } return; }
    const b = e.target.closest("button[data-cat^='i-']");
    if (!b || ED.cat) return;
    if (b.dataset.cat === "i-file") { IN.brand = "file"; return look("brand"); }
    if (b.dataset.cat === "i-ask") { if (await ideaAsk()) { pointsMerge(); catPaint(); } }
  });
  full.addEventListener("change", (e) => {
    const { point } = e.target.dataset, add = e.target.dataset.pointadd !== undefined;
    if (ED.cat || (point === undefined && !add)) return;
    const list = (catNow().points ||= []), v = e.target.value.trim();
    if (point !== undefined) list[point].on = e.target.checked;
    else if (v) list.push({ text: v, why: "직접 씀", on: true, mine: true });
    save(); catPaint(add ? "[data-pointadd]" : `[data-point="${point}"]`);
  });
}
