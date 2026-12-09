// 화면 시안. 질문 순서와 답은 정해져 있고, 나중에 submit()과 revise()를 에이전트 API로 바꿉니다.

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const SAVE = "eyewear-studio-v2", OLD = "eyewear-studio-v1";
const FULL = ["home", "list", "brand", "design", "site", "store", "more", "share", "buyer", "about", "signup"]; // 대화 없이 넓게 쓰는 화면

// 칩: [값, 한국어, 영어]
const COLORS = [["black", "검정", "Black"], ["silver", "은색", "Silver"], ["brown", "브라운", "Brown"], ["gold", "금색", "Gold"], ["navy", "네이비", "Navy"]];
const MATERIALS = [
  ["ti", "앞테 순티타늄, 다리 베타티타늄", "Front: pure titanium. Temples: beta titanium"],
  ["tiall", "전체 티타늄", "Front and temples: titanium"],
  ["ac", "전체 아세테이트", "Front and temples: acetate"],
  ["mix", "앞테 아세테이트, 다리 티타늄", "Front: acetate. Temples: titanium"],
];
const CRAFTS = [["polish", "마지막 연마", "Final polishing by hand"], ["weld", "용접", "Welding by hand"], ["assemble", "조립", "Assembly by hand"], ["align", "다리 각도 맞추기", "Temple alignment by hand"]];
const PRIDES = [["light", "가벼워요", ""], ["flex", "탄성이 좋아요", "Flexible temples"], ["skin", "피부에도 좋아요", ""], ["unbreak", "절대 안 부러져요", ""]];
const ORIGINS = [["ok", "Made in Korea, 기준도 확인했어요"], ["unsure", "Made in Korea인데 기준은 몰라요"], ["no", "안 찍혀 있거나 다른 나라예요"]];
const STORIES = [
  ["oem", "쓰고 싶은 안경이 없어서 직접 만들었어요", "We couldn't find the frames we wanted, so we made our own."],
  ["family", "부모님의 안경 일을 이어 우리 이름을 걸었어요", "We carry on our family's eyewear craft under our own name."],
  ["wear", "한국인 얼굴에 잘 맞는 안경을 만들고 싶었어요", "We set out to make frames that truly fit Korean faces."],
];
const BRAND = ["story", "year", "email"]; // 한 번 답하면 모든 제품에 들어가는 브랜드 정보
const DESIGNS = [["basic", "쇼룸", "큰 제품 사진이 화면을 채웁니다."], ["catalog", "도록", "사진과 사양을 나란히 놓아 찾기 쉽습니다."], ["color", "컬러", "짙은 바탕이 제품을 돋보이게 합니다."]];
const ASK = ["ask", "문의 오면 알려 줄래요"];

const num = (t, min, max) => { const n = Number((t.match(/\d+(\.\d+)?/) || [])[0]); return n >= min && n <= max ? n : null; };
const label = (list, v) => (list.find((x) => x[0] === v) || [, v])[1];
const labels = (list, vs) => vs.map((v) => label(list, v)).join(", ");

