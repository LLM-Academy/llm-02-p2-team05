// 카탈로그 만들기: 브랜드를 소개하고 파는 제품을 모은 홍보물. 보낼 안경원 그룹마다 한 권씩 (그룹 없이 한 권 포함)
// 지금 열어 둔 한 권은 DB.cat에, 나머지는 DB.cat.vers[그룹 id]에 둡니다 (catalog_fit.js catGroupUse).
// 여기서 고친 글은 카탈로그에만 들어갑니다. 비워 두면 브랜드 정보에 적은 말을 씁니다.
const CAT_PARTS = [["motto", "한 줄 소개"], ["story", "시작한 이야기"], ["year", "시작한 해"], ["strengths", "우리만의 강점"], ["email", "연락받을 이메일"]];
const CAT_LOOKS = [["dark", "검정"], ["beige", "베이지"], ["white", "흰색"]];
const CAT_PER = [["1", "1개", "사진을 크게 보여 줍니다."], ["2", "2개", "사진과 정보를 고르게 보여 줍니다."], ["4", "4개", "여러 제품을 작게 모아 비교하기 좋습니다."]];
const CAT_FACTS = [["shape", "테 모양"], ["material", "소재"], ["size", "크기"], ["weight", "무게"], ["colors", "색상"], ["moq", "최소 주문"], ["lead", "납기"], ["sample", "샘플"], ["price", "소비자가"]];
const CAT_END = "샘플과 도매가는 문의 바랍니다.";
// 인쇄용 디자인은 catalog_tpl.js, 이메일용은 catalog_mail.js. 색과 모양은 AI가 고릅니다.
let catOnly = null; // 보내기 화면에서 PDF를 받을 때: 고른 제품만 담음
let catOpen = new Set(["look"]), catBig = -1; // 펼친 칸, 크게 보는 쪽(-1이면 한눈에)

// 예전에 저장한 카탈로그에 없는 칸은 처음 값으로 채웁니다.
const catNow = () => (DB.cat = Object.assign(DB.cat || {}, { off: [], items: null, tpl: "a_swiss_mono", sides: "4", ai: null, points: null, wear: [], wearOff: [], wearShare: {}, shots: 0, group: "", groupInfo: null, vers: {}, view: "mail", design: null, note: "", look: "dark", per: "2", facts: ["shape", "material", "size", "weight", "colors", "moq"], text: {}, lines: {}, cover: "", ...DB.cat }, DB.cat?.tpl === "" ? { tpl: "a_swiss_mono" } : {}));
const catPart = (k) => { const v = DB.brand[k]; if (k === "strengths") return [labels(STRENGTHS, v && v !== "skip" ? v : []), ...(DB.brand.own || [])].filter(Boolean).join(", "); return !v || v === "skip" || !v.length ? "" : k === "motto" ? mlSaid(MOTTOS, v) : k === "story" ? mlSaid(STORIES, v) : k === "year" ? `${v}년` : v; };
const catSay = (k) => (catNow().text[k] || "").trim() || (k === "title" ? DB.site.name || "브랜드 이름" : k === "end" ? CAT_END : catPart(k));
const catShown = (k) => (catNow().off.includes(k) ? "" : catSay(k));
// 정보를 확인한 제품만 넣습니다. 처음에는 모두 들어 있습니다.
function catItems() {
  const can = DB.items.filter((p) => started(p) && confirmed(p)), ids = catOnly || catNow().items;
  return ids ? ids.map((id) => can.find((p) => p.id === id)).filter(Boolean) : can;
}
const catFact = (p, k) => withProduct(p, () => {
  const v = S.a[k];
  if (v === undefined) return "";
  if (k === "weight") return `${v}g${{ no: " (렌즈 제외)", yes: " (렌즈 포함)" }[S.a.lenses] || ""}`;
  return v === "ask" ? "문의" : show(k);
});

