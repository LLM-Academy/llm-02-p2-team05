// 보내기: 승인한 제품을 하나 또는 여러 개 골라 판매처마다 글과 파일을 준비합니다. 제품마다 하는 "만들기"와 따로입니다.
// 준비하던 것은 DB.send, 보낸 기록은 DB.sent에 남습니다. 제품은 번호(p.id)로 적어 둡니다.
// 안경원 웹의 안경원(send: true)에는 proposals 표로 바로 보내고, 다른 판매처는 글과 파일을 받아 대표님이 직접 보냅니다.
const SF_STEPS = ["보낼 홍보물", "안경원 고르기", "홍보하기", "보내기"]; // 카탈로그(브랜드 홍보)가 기본. 상세페이지는 고른 것만 함께 보냄
const SF_MAX = 600; // proposals.message의 글자 수
let sfBusy = false, buyerBack = ""; // buyerBack: "받는 분 화면"을 연 자리 ("send" 보내기, "ready" 승인한 뒤). 돌아가기가 그리로 갑니다
const sfNew = (goods = [], at = 1, way = "") => ({ at, way, goods: goods.map(mlId), attach: [], cat: true, shops: {}, text: {}, cur: "", one: at > 1, sent: false, bad: {} }); // way: "web" 안경원 웹으로만, "mail" 메일로만, "" 둘 다
const sfReady = () => goodsList().map(([p]) => p).filter((p) => kvOks(p).length);
const sfItem = (id) => DB.items.find((p) => p.id === id);
const sfGoods = () => DB.send.goods.map(sfItem);
// goods: 카탈로그에 든 제품(안경원 매칭에 씀). 따로 고르지 않으면 카탈로그의 모든 제품
function sfStart(goods = [], at = 1, way = "") { DB.send = sfNew(goods.length ? goods : catItems(), at, way); look("send"); }
// 상세페이지 하나를 첨부로 넣고 홍보하기를 엽니다 (상세페이지 화면에서 안경원으로 바로 보내지는 않음)
function sfOne(p = S, way = "") { DB.send = { ...sfNew(catItems(), 1, way), attach: kvOks(p).length ? [mlId(p)] : [] }; look("send"); }
const sfAtt = () => (DB.send.attach || []).map(sfItem).filter((p) => p && kvOks(p).length); // 함께 보낼 상세페이지
const onMallNow = (p) => !!p.mall && !p.mall.off;
const sfNow = (x) => x.send && DB.send.way !== "mail"; // 안경원 웹 '받은 제안'으로 바로 올리는 곳. 메일로만 보내기를 고르면 안경원도 메일로 보냅니다
function sfOpen() { if (DB.send && !DB.send.sent && DB.send.goods.length) look("send"); else sfStart(); } // 준비하던 것이 있으면 이어서

/* 보낸 기록: 이 브라우저에 남긴 것(DB.sent)과 안경원 웹에 올라간 것(MK.sent) */
const sfLog = (shop, p) => [...(DB.sent || [])].reverse().find((x) => x.shop === shop && x.goods.some((g) => g.id === p.id));
const sfRow = (shop, p) => p.id && MK.sent.find((x) => x.shop_id === shop && x.item_key === p.id);
const sfGot = (x, p) => (x.send ? sfRow(x.id, p) || sfLog(x.id, p) : null); // 안경원 웹에는 같은 제품을 한 번만 보낼 수 있습니다
const sfEver = (p) => (DB.sent || []).some((x) => x.goods.some((g) => g.id === p.id)) || MK.sent.some((x) => p.id && x.item_key === p.id);

