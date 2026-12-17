// EYEON 라인업에 올리기: 미리보기, 고치기, 올리기·내리기. 설계: docs/spec/20261214_products_table_v1.md 7절
// 미리보기는 안경원 웹(apps/optical)을 그대로 불러와(iframe) 지금 값만 넘깁니다. 화면을 따로 만들지 않아 실제와 어긋나지 않습니다.
// 올리기·내리기는 apps/server/sql/products_v1.sql의 publish_product, set_product_hidden을 부릅니다.
const MALL_SITE = "https://4sight-optical.vercel.app/"; // 누르면 열리는 EYEON 라인업. 내 PC에서 시험할 때도 이 주소로 갑니다
const MALL_WEB = ["localhost", "127.0.0.1"].includes(location.hostname) ? `http://${location.hostname}:5174/` : MALL_SITE; // 미리보기(iframe)만 씁니다
const MALL_ORIGIN = new URL(MALL_WEB).origin;
// 안경원 웹은 제품 표를 읽어 올린 제품을 바로 보여 줍니다 (apps/optical/js/products_db.js). 그래서 안내 문구는 "바로 보입니다"로 둡니다 (done_criteria_v3 9절 10번)
let mlTab = "item", mlWide = true, mlOpen = "", mlErr = "", mlDone = "", mlBad = "", mlAsk = false, mlRights = false, mlBusy = null;
const mlMock = () => demo || !sb || !USER; // 예시 화면이거나 로그인 설정이 없음. 아무것도 보내지 않습니다

const mlSaid = (list, v) => { const t = label(list, v); return t === undefined ? "" : t; };
const mlReady = (p) => !!DB.site.name && p.kind === "optician" && confirmed(p) && (approved(p) || !!p.mallOk);
// 제품 값 → optical이 쓰는 값. 모르거나 "문의 때 안내"인 값은 비워 optical에서 "문의"로 나옵니다.
function mallData(p) {
  const a = p.a, n = (v) => (v === undefined || v === "ask" ? undefined : Number(v));
  const group = { ti: "titanium", tiall: "titanium", ac: "acetate", mix: "acetate", 금속: "metal" }[a.material] || "other";
  return { name: a.name || "이름 없는 제품", group, material: a.material ? vocabMaterial(a.material) || mlSaid(MATERIALS, a.material) : undefined, // 분류 값(티타늄). 사전에 없으면 쓴 글 그대로
    use: vocabUse(a.type), color: vocabColors(a.colors)[0] || "", colorCats: vocabColors(a.colors), // EYEON 라인업 필터 값
    short: { ti: "티타늄", tiall: "티타늄", ac: "아세테이트", mix: "아세테이트·티타늄" }[a.material] || a.material || "소재 문의",
    weight: n(a.weight), lenses: a.lenses, size: a.size ? a.size.split("-").map(Number) : undefined, colorNames: vocabColors(a.colors),
    moq: n(a.moq), lead: n(a.lead), sample: { paid: "유료", free: "무료" }[a.sample],
    photo: withProduct(p, () => S.photo || sampleOf()) };
}
const mlBrandVal = (k) => (DB.brand[k] === "skip" ? undefined : DB.brand[k]);
const mallBrand = () => ({ name: DB.site.name || "브랜드 이름", motto: mlBrandVal("motto") ? mlSaid(MOTTOS, DB.brand.motto) : "", year: mlBrandVal("year") || "", story: mlBrandVal("story") ? mlSaid(STORIES, DB.brand.story) : "" });