// parse: 직접 쓴 글을 값으로. 못 읽으면 null이고 retry를 보여 줍니다.
const Q = {
  photo: { cap: "제품 사진", ask: "먼저 안경 정면 사진을 올려 주세요.", hint: "흰 종이 위에서 휴대폰으로 찍은 사진이면 됩니다.", chips: [["upload", "사진 올리기"], ["sample", "예시 안경으로 해 보기"]], parse: () => null, retry: "사진 올리기나 예시 안경을 눌러 주세요.", place: "위 버튼을 눌러 주세요", show: (v) => (Object.hasOwn(SAMPLES, v) ? "예시 안경" : "올린 사진") },
  name: { cap: "이름", ask: "브랜드와 모델 이름이 무엇인가요?", hint: "바이어에게 보일 이름 그대로 적습니다.", chips: [["MUYEONG M-07", "MUYEONG M-07"]], parse: (t) => t.slice(0, 40), place: "예: MUYEONG M-07" },
  size: { cap: "크기", ask: "안경다리 안쪽에 찍힌 숫자 세 개를 알려 주세요.", hint: "렌즈폭, 브릿지, 다리 길이 순서입니다.", chips: [["48-21-145", "48-21-145"], ["50-20-145", "50-20-145"], ["52-18-140", "52-18-140"]], parse: (t) => { const n = (t.match(/\d+/g) || []).map(Number); return n.length === 3 && n[0] >= 35 && n[0] <= 65 && n[1] >= 10 && n[1] <= 30 && n[2] >= 110 && n[2] <= 165 ? n.join("-") : null; }, retry: "숫자 세 개가 필요합니다. 예: 48 21 145", place: "예: 48 21 145" },
  material: { cap: "소재", ask: "어떤 소재로 만들었나요?", chips: MATERIALS, parse: (t) => t.slice(0, 60), place: "다른 소재면 직접 적어 주세요" },
  weight: { cap: "무게", ask: "무게는 몇 그램인가요?", chips: [["14", "14g"], ["18", "18g"], ["22", "22g"]], parse: (t) => { const n = num(t, 3, 80); return n && String(n); }, retry: "3에서 80 사이의 숫자로 적어 주세요. 예: 14", place: "예: 14", show: (v) => v + "g" + ({ no: ", 렌즈 빼고", yes: ", 렌즈 포함" }[S.a.lenses] || "") },
  lenses: { cap: "무게 기준", ask: "렌즈를 빼고 잰 무게인가요?", chips: [["no", "렌즈 빼고"], ["yes", "렌즈 포함"]], parse: (t) => (/빼|없|제외/.test(t) ? "no" : /포함|끼/.test(t) ? "yes" : null), retry: "렌즈 빼고, 렌즈 포함 중에 골라 주세요.", place: "예: 렌즈 빼고" },
  colors: { cap: "색상", ask: "어떤 색이 있나요?", hint: "여러 개를 고를 수 있습니다.", chips: COLORS, multi: true, parse: (t) => { const v = COLORS.filter((c) => t.includes(c[1])).map((c) => c[0]); return v.length ? v : null; }, retry: "시안에서는 검정, 은색, 브라운, 금색, 네이비만 됩니다.", place: "예: 검정, 은색" },
  craft: { cap: "손으로 하는 일", ask: "연마나 용접처럼, 이 안경을 만들 때 손으로 직접 하는 과정이 있나요?", hint: "대표님께는 당연한 일도 바이어에게는 좋은 이야깃거리입니다.", chips: CRAFTS, multi: true, parse: (t) => { const v = [["polish", /연마|광/], ["weld", /용접/], ["assemble", /조립/], ["align", /각도|휨|피팅/]].filter((c) => c[1].test(t)).map((c) => c[0]); return v.length ? v : null; }, retry: "시안에서는 연마, 용접, 조립, 각도 맞추기만 알아듣습니다.", place: "예: 마지막 연마는 제가 직접 합니다" },
  pride: { cap: "자랑할 점", ask: "이 안경의 자랑할 점은 무엇인가요?", hint: "편하게 고르세요. 바이어가 안 믿을 말은 같이 다듬겠습니다.", chips: PRIDES, multi: true, parse: (t) => { const v = [["light", /가벼|가볍/], ["flex", /탄성|유연/], ["skin", /피부|알레르기/], ["unbreak", /부러|튼튼/]].filter((c) => c[1].test(t)).map((c) => c[0]); return v.length ? v : null; }, retry: "시안에서는 가벼움, 탄성, 피부, 튼튼함만 알아듣습니다.", place: "예: 가볍고 탄성이 좋아요", show: (v) => (v.length ? labels(PRIDES, v) : "쓸 말 없음") },
  origin: { cap: "원산지", ask: "안경다리에 원산지가 어떻게 찍혀 있나요?", hint: "한국산 기준을 확인한 경우에만 Made in Korea라고 씁니다.", chips: ORIGINS, parse: () => null, retry: "잘못 쓰면 문제가 될 수 있어 위 세 가지 중에서 골라 주세요.", place: "위에서 골라 주세요", show: (v) => ({ ok: "Made in Korea", unsure: "기준 확인 필요", no: "문구 쓰지 않음" })[v] },
  year: { cap: "시작한 해", ask: "브랜드는 몇 년에 시작했나요?", chips: [["2005", "2005년"]], parse: (t) => { const n = num(t, 1940, 2026); return n && String(n); }, retry: "'20년 넘게' 대신 연도로 알려 주세요. 예: 2005", place: "예: 2005", show: (v) => v + "년" },
  story: { cap: "브랜드 이야기", ask: "왜 우리 브랜드를 시작하셨나요?", hint: "한 번 답하면 모든 제품에 들어갑니다.", chips: STORIES, parse: (t) => t.slice(0, 200), place: "다른 이유면 편하게 적어 주세요" },
  country: { cap: "먼저 보낼 나라", ask: "어느 나라 바이어에게 먼저 보낼까요?", hint: "첫 버전은 영어로 만듭니다.", chips: [["미국", "미국"], ["독일", "독일"], ["일본", "일본"]], parse: (t) => t.slice(0, 20), place: "다른 나라면 적어 주세요" },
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
const EXAMPLE = { photo: "sample", name: "MUYEONG M-07", size: "48-21-145", material: "ti", weight: "14", lenses: "no", colors: ["black", "silver", "brown"], craft: ["polish"], pride: ["light", "flex"], origin: "ok", year: "2005", story: "oem", country: "미국", moq: "30", lead: "60", sample: "paid", email: "hello@example.com" };
const EXAMPLES = [
  EXAMPLE,
  { ...EXAMPLE, photo: "s2", name: "MUYEONG B-12", size: "50-20-145", material: "mix", weight: "22", colors: ["brown", "black"], craft: ["polish", "assemble"], pride: ["flex"] },
  { ...EXAMPLE, photo: "s3", name: "MUYEONG H-05", size: "52-18-140", material: "tiall", weight: "15", colors: ["gold", "silver"], craft: ["weld"] },
  { ...EXAMPLE, photo: "s4", name: "MUYEONG C-21", size: "53-17-140", material: "tiall", weight: "16", colors: ["black"], craft: ["align"] },
];
const EDITS = ["손으로 마무리하는 걸 앞으로", "더 미니멀하게", "글자를 더 크게", "다리 길이 148로 변경"];

const fresh = () => ({ step: "info", a: {}, skip: [], cur: "photo", follow: [], log: [], photo: null, extra: [], okInfo: "", okPage: "", cut: { model: "a", color: "black", y: 0, scale: 100 }, cuts: [], page: { craftFirst: false, minimal: false, big: false, design: "basic" }, changed: [], history: [], undo: [], korean: true });
let S = fresh();
let picked = [];
let error = "";
let freshKey = "";
let DB = { items: [S], at: 0, brand: {}, site: {} }; // site: 홈페이지 이름과 디자인
let view = "home"; // 제품과 상관없는 화면(home, list). null이면 S.step을 보여 줍니다.
let shared = false; // 바이어가 링크로 연 화면
let demo = false; // 전체 화면 보기에서 쓰는 예시. 저장하지 않습니다.
try {
  const old = JSON.parse(localStorage.getItem(OLD));
  const db = JSON.parse(localStorage.getItem(SAVE)) || (old && { items: [old], at: 0 });
  if (db?.items?.length) DB = { items: db.items.map((x) => ({ ...fresh(), ...x })), at: db.items[db.at] ? db.at : 0, brand: db.brand || {}, site: db.site || {} };
  S = DB.items[DB.at];
} catch { /* 저장된 내용이 깨짐 */ }

const save = () => { if (demo || shared) return; DB.items[DB.at] = S; try { localStorage.setItem(SAVE, JSON.stringify(DB)); } catch { $(".note").textContent = "사진이 커서 이 브라우저에 저장하지 못했습니다. 창을 닫으면 방금 바꾼 내용이 사라집니다."; } };
const say = (text) => S.log.push({ who: "agent", text });
const me = (text) => S.log.push({ who: "me", text });
const size = () => (S.a.size || "48-21-145").split("-").map(Number);
const thick = () => ["ac", "mix"].includes(S.a.material);
const product = () => ({ photo: S.photo, size: size(), thick: thick() });
const needed = (k) => k !== "lenses" || S.a.weight;
const isOpen = (k) => S.a[k] === undefined && needed(k);
const hasMinimum = () => S.a.photo !== undefined;

// 승인 두 곳. 승인한 내용을 기억해 두고, 내용이 바뀌면 다시 확인받습니다.
const infoKey = (p = S) => JSON.stringify([ORDER.map((k) => p.a[k] ?? 0), p.photo?.length || 0, p.extra.map((x) => x.length)]);
// 디자인은 내용이 아니라서 바꿔도 다시 승인받지 않습니다.
const pageKey = (p = S) => infoKey(p) + JSON.stringify([{ ...p.page, design: 0 }, p.cuts]);
const confirmed = (p = S) => p.okInfo === infoKey(p);
const approved = (p = S) => confirmed(p) && p.okPage === pageKey(p);
const canOpen = (step) => step === "info" || (hasMinimum() && confirmed());
const withDesign = (p) => { p.page.design = DB.site.design || "basic"; return p; };
const newProduct = () => withDesign({ ...fresh(), a: { ...DB.brand } });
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
    if (confirmed()) return { ask: "확인한 제품 정보입니다.", hint: "고칠 곳이 있으면 안경 주변의 글을 누르세요. 고치면 한 번 더 확인합니다.", chips: [["wear", "착용 사진 만들기", "go"]], place: "위 버튼을 눌러 주세요" };
    const left = ORDER.filter(isOpen).length;
    return { ask: "이렇게 정리했습니다. 맞습니까?", hint: (left ? `답하지 않은 ${left}개는 빼거나 'Ask us'로 씁니다. ` : "") + "틀린 곳이 있으면 안경 주변의 글을 누르세요.", chips: [["ok", "맞습니다", "go"]], place: "위 버튼을 눌러 주세요" };
  }
  if (S.step === "wear") {
    const chips = MODELS.map((m) => ["m:" + m.id, m.name, S.cut.model === m.id ? "on" : ""]);
    if (!S.photo) (S.a.colors || ["black"]).forEach((c) => chips.push(["c:" + c, label(COLORS, c), S.cut.color === c ? "on" : ""]));
    chips.push(["save", "이 컷 저장", "go"]);
    if (S.cuts.length) chips.push(["page", `상세페이지 보기 (${S.cuts.length}컷)`, "go"]);
    else chips.push(["page", "착용 사진 없이 만들기", "quiet"]);
    return { ask: S.photo ? "모델을 골라 보세요." : "모델과 안경 색을 골라 보세요.", hint: "마음에 드는 컷을 3장까지 저장할 수 있습니다.", chips, place: "예: 흰색 마네킹" };
  }
  const chips = EDITS.map((e) => [e, e]);
  chips.push(["more", "다 됐어요, 책자도 볼래요", "go"]);
  if (S.undo.length) chips.push(["undo", "방금 수정 되돌리기", "quiet"]);
  return { ask: S.history.length ? "또 고칠 곳이 있나요?" : "상세페이지가 나왔습니다. 고칠 곳을 말로 알려 주세요.", hint: "말한 부분만 바꾸고, 바뀐 곳을 표시합니다.", chips, place: "예: 납기 45일로 변경" };
}

