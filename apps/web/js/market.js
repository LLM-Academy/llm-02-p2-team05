// 안경원과 주고받기: 판매처에 보낼 글과 받은 문의. 보내는 화면은 send_flow.js. 표와 권한은 apps/server/sql/proposals_v1.sql에 있습니다.
// 남이 적은 글(안경원 이름, 문의)을 보여 주므로 화면에 넣을 때 모두 esc()를 거칩니다.
const NO_MARKET = { state: "idle", shops: [], sent: [], asks: [], notes: {}, at: 0 }; // state: idle, wait, ok, none(표 없음), fail
let MK = { ...NO_MARKET };
let askTab = "all", askOpen = "", askErr = "", digestBusy = false, digestMsg = ""; // digest*: 받은 문의 AI 정리 (서버 /ai/inquiry_digest)
let askKind = "shop"; // 문의 페이지의 탭: shop(안경원), mall(도매몰)
let askShopId = ""; // 안경원 소통 목록에서 고른 안경원 (빈 값이면 전체)
const askRows = () => MK.asks.filter((x) => (x.kind || "shop") === askKind && (!askShopId || x.shop_id === askShopId));

// 예시 화면(?screen=)에서 쓰는 지어낸 값: docs/research/data/20261211_demo_optical_shops_v1.csv
const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
// 예시 안경원이 고른 조건 (모두 지어낸 값)
const DEMO_WANT = {
  s1: [["fit", "material"], "중장년 손님이 많아 가벼운 테를 찾습니다", { type: ["optical"], shape: ["oval", "rect"], rim: ["full"], material: ["ti"], weight: "18", color: ["black", "silver"], moq: "50", sample: "any" }],
  s2: [["design"], "색이 다양한 새 디자인을 찾습니다", { type: ["optical", "sun"], shape: ["round", "cat"], color: ["brown", "gold", "navy"], moq: "30", lead: "30" }],
  s3: [["fit"], "오래 써도 편한 테를 찾습니다", { type: ["optical"], rim: ["half", "rimless"], material: ["ti", "tr"], weight: "14", sample: "free" }],
  s4: [["design"], "20대 손님이 둥근 테를 많이 찾습니다", { shape: ["round"], material: ["ac"], color: ["brown", "black"], moq: "30" }],
  s5: [["material"], "소재와 마감을 먼저 봅니다", { type: ["optical"], material: ["ti"], color: ["gold", "silver"], lead: "60" }],
};
// 지어낸 안경원 30곳을 더합니다 (실제 업체 아님). 조건은 번호에 따라 정해져 새로 고쳐도 같습니다
const DEMO_SHOP_NAMES = ["하늘안경원", "바다안경", "도담안경원", "누리안경", "다솜안경원", "해돋이안경", "참빛안경원", "새봄안경", "푸름안경원", "모아안경", "고운안경원", "별빛안경", "한결안경원", "온누리안경", "밝음안경원", "가온안경", "은빛안경원", "단비안경", "숲속안경원", "열린안경", "맑음안경원", "이음안경", "빛나래안경원", "다정안경", "함께안경원", "포근안경", "기쁨안경원", "여울안경", "토담안경원", "나루안경"];
// 예시 안경원이 지금 들이는 안경 (모두 지어낸 값)
const DEMO_STOCK = {
  s1: { type: ["optical"], shape: ["oval", "square"], rim: ["full"], material: ["ti", "ac"], color: ["black"] },
  s2: { type: ["optical", "sun"], shape: ["round", "cat"], rim: ["full"], material: ["ac"], color: ["brown", "gold"] },
  s3: { type: ["optical"], shape: ["oval"], rim: ["half", "rimless"], material: ["ti", "tr"], color: ["silver"] },
  s4: { type: ["optical", "sun"], shape: ["round", "browline"], rim: ["full"], material: ["ac"], color: ["black", "brown"] },
  s5: { type: ["optical"], shape: ["square", "rect"], rim: ["full", "half"], material: ["ti", "metal"], color: ["gold", "silver"] },
};
const DEMO_INTROS = ["가벼운 테를 찾습니다", "새 디자인을 자주 들입니다", "오래 써도 편한 테를 먼저 봅니다", "소재 좋은 테를 찾습니다", "학생 손님이 많아 가격을 봅니다", "소량으로 먼저 받아 보고 싶습니다", "", ""];
function demoShop(name, i) {
  const at = (list, step) => list[(i * step + Math.floor(i / list.length)) % list.length];
  return [`d${i + 1}`, name, `동네 ${"FGHIJKLMNOPQRSTUVWXYZ"[i % 21]}`, at([["young"], ["middle"], ["senior"], ["young", "middle"], ["middle", "senior"]], 1), at(["low", "mid", "high"], 1),
    at([["design"], ["fit"], ["material"], ["price"], ["fit", "material"]], 3), at(DEMO_INTROS, 3), {
      type: at([["optical"], ["optical"], ["optical", "sun"], ["sun"], ["optical", "blue"]], 2),
      shape: at([["oval", "rect"], ["round"], ["square"], ["cat", "round"], ["browline", "poly"], []], 5),
      rim: at([["full"], ["full", "half"], ["rimless", "half"], []], 3),
      material: at([["ti"], ["ac"], ["ti", "tr"], ["metal", "ti"], ["ac", "metal"]], 2),
      color: at([["black"], ["black", "silver"], ["brown", "gold"], ["navy", "black"], ["gold", "silver"], []], 1),
      weight: at(["14", "18", "22", ""], 3), moq: at(["30", "50", "100", ""], 1), lead: at(["30", "60", "90", ""], 3), sample: at(["free", "any", "any", ""], 1) }, {
      type: at([["optical"], ["optical", "sun"], ["optical", "blue"]], 1),
      shape: at([["oval", "square"], ["round", "browline"], ["rect"], ["round", "cat"], ["square", "poly"]], 2),
      rim: at([["full"], ["full", "half"], ["full", "rimless"]], 1),
      material: at([["ac"], ["ti", "ac"], ["metal"], ["tr", "ac"], ["ti"]], 4),
      color: at([["black"], ["black", "brown"], ["silver", "gold"], ["brown"]], 3) }];
}
const demoMarket = () => ({ state: "ok", at: Infinity,
  shops: [["s1", "담빛안경원", "동네 A", ["middle"], "high"], ["s2", "솔결안경", "동네 B", ["young", "middle"], "mid"], ["s3", "오름안경원", "동네 C", ["senior"], "mid"], ["s4", "차은안경", "동네 D", ["young"], "mid"], ["s5", "길벗안경원", "동네 E", ["middle", "senior"], "high"]].map((x) => [...x, ...DEMO_WANT[x[0]]]).concat(DEMO_SHOP_NAMES.map(demoShop))
    .map(([id, name, area, ages, price, styles, intro, want, stock = DEMO_STOCK[id]]) => ({ id, name, area, ages, price, styles, intro, want, stock })),
  sent: [],
  asks: [
    { id: "a1", shop_id: "s1", shops: { name: "담빛안경원", area: "동네 A" }, item: "무영 M-07", color: "검정", message: "샘플 1장을 먼저 보고 싶습니다.", contact: "010-0000-0000", created_at: ago(2), seen_at: null, replied_at: null },
    { id: "a2", shop_id: "s2", shops: { name: "솔결안경", area: "동네 B" }, item: "무영 B-12", color: "", message: "", contact: "shop@example.com", created_at: ago(30), seen_at: ago(20), replied_at: ago(20) },
  ] });

