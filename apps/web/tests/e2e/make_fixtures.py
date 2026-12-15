"""e2e·n8n 시험용 가상 데이터를 만듭니다. DB에는 아무것도 쓰지 않고 fixtures/ 폴더에 파일만 만듭니다.

만드는 것 (모두 지어낸 값, data_source = "e2e_fixture"):
  - 가상 브랜드 10곳, 브랜드마다 안경 10개 (사진은 Storage에 이미 있는 시연 사진 주소를 참조만 함)
  - 브랜드마다 치수 도면 1장 (그 브랜드 안경 6~10개가 무작위로 들어가고, 정면·측면 선 그림에 치수·사양이 다 적힘)\n  - 가상 안경원 10곳 (매장 사진은 직접 넣을 자리만 둠, 카카오 지도 링크는 좌표로 만든 링크)

실행 (저장소 맨 위에서):
  python apps/web/tests/e2e/make_fixtures.py
같은 SEED면 항상 같은 결과가 나옵니다. 값 풀은 fixtures/_product_pool.json (시연 안경 100개의 사양)입니다.
"""

import html
import json
import random
import urllib.parse
import uuid
from pathlib import Path

SEED = 20261216
HERE = Path(__file__).parent
OUT = HERE / "fixtures"
NS = uuid.UUID("0b6f6c3e-4f7a-5d0e-9a51-e2e000000001")
STORAGE = "https://yrxcpyiyzucprbswqwnz.supabase.co/storage/v1/object/public/product-photos/"
SRC = "e2e_fixture"

BRANDS = [
    ("모란옵틱", "MR", "대구", "대구 달서구의 작은 공방에서 시작한 티타늄 전문 브랜드", "가볍게, 오래", ["소재", "착용감"], ["middle", "senior"]),
    ("해뜨락", "HT", "대구", "아침 햇살 같은 연한 색의 아세테이트 안경을 만든다", "하루의 첫 안경", ["디자인"], ["young"]),
    ("오리온프레임", "OR", "대구", "금속 가공 30년 협력 공장에서 직접 만든다", "가는 선, 단단한 마음", ["소재", "가격"], ["middle"]),
    ("루나벨", "LB", "서울", "둥근 테와 부드러운 색을 중심으로 한 소량 생산 브랜드", "달처럼 둥글게", ["디자인", "한정 생산"], ["young"]),
    ("단청아이웨어", "DC", "대구", "전통 색을 안경 색으로 옮기는 브랜드", "색으로 읽는 얼굴", ["디자인"], ["young", "middle"]),
    ("바람결안경", "BR", "부산", "TR90 소재로 가볍고 잘 휘는 안경을 만든다", "바람처럼 가볍게", ["착용감", "가격"], ["young", "middle"]),
    ("청솔옵티컬", "CS", "대구", "어른 얼굴에 맞춘 큰 사이즈와 조절 쉬운 코받침", "편안한 어른의 안경", ["착용감"], ["senior"]),
    ("아라공방", "AR", "서울", "수작업 아세테이트 가공 한정판", "하나씩, 천천히", ["한정 생산", "소재"], ["middle"]),
    ("새벽빛프레임", "SB", "대구", "무테·반무테 위주의 얇고 단정한 안경", "보이지 않는 프레임", ["디자인", "착용감"], ["middle", "senior"]),
    ("월광아이", "WG", "대구", "보잉·하금테 클래식을 현대 비율로 다시 그린다", "오래된 새것", ["디자인", "소재"], ["young", "middle"]),
]

# 이름, 시도, 시군구, 근사 좌표(위도, 경도) [미검증: 동네 중심 근처 값이고 실제 가게 위치가 아님]
SHOPS = [
    ("해든안경원 수성점", "대구광역시", "수성구", 35.8581, 128.6307),
    ("소담안경 중앙점", "대구광역시", "중구", 35.8714, 128.6014),
    ("맑은눈안경 합정점", "서울특별시", "마포구", 37.5663, 126.9019),
    ("바다보다안경 해운대점", "부산광역시", "해운대구", 35.1631, 129.1635),
    ("아름드리안경 둔산점", "대전광역시", "서구", 36.3555, 127.3838),
    ("별빛안경원 첨단점", "광주광역시", "북구", 35.2100, 126.8430),
    ("초록안경 영통점", "경기도", "수원시 영통구", 37.2596, 127.0466),
    ("이든안경원 성산점", "경상남도", "창원시 성산구", 35.2270, 128.6811),
    ("다온안경 흥덕점", "충청북도", "청주시 흥덕구", 36.6372, 127.4290),
    ("한라눈안경 제주점", "제주특별자치도", "제주시", 33.4996, 126.5312),
]

