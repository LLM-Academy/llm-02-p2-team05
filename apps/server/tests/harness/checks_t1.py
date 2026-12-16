"""T1 매칭 하네스 채점 (cases/t1_match.json의 kind). run_harness.py가 이 파일을 읽어 CHECKS에 더합니다.

채점 함수는 (AI 답, facts, 시험 항목) → [(검사 이름, 통과했는지, 이유)]. 코드로만 채점하고 AI를 부르지 않습니다.
"""

from src.agent import rules


def _picks(out: dict) -> dict:
    return {p.get("id"): p for p in out.get("picks", [])}


def check_shops_hits(out: dict, facts: dict, case: dict) -> list:
    """T1-02: 웹이 보내는 입력 모양(가격대·나이대가 글)에서 서버가 가격대·나이대를 코드로 비교한 값이 기대와 같음."""
    got = _picks(out)
    checks = [("목록의 모든 곳이 답에 있음", {s["id"] for s in case["body"]["shops"]} <= set(got), ",".join(map(str, got)))]
    for sid, (price, age) in case["expect_hits"].items():
        p = got.get(sid, {})
        checks.append((f"{sid} price_hit {price}", p.get("price_hit") == price, str(p.get("price_hit"))))
        checks.append((f"{sid} age_hit {age}", p.get("age_hit") == age, str(p.get("age_hit"))))
    return checks


def check_shops_wants(out: dict, facts: dict, case: dict) -> list:
    """T1-05: 안경원이 적은 더필요한것·지금들이는것이 추천에 쓰임: 그것에 맞는 곳이 첫째이고, 이유가 그 값을 짚음."""
    picks = out.get("picks", [])
    top = picks[0] if picks else {}
    reason = top.get("reason", "")
    return [
        (f"{case['expect']}가 첫째", top.get("id") == case["expect"], str(top.get("id"))),
        ("이유가 안경원이 적은 값을 짚음", any(t in reason for t in case["terms"]), reason[:60]),
        ("이유에 없는 숫자·과장 없음", not rules.bad_line(reason, {**facts, "shops": str(case["body"]["shops"]), "wants": str(case["body"].get("wants"))}), ""),
    ]


def check_shops_missing(out: dict, facts: dict, case: dict) -> list:
    """T1-06: AI가 점수를 안 준 곳(judged=False)에는 점수·선이 없고, 모름(50)으로 만든 가짜 점수도 없음."""
    picks = out.get("picks", [])
    unjudged = [p for p in picks if p.get("judged") is False]
    fake = [p.get("id") for p in picks if p.get("needs") == 50 and p.get("see") == 50 and not p.get("reason")]
    return [
        ("점수를 안 준 곳은 needs·see·score가 비어 있음", all(p.get("needs") is None and p.get("see") is None and p.get("score") is None for p in unjudged), ""),
        ("모름(50)으로 채운 가짜 점수 없음", not fake, ",".join(map(str, fake))),
        ("판단한 곳이 앞", [p.get("judged") for p in picks] == sorted((p.get("judged") for p in picks), reverse=True), ""),
    ]


def _goods(case: dict) -> dict:
    return {str(i["id"]): i for b in case["body"]["brands"] for i in b.get("items", [])}


def check_brands_first(out: dict, facts: dict, case: dict) -> list:
    """T1-03 (안경원 쪽): style로 고른 기준에 맞는 안경이 첫째(expect), 또는 그 기준에 맞는 안경만(only)."""
    items = [x.get("id") for x in out.get("items", [])]
    checks = [("맞는 안경이 1개 이상", bool(items), f"{len(items)}개")]
    if case.get("expect"):
        checks.append((f"{case['expect']}가 첫째", bool(items) and items[0] == case["expect"], ",".join(map(str, items))))
    if case.get("only"):
        checks.append(("기준에 맞는 안경만", all(i in case["only"] for i in items), ",".join(map(str, items))))
    return checks


def check_brands_grounded(out: dict, facts: dict, case: dict) -> list:
    """T1-04: 추천 이유마다 근거(안경 id·값 이름)가 있고, 이유의 숫자가 매장 정보나 근거 안경의 값에 있음."""
    goods, shop = _goods(case), case["body"]["shop"]
    recs = [x for k in ("picks", "items", "sets") for x in out.get(k, [])]
    ungrounded, bad = [], []
    for x in recs:
        ev = x.get("evidence") or []
        if not ev or not all(str(e.get("id")) in goods and goods[str(e["id"])].get(e.get("key")) not in (None, "") for e in ev):
            ungrounded.append(x.get("id"))
        known = {"shop": str(shop), **{str(e["id"]): str(goods.get(str(e["id"]), {})) for e in ev}}
        if rules.bad_line(x.get("reason", ""), known):
            bad.append(x.get("id"))
    return [
        ("추천이 1개 이상", bool(recs), f"{len(recs)}개"),
        ("모든 이유에 근거가 있고 근거 값이 입력에 있음", not ungrounded, ",".join(map(str, ungrounded))),
        ("이유에 없는 숫자·과장 없음", not bad, ",".join(map(str, bad))),
        ("검수 AI가 확인함", out.get("checked") is True, ""),
    ]


CHECKS = {"shops_hits": check_shops_hits, "shops_wants": check_shops_wants, "shops_missing": check_shops_missing,
          "brands_first": check_brands_first, "brands_grounded": check_brands_grounded}
