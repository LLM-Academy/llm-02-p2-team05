"""목업 v4 생성기: 가상 브랜드마다 안경이 12개 이상(최대 30개)이 되도록 제품을 더합니다.

실행: python build_mock_v4.py --work data --out out_v4 --env <.env> --used out/mock_v2_images.json out_v3/mock_v3_images.json
- 브랜드 행은 건드리지 않고 products·colors·images·pages 행만 새로 만듭니다 (brand_id 는 기존 브랜드).
- 기존 제품 수·모델 코드·템플릿·주문 조건(MOQ·납기·샘플)은 DB에서 읽어 이어 붙입니다 (숫자를 맞추기 위해).
- 사진: 앞서(v2·v3) 쓰지 않은 데이터셋 모델만 씁니다. 브랜드 선호(소재·모양)에 맞춰 칸을 고릅니다.
- 같은 입력이면 같은 id가 나옵니다.
"""
import argparse, json, os, random, sys, urllib.parse, urllib.request
from collections import defaultdict
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_mock_v2 as b2  # noqa
import build_mock_v3 as b3  # noqa
from upload_mock_photos import read_env  # noqa

V2_TARGET = [14, 16, 18, 15, 20, 24, 14, 17, 26, 15, 19, 16]
V3_TARGET = [12, 13, 14, 15, 16, 12, 18, 14, 20, 13, 16, 24, 12, 15, 14, 28, 13, 17, 12, 22, 15, 14, 30, 16, 13, 18, 12, 26, 15]
# 다리온(v1)은 소재마다 같은 모양을 내는 브랜드: 모양 라운드·스퀘어·오벌, 소재 전부
DALION = dict(mat={m: 2 for m in b2.MATS}, shp={"라운드": 3, "스퀘어": 3, "오벌": 3}, gender="공용", name="Dalion", slug="dalion")


def rest(url, key, path):
    req = urllib.request.Request(url + "/rest/v1/" + path, headers={"apikey": key, "Authorization": "Bearer " + key})
    return json.load(urllib.request.urlopen(req, timeout=120))


