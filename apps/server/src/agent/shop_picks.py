"""B6 shop_picks: 안경원의 찾는 안경 카드마다 도매몰 안경을 골라 이유와 근거를 붙입니다. 설계: docs/agent/20261215_agent_master_v7.md 5-5, 7-1.

코드가 카드 조건(무게·최소 주문·납기·종류)으로 후보를 먼저 거르고(카드당 30개 안쪽), AI는 그 안에서만 고릅니다.
AI의 답은 코드가 다시 거릅니다: 후보에 없는 안경, 없는 값을 근거로 든 이유, 이유 속 모르는 숫자, 과장 표현은 뺍니다. 그다음 검수 AI(review.py)가 한 번 봅니다.
AI가 안 되면 같은 조건으로 거른 규칙 추천을 돌려줍니다 (source=fallback). 저장은 화면이 합니다 (shop_picks 표, 입력이 바뀌었을 때만 다시 호출).
"""

from pydantic import BaseModel, Field

from src.agent import llm, rules
from src.agent import shop_vocab as v
from src.agent.registry import Ctx, register
from src.agent.review import review

PER_WANT = 6
SHOP_KEYS = ("area", "ages", "price", "style")
CAND_MAX = 30
EVIDENCE = {"material": ("소재", ""), "weight": ("무게", "g"), "colors": ("색", "가지"), "moq": ("최소 주문", "장"), "lead": ("납기", "영업일"), "sample": ("샘플", "")}
ITEM_KEYS = ("id", "brand", "name", "kind", "shape", "rim", "material", "weight", "colors", "moq", "lead", "sample")


class Want(BaseModel):
    id: str = Field(min_length=1, max_length=60)
    label: str = Field(default="", max_length=40)
    spec: dict = Field(default_factory=dict)
    priority: int | None = None
    note: str = Field(default="", max_length=300)


class PicksIn(BaseModel):
    shop: dict = Field(default_factory=dict)  # {area, ages[], price, style[]} 이름·연락처는 받지 않음
    wants: list[Want] = Field(min_length=1, max_length=7)  # 켜진 세부 카드 (전체 조건은 화면이 합쳐 보냄). 카드가 없으면 전체 1장
    items: list[dict] = Field(min_length=1, max_length=120)  # 도매몰에 올라온 안경


def _num(x):
    return x if isinstance(x, (int, float)) and not isinstance(x, bool) and x >= 0 else None


def _item(raw: dict) -> dict | None:
    if not isinstance(raw, dict) or not str(raw.get("id") or "").strip():
        return None
    out = {}
    for k in ITEM_KEYS:
        x = raw.get(k)
        out[k] = str(x).strip()[:40] if k in ("id", "brand", "name", "kind", "shape", "rim", "material", "sample") and x not in (None, "") else (_num(x) if k in ("weight", "colors", "moq", "lead") else None)
        if out[k] is None:
            out.pop(k)
    return out


def _limit(spec: dict, key: str):
    n = spec.get(key)
    return n if isinstance(n, (int, float)) and not isinstance(n, bool) and n > 0 else None


def fits(spec: dict, it: dict) -> bool:
    """카드 조건을 어기지 않는가. 값이 비어 모르면 통과(모른다고 적는 것은 AI의 일)."""
    for lim, key in (("weight_max", "weight"), ("moq_max", "moq"), ("lead_max", "lead")):
        top = _limit(spec, lim)
        if top is not None and it.get(key) is not None and it[key] > top:
            return False
    types = [t for t in spec.get("type") or [] if t in v.TYPES]
    return not (types and it.get("kind") in v.TYPES and it["kind"] not in types)


def candidates(spec: dict, items: list[dict]) -> list[dict]:
    pool = [i for i in items if fits(spec, i)]
    if _limit(spec, "weight_max"):  # 가벼운 것을 찾는 카드는 가벼운 순으로 자르기
        pool.sort(key=lambda i: (i.get("weight") is None, i.get("weight") or 0))
    return pool[:CAND_MAX]


def _ev(it: dict, key: str) -> dict:
    name, unit = EVIDENCE[key]
    return {"id": it["id"], "name": it.get("name") or it["id"], "key": key, "text": f"{name} {it[key]}{unit}"}


def picks_rule(inp: PicksIn) -> dict:
    """AI 없이: 카드 조건에 맞는 안경을 값으로 골라 한 줄 이유를 붙입니다."""
    items = [i for i in (_item(x) for x in inp.items) if i]
    by = []
    for w in inp.wants:
        rows = []
        for it in candidates(w.spec, items)[:3]:
            key = next((k for k in ("weight", "moq", "material") if it.get(k) not in (None, "")), None)
            if key:
                ev = _ev(it, key)
                rows.append({"id": it["id"], "reason": f"{w.label or '이 카드'}에 맞는 {ev['name']}의 {ev['text']}입니다.", "evidence": [ev], "unknown": ""})
        by.append({"want_id": w.id, "picks": rows, "none_reason": "" if rows else "카드 조건에 맞는 안경이 아직 없습니다."})
    return {"by_want": by, "checked": False}


