"""제품 사진을 보고 쓴 설명(out_*.json)을 제품 상세페이지(pages.copy)와 products.selling_points에 넣습니다.

실행: python apply_product_desc.py --env apps/server/.env --dir <out_*.json 폴더> [--dry]
- copy.intro = look, copy.product_points = features, copy.sections 맨 앞에 "디테일"·"스타일링" 절을 넣음(이미 있으면 바꿈)
- products.selling_points 앞 5개를 features로 바꿈
- 비밀 키는 읽기만 하고 출력하지 않습니다. 다시 실행해도 같은 결과입니다.
"""
import argparse, glob, json, os, sys, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from upload_mock_photos import read_env

TITLES = ("디테일", "스타일링")


def call(url, key, method, path, body=None, prefer=None):
    h = {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    if prefer:
        h["Prefer"] = prefer
    req = urllib.request.Request(url + path, data=None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8"), method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--env", required=True); ap.add_argument("--dir", required=True); ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    env = read_env(a.env)
    url, key = env["SUPABASE_URL"].rstrip("/"), env["SUPABASE_SECRET_KEY"]
    descs = []
    for f in sorted(glob.glob(os.path.join(a.dir, "out_*.json"))):
        descs += json.load(open(f, encoding="utf-8"))
    print("설명", len(descs))
    ok = 0
    for d in descs:
        st, body = call(url, key, "GET", f"/rest/v1/products?select=id,selling_points,pages(id,copy)&id=eq.{d['id']}")
        rows = json.loads(body)
        if not rows or not rows[0].get("pages"):
            print("없음", d["id"]); continue
        r = rows[0]; pg = r["pages"][0]; c = pg["copy"]
        secs = [s for s in c.get("sections", []) if s.get("title") not in TITLES]
        c["sections"] = [{"title": "디테일", "body": d["details"]}, {"title": "스타일링", "body": d["styling"]}] + secs
        c["intro"] = d["look"]; c["product_points"] = d["features"]
        if a.dry:
            ok += 1; continue
        sp = list(d["features"]) + list(r.get("selling_points") or [])[5:]
        st1, b1 = call(url, key, "PATCH", f"/rest/v1/pages?id=eq.{pg['id']}", {"copy": c}, "return=minimal")
        st2, b2 = call(url, key, "PATCH", f"/rest/v1/products?id=eq.{d['id']}", {"selling_points": sp}, "return=minimal")
        if st1 >= 300 or st2 >= 300:
            print("실패", d["id"], st1, st2, b1[:100], b2[:100]); continue
        ok += 1
    print("완료", ok, "/", len(descs))


if __name__ == "__main__":
    main()
