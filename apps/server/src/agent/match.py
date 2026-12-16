"""C1 match: 제품 1개 × 안경원 ≤10곳을 한 번에 판단해 카드별 맞음(fit_by_want)과 가장 맞는 카드(best_want_id)로 저장합니다.
설계: docs/agent/20261215_agent_master_v7.md 1절 C1, 3-3, 3-5, 5-4, 9절, 10절 7단계.

나누는 일
- AI(prompts/match.md): 카드마다 fit(0~100)과 한 줄 이유, 피하고 싶은 것에 해당하는 말(avoid_hit), 문의 이력의 관심(interest), 이유·원문 인용.
- 코드(이 파일): 전체 조건을 각 카드에 물려주기, 카드 priority 가중치(1: ×1.0, 2: ×0.85, 3: ×0.7 [가설]), 전체의 avoid와 카드 조건(무게·최소 주문·납기·종류)을
  어기면 점수 낮추기, interest 범위·상한, final = min(100, fit_base + interest), 이유 속 숫자·장담 검사, 같은 입력(input_hash)이면 저장본 다시 쓰기.
- AI가 빠뜨린 안경원·카드에는 점수를 만들지 않습니다 (가짜 50점 없음: T1-06과 같은 규칙).
- AI가 안 되면 같은 보기 목록으로 칸을 맞춰 보는 규칙 점수(source=fallback)를 돌려주고, 저장하지 않습니다.

점수는 match_results.final 하나입니다. 브랜드 웹과 안경원 웹이 이 값을 같이 읽습니다 (안경원은 순서와 reason_shop만).
"""

import hashlib
import json

from pydantic import BaseModel, Field

from src import supabase
from src.agent import llm, registry, rules
from src.agent import shop_vocab as v
from src.agent.registry import Ctx, register
from src.agent.review import review

WEIGHT = {1: 1.0, 2: 0.85, 3: 0.7}  # 카드 priority 가중치 [가설]
LIMIT_CAP = 40  # 카드 조건(무게·최소 주문·납기·종류)을 어기면 그 카드의 fit 상한
AVOID_CAP = 20  # 전체의 avoid에 걸리면 모든 카드의 fit 상한
NO_FIT = 30  # 가장 맞는 카드도 이보다 낮으면 "어느 카드에도 안 맞음" (best_want_id 비움) [가설]
INTEREST_MAX, INTEREST_OTHER = 15, 7  # 같은 제품 문의가 아니면 7까지만
MAX_SHOPS = 10
HASH_NOTE = "rubric-v1"  # 점수 규칙을 바꾸면 올려서 저장본을 무효로 만듭니다

# 안경원이 적은 "피하고 싶은 것"(자유 글)이 제품에 해당하는지 코드가 볼 수 있는 말. 값 이름은 shop_vocab과 같다.
TERMS = {
    "optical": ("안경테",), "sun": ("선글라스",), "blue": ("블루라이트",), "sport": ("스포츠",),
    "round": ("라운드", "원형", "둥근"), "oval": ("오벌",), "square": ("스퀘어", "사각"), "rect": ("직사각",), "cat": ("캣아이",),
    "poly": ("다각",), "aviator": ("보잉", "아비에이터"), "browline": ("하금테",),
    "full": ("풀림", "풀테"), "half": ("반무테",), "rimless": ("무테",),
    "ti": ("티타늄",), "ac": ("아세테이트", "뿔테"), "metal": ("금속", "메탈"), "tr": ("tr90", "울템", "플라스틱"),
    "black": ("검정", "검은", "블랙"), "silver": ("은색", "실버"), "brown": ("브라운", "갈색"), "gold": ("금색", "금테", "골드"), "navy": ("네이비", "남색"),
}
MATERIAL_OF = {"titanium": "ti", "acetate": "ac", "metal": "metal", "soft": "tr"}  # products.material_group → 보기 값


class ProductIn(BaseModel):
    """제품 한 개. 브랜드 DB의 products 줄을 코드가 보기 값으로 바꾼 것 (from_db)."""

    id: str = Field(min_length=1, max_length=60)
    name: str = Field(default="", max_length=80)
    type: str = ""
    shape: str = ""
    rim: str = ""
    material: str = ""
    weight: int | None = Field(default=None, ge=0, le=1000)
    colors: list[str] = Field(default_factory=list, max_length=20)
    moq: int | None = Field(default=None, ge=0, le=1_000_000)
    lead: int | None = Field(default=None, ge=0, le=1000)
    sample: str = ""
    price_band: str = ""
    target_gender: str = ""
    selling_points: list[str] = Field(default_factory=list, max_length=10)


