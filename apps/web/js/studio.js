// 화면 시안. 질문 순서와 답은 정해져 있고, AI 연결은 ai.js에 있습니다.

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const SAVE = "eyewear-studio-v2", OLD = "eyewear-studio-v1";
// 착용 화면(ai.js의 wearHTML) 위에 제품이 하나도 없을 때의 안내를 붙입니다
const wearScreen = () => { const h = wearHTML(); return goodsList().length ? h : h.replace('<p class="tip">', `<p class="tip">등록한 제품이 아직 없습니다. 아래에 사진을 바로 올려도 되고, <button type="button" class="link" data-do="new">제품 등록</button>을 먼저 하면 상세페이지에 바로 쓸 수 있습니다. </p><p class="tip">`); };
const FULL = ["home", "list", "asks", "mall", "mallbrand", "goods", "pages", "cata", "brand", "form", "info", "type", "match", "detail", "send", "sent", "ready", "more", "share", "buyer", "bookweb", "wear", "groups", "about", "signup", "role", "biz", "link"]; // 대화 없이 넓게 쓰는 화면

// 칩: [값, 한국어, 영어]
const COLORS = [["black", "검정", "Black"], ["silver", "은색", "Silver"], ["brown", "브라운", "Brown"], ["gold", "금색", "Gold"], ["navy", "네이비", "Navy"]];
const MATERIALS = [
  ["ti", "앞테 순티타늄, 다리 베타티타늄", "Front: pure titanium. Temples: beta titanium"],
  ["tiall", "전체 티타늄", "Front and temples: titanium"],
  ["ac", "전체 아세테이트", "Front and temples: acetate"],
  ["mix", "앞테 아세테이트, 다리 티타늄", "Front: acetate. Temples: titanium"],
];
const TYPES = [["optical", "안경테", "Optical frame"], ["sun", "선글라스", "Sunglasses"], ["blue", "블루라이트 안경", "Blue light glasses"], ["sport", "스포츠 고글", "Sports goggles"]];
// 테 모양·림 형태 값: docs/research/category/20261210_eyewear_category_v1.md 1절
const SHAPES = [["round", "라운드", "Round"], ["oval", "오벌", "Oval"], ["square", "스퀘어", "Square"], ["rect", "직사각", "Rectangle"], ["cat", "캣아이", "Cat-eye"], ["poly", "다각", "Geometric"], ["aviator", "보잉", "Aviator"], ["browline", "하금테", "Browline"], ["other", "기타", ""]];
const RIMS = [["full", "풀림", "Full rim"], ["half", "반무테", "Semi-rimless"], ["rimless", "무테", "Rimless"]]; // 직접 쓴 글은 앞에서부터 찾으므로 반무테를 무테보다 먼저 둡니다
const PHOTO_KINDS = [["a45", "45도", "45-degree view"], ["side", "측면", "Side view"], ["zoom", "확대", "Close-up"], ["wear", "착용", "Worn"], ["color", "색상", "Color option"], ["case", "구성품·케이스", "What's included"], ["mood", "분위기", "Lifestyle"]]; // 첫 사진은 늘 정면
const PRIDES = [["light", "가벼워요", ""], ["flex", "탄성이 좋아요", "Flexible temples"], ["skin", "피부에도 좋아요", ""], ["unbreak", "절대 안 부러져요", ""]];
const ORIGINS = [["ok", "Made in Korea, 기준도 확인했어요"], ["unsure", "Made in Korea인데 기준은 몰라요"], ["no", "안 찍혀 있거나 다른 나라예요"]];
const STORIES = [
  ["oem", "쓰고 싶은 안경이 없어서 직접 만들었습니다", "We couldn't find the frames we wanted, so we made our own."],
  ["family", "부모님의 안경 일을 이어 우리 이름을 걸었습니다", "We carry on our family's eyewear craft under our own name."],
  ["wear", "한국인 얼굴에 잘 맞는 안경을 만들고자 시작했습니다", "We set out to make frames that truly fit Korean faces."],
];
const BRAND = ["story", "year", "email"]; // 한 번 답하면 모든 제품에 들어가는 브랜드 정보
const ASK = ["ask", "문의 오면 알려 줄래요"];
const PRICES = [["low", "10만 원 아래", "Under 100,000 KRW"], ["mid", "10만~20만 원", "100,000 to 200,000 KRW"], ["high", "20만 원 넘게", "Over 200,000 KRW"]];

const num = (t, min, max) => { const n = Number((t.match(/\d+(\.\d+)?/) || [])[0]); return n >= min && n <= max ? n : null; };
const label = (list, v) => (list.find((x) => x[0] === v) || [, v])[1];
const pickOne = (list) => (t) => (list.find((x) => t.includes(x[1])) || [null])[0];
const labels = (list, vs) => vs.map((v) => label(list, v)).join(", ");