// 판매처마다 맞는 제품을 모읍니다. 승인한 유형마다 그 유형의 판매처를 찾습니다. 안경원은 /ai/match 점수 순서입니다.
function sfShops() {
  const by = new Map(), goods = sfGoods();
  for (const p of goods) for (const k of (kvOks(p).length ? kvOks(p) : DB.send.cat ? [null] : [])) for (const x of matchPicks(p)) { // 판매처는 안경원 매칭(/ai/match 점수) 순서. 카탈로그를 같이 보내면 승인한 상세페이지가 없어도 됩니다
    if (!by.has(x.id)) by.set(x.id, { ...x, fits: [] });
    by.get(x.id).fits.push({ p, good: x.fit === "잘 맞음", why: x.why || (!x.hit ? "맞는 조건이 있음" : x.hit.price && x.hit.age ? "가격대와 주 손님이 맞음" : x.hit.price ? "가격대가 맞음" : "주 손님이 맞음") });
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
  if (!sfNow(x)) return "";
  const n = sfText(x).trim().length;
  return !DB.site.name ? "안경원이 누가 보냈는지 알 수 있게 브랜드 이름을 먼저 적어 주세요." : !n ? "보낼 글을 적어 주세요." : n > SF_MAX ? `글은 ${SF_MAX}자까지 보낼 수 있습니다. 지금은 ${n}자입니다.` : "";
}
const sfWith = (x) => (sfNow(x) ? (sfAtt().length ? "글과 상세페이지 링크" : "글") : ["카탈로그 1권", sfAtt().length && `상세페이지 ${sfAtt().length}장`].filter(Boolean).join(", "));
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

/* 안경원마다 다른 문단: 그 안경원이 EYEON 라인업에 적어 둔 정보와 안경이 맞은 까닭을 읽어 "이 점에 우리가 이렇게 도울 수 있다"를 씁니다.
   처음에는 AI 없이 규칙으로 쓰고, 'AI로 이 안경원에 맞춰 쓰기'를 누르면 AI 문단으로 바꿉니다. 안경원이 적지 않은 것은 쓰지 않습니다. */
const sfMine = {}; // 판매처마다 AI가 쓴 문단 {key, v}
const josa = (w, a, b) => (/[가-힣]$/.test(w) && (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
const sfFitOwn = (x) => (sfMine[x.id]?.key === sfKey(x) ? sfMine[x.id].v : "");
function sfFitText(x) {
  const ps = sfFor(x), no = (t) => String(t || "").trim().replace(/[.。]+$/, ""), ages = labels(TARGETS, x.ages || []), price = labels(PRICES, [x.price || []].flat());
  const know = [ages && `${ages} 손님`, price && `가격대 ${price}`, x.send && x.first && x.first !== "모름" && `${x.first} 취향`].filter(Boolean);
  const wants = (typeof wantWords === "function" ? wantWords(x.want) : "").split(", ").filter(Boolean), key = wants.filter((w) => /^(소재|무게|최소 주문|납기|샘플)/.test(w)), ask = (key.length ? key : wants).slice(0, 3).join(", ");
  const fit = (p) => { // 맞은 까닭: 조건 이름이 길게 이어진 것은 앞의 셋만. 서버가 쓴 문장은 그대로
    const w = no(x.fits.find((f) => f.p === p)?.why), names = w.replace(/\s*맞음$/, "").split(", ");
    return w ? (/맞음$/.test(w) && names.length > 1 ? `${names.slice(0, 3).join(", ")}${names.length > 3 ? " 등" : ""} 조건이 맞습니다` : w) : "";
  };
  const l1 = know.length ? `${x.name}의 매장 정보에서 ${know.join(", ")}${josa(know[know.length - 1], "을", "를")} 확인했습니다.` : `${x.name}에 어울릴 만한 제품을 골라 연락드렸습니다.`;
  const nm = (p) => `'${nameOf(p)}'`, one = ps.length === 1;
  const l2 = `그래서 저희 브랜드 카탈로그를 보내 드립니다. 안경 ${DB.send.goods.length}가지가 모두 들어 있습니다.`; // 카탈로그는 브랜드 홍보라 한 제품을 앞세우지 않습니다
  const l3 = `매장에서 손님께 바로 보여 드릴 수 있게 ${sfAtt().length ? "카탈로그와 상세페이지를 함께" : "카탈로그를"} 드립니다.${ask ? ` 적어 두신 ${ask} 조건에 맞는 제품은 더 추려서 보내 드리겠습니다.` : ""}`;
  return [l1, l2, l3].join("\n");
}
const sfFitHTML = (x) => esc(sfFitOwn(x) || sfFitText(x)).replace(/\n/g, "<br>");
function sfAIFit(id) {
  const x = sfPicked().find((y) => y.id === id), d = DB.send, ps = x ? sfFor(x) : [];
  if (!ps.length || AI.busy.msg) return;
  const key = sfKey(x), facts = {};
  ps.forEach((p, i) => Object.entries(aiFacts(p)).forEach(([k, v]) => { facts[ps.length > 1 ? `제품${i + 1} ${k}` : k] = v; }));
  const why = ps.map((p) => `${ps.length > 1 ? `${nameOf(p)}: ` : ""}${x.fits.find((f) => f.p === p)?.why || ""}`).filter((t) => t.replace(/^.*: /, "")).join(" / ");
  const put = { 종류: x.send ? "안경원" : x.what, 가격대: labels(PRICES, [x.price || []].flat()), 주손님: labels(TARGETS, x.ages || []), 취향: x.send && x.first !== "모름" ? x.first : "", 찾는안경: typeof wantWords === "function" ? wantWords(x.want) : "", 맞은까닭: why, 형식: "메일 안경원 맞춤 문단", 언어: "한국어" };
  const shop = { ...withVer(ps[0], x.kind, shopFacts), ...Object.fromEntries(Object.entries(put).filter(([, y]) => y)) };
  return withAI("msg", async () => {
    const out = await callAI("message", { facts, shop });
    sfMine[id] = { key, v: out.body };
    delete sfMailEdit[id]; // 고친 본문이 있으면 새 문단이 안 보이므로 처음 본문으로
  });
}

/* 메일로 보내기. EYEON 라인업('받은 제안')로 보내는 안경원에도 따로 메일을 보낼 수 있습니다.
   실제 영업 메일처럼 씁니다: 인사·소개 → 고른 제품(사양, 상세페이지 링크) → 카탈로그(링크) → 거래 조건 → 부탁 → 서명(연락처).
   메일 창에 자동으로 넣을 수 있는 것은 글자뿐입니다(mailto·Gmail 작성 주소는 받는 사람·제목·본문 글자만 받음).
   그래서 두 가지를 같이 합니다: 글자 본문은 메일 창에 바로 넣고, 사진·링크 단추가 든 본문(HTML)은 클립보드에 복사해 두어 붙여 넣으면 되게 합니다.
   도매가는 넣지 않습니다(승인한 홍보물에 없는 값). */
const sfMailEdit = {}, sfMailBad = {}, sfMailSaid = {}; // 판매처마다 고친 본문({key, html}), 오류, 연 뒤 안내
// 받는 사람: 대표님이 이 판매처에 적어 둔 주소(DB.mailTo, 저장됨) → 판매처 정보에 있는 주소(x.email) 순서로 채웁니다.
// 실제 안경원은 EYEON 라인업에 연락처를 공개하지 않아(proposals_v1.sql shops 표) 비어 있습니다. 한 번 적으면 다음부터 채워집니다.
let sfRcptSave = 0;
const sfRcpt = (x) => (DB.mailTo?.[x.id] ?? x.email ?? "").trim();
const sfRcptFrom = (x) => (DB.mailTo?.[x.id] !== undefined ? "지난번에 적은 주소" : x.email ? "판매처 정보의 주소" : "");
const MAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
// 메일 프로그램은 주소가 길면 잘라 먹을 수 있어, 길면 AI 디자인을 뺀 짧은 링크(QR과 같음)를 씁니다
const sfMailLink = () => { if (S.photo && !sharePhotoKick(S)) return ""; const t = shareLink(); return t.length > 1500 ? t.replace(/(#b=[^.]*)\..*$/, "$1") : t; };
const sfMailKey = (x) => sfKey(x) + sfHash(JSON.stringify([sfContact(), catNow(), CAT_KEYS.map(catSay)])); // 카탈로그를 바꾸면 고친 메일도 새로 씀
const obj = (w) => (/[가-힣]$/.test(w) && (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? "을" : "를"); // 받침 있으면 "을"
// 서명에 넣을 연락처: 업체 정보(가입할 때 적은 담당자·연락처·지역)와 브랜드 정보의 연락받을 이메일. 예시 화면은 지어낸 값
function sfContact() {
  const b = USER?.user_metadata?.biz || (demo ? { person: "홍길동", phone: "010-0000-0000", area: "대구 북구" } : {});
  return { brand: DB.site.name || b.shopName || "", person: b.person || "", phone: b.phone || "", area: b.area || "", email: catShown("email") || DB.brand.email || USER?.email || "" };
}
// 메일에는 QR을 넣지 않습니다: 메일은 화면에서 읽으니 링크 단추로 충분합니다. QR은 인쇄 카탈로그·상세페이지 PDF에 둡니다.
// 거래 조건: 제품마다 같으면 한 번, 다르면 제품별로 적습니다. "문의"는 회신 때 안내로 씁니다
function sfTerms(ps) {
  return [["moq", "최소 주문"], ["lead", "납기"], ["sample", "샘플"]].map(([k, t]) => {
    const vals = ps.map((p) => catFact(p, k)), say = (v) => (v === "문의" || !v ? "회신 주시면 안내해 드리겠습니다" : k === "lead" ? `주문 후 ${v}` : v);
    if (vals.every((v) => !v)) return null;
    return [t, new Set(vals).size === 1 ? say(vals[0]) : ps.map((p, i) => `${nameOf(p)} ${say(vals[i])}`).join(", ")];
  }).filter(Boolean).concat([["도매가", "회신 주시면 안내해 드리겠습니다"]]);
}
// 받는 분이 볼 본문(HTML). 홍보 뉴스레터처럼 카탈로그가 메일 안에서 바로 보입니다:
// 짧은 인사 → [표지 사진·브랜드 이름·한 줄 소개] → [브랜드 소개] → [제품마다 사진·설명·사양·상세페이지 단추, 좌우 번갈아] → [카탈로그 전체 보기·QR] → [거래 조건] → [연락처 띠] → 부탁·인사.
// 사진과 단추는 누르면 그 제품 상세페이지로, 표지는 웹 카탈로그로 갑니다.
// 메일 프로그램은 <style>을 지우는 곳이 많아 표(table)와 style 속성만 씁니다. 색은 카탈로그에서 고른 색(검정·베이지·흰색)을 따릅니다.
// data-noplain: 글자 본문(메일 앱 창)에서는 뺄 부분
const MAIL_LOOK = { dark: { bg: "#111111", ink: "#ffffff", soft: "#c9c9c9", key: "#f2c94c", keyInk: "#111111" }, beige: { bg: "#efede8", ink: "#1f1f1f", soft: "#5c5852", key: "#1f1f1f", keyInk: "#ffffff" }, white: { bg: "#ffffff", ink: "#1f1f1f", soft: "#5c5852", key: "#1f1f1f", keyInk: "#ffffff" } };
function sfMailFirst(x) { // 메일 속 제품 카드는 카탈로그의 제품 모두 (한 제품을 앞세우지 않음)
  const ps = DB.send.goods.map(sfItem).filter(Boolean), c = sfContact(), y = catShown("year"), motto = catShown("motto"), strong = catShown("strengths"), story = catShown("story"), mall = forMall(x), e = esc;
  const cat = catNow(), L = MAIL_LOOK[cat.look] || MAIL_LOOK.dark, book = shortLink(catLink(DB.send.goods)), brand = catSay("title") || c.brand || "저희 브랜드", end = catSay("end"); // 이름·맺는 말은 카탈로그 글
  const font = "font-family:'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;";
  const abs = (u) => (!u || u.startsWith("data:") ? u : new URL(u, location.href).href); // 메일 안의 그림 주소는 전체 주소여야 합니다
  const pic = (p) => abs(withVer(p, x.kind, () => S.photo || sampleOf()));
  const btn = (href, t, inv) => `<a href="${e(href)}" style="display:inline-block;padding:11px 20px;background:${inv ? L.key : "#1f1f1f"};color:${inv ? L.keyInk : "#ffffff"};text-decoration:none;border-radius:4px;font-weight:700;font-size:15px">${t}</a>`;
  const specs = (p) => CAT_FACTS.filter(([k]) => cat.facts.includes(k) && !["moq", "lead", "sample"].includes(k)).map(([k, t]) => [t, catFact(p, k)]).filter(([, v]) => v); // 카탈로그 "보여 줄 정보"에서 고른 칸. 최소 주문·납기·샘플은 거래 조건 칸에
  const mallOn = (p) => x.kind === "optician" && withProduct(p, () => mlState(p)) === "live"; // EYEON 라인업에 올라가 있는 제품만 EYEON 라인업 링크를 겁니다
  const card = (p, i) => {
    const link = shortLink(withVer(p, x.kind, sfMailLink)) || book, src = pic(p), line = (cat.lines[p.id] || "").trim();
    const img = `<td width="50%" style="width:50%;padding:12px;vertical-align:middle">${src ? `<a href="${e(link)}"><img src="${e(src)}" alt="${e(nameOf(p))} 사진" width="264" style="display:block;width:100%;max-width:264px;height:auto;border-radius:6px;border:0"></a>` : ""}</td>`;
    const txt = `<td width="50%" style="width:50%;padding:12px;vertical-align:middle;${font}color:#1f1f1f">
      <p style="margin:0 0 4px;font-size:13px;color:#7a746c">제품 ${i + 1}</p>
      <p style="margin:0 0 8px;font-size:20px;font-weight:700;line-height:1.35">${e(nameOf(p))}</p>
      ${line ? `<p style="margin:0 0 10px;font-size:15px;line-height:1.6">${e(line)}</p>` : ""}
      <table data-kv role="presentation" style="border-collapse:collapse;margin:0 0 14px;font-size:14px;line-height:1.6">${specs(p).map(([k, v]) => `<tr><td style="padding:1px 10px 1px 0;color:#7a746c;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:1px 0">${e(v)}</td></tr>`).join("")}</table>
      ${btn(link, "상세페이지 보기 →")}${mallOn(p) ? `<p style="margin:10px 0 0;font-size:14px"><a href="${e(`${MALL_SITE}#item/${mlId(p)}`)}" style="color:#5c5852">EYEON 라인업에서도 보기</a></p>` : ""}</td>`;
    return `<tr><td style="padding:10px 12px;border-top:1px solid #e6e2dc"><table role="presentation" width="100%" style="border-collapse:collapse"><tr>${i % 2 ? txt + img : img + txt}</tr></table></td></tr>`;
  };
  const cover = ps.find((p) => p.id === cat.cover) || ps[0], coverSrc = cover && pic(cover);
  const why = motto && strong ? ` 늘 "${e(motto)}"${obj(motto)} 목표로 만들고, 특히 ${e(strong)}에 공을 들입니다.` : motto ? ` 늘 "${e(motto)}"${obj(motto)} 목표로 만듭니다.` : strong ? ` 특히 ${e(strong)}에 공을 들입니다.` : "";
  const who = `${c.area ? `${e(c.area)}에서 ` : ""}${y ? `${e(y)}부터 ` : ""}안경테를 만들고 있는 ${e(brand)}${c.person ? `의 ${e(c.person)}` : ""}입니다.`;
  const reach = [c.person && `담당 ${e(c.person)}`, c.phone && `전화 ${e(c.phone)}`, c.email && `메일 <a href="mailto:${e(c.email)}" style="color:${L.ink}">${e(c.email)}</a>`].filter(Boolean).join(" &nbsp;|&nbsp; ");
  const P = (t, more = "") => `<p style="margin:0 0 14px;${font}font-size:15px;line-height:1.7;color:#1f1f1f${more}">${t}</p>`;
  return `${P(`${e(x.name)} ${x.send ? "사장님" : "담당자님"}, 안녕하세요.<br>${who}${why}`)}
${P(sfFitHTML(x))}
${P(mall ? `${e(x.name)}에 입점을 제안드리고 싶어 연락드렸습니다. 소개드리고 싶은 제품을 아래 카탈로그로 정리했습니다.` : `사장님 매장 손님들께 잘 맞을 만한 안경테를 ${ps.length > 1 ? `${ps.length}가지 ` : ""}골라, 아래에 카탈로그로 정리했습니다.`)}
<table role="presentation" width="600" style="width:100%;max-width:600px;border-collapse:collapse;border:1px solid #e6e2dc;background:#ffffff;${font}">
${coverSrc ? `<tr><td style="padding:0"><a href="${e(book)}"><img src="${e(coverSrc)}" alt="${e(brand)} 카탈로그 표지" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0"></a></td></tr>` : ""}
<tr><td style="padding:26px 28px 24px;background:${L.bg};color:${L.ink}">
  <p style="margin:0 0 6px;font-size:13px;letter-spacing:2px;color:${L.soft}">카탈로그${/\d{4}/.test(y) ? ` · ${y.match(/\d{4}/)[0]}년부터` : ""}</p>
  <p style="margin:0 0 8px;font-size:30px;font-weight:800;line-height:1.2">${e(brand)}</p>
  ${motto ? `<p style="margin:0 0 16px;font-size:17px;line-height:1.5">${e(motto)}</p>` : ""}
  <p data-noplain style="margin:0"><span style="display:inline-block;padding:5px 14px;border-radius:20px;background:${L.key};color:${L.keyInk};font-size:13px;font-weight:700">사진이나 단추를 누르면 상세페이지로 바로 연결됩니다</span></p></td></tr>
${story || strong ? `<tr><td style="padding:22px 28px;background:#f7f5f1;color:#1f1f1f;font-size:15px;line-height:1.7">${story ? `<p style="margin:0 0 8px">${e(story)}</p>` : ""}${strong ? `<p style="margin:0"><b>우리만의 강점</b> &nbsp;${e(strong)}</p>` : ""}</td></tr>` : ""}
${ps.map(card).join("\n")}
<tr><td style="padding:22px 28px;border-top:1px solid #e6e2dc"><table role="presentation" width="100%" style="border-collapse:collapse"><tr>
  <td style="vertical-align:middle;${font}color:#1f1f1f"><p style="margin:0 0 6px;font-size:17px;font-weight:700">전체 카탈로그</p><p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#5c5852">브랜드 소개와 모든 제품을 한 번에 보실 수 있습니다. 카탈로그 화면에서 PDF로 저장해 인쇄하셔도 됩니다.</p>${btn(book, "카탈로그 전체 보기")}</td></tr></table></td></tr>

<tr><td style="padding:20px 28px;background:#f7f5f1;color:#1f1f1f"><p style="margin:0 0 8px;font-size:16px;font-weight:700">거래 조건</p><table data-kv role="presentation" style="border-collapse:collapse;font-size:14px;line-height:1.7">${sfTerms(ps).map(([k, v]) => `<tr><td style="padding:1px 14px 1px 0;color:#7a746c;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:1px 0">${e(v)}</td></tr>`).join("")}</table></td></tr>
<tr><td style="padding:18px 28px;background:${L.bg};color:${L.ink};font-size:14px;line-height:1.7;text-align:center">${end ? `<span style="display:block;margin:0 0 8px;font-size:15px">${e(end)}</span>` : ""}<b>${e(brand)}</b>${c.area ? ` · ${e(c.area)}` : ""}${reach ? `<br>${reach}` : ""}</td></tr>
</table>
${P(mall ? "입점 절차와 공급 조건을 알려 주시면 맞춰 준비하겠습니다." : "샘플을 먼저 보내 드려도 괜찮을까요? 편하실 때 회신이나 전화 주시면 바로 보내 드리겠습니다.", ";margin-top:20px")}
${P(`감사합니다.<br>${e(c.person || brand)} 드림`)}`;
}
// 붙여 넣은 글에 든 스크립트·이벤트 속성은 지웁니다 (고친 본문을 다시 그릴 때 쓰므로)
function sfClean(html) {
  const t = document.createElement("template"); t.innerHTML = html;
  t.content.querySelectorAll("script,style,iframe,object,embed,link,meta").forEach((n) => n.remove());
  t.content.querySelectorAll("*").forEach((n) => [...n.attributes].forEach((a) => { if (/^on/i.test(a.name) || (/^(href|src)$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name); }));
  return t.innerHTML;
}
const sfMailHTMLBody = (x) => { const t = sfMailEdit[x.id]; return t && t.key === sfMailKey(x) ? t.html : sfMailFirst(x); };
// 글자 본문(메일 앱·Gmail 작성 창용): 사진·안내 띠는 빼고, 단추와 링크는 "글씨: 주소"로, 표 칸은 한 칸씩 띄어 씁니다
function sfMailPlain(html) {
  const box = document.createElement("div"); box.innerHTML = html;
  box.querySelectorAll("[data-noplain],img").forEach((n) => n.remove());
  box.querySelectorAll("a").forEach((a) => { const h = a.getAttribute("href") || "", t = a.textContent.trim(); if (!t) return a.remove(); a.replaceWith(h.startsWith("mailto:") || h === t ? t : `${t.replace(/\s*→$/, "")}: ${h}`); });
  box.querySelectorAll("table[data-kv] tr").forEach((r) => r.cells.length === 2 && r.cells[0].append(":")); // 이름-값 표(사양, 거래 조건)
  box.style.cssText = "position:fixed;left:-9999px;top:0;width:600px;white-space:normal";
  document.body.append(box);
  const t = box.innerText.replace(/ /g, " ").replace(/\t+/g, " ").replace(/[ ]+\n/g, "\n").replace(/\n[ ]+/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  box.remove();
  return t;
}
function sfMail(x) {
  const brand = DB.site.name || "", html = shortSwap(sfMailHTMLBody(x)); // 고친 글 안의 긴 링크도 짧은 링크가 생겼으면 바꿈
  const subject = forMall(x) ? `${brand ? `[${brand}] ` : ""}${x.name} 입점 제안드립니다` : `${brand ? `[${brand}] ` : ""}매장에 맞을 안경테 샘플 제안드립니다`;
  return { subject, html, text: sfMailPlain(html) };
}
// 오른쪽: 받는 분이 볼 메일 (제목과 본문, 고칠 수 있음)
function sfLetterHTML(x) {
  const id = esc(x.id), own = sfMailEdit[x.id]?.key === sfMailKey(x) || !!sfFitOwn(x), m = sfMail(x), c = sfContact();
  const miss = [!c.phone && "연락처", !c.person && "담당자 이름"].filter(Boolean);
  return `<div class="pt-mail"><p class="pt-to"><span>제목</span><span class="pt-subj">${esc(m.subject)}</span></p>
    <div class="pt-to"><span id="sf-mail-l">본문 <small>눌러서 고칠 수 있습니다</small></span><div id="sf-mail" class="pt-letter" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="sf-mail-l" data-id="${id}">${m.html}</div></div>
    ${AI.busy.msg ? busyHTML("AI가 이 안경원에 맞춰 쓰고 있습니다.") : ""}${sfNow(x) ? "" : errHTML("msg")}
    <p class="pt-mail-in">${AI.text && !AI.busy.msg ? `<button type="button" class="link" data-sf="fit" data-v="${id}">AI로 이 안경원에 맞춰 쓰기</button>` : ""}<button type="button" class="link" data-sf="mail-reset" data-v="${id}"${own ? "" : " hidden"}>처음 글로 되돌리기</button><button type="button" class="link" data-look="cata">카탈로그 고치기</button></p>
    ${miss.length ? `<p class="pt-mail-in caution">서명에 ${miss.join("과 ")}이 없습니다. <button type="button" class="link" data-do="biz">업체 정보</button>에 적으면 들어갑니다.</p>` : ""}</div>`;
}
// 왼쪽: 받는 사람, 보내기 단추, 첨부 파일
function sfSendHTML(x, files) {
  const id = esc(x.id), said = sfMailSaid[x.id];
  gmailLoad();
  const btn = (w, cls, t) => `<button type="button" class="${cls}" data-sf="mail" data-v="${id}" data-w="${w}">${t}</button>`;
  return `<h2>메일 보내기</h2>
    <label class="pt-to"><span>받는 사람</span><input id="sf-to" data-id="${id}" type="email" inputmode="email" autocomplete="off" spellcheck="false" placeholder="판매처 메일 주소" value="${esc(sfRcpt(x))}"></label>
    ${sfRcptFrom(x) ? "" : `<p class="pt-mail-in pt-from">${x.send ? "안경원 메일 주소는 EYEON 라인업에 공개되지 않습니다. 아시면 적어 주세요." : "메일 주소를 적어 주세요."}</p>`}
    ${sfMailBad[x.id] ? `<p class="error" role="alert">${esc(sfMailBad[x.id])}</p>` : ""}
    ${said?.draft !== undefined ? `<div class="pt-ok" role="status"><p>Gmail 임시보관함에 만들었습니다${said.who ? ` (${esc(said.who)})` : ""}. 열어서 확인한 뒤 보내기를 눌러 주세요.</p><p class="acts"><a class="main" href="${esc(gmailOpenURL(said))}" target="_blank" rel="noopener">Gmail에서 열기</a></p></div>`
      : said ? `<p class="pt-ok" role="status">${esc(said)}</p>` : ""}
    ${gmailOn() ? `<div class="pt-gmail"><p class="acts"><button type="button" class="main" data-sf="gmail-draft" data-v="${id}"${gm.busy ? " disabled" : ""}>${gm.busy === x.id ? "Gmail에 만드는 중" : "Gmail 임시보관함에 바로 만들기"}</button></p>
</div>` : ""}
    <p class="acts">${btn("gmail", gmailOn() ? "sub" : "main", "Gmail로 열기")}${btn("app", "sub", "메일 앱으로 열기")}</p>
    <p class="pt-tip">메일 창이 열리면 본문을 모두 지우고(Ctrl+A) 붙여 넣어(Ctrl+V) 주세요. 사진과 단추가 든 본문을 복사해 둡니다.</p>
    ${files ? `<h2 class="pt-att">첨부 파일</h2><ul>${files}</ul>` : ""}`;
}
async function sfOpenMail(id, where) {
  const x = sfPicked().find((y) => y.id === id);
  if (!x) return;
  const to = sfRcpt(x);
  delete sfMailBad[id]; delete sfMailSaid[id];
  if (to && !MAIL_RE.test(to)) { sfMailBad[id] = "받는 사람 메일 주소를 확인해 주세요. 예: hello@naver.com"; return render(); }
  const { subject, html, text } = sfMail(x), q = encodeURIComponent;
  let copied = false;
  try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]); copied = true; } catch { /* 클립보드를 못 쓰는 브라우저 */ }
  const body = text.replace(/\r?\n/g, "\r\n"); // 메일 줄바꿈은 CRLF (RFC 6068)
  if (where === "gmail") window.open(`https://accounts.google.com/ServiceLogin?service=mail&continue=${q(`https://mail.google.com/mail/?view=cm&fs=1&to=${q(to)}&su=${q(subject)}&body=${q(body)}`)}`, "_blank", "noopener"); // 로그인 안 했으면 Google 로그인 뒤 작성 창으로 (바로 열면 Gmail 소개 페이지로 감, 2026-12-15 확인)
  else { const a = document.createElement("a"); a.href = `mailto:${to}?subject=${q(subject)}&body=${q(body)}`; a.click(); } // 주소는 위에서 글자를 거른 뒤라 그대로 넣습니다
  sfMailSaid[id] = copied ? "메일 창을 열었습니다. 사진과 단추가 든 본문을 복사해 두었으니, 본문을 모두 지우고 붙여 넣어 주세요." : "메일 창을 열었습니다. 이 브라우저는 꾸민 본문을 복사하지 못해 글자 본문만 들어갔습니다.";
  render();
}

/* Gmail에 바로 만들기: 대표님 Gmail의 임시보관함에 사진·링크 단추가 든 메일을 그대로 만듭니다. 보내기는 대표님이 Gmail에서 누릅니다.
   Google 로그인 창(Google Identity Services 토큰 방식)으로 gmail.compose 권한을 받아, 브라우저에서 바로 Gmail API drafts.create를 부릅니다.
   토큰은 이 창의 메모리에만 두고 저장하지 않으며, 서버로 보내지 않습니다.
   근거: developers.google.com/workspace/gmail/api/guides/drafts, .../reference/rest/v1/users.drafts/create, developers.google.com/identity/oauth2/web/guides/use-token-model
   설정과 제약(Restricted 권한, 시험 사용자 100명, 7일 만료): docs/spec/20261215_gmail_draft_v1.md */
const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.compose";
const gm = { client: null, token: "", until: 0, wait: null, busy: "" }; // wait: 로그인 창이 끝나면 할 일
const gmailOn = () => !!(typeof AUTH_CONFIG !== "undefined" && AUTH_CONFIG.googleClientId);
// 로그인 창은 버튼을 누른 그 순간에 열어야 막히지 않으므로, 메일 칸을 그릴 때 미리 불러 둡니다
function gmailLoad() {
  if (!gmailOn() || gm.client || document.getElementById("gsi")) return;
  const s = Object.assign(document.createElement("script"), { id: "gsi", src: "https://accounts.google.com/gsi/client", async: true });
  s.onload = () => { gm.client = google.accounts.oauth2.initTokenClient({ client_id: AUTH_CONFIG.googleClientId, scope: GMAIL_SCOPE, callback: gmailGot, error_callback: () => gmailFail("Google 로그인 창이 닫혔습니다.") }); };
  document.head.append(s);
}
function gmailGot(r) {
  const job = gm.wait; gm.wait = null;
  if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, GMAIL_SCOPE)) return gmailFail("Gmail 임시보관함에 쓰는 권한을 허락해야 만들 수 있습니다.");
  gm.token = r.access_token; gm.until = Date.now() + (Number(r.expires_in) || 3000) * 1000 - 60e3;
  job?.();
}
function gmailFail(t) { const id = gm.busy; gm.busy = ""; gm.wait = null; if (id) { sfMailBad[id] = t; render(); } }
// 글자를 base64로 (UTF-8). MIME 한 줄은 76자까지
const gmB64 = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const b64Text = (t) => gmB64(new TextEncoder().encode(t));
const wrap76 = (t) => t.replace(/.{76}/g, "$&\r\n");
// 본문 안의 data: 그림(직접 올린 사진)은 메일에 붙인 그림(cid)으로 바꿉니다. 인터넷 주소 그림은 그대로 둡니다
function gmailMime({ to, subject, html, text }) {
  const parts = [], rel = `rel_${crypto.randomUUID()}`, alt = `alt_${crypto.randomUUID()}`;
  const body = html.replace(/src="(data:(image\/[a-z+]+);base64,([^"]+))"/g, (m, all, type, data) => { const cid = `img${parts.length}@eyeon`; parts.push({ cid, type, data }); return `src="cid:${cid}"`; });
  const page = `<!DOCTYPE html><html><body style="font-family:sans-serif;font-size:15px;line-height:1.7">${body}</body></html>`;
  return [to && `To: ${to}`, `Subject: =?UTF-8?B?${b64Text(subject)}?=`, "MIME-Version: 1.0", `Content-Type: multipart/related; boundary="${rel}"`, "",
    `--${rel}`, `Content-Type: multipart/alternative; boundary="${alt}"`, "",
    `--${alt}`, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap76(b64Text(text)),
    `--${alt}`, "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap76(b64Text(page)), `--${alt}--`,
    ...parts.flatMap((p) => [`--${rel}`, `Content-Type: ${p.type}`, "Content-Transfer-Encoding: base64", `Content-ID: <${p.cid}>`, "Content-Disposition: inline", "", wrap76(p.data)]),
    `--${rel}--`, ""].filter((l) => l !== false && l !== undefined && l !== null).join("\r\n");
}
async function gmailDraft(id) {
  const x = sfPicked().find((y) => y.id === id);
  if (!x || gm.busy) return;
  const to = sfRcpt(x);
  delete sfMailBad[id]; delete sfMailSaid[id];
  if (to && !MAIL_RE.test(to)) { sfMailBad[id] = "받는 사람 메일 주소를 확인해 주세요. 예: hello@naver.com"; return render(); }
  if (!gm.client) { sfMailBad[id] = "Google 로그인 도구를 불러오는 중입니다. 잠시 뒤 다시 눌러 주세요."; gmailLoad(); return render(); }
  gm.busy = id;
  const run = async () => {
    render();
    const raw = b64Text(gmailMime({ to, ...sfMail(x) })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const call = (path, init) => fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, { ...init, headers: { Authorization: `Bearer ${gm.token}`, "Content-Type": "application/json" } });
    try {
      const r = await call("drafts", { method: "POST", body: JSON.stringify({ message: { raw } }) });
      if (r.status === 401) { gm.token = ""; throw new Error("다시 로그인이 필요합니다. 한 번 더 눌러 주세요."); }
      if (!r.ok) throw new Error(r.status === 403 ? "Gmail 권한이 없습니다. 이 Google 계정이 시험 사용자로 등록되어 있는지 확인해 주세요." : r.status === 413 ? "사진이 커서 메일을 만들지 못했습니다." : "Gmail에 만들지 못했습니다. 잠시 뒤 다시 눌러 주세요.");
      const d = await r.json(), me = await call("profile").then((p) => (p.ok ? p.json() : {})).catch(() => ({}));
      sfMailSaid[id] = { draft: d.message?.id || "", who: me.emailAddress || "" };
    } catch (e) { sfMailBad[id] = e.message || "Gmail에 만들지 못했습니다."; }
    gm.busy = ""; render();
  };
  if (gm.token && Date.now() < gm.until) return run();
  gm.wait = run;
  gm.client.requestAccessToken(gm.token ? { prompt: "" } : {}); // 처음에는 계정 고르기·허락 창, 토큰이 끝난 뒤에는 창 없이 다시 받음
}
// 만든 임시 메일을 Gmail에서 엽니다 (누른 계정으로). 주소 형식은 Gmail 화면 주소라 바뀔 수 있습니다 [미검증]
const gmailOpenURL = (s) => `https://mail.google.com/mail/${s.who ? `?authuser=${encodeURIComponent(s.who)}` : "u/0/"}#drafts${s.draft ? `?compose=${s.draft}` : ""}`;

/* 화면 */
const sfBar = (say, back, next) => `<div class="kd-bar"><p>${say}</p><p class="acts">${back ? `<button type="button" class="link" data-sf="at" data-v="${back}">이전</button>` : ""}${next}</p></div>`;
const sfTo = (v, t, ok) => `<button type="button" class="main" data-sf="at" data-v="${v}"${ok ? "" : " disabled"}>${t}</button>`;
/* 1. 보낼 홍보물: 카탈로그는 늘 들어가고, 상세페이지는 고른 것만 (기본은 없음). 안경원 웹에 올린 제품만 고를 수 있습니다 */
function sfStep1() {
  const d = DB.send, all = goodsList(), cat = catItems(), att = sfAtt();
  if (!all.length) return `<div class="head"><h1>홍보하기</h1></div><div class="empty"><h2>아직 등록한 제품이 없습니다</h2><p>제품을 등록하면 카탈로그에 모두 들어갑니다.</p><p class="acts"><button type="button" class="main" data-do="new">제품 등록</button></p></div>`;
  const row = ([p, i]) => {
    const ok = kvOks(p).length > 0, mall = onMallNow(p), can = ok && mall, name = esc(nameOf(p));
    const why = !kvMade(p).length ? "상세페이지가 아직 없습니다" : !ok ? "상세페이지 승인 전" : !mall ? "안경원 웹에 올리면 고를 수 있습니다" : "안경원 웹에 올림";
    const fix = !ok ? `<button type="button" class="sub" data-pg="make" data-v="${i}">상세페이지로</button>` : !mall ? `<button type="button" class="sub" data-mt="mall" data-v="${i}">안경원 웹에 올리기</button>` : "";
    return `<li class="${can ? "" : "off"}"><label class="sf-pick"><input type="checkbox" data-sf-att="${esc(mlId(p))}"${d.attach.includes(p.id) ? " checked" : ""}${can ? "" : " disabled"}><span class="mn-pic">${withProduct(p, () => productImage(""))}</span><span><b>${name}</b><small>${why}</small></span></label>${fix}</li>`;
  };
  return `<div class="head"><h1>홍보하기</h1></div><p class="tip">브랜드 카탈로그를 안경원에 보냅니다. 상세페이지는 필요할 때만 골라 함께 보냅니다.</p>
    <section class="sf-book1"><div class="sf-book" inert aria-hidden="true">${cat.length ? `<div class="cat-page look-${catNow().look}">${catPages()[0][2]}</div>` : ""}</div>
      <div><h2>카탈로그 <small>늘 함께 갑니다</small></h2><p>${cat.length ? `제품 ${cat.length}개가 모두 들어간 브랜드 카탈로그입니다. 한 제품을 앞세우지 않습니다.` : "카탈로그에 넣을 제품이 없습니다. 제품 정보를 확인해 주세요."}</p><p class="acts"><button type="button" class="link" data-look="cata">카탈로그 고치기</button></p></div></section>
    <h2 class="sf-h2">상세페이지 함께 보내기 <small>선택 · ${att.length ? `${att.length}개 고름` : "고르지 않으면 카탈로그만 보냅니다"}</small></h2>
    <ul class="sf-rows">${all.map(row).join("")}</ul>
    ${sfBar(`카탈로그 1권${att.length ? `과 상세페이지 ${att.length}장` : ""}을 보냅니다.`, 0, sfTo(2, cat.length ? "안경원 고르기" : "카탈로그를 먼저 만들어 주세요", cat.length))}`;
}
/* 2. 판매처 고르기: 맞는 순서로 한 줄씩, 한 쪽에 10곳. 위 5곳은 "추천"으로 표시하고 미리 선택해 둠. 이미 보낸 곳은 목록 아래 한 줄
   한 줄 = 선택 · 순위 · 이름(추천) · 맞는 정도 막대(숫자 없음, 서버 점수) · 이유 한 줄 · ⓘ. 점수·이유·ⓘ 창은 안경원 매칭(match.js matchRows · matchWhyHTML · matchPlace)을 그대로 씁니다. 서버 점수가 없으면 막대를 숨깁니다 */
const SF_TOP = 5, SF_PER = 10; // 추천 수, 한 쪽에 보이는 곳
let sfWhy = "", sfPage = 1; // ⓘ를 연 안경원, 보고 있는 쪽
function sfRank(goods) { // 안경원마다 제품 중 가장 높은 매칭 줄
  const rows = goods.map((p) => new Map(matchRows(p).map((r) => [r.id, r])));
  const best = (x) => rows.map((m) => m.get(x.id)).filter(Boolean).sort((a, b) => (b.srv?.final ?? -1) - (a.srv?.final ?? -1))[0];
  return sfShops().map((x) => ({ ...x, r: best(x) })).map((x) => ({ ...x, final: x.r?.srv ? Math.max(0, Math.min(100, Math.round(Number(x.r.srv.final)))) : null }))
    .sort((a, b) => (b.final ?? -1) - (a.final ?? -1) || b.fits.length - a.fits.length);
}
function sfStep2() {
  const d = DB.send, goods = sfGoods(), head = `<div class="head"><h1>안경원 고르기</h1></div>`;
  if (marketWaiting() && goods.some((p) => kvOk(p, "optician"))) return `${head}<div class="tip">${busyHTML("안경원 목록을 불러오고 있습니다.")}</div>`;
  const all = sfRank(goods), sent = all.filter((x) => !sfDefault(x).length), live = all.filter((x) => sfDefault(x).length), top = live.slice(0, SF_TOP);
  if (!d.auto && live.length) { // 처음 한 번만 선택해 둠: 안경원 그룹을 골라 왔으면 그 그룹의 안경원, 아니면 추천 곳
    d.auto = true;
    const gids = new Set((d.groups || []).flatMap((g) => g.shop_ids || [])), inGroup = live.filter((x) => gids.has(x.id));
    for (const x of inGroup.length ? inGroup : top) d.shops[x.id] = sfDefault(x).map((p) => p.id);
  }
  const on = all.filter((x) => sfFor(x).length), real = !demo && all.some((x) => x.send);
  const unmatched = goods.filter((p) => kvOk(p, "optician") && !matchOf(p));
  const row = (x, n) => {
    const got = sfFor(x).length > 0, id = esc(x.id), open = sfWhy === x.id, r = x.r, why = r?.reason || ""; // 서버가 쓴 이유 한 줄만. 맞는 조건 이름은 ⓘ 창에서 봄
    const part = goods.length > 1 && x.fits.length < goods.length ? x.fits.map((f) => nameOf(f.p)).join(", ") : "";
    const meter = x.final === null ? `<span class="mt-meter"></span>`
      : `<span class="mt-meter ${x.final >= 80 ? "t1" : x.final >= 60 ? "t2" : "t3"}" role="img" aria-label="맞는 정도 ${x.final}점"><span class="mt-track"><span class="mt-fill" style="width:${x.final}%"></span></span></span>`; // 숫자 없이 막대만. 색은 80점 이상 · 60~79점 · 60점 아래
    return `<li class="sf2-row${got ? " on" : ""}${n <= 3 ? " top3" : ""}" data-sf2="row" data-v="${id}"><input type="checkbox" data-sf-shop="${id}" aria-label="${esc(x.name)} 선택"${got ? " checked" : ""}>
      <span class="sf2-rank">${n}</span><span class="sf2-name"><strong>${esc(x.name)}</strong>${n <= SF_TOP ? `<em class="sf2-tag">추천</em>` : ""}</span>${meter}
      <span class="sf2-why">${why ? `<span>${esc(why)}</span>` : ""}${r ? `<button type="button" class="mt-i" data-sf2="why" data-v="${id}" aria-expanded="${open}" aria-label="${esc(x.name)} 매칭 이유">i</button>` : ""}</span>
      ${open && r ? matchWhyHTML(r) : ""}</li>`;
  };
  if (sfWhy) queueMicrotask(matchPlace);
  const fake = real ? (all.some((x) => !x.send) ? " 안경원 말고는 예시 판매처이며 실제 업체가 아닙니다." : "") : " 예시 판매처이며 실제 업체가 아닙니다.";
  const bar = live.some((x) => x.final !== null) ? "" : " nobar"; // 서버 점수가 하나도 없으면 막대 칸을 접음
  const pick = (k, t) => `<button type="button" class="sub" data-sf2="${k}">${t}</button>`;
  const sentLine = sent.length ? `<p class="sf2-sent"><b>이미 보낸 곳</b> ${sent.map((x) => { const g = sfGot(x, x.fits[0].p); return esc(x.name) + (g ? ` (${dayText(g.sent_at || g.day)})` : ""); }).join(", ")} · 목록에서 뺐어요</p>` : "";
  const last = Math.ceil(live.length / SF_PER), pg = Math.min(Math.max(1, sfPage), last || 1);
  const pager = last > 1 ? `<nav class="sf2-pager" aria-label="쪽"><button type="button" class="prev" data-sf2="page" data-v="${pg - 1}"${pg === 1 ? " disabled" : ""} aria-label="앞 쪽"><span class="sf2-arrow" aria-hidden="true"></span></button>${Array.from({ length: last }, (_, i) => `<button type="button" data-sf2="page" data-v="${i + 1}"${i + 1 === pg ? ' aria-current="page"' : ""}>${i + 1}</button>`).join("")}<button type="button" class="next" data-sf2="page" data-v="${pg + 1}"${pg === last ? " disabled" : ""} aria-label="다음 쪽"><span class="sf2-arrow" aria-hidden="true"></span></button></nav>` : "";
  return `${head}<p class="tip">보낼 안경원을 선택해 주세요. 잘 맞는 순서이며, 추천 ${top.length}곳은 미리 선택해 두었어요.${fake}</p>
    ${["none", "fail"].includes(MK.state) ? `<p class="bf-hint">등록한 안경원을 보여 드리지 못했습니다. ${marketNote()}</p>${retryHTML()}` : ""}
    ${unmatched.length ? `<div class="mt-need"><p>AI 매칭을 아직 안 한 제품이 있습니다 (${unmatched.map((p) => esc(nameOf(p))).join(", ")}). 매칭하면 맞는 안경원이 더 나옵니다.</p><button type="button" class="sub" data-mt="go" data-v="${esc(unmatched[0].id)}">AI 매칭 하러 가기</button></div>` : ""}
    <div class="sp-band"><p><b>보낼 홍보물</b><span>카탈로그 (제품 ${goods.length}개)</span>${sfAtt().map((p) => `<span>상세페이지 · ${esc(nameOf(p))}</span>`).join("")}</p><button type="button" class="link" data-sf="at" data-v="1">홍보물 바꾸기</button></div>
    <div class="sp-band"><p><b>안경원 그룹</b>${(d.groups || []).length ? d.groups.map((g) => `<span>${esc(g.name)}</span>`).join("") : "<span>고른 그룹 없음 · AI 매칭 순서로 추천</span>"}</p><button type="button" class="link" data-look="groups">그룹 고르기</button></div>
    ${live.length ? `<div class="sf2">
      <div class="sf2-sel${on.length ? " on" : ""}"><p><b>${on.length ? `${on.length}곳 선택` : "선택한 곳 없음"}</b></p>
        <p class="acts">${pick("top", "추천 선택")}${pick("all", "전체 선택")}${on.length ? pick("none", "선택 해제") : ""}</p>${sfTo(3, "다음", on.length)}</div>
      <div class="sf2-cols one${bar}"><ul class="sf2-list"><li class="sf2-hd" aria-hidden="true"><span></span><span>순위</span><span>안경원</span><span>맞는 정도</span><span>이유</span></li>${live.slice((pg - 1) * SF_PER, pg * SF_PER).map((x, i) => row(x, (pg - 1) * SF_PER + i + 1)).join("")}</ul>${pager}</div>${sentLine}</div>`
    : `${sentLine}<div class="empty"><h2>조건에 맞는 안경원이 없습니다</h2><p>AI 매칭을 하거나 안경원 그룹을 고르면 보낼 곳이 나옵니다.</p><p class="acts"><button type="button" class="sub" data-look="match">AI 매칭 보기</button></p></div>`}
    ${sfBar("아직 아무것도 보내지 않습니다.", 1, live.length ? "" : sfTo(3, "다음", 0))}`; // 다음 단추는 늘 보이는 위쪽 선택 줄에 하나만 둠
}
// 판매처 고르기: 한 번에 선택, 줄 누르기, ⓘ, 쪽 넘기기
document.addEventListener("click", (e) => {
  if (view !== "send" || DB.send?.at !== 2) return;
  const t = e.target, b = t.closest?.("[data-sf2]"), d = DB.send;
  if (sfWhy && !t.closest?.(".mt-why") && b?.dataset.sf2 !== "why") { sfWhy = ""; if (!b || b.dataset.sf2 === "row") return render(); }
  if (t.closest?.(".mt-why .mt-x")) { sfWhy = ""; return render(); }
  if (!b) return;
  const k = b.dataset.sf2, live = sfRank(sfGoods()).filter((x) => sfDefault(x).length);
  if (k === "why") { sfWhy = sfWhy === b.dataset.v ? "" : b.dataset.v; render(); return document.querySelector(`[data-sf2="why"][data-v="${CSS.escape(b.dataset.v)}"]`)?.focus(); }
  if (k === "page") { if (b.disabled) return; sfPage = Number(b.dataset.v); sfWhy = ""; render(); document.querySelector(".sf2-sel")?.scrollIntoView({ block: "start" }); return document.querySelector(`[data-sf2="page"][aria-current]`)?.focus(); }
  if (k === "top" || k === "all" || k === "none") { d.shops = {}; if (k !== "none") for (const x of k === "top" ? live.slice(0, SF_TOP) : live) d.shops[x.id] = sfDefault(x).map((p) => p.id); save(); return render(); }
  if (k === "row" && !t.closest("input, button, a, .mt-why")) { const cb = b.querySelector("[data-sf-shop]"); cb.checked = !cb.checked; cb.dispatchEvent(new Event("change", { bubbles: true })); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && sfWhy && view === "send") { const was = sfWhy; sfWhy = ""; render(); document.querySelector(`[data-sf2="why"][data-v="${CSS.escape(was)}"]`)?.focus(); } });
/* 3. 보낼 글 확인 */
function sfFileHTML(p, k, att) { // PDF, 링크, QR. att: 메일 첨부 칸이라 PDF와 미리보기만 (링크는 메일 본문에 있음)
  const at = `data-i="${DB.items.indexOf(p)}" data-v="${k}"`, name = esc(nameOf(p)), local = /^(localhost|127\.|\[::1\]|$)/.test(location.hostname), note = (t) => `<p class="caution">${t}</p>`;
  const btn = (sf, t) => `<button type="button" class="link" data-sf="${sf}" ${at} aria-label="${name} ${t}">${t}</button>`;
  return withVer(p, k, () => {
    if (att) return `<p class="sf-get">${btn("pdf", "PDF 받기")}${btn("see", "받는 분 화면")}</p>`;
    if (S.photo && !sharePhotoKick(S)) return `<p class="sf-get">${btn("pdf", "PDF 받기")}${btn("see", "받는 분 화면")}</p>${note("직접 올린 사진을 링크에 담는 중입니다. 로그인이 풀렸다면 다시 로그인하거나 PDF로 보내 주세요.")}`;
    const qr = qrSVG();
    return `<p class="sf-get">${btn("pdf", "PDF 받기")}${btn("link", "링크 복사하기")}${btn("see", "받는 분 화면")}</p>
      ${S.extra.length || hasOwnPhotos() ? note("정면 사진 한 장만 링크에 담깁니다. 추가 사진과 착용샷은 링크에서 빠집니다. 사진까지 보내려면 PDF를 쓰세요.") : ""}${local ? note("링크는 지금 이 컴퓨터에서만 열립니다.") : ""}
      <details><summary>QR 보기</summary>${qr ? `<div class="qr">${qr}</div>${freeOn() ? note("QR에는 AI 디자인을 다 담을 수 없어 같은 내용이 기본 디자인으로 열립니다.") : ""}` : `<p>${edited("page") ? "직접 고친 내용이 많아 QR에 담지 못했습니다. 링크로 보내 주세요." : "인터넷에 연결하면 QR이 나옵니다."}</p>`}</details>`;
  });
}
function sfStep3() {
  const d = DB.send, list = sfPicked(), x = list.find((y) => y.id === d.cur) || list[0], ps = sfFor(x), id = esc(x.id), text = sfText(x), own = sfOwn(x), bad = list.filter(sfWrong);
  const edits = AI.busy.msg ? "" : `<button type="button" class="link" data-sf="reset" data-v="${id}"${own ? "" : " hidden"}>처음 글로 되돌리기</button>${AI.text && ps.length === 1 ? `<button type="button" class="link" data-ai="msg:${id}">AI로 다시 쓰기</button>` : ""}`;
  const web = sfNow(x);
  const tabs = list.length > 1 ? `<div class="pt-tabs sf-tabs" role="group" aria-label="안경원">${list.map((y) => `<button type="button" class="pt-tab" data-sf="cur" data-v="${esc(y.id)}" aria-pressed="${y === x}"><b>${esc(y.name)}</b></button>`).join("")}</div>` : "";
  const files = sfAtt().map((p) => `<li><div class="pt-thumb" inert aria-hidden="true"><div>${withVer(p, x.kind, () => viewHTML("page"))}</div></div><div><h3>${esc(nameOf(p))}</h3><p>상세페이지</p>${sfFileHTML(p, x.kind, true)}</div></li>`).join("");
  const book = `<li><div class="sf-book" inert aria-hidden="true"><div class="cat-page look-${catNow().look}">${catPages()[0][2]}</div></div><div><h3>카탈로그</h3><p>제품 ${d.goods.length}개를 담은 브랜드 카탈로그</p><p class="sf-get"><button type="button" class="link" data-sf="cat" aria-label="카탈로그 PDF 받기">PDF 받기</button></p></div></li>`;
  const body = web
    ? `<h2><label for="sf-text">안경원 웹 '받은 제안'에 올라갈 글</label></h2>
      ${AI.busy.msg ? busyHTML("AI가 보낼 글을 쓰고 있습니다.") : `<textarea id="sf-text" data-id="${id}" rows="10">${esc(text)}</textarea>`}
      <p class="pt-info"><span></span><span id="sf-n">${text.length}자</span></p>
      ${checkNote(own?.check)}${errHTML("msg")}<p class="error" role="alert" id="sf-bad">${esc(sfWrong(x))}</p>${edits ? `<p class="acts">${edits}</p>` : ""}`
    : `<h2>${esc(x.name)}에 보낼 글<small>${forMall(x) ? "입점 제안" : "샘플 제안"}</small></h2>${sfLetterHTML(x)}`;
  return `<div class="head"><h1>홍보하기</h1></div>
    <div class="pt-grid sf-promo"><section class="pt-main" aria-label="보낼 내용">${tabs}<div class="pt-body">${body}</div></section>
      <aside class="pt-files sf-att" aria-label="첨부"><h2>첨부</h2><ul>${book}${files}</ul>${files ? "" : `<p class="pt-tip">상세페이지는 첨부하지 않았습니다. <button type="button" class="link" data-sf="at" data-v="1">고르러 가기</button></p>`}</aside></div>
    ${sfBar(bad.length ? `${bad.map((y) => esc(y.name)).join(", ")}: 보내기 전에 고쳐 주세요.` : "다음 화면에서 한 번 더 확인하고 보냅니다.", 2, sfTo(4, "보내기 전 확인", true))}`;
}
/* 4. 보내기 */
function sfStep4() {
  const d = DB.send, list = sfPicked(), now = list.filter(sfNow), own = list.filter((x) => !sfNow(x));
  const left = now.filter((x) => sfFor(x).some((p) => !sfGot(x, p))), bad = left.filter(sfWrong), noName = now.length && !DB.site.name && !d.sent;
  const state = (x) => { const ok = !left.includes(x); return `<span class="state${ok ? " share" : ""}">${ok ? "보냄" : sfBusy ? "보내는 중" : "보내기 전"}</span>`; };
  const row = (x) => {
    const err = d.bad[x.id] || (!d.sent && !noName && left.includes(x) ? sfWrong(x) : "");
    return `<li><div><b>${esc(x.name)}</b><small>${esc(x.what)}</small></div><div><span>${sfFor(x).map((p) => esc(nameOf(p))).join(", ")}</span><small>${sfWith(x)}</small>${err ? `<p class="error" role="alert">${esc(err)}</p>` : ""}</div>${sfNow(x) ? `<span class="sf-own">${state(x)}</span>` : `<span class="sf-own">${x.send ? "" : `<button type="button" class="sub" data-sf="copy" data-v="${esc(x.id)}" aria-label="${esc(x.name)} 글 복사하기">글 복사하기</button><button type="button" class="sub" data-sf="files" data-v="${esc(x.id)}" aria-label="${esc(x.name)} 링크와 PDF 받기">PDF·링크 받기</button>`}<button type="button" class="sub" data-sf="mail" data-v="${esc(x.id)}" data-w="app" aria-label="${esc(x.name)} 메일 쓰기">메일 쓰기</button></span>`}</li>`;
  };
  const part = (t, why, l) => (l.length ? `<section class="sf-part"><h2>${t}</h2><p>${why}</p><ul class="sf-last">${l.map(row).join("")}</ul></section>` : "");
  const checksOf = new Map(list.flatMap((x) => sfFor(x).map((p) => [p, withVer(p, x.kind, () => warnHTML(p))])));
  const warn = d.sent ? "" : [...checksOf].filter(([, w]) => w).map(([p, w]) => `<b>${esc(nameOf(p))}</b>${w}`).join("");
  const title = d.sent ? (now.length ? "보냈습니다" : "준비를 마쳤습니다") : now.length ? "이대로 보낼까요?" : "글과 파일을 받아 보내 주세요";
  const tip = d.sent ? `${now.length ? `문의가 오면 '받은 문의'에 나옵니다.${demo ? " 예시 화면이라 실제로 가지는 않습니다." : ""}` : "보낸 기록에 남겼습니다."}${own.length ? " 직접 보내는 곳에는 글과 파일을 받아 보내 주세요." : ""}` : now.length ? "안경원에 보낸 뒤에는 고치거나 취소할 수 없습니다." : "여기서 바로 보내는 곳은 없습니다.";
  return `<div class="head"><h1>${title}</h1></div><p class="tip" role="status">${tip}</p>${warn ? `<details class="mn-check sf-warn"><summary>보내기 전에 확인할 것</summary>${warn}</details>` : ""}
    ${noName ? `<div class="pt-sure"><p>안경원이 누가 보냈는지 알 수 있게 브랜드 이름을 먼저 적어 주세요.</p><p class="acts"><button type="button" class="main" data-do="brand">브랜드 정보 적기</button></p></div>` : ""}
    ${part("여기서 바로 보내는 곳", "안경원 웹의 '받은 제안'에 올라갑니다.", now)}${part("직접 보내는 곳", "글과 파일을 받아 메일이나 입점 신청서에 넣어 주세요.", own)}
    ${d.sent ? `<div class="kd-bar"><p></p><p class="acts"><button type="button" class="sub" data-sf="new">새로 홍보하기</button><button type="button" class="sub" data-look="sent">보낸 기록 보기</button><button type="button" class="main" data-look="list">대시보드 보기</button></p></div>` : sfBar(bad.length ? "위에 적힌 것을 고치면 보낼 수 있습니다." : "", 3, `<button type="button" class="main" data-sf="send"${sfBusy || bad.length ? " disabled" : ""}>${sfBusy ? "보내는 중" : left.length ? `${left.length}곳에 보내기` : "준비 끝내기"}</button>`)}`;
}
function sendHTML() {
  const d = (DB.send ||= sfNew());
  d.cat = true; d.attach ||= [];
  if (!d.goods.length && !d.sent) d.goods = catItems().map(mlId); // 카탈로그의 제품 모두 (안경원 매칭에 씀)
  d.goods = d.goods.filter((id) => { const p = sfItem(id); return p && confirmed(p); });
  if (!d.goods.length) Object.assign(d, { at: 1, sent: false }); else if (d.at > 2 && !sfPicked().length) d.at = 2;
  // 제목은 다른 화면과 같은 자리(맨 위)에 두고, 단계는 제목 아래 가로 줄로 둡니다 (브랜드 정보와 같은 방식)
  const step = [sfStep1, sfStep2, sfStep3, sfStep4][d.at - 1](), cut = step.indexOf("</h1></div>") + "</h1></div>".length;
  const head = step.slice(0, cut), body = step.slice(cut);
  return `<div class="wide kpage sf">${head}<nav class="in-tabs sf-steps" aria-label="보내는 순서">${sfStepsHTML()}</nav><div class="sf-main">${body}</div></div>`;
}
function sfStepsHTML() { // 위쪽 순서 줄
  const d = (DB.send ||= sfNew()), can = (i) => !d.sent && !sfBusy && (i === 0 || (d.goods.length && (i === 1 || Object.values(d.shops).some((x) => x.length))));
  return `<ol class="top-steps">${SF_STEPS.map((t, i) => { const done = i + 1 < d.at || d.sent, on = i + 1 === d.at; return `<li><button type="button" data-sf="at" data-v="${i + 1}"${on ? ' aria-current="step"' : ""}${done && !on ? ' class="done"' : ""}${can(i) ? "" : " disabled"}>${t}${done && !on ? '<span class="sr"> (끝냄)</span>' : ""}</button></li>`; }).join("")}</ol>`;
}

// 안경원에 올릴 링크. proposals.link는 2만 자까지라, 넘으면 AI 디자인을 뺀 짧은 링크(QR과 같음)로 보냅니다.
// 직접 올린 정면 사진은 product-photos(공개 상자)에 올리고 그 경로를 링크에 담습니다 (done_criteria_v3 9절 13). 올리지 못하면 링크가 비어 PDF로 안내합니다.
const SHARE_PATH = /^[0-9a-f-]{36}\/share\/[0-9a-f]{24}\.(jpg|png|webp)$/, shareBusy = new Set();
const sharePathOf = (p = S) => (p.photo && p.sharePhoto?.key === eyeKey(p.photo) && SHARE_PATH.test(p.sharePhoto.path) ? p.sharePhoto.path : "");
async function sharePhoto(p) {
  if (!p.photo || sharePathOf(p)) return sharePathOf(p);
  if (typeof sb === "undefined" || !sb || !USER) return "";
  try {
    const src = p.photo, file = await (await fetch(src)).blob(), sum = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    const name = [...new Uint8Array(sum)].slice(0, 12).map((n) => n.toString(16).padStart(2, "0")).join("");
    const path = `${USER.id}/share/${name}.${{ "image/png": "png", "image/webp": "webp" }[file.type] || "jpg"}`;
    const { error } = await sb.storage.from("product-photos").upload(path, file, { contentType: file.type });
    if (error && !/exists|duplicate/i.test(`${error.message} ${error.error || ""}`)) return "";
    if (p.photo === src) p.sharePhoto = { key: eyeKey(src), path };
    return sharePathOf(p);
  } catch { return ""; }
}
// 경로가 있으면 그것을 돌려주고, 없으면 올리기를 시작합니다 (끝나면 화면을 다시 그림)
function sharePhotoKick(p) {
  if (sharePathOf(p)) return true;
  if (shareBusy.has(p)) return false;
  shareBusy.add(p);
  sharePhoto(p).then((path) => { shareBusy.delete(p); if (path && document.activeElement?.id !== "sf-mail") render(); });
  return false;
}
const sfLink = () => { const t = S.photo && !sharePathOf(S) ? "" : shareLink(); return t.length > 20000 ? t.replace(/(#b=[^.]*)\..*$/, "$1") : t; };
// 안경원에는 제품마다 한 건씩 올리고, 다 올라가면 직접 보낼 곳까지 기록에 남깁니다.
async function sfSend() {
  const d = DB.send, db = DB, me = USER?.id, list = sfPicked(), todo = (x) => sfFor(x).filter((p) => !sfGot(x, p));
  if (sfBusy || d.sent || list.some((x) => todo(x).length && sfWrong(x))) return;
  // 보낸 기록에는 보낸 글, 메일 본문, 받는 사람, 그룹 이름을 그 순간 그대로 남깁니다 (보낸 제작물 화면에서 다시 봄). 옛 기록에는 이 칸들이 없습니다.
  const entry = (x, ps) => ({ shop: x.id, name: x.name, kind: x.kind, goods: ps.map((p) => ({ id: p.id, name: nameOf(p) })), files: sfWith(x), day: new Date().toISOString(), send: !!sfNow(x), ...sfSnap(x) });
  // 누른 때의 내용을 보냅니다. 기다리는 동안 화면을 옮겨도 달라지지 않습니다
  for (const x of list) if (sfNow(x)) for (const p of todo(x)) await sharePhoto(p); // 직접 올린 사진을 먼저 올려 링크에 담음
  const jobs = list.filter((x) => sfNow(x) && todo(x).length).map((x) => ({ x, message: sfText(x).trim(), log: entry(x, []), goods: todo(x).map((p) => [p, withVer(p, x.kind, sfLink)]) }));
  const own = list.filter((x) => !sfNow(x)).map((x) => entry(x, sfFor(x)));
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
// 보내는 순간의 글·메일·그룹. 메일 본문이 너무 길면 글만 남깁니다.
function sfSnap(x) {
  const g = x.group, out = { msg: sfText(x).trim(), cat: !!sfCat(x) };
  const grp = (typeof g === "string" ? g : g?.name || x.group_name || "") || (DB.send?.groups || []).find((y) => (y.shop_ids || []).includes(x.id))?.name || ""; // 안경원 그룹 이름 (서버의 그룹 표가 생기면 채워짐 [확인 필요])
  if (grp) out.grp = grp;
  if (!sfNow(x)) {
    try { const m = sfMail(x), html = sfClean(m.html); if (html.length <= 60000) out.mail = { subject: m.subject, html }; else out.mail = { subject: m.subject, html: "" }; } catch { /* 메일 본문을 못 만들면 글만 */ }
    const to = sfRcpt(x); if (to) out.to = to;
  }
  return out;
}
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
  return `<li><div><b>${esc(x.name)}</b><small>${dayText(x.day)}</small></div><div><span>${x.goods.map((g) => esc(g.name)).join(", ")}</span><small>${esc(x.files)}</small></div><span class="sf-own">${state(x)}<button type="button" class="link" data-sent="${esc(`${x.shop}|${x.day}`)}" aria-label="${esc(x.name)}에 보낸 내용 보기">내용 보기</button></span></li>`;
}
function sentHTML() {
  const list = sentList();
  return `<div class="wide sf"><div class="head"><h1>보낸 기록</h1><button type="button" class="main" data-sf="new">새로 보내기</button></div><p class="tip">어느 판매처에 어떤 제품을 보냈는지 모았습니다. 안경원에는 같은 제품을 두 번 보내지 않습니다.</p>
    ${list.length ? `<ul class="sf-last">${list.map(sentRow).join("")}</ul>` : `<div class="empty"><h2>아직 보낸 곳이 없습니다</h2><p>상세페이지를 승인하면 판매처에 보낼 수 있습니다.</p></div>`}</div>`;
}

/* 승인한 바로 뒤: 결과를 먼저 보여 주고, 보내기·고치기를 고릅니다 */
function readyHTML() {
  const i = DB.items.indexOf(S), wait = kvMade(S).filter((k) => !kvOk(S, k)), mall = onMallNow(S);
  return `<div class="wide sf"><div class="head"><h1>${esc(nameOf(S))} 상세페이지를 승인했습니다</h1></div>
    <section class="flow-next" aria-label="다음에 할 일"><div><b>${mall ? "안경원 웹에 올렸습니다" : "다음: 안경원 웹에 올리기"}</b><span>${mall ? "카탈로그로 홍보할 때 이 상세페이지를 골라 함께 보낼 수 있습니다." : "안경원 웹에 올린 상세페이지는 카탈로그로 홍보할 때 함께 보낼 수 있습니다."}</span></div><p class="acts">${mall ? `<button type="button" class="main" data-sf="new">홍보하기</button>` : `<button type="button" class="main" data-mt="mall" data-v="${i}">안경원 웹에 올리기</button>`}</p></section>
    <div class="approve"><div class="mini" inert aria-hidden="true"><div>${viewHTML("page")}</div></div><div>
      <h2>승인한 상세페이지</h2>
      <p class="acts"><button type="button" class="sub" data-sf="see" data-i="${i}" data-v="${S.kind}" data-back="ready">결과 보기</button><button type="button" class="sub" data-do="page">수정하기</button></p>
      <p class="acts">${wait.length ? `<button type="button" class="link" data-kv="${i}:${wait[0]}">${kvName(wait[0])}용도 승인하기</button>` : ""}<button type="button" class="link" data-look="pages">다른 상세페이지</button><button type="button" class="link" data-do="new">새 제품 등록</button></p></div></div></div>`;
}

/* 파일 받기. 인쇄 창에서 PDF로 저장합니다 */
function sfSee(p, k, back = "send") { DB.at = DB.items.indexOf(p); S = p; kvUse(p, k); buyerBack = back; go("buyer"); }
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
  if (sf === "one") return sfOne(S, b.dataset.way || "");
  if (sf === "many") return sfStart([S]);
  if (sf === "new") return sfStart();
  if (sf === "tocata") return look("cata"); // 카탈로그는 브랜드 전체 홍보물이라 한 제품을 앞세우지 않습니다
  if (sf === "towear") { AI.wear.item = Number(i); return look("wear"); }
  if (sf === "catsend") return flowPromote(); // 카탈로그 → 홍보하기. AI 매칭에서 고른 안경원이 있으면 미리 골라 둠
  if (sf === "copy") return copy(sfText(sfPicked().find((x) => x.id === v)), b);
  if (sf === "link") return copy(withVer(p, v, shareLink), b);
  if (sf === "see") return sfSee(p, v, b.dataset.back || "send");
  if (sf === "pdf") return sfPrint(p, v);
  if (sf === "cat") return sfPrintCat();
  if (sf === "send") return sfSend();
  if (sf === "mail") return sfOpenMail(v, b.dataset.w);
  if (sf === "gmail-draft") return gmailDraft(v);
  if (sf === "mail-reset") { delete sfMailEdit[v]; delete sfMine[v]; return render(); }
  if (sf === "fit") return sfAIFit(v);
  const d = DB.send;
  if (sf === "reset") { delete d.text[v]; return render(); }
  if (sf === "cur") { d.cur = v; AI.err.msg = ""; render(); return document.querySelector(`[data-sf="cur"][data-v="${CSS.escape(v)}"]`)?.focus(); }
  if (sf === "files") { d.cur = v; d.at = 3; }
  if (sf === "at") { d.at = Number(v); d.bad = {}; }
  if (sf === "way") d.way = v;
  look("send");
});
document.addEventListener("change", (e) => {
  const t = e.target, { sfGood, sfCat: book, sfShop, sfFit, sfAtt: att, v } = t.dataset || {}, d = DB.send;
  if (t.id === "sf-text") return save();
  let self = "";
  if (sfGood !== undefined) {
    const id = mlId(DB.items[Number(sfGood)]); self = `[data-sf-good="${sfGood}"]`;
    d.goods = t.checked ? DB.items.map((p) => p.id).filter((x) => x && (x === id || d.goods.includes(x))) : d.goods.filter((x) => x !== id);
    d.shops = {}; d.one = false; d.auto = false; sfPage = 1; // 제품이 바뀌면 추천 곳을 다시 골라 둠
  } else if (book !== undefined) { d.cat = t.checked; self = "[data-sf-cat]"; }
  else if (att !== undefined) { d.attach = t.checked ? [...new Set([...(d.attach || []), att])] : (d.attach || []).filter((x) => x !== att); self = `[data-sf-att="${CSS.escape(att)}"]`; }
  else if (sfShop !== undefined) { d.shops[sfShop] = t.checked ? sfDefault(sfShops().find((x) => x.id === sfShop)).map((p) => p.id) : []; self = `[data-sf-shop="${CSS.escape(sfShop)}"]`; }
  else if (sfFit !== undefined) { const now = d.shops[sfFit] || []; d.shops[sfFit] = t.checked ? [...now, v] : now.filter((x) => x !== v); self = `[data-sf-fit="${CSS.escape(sfFit)}"][data-v="${v}"]`; }
  else return;
  render(); document.querySelector(self)?.focus();
});
document.addEventListener("input", (e) => {
  if (e.target.id === "sf-to") { DB.mailTo = { ...DB.mailTo, [e.target.dataset.id]: e.target.value.trim() }; clearTimeout(sfRcptSave); sfRcptSave = setTimeout(save, 600); return; } // 판매처마다 저장
  if (e.target.id === "sf-mail") { const m = sfPicked().find((y) => y.id === e.target.dataset.id); sfMailEdit[m.id] = { key: sfMailKey(m), html: sfClean(e.target.innerHTML) }; document.querySelector('[data-sf="mail-reset"]').hidden = false; return; }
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
  for (const p of [a, b, c]) matchKeep(p, {}, false); // 예시: 안경원은 매칭한 곳만 나옵니다
  DB.sent = [{ shop: "s1", name: "담빛안경원", kind: "optician", goods: [{ id: mlId(a), name: nameOf(a) }], files: "글과 상세페이지 링크", day: ago(48), send: true }];
  MK.asks[0].item_key = a.id;
  if (screen !== "send" || at < 2) return;
  DB.send = { ...sfNew([a, b, c], at), one: false, cat: true };
  if (at > 2) for (const x of sfShops().filter((y) => y.n && sfDefault(y).length)) DB.send.shops[x.id] = sfDefault(x).map((p) => p.id);
}