// 소개 글·들이는 안경·필요한 안경 칸(apps/server/sql/shops_match_v1.sql)을 아직 만들지 않았으면(42703) 빼고 읽습니다.
async function loadShops() {
  const read = (more) => sb.from("shops").select("id,name,area,ages,price,styles" + more).order("name").limit(200);
  const out = await read(",intro,want,stock");
  return out.error?.code === "42703" ? read("") : out;
}

// 로그인한 사람이 바뀌거나 관련 화면을 열 때 부릅니다. 30초 안에는 다시 묻지 않습니다.
async function loadMarket(force) {
  if (typeof chatLoad === "function") chatLoad(force); // 대화방(chat.js)도 함께 읽음
  if (demo) { if (MK.state !== "ok") MK = demoMarket(); return; }
  if (!sb || !USER || role() !== "maker" || MK.state === "wait" || (!force && Date.now() - MK.at < 3e4)) return;
  const id = USER.id, now = { ...MK, state: "wait" };
  MK = now;
  const [shops, sent, asks, notes] = await Promise.all([
    loadShops(),
    sb.from("proposals").select("id,shop_id,item_key,item,message,sent_at,seen_at").eq("maker_id", id),
    sb.from("inquiries").select("id,shop_id,item_key,item,color,message,contact,created_at,seen_at,replied_at,shops(name,area)").eq("maker_id", id).order("created_at", { ascending: false }).limit(200),
    sb.from("inquiry_notes").select("inquiry_id,summary,priority,urgency,intent").eq("brand_id", id).limit(500), // 이미 정리해 둔 것: AI를 부르지 않고 읽음. 표가 없으면 비워 둠
  ]).catch((error) => [{ error }, {}, {}, {}]);
  if (USER?.id !== id || MK !== now) return; // 묻는 사이에 로그아웃함
  const e = shops.error || sent.error || asks.error;
  // PGRST205·42P01: 표가 아직 없음
  MK = e ? { ...MK, state: ["PGRST205", "42P01"].includes(e.code) ? "none" : "fail", at: Date.now() }
    : { state: "ok", at: Date.now(), shops: shops.data.filter((x) => x.id !== id), sent: sent.data, asks: asks.data, notes: noteMap(notes.data) };
  if (view === "sent" || view === "match" || (view === "send" && document.activeElement?.id !== "sf-text")) return render(); // 판매처 고르기는 안경원 목록을 받아야 그릴 수 있음. 글을 적는 중이면 그대로 둡니다
  paintMarket();
}
const noteMap = (rows) => Object.fromEntries((Array.isArray(rows) ? rows : []).map((n) => [n.inquiry_id || n.id, { summary: n.summary || "", priority: n.priority ?? null, urgency: n.urgency || "unknown", intent: n.intent || {} }]));
function clearMarket() { MK = { ...NO_MARKET }; askOpen = askErr = ""; if (typeof clearChat === "function") clearChat(); if (typeof clearPromo === "function") clearPromo(); if (typeof clearSales === "function") clearSales(); }
// 전체를 다시 그리면 적던 글이 사라지므로, 이 파일이 맡은 칸만 다시 그립니다.
function paintMarket() {
  const asks = $("#asks");
  if (asks) { asks.outerHTML = asksHTML(asks.dataset.page === "1"); if (typeof hydrateChatImages === "function") hydrateChatImages(); }
  const tab = document.querySelector('.side [data-mg="asks"] strong');
  if (tab) tab.innerHTML = asksLabel();
}
const marketWaiting = () => !!(sb && USER && !demo && role() === "maker" && ["idle", "wait"].includes(MK.state)); // 안경원 목록을 아직 못 받음
const marketNote = () => ({ none: "안경원과 주고받는 기능을 준비하고 있습니다.", fail: "불러오지 못했습니다. 인터넷 연결을 확인해 주세요.", wait: "불러오는 중입니다.", idle: authOn ? "불러오는 중입니다." : "로그인 설정이 없어 예시 화면에서만 볼 수 있습니다." })[MK.state];
const retryHTML = () => (MK.state === "fail" ? `<p class="acts"><button type="button" class="sub" data-mk="retry">다시 시도</button></p>` : "");