function renderChat() {
  const p = prompt();
  $("#log").innerHTML = S.log.map((m) => `<p class="${m.who}">${esc(m.text)}</p>`).join("") +
    `<p class="now">${esc(p.ask)}</p>${p.hint ? `<p class="hint">${esc(p.hint)}</p>` : ""}${error ? `<p class="error" role="alert">${esc(error)}</p>` : ""}`;
  $("#chips").innerHTML = p.chips.map(([v, t, kind]) => {
    const cls = ["go", "quiet"].includes(kind) ? kind : "";
    const toggles = (S.step === "info" && p.multi) || (S.step === "wear" && /^[mc]:/.test(v));
    return `<button type="button" class="${cls}" data-v="${esc(v)}"${toggles ? ` aria-pressed="${p.multi ? picked.includes(v) : kind === "on"}"` : ""}>${esc(t)}</button>`;
  }).join("") +
    (p.multi ? `<button type="button" class="go" data-v="done"${picked.length ? "" : " hidden"}>${picked.length}개 선택 완료</button>` : "") +
    (p.skip ? `<button type="button" class="quiet" data-v="skip">나중에 답할게요</button>` : "");
  $("#text").placeholder = p.place;
  $("#log").scrollTop = 1e6;
}

function next() {
  S.cur = ORDER.find((k) => isOpen(k) && !S.skip.includes(k)) || null;
}

