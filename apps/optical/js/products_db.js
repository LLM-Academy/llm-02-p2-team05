// 제품 표(Supabase products)를 읽어 EYEON 라인업 목록에 넣습니다. 설명: apps/server/sql/products_v1.sql
// 공개 읽기 정책(products: read, anon)만 씁니다. 로그인 정보나 비밀 키는 쓰지 않습니다.
// 브랜드 이름·소개는 brands 표에서, 색상은 product_colors 표에서 같이 읽습니다.
// 표가 비었거나 못 읽으면 mall_data.js의 예시를 그대로 둡니다.
const GRADE = { high: "고가", mid: "중가", low: "저가" }; // products.price_band 등급 코드 (금액은 아직 정하지 않음)
// 브랜드 웹의 견본 사진(apps/web/js/drawing.js SAMPLES)과 같은 사진. 예전 제품 행에 남은 `sample:<이름>`용
const SAMPLE_PHOTOS = { sample: "1602703522866-fb486308da5d", s2: "1574258495973-f010dfbb5371", s3: "1646083774155-2a40b675641d", s4: "1646084081219-1090f72a531c" };
const sampleUrl = (k) => (SAMPLE_PHOTOS[k] ? `https://images.unsplash.com/photo-${SAMPLE_PHOTOS[k]}?w=900&q=80&auto=format&fit=crop` : "");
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
      "pages(logo:copy->brand_page->>logo,listing_type,approved_at)",
    ].join(",");
    // 제품이 1000개를 넘어도 다 읽도록 400개씩 나눠 한꺼번에 받는다 (서버가 한 번에 주는 행 수 제한 때문)
    const base = `${CONFIG.url.replace(/\/$/, "")}/rest/v1/products?select=${select}&order=created_at.desc,id.asc&product_images.image_type=eq.front`; // 목록에는 대표(정면) 사진만. 나머지는 상세를 열 때 읽음
    const hdr = { apikey: CONFIG.key, Authorization: `Bearer ${CONFIG.key}` };
    const PAGE = 300, GROUP = 1, MAXP = 20; // 한 번에 하나씩: 세 개를 동시에 보내면 DB가 3초 제한(statement timeout)을 넘겨 실패한 적이 있음 (2026-12-16 로그)
    const one = async (k) => {
      for (let t = 0; t < 4; t++) {   // 바쁠 때 실패할 수 있어 간격을 늘려 가며 네 번까지 다시 시도
        try {
          const r = await fetch(`${base}&limit=${PAGE}&offset=${k * PAGE}`, { headers: hdr });
          if (r.ok) return await r.json();
        } catch { /* 다시 시도 */ }
        await new Promise((res) => setTimeout(res, 800 * (t + 1)));
      }
      return null;
    };
    const profP = fetch(`${CONFIG.url.replace(/\/$/, "")}/rest/v1/brands?select=id,public_profile&limit=300`, { headers: hdr }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
    const rows = [];
    for (let g = 0; g < MAXP; g += GROUP) {
      const got = await Promise.all(Array.from({ length: GROUP }, (_, i) => one(g + i)));
      let end = false;
      if (got.includes(null)) break; // 한 쪽이 끝내 실패하면 빈 곳이 생기므로 거기서 멈추고 읽은 만큼만 보여 줌
      for (const part of got) {
        rows.push(...part.filter((x) => x && x.id));
        if (part.length < PAGE) end = true;
      }
      if (end) break;
    }
    if (!rows.length) return;
    const profOf = new Map((await profP).map((b) => [b.id, b.public_profile]));
    // 제품별 문의 수 (DB 함수 product_inquiry_counts: 개수만 줌). 권한이 없으면 0으로 둠
    const inqCount = {};
    try {
      const rc = await fetch(`${CONFIG.url.replace(/\/$/, "")}/rest/v1/rpc/product_inquiry_counts`, { method: "POST", headers: { apikey: CONFIG.key, Authorization: `Bearer ${CONFIG.key}`, "Content-Type": "application/json" }, body: "{}" });
      if (rc.ok) for (const x of await rc.json()) inqCount[x.item_key] = Number(x.n) || 0;
    } catch {
      // 문의 수를 못 읽어도 제품 목록은 보여 줌
    }
    // 브랜드 웹 가입 날짜 (DB 함수 brand_joined_dates: 브랜드 id와 날짜만 줌). 못 읽으면 빈칸
    const joinedOf = new Map();
    try {
      const rj = await fetch(`${CONFIG.url.replace(/\/$/, "")}/rest/v1/rpc/brand_joined_dates`, { method: "POST", headers: { apikey: CONFIG.key, Authorization: `Bearer ${CONFIG.key}`, "Content-Type": "application/json" }, body: "{}" });
      if (rj.ok) for (const x of await rj.json()) joinedOf.set(x.brand_id, x.joined_at || "");
    } catch {
      // 가입 날짜를 못 읽어도 브랜드 목록은 보여 줌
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
          profile: profOf.get(key) || null, // 브랜드 이야기(긴 글). 없으면 null
          year: b.founded_year ?? undefined,
          joined: joinedOf.get(key) || "", // 브랜드 웹 가입 날짜 (최근 등록 순)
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
      // 예전에 `sample:s2`로 올라간 견본 사진은 상자에 없으므로 견본 사진 주소로 바꿔 읽습니다 (새로 올리는 것은 브랜드 웹이 상자에 올림)
      const pubUrl = (u) => { if (u.startsWith("sample:")) return sampleUrl(u.slice(7)); return pubUrlBox(u); };
      const pubUrlBox = (u) => { const bk = u.startsWith("product-images/") ? "product-images" : "product-photos", rest = bk === "product-images" ? u.slice(15) : u; return `${CONFIG.url.replace(/\/$/, "")}/storage/v1/object/public/${bk}/${rest.split("/").map(encodeURIComponent).join("/")}`; };
      const photo = pic ? pubUrl(pic.image_url) : undefined;
      // 상세페이지 중간에 넣는 사진 전부 (대표 사진 포함, 정렬 순서대로)
      const photos = pics.map((x) => pubUrl(x.image_url));
      items.push({
        id: p.id,
        makerId: p.brand_id, // 샘플 문의(inquiries.maker_id)로 보낼 브랜드
        photo,
        photos,
        brand: brandIds.get(key),
        name: p.model_name || "이름 없음",
        material: vocabMaterial(p.front_material) || p.front_material || "", // 분류 값(티타늄)으로 바꿈. 사전에 없는 글은 그대로 보여 줌
        use: vocabUse(p.product_type), // 용도 필터 (옛 값 "안경"도 "시력교정 안경"으로)
        weight: p.weight_g ?? undefined,
        size: p.lens_width_mm ? [p.lens_width_mm, p.bridge_mm, p.temple_length_mm] : undefined,
        colors: colors.length,
        colorNames: vocabColors(colors), // 색 이름도 사전 값(블랙)
        color: vocabColors(colors)[0] || "",     // 대표색
        colorCats: vocabColors(colors),          // 색 필터에는 가진 색 전부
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
        // 승인된 안경원용 상세페이지 문구(pages.copy)는 목록에서 읽지 않고, 상세를 열 때 loadItemDetail로 읽습니다.
        detail: undefined,
        hasPage: (Array.isArray(p.pages) ? p.pages : []).some((g) => g.listing_type === "optician" && g.approved_at),
        pageLogo: (() => {
          const lg = (Array.isArray(p.pages) ? p.pages : []).find((g) => g.listing_type === "optician" && g.approved_at)?.logo || "";
          const url = lg ? pubUrl(lg) : "";
          const bo = brands.find((x) => x.id === brandIds.get(key));
          if (bo && !bo.logo && url) bo.logo = url; // 브랜드 로고: 목록에도 씁니다 (글자 원 대신)
          return url;
        })(),
      });
    }
    BRANDS = brands;
    ITEMS = items;
    // 상세페이지 글과 사진 전부를 제품 하나만 읽어 옵니다 (목록은 가볍게 두기 위해)
    const pubOf = (u) => { if (u.startsWith("sample:")) return sampleUrl(u.slice(7)); return pubOfBox(u); };
    const pubOfBox = (u) => { const bk = u.startsWith("product-images/") ? "product-images" : "product-photos", rest = bk === "product-images" ? u.slice(15) : u; return `${CONFIG.url.replace(/\/$/, "")}/storage/v1/object/public/${bk}/${rest.split("/").map(encodeURIComponent).join("/")}`; };
    window.loadItemDetail = async (id) => {
      const it = ITEMS.find((i) => i.id === id);
      if (!it || it.detail !== undefined) return;
      it.detail = null; // 중복 요청 방지
      try {
        const base2 = `${CONFIG.url.replace(/\/$/, "")}/rest/v1`;
        const [pg, im] = await Promise.all([
          fetch(`${base2}/pages?product_id=eq.${id}&listing_type=eq.optician&approved_at=not.is.null&select=copy&limit=1`, { headers: hdr }).then((r) => (r.ok ? r.json() : [])),
          fetch(`${base2}/product_images?product_id=eq.${id}&rights_confirmed=eq.true&select=image_url,image_type,sort&order=sort.asc`, { headers: hdr }).then((r) => (r.ok ? r.json() : [])),
        ]);
        const c = pg[0]?.copy || null;
        if (c?.brand_page?.logo) c.brand_page.logo = pubOf(c.brand_page.logo);
        it.detail = c;
        const pics = im.filter((x) => x.image_url);
        if (pics.length) it.photos = pics.map((x) => pubOf(x.image_url));
      } catch { it.detail = null; }
      if (typeof show === "function") show();
    };
    const foot = document.querySelector("#foot");
    if (foot) foot.textContent = "지금 보이는 안경은 제품 표(DB)에서 읽어 왔습니다.";
    if (typeof show === "function") show();
  } catch {
    // 못 읽으면 예시를 그대로 둡니다
  }
})();
