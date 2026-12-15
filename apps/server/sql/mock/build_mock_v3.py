"""목업 v3 생성기: 브랜드 목록의 ㄱㄴㄷ·A~Z 찾기 칸마다 브랜드가 하나 이상 있도록 가상 브랜드 29곳을 더하고,
기존(v1) 가상 브랜드 13곳의 소개글을 길게 보강합니다.

실행: python build_mock_v3.py --work data --out out --v2images out/mock_v2_images.json
- 신규 브랜드 29곳: 각 2~3개 안경 (모양 7 x 소재 6 칸마다 2개씩 사진을 골라 나눔, v2에서 쓴 사진은 제외)
- 기존 브랜드 13곳: 제품은 그대로 두고 brands.story / brands.profile 만 바꾸는 행(brand_updates)을 냄
build_mock_v2.py의 함수를 그대로 가져다 쓰되 BATCH·CFG·TERMS를 바꿔서 돌립니다.
"""
import argparse, json, os, random, sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_mock_v2 as b2  # noqa

TPLS = ["a_swiss_mono", "b_cobalt_pop", "c_night_spec", "d_wear_story", "e_terra_index", "c_atelier", "b_blueprint", "a_gallery"]
CODES = dict(jinsol="JS", caramel="CR", tove="TV", aster="AS", birch="BR", corvo="CV", elm="EL", fjord="FJ", gossamer="GS", harbor="HB", iris="IR", juno="JN", kestrel="KS",
             lumen="LM", marlow="ML", nordic="ND", oriel="OR", pebble="PB", quill="QL", rowan="RW", sable="SB", tidewater="TW", umber="UM", vesper="VS", wren="WR",
             xeno="XN", yarrow="YR", zephyr="ZP", y1988="NN")
# (소재 선호, 모양 선호, 성별)
PREF = dict(
    jinsol=({"스테인리스": 7}, {"라운드": 2, "오벌": 2}, "공용"), caramel=({"아세테이트": 6}, {"캣아이": 5, "다각": 3}, "여성"),
    tove=({"TR90": 6, "울템": 5}, {"스퀘어": 3, "오벌": 2}, "공용"), aster=({"베타 티타늄": 7}, {"직사각": 3, "오벌": 3}, "공용"),
    birch=({"아세테이트": 6}, {"라운드": 4, "오벌": 3}, "공용"), corvo=({"스테인리스": 4, "티타늄": 3}, {"스퀘어": 4, "직사각": 4}, "공용"),
    elm=({"아세테이트": 6}, {"라운드": 4}, "공용"), fjord=({"티타늄": 7}, {"오벌": 4, "라운드": 3}, "공용"),
    gossamer=({"베타 티타늄": 7}, {"다각": 4, "캣아이": 4}, "여성"), harbor=({"스테인리스": 4, "티타늄": 3}, {"보잉": 4, "직사각": 3}, "남성"),
    iris=({"아세테이트": 7}, {"캣아이": 4, "라운드": 3}, "여성"), juno=({"TR90": 4, "아세테이트": 3}, {"캣아이": 4, "오벌": 3}, "여성"),
    kestrel=({"티타늄": 4, "베타 티타늄": 4}, {"보잉": 6}, "남성"), lumen=({"아세테이트": 6}, {"다각": 4, "라운드": 2}, "공용"),
    marlow=({"스테인리스": 5, "울템": 3}, {"스퀘어": 3, "직사각": 3}, "공용"), nordic=({"울템": 5, "TR90": 4}, {"오벌": 2, "라운드": 2}, "공용"),
    oriel=({"아세테이트": 4, "티타늄": 3}, {"보잉": 4, "캣아이": 3}, "공용"), pebble=({"TR90": 4, "아세테이트": 3}, {"라운드": 5, "오벌": 3}, "공용"),
    quill=({"스테인리스": 6}, {"라운드": 3, "오벌": 3}, "공용"), rowan=({"울템": 4, "스테인리스": 4}, {"스퀘어": 3, "보잉": 3}, "남성"),
    sable=({"아세테이트": 6}, {"캣아이": 4, "스퀘어": 3}, "공용"), tidewater=({"아세테이트": 3, "TR90": 3}, {"보잉": 4, "오벌": 3}, "공용"),
    umber=({"아세테이트": 4, "스테인리스": 3}, {"직사각": 3, "스퀘어": 3}, "공용"), vesper=({"베타 티타늄": 4, "아세테이트": 3}, {"라운드": 3, "캣아이": 3}, "공용"),
    wren=({"티타늄": 4, "TR90": 3}, {"라운드": 2, "오벌": 2}, "공용"), xeno=({"아세테이트": 3, "스테인리스": 3}, {"다각": 5, "보잉": 4}, "공용"),
    yarrow=({"아세테이트": 3, "울템": 3}, {"오벌": 3, "라운드": 3}, "공용"), zephyr=({"티타늄": 3, "울템": 3}, {"다각": 4, "직사각": 3}, "공용"),
    y1988=({"스테인리스": 4, "아세테이트": 3}, {"라운드": 2, "스퀘어": 2}, "공용"),
)
V1_SLUGS = ["dalion", "gaon", "nylonlab", "dasom", "lumina", "moa", "betapoint", "bitgyeol", "sonamu", "steelrod", "ultemhouse", "yuchae", "haneul"]
V1_NAMES = {"dalion": "Dalion", "gaon": "가온아이", "nylonlab": "나일론랩", "dasom": "다솜광학", "lumina": "루미나", "moa": "모아프레임", "betapoint": "베타포인트",
            "bitgyeol": "빛결아이", "sonamu": "소나무안경", "steelrod": "스틸로드", "ultemhouse": "울템하우스", "yuchae": "유채아이웨어", "haneul": "하늘결"}


