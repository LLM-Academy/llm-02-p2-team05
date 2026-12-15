"""목업 v2 생성기: 모양 7 x 소재 6 x 3개 = 126개 안경과 가상 브랜드 12곳을 만들어 SQL과 사진 목록을 냅니다.

실행: python build_mock_v2.py --work <작업 폴더> --out <SQL 출력 폴더> [--images <사진 출력 폴더>]
입력(작업 폴더): items.json(데이터셋 모델 목록), labels_all.json(사진으로 읽은 모양·림), brand_seeds.json, brands/<slug>.json(브랜드 소개)
사진 원본: D:/eyewear_datasets/hf_shravya11_eyeglasses (CC BY 4.0, 시연용)
같은 입력이면 같은 id가 나옵니다 (uuid5). 다시 실행해도 같은 결과입니다.
"""
import argparse, json, random, re, uuid, os, sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mock_content import *  # noqa

NS = uuid.UUID("5a1d2c3e-0000-4000-8000-00000000f0e2")
DATASET = "D:/eyewear_datasets/hf_shravya11_eyeglasses"
BATCH = "mock_v2"
MATS = ["티타늄", "베타 티타늄", "스테인리스", "아세테이트", "TR90", "울템"]
SHAPE_LIST = ["라운드", "오벌", "스퀘어", "직사각", "캣아이", "다각", "보잉"]
PER_CELL = 3

# 브랜드 설정: 코드, 상세페이지 템플릿, 소재·모양 선호(점수), 주문 조건(시연용 가정)
CFG = {
    "arcadia":   dict(code="AC", tpl="a_swiss_mono",  tier="high", mat={"아세테이트": 6, "TR90": 1}, shp={"라운드": 2, "스퀘어": 2, "보잉": 2}, ages="40~60대", gender="공용"),
    "monochrome":dict(code="MC", tpl="c_night_spec",  tier="mid",  mat={"티타늄": 6, "베타 티타늄": 6}, shp={"라운드": 2, "오벌": 2, "직사각": 2}, ages="20~40대", gender="공용"),
    "haeon":     dict(code="HO", tpl="b_cobalt_pop",  tier="low",  mat={"TR90": 6, "울템": 6}, shp={"오벌": 1, "스퀘어": 1}, ages="전 연령", gender="공용"),
    "cheongdam": dict(code="CD", tpl="d_wear_story",  tier="high", mat={"아세테이트": 3, "베타 티타늄": 2}, shp={"캣아이": 5, "보잉": 3}, ages="20~30대", gender="여성"),
    "seum":      dict(code="SU", tpl="e_terra_index", tier="low",  mat={"스테인리스": 7}, shp={"라운드": 3, "보잉": 1}, ages="40~60대", gender="공용"),
    "saltlight": dict(code="SL", tpl="c_atelier",     tier="low",  mat={"TR90": 4, "아세테이트": 2}, shp={"오벌": 3, "스퀘어": 2}, ages="20~30대", gender="공용"),
    "daon":      dict(code="DV", tpl="b_blueprint",   tier="mid",  mat={"티타늄": 4, "베타 티타늄": 4}, shp={"직사각": 3, "오벌": 1}, ages="40~60대", gender="공용"),
    "forestry":  dict(code="FR", tpl="a_gallery",     tier="mid",  mat={"아세테이트": 4, "울템": 1}, shp={"다각": 4, "직사각": 2}, ages="20~40대", gender="공용"),
    "novel":     dict(code="NV", tpl="a_swiss_mono",  tier="high", mat={"티타늄": 5, "베타 티타늄": 3}, shp={"직사각": 4, "스퀘어": 3}, ages="40~50대", gender="남성"),
    "raon":      dict(code="RN", tpl="b_cobalt_pop",  tier="mid",  mat={"아세테이트": 5, "TR90": 1}, shp={"다각": 3, "스퀘어": 3}, ages="10~30대", gender="공용"),
    "eumoptic":  dict(code="EM", tpl="e_terra_index", tier="mid",  mat={m: 1 for m in MATS}, shp={}, ages="전 연령", gender="공용"),
    "gangbyeon": dict(code="GB", tpl="c_night_spec",  tier="mid",  mat={"스테인리스": 5, "티타늄": 1}, shp={"보잉": 4, "라운드": 3}, ages="40~60대", gender="공용"),
}
TERMS = {  # moq(총 개수), 납기(일), 샘플(free/paid). 브랜드 소개의 trade_terms 글과 맞춤 (시연용 가정)
    "arcadia": (24, 38, "free"), "monochrome": (12, 24, "free"), "haeon": (40, 14, "free"), "cheongdam": (12, 56, "free"),
    "seum": (12, 21, "free"), "saltlight": (24, 14, "free"), "daon": (10, 14, "free"), "forestry": (12, 42, "free"),
    "novel": (10, 14, "free"), "raon": (12, 25, "free"), "eumoptic": (15, 17, "free"), "gangbyeon": (10, 22, "free"),
}
NAMES = "하루 솔 결 온 새벽 바람 윤슬 누리 가람 마루 다온 소담 이든 나래 여울 보람 한결 모아 비움 고요 울림 노을 단비 햇살 숲 이슬 바다 구름 물결 담".split()


