"""목업 v2 사진을 줄여서 Supabase Storage 'product-photos' 상자에 올립니다.

실행: python upload_mock_photos.py --manifest mock_v2_images.json --env apps/server/.env [--dry]
- 비밀 키(SUPABASE_SECRET_KEY)는 --env 파일에서 읽기만 하고 출력하지 않습니다. 저장소에 올리지 않습니다.
- 사진 원본은 Hugging Face shravya11/eyeglasses (CC BY 4.0). 가로 1400px(착용 사진은 세로 1200px) 이하 JPEG로 줄입니다.
- 같은 경로는 덮어씁니다 (x-upsert). 다시 실행해도 됩니다.
"""
import argparse, io, json, os, sys, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from PIL import Image


def read_env(path):
    env = {}
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def shrink(path, typ):
    im = Image.open(path).convert("RGB")
    if typ == "wear":
        im.thumbnail((800, 1200))
    else:
        im.thumbnail((1400, 700))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=84, optimize=True)
    return buf.getvalue()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", required=True); ap.add_argument("--env", required=True); ap.add_argument("--dry", action="store_true")
    ap.add_argument("--bucket", default="product-photos")
    a = ap.parse_args()
    env = read_env(a.env)
    url, key = env.get("SUPABASE_URL", "").rstrip("/"), env.get("SUPABASE_SECRET_KEY", "")
    files = json.load(open(a.manifest, encoding="utf-8"))
    if not url or not key:
        sys.exit("SUPABASE_URL, SUPABASE_SECRET_KEY가 .env에 없습니다")

    def up(f):
        data = shrink(f["src"], f["type"])
        if a.dry:
            return len(data), None
        req = urllib.request.Request(f"{url}/storage/v1/object/{a.bucket}/{f['key']}", data=data, method="POST",
                                     headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "image/jpeg", "x-upsert": "true"})
        try:
            urllib.request.urlopen(req, timeout=60).read()
            return len(data), None
        except urllib.error.HTTPError as e:
            return 0, f"{f['key']} -> {e.code} {e.read()[:120]!r}"
        except Exception as e:  # noqa
            return 0, f"{f['key']} -> {type(e).__name__}"

    ok = fail = size = 0
    errs = []
    with ThreadPoolExecutor(6) as ex:
        for n, err in ex.map(up, files):
            if err:
                fail += 1; errs.append(err)
            else:
                ok += 1; size += n
    print(f"올림 {ok}장 / 실패 {fail}장 / 합계 {size/1e6:.1f}MB (dry={a.dry})")
    for e in errs[:10]:
        print(e)


if __name__ == "__main__":
    main()