function open(k) {
  view = null; S.step = "info"; S.cur = k; S.follow = []; error = "";
  picked = Q[k].multi ? [...(S.a[k] || [])] : [];
  render();
  if (innerWidth > 820) $("#text").focus();
}

function answer(k, v) {
  const before = S.a[k];
  if (BRAND.includes(k)) setBrand(k, v); else S.a[k] = v;
  S.skip = S.skip.filter((x) => x !== k);
  if (k === "weight" && before !== v) delete S.a.lenses;
  if (k === "colors" && !v.includes(S.cut.color)) S.cut.color = v[0];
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
    if (!S.cur) { if (v === "ok") { S.okInfo = infoKey(); say("제품 정보를 확인했습니다."); } return go("wear"); }
    if (v === "upload") return $("#file").click();
    if (v === "skip") { if (!S.skip.includes(S.cur)) S.skip.push(S.cur); say(Q[S.cur].ask); me("나중에 답할게요"); picked = []; next(); return render(); }
    if (S.cur === "photo") { S.photo = null; S.extra = []; }
    if (Q[S.cur].multi) {
      if (v === "done") return answer(S.cur, picked);
      picked = picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v];
      renderChat();
      return $(`#chips [data-v="${v}"]`).focus();
    }
    return answer(S.cur, v);
  }
  if (S.step === "wear") {
    if (v === "page") return go("page");
    if (v === "save") {
      S.cuts = [...S.cuts, { ...S.cut }].slice(-3);
      me(`${MODELS.find((m) => m.id === S.cut.model).name} 컷 저장`);
      say(`저장했습니다. 지금 ${S.cuts.length}컷이 있습니다.`);
    } else S.cut[v[0] === "m" ? "model" : "color"] = v.slice(2);
    return render();
  }
  if (v === "more") return go("more");
  revise(v);
}

function submit(text) {
  error = "";
  if (S.step === "page") return revise(text);
  if (S.step === "wear") {
    const m = MODELS.find((x) => text.includes(x.name.split(" ")[0])), c = (S.a.colors || []).find((x) => text.includes(label(COLORS, x)));
    if (m) S.cut.model = m.id;
    if (c) S.cut.color = c;
    if (/저장/.test(text)) return choose("save");
    if (!m && !c) error = "흰색, 베이지, 회색 마네킹 중에 골라 주세요.";
    return render();
  }
  if (S.follow.length || !S.cur) { error = "위 버튼 중에 골라 주세요."; return renderChat(); }
  const q = Q[S.cur];
  const exact = !q.multi && S.cur !== "photo" && q.chips.find((c) => c[1] === text);
  const v = exact ? exact[0] : q.parse(text);
  if (!v) { error = q.retry; return renderChat(); }
  answer(S.cur, v);
}

function go(step) {
  if (!canOpen(step)) step = "info";
  view = null; S.step = step; error = ""; picked = [];
  if (step === "info") next();
  render();
  $("#stage").scrollTop = $("#full").scrollTop = 0;
}

function look(name) { view = name; error = ""; render(); $("#full").scrollTop = 0; }

function openItem(i, step) { DB.at = i; S = DB.items[i]; go(step || S.step); }

