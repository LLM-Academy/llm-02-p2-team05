"""AI마다 하는 일. 기획: docs/agent/20261211_agent_architecture_v1.md"""

import re
from html.parser import HTMLParser
from pathlib import Path

from src.agent import files as docs
from src.agent import llm, rules, scout
from src.agent.review import review

FOUND = {"key": rules.PRODUCT, "value": "화면에서 쓰는 값", "quote": "이 값을 찾은 원문 그대로. 사진에서 봤으면 빈칸"}
BRAND_FOUND = {**FOUND, "key": rules.BRAND}
LINE = {"en": "짧은 영어 단어나 구 (예: Titanium). 영어 문장은 쓰지 않음", "ko": "한국인에게 쓰는 홍보 문장 (한국어)", "evidence": ["근거가 된 facts의 이름"]}


def read_files(uploads: list[tuple[str, bytes]], note: str, brand: dict[str, str] | None = None) -> dict:
    """제품 AI·브랜드 AI: 파일과 글에서 정보를 찾아 칸을 채웁니다.

    파일마다 따로 AI에 묻고 따로 검수한 뒤(한 번에 다 보내면 길고 헷갈림), 마지막에 전체를 모아 같은 제품은 합치고 겹치는 브랜드 칸은 하나로 고릅니다."""
    info, sources, images = [], [], {}  # sources: 따로 읽을 덩어리 (붙여 넣은 글 1개 + 파일마다 1개)
    if note.strip():
        sources.append({"label": "붙여 넣은 글", "texts": [note], "parts": []})
    for i, (name, data) in enumerate(uploads):
        try:
            kind, text, raw = docs.read(name, data)
        except docs.FileError as e:
            info.append({"name": name, "error": str(e)})
            continue
        info.append({"name": name, "kind": kind})
        if kind == "photo":
            images[str(i + 1)] = data  # 크게 보기(view_file) 도구가 원본에서 잘라 봅니다
        parts = [{"text": f"파일 {i + 1} ({kind})"}, llm.image_part(raw, "image/jpeg" if kind == "photo" else "application/pdf")] if raw else []
        if not parts and (nat := docs.native(name, data)):  # 워드·PPT·엑셀: AI가 원본을 직접 읽음. 변환한 글은 인용 대조용으로만 남김
            parts = [{"text": f"파일 {i + 1} ({kind})"}, llm.image_part(nat[1], nat[0])]
        if text or parts:
            sources.append({"label": name, "texts": [text] if text else [], "parts": parts})
    # 연락받을 이메일은 AI에 보내지 않고(가림) 글에서 바로 찾습니다.
    email = next(iter(rules.EMAIL.findall("\n\n".join(t for s in sources for t in s["texts"]))), "")
    if not sources:
        return {"files": info, "products": [], "brand": [], "glasses": [], "email": email}
    results = [_read_one(s, info) for s in sources]
    products, brand_found, conflicts = _merge(results)
    products, found_brand, filled = _fill_gaps(products, brand_found, [t for s in sources for t in s["texts"]], images, brand)
    conflicts += _brand_conflicts(found_brand, brand)
    return {"filled": filled, "files": info, "products": products, "brand": found_brand, "glasses": [g for r in results for g in r["glasses"]],
            "dropped": [d for r in results for d in r["dropped"]], "checked": all(r["checked"] for r in results),
            "conflicts": conflicts, "email": email}


FILL_PRODUCT = ("material", "weight", "size", "moq", "lead")  # 거래를 정할 때 먼저 보는 칸. 첫 읽기에서 빠졌으면 다시 찾아 봅니다
FILL_BRAND = ("story", "year", "strengths")
FILL_ROUNDS = 2


def _brand_conflicts(read: list[dict], known: dict[str, str] | None) -> list[dict]:
    """이미 적어 둔 브랜드 값과 이번에 읽은 값이 다르면 알립니다 (코드가 비교, 덮어쓰지 않음)."""
    same = lambda v: re.sub(r"\s+", "", str(v)).lower()
    return [{"key": f["key"], "kept": str(known[f["key"]]), "other": f["value"]} for f in read if known and known.get(f["key"]) and same(known[f["key"]]) != same(f["value"])]


def _fill_gaps(products: list[list[dict]], brand: list[dict], texts: list[str], images: dict | None = None, known: dict[str, str] | None = None) -> tuple[list[list[dict]], list[dict], list[dict]]:
    """빈 칸 다시 찾기 (읽기 에이전트의 도구 사용): 첫 읽기에서 빈 칸이 있으면 AI가 도구로 되짚어 채웁니다.
    도구: search_source(원문에서 줄 찾기), view_file(사진 한 부분 크게 보기), search_brand(이미 적어 둔 브랜드 값 찾기).
    뼈대(읽기→검수)는 그대로입니다. 글에서 찾은 값은 원문 인용이 코드 검사(in_source·clean_value)를 통과해야 들어가고,
    사진에서 본 값은 sure=False로 표시한 뒤 검수 AI가 그 그림으로 확인합니다. 실패해도 첫 읽기 결과는 그대로."""
    from src.agent import tools  # 순환 import 방지
    source = rules.mask("\n\n".join(texts))
    gaps = [{"target": n, "key": k} for n, p in enumerate(products) for k in FILL_PRODUCT if k not in {f["key"] for f in p}] + \
           [{"target": "brand", "key": k} for k in FILL_BRAND if k not in {f["key"] for f in brand}]
    if not (source.strip() or images) or not gaps:
        return products, brand, []
    allowed = ({"search_source"} if source.strip() else set()) | ({"view_file"} if images else set()) | ({"search_brand"} if known else set())
    box = tools.Toolbox({"source": [source], "images": images or {}, "brand": known or {}, "products": []}, allowed=allowed)
    found, fields = [], []
    shape = {"calls": [{"tool": tuple(sorted(allowed)), "query": "찾을 내용 (search_*일 때)", "k": "개수 (숫자 글자, 선택)", "file": "파일 번호 (view_file일 때)", "region": "x0,y0,x1,y1 퍼센트 (view_file일 때)"}], "done": bool,
             "fields": [{"target": "brand 또는 제품 번호", "key": "칸 이름", "value": "값", "quote": "원문 그대로 (사진에서 본 값은 빈칸)"}]}
    try:
        for rnd in range(1, FILL_ROUNDS + 1):
            views = [llm.image_part(v, "image/jpeg") for v in box.ctx.get("views", [])]
            out = llm.ask("read_fill", {"gaps": gaps[:24], "tools": tools.catalog_for_planner(allowed), "found": found, "round": rnd}, shape, parts=views or None)
            calls = [] if rnd == FILL_ROUNDS else (out.get("calls") or [])[:3]
            scout.run_tools(box, calls, found)
            if out.get("done") or not calls:
                fields = out.get("fields") or []
                break
    except llm.AIError:
        return products, brand, []
    seen = bool(box.ctx.get("views"))
    got = []
    for f in fields[:24]:
        target, key, quote = str(f.get("target")), f.get("key"), str(f.get("quote") or "").strip()
        into = brand if target == "brand" else products[int(target)] if target.isdigit() and int(target) < len(products) else None
        allow = rules.BRAND if target == "brand" else rules.PRODUCT
        if into is None or key not in allow or {"target": "brand" if target == "brand" else int(target), "key": key} not in gaps:
            continue
        value = rules.clean_value(key, f.get("value"))
        if value is None:
            continue
        sure = bool(quote) and rules.in_source(quote, source)
        if quote and not sure:  # 원문에 없는 인용은 지어낸 것
            continue
        if not quote and not seen:  # 인용도 확대 그림도 없는 값은 근거가 없음
            continue
        got.append((into, {"key": key, "value": value, "quote": quote if sure else "", "sure": sure}, target))
    if not got:
        return products, brand, []
    if any(not f["sure"] for _, f, _ in got):  # 사진에서 본 값은 검수 AI가 확대 그림으로 확인
        views = [llm.image_part(v, "image/jpeg") for v in box.ctx.get("views", [])]
        rows = [{"key": f["key"], "value": f["value"], "quote": f["quote"]} for _, f, _ in got]
        bad, _ = review("read_files", {"원문": source[:8000]}, rows, how="인용이 있으면 원문에 있는지, 인용이 없으면 함께 보낸 확대 그림에 그 값이 보이는지만 봅니다.", parts=views or None)
        got = [x for i, x in enumerate(got) if i not in bad]
    filled = []
    for into, f, target in got:
        into.append(f)
        filled.append({"target": target, "key": f["key"], "value": f["value"], "quote": f["quote"]})
    return products, brand, filled