/* 보내기 화면의 작은 표지와 웹 카탈로그 링크(#c=)가 쓰는 책자 쪽. [이름, 칸, 내용] */
function catPages() {
  const c = catNow(), list = catItems(), pic = (p) => withProduct(p, () => productImage("")), web = c.web, L = web || catLayout(), own = web ? web.own : L.own, per = Number(own ? L.goods : c.per);
  const cover = list.find((p) => p.id === c.cover) || list[0];
  const [motto, story, year, strengths, email] = CAT_PARTS.map(([k]) => esc(k === "motto" ? catMotto() : k === "story" ? catStory() : catShown(k))), name = esc(catSay("title")), line = (p) => esc(catLine(p));
  const item = (p) => {
    const rows = CAT_FACTS.filter(([k]) => c.facts.includes(k)).slice(0, per === 4 ? 4 : 8).map(([k, t]) => [t, catFact(p, k)]).filter(([, v]) => v);
    return `<article><div class="cat-pic">${pic(p)}</div><div><h4>${esc(p.a.name || "이름 없는 제품")}</h4>${line(p) ? `<p class="cat-line">${line(p)}</p>` : ""}<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div></article>`;
  };
  const groups = [];
  list.forEach((p, i) => (i % per ? groups[groups.length - 1].push(p) : groups.push([p])));
  // 착용 사진: 표지가 착용 사진이면 첫 장은 표지에, 나머지는 네 장씩 한 쪽에
  const worn = catWearPics(), shot = (x) => `<img src="${esc(x.src)}" alt="착용 사진" loading="lazy">`, face = own && L.cover === "photo" ? worn[0] : null, rest = face ? worn.slice(1) : worn, wears = [];
  for (let i = 0; i < rest.length; i += 4) wears.push(rest.slice(i, i + 4));
  const part = {
    brand: story || year || strengths ? [["브랜드 소개", "brand", `<div class="cat-brand"><h3>${name}</h3>${story ? `<p class="cat-story">${story}</p>` : ""}<dl>${year ? `<dt>시작한 해</dt><dd>${year}</dd>` : ""}${strengths ? `<dt>강점</dt><dd>${strengths}</dd>` : ""}</dl></div>`]] : [],
    wear: wears.map((g) => ["착용 사진", "wear", `<div class="cat-worn n${g.length}">${g.map(shot).join("")}${g.some((x) => x.ai) ? `<p>${CF_AI_NOTE}</p>` : ""}</div>`]),
    goods: groups.map((g, i) => [`제품 ${i * per + 1}${g[1] ? `~${i * per + g.length}` : ""}`, "goods", `<div class="cat-goods per${per}">${g.map(item).join("")}</div>`]),
    terms: [],
  };
  return [["표지", "cover", `<div class="cat-cover${face ? " worn" : ""}">${face ? `<div class="cat-top">${shot(face)}</div>` : cover ? `<div class="cat-top">${pic(cover)}</div>` : ""}<div class="cat-name"><h3>${name}</h3>${motto ? `<p>${motto}</p>` : ""}</div></div>`],
    ...L.order.flatMap((k) => part[k]),
    ["마지막 쪽", "end", `<div class="cat-end"><h3>${name}</h3><p>${esc(catSay("end"))}</p>${email ? `<p><b>${email}</b></p>` : ""}</div>`]];
}

