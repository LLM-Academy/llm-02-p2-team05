"""brand_intro: 도매몰 브랜드관에 올릴 브랜드 소개 초안(한 줄, 소개 글, 만드는 생각, 눈여겨볼 강점)을 쓴다.
설계: 판매처는 브랜드 소개 자료를 항상 본다는 현직자 면담(2026-12-16). 제품은 브랜드관에 넣지 않고 따로 올린다.

연혁·공장·만드는 순서·품질은 사실이 없으면 지어낼 수 없으므로 AI가 쓰지 않고, 비어 있으면 "적으면 더 탄탄해지는 칸"(need)으로 알려 준다.
AI가 안 되면 대표가 적은 사실을 문장으로 이어 붙인 기본 초안으로 대신한다.

되묻기: 초안을 쓰고도 사실이 모자라 소개가 얇아지면 질문 한 개를 함께 돌려준다 (최대 2번, 같은 질문은 되풀이하지 않음).
대표의 대답은 facts처럼 근거가 되어 다시 쓸 때 반영된다. 대답에도 이메일·전화번호는 가린다.
"""

from pydantic import BaseModel, Field

from src.agent import llm, rules
from src.agent.registry import Ctx, register

MAX_CHARS = {"tagline": 30, "intro": 500}
# 대표가 직접 적어야 하는 칸 (facts의 이름 → 안내). 값이 없으면 need로 알려 줍니다
OWN = {
    "브랜드 연혁": "연도 한 줄에 사건 하나씩 (판매처가 오래 거래할 곳인지 가장 먼저 봅니다)",
    "공장과 생산 능력": "위치, 규모, 월 생산량, 바쁜 달 납기",
    "만드는 순서": "공정을 한 줄에 하나씩",
    "품질 검사와 불량 대응": "검사 단계, 교체·반품 기준과 기간",
}
TONES = ("담백", "따뜻", "세련", "활기")


ASK_MAX = 2


class Asked(BaseModel):
    q: str = Field(max_length=100)
    a: str = Field(max_length=300)


class In(BaseModel):
    facts: dict[str, str] = Field(max_length=40)
    asked: list[Asked] = Field(default=[], max_length=ASK_MAX)  # 앞에서 되물은 질문과 대표의 대답
    strengths: list[str] = Field(default=[], max_length=10)
    frame: dict = Field(default={}, max_length=6)
    products: list[str] = Field(default=[], max_length=40)  # 브랜드관에 쓰면 안 되는 제품 이름


def known_facts(inp: In) -> dict[str, str]:
    """적어 둔 사실 + 되묻기에 대한 대답 (대답도 근거로 쓸 수 있음)."""
    return {**inp.facts, **{f"대답 {i + 1}": a.a for i, a in enumerate(inp.asked) if a.a.strip()}}


def _line(x, limit: int, inp: In) -> str:
    t = str(x or "").strip()[:limit]
    if not t or rules.mask(t) != t or rules.bad_line(t, known_facts(inp)):
        return ""
    return "" if any(n and n in t for n in inp.products) else t  # 제품 이름이 든 글은 뺍니다


def need(inp: In) -> list[dict]:
    return [{"name": k, "hint": v} for k, v in OWN.items() if not (inp.facts.get(k) or "").strip()]


def ask_clean(x, inp: In) -> str:
    """되물을 질문 한 개. 두 번 물었거나, 같은 질문이거나, 연락처·제품 이름이 든 질문은 버립니다."""
    q = str(x or "").strip()[:80]
    if not q or len(inp.asked) >= ASK_MAX or q in {a.q for a in inp.asked}:
        return ""
    if rules.mask(q) != q or any(n and n in q for n in inp.products):
        return ""
    return q


def clean(out: dict, inp: In) -> dict:
    known = set(known_facts(inp))
    lines = []
    for x in (out.get("philosophy") or [])[:4]:
        t = _line(x if isinstance(x, str) else "", 60, inp)
        if t:
            lines.append(t)
    hl = []
    for h in (out.get("highlights") or [])[:4]:
        if not isinstance(h, dict):
            continue
        title, body = _line(h.get("title"), 14, inp), _line(h.get("body"), 100, inp)
        ev = [e for e in (h.get("evidence") or []) if e in known][:3]
        if title and body and ev:
            hl.append({"title": title, "body": body, "evidence": ev})
    return {"tagline": _line(out.get("tagline"), MAX_CHARS["tagline"], inp), "intro": _line(out.get("intro"), MAX_CHARS["intro"], inp),
            "philosophy": lines, "highlights": hl, "need": need(inp)}


def by_rule(inp: In) -> dict:
    """AI 없이: 대표가 적은 사실을 이어 붙입니다 (새 말을 지어내지 않음)."""
    f = inp.facts
    name = f.get("브랜드 이름") or f.get("site") or "저희 브랜드"
    parts = [f.get("브랜드 이야기", "").strip(), f"{f['시작한 해']}년부터 안경을 만들고 있습니다." if f.get("시작한 해") else "",
             f"{', '.join(inp.strengths[:3])}을(를) 중요하게 생각합니다." if inp.strengths else ""]
    intro = " ".join(p for p in parts if p)
    return {"draft": {"tagline": _line(f.get("브랜드 한 문장"), 30, inp), "intro": _line(intro or f"{name}입니다.", 500, inp),
                      "philosophy": [], "highlights": [], "need": need(inp)}, "question": ""}


def check(out: dict, inp: In):
    d = out.get("draft") or {}
    return rules.check_rules(d, max_chars=MAX_CHARS, facts=known_facts(inp), allowed={"tone": TONES} if "tone" in d else None)


@register("brand_intro", In, graph="g1", role="maker", max_tool_calls=0, fallback=by_rule, check=check, prompt="brand_intro")
def run(ctx: Ctx, inp: In) -> dict:
    data = rules.mask_all({"facts": inp.facts, "asked": [a.model_dump() for a in inp.asked], "strengths": inp.strengths, "frame": inp.frame})
    out = llm.ask("brand_intro", data, {
        "tagline": "한 줄 (30자 안쪽)", "intro": "소개 글 4~6문장 (500자 안쪽)", "philosophy": ["만드는 생각 한 줄 (60자 안쪽)"],
        "highlights": [{"title": "강점 이름 (14자 안쪽)", "body": "한두 문장 (100자 안쪽)", "evidence": ["facts의 이름"]}],
        "question": "소개가 더 탄탄해지려면 대표에게 꼭 물어야 할 것 한 가지 (80자 안쪽). 충분하면 빈칸",
    })
    ctx.step("llm", tool="brand_intro", input=data, output=out)
    return {"draft": clean(out, inp), "question": ask_clean(out.get("question"), inp)}