AGES = ["young", "middle", "senior", "kids"]
STYLE_IDS = ["design", "fit", "material", "price", "few"]
WANT_SHAPES = ["round", "oval", "square", "rect", "cat", "poly", "aviator", "browline"]
WANT_MATS = ["ti", "ac", "metal", "tr"]
SHAPE_WEB = {"라운드": "round", "오벌": "oval", "스퀘어": "square", "직사각": "rect", "캣아이": "cat", "다각": "poly", "보잉": "aviator", "하금테": "browline"}
RIM_WEB = {"풀림": "full", "반무테": "half", "무테": "rimless"}
MAT_WEB = {"titanium": "ti", "acetate": "ac", "metal": "metal", "soft": "tr"}
BAND_PRICE = {"low": "10만 원 아래", "mid": "10만~20만 원", "high": "20만 원 넘게"}
FLOORS = ["밝은 오크 마루", "연회색 폴리싱 타일", "짙은 월넛 마루", "화이트 비닐 타일"]
WALLS = ["오프화이트 페인트", "연한 베이지 페인트", "회색 마이크로시멘트", "연녹색 포인트 벽 + 화이트"]
LEVELS = [("top", 170), ("mid", 140), ("low", 100)]  # 선반 단 이름, 바닥에서 진열 높이(cm)


def dxf_slot(model):
    """DXF 칸만 있고 파일은 만들지 않습니다. fixtures/dxf/<모델명>.dxf 를 넣으면 present가 true가 됩니다."""
    path = f"dxf/{model}.dxf"
    return {"dxf": {"path": path, "present": (OUT / path).exists()}}


def uid(*parts):
    return str(uuid.uuid5(NS, "/".join(str(p) for p in parts)))


def url(path):
    return STORAGE + path


# ---------------------------------------------------------------- 브랜드·제품
def make_brands_products(rnd, pool):
    pool = pool[:]
    rnd.shuffle(pool)
    brands, products = [], []
    for bi, (name, code, region, story, motto, strengths, ages) in enumerate(BRANDS):
        bid = uid("brand", code)
        brands.append({
            "id": bid, "name": name, "region": region, "email": f"e2e_brand_{bi + 1:02d}@example.test",
            "target_ages": ages, "sales_channels": rnd.sample(["안경원", "온라인", "편집숍", "도매몰"], 2),
            "makes_own": rnd.random() < 0.7, "monthly_capacity": rnd.choice([300, 500, 800, 1200, 2000]),
            "story": story + " [가상]", "founded_year": rnd.randint(2008, 2023), "motto": motto, "strengths": strengths,
            "quote": f"{name}는 {motto}라는 말로 시작했습니다.", "data_source": SRC, "fictional": True,
        })
        for pi in range(10):
            s = pool[bi * 10 + pi]
            pid = uid("product", code, pi + 1)
            imgs = [{"type": i["t"], "path": i["u"], "url": url(i["u"])} for i in s["imgs"]]
            products.append({
                "id": pid, "brand_id": bid, "brand_name": name, "model_name": f"{code}-{pi + 1:02d}",
                "product_type": s["type"], "frame_shape": s["shape"], "rim_type": s["rim"],
                "lens_width_mm": s["lens_w"], "bridge_mm": s["bridge"], "temple_length_mm": s["temple"],
                "lens_height_mm": s["lens_h"], "frame_width_mm": s["frame_w"],
                "front_material": s["mat"], "material_group": s["mat_group"], "weight_g": s["weight_g"],
                "target_gender": s["gender"], "hinge_type": s["hinge"], "price_band": s["band"],
                "retail_price_krw": s["price"], "selling_points": s["points"], "fit_features": s["fit"],
                "moq": rnd.choice([10, 20, 30, 50]), "lead_time_days": rnd.choice([7, 10, 14, 21]),
                "sample_policy": rnd.choice(["free", "paid"]), "images": imgs,
                "cad": dxf_slot(f"{code}-{pi + 1:02d}"), "data_source": SRC, "image_source_note": "시연 사진 주소를 참조만 함 (원본 제품과 이름·브랜드는 다름)",
            })
    return brands, products


