"""안경원 팀 에이전트 (도매몰 화면이 직접 부름, 총괄 AI 없음). 설계: docs/agent/20261215_agent_master_v7.md 1절 B1~B4·B7, 5-6·5-7, 6절.

B1 shop_look    매장 사진 ≤6장 → 분위기·진열 칸·적은 안경 초안 (사진 속 사람은 말하지 않음)
B2 shop_read    매장 자료·글 → 폼 칸(지역, 나이대, 가격대, 중요하게 보는 것). 원문 인용이 맞는 값만
B3 intro_draft  프로필·폼 → 소개글 초안
B4 wishes_chat  이야기 글 → 찾는 안경 전체 + 카드 초안, 질문 한 개 (최대 2번 되물음)
B7 want_photo   안경 사진 ≤3장 → 카드 초안 1장 + visual

규칙: AI가 만든 것은 모두 초안이고 저장하지 않습니다. 사람(안경원)이 화면에서 [맞아요]를 눌러야 저장됩니다. 안경원이 쓴 글은 AI에 넣기 전에 가립니다(X3).
AI가 안 되면 빈 결과(B3만 정해진 문장)로 돌려주고 화면은 직접 입력을 안내합니다.
"""

import base64
import binascii

from pydantic import BaseModel, Field, field_validator

from src.agent import files as docs_files
from src.agent import llm, rules
from src.agent import shop_vocab as v
from src.agent.registry import Ctx, register

CARD_MAX = 6


def _b64(photos: list[str]) -> list[str]:
    for p in photos:
        try:
            base64.b64decode(p, validate=True)
        except (binascii.Error, ValueError):
            raise ValueError("사진이 base64가 아닙니다") from None
    return photos


def _parts(photos: list[str]) -> list[dict]:
    """사진은 크기를 줄이고 위치 정보를 지운 사본만 AI에 보냅니다."""
    return [llm.image_part(docs_files.small_jpeg(base64.b64decode(p), 1024), "image/jpeg") for p in photos]


def _gaps(raw, source: str = "") -> list[dict]:
    """"이런 안경이 적다"를 카드 초안으로 (최대 3장). 종류·모양·림·소재·색 가운데 하나는 있어야 함."""
    out = []
    for g in raw if isinstance(raw, list) else []:
        g = g if isinstance(g, dict) else {}
        s = v.spec(g, source)
        label = v.text(g.get("label"), 40, people=True, brands=True)
        if any(k in s for k in v.CORE) and len(out) < 3:
            out.append({"label": label or "찾는 안경", "spec": s})
    return out


# ---------- B4 이야기로 찾는 안경 ----------
class Asked(BaseModel):
    q: str = Field(max_length=100)
    a: str = Field(default="", max_length=500)


class TalkIn(BaseModel):
    talk: str = Field(min_length=1, max_length=2000)  # 사장님이 말하듯 적은 글 (자료)
    now: dict = Field(default_factory=dict)  # {"overall": {story, spec...}, "cards": [{id, label, spec}]} 지금 저장된 것
    asked: list[Asked] = Field(default_factory=list, max_length=2)  # 앞에서 되물은 질문과 대답


def _now(raw: dict) -> dict:
    """지금 저장된 전체·카드를 AI가 읽을 만큼만 (번호, 이름, 값)."""
    raw = raw if isinstance(raw, dict) else {}
    cards = [{"id": str(c.get("id"))[:40], "label": str(c.get("label") or "")[:40], "spec": c.get("spec") or {}} for c in (raw.get("cards") or [])[:CARD_MAX] if isinstance(c, dict)]
    overall = raw.get("overall") if isinstance(raw.get("overall"), dict) else {}
    return {"overall": {"story": str(overall.get("story") or "")[:300], "spec": overall.get("spec") or {}}, "cards": cards}


SPEC_SHAPE = {"type": [v.TYPES], "shape": [v.SHAPES], "rim": [v.RIMS], "material": [v.MATERIALS], "color": [v.COLORS],
              "weight_max": "무게 상한(g)의 숫자. 글에 숫자가 있을 때만, 없으면 빈칸", "price": "low mid high 중 하나, 모르면 빈칸", "ages": [v.AGES]}