/* 받은 문의 */
const newAsks = () => (typeof chatActive === "function" && chatActive() ? chatUnread() : MK.asks.filter((x) => !x.seen_at).length); // 대화방이 준비되면 그쪽의 안 읽은 수
const asksLabel = () => `받은 문의${newAsks() ? ` <em class="ask-n">${newAsks()}<span class="sr">개 새 문의</span></em>` : ""}`;
const askState = (x) => (x.replied_at ? "done" : x.seen_at ? "seen" : "new");
const ASK_STATE = { new: "새 문의", seen: "답장 전", done: "답장함" };
const ASK_EMPTY = { new: "새 문의가 없습니다", seen: "답장 전 문의가 없습니다", done: "답장한 문의가 없습니다" };
function contactHTML(text) {
  const t = String(text).trim(), tel = t.replace(/[^0-9+]/g, "");
  if (/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(t)) return `<a href="mailto:${esc(t)}">${esc(t)}</a>`;
  return /^[0-9+()\s-]+$/.test(t) && tel.length >= 8 ? `<a href="tel:${esc(tel)}">${esc(t)}</a>` : esc(t);
}
const dayText = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("ko-KR", { month: "long", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };
// AI 정리(서버 inquiry_digest): 요약·우선순위·기한·물은 것. 안경원이 쓴 글에서 읽은 값이라 모두 esc()를 거칩니다
const noteChip = (n) => `<span class="ask-pri" data-pri="${Number(n.priority) || 0}">${n.priority ? `우선 ${Number(n.priority)}` : ""}${n.urgency === "high" ? " · 기한 있음" : ""}</span>`;
const noteHTML = (n) => `<div class="ask-note"><p><b>AI 정리</b> ${esc(n.summary)}</p>${(n.intent?.questions || []).length ? `<p>물은 것: ${n.intent.questions.map(esc).join(" / ")}</p>` : ""}${n.intent?.reason ? `<p class="note">${esc(n.intent.reason)}</p>` : ""}</div>`;
async function digestAsks() {
  if (digestBusy || demo || !sb || !AI.text) return;
  digestBusy = true; digestMsg = askErr = ""; paintMarket();
  try {
    const out = await callAI("inquiry_digest", { limit: 60 });
    MK.notes = { ...MK.notes, ...noteMap(out.notes.filter((n) => n.priority != null)) };
    digestMsg = out.source === "fallback" ? "AI가 답하지 못해 간단히 정리했습니다. 저장하지 않았습니다." : out.asked ? `${out.asked}건을 새로 정리했습니다.` : "새로 정리할 문의가 없습니다.";
  } catch (e) { askErr = e.message; }
  digestBusy = false; paintMarket();
}
function asksHTML(page = false) {
  if (typeof chatActive === "function" && chatActive()) return chatAsksHTML(page); // 새 대화방 화면 (chat.js). 아직 준비 전이면 아래 옛 목록
  const n = newAsks(), count = (k) => askRows().filter((x) => askState(x) === k).length;
  const byPri = (a, b) => (MK.notes?.[a.id]?.priority ?? 9) - (MK.notes?.[b.id]?.priority ?? 9); // 정리한 문의는 우선순위 순, 나머지는 받은 순서 그대로
  const rows = Object.keys(MK.notes || {}).length ? [...askRows()].sort(byPri) : askRows();
  const list = page && askTab !== "all" ? rows.filter((x) => askState(x) === askTab || x.id === askOpen) : page ? rows : rows.slice(0, 3);
  const row = (x) => {
    const st = askState(x), name = x.shops?.name || "안경원", want = x.message || "샘플을 보고 싶습니다.", nt = MK.notes?.[x.id];
    return `<li class="${st === "new" ? "new" : ""}"><details data-ask="${esc(x.id)}"${askOpen === x.id ? " open" : ""}><summary><span class="ask-av" aria-hidden="true">${esc([...name][0])}</span><span class="ask-who"><b>${esc(name)}</b><small>${x.shops?.area ? `<span class="ask-where">${esc(x.shops.area)} · </span>` : ""}${esc(x.item)}</small><span class="ask-peek">${esc(nt?.summary || want)}</span>${nt ? noteChip(nt) : ""}</span><span class="ask-when">${dayText(x.created_at)}</span><span class="state${st === "done" ? "" : " info"}">${ASK_STATE[st]}</span></summary>
      <div class="ask-body">${nt ? noteHTML(nt) : ""}<p>${esc(want)}</p>${x.color ? `<p>보고 싶은 색: ${esc(x.color)}</p>` : ""}<p class="ask-mail">답장할 곳: ${contactHTML(x.contact)}</p><p class="acts"><button type="button" class="${st === "done" ? "sub" : "main"}" data-mk="reply" data-id="${esc(x.id)}">${st === "done" ? "답장 전으로 되돌리기" : "답장했어요"}</button></p></div></details></li>`;
  };
  const none = (title, text) => `<div class="ask-none"><span class="ask-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg></span><b>${title}</b>${text ? `<p>${text}</p>` : ""}</div>`;
  const tabs = page && askRows().length ? `<div class="ask-tabs bf-chips" role="group" aria-label="나눠 보기">${[["all", "전체", askRows().length], ...["new", "seen", "done"].map((k) => [k, ASK_STATE[k], count(k)])].map(([k, t, c]) => `<button type="button" data-mk="tab" data-id="${k}" aria-pressed="${askTab === k}">${t} ${c}</button>`).join("")}</div>` : "";
  const body = list.length ? `<ul class="ask-list">${list.map(row).join("")}</ul>`
    : askRows().length ? none(ASK_EMPTY[askTab] || "문의가 없습니다")
    : MK.state === "ok" ? none("아직 받은 문의가 없습니다", "'새로 보내기'에서 안경원에 제안을 보내면, 샘플 문의가 여기에 쌓입니다.")
    : none("아직 받은 문의가 없습니다", marketNote());
  const dg = page && !demo && AI.text && askRows().length ? `<p class="acts"><button type="button" class="sub" data-mk="digest"${digestBusy ? " disabled" : ""}>${digestBusy ? "정리하는 중..." : "✦ AI로 문의 정리하기"}</button>${digestMsg ? ` <span class="note" role="status">${esc(digestMsg)}</span>` : ""}</p>` : "";
  return `<section class="asks" id="asks" data-page="${page ? 1 : 0}"${page ? "" : ' aria-labelledby="asks-t"'}>${page ? "" : `<div class="asks-head"><h2 id="asks-t">받은 문의${n ? ` <em>${n}</em>` : ""}</h2>${askRows().length ? `<button type="button" class="link" data-look="asks">전체 보기</button>` : ""}</div>`}
    ${dg}${tabs}${askErr ? `<p class="error" role="alert">${esc(askErr)}</p>` : ""}${body}${retryHTML()}</section>`;
}
const asksPageHTML = () => `<div class="wide"><div class="head"><h1>받은 문의</h1></div><p class="tip">답장은 안경원이 남긴 연락처로 직접 해 주세요. 답장한 뒤 "답장했어요"를 눌러 두면 구분하기 쉽습니다.</p>${asksHTML(true)}</div>`;
async function saveAsk(id, patch) {
  const x = MK.asks.find((y) => y.id === id);
  if (!x) return;
  const before = { ...x };
  Object.assign(x, patch); askErr = "";
  paintMarket();
  if (demo) return;
  let error;
  try { ({ error } = await sb.from("inquiries").update(patch).eq("id", id)); } catch (e) { error = e; }
  if (!error) return;
  Object.assign(x, before); askErr = "저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요.";
  paintMarket();
}

/* 10. 영업 문구: 고른 판매처마다 보낼 글 (docs/agent/20261210_agent_plan_v3.md 3-6절) */
// 승인한 내용에 있는 사실만 쓰고, 도매가와 확인하지 않은 말은 넣지 않습니다.
function firstMessage(hello = "사장님") {
  const a = S.a, brand = DB.site.name || "", mat = { ti: "티타늄", tiall: "티타늄", ac: "아세테이트", mix: "아세테이트와 티타늄" }[a.material];
  const shape = SHAPES.find((x) => x[0] === a.shape && x[2])?.[1], kind = TYPES.find((x) => x[0] === a.type)?.[1] || "안경";
  const [, bridge] = size();
  return [`안녕하세요, ${hello}.${brand ? `${a.year ? ` ${a.year}년부터 안경을 만들고 있는` : ""} ${brand}입니다.` : a.year ? ` ${a.year}년부터 안경을 만들고 있습니다.` : ""}`,
    `${[mat, shape, kind].filter(Boolean).join(" ")} '${a.name || "새 제품"}'을 소개합니다.`,
    a.weight && a.lenses ? `무게는 ${a.lenses === "no" ? "렌즈 빼고" : "렌즈 포함"} ${a.weight}g${a.size ? `, 렌즈 폭은 ${size()[0]}mm, 코 다리는 ${bridge}mm` : ""}입니다.` : "",
    `샘플을 보내 드려도 될까요?${S.photo ? "" : " 자세한 내용은 함께 보내는 상세페이지에 있습니다."}`].filter(Boolean).join("\n");
}
// 온라인몰 입점 신청서에 붙여 넣을 소개 글: 브랜드 → 제품 → 특징 → 확인한 공급 조건
function mallMessage() {
  const a = S.a, f = aiFacts(), brand = DB.site.name;
  const good = [a.weight && a.lenses && `${a.lenses === "no" ? "렌즈를 뺀" : "렌즈를 포함한"} 무게 ${a.weight}g`, f["소재"] && `소재 ${f["소재"]}`, f["색상"] && `색상 ${f["색상"]}`].filter(Boolean);
  const deal = [["최소 주문", a.moq], ["납기", a.lead], ["샘플", a.sample]].filter(([k, v]) => v && v !== "ask" && f[k]).map(([k]) => `${k} ${f[k]}`);
  return [brand && `[브랜드] ${a.year ? `${a.year}년부터 안경을 만들고 있는 ` : ""}${brand}입니다.`, `[제품] ${a.name || "새 제품"}${a.origin === "ok" ? " (Made in Korea)" : ""}`,
    good.length && `[특징] ${good.join(" / ")}`, deal.length && `[공급 조건] ${deal.join(" / ")}`].filter(Boolean).join("\n");
}
const forMall = (x) => x.kind !== "optician"; // 안경원 말고는 입점 신청서용 글

/* 글과 함께 넣을 사진. 조사(docs/research/reference/20261214_sales_message_images_v1.md): 첫 연락은 짧은 글에 사진 1~2장,
   카탈로그는 첨부나 링크 하나. 패션몰은 착용 사진을, 안경 전문·종합몰은 제품 정면 사진을 앞에 둡니다. AI 없이 정해진 규칙으로 고릅니다. */
function pitchImages(x) {
  const front = S.photo || sampleOf(), worn = S.extra.find((e) => e.kind === "wear")?.src || (DB.shots || [])[0];
  const pics = [front && { src: front, name: "제품 정면 사진", file: "product_front.jpg" }, worn && { src: worn, name: "착용 사진", file: "wearing.jpg", ai: !S.extra.some((e) => e.kind === "wear") }].filter(Boolean);
  if (KIND_GROUP[x.kind] === "fashion") pics.reverse();
  return pics.slice(0, 2);
}
function pitchImagesHTML(x) {
  const pics = pitchImages(x);
  if (!pics.length) return "";
  const where = x.send ? "안경원 웹으로 보낼 때는 사진이 함께 가지 않습니다. 문자나 메일로 보낼 때 본문에 넣어 주세요." : forMall(x) ? "입점 신청서의 사진 칸에 올려 주세요." : "메일 본문(글 바로 아래)에 넣어 주세요. 메신저라면 사진 한 장만 먼저 보내세요.";
  return `<div class="pt-pics"><h3>글과 함께 넣을 사진 <small>${pics.length}장</small></h3><ul>${pics.map((p, i) => `<li><img src="${esc(p.src)}" alt="${esc(p.name)}"><div><b>${i + 1}. ${esc(p.name)}</b>${p.ai ? `<small>AI로 만든 착용 사진입니다. 받는 분께도 알려 주세요.</small>` : ""}<a class="link" href="${esc(p.src)}" download="${p.file}" target="_blank" rel="noopener">사진 받기</a></div></li>`).join("")}</ul>
    <p>${where} 상세페이지는 오른쪽에서 링크나 PDF로 받아 함께 보내 주세요.</p></div>`;
}
function startMarket() {
  const full = $("#full");
  full.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mk]");
    if (!b) return;
    const { mk, id } = b.dataset;
    if (mk === "retry") { MK.state = "idle"; paintMarket(); loadMarket(true); }
    if (mk === "digest") digestAsks();
    if (mk === "tab") { askTab = id; askOpen = ""; paintMarket(); document.querySelector(`[data-mk="tab"][data-id="${id}"]`)?.focus(); }
    if (mk === "reply") { const x = MK.asks.find((y) => y.id === id), now = new Date().toISOString(); if (x) saveAsk(id, { seen_at: x.seen_at || now, replied_at: x.replied_at ? null : now }); }
  });
  // 문의를 펼치면 확인한 것으로 표시합니다
  full.addEventListener("toggle", (e) => {
    const id = e.target.dataset?.ask;
    if (!id || !e.target.isConnected) return;
    if (e.target.open) { askOpen = id; const x = MK.asks.find((y) => y.id === id); if (x && !x.seen_at) saveAsk(id, { seen_at: new Date().toISOString() }); }
    else if (askOpen === id) askOpen = "";
  }, true);
}