/* 만든 카탈로그 목록 (메뉴 > 홍보물 만들기 > 카탈로그의 첫 화면). 상세페이지 만들기와 같은 카드 모양: 맨 앞 "+ 새로 만들기", 그다음 그룹마다 한 권 */
let catHome = false, catNewOpen = false; // catHome: 목록을 보는 중 (왼쪽 메뉴로 들어오면 켬). catNewOpen: 새로 만들 그룹 고르는 칸을 펼침
const CAT_DEF = { items: null, tpl: "a_swiss_mono", design: null, ai: null, text: {}, lines: {}, cover: "", points: null, note: "", edit: undefined, wearOff: [], saved: undefined };
const catMade = (x) => !!(x && (x.design || x.saved || x.edit)); // AI로 만들었거나, 계정에 저장했거나, 직접 고친 것만 "만든 카탈로그"
// 다른 그룹의 카탈로그를 잠깐 열어 fn을 부르고 되돌립니다 (목록 미리보기용. fn은 그리기만 하고 저장하지 않아야 함)
function catWith(gid, fn) {
  const c = catNow(), x = c.vers[gid];
  if ((c.group || "") === gid || !x) return fn();
  const keep = Object.fromEntries([...CF_KEEP, "groupInfo"].map((k) => [k, c[k]]));
  Object.assign(c, Object.fromEntries(CF_KEEP.map((k) => [k, k in x ? x[k] : structuredClone(CAT_DEF[k])])), { groupInfo: x.info || null });
  try { return fn(); } finally { Object.assign(c, keep); }
}
function catList() {
  const c = catNow(), now = c.group || "";
  return [now, ...Object.keys(c.vers).filter((k) => k !== now)].map((gid) => catWith(gid, () => {
    const x = catNow();
    return catMade(x) ? { gid, label: x.groupInfo?.label || "", n: catItems().length, saved: x.saved || "", ai: !!x.design, edit: !!x.edit, now: gid === now } : null;
  })).filter(Boolean).sort((a, b) => catRank(a.gid) - catRank(b.gid)); // 늘 같은 순서: 그룹 없이 → 그룹 목록 순 → 없어진 그룹
}
const catRank = (gid) => { if (!gid) return -1; const i = catGroups().findIndex((g) => g.id === gid); return i < 0 ? 999 : i; };
const catLabel = (x) => (x.gid ? x.label || "그룹" : "그룹 없이");
function catListHTML() {
  groupReady();
  const all = catList(), have = new Set(all.map((x) => x.gid)), groups = catGroups(), site = esc(DB.site.name || "우리 브랜드");
  const free = [...(have.has("") ? [] : [{ id: "", label: "그룹 없이", trait: "브랜드와 제품만 보고 만듭니다." }]), ...groups.filter((g) => !have.has(g.id))];
  const card = (x) => {
    const state = x.edit ? '<span class="pg-chip ok">직접 고침</span>' : x.ai ? '<span class="pg-chip ok">AI로 만듦</span>' : '<span class="pg-chip new">저장함</span>';
    const line = [`제품 ${x.n}개`, x.saved ? `${dayText(x.saved)} 저장` : ""].filter(Boolean).join(" · ");
    return `<li><button type="button" class="pg-card2" data-catlist="open" data-v="${esc(x.gid)}" aria-label="${esc(catLabel(x))} 카탈로그 열기"><span class="mn-pic cat-th">${catWith(x.gid, thBook)}</span><span class="pg-row"><b>${esc(catLabel(x))}</b>${state}</span><span class="pg-meta">${site} 카탈로그 · ${line}</span><span class="pg-verb" aria-hidden="true">열기 →</span></button>
      <button type="button" class="link cat-del" data-catlist="del" data-v="${esc(x.gid)}" aria-label="${esc(catLabel(x))} 카탈로그 지우기">지우기</button></li>`;
  };
  const pick = catNewOpen ? `<section class="cat-new" aria-labelledby="cat-new-t"><h2 id="cat-new-t">어느 안경원 그룹에 보낼 카탈로그인가요?</h2>
      ${free.length ? `<ul>${free.map((g) => `<li><button type="button" class="sub" data-catlist="new" data-v="${esc(g.id)}"><b>${esc(g.label)}</b>${g.trait ? `<small>${esc(g.trait)}</small>` : ""}${g.members ? `<small>안경원 ${g.members}곳</small>` : ""}</button></li>`).join("")}</ul>`
        : `<p class="cat-note">모든 그룹의 카탈로그를 이미 만들었습니다. 아래 카드를 눌러 고쳐 주세요.</p>`}
      ${groups.length ? "" : `<p class="cat-note">${pgOn() ? "안경원 그룹이 생기면 그룹마다 맞춘 카탈로그를 따로 만들 수 있습니다." : "로그인하면 안경원 그룹마다 맞춘 카탈로그를 만들 수 있습니다."}</p>`}
      <p class="acts"><button type="button" class="link" data-catlist="new-x">닫기</button></p></section>` : "";
  const add = `<li><button type="button" class="pg-card2 pg-add" data-catlist="new-open" aria-expanded="${catNewOpen}"><span class="mn-pic"><i aria-hidden="true">+</i>새로 만들기</span></button></li>`;
  return `<div class="wide mn pg pg-make cat-list"><div class="head"><h1>카탈로그</h1></div>
    <p class="tip">카탈로그는 보낼 안경원 그룹마다 한 권씩 만듭니다. 그룹에 맞춰 표지와 제품 순서, 글이 달라집니다.</p>${pick}
    <ul class="pg-cards">${add}${all.map(card).join("")}</ul></div>`;
}
// 목록에서 한 권을 열거나 새로 만듭니다. 연 뒤에는 아래 cataHTML의 만들기 화면
function catOpenOne(gid) {
  if (!catGroupUse(gid)) { alert("지금은 열 수 없습니다. AI가 만드는 중이면 끝난 뒤 다시 눌러 주세요."); return; }
  catHome = false; catNewOpen = false; catStage = ""; catNext = false;
  render(); $("#full").scrollTop = 0;
}
function catDelete(gid) {
  const c = catNow(), x = catList().find((y) => y.gid === gid);
  if (!x || !confirm(`‘${catLabel(x)}’ 카탈로그를 지울까요? 만든 디자인과 직접 고친 것이 지워집니다.`)) return;
  if ((c.group || "") === gid) Object.assign(c, { design: null, ai: null, edit: undefined, saved: undefined }); // 열어 둔 한 권은 만들기 전으로
  else delete c.vers[gid];
  save(); render();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-catlist]");
  if (!b) return;
  const { catlist: k, v = "" } = b.dataset;
  if (k === "go-home") { catHome = true; catNewOpen = false; return look("cata"); } // 내 작업실에서: 목록으로
  if (k === "go") { look("cata"); return catOpenOne(v); } // 내 작업실에서: 그 한 권을 바로 엶
  if (view !== "cata") return;
  if (k === "open" || k === "new") return catOpenOne(v);
  if (k === "del") return catDelete(v);
  if (k === "new-open" || k === "new-x") { catNewOpen = k === "new-open" && !catNewOpen; render(); return (catNewOpen ? $(".cat-new button") : $('[data-catlist="new-open"]'))?.focus(); }
  if (k === "home") { catHome = true; catNewOpen = false; render(); $("#full").scrollTop = 0; }
});