TALK_SHAPE = {
    "overall": {"story": "매장 전체 방향 한두 문장 (글의 말 그대로, 100자 안쪽)", "price": "low mid high 중 하나, 모르면 빈칸", "ages": [v.AGES],
                "moq_max": "최소 주문 상한 숫자. 글에 숫자가 있을 때만", "lead_max": "납기 상한(일) 숫자. 글에 숫자가 있을 때만",
                "sample": "free(무료만) any(유료도 괜찮음) 중 하나, 모르면 빈칸", "avoid": ["피하고 싶은 것 짧은 말"], "note": "그 밖의 말"},
    "cards": [{"match_card_id": "지금 있는 카드를 고칠 때만 그 카드 id, 새 카드면 빈칸", "label": "특징을 짧게 (예: 가벼운 티타늄 반무테)", **SPEC_SHAPE,
               "priority": "1~3 숫자. '제일', '요즘 많이' 같은 말이 있을 때만", "note": "글의 해당 부분"}],
    "question": "되물을 질문 한 개. 없으면 빈칸",
}
ASK_DEFAULT = "그 안경은 안경테인가요, 선글라스인가요? 모양도 알려 주세요."


def talk_clean(out: dict, inp: TalkIn) -> dict:
    source = " ".join([inp.talk, *(a.a for a in inp.asked)])
    ids = {c["id"] for c in _now(inp.now)["cards"]}
    raw_all = out.get("overall") if isinstance(out.get("overall"), dict) else {}
    overall = {"story": v.text(raw_all.get("story"), 300), "spec": v.spec(raw_all, source, overall=True), "note": v.text(raw_all.get("note"), 300)}
    cards, lacking = [], False
    for c in out.get("cards") if isinstance(out.get("cards"), list) else []:
        c = c if isinstance(c, dict) else {}
        s = v.spec(c, source)
        if not (any(k in s for k in v.CORE) or "weight_max" in s):
            lacking = True  # 종류도 모양도 없음: 카드로 만들지 않고 질문으로
            continue
        pri = int(str(c.get("priority")).strip()) if str(c.get("priority") or "").strip() in ("1", "2", "3") else None  # 순위는 글의 숫자가 아니라 AI가 읽은 순서
        mid = str(c.get("match_card_id") or "")
        cards.append({"match_card_id": mid if mid in ids else "", "label": v.text(c.get("label"), 40, brands=True) or "찾는 안경",
                      "spec": s, "priority": pri if pri in (1, 2, 3) else None, "note": v.text(c.get("note"), 300)})
    cards = cards[:CARD_MAX]
    question = "" if len(inp.asked) >= 2 else v.text(out.get("question"), 100)
    if not question and lacking and len(inp.asked) < 2:
        question = ASK_DEFAULT
    if question and len(inp.asked) < 2 and question in {a.q for a in inp.asked}:
        question = ""  # 같은 질문을 되풀이하지 않음
    return {"overall": overall, "cards": cards, "question": question}


def talk_empty(inp: TalkIn) -> dict:
    return {"overall": {"story": "", "spec": {}, "note": ""}, "cards": [], "question": ""}


@register("wishes_chat", TalkIn, graph="g2", role="shop", max_tool_calls=0, fallback=talk_empty, prompt="wishes_chat")
def wishes_chat(ctx: Ctx, inp: TalkIn) -> dict:
    data = rules.mask_all({"talk": inp.talk, "now": _now(inp.now), "asked": [a.model_dump() for a in inp.asked], "values": v.HELP})
    out = llm.ask("wishes_chat", data, TALK_SHAPE)
    ctx.step("llm", tool="wishes_chat", input={"talk_chars": len(inp.talk), "asked": len(inp.asked)}, output=out)
    return talk_clean(out, inp)


