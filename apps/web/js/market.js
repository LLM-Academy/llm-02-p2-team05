// 안경원과 주고받기: 제안 보내기(내보내기 화면)와 받은 문의. 표와 권한은 apps/server/sql/proposals_v1.sql에 있습니다.
// 남이 적은 글(안경원 이름, 문의)을 보여 주므로 화면에 넣을 때 모두 esc()를 거칩니다.
const NO_MARKET = { state: "idle", shops: [], sent: [], asks: [], at: 0 }; // state: idle, wait, ok, none(표 없음), fail
let MK = { ...NO_MARKET };
let askTab = "all", askOpen = "", askErr = "";
const NO_PITCH = { at: "", ask: "", busy: "", bad: {} }; // 내보내기 화면. at: 보고 있는 판매처, ask: "보낼까요?"를 물은 곳, busy: 보내는 중인 곳, bad: 곳마다 실패한 까닭
let pt = { ...NO_PITCH };

// 예시 화면(?screen=)에서 쓰는 지어낸 값: docs/research/data/20261211_demo_optical_shops_v1.csv
const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
const demoMarket = () => ({ state: "ok", at: Infinity,
  shops: [["s1", "담빛안경원", "동네 A", ["middle"], "high"], ["s2", "솔결안경", "동네 B", ["young", "middle"], "mid"], ["s3", "오름안경원", "동네 C", ["senior"], "mid"]].map(([id, name, area, ages, price]) => ({ id, name, area, ages, price })),
  sent: [],
  asks: [
    { id: "a1", shop_id: "s1", shops: { name: "담빛안경원", area: "동네 A" }, item: "무영 M-07", color: "검정", message: "샘플 1장을 먼저 보고 싶습니다.", contact: "010-0000-0000", created_at: ago(2), seen_at: null, replied_at: null },
    { id: "a2", shop_id: "s2", shops: { name: "솔결안경", area: "동네 B" }, item: "무영 B-12", color: "", message: "", contact: "shop@example.com", created_at: ago(30), seen_at: ago(20), replied_at: ago(20) },
  ] });

// 로그인한 사람이 바뀌거나 관련 화면을 열 때 부릅니다. 30초 안에는 다시 묻지 않습니다.
async function loadMarket(force) {
  if (demo) { if (MK.state !== "ok") MK = demoMarket(); return; }
  if (!sb || !USER || role() !== "maker" || MK.state === "wait" || (!force && Date.now() - MK.at < 3e4)) return;
  const id = USER.id, now = { ...MK, state: "wait" };
  MK = now;
  const [shops, sent, asks] = await Promise.all([
    sb.from("shops").select("id,name,area,ages,price").order("name").limit(200),
    sb.from("proposals").select("id,shop_id,item_key,message,seen_at").eq("maker_id", id),
    sb.from("inquiries").select("id,shop_id,item_key,item,color,message,contact,created_at,seen_at,replied_at,shops(name,area)").eq("maker_id", id).order("created_at", { ascending: false }).limit(200),
  ]).catch((error) => [{ error }, {}, {}]);
  if (USER?.id !== id || MK !== now) return; // 묻는 사이에 로그아웃함
  const e = shops.error || sent.error || asks.error;
  // PGRST205·42P01: 표가 아직 없음
  MK = e ? { ...MK, state: ["PGRST205", "42P01"].includes(e.code) ? "none" : "fail", at: Date.now() }
    : { state: "ok", at: Date.now(), shops: shops.data.filter((x) => x.id !== id), sent: sent.data, asks: asks.data };
  if (!view && S.step === "shop") return render(); // 판매처 고르기는 안경원 목록을 받아야 그릴 수 있음
  paintPitch();
  paintMarket();
}
function clearMarket() { MK = { ...NO_MARKET }; askOpen = askErr = ""; pt = { ...NO_PITCH }; }
// 전체를 다시 그리면 적던 글이 사라지므로, 이 파일이 맡은 칸만 다시 그립니다.
function paintMarket() {
  const asks = $("#asks");
  if (asks) asks.outerHTML = asksHTML(asks.dataset.page === "1");
  const tab = document.querySelector('.side [data-look="asks"] > span');
  if (tab) tab.innerHTML = asksLabel();
}
const marketWaiting = () => !!(sb && USER && !demo && role() === "maker" && ["idle", "wait"].includes(MK.state)); // 안경원 목록을 아직 못 받음
const marketNote = () => ({ none: "안경원과 주고받는 기능을 준비하고 있습니다.", fail: "불러오지 못했습니다. 인터넷 연결을 확인해 주세요.", wait: "불러오는 중입니다.", idle: authOn ? "불러오는 중입니다." : "로그인 설정이 없어 예시 화면에서만 볼 수 있습니다." })[MK.state];
const retryHTML = () => (MK.state === "fail" ? `<p class="acts"><button type="button" class="sub" data-mk="retry">다시 시도</button></p>` : "");