# ---------------------------------------------------------------- 브랜드 치수 도면
def size_grade(frame_w):
    # 규칙(가정): 전체 폭 127 이하 작음, 128~138 보통, 139 이상 큼
    return "small" if frame_w <= 127 else "medium" if frame_w <= 138 else "large"


GRADE_KO = {"small": "작은 얼굴", "medium": "보통 얼굴", "large": "큰 얼굴"}


def rim_path(shape, w, h):
    """렌즈 테두리 경로 (가운데가 0,0, 단위 px)."""
    rx, ry = w / 2, h / 2
    if shape in ("라운드", "오벌", "기타"):
        k = 0.5523 if shape == "라운드" else 0.52
        return (f"M{-rx} 0C{-rx} {-ry * k * 1.8:.1f} {-rx * k * 1.8:.1f} {-ry} 0 {-ry}C{rx * k * 1.8:.1f} {-ry} {rx} {-ry * k * 1.8:.1f} {rx} 0"
                f"C{rx} {ry * k * 1.8:.1f} {rx * k * 1.8:.1f} {ry} 0 {ry}C{-rx * k * 1.8:.1f} {ry} {-rx} {ry * k * 1.8:.1f} {-rx} 0Z")
    if shape in ("스퀘어", "직사각", "하금테"):
        r = min(w, h) * (0.16 if shape == "스퀘어" else 0.1)
        return f"M{-rx + r} {-ry}H{rx - r}Q{rx} {-ry} {rx} {-ry + r}V{ry - r}Q{rx} {ry} {rx - r} {ry}H{-rx + r}Q{-rx} {ry} {-rx} {ry - r}V{-ry + r}Q{-rx} {-ry} {-rx + r} {-ry}Z"
    if shape == "캣아이":
        return f"M{-rx} {-ry * 0.2}L{-rx * 0.55} {-ry}Q{rx * 0.2} {-ry * 1.05} {rx} {-ry * 0.8}Q{rx * 1.02} {ry * 0.5} {rx * 0.35} {ry}Q{-rx * 0.5} {ry * 1.02} {-rx} {ry * 0.2}Z"
    if shape == "다각":
        return f"M{-rx * 0.55} {-ry}H{rx * 0.55}L{rx} {-ry * 0.35}V{ry * 0.35}L{rx * 0.55} {ry}H{-rx * 0.55}L{-rx} {ry * 0.35}V{-ry * 0.35}Z"
    if shape == "보잉":
        return f"M{-rx} {-ry * 0.75}Q{-rx} {-ry} {-rx * 0.8} {-ry}H{rx * 0.8}Q{rx} {-ry} {rx} {-ry * 0.75}Q{rx} {ry * 0.7} {rx * 0.35} {ry}Q{-rx * 0.2} {ry * 1.05} {-rx * 0.8} {ry * 0.6}Q{-rx} {ry * 0.2} {-rx} {-ry * 0.75}Z"
    return f"M{-rx} 0A{rx} {ry} 0 1 0 {rx} 0A{rx} {ry} 0 1 0 {-rx} 0Z"


def dim_line(x1, y1, x2, y2, text, off=0, vertical=False):
    """치수선: 양 끝 화살표와 가운데 글자."""
    a = 4
    if vertical:
        return (f'<g stroke="#c0392b" fill="#c0392b" stroke-width="0.8"><line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/>'
                f'<path d="M{x1} {y1}l-{a / 2} {a}h{a}zM{x2} {y2}l-{a / 2} -{a}h{a}z" stroke="none"/>'
                f'<text x="{x1 + 6}" y="{(y1 + y2) / 2 + 3}" stroke="none" font-size="10" font-weight="700">{esc(text)}</text></g>')
    return (f'<g stroke="#c0392b" fill="#c0392b" stroke-width="0.8"><line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/>'
            f'<path d="M{x1} {y1}l{a} -{a / 2}v{a}zM{x2} {y2}l-{a} -{a / 2}v{a}z" stroke="none"/>'
            f'<text x="{(x1 + x2) / 2}" y="{y1 + off}" text-anchor="middle" stroke="none" font-size="10" font-weight="700">{esc(text)}</text></g>')


