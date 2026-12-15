// 보내기: 승인한 제품을 하나 또는 여러 개 골라 판매처마다 글과 파일을 준비합니다. 제품마다 하는 "만들기"와 따로입니다.
// 준비하던 것은 DB.send, 보낸 기록은 DB.sent에 남습니다. 제품은 번호(p.id)로 적어 둡니다.
// 안경원 웹의 안경원(send: true)에는 proposals 표로 바로 보내고, 다른 판매처는 글과 파일을 받아 대표님이 직접 보냅니다.
const SF_STEPS = ["보낼 제품", "판매처 고르기", "보낼 글 확인", "보내기"];
const SF_MAX = 600; // proposals.message의 글자 수
let sfBusy = false, buyerBack = false; // buyerBack: 보내기에서 "받는 분 화면"을 연 상태
const sfNew = (goods = [], at = 1) => ({ at, goods: goods.map(mlId), cat: false, shops: {}, text: {}, cur: "", one: at > 1, sent: false, bad: {} });
const sfReady = () => goodsList().map(([p]) => p).filter((p) => kvOks(p).length);
const sfItem = (id) => DB.items.find((p) => p.id === id);
const sfGoods = () => DB.send.goods.map(sfItem);
function sfStart(goods = [], at = 1) { DB.send = sfNew(goods, at); look("send"); }
function sfOne(p = S) { sfStart([p], 2); }
function sfOpen() { if (DB.send && !DB.send.sent && DB.send.goods.length) look("send"); else sfStart(); } // 준비하던 것이 있으면 이어서

/* 보낸 기록: 이 브라우저에 남긴 것(DB.sent)과 안경원 웹에 올라간 것(MK.sent) */
const sfLog = (shop, p) => [...(DB.sent || [])].reverse().find((x) => x.shop === shop && x.goods.some((g) => g.id === p.id));
const sfRow = (shop, p) => p.id && MK.sent.find((x) => x.shop_id === shop && x.item_key === p.id);
const sfGot = (x, p) => (x.send ? sfRow(x.id, p) || sfLog(x.id, p) : null); // 안경원 웹에는 같은 제품을 한 번만 보낼 수 있습니다
const sfEver = (p) => (DB.sent || []).some((x) => x.goods.some((g) => g.id === p.id)) || MK.sent.some((x) => p.id && x.item_key === p.id);

// 판매처마다 맞는 제품을 모읍니다. 승인한 유형마다 그 유형의 판매처를 찾습니다. 제품이 하나면 AI 추천을, 여러 개면 정해진 규칙(가격대·주 손님)을 씁니다.
function sfShops() {
  const by = new Map(), goods = sfGoods(), one = goods.length === 1;
  for (const p of goods) for (const k of kvOks(p)) for (const x of withVer(p, k, () => shopPicks(one ? aiShops() : null))) {
    if (!by.has(x.id)) by.set(x.id, { ...x, fits: [] });
    by.get(x.id).fits.push({ p, good: x.fit === "잘 맞음", why: x.why || (x.hit.price && x.hit.age ? "가격대와 주 손님이 맞음" : x.hit.price ? "가격대가 맞음" : "주 손님이 맞음") });
  }
  return [...by.values()].map((x) => ({ ...x, n: x.fits.filter((f) => f.good).length })).sort((a, b) => b.n - a.n || b.fits.length - a.fits.length);
}
const sfDefault = (x) => x.fits.filter((f) => !sfGot(x, f.p)).map((f) => f.p); // 맞는 제품 모두, 이미 보낸 것은 빼고
const sfFor = (x) => { const ids = DB.send.shops[x.id] || []; return x.fits.map((f) => f.p).filter((p) => ids.includes(p.id)); };
const sfPicked = () => sfShops().filter((x) => sfFor(x).length);

