// 안경원과 주고받기: 제안 보내기(내보내기 화면)와 받은 문의. 표와 권한은 apps/server/sql/proposals_v1.sql에 있습니다.
// 남이 적은 글(안경원 이름, 문의)을 보여 주므로 화면에 넣을 때 모두 esc()를 거칩니다.
const NO_MARKET = { state: "idle", shops: [], sent: [], asks: [], at: 0 }; // state: idle, wait, ok, none(표 없음), fail
let MK = { ...NO_MARKET };
let askTab = "all", askOpen = "", askErr = "";
let to = { key: "", picked: [], msg: null, busy: false, note: "", bad: false }; // 내보내기 화면에서 고르고 적던 것

// 예시 화면(?screen=)에서 쓰는 지어낸 값: docs/research/data/20261211_demo_optical_shops_v1.csv
const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
const demoMarket = () => ({ state: "ok", at: Infinity,
  shops: [["s1", "담빛안경원", "동네 A", ["middle"], "high", ["fit", "material"]], ["s2", "솔결안경", "동네 B", ["young", "middle"], "mid", ["design"]], ["s3", "오름안경원", "동네 C", ["senior"], "mid", ["fit"]]].map(([id, name, area, ages, price, styles]) => ({ id, name, area, ages, price, styles })),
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
    sb.from("shops").select("id,name,area,ages,price,styles").order("name").limit(200),
    sb.from("proposals").select("id,shop_id,item_key,seen_at").eq("maker_id", id),
    sb.from("inquiries").select("id,shop_id,item_key,item,color,message,contact,created_at,seen_at,replied_at,shops(name,area)").eq("maker_id", id).order("created_at", { ascending: false }).limit(200),
  ]).catch((error) => [{ error }, {}, {}]);
  if (USER?.id !== id || MK !== now) return; // 묻는 사이에 로그아웃함
  const e = shops.error || sent.error || asks.error;
  // PGRST205·42P01: 표가 아직 없음
  MK = e ? { ...MK, state: ["PGRST205", "42P01"].includes(e.code) ? "none" : "fail", at: Date.now() }
    : { state: "ok", at: Date.now(), shops: shops.data.filter((x) => x.id !== id), sent: sent.data, asks: asks.data };
  paintMarket();
}
function clearMarket() { MK = { ...NO_MARKET }; askOpen = askErr = ""; to = { key: "", picked: [], msg: null, busy: false, note: "", bad: false }; }
// 전체를 다시 그리면 적던 글이 사라지므로, 이 파일이 맡은 칸만 다시 그립니다.
function paintMarket() {
  const send = $("#propose"), asks = $("#asks");
  if (send) send.outerHTML = proposeHTML();
  if (asks) asks.outerHTML = asksHTML(asks.dataset.page === "1");
  const tab = document.querySelector('.side [data-look="asks"]');
  if (tab) tab.innerHTML = asksLabel();
}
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