def uid(*k):
    return str(uuid.uuid5(NS, "/".join(map(str, k))))


def q(s):
    return "'" + str(s).replace("'", "''").replace("\x00", "") + "'"


def arr(xs):
    return "ARRAY[" + ",".join(q(x) for x in xs) + "]::text[]" if xs else "'{}'::text[]"


def js(o):
    return q(json.dumps(o, ensure_ascii=False)) + "::jsonb"


def num(x):
    return "null" if x is None else str(x)


def load(work):
    items = json.load(open(f"{work}/items.json", encoding="utf-8"))
    labels = {x["i"]: x for x in json.load(open(f"{work}/labels_all.json", encoding="utf-8"))}
    seeds = {s["slug"]: s for s in json.load(open(f"{work}/brand_seeds.json", encoding="utf-8"))}
    brands = {}
    for slug in seeds:
        p = f"{work}/brands/{slug}.json"
        if os.path.exists(p):
            brands[slug] = json.load(open(p, encoding="utf-8"))
    return items, labels, seeds, brands


def pick_photos(labels):
    """모양 x 소재종류(금속/플라스틱) 후보에서 림·색이 겹치지 않게 3개씩 고른다. 사진은 중복 사용하지 않는다."""
    used, chosen = set(), {}
    cells = [(s, m) for s in SHAPE_LIST for m in MATS]

    def pool(shape, kind):
        fams = ("metal", "mixed") if kind == "metal" else ("plastic",)
        ps = [x for x in labels.values() if x["shape"] == shape and x["fam"] in fams]
        # 금속 칸은 순수 금속 사진을 우선
        ps.sort(key=lambda x: (x["fam"] != ("metal" if kind == "metal" else "plastic"), x.get("conf") != "high"))
        return ps

    sizes = {}
    for c in cells:
        sizes[c] = len(pool(c[0], MATERIALS[c[1]]["kind"]))
    for c in sorted(cells, key=lambda c: sizes[c]):
        shape, mat = c
        ps = [x for x in pool(shape, MATERIALS[mat]["kind"]) if x["i"] not in used]
        picks, rims, cols = [], set(), set()
        # 서로 다른 림과 색을 우선
        for _ in range(PER_CELL):
            best = None
            for x in ps:
                if x in picks:
                    continue
                score = (x["rim"] not in rims) * 4 + (x["color"] not in cols) * 2 + (x.get("conf") == "high") + (x["fam"] == ("metal" if MATERIALS[mat]["kind"] == "metal" else "plastic"))
                if best is None or score > best[0]:
                    best = (score, x)
            if best:
                picks.append(best[1]); rims.add(best[1]["rim"]); cols.add(best[1]["color"])
        for x in picks:
            used.add(x["i"])
        chosen[c] = picks
    return chosen