// parse: 직접 쓴 글을 값으로. 못 읽으면 null이고 retry를 보여 줍니다.
// 모델 이름 앞에 브랜드 정보의 브랜드 이름을 붙입니다. 이미 브랜드 이름으로 시작하면 그대로 둡니다.
const withBrand = (t) => {
  const model = String(t).trim(), brand = (typeof DB !== "undefined" && DB?.site?.name || "").trim();
  return !brand || !model || model.toLowerCase().startsWith(brand.toLowerCase()) ? model : `${brand} ${model}`;
};
const Q = {
  photo: { cap: "제품 사진", ask: "먼저 안경 정면 사진을 올려 주세요.", hint: "흰 종이 위에서 휴대폰으로 찍은 사진이면 됩니다.", chips: [["upload", "사진 올리기"], ["sample", "예시 안경으로 해 보기"]], parse: () => null, retry: "사진 올리기나 예시 안경을 눌러 주세요.", place: "위 버튼을 눌러 주세요", show: (v) => (Object.hasOwn(SAMPLES, v) ? "예시 안경" : "올린 사진") },
  name: { cap: "이름", ask: "모델 이름이 무엇인가요?", hint: "브랜드 이름은 브랜드 정보에서 가져와 앞에 붙입니다.", chips: [["M-07", "M-07"]], parse: (t) => withBrand(t).slice(0, 40), place: "예: M-07" },
  type: { cap: "종류", ask: "어떤 종류의 안경인가요?", chips: TYPES, parse: pickOne(TYPES), retry: "안경테, 선글라스, 블루라이트 안경, 스포츠 고글 중에 골라 주세요.", place: "예: 안경테" },
  shape: { cap: "테 모양", ask: "테 모양은 무엇인가요?", hint: "정면에서 본 모양에 가장 가까운 것을 골라 주세요.", chips: SHAPES, parse: pickOne(SHAPES), retry: "위 모양 중에 골라 주세요. 없으면 기타를 눌러 주세요.", place: "예: 라운드" },
  rim: { cap: "림 형태", ask: "렌즈를 감싸는 테(림)는 어떤 형태인가요?", hint: "풀림은 렌즈 전체를, 반무테는 일부만 감쌉니다.", chips: RIMS, parse: pickOne(RIMS), retry: "풀림, 반무테, 무테 중에 골라 주세요.", place: "예: 풀림" },
  size: { cap: "크기", ask: "안경다리 안쪽에 찍힌 숫자 세 개를 알려 주세요.", hint: "렌즈폭, 브릿지, 다리 길이 순서입니다.", chips: [["48-21-145", "48-21-145"], ["50-20-145", "50-20-145"], ["52-18-140", "52-18-140"]], parse: (t) => { const n = (t.match(/\d+/g) || []).map(Number); return n.length === 3 && n[0] >= 35 && n[0] <= 65 && n[1] >= 10 && n[1] <= 30 && n[2] >= 110 && n[2] <= 165 ? n.join("-") : null; }, retry: "숫자 세 개가 필요합니다. 예: 48 21 145", place: "예: 48 21 145" },
  material: { cap: "소재", ask: "어떤 소재로 만들었나요?", chips: MATERIALS, parse: (t) => t.slice(0, 60), place: "다른 소재면 직접 적어 주세요" },
  weight: { cap: "무게", ask: "무게는 몇 그램인가요?", chips: [["14", "14g"], ["18", "18g"], ["22", "22g"]], parse: (t) => { const n = num(t, 3, 80); return n && String(n); }, retry: "3에서 80 사이의 숫자로 적어 주세요. 예: 14", place: "예: 14", show: (v) => v + "g" + ({ no: ", 렌즈 빼고", yes: ", 렌즈 포함" }[S.a.lenses] || "") },
  lenses: { cap: "무게 기준", ask: "렌즈를 빼고 잰 무게인가요?", chips: [["no", "렌즈 빼고"], ["yes", "렌즈 포함"]], parse: (t) => (/빼|없|제외/.test(t) ? "no" : /포함|끼/.test(t) ? "yes" : null), retry: "렌즈 빼고, 렌즈 포함 중에 골라 주세요.", place: "예: 렌즈 빼고" },
  colors: { cap: "색상", ask: "어떤 색이 있나요?", hint: "여러 개를 고를 수 있습니다.", chips: COLORS, multi: true, parse: (t) => { const v = COLORS.filter((c) => t.includes(c[1])).map((c) => c[0]); return v.length ? v : null; }, retry: "시안에서는 검정, 은색, 브라운, 금색, 네이비만 됩니다.", place: "예: 검정, 은색" },
  pride: { cap: "자랑할 점", ask: "이 안경의 자랑할 점은 무엇인가요?", hint: "편하게 고르세요. 바이어가 안 믿을 말은 같이 다듬겠습니다.", chips: PRIDES, multi: true, parse: (t) => { const v = [["light", /가벼|가볍/], ["flex", /탄성|유연/], ["skin", /피부|알레르기/], ["unbreak", /부러|튼튼/]].filter((c) => c[1].test(t)).map((c) => c[0]); return v.length ? v : null; }, retry: "시안에서는 가벼움, 탄성, 피부, 튼튼함만 알아듣습니다.", place: "예: 가볍고 탄성이 좋아요", show: (v) => (v.length ? labels(PRIDES, v) : "쓸 말 없음") },
  origin: { cap: "원산지", ask: "안경다리에 원산지가 어떻게 찍혀 있나요?", hint: "한국산 기준을 확인한 경우에만 Made in Korea라고 씁니다.", chips: ORIGINS, parse: () => null, retry: "잘못 쓰면 문제가 될 수 있어 위 세 가지 중에서 골라 주세요.", place: "위에서 골라 주세요", show: (v) => ({ ok: "Made in Korea", unsure: "기준 확인 필요", no: "문구 쓰지 않음" })[v] },
  year: { cap: "시작한 해", ask: "브랜드는 몇 년에 시작했나요?", chips: [["2005", "2005년"]], parse: (t) => { const n = num(t, 1940, new Date().getFullYear() + 1); return n && String(n); }, retry: "'20년 넘게' 대신 연도로 알려 주세요. 예: 2005", place: "예: 2005", show: (v) => v + "년" },
  story: { cap: "브랜드 이야기", ask: "왜 우리 브랜드를 시작하셨나요?", hint: "한 번 답하면 모든 제품에 들어갑니다.", chips: STORIES, parse: (t) => t.slice(0, 200), place: "다른 이유면 편하게 적어 주세요" },
  price: { cap: "가격대", ask: "손님이 사는 가격은 어느 정도인가요?", hint: "판매처를 추천할 때 씁니다.", chips: PRICES, parse: (t) => { const n = num(t.replace(/,/g, ""), 1, 10000000); if (!n) return null; const man = n >= 1000 ? n / 10000 : n; return man < 10 ? "low" : man <= 20 ? "mid" : "high"; }, retry: "숫자로 적어 주세요. 예: 15만 원", place: "예: 15만 원" },
  moq: { cap: "최소 주문", ask: "첫 주문은 몇 장부터 받나요?", chips: [["30", "30장"], ["50", "50장"], ["100", "100장"], ASK], parse: (t) => { const n = num(t, 1, 10000); return n && String(n); }, retry: "숫자로 적어 주세요. 예: 30", place: "예: 30", show: (v) => (v === "ask" ? "문의 때 안내" : v + "장") },
  lead: { cap: "납기", ask: "주문을 받으면 며칠 안에 보낼 수 있나요?", chips: [["30", "30일"], ["60", "60일"], ["90", "90일"], ASK], parse: (t) => { const n = num(t, 1, 365); return n && String(n); }, retry: "날짜 수로 적어 주세요. 예: 60", place: "예: 60", show: (v) => (v === "ask" ? "문의 때 안내" : v + "일") },
  sample: { cap: "샘플", ask: "샘플은 어떻게 보내 주나요?", chips: [["paid", "유료"], ["free", "무료"], ASK], parse: (t) => (/유료/.test(t) ? "paid" : /무료/.test(t) ? "free" : null), retry: "유료, 무료 중에 골라 주세요.", place: "예: 유료", show: (v) => ({ paid: "유료", free: "무료", ask: "문의 때 안내" })[v] },
  email: { cap: "이메일", ask: "바이어가 연락할 이메일을 알려 주세요.", chips: [["hello@example.com", "예시 주소 쓰기"]], parse: (t) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? t : null), retry: "이메일 주소를 다시 확인해 주세요. 예: hello@example.com", place: "예: hello@example.com", show: (v) => v },
};
const ORDER = Object.keys(Q);
const FOLLOW = {
  skin: { ask: "'피부에 좋다'는 시험 성적서가 있어야 쓸 수 있습니다. 성적서가 있나요?", chips: [["drop", "없어요, 빼 주세요"], ["keep", "있어요"]] },
  unbreak: { ask: "'절대 안 부러진다'는 바이어가 믿지 않는 표현입니다. '탄성이 좋다'로 바꿀까요?", chips: [["swap", "네, 바꿔 주세요"], ["drop", "그냥 빼 주세요"]] },
};
const EXAMPLE = { photo: "sample", name: "무영 M-07", type: "optical", shape: "oval", rim: "full", size: "48-21-145", material: "ti", weight: "14", lenses: "no", colors: ["black", "silver", "brown"], pride: ["light", "flex"], origin: "ok", year: "2005", story: "oem", price: "mid", moq: "30", lead: "60", sample: "paid", email: "hello@example.com" };
const EXAMPLES = [
  EXAMPLE,
  { ...EXAMPLE, photo: "s2", name: "무영 B-12", shape: "browline", size: "50-20-145", material: "mix", weight: "22", colors: ["brown", "black"], pride: ["flex"] },
  { ...EXAMPLE, photo: "s3", name: "무영 H-05", shape: "poly", size: "52-18-140", material: "tiall", weight: "15", colors: ["gold", "silver"] },
  { ...EXAMPLE, photo: "s4", name: "무영 C-21", shape: "cat", size: "53-17-140", material: "tiall", weight: "16", colors: ["black"] },
];
const EDITS = ["더 짧게", "더 미니멀하게", "글자를 더 크게", "다리 길이 148로 변경"];

const fresh = () => ({ step: "form", kind: "", shop: "", shops: [], want: null, kinds: ["page", "book"], tab: "page", a: {}, skip: [], cur: "photo", follow: [], log: [], photo: null, extra: [], okInfo: "", okPage: "", page: { craftFirst: false, short: false, minimal: false, big: false }, changed: [], history: [], undo: [], korean: true });
let S = fresh();
let picked = [];
let error = "";
let freshKey = "";
let DB = { items: [S], at: 0, brand: {}, site: {}, sent: [], send: null }; // site.name: 브랜드 이름. sent: 보낸 기록, send: 준비하던 보내기 (send_flow.js)
let view = "home"; // 제품과 상관없는 화면(home, list). null이면 S.step을 보여 줍니다.
let shared = false; // 바이어가 링크로 연 화면
let demo = false; // 전체 화면 보기에서 쓰는 예시. 저장하지 않습니다.
// 예전 순서(판매처를 먼저 고름)로 저장한 제품: 고른 판매처에 맞는 유형을 채우고, 승인 전이면 홍보물부터 이어 갑니다.
const OLD_KIND = { mall: "general", optician: "optician", kids: "optician", select: "fashion", us: "optician", jp: "optician" };
function oldShop(x) {
  // "set"(팔 곳이 이미 정해져 있음)은 없어진 유형입니다. 만든 글과 승인이 남도록 안경 전문으로 옮깁니다.
  const old = (x.kind === "set" ? "optician" : x.kind) || OLD_KIND[x.shop] || "", kind = old && ONLY_KIND; // 유형은 안경 전문 하나만 남았습니다
  if (old && old !== ONLY_KIND && x.vers?.[ONLY_KIND]) { const { [ONLY_KIND]: mine, ...rest } = x.vers; return { ...mine, vers: { ...rest, [old]: kvSnap(x) }, kind, step: x.step === "type" ? "page" : x.step }; } // 안경 전문 장이 따로 있으면 그것을 보는 장으로
  return { kind, ...(x.kind === "set" && x.copyKey ? { copyKey: x.copyKey.replace(/"set"\]$/, '"optician"]') } : {}), ...(["pick", "shop", "share", "buyer", "more"].includes(x.step) ? { step: kind ? "page" : "info" } : {}) };
}
let DBKEY = null; // 지금 DB에 읽어 둔 저장 칸. 로그인 직후 읽기 전의 빈 값이 저장된 작업을 덮어쓰지 않게 save가 확인함
function loadDB() {
  DB = { items: [fresh()], at: 0, brand: {}, site: {}, sent: [], send: null };
  const key = saveKey(); // 로그인 전이면 null
  if (key) try {
    const old = key === SAVE && JSON.parse(localStorage.getItem(OLD));
    const db = JSON.parse(localStorage.getItem(key)) || (old && { items: [old], at: 0 });
    if (db?.items?.length) DB = { items: db.items.map((x) => ({ ...fresh(), ...x, step: x.step || "form", extra: (x.extra || []).map((e) => (typeof e === "string" ? { src: e, kind: "" } : e)), ...oldShop(x) })), at: db.items[db.at] ? db.at : 0, brand: db.brand || {}, site: db.site || {}, contact: db.contact || {}, shots: db.shots || [], cat: db.cat, sent: db.sent || [], send: db.send || null, match: db.match || {} };
  } catch { /* 저장된 내용이 깨짐 */ }
  S = DB.items[DB.at];
  DBKEY = key;
}
loadDB();

