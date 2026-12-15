"""가상 브랜드 로고(900x360 PNG)를 만들어 Storage(product-photos/virtual/brands/)에 올리고,
각 브랜드 제품 상세페이지(pages.copy.brand_page.logo)에 연결합니다. 이미 로고가 있는 브랜드는 건너뜁니다.

실행: python make_brand_logos.py --env apps/server/.env --out <그림 저장 폴더> [--dry]
- 모양(14종) x 색(12가지)을 브랜드마다 다르게 조합합니다. 글꼴은 맑은 고딕(Windows 기본)입니다.
- 가상 브랜드(data_source=demo_synthetic)만 만듭니다. 스크래핑한 실제 브랜드는 건드리지 않습니다.
- 비밀 키는 --env 파일에서 읽기만 하고 출력하지 않습니다.
"""
import argparse, json, math, os, sys, urllib.parse, urllib.request, urllib.error, uuid
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from upload_mock_photos import read_env

W, H, S = 900, 360, 2  # 최종 크기, 2배로 그린 뒤 줄임
NS = uuid.UUID("5a1d2c3e-0000-4000-8000-00000000f0e3")
FONT_B = "C:/Windows/Fonts/malgunbd.ttf"
FONT_R = "C:/Windows/Fonts/malgun.ttf"
PALETTE = ["#2b2b2b", "#1f4e79", "#7a3b2e", "#2e6b4f", "#5b3a7a", "#b3541e", "#0f6b73", "#8a6d1d", "#a23b5b", "#3f5d2a", "#45566b", "#6b4f3a"]


def poly(d, pts, c):
    d.polygon([(x * S, y * S) for x, y in pts], fill=c)


def symbol(kind, d, c, bg):
    """220x220 영역 (좌표 60..280, 70..290)에 모양을 그린다."""
    x0, y0 = 60, 70
    r = lambda a, b, w, h: [(x0 + a) * S, (y0 + b) * S, (x0 + a + w) * S, (y0 + b + h) * S]
    if kind == 0:  # 더하기
        d.rectangle(r(85, 0, 50, 220), fill=c); d.rectangle(r(0, 85, 220, 50), fill=c)
    elif kind == 1:  # 고리와 점
        d.ellipse(r(0, 0, 220, 220), fill=c); d.ellipse(r(35, 35, 150, 150), fill=bg); d.ellipse(r(80, 80, 60, 60), fill=c)
    elif kind == 2:  # 육각형
        pts = [(x0 + 110 + 110 * math.cos(math.radians(60 * i - 30)), y0 + 110 + 110 * math.sin(math.radians(60 * i - 30))) for i in range(6)]
        poly(d, pts, c)
        pts2 = [(x0 + 110 + 58 * math.cos(math.radians(60 * i - 30)), y0 + 110 + 58 * math.sin(math.radians(60 * i - 30))) for i in range(6)]
        poly(d, pts2, bg)
    elif kind == 3:  # 세 줄
        for i in range(3):
            d.rectangle(r(i * 80, 0, 50, 220), fill=c)
    elif kind == 4:  # 물결
        for i in range(3):
            pts = [(x0 + t, y0 + 40 + i * 62 + 22 * math.sin(t / 220 * 4 * math.pi)) for t in range(0, 221, 4)]
            d.line([(x * S, y * S) for x, y in pts], fill=c, width=24 * S, joint="curve")
    elif kind == 5:  # 삼각형
        poly(d, [(x0 + 110, y0), (x0 + 220, y0 + 220), (x0, y0 + 220)], c); poly(d, [(x0 + 110, y0 + 90), (x0 + 160, y0 + 190), (x0 + 60, y0 + 190)], bg)
    elif kind == 6:  # 마름모
        poly(d, [(x0 + 110, y0), (x0 + 220, y0 + 110), (x0 + 110, y0 + 220), (x0, y0 + 110)], c); poly(d, [(x0 + 110, y0 + 55), (x0 + 165, y0 + 110), (x0 + 110, y0 + 165), (x0 + 55, y0 + 110)], bg)
    elif kind == 7:  # 겹친 네모
        d.rectangle(r(0, 0, 160, 160), fill=c); d.rectangle(r(60, 60, 160, 160), outline=c, width=22 * S)
    elif kind == 8:  # 반원
        d.pieslice(r(0, 0, 220, 220), 180, 360, fill=c); d.rectangle(r(0, 125, 220, 34), fill=c); d.pieslice(r(0, 60, 220, 220), 0, 180, fill=c)
    elif kind == 9:  # 아치
        d.rectangle(r(10, 100, 200, 120), fill=c); d.pieslice(r(10, 0, 200, 200), 180, 360, fill=c); d.rectangle(r(60, 120, 100, 100), fill=bg); d.pieslice(r(60, 70, 100, 100), 180, 360, fill=bg)
    elif kind == 10:  # 안경(두 원)
        d.ellipse(r(0, 45, 110, 110), outline=c, width=20 * S); d.ellipse(r(110, 45, 110, 110), outline=c, width=20 * S); d.rectangle(r(92, 92, 36, 16), fill=c)
    elif kind == 11:  # 사선 줄무늬
        for i in range(4):
            poly(d, [(x0 + i * 56, y0 + 220), (x0 + i * 56 + 30, y0 + 220), (x0 + i * 56 + 100, y0), (x0 + i * 56 + 70, y0)], c)
    elif kind == 12:  # 별
        pts = []
        for i in range(10):
            rad = 110 if i % 2 == 0 else 46
            pts.append((x0 + 110 + rad * math.cos(math.radians(36 * i - 90)), y0 + 110 + rad * math.sin(math.radians(36 * i - 90))))
        poly(d, pts, c)
    else:  # 원 두 개 겹침
        d.ellipse(r(0, 30, 160, 160), fill=c); d.ellipse(r(60, 30, 160, 160), outline=bg, width=0); d.ellipse(r(70, 40, 140, 140), outline=c, width=18 * S)