def from_db(raw: dict) -> ProductIn:
    """brand_match_inputs가 돌려준 제품 줄 → 보기 값. 보기에 없는 값은 모름(빈칸)으로 둡니다."""
    raw = raw if isinstance(raw, dict) else {}
    group = MATERIAL_OF.get(str(raw.get("material_group") or ""), "")
    num = lambda k: raw.get(k) if isinstance(raw.get(k), int) and not isinstance(raw.get(k), bool) else None  # noqa: E731
    return ProductIn(
        id=str(raw.get("id") or "")[:60], name=str(raw.get("name") or "")[:80], type=v.one(raw.get("type"), v.TYPES), shape=v.one(raw.get("shape"), v.SHAPES),
        rim=v.one(raw.get("rim"), v.RIMS), material=group, weight=num("weight"),
        colors=v.pick(raw.get("colors") or [], v.COLORS), moq=num("moq"), lead=num("lead"),
        sample=str(raw.get("sample") or "")[:20], price_band=v.one(raw.get("price_band"), v.PRICES),
        target_gender=str(raw.get("target_gender") or "")[:20], selling_points=v.lines(raw.get("selling_points"), 10, 40))


class ShopIn(BaseModel):
    id: str = Field(min_length=1, max_length=60)  # 안경원 번호. 이름·연락처는 받지 않음
    profile: dict = Field(default_factory=dict)
    all: dict | None = None  # {spec, story}: 찾는 안경 전체
    wants: list[dict] = Field(default_factory=list, max_length=6)  # 켜진 카드 [{id, label, spec, priority, note, visual}]
    talk: str = Field(default="", max_length=2000)
    history: dict = Field(default_factory=dict)  # {inquiries, same_product, proposals, notes[]}
    saved: dict | None = None  # 저장된 결과 (입력이 같으면 다시 안 부름). 해시에는 넣지 않음


class MatchIn(BaseModel):
    product: ProductIn
    shops: list[ShopIn] = Field(min_length=1, max_length=MAX_SHOPS)


# ---- 코드 몫: 카드 합치기, 제한, 점수 -------------------------------------------------

def _blank(x) -> bool:
    return x in (None, "", [], {})


def cards(shop: ShopIn) -> list[dict]:
    """전체 조건을 각 카드에 물려준 카드 목록 (카드 값이 이김, avoid는 전체에서만). 카드가 없으면 전체를 카드 1장(id=all)으로."""
    base = dict((shop.all or {}).get("spec") or {})
    base.pop("avoid", None)
    story = str((shop.all or {}).get("story") or "")
    out = []
    for w in shop.wants:
        if not isinstance(w, dict) or not str(w.get("id") or "").strip():
            continue
        spec = {**base, **{k: x for k, x in (w.get("spec") or {}).items() if not _blank(x) and k != "avoid"}}
        pr = w.get("priority")
        out.append({"id": str(w["id"])[:60], "label": str(w.get("label") or "")[:40], "spec": spec, "priority": pr if pr in WEIGHT else 2,
                    "note": str(w.get("note") or "")[:300], "visual": w.get("visual") or {}})
    if not out:
        out.append({"id": "all", "label": "전체", "spec": base, "priority": 1, "note": story[:300], "visual": {}})
    return out


def avoid_list(shop: ShopIn) -> list[str]:
    return [a for a in ((shop.all or {}).get("spec") or {}).get("avoid") or [] if isinstance(a, str) and a.strip()][:5]


def product_words(p: ProductIn) -> set[str]:
    vals = [p.type, p.shape, p.rim, p.material, *p.colors]
    return {w for x in vals for w in TERMS.get(x, ())}