const save = () => { if (demo || shared || !saveKey() || DBKEY !== saveKey()) return; DB.items[DB.at] = S; try { localStorage.setItem(saveKey(), JSON.stringify(DB)); } catch { csState("fail", "이 브라우저 저장 공간이 가득 찼습니다."); } cloudSoon(); };
const say = (text) => S.log.push({ who: "agent", text });
const me = (text) => S.log.push({ who: "me", text });
const size = () => (S.a.size || "48-21-145").split("-").map(Number);
const thick = () => ["ac", "mix"].includes(S.a.material);
const product = () => ({ photo: S.photo, size: size(), thick: thick() });
const needed = (k) => k !== "lenses" || S.a.weight;
const isOpen = (k) => S.a[k] === undefined && needed(k);
const hasMinimum = () => S.a.photo !== undefined;

// 승인 두 곳. 승인한 내용을 기억해 두고, 내용이 바뀌면 다시 확인받습니다.
const infoKey = (p = S) => JSON.stringify([ORDER.map((k) => p.a[k] ?? 0), p.photo?.length || 0, p.extra.map((x) => [x.src.length, x.kind]), ...(p.own?.length ? [p.own] : [])]); // own: 직접 쓴 강점. 있을 때만 넣어 전에 승인한 제품이 그대로입니다
// 디자인은 내용이 아니라서 바꿔도 다시 승인받지 않습니다.
// 끝의 []는 착용 사진 칸이 있던 자리입니다. 이미 승인한 제품이 다시 승인 전으로 바뀌지 않도록 둡니다.
const pageKey = (p = S) => infoKey(p) + JSON.stringify([{ ...p.page, design: 0, bookDesign: 0 }, []]) + editKey(p) + designKey(p) + (p.copy ? JSON.stringify(p.copy) : "");
const confirmed = (p = S) => p.okInfo === infoKey(p);
const approved = (p = S) => confirmed(p) && p.okPage === pageKey(p);
// 홍보물은 유형을 고른 뒤에 엽니다. 보내기는 승인한 뒤에 (send_flow.js)
const canOpen = (step) => ["form", "info"].includes(step) || (hasMinimum() && confirmed() && true);
const newProduct = () => ({ ...fresh(), a: { ...DB.brand } });
const noKind = (p = S) => p.extra.filter((x) => !x.kind).length; // 종류를 고르지 않은 사진 수
const started = (p) => p.a.photo !== undefined || p.a.name !== undefined;

function setBrand(k, v) {
  DB.brand[k] = v;
  DB.items.forEach((p) => { p.a[k] = v; p.skip = p.skip.filter((x) => x !== k); });
  S.a[k] = v;
}

function show(k) {
  const v = S.a[k], q = Q[k];
  if (v === undefined) return null;
  if (q.show) return q.show(v);
  return Array.isArray(v) ? labels(q.chips, v) : label(q.chips, v);
}

/* 대화 */
function prompt() {
  if (S.step === "info") {
    if (S.follow.length) return { ...FOLLOW[S.follow[0]], place: "위에서 골라 주세요" };
    if (S.cur) return { ...Q[S.cur], skip: !["photo", "name"].includes(S.cur) };
    if (confirmed()) return { ask: "확인한 제품 정보입니다.", hint: "고칠 곳이 있으면 안경 주변의 글을 누르세요. 고치면 한 번 더 확인합니다.", chips: [["type", "상세페이지 보기", "go"], ["fix", "입력한 내용 고치기", "quiet"]], place: "위 버튼을 눌러 주세요" };
    const left = ORDER.filter(isOpen).length;
    return { ask: "AI가 이렇게 정리했습니다. 맞나요?", hint: (left ? `답하지 않은 ${left}개는 빼거나 'Ask us'로 씁니다. ` : "") + "틀린 곳이 있으면 안경 주변의 글을 누르거나, 입력한 내용으로 돌아가 고치세요.", chips: [["ok", "맞아요", "go"], ["fix", "틀린 곳 고치기", "quiet"]], place: "위 버튼을 눌러 주세요" };
  }
  const chips = EDITS.map((e) => [e, e]);
  chips.push(["approve", "승인하기", "go"]);
  if (S.undo.length) chips.push(["undo", "방금 수정 되돌리기", "quiet"]);
  return { ask: S.history.length ? "또 고칠 곳이 있나요?" : "직접 고치거나, 고칠 곳을 말로 알려 주세요.", chips, place: "예: 납기 45일로 변경" };
}

function renderChat() {
  const p = prompt();
  $("#log").innerHTML = S.log.map((m) => `<p class="${m.who}">${esc(m.text)}</p>`).join("") +
    (S.step === "page" && (AI.busy.copy || AI.busy.chat) ? busyHTML(AI.busy.copy ? "AI가 판매처에 맞춰 글을 쓰고 검수하고 있습니다." : "AI가 고치고 있습니다.") : "") + (S.step === "page" && AI.busy.design ? busyHTML("AI가 이 안경만의 상세페이지를 디자인하고 있습니다. 1~2분 걸립니다.") : "") + (S.step === "page" && AI.busy.shots ? busyHTML("안경을 쓴 모델 사진을 만들어 페이지에 넣고 있습니다. 1분쯤 걸립니다.") : "") + (S.step === "page" ? errHTML("copy") + errHTML("shots") : "") +
    `<p class="now">${esc(p.ask)}</p>${p.hint ? `<p class="hint">${esc(p.hint)}</p>` : ""}${error ? `<p class="error" role="alert">${esc(error)}</p>` : ""}`;
  $("#chips").innerHTML = p.chips.map(([v, t, kind]) => {
    const cls = ["go", "quiet"].includes(kind) ? kind : "";
    const toggles = S.step === "info" && p.multi;
    return `<button type="button" class="${cls}" data-v="${esc(v)}"${toggles ? ` aria-pressed="${picked.includes(v)}"` : ""}>${esc(t)}</button>`;
  }).join("") +
    (p.multi ? `<button type="button" class="go" data-v="done"${picked.length ? "" : " hidden"}>${picked.length}개 선택 완료</button>` : "") +
    (p.skip ? `<button type="button" class="quiet" data-v="skip">나중에 답할게요</button>` : "");
  $("#text").placeholder = p.place;
  $("#log").scrollTop = 1e6;
  syncChat();
}

function next() {
  S.cur = ORDER.find((k) => isOpen(k) && !S.skip.includes(k)) || null;
}

// 그 질문으로 가기. 사진은 "파일 올리기", 브랜드 것은 "브랜드 정보", 나머지는 "세부 정보"에 있습니다.
function open(k) {
  if (BRAND.includes(k)) { look("brand"); IN.brand = "detail"; render(); return inTo("b-" + k); }
  go("info");
  if (k !== "photo") inTo(k); else document.querySelector(".in-photo")?.scrollIntoView({ block: "center" });
}

function answer(k, v) {
  if (k === "name" && typeof v === "string") v = withBrand(v); // 보기를 눌러도 브랜드 이름을 붙입니다
  const before = S.a[k];
  if (BRAND.includes(k)) setBrand(k, v); else S.a[k] = v;
  S.skip = S.skip.filter((x) => x !== k);
  if (k === "weight" && before !== v) delete S.a.lenses;
  if (k === "pride") S.follow = v.filter((x) => FOLLOW[x]);
  say(Q[k].ask); me(show(k));
  freshKey = k; picked = []; error = "";
  next(); render();
  freshKey = "";
}

function followUp(v) {
  const k = S.follow.shift();
  say(FOLLOW[k].ask); me(label(FOLLOW[k].chips, v));
  S.a.pride = S.a.pride.filter((x) => x !== k);
  if (v === "swap" && !S.a.pride.includes("flex")) S.a.pride.push("flex");
  if (v === "keep") say("좋습니다. 성적서를 확인하기 전까지는 페이지에 쓰지 않겠습니다.");
  render();
}

function choose(v) {
  error = "";
  if (S.step === "info") {
    if (S.follow.length) return followUp(v);
    if (!S.cur) {
      if (v === "fix") return go("form");
      if (v === "ok") { S.okInfo = infoKey(); say("제품 정보를 확인했습니다."); }
      return go("shop");
    }
    if (v === "upload") return $("#file").click();
    if (v === "skip") { if (!S.skip.includes(S.cur)) S.skip.push(S.cur); say(Q[S.cur].ask); me("나중에 답할게요"); picked = []; next(); return render(); }
    if (S.cur === "photo") { S.photo = null; S.extra = []; }
    if (Q[S.cur].multi) {
      if (v === "done") return answer(S.cur, picked);
      picked = picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v];
      render();
      return document.querySelector(`[data-qv="${v}"]`)?.focus();
    }
    return answer(S.cur, v);
  }
  if (v === "approve") return approvePage();
  revise(v);
  if (S.copy) aiCopy(); // 숫자를 바꿨으면 글도 다시 씁니다
}