// 브랜드관 "브랜드 이야기"에 올릴 상세 소개 (brands.public_profile, save_brand_profile). EYEON 라인업 mall.js story()가 읽는 모양입니다.
// 값이 없는 칸은 null로 보내 EYEON 라인업에서도 지웁니다. 대표가 적은 글을 그대로 옮기고 AI가 새로 쓰지 않습니다 (brand_profile.js).
// 브랜드관 소개 글(+눈여겨볼 강점). 대표가 쓴 소개 글이 없으면 예전처럼 시작한 이야기를 씁니다 (mall_brand.js)
function mbStory(story) {
  const intro = typeof DB.brand.intro === "string" ? DB.brand.intro.trim() : "", hl = Array.isArray(DB.brand.hl) ? DB.brand.hl.filter((x) => x?.title && x?.body) : [];
  const text = [intro || story || mlBrandVal("motto") || "", ...(intro || story ? hl.map((x) => `${x.title}: ${x.body}`) : [])].filter(Boolean).join("\n");
  return text ? text.slice(0, 2000) : null;
}
function mallProfile() {
  const L = (k) => bprofLines(bprofText(k)), has = (k) => L(k).length;
  const story = mlBrandVal("story") ? mlSaid(STORIES, DB.brand.story) : "", quote = (mlBrandVal("quote") || "").slice(0, 120);
  const text = (k) => (has(k) ? L(k).join("\n") : null);
  return {
    story_long: mbStory(story), quote: quote || null,
    philosophy: text("philosophy"),
    history: has("history") ? L("history").map((l) => { const y = bprofYear(l); return { year: y ? y[0] : "", event: y ? y[1] : l }; }) : null,
    process: has("process") ? L("process").map((l) => ({ step: bprofStep(l), detail: "" })) : null,
    factory: has("factory") ? { summary: text("factory") } : null,
    quality: has("quality") ? { defect_policy: text("quality") } : null,
  };
}

/* 제품 표에 올릴 값 (products_v1.sql의 칸 이름). 묻지 않는 칸은 보내지 않아 비어 있습니다. */
// 값은 분류 값 사전(vocab.js)의 값으로 저장합니다: 순티타늄은 티타늄 묶음, 베타티타늄은 "베타 티타늄"
const ML_MATERIAL = { ti: ["티타늄", "베타 티타늄"], tiall: ["티타늄", "티타늄"], ac: ["아세테이트", "아세테이트"], mix: ["아세테이트", "티타늄"] };
// 웹은 코드(round, full, optical)로 저장하지만 제품 표와 EYEON 라인업은 한글 값(라운드, 풀림, 안경)을 씁니다. DB 값은 attr_vocab 표와 같습니다.
// 모양·림은 SHAPES·RIMS의 한글 이름을 그대로 쓰고, 종류만 DB에 있는 이름으로 바꿉니다. 모르는 값은 빈 칸으로 보냅니다.
// 종류는 분류 값 사전(vocab.js)의 용도 값으로 저장합니다: 안경 → 시력교정 안경, 블루라이트 → 기능성 안경
const mlDbLabel = (list, v) => (list.find((x) => x[0] === v) || [])[1] || "";
function mallBody(p) {
  const a = p.a, b = mallBrand(), whole = (v) => (v === undefined || v === "" || v === "ask" ? null : Math.round(Number(v))), list = (k) => [].concat(mlBrandVal(k) || []);
  const [lens, bridge, temple] = a.size ? a.size.split("-").map(Number) : [null, null, null], [front, side] = ML_MATERIAL[a.material] || [a.material || "", ""];
  return {
    brand: { name: b.name.slice(0, 60), email: mlBrandVal("email") || "", story: b.story.slice(0, 400), founded_year: whole(b.year), motto: b.motto.slice(0, 60), strengths: list("strengths"), target_ages: list("target"), quote: (mlBrandVal("quote") || "").slice(0, 120) },
    product: { id: mlId(p), model_name: (a.name || "이름 없는 제품").slice(0, 80), product_type: vocabUse(a.type), frame_shape: mlDbLabel(SHAPES, a.shape), rim_type: mlDbLabel(RIMS, a.rim), lens_width_mm: lens, bridge_mm: bridge, temple_length_mm: temple,
      front_material: vocabMaterial(front) || front, temple_material: vocabMaterial(side) || side, material_group: mallData(p).group, weight_g: whole(a.weight), weight_with_lenses: { yes: true, no: false }[a.lenses] ?? null,
      selling_points: (a.pride || []).filter((x) => ["light", "flex"].includes(x)), // 근거가 필요한 말(피부, 안 부러짐)은 보내지 않음
      origin_status: a.origin || "", price_band: a.price || "", moq: whole(a.moq), lead_time_days: whole(a.lead), sample_policy: ["paid", "free"].includes(a.sample) ? a.sample : null },
    profile: mallProfile(),
    colors: (a.colors || []).map((c, i) => ({ color_group: c, color_name: vocabOf("color", c) || mlSaid(COLORS, c), color_code: `C${i + 1}` })),
  };
}
// 올린 뒤에 바뀌었는지 비교하는 값. 사진은 길이와 종류만 봅니다 (infoKey와 같은 방식)
const mallNow = (p) => JSON.stringify([mallBody(p), p.photo ? p.photo.length : p.a.photo || "", p.extra.map((x) => [x.src.length, x.kind])]);