def fit_font(path, text, max_w, start):
    size = start
    while size > 28:
        f = ImageFont.truetype(path, size * S)
        if f.getlength(text) <= max_w * S:
            return f
        size -= 2
    return ImageFont.truetype(path, 28 * S)


def make(name, i, out):
    bg = "#ffffff"
    c = PALETTE[(i * 5 + len(name)) % len(PALETTE)]
    im = Image.new("RGB", (W * S, H * S), bg)
    d = ImageDraw.Draw(im)
    symbol(i % 14 if i % 14 < 13 else 13, d, c, bg)
    fb = fit_font(FONT_B, name, 520, 92)
    d.text((340 * S, 105 * S), name, font=fb, fill="#1f1f1f")
    fr = ImageFont.truetype(FONT_R, 40 * S)
    d.text((342 * S, 232 * S), "EYEWEAR · VIRTUAL", font=fr, fill="#777777")
    im = im.resize((W, H), Image.LANCZOS)
    im.save(out, "PNG", optimize=True)


def call(url, key, method, path, body=None, ctype="application/json", prefer=None, raw=None):
    h = {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": ctype}
    if prefer:
        h["Prefer"] = prefer
    data = raw if raw is not None else (None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8"))
    req = urllib.request.Request(url + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--env", required=True); ap.add_argument("--out", required=True); ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    env = read_env(a.env)
    url, key = env["SUPABASE_URL"].rstrip("/"), env["SUPABASE_SECRET_KEY"]
    os.makedirs(a.out, exist_ok=True)
    st, body = call(url, key, "GET", "/rest/v1/brands?select=id,name,data_source&data_source=eq.demo_synthetic&order=name")
    brands = json.loads(body)
    done = 0
    for i, b in enumerate(brands):
        st, body = call(url, key, "GET", f"/rest/v1/products?select=id,pages(id,copy)&brand_id=eq.{b['id']}")
        prods = json.loads(body)
        pages = [(pg["id"], pg["copy"]) for p in prods for pg in (p.get("pages") or [])]
        if not pages:
            print("제품 없음", b["name"]); continue
        have = [c["brand_page"]["logo"] for _, c in pages if (c.get("brand_page") or {}).get("logo")]
        if len(have) == len(pages):
            continue  # 이미 로고 있음
        logo_key = have[0] if have else f"virtual/brands/{uuid.uuid5(NS, b['id'])}.png"
        path = os.path.join(a.out, os.path.basename(logo_key))
        make(b["name"], i, path)
        if a.dry:
            print("만듦(dry)", b["name"], logo_key); continue
        st, resp = call(url, key, "POST", f"/storage/v1/object/product-photos/{logo_key}", ctype="image/png", prefer=None, raw=open(path, "rb").read())
        # 덮어쓰기: 이미 있으면 PUT
        if st >= 300:
            st, resp = call(url, key, "PUT", f"/storage/v1/object/product-photos/{logo_key}", ctype="image/png", raw=open(path, "rb").read())
        if st >= 300:
            print("업로드 실패", b["name"], st, resp[:120]); continue
        for pid, copy in pages:
            copy.setdefault("brand_page", {})["logo"] = logo_key
            st, resp = call(url, key, "PATCH", f"/rest/v1/pages?id=eq.{pid}", {"copy": copy}, prefer="return=minimal")
            if st >= 300:
                print("페이지 갱신 실패", b["name"], st, resp[:120]); break
        done += 1
        print("로고", b["name"], len(pages), "페이지")
    print("완료", done, "곳")


if __name__ == "__main__":
    main()