function submit(text) {
  error = "";
  if (S.step === "page" && S.planQ && AI.text && !demo && !AI.busy.chat) return aiPlanAnswer(text); // AI가 기획 질문을 했으면 이 입력이 그 답입니다
  if (S.step === "page") return AI.busy.chat ? undefined : AI.text ? aiRevise(text) : revise(text);
  if (S.follow.length || !S.cur) { error = "위 버튼 중에 골라 주세요."; return render(); }
  const q = Q[S.cur];
  const exact = !q.multi && !["photo", "name"].includes(S.cur) && q.chips.find((c) => c[1] === text);
  const v = exact ? exact[0] : q.parse(text);
  if (!v) { error = q.retry; return render(); }
  answer(S.cur, v);
}

function go(step) {
  if (step === "shop" || (step === "share" && approved())) { if (kvOks(S).length) return sfOne(); step = "page"; } // 판매처 고르기와 보내기는 send_flow.js
  if (!canOpen(step)) step = "info";

  if (step !== "page") DT.edit = false;
  // 유형을 고르지 않습니다: 상세페이지가 아직 없으면 안경 전문 한 장을 바로 만들어 엽니다
  if (["type", "page"].includes(step) && hasMinimum() && confirmed() && !kvMade(S).length) return kvMake(S, [ONLY_KIND]);
  if (step === "type") step = "page";
  view = null; S.step = step; error = ""; picked = [];
  if (step !== "form") IN.fromBrand = false; // 브랜드 저장 뒤 안내 띠는 제품 파일 올리기에만
  if (step === "info") next();
  render();
  $("#stage").scrollTop = $("#full").scrollTop = 0;
}

// 승인: 직접 올린 사진은 쓸 권리를 한 번 더 확인합니다 (shareHTML의 체크).
function approvePage() {
  if (approved()) return look("ready");
  if (S.photo) return go("share");
  S.okPage = pageKey(); me("승인하기"); say("상세페이지를 승인했습니다.");
  look("ready");
}

function look(name) { // 브랜드 정보는 값을 바꿀 때마다 다시 그리므로 보던 자리를 지킵니다
  floatMenu(false); // 페이지를 옮기면 떠 있는 메뉴를 닫습니다
  const top = name === view && name === "brand" ? $("#full").scrollTop : 0;
  IN.fromBrand = false;
  if (name === "brand" && view !== "brand" && !routing) IN.brand = ""; // 브랜드 정보는 들어올 때마다 1. 파일 올리기부터 (뒤로 가기는 주소대로, 특정 칸 고치기는 open()이 뒤에 세부 정보로 바꿈)
  view = name; error = ""; render(); $("#full").scrollTop = top;
}

function openItem(i, step) { DB.at = i; S = DB.items[i]; go(step || S.step); }

/* 주소: 화면마다 주소에 ?w= 를 남깁니다. 뒤로 가기·앞으로 가기·새로 고침이 그 화면으로 가고, 주소를 복사해 보내면 같은 화면이 열립니다.
   제품 단계는 "단계.제품번호" (예: ?w=info.2), 그 밖의 화면은 이름 (예: ?w=brand). 첫 화면은 ?w= 없이. */
const ROUTE_VIEWS = ["list", "asks", "mall", "mallbrand", "goods", "pages", "cata", "brand", "match", "send", "sent", "ready", "more", "wear", "groups", "biz", "about", "signup", "role", "link"];
const ROUTE_STEPS = ["form", "info", "type", "page", "share"];
let routeKey = null, routing = false, routeWant = new URLSearchParams(location.search).get("w") || "";
const routeNow = () => (view === "home" ? "" : view === "brand" && IN.brand === "detail" ? "brand-detail" : view || `${S.step}.${DB.at}`); // 브랜드 정보의 2단계(세부 정보)도 따로
function routeSync() {
  if (shared || demo) return;
  const w = routeNow();
  if (w === routeKey) return;
  const u = new URL(location.href);
  if (w) { u.searchParams.set("w", w); u.searchParams.delete("p"); } else u.searchParams.delete("w");
  if (routing || routeKey === null) history.replaceState(null, "", u); else history.pushState(null, "", u); // 처음 그릴 때와 뒤로 가기로 온 때는 새 기록을 만들지 않음
  routeKey = w;
}
function routeOpen(w) {
  routing = true;
  try {
    const [, step, i] = w.match(/^([a-z]+)\.(\d+)$/) || [];
    if (step && ROUTE_STEPS.includes(step) && DB.items[i]) return openItem(Number(i), step);
    if (w === "brand" || w === "brand-detail") { if (IN.db !== DB) Object.assign(IN, { db: DB, was: {} }); IN.brand = w === "brand" ? "file" : "detail"; return look("brand"); } // db를 맞춰 brandHTML이 단계를 처음으로 되돌리지 않게
    if (ROUTE_VIEWS.includes(w) || w.startsWith("retail")) return look(w);
    if (!document.querySelector(".home")) look("home"); // 첫 화면 (?p= 는 hvShow가 맞춤)
    hvShow(hvPage() ? 0 : hvBack);
  } finally { routing = false; }
}
// 처음 열 때 주소의 화면으로. 로그인 확인을 기다려야 하면 확인한 뒤에 (auth.js userReady)
function routeBoot() {
  if (!routeWant || (authOn && !USER)) return false;
  const w = routeWant; routeWant = "";
  routeOpen(w);
  return true;
}
addEventListener("popstate", () => { if (!shared && !location.hash) routeOpen(new URLSearchParams(location.search).get("w") || ""); });

// 예시 제품 4개. 첫 제품은 직접 해 보도록 확인 전으로 두고, 나머지는 승인한 상태로 넣습니다.
function exampleItems(ready) {
  return EXAMPLES.map((a, i) => {
    const p = { ...fresh(), ex: true, a: { ...structuredClone(a), ...DB.brand }, cur: null };
    if (i || ready) { p.kind = "optician"; p.day = Date.now(); p.okInfo = infoKey(p); p.okPage = pageKey(p); p.step = "page"; }
    return p;
  });
}
function fillExample() {
  let i = DB.items.findIndex((p) => p.ex && p.a.photo === "sample");
  if (i < 0) {
    DB.items = DB.items.filter((p) => started(p) && !p.ex);
    i = DB.items.length;
    DB.items.push(...exampleItems());
    S = DB.items[i];
    say("예시 제품으로 모두 채웠습니다. 지어낸 업체의 정보입니다.");
  }
  openItem(i, "info");
}

/* 말로 고치기 */
function revise(text) {
  if (text === "undo") {
    const u = S.undo.pop(), was = confirmed();
    Object.assign(S, { a: { ...u.a, ...DB.brand }, page: u.page, history: u.history, changed: [] }, "copy" in u ? { copy: u.copy, copyKey: u.copyKey, look: u.look } : {});
    if (was) S.okInfo = infoKey();
    me("방금 수정 되돌리기"); say("되돌렸습니다.");
    return render();
  }
  const was = confirmed(), before = { a: structuredClone(S.a), page: { ...S.page }, history: [...S.history], copy: S.copy, copyKey: S.copyKey, look: S.look };
  const n = (text.match(/\d+/g) || []).pop();
  const dims = size();
  let what = "", secs = [];
  const setSize = (i, name) => {
    dims[i] = Number(n);
    const v = Q.size.parse(dims.join("-"));
    if (v) { S.a.size = v; what = `${name}를 ${n}mm로 바꿈`; secs = ["specs"]; }
  };
  const setNumber = (k, name, unit, sec) => {
    const v = Q[k].parse(n);
    if (v) { S.a[k] = v; what = `${name}를 ${n}${unit}로 바꿈`; secs = sec; }
  };
  if (n && /다리/.test(text)) setSize(2, "다리 길이");
  else if (n && /렌즈\s?폭/.test(text)) setSize(0, "렌즈폭 길이");
  else if (n && /브릿지|브리지/.test(text)) setSize(1, "브릿지");
  else if (n && /무게|그램/.test(text)) setNumber("weight", "무게", "g", ["hero", "specs", "design"]);
  else if (n && /납기/.test(text)) setNumber("lead", "납기", "일", ["terms"]);
  else if (n && /주문/.test(text)) setNumber("moq", "최소 주문 수", "장", ["terms"]);
  else if (/짧|간단|줄여|줄이/.test(text)) { S.page.short = true; what = "첫 설명을 한 문장으로 줄임"; secs = ["hero"]; }
  else if (/미니멀|깔끔|단순|화려/.test(text)) { S.page.minimal = true; what = "여백을 넓히고 어두운 배경을 뺌"; secs = ["design", "craft"]; }
  else if (/글자|글씨/.test(text) && /크/.test(text)) { S.page.big = true; what = "글자를 키움"; secs = ["hero"]; }
  me(text);
  if (!what) {
    say("아직 이 요청은 처리하지 못합니다. 시안에서는 더 짧게, 미니멀하게, 글자 크게, 그리고 크기·무게·납기·최소 주문 숫자 바꾸기만 됩니다.");
    return render();
  }
  if (JSON.stringify([before.a, before.page]) === JSON.stringify([S.a, S.page])) { say("이미 그렇게 되어 있습니다."); return render(); }
  if (was) S.okInfo = infoKey(); // 대표님이 직접 요청한 수정이라 정보 확인은 이어집니다.
  S.undo = [...S.undo, before].slice(-10);
  S.history = [...S.history, { what, text }];
  S.changed = secs;
  say(what + ".");
  render();
  $("#stage .changed")?.scrollIntoView({ block: "center" });
}

