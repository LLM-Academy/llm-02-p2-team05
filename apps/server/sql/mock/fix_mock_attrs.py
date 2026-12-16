"""사진과 사양이 어긋난 제품을 사진에 맞춰 고친다 (소재·모양·림·성별·색).

실행: python fix_mock_attrs.py --work data --fixes <out_*.json 폴더> --out <출력 폴더> --env <.env>
- 고칠 값(out_*.json)은 사진을 본 메모(flag)를 읽고 정한 것이다. 현재 값과 같은 제품은 건드리지 않는다.
- 제품 id·모델 이름·사진·만든 날짜는 그대로 두고, 사양에 따라 달라지는 글(소재 이야기·색상 안내·사양표 등)을 같은 생성기로 다시 만든다.
- 출력 mock_fix_rows.json 은 load_mock_rows.py 로 넣는다 (제품·색상·사진 행·페이지를 덮어씀). 그 뒤 apply_product_desc.py 를 다시 돌려 사진 설명을 얹는다.
"""
import argparse, glob, json, os, random, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_mock_v2 as b2  # noqa
import build_mock_v4 as b4  # noqa
from mock_content import MATERIALS, COLOR_NAMES  # noqa
from upload_mock_photos import read_env  # noqa

FRONT2MAT = {m["front"]: k for k, m in MATERIALS.items()}


def rest(url, key, path):
    req = urllib.request.Request(url + "/rest/v1/" + path, headers={"apikey": key, "Authorization": "Bearer " + key})
    return json.load(urllib.request.urlopen(req, timeout=120))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", required=True); ap.add_argument("--fixes", required=True); ap.add_argument("--out", required=True); ap.add_argument("--env", required=True)
    a = ap.parse_args()
    env = read_env(a.env); url = env["SUPABASE_URL"]; key = env.get("SUPABASE_SECRET_KEY") or env["SUPABASE_SERVICE_ROLE_KEY"]
    items = json.load(open(f"{a.work}/items.json", encoding="utf-8"))
    labels = {x["i"]: x for x in json.load(open(f"{a.work}/labels_all.json", encoding="utf-8"))}
    by_photo = {(items[i]["split"], items[i]["dir"], items[i]["prefix"]): i for i in labels}
    P = b4.prepare(a.work, items, url, key)
    slug_of = {v: k for k, v in P["names"].items()}
    for bj in P["bjs"].values():
        if bj is not None:
            bj.setdefault("voice", {}); bj.setdefault("motto", ""); bj.setdefault("quote", ""); bj.setdefault("story_short", "")

    fixes = {}
    for p in glob.glob(f"{a.fixes}/out_*.json"):
        for r in json.load(open(p, encoding="utf-8")):
            fixes[r["id"]] = r
    ids = list(fixes)
    cur = {}
    for i in range(0, len(ids), 50):
        ch = ids[i:i + 50]
        for r in rest(url, key, "products?id=in.(" + ",".join(ch) + ")&select=id,brand_id,model_name,frame_shape,rim_type,front_material,target_gender,created_at,attr_src,brands(name),product_colors(color_group,color_name,sort)"):
            cur[r["id"]] = r

    now = datetime(2026, 12, 15, 12, 0, tzinfo=timezone(timedelta(hours=9)))
    prows, summary = [], []
    orig_pick = b2.pick_colors
    for pid, fx in fixes.items():
        c = cur[pid]
        mat0 = FRONT2MAT.get(c["front_material"])
        cols0 = [[x["color_group"], x["color_name"]] for x in sorted(c["product_colors"], key=lambda x: x["sort"])]
        new = (fx["shape"], fx["rim"], fx["mat"], fx["gender"], [list(x) for x in fx["colors"]])
        old = (c["frame_shape"], c["rim_type"], mat0, c["target_gender"], cols0)
        if new == old:
            continue
        slug = slug_of[c["brands"]["name"]]
        batch = (c["attr_src"] or {}).get("_batch", "mock_v2")
        n = int(c["model_name"].split("-")[1].split()[0])
        seedkey = "rng4" if batch == "mock_v4" else "rng"
        ph = c["attr_src"]["photo_src"].split()[-1].split("/")  # split/dir/prefix
        lab = dict(labels[by_photo[(ph[0], ph[1], ph[2])]])
        lab["shape"] = fx["shape"]; lab["rim"] = fx["rim"]
        # 색: 첫째가 사진의 실제 색. 이름이 목록에 없는 값은 건너뛴다
        cols = [(g, nm) for g, nm in fx["colors"] if g in COLOR_NAMES and nm in COLOR_NAMES[g]]
        assert len(cols) >= 3, (pid, fx["colors"])
        lab["color"] = cols[0][0]
        b2.pick_colors = lambda rng, l, kind, nn, _c=cols: list(_c)
        b2.BATCH = batch
        rng = random.Random(b2.uid(seedkey, slug, n))
        r = b2.build_product(rng, slug, fx["shape"], fx["mat"], lab, n, P["bjs"].get(slug), P["seedof"][slug], set())
        # 모델 이름·성별은 기존 값을 유지(이름) / 보정값(성별)
        oldm, newm = c["model_name"], r["model"]
        r["moq"], r["lead"], r["sample"] = b2.TERMS[slug]
        r["gender"] = fx["gender"]
        for k in ("copy", "selling", "card", "fit", "craft", "lens_info"):
            r[k] = json.loads(json.dumps(r[k], ensure_ascii=False).replace(newm, oldm))
        r["model"] = oldm
        rows, files = b2.product_rows(r, c["brand_id"], items, rng, now)
        assert rows["product"]["id"] == pid, (rows["product"]["id"], pid)
        rows["product"]["created_at"] = c["created_at"]
        prows.append(rows)
        summary.append(dict(id=pid, model=oldm, before=[old[0], old[1], old[2], old[3], [x[1] for x in old[4]]], after=[new[0], new[1], new[2], new[3], [x[1] for x in new[4]]]))
    b2.pick_colors = orig_pick
    os.makedirs(a.out, exist_ok=True)
    json.dump(dict(users=[], brands=[], products=prows, brand_updates=[]), open(f"{a.out}/mock_fix_rows.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(summary, open(f"{a.out}/mock_fix_summary.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("보정 대상", len(fixes), "중 실제로 바뀐 제품", len(prows))


if __name__ == "__main__":
    main()