// 상태: none(올리기 전), live(보임), edit(고친 내용을 아직 안 올림), off(내려 둠), wait(앞 단계가 남음)
const mallState = (p) => (p.kind !== "optician" && kvHas(p, "optician") ? withVer(p, "optician", () => mlState(p)) : mlState(p));
const mlState = (p) => (!p.mall ? (mlReady(p) ? "none" : "wait") : p.mall.off ? "off" : p.mall.now === mallNow(p) ? "live" : "edit");
const MALL_STATE = { none: "올리기 전", live: "EYEON 라인업에 보임", edit: "고친 내용 안 올림", off: "내려 둠", wait: "승인 전" };
const mallBadge = (p) => { const s = mallState(p); return `<span class="state mls-${s}">${MALL_STATE[s]}</span>`; };

/* 고칠 수 있는 칸: optical에 실제로 나오는 값만 */
const ML_ITEM = ["name", "size", "weight", "material", "colors", "moq", "lead", "sample"], ML_BRAND = ["motto", "year", "story"];
const mlIsBrand = (k) => ML_BRAND.includes(k);
const mlQ = (k) => (mlIsBrand(k) ? BQ().find(([x]) => x === k)[1] : Q[k]);
const ML_CAP = { motto: "한 줄 소개", year: "시작한 해", story: "시작한 이야기", name: "모델 이름", lead: "납기" };
const mlCap = (k) => ML_CAP[k] || Q[k].cap;
const mlVal = (k) => (mlIsBrand(k) ? mlBrandVal(k) : S.a[k]);
function mlText(k, v = mlVal(k)) {
  if (v === undefined || v === "") return "";
  if (k === "year") return `${v}년`;
  if (k === "weight") return `${v}g`;
  if (["moq", "lead", "sample"].includes(k)) return v === "ask" ? "문의" : k === "moq" ? `${v}장` : k === "lead" ? `${v}일` : { paid: "유료", free: "무료" }[v];
  if (k === "size") return `${v.split("-").join(" / ")} mm`;
  return Array.isArray(v) ? labels(mlQ(k).chips, v) : mlSaid(mlQ(k).chips, v);
}
// 값을 바꿉니다. 대표님이 직접 고친 것이라 정보 확인은 이어지고, 홍보물 승인은 "올리기"를 누를 때 다시 받습니다.
function mlPut(values) {
  const was = DB.items.map((p) => [p, confirmed(p), kvOk(p, "optician") || p.mallOk]);
  for (const [k, v] of Object.entries(values)) {
    if (!mlIsBrand(k)) { if (v === undefined) delete S.a[k]; else S.a[k] = v; }
    else if (v === undefined) { delete DB.brand[k]; if (BRAND.includes(k)) DB.items.forEach((p) => delete p.a[k]); }
    else if (BRAND.includes(k)) setBrand(k, v); else DB.brand[k] = v;
  }
  for (const [p, ok, page] of was) { if (ok) p.okInfo = infoKey(p); if (page) p.mallOk = true; }
  save();
}
function mlSet(k, raw) {
  const q = mlQ(k), empty = Array.isArray(raw) ? !raw.length : !String(raw).trim();
  const v = empty ? undefined : Array.isArray(raw) || (k !== "name" && q.chips.some(([c]) => c === raw)) ? raw : q.parse(String(raw).trim());
  mlErr = mlDone = mlBad = ""; mlAsk = false;
  if (empty && k === "name") mlErr = "모델 이름은 비워 둘 수 없습니다.";
  else if (v === null) mlErr = q.retry || "다시 적어 주세요.";
  else mlPut({ [k]: v });
  mlPaint();
}