function cataHTML() {
  if (catDraft) return bulkHTML();
  if (ED.cat) { queueMicrotask(renderPage); return `<div class="cat-edit" id="cat-editor"></div>`; }
  const list = goodsList();
  if (!list.length) return bulkEmptyHTML();
  DB.items.forEach((p) => { if (started(p)) mlId(p); });
  if (catHome) return catListHTML();
  const c = catNow(), on = catItems(), ready = on.length, result = catStageNow() === "result" && !catAiBusy && ready;
  const ordered = [...on, ...list.map(([p]) => p).filter((p) => !on.includes(p))];
  const good = (p) => {
    const at = on.indexOf(p), ok = confirmed(p), name = esc(p.a.name || "이름 없는 제품");
    return `<li><div class="cat-row"><label class="cat-use"><input type="checkbox" data-cat="item" data-v="${p.id}"${at >= 0 ? " checked" : ""}${ok ? "" : " disabled"}><span class="mn-pic">${withProduct(p, () => productImage(""))}</span><span><b>${name}</b>${ok ? "" : "<small>사양을 확인하면 넣을 수 있습니다</small>"}</span></label>${at >= 0 ? `<span class="cat-move"><button type="button" data-cat="up" data-v="${p.id}" aria-label="${name} 앞으로"${at ? "" : " disabled"}>↑</button><button type="button" data-cat="down" data-v="${p.id}" aria-label="${name} 뒤로"${at < on.length - 1 ? "" : " disabled"}>↓</button></span>` : ""}</div></li>`;
  };
  return `<div class="wide mn cat"><button type="button" class="link cat-back" data-catlist="home">← 카탈로그 목록</button><div class="head"><h1>카탈로그 <small class="cat-for">${esc(c.groupInfo?.label || "그룹 없이")}</small></h1><span class="acts cat-dl"><span class="cat-saved">${c.saved ? `계정에 저장함 · ${esc(dayText(c.saved))}` : ""}</span><button type="button" class="sub" data-cat="save"${ready ? "" : " disabled"}>계정에 저장하기</button><button type="button" class="main" data-cat="dl" aria-expanded="false" aria-controls="cat-dl"${ready ? "" : " disabled"}>${CAT_DL_IC}다운로드</button><span class="cat-dl-list" id="cat-dl" hidden><button type="button" data-cat="pdf">PDF</button><button type="button" data-cat="png">PNG</button><button type="button" data-cat="html">HTML</button></span></span></div>${mkTabs("cata")}
    ${catNext ? `<section class="cat-next" aria-labelledby="cat-next-t"><p class="cat-done" role="status" id="cat-next-t">계정에 저장했습니다. 이어서 할 일을 골라 주세요.</p><button type="button" class="cat-x" data-cat="next-x" aria-label="닫기">✕</button>
      <ul><li><b>안경원에 보내기</b><span>이 카탈로그를 안경원에 보냅니다.</span><button type="button" class="main" data-sf="catsend">보내기</button></li>
        <li><b>파일로 받기</b><span>PDF · PNG · HTML로 받습니다.</span><span class="cat-next-dl" role="group" aria-label="파일로 받기">${["pdf", "png", "html"].map((k) => `<button type="button" class="sub" data-cat="${k}">${CAT_DL_IC}${k.toUpperCase()}</button>`).join("")}</span></li>
        <li><b>내 작업실에서 보기</b><span>만든 홍보물 › 카탈로그에서 다시 엽니다.</span><button type="button" class="sub" data-look="list" data-wv="made" data-tab="cata">내 작업실</button></li></ul></section>` : catNote ? `<p class="cat-done" role="status">${esc(catNote)}</p>${catBulkGroup ? pfCataHTML() : ""}` : ""}
    ${catAiBusy ? catMakingHTML() : ""}
    ${result ? catResultHTML() : `<div class="cat-two">
    <section class="cat-view" aria-label="카탈로그 미리보기">${ready ? catViewHTML() : `<p class="cat-wait">카탈로그에 넣을 제품을 골라 주세요.</p>`}</section>
    <div class="cat-set">
      <section class="cat-sec"><h2>1. 제품 고르기 <small>${on.length}개 넣음</small></h2>
        ${list.some(([p]) => !confirmed(p)) ? `<p class="cat-done">확인 전인 제품이 ${list.filter(([p]) => !confirmed(p)).length}개 있습니다. 정보를 확인하면 넣을 수 있습니다.</p><p class="cat-done">${list.filter(([p]) => !confirmed(p)).map(([p, i]) => `<button type="button" class="link" data-item="${i}" data-to="info">${esc(nameOf(p))} 정보 확인하러 가기</button>`).join(" ")}</p>` : ""}
        <ul>${ordered.map(good).join("")}</ul>
        <button type="button" class="link" data-look="goods">제품 올리기·고치기</button></section>
    ${catGroupHTML()}${pointsHTML()}${brandCheckHTML()}${typeof pgHTML === "function" ? pgHTML() : ""}
    <section class="cat-gen" aria-label="AI 생성"><h2>5. 카탈로그 만들기</h2>
      <button type="button" class="main" data-cat="ai"${AI.text && on.length && !catAiBusy ? "" : " disabled"}>${catAiBusy ? "만드는 중" : c.design ? "AI로 다시 생성하기" : "AI 생성하기"}</button>
      <label class="cat-f"><span class="sr">원하는 느낌 (선택)</span><input data-catnote maxlength="200" value="${esc(c.note || "")}" placeholder="원하는 느낌 (선택). 예: 고급스럽게, 밝고 발랄하게"></label>
      ${AI.text ? "" : `<p class="cat-note">AI 서버에 연결되면 누를 수 있습니다.</p>`}
    </section>
    ${catWearHTML()}
    </div></div>`}</div>`;
}