def _read_one(src: dict, info: list) -> dict:
    """덩어리 하나를 읽고 검수합니다."""
    parts = src["parts"]
    source = rules.mask("\n\n".join(src["texts"]))
    shape = {
        "products": [{"fields": [FOUND]}], "brand": [BRAND_FOUND],
        "glasses": [{"file": "안경 제품 사진인 파일 번호 (숫자)", "view": ("front", "a45", "side", "zoom", "wear")}],
    }
    try:
        out = llm.ask("read_files", {"text": source}, shape, parts=parts)
    except llm.AIError:
        if not (src["texts"] and parts):
            raise
        parts = []  # 원본을 AI가 못 받으면(형식 미지원 등) 글로 바꾼 것으로 다시 읽음
        out = llm.ask("read_files", {"text": source}, shape)
    strict = bool(src["texts"])  # 인용을 댈 글이 있으면 원문에 없는 값은 지어낸 것

    def keep(fields, allowed):
        got = {}
        for f in fields or []:
            key, quote = f.get("key"), str(f.get("quote") or "").strip()
            value = rules.clean_value(key, f.get("value")) if key in allowed else None
            if value is None or key in got:
                continue
            sure = rules.in_source(quote, source)
            if not sure and strict:  # 인용을 댈 글이 있는데 원문에 없으면 지어낸 것
                continue
            got[key] = {"key": key, "value": value, "quote": quote if sure else "", "sure": sure}
        return list(got.values())

    products = [p for p in (keep(p.get("fields"), rules.PRODUCT) for p in out["products"][:10]) if p]
    brand = keep(out["brand"], rules.BRAND)
    # 검수: 읽은 값이 원문·파일과 맞는지. 걸린 값은 뺍니다.
    found = [f for p in products for f in p] + brand
    bad, checked = review("read_files", {"원문": source[:8000]}, [{"key": f["key"], "value": f["value"], "quote": f["quote"]} for f in found],
                          how="값이 원문(quote)이나 파일에 실제로 있는지만 봅니다. 단위나 표기만 다른 것은 문제가 아닙니다.", parts=parts or None)
    gone = {id(found[n]) for n in bad}
    dropped = [{"text": f"{found[n]['key']}: {found[n]['value']}", "why": why} for n, why in bad.items()]
    products = [q for q in ([f for f in p if id(f) not in gone] for p in products) if q]
    brand = [f for f in brand if id(f) not in gone]
    glasses = []
    for g in out["glasses"]:
        n = str(g.get("file", "")).strip()
        if n.isdigit() and 1 <= int(n) <= len(info) and info[int(n) - 1].get("kind") == "photo":
            glasses.append({"file": int(n) - 1, "view": g.get("view")})
    return {"label": src["label"], "products": products, "brand": brand, "glasses": glasses, "dropped": dropped, "checked": checked}


def _merge(results: list[dict]) -> tuple[list[list[dict]], list[dict], list[dict]]:
    """전체 보기: 파일마다 읽은 결과를 AI가 한 번에 보고, 같은 제품은 묶고 겹치는 브랜드 칸은 남길 값을 고릅니다.
    AI는 번호만 고르고 값은 만들지 못합니다. 칸 하나만 겹치면 원문에서 찾은 값이 우선이고, 다르면 conflicts에 알립니다."""
    items = [(r["label"], p) for r in results for p in r["products"]]
    cands = [(r["label"], f) for r in results for f in r["brand"]]
    repeated = {k for k in (f["key"] for _, f in cands) if sum(f["key"] == k for _, f in cands) > 1}
    groups, picks = [], {}
    if len(results) > 1 and (len(items) > 1 or repeated):
        try:
            seen = llm.ask("merge_read", {
                "products": [{"n": i, "file": lab, "fields": [{"key": f["key"], "value": f["value"]} for f in p]} for i, (lab, p) in enumerate(items)],
                "brand": [{"n": i, "file": lab, "key": f["key"], "value": f["value"], "quote": f["quote"]} for i, (lab, f) in enumerate(cands) if f["key"] in repeated],
            }, {"same_products": [{"items": ["묶을 제품 번호 (숫자)"]}], "brand_pick": [{"key": "브랜드 칸 이름", "n": "남길 값의 번호 (숫자)"}]})
            groups = [[int(n) for n in g.get("items", []) if str(n).strip().isdigit() and int(n) < len(items)] for g in seen["same_products"]]
            picks = {b.get("key"): int(b["n"]) for b in seen["brand_pick"] if str(b.get("n", "")).strip().isdigit() and int(b["n"]) < len(cands)}
        except llm.AIError:
            pass  # 전체 보기가 안 되면 파일별 결과를 그대로 (이름이 똑같은 제품만 코드로 합침)
    leader = {}  # 제품 번호 → 합쳐질 대표 번호
    for g in groups:
        for n in g[1:]:
            leader.setdefault(n, leader.get(g[0], g[0]))
    if not groups:
        first = {}
        for i, (_, p) in enumerate(items):
            norm = re.sub(r"\s+", "", next((str(f["value"]) for f in p if f["key"] == "name"), "")).lower()
            if norm and first.setdefault(norm, i) != i:
                leader[i] = first[norm]

    same = lambda v: re.sub(r"\s+", "", str(v)).lower()
    conflicts = []

    def pick(old: dict, new: dict) -> dict:
        if same(old["value"]) != same(new["value"]):
            conflicts.append({"key": new["key"], "kept": old["value"], "other": new["value"]})
        return new if new["sure"] and not old["sure"] else old

    merged = {}
    for i, (_, p) in enumerate(items):
        into = merged.setdefault(leader.get(i, i), [])
        have = {f["key"]: j for j, f in enumerate(into)}
        for f in p:
            if f["key"] in have:
                into[have[f["key"]]] = pick(into[have[f["key"]]], f)
            else:
                into.append(f)
    one = {}
    for n, (_, f) in enumerate(cands):
        if f["key"] in picks:
            if picks[f["key"]] == n:
                one[f["key"]] = f
            else:
                one.setdefault(f["key"], None)
            continue
        one[f["key"]] = pick(one[f["key"]], f) if one.get(f["key"]) else f
    for k, n in picks.items():  # AI가 고른 값 외의 다른 값은 알림으로
        chosen = cands[n][1]
        for _, f in cands:
            if f["key"] == k and same(f["value"]) != same(chosen["value"]):
                conflicts.append({"key": k, "kept": chosen["value"], "other": f["value"]})
    return list(merged.values()), [f for f in one.values() if f], conflicts


LOOK_KEYS = ("type", "shape", "rim", "colors", "material")
LOOK_MATERIAL = {"acetate": "ac", "mix": "mix", "metal": "금속"}  # 사진으로는 티타늄인지 알 수 없어 금속까지만. 분류표 값 그대로 (done_criteria_v3 9절 22). "티타늄인지 확인" 안내는 화면이 함


def look_photo(photo: bytes) -> dict:
    """사진 AI: 정면 사진을 보고 종류, 테 모양, 림, 색, 소재를 짐작합니다. 모두 '사진에서 본 것'이라 확인이 필요합니다."""
    out = llm.ask("look_photo", {}, {
        "glasses": ("yes", "no"),
        "type": ("optical", "sun", "blue", "sport", "모름"),
        "shape": (*rules.CHOICES["shape"], "모름"),
        "rim": (*rules.CHOICES["rim"], "모름"),
        "colors": ["black, silver, brown, gold, navy 가운데 보이는 테 색"],
        "material": ("acetate", "mix", "metal", "모름"),
        "why": "무엇을 보고 그렇게 봤는지 한 줄 (40자 안쪽)",
    }, parts=[llm.image_part(docs.small_jpeg(photo, 1024), "image/jpeg")])
    if out.get("glasses") != "yes":
        return {"fields": [], "glasses": False, "why": ""}
    fields = []
    for key in LOOK_KEYS:
        raw = out.get(key)
        if key == "colors":
            value = rules.clean_value(key, ",".join(str(x) for x in raw or []))
        elif key == "material":
            value = LOOK_MATERIAL.get(str(raw))
        else:
            value = rules.clean_value(key, raw)
        if value:
            fields.append({"key": key, "value": value})
    return {"fields": fields, "glasses": True, "why": str(out.get("why") or "").strip()[:80]}