# ---------- B7 사진으로 찾는 안경 ----------
class PhotoIn(BaseModel):
    photos: list[str] = Field(min_length=1, max_length=3)  # 안경 하나 또는 진열대 한 칸 (base64, data: 머리말 없이)
    hint: str = Field(default="", max_length=100)

    @field_validator("photos")
    @classmethod
    def _ok(cls, p):
        if any(len(x) > 4_000_000 for x in p):
            raise ValueError("사진이 너무 큽니다")
        return _b64(p)


PHOTO_SHAPE = {
    "glasses": ("yes", "no"),
    "card": {"label": "특징을 짧게 (예: 투명 뿔테 라운드)", "type": [v.TYPES], "shape": [v.SHAPES], "rim": [v.RIMS], "color": [v.COLORS],
             "material_look": "소재의 겉모습 (메탈처럼 보임, 뿔테처럼 보임, 투명)", "note": "다른 점이 있으면 한 줄"},
    "visual": {"shape": "테 모양 (보기 목록의 shape 값)", "rim": "림 (보기 목록의 rim 값)", "palette": ["색 이름"], "thickness": ("thin", "medium", "thick"), "mood": ["분위기 한두 단어"]},
    "unclear": ["잘 안 보여 비운 칸 이름"],
}
EMPTY_PHOTO = {"card": None, "visual": {}, "unclear": []}


def photo_clean(out: dict) -> dict:
    if out.get("glasses") != "yes":
        return dict(EMPTY_PHOTO)
    c = out.get("card") if isinstance(out.get("card"), dict) else {}
    vis = out.get("visual") if isinstance(out.get("visual"), dict) else {}
    s = v.spec(c, "")
    s.pop("price", None)
    s.pop("ages", None)  # 사진으로는 손님층·가격을 알 수 없음
    look = v.text(c.get("material_look"), 20, people=True, brands=True)
    card = {"label": v.text(c.get("label"), 40, people=True, brands=True) or "찾는 안경", "spec": s, "note": v.text(c.get("note"), 100, people=True, brands=True)}
    if not any(k in s for k in v.CORE):
        return dict(EMPTY_PHOTO)
    visual = {"shape": v.one(vis.get("shape"), v.SHAPES), "rim": v.one(vis.get("rim"), v.RIMS), "palette": v.lines(vis.get("palette"), 4, 12, people=True, brands=True),
              "thickness": v.one(vis.get("thickness"), ("thin", "medium", "thick")), "mood": v.lines(vis.get("mood"), 3, 12, people=True, brands=True), "material_look": look}
    return {"card": card, "visual": {k: x for k, x in visual.items() if x}, "unclear": v.lines(out.get("unclear"), 5, 20, people=True)}


@register("want_photo", PhotoIn, graph="g2", role="shop", max_tool_calls=0, fallback=lambda inp: dict(EMPTY_PHOTO), prompt="want_photo")
def want_photo(ctx: Ctx, inp: PhotoIn) -> dict:
    out = llm.ask("want_photo", rules.mask_all({"hint": inp.hint, "values": v.HELP}), PHOTO_SHAPE, parts=_parts(inp.photos))
    ctx.step("llm", tool="want_photo", input={"photos": len(inp.photos)}, output=out)
    return photo_clean(out)


# ---------- B1 매장 사진 읽기 ----------
class LookIn(BaseModel):
    photos: list[str] = Field(min_length=1, max_length=6)  # 매장 사진 (base64)

    @field_validator("photos")
    @classmethod
    def _ok(cls, p):
        if any(len(x) > 4_000_000 for x in p):
            raise ValueError("사진이 너무 큽니다")
        return _b64(p)


LOOK_SHAPE = {
    "glasses": ("yes", "no"),
    "vibe": ["매장 분위기 한두 단어"],
    "display": {"type": [v.TYPES], "shape": [v.SHAPES], "rim": [v.RIMS], "material": [v.MATERIALS], "color": [v.COLORS]},
    "gaps": [{"label": "진열이 적어 보이는 안경 한 줄", "type": [v.TYPES], "shape": [v.SHAPES], "rim": [v.RIMS], "material": [v.MATERIALS], "color": [v.COLORS]}],
    "summary": "진열을 한 문장으로 (60자 안쪽)",
    "unclear": ["잘 안 보여 비운 것"],
}
EMPTY_LOOK = {"vibe": [], "display": {}, "gaps": [], "summary": "", "unclear": []}