def terms_for(tier, k):
    """주문 조건(시연용 가정): 가격대와 순번으로 다르게. (MOQ 총 개수, 납기 일, 샘플)"""
    moq = {"low": [24, 30, 36, 20], "mid": [12, 15, 18, 10], "high": [6, 8, 10, 12]}[tier][k % 4]
    lead = {"low": [10, 12, 14, 18], "mid": [14, 21, 25, 30], "high": [28, 35, 42, 49]}[tier][k % 4]
    return moq, lead, "paid" if (tier == "high" and k % 3 == 0) else "free"


def sync_terms(bj, moq, lead, sample, name):
    """브랜드 글의 주문 조건 문장을 제품에 넣는 값과 맞춘다 (같은 숫자)."""
    tt = bj.setdefault("trade_terms", {})
    tt["moq"] = f"첫 주문은 모델 구분 없이 총 {moq}개부터 받습니다. 색상과 사이즈는 섞어도 되고, 재주문은 모델당 {max(2, moq // 4)}개부터입니다."
    tt["lead_time"] = f"재고가 있으면 3영업일 안에 출고하고, 색상·사이즈를 새로 만드는 주문은 평균 {lead}일 걸립니다. 지연되면 사유를 먼저 알려 드립니다."
    tt["sample"] = ("첫 거래 전 샘플 대여는 유상(샘플비를 첫 주문에서 차감)입니다." if sample == "paid" else "첫 거래 전 모델 몇 종을 일주일간 무료로 빌려 드립니다. 구매로 이어지면 샘플비는 따로 받지 않습니다.")
    v = bj.setdefault("voice", {})
    v["sample_text"] = tt["sample"]
    return bj


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", required=True); ap.add_argument("--out", required=True); ap.add_argument("--v2images", required=True)
    a = ap.parse_args()
    seeds = {s["slug"]: s for s in json.load(open(f"{a.work}/brand_seeds_v3.json", encoding="utf-8"))}
    items = json.load(open(f"{a.work}/items.json", encoding="utf-8"))
    labels = {x["i"]: x for x in json.load(open(f"{a.work}/labels_all.json", encoding="utf-8"))}
    used = {(f["src"].replace("\\", "/").split("/")[-5], f["src"].replace("\\", "/").split("/")[-3]) for f in json.load(open(a.v2images, encoding="utf-8"))}
    # v2에서 쓴 사진 제외: (split, 폴더 이름)
    labels = {i: x for i, x in labels.items() if (items[i]["split"], items[i]["dir"]) not in used}
    print("남은 모델:", len(labels))

    b2.BATCH = "mock_v3"; b2.PER_CELL = 2
    b2.CFG.clear(); b2.TERMS.clear()
    for k, (slug, s) in enumerate(seeds.items()):
        mat, shp, gender = PREF[slug]
        ages = "~".join([s["ages"][0].replace("대", ""), s["ages"][-1]]) if len(s["ages"]) > 1 else s["ages"][0]
        b2.CFG[slug] = dict(code=CODES[slug], tpl=TPLS[k % len(TPLS)], tier=s["tier"], mat=mat, shp=shp, ages=ages, gender=gender)
        b2.TERMS[slug] = terms_for(s["tier"], k)
    brands = {}
    for slug, s in seeds.items():
        p = f"{a.work}/brands_v3/{slug}.json"
        if os.path.exists(p):
            brands[slug] = sync_terms(json.load(open(p, encoding="utf-8")), *b2.TERMS[slug], s["name"])
    missing = [s for s in seeds if s not in brands]
    if missing:
        print("소개 JSON 없음:", missing)

    chosen = b2.pick_photos(labels)
    print("사진 부족 칸:", [c for c, v in chosen.items() if len(v) < b2.PER_CELL])
    jobs = b2.allocate(chosen)
    os.makedirs(a.out, exist_ok=True)
    now = datetime(2026, 12, 15, 12, 0, tzinfo=timezone(timedelta(hours=9)))
    per_brand = defaultdict(list)
    for slug, shape, mat, lab in jobs:
        per_brand[slug].append((shape, mat, lab))
    users, brow, prows, files_all, summary, bids = [], [], [], [], [], {}
    for slug, seed in seeds.items():
        bid, user, row = b2.brand_rows(slug, seed, brands.get(slug))
        bids[slug] = bid; users.append(user); brow.append(row)
    used_names = set()
    for slug, lst in per_brand.items():
        for n, (shape, mat, lab) in enumerate(sorted(lst, key=lambda x: (b2.MATS.index(x[1]), x[0])), 1):
            rng = random.Random(b2.uid("rng", slug, n))
            r = b2.build_product(rng, slug, shape, mat, lab, n, brands.get(slug), seeds[slug], used_names)
            rows, files = b2.product_rows(r, bids[slug], items, rng, now)
            prows.append(rows); files_all += files
            summary.append(dict(brand=slug, model=r["model"], shape=shape, rim=r["rim"], mat=mat, weight=r["weight"], lens=r["lens"], price=r["price"], band=b2.band(r["price"])))

    # 기존(v1) 브랜드: 소개글만 보강
    updates = []
    for slug in V1_SLUGS:
        p = f"{a.work}/brands_v1/{slug}.json"
        if not os.path.exists(p):
            print("v1 소개 없음:", slug); continue
        bj = json.load(open(p, encoding="utf-8"))
        profile = {k: v for k, v in bj.items() if k not in ("slug", "story_short", "voice")}
        profile["_fictional"] = True; profile["_batch"] = "mock_v3_v1_enrich"
        updates.append({"name": V1_NAMES[slug], "story": bj.get("story_short", ""), "profile": profile, "quote": bj.get("quote", ""), "strengths": bj.get("strengths", [])})
    json.dump(dict(users=users, brands=brow, products=prows, brand_updates=updates), open(f"{a.out}/mock_v3_rows.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(files_all, open(f"{a.out}/mock_v3_images.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(summary, open(f"{a.out}/mock_v3_summary.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("신규 브랜드", len(brow), "제품", len(summary), "사진", len(files_all), "보강", len(updates))


if __name__ == "__main__":
    main()