/* 보낼 글. 고친 글은 제품 내용이나 고른 제품이 바뀌면 쓰지 않습니다 (틀린 사실이 남지 않게) */
const sfHash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
const sfKey = (x) => sfHash(JSON.stringify([DB.send.cat, DB.site.name, sfFor(x).map((p) => [p.id, withVer(p, x.kind, () => pageKey())])]));
const sfOwn = (x) => { const t = DB.send.text[x.id]; return t && t.key === sfKey(x) ? t : null; };
const sfCat = (x) => DB.send.cat && !x.send; // 안경원 웹으로는 책자를 보낼 수 없습니다
function sfFirst(x) {
  const ps = sfFor(x);
  if (forMall(x)) return ps.map((p) => withVer(p, x.kind, mallMessage)).join("\n\n");
  const hello = `${x.name} ${x.send ? "사장님" : "담당자님"}`, also = sfCat(x) ? "상세페이지와 카탈로그" : "상세페이지";
  if (ps.length === 1) return withVer(ps[0], x.kind, () => firstMessage(hello)).replace("함께 보내는 상세페이지", `함께 보내는 ${also}`);
  const brand = DB.site.name || "", y = catPart("year"), files = !x.send || ps.every((p) => !p.photo);
  const row = (p, i) => `${i + 1}. ${nameOf(p)}: ${[p.a.material && mallData(p).short, p.a.weight && `${p.a.weight}g`, p.a.size].filter(Boolean).join(", ")}`;
  return `안녕하세요, ${hello}.${brand ? ` ${y ? `${y}부터 안경을 만들고 있는 ` : ""}${brand}입니다.` : ""}\n매장에 맞을 안경 ${ps.length}가지를 소개합니다.\n\n${ps.map(row).join("\n")}\n\n샘플을 보내 드려도 될까요?${files ? ` 자세한 내용은 함께 보내는 ${also}에 있습니다.` : ""}`;
}
const sfText = (x) => sfOwn(x)?.v ?? sfFirst(x);
// 안경원 웹으로 보낼 수 없는 까닭. 없으면 ""
function sfWrong(x) {
  if (!x.send) return "";
  const n = sfText(x).trim().length;
  return !DB.site.name ? "안경원이 누가 보냈는지 알 수 있게 브랜드 이름을 먼저 적어 주세요." : !n ? "보낼 글을 적어 주세요." : n > SF_MAX ? `글은 ${SF_MAX}자까지 보낼 수 있습니다. 지금은 ${n}자입니다.` : "";
}
const sfWith = (x) => (x.send ? (sfFor(x).some((p) => !p.photo) ? "글과 상세페이지 링크" : "글") : [`${kvName(x.kind)}용 상세페이지 ${sfFor(x).length}장`, sfCat(x) && "카탈로그 1권"].filter(Boolean).join(", "));
function sfAI(id) { // 제품 하나를 보낼 때만. 매장 이름은 보내지 않고 어떤 곳인지만 알려 줍니다
  const x = sfPicked().find((y) => y.id === id), d = DB.send, p = x && sfFor(x)[0];
  if (!p || AI.busy.msg) return;
  const key = sfKey(x), about = { 종류: x.send ? "안경원" : x.what, 가격대: labels(PRICES, [x.price || []].flat()), 주손님: labels(TARGETS, x.ages || []), 함께보내는것: [...withVer(p, x.kind, () => pitchImages(x)).map((y) => y.name), sfCat(x) && "카탈로그 PDF"].filter(Boolean).join(", "), 형식: forMall(x) ? "입점 신청서용 소개 글" : "샘플 제안 메시지" };
  const body = { facts: aiFacts(p), shop: { ...withVer(p, x.kind, shopFacts), ...Object.fromEntries(Object.entries(about).filter(([, y]) => y)), 언어: "한국어" } };
  return withAI("msg", async () => {
    const out = await callAI("message", body);
    d.text[id] = { key, v: out.body, check: { dropped: out.dropped || [], checked: out.checked !== false } };
  });
}