STRENGTH_KEYS = rules.MULTI["strengths"]


def strengths(facts: dict[str, str]) -> dict:
    """강점 추천 AI: 브랜드 강점 보기(디자인, 착용감, 소재, 가격, 소량 생산) 가운데 근거가 있는 것만 고릅니다. 고르는 것은 대표님입니다."""
    out = llm.ask("strengths", {"facts": facts}, {
        "picks": [{"key": STRENGTH_KEYS, "why": "추천하는 이유 한 줄 (40자 안쪽)", "evidence": ["facts의 이름"]}],
    })
    picks, seen = [], set()
    for p in out["picks"]:
        key, why, ev = p.get("key"), str(p.get("why") or "").strip()[:80], _evidence(p, facts)
        if key in STRENGTH_KEYS and key not in seen and ev and not rules.bad_line(why, facts):
            picks.append({"key": key, "why": why, "evidence": ev})
            seen.add(key)
    bad, checked = review("strengths", facts, [{"text": p["why"], "evidence": p["evidence"]} for p in picks])
    return {"picks": [p for n, p in enumerate(picks) if n not in bad][:3], "checked": checked}


MAX_MUST = 6  # 홍보물에 꼭 넣을 내용은 화면이 넘치지 않게 제한합니다. 강점은 근거가 있는 만큼 모두 둡니다.


def _evidence(x: dict, facts: dict[str, str]) -> list[str]:
    return [e for e in x.get("evidence") or [] if e in facts]


def summary(facts: dict[str, str]) -> dict:
    """요약 AI: 근거가 있는 강점을 모두 찾고, 그 강점에 맞춰 지금 홍보물에 꼭 넣을 내용을 고릅니다."""
    out = llm.ask("summary", {"facts": facts}, {
        "strengths": [{"name": "강점 이름. 숫자 없이 15자 안쪽", "evidence": ["facts의 이름"]}],
        "must": [{"name": "꼭 넣을 내용. 15자 안쪽", "why": "넣어야 하는 이유 한 줄 (40자 안쪽)", "evidence": ["facts의 이름"]}],
        "customer": "맞는 고객 한 줄. 근거가 없으면 빈칸", "nature": ("패션", "기능", "둘 다"),
        "conflicts": ["서로 어긋나는 점 한 줄"],
    })
    good, names = [], set()
    for s in out["strengths"]:
        ev, name = _evidence(s, facts), str(s.get("name") or "").strip()[:30]
        if ev and name and name not in names and not rules.bad_line(name, facts):
            good.append({"name": name, "evidence": ev})
            names.add(name)
    must = []
    for m in out["must"]:
        ev, name, why = _evidence(m, facts), str(m.get("name") or "").strip()[:30], str(m.get("why") or "").strip()[:80]
        if ev and name and not rules.bad_line(f"{name} {why}", facts):
            must.append({"name": name, "why": why, "evidence": ev})
    customer = "" if rules.bad_line(out["customer"], facts) else out["customer"]
    must = must[:MAX_MUST]
    lines = ([{"text": x["name"], "evidence": x["evidence"]} for x in good]
             + [{"text": f"{x['name']}: {x['why']}", "evidence": x["evidence"]} for x in must]
             + ([{"text": f"맞는 고객: {customer}"}] if customer else []))
    bad, checked = review("summary", facts, lines)
    dropped = [{"text": lines[n]["text"], "why": why} for n, why in bad.items()]
    strength_n, must_n = len(good), len(must)
    if strength_n + must_n in bad:
        customer = ""
    return {"strengths": [x for n, x in enumerate(good) if n not in bad],
            "must": [x for n, x in enumerate(must, strength_n) if n not in bad],
            "customer": customer, "nature": out["nature"], "conflicts": out["conflicts"][:3],
            "dropped": dropped, "checked": checked}


def _points(x) -> int:
    """AI가 준 0~100 점수. 없거나 이상하면 모름(50)."""
    try:
        return max(0, min(100, round(float(x))))
    except (TypeError, ValueError, OverflowError):
        return 50


def _same(ours, theirs) -> int:
    """"20~30대, 40~50대"처럼 적힌 두 값이 하나라도 겹치면 100, 아니면 0, 한쪽이 없으면 모름(50)."""
    a, b = ({w.strip() for w in str(v or "").split(",")} - {"", "모름"} for v in (ours, theirs))
    return (100 if a & b else 0) if a and b else 50


def match_scores(needs, see, price: int, age: int) -> dict:
    """양방향 매칭 점수 (docs/agent/20261215_shop_match_v1.md). 비중은 아직 확인하지 않은 가설입니다.

    안경원이 보면 = 적은 것에 맞는가(AI) 0.6 + 가격대 0.4 / 우리가 보면 = 강점을 알아볼 곳인가(AI) 0.6 + 주 고객 0.4
    둘은 조화평균으로 합칩니다. 한쪽만 높으면 낮게 나옵니다."""
    shop, brand = round(0.6 * _points(needs) + 0.4 * price), round(0.6 * _points(see) + 0.4 * age)
    score = round(2 * shop * brand / (shop + brand)) if shop + brand else 0
    return {"needs": _points(needs), "see": _points(see), "score": score, "shop_score": shop, "brand_score": brand, "price_hit": price, "age_hit": age,
            "fit": "잘 맞음" if score >= 70 else "맞음" if score >= 45 else "조건 다름"}


def shops(facts: dict[str, str], wants: dict, candidates: list[dict]) -> dict:
    """판매처 매칭 AI: 목록의 모든 곳에 점수를 매겨 높은 순으로 돌려줍니다.

    AI는 글을 읽어야 하는 두 가지(needs, see)와 이유만 씁니다. 가격대·나이대 비교와 합치기는 코드가 합니다.
    AI가 빠뜨린 곳은 점수를 매기지 않고(judged=False, needs·see·score는 None, fit은 "AI 판단 없음") 목록 끝에 남깁니다 (가짜 50점을 붙이지 않음).
    걸린 이유 문장은 지우되 그 판매처는 남깁니다."""
    candidates = [{k: rules.mask(v)[:400] if isinstance(v, str) and k != "id" else v for k, v in c.items()} for c in candidates]  # 판매처가 적은 글은 모든 칸을 가리고 자름
    out = llm.ask("shops", {"facts": facts, "wants": wants, "shops": candidates}, {
        "picks": [{"id": "shops의 id", "needs": "0~100 숫자", "see": "0~100 숫자",
                   "reason": "이유 한 줄 (60자 안쪽)", "unknown": "아직 모르는 것 한 줄. 없으면 빈칸"}],
    })
    by_id, said = {str(c.get("id")): c for c in candidates}, {}
    known = {**facts, "wants": str(wants), "shops": str(candidates)}
    for p in out["picks"]:
        if p.get("id") in by_id and p["id"] not in said:
            said[p["id"]] = p
    picks = []
    for i, c in by_id.items():
        price, age = _same(wants.get("가격대"), c.get("가격대")), _same(wants.get("나이대"), c.get("나이대"))
        p = said.get(i, {})
        text = {k: str(p.get(k) or "")[:120] for k in ("reason", "unknown")}
        if rules.bad_line(f"{text['reason']} {text['unknown']}", known):
            text = {"reason": "", "unknown": ""}
        if p.get("needs") is None and p.get("see") is None:  # AI가 이 곳의 점수를 안 줌(빠뜨림): 모름(50)으로 점수를 만들면 웹이 가짜 선을 그립니다
            picks.append({"id": i, "judged": False, "needs": None, "see": None, "score": None, "shop_score": None, "brand_score": None,
                          "price_hit": price, "age_hit": age, "fit": "AI 판단 없음", **text})
            continue
        picks.append({"id": i, "judged": True, **match_scores(p.get("needs"), p.get("see"), price, age), **text})
    picks.sort(key=lambda x: (not x["judged"], -(x["score"] or 0)))  # 판단한 곳이 점수 순으로 앞, 못 한 곳은 뒤
    written = [p for p in picks if p["reason"]]
    bad, checked = review("shops", {"제품": facts, "원하는 판매처": wants, "판매처": [by_id[p["id"]] for p in written]},
                          [{"shop": p["id"], "text": p["reason"], "unknown": p["unknown"]} for p in written],
                          how="이유가 그 판매처(shop)의 값과 제품 값으로 뒷받침되는지 봅니다.")
    dropped = [{"text": written[n]["reason"], "why": why} for n, why in bad.items()]
    for n in bad:
        written[n]["reason"] = written[n]["unknown"] = ""
    return {"picks": picks, "dropped": dropped, "checked": checked}