def look_clean(out: dict) -> dict:
    if out.get("glasses") != "yes":
        return dict(EMPTY_LOOK)
    disp = out.get("display") if isinstance(out.get("display"), dict) else {}
    display = {k: x for k in v.CORE if (x := v.pick(disp.get(k), v.LISTS[k]))}
    return {"vibe": v.lines(out.get("vibe"), 4, 12, people=True, brands=True), "display": display, "gaps": _gaps(out.get("gaps")),
            "summary": v.text(out.get("summary"), 80, people=True, brands=True), "unclear": v.lines(out.get("unclear"), 5, 20, people=True)}


@register("shop_look", LookIn, graph="g2", role="shop", max_tool_calls=0, fallback=lambda inp: dict(EMPTY_LOOK), prompt="shop_look")
def shop_look(ctx: Ctx, inp: LookIn) -> dict:
    out = llm.ask("shop_look", {"values": v.HELP}, LOOK_SHAPE, parts=_parts(inp.photos))
    ctx.step("llm", tool="shop_look", input={"photos": len(inp.photos)}, output=out)
    return look_clean(out)


# ---------- B2 매장 자료·글 읽기 ----------
class ReadIn(BaseModel):
    text: str = Field(default="", max_length=60_000)  # 올린 파일에서 뽑은 글과 붙여 넣은 글
    parts: list[dict] = Field(default_factory=list, max_length=6)  # 사진·스캔 PDF (AI에 그림으로 보여 줄 것)


FIELDS = ("area", "ages", "price", "style")
READ_SHAPE = {"fields": [{"key": FIELDS, "value": "area는 시·구·동 이름, ages는 young middle senior kids 중 쉼표로, price는 low mid high 중 하나, style은 design fit material price few 중 쉼표로",
                          "quote": "근거가 된 원문 문장 (그대로)"}]}
EMPTY_READ = {"area": "", "ages": [], "price": "", "style": [], "found": []}


def read_clean(out: dict, source: str, has_parts: bool) -> dict:
    res, found = dict(EMPTY_READ), []
    for f in out.get("fields") if isinstance(out.get("fields"), list) else []:
        f = f if isinstance(f, dict) else {}
        key, quote = f.get("key"), str(f.get("quote") or "").strip()
        raw = str(f.get("value") or "")
        if key not in FIELDS or any(x["key"] == key for x in found):
            continue
        value = {"area": lambda: v.text(raw, 40), "ages": lambda: v.pick([x.strip() for x in raw.split(",")], v.AGES, 4),
                 "price": lambda: v.one(raw.strip(), v.PRICES), "style": lambda: v.pick([x.strip() for x in raw.split(",")], v.STYLES, 4)}[key]()
        sure = rules.in_source(quote, source)
        if not value or (not sure and not has_parts):  # 글만 올렸는데 원문에 없으면 지어낸 것
            continue
        res[key] = value
        found.append({"key": key, "value": value, "quote": quote if sure else "", "sure": sure})
    res["found"] = found
    return res


@register("shop_read", ReadIn, graph="g2", role="shop", max_tool_calls=0, fallback=lambda inp: dict(EMPTY_READ), prompt="shop_read")
def shop_read(ctx: Ctx, inp: ReadIn) -> dict:
    source = rules.mask(inp.text)
    out = llm.ask("shop_read", {"text": source}, READ_SHAPE, parts=inp.parts)
    ctx.step("llm", tool="shop_read", input={"chars": len(source), "parts": len(inp.parts)}, output=out)
    return read_clean(out, source, bool(inp.parts))


# ---------- B3 소개글 초안 ----------
ASK_MAX = 2