PICKS_SHAPE = {"by_want": [{"want_id": "wants의 want_id", "picks": [{"id": "그 카드 candidates의 id", "reason": "추천 이유 1~2문장 (80자 안쪽)",
                                                                     "evidence": [{"id": "근거가 된 안경의 id", "key": tuple(EVIDENCE)}], "unknown": "아직 모르는 것 한 줄. 없으면 빈칸"}],
                            "none_reason": "맞는 안경이 없을 때 이유 한 줄"}]}
HOW = "카드(label, note, 조건)와 안경 값이 이어지는지 봅니다. 근거 값이 그 카드의 조건에 맞는다고 보기 어려우면 문제입니다. 가격은 도매가가 없어 근거가 될 수 없습니다."


def picks_clean(out: dict, inp: PicksIn, items: list[dict]) -> dict:
    cand = {w.id: {c["id"]: c for c in candidates(w.spec, items)} for w in inp.wants}
    want = {w.id: w for w in inp.wants}
    res, lines = [], []
    for row in out.get("by_want") if isinstance(out.get("by_want"), list) else []:
        wid = str(row.get("want_id") if isinstance(row, dict) else "")
        if wid not in cand or any(r["want_id"] == wid for r in res):
            continue
        picks, seen = [], set()
        for p in row.get("picks") if isinstance(row.get("picks"), list) else []:
            p = p if isinstance(p, dict) else {}
            it = cand[wid].get(str(p.get("id")))
            if not it or it["id"] in seen or len(picks) >= PER_WANT:
                continue
            ev, got = [], set()
            for e in p.get("evidence") if isinstance(p.get("evidence"), list) else []:
                e = e if isinstance(e, dict) else {}
                key = e.get("key")
                if str(e.get("id")) == it["id"] and key in EVIDENCE and it.get(key) not in (None, "") and key not in got:
                    got.add(key)
                    ev.append(_ev(it, key))
            reason, unknown = str(p.get("reason") or "").strip(), str(p.get("unknown") or "").strip()[:80]
            known = {"want": str({"label": want[wid].label, "spec": want[wid].spec, "note": want[wid].note}), "item": str({k: x for k, x in it.items() if k != "id"})}
            if not ev or not reason or rules.bad_line(f"{reason} {unknown}", known):
                continue
            seen.add(it["id"])
            picks.append({"id": it["id"], "reason": reason[:120], "evidence": ev, "unknown": unknown})
            lines.append((wid, picks[-1]))
        res.append({"want_id": wid, "picks": picks, "none_reason": "" if picks else str(row.get("none_reason") or "")[:80]})
    for w in inp.wants:  # AI가 빠뜨린 카드는 빈 칸으로
        if not any(r["want_id"] == w.id for r in res):
            res.append({"want_id": w.id, "picks": [], "none_reason": ""})
    facts = rules.mask_all({"shop": {k: inp.shop.get(k) for k in SHOP_KEYS if k in inp.shop}, "wants": [w.model_dump() for w in inp.wants]})  # 검수 AI에도 가린 글만 (X3)
    bad, checked = review("shop_picks", facts, [{"text": p["reason"], "evidence": [f"{e['name']} · {e['text']}" for e in p["evidence"]], "want": want[wid].label} for wid, p in lines], how=HOW)
    drop = {id(lines[n][1]) for n in bad}
    for r in res:
        r["picks"] = [p for p in r["picks"] if id(p) not in drop]
    return {"by_want": res, "checked": checked}


@register("shop_picks", PicksIn, graph="g2", role="shop", max_tool_calls=0, fallback=picks_rule, prompt="shop_picks")
def shop_picks(ctx: Ctx, inp: PicksIn) -> dict:
    items = [i for i in (_item(x) for x in inp.items) if i]
    shop = {k: inp.shop.get(k) for k in SHOP_KEYS if k in inp.shop}
    wants = [{"want_id": w.id, "label": w.label, "spec": w.spec, "priority": w.priority, "note": w.note} for w in inp.wants]
    data = rules.mask_all({"shop": shop, "wants": wants, "candidates": {w.id: candidates(w.spec, items) for w in inp.wants}})
    out = llm.ask("shop_picks", data, PICKS_SHAPE)
    ctx.step("llm", tool="shop_picks", input={"wants": len(wants), "items": len(items)}, output=out)
    return picks_clean(out, inp, items)