def live(facts: dict[str, str], changed: list[str]) -> dict:
    """입력 검사 AI: 브랜드·제품 정보를 적는 동안 맞는지 보고, 더 적을 것과 쓸 만한 문구를 알려 줍니다.

    빨리 답해야 해서 작은 모델만 씁니다. 숫자 범위 같은 정해진 검사는 화면이 먼저 하고, 여기서는 값끼리 맞는지를 봅니다."""
    if not facts:
        return {"problems": [], "tips": [], "lines": []}
    out = llm.ask("live", {"facts": facts, "changed": changed}, {
        "problems": [{"name": "문제가 있는 facts의 이름", "why": "무엇이 이상한지 한 줄 (40자 안쪽)"}],
        "tips": [{"name": "더 적으면 좋은 칸 이름", "why": "적으면 무엇이 좋아지는지 한 줄 (40자 안쪽)"}],
        "lines": [{"ko": "홍보물에 쓸 만한 한국어 문장 하나", "evidence": ["facts의 이름"]}],
    })
    problems = [{"name": p["name"], "why": str(p.get("why") or "")[:80]} for p in out["problems"]
                if p.get("name") in facts and p.get("why")][:3]
    tips = [{"name": str(t.get("name") or "")[:20], "why": str(t.get("why") or "")[:80]} for t in out["tips"]
            if t.get("name") and t.get("why") and t["name"] not in facts and not rules.bad_line(str(t["why"]), facts)][:3]
    lines = []
    for x in out["lines"]:
        ev, ko = _evidence(x, facts), str(x.get("ko") or "").strip()[:120]
        if ev and ko and not rules.bad_line(ko, facts):
            lines.append({"ko": ko, "evidence": ev})
    return {"problems": problems, "tips": tips, "lines": lines[:3]}


# 안경원 도매몰 추천의 근거로 쓸 수 있는 안경 값과 화면에 보일 이름
EVIDENCE = {"material": ("소재", ""), "weight": ("무게", "g"), "colors": ("색", "가지"), "moq": ("최소 주문", "장"),
            "lead": ("납기", "영업일"), "sample": ("샘플", "")}
WHY = {"reason": "추천 이유. 매장 정보와 안경 값을 이어 2~3문장 (120자 안쪽)",
       "evidence": [{"id": "근거가 된 안경의 id", "key": tuple(EVIDENCE)}],
       "want": "이 이유가 답하는 매장의 기준. shop.style 가운데 하나. 없으면 빈칸"}


def brands(shop: dict, candidates: list[dict]) -> dict:
    """브랜드·안경 추천 AI (안경원 도매몰): 매장 정보를 보고 목록 안에서만 고릅니다. 한 번 물어 세 가지를 받습니다.

    picks: 맞는 브랜드 / items: 맞는 안경 / sets: 브랜드와 그 브랜드의 맞는 안경 묶음. 개수는 정하지 않고 맞는 만큼.
    이유마다 근거(어느 안경의 어떤 값)를 받고, 그 값이 정말 있는지 코드가 확인합니다. 근거가 없는 추천은 뺍니다.
    코드 검사를 지난 이유는 검수 AI(review.py)가 한 번 더 봅니다. 걸린 추천은 빼고, 검수가 안 되면 checked=False로 알립니다.
    연락처는 화면이 보내지 않고, 소개 글은 한 번 더 가립니다."""
    shop = {**shop, "intro": rules.mask(str(shop.get("intro") or ""))[:300]}
    out = llm.ask("brand_match", {"shop": shop, "brands": candidates}, {
        "picks": [{"id": "brands의 id", **WHY, "unknown": "아직 모르는 것 한 줄. 없으면 빈칸"}],
        "items": [{"id": "brands 안 items의 id", **WHY}],
        "sets": [{"id": "brands의 id", "items": ["그 브랜드 items의 id"], **WHY}]})
    goods = {str(i.get("id")): (i, str(c.get("id"))) for c in candidates for i in c.get("items") or [] if isinstance(i, dict)}
    brand_ids, wants = {str(c.get("id")) for c in candidates}, {str(w) for w in shop.get("style") or []}

    def why(x: dict, allowed: set[str]) -> dict | None:
        """근거를 확인하고, 이유에 든 숫자가 매장 정보나 근거 안경의 값에 있는지 봅니다. 못 쓰면 None."""
        ev, seen = [], set()
        for e in x.get("evidence") or []:
            gid, key = str(e.get("id")), e.get("key")
            item = goods.get(gid, (None,))[0]
            if gid in allowed and key in EVIDENCE and item and item.get(key) not in (None, "") and (gid, key) not in seen:
                seen.add((gid, key))
                name, unit = EVIDENCE[key]
                ev.append({"id": gid, "name": str(item.get("name") or gid), "key": key, "text": f"{name} {item[key]}{unit}"})
        known = {"shop": str(shop), **{g: str({k: v for k, v in goods[g][0].items() if k != "id"}) for g, _ in seen}}
        reason = str(x.get("reason") or "").strip()
        if not ev or not reason or rules.bad_line(f"{reason} {x.get('unknown', '')}", known):
            return None
        want = str(x.get("want") or "")
        return {"reason": reason[:200], "evidence": ev, "want": want if want in wants else ""}

    picks, items, sets = {}, {}, {}
    for p in out["picks"]:
        mine = {g for g, (_, b) in goods.items() if b == p.get("id")}
        if p.get("id") in brand_ids and p["id"] not in picks and (w := why(p, mine)):
            picks[p["id"]] = {"id": p["id"], **w, "unknown": str(p.get("unknown") or "")[:80]}
    for x in out["items"]:
        if x.get("id") in goods and x["id"] not in items and (w := why(x, {x["id"]})):
            items[x["id"]] = {"id": x["id"], **w}
    for s in out["sets"]:
        mine = list(dict.fromkeys(i for i in s.get("items") or [] if goods.get(i, (0, None))[1] == s.get("id")))  # 그 브랜드의 안경만
        if mine and s["id"] not in sets and (w := why(s, set(mine))):
            sets[s["id"]] = {"id": s["id"], "items": mine, **w}
    return _check_recs(shop, goods, {"picks": list(picks.values()), "items": list(items.values()), "sets": list(sets.values())})


# 안경원 도매몰 추천에서 검수 AI가 더 볼 점
BRAND_HOW = ("매장 기준(want)과 안경 값은 이렇게 잇습니다: 소재 → 소재, 착용감 → 무게(가벼울수록), 디자인 → 색 수(많을수록), "
             "한정 생산 → 최소 주문(적을수록). 근거 값이 그 매장 기준에 맞는다고 보기 어려우면 문제입니다 (예: 착용감 기준인데 가장 무거운 테). "
             "가격은 도매가가 없어 근거가 될 수 없습니다.")


def _check_recs(shop: dict, goods: dict, recs: dict[str, list[dict]]) -> dict:
    """검수 AI: 코드로 못 거르는 것(자료에 없는 성질, 근거와 다른 값, 기준에 안 맞는 근거)을 봅니다."""
    lines = [(k, x) for k in ("picks", "items", "sets") for x in recs[k]]
    used = {e["id"] for _, x in lines for e in x["evidence"]}
    facts = {"shop": {k: v for k, v in shop.items() if k != "intro"}, "goods": [{k: v for k, v in goods[g][0].items() if k != "id"} for g in sorted(used)]}
    bad, checked = review("brand_match", facts, [{"text": x["reason"], "evidence": [f"{e['name']} · {e['text']}" for e in x["evidence"]], "want": x["want"]}
                                                 for _, x in lines], how=BRAND_HOW)
    out = {k: [x for n, (kk, x) in enumerate(lines) if kk == k and n not in bad] for k in recs}
    return {**out, "dropped": [{"id": lines[n][1]["id"], "text": lines[n][1]["reason"], "why": why} for n, why in bad.items()], "checked": checked}