/* 안경원에 제안 보내기 */
// 승인한 내용에 있는 사실만 쓰고, 도매가와 확인하지 않은 말은 넣지 않습니다.
function firstMessage() {
  const a = S.a, brand = DB.site.name || "", mat = { ti: "티타늄", tiall: "티타늄", ac: "아세테이트", mix: "아세테이트와 티타늄" }[a.material];
  const shape = SHAPES.find((x) => x[0] === a.shape && x[2])?.[1], kind = TYPES.find((x) => x[0] === a.type)?.[1] || "안경";
  const [, bridge] = size();
  return [`안녕하세요, 사장님.${a.year ? ` ${a.year}년부터 안경을 만들고 있는` : ""} ${brand}입니다.`,
    `${[mat, shape, kind].filter(Boolean).join(" ")} '${a.name || "새 제품"}'을 소개합니다.`,
    a.weight && a.lenses ? `무게는 ${a.lenses === "no" ? "렌즈 빼고" : "렌즈 포함"} ${a.weight}g${a.size ? `, 렌즈 폭은 ${size()[0]}mm, 코 다리는 ${bridge}mm` : ""}입니다.` : "",
    `샘플을 보내 드려도 될까요?${S.photo ? "" : " 자세한 내용은 함께 보내는 상세페이지에 있습니다."}`].filter(Boolean).join("\n");
}
const itemKey = () => S.id || "";
const shopLine = (x) => [x.area, (x.ages || []).map((k) => label(TARGETS, k)).filter(Boolean).join(", "), x.price && label(PRICES, x.price)].filter(Boolean).join(" · ");
// 안경원 추천: 판매처 추천에서 고른 조건(가격대·나이대·스타일)과 안경원이 적은 매장 정보를 견주어, 가입한 곳 전체를 맞는 순서로 보여 줍니다.
function rankShops() {
  const w = wants();
  return MK.shops.map((x) => {
    const why = [], st = w.style.filter((k) => (x.styles || []).includes(k));
    if (x.price === w.price) why.push(`가격대 ${label(PRICES, w.price)}`);
    if ((x.ages || []).includes(w.age)) why.push(`${label(TARGETS, w.age)} 손님`);
    if (st.length) why.push(`${st.map((k) => label(STYLES, k)).join(", ")} 중시`);
    return { ...x, why };
  }).sort((a, b) => b.why.length - a.why.length || a.name.localeCompare(b.name, "ko"));
}
const sentTo = (id) => itemKey() && MK.sent.find((p) => p.shop_id === id && p.item_key === itemKey());
function proposeHTML() {
  if (to.key !== pageKey()) to = { ...to, key: pageKey(), picked: [], msg: null, note: "", bad: false }; // 제품이나 내용이 바뀌면 글을 새로 씀
  const wrap = (body) => `<section class="propose" id="propose" aria-labelledby="pr-t"><h2 id="pr-t">안경원 추천과 제안 보내기</h2>${body}</section>`;
  if (["fashion", "general"].includes(S.kind)) return wrap(`<p>지금 유형은 온라인몰용입니다. 안경원에는 '안경 전문' 유형으로 만든 상세페이지만 보냅니다.</p><p class="acts"><button type="button" class="sub" data-do="type">유형 바꾸기</button></p>`);
  if (MK.state !== "ok") return wrap(`<p>${marketNote()}</p>${retryHTML()}`);
  if (!DB.site.name) return wrap(`<p>안경원이 누가 보냈는지 알 수 있게 브랜드 이름을 먼저 적어 주세요.</p><p class="acts"><button type="button" class="sub" data-do="brand">브랜드 정보 적기</button></p>`);
  if (!MK.shops.length) return wrap("<p>아직 제안을 받을 안경원이 없습니다. 안경원이 매장 정보를 적으면 여기에 나옵니다.</p>");
  const rows = rankShops().map((x) => {
    const p = sentTo(x.id), asked = p && MK.asks.some((q) => q.shop_id === x.id && q.item_key === itemKey());
    const fit = x.why.length ? `<small class="pr-why">맞는 점: ${esc(x.why.join(" · "))}</small>` : "";
    return `<li><label><input type="checkbox" data-shopid="${esc(x.id)}"${p ? " disabled" : ""}${to.picked.includes(x.id) ? " checked" : ""}><span><b>${esc(x.name)}</b><small>${esc(shopLine(x))}</small>${fit}</span>${p ? `<span class="state">${asked ? "문의 옴" : p.seen_at ? "제안을 봄" : "보냄"}</span>` : x.why.length ? `<span class="state info">맞는 점 ${x.why.length}개</span>` : ""}</label></li>`;
  }).join("");
  const n = to.picked.length;
  return wrap(`<p>안경원 웹에 가입한 안경원을 판매처 추천에서 고른 조건(가격대·나이대·스타일)에 맞는 순서로 보여 줍니다. 고른 안경원의 '받은 제안'에 나타나며, 한 번 보낸 제안은 고치거나 취소할 수 없습니다.</p>
    <ul class="pr-shops">${rows}</ul>
    <label class="pr-msg" for="pr-msg">보낼 글</label><textarea id="pr-msg" rows="6" maxlength="600">${esc(to.msg ?? firstMessage())}</textarea>
    ${S.photo ? `<p class="caution">직접 올린 사진이 있는 상세페이지는 아직 함께 보낼 수 없어 글만 갑니다.</p>` : `<p class="pr-hint">승인한 상세페이지 링크가 함께 갑니다.</p>`}
    ${to.note ? `<p class="${to.bad ? "error" : "pr-ok"}" role="status">${esc(to.note)}</p>` : ""}
    <p class="acts"><button type="button" class="main" data-mk="send"${n && !to.busy ? "" : " disabled"}>${to.busy ? "보내는 중" : n ? `${n}곳에 보내기` : "안경원을 골라 주세요"}</button></p>`);
}
async function sendProposals() {
  const msg = (to.msg ?? firstMessage()).trim(), picked = to.picked.filter((id) => !sentTo(id) && MK.shops.some((x) => x.id === id));
  if (to.busy || !picked.length || !approved()) return;
  if (!msg) { to.note = "보낼 글을 적어 주세요."; to.bad = true; return paintMarket(); }
  const names = MK.shops.filter((x) => picked.includes(x.id)).map((x) => x.name);
  if (!confirm(`${names.join(", ")}에 제안을 보낼까요? 보낸 뒤에는 취소할 수 없습니다.`)) return;
  const item = S, me = USER?.id;
  if (!S.id) { S.id = crypto.randomUUID(); save(); } // 같은 제품을 두 번 보내지 않게 하는 번호
  const base = { brand: DB.site.name.slice(0, 60), item_key: S.id, item: (S.a.name || "이름 없는 제품").slice(0, 80), message: msg, link: S.photo ? "" : shareLink() };
  const done = [], failed = [];
  to.busy = true; to.note = ""; to.msg = msg; paintMarket();
  for (const shop_id of picked) {
    let error = null;
    if (!demo) try { ({ error } = await sb.from("proposals").insert({ ...base, shop_id })); } catch (e) { error = e; }
    if (USER?.id !== me) return; // 보내는 사이에 로그아웃함. 남은 곳에는 보내지 않음
    if (error && error.code !== "23505") { failed.push(shop_id); continue; } // 23505: 이미 보냄
    done.push(shop_id); MK.sent.push({ shop_id, item_key: base.item_key, seen_at: null });
  }
  to.busy = false;
  if (S !== item) return paintMarket();
  to.picked = failed; to.bad = failed.length > 0;
  to.note = [done.length && `${done.length}곳에 보냈습니다.${demo ? " (예시 화면이라 실제로 가지는 않습니다)" : ""}`, failed.length && `${failed.length}곳에는 보내지 못했습니다. 다시 눌러 주세요.`].filter(Boolean).join(" ");
  paintMarket();
}

