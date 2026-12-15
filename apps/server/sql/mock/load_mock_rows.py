"""목업 v2 행(mock_v2_rows.json)을 Supabase에 넣습니다 (REST, 비밀 키 사용).

실행: python load_mock_rows.py --rows mock_v2_rows.json --env apps/server/.env [--dry]
순서: 로그인 계정(관리자 API) -> brands -> products -> product_colors -> product_images -> pages
- 비밀 키(SUPABASE_SECRET_KEY)는 --env 파일에서 읽기만 하고 출력하지 않습니다.
- 다시 실행해도 됩니다: brands·products·pages는 덮어쓰고, 색상·사진은 제품별로 지우고 다시 넣습니다.
- 계정 비밀번호는 임의 값이라 로그인되지 않습니다 (데이터 연결용).
"""
import argparse, json, secrets, sys, urllib.parse, urllib.request, urllib.error
from upload_mock_photos import read_env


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


def chunks(xs, n):
    for i in range(0, len(xs), n):
        yield xs[i:i + n]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rows", required=True); ap.add_argument("--env", required=True); ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    env = read_env(a.env)
    url, key = env["SUPABASE_URL"].rstrip("/"), env["SUPABASE_SECRET_KEY"]
    d = json.load(open(a.rows, encoding="utf-8"))
    print("계정", len(d["users"]), "브랜드", len(d["brands"]), "제품", len(d["products"]))
    if a.dry:
        return
    for u in d["users"]:
        st, body = call(url, key, "POST", "/auth/v1/admin/users", {"id": u["id"], "email": u["email"], "password": secrets.token_urlsafe(24), "email_confirm": True, "user_metadata": u["user_metadata"]})
        if st not in (200, 201):
            print("계정", u["email"], st, body[:160])
    merge = "resolution=merge-duplicates,return=minimal"
    st, body = call(url, key, "POST", "/rest/v1/brands?on_conflict=id", d["brands"], merge)
    print("brands", st, body[:200] if st >= 300 else "")
    P = d["products"]
    for part in chunks(P, 20):
        ids = ",".join(x["product"]["id"] for x in part)
        st, body = call(url, key, "POST", "/rest/v1/products?on_conflict=id", [x["product"] for x in part], merge)
        if st >= 300:
            print("products", st, body[:300]); sys.exit(1)
        for t in ("product_colors", "product_images"):
            call(url, key, "DELETE", f"/rest/v1/{t}?product_id=in.({ids})", prefer="return=minimal")
        st, body = call(url, key, "POST", "/rest/v1/product_colors", [c for x in part for c in x["colors"]], "return=minimal")
        if st >= 300:
            print("colors", st, body[:300]); sys.exit(1)
        st, body = call(url, key, "POST", "/rest/v1/product_images", [c for x in part for c in x["images"]], "return=minimal")
        if st >= 300:
            print("images", st, body[:300]); sys.exit(1)
        st, body = call(url, key, "POST", "/rest/v1/pages?on_conflict=product_id,listing_type,version", [x["page"] for x in part], merge)
        if st >= 300:
            print("pages", st, body[:300]); sys.exit(1)
        print("제품", len(part), "개 완료")
    # 기존 브랜드의 소개글 보강 (mock_v3): 이름이 같은 brands 행의 story·profile·quote·strengths만 바꿉니다
    for u in d.get("brand_updates", []):
        body = {k: u[k] for k in ("story", "profile", "quote", "strengths") if k in u}
        st, resp = call(url, key, "PATCH", "/rest/v1/brands?name=eq." + urllib.parse.quote(u["name"]), body, "return=representation")
        n = len(json.loads(resp)) if st < 300 else -1
        print("보강", u["name"], st, f"{n}행" if st < 300 else resp[:200])


if __name__ == "__main__":
    main()
