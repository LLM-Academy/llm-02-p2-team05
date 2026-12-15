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
      "price_band", "moq", "lead_time_days", "sample_policy", "created_at", "origin_status",
      "brands(id,name,motto,story,founded_year,target_ages)",
      "product_colors(color_name,color_group,sort)",
      "product_images(image_url,image_type,sort,rights_confirmed)",
      "pages(copy,listing_type,approved_at)",
    ].join(",");
    const url = `${CONFIG.url.replace(/\/$/, "")}/rest/v1/products?select=${select}&order=created_at.desc&limit=1000`;
    const r = await fetch(url, { headers: { apikey: CONFIG.key, Authorization: `Bearer ${CONFIG.key}` } });
    if (!r.ok) return;
    const rows = await r.json();
    // 제품별 문의 수 (DB 함수 product_inquiry_counts: 개수만 줌). 권한이 없으면 0으로 둠
    const inqCount = {};
    try {
      const rc = await fetch(`${CONFIG.url.replace(/\/$/, "")}/rest/v1/rpc/product_inquiry_counts`, { method: "POST", headers: { apikey: CONFIG.key, Authorization: `Bearer ${CONFIG.key}`, "Content-Type": "application/json" }, body: "{}" });
      if (rc.ok) for (const x of await rc.json()) inqCount[x.item_key] = Number(x.n) || 0;
    } catch {
      // 문의 수를 못 읽어도 제품 목록은 보여 줌
    }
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
          // 고객층: 브랜드 웹의 주 손님 나이대 (young 20~30대, middle 40~50대, senior 60대 이상, kids 어린이·학생)
          ages: (Array.isArray(b.target_ages) ? b.target_ages : []).map((k) => ({ young: "20~30대", middle: "40~50대", senior: "60대 이상", kids: "어린이·학생" })[k]).filter(Boolean),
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
        .filter((x) => x.rights_confirmed && x.image_url)
        .slice().sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0));
      const pic = pics.find((x) => x.image_type === "front") || pics[0];
      // 상자 이름이 앞에 붙은 경로("product-images/…")는 그 상자에서, 아니면 product-photos에서 읽습니다 (Dalion 사진은 product-images에 있음).
      const pubUrl = (u) => { const bk = u.startsWith("product-images/") ? "product-images" : "product-photos", rest = bk === "product-images" ? u.slice(15) : u; return `${CONFIG.url.replace(/\/$/, "")}/storage/v1/object/public/${bk}/${rest.split("/").map(encodeURIComponent).join("/")}`; };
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
        origin: p.origin_status || "", // ok 국내 제조 확인, no 해외 제조, unsure 모름, 빈칸 미확인
        created: p.created_at || "",
        inq: inqCount[p.id] || 0,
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