function startMarket() {
  const full = $("#full");
  full.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mk]");
    if (!b) return;
    const { mk, id } = b.dataset;
    if (mk === "send") sendProposals();
    if (mk === "retry") { MK.state = "idle"; paintMarket(); loadMarket(true); }
    if (mk === "tab") { askTab = id; askOpen = ""; paintMarket(); document.querySelector(`[data-mk="tab"][data-id="${id}"]`)?.focus(); }
    if (mk === "reply") { const x = MK.asks.find((y) => y.id === id), now = new Date().toISOString(); if (x) saveAsk(id, { seen_at: x.seen_at || now, replied_at: x.replied_at ? null : now }); }
  });
  full.addEventListener("change", (e) => {
    const id = e.target.dataset.shopid;
    if (!id) return;
    to.picked = e.target.checked ? [...to.picked, id] : to.picked.filter((x) => x !== id);
    to.note = "";
    paintMarket(); document.querySelector(`[data-shopid="${id}"]`)?.focus();
  });
  full.addEventListener("input", (e) => { if (e.target.id === "pr-msg") to.msg = e.target.value; });
  // 문의를 펼치면 확인한 것으로 표시합니다
  full.addEventListener("toggle", (e) => {
    const id = e.target.dataset?.ask;
    if (!id || !e.target.isConnected) return;
    if (e.target.open) { askOpen = id; const x = MK.asks.find((y) => y.id === id); if (x && !x.seen_at) saveAsk(id, { seen_at: new Date().toISOString() }); }
    else if (askOpen === id) askOpen = "";
  }, true);
}