def avoid_hits(p: ProductIn, avoid: list[str]) -> list[str]:
    """avoid 글에 이 제품의 값 이름(라운드, 금테 등)이 들어 있으면 해당. 풀이 못 하는 글은 AI가 avoid_hit으로 짚습니다."""
    words, hit = product_words(p), []
    for a in avoid:
        text = a.lower()
        if any(w in (text.replace("반무테", "") if w == "무테" else text) for w in words):  # "반무테 싫어요"가 무테 제품에 걸리지 않게
            hit.append(a)
    return hit


def limits(spec: dict, p: ProductIn) -> list[str]:
    """카드 조건을 어긴 항목 이름. 값이 비어 모르면 어긴 것이 아님."""
    out = []
    for lim, key in (("weight_max", "weight"), ("moq_max", "moq"), ("lead_max", "lead")):
        top, val = spec.get(lim), getattr(p, key)
        if isinstance(top, (int, float)) and not isinstance(top, bool) and top > 0 and val is not None and val > top:
            out.append(key)
    types = [t for t in spec.get("type") or [] if t in v.TYPES]
    if types and p.type in v.TYPES and p.type not in types:
        out.append("type")
    return out


def _fit(x) -> int | None:
    try:
        n = float(x)
    except (TypeError, ValueError):
        return None
    return None if n != n or isinstance(x, bool) else max(0, min(100, round(n)))


def interest_of(shop: ShopIn, p: ProductIn, said) -> int:
    """interest 0~15를 코드가 지킵니다: 이력이 없으면 0, 같은 제품 문의가 아니면 7까지."""
    h = shop.history if isinstance(shop.history, dict) else {}
    notes = [n for n in h.get("notes") or [] if isinstance(n, dict)]
    if not (_fit(h.get("inquiries")) or notes):
        return 0
    n = _fit(said)
    n = 0 if n is None else min(n, INTEREST_MAX)
    same = bool(h.get("same_product")) or any(isinstance(w, dict) and str(w.get("product_id")) == p.id for nt in notes for w in nt.get("wants") or [])
    return n if same else min(n, INTEREST_OTHER)


def score(shop: ShopIn, p: ProductIn, fits: dict[str, tuple[int, str]], ai_avoid: list, interest) -> dict:
    """카드별 fit(AI 또는 규칙)에서 fit_base·best_want_id·interest·final을 계산합니다. fits에 없는 카드는 점수를 만들지 않습니다."""
    cs = cards(shop)
    avoid = avoid_list(shop)
    hit = list(dict.fromkeys([*avoid_hits(p, avoid), *[a for a in ai_avoid if isinstance(a, str) and a in avoid]]))
    by, best, best_w = [], None, -1.0
    for c in cs:
        if c["id"] not in fits:
            continue
        fit, why = fits[c["id"]]
        lim = limits(c["spec"], p)
        capped = min(fit, LIMIT_CAP) if lim else fit
        capped = min(capped, AVOID_CAP) if hit else capped
        by.append({"want_id": c["id"], "fit": capped, "reason": why, "limits": lim, "capped": capped != fit})
        w = capped * WEIGHT[c["priority"]]
        if w > best_w:
            best, best_w = c["id"], w
    if not by:
        return {"id": shop.id, "judged": False, "fit_by_want": [], "best_want_id": None, "fit_base": None, "interest": 0, "final": None, "avoid_hit": hit, "limits": []}
    base = round(best_w)
    inte = interest_of(shop, p, interest)
    best_row = next(r for r in by if r["want_id"] == best)
    return {"id": shop.id, "judged": True, "fit_by_want": by, "best_want_id": best if base >= NO_FIT else None, "fit_base": base, "interest": inte,
            "final": min(100, base + inte), "avoid_hit": hit, "limits": best_row["limits"]}


