"""읽기 뒤 추천: 채운 브랜드·제품 데이터로 강점, 제품별 추천 대상, 전체 홍보 문구 후보를 제안한다 (설계: docs/agent/20261217_ai_design_docs_v2.html TOOL-01).

AI는 제안만 합니다. 모든 제안은 근거가 된 사실의 이름(evidence)을 달아야 하고, 코드가 그 이름이 실제 사실에 있는지·과장·연락처가 없는지 검사합니다.
추천 대상은 안경원의 종류·성향까지만이고 안경원 이름·연락처는 입력에도 결과에도 없습니다. 저장은 사람이 확인한 뒤 화면이 합니다.
"""

from pydantic import BaseModel, Field

from src.agent import llm, rules, scout, tools
from src.agent.registry import Ctx, register
from src.agent.review import review

MAX_PRODUCTS = 10


class In(BaseModel):
    brand: dict[str, str] = Field(default_factory=dict, max_length=20)
    products: list[dict[str, str]] = Field(default_factory=list, max_length=MAX_PRODUCTS)


def facts_of(inp: In) -> dict[str, str]:
    """근거로 쓸 수 있는 사실 (이름 → 값). 브랜드 칸은 '브랜드 칸', 제품은 '제품 N 칸'."""
    f = {f"브랜드 {k}": str(v) for k, v in inp.brand.items() if str(v).strip()}
    for i, p in enumerate(inp.products, 1):
        f |= {f"제품 {i} {k}": str(v) for k, v in p.items() if str(v).strip()}
    return f


def _clean(out: dict, inp: In, facts: dict[str, str]) -> tuple[dict, list[dict]]:
    dropped: list[dict] = []
    names = {str(p.get("name") or p.get("이름") or "") for p in inp.products}

    def line(text, n: int) -> str:
        t = rules.mask(str(text or "").strip()[:n])
        return "" if not t or "@" in t else t

    def ok(text: str, ev) -> list[str] | None:
        evidence = [e for e in dict.fromkeys(ev or []) if e in facts]
        why = rules.bad_line(text, facts) or ("" if evidence else "근거가 없음")
        if why:
            dropped.append({"text": text, "why": why})
            return None
        return evidence

    strengths, audiences, slogans = [], [], []
    for x in out.get("strengths") or []:
        t = line(x.get("point"), 20)
        if t and (ev := ok(t, x.get("evidence"))) is not None:
            strengths.append({"point": t, "evidence": ev})
    for x in out.get("audiences") or []:
        who, why = line(x.get("who"), 60), line(x.get("why"), 80)
        if str(x.get("product") or "") in names and who and (ev := ok(f"{who} {why}", x.get("evidence"))) is not None:
            audiences.append({"product": str(x["product"]), "who": who, "why": why, "evidence": ev})
    for x in out.get("slogans") or []:
        t = line(x.get("ko"), 40)
        if t and (ev := ok(t, x.get("evidence"))) is not None:
            slogans.append({"ko": t, "evidence": ev})
    return {"strengths": strengths[:5], "audiences": audiences[:MAX_PRODUCTS], "slogans": slogans[:3]}, dropped


def by_rule(inp: In) -> dict:
    """AI가 안 되면 빈 제안 (추천을 지어내지 않음)."""
    return {"strengths": [], "audiences": [], "slogans": [], "dropped": [], "checked": False}


@register("recommend", In, graph="g1", role="maker", max_tool_calls=0, fallback=by_rule, prompt="recommend")
def run(ctx: Ctx, inp: In) -> dict:
    facts = facts_of(inp)
    if not facts:
        return by_rule(inp)
    # 추천 에이전트의 도구 사용: 근거가 모자라면 브랜드 자료·확인된 사실을 도구로 더 찾습니다 (찾은 조각은 근거 이름을 붙여 사실에 더함)
    box = tools.Toolbox({"brand": inp.brand, "products": inp.products, "facts": facts}, allowed={"search_brand", "get_facts"})
    found = scout.collect("scout", {"has": sorted(facts)[:60]}, box, {"search_brand", "get_facts"}, "브랜드의 강점·제품별 추천 대상·홍보 문구를 근거 있게 제안하려고 한다. 근거로 쓸 자료가 더 필요한가?")
    ctx.step("tool", tool="scout", input={"facts": len(facts)}, output={"calls": [{"tool": f["tool"], "args": f["args"]} for f in found]})
    n = 0
    for f in found:
        for ch in f["result"].get("chunks", []) if f["tool"] == "search_brand" else []:
            if n < 5:
                n += 1
                facts[f"브랜드 자료 {n}"] = f"{ch['source']}: {ch['text']}"[:300]
    data = rules.mask_all({"brand": inp.brand, "products": inp.products, "facts_names": list(facts), "found": [f for f in found if f["tool"] == "get_facts"]})
    out = llm.ask("recommend", data, {
        "strengths": [{"point": "강점 (20자 안쪽)", "evidence": ["facts_names의 이름"]}],
        "audiences": [{"product": "products의 이름 그대로", "who": "어떤 안경원에 (종류·성향)", "why": "근거 한 문장", "evidence": ["facts_names의 이름"]}],
        "slogans": [{"ko": "홍보 문구 (40자 안쪽)", "evidence": ["facts_names의 이름"]}],
    }, smart=True)
    ctx.step("llm", tool="recommend", input={"facts": len(facts)}, output=out)
    got, dropped = _clean(out, inp, facts)
    rows = [{"text": x["point"], "evidence": x["evidence"]} for x in got["strengths"]] + [{"text": f"{x['who']} {x['why']}", "evidence": x["evidence"]} for x in got["audiences"]] + [{"text": x["ko"], "evidence": x["evidence"]} for x in got["slogans"]]
    bad, checked = review("recommend", facts, rows, how="추천이 evidence의 사실로 뒷받침되는지, 사실에 없는 장점을 지어내지 않았는지 봅니다.")
    if bad:
        keys = [("strengths", len(got["strengths"])), ("audiences", len(got["audiences"])), ("slogans", len(got["slogans"]))]
        start = 0
        for k, n in keys:
            drop = {i - start for i in bad if start <= i < start + n}
            for i in drop:
                dropped.append({"text": rows[start + i]["text"], "why": bad[start + i]})
            got[k] = [x for j, x in enumerate(got[k]) if j not in drop]
            start += n
    return {**got, "dropped": dropped, "checked": checked}