def copy(facts: dict[str, str], shop: dict, now: dict | None = None, note: str = "", brief: dict | None = None, frame: dict | None = None) -> dict:
    """문구 AI → 코드 검사 → 검수 AI (review.py). 걸린 문장은 빼고 이유를 알려 줍니다.

    brief(A5 홍보 기획안)·frame(A4 공통 틀)이 있으면 그 메시지·순서·글투를 따라 씁니다 (없으면 예전처럼)."""
    data = {"facts": facts, "shop": shop, "now": now, "request": note}
    if brief or frame:
        data |= rules.mask_all({"brief": brief or {}, "frame": frame or {}})
    out = llm.ask("copy", data, {
        "lead": LINE, "sub": LINE, "points": [LINE], "brand": [LINE], "ads": [LINE],
    }, smart=True)
    dropped = []

    def ok(x) -> dict | None:
        if not isinstance(x, dict) or not x.get("en") or not x.get("ko"):
            return None
        ev = [e for e in x.get("evidence", []) if e in facts]
        why = rules.bad_line(f"{x['en']} {x['ko']}", facts) or ("" if ev else "근거가 없음")
        if why:
            dropped.append({"text": x["ko"], "why": why})
            return None
        return {"en": x["en"][:240], "ko": x["ko"][:4000], "evidence": ev}

    result = {"lead": ok(out["lead"]), "sub": ok(out["sub"]),
              "points": [y for x in out["points"][:5] if (y := ok(x))], "brand": [y for x in out["brand"][:30] if (y := ok(x))],
              "ads": [y for x in out.get("ads", [])[:3] if (y := ok(x))]}
    lines = [x for x in (result["lead"], result["sub"], *result["points"], *result["brand"], *result["ads"]) if x]
    llm.tell("rules", dropped=dropped)
    bad, checked = review("copy", facts, [{"en": x["en"], "ko": x["ko"], "evidence": x["evidence"]} for x in lines], smart=True)
    dropped += [{"text": lines[i]["ko"], "why": why} for i, why in bad.items()]
    gone = {id(lines[i]) for i in bad}
    live = lambda x: x is not None and id(x) not in gone
    for k in ("lead", "sub"):
        result[k] = result[k] if live(result[k]) else None
    for k in ("points", "brand", "ads"):
        result[k] = [x for x in result[k] if live(x)]
    return {"copy": result, "dropped": dropped, "checked": checked}


def block_text(facts: dict[str, str], shop: dict, block: str, slots: dict[str, dict], note: str = "") -> dict:
    """편집기 구역 모드 2차: 구역 하나의 글 칸만 다시 씁니다. 다른 구역과 /ai/copy의 글은 건드리지 않습니다.

    slots: {칸 이름: {en, ko}}. 입력에 없는 칸은 버리고, copy와 같은 코드 검사와 검수 AI(review.py)를 거칩니다.
    걸린 칸은 돌려주지 않아(지금 글 그대로) 화면이 그 칸을 바꾸지 않습니다."""
    slots = {k: {"en": str(v.get("en", ""))[:240], "ko": str(v.get("ko", ""))[:240]} for k, v in slots.items() if isinstance(v, dict)}
    out = llm.ask("block_text", {"facts": facts, "shop": rules.mask_all(shop), "block": block, "slots": slots, "request": note},
                  {"lines": [{"slot": "입력의 칸 이름", **LINE}]}, smart=True)
    dropped, got = [], {}
    for x in out.get("lines", [])[:20]:
        if not isinstance(x, dict) or x.get("slot") not in slots or x["slot"] in got:
            continue
        if not x.get("en") or not x.get("ko"):
            continue
        ev = [e for e in x.get("evidence", []) if e in facts]
        why = rules.bad_line(f"{x['en']} {x['ko']}", facts) or ("" if ev else "근거가 없음")
        if why:
            dropped.append({"slot": x["slot"], "text": x["ko"], "why": why})
            continue
        got[x["slot"]] = {"slot": x["slot"], "en": x["en"][:240], "ko": x["ko"][:240], "evidence": ev}
    llm.tell("rules", dropped=dropped)
    lines = list(got.values())
    bad, checked = review("copy", facts, [{"en": x["en"], "ko": x["ko"], "evidence": x["evidence"]} for x in lines], smart=True)
    dropped += [{"slot": lines[i]["slot"], "text": lines[i]["ko"], "why": why} for i, why in bad.items()]
    return {"block": block, "lines": [x for i, x in enumerate(lines) if i not in bad], "dropped": dropped, "checked": checked}


def message(facts: dict[str, str], shop: dict) -> dict:
    """영업 문구 AI: 판매처에 보낼 글. 보내기는 대표님이 직접 합니다."""
    out = llm.ask("message", rules.mask_all({"facts": facts, "shop": shop}), {"subject": "제목 한 줄", "lines": ["본문 문장 하나"]}, smart=True)  # 연락처는 AI에 보내지 않음 (서명은 화면이 붙임)
    known = {**facts, "shop": str(shop)}
    clean = lambda x: rules.mask(x) == x and "@" not in x  # 연락처를 지어내거나 베끼면 그 문장은 뺌
    lines = [x for x in out["lines"][:10] if x and clean(x) and not rules.bad_line(x, known)]
    subject = out["subject"] if clean(out["subject"]) and not rules.bad_line(out["subject"], known) else facts.get("이름", "")
    bad, checked = review("message", known, [{"text": subject}] + [{"text": x} for x in lines], smart=True)
    dropped = [{"text": ([subject] + lines)[n], "why": why} for n, why in bad.items()]
    subject = facts.get("이름", "") if 0 in bad else subject
    lines = [x for n, x in enumerate(lines, 1) if n not in bad]
    if not lines:
        raise llm.AIError("쓸 수 있는 글이 나오지 않았습니다. 다시 해 주세요.")
    return {"subject": subject, "body": "\n".join(lines), "dropped": dropped, "checked": checked}


LOOK = {
    **{k: f"{k} #rrggbb" for k in ("bg", "tint", "ink", "accent", "dark")},
    "font": ("sans", "serif", "dodum", "batang"), "air": ("tight", "normal", "wide"),
    "hero": ("full", "title", "split"), "feat": ("rows", "cards"), "wear": ("stack", "grid"),
}


# 디자인 틀: 팀이 만든 상세페이지 시안 3종(apps/web/templates/mockups)과 카탈로그 틀 5종(apps/web/templates/catalog)을
# 디자인 AI의 규칙대로 다시 쓴 예시 (designs/). 서버는 apps/server만 배포되어 apps/web의 파일을 읽을 수 없습니다.
DESIGNS = Path(__file__).parent / "designs"
TEMPLATES = {"a": "a_gallery", "b": "b_blueprint", "c": "c_atelier", "d": "d_swiss_mono",
             "e": "e_cobalt_pop", "f": "f_night_spec", "g": "g_wear_story", "h": "h_terra_index"}
# 대표님 요청(note)에 이 말이 있으면 그 틀을 고릅니다. 앞의 틀부터 봅니다.
TEMPLATE_WORDS = {
    "a": ("잡지", "갤러리", "흑백"), "b": ("설계도", "사양서", "네이비", "타일"), "c": ("공방", "숲", "자연스럽", "초록"),
    "d": ("스위스", "모노", "미니멀", "칸으로"), "e": ("팝", "코발트", "발랄", "핑크", "경쾌"),
    "f": ("고급", "어둡", "나이트", "블랙", "금색"), "g": ("착용 사진", "착샷", "베이지", "올리브"),
    "h": ("테라코타", "인덱스", "한눈에", "주황"),
}
TPL_MARK = re.compile(r"\btpl-([a-h])\b")


