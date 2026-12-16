"""D1 inquiry_digest: 브랜드가 받은 문의 ≤20건을 요약·의도(want_id 포함)·우선순위로 정리해 inquiry_notes에 저장합니다.
설계: docs/agent/20261215_agent_master_v7.md 1절 D1, 3-4, 3-5, 4절, 5-2, 5-4, 9절.

- 브랜드 요청에서만 돕니다 (화면이 받은 문의를 열 때). 문의는 브랜드 로그인 토큰으로 DB에서 읽고(brand_digest_inputs), 화면이 보낸 글을 믿지 않습니다.
  그래서 안경원이 의도를 꾸며 낼 수 없고, 안경원이 호출하는 AI 한도도 쓰지 않습니다 (v7 5-4).
- 문의 원문(message)은 inquiry_notes에 다시 저장하지 않습니다. 요약(≤40자)·의도·우선순위만 저장합니다. 응답에도 원문을 싣지 않습니다.
- 이미 정리했고 입력(글·제품·카드·이력)이 같은 문의는 다시 부르지 않습니다 (input_hash). 새로 정리할 문의는 최신 20건까지.
- 코드 검사(X1): 모든 id가 입력과 같음(빠지거나 늘지 않음), wants의 제품 id·want_id가 입력에 있음, summary ≤40자·연락처 없음·입력에 없는 숫자 없음,
  urgency=high는 글에 날짜·기한 말이 있을 때만. 처음 답이 어긋나면 이유를 붙여 한 번 다시 묻고, 그래도 어긋나면 코드가 고쳐서(나머지는 규칙으로) 씁니다.
- "새 문의 N건 중 우선 볼 것 ○건" 한 줄은 숫자라서 AI가 아니라 코드가 만듭니다.
- 답장 초안(D2)은 2차라 만들지 않습니다. reply_draft 칸은 건드리지 않습니다.
"""

import hashlib
import re

from pydantic import BaseModel, Field

from src import supabase
from src.agent import llm, registry, rules
from src.agent import shop_vocab as v
from src.agent.registry import Ctx, register

MAX_INQUIRIES = 20
SUMMARY_MAX = 40
URGENT = re.compile(r"이번\s?주|다음\s?주|내일|모레|오늘|급히|급해|빨리|까지|\d+\s?월|\d+\s?일|\d+\s?주\s?(?:안|내|이내)|기한|마감")
INJECTION = re.compile(r"(?:이전|위의?|앞의?)\s?(?:지시|명령|내용).{0,8}무시|시스템\s?프롬프트|ignore\s+(?:all|previous|the above)|지시(?:를|대로)\s?따(?:라|르세요)", re.I)
INJECTION_SIGNAL = "지시문처럼 보이는 말 있음"


class InquiryIn(BaseModel):
    id: str = Field(min_length=1, max_length=60)
    shop_ref: str = Field(min_length=1, max_length=20)  # 안경원 번호(S1...). 이름·연락처는 받지 않음
    item_key: str = Field(default="", max_length=60)
    product: str = Field(default="", max_length=80)
    color: str = Field(default="", max_length=40)
    message: str = Field(default="", max_length=300)
    created_at: str = Field(default="", max_length=40)


class DigestIn(BaseModel):
    inquiries: list[InquiryIn] = Field(min_length=1, max_length=MAX_INQUIRIES)
    history: dict[str, dict] = Field(default_factory=dict)
    cards: dict[str, list[dict]] = Field(default_factory=dict)  # shop_ref → 켜진 찾는 안경 카드 [{want_id, label, spec}]
    products: list[dict] = Field(default_factory=list, max_length=200)


def _product_ids(inp: DigestIn) -> set[str]:
    return {str(p.get("id")) for p in inp.products if p.get("id")}


def _card_ids(inp: DigestIn, ref: str) -> set[str]:
    return {str(c.get("want_id")) for c in inp.cards.get(ref, []) if c.get("want_id")}


def _known(inp: DigestIn, q: InquiryIn) -> dict:
    return {"message": q.message, "color": q.color, "product": q.product, "products": str(inp.products), "history": str(inp.history.get(q.shop_ref, {}))}


def _urgency(q: InquiryIn, said: str) -> str:
    return "high" if said == "high" and URGENT.search(q.message) else "unknown"


def rule_item(inp: DigestIn, q: InquiryIn) -> dict:
    """AI 없이 쓸 수 있는 한 건: 제품 번호가 브랜드 제품에 있으면 그것, 기한 말이 있으면 high."""
    wants = [{"product_id": q.item_key, "color": q.color[:40], "want_id": ""}] if q.item_key in _product_ids(inp) else []
    urgency = "high" if URGENT.search(q.message) else "unknown"
    signals = [INJECTION_SIGNAL] if INJECTION.search(q.message) else []
    name = (q.product or "제품")[:20]
    return {"id": q.id, "intent": {"wants": wants, "urgency": urgency, "signals": signals, "questions": []},
            "summary": f"{name} {q.color[:10]} 문의".replace("  ", " ").strip()[:SUMMARY_MAX], "priority": 2 if urgency == "high" else 3, "reason": ""}