// 만든 결과는 화면을 바꾸지 않고 한 화면에 크게 보여 줍니다. "설정 바꿔 다시 만들기"를 누르면 설정 화면으로 돌아갑니다
let catStage = ""; // "setup" | "result". 비어 있으면 만든 카탈로그가 있을 때 결과를 먼저 보여 줍니다
const catStageNow = () => catStage || (catNow().design ? "result" : "setup");
function catResultHTML() {
  const c = catNow();
  return `<section class="cat-result" aria-label="만든 카탈로그">
    <div class="cat-result-bar"><div><h2>${esc(DB.site.name || "브랜드")} 카탈로그</h2><p>제품 ${catItems().length}개${c.groupInfo ? ` · ${esc(c.groupInfo.label)}` : ""}${edited("cata") ? " · 직접 고침" : ""}</p></div>
      <span class="acts"><button type="button" class="main" data-cat="edit">글·사진 수정하기</button><button type="button" class="sub" data-cat="setup">설정 바꿔 다시 만들기</button></span></div>
    <div class="cat-view cat-view-big">${catViewHTML()}</div></section>`;
}
// AI 생성 중: 화면을 바꾸지 않고 그 위에 진행 팝업을 띄웁니다. 다 만들면 닫히고 결과를 크게 보여 줍니다
function catMakingHTML() {
  const n = catItems().length;
  return `<div class="cat-pop"><section class="cat-making" role="dialog" aria-modal="true" aria-labelledby="cat-making-t"><p class="cat-making-tag">생성 중</p><h2 id="cat-making-t">AI가 카탈로그를 만들고 있습니다</h2>
    <p class="cat-making-sub">${esc(DB.site.name || "브랜드")} · 제품 ${n}개 · 글, 착샷, 디자인을 함께 만듭니다. 1~2분쯤 걸립니다.</p>
    ${catStepsHTML()}<div class="cat-making-paper" aria-hidden="true"><i></i><i></i><i></i><i></i></div></section></div>`;
}
// 미리보기는 이메일용(메일 본문)과 인쇄용 두 가지. 만든 뒤 실패한 단계가 있으면 그 결과도 여기에 남습니다
function catViewHTML() {
  const mail = catNow().view === "mail";
  const tabs = `<div class="cat-tabs" role="group" aria-label="카탈로그 종류">${[["mail", "이메일용"], ["print", "인쇄용"]].map(([v, t]) => `<button type="button" data-cat="view" data-v="${v}" aria-pressed="${(v === "mail") === mail}">${t}</button>`).join("")}</div>`;
  return tabs + (catAiBusy ? "" : catStepsHTML()) + (catAiErr ? `<p class="bf-err" role="alert">${esc(catAiErr)}</p>` : "") + (mail ? catMailView() : catTplView());
}

