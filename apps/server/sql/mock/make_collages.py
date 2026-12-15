"""제품 사진 4장(정면·45도·옆·확대)을 2x2 한 장으로 묶고, 설명 작성용 shard JSON을 만든다.
실행: python make_collages.py --rows mock_v4_rows.json --images mock_v4_images.json --out <작업 폴더> [--shard 30]
"""
import argparse, json, os
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("--rows", required=True); ap.add_argument("--images", required=True); ap.add_argument("--out", required=True); ap.add_argument("--shard", type=int, default=30)
a = ap.parse_args()
rows = json.load(open(a.rows, encoding="utf-8"))["products"]
files = json.load(open(a.images, encoding="utf-8"))
key2src = {}
for f in files:
    key2src[f["key"]] = f["src"]
os.makedirs(f"{a.out}/collage", exist_ok=True)
man = []
T = 520
for r in rows:
    p = r["product"]; imgs = {i["image_type"]: key2src[i["image_url"]] for i in r["images"]}
    order = [imgs.get(t) for t in ("front", "a45", "side", "zoom")]
    canvas = Image.new("RGB", (T * 2, T * 2), "white")
    for k, src in enumerate(order):
        if not src:
            continue
        im = Image.open(src).convert("RGB"); im.thumbnail((T, T))
        canvas.paste(im, ((k % 2) * T + (T - im.width) // 2, (k // 2) * T + (T - im.height) // 2))
    path = f"{a.out}/collage/{p['id']}.jpg"
    canvas.save(path, quality=82)
    man.append(dict(id=p["id"], collage=path, model=p["model_name"], shape=p["frame_shape"], rim=p["rim_type"], material=p["front_material"], temple_material=p["temple_material"],
                    colors=[c["color_name"] for c in r["colors"]], weight_g=p["weight_g"], lens_width_mm=p["lens_width_mm"], hinge=p["hinge_type"], nose_pad=p["nose_pad_material"], gender=p["target_gender"]))
json.dump(man, open(f"{a.out}/collage_manifest.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
n = 0
for k in range(0, len(man), a.shard):
    n += 1
    json.dump(man[k:k + a.shard], open(f"{a.out}/shard_{n}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("제품", len(man), "shard", n)