/* 화면 */
const mlShown = () => DB.items.map((p, i) => [p, i]).filter(([p]) => started(p));
function mallHTML() {
  const list = mlShown();
  if (!list.length) return `<div class="wide ml"><div class="head"><h1>안경원 상품 등록</h1></div><div class="empty"><h2>올릴 제품이 아직 없습니다</h2><p>제품을 등록하고 홍보물을 승인하면 EYEON 라인업에 올릴 수 있습니다.</p><p class="acts"><button type="button" class="main" data-do="new">새 제품 등록</button></p></div></div>`;
  if (!started(S)) { DB.at = list[0][1]; S = DB.items[DB.at]; }
  const seg = (what, name, list) => `<div class="ml-seg" role="group" aria-label="${name}">${list.map(([k, t]) => `<button type="button" data-ml="${what}" data-v="${k}">${t}</button>`).join("")}</div>`;
  return `<div class="wide ml"><div class="head"><h1>안경원 상품 등록</h1><a class="sub" href="${MALL_SITE}" target="_blank" rel="noopener">EYEON 라인업 열기 <span aria-hidden="true">↗</span></a></div>
    <p class="acts"><button type="button" class="link" data-look="pages">← 상세페이지</button><button type="button" class="link" data-mt="go" data-v="${mlId(S)}">안경원 매칭 보기</button><button type="button" class="link" data-sf="new">보내기</button></p>
    <p class="tip">안경원 사장님이 보는 화면입니다. 미리 보고 고친 뒤 올려 주세요. 올리기를 누르기 전에는 EYEON 라인업이 바뀌지 않습니다.</p>
    <div class="ml-items" role="group" aria-label="제품 고르기"></div>
    <div class="ml-grid">
      <section class="ml-view" aria-label="미리보기">
        <div class="ml-bar">${seg("tab", "볼 화면", [["item", "안경 페이지"], ["list", "상품 목록"]])}${seg("wide", "화면 크기", [["1", "PC"], ["", "휴대폰"]])}</div>
        <div class="ml-frame"><iframe title="EYEON 라인업 미리보기" src="${MALL_WEB}?demo&preview#items"></iframe><p class="ml-wait" role="status">미리보기를 불러오는 중입니다.</p></div>
        <p class="ml-note">미리보기에서 고치고 싶은 글자를 누르면 고치는 칸이 열립니다.</p>
      </section>
      <aside class="ml-side" aria-label="올리기와 고치기"><div class="ml-go"></div><div class="ml-edit"></div></aside>
    </div></div>`;
}
function mlPaint() {
  if ($(".mb-grid")) return mbPaint(); // 브랜드관 화면 (mall_brand.js)
  if (!$(".ml-grid")) return;
  if (kvHas(S, "optician")) kvUse(S, "optician");
  const focus = document.activeElement?.dataset?.key;
  $(".ml-items").innerHTML = mlShown().map(([p, i]) => `<button type="button" data-ml="pick" data-v="${i}" data-key="pick${i}" aria-pressed="${p === S}"><span class="ml-pic">${withProduct(p, () => productImage(""))}</span><span><b>${esc(p.a.name || "이름 없는 제품")}</b>${mallBadge(p)}</span></button>`).join("");
  document.querySelectorAll('[data-ml="tab"]').forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === mlTab));
  document.querySelectorAll('[data-ml="wide"]').forEach((b) => b.setAttribute("aria-pressed", !!b.dataset.v === mlWide));
  $(".ml-go").innerHTML = mlGoHTML(mallState(S));
  $(".ml-edit").innerHTML = mlEditHTML();
  if (focus) document.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
  mlSend(); mlFit();
  const f = $(".ml-frame iframe");
  if (!f.dataset.wait) { f.dataset.wait = 1; setTimeout(() => { if (!f.dataset.ready && f.isConnected) f.nextElementSibling.textContent = "미리보기를 불러오지 못했습니다. 고치기와 올리기는 그대로 할 수 있습니다."; }, 8000); }
}
// 지금 EYEON 라인업에 있는 값과 달라진 칸
const mlDiff = () => [...ML_ITEM, "lenses", ...ML_BRAND].filter((k) => JSON.stringify(S.mall.was[k]) !== JSON.stringify(mlVal(k))).map((k) => [k === "lenses" ? "무게 기준" : mlCap(k), mlText(k, S.mall.was[k] ?? ""), mlText(k)]);
function mlGoHTML(st) {
  const done = mlBad ? `<p class="error" role="alert">${esc(mlBad)}</p>` : mlDone ? `<p class="ml-ok" role="status">${esc(mlDone)}</p>` : "", busy = mlBusy === S ? " disabled" : "";
  if (st === "wait") {
    if (!DB.site.name) return `<h2>아직 올릴 수 없습니다</h2><p>안경원이 어느 브랜드인지 알 수 있게 브랜드 이름을 먼저 적어 주세요.</p><p class="acts"><button type="button" class="main" data-look="brand">브랜드 정보 적기</button></p>`;
    const [why, todo, to] = !confirmed() ? ["제품 정보를 먼저 확인해 주세요.", "정보 확인하기", "info"]
      : S.kind !== "optician" ? ["상세페이지를 먼저 만들어 주세요.", "상세페이지 만들기", "type"]
      : ["홍보물을 승인하면 올릴 수 있습니다.", "홍보물 보기", "page"];
    return `<h2>아직 올릴 수 없습니다</h2><p>${why}</p><p class="acts"><button type="button" class="main" data-item="${DB.at}" data-to="${to}">${todo}</button></p>`;
  }
  if (st === "live") return `${done}<h2>EYEON 라인업에 보이고 있습니다</h2>${mlAsk
    ? `<p role="alert">내리면 안경원이 이 안경을 볼 수 없습니다. 받은 문의는 그대로 남고, 언제든 다시 올릴 수 있습니다.</p><p class="acts"><button type="button" class="sub" data-ml="off-no">취소</button><button type="button" class="main" data-ml="off"${busy}>네, 내립니다</button></p>`
    : `<p>올린 제품은 EYEON 라인업에 바로 보입니다. 안경원이 이 안경을 보고 샘플을 문의할 수 있습니다.</p><p class="acts"><a class="sub" href="${MALL_SITE}#item/${mlId(S)}" target="_blank" rel="noopener">EYEON 라인업에서 보기 <span aria-hidden="true">↗</span></a><button type="button" class="link" data-ml="off-ask">내리기</button></p>`}`;
  const own = S.photo ? `<label class="ml-right"><input type="checkbox" name="ml-rights"${mlRights ? " checked" : ""}>올린 사진은 직접 찍었거나 허락받은 사진입니다</label>` : "";
  const up = (t) => `<button type="button" class="main" data-ml="up" data-key="up"${busy || (S.photo && !mlRights) ? " disabled" : ""}>${busy ? "올리는 중" : t}</button>`;
  if (st === "off") return `${done}<h2>EYEON 라인업에서 내려 두었습니다</h2><p>지금은 안경원이 볼 수 없습니다.</p>${own}<p class="acts">${up("다시 올리기")}</p>`;
  if (st === "none") return `${done}<h2>아직 올리지 않았습니다</h2><p>미리보기가 맞으면 올려 주세요. 적은 정보와 사진이 올라갑니다.</p>${own}<p class="acts">${up("EYEON 라인업에 올리기")}</p>`;
  const diff = mlDiff().map(([c, a, b]) => `<li><b>${c}</b><span><s>${esc(a || "비어 있음")}</s> <i aria-hidden="true">→</i><span class="sr">에서</span> ${esc(b || "비어 있음")}</span></li>`).join("");
  return `${done}<h2>고친 내용을 아직 올리지 않았습니다</h2><p>EYEON 라인업에는 고치기 전 내용이 있습니다.</p><ul class="ml-diff">${diff || "<li>사진이나 여기에 없는 정보가 바뀌었습니다.</li>"}</ul>${own}<p class="acts">${diff ? `<button type="button" class="link" data-ml="undo">되돌리기</button>` : ""}${up("고친 내용 올리기")}</p>`;
}
function mlFieldHTML(k) {
  const q = mlQ(k), v = mlVal(k), free = ["name", "size", "year"].includes(k); // 보기 없이 직접 쓰는 칸
  const button = (what, key, c, text, on) => `<button type="button" data-ml="${what}" data-k="${key}" data-v="${esc(c)}" data-key="${key}-${esc(c)}" aria-pressed="${on}">${esc(text)}</button>`;
  const group = (name, inner) => `<div class="bf-chips" role="group" aria-label="${name}">${inner}</div>`;
  const chips = free ? "" : group(mlCap(k), q.chips.map(([c, text]) => button(q.multi ? "tog" : "set", k, c, text, q.multi ? (v || []).includes(c) : v === c)).join(""));
  let typed = "";
  if (!q.multi && k !== "sample") {
    const brand = k === "name" ? (DB.site.name || "").trim() : "";
    const val = !free && q.chips.some(([c]) => c === v) ? "" : brand && String(v || "").startsWith(`${brand} `) ? v.slice(brand.length + 1) : v || "";
    typed = `<label class="sr" for="ml-in">${mlCap(k)} 직접 쓰기</label><div class="ml-in">${brand ? `<span>${esc(brand)}</span>` : ""}<input id="ml-in" data-k="${k}" data-key="in-${k}" autocomplete="off"${["weight", "moq", "lead", "year"].includes(k) ? ' inputmode="numeric"' : ""} value="${esc(val)}" placeholder="${esc(free ? q.place : "직접 쓰기")}"></div>`;
  }
  const lenses = k === "weight" && S.a.weight ? `<p class="ml-sub">무게 기준</p>${group("무게 기준", Q.lenses.chips.map(([c, text]) => button("set", "lenses", c, text, S.a.lenses === c)).join(""))}` : "";
  return `<div class="ml-field">${chips}${typed}${lenses}${mlErr ? `<p class="bf-err" role="alert">${esc(mlErr)}</p>` : ""}${mlIsBrand(k) ? `<p class="ml-hint">브랜드 정보라서 모든 제품에 함께 바뀝니다. 다른 제품도 다시 승인해 주세요.</p>` : ""}</div>`;
}
function mlEditHTML() {
  const keys = mlTab === "brand" ? ML_BRAND : mlTab === "list" ? ["name", "material", "weight"] : ML_ITEM;
  const row = (k) => {
    const open = mlOpen === k, t = mlText(k), none = ["moq", "lead", "sample", "weight", "size", "material"].includes(k) ? "문의" : "비어 있음";
    return `<li><button type="button" class="ml-row" data-ml="open" data-v="${k}" data-key="row-${k}" aria-expanded="${open}"><span>${mlCap(k)}</span><b${t ? "" : ' class="none"'}>${esc(t || none)}</b><em>${open ? "닫기" : "고치기"}</em></button>${open ? mlFieldHTML(k) : ""}</li>`;
  };
  const more = mlTab === "brand" ? `<button type="button" class="link" data-look="brand">브랜드 정보 전체 고치기</button>` : `<button type="button" class="link" data-item="${DB.at}" data-to="form">사진과 나머지 정보 고치기</button>`;
  return `<h2>${{ item: "안경 페이지", list: "상품 목록", brand: "브랜드관" }[mlTab]}에 나오는 내용</h2><ul class="ml-rows">${keys.map(row).join("")}</ul>${mlTab === "brand" ? "" : `<p class="ml-hint">도매가는 늘 '문의'로 나옵니다.</p>`}${more}`;
}