/* 웹 카탈로그: 고른 제품과 카탈로그 설정을 주소(#c=)에 담아, 받는 분이 로그인 없이 브라우저에서 봅니다.
   상세페이지 링크(#b=)와 같은 방식입니다. 직접 올린 사진은 저장소에 올린 주소로 담고, 올리지 못하면 견본 사진이나 그림으로 나옵니다. */
const CAT_KEYS = ["title", ...CAT_PARTS.map(([k]) => k), "end"];
function catLink(ids) {
  const c = catNow(), list = ids.map((id) => DB.items.find((p) => p.id === id)).filter(Boolean);
  for (const p of list) if (p.photo) sharePhotoKick(p); // 직접 올린 사진은 저장소에 올려 경로를 링크에 담습니다 (send_flow.js). 올리는 동안은 사진 없이, 끝나면 화면을 다시 그리며 담김 (T4-04)
  const text = Object.fromEntries(CAT_KEYS.map((k) => [k, k === "title" || k === "end" ? catSay(k) : k === "motto" ? catMotto() : k === "story" ? catStory() : catShown(k)]).filter(([, v]) => v));
  return location.origin + location.pathname + "#c=" + encode([1, c.look, c.per, c.facts, text, list.map((p) => [pack(p), catLine(p)]), catWebTail()]);
}
// 링크 내용은 누구나 바꿀 수 있으므로 아는 값만 받습니다 (unpack과 같음).
function catFromLink(t) {
  const [, look, per, facts, text, items, tail] = decode(t), known = (v, l) => l.some(([k]) => k === v);
  const said = Object.fromEntries(CAT_KEYS.map((k) => [k, typeof text?.[k] === "string" ? text[k].slice(0, 300) : ""]).filter(([, v]) => v));
  const list = (Array.isArray(items) ? items : []).slice(0, 40).map(([d, line], i) => { const p = unpack(d); p.id = `c${i}`; p.okInfo = infoKey(p); return [p, typeof line === "string" ? line.slice(0, 40) : ""]; });
  if (!list.length) throw new Error("no items");
  DB = { items: list.map(([p]) => p), at: 0, brand: {}, site: { name: said.title || "" },
    cat: { web: catWebRead(tail), off: [], items: null, cover: "", look: known(look, CAT_LOOKS) ? look : "dark", per: known(per, CAT_PER) ? per : "2", facts: Array.isArray(facts) ? facts.filter((k) => known(k, CAT_FACTS)) : ["material", "size", "weight", "colors"], text: said, lines: Object.fromEntries(list.map(([p, l]) => [p.id, l])) } };
  S = DB.items[0];
}
const bookwebHTML = () => `<div class="cat-web"><p class="cat-web-bar"><button type="button" class="main" data-do="bookweb-print">PDF로 저장·인쇄</button></p>${catPages().map(([t, , html]) => `<section class="cat-page look-${catNow().look}${catNow().web.colors ? " tint" : ""}"${catWebStyle()} aria-label="${esc(t)}">${html}</section>`).join("")}</div>`;