/* 1. 도면 */
const SPOTS = { colors: "left:0;top:4%", size: "left:39%;top:0", material: "right:0;top:4%;width:25%", weight: "right:0;top:34%;width:21%", pride: "left:37%;top:88%", origin: "right:0;top:65%;width:21%" };

function caption(k, style = "") {
  const v = show(k);
  return `<button type="button" class="cap ${v ? "" : "empty"} ${S.cur === k ? "on" : ""}" data-open="${k}" style="${style}"><small>${Q[k].cap}</small><b>${v ? esc(v) : S.cur === k ? "지금 답하는 중" : "눌러서 답하기"}</b></button>`;
}

function renderInfo() {
  const pic = S.photo || sampleOf(), [l, b, t] = size(), k = 3, color = (S.a.colors || ["black"])[0];
  const f = freshKey === "size" ? "fresh" : "";
  const x = 400 - (b / 2 + l) * k, y = 190 + l * 0.44 * k + 22, x2 = x + l * k, x3 = x2 + b * k, tx = 400 - (t * k) / 2;
  const dim = (a, z, yy, n) => `<path class="${f}" d="M${a} ${yy - 6}v12M${a} ${yy}H${z}M${z} ${yy - 6}v12" stroke="#7a5f2c" stroke-width="1.5" fill="none"/><text x="${(a + z) / 2}" y="${yy + 22}" text-anchor="middle" fill="#7a5f2c" font-size="20" font-weight="500">${n}</text>`;
  const open = ORDER.filter((q) => isOpen(q)).length;
  $("#stage").innerHTML = `<div class="sheet">
    <h1><button type="button" data-open="name">${S.a.name ? esc(S.a.name) : "제품 이름"}</button></h1>
    <p class="count">${open ? `답할 것이 ${open}개 남았습니다` : "모두 답했습니다"}</p>
    <div class="draw">
      <svg viewBox="0 0 800 500" aria-hidden="true">
        ${pic ? "" : `<g class="leader" stroke="#8b8b88" fill="none"><path d="M110 68L${x + 36} 148"/><path d="M400 52V158"/><path d="M690 84L${800 - x - 30} 148"/><path d="M630 193H${800 - x + 20}"/></g>
        <g transform="translate(400 190) scale(${k})">${frameFront([l, b], color, thick())}</g>`}
        <g class="leader" stroke="#8b8b88" fill="none"><path d="M100 420L${tx} 378"/><path d="M400 440V380"/><path d="M630 350L${tx + t * k * 0.79} 368"/></g>
        <g transform="translate(${tx} 370) scale(${k})">${frameSide(t, color, thick())}</g>
        ${S.a.size ? (pic ? "" : dim(x, x2, y, l) + dim(x2, x3, y, b)) + dim(tx, tx + t * k * 0.97, 336, t) : ""}
      </svg>
      ${pic ? `<img class="photo${S.photo ? "" : " real"}" src="${pic}" alt="제품 사진">` : ""}
      ${Object.entries(SPOTS).map(([q, s]) => caption(q, s)).join("")}
    </div>
    <div class="rest">${["year", "story", "price", "moq", "lead", "sample", "email"].map((q) => caption(q)).join("")}</div>
    ${S.photo ? `<div class="extra"><p>추가 사진 ${S.extra.length}/${MAX_EXTRA}</p>${S.extra.map((x, i) => `<button type="button" data-drop="${i}" aria-label="${i + 1}번째 사진 빼기"><img src="${x.src}" alt="">빼기</button>`).join("")}${S.extra.length < MAX_EXTRA ? `<button type="button" class="sub" data-more>사진 더 올리기</button>` : ""}</div>` : ""}
  </div>`;
}

/* 상세페이지 */
// 한국인 판매처 담당자가 읽는 페이지라 한국어만 보여 줍니다. 한국어가 비면 원문(en)을 씁니다
const line = (en, ko, tag = "p") => `<${tag}>${esc(ko || en)}</${tag}>`;
const row = (en, ko, v, vko) => `<dt>${ko || en}</dt><dd>${esc(vko || v)}</dd>`;

function checks() {
  const a = S.a, out = ORDER.filter((k) => isOpen(k)).map((k) => [k, `${Q[k].cap}: 아직 답하지 않았습니다`]);
  if (a.origin === "unsure") out.push(["origin", "원산지: 한국산 기준을 확인하면 한국산을 넣습니다"]);
  if (a.origin === "no") out.push(["origin", "원산지: 업체와 표기를 정할 때까지 문구를 뺐습니다"]);
  if (noKind()) out.push(["photo", `사진: 종류를 고르지 않은 사진이 ${noKind()}장 있습니다`]);
  ["moq", "lead", "sample"].forEach((k) => a[k] === "ask" && out.push([k, `${Q[k].cap}: 판매처에는 "문의 주세요"로 보입니다`]));
  out.push(...editChecks());
  return out;
}

// 상세페이지와 카탈로그가 함께 쓰는 문구
function pageText() {
  const a = S.a, P = S.page, [l, b, t] = size();
  const mat = MATERIALS.find((m) => m[0] === a.material);
  const kind = !mat ? ["Eyewear", "안경"] : mat[0] === "ac" ? ["Acetate", "아세테이트"] : mat[0] === "mix" ? ["Acetate and titanium", "아세테이트와 티타늄"] : ["Titanium", "티타늄"];
  const w = a.weight && a.lenses ? [`${a.weight} g ${a.lenses === "no" ? "without" : "with"} lenses`, `${a.lenses === "no" ? "렌즈 빼고" : "렌즈 포함"} ${a.weight}g`] : null;
  const short = [`${kind[0]} frame${a.weight ? `, ${a.weight} g` : ""}`, `${kind[1]} 테${a.weight ? `, ${a.weight}g` : ""}`];
  const lead = w ? [`${kind[0]} frame, ${w[0]}`, `${kind[1]} 테, ${w[1]}`] : [`${kind[0]} frame`, `${kind[1]} 테`];
  const colors = (a.colors || []).map((c, i) => [`C${i + 1} ${COLORS.find((x) => x[0] === c)[2]}`, label(COLORS, c)]);
  const sub = [a.size && `Size ${a.size}.`, colors.length && `${colors.length} color${colors.length > 1 ? "s" : ""}.`, a.origin === "ok" && "Made in Korea."].filter(Boolean).join(" ");
  const subKo = [a.size && `크기 ${a.size}.`, colors.length && `색상 ${colors.length}가지.`, a.origin === "ok" && "한국산."].filter(Boolean).join(" ");
  const ask = ["Ask us", "문의 주세요"];
  // 종류, 테 모양, 림 형태는 한 줄로 (카탈로그 한 쪽을 넘지 않게). 답한 것만 씁니다.
  const frame = [[TYPES, a.type], [SHAPES, a.shape], [RIMS, a.rim]].map(([list, v]) => list.find((x) => x[0] === v)).filter((x) => x && x[2]);
  const specs = `${frame.length ? row("Frame", "테", frame.map((x) => x[2]).join(", "), frame.map((x) => x[1]).join(", ")) : ""}
      ${a.size ? row("Size", "크기", `${a.size} mm`) + row("Lens width", "렌즈폭", `${l} mm`) + row("Bridge", "브릿지", `${b} mm`) + row("Temple length", "다리 길이", `${t} mm`) : row("Size", "크기", ...ask)}
      ${row("Material", "소재", ...(mat ? [mat[2], mat[1]] : ask))}
      ${row("Weight", "무게", ...(w || ask))}
      ${row("Colors", "색상", ...(colors.length ? [colors.map((c) => c[0]).join(", "), colors.map((c) => c[1]).join(", ")] : ask))}`;
  const terms = `${row("Minimum order", "최소 주문", ...(a.moq && a.moq !== "ask" ? [`${a.moq} pcs`, `${a.moq}장`] : ask))}
      ${row("Lead time", "납기", ...(a.lead && a.lead !== "ask" ? [`${a.lead} days after order confirmation`, `주문 확정 뒤 ${a.lead}일`] : ask))}
      ${row("Samples", "샘플", ...({ paid: ["Available, paid", "유료"], free: ["Available, free of charge", "무료"] }[a.sample] || ask))}
      ${row("Wholesale price", "도매가", "Available on request", "문의한 바이어에게만 안내")}`;
  const tale = STORIES.find((x) => x[0] === a.story), ai = copyNow(), two = (x) => [x.en, x.ko];
  const maker = [a.year && [`Making eyewear since ${a.year}.`, `${a.year}년부터 안경을 만들고 있습니다.`], tale && [tale[2], tale[1]]].filter(Boolean);
  const made = ai?.sub ? two(ai.sub) : [sub, subKo];
  return { mat, w, colors, maker: ai?.brand?.length ? ai.brand.map(two) : maker, lead: ai?.lead ? two(ai.lead) : lead, short, sub: made[0], subKo: made[1], points: ai?.points?.length ? ai.points.map(two) : null, specs, terms };
}