// 예시 제품 4개. 첫 제품은 직접 해 보도록 확인 전으로 두고, 나머지는 승인한 상태로 넣습니다.
function exampleItems(ready) {
  return EXAMPLES.map((a, i) => {
    const p = withDesign({ ...fresh(), ex: true, a: { ...structuredClone(a), ...DB.brand }, cur: null });
    p.cut.color = a.colors[0];
    if (i || ready) { p.okInfo = infoKey(p); p.okPage = pageKey(p); p.step = "share"; }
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
    Object.assign(S, { a: { ...u.a, ...DB.brand }, page: { ...u.page, design: S.page.design }, history: u.history, changed: [] });
    if (was) S.okInfo = infoKey();
    me("방금 수정 되돌리기"); say("되돌렸습니다.");
    return render();
  }
  const was = confirmed(), before = { a: structuredClone(S.a), page: { ...S.page }, history: [...S.history] };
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
  else if (/손|연마|공정/.test(text)) {
    if (!(S.a.craft || []).length) { me(text); say("손으로 하는 일을 먼저 알려 주세요."); return open("craft"); }
    S.page.craftFirst = true; what = "손으로 하는 공정을 디자인 설명보다 앞으로 올리고 첫 문장에 넣음"; secs = ["hero", "craft"];
  } else if (/미니멀|깔끔|단순|화려/.test(text)) { S.page.minimal = true; what = "여백을 넓히고 어두운 배경을 뺌. 착용 사진은 한 장만 둠"; secs = ["design", "craft"]; }
  else if (/글자|글씨/.test(text) && /크/.test(text)) { S.page.big = true; what = "글자를 키움"; secs = ["hero"]; }
  me(text);
  if (!what) {
    say("아직 이 요청은 처리하지 못합니다. 시안에서는 손 공정 앞으로, 미니멀하게, 글자 크게, 그리고 크기·무게·납기·최소 주문 숫자 바꾸기만 됩니다.");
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
const SPOTS = { colors: "left:0;top:4%", size: "left:39%;top:0", material: "right:0;top:4%;width:25%", weight: "right:0;top:34%;width:21%", craft: "left:0;top:84%", pride: "left:37%;top:88%", origin: "right:0;top:65%;width:21%" };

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
    <div class="rest">${["year", "story", "country", "moq", "lead", "sample", "email"].map((q) => caption(q)).join("")}</div>
    ${S.photo ? `<div class="extra"><p>측면·상세 사진 ${S.extra.length}/3</p>${S.extra.map((x, i) => `<button type="button" data-drop="${i}" aria-label="${i + 1}번째 사진 빼기"><img src="${x}" alt="">빼기</button>`).join("")}${S.extra.length < 3 ? `<button type="button" class="sub" data-more>사진 더 올리기</button>` : ""}</div>` : ""}
  </div>`;
}

/* 2. 착용 사진 */
function renderWear() {
  const p = product(), c = S.cut;
  $("#stage").innerHTML = `<div class="wear">
    <div class="portrait" id="big">${portrait(MODELS.find((m) => m.id === c.model), c, p)}</div>
    <div>
      <div class="models">${MODELS.map((m) => `<button type="button" data-model="${m.id}" aria-pressed="${m.id === c.model}"><div class="portrait">${portrait(m, null, p)}</div>${m.name}</button>`).join("")}</div>
      <div class="adjust">
        <label>안경 높이<input type="range" data-adjust="y" min="-20" max="24" value="${c.y}"></label>
        <label>안경 크기<input type="range" data-adjust="scale" min="85" max="120" value="${c.scale}"></label>
      </div>
      <p class="small">AI 가상 모델을 만들기 전이라 마네킹으로 보여 드립니다.${S.photo ? "" : " 안경도 비슷한 모양의 3D입니다."}</p>
    </div>
  </div>`;
}

/* 3. 상세페이지 */
const line = (en, ko, tag = "p") => `<${tag}>${esc(en)}<span class="ko">${esc(ko)}</span></${tag}>`;
const row = (en, ko, v, vko) => `<dt>${en}<span class="ko">${ko}</span></dt><dd>${esc(v)}${vko ? `<span class="ko">${esc(vko)}</span>` : ""}</dd>`;

function checks() {
  const a = S.a, out = ORDER.filter((k) => isOpen(k)).map((k) => [k, `${Q[k].cap}: 아직 답하지 않았습니다`]);
  if (a.material && !MATERIALS.some((m) => m[0] === a.material)) out.push(["material", "소재: 직접 쓴 내용은 AI 연결 뒤 영어로 옮깁니다"]);
  if (a.story && !STORIES.some((x) => x[0] === a.story)) out.push(["story", "브랜드 이야기: 직접 쓴 내용은 AI 연결 뒤 영어로 옮깁니다"]);
  if (a.origin === "unsure") out.push(["origin", "원산지: 한국산 기준을 확인하면 Made in Korea를 넣습니다"]);
  if (a.origin === "no") out.push(["origin", "원산지: 업체와 표기를 정할 때까지 문구를 뺐습니다"]);
  ["moq", "lead", "sample"].forEach((k) => a[k] === "ask" && out.push([k, `${Q[k].cap}: 바이어에게는 Ask us로 보입니다`]));
  return out;
}

// 상세페이지와 책자가 함께 쓰는 문구
function pageText() {
  const a = S.a, P = S.page, [l, b, t] = size(), craft = a.craft || [];
  const mat = MATERIALS.find((m) => m[0] === a.material);
  const kind = !mat ? ["Eyewear", "안경"] : mat[0] === "ac" ? ["Acetate", "아세테이트"] : mat[0] === "mix" ? ["Acetate and titanium", "아세테이트와 티타늄"] : ["Titanium", "티타늄"];
  const w = a.weight && a.lenses ? [`${a.weight} g ${a.lenses === "no" ? "without" : "with"} lenses`, `${a.lenses === "no" ? "렌즈 빼고" : "렌즈 포함"} ${a.weight}g`] : null;
  const handEn = craft.includes("polish") ? "polished by hand" : "with steps done by hand", handKo = craft.includes("polish") ? "손으로 연마한" : "손으로 만드는 공정이 있는";
  const lead = P.craftFirst && craft.length ? [`${kind[0]} frame, ${handEn}`, `${handKo} ${kind[1]} 테`] : w ? [`${kind[0]} frame, ${w[0]}`, `${kind[1]} 테, ${w[1]}`] : [`${kind[0]} frame`, `${kind[1]} 테`];
  const colors = (a.colors || []).map((c, i) => [`C${i + 1} ${COLORS.find((x) => x[0] === c)[2]}`, label(COLORS, c)]);
  const sub = [a.size && `Size ${a.size}.`, colors.length && `${colors.length} color${colors.length > 1 ? "s" : ""}.`, a.origin === "ok" && "Made in Korea."].filter(Boolean).join(" ");
  const subKo = [a.size && `크기 ${a.size}.`, colors.length && `색상 ${colors.length}가지.`, a.origin === "ok" && "한국산."].filter(Boolean).join(" ");
  const ask = ["Ask us", "문의 주세요"];
  const specs = `${a.size ? row("Size", "크기", `${a.size} mm`) + row("Lens width", "렌즈폭", `${l} mm`) + row("Bridge", "브릿지", `${b} mm`) + row("Temple length", "다리 길이", `${t} mm`) : row("Size", "크기", ...ask)}
      ${row("Material", "소재", ...(mat ? [mat[2], mat[1]] : ask))}
      ${row("Weight", "무게", ...(w || ask))}
      ${row("Colors", "색상", ...(colors.length ? [colors.map((c) => c[0]).join(", "), colors.map((c) => c[1]).join(", ")] : ask))}`;
  const terms = `${row("Minimum order", "최소 주문", ...(a.moq && a.moq !== "ask" ? [`${a.moq} pcs`, `${a.moq}장`] : ask))}
      ${row("Lead time", "납기", ...(a.lead && a.lead !== "ask" ? [`${a.lead} days after order confirmation`, `주문 확정 뒤 ${a.lead}일`] : ask))}
      ${row("Samples", "샘플", ...({ paid: ["Available, paid", "유료"], free: ["Available, free of charge", "무료"] }[a.sample] || ask))}
      ${row("Wholesale price", "도매가", "Available on request", "문의한 바이어에게만 안내")}`;
  const tale = STORIES.find((x) => x[0] === a.story);
  const maker = [a.year && [`Making eyewear since ${a.year}.`, `${a.year}년부터 안경을 만들고 있습니다.`], tale && [tale[2], tale[1]]].filter(Boolean);
  return { mat, w, colors, maker, lead, sub, subKo, specs, terms, craft: craft.map((c) => CRAFTS.find((x) => x[0] === c)).map((c) => [c[2], c[1]]) };
}

function pageHTML(korean, style = S.page.design || "basic") {
  const a = S.a, P = S.page, x = pageText(), [l, b] = size(), pride = a.pride || [];
  const mark = (s) => (S.step === "page" && S.changed.includes(s) ? " changed" : "");
  const points = [
    pride.includes("light") && x.w && [`Light to wear: ${x.w[0]}`, `가벼운 착용감: ${x.w[1]}`],
    pride.includes("flex") && ["Flexible temples", "탄성이 좋은 다리"],
    a.size && [`${b} mm bridge, ${l} mm lens width`, `브릿지 ${b}mm, 렌즈폭 ${l}mm`],
  ].filter(Boolean);
  const cuts = S.cuts.map(cutImage).join("");
  const design = `<section class="design${mark("design")}">${line("Design and fit", "디자인과 착용감", "h3")}<ul class="points">${points.map((p) => line(p[0], p[1], "li")).join("")}</ul>${cuts ? `<div class="cuts">${cuts}</div>${line("Frame digitally placed on a mannequin photo.", "마네킹 사진에 안경을 합성한 모습입니다.")}` : ""}${S.extra.length ? `<div class="cuts">${S.extra.map((x) => `<img src="${x}" alt="Product detail">`).join("")}</div>` : ""}</section>`;
  const made = x.craft.length || a.origin === "ok" ? `<section class="craft${mark("craft")}">${line(x.craft.length ? "Made by hand, step by step" : "Origin", x.craft.length ? "손으로 하는 공정" : "원산지", "h3")}<ul class="points">${x.craft.map((c) => line(c[0], c[1], "li")).join("")}${a.origin === "ok" ? line("Country of Origin: Korea", "원산지: 한국", "li") : ""}</ul></section>` : "";
  return `<article class="page d-${style} ${korean ? "korean" : ""} ${P.minimal ? "minimal" : ""} ${P.big ? "big" : ""}" lang="en">
    <section class="hero${mark("hero")}">
      <p>${esc(a.name || "Brand and model")}</p>
      ${productImage("Product photo")}
      ${line(x.lead[0], x.lead[1], "h2")}
      ${x.sub ? line(x.sub, x.subKo) : ""}
      <a class="cta" href="#contact">Request a sample</a>
    </section>
    <section class="specs${mark("specs")}">${line("Key specs", "핵심 사양", "h3")}<dl>
      ${x.specs}
    </dl></section>
    ${points.length || cuts || S.extra.length ? (P.craftFirst ? made + design : design + made) : made}
    ${x.maker.length ? `<section>${line("About the maker", "만드는 곳", "h3")}${x.maker.map((m) => line(m[0], m[1])).join("")}</section>` : ""}
    <section class="terms${mark("terms")}">${line("Wholesale terms", "거래 조건", "h3")}<dl>
      ${x.terms}
    </dl></section>
    <section class="contact">${line("Request a sample", "샘플 문의", "h3")}<p>${a.email ? `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : "Email address needed"}</p></section>
  </article>`;
}

function renderPage() {
  const a = S.a, list = checks();

  $("#stage").innerHTML = `<div class="bar"><strong>${a.country ? esc(a.country) + " 바이어용, " : ""}버전 ${S.history.length + 1}</strong><label><input type="checkbox" id="korean" ${S.korean ? "checked" : ""}>한국어 뜻 함께 보기</label></div>
  <div class="review">
    ${list.length ? `<details><summary>보내기 전에 확인할 것 ${list.length}개</summary><ul>${list.map(([k, text]) => `<li><button type="button" data-open="${k}">${esc(text)}</button></li>`).join("")}</ul></details>` : ""}
    ${S.history.length ? `<details><summary>고친 기록 ${S.history.length}개</summary><ul>${S.history.map((h, i) => `<li>버전 ${i + 2}: ${esc(h.what)} (요청: ${esc(h.text)})</li>`).join("")}</ul></details>` : ""}
  </div>
  ${pageHTML(S.korean)}`;
}

function render() {
  const screen = view || S.step, full = FULL.includes(screen);
  document.body.dataset.screen = screen;
  const inside = !shared && screen !== "home" && screen !== "about" && screen !== "signup"; // 왼쪽 메뉴가 있는 작업실 화면
  $("#app").hidden = full; $("#full").hidden = !full; $(".top").hidden = shared || inside; $(".side").hidden = !inside;
  $("#app").dataset.step = S.step;
  if (inside) renderSide(screen); else $(".steps").hidden = true;
  if (full) {
    $("#full").innerHTML = { about: aboutHTML, signup: signupHTML, home: homeHTML, list: listHTML, brand: brandHTML, design: designHTML, site: siteHTML, store: () => storeHTML(siteData()), more: moreHTML, share: shareHTML, buyer: buyerHTML }[screen]();
  } else { ({ info: renderInfo, wear: renderWear, page: renderPage })[screen](); renderChat(); }
  save();
}

/* 누르고 입력하기 */
$("#chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) choose(b.dataset.v); });
$("#form").addEventListener("submit", (e) => {
  e.preventDefault();
  const t = $("#text").value.trim();
  if (!t) return;
  submit(t);
  if (!error) $("#text").value = "";
});
$(".steps").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(b.dataset.step); });
$(".side").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.look) look(b.dataset.look);
  if (b.dataset.do) act(b.dataset.do, b);
});
$("#stage").addEventListener("click", (e) => {
  const o = e.target.closest("[data-open]"), m = e.target.closest("[data-model]");
  if (o) open(o.dataset.open);
  if (m) choose("m:" + m.dataset.model);
  if (e.target.closest("[data-more]")) { adding = true; $("#file").click(); }
  const x = e.target.closest("[data-drop]");
  if (x) { S.extra = S.extra.filter((_, i) => i !== Number(x.dataset.drop)); render(); }
});
$("#stage").addEventListener("input", (e) => {
  const k = e.target.dataset.adjust;
  if (!k) return;
  S.cut[k] = Number(e.target.value);
  $("#big").innerHTML = portrait(MODELS.find((m) => m.id === S.cut.model), S.cut, product());
  save();
});
$("#stage").addEventListener("change", (e) => {
  if (e.target.id !== "korean") return;
  S.korean = e.target.checked;
  $(".page").classList.toggle("korean", S.korean);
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
    S.extra = [...S.extra, ...rest].slice(0, 3);
  } catch { error = "이 사진은 쓰지 못했습니다. 흰 종이 위에서 찍은 JPG나 PNG 사진을 올려 주세요."; return renderChat(); }
  if (more) render(); else answer("photo", "upload");
});
$("#file").addEventListener("cancel", () => { adding = false; });
$("#full").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.do) act(b.dataset.do, b);
  if (b.dataset.open) open(b.dataset.open);
  if (b.dataset.look) look(b.dataset.look);
  if (b.dataset.bset) { const k = b.dataset.bset, v = b.dataset.v; setBrandField(k, bGet(k) === v ? "" : v); document.querySelector(`[data-bset="${k}"][data-v="${v}"]`)?.focus(); }
  if (b.dataset.btog) { const k = b.dataset.btog, v = b.dataset.v, cur = Array.isArray(DB.brand[k]) ? DB.brand[k] : []; setBrandField(k, cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]); document.querySelector(`[data-btog="${k}"][data-v="${v}"]`)?.focus(); }
  if (b.dataset.smode) { sMode = b.dataset.smode; sError = ""; look("signup"); }
  if (b.dataset.sns && !startLogin(b.dataset.sns)) { sMode = "signup"; sError = ""; look("list"); } // 키가 없으면 시안 동작
  if (b.dataset.item) openItem(Number(b.dataset.item), b.dataset.to);
  if (b.dataset.pick) { DB.site.design = b.dataset.pick; DB.items.forEach(withDesign); look("site"); }
  if (b.dataset.jump) b.closest(".store").querySelector("section." + b.dataset.jump).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  if (b.dataset.goods && shared) { history.pushState({ goods: Number(b.dataset.goods) }, ""); showGoods(); }
  else if (b.dataset.goods) openItem(Number(b.dataset.goods), "buyer");
  if (b.dataset.remove && confirm("이 제품을 지울까요? 되돌릴 수 없습니다.")) {
    DB.items.splice(Number(b.dataset.remove), 1);
    if (!DB.items.length) DB.items.push(newProduct());
    DB.at = 0; S = DB.items[0]; look("list");
  }
});
$("#full").addEventListener("change", (e) => {
  if (e.target.name === "rights") $("#approve").disabled = !e.target.checked;
  if (e.target.id !== "korean") return;
  S.korean = e.target.checked;
  $(".wide").classList.toggle("korean", S.korean);
  save();
});
$("#full").addEventListener("change", (e) => { const f = e.target; if (f.form?.id === "bcards" && f.name) setBrandField(f.name, f.value); });
$("#full").addEventListener("keydown", (e) => { if (e.target.form?.id === "bcards" && e.target.tagName === "INPUT" && e.key === "Enter") { e.preventDefault(); if (!e.isComposing && e.keyCode !== 229) e.target.blur(); } });
$("#full").addEventListener("submit", (e) => { e.preventDefault(); if (e.target.id === "sform") submitSignup(e.target); });
document.addEventListener("click", (e) => {
  if (!e.target.closest(".cta")) return;
  e.preventDefault(); // 주소의 # 뒤에 제품 정보가 있어 바꾸지 않습니다.
  e.target.closest(".page").querySelector(".contact").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});