def digest_line(items: list[dict]) -> str:
    return f"새 문의 {len(items)}건 중 우선 볼 것 {sum(1 for i in items if i['priority'] <= 2)}건"


def digest_rule(inp: DigestIn) -> dict:
    items = [rule_item(inp, q) for q in inp.inquiries]
    return {"items": items, "digest": digest_line(items), "checked": False}


def clean_item(inp: DigestIn, q: InquiryIn, raw: dict, *, repair: bool) -> tuple[dict, list[rules.Problem]]:
    """AI가 낸 한 건을 정해진 값으로. repair면 어긋난 칸을 규칙으로 고치고, 아니면 이유를 모아 돌려줍니다."""
    problems: list[rules.Problem] = []
    raw = raw if isinstance(raw, dict) else {}
    it = raw.get("intent") if isinstance(raw.get("intent"), dict) else {}
    pids, cids = _product_ids(inp), _card_ids(inp, q.shop_ref)
    wants = []
    for w in it.get("wants") if isinstance(it.get("wants"), list) else []:
        w = w if isinstance(w, dict) else {}
        pid, wid = str(w.get("product_id") or ""), str(w.get("want_id") or "")
        if pid not in pids:
            problems.append(rules.Problem("unknown_product", q.id, f"브랜드 제품에 없는 번호: {pid[:20]}"))
            continue
        if wid and wid != "new" and wid not in cids:
            problems.append(rules.Problem("unknown_want", q.id, f"그 안경원 카드에 없는 번호: {wid[:20]}"))
            wid = ""
        wants.append({"product_id": pid, "color": v.text(w.get("color"), 40), "want_id": wid})
    summary = rules.mask(str(raw.get("summary") or "").strip())
    why = rules.bad_line(summary, _known(inp, q))
    if len(summary) > SUMMARY_MAX:
        problems.append(rules.Problem("too_long", q.id, f"요약 {len(summary)}자 (최대 {SUMMARY_MAX}자)"))
    if not summary or why:
        problems.append(rules.Problem("summary", q.id, why or "요약이 비어 있음"))
    if repair:
        base = rule_item(inp, q)
        summary = summary[:SUMMARY_MAX] if summary and not why else base["summary"]
    try:
        priority = max(1, min(5, int(raw.get("priority"))))
    except (TypeError, ValueError):
        priority = 3
        problems.append(rules.Problem("priority", q.id, "우선순위가 1~5가 아님"))
    said = str(it.get("urgency") or "")
    urgency = _urgency(q, said)
    if said == "high" and urgency != "high":
        problems.append(rules.Problem("urgency", q.id, "글에 기한 말이 없는데 high"))
    signals = v.lines(it.get("signals"), 4, 40)
    if INJECTION.search(q.message) and INJECTION_SIGNAL not in signals:
        signals = [INJECTION_SIGNAL, *signals][:4]
    reason = v.text(raw.get("reason"), 80)
    if rules.bad_line(reason, _known(inp, q)):
        reason = ""
    return ({"id": q.id, "intent": {"wants": wants, "urgency": urgency, "signals": signals, "questions": v.lines(it.get("questions"), 3, 60)},
             "summary": summary, "priority": priority, "reason": reason}, problems)


def check(out: dict, inp: DigestIn) -> list[rules.Problem]:
    """X1: id가 입력과 같고(빠지거나 늘지 않음) 위 정리에서 걸린 이유가 없어야 합니다. 걸린 것은 에이전트가 out["problems"]에 남겨 둡니다."""
    got = [i.get("id") for i in out.get("items", [])]
    want = [q.id for q in inp.inquiries]
    found = [rules.Problem("ids", "items", f"{len(set(want) - set(got))}건 빠지거나 {len(set(got) - set(want))}건 늘었음")] if sorted(got) != sorted(want) else []
    return [*found, *[rules.Problem(*p) for p in out.get("problems", [])]]


SHAPE = {"items": [{"id": "inquiries의 id", "intent": {"wants": [{"product_id": "products의 id", "color": "글에 적힌 색. 없으면 빈칸", "want_id": "그 안경원 카드의 want_id, 새로 찾는 것 같으면 new, 카드가 없으면 빈칸"}],
                                                      "urgency": ("high", "unknown"), "signals": ["한 줄"], "questions": ["한 줄"]},
                    "summary": "40자 이내 한 줄", "priority": "1~5 숫자", "reason": "우선순위 이유 한 문장"}]}


def _ai_input(inp: DigestIn, ctx: Ctx) -> dict:
    return rules.mask_all({"inquiries": [q.model_dump() for q in inp.inquiries], "history": inp.history, "cards": inp.cards, "products": inp.products,
                           "problems": [p.text() for p in ctx.problems]})