let lastPageKey = "";
function render() {
  const stop = gate(view || S.step);
  if (stop) { if (stop === "signup") sMode = "login"; view = stop; }
  const screen = view || (S.step === "page" && !DT.edit && !shared ? "detail" : S.step), rt = screen.startsWith("retail"), full = rt || FULL.includes(screen);
  if (ED.cat && screen !== "cata") Object.assign(ED, { cat: false, of: null }); // 카탈로그를 고치다 다른 화면으로 가면 편집을 끝냄
  document.body.dataset.screen = screen; syncSide();
  // 화면(페이지)이 바뀌면 떠 있는 메뉴를 닫습니다. 버튼으로 옮긴 경우도 포함합니다
  const pageKey = `${screen}|${WS.open || ""}|${DB.at}`;
  if (pageKey !== lastPageKey) { lastPageKey = pageKey; floatMenu(false); }
  ["list", "brand"].includes(screen) ? $("#mine").setAttribute("aria-current", "page") : $("#mine").removeAttribute("aria-current"); // 내 작업실 안에 있으면 위쪽 단추에 표시
  if (screen !== "home") homeLeave();
  const inside = !shared && screen !== "home" && !["about", "signup", "role", "link"].includes(screen); // 왼쪽 메뉴가 있는 작업실 화면 (안경원 화면 포함)
  $("#app").hidden = full; $("#full").hidden = !full; $(".top").hidden = shared; $(".side").hidden = !(inside || (screen === "home" && innerWidth > 820 && !shared)); // 첫 화면에도 카테고리를 둡니다 (가로 화면)
  $("#app").dataset.step = S.step;
  liveSync(); // 편집 화면이 폭을 재기 전에 자리를 정합니다
  $("#join").textContent = "로그인"; $("#join").hidden = inAccount(); $(".side .logout").hidden = true; /* 로그아웃은 업체 정보 안에 있음 (안경원 화면은 위쪽 줄) */ $("#signup-go").hidden = inAccount(); $("#account").hidden = !inAccount(); $("#mine").hidden = !inAccount() && !demo; /* 예시 모드에서도 내 작업실로 갈 수 있게 */
  if (rt || (screen === "biz" && role() === "shop")) renderRetailSide(screen); else if (inside || !$(".side").hidden) renderSide(screen); // 첫 화면도 카테고리를 채웁니다
  requestAnimationFrame(paintSide); // 카테고리 배경은 지금 보이는 화면의 배경색을 따릅니다
  if (!inside || rt || screen === "biz") $(".steps").hidden = true;
  syncSteps();
  if (full) {
    $("#full").innerHTML = rt ? retailHTML(screen) : { about: aboutHTML, signup: signupHTML, role: roleHTML, biz: bizPageHTML, link: linkPageHTML, home: homeHTML, list: listHTML, asks: asksPageHTML, mall: mallHTML, mallbrand: mallbrandHTML, goods: goodsHTML, pages: pagesHTML, cata: cataHTML, brand: brandHTML, form: formHTML, info: infoHTML, type: typeHTML, match: matchHTML, detail: detailHTML, send: sendHTML, sent: sentHTML, ready: readyHTML, more: moreHTML, share: shareHTML, buyer: buyerHTML, bookweb: bookwebHTML, wear: wearScreen, groups: groupsHTML }[screen]();
    if (screen === "mall") mlPaint();
    if (screen === "mallbrand") mbPaint();
    if (innerWidth <= 820) $("#full .wt [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" }); // 휴대폰: 지금 카테고리 탭이 보이게
    if (screen === "home") homeMotion();
    inAfter();
    if (screen === "info") sumSoon(); // 세부 정보에 들어오거나 값이 바뀌면 강점 요약을 자동으로
  } else { ({ info: renderInfo, page: renderPage })[screen](); renderChat(); }
  fitFree();
  save();
  flowSync(screen); // 제품 등록 → AI 매칭 → 홍보물 → 대시보드 순서 줄
  routeSync(); // 주소에 지금 화면을 남김 (뒤로 가기)
  if (["list", "asks", "match", "send", "sent"].includes(screen)) loadMarket();
}
// 뒤늦게 불러온 것이 있어 다시 그릴 때. 가입·업체 정보 화면은 적던 내용이 지워지므로 그대로 둠
function rerender() { if (!["signup", "role", "biz", "link"].includes(view)) render(); }