def product_drawing(p, ox, oy):
    """안경 하나의 정면·측면 도면. (ox, oy)는 칸의 왼쪽 위. 1mm = 2px."""
    s = 2.0
    lw, br, tl, lh, fw = p["lens_width_mm"], p["bridge_mm"], p["temple_length_mm"], p["lens_height_mm"], p["frame_width_mm"]
    ext = max(0.0, (fw - 2 * lw - br) / 2)          # 렌즈 바깥 엔드피스 길이
    cx, cy = ox + 175, oy + 112
    sw = 2.2 if p["rim_type"] == "풀림" else 1.2
    parts = []
    for side in (-1, 1):
        lx = cx + side * (br / 2 + lw / 2) * s
        d = rim_path(p["frame_shape"], lw * s, lh * s)
        dash = ' stroke-dasharray="4 3"' if p["rim_type"] == "무테" else ""
        parts.append(f'<path d="{d}" transform="translate({lx:.1f} {cy})" fill="#e6f1f6" fill-opacity=".6" stroke="#222" stroke-width="{sw}"{dash}/>')
        if p["rim_type"] == "반무테":
            parts.append(f'<path d="M{lx - lw * s / 2:.1f} {cy + lh * s * 0.28:.1f}Q{lx:.1f} {cy + lh * s * 0.62:.1f} {lx + lw * s / 2:.1f} {cy + lh * s * 0.28:.1f}" fill="none" stroke="#fff" stroke-width="3"/>')
        if p["frame_shape"] == "하금테":
            parts.append(f'<rect x="{lx - lw * s / 2:.1f}" y="{cy - lh * s / 2:.1f}" width="{lw * s:.1f}" height="{lh * s * 0.24:.1f}" fill="#222" fill-opacity=".85"/>')
        ex = lx + side * (lw * s / 2)
        parts.append(f'<line x1="{ex:.1f}" y1="{cy - lh * s * 0.25:.1f}" x2="{ex + side * ext * s:.1f}" y2="{cy - lh * s * 0.25:.1f}" stroke="#222" stroke-width="{sw + 1}"/>'
                     f'<rect x="{ex + side * ext * s - 3:.1f}" y="{cy - lh * s * 0.25 - 5:.1f}" width="6" height="10" fill="#555"/>')
    parts.append(f'<path d="M{cx - br / 2 * s - 2:.1f} {cy - lh * s * 0.28:.1f}Q{cx:.1f} {cy - lh * s * 0.28 - 12:.1f} {cx + br / 2 * s + 2:.1f} {cy - lh * s * 0.28:.1f}" fill="none" stroke="#222" stroke-width="{sw}"/>')
    # 치수선 (정면)
    left = cx - (br / 2 + lw) * s
    right_in = cx + (br / 2) * s
    yb = cy + lh * s / 2 + 18
    parts.append(dim_line(left, yb, left + lw * s, yb, f"렌즈 폭 {lw}", 13))
    parts.append(dim_line(cx - br / 2 * s, cy - lh * s / 2 - 14, cx + br / 2 * s, cy - lh * s / 2 - 14, f"브릿지 {br}", -4))
    parts.append(dim_line(cx + (br / 2 + lw) * s + 12, cy - lh * s / 2, cx + (br / 2 + lw) * s + 12, cy + lh * s / 2, f"렌즈 높이 {lh}", 0, True))
    parts.append(dim_line(cx - fw / 2 * s, yb + 22, cx + fw / 2 * s, yb + 22, f"전체 폭 {fw}", 13))
    parts.append(f'<text x="{cx}" y="{oy + 30}" text-anchor="middle" font-size="10" fill="#555">정면 (mm, 1mm = 2px)</text>')
    # 측면
    sx, sy = ox + 440, oy + 105
    L = tl * s * 0.62
    parts.append(f'<path d="M{sx} {sy}H{sx + L:.1f}Q{sx + L + 40:.1f} {sy} {sx + L + 55:.1f} {sy + 12}L{sx + tl * s * 0.78:.1f} {sy + 38}" fill="none" stroke="#222" stroke-width="{sw + 1.2}" stroke-linecap="round"/>')
    parts.append(f'<rect x="{sx - 5}" y="{sy - 7}" width="10" height="14" fill="#555"/>')
    parts.append(dim_line(sx, sy - 20, sx + tl * s * 0.78, sy - 20, f"다리 길이 {tl}", -5))
    parts.append(f'<text x="{sx + 80}" y="{oy + 30}" text-anchor="middle" font-size="10" fill="#555">측면</text>')
    return "\n".join(parts)


