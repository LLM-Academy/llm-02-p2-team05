// AI 브랜드·안경 추천. AI 서버(apps/server의 /ai/brands)가 매장 정보와 안경 값을 보고 맞는 브랜드, 안경, 브랜드+안경 묶음을 개수 제한 없이 맞는 만큼 고릅니다.
// 서버가 꺼져 있거나, 예시 안경원(?demo)이거나, 실패하면 mall.js의 규칙 추천을 그대로 씁니다.
// 보내는 것: 지역, 나이대, 가격대, 중요하게 보는 것, 소개, 더 필요한 안경(want), 지금 들이는 안경(stock), 안경 값. 이름·담당자·연락처는 보내지 않습니다.
const AT_HOME = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// 내 컴퓨터에서 서버를 다른 번호로 켰으면 주소 뒤에 ?ai=8001. 배포본은 브랜드 웹과 같은 주소의 AI 서버를 부릅니다.
const AI_URL = AT_HOME ? "http://localhost:" + (/[?&]ai=(\d{4,5})\b/.exec(location.search)?.[1] || 8000) : "https://4sight-eyewear.vercel.app";
const REC = { key: "", state: "idle", picks: [], items: [], sets: [], checked: false }; // state: idle, wait, ok, fail. checked: 검수 AI가 봤는지

const labels = (list, keys) => list.filter(([k]) => [].concat(keys || []).includes(k)).map(([, t]) => t);
const recKey = () => { const { biz = {}, shop = {} } = meta(); return JSON.stringify([USER?.id, biz.area, shop.ages, shop.price, shop.style, shop.intro, shop.want, shop.stock]); };

async function loadRec() {
  if (demo || !sb || !USER || !joined() || !infoDone()) return;
  const key = recKey();
  if (REC.key === key) return; // 매장 정보가 바뀌면 다시 묻습니다
  Object.assign(REC, { key, state: "wait", picks: [], items: [], sets: [] });
  const { biz = {}, shop = {} } = meta();
  const body = {
    shop: { area: biz.area || "", ages: labels(AGES, shop.ages), price: labels(PRICES, shop.price)[0] || "", style: labels(STYLES, shop.style), intro: (shop.intro || "").slice(0, 300),
      want: shop.want || {}, stock: shop.stock || {} }, // 더 필요한 안경·지금 들이는 안경도 보냄 (T1-05)
    brands: BRANDS.filter((b) => itemsOf(b.id).length).map((b) => ({ id: b.id, name: b.name,
      items: itemsOf(b.id).map(({ id, name, material, weight, colors, moq, lead, sample }) => ({ id, name, material, weight, colors, moq, lead, sample })) })),
  };
  let picks = null, items = [], sets = [], checked = false;
  try {
    const token = (await sb.auth.getSession()).data.session?.access_token;
    const r = await fetch(`${AI_URL}/ai/brands`, { method: "POST", body: JSON.stringify(body), signal: AbortSignal.timeout(60000),
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
    if (r.ok) {
      const out = await r.json();
      checked = out.checked === true;
      picks = (out.picks || []).filter((p) => brandOf(p.id));
      items = (out.items || []).filter((x) => ITEMS.some((i) => i.id === x.id));
      sets = (out.sets || []).filter((x) => brandOf(x.id)).map((x) => ({ ...x, items: (x.items || []).filter((id) => itemsOf(x.id).some((i) => i.id === id)) })).filter((x) => x.items.length);
    }
  } catch { /* 규칙 추천으로 */ }
  if (REC.key !== key) return; // 기다리는 사이에 매장 정보를 고치거나 로그아웃함
  const hasRecommendations = !!(picks && (picks.length || items.length || sets.length));
  Object.assign(REC, hasRecommendations ? { state: "ok", picks, items, sets, checked }
    : { state: "fail", picks: [], items: [], sets: [], checked: false });
  paintMall();
}