def ask_q(x, asked) -> str:
    """되물을 질문 한 개. 두 번 물었거나, 같은 질문이거나, 연락처가 든 질문은 버립니다."""
    q = str(x or "").strip()[:80]
    if not q or len(asked) >= ASK_MAX or q in {a.q for a in asked} or rules.mask(q) != q or "@" in q:
        return ""
    return q


class IntroIn(BaseModel):
    area: str = Field(default="", max_length=60)
    ages: list[str] = Field(default_factory=list, max_length=4)
    price: str = Field(default="", max_length=10)
    style: list[str] = Field(default_factory=list, max_length=5)  # 안경원 웹 선택지 5개(auth.js STYLES)를 다 골라도 통과
    vibe: list[str] = Field(default_factory=list, max_length=4)  # B1이 읽은 분위기 (확정한 것)
    wants: list[str] = Field(default_factory=list, max_length=6)  # 찾는 안경 카드 이름
    asked: list[Asked] = Field(default_factory=list, max_length=ASK_MAX)  # 앞에서 되물은 질문과 사장님의 대답


AGE_TEXT = {"young": "20~30대", "middle": "40~50대", "senior": "60대 이상", "kids": "어린이·학생"}
STYLE_TEXT = {"design": "디자인", "fit": "착용감", "material": "소재", "price": "가격", "few": "한정 생산"}
PRICE_TEXT = {"low": "10만 원 아래", "mid": "10만~20만 원", "high": "20만 원 넘게"}


def intro_facts(inp: IntroIn) -> dict:
    return {"지역": v.text(inp.area, 60), "손님 나이대": [AGE_TEXT[x] for x in v.pick(inp.ages, v.AGES)], "가격대": PRICE_TEXT.get(inp.price, ""),
            "중요하게 보는 것": [STYLE_TEXT[x] for x in v.pick(inp.style, v.STYLES)], "분위기": v.lines(inp.vibe, 4, 12), "찾는 안경": v.lines(inp.wants, 6, 40),
            **({"사장님 대답": [a.a[:300] for a in inp.asked if a.a.strip()]} if any(a.a.strip() for a in inp.asked) else {})}


def intro_by_rule(inp: IntroIn) -> dict:
    f = intro_facts(inp)
    first = " ".join(x for x in [f"{f['지역']}에서" if f["지역"] else "", f"{', '.join(f['손님 나이대'])} 손님이 많은" if f["손님 나이대"] else "", "안경원입니다."] if x)
    second = f"{', '.join(f['중요하게 보는 것'])}을(를) 중요하게 봅니다." if f["중요하게 보는 것"] else ""
    text = " ".join(x for x in (first, second) if x)
    return {"intro": text[:200] if len(text) > len("안경원입니다.") else "", "question": ""}


def intro_check(out: dict, inp: IntroIn):
    t = str(out.get("intro") or "")
    facts = {"f": str(intro_facts(inp))}
    problems = []
    if not t.strip():
        problems.append(rules.Problem("empty", "intro", "비어 있음"))
    if len(t) > 200:
        problems.append(rules.Problem("too_long", "intro", f"{len(t)}자 (최대 200자)"))
    if rules.mask(t) != t or "@" in t:
        problems.append(rules.Problem("contact", "intro", "연락처가 들어 있음"))
    if why := rules.bad_line(t, facts):
        problems.append(rules.Problem("claim", "intro", why))
    return problems


@register("intro_draft", IntroIn, graph="g2", role="shop", max_tool_calls=0, fallback=intro_by_rule, check=intro_check, prompt="intro_draft")
def intro_draft(ctx: Ctx, inp: IntroIn) -> dict:
    out = llm.ask("intro_draft", {"facts": rules.mask_all(intro_facts(inp)), "problems": [p.text() for p in ctx.problems]}, {"intro": "매장 소개 한두 문장 (180자 안쪽)", "question": "소개가 더 정확해지려면 사장님께 꼭 물어야 할 것 한 가지 (80자 안쪽). 충분하면 빈칸"})
    ctx.step("llm", tool="intro_draft", input=intro_facts(inp), output=out)
    return {"intro": str(out.get("intro") or "").strip(), "question": ask_q(out.get("question"), inp.asked)}