def drawing_item(rnd, no, p):
    grade = size_grade(p["frame_width_mm"])
    return {
        "no": no, "product_id": p["id"], "model_name": p["model_name"], "size_code": f"{p['lens_width_mm']}-{p['bridge_mm']}-{p['temple_length_mm']}",
        "dimensions_mm": {"lens_width": p["lens_width_mm"], "bridge": p["bridge_mm"], "temple_length": p["temple_length_mm"],
                          "lens_height": p["lens_height_mm"], "frame_width": p["frame_width_mm"],
                          "endpiece_each_side": round(max(0.0, (p["frame_width_mm"] - 2 * p["lens_width_mm"] - p["bridge_mm"]) / 2), 1)},
        "size_grade": grade, "size_grade_ko": GRADE_KO[grade], "size_grade_rule": "전체 폭 127 이하 작음 · 128~138 보통 · 139 이상 큼 (가정)",
        "views": {"front": {"lens_shape": p["frame_shape"], "rim_type": p["rim_type"]}, "side": {"temple_length": p["temple_length_mm"], "hinge": p["hinge_type"]}},
        "spec": {"product_type": p["product_type"], "front_material": p["front_material"], "material_group": p["material_group"], "weight_g": p["weight_g"],
                 "target_gender": p["target_gender"], "hinge_type": p["hinge_type"], "price_krw": p["retail_price_krw"], "price_band": p["price_band"],
                 "moq": p["moq"], "lead_time_days": p["lead_time_days"], "sample_policy": p["sample_policy"]},
        "fit_features": p["fit_features"], "selling_points": p["selling_points"],
        "images": p["images"], "cad": p["cad"], "tolerance_mm": 0.5,
    }


def make_brand_drawings(rnd, brands, products):
    out = []
    for bi, b in enumerate(brands, start=1):
        mine = [p for p in products if p["brand_id"] == b["id"]]
        n = rnd.randint(6, 10)
        pick = rnd.sample(mine, n)
        items = [drawing_item(rnd, i, p) for i, p in enumerate(pick, start=1)]
        out.append({
            "id": uid("drawing", bi), "brand_id": b["id"], "brand_name": b["name"], "sheet_no": f"DWG-{BRANDS[bi - 1][1]}-001", "revision": "A",
            "title": f"{b['name']} 치수 도면 ({n}개)", "unit": "mm", "tolerance_note": "치수 공차 ±0.5mm (가정)", "item_count": n, "items": items,
            "source_products": [p["id"] for p in pick], "data_source": SRC, "fictional": True,
        })
    return out