def template(key: str) -> dict:
    """틀 파일을 불러와 디자인 AI에게 보일 모양(css, html)으로 나눕니다."""
    text = re.sub(r"<!--.*?-->", "", (DESIGNS / f"{TEMPLATES[key]}.html").read_text(encoding="utf-8"), flags=re.S)
    css, html = re.fullmatch(r"\s*<style>(.*?)</style>(.*)", text, flags=re.S).groups()
    return {"tpl": key, "name": TEMPLATES[key], "css": css.strip(), "html": html.strip()}


def named_template(note: str) -> str | None:
    """note가 틀을 직접 말했는지. "틀 F", "F안", "나이트 스펙처럼" 같은 말."""
    if m := re.search(r"(?:틀|시안)\s*([a-hA-H])(?![a-zA-Z])|(?<![a-zA-Z])([a-hA-H])\s*(?:틀|안)(?!경)", note):
        return (m.group(1) or m.group(2)).lower()
    return next((k for k, words in TEMPLATE_WORDS.items() if any(w in note for w in words)), None)


def pick_template(facts: dict[str, str], shop: dict, note: str, now: dict | None, parts: list | None) -> str:
    """고를 틀. note가 말한 틀 → (note가 일부만 고치면) 지금 틀 → AI가 사진과 판매처를 보고 고른 틀(지금과 다른 것)."""
    if key := named_template(note):
        return key
    old = (m.group(1) if (m := TPL_MARK.search(str((now or {}).get("html", "")))) else None)
    if old and note.strip():
        return old
    try:
        key = llm.ask("design_pick", {"facts": facts, "shop": shop, "note": note, "avoid": old},
                      {"tpl": tuple(TEMPLATES), "why": "고른 이유 한 줄"}, parts=parts)["tpl"]
    except llm.AIError:
        key = None
    if key not in TEMPLATES or key == old:
        keys = list(TEMPLATES)
        key = keys[(keys.index(old) + 1) % len(keys)] if old else "a"
    return key


def mark_template(html: str, key: str) -> str:
    """첫 section의 class에 tpl-<틀>을 붙여, 다음에 고칠 때 어느 틀이었는지 압니다."""
    html = re.sub(r"\btpl-[a-h]\b\s?", "", html)
    if not (m := re.search(r"<section\b[^>]*>", html)):
        return html
    tag = m.group(0)
    new = re.sub(r'class="', f'class="tpl-{key} ', tag, count=1) if 'class="' in tag else f'<section class="tpl-{key}"{tag[8:]}'
    return html[:m.start()] + new + html[m.end():]


def mark_blocks(html: str, order: list[str] | None = None) -> str:
    """가장 바깥 section마다 data-block을 붙입니다. AI가 이미 바르게 적은 이름은 두고, 없거나 겹치거나 모양이 틀린 곳만
    기획안(brief.sections)의 순서대로 채웁니다. 모자라면 extra, extra2 ... 편집기가 구역 단위로 다루는 표식입니다."""
    spots = rules.top_sections(html)
    keys, used = [], set()
    for m in spots:
        a = rules.BLOCK_ATTR.search(m.group(0))
        k = (a.group(1) or a.group(2) or "") if a else ""
        keys.append(k if rules.BLOCK_KEY.fullmatch(k) and k not in used else "")
        used.add(keys[-1]) if keys[-1] else None
    spare = [x for x in (order or []) if rules.BLOCK_KEY.fullmatch(x) and x not in used]
    extra = 0
    for i, k in enumerate(keys):
        if k:
            continue
        if spare:
            keys[i] = spare.pop(0)
        else:
            extra += 1
            keys[i] = "extra" if extra == 1 else f"extra{extra}"
    out, last = [], 0
    for m, k in zip(spots, keys):
        tag = rules.BLOCK_ATTR.sub("", m.group(0))
        out += [html[last:m.start()], tag[:-1].rstrip() + f' data-block="{k}">']
        last = m.end()
    return "".join(out) + html[last:]


def design(facts: dict[str, str], shop: dict, note: str = "", now: dict | None = None,
           slots: dict[str, str] | None = None, photos: dict[str, str] | None = None, photo: bytes | None = None,
           brief: dict | None = None, frame: dict | None = None, analysis: dict | None = None, fresh: dict | None = None) -> dict:
    """디자인 AI: 상세페이지의 HTML과 CSS, 그리고 카탈로그와 링크에 쓸 색과 글꼴.

    fresh({direction, refs})가 있으면 틀을 고르지 않고 참고자료로 처음부터 새로 설계합니다 (promo_maker).

    틀을 하나 골라 그 틀 파일(ref)을 함께 보내고, AI는 그 틀을 이 제품에 맞게 고쳐 씁니다.
    HTML을 쓸 수 없으면 css와 html을 비워 돌려주고, 화면은 색과 글꼴만 바꿉니다."""
    parts = [llm.image_part(docs.small_jpeg(photo, 768), "image/jpeg")] if photo else None
    key = "" if fresh else pick_template(facts, shop, note, now, parts)
    llm.tell("template", tpl=key)
    shape = {"plan": "디자인 계획. 세 문장 안쪽", "css": "CSS", "html": "section으로 이루어진 HTML", **LOOK,
             "why": "이유 한 문장", "missed": "못 들어준 요청과 이유. 없으면 빈칸"}
    data = {"facts": facts, "shop": shop, "note": note, "slots": slots or {}, "photos": photos or {}, "now": now or None}
    data |= {"direction": rules.mask(str(fresh.get("direction") or "")), "refs": fresh.get("refs") or []} if fresh else {"ref": template(key)}
    if brief or frame or analysis:  # 기획안(A5)·공통 틀(A4)·사진 분석(A3)이 있으면 그 구역 순서와 분위기를 따름. 없으면 예전과 같음
        data |= rules.mask_all({"brief": brief or {}, "frame": frame or {}, "analysis": analysis or {}})
    out = llm.ask("design_fresh" if fresh else "design", data, shape, parts=parts, good=lambda x: not rules.bad_page(str(x["css"]), str(x["html"])))
    for k, v in LOOK.items():
        if out[k] not in v if isinstance(v, tuple) else not re.fullmatch(r"#[0-9a-fA-F]{6}", str(out[k])):
            raise llm.AIError("디자인을 만들지 못했습니다. 다시 해 주세요.")
    css, html, missed = str(out["css"]), str(out["html"]), str(out["missed"]).strip()[:200]
    if rules.bad_page(css, html):
        css, html, out["why"], missed = "", "", "", "새 배치는 만들지 못해 색과 글꼴만 바꿨습니다. 다시 해 주세요."
    # 검수: 페이지에 보이는 글. HTML은 고치지 않고, 걸린 글을 알려 대표님이 고치게 합니다.
    texts = page_texts(html)
    bad, checked = review("design", {**facts, "shop": str(shop), "slots": str(slots or {})}, [{"text": x} for x in texts])
    result = {"look": {k: out[k] for k in LOOK}, "css": css, "html": mark_template(html, key) if html and key else html,
              "why": str(out["why"])[:120], "missed": missed, "tpl": key,
              "dropped": [{"text": texts[n], "why": why} for n, why in bad.items()], "checked": checked}
    if brief and result["html"]:  # 구역 표기: 기획안이 있을 때만 (편집기 구역 모드, v7 6-3 (a))
        result["html"] = mark_blocks(result["html"], list(brief.get("sections") or []))
        result["blocks"] = [rules.BLOCK_ATTR.search(m.group(0)).group(1) for m in rules.top_sections(result["html"])]
    return result


def page_texts(html: str) -> list[str]:
    """HTML에서 화면에 보이는 글. 겹친 것과 숫자·기호만 있는 것은 뺍니다."""
    html = re.sub(r"<(style|script)\b.*?</\1>", " ", html, flags=re.S | re.I)
    parts = (re.sub(r"\s+", " ", x).strip() for x in re.split(r"<[^>]+>", html))
    return list(dict.fromkeys(x for x in parts if re.search(r"[가-힣a-zA-Z]{2}", x)))[:60]


TOOLS = ("write_copy", "set_design", "toggle", "set_fact", "ask_owner", "finish")
MAX_STEPS = 5
FACT_NAMES = {"size": "크기", "weight": "무게", "moq": "최소 주문", "lead": "납기"}  # 화면(ai.js)의 facts 이름