def prepare(work, items, url, key):
    """브랜드 설정·소개글·기존 제품 정보를 모아 b2.CFG/TERMS 까지 채운다."""
    # ---- 브랜드 설정 모으기 ----
    seeds2 = {s["slug"]: s for s in json.load(open(f"{work}/brand_seeds.json", encoding="utf-8"))}
    seeds3 = {s["slug"]: s for s in json.load(open(f"{work}/brand_seeds_v3.json", encoding="utf-8"))}
    cfg0 = dict(b2.CFG)  # v2 설정 (build_mock_v3 가 clear 하기 전에 복사)
    targets, conf, bjs, seedof = {}, {}, {}, {}
    for k, slug in enumerate(seeds2):
        c = cfg0[slug]; targets[slug] = V2_TARGET[k]
        conf[slug] = dict(mat=c["mat"], shp=c["shp"], gender=c["gender"], tier=c["tier"], ages=c["ages"])
        p = f"{work}/brands/{slug}.json"; bjs[slug] = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None
        seedof[slug] = seeds2[slug]
    for k, slug in enumerate(seeds3):
        mat, shp, gender = b3.PREF[slug]; s = seeds3[slug]; targets[slug] = V3_TARGET[k]
        ages = "~".join([s["ages"][0].replace("대", ""), s["ages"][-1]]) if len(s["ages"]) > 1 else s["ages"][0]
        conf[slug] = dict(mat=mat, shp=shp, gender=gender, tier=s["tier"], ages=ages)
        p = f"{work}/brands_v3/{slug}.json"; bjs[slug] = b3.sync_terms(json.load(open(p, encoding="utf-8")), *b3.terms_for(s["tier"], k), s["name"]) if os.path.exists(p) else None
        seedof[slug] = s
    targets["dalion"] = 12
    conf["dalion"] = dict(mat=DALION["mat"], shp=DALION["shp"], gender="공용", tier="mid", ages="20~40대")
    p = f"{work}/brands_v1/dalion.json"; bjs["dalion"] = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None
    seedof["dalion"] = dict(name="Dalion")

    # ---- DB에서 기존 제품 읽기 ----
    names = {"dalion": "Dalion"}
    names.update({s: seeds2[s]["name"] for s in seeds2}); names.update({s: seeds3[s]["name"] for s in seeds3})
    brows = rest(url, key, "brands?select=id,name&limit=300")
    bid_of = {}
    for slug, nm in names.items():
        hit = [b for b in brows if b["name"] == nm]
        assert len(hit) == 1, (slug, nm, hit)
        bid_of[slug] = hit[0]["id"]
    existing = {}
    for slug, bid in bid_of.items():
        ps = rest(url, key, f"products?brand_id=eq.{bid}&select=id,model_name,moq,lead_time_days,sample_policy&order=model_name")
        pgs = rest(url, key, f"pages?product_id=eq.{ps[0]['id']}&select=copy") if ps else []
        tpl = ((pgs[0]["copy"].get("brand_page") or {}).get("template") or "catalog/a_swiss_mono").split("/")[-1] if pgs else "a_swiss_mono"
        existing[slug] = dict(ps=ps, tpl=tpl)
    # b2 설정 채우기 (build_product 가 CFG/TERMS 를 읽는다)
    b2.BATCH = "mock_v4"
    b2.CFG.clear(); b2.TERMS.clear()
    for slug in names:
        ex = existing[slug]; first = ex["ps"][0]
        code = first["model_name"].split("-")[0] if "-" in first["model_name"] else slug[:2].upper()
        c = conf[slug]
        b2.CFG[slug] = dict(code=code, tpl=ex["tpl"], tier=c["tier"], mat=c["mat"], shp=c["shp"], ages=c["ages"], gender=c["gender"])
        b2.TERMS[slug] = (first["moq"], first["lead_time_days"], first["sample_policy"])
    return dict(names=names, conf=conf, bjs=bjs, seedof=seedof, bid_of=bid_of, existing=existing, targets=targets)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", required=True); ap.add_argument("--out", required=True); ap.add_argument("--env", required=True)
    ap.add_argument("--used", nargs="+", required=True)
    a = ap.parse_args()
    env = read_env(a.env); url = env["SUPABASE_URL"]; key = env.get("SUPABASE_SECRET_KEY") or env["SUPABASE_SERVICE_ROLE_KEY"]
    items = json.load(open(f"{a.work}/items.json", encoding="utf-8"))
    labels = {x["i"]: x for x in json.load(open(f"{a.work}/labels_all.json", encoding="utf-8"))}
    used = set()
    for p in a.used:
        for f in json.load(open(p, encoding="utf-8")):
            sp = f["src"].replace("\\", "/").split("/")
            used.add((sp[-5], sp[-3]))
    pool_all = {i: x for i, x in labels.items() if (items[i]["split"], items[i]["dir"]) not in used}
    print("남은 모델:", len(pool_all))

    P = prepare(a.work, items, url, key)
    names, conf, bjs, seedof, bid_of, existing, targets = (P[k] for k in ("names", "conf", "bjs", "seedof", "bid_of", "existing", "targets"))
    need = {s: max(0, targets[s] - len(existing[s]["ps"])) for s in names}
    print("추가 제품 합계:", sum(need.values()), "/ 브랜드", len([s for s in need if need[s]]))

    # ---- 사진 고르기 ----
    def pool(shape, kind):
        fams = ("metal", "mixed") if kind == "metal" else ("plastic",)
        return [x for x in pool_all.values() if x["shape"] == shape and x["fam"] in fams]

    taken = set()
    picks = defaultdict(list)
    cells = [(s, m) for s in b2.SHAPE_LIST for m in b2.MATS]
    left = dict(need)
    rngp = random.Random(41)
    order = sorted(left, key=lambda s: -left[s])
    while any(left.values()):
        for slug in order:
            if not left[slug]:
                continue
            c = conf[slug]; have = picks[slug]
            best = None
            for shape, mat in cells:
                kind = b2.MATERIALS[mat]["kind"]
                cand = [x for x in pool(shape, kind) if x["i"] not in taken]
                if not cand:
                    continue
                w = c["mat"].get(mat, 0) + c["shp"].get(shape, 0)
                if not c["mat"] and not c["shp"]:
                    w = 1
                cnt = sum(1 for (sh, ma, _) in have if (sh, ma) == (shape, mat))
                score = w * 3 - cnt * 4 + rngp.random() * 2 + (0.5 if len(cand) > 8 else 0)
                if best is None or score > best[0]:
                    best = (score, shape, mat, cand)
            if not best:
                print("사진 부족:", slug); left[slug] = 0; continue
            _, shape, mat, cand = best
            rims = {r for (_, _, l) in have if (l["rim"]) for r in [l["rim"]]}
            cols = {l["color"] for (_, _, l) in have}
            cand.sort(key=lambda x: (-((x["rim"] not in rims) * 2 + (x["color"] not in cols) + (x.get("conf") == "high")), rngp.random()))
            lab = cand[0]; taken.add(lab["i"]); picks[slug].append((shape, mat, lab)); left[slug] -= 1

    # ---- 행 만들기 ----
    os.makedirs(a.out, exist_ok=True)
    now = datetime(2026, 12, 15, 12, 0, tzinfo=timezone(timedelta(hours=9)))
    prows, files_all, summary = [], [], []
    for slug in names:
        ex = existing[slug]["ps"]
        used_names = {(slug, m["model_name"].split(" ", 1)[1]) for m in ex if " " in m["model_name"]}
        n0 = max(int(m["model_name"].split("-")[1].split()[0]) for m in ex if "-" in m["model_name"]) if ex else 0
        lst = sorted(picks[slug], key=lambda x: (b2.MATS.index(x[1]), x[0]))
        for j, (shape, mat, lab) in enumerate(lst, 1):
            n = n0 + j
            rng = random.Random(b2.uid("rng4", slug, n))
            bj = bjs.get(slug)
            if bj is not None:
                bj.setdefault("voice", {}); bj.setdefault("motto", ""); bj.setdefault("quote", ""); bj.setdefault("story_short", "")
            r = b2.build_product(rng, slug, shape, mat, lab, n, bj, seedof[slug], used_names)
            r["moq"], r["lead"], r["sample"] = b2.TERMS[slug]
            rows, files = b2.product_rows(r, bid_of[slug], items, rng, now)
            prows.append(rows); files_all += files
            summary.append(dict(brand=slug, model=r["model"], shape=shape, rim=r["rim"], mat=mat, id=rows["product"]["id"]))
    json.dump(dict(users=[], brands=[], products=prows, brand_updates=[]), open(f"{a.out}/mock_v4_rows.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(files_all, open(f"{a.out}/mock_v4_images.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(summary, open(f"{a.out}/mock_v4_summary.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    cnt = defaultdict(int)
    for s in summary:
        cnt[(s["shape"], s["mat"])] += 1
    print("제품", len(summary), "사진", len(files_all), "칸", len(cnt))


if __name__ == "__main__":
    main()