$(".menu")?.addEventListener("click", (e) => e.target.dataset.page ? look(e.target.dataset.page) : view !== "home" ? (look("home"), setTimeout(() => document.getElementById(e.target.dataset.to)?.scrollIntoView(), 50)) : document.getElementById(e.target.dataset.to)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
$("#home").addEventListener("click", () => look("home"));
$("#mine").addEventListener("click", () => look("list"));
$("#join").addEventListener("click", () => { sMode = "login"; sError = ""; look("signup"); });

// 바이어가 홈페이지 링크로 열었을 때 목록과 제품 사이를 오갑니다. 브라우저의 뒤로 가기도 됩니다.
function showGoods() { const p = DB.items[history.state?.goods]; if (p) S = p; look(p ? "buyer" : "store"); }
addEventListener("popstate", () => { if (siteLink) showGoods(); });

/* 처음 열 때: 바이어 링크, 전체 화면 보기용 예시, 보통 */
const siteLink = location.hash.startsWith("#s=");
const demoScreen = new URLSearchParams(location.search).get("screen");
if (siteLink || location.hash.startsWith("#b=")) {
  shared = true; view = "buyer"; document.documentElement.lang = "en";
  try {
    if (siteLink) { DB = readSite(location.hash.slice(3)); S = DB.items[0]; document.title = DB.site.name; showGoods(); }
    else { S = unpack(decode(location.hash.slice(3))); document.title = S.a.name || "Eyewear"; render(); }
  }
  catch { $(".top").hidden = $("#app").hidden = true; $("#full").hidden = false; $("#full").innerHTML = '<div class="wide"><h1>This link is incomplete</h1><p>Please ask the sender for the link again.</p></div>'; }
} else if (demoScreen) {
  demo = true;
  DB = { items: exampleItems(true), at: 0, brand: Object.fromEntries(BRAND.map((k) => [k, EXAMPLE[k]])), site: { name: "MUYEONG", design: "basic" } };
  S = DB.items[0];
  S.cuts = [{ model: "a", color: "black", y: 0, scale: 100 }];
  S.okPage = pageKey();
  if (["home", "list", "brand", "design", "site", "store", "about", "signup"].includes(demoScreen)) look(demoScreen);
  else go(["info", "wear", "page", "more", "share", "buyer"].includes(demoScreen) ? demoScreen : "info");
} else render();
finishLogin(); // 간편 로그인에서 돌아왔으면 마무리