def input_hash(p: ProductIn, shop: ShopIn) -> str:
    raw = json.dumps({"p": p.model_dump(), "s": shop.model_dump(exclude={"saved"}), "r": HASH_NOTE, "prompt": _prompt_hash()}, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(raw.encode()).hexdigest()[:32]


def _prompt_hash() -> str:
    try:
        return hashlib.sha256(llm.prompt("match").encode()).hexdigest()[:8]
    except OSError:
        return ""


# ---- AI 없이 (fallback) -------------------------------------------------------------

def rule_fit(spec: dict, p: ProductIn) -> int | None:
    """카드에 적힌 칸 가운데 제품 값이 보기 목록 안에서 맞은 비율. 적은 칸이 없으면 판단하지 않음."""
    rows = [("type", [p.type]), ("shape", [p.shape]), ("rim", [p.rim]), ("material", [p.material]), ("color", p.colors)]
    asked = matched = 0
    for key, mine in rows:
        want = [x for x in spec.get(key) or [] if isinstance(x, str)]
        if want and [m for m in mine if m]:
            asked += 1
            matched += bool(set(want) & set(mine))
    return round(100 * matched / asked) if asked else None


def match_rule(inp: MatchIn) -> dict:
    """AI 없이: 칸 맞음 비율과 카드 가중치, 같은 코드 제한을 쓴 점수. 이유는 비움. 문의 이력은 코드 규칙(같은 제품 8, 문의 있음 3)으로만."""
    out = []
    for s in inp.shops:
        fits = {c["id"]: (f, "") for c in cards(s) if (f := rule_fit(c["spec"], inp.product)) is not None}
        h = s.history if isinstance(s.history, dict) else {}
        guess = 8 if h.get("same_product") else 3 if h.get("inquiries") else 0
        out.append({**score(s, inp.product, fits, [], guess), "reason": "", "wish_hit": "", "unknown": ""})
    return {"shops": _order(out), "checked": False}


# ---- AI ----------------------------------------------------------------------------

SHAPE = {"shops": [{"id": "shops의 id", "fit_by_want": [{"want_id": "그 안경원 wants의 want_id", "fit": "0~100 숫자", "reason": "한 문장 (60자 안쪽)"}],
                    "avoid_hit": ["전체의 avoid 중 해당하는 말 그대로"], "interest": "0~15 숫자", "reason": "대표님께 말하듯 2문장 (140자 안쪽)",
                    "wish_hit": "글에 있는 말 그대로. 없으면 빈칸", "unknown": "아직 모르는 것 한 줄. 없으면 빈칸"}]}
HOW = "이유가 그 안경원의 카드·글·매장 정보와 제품 값으로 뒷받침되는지 봅니다. 안경원이 적지 않은 취향이나 제품에 없는 값을 말하면 문제입니다."


def _ai_input(inp: MatchIn) -> dict:
    shops = []
    for s in inp.shops:
        h = s.history if isinstance(s.history, dict) else {}
        shops.append({"id": s.id, "profile": s.profile, "all": s.all, "wants": cards(s), "talk": s.talk[:1200],
                      "history": {"inquiries": h.get("inquiries") or 0, "same_product": bool(h.get("same_product")), "proposals": h.get("proposals") or 0,
                                  "notes": [n for n in (h.get("notes") or []) if isinstance(n, dict)][:3]}})
    return rules.mask_all({"product": inp.product.model_dump(), "shops": shops})


def _order(rows: list[dict]) -> list[dict]:
    """판단한 곳이 final 높은 순으로 앞, 못 한 곳은 입력 순서대로 뒤."""
    return sorted(rows, key=lambda r: (not r["judged"], -(r["final"] or 0)))


@register("match", MatchIn, graph="g3", role="maker", max_tool_calls=0, fallback=match_rule, prompt="match")
def match(ctx: Ctx, inp: MatchIn) -> dict:
    data = _ai_input(inp)
    out = llm.ask("match", data, SHAPE)
    ctx.step("llm", tool="match", input={"shops": len(inp.shops)}, output=out)
    said: dict[str, dict] = {}
    for r in out.get("shops") if isinstance(out.get("shops"), list) else []:
        if isinstance(r, dict) and str(r.get("id")) in {s.id for s in inp.shops} and str(r["id"]) not in said:
            said[str(r["id"])] = r
    p, rows, lines = inp.product, [], []
    for s in inp.shops:
        r = said.get(s.id, {})
        ids = {c["id"] for c in cards(s)}
        fits: dict[str, tuple[int, str]] = {}
        for f in r.get("fit_by_want") if isinstance(r.get("fit_by_want"), list) else []:
            f = f if isinstance(f, dict) else {}
            wid, n = str(f.get("want_id")), _fit(f.get("fit"))
            if wid in ids and wid not in fits and n is not None:  # 모르는 카드·점수 없는 카드는 점수를 만들지 않음
                fits[wid] = (n, str(f.get("reason") or "").strip()[:80])
        row = score(s, p, fits, r.get("avoid_hit") if isinstance(r.get("avoid_hit"), list) else [], r.get("interest"))
        known = {"product": str(p.model_dump()), "shop": str({"profile": s.profile, "all": s.all, "wants": cards(s), "history": s.history}), "talk": s.talk}
        text = {"reason": str(r.get("reason") or "").strip()[:160], "unknown": str(r.get("unknown") or "").strip()[:100]}
        source = " ".join([s.talk, str((s.all or {}).get("story") or ""), *[str(c["note"]) for c in cards(s)]])
        row["wish_hit"] = str(r.get("wish_hit") or "").strip()[:80] if rules.in_source(str(r.get("wish_hit") or ""), source) else ""
        if row["judged"]:
            for by in row["fit_by_want"]:
                if rules.bad_line(by["reason"], known):
                    by["reason"] = ""
            if rules.bad_line(f"{text['reason']} {text['unknown']}", known):
                text = {"reason": "", "unknown": ""}
        else:
            text = {"reason": "", "unknown": ""}
        row.update(text)
        rows.append(row)
        if row["reason"]:
            lines.append((len(rows) - 1, {"shop": s.id, "text": row["reason"], "unknown": row["unknown"]}))
    facts = {"product": data["product"], "shops": [{k: x for k, x in s.items() if k != "history"} for s in data["shops"]]}
    bad, checked = review("match", facts, [x for _, x in lines], how=HOW)
    for n in bad:
        rows[lines[n][0]]["reason"] = rows[lines[n][0]]["unknown"] = ""
    return {"shops": _order(rows), "checked": checked}


# ---- 부르는 쪽: 입력 읽기 → 저장본 쓰기 → 모자란 곳만 AI → 저장 ---------------------------

def build(raw: dict) -> tuple[ProductIn, list[ShopIn]]:
    product = from_db(raw.get("product"))
    shops = [ShopIn.model_validate({**s, "id": str(s.get("id"))}) for s in raw.get("shops") or [] if isinstance(s, dict)]
    return product, shops


def _saved_row(s: ShopIn) -> dict:
    d = dict(s.saved or {})
    d.pop("input_hash", None)
    return {"id": s.id, "judged": True, "avoid_hit": [], "wish_hit": "", "from": "saved", **d, "limits": d.get("limits") or []}


def compute(token: str, product_id: str, shop_ids: list[str], *, request_id: str | None = None) -> dict:
    """한 제품 × 안경원 ≤10곳. 입력이 같은 곳은 저장본을 쓰고 나머지만 AI에 한 번 묻습니다. AI 결과만 저장합니다 (규칙 대체는 저장 안 함)."""
    raw = supabase.rpc_json(token, "brand_match_inputs", {"p_product": product_id, "p_shop_ids": shop_ids})
    product, shops = build(raw)
    hashes = {s.id: input_hash(product, s) for s in shops}
    fresh = [s for s in shops if s.saved and s.saved.get("input_hash") == hashes[s.id]]
    stale = [s for s in shops if s not in fresh]
    rows = [_saved_row(s) for s in fresh]
    source = "saved"
    if stale:
        res = registry.run_agent("match", MatchIn(product=product, shops=stale), token=token, subject={"kind": "product", "id": product.id}, request_id=request_id)
        source = res.source
        new = [{**r, "from": res.source} for r in res.out.get("shops", [])]
        rows += new
        if res.source == "ai":
            keep = [r for r in new if r["judged"]]
            if keep:
                supabase.rpc_json(token, "save_match_results", {"p_product": product.id, "p_rows": [_db_row(r, hashes[r["id"]]) for r in keep]})
        elif fresh:
            source = "mixed"
    return {"shops": _order(rows), "source": source, "reused": len(fresh), "asked": len(stale)}


def _db_row(r: dict, digest: str) -> dict:
    return {"shop_id": r["id"], "fit_by_want": r["fit_by_want"], "best_want_id": r["best_want_id"] or "", "fit_base": r["fit_base"], "interest": r["interest"], "final": r["final"],
            "reason": r.get("reason", ""), "reason_shop": "", "unknown": r.get("unknown", ""), "limits": r.get("limits", []), "input_hash": digest, "model": "ai"}