/* 미리보기로 값 넘기기 */
const mlId = (p) => p.id || (p.id = crypto.randomUUID()); // products.id와 같은 번호 (제안 보내기와 함께 씀)
const mlPack = (p) => ({ id: mlId(p), ...mallData(p) });
const mlUp = () => DB.items.filter((p) => p.mall && !p.mall.off); // EYEON 라인업에 올라가 있는 제품
function mlSend() {
  const f = $(".ml-frame iframe");
  if (!f?.dataset.ready) return;
  // 목록과 브랜드관에는 이미 올린 안경과 지금 보는 안경만 나옵니다
  f.contentWindow.postMessage({ eyeon: "mall-preview", items: [mlPack(S), ...mlUp().filter((p) => p !== S).map((p) => ({ ...p.mall.item, photo: p.mall.item.photo || p.photo }))], brand: mallBrand(), page: mlTab, id: mlId(S), on: mlOpen }, MALL_ORIGIN);
}
function mlFit() {
  const box = $(".ml-frame"), f = box?.querySelector("iframe");
  if (!f) return;
  const w = mlWide ? 1180 : 390, gap = mlWide ? 0 : 16, k = Math.min(1, (box.clientWidth - gap * 2) / w);
  box.classList.toggle("phone", !mlWide);
  Object.assign(f.style, { width: `${w}px`, height: `${(box.clientHeight - gap) / k}px`, transform: `scale(${k})`, left: `${(box.clientWidth - w * k) / 2}px`, top: `${gap}px` });
}
// 왜 안 됐는지. 표나 함수가 아직 없으면(PGRST202·PGRST205·42P01·42883, 사진 상자 없음) 준비 중이라고 알립니다
function mlWhy(e) {
  if (["PGRST202", "PGRST205", "42P01", "42883"].includes(e?.code) || /bucket not found/i.test(e?.message || "")) return "EYEON 라인업 올리기를 아직 준비하고 있습니다. 적은 내용은 그대로 있습니다.";
  if (e?.code === "42501") return "이 계정으로는 할 수 없습니다. 다시 로그인한 뒤 해 주세요.";
  if (["22023", "23514", "22003", "22001"].includes(e?.code)) return "EYEON 라인업에 올릴 수 없는 값이 있습니다. 적은 정보를 확인해 주세요.";
  return "처리하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.";
}
// 직접 올린 사진을 사진 상자에 넣고 목록을 만듭니다. 파일 이름을 내용으로 정해서, 바뀌지 않은 사진은 다시 올라가지 않습니다.
async function mlPhotos(p, me) {
  // 견본 사진(SAMPLES)은 `sample:s2` 같은 이름 대신 사진 상자에 올린 주소로 저장합니다 (EYEON 라인업이 읽을 수 있게. done_criteria_v3 9절 11번)
  const front = p.photo || (p.a.photo && Object.hasOwn(SAMPLES, p.a.photo) ? samplePhoto(p.a.photo) : "");
  if (!front) return [];
  const out = [];
  for (const [src, kind] of [[front, "front"], ...p.extra.filter((x) => x.kind).map((x) => [x.src, x.kind])]) {
    let file;
    try { const r = await fetch(src); if (!r.ok) throw new Error(`사진을 받지 못했습니다 (${r.status})`); file = await r.blob(); } catch (e) { if (!p.photo && src === front) continue; throw e; } // 견본 사진을 못 받으면 사진 없이 올립니다 (올리기를 막지 않음)
    const sum = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    const name = [...new Uint8Array(sum)].slice(0, 12).map((n) => n.toString(16).padStart(2, "0")).join("");
    const path = `${me}/${mlId(p)}/${name}.${{ "image/png": "png", "image/webp": "webp" }[file.type] || "jpg"}`;
    const { error } = await sb.storage.from("product-photos").upload(path, file, { contentType: file.type });
    if (error && !/exists|duplicate/i.test(`${error.message} ${error.error || ""}`)) throw error;
    out.push({ image_url: path, image_type: kind, rights_confirmed: true });
  }
  return out;
}
// 올린 뒤 AI가 만든 시각 분석(제품)과 공통 틀(브랜드)을 저장합니다. 함수가 아직 없거나 실패해도 올리기는 그대로 성공입니다 (apps/server/sql/page_base_v1.sql).
async function mlSaveAI(p) {
  if (mlMock()) return;
  try {
    const { key, ...analysis } = p.analysis || {};
    if (p.analysis) await sb.rpc("save_product_analysis", { p_id: mlId(p), p_analysis: analysis });
    if (DB.frame) await sb.rpc("save_brand_frame", { p_frame: DB.frame });
    if (p.brief) { const { key: _k, source, ...brief } = p.brief; await sb.rpc("save_promo_brief", { p_product: mlId(p), p_kind: "detail", p_brief: brief, p_source: source || "ai" }); }
    for (const e of p.extra.filter((x) => x.ai && x.asset)) { // AI가 만든 사진의 이력 (원본과 같다고 확인됐는지)
      const { ref, view, status, diff, guessed, params } = e.asset;
      await sb.rpc("save_product_asset", { p_product: mlId(p), p_ref: ref, p_view: view, p_status: status, p_diff: diff, p_params: params, p_guessed: guessed });
    }
  } catch { /* 보조 저장 */ }
}
async function mlPublish() {
  const p = S, me = USER?.id;
  if (mlBusy || !mlReady(p) || (p.photo && !mlRights)) return;
  // 누른 때의 값을 올립니다. 기다리는 동안 고친 것은 "고친 내용"으로 남습니다.
  const body = mallBody(p), now = mallNow(p), ok = pageKey(p), first = !p.mall, again = p.mall?.off;
  const item = { ...mlPack(p), ...(p.photo ? { photo: "" } : {}) }, was = structuredClone(Object.fromEntries([...ML_ITEM, "lenses", ...ML_BRAND].map((k) => [k, mlVal(k)])));
  mlBusy = p; mlOpen = mlErr = mlBad = mlDone = ""; mlAsk = false;
  mlPaint();
  let error = null;
  if (!mlMock()) try {
    body.images = await mlPhotos(p, me);
    body.page = { listing_type: "optician", copy: p.copy || {} };
    const { profile, ...main } = body;
    ({ error } = await sb.rpc("publish_product", { body: main }));
    if (!error) try { await sb.rpc("save_brand_profile", { profile }); } catch { /* 브랜드 소개는 보조: 못 올려도 제품은 올라간 것입니다 */ }
  } catch (e) { error = e; }
  mlBusy = null;
  if (USER?.id !== me) return; // 올리는 사이에 로그아웃함
  if (!error) { inVer(p, "optician", () => { p.okPage = ok; }); delete p.mallOk; p.mall = { now, item, was }; save(); mlSaveAI(p); }
  if (S === p) {
    if (error) mlBad = mlWhy(error);
    else mlDone = (first ? "EYEON 라인업에 올렸습니다." : again ? "다시 올렸습니다." : "고친 내용을 올렸습니다.") + (mlMock() ? " 예시 화면이라 실제로 올라가지는 않습니다." : "");
  }
  mlPaint();
}
// EYEON 라인업에서 내리기. 안 됐으면 까닭을 돌려줍니다.
async function mlHide(p) {
  let error = null;
  if (!mlMock()) try { ({ error } = await sb.rpc("set_product_hidden", { product: mlId(p), hide: true })); } catch (e) { error = e; }
  if (error) return mlWhy(error);
  p.mall.off = true; save();
  return "";
}
async function mlOff() {
  const p = S, me = USER?.id;
  if (mlBusy) return;
  mlBusy = p; mlDone = mlBad = ""; mlPaint();
  const bad = await mlHide(p);
  mlBusy = null;
  if (USER?.id !== me) return;
  if (S === p) { mlBad = bad; mlAsk = false; }
  mlPaint();
}
// 제품 지우기. EYEON 라인업에 올린 제품은 먼저 내리고, 내리지 못하면 지우지 않습니다 (지우면 내릴 길이 없어짐).
async function mlRemove(p) {
  const me = USER?.id, bad = p.mall && !p.mall.off ? await mlHide(p) : "", at = DB.items.indexOf(p);
  if (USER?.id !== me || at < 0) return;
  if (bad) return alert(`EYEON 라인업에서 내리지 못해 지우지 않았습니다. ${bad}`);
  DB.items.splice(at, 1);
  if (!DB.items.length) DB.items.push(newProduct());
  DB.at = 0; S = DB.items[0]; look(view || "list");
}