def chat(text: str, facts: dict[str, str], shop: dict, page: dict, now: dict | None) -> dict:
    """기획 AI: 대표님 요청을 보고 도구를 하나씩 골라 씁니다. 승인과 보내기는 도구에 없습니다."""
    log, actions, dropped, reply, checked = [], [], [], "", True
    for _ in range(MAX_STEPS):
        step = llm.ask("planner", {"request": text, "facts": facts, "page": page, "copy": now, "done": log}, {
            "tool": TOOLS, "why": "이유 한 줄", "value": "도구에 넣을 값", "key": "set_fact에서 바꿀 칸. 아니면 빈칸",
        }, smart=True)
        tool, value, key = step["tool"], step["value"], step["key"]
        if tool in ("finish", "ask_owner"):
            reply = value
            break
        if any(x["tool"] == tool and x["value"] == value for x in log):  # 같은 일을 되풀이하면 멈춤
            break
        note = "됨"
        said = set(rules.NUMBER.findall(text + " " + facts.get(FACT_NAMES.get(key, ""), "").replace("-", " ")))
        fact = rules.clean_value(key, value) if key in FACT_NAMES else None
        if tool == "write_copy":
            r = copy(facts, shop, now, value)
            now = {k: r["copy"][k] or (now or {}).get(k) for k in r["copy"]}
            checked, dropped = checked and r["checked"], dropped + r["dropped"]
            actions.append({"do": "copy", "copy": now})
        elif tool == "set_design":
            actions.append({"do": "design", "note": (value or text)[:200]})  # 오래 걸려 화면이 이어서 /ai/design을 부릅니다
            note = "화면이 이어서 만드는 중. 다시 부르지 않음"
        elif tool == "toggle" and value in ("big", "minimal", "short"):
            actions.append({"do": "toggle", "value": value, "on": not page.get(value)})
        elif tool == "set_fact" and fact and set(rules.NUMBER.findall(fact)) <= said:  # 대표님이 말한 숫자만
            actions.append({"do": "fact", "key": key, "value": fact})
            facts = {**facts, FACT_NAMES[key]: fact}
        else:
            note = "할 수 없는 일"
        log.append({"tool": tool, "value": value, "why": step["why"], "result": note})
    if reply:  # 대표님께 하는 말도 검수합니다. 걸리면 그 말은 빼고 화면이 기본 말을 씁니다
        bad, ok = review("planner", {**facts, "요청": text}, [{"text": reply}], smart=True)
        checked = checked and ok
        if bad:
            dropped, reply = dropped + [{"text": reply, "why": bad[0]}], ""
    return {"actions": actions, "log": log, "reply": reply, "dropped": dropped, "checked": checked}


def brand_ideas(brand: dict[str, str], products: list[dict[str, str]]) -> dict:
    """브랜드 추천 AI: 적어 둔 브랜드 정보와 제품 정보로 한 문장·소개 글·강점·고객층을 추천합니다. 대표가 보고 고릅니다."""
    out = llm.ask("brand_ideas", {"brand": brand, "products": products}, {
        "points": [{"text": "내세울 점 (18자 안쪽)", "why": "근거 (30자 안쪽)"}], "mottos": ["브랜드 한 문장 후보"], "story": "소개 글. 근거가 없으면 빈칸",
        "strengths": "design fit material price few 가운데 근거가 있는 것만 쉼표로", "own": ["직접 쓴 강점 (15자 안쪽)"],
        "target": "young middle senior kids 가운데 쉼표로",
    })
    known = {**brand, **{f"{i}.{k}": v for i, p in enumerate(products) for k, v in p.items()}}

    def ok(text: str, n: int) -> str:
        text = str(text or "").strip()[:n]
        return "" if not text or rules.bad_line(text, known) else text

    mottos = [m for m in (ok(x, 60) for x in out["mottos"][:3]) if m]
    story = ok(out["story"], 200)
    own = shared_only([x for x in (ok(x, 20) for x in out["own"][:3]) if x], products)
    points = [{"text": ok(x.get("text"), 24), "why": str(x.get("why") or "").strip()[:60]} for x in out.get("points", [])[:5]]
    keep = shared_only([x["text"] for x in points if x["text"]], products)
    points = [x for x in points if x["text"] in keep]
    rows = [{"text": x} for x in [*mottos, *own, *([story] if story else []), *(p["text"] for p in points)]]
    bad, checked = review("brand_ideas", known, rows)
    gone = {rows[n]["text"] for n in bad}
    return {"points": [p for p in points if p["text"] not in gone], "mottos": [m for m in mottos if m not in gone], "story": "" if story in gone else story,
            "own": [x for x in own if x not in gone], "strengths": rules.clean_value("strengths", out["strengths"]) or [],
            "target": rules.clean_value("target", out["target"]) or [], "checked": checked}


CATALOG_TPLS = ("a", "b", "c", "d", "e")  # 카탈로그 모양 5가지(apps/web/js/catalog_tpl.js CAT_STYLES). prompts/catalog.md의 설명과 같은 순서. 예시일 뿐이고 실제 구성은 CATALOG_LAYOUT으로 따로 고릅니다
# 카탈로그 구성: 브랜드·보낼 그룹·제품을 보고 칸마다 따로 고릅니다. 값은 apps/web/js/catalog_fit.js CF_SET과 같아야 합니다
CATALOG_LAYOUT = {"cover": ("split", "band", "dark", "photo"), "title": ("sans", "serif"), "goods": ("1", "2", "4"), "shots": ("full", "mosaic", "strip")}
CATALOG_ORDER = ("brand", "wear", "goods", "terms")


def catalog_layout(out: dict) -> dict:
    """AI가 고른 구성에서 아는 값만 남깁니다. 순서는 네 구역이 한 번씩 다 있을 때만 씁니다 (빠진 칸은 화면이 정함)."""
    got = {k: str(out.get(k)) for k, allowed in CATALOG_LAYOUT.items() if str(out.get(k)) in allowed}
    order = [str(x) for x in out.get("order") or []]
    return {**got, "order": order} if sorted(order) == sorted(CATALOG_ORDER) else got


def shared_only(features: list[str], products: list[dict[str, str]]) -> list[str]:
    """일부 제품에만 있는 소재를 공통 강점이라고 쓴 문장은 뺍니다."""
    materials = [p.get("소재", "") for p in products]
    words = {w for m in materials for w in re.findall(r"[가-힣a-zA-Z]{2,}", m)} - {"전체", "부분", "소재", "혼합"}
    partial = [w for w in words if not all(w in m for m in materials)]
    return [f for f in features if not any(w in f for w in partial)]


