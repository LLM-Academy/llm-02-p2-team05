// 제품 표(Supabase products)를 읽어 도매몰 목록에 넣습니다. 설명: apps/server/sql/products_v1.sql
// 공개 읽기 정책(products: read, anon)만 씁니다. 로그인 정보나 비밀 키는 쓰지 않습니다.
// 표가 비었거나 못 읽으면 mall_data.js의 예시를 그대로 둡니다.
const GRADE = { high: "고가", mid: "중가", low: "저가" }; // products.price 등급 코드 (금액은 아직 정하지 않음)
(async () => {
  if (demo || !CONFIG.url || !CONFIG.key) return;
  try {
    const url = `${CONFIG.url.replace(/\/$/, "")}/rest/v1/products?select=*&order=updated_at.desc&limit=200`;
    const r = await fetch(url, { headers: { apikey: CONFIG.key, Authorization: `Bearer ${CONFIG.key}` } });
    if (!r.ok) return;
    const rows = await r.json();
    if (!Array.isArray(rows) || !rows.length) return;

    const brandIds = new Map(), brands = [], items = [];
    for (const p of rows) {
      const name = p.brand || "브랜드";
      if (!brandIds.has(name)) {
        const id = `D${brandIds.size + 1}`;
        brandIds.set(name, id);
        brands.push({ id, name, origin: "", price: "", motto: "", year: undefined });
      }
      const colors = Array.isArray(p.colors) ? p.colors : [];
      items.push({
        id: p.item_key || p.id,
        brand: brandIds.get(name),
        name: p.name || "이름 없음",
        material: p.material || "",
        weight: p.weight_g ?? undefined,
        size: p.lens_mm ? [p.lens_mm, p.bridge_mm, p.temple_mm] : undefined,
        colors: colors.length,
        colorNames: colors,
        moq: p.moq ?? undefined,
        lead: p.lead_days ?? undefined,
        sample: p.sample || "",
        price: GRADE[p.price] || p.price || "",
        link: p.link || "",
        frame: p.shape || "",
        rim: p.rim || "",
        kind: p.kind || "",
      });
    }
    BRANDS = brands;
    ITEMS = items;
    const foot = document.querySelector("#foot");
    if (foot) foot.textContent = "지금 보이는 안경은 제품 표(DB)에서 읽어 왔습니다.";
    if (typeof show === "function") show();
  } catch {
    // 못 읽으면 예시를 그대로 둡니다
  }
})();