function startMallLink() {
  const full = $("#full");
  full.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ml]");
    if (!b) return;
    const { ml, v, k } = b.dataset;
    if (ml === "set") return mlSet(k, v);
    if (ml === "tog") { const cur = S.a[k] || []; return mlSet(k, cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]); }
    if (ml === "up") return mlPublish();
    if (ml === "off") return mlOff();
    mlBad = "";
    if (ml === "tab") { mlTab = v; mlOpen = mlErr = ""; }
    if (ml === "wide") mlWide = !!v;
    if (ml === "pick") { DB.at = Number(v); S = DB.items[DB.at]; mlOpen = mlErr = mlDone = ""; mlAsk = mlRights = false; }
    if (ml === "open") { mlOpen = mlOpen === v ? "" : v; mlErr = ""; }
    if (ml === "undo") { mlPut(structuredClone(S.mall.was)); mlOpen = mlErr = ""; }
    if (ml === "off-ask") { mlAsk = true; mlDone = ""; }
    if (ml === "off-no") mlAsk = false;
    mlPaint();
    if (ml === "off-ask") $('[data-ml="off-no"]').focus();
  });
  full.addEventListener("change", (e) => {
    if (e.target.id === "ml-in") mlSet(e.target.dataset.k, e.target.value);
    if (e.target.name === "ml-rights") { mlRights = e.target.checked; mlPaint(); }
  });
  full.addEventListener("keydown", (e) => { if (e.target.id === "ml-in" && e.key === "Enter" && !e.isComposing) { e.preventDefault(); e.target.blur(); } });
  window.addEventListener("message", (e) => {
    const f = $(".ml-frame iframe");
    if (!f || e.source !== f.contentWindow || e.origin !== MALL_ORIGIN) return;
    if (e.data?.eyeon === "mall-ready") { f.dataset.ready = 1; f.nextElementSibling.hidden = true; return mlSend(); }
    if (e.data?.eyeon !== "mall-edit") return;
    const k = e.data.key;
    if (k === "page-item") { const i = DB.items.findIndex((p) => p.id === e.data.id); if (i < 0) return; mlTab = "item"; mlOpen = ""; DB.at = i; S = DB.items[i]; }
    else if (k === "page-brand") { mlTab = "brand"; mlOpen = ""; }
    else if ([...ML_ITEM, ...ML_BRAND].includes(k)) { mlOpen = k; mlErr = ""; }
    else return;
    mlPaint();
    if (mlOpen) document.querySelector(`[data-key="row-${mlOpen}"]`).scrollIntoView({ block: "nearest" });
  });
  window.addEventListener("resize", mlFit);
}