/* 화면 */
const sfBar = (say, back, next) => `<div class="kd-bar"><p>${say}</p><p class="acts">${back ? `<button type="button" class="link" data-sf="at" data-v="${back}">이전</button>` : ""}${next}</p></div>`;
const sfTo = (v, t, ok) => `<button type="button" class="main" data-sf="at" data-v="${v}"${ok ? "" : " disabled"}>${t}</button>`;
/* 1. 보낼 제품 */
function sfStep1() {
  const d = DB.send, all = goodsList(), n = d.goods.length;
  if (!all.length) return goodsEmpty("보낼 제품 고르기");
  const row = ([p, i]) => {
    const ok = kvOks(p).length > 0, m = mallData(p), name = esc(nameOf(p)), wait = kvMade(p).find((k) => !kvOk(p, k));
    return `<li class="${ok ? "" : "off"}"><label class="sf-pick"><input type="checkbox" data-sf-good="${i}"${d.goods.includes(p.id) ? " checked" : ""}${ok ? "" : " disabled"}><span class="mn-pic">${withProduct(p, () => productImage(""))}</span><span><b>${name}</b><small>${esc([p.a.material && m.short, m.weight && `${m.weight}g`].filter(Boolean).join(" · "))}</small></span></label><span class="sf-for">${kvMade(p).map((k) => kvChip(p, k)).join("") || "상세페이지가 아직 없습니다"}</span>${wait ? `<button type="button" class="sub" data-kv="${i}:${wait}" aria-label="${name} 승인하러 가기">승인하러 가기</button>` : "<span></span>"}</li>`;
  };
  return `<div class="head"><h1>보낼 제품 고르기</h1></div><p class="tip">상세페이지를 승인한 제품을 하나 또는 여러 개 골라 주세요. 어떤 유형을 보낼지는 판매처에 맞춰 자동으로 정합니다.</p>
    <ul class="sf-rows">${all.map(row).join("")}</ul>
    <label class="sf-cat"><input type="checkbox" data-sf-cat${d.cat ? " checked" : ""}${n ? "" : " disabled"}><span><b>카탈로그도 함께 보내기</b><small>${n ? `고른 제품 ${n}개와 브랜드 소개를 담은 책자입니다. 직접 보내는 판매처에만 함께 넣습니다.` : "제품을 먼저 골라 주세요."}</small></span></label>
    ${sfBar(n ? `제품 ${n}개${d.cat ? "와 카탈로그 1권을" : "를"} 보냅니다.` : "", 0, sfTo(2, n ? "판매처 고르기" : "제품을 골라 주세요", n))}`;
}
/* 2. 판매처 고르기 */
function sfStep2() {
  const d = DB.send, goods = sfGoods(), head = `<div class="head"><h1>판매처 고르기</h1></div>`;
  if (marketWaiting() && goods.some((p) => kvOk(p, "optician"))) return `${head}<div class="tip">${busyHTML("안경원 목록을 불러오고 있습니다.")}</div>`;
  const list = sfShops(), on = list.filter((x) => sfFor(x).length), many = goods.length > 1, real = !demo && list.some((x) => x.send);
  const ai = many ? [] : kvOks(goods[0]).map((k) => withVer(goods[0], k, aiShops)).filter(Boolean);
  const card = (x) => {
    const got = sfFor(x), out = goods.filter((p) => !x.fits.some((f) => f.p === p)), can = sfDefault(x).length;
    const row = (f) => {
      const was = sfGot(x, f.p), log = !x.send && sfLog(x.id, f.p);
      return `<label class="${was ? "off" : ""}"><input type="checkbox" data-sf-fit="${esc(x.id)}" data-v="${f.p.id}"${got.includes(f.p) ? " checked" : ""}${was ? " disabled" : ""}><span><b>${esc(nameOf(f.p))}</b><small>${was ? `${dayText(was.sent_at || was.day)}에 이미 보냄` : `${esc(f.why)}${log ? `. ${dayText(log.day)}에도 준비함` : ""}`}</small></span></label>`;
    };
    const why = (p) => `${esc(nameOf(p))}: ${kvOk(p, x.kind) ? "가격대와 주 손님이 달라 뺐습니다." : kvHas(p, x.kind) ? `${kvName(x.kind)}용이 아직 승인 전입니다.` : `${kvName(x.kind)}용이 없습니다. <button type="button" class="link" data-kv="${DB.items.indexOf(p)}:${x.kind}">만들기</button>`}`;
    return `<li class="sf-shop${got.length ? " on" : ""}"><label class="sf-top"><input type="checkbox" data-sf-shop="${esc(x.id)}"${got.length ? " checked" : ""}${can ? "" : " disabled"}><span><strong>${esc(x.name)}</strong><small>${esc(x.what)}</small></span><em class="sp-level${x.n ? " high" : ""}">${x.n ? "잘 맞음" : "맞음"}</em></label>
      <div class="sf-fits" role="group" aria-label="${esc(x.name)}에 보낼 제품"><h2>${kvName(x.kind)}용 상세페이지로 보냅니다</h2>${x.fits.map(row).join("")}${out.length ? `<p>${out.map(why).join("<br>")}</p>` : ""}${x.unknown?.length ? `<p>아직 모름: ${esc([].concat(x.unknown).join(", "))}</p>` : ""}</div>
      <p class="sf-how">${x.send ? "여기서 바로 보냅니다" : "글과 파일을 받아 직접 보냅니다"}</p></li>`;
  };
  const fake = real ? (list.some((x) => !x.send) ? " 안경원 말고는 예시 판매처이며 실제 업체가 아닙니다." : "") : " 예시 판매처이며 실제 업체가 아닙니다.";
  return `${head}<p class="tip">${many ? "판매처마다 맞는 제품만 골라 담았습니다. 보낼 제품은 바꿀 수 있습니다." : "이 제품과 맞는 순서로 보여 드립니다. 여러 곳을 골라도 됩니다."}${fake}</p>
    ${ai.some((x) => x.wait) ? busyHTML("AI가 맞는 판매처를 고르고 있습니다.") : ai.map(checkNote).join("")}${["none", "fail"].includes(MK.state) ? `<p class="bf-hint">등록한 안경원을 보여 드리지 못했습니다. ${marketNote()}</p>${retryHTML()}` : ""}
    <div class="sp-band"><p><b>보낼 제품 ${goods.length}개</b>${goods.map((p) => `<span>${esc(nameOf(p))}</span>`).join("")}${d.cat ? "<span>카탈로그</span>" : ""}</p><button type="button" class="link" data-sf="at" data-v="1">${d.one ? "다른 제품도 함께 보내기" : "제품 바꾸기"}</button></div>
    ${list.length ? `<ul class="sf-shops">${list.map(card).join("")}</ul>` : `<div class="empty"><h2>조건에 맞는 판매처가 없습니다</h2><p>다른 유형의 상세페이지를 만들면 더 많은 판매처가 나옵니다.</p></div>`}
    ${sfBar("아직 아무것도 보내지 않습니다.", 1, sfTo(3, on.length ? `${on.length}곳에 보낼 글 보기` : "보낼 곳을 골라 주세요", on.length))}`;
}
/* 3. 보낼 글 확인 */
function sfFileHTML(p, k) { // PDF, 링크, QR
  const at = `data-i="${DB.items.indexOf(p)}" data-v="${k}"`, name = esc(nameOf(p)), local = /^(localhost|127\.|\[::1\]|$)/.test(location.hostname), note = (t) => `<p class="caution">${t}</p>`;
  const btn = (sf, t) => `<button type="button" class="link" data-sf="${sf}" ${at} aria-label="${name} ${t}">${t}</button>`;
  return withVer(p, k, () => {
    if (S.photo) return `<p class="sf-get">${btn("pdf", "PDF 받기")}${btn("see", "받는 분 화면")}</p>${note("직접 올린 사진은 링크에 담기지 않습니다. PDF로 보내 주세요.")}`;
    const qr = qrSVG();
    return `<p class="sf-get">${btn("pdf", "PDF 받기")}${btn("link", "링크 복사하기")}${btn("see", "받는 분 화면")}</p>
      ${S.extra.length || hasOwnPhotos() ? note("직접 올린 사진과 착샷은 링크에서 빠집니다. 사진까지 보내려면 PDF를 쓰세요.") : ""}${local ? note("링크는 지금 이 컴퓨터에서만 열립니다.") : ""}
      <details><summary>QR 보기</summary>${qr ? `<div class="qr">${qr}</div>${freeOn() ? note("QR에는 AI 디자인을 다 담을 수 없어 같은 내용이 기본 디자인으로 열립니다.") : ""}` : `<p>${edited("page") ? "직접 고친 내용이 많아 QR에 담지 못했습니다. 링크로 보내 주세요." : "인터넷에 연결하면 QR이 나옵니다."}</p>`}</details>`;
  });
}
function sfStep3() {
  const d = DB.send, list = sfPicked(), x = list.find((y) => y.id === d.cur) || list[0], ps = sfFor(x), id = esc(x.id), text = sfText(x), own = sfOwn(x), bad = list.filter(sfWrong);
  const edits = AI.busy.msg ? "" : `<button type="button" class="link" data-sf="reset" data-v="${id}"${own ? "" : " hidden"}>처음 글로 되돌리기</button>${AI.text && ps.length === 1 ? `<button type="button" class="link" data-ai="msg:${id}">AI로 다시 쓰기</button>` : ""}`;
  const how = x.send ? `안경원 웹의 '받은 제안'에 글${ps.some((p) => !p.photo) ? "과 상세페이지 링크가" : "이"} 올라갑니다.${ps.length > 1 ? " 제품마다 한 건씩 올라가고 글은 같습니다." : ""}${ps.some((p) => p.photo) ? " 직접 올린 사진이 있는 상세페이지는 아직 함께 보낼 수 없습니다." : ""}`
    : forMall(x) ? "글을 복사해 입점 신청서에 붙여 넣고, PDF를 함께 올려 주세요." : "글을 복사해 문자나 메일에 붙여 넣고, 링크나 PDF를 함께 보내 주세요.";
  const tabs = list.length > 1 ? `<div class="pt-tabs sf-tabs" role="group" aria-label="판매처">${list.map((y) => `<button type="button" class="pt-tab" data-sf="cur" data-v="${esc(y.id)}" aria-pressed="${y === x}"><b>${esc(y.name)}</b><small>제품 ${sfFor(y).length}개</small></button>`).join("")}</div>` : "";
  const files = ps.map((p) => `<li><div class="pt-thumb" inert aria-hidden="true"><div>${withVer(p, x.kind, () => viewHTML("page"))}</div></div><div><h3>${esc(nameOf(p))}</h3><p>${kvName(x.kind)}용 상세페이지</p>${sfFileHTML(p, x.kind)}</div></li>`).join("");
  const book = sfCat(x) ? `<li><div class="sf-book" inert aria-hidden="true"><div class="cat-page look-${catNow().look}">${catPages()[0][2]}</div></div><div><h3>카탈로그</h3><p>고른 제품 ${d.goods.length}개를 담은 책자</p><p class="sf-get"><button type="button" class="link" data-sf="cat" aria-label="카탈로그 PDF 받기">PDF 받기</button></p></div></li>` : "";
  return `<div class="head"><h1>보낼 글 확인</h1></div><p class="tip">판매처마다 글을 따로 준비했습니다. 읽어 보고 고쳐 주세요.</p>
    <div class="pt-grid"><section class="pt-main" aria-label="보낼 글">${tabs}
      <div class="pt-body"><h2><label for="sf-text">${esc(x.name)}에 보낼 글</label><small>${forMall(x) ? "입점 신청서용 소개 글" : "샘플 제안 메시지"}</small></h2>
      ${AI.busy.msg ? busyHTML("AI가 보낼 글을 쓰고 있습니다.") : `<textarea id="sf-text" data-id="${id}" rows="11">${esc(text)}</textarea>`}
      <p class="pt-info"><span>승인한 홍보물에 있는 사실만 썼습니다. 도매가는 넣지 않습니다.</span><span id="sf-n">${text.length}자</span></p>
      ${checkNote(own?.check)}${errHTML("msg")}<p class="error" role="alert" id="sf-bad">${esc(sfWrong(x))}</p>${edits ? `<p class="acts">${edits}</p>` : ""}
      ${withVer(ps[0], x.kind, () => pitchImagesHTML(x))}<p class="pt-how">${how}</p></div></section>
    <aside class="pt-files" aria-label="함께 보낼 파일"><h2>함께 보낼 것</h2><ul>${files}${book}</ul><p class="pt-tip">인쇄 창이 열리면 프린터에서 'PDF로 저장'을 고르세요.</p></aside></div>
    ${sfBar(bad.length ? `${bad.map((y) => esc(y.name)).join(", ")}: 보내기 전에 고쳐 주세요.` : "다음 화면에서 한 번 더 확인하고 보냅니다.", 2, sfTo(4, "보내기 전 확인", true))}`;
}
/* 4. 보내기 */
function sfStep4() {
  const d = DB.send, list = sfPicked(), now = list.filter((x) => x.send), own = list.filter((x) => !x.send);
  const left = now.filter((x) => sfFor(x).some((p) => !sfGot(x, p))), bad = left.filter(sfWrong), noName = now.length && !DB.site.name && !d.sent;
  const state = (x) => { const ok = !left.includes(x); return `<span class="state${ok ? " share" : ""}">${ok ? "보냄" : sfBusy ? "보내는 중" : "보내기 전"}</span>`; };
  const row = (x) => {
    const err = d.bad[x.id] || (!d.sent && !noName && left.includes(x) ? sfWrong(x) : "");
    return `<li><div><b>${esc(x.name)}</b><small>${esc(x.what)}</small></div><div><span>${sfFor(x).map((p) => esc(nameOf(p))).join(", ")}</span><small>${sfWith(x)}</small>${err ? `<p class="error" role="alert">${esc(err)}</p>` : ""}</div>${x.send ? state(x) : `<span class="sf-own"><button type="button" class="sub" data-sf="copy" data-v="${esc(x.id)}" aria-label="${esc(x.name)} 글 복사하기">글 복사하기</button><button type="button" class="sub" data-sf="files" data-v="${esc(x.id)}" aria-label="${esc(x.name)} 링크와 PDF 받기">PDF·링크 받기</button></span>`}</li>`;
  };
  const part = (t, why, l) => (l.length ? `<section class="sf-part"><h2>${t}</h2><p>${why}</p><ul class="sf-last">${l.map(row).join("")}</ul></section>` : "");
  const checksOf = new Map(list.flatMap((x) => sfFor(x).map((p) => [p, withVer(p, x.kind, () => warnHTML(p))])));
  const warn = d.sent ? "" : [...checksOf].filter(([, w]) => w).map(([p, w]) => `<b>${esc(nameOf(p))}</b>${w}`).join("");
  const title = d.sent ? (now.length ? "보냈습니다" : "준비를 마쳤습니다") : now.length ? "이대로 보낼까요?" : "글과 파일을 받아 보내 주세요";
  const tip = d.sent ? `${now.length ? `문의가 오면 '받은 문의'에 나옵니다.${demo ? " 예시 화면이라 실제로 가지는 않습니다." : ""}` : "보낸 기록에 남겼습니다."}${own.length ? " 직접 보내는 곳에는 글과 파일을 받아 보내 주세요." : ""}` : now.length ? "안경원에 보낸 뒤에는 고치거나 취소할 수 없습니다." : "여기서 바로 보내는 곳은 없습니다.";
  return `<div class="head"><h1>${title}</h1></div><p class="tip" role="status">${tip}</p>${warn ? `<details class="mn-check sf-warn"><summary>보내기 전에 확인할 것</summary>${warn}</details>` : ""}
    ${noName ? `<div class="pt-sure"><p>안경원이 누가 보냈는지 알 수 있게 브랜드 이름을 먼저 적어 주세요.</p><p class="acts"><button type="button" class="main" data-do="brand">브랜드 정보 적기</button></p></div>` : ""}
    ${part("여기서 바로 보내는 곳", "안경원 웹의 '받은 제안'에 올라갑니다.", now)}${part("직접 보내는 곳", "글과 파일을 받아 메일이나 입점 신청서에 넣어 주세요.", own)}
    ${d.sent ? `<div class="kd-bar"><p></p><p class="acts"><button type="button" class="sub" data-sf="new">다른 제품 보내기</button><button type="button" class="main" data-look="sent">보낸 기록 보기</button></p></div>` : sfBar(bad.length ? "위에 적힌 것을 고치면 보낼 수 있습니다." : "", 3, `<button type="button" class="main" data-sf="send"${sfBusy || bad.length ? " disabled" : ""}>${sfBusy ? "보내는 중" : left.length ? `${left.length}곳에 보내기` : "준비 끝내기"}</button>`)}`;
}
function sendHTML() {
  const d = (DB.send ||= sfNew());
  d.goods = d.goods.filter((id) => { const p = sfItem(id); return p && kvOks(p).length; });
  if (!d.goods.length) Object.assign(d, { at: 1, sent: false }); else if (d.at > 2 && !sfPicked().length) d.at = 2;
  return `<div class="wide kpage pt sf">${[sfStep1, sfStep2, sfStep3, sfStep4][d.at - 1]()}</div>`;
}
function sfStepsHTML() { // 위쪽 순서 줄
  const d = (DB.send ||= sfNew()), can = (i) => !d.sent && !sfBusy && (i === 0 || (d.goods.length && (i === 1 || Object.values(d.shops).some((x) => x.length))));
  return `<p class="crumb"><b>새로 보내기</b></p><ol class="top-steps">${SF_STEPS.map((t, i) => { const done = i + 1 < d.at || d.sent, on = i + 1 === d.at; return `<li><button type="button" data-sf="at" data-v="${i + 1}"${on ? ' aria-current="step"' : ""}${done && !on ? ' class="done"' : ""}${can(i) ? "" : " disabled"}>${t}${done && !on ? '<span class="sr"> (끝냄)</span>' : ""}</button></li>`; }).join("")}</ol>`;
}

