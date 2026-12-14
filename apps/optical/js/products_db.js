// 제품 표(Supabase products)를 읽어 도매몰 목록에 넣습니다. 설명: apps/server/sql/products_v1.sql
// 공개 읽기 정책(products: read, anon)만 씁니다. 로그인 정보나 비밀 키는 쓰지 않습니다.
// 브랜드 이름·소개는 brands 표에서, 색상은 product_colors 표에서 같이 읽습니다.
// 표가 비었거나 못 읽으면 mall_data.js의 예시를 그대로 둡니다.
const GRADE = { high: "고가", mid: "중가", low: "저가" }; // products.price_band 등급 코드 (금액은 아직 정하지 않음)
const SAMPLE = { paid: "유료", free: "무료 1회" }; // products.sample_policy 코드
(async () => {
  if (demo || !CONFIG.url || !CONFIG.key) return;
  try {
    const select = [
      "id", "brand_id", "model_name", "product_type", "frame_shape", "rim_type",
      "lens_width_mm", "bridge_mm", "temple_length_mm", "front_material", "weight_g",
      "price_band", "moq", "lead_time_days", "sample_policy", "created_at",
      "brands(id,name,motto,story,founded_year)",
      "product_colors(color_name,color_group,sort)",
      "product_images(image_url,image_type,sort,rights_confirmed)",
      "pages(copy,listing_type,approved_at)",
    ].join(",");
    const url = `${CONFIG.url.replace(/\/$/, "")}/rest/v1/products?select=${select}&order=created_at.desc&limit=200`;
    const r = await fetch(url, { headers: { apikey: CONFIG.key, Authorization: `Bearer ${CONFIG.key}` } });
    if (!r.ok) return;
    const rows = await r.json();
    if (!Array.isArray(rows) || !rows.length) return;

    const brandIds = new Map(), brands = [], items = [];
    for (const p of rows) {
      const b = p.brands || {};
      const key = p.brand_id;
      if (!brandIds.has(key)) {
        const id = `D${brandIds.size + 1}`;
        brandIds.set(key, id);
        brands.push({
          id,
          name: b.name || "브랜드",
          origin: "",
          price: "",
          motto: b.motto || "",
          story: b.story || "",
          year: b.founded_year ?? undefined,
        });
      }
      const colors = (Array.isArray(p.product_colors) ? p.product_colors : [])
        .slice()
        .sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0))
        .map((c) => c.color_name || c.color_group)
        .filter(Boolean);
      // 사진: 정면(front)을 먼저, 없으면 순서대로 첫 장. 상자는 공개이므로 공개 주소를 만듭니다.
      // 저작권 확인(rights_confirmed)과 실제 업로드된 사진만 씁니다. 없으면 mall.js가 그림으로 대신 보여 줍니다.
      const pics = (Array.isArray(p.product_images) ? p.product_images : [])
        .filter((x) => x.rights_confirmed && x.image_url && !x.image_url.startsWith("demo/"))
        .slice().sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0));
      const pic = pics.find((x) => x.image_type === "front") || pics[0];
      const pubUrl = (u) => `${CONFIG.url.replace(/\/$/, "")}/storage/v1/object/public/product-photos/${u.split("/").map(encodeURIComponent).join("/")}`;
      const photo = pic ? pubUrl(pic.image_url) : undefined;
      // 상세페이지 중간에 넣는 사진 전부 (대표 사진 포함, 정렬 순서대로)
      const photos = pics.map((x) => pubUrl(x.image_url));
      items.push({
        id: p.id,
        photo,
        photos,
        brand: brandIds.get(key),
        name: p.model_name || "이름 없음",
        material: p.front_material || "",
        weight: p.weight_g ?? undefined,
        size: p.lens_width_mm ? [p.lens_width_mm, p.bridge_mm, p.temple_length_mm] : undefined,
        colors: colors.length,
        colorNames: colors,
        moq: p.moq ?? undefined,
        lead: p.lead_time_days ?? undefined,
        sample: SAMPLE[p.sample_policy] || "",
        price: GRADE[p.price_band] || "",
        link: "",
        frame: p.frame_shape || "",
        rim: p.rim_type || "",
        kind: p.product_type || "",
        // 승인된 안경원용 상세페이지 문구(pages.copy). 없으면 null이고 mall.js가 기본 문구를 보여 줍니다.
        detail: (() => {
          const c = (Array.isArray(p.pages) ? p.pages : []).find((g) => g.listing_type === "optician" && g.approved_at)?.copy || null;
          if (c?.brand_page?.logo) c.brand_page.logo = pubUrl(c.brand_page.logo);
          // 브랜드 로고: 승인된 상세 문구에 있는 로고를 브랜드 목록에도 씁니다 (글자 원 대신)
          const bo = brands.find((x) => x.id === brandIds.get(key));
          if (bo && !bo.logo && c?.brand_page?.logo) bo.logo = c.brand_page.logo;
          return c;
        })(),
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