def drawing_svg(sheet, products_by_id):
    n = len(sheet["items"])
    RH, W = 250, 1060
    H = 70 + n * RH + 30
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="sans-serif" font-size="11"><rect width="100%" height="100%" fill="#fff"/>',
         f'<text x="20" y="28" font-size="18" font-weight="700">{esc(sheet["title"])}</text>',
         f'<text x="20" y="48" fill="#555">도면 번호 {esc(sheet["sheet_no"])} · 개정 {sheet["revision"]} · 단위 {sheet["unit"]} · {esc(sheet["tolerance_note"])} · 지어낸 시험 도면</text>']
    for i, it in enumerate(sheet["items"]):
        p = products_by_id[it["product_id"]]
        oy = 66 + i * RH
        o.append(f'<rect x="10" y="{oy}" width="{W - 20}" height="{RH - 10}" fill="none" stroke="#bbb"/>')
        o.append(f'<text x="22" y="{oy + 20}" font-size="14" font-weight="700">{it["no"]}. {esc(sheet["brand_name"])} {esc(it["model_name"])} <tspan fill="#c0392b">{it["size_code"]}</tspan></text>')
        o.append(product_drawing(p, 10, oy + 14))
        sp, tx, ty = it["spec"], 730, oy + 42
        lines = [f'모양·림  {p["frame_shape"]} · {p["rim_type"]}', f'소재  {p["front_material"]}', f'무게  {sp["weight_g"]}g · 힌지 {esc(sp["hinge_type"])}',
                 f'사이즈 등급  {it["size_grade_ko"]}', f'엔드피스  한쪽 {it["dimensions_mm"]["endpiece_each_side"]}mm', f'가격  {sp["price_krw"]:,}원 ({sp["price_band"]})',
                 f'최소 주문 {sp["moq"]}개 · 납기 {sp["lead_time_days"]}일 · 샘플 {sp["sample_policy"]}']
        for k, t in enumerate(lines):
            o.append(f'<text x="{tx}" y="{ty + k * 16}">{esc(t)}</text>')
        for k, t in enumerate(it["fit_features"][:3]):
            o.append(f'<text x="{tx}" y="{ty + 126 + k * 14}" fill="#555" font-size="10">· {esc(t[:34])}</text>')
    o.append("</svg>")
    return "\n".join(o)


def make_shops(rnd, products):
    shops = []
    cred_file = OUT / "store_photos" / "credits.json"
    credits = {c["file"]: c for c in json.loads(cred_file.read_text(encoding="utf-8"))} if cred_file.exists() else {}
    for si, (name, sido, sigungu, lat, lng) in enumerate(SHOPS, start=1):
        ages = rnd.sample(AGES[:3], rnd.choice([1, 2]))
        price = rnd.choice(["low", "mid", "high"])
        have = rnd.sample(products, 8)
        stock = {"type": ["optical"], "shape": sorted({SHAPE_WEB[p["frame_shape"]] for p in have if p["frame_shape"] in SHAPE_WEB}),
                 "rim": sorted({RIM_WEB[p["rim_type"]] for p in have if p["rim_type"] in RIM_WEB}),
                 "material": sorted({MAT_WEB[p["material_group"]] for p in have if p["material_group"] in MAT_WEB}), "color": []}
        want = {"type": ["optical"], "shape": rnd.sample(WANT_SHAPES, 2), "rim": [rnd.choice(["full", "half", "rimless"])],
                "material": rnd.sample(WANT_MATS, 2), "color": rnd.sample(["black", "silver", "brown", "gold", "navy"], 2),
                "sample": rnd.choice(["free", "any"]), "price": price}
        addr = f"{sido} {sigungu} 가상로{rnd.randint(1, 9)}길 {rnd.randint(1, 99)}"
        shops.append({
            "id": uid("shop", si), "name": name, "area": f"{sido.replace('광역시', '').replace('특별자치도', '').replace('특별시', '')} {sigungu}",
            "address": addr + " (가상)", "lat": lat, "lng": lng, "coord_note": "동네 중심 근처 근사값 [미검증], 실제 매장 위치 아님",
            "kakao_map_url": kakao_link(name, lat, lng),
            "store_photo": f"store_photos/shop_{si:02d}.jpg", "store_photo_present": (OUT / f"store_photos/shop_{si:02d}.jpg").exists(),
            "store_photo_credit": credits.get(f"shop_{si:02d}.jpg"), "store_photo_note": "시험용 무료 라이선스 사진 (출처는 store_photos/CREDITS.md). 가상 안경원과 무관한 다른 매장 사진",
            "ages": ages, "price": price, "styles": rnd.sample(STYLE_IDS, 2),
            "intro": f"{sigungu}에서 {rnd.choice(['가족 단위', '직장인', '학생', '단골'])} 손님이 많은 동네 안경원입니다. [가상]",
            "hours": rnd.choice(["매일 10:00~20:00", "월~토 10:00~19:30", "매일 09:30~20:30"]),
            "stock": stock, "want": want, "email": f"e2e_shop_{si:02d}@example.test", "data_source": SRC, "fictional": True,
        })
    return shops