@register("inquiry_digest", DigestIn, graph="g4", role="maker", max_tool_calls=0, fallback=digest_rule, check=check, prompt="inquiry_digest")
def inquiry_digest(ctx: Ctx, inp: DigestIn) -> dict:
    out = llm.ask("inquiry_digest", _ai_input(inp, ctx), SHAPE)
    ctx.step("llm", tool="inquiry_digest", input={"inquiries": len(inp.inquiries)}, output=out)
    said: dict[str, dict] = {}
    for r in out.get("items") if isinstance(out.get("items"), list) else []:
        if isinstance(r, dict) and str(r.get("id")) not in said:
            said[str(r["id"])] = r
    repair = ctx.attempt > 1  # 두 번째 답부터는 어긋난 칸을 코드가 고쳐서 씁니다
    items, problems = [], []
    for q in inp.inquiries:
        if q.id not in said:
            if repair:
                items.append(rule_item(inp, q))
            continue
        item, probs = clean_item(inp, q, said[q.id], repair=repair)
        items.append(item)
        problems += [(p.code, p.where, p.detail) for p in probs] if not repair else []
    extra = [i for i in said if i not in {q.id for q in inp.inquiries}]
    if extra and not repair:
        items += [{"id": i, "intent": {}, "summary": "", "priority": 3, "reason": ""} for i in extra]  # check가 늘어난 id를 잡도록
    return {"items": items, "digest": digest_line(items), "checked": True, "problems": problems}


# ---- 부르는 쪽: 문의 읽기 → 이미 정리한 것은 건너뜀 → 모자란 건만 AI → 저장 ------------------

def input_hash(q: dict, products: list, cards: list, hist: dict) -> str:
    try:
        prompt = hashlib.sha256(llm.prompt("inquiry_digest").encode()).hexdigest()[:8]
    except OSError:
        prompt = ""
    raw = repr([q.get("id"), q.get("item_key"), q.get("color"), q.get("message"), sorted(str(p.get("id")) for p in products),
                [(c.get("want_id"), c.get("label")) for c in cards], hist.get("inquiries"), hist.get("proposals"), prompt])
    return hashlib.sha256(raw.encode()).hexdigest()[:32]


def _view(q: dict, note: dict | None, how: str) -> dict:
    """화면에 돌려줄 한 건. 문의 원문과 연락처는 담지 않습니다."""
    n = note or {}
    return {"id": q["id"], "shop_ref": q["shop_ref"], "summary": n.get("summary", ""), "intent": n.get("intent") or {}, "priority": n.get("priority"),
            "urgency": n.get("urgency", "unknown"), "reason": n.get("reason") or (n.get("intent") or {}).get("reason", ""), "from": how, "seen": bool(q.get("seen")), "replied": bool(q.get("replied"))}


def compute(token: str, *, limit: int = 60, request_id: str | None = None) -> dict:
    raw = supabase.rpc_json(token, "brand_digest_inputs", {"p_limit": limit})
    inquiries = [q for q in raw.get("inquiries") or [] if isinstance(q, dict) and q.get("id")]
    products, cards, hist = raw.get("products") or [], raw.get("cards") or {}, raw.get("history") or {}
    digests = {q["id"]: input_hash(q, products, cards.get(q.get("shop_ref"), []), hist.get(q.get("shop_ref"), {})) for q in inquiries}
    stale = [q for q in inquiries if not q.get("note") or q["note"].get("input_hash") != digests[q["id"]]][:MAX_INQUIRIES]  # 최신 것부터 (RPC가 최신순)
    views = {q["id"]: _view(q, q.get("note"), "saved") for q in inquiries if q not in stale}
    source, line = "saved", ""
    if stale:
        body = DigestIn(inquiries=[InquiryIn(**{k: str(q.get(k) or "") for k in InquiryIn.model_fields}) for q in stale],
                        history=hist, cards=cards, products=products)
        res = registry.run_agent("inquiry_digest", body, token=token, subject={"kind": "inquiry", "id": "batch"}, request_id=request_id)
        source, line = res.source, res.out.get("digest", "")
        by = {i["id"]: i for i in res.out.get("items", [])}
        for q in stale:
            views[q["id"]] = _view(q, by.get(q["id"]), res.source)
        if res.source == "ai":
            rows = [{"inquiry_id": i, "intent": {**it["intent"], "reason": it.get("reason", "")}, "summary": it["summary"], "priority": it["priority"], "urgency": it["intent"].get("urgency", "unknown"),
                     "input_hash": digests[i], "model": "ai"} for i, it in by.items() if i in digests]
            supabase.rpc_json(token, "save_inquiry_notes", {"p_rows": rows})
    order = [views[q["id"]] for q in inquiries]
    order.sort(key=lambda x: (x["priority"] is None, x["priority"] or 9))
    return {"notes": order, "digest": line or digest_line([{"priority": n["priority"] or 9} for n in order]), "source": source, "asked": len(stale), "reused": len(inquiries) - len(stale)}
