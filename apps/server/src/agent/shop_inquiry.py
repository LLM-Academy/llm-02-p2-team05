"""B5 inquiry_draft: 안경원이 브랜드에 보낼 샘플 문의 글의 초안. 설계: docs/agent/20261215_agent_master_v7.md 5-1.

초안만 만들고 저장도 보내기도 하지 않습니다. 입력이 모자라면 질문 한 개를 함께 돌려줍니다(최대 2번, 같은 질문·연락처가 든 질문은 버림). 사장님의 대답은 입력(answers)이 되어 다시 쓸 때 반영됩니다. 안경원이 고쳐서 직접 보냅니다 (보내기는 mall.js의 sendAsk).
코드 검사(X1): 글 길이, 고른 제품·색이 target에 있는지, 과장 표현, 연락처, 입력에 없는 숫자. 어긋나면 한 번 다시 묻고, 또 어긋나면 빈 초안으로 둡니다.
글 길이는 화면이 앞에 "[샘플] 제품 · 색" 줄을 붙여 300자를 넘지 않게 240자로 막습니다.
"""

from pydantic import BaseModel, Field

from src.agent import llm, rules
from src.agent import shop_vocab as v
from src.agent.registry import Ctx, register
from src.agent.shop_agents import ASK_MAX, Asked, ask_q

MSG_MAX = 240
PICK_MAX = 3


class Product(BaseModel):
    id: str = Field(min_length=1, max_length=60)
    name: str = Field(default="", max_length=80)
    material: str = Field(default="", max_length=40)
    moq: int | None = Field(default=None, ge=0, le=1_000_000)
    lead: int | None = Field(default=None, ge=0, le=1000)
    sample: str = Field(default="", max_length=40)
    colors: list[str] = Field(default_factory=list, max_length=20)


class Target(BaseModel):
    brand: str = Field(default="", max_length=60)
    products: list[Product] = Field(min_length=1, max_length=8)


class InquiryIn(BaseModel):
    shop: dict = Field(default_factory=dict)  # {area, ages[], price, style[]}
    wishes: list[str] = Field(default_factory=list, max_length=8)  # 찾는 안경 카드 이름·메모, 요구 글
    target: Target
    reason: str = Field(default="", max_length=300)
    asked: list[Asked] = Field(default_factory=list, max_length=ASK_MAX)  # 앞에서 되물은 질문과 사장님의 대답


EMPTY = {"picks": [], "message": "", "missing": [], "question": ""}
SHAPE = {"picks": [{"product_id": "target 제품 id", "color": "그 제품 colors 중 하나. 없으면 빈칸", "why": "근거가 된 입력의 말"}],
         "message": "문의 글 (240자 안쪽, 연락처 없음)", "missing": ["입력이 부족해 못 쓴 것"],
         "question": "문의가 더 구체적이려면 사장님께 꼭 물어야 할 것 한 가지 (80자 안쪽). 충분하면 빈칸"}


def facts(inp: InquiryIn) -> dict:
    s = inp.shop if isinstance(inp.shop, dict) else {}
    return {"shop": {"area": v.text(s.get("area"), 60), "ages": v.pick(s.get("ages") or [], v.AGES), "price": v.one(s.get("price"), v.PRICES), "style": v.pick(s.get("style") or [], v.STYLES)},
            "wishes": [str(w)[:200] for w in inp.wishes], "reason": inp.reason, "target": inp.target.model_dump(),
            **({"answers": [a.a[:300] for a in inp.asked if a.a.strip()]} if any(a.a.strip() for a in inp.asked) else {})}


def check(out: dict, inp: InquiryIn):
    msg = str(out.get("message") or "").strip()
    problems = []
    if not msg:
        problems.append(rules.Problem("empty", "message", "비어 있음"))
    if len(msg) > MSG_MAX:
        problems.append(rules.Problem("too_long", "message", f"{len(msg)}자 (최대 {MSG_MAX}자)"))
    if rules.mask(msg) != msg or "@" in msg:
        problems.append(rules.Problem("contact", "message", "연락처가 들어 있음"))
    if why := rules.bad_line(msg, {"f": str(facts(inp))}):
        problems.append(rules.Problem("claim", "message", why))
    prods = {p.id: p for p in inp.target.products}
    for p in out.get("picks") if isinstance(out.get("picks"), list) else []:
        p = p if isinstance(p, dict) else {}
        prod = prods.get(str(p.get("product_id")))
        if not prod:
            problems.append(rules.Problem("unknown_product", "picks", f"target에 없는 제품: {str(p.get('product_id'))[:20]}"))
        elif str(p.get("color") or "") and str(p["color"]) not in prod.colors:
            problems.append(rules.Problem("unknown_color", "picks", f"{prod.name}에 없는 색: {str(p['color'])[:20]}"))
    return problems


@register("inquiry_draft", InquiryIn, graph="g2", role="shop", max_tool_calls=0, fallback=lambda inp: dict(EMPTY), check=check, prompt="inquiry_draft")
def inquiry_draft(ctx: Ctx, inp: InquiryIn) -> dict:
    out = llm.ask("inquiry_draft", {**rules.mask_all(facts(inp)), "problems": [p.text() for p in ctx.problems]}, SHAPE)
    ctx.step("llm", tool="inquiry_draft", input={"products": len(inp.target.products), "wishes": len(inp.wishes)}, output=out)
    picks = [{"product_id": str(p["product_id"]), "color": str(p.get("color") or ""), "why": v.text(p.get("why"), 100)} for p in (out.get("picks") or [])[:PICK_MAX] if isinstance(p, dict)]
    return {"picks": picks, "message": str(out.get("message") or "").strip(), "missing": v.lines(out.get("missing"), 4, 40),
            "question": ask_q(out.get("question"), inp.asked)}