def allocate(chosen):
    """(모양, 소재, n번째) 칸을 브랜드에 나눈다: 선호 점수 + 남은 자리."""
    slugs = list(CFG)
    total = sum(len(v) for v in chosen.values())
    cap = {s: total // len(slugs) + (1 if k < total % len(slugs) else 0) for k, s in enumerate(slugs)}
    count = defaultdict(int)
    out = []
    jobs = [(shape, mat, k) for (shape, mat), v in chosen.items() for k in range(len(v))]
    random.Random(7).shuffle(jobs)
    # 선호 강한 쪽부터: 점수가 높은 조합을 먼저 배정
    def best_score(job):
        return max(CFG[s]["mat"].get(job[1], 0) + CFG[s]["shp"].get(job[0], 0) for s in slugs)
    for job in sorted(jobs, key=lambda j: -best_score(j)):
        shape, mat, k = job
        cand = [s for s in slugs if count[s] < cap[s]]
        s = max(cand, key=lambda s: (CFG[s]["mat"].get(mat, 0) + CFG[s]["shp"].get(shape, 0) + (0.5 if CFG[s]["mat"] else 0), -count[s]))
        count[s] += 1
        out.append((s, shape, mat, chosen[(shape, mat)][k]))
    return out


def pick_colors(rng, lab, kind, n):
    base = lab["color"]
    pool = METAL_COLORS if kind == "metal" else PLASTIC_COLORS
    groups = [base if base in COLOR_NAMES else pool[0]]
    for g in rng.sample(pool, len(pool)):
        if g not in groups and len(groups) < n:
            groups.append(g)
    out = []
    for g in groups:
        out.append((g, rng.choice(COLOR_NAMES.get(g, [g]))))
    return out


def price_for(rng, tier, mat, rim):
    lo, hi = TIER_PRICE[tier]
    p = rng.randint(lo, hi) // 2 + (lo + hi) // 4
    p += MATERIALS[mat]["price_add"] // 2 + (20000 if rim == "무테" else 0)
    p = max(39000, min(p, 480000))
    return int(round(p / 1000.0) * 1000)


def band(p):
    return "low" if p < 100000 else ("mid" if p <= 200000 else "high")


def one(rng, fmt, **kw):
    return fmt.format(**kw)


def build_product(rng, slug, shape, mat, lab, n, bj, seed, used_names):
    cfg = CFG[slug]
    M, S, R = MATERIALS[mat], SHAPES[shape], RIMS[lab["rim"]]
    size = lab.get("size", "M")
    lens = {"S": rng.randint(45, 48), "M": rng.randint(47, 52), "L": rng.randint(52, 57)}.get(size, 50)
    bridge = rng.randint(16, 21) if M["kind"] == "metal" else rng.randint(17, 22)
    temple = rng.choice([135, 140, 142, 145, 148, 150])
    lh = max(30, int(round(lens * S["ratio"])) + rng.randint(-1, 1))
    fw = lens * 2 + bridge + rng.randint(8, 14)
    wr = M["weight_rimless"] if lab["rim"] == "무테" else M["weight"]
    weight = rng.randint(*wr)
    if size == "L":
        weight = min(weight + 2, wr[1] + 2)
    if size == "S":
        weight = max(wr[0], weight - 2)
    name_word = next(w for w in rng.sample(NAMES, len(NAMES)) if (slug, w) not in used_names)
    used_names.add((slug, name_word))
    model = f"{cfg['code']}-{n:02d} {name_word}"
    price = price_for(rng, cfg["tier"], mat, lab["rim"])
    moq, lead, sample = TERMS[slug]
    colors = pick_colors(rng, lab, M["kind"], rng.choice([3, 3, 4]))
    colnames = [f"{cn}" for g, cn in colors]
    hinge = rng.choice(HINGES[mat])
    gender = cfg["gender"] if cfg["gender"] != "공용" else rng.choice(["공용", "공용", "남성", "여성"])
    if shape == "캣아이":
        gender = "여성" if rng.random() < .8 else "공용"
    if shape in ("직사각",) and size == "L":
        gender = rng.choice(["남성", "공용"])
    voice = bj["voice"] if bj else {}
    others = [m for m in ("아세테이트", "티타늄", "스테인리스", "TR90", "울템") if m not in mat]
    ok = lambda t: not any(m in t for m in others) and not (mat == "베타 티타늄" and False)
    voice = dict(voice)
    for key in ("opening_lines", "craft_lines"):
        voice[key] = [t for t in voice.get(key, []) if ok(t)] or voice.get(key, [])
    voice["checkpoints"] = [c for c in voice.get("checkpoints", []) if ok(c["title"] + c["body"])] or voice.get("checkpoints", [])
    voice.setdefault("opening_lines", ["오래 쓰는 사람의 얼굴에 맞춰 만들었습니다."]); voice.setdefault("craft_lines", ["하나씩 손으로 마무리합니다."])
    if not voice["opening_lines"]: voice["opening_lines"] = ["오래 쓰는 사람의 얼굴에 맞춰 만들었습니다."]
    if not voice["craft_lines"]: voice["craft_lines"] = ["하나씩 손으로 마무리합니다."]
    op = rng.choice(voice.get("opening_lines", ["오래 쓰는 사람의 얼굴에 맞춰 만들었습니다."]))
    cl = rng.sample(voice.get("craft_lines", ["하나씩 손으로 마무리합니다."]), min(2, len(voice.get("craft_lines", [1]))))
    cps = voice.get("checkpoints", [])
    cps = rng.sample(cps, min(4, len(cps))) if cps else []
    face = rng.choice(S["faces"]); mood = rng.choice(S["mood"])
    weight_feel = "손에 올려 보면 거의 느껴지지 않을 만큼 가볍고" if weight <= 15 else ("한 손으로 들어도 부담이 없는 가벼운 편이고" if weight <= 22 else "손에 쥐면 묵직한 안정감이 있고")
    rim_lens = {
        "풀림": "렌즈 가공은 일반 풀림 가공이면 됩니다. 도수 범위는 브랜드 권장 기준으로 ±8.00D 안팎까지 무리 없고, 고굴절(1.67 이상) 렌즈도 둘레가 보호되어 안정적입니다 [가상 권장 기준].",
        "반무테": "렌즈 아랫부분에 홈을 파서 나일론 줄로 고정합니다. 브랜드 권장 기준은 ±6.00D 안팎이며, 그 이상은 가장자리 두께와 홈 가공 때문에 풀림을 권합니다. 줄은 1~2년에 한 번 교체해 주세요 [가상 권장 기준].",
        "무테": "렌즈에 3점 구멍 가공을 합니다. 브랜드 권장 기준은 ±4.00D 안팎이며, 가장자리가 얇은 고굴절 렌즈(1.60 이상) 또는 폴리카보네이트 렌즈를 권합니다. 구멍 주변 균열을 막으려면 가공 후 응력 제거 과정이 필요합니다 [가상 권장 기준].",
    }[lab["rim"]]
    usage = rng.choice(["출퇴근과 사무 업무", "주말 외출과 일상", "장시간 책상 업무", "운전과 야외 활동", "학교·학원 생활", "여행과 이동이 잦은 일정"])
    selling = [
        f"{M['front']} 앞테, 약 {weight}g의 {'초경량' if weight<=13 else '경량' if weight<=20 else '안정감 있는 무게'} 설계",
        f"{shape} 렌즈(가로 {lens}mm × 세로 {lh}mm)로 {mood} 인상을 만드는 실루엣",
        f"{lab['rim']} 구조: " + ("렌즈 둘레가 보호되어 고도수에도 대응" if lab["rim"] == "풀림" else "시야 아래가 열려 가볍고 단정한 인상" if lab["rim"] == "반무테" else "테가 거의 보이지 않는 가장 가벼운 구조"),
        f"{face}에 특히 잘 어울리는 모양",
        f"{hinge}로 오래 써도 다리가 헐거워지지 않도록 설계",
        f"{M['props'][0]}",
        f"{M['props'][1]}",
        f"{cfg['ages']} 손님층이 가장 많이 찾는 {gender} 사이즈",
    ]
    fit = [f"코받침: {M['nose']}", f"브릿지 {bridge}mm / 다리 {temple}mm", {"S": "작은 얼굴 기준 크기", "M": "한국 성인 평균 얼굴 기준 크기", "L": "넉넉한 얼굴 기준 크기"}[size], "다리 끝 휨 각도를 안경원에서 조절 가능"]
    if M["kind"] == "metal":
        fit.insert(1, "코받침 암 각도·간격 조절 가능 (낮은 콧대 대응)")
    else:
        fit.insert(1, "열 조절로 귀 뒤·코 높이를 정밀하게 맞출 수 있음" if mat == "아세테이트" else "낮은 온도 열 조절로 귀 뒤 높이 미세 조정")
    mid = M["craft"][1:-1]
    keep = sorted(rng.sample(range(len(mid)), 4))
    craft = [M["craft"][0]] + [mid[i] for i in keep] + [M["craft"][-1]]

    # ---- 본문 ----
    intro = f"{op} {rng.choice(S['story'])} {rng.choice(M['story'])}"
    sec = []
    sec.append({"title": "디자인 이야기", "body": f"{S['story'][0]} {R['story']} 이 제품은 렌즈 가로 {lens}mm, 세로 {lh}mm, 브릿지 {bridge}mm로 {size_text(size)} 전체적으로 {mood} 분위기를 냅니다. 대표 색상은 {colnames[0]}이며, 같은 모양에서 색만 바꿔도 인상이 크게 달라지는 점을 손님께 직접 보여 주세요."})
    sec.append({"title": "소재 이야기", "body": " ".join(M["story"]) + " " + "장점을 정리하면 " + ", ".join(M["props"]) + "입니다. 솔직하게 알려야 할 점도 있습니다. " + M["cons"]})
    sec.append({"title": "착용감과 핏", "body": f"이 제품은 {weight_feel}, 코와 귀 뒤에 걸리는 압력이 고르게 분산되도록 브릿지 {bridge}mm, 다리 길이 {temple}mm로 설계했습니다. {SIZE_GUIDE[size]} 얼굴형으로는 {face}에 가장 잘 맞습니다. {S['avoid']} 코받침은 {M['nose']}이며, {'암 각도를 조절해 코 높이와 간격을 맞출 수 있습니다.' if M['kind']=='metal' else '열 조절로 코 높이와 귀 뒤 위치를 세밀하게 맞출 수 있습니다.'} 힌지는 {hinge}를 썼습니다."})
    sec.append({"title": "만드는 과정", "body": " ".join(cl) + " 이 제품의 공정은 다음 순서로 진행됩니다. " + " → ".join(craft) + ". 각 단계 사이에 검수가 들어가며, 마지막 단계에서 힌지 개폐 5,000회 반복 시험(시연용 가정 기준)을 거친 샘플만 출고합니다."})
    sec.append({"title": "색상 안내", "body": " ".join(f"[{cn}] " + color_line(g, cn, M["kind"], rng) for g, cn in colors) + " 사진과 실제 색은 모니터에 따라 차이가 있을 수 있어, 색 선택이 어려운 손님께는 샘플로 직접 보여 드리는 것을 권합니다."})
    sec.append({"title": "이런 손님께 추천합니다", "body": f"① {face}이면서 {mood} 인상을 원하는 손님 ② {usage}에서 하루 종일 쓰는 안경을 찾는 손님 ③ {M['props'][0]}이 중요한 손님 ④ {cfg['ages']} 연령대에서 {gender} 사이즈를 찾는 손님 ⑤ {'무게에 민감해 지금 안경이 무겁다고 느끼는 손님' if weight<=17 else '가벼움보다 안정감과 존재감을 중요하게 여기는 손님'}. 반대로 {S['avoid']} {M['cons']}"})
    talk = rng.sample(SALES_TALKS, 2)
    talk = [t.format(mat_short=mat, benefit=BENEFIT[mat], face=face, shape=shape, weight=weight, color=colnames[0]) for t in talk]
    sec.append({"title": "안경원 응대 팁", "body": f"{S['tip']} {R['tip']} 응대 멘트 예시: {talk[0]} {talk[1]} 진열은 같은 소재의 다른 모양, 같은 모양의 다른 소재를 나란히 두면 비교 설명이 쉽습니다."})
    sec.append({"title": "렌즈 가공 안내", "body": rim_lens})
    sec.append({"title": "관리 방법", "body": f"{M['care']} {voice.get('care_extra', '')}".strip()})
    warranty = voice.get("warranty_text", "구매 후 1년 제조 결함 무상 수리")
    returns = voice.get("return_text", "불량은 수령 후 14일 이내 교환")
    reorder = voice.get("reorder_text", "같은 모델 재주문과 부품 공급 가능")
    package = voice.get("package_text", "케이스와 안경 닦이 포함")
    sample_t = voice.get("sample_text", "샘플은 문의 시 안내")
    sec.append({"title": "보증·반품·재주문", "body": f"보증: {warranty} 반품·교환: {returns} 재주문: {reorder} 구성품: {package} 샘플: {sample_t}"})
    faq = [
        {"q": f"{model}은 어떤 손님에게 가장 잘 팔리나요?", "a": f"{cfg['ages']} 손님 중 {face}이거나 {mood} 인상을 원하는 분에게 반응이 좋습니다. {M['props'][0]}을 강조하면 설명이 짧아집니다."},
        {"q": "도수가 높아도 가능한가요?", "a": rim_lens},
        {"q": "색상 샘플을 먼저 볼 수 있나요?", "a": f"{sample_t} 최소 주문은 {moq}개이며 납기는 평균 {lead}일(시연용 가정)입니다."},
        {"q": "코가 낮은 손님은 괜찮나요?", "a": f"브릿지 {bridge}mm에 {M['nose']}를 써서 " + ("코받침 암을 조절하면 낮은 콧대에도 맞출 수 있습니다." if M["kind"] == "metal" else "열 조절로 코 높이를 맞추면 대부분 대응됩니다. 매우 낮은 콧대는 코받침 부착형 모델을 함께 안내해 주세요.")},
    ]
    spec = {"무게": f"약 {weight}g", "형태": shape, "브릿지": f"{bridge} mm", "렌즈 폭": f"{lens} mm", "전체 폭": f"{fw} mm", "테 종류": lab["rim"], "소재(앞)": M["front"], "다리 길이": f"{temple} mm", "렌즈 높이": f"{lh} mm", "소재(다리)": M["temple"], "코받침": M["nose"], "힌지": hinge}
    order = {"납기": f"{lead}일", "등급": {"low": "저가", "mid": "중가", "high": "고가"}[band(price)], "샘플": "무료 1회" if sample == "free" else "유료", "최소 주문 수량(MOQ)": f"{moq}개"}
    copy = {
        "tier": {"low": "저가", "mid": "중가", "high": "고가"}[band(price)], "intro": intro, "headline": f"{seed['name']} {model} {shape} {lab['rim']} {mat} 안경테",
        "description": f"{shape} {lab['rim']} {mat} 안경테, 약 {weight}g, 렌즈 폭 {lens}mm",
        "spec": spec, "order": order, "policy": {"반품": returns[:120], "보증": warranty[:120]},
        "fit_tip": f"{SIZE_GUIDE[size]} {S['avoid']}", "material_note": f"앞테는 {M['front']}, 다리는 {M['temple']}을 씁니다. " + M["props"][0] + ".",
        "care": M["care"], "sections": sec, "faq": faq, "source": BATCH, "mock_note": "시연용 가상 브랜드·제품입니다. 수치와 조건은 가정값입니다.",
        "photo_credit": "사진: Hugging Face shravya11/eyeglasses (CC BY 4.0), 시연용으로 사용",
        "brand_page": {"motto": bj["motto"] if bj else "", "quote": bj["quote"] if bj else "", "story": bj["story_short"] if bj else "", "template": f"catalog/{cfg['tpl']}", "checkpoints": [{"title": c["title"], "body": c["body"]} for c in cps]},
    }
    strengths = [
        {"name": "가벼움" if weight <= 18 else "안정감", "text": "렌즈를 뺀 무게가 가벼운 편이라 오래 써도 코와 귀의 부담이 적다는 점이 강점입니다." if weight <= 18 else "무게가 있는 편이지만 그만큼 얼굴에 안정감 있게 얹힌다는 점이 강점입니다.", "evidence": ["product.weight_g", "product.material_group"]},
        {"name": f"{shape} 실루엣", "text": f"{shape} 모양은 {face}에 잘 맞고 {mood} 인상을 줍니다.", "evidence": ["product.frame_shape", "product.rim_type"]},
        {"name": f"{mat} 소재", "text": f"{M['props'][0]}. {M['props'][1]}.", "evidence": ["product.front_material", "product.temple_material"]},
        {"name": "브랜드 방식", "text": cl[0], "evidence": ["brand.profile.process", "brand.story"]},
    ]
    nature = "기능" if mat in ("티타늄", "베타 티타늄", "TR90", "울템") and cfg["tier"] != "high" else ("디자인" if shape in ("캣아이", "다각", "보잉") or cfg["tier"] == "high" else "가격" if cfg["tier"] == "low" else "기능")
    card = {"_fictional": True, "_batch": BATCH, "strengths": strengths, "customer": {"text": f"{cfg['ages']} {gender} 손님 중 {face}이고 {mood} 인상을 원하는 사람", "evidence": ["brand.target_ages", "product.frame_shape"]},
            "nature": nature, "match_reasons": {"face_types": S["faces"], "avoid": S["avoid"], "use_cases": [usage], "price_position": {"low": "저가", "mid": "중가", "high": "고가"}[band(price)], "size_feel": size},
            "missing": [], "conflicts": [], "_status": "시연용 가정값 (사장님 확인 전)"}
    rec = dict(slug=slug, model=model, shape=shape, rim=lab["rim"], mat=mat, lens=lens, bridge=bridge, temple=temple, lh=lh, fw=fw, weight=weight, price=price, colors=colors,
               selling=selling, fit=fit, craft=craft, gender=gender, hinge=hinge, copy=copy, card=card, returns=returns, warranty=warranty, reorder=reorder, package=package, lab=lab,
               lens_info=f"{rim_lens} 데모 렌즈(투명)가 끼워진 상태로 출고되며, 도수 렌즈 교체는 안경원에서 합니다. 렌즈를 포함한 무게는 약 {weight + 4}g(1.60 굴절률, 시연용 가정)입니다.", moq=moq, lead=lead, sample=sample)
    return rec


def size_text(size):
    return {"S": "작은 얼굴 크기 기준으로 설계됐고,", "M": "한국 성인 평균 얼굴 크기에 맞춰 설계됐고,", "L": "넉넉한 얼굴 크기 기준으로 설계됐고,"}[size]


def color_line(g, cn, kind, rng):
    base = {
        "블랙": "어떤 옷에도 어울리는 기본색으로, 인상을 또렷하게 잡아 줍니다.", "브라운": "부드럽고 따뜻한 인상을 주는 색으로, 피부 톤을 가리지 않습니다.",
        "토터스": "갈색과 황색이 섞인 거북 등껍질 무늬로, 무난하면서 고급스러워 보입니다.", "투명": "얼굴선을 가리지 않아 가볍고 산뜻한 인상을 만듭니다.",
        "골드": "피부를 환하게 밝히고 클래식한 분위기를 더합니다.", "실버": "차분하고 깔끔한 인상을 주며 정장과 캐주얼에 모두 무난합니다.",
        "로즈골드": "은은한 분홍빛이 피부 톤을 화사하게 받쳐 줍니다.", "건메탈": "무채색 중에서도 한층 가라앉은 분위기를 내 중성적인 스타일에 좋습니다.",
        "레드": "작은 면적이어도 포인트가 분명해 개성을 드러내고 싶은 손님께 맞습니다.", "블루": "시원하고 지적인 인상을 줍니다.",
        "네이비": "블랙보다 부드럽고 깊이가 있어 비즈니스 복장에도 잘 어울립니다.", "그린": "자연스러운 차분함이 있어 흔하지 않은 선택을 원하는 손님께 좋습니다.",
        "핑크": "부드럽고 화사한 인상으로 피부 톤을 밝혀 줍니다.", "퍼플": "독특하지만 과하지 않은 포인트 색입니다.", "화이트": "깨끗하고 가벼운 인상을 줍니다.",
        "베이지": "피부와 비슷한 톤이라 존재감을 낮추고 싶은 손님께 좋습니다.", "오렌지": "생기 있는 포인트 색으로 활동적인 인상을 줍니다.", "그레이": "차분하고 중성적인 분위기를 냅니다.",
    }
    return base.get(g, "무난하게 어울리는 색입니다.")


def brand_rows(slug, seed, bj):
    """로그인 계정 정보와 brands 행을 돌려줍니다."""
    bid = uid("brand", slug)
    email = f"testbrand_{slug}@example.test"
    profile = {k: v for k, v in (bj or {}).items() if k not in ("slug", "story_short", "voice")}
    profile["voice"] = (bj or {}).get("voice", {})
    profile["_fictional"] = True; profile["_batch"] = BATCH
    profile["region"] = seed["region"]
    user = {"id": bid, "email": email, "user_metadata": {"role": "maker", "joined": "2026-12-15", "biz": {"shopName": seed["name"], "person": "테스트", "phone": "", "area": seed["region"][:12]}}}
    row = {"id": bid, "name": seed["name"], "target_ages": seed["ages"], "email": email, "sales_channels": seed["channels"], "makes_own": seed["makes_own"],
           "monthly_capacity": seed["capacity"], "story": (bj or {}).get("story_short", seed["focus"]), "founded_year": seed["founded"], "motto": (bj or {}).get("motto", seed["motto"]),
           "strengths": (bj or {}).get("strengths", []), "quote": (bj or {}).get("quote", ""), "data_source": "demo_synthetic", "attr_src": {"_batch": BATCH, "all": {"by": "assumed"}}, "profile": profile}
    return bid, user, row


def product_rows(r, bid, items, rng, now):
    pid = uid("product", r["slug"], r["model"])
    it = items[r["lab"]["i"]]
    M = MATERIALS[r["mat"]]
    created = (now - timedelta(days=rng.randint(0, 13), hours=rng.randint(0, 23))).isoformat()
    attr = {"_batch": BATCH, "frame_shape": {"by": "ai_vision", "conf": r["lab"].get("conf", "low")}, "rim_type": {"by": "ai_vision", "conf": r["lab"].get("conf", "low")},
            "material": {"by": "assumed"}, "weight_g": {"by": "assumed"}, "size": {"by": "assumed"}, "photo_src": f"hf shravya11/eyeglasses {it['split']}/{it['dir']}/{it['prefix']}"}
    marking = "DESIGNED & MADE IN KOREA" if CFG[r["slug"]]["code"] not in ("MC", "CD", "SL", "FR") else "DESIGNED IN KOREA · MADE IN KOREA"
    product = {"id": pid, "brand_id": bid, "model_name": r["model"], "product_type": "안경", "frame_shape": r["shape"], "rim_type": r["rim"], "lens_width_mm": r["lens"], "bridge_mm": r["bridge"],
               "temple_length_mm": r["temple"], "lens_height_mm": r["lh"], "frame_width_mm": r["fw"], "front_material": M["front"], "temple_material": M["temple"], "material_group": M["group"],
               "nose_pad_material": M["nose"], "weight_g": r["weight"], "weight_with_lenses": False, "selling_points": r["selling"], "fit_features": r["fit"], "target_gender": r["gender"],
               "hinge_type": r["hinge"], "lens_info": r["lens_info"], "package_items": PACKAGE[:3] + rng.sample(PACKAGE[3:], 2), "origin_status": "ok", "frame_marking": marking,
               "craft_steps": r["craft"], "price_band": band(r["price"]), "retail_price_krw": r["price"], "moq": r["moq"], "lead_time_days": r["lead"], "sample_policy": r["sample"],
               "return_policy": r["returns"], "warranty": r["warranty"], "reorder_parts": r["reorder"], "summary_card": r["card"], "created_at": created, "attr_src": attr,
               "data_source": "demo_synthetic", "terms_src": "assumed", "sold_out": False}
    colors, first = [], None
    for k, (g, cn) in enumerate(r["colors"]):
        cid = uid("color", pid, k); first = first or cid
        colors.append({"id": cid, "product_id": pid, "color_group": g, "color_name": cn, "color_code": f"C{k+1}", "sort": k})
    base = f"{BATCH}/{r['slug']}/{r['model'].split()[0].lower()}"
    imgs = [("front", f"{it['prefix']}_0.{it['ext']}", "1_front"), ("a45", f"{it['prefix']}_1.{it['ext']}", "2_a45"), ("side", f"{it['prefix']}_2.{it['ext']}", "3_side"), ("zoom", f"{it['prefix']}_3.{it['ext']}", "4_zoom")]
    if it.get("wear"):
        imgs.append(("wear", it["wear"], "5_wear"))
    files, images = [], []
    for k, (typ, fn, nm) in enumerate(imgs):
        url = f"{base}/{nm}.jpg"
        files.append(dict(src=f"{DATASET}/{it['split']}/eyeglasses/{it['dir']}/product/{fn}", key=url, type=typ))
        images.append({"id": uid("img", pid, k), "product_id": pid, "color_id": first if typ == "front" else None, "image_url": url, "image_type": typ, "rights_confirmed": True, "sort": k})
    page = {"id": uid("page", pid), "product_id": pid, "listing_type": "optician", "version": 1, "copy": r["copy"], "approved_at": now.isoformat()}
    return dict(product=product, colors=colors, images=images, page=page), files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", required=True); ap.add_argument("--out", required=True)
    a = ap.parse_args()
    items, labels, seeds, brands = load(a.work)
    chosen = pick_photos(labels)
    jobs = allocate(chosen)
    print("사진 부족 칸:", [c for c, v in chosen.items() if len(v) < PER_CELL])
    os.makedirs(a.out, exist_ok=True)
    now = datetime(2026, 12, 15, 12, 0, tzinfo=timezone(timedelta(hours=9)))
    per_brand = defaultdict(list)
    for slug, shape, mat, lab in jobs:
        per_brand[slug].append((shape, mat, lab))
    users, brow, prows, files_all, summary, bids = [], [], [], [], [], {}
    for slug, seed in seeds.items():
        bid, user, row = brand_rows(slug, seed, brands.get(slug))
        bids[slug] = bid; users.append(user); brow.append(row)
    used_names = set()
    for slug, lst in per_brand.items():
        for n, (shape, mat, lab) in enumerate(sorted(lst, key=lambda x: (MATS.index(x[1]), x[0])), 1):
            rng = random.Random(uid("rng", slug, n))
            r = build_product(rng, slug, shape, mat, lab, n, brands.get(slug), seeds[slug], used_names)
            rows, files = product_rows(r, bids[slug], items, rng, now)
            prows.append(rows); files_all += files
            summary.append(dict(brand=slug, model=r["model"], shape=shape, rim=r["rim"], mat=mat, weight=r["weight"], lens=r["lens"], price=r["price"], band=band(r["price"]), size=lab.get("size")))
    json.dump(dict(users=users, brands=brow, products=prows), open(f"{a.out}/mock_v2_rows.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(files_all, open(f"{a.out}/mock_v2_images.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(summary, open(f"{a.out}/mock_v2_summary.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("브랜드", len(brow), "제품", len(summary), "사진", len(files_all))


if __name__ == "__main__":
    main()