// 안경원에 올릴 링크. proposals.link는 2만 자까지라, 넘으면 AI 디자인을 뺀 짧은 링크(QR과 같음)로 보냅니다.
const sfLink = () => { const t = S.photo ? "" : shareLink(); return t.length > 20000 ? t.replace(/(#b=[^.]*)\..*$/, "$1") : t; };
// 안경원에는 제품마다 한 건씩 올리고, 다 올라가면 직접 보낼 곳까지 기록에 남깁니다.
async function sfSend() {
  const d = DB.send, db = DB, me = USER?.id, list = sfPicked(), todo = (x) => sfFor(x).filter((p) => !sfGot(x, p));
  if (sfBusy || d.sent || list.some((x) => todo(x).length && sfWrong(x))) return;
  const entry = (x, ps) => ({ shop: x.id, name: x.name, kind: x.kind, goods: ps.map((p) => ({ id: p.id, name: nameOf(p) })), files: sfWith(x), day: new Date().toISOString(), send: !!x.send });
  // 누른 때의 내용을 보냅니다. 기다리는 동안 화면을 옮겨도 달라지지 않습니다
  const jobs = list.filter((x) => x.send && todo(x).length).map((x) => ({ x, message: sfText(x).trim(), log: entry(x, []), goods: todo(x).map((p) => [p, withVer(p, x.kind, sfLink)]) }));
  const own = list.filter((x) => !x.send).map((x) => entry(x, sfFor(x)));
  let again = false;
  sfBusy = true; d.bad = {}; render();
  for (const { x, message, log, goods } of jobs) {
    for (const [p, link] of goods) {
      const item = nameOf(p);
      let error = null;
      if (!demo) try { ({ error } = await sb.from("proposals").insert({ shop_id: x.id, brand: db.site.name.slice(0, 60), item_key: p.id, item: item.slice(0, 80), message, link })); } catch (e) { error = e; }
      if (USER?.id !== me) { sfBusy = false; return; } // 보내는 사이에 로그아웃함
      const before = error?.code === "23505"; // 전에 이미 보냄. 그때 보낸 글은 목록을 다시 받아야 압니다
      if (error && !before) { d.bad[x.id] = "보내지 못한 제품이 있습니다. 잠시 뒤 다시 눌러 주세요."; continue; }
      again ||= before; log.goods.push({ id: p.id, name: item });
      MK.sent.push({ shop_id: x.id, item_key: p.id, item, message: before ? "" : message, sent_at: new Date().toISOString(), seen_at: null });
    }
    if (log.goods.length) (db.sent ||= []).push(log);
  }
  if (!Object.keys(d.bad).length) { (db.sent ||= []).push(...own); d.sent = true; }
  sfBusy = false;
  if (view === "send" && DB.send === d) { render(); if (d.sent) $("#full").scrollTop = 0; } else save();
  if (again) loadMarket(true);
}

/* 보낸 기록 */
function sentList() { // 내 작업실에서도 씁니다
  const mine = (DB.sent || []).map((x) => ({ ...x, at: Date.parse(x.day) })), seen = new Set(mine.flatMap((x) => x.goods.map((g) => `${x.shop}:${g.id}`)));
  const web = MK.sent.filter((x) => !seen.has(`${x.shop_id}:${x.item_key}`)).map((x) => ({ shop: x.shop_id, name: MK.shops.find((s) => s.id === x.shop_id)?.name || "안경원", goods: [{ id: x.item_key, name: x.item || "제품" }], files: "글과 상세페이지", day: x.sent_at, at: Date.parse(x.sent_at) || 0, send: true })); // 다른 기기에서 보낸 것
  return [...mine, ...web].sort((a, b) => b.at - a.at);
}
function sentRow(x) {
  const state = (x) => {
    if (!x.send) return `<span class="state">직접 보냄</span>`;
    const ids = x.goods.map((g) => g.id), has = (l) => l.some((y) => y.shop_id === x.shop && ids.includes(y.item_key));
    return has(MK.asks) ? `<button type="button" class="sub" data-look="list" data-wv="trade">문의 보기</button>` : `<span class="state">${has(MK.sent.filter((y) => y.seen_at)) ? "제안을 봄" : "보냄"}</span>`;
  };
  return `<li><div><b>${esc(x.name)}</b><small>${dayText(x.day)}</small></div><div><span>${x.goods.map((g) => esc(g.name)).join(", ")}</span><small>${esc(x.files)}</small></div>${state(x)}</li>`;
}
function sentHTML() {
  const list = sentList();
  return `<div class="wide sf"><div class="head"><h1>보낸 기록</h1><button type="button" class="main" data-sf="new">새로 보내기</button></div><p class="tip">어느 판매처에 어떤 제품을 보냈는지 모았습니다. 안경원에는 같은 제품을 두 번 보내지 않습니다.</p>
    ${list.length ? `<ul class="sf-last">${list.map(sentRow).join("")}</ul>` : `<div class="empty"><h2>아직 보낸 곳이 없습니다</h2><p>상세페이지를 승인하면 판매처에 보낼 수 있습니다.</p></div>`}</div>`;
}

/* 승인한 바로 뒤: 다른 유형을 더 만들지, 이 제품만 보낼지, 모아서 보낼지 */
function readyHTML() {
  const n = sfReady().length, i = DB.items.indexOf(S), wait = kvMade(S).filter((k) => !kvOk(S, k)), more = KINDS.filter(([k]) => !kvHas(S, k)).map(([, t]) => t);
  const card = (t, x, btn) => `<li><h2>${t}</h2><p>${x}</p>${btn}</li>`;
  return `<div class="wide sf"><div class="head"><h1>${esc(nameOf(S))} ${kvName(S.kind)}용을 승인했습니다</h1></div><p class="tip">이어서 할 일을 골라 주세요.</p>
    <p class="kv-chips">${kvMade(S).map((k) => kvChip(S, k)).join("")}</p><ul class="sf-next">
      ${wait.length ? card(`${kvName(wait[0])}용도 확인하기`, "같이 만든 상세페이지가 승인을 기다립니다.", `<button type="button" class="main" data-kv="${i}:${wait[0]}">보고 승인하기</button>`) : more.length ? card("다른 유형도 만들기", `${more.join(", ")}용을 더 만들 수 있습니다.`, `<button type="button" class="sub" data-do="type">유형 고르기</button>`) : ""}
      ${card("이 제품만 보내기", "판매처 고르기로 바로 이어집니다.", `<button type="button" class="${wait.length ? "sub" : "main"}" data-sf="one">판매처 고르기</button>`)}
      ${n > 1 ? card("여러 제품 함께 보내기", `승인한 제품 ${n}개 중에서 골라 한 번에 보냅니다.`, `<button type="button" class="sub" data-sf="many">보낼 제품 고르기</button>`) : ""}
      ${card("다른 제품 먼저 만들기", "제품을 더 만들어 두고 나중에 보냅니다.", `<button type="button" class="sub" data-do="new">새 제품 등록</button>`)}</ul></div>`;
}

/* 파일 받기. 인쇄 창에서 PDF로 저장합니다 */
function sfSee(p, k) { DB.at = DB.items.indexOf(p); S = p; kvUse(p, k); buyerBack = true; go("buyer"); }
function sfPrint(p, k) {
  sfSee(p, k);
  addEventListener("afterprint", () => act("buyer-back"), { once: true });
  setTimeout(() => window.print(), 100);
}
function sfPrintCat() { // 카탈로그에 저장한 제품 목록은 그대로 두고, 고른 제품만 담습니다
  catOnly = [...DB.send.goods]; catBig = -1; look("cata");
  addEventListener("afterprint", () => look("send"), { once: true });
  $('#full [data-cat="pdf"]').click();
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-sf]");
  if (!b || b.disabled) return;
  const { sf, v, i } = b.dataset, p = DB.items[Number(i)];
  if (sf === "one") return sfOne();
  if (sf === "many") return sfStart([S]);
  if (sf === "new") return sfStart();
  if (sf === "copy") return copy(sfText(sfPicked().find((x) => x.id === v)), b);
  if (sf === "link") return copy(withVer(p, v, shareLink), b);
  if (sf === "see") return sfSee(p, v);
  if (sf === "pdf") return sfPrint(p, v);
  if (sf === "cat") return sfPrintCat();
  if (sf === "send") return sfSend();
  const d = DB.send;
  if (sf === "reset") { delete d.text[v]; return render(); }
  if (sf === "cur") { d.cur = v; AI.err.msg = ""; render(); return document.querySelector(`[data-sf="cur"][data-v="${CSS.escape(v)}"]`)?.focus(); }
  if (sf === "files") { d.cur = v; d.at = 3; }
  if (sf === "at") { d.at = Number(v); d.bad = {}; }
  look("send");
});
document.addEventListener("change", (e) => {
  const t = e.target, { sfGood, sfCat: book, sfShop, sfFit, v } = t.dataset || {}, d = DB.send;
  if (t.id === "sf-text") return save();
  let self = "";
  if (sfGood !== undefined) {
    const id = mlId(DB.items[Number(sfGood)]); self = `[data-sf-good="${sfGood}"]`;
    d.goods = t.checked ? DB.items.map((p) => p.id).filter((x) => x && (x === id || d.goods.includes(x))) : d.goods.filter((x) => x !== id);
    d.shops = {}; d.one = false;
  } else if (book !== undefined) { d.cat = t.checked; self = "[data-sf-cat]"; }
  else if (sfShop !== undefined) { d.shops[sfShop] = t.checked ? sfDefault(sfShops().find((x) => x.id === sfShop)).map((p) => p.id) : []; self = `[data-sf-shop="${CSS.escape(sfShop)}"]`; }
  else if (sfFit !== undefined) { const now = d.shops[sfFit] || []; d.shops[sfFit] = t.checked ? [...now, v] : now.filter((x) => x !== v); self = `[data-sf-fit="${CSS.escape(sfFit)}"][data-v="${v}"]`; }
  else return;
  render(); document.querySelector(self)?.focus();
});
document.addEventListener("input", (e) => {
  if (e.target.id !== "sf-text") return;
  const x = sfPicked().find((y) => y.id === e.target.dataset.id), v = e.target.value;
  DB.send.text[x.id] = { key: sfKey(x), v };
  document.querySelector('[data-sf="reset"]').hidden = false;
  $("#sf-n").textContent = `${v.length}자`; $("#sf-bad").textContent = sfWrong(x);
});

// 예시 화면(?screen=send&at=1~4, sent): 전에 보낸 기록 한 건과 준비하던 보내기
function sfDemo(screen) {
  if (!["list", "send", "sent"].includes(screen)) return;
  const [a, b, c] = DB.items, at = Math.min(4, Math.max(1, Number(new URLSearchParams(location.search).get("at")) || 1));
  MK = demoMarket();
  DB.sent = [{ shop: "s1", name: "담빛안경원", kind: "optician", goods: [{ id: mlId(a), name: nameOf(a) }], files: "글과 상세페이지 링크", day: ago(48), send: true }];
  MK.asks[0].item_key = a.id;
  if (screen !== "send" || at < 2) return;
  DB.send = { ...sfNew([a, b, c], at), one: false, cat: true };
  if (at > 2) for (const x of sfShops().filter((y) => y.n && sfDefault(y).length)) DB.send.shops[x.id] = sfDefault(x).map((p) => p.id);
}
