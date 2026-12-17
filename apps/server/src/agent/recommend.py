"""읽기 뒤 추천: 채운 브랜드·제품 데이터로 강점, 제품별 추천 대상, 전체 홍보 문구 후보를 제안한다 (설계: docs/agent/20261217_ai_design_docs_v2.html TOOL-01).

AI는 제안만 합니다. 모든 제안은 근거가 된 사실의 이름(evidence)을 달아야 하고, 코드가 그 이름이 실제 사실에 있는지·과장·연락처가 없는지 검사합니다.
추천 대상은 안경원의 종류·성향까지만이고 안경원 이름·연락처는 입력에도 결과에도 없습니다. 저장은 사람이 확인한 뒤 화면이 합니다.
"""

import re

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


# 추천에만 더하는 금칙어 (rules.BANNED는 모든 AI가 같이 씀). 판매·반응·건강을 장담하는 말
EXTRA_BANNED = re.compile(r"인기|베스트셀러|판매량|튼튼|건강|피로|압도|독보")
LIMITS = {"point": 20, "who": 60, "why": 80, "ko": 40}  # 넘으면 자르지 않고 버립니다 (잘린 문장은 뜻이 바뀜)

# 검수 AI에 주는 기준 (매칭과 같은 연결표: tasks.BRAND_HOW)
HOW = ("줄의 kind에 따라 다르게 봅니다. "
       "strength: 말이 evidence 값보다 세면 문제입니다 (비교·최상급인데 비교할 값이 없음). "
       "audience: who는 안경원의 성향이라 사실 목록에 없어도 됩니다. why가 연결표(소재 중시→소재, 착용감 중시→무게(가벼울수록), "
       "디자인 중시→색 수(많을수록), 한정 생산 중시→최소 주문(적을수록))로 제품 값에서 이어지지 않으면 문제입니다. 가격은 도매가가 없어 근거가 될 수 없습니다. "
       "특정 안경원이나 그 손님·매출을 단정하면 문제입니다. "
       "slogan: 브랜드 전체가 아니라 제품 하나만 말하면 문제입니다. 효과·판매·순위를 장담하면 문제입니다. "
       "evidence는 '이름 · 값'입니다. 값에 없는 말은 문제입니다.")


def _flat(t: str) -> str:
    return re.sub(r"\s+", "", t).lower()


def _clean(out: dict, inp: In, facts: dict[str, str]) -> tuple[dict, list[dict]]:
    dropped: list[dict] = []
    names = {n for p in inp.products if (n := str(p.get("name") or p.get("이름") or "").strip())}
    seen: set[str] = set()

    def line(text, key: str) -> str:
        t = rules.mask(str(text or "").strip())
        if not t or "@" in t:
            return ""
        if len(t) > LIMITS[key]:
            dropped.append({"text": t, "why": f"{LIMITS[key]}자를 넘음"})
            return ""
        return t

    def ok(text: str, ev) -> list[str] | None:
        evidence = [e for e in dict.fromkeys(ev or []) if e in facts]
        # 숫자는 이 줄이 댄 근거의 값에 있는 것만 인정 (다른 제품의 숫자를 빌려 오지 못함)
        why = ("" if evidence else "근거가 없음") or rules.bad_line(text, {e: facts[e] for e in evidence})
        if not why and (m := EXTRA_BANNED.search(text)):
            why = f"장담할 수 있는 표현: {m[0]}"
        if not why and _flat(text) in seen:
            why = "같은 말이 이미 있음"
        if why:
            dropped.append({"text": text, "why": why})
            return None
        seen.add(_flat(text))
        return evidence

    strengths, audiences, slogans, used = [], [], [], set()
    for x in out.get("strengths") or []:
        t = line(x.get("point"), "point")
        if t and (ev := ok(t, x.get("evidence"))) is not None:
            strengths.append({"point": t, "evidence": ev})
    for x in out.get("audiences") or []:
        who, why, prod = line(x.get("who"), "who"), line(x.get("why"), "why"), str(x.get("product") or "").strip()
        if not (who and prod in names):
            continue
        if prod in used:
            dropped.append({"text": f"{who} {why}", "why": "그 제품의 추천이 이미 있음"})
        elif (ev := ok(f"{who} {why}", x.get("evidence"))) is not None:
            used.add(prod)
            audiences.append({"product": prod, "who": who, "why": why, "evidence": ev})
    for x in out.get("slogans") or []:
        t = line(x.get("ko"), "ko")
        if not t:
            continue
        ev = [e for e in dict.fromkeys(x.get("evidence") or []) if e in facts]
        # 브랜드 전체 문구: 브랜드 칸을 근거로 하거나, 제품 둘 이상에 걸쳐야 합니다
        if ev and not any(e.startswith("브랜드") for e in ev) and len({e.split()[1] for e in ev if e.startswith("제품 ")}) < 2:
            dropped.append({"text": t, "why": "제품 하나만 근거라 브랜드 전체 문구가 아님"})
        elif (ev := ok(t, x.get("evidence"))) is not None:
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
    shown = rules.mask_all(facts)  # 검수 AI에 보내는 사실·근거 값은 모두 가린 것만 (연락처가 밖으로 나가지 않게)

    def ev(names: list[str]) -> list[str]:
        return [f"{e} · {shown[e][:120]}" for e in names]

    rows = ([{"kind": "strength", "text": x["point"], "evidence": ev(x["evidence"])} for x in got["strengths"]]
            + [{"kind": "audience", "text": f"{x['who']} {x['why']}", "evidence": ev(x["evidence"])} for x in got["audiences"]]
            + [{"kind": "slogan", "text": x["ko"], "evidence": ev(x["evidence"])} for x in got["slogans"]])
    bad, checked = review("recommend", shown, rows, how=HOW, smart=True)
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