def catalog(brand: dict[str, str], products: list[dict[str, str]], note: str = "", avoid: str = "", photo: bytes | None = None, part: str = "", brief: dict | None = None, group: dict | None = None) -> dict:
    """카탈로그 AI: 대표가 확인한 브랜드·제품 정보와 보낼 안경원 그룹(group: label, trait, lead_product)으로 디자인(색과 구성)을 정하고 짧은 글(컬렉션 이름, 소개, 공통 강점, 제품별 한 줄)을 씁니다.

    기획: docs/plan/20261215_catalog_bulk_upload_v1.md"""
    parts = [llm.image_part(docs.small_jpeg(photo, 768), "image/jpeg")] if photo else None
    design_shape = {"tpl": CATALOG_TPLS, "main": "#rrggbb", "accent": "#rrggbb", "paper": "#rrggbb", **CATALOG_LAYOUT, "order": [CATALOG_ORDER], "why": "이 디자인을 고른 이유 한 문장"}
    text_shape = {
        "collection": "컬렉션 이름 (영어 2~3단어)", "intro": "표지 한 줄", "brand_line": "브랜드 소개 한 문장. 근거가 없으면 빈칸",
        "features": ["공통 강점 (15자 안쪽)"], "wear": "착용 장면 한 줄", "lines": [{"name": "products의 name", "line": "한 줄 설명"}],
    }
    # part: design, text, ""(둘 다). 화면이 단계별로 나란히 부릅니다
    shape = design_shape if part == "design" else text_shape if part == "text" else {**design_shape, **text_shape}
    out = llm.ask("catalog", {"brand": brand, "products": products, "note": note, "avoid": avoid, **({"brief": rules.mask_all(brief)} if brief else {}), **({"group": rules.mask_all(group)} if group else {})}, shape, parts=parts)
    out = {"tpl": "", "main": "", "accent": "", "paper": "", "why": "", "collection": "", "intro": "", "brand_line": "", "features": [], "wear": "", "lines": [], **out}
    tpl = out["tpl"] if out["tpl"] in CATALOG_TPLS else "a"
    if tpl == avoid and not note.strip():  # 다시 만들기는 다른 틀로
        tpl = CATALOG_TPLS[(CATALOG_TPLS.index(tpl) + 1) % len(CATALOG_TPLS)]
    colors = {k: str(out[k]).lower() for k in ("main", "accent", "paper") if re.fullmatch(r"#[0-9a-fA-F]{6}", str(out[k]))}
    known = {**brand, **{f"{i}.{k}": v for i, p in enumerate(products) for k, v in p.items()}}
    names = {p.get("name", "") for p in products}
    inner = str((group or {}).get("label") or "").strip()  # 그룹 이름은 우리끼리 쓰는 말이라 안경원이 보는 글에 나오면 뺍니다

    def ok(text: str, n: int) -> str:
        text = str(text or "").strip()[:n]
        return "" if not text or rules.bad_line(text, known) or (inner and inner in text) else text

    got = {"collection": ok(out["collection"], 40), "intro": ok(out["intro"], 60), "brand_line": ok(out["brand_line"], 100),
           "features": [f for f in (ok(x, 30) for x in out["features"][:3]) if f], "wear": ok(out["wear"], 60),
           "lines": {x["name"]: ok(x.get("line"), 50) for x in out["lines"] if x.get("name") in names and ok(x.get("line"), 50)}}
    got["features"] = shared_only(got["features"], products)
    rows = [{"text": got[k]} for k in ("collection", "intro", "brand_line", "wear") if got[k]] + [{"text": f} for f in got["features"]] + [{"text": f"{k}: {v}"} for k, v in got["lines"].items()]
    bad, checked = review("catalog", known, rows) if rows else ({}, True)
    gone = {rows[n]["text"] for n in bad}
    for k in ("collection", "intro", "brand_line", "wear"):
        if got[k] in gone:
            got[k] = ""
    got["features"] = [f for f in got["features"] if f not in gone]
    got["lines"] = {k: v for k, v in got["lines"].items() if f"{k}: {v}" not in gone}
    return {**got, "design": {"tpl": tpl, "colors": colors, "layout": catalog_layout(out), "why": str(out["why"]).strip()[:120]},
            "dropped": [{"text": rows[n]["text"], "why": why} for n, why in bad.items()], "checked": checked}


# ---- 카탈로그 처음부터 새로 설계 (promo_maker). 쪽 HTML은 AI가 짜고, 글·사진은 칸 이름만 달아 화면이 채웁니다 ----
CF_FIXED = {"title", "motto", "story", "year", "strengths", "email", "end", "collection", "intro", "brand_line", "wear", "feature1", "feature2", "feature3"}
CF_PRODUCT = ("name", "line", "shape", "material", "size", "weight", "colors", "moq", "lead", "sample", "price")
CF_VOID = {"img", "br", "hr", "input", "meta", "link", "source", "wbr"}


class _Literal(HTMLParser):
    """data-slot 칸 밖에 직접 쓴 글을 모읍니다."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.found = [], []

    def handle_starttag(self, tag, attrs):
        if tag not in CF_VOID:
            self.stack.append(any(k == "data-slot" for k, _ in attrs) or bool(self.stack and self.stack[-1]))

    def handle_endtag(self, tag):
        if tag not in CF_VOID and self.stack:
            self.stack.pop()

    def handle_data(self, data):
        t = data.strip()
        if t and not (self.stack and self.stack[-1]):
            self.found.append(t)


def cf_literal_text(html: str) -> list[str]:
    p = _Literal()
    p.feed(html)
    return p.found


def cf_clean_page(html: str, count: int) -> str:
    """아는 칸·사진 이름만 남깁니다. 모르는 칸 이름은 빼고, 모르는 사진 이름의 img는 지웁니다."""
    slots = CF_FIXED | {f"p{i}.{k}" for i in range(1, count + 1) for k in CF_PRODUCT}
    photos = {"cover"} | {f"p{i}" for i in range(1, count + 1)} | {f"wear{i}" for i in range(1, 9)}
    html = re.sub(r'\sdata-slot="([^"]*)"', lambda m: m.group(0) if m.group(1) in slots else "", html)
    html = re.sub(r"<img\b[^>]*>", lambda m: re.sub(r'\s(?:src|srcset)="[^"]*"', "", m.group(0)) if re.search(r'data-photo="([^"]*)"', m.group(0)) and re.search(r'data-photo="([^"]*)"', m.group(0)).group(1) in photos else "", html)
    return html


def cf_scope_css(css: str) -> str:
    """모든 선택자를 .cf 안으로 가둡니다 (웹 화면의 다른 스타일을 건드리지 않게)."""
    out = []
    for block in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
        sels = []
        for sel in (x.strip() for x in block[0].split(",")):
            if not sel:
                continue
            if sel.startswith(".cf"):
                sels.append(sel)
            elif sel in ("*", "html", "body", ":root"):
                sels += [".cf", ".cf *"] if sel == "*" else [".cf"]
            else:
                sels.append(f".cf {sel}")
        if sels:
            out.append(f"{','.join(sels)}{{{block[1].strip()}}}")
    return "\n".join(out)


def cf_bad(css: str, pages: list[dict]) -> str:
    if not 200 <= len(css) <= 24_000 or css.count("{") != css.count("}") or rules.BAD_CSS.search(css) or "@" in css:
        return "CSS를 쓸 수 없음"
    if not 3 <= len(pages) <= 12:
        return "쪽 수가 맞지 않음"
    for p in pages:
        h = str(p.get("html") or "")
        if not 40 <= len(h) <= 9000 or rules.BAD_HTML.search(h) or re.search(r"https?:|<\s*section\b", h, re.I):
            return "쪽 HTML을 쓸 수 없음"
        if any(len(t) > 8 for t in cf_literal_text(h)):
            return "칸 밖에 직접 쓴 글이 있음"
    return ""


def catalog_fresh(brand: dict[str, str], products: list[dict[str, str]], note: str = "", photo: bytes | None = None, brief: dict | None = None,
                  refs: list | None = None) -> dict:
    """카탈로그 디자인 AI (v2): 틀 없이 쪽 HTML과 CSS를 처음부터 설계합니다. 글은 data-slot 칸, 사진은 data-photo 이름만 쓰고 화면이 채웁니다.

    쓸 수 없는 답이면 llm.AIError를 냅니다 (부르는 쪽이 예전 틀 방식으로 대신함)."""
    parts = [llm.image_part(docs.small_jpeg(photo, 768), "image/jpeg")] if photo else None
    count = len(products)
    shape = {"css": "CSS", "pages": [{"name": "쪽 이름", "html": "쪽 하나의 안쪽 HTML"}], "main": "#rrggbb", "accent": "#rrggbb", "paper": "#rrggbb", "why": "이유 한 문장"}
    data = rules.mask_all({"brand": brand, "products": [{"번호": i + 1, **p} for i, p in enumerate(products)], "count": count, "note": note,
                           "brief": brief or {}, "direction": (brief or {}).get("direction", ""), "refs": refs or []})
    out = llm.ask("catalog_fresh", data, shape, parts=parts, good=lambda x: not cf_bad(str(x["css"]), x["pages"]))
    css, pages = str(out["css"]), [p for p in out["pages"] if isinstance(p, dict)]
    if why := cf_bad(css, pages):
        raise llm.AIError(f"카탈로그 디자인을 만들지 못했습니다 ({why}).")
    colors = {k: str(out[k]).lower() for k in ("main", "accent", "paper") if re.fullmatch(r"#[0-9a-fA-F]{6}", str(out[k]))}
    return {"design": {"tpl": "", "fresh": True, "css": cf_scope_css(css), "pages": [{"name": str(p.get("name") or "")[:20], "html": cf_clean_page(str(p["html"]), count)} for p in pages],
                       "colors": colors, "layout": {}, "why": str(out["why"]).strip()[:120]}}