function catPaint(focus) { // 적던 자리와 스크롤을 지키며 다시 그림
  const full = $("#full"), top = full.scrollTop, side = $(".cat-view")?.scrollTop || 0;
  render();
  full.scrollTop = top; if ($(".cat-view")) $(".cat-view").scrollTop = side;
  if (focus) document.querySelector(focus)?.focus({ preventScroll: true });
}

// 넣는 제품이 바뀌면 직접 고친 것은 자리가 어긋나므로 물어보고 지웁니다.
function catDropEdit(what = "제품이") {
  if (!edited("cata")) return true;
  if (!confirm(`${what} 바뀌면 직접 고친 것이 지워집니다. 계속할까요?`)) return false;
  delete catNow().edit;
  return true;
}

let catNext = false; // 계정에 저장한 바로 뒤에만 "이어서 할 일"을 보여 줍니다
// 다운로드 단추 앞의 받기 화살표 아이콘 (아래 화살표 + 받침 선)
const CAT_DL_IC = `<svg class="cat-dl-ic" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2.5v8M4.5 7.5L8 11l3.500-3.500M3 13.5h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// 다운로드 펼치기·접기. 바깥을 누르거나 Esc를 누르면 접습니다
function catDl(open) {
  const b = $('.head [data-cat="dl"]'), list = $("#cat-dl"); if (!b || !list) return;
  b.setAttribute("aria-expanded", open); list.hidden = !open;
  if (open) list.querySelector("button").focus();
}
document.addEventListener("click", (e) => { if (!e.target.closest?.('.cat-dl, [data-cat="dl"]')) catDl(false); if (e.target.closest?.(".cat-next [data-sf], .cat-next [data-look]")) catNext = false; }); // 이어서 할 일로 다른 화면에 가면 접습니다
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#cat-dl")?.hidden) { catDl(false); $('[data-cat="dl"]')?.focus(); } });
function startCatalog() {
  const full = $("#full");
  full.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-cat]");
    if (!b || ED.cat || /^([bi]|wear)-/.test(b.dataset.cat)) return; // 편집 화면은 editor.js, b- 는 catalog_bulk.js, i- 는 brand_ideas.js, wear- 는 catalog_fit.js
    const { cat, v } = b.dataset, c = catNow(), self = `button[data-cat="${cat}"][data-v="${v}"]`;
    if (cat === "save") { // 계정에 저장하기: 로그인한 계정에 지금 카탈로그를 저장합니다
      if (demo || shared || !saveKey()) { catNote = "로그인하면 계정에 저장할 수 있습니다."; sMode = "login"; return look("signup"); }
      c.saved = new Date().toISOString(); save(); catNext = true; render(); return $(".cat-next .main")?.focus(); // 저장한 뒤 이어서 할 일 (피드백 21)
    }
    if (cat === "next-x") { catNext = false; return render(); }
    if (cat === "dl") return catDl(b.getAttribute("aria-expanded") !== "true"); // 다운로드: PDF · PNG · HTML
    if (["pdf", "png", "html"].includes(cat)) catDl(false);
    if (cat === "png") return catPNGButton(b.closest(".cat-next") ? b : $('[data-cat="dl"]'), catMailImage, false); // 이어서 할 일 칸에서 누르면 그 단추에 진행을 보여 줌
    if (cat === "pdf") return catTplPrint();
    if (cat === "html") return catTplSave();
    if (cat === "ai") return catGenerate();
    if (cat === "edit") return catEditStart();
    if (cat === "setup") { catStage = "setup"; return catPaint(); }
    if (cat === "view") { c.view = v; save(); return catPaint(self); }
    if (cat === "mail-copy" || cat === "mail-save") return catPNGButton(b, catMailImage, cat === "mail-copy");
    if (cat !== "up" && cat !== "down") return;
    if (!catDropEdit()) return;
    const ids = catItems().map((p) => p.id), at = ids.indexOf(v), to = at + (cat === "up" ? -1 : 1);
    [ids[at], ids[to]] = [ids[to], ids[at]];
    c.items = ids; catPaint(`${self}:not(:disabled), [data-cat="item"][data-v="${v}"]`);
  });
  full.addEventListener("change", (e) => {
    const { cat, v } = e.target.dataset, c = catNow();
    if (cat !== "item") return;
    if (!catDropEdit()) return catPaint();
    const ids = catItems().map((p) => p.id);
    c.items = e.target.checked ? [...ids, v] : ids.filter((id) => id !== v);
    catPaint(`[data-cat="item"][data-v="${v}"]`);
  });
  full.addEventListener("input", (e) => {
    if (e.target.dataset.catnote === undefined) return;
    catNow().note = e.target.value; save();
  });
  startBulk();
  startIdeas();
  startFit();
  if (typeof startPromoGroup === "function") startPromoGroup();
}