/* 누르고 입력하기 */
$("#chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) choose(b.dataset.v); });
$("#form").addEventListener("submit", (e) => {
  e.preventDefault();
  const t = $("#text").value.trim();
  if (!t) return;
  submit(t);
  if (!error) $("#text").value = "";
});
$(".steps").addEventListener("change", (e) => {
  const back = !goal && ["page", "share"].includes(S.step);
  goal = "";
  openItem(Number(e.target.value), "form");
  if (back) goMake(S.tab);
});
$(".steps").addEventListener("click", (e) => { const b = e.target.closest("button[data-step]"); if (b) go(b.dataset.step); });
// 로고 앞 메뉴 단추 (PC). 작업실 화면에서는 왼쪽 메뉴가 본문 위에 떠서 열립니다. ☰를 눌렀을 때만 열고,
// 페이지를 옮기거나 창을 줄이거나 본문을 누르거나 Esc를 누르면 닫습니다 (전에는 다시 그릴 때마다 저장된 "열림"으로 다시 열려 본문을 가렸음).
// 홍보물을 고치는 화면에서는 왼쪽 자리를 편집 도구가 쓰므로, 메뉴가 화면 위에 카드로 떠서 열립니다.
const onPage = () => document.body.dataset.screen === "page";
let sideWant = true; // 왼쪽 메뉴는 늘 펼쳐 둡니다. ☰로 접고 펼칩니다. 저장하지 않습니다
function closeSide() { sideWant = false; foldSide(true); }
function foldSide(off) {
  const b = $(".side-tog"), was = document.body.classList.contains("side-off");
  document.body.classList.toggle("side-off", off);
  if (!onPage()) { b.setAttribute("aria-controls", "side-nav"); b.setAttribute("aria-expanded", String(!off)); b.setAttribute("aria-label", off ? "메뉴 펴기" : "메뉴 접기"); b.title = off ? "메뉴 펴기" : "메뉴 접기"; }
  if (was !== off) setTimeout(() => dispatchEvent(new Event("resize")), 240); // 폭이 바뀐 뒤 미리보기 크기를 다시 맞춤
}
// 카테고리 배경: 카테고리 바로 오른쪽에 보이는 화면의 배경색을 읽어 같은 색으로 칠합니다. 어두우면 글자를 흰색으로 바꿉니다
function paintSide() {
  const side = $(".side");
  if (!side || side.hidden || onPage()) { if (side) side.style.background = ""; return; }
  if (document.body.dataset.screen === "home") { side.style.background = "#040404"; side.classList.add("side-dark"); return; } // 메인 화면은 첫 메인 화면의 검정으로 고정 (스크롤해도 바뀌지 않음)
  const r = side.getBoundingClientRect(), top = $(".top"), under = top && !top.hidden ? top.getBoundingClientRect().bottom : 0; // 위쪽 띠 아래의 화면 색을 읽습니다
  const y = Math.min(under + 40, innerHeight - 1);
  let el = document.elementFromPoint(r.right + 12, y), bg = "rgb(255, 255, 255)";
  for (; el; el = el.parentElement) { const c = getComputedStyle(el).backgroundColor; if (c !== "rgba(0, 0, 0, 0)" && c !== "transparent") { bg = c; break; } }
  const [R, G, B] = (bg.match(/\d+(\.\d+)?/g) || [255, 255, 255]).map(Number);
  side.style.background = bg;
  side.classList.toggle("side-dark", 0.299 * R + 0.587 * G + 0.114 * B < 128);
}
addEventListener("scroll", () => requestAnimationFrame(paintSide), { capture: true, passive: true }); // 아래로 내리면 그 자리의 배경색으로 다시 맞춤
function syncSide() {
  foldSide(onPage() || !sideWant);
  floatMenu(onPage() && !$("#float-menu").hidden);
}
function floatMenu(on) {
  const box = $("#float-menu"), b = $(".side-tog");
  box.hidden = !on;
  if (!onPage()) return;
  b.setAttribute("aria-controls", "float-menu"); b.setAttribute("aria-expanded", String(on)); b.setAttribute("aria-label", on ? "메뉴 닫기" : "메뉴 열기"); b.title = on ? "메뉴 닫기" : "메뉴 열기";
  if (!on) return;
  const n = STEPS.findIndex(([k]) => k === "page");
  box.innerHTML = `<div class="fm-head"><div class="fm-pic">${productImage()}</div><p><b>${esc(S.a.name || "새 제품")}</b><span>${STEPS.length}단계 중 ${n + 1}. ${STEPS[n][1]}</span></p></div>
    <div>${menuHTML("page", ["list"])}</div>`;
}
$(".side-tog").addEventListener("click", () => {
  if (onPage()) return floatMenu($("#float-menu").hidden);
  sideWant = document.body.classList.contains("side-off");
  foldSide(!sideWant);
});
document.addEventListener("pointerdown", (e) => { if (!$("#float-menu").hidden && !e.target.closest("#float-menu, .side-tog")) floatMenu(false); });
// 창을 줄이면 왼쪽 메뉴를 접고, 홍보물 고치기 화면에서 떠 있는 메뉴는 본문을 누르거나 Esc로 닫습니다. 나머지 화면에서는 ☰를 눌러야만 접힙니다.
const sideOpen = () => innerWidth > 820 && !$(".side").hidden && !document.body.classList.contains("side-off");
let sideW = innerWidth;
new ResizeObserver(() => { if (innerWidth < sideW) { if (sideOpen()) closeSide(); floatMenu(false); } sideW = innerWidth; }).observe(document.documentElement);
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("#float-menu").hidden) { floatMenu(false); $(".side-tog").focus(); }
});
// 위쪽 순서 줄 올리기·내리기 (PC). 올리면 맨 위 검은 띠에 제품 이름, 지금 단계, 진행 막대만 남습니다. 먼저 할 단계를 안내하는 중에는 늘 내려와 있습니다.
function syncSteps() {
  let off = false;
  try { off = localStorage.getItem("eyeon-steps") === "off"; } catch {}
  off = off && !goal;
  const b = $(".st-tog"), now = $(".steps [aria-current]"), n = now ? [...document.querySelectorAll(".steps li")].indexOf(now.parentNode) + 1 : 0;
  const name = $(".steps select")?.selectedOptions[0]?.text || "";
  document.body.classList.toggle("steps-off", off);
  b.firstElementChild.innerHTML = now ? `<span class="st-now">${name ? `<small>${esc(name)}</small>` : ""}<b>${esc(now.textContent)}</b></span><span class="st-bar">${STEPS.map((_, i) => `<i class="${i + 1 === n ? "on" : i + 1 < n ? "past" : ""}"></i>`).join("")}</span>` : "";
  b.setAttribute("aria-expanded", String(!off)); b.setAttribute("aria-label", off ? `순서 줄 내리기. ${name ? `${name}, ` : ""}${STEPS.length}단계 중 ${n}단계 ${now?.textContent || ""}` : "순서 줄 올리기"); b.title = off ? "순서 줄 내리기" : "순서 줄 올리기";
}
$(".st-tog").addEventListener("click", () => {
  try { localStorage.setItem("eyeon-steps", document.body.classList.contains("steps-off") ? "on" : "off"); } catch {}
  syncSteps();
});
// 홍보물을 고치는 화면의 대화창: 오른쪽 아래 "채팅창"을 누르면 열립니다 (PC). 휴대폰은 전처럼 아래에 늘 있습니다.
let chatSeen = 0; // 대화창에서 본 말의 수. 닫은 사이에 온 답이 있으면 단추에 점을 보여 줍니다
function openChat(on) {
  document.body.classList.toggle("ct-on", on);
  $(".ct-open").setAttribute("aria-expanded", String(on));
  syncChat();
  if (on) $("#log").scrollTop = 1e6;
  $(on ? "#text" : ".ct-open").focus();
}
function syncChat() {
  const on = document.body.classList.contains("ct-on"), busy = AI.busy.chat || AI.busy.copy || AI.busy.design || AI.busy.shots;
  if (on || chatSeen > S.log.length || syncChat.of !== S) chatSeen = S.log.length;
  syncChat.of = S;
  $(".ct-open span").textContent = busy ? "AI가 작업하는 중" : "채팅창";
  $(".ct-open").classList.toggle("new", S.log.length > chatSeen);
}
$(".ct-open").addEventListener("click", () => openChat(true));
$(".ct-x").addEventListener("click", () => openChat(false));
$("#chat").addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("ct-on")) { e.stopPropagation(); openChat(false); } });
for (const box of [$(".side"), $("#float-menu")]) box.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (box.id === "float-menu") floatMenu(false);
  if (b.dataset.look) look(b.dataset.look);
  if (b.dataset.do) act(b.dataset.do, b);
  if (b.dataset.step) { goal = ""; go(b.dataset.step); }
  if (b.dataset.make) goMake(b.dataset.make);
});
startEditor(); // 홍보물 직접 편집 (editor.js)
$("#stage").addEventListener("click", (e) => {
  const o = e.target.closest("[data-open]");
  if (o) open(o.dataset.open);
  if (e.target.closest("[data-more]")) { adding = true; $("#file").click(); }
  const x = e.target.closest("[data-drop]");
  if (x) { S.extra = S.extra.filter((_, i) => i !== Number(x.dataset.drop)); render(); }
});
$("#stage").addEventListener("change", (e) => {
  if (e.target.id !== "korean") return;
  S.korean = e.target.checked;
  $(".page")?.classList.toggle("korean", S.korean);
  $(".stage-book")?.classList.toggle("korean", S.korean);
  save();
});
let adding = false; // 측면·상세 사진을 더 올리는 중
$("#file").addEventListener("change", async (e) => {
  const files = [...e.target.files], more = adding;
  e.target.value = ""; adding = false; error = "";
  if (!files.length) return;
  try {
    const front = more ? null : await preparePhoto(files.shift());
    const rest = await Promise.all(files.map(shrinkPhoto));
    if (front) { S.photo = front; S.extra = []; }
    S.extra = [...S.extra, ...rest.map((src) => ({ src, kind: "" }))].slice(0, MAX_EXTRA);
  } catch { error = "이 사진은 쓰지 못했습니다. 흰 종이 위에서 찍은 JPG나 PNG 사진을 올려 주세요."; return render(); }
  if (more) render(); else if (!view && ["form", "info"].includes(S.step)) { S.a.photo = "upload"; render(); } else answer("photo", "upload");
  if (!more) aiLook(); // 정면 사진을 올리자마자 AI가 테 모양·림·색·소재를 읽어 빈 칸에 채웁니다 (ai.js)
});
$("#file").addEventListener("cancel", () => { adding = false; });
$("#full").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.do) act(b.dataset.do, b);
  if (b.dataset.more) { adding = true; $("#file").click(); }
  if (b.dataset.drop) { S.extra = S.extra.filter((_, i) => i !== Number(b.dataset.drop)); render(); }
  if (b.dataset.xkind) { const [i, v] = b.dataset.xkind.split(":"); S.extra[i].kind = v; render(); document.querySelector(`[data-xkind="${i}:${v}"]`)?.focus(); }
  if (b.dataset.open) { const i = Number(b.dataset.of ?? -1); if (DB.items[i]) { DB.at = i; S = DB.items[i]; } open(b.dataset.open); }
  if (b.dataset.look) look(b.dataset.look);
  if (b.dataset.bset) { const k = b.dataset.bset, v = b.dataset.v; setBrandField(k, bGet(k) === v ? "" : v); document.querySelector(`[data-bset="${k}"][data-v="${v}"]`)?.focus(); }
  if (b.dataset.btog) { const k = b.dataset.btog, v = b.dataset.v, cur = Array.isArray(DB.brand[k]) ? DB.brand[k] : []; setBrandField(k, cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]); document.querySelector(`[data-btog="${k}"][data-v="${v}"]`)?.focus(); }
  if (b.dataset.smode) { sMode = b.dataset.smode; sError = ""; look("signup"); }
  if (b.dataset.link) linkSocial(b);
  if (b.dataset.sns) authOn ? socialAuth(b.dataset.sns) : afterLogin(); // 설정이 비어 있으면 시안 동작
  if (b.dataset.qv) choose(b.dataset.qv);
  if (b.dataset.fset) { const k = b.dataset.fset, v = b.dataset.v; setField(k, S.a[k] === v ? "" : v); document.querySelector(`[data-fset="${k}"][data-v="${v}"]`)?.focus(); }
  if (b.dataset.ftog) { const k = b.dataset.ftog, v = b.dataset.v, cur = S.a[k] || []; setField(k, cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]); document.querySelector(`[data-ftog="${k}"][data-v="${v}"]`)?.focus(); }
  if (b.dataset.item) openItem(Number(b.dataset.item), b.dataset.to);
  if (b.dataset.remove && confirm(`이 제품을 지울까요? 되돌릴 수 없습니다.${DB.items[Number(b.dataset.remove)].mall ? " EYEON 라인업에서도 내려갑니다." : ""}`)) {
    mlRemove(DB.items[Number(b.dataset.remove)]);
  }
});
$("#full").addEventListener("change", (e) => {
  if (e.target.name === "rights") $("#approve").disabled = !e.target.checked;
  if (e.target.name === "emailDomain") { // "직접 입력"을 고르면 주소 칸을 보여 줌
    const own = e.target.form.elements.emailOwn;
    own.hidden = e.target.value !== "own";
    if (!own.hidden) own.focus();
  }
  if (e.target.closest(".agree")) { // 가입 약관: 전체 동의와 낱개 동의를 서로 맞춤
    const box = e.target.closest(".agree"), each = [...box.querySelectorAll("input:not([data-all])")];
    if (e.target.dataset.all !== undefined) each.forEach((c) => { c.checked = e.target.checked; });
    box.querySelector("[data-all]").checked = each.every((c) => c.checked);
  }
  if (e.target.id !== "korean") return;
  S.korean = e.target.checked;
  $(".wide").classList.toggle("korean", S.korean);
  save();
});
$("#full").addEventListener("change", (e) => { const f = e.target; if (f.form?.id === "bcards" && f.name) setBrandField(f.name, f.value); if (f.form?.id === "pform" && f.name) setField(f.name, f.value); });
$("#full").addEventListener("keydown", (e) => { if (e.target.name === "mailCode" && e.key === "Enter") { e.preventDefault(); return mailCheck("mail-check", document.querySelector('#sform [data-do="mail-check"]')); } if (["bcards", "pform"].includes(e.target.form?.id) && e.target.tagName === "INPUT" && e.key === "Enter") { e.preventDefault(); if (!e.isComposing && e.keyCode !== 229) e.target.blur(); } });
$("#full").addEventListener("toggle", (e) => { if (e.target.id === "bmore") bMore = e.target.open; }, true);
$("#full").addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "sform") submitSignup(e.target);
  if (e.target.id === "jform") submitJoin(e.target);
  if (e.target.id === "bizform") submitBiz(e.target);
  if (e.target.id === "pwform") submitPw(e.target);
  if (e.target.id === "withdrawform") submitWithdraw(e.target);
  if (e.target.id === "qform") { const t = $("#qtext").value.trim(); if (t) submit(t); }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".cta")) return;
  e.preventDefault(); // 주소의 # 뒤에 제품 정보가 있어 바꾸지 않습니다.
  const page = e.target.closest(".page");
  (page ? page.querySelector(".contact") : e.target.closest(".cv-page")).scrollIntoView({ block: page ? "start" : "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});
$(".menu")?.addEventListener("click", (e) => e.target.dataset.page ? look(e.target.dataset.page) : view !== "home" ? (look("home"), setTimeout(() => document.getElementById(e.target.dataset.to)?.scrollIntoView(), 50)) : document.getElementById(e.target.dataset.to)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
$("#home").addEventListener("click", () => { if (view === "home") hvGo(""); look("home"); });
$("#mine").addEventListener("click", () => look("list"));
$("#account").addEventListener("click", () => menuGo("biz")); // 계정 관리 = 업체 정보(로그인 방법 포함)
$("#join").addEventListener("click", () => { if (inAccount()) return logout(); sMode = "login"; sError = ""; look("signup"); });
$("#signup-go").addEventListener("click", () => { sMode = "signup"; sError = ""; look("signup"); });

/* 처음 열 때: 바이어 링크, 전체 화면 보기용 예시, 보통 */
const demoScreen = new URLSearchParams(location.search).get("screen"), shortId = new URLSearchParams(location.search).get("s");
function boot() {
if (location.hash.startsWith("#b=")) {
  shared = true; view = "buyer"; document.documentElement.lang = "en";
  const [link, made] = location.hash.slice(3).split(".");
  try { S = unpack(decode(link)); if (made) unpackFree(made).then((x) => { if (x) { S.look = { ...(cleanLook(S.look) || LOOK0), ...x }; render(); } }); document.title = S.a.name || "Eyewear"; render(); }
  catch { $(".top").hidden = $("#app").hidden = true; $("#full").hidden = false; $("#full").innerHTML = '<div class="wide"><h1>This link is incomplete</h1><p>Please ask the sender for the link again.</p></div>'; }
} else if (location.hash.startsWith("#c=")) { // 웹 카탈로그 (catalog.js catLink)
  shared = true; view = "bookweb";
  try { catFromLink(location.hash.slice(3)); document.title = DB.site.name || "카탈로그"; render(); }
  catch { $(".top").hidden = $("#app").hidden = true; $("#full").hidden = false; $("#full").innerHTML = '<div class="wide"><h1>링크가 온전하지 않습니다</h1><p>보낸 분께 링크를 다시 받아 주세요.</p></div>'; }
} else if (demoScreen) {
  demo = true; MK = demoMarket();
  DB = { items: exampleItems(true), at: 0, brand: { ...Object.fromEntries(BRAND.map((k) => [k, EXAMPLE[k]])), motto: "daily", target: ["young", "middle"], strengths: ["design", "material"] }, site: { name: "무영" }, contact: { person: "예시 담당자", phone: "053-000-0000" } };
  S = DB.items[0];
  S.okPage = pageKey();
  kvDemo(demoScreen); sfDemo(demoScreen);
  if (["home", "list", "asks", "mall", "mallbrand", "goods", "pages", "cata", "brand", "about", "signup", "role", "biz", "link", "wear", "match", "send", "sent", "ready", "groups"].includes(demoScreen)) look(demoScreen);
  else go(["form", "info", "type", "page", "more", "share", "buyer"].includes(demoScreen) ? demoScreen : "form");
} else if (!routeBoot()) render(); // 주소에 ?w= 가 있으면 그 화면부터
}
// 짧은 링크(?s=번호, share_link.js)로 열면 내용을 받아 온 뒤 엽니다. 못 받으면 안내만 보입니다
if (shortId && !location.hash) {
  shared = true; $(".top").hidden = $("#app").hidden = true; $("#full").hidden = false; $("#full").innerHTML = '<div class="wide"><p>여는 중입니다…</p></div>';
  shortOpen(shortId).then((ok) => { if (ok) { $(".top").hidden = $("#app").hidden = false; $("#full").hidden = true; return boot(); } $("#full").innerHTML = '<div class="wide"><h1>링크를 찾지 못했습니다</h1><p>보낸 분께 링크를 다시 받아 주세요. This link could not be found.</p></div>'; });
} else boot();
startMenu(); // 왼쪽 메뉴의 화면들 (menu.js)
startInputs(); // 정보 받기: 정보 확인이 스크롤을 따라 움직이게 (inputs.js)
startMallLink(); // EYEON 라인업 (mall_link.js)
startMallBrand(); // 안경원 브랜드관 소개 (mall_brand.js)
startMarket(); // 안경원과 주고받기 (market.js)
startLive(); // 만드는 과정 보기
startAuth(); // 로그인 상태 확인
startAI(); // AI 서버가 켜져 있는지 확인

// 옆에 따라다니는 칸(착용샷 제작 샘플, 브랜드 정보 확인)은 처음 놓인 자리에서 스크롤해도 그대로 머뭅니다.
// 처음 자리를 재서 sticky 위치로 씁니다. 좁은 화면에서는 아래에 붙으므로 건드리지 않습니다.
function pinPanels() {
  const full = document.getElementById("full");
  if (!full) return;
  document.querySelectorAll(".wear-out, #in-live").forEach((el) => {
    el.style.position = "static"; el.style.top = "";
    const natural = el.getBoundingClientRect().top - full.getBoundingClientRect().top + full.scrollTop;
    el.style.position = "";
    if (getComputedStyle(el).position !== "sticky") return;
    if (el.id === "in-live") return; // 브랜드 정보 확인은 CSS에서 화면 가운데에 둡니다
    // 브랜드 정보 확인은 처음 자리가 아래쪽이면 단추가 화면 밖으로 나가므로 위에 고정합니다
    el.style.top = `${el.id === "in-live" ? 16 : Math.max(0, Math.round(natural))}px`;
  });
}
let pinQueued = false;
const queuePin = () => { if (!pinQueued) { pinQueued = true; requestAnimationFrame(() => { pinQueued = false; pinPanels(); }); } };
addEventListener("resize", queuePin);
new MutationObserver(queuePin).observe(document.getElementById("full"), { childList: true, subtree: true });