/* 받은 문의 */
const newAsks = () => MK.asks.filter((x) => !x.seen_at).length;
const asksLabel = () => `받은 문의${newAsks() ? ` <em class="ask-n">${newAsks()}<span class="sr">개 새 문의</span></em>` : ""}`;
const askState = (x) => (x.replied_at ? "done" : x.seen_at ? "seen" : "new");
const ASK_STATE = { new: "새 문의", seen: "답장 전", done: "답장함" };
function contactHTML(text) {
  const t = String(text).trim(), tel = t.replace(/[^0-9+]/g, "");
  if (/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(t)) return `<a href="mailto:${esc(t)}">${esc(t)}</a>`;
  return /^[0-9+()\s-]+$/.test(t) && tel.length >= 8 ? `<a href="tel:${esc(tel)}">${esc(t)}</a>` : esc(t);
}
const dayText = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("ko-KR", { month: "long", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };
function asksHTML(page = false) {
  const n = newAsks(), count = (k) => MK.asks.filter((x) => askState(x) === k).length;
  const list = page && askTab !== "all" ? MK.asks.filter((x) => askState(x) === askTab || x.id === askOpen) : page ? MK.asks : MK.asks.slice(0, 3);
  const row = (x) => {
    const st = askState(x), name = x.shops?.name || "안경원", want = x.message || "샘플을 보고 싶습니다.";
    return `<li class="${st === "new" ? "new" : ""}"><details data-ask="${esc(x.id)}"${askOpen === x.id ? " open" : ""}><summary><span class="ask-av" aria-hidden="true">${esc([...name][0])}</span><span class="ask-who"><b>${esc(name)}</b><small>${x.shops?.area ? `<span class="ask-where">${esc(x.shops.area)} · </span>` : ""}${esc(x.item)}</small><span class="ask-peek">${esc(want)}</span></span><span class="ask-when">${dayText(x.created_at)}</span><span class="state${st === "done" ? "" : " info"}">${ASK_STATE[st]}</span></summary>
      <div class="ask-body"><p>${esc(want)}</p>${x.color ? `<p>보고 싶은 색: ${esc(x.color)}</p>` : ""}<p class="ask-mail">답장할 곳: ${contactHTML(x.contact)}</p><p class="acts"><button type="button" class="${st === "done" ? "sub" : "main"}" data-mk="reply" data-id="${esc(x.id)}">${st === "done" ? "답장 전으로 되돌리기" : "답장했어요"}</button></p></div></details></li>`;
  };
  const none = (title, text) => `<div class="ask-none"><span class="ask-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg></span><b>${title}</b>${text ? `<p>${text}</p>` : ""}</div>`;
  const tabs = page && MK.asks.length ? `<div class="ask-tabs bf-chips" role="group" aria-label="나눠 보기">${[["all", "전체", MK.asks.length], ...["new", "seen", "done"].map((k) => [k, ASK_STATE[k], count(k)])].map(([k, t, c]) => `<button type="button" data-mk="tab" data-id="${k}" aria-pressed="${askTab === k}">${t} ${c}</button>`).join("")}</div>` : "";
  const body = list.length ? `<ul class="ask-list">${list.map(row).join("")}</ul>`
    : MK.asks.length ? none(`${ASK_STATE[askTab]} 문의가 없습니다`)
    : MK.state === "ok" ? none("아직 받은 문의가 없습니다", "내보내기 화면에서 안경원에 제안을 보내면, 샘플 문의가 여기에 쌓입니다.")
    : none("아직 받은 문의가 없습니다", marketNote());
  return `<section class="asks" id="asks" data-page="${page ? 1 : 0}" aria-labelledby="asks-t"><div class="asks-head"><h2 id="asks-t">${page ? "샘플 문의" : "받은 문의"}${n ? ` <em>${n}</em>` : ""}</h2>${!page && MK.asks.length ? `<button type="button" class="link" data-look="asks">전체 보기</button>` : "<p>안경원이 보낸 샘플 문의</p>"}</div>
    ${tabs}${askErr ? `<p class="error" role="alert">${esc(askErr)}</p>` : ""}${body}${retryHTML()}</section>`;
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
const itemKey = () => S.id || "";
const sentTo = (id) => itemKey() && MK.sent.find((p) => p.shop_id === id && p.item_key === itemKey());
// 온라인몰 입점 신청서에 붙여 넣을 소개 글: 브랜드 → 제품 → 특징 → 확인한 공급 조건
function mallMessage() {
  const a = S.a, f = aiFacts(), brand = DB.site.name;
  const good = [a.weight && a.lenses && `${a.lenses === "no" ? "렌즈를 뺀" : "렌즈를 포함한"} 무게 ${a.weight}g`, f["소재"] && `소재 ${f["소재"]}`, f["색상"] && `색상 ${f["색상"]}`].filter(Boolean);
  const deal = [["최소 주문", a.moq], ["납기", a.lead], ["샘플", a.sample]].filter(([k, v]) => v && v !== "ask" && f[k]).map(([k]) => `${k} ${f[k]}`);
  return [brand && `[브랜드] ${a.year ? `${a.year}년부터 안경을 만들고 있는 ` : ""}${brand}입니다.`, `[제품] ${a.name || "새 제품"}${a.origin === "ok" ? " (Made in Korea)" : ""}`,
    good.length && `[특징] ${good.join(" / ")}`, deal.length && `[공급 조건] ${deal.join(" / ")}`].filter(Boolean).join("\n");
}
// 9번에서 고른 곳. 고르지 않고 넘어왔으면 어디에나 쓸 글 하나만 보여 줍니다.
function pitchShops() {
  const real = MK.shops.map((x) => ({ ...x, kind: "optician", what: ["안경원", x.area].filter(Boolean).join(" · "), send: true })), all = [...real, ...MALLS];
  const got = (S.shops || []).map((id) => all.find((x) => x.id === id)).filter(Boolean);
  return got.length ? got : [{ id: "any", kind: S.kind }];
}
const pitchNow = (list = pitchShops()) => list.find((x) => x.id === pt.at) || list[0];
const forMall = (x) => ["fashion", "general"].includes(x.kind);
const pitchFirst = (x) => (forMall(x) ? mallMessage() : firstMessage(x.id === "any" ? "사장님" : `${x.name} ${x.send ? "사장님" : "담당자님"}`));
// 고친 글은 제품에 저장합니다(S.pitch). 홍보물이나 유형이 바뀌면 사실이 달라질 수 있어 처음 글부터 다시 씁니다.
const pitchKey = (p = S) => JSON.stringify([pageKey(p), p.kind]);
const pitchOwn = (id) => (S.pitch?.key === pitchKey() ? S.pitch.text[id] : undefined);
const pitchCheck = (id, p = S) => (p.pitch?.key === pitchKey(p) ? p.pitch.check?.[id] : undefined);
const pitchText = (x) => pitchOwn(x.id) ?? pitchFirst(x);
function setPitch(id, text, p = S, check) {
  if (p.pitch?.key !== pitchKey(p)) p.pitch = { key: pitchKey(p), text: {}, check: {} };
  p.pitch.check ||= {};
  if (text === undefined) { delete p.pitch.text[id]; delete p.pitch.check[id]; }
  else {
    p.pitch.text[id] = text;
    if (check === undefined) delete p.pitch.check[id];
    else p.pitch.check[id] = { dropped: check.dropped || [], checked: check.checked !== false };
  }
}
const sentState = (x) => { const p = x.send && sentTo(x.id); return p && (MK.asks.some((q) => q.shop_id === x.id && q.item_key === itemKey()) ? "문의 옴" : p.seen_at ? "제안을 봄" : "보냄"); };
// 전체를 다시 그리되, 글을 적던 중이면 커서 자리를 지킵니다.
function paintPitch() {
  if (view || S.step !== "share") return;
  const t = $("#pt-text"), at = document.activeElement === t && t ? [t.selectionStart, t.selectionEnd] : null;
  render();
  if (at && $("#pt-text")) { $("#pt-text").focus(); $("#pt-text").setSelectionRange(...at); }
}
/* 글과 함께 넣을 사진. 조사(docs/research/reference/20261214_sales_message_images_v1.md): 첫 연락은 짧은 글에 사진 1~2장,
   카탈로그는 첨부나 링크 하나. 패션몰은 착용 사진을, 안경 전문·종합몰은 제품 정면 사진을 앞에 둡니다. AI 없이 정해진 규칙으로 고릅니다. */
function pitchImages(x) {
  const front = S.photo || sampleOf(), worn = S.extra.find((e) => e.kind === "wear")?.src || (DB.shots || [])[0];
  const pics = [front && { src: front, name: "제품 정면 사진", file: "product_front.jpg" }, worn && { src: worn, name: "착용 사진", file: "wearing.jpg", ai: !S.extra.some((e) => e.kind === "wear") }].filter(Boolean);
  if (x.kind === "fashion") pics.reverse();
  return pics.slice(0, 2);
}
function pitchImagesHTML(x) {
  const pics = pitchImages(x);
  if (!pics.length) return "";
  const where = x.send ? "안경원 웹으로 보낼 때는 사진이 함께 가지 않습니다. 문자나 메일로 보낼 때 본문에 넣어 주세요." : forMall(x) ? "입점 신청서의 사진 칸에 올려 주세요." : "메일 본문(글 바로 아래)에 넣어 주세요. 메신저라면 사진 한 장만 먼저 보내세요.";
  return `<div class="pt-pics"><h3>글과 함께 넣을 사진 <small>${pics.length}장</small></h3><ul>${pics.map((p, i) => `<li><img src="${esc(p.src)}" alt="${esc(p.name)}"><div><b>${i + 1}. ${esc(p.name)}</b>${p.ai ? `<small>AI로 만든 착용 사진입니다. 받는 분께도 알려 주세요.</small>` : ""}<a class="link" href="${esc(p.src)}" download="${p.file}" target="_blank" rel="noopener">사진 받기</a></div></li>`).join("")}</ul>
    <p>${where} 카탈로그는 오른쪽 PDF를 첨부하거나 링크로 보내 주세요.</p></div>`;
}
function pitchTextHTML(list) {
  if (marketWaiting()) return busyHTML("고른 판매처를 불러오고 있습니다.");
  const x = pitchNow(list), id = esc(x.id), mall = forMall(x), st = sentState(x), any = x.id === "any", busy = pt.busy === x.id, writing = AI.busy.msg === x.id;
  const text = (st && sentTo(x.id).message) || pitchText(x), lost = !["ok", "idle"].includes(MK.state) && (S.shops || []).some((k) => !list.some((y) => y.id === k));
  const tabs = list.length > 1 ? `<div class="pt-tabs" role="group" aria-label="판매처">${list.map((y) => { const now = sentState(y); return `<button type="button" class="pt-tab" data-mk="pt-at" data-id="${esc(y.id)}" aria-pressed="${y.id === x.id}"><b>${esc(y.name)}</b><small>${esc(y.what)}</small><span class="state${now ? " share" : ""}">${y.send ? now || "보내기 전" : "직접 보냄"}</span></button>`; }).join("")}</div>` : "";
  const how = x.send ? (S.photo ? "안경원 웹의 '받은 제안'에 글만 올라갑니다. 직접 올린 사진이 있는 상세페이지는 아직 함께 보낼 수 없습니다." : "안경원 웹의 '받은 제안'에 글과 상세페이지 링크가 함께 올라갑니다.")
    : mall ? "글을 복사해 입점 신청서에 붙여 넣고, PDF를 함께 올려 주세요." : "글을 복사해 문자나 메일에 붙여 넣고, 링크나 PDF를 함께 보내 주세요.";
  const edits = `${pitchOwn(x.id) !== undefined ? `<button type="button" class="link" data-mk="pt-reset" data-id="${id}">처음 글로 되돌리기</button>` : ""}${AI.text ? `<button type="button" class="link" data-ai="msg:${id}">AI로 다시 쓰기</button>` : ""}`;
  const acts = st ? `<p class="pt-ok" role="status">${esc(x.name)}의 '받은 제안'에 올렸습니다.${demo ? " 예시 화면이라 실제로 가지는 않습니다." : ""} 문의가 오면 '받은 문의'에 나옵니다.</p>`
    : x.send && !DB.site.name ? `<div class="pt-sure"><p>안경원이 누가 보냈는지 알 수 있게 브랜드 이름을 먼저 적어 주세요.</p><p class="acts"><button type="button" class="main" data-do="brand">브랜드 정보 적기</button></p></div>`
    : pt.ask === x.id ? `<div class="pt-sure" role="alert"><p><b>${esc(x.name)}에 보낼까요?</b> 보낸 뒤에는 고치거나 취소할 수 없습니다.</p><p class="acts"><button type="button" class="sub" data-mk="pt-no" data-id="${id}">취소</button><button type="button" class="main" data-mk="pt-send" data-id="${id}">네, 보냅니다</button></p></div>`
    : `<p class="acts">${busy ? "" : edits}${x.send ? `<button type="button" class="sub" data-mk="pt-copy">글 복사하기</button><button type="button" class="main" data-mk="pt-ask" data-id="${id}"${busy ? " disabled" : ""}>${busy ? "보내는 중" : `${esc(x.name)}에 보내기`}</button>` : `<button type="button" class="main" data-mk="pt-copy">글 복사하기</button>`}</p>`;
  return `${tabs}<div class="pt-body">${lost ? `<p class="error" role="alert">고른 안경원을 보여 드리지 못했습니다. ${marketNote()}</p>${retryHTML()}` : ""}
    <h2><label for="pt-text">${any ? "보낼 글" : `${esc(x.name)}에 보낼 글`}</label><small>${mall ? "입점 신청서용 소개 글" : "샘플 제안 메시지"}</small></h2>
    ${writing ? busyHTML("AI가 보낼 글을 쓰고 있습니다.") : `<textarea id="pt-text" data-id="${id}" rows="7"${x.send ? ' maxlength="600"' : ""}${st || busy || pt.ask === x.id ? " readonly" : ""}>${esc(text)}</textarea>
    <p class="pt-info"><span>승인한 홍보물에 있는 사실만 썼습니다. 도매가는 넣지 않습니다.</span><span id="pt-n">${text.length}자</span></p>
    ${checkNote(pitchCheck(x.id))}${pitchImagesHTML(x)}<p class="pt-how">${how}</p>${pt.bad[x.id] ? `<p class="error" role="alert">${esc(pt.bad[x.id])}</p>` : ""}${st ? "" : errHTML("msg")}${acts}`}</div>`;
}
async function sendPitch(id) {
  const x = pitchShops().find((y) => y.id === id), item = S, me = USER?.id, msg = x ? pitchText(x).trim() : "";
  if (pt.busy || !x?.send || sentTo(id) || !approved() || !DB.site.name) return;
  pt.ask = ""; delete pt.bad[id];
  if (!msg || msg.length > 600) { pt.bad[id] = msg ? `글은 600자까지 보낼 수 있습니다. 지금은 ${msg.length}자입니다.` : "보낼 글을 적어 주세요."; return paintPitch(); }
  if (!S.id) { S.id = crypto.randomUUID(); save(); } // 같은 제품을 두 번 보내지 않게 하는 번호
  const row = { shop_id: id, brand: DB.site.name.slice(0, 60), item_key: S.id, item: (S.a.name || "이름 없는 제품").slice(0, 80), message: msg, link: S.photo ? "" : shareLink() };
  let error = null;
  pt.busy = id; paintPitch();
  if (!demo) try { ({ error } = await sb.from("proposals").insert(row)); } catch (e) { error = e; }
  if (USER?.id !== me) return; // 보내는 사이에 로그아웃함
  pt.busy = "";
  const before = error?.code === "23505"; // 전에 이미 보냄. 그때 보낸 글은 목록을 다시 받아야 압니다
  if (error && !before) pt.bad[id] = "보내지 못했습니다. 잠시 뒤 다시 눌러 주세요.";
  else MK.sent.push({ shop_id: id, item_key: row.item_key, message: before ? "" : msg, seen_at: null });
  if (S === item) paintPitch();
  if (before) loadMarket(true);
}

function startMarket() {
  const full = $("#full");
  full.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mk]");
    if (!b) return;
    const { mk, id } = b.dataset;
    if (mk === "pt-copy") copy($("#pt-text").value, b);
    if (mk === "pt-send") sendPitch(id);
    if (["pt-at", "pt-ask", "pt-no", "pt-reset"].includes(mk)) {
      if (mk === "pt-at") pt.at = id;
      if (mk === "pt-reset") setPitch(id);
      pt.ask = mk === "pt-ask" ? id : "";
      delete pt.bad[id]; AI.err.msg = "";
      render();
      [...document.querySelectorAll("[data-mk]")].find((x) => x.dataset.id === id && x.dataset.mk === { "pt-at": "pt-at", "pt-ask": "pt-no", "pt-no": "pt-ask" }[mk])?.focus();
    }
    if (mk === "retry") { MK.state = "idle"; paintPitch(); paintMarket(); loadMarket(true); }
    if (mk === "tab") { askTab = id; askOpen = ""; paintMarket(); document.querySelector(`[data-mk="tab"][data-id="${id}"]`)?.focus(); }
    if (mk === "reply") { const x = MK.asks.find((y) => y.id === id), now = new Date().toISOString(); if (x) saveAsk(id, { seen_at: x.seen_at || now, replied_at: x.replied_at ? null : now }); }
  });
  full.addEventListener("input", (e) => { if (e.target.id === "pt-text") { setPitch(e.target.dataset.id, e.target.value); $("#pt-n").textContent = e.target.value.length + "자"; } });
  full.addEventListener("change", (e) => { if (e.target.id === "pt-text") save(); });
  // 문의를 펼치면 확인한 것으로 표시합니다
  full.addEventListener("toggle", (e) => {
    const id = e.target.dataset?.ask;
    if (!id || !e.target.isConnected) return;
    if (e.target.open) { askOpen = id; const x = MK.asks.find((y) => y.id === id); if (x && !x.seen_at) saveAsk(id, { seen_at: new Date().toISOString() }); }
    else if (askOpen === id) askOpen = "";
  }, true);
}