def kakao_link(name, lat, lng):
    return f"https://map.kakao.com/link/map/{urllib.parse.quote(name)},{lat},{lng}"


def esc(s):
    return html.escape(str(s), quote=True)


def gallery(brands, sheets, products_by_id, shops):
    rows = []
    for b, sh in zip(brands, sheets):
        thumbs = "".join(f'<figure><img src="{esc(products_by_id[it["product_id"]]["images"][0]["url"])}" loading="lazy" width="120"><figcaption>{esc(it["model_name"])} {it["size_code"]}</figcaption></figure>' for it in sh["items"])
        rows.append(f'<section><h2>{esc(b["name"])} <small>{esc(b["region"])} · 도면 {sh["item_count"]}개</small></h2><p>{esc(b["story"])}</p>'
                    f'<div class="t">{thumbs}</div><img src="drawings/brand_{BRANDS_IDX[b["id"]]:02d}.svg" width="1060"></section>')
    srows = "".join(f'<tr><td>{esc(s["name"])}</td><td>{esc(s["area"])}</td><td>{esc(s["store_photo"])}</td><td><a href="{esc(s["kakao_map_url"])}" target="_blank" rel="noopener">지도</a></td></tr>' for s in shops)
    return ('<!doctype html><meta charset="utf-8"><title>e2e 가상 브랜드 10곳과 치수 도면</title>'
            '<style>body{font:14px sans-serif;margin:24px;max-width:1120px}section{margin:0 0 48px;border-top:2px solid #333;padding-top:8px}.t{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}'
            'figure{margin:0;font-size:11px}td,th{border:1px solid #ccc;padding:6px;text-align:left}table{border-collapse:collapse}small{color:#777}</style>'
            '<h1>e2e 가상 브랜드 10곳과 치수 도면</h1><p>모두 지어낸 값입니다. DB에 넣지 않은 시험 파일입니다.</p>' + "".join(rows) +
            '<h1>가상 안경원 10곳 (매장 사진 넣을 자리)</h1><table><tr><th>이름</th><th>지역</th><th>사진 경로</th><th>카카오 지도</th></tr>' + srows + '</table>')


BRANDS_IDX = {uid("brand", b[1]): i for i, b in enumerate(BRANDS, start=1)}


def main():
    rnd = random.Random(SEED)
    pool = json.loads((OUT / "_product_pool.json").read_text(encoding="utf-8"))
    brands, products = make_brands_products(rnd, pool)
    shops = make_shops(rnd, products)
    sheets = make_brand_drawings(rnd, brands, products)
    by_id = {p["id"]: p for p in products}
    (OUT / "drawings").mkdir(exist_ok=True)
    (OUT / "store_photos").mkdir(exist_ok=True)
    (OUT / "dxf").mkdir(exist_ok=True)
    for i, sh in enumerate(sheets, start=1):
        (OUT / f"drawings/brand_{i:02d}.json").write_text(json.dumps(sh, ensure_ascii=False, indent=1), encoding="utf-8")
        (OUT / f"drawings/brand_{i:02d}.svg").write_text(drawing_svg(sh, by_id), encoding="utf-8")
    dump = lambda name, v: (OUT / name).write_text(json.dumps(v, ensure_ascii=False, indent=1), encoding="utf-8")
    dump("brands.json", brands)
    dump("products.json", products)
    dump("shops.json", shops)
    dump("e2e_dataset_v1.json", {"seed": SEED, "data_source": SRC, "brands": brands, "products": products, "drawings": sheets, "shops": shops})
    (OUT / "index.html").write_text(gallery(brands, sheets, by_id, shops), encoding="utf-8")
    print(f"브랜드 {len(brands)} · 제품 {len(products)} · 도면 {len(sheets)} (도면별 제품 수 {[x['item_count'] for x in sheets]}) · 안경원 {len(shops)}")


if __name__ == "__main__":
    main()
