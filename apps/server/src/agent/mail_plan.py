"""C3 mail_plan: 안경원마다 맞춤 메일 초안을 만든다 (안경원별 병렬). 설계: docs/agent/20261215_agent_master_v7.md 1절 C3, 3-3, 3-5, 10절 11단계.

나누는 일
- 코드(plan_sections): **카드마다 한 구역** "찾으시는 ○○에는 A, B". 카드 이름은 안경원이 붙인 말 그대로. 카드마다 맞음(fit_by_want)이 MIN_FIT 이상인
  제품을 PER_CARD개까지 고릅니다. **맞는 제품이 없는 카드는 구역을 만들지 않고 뺍니다.** 구역이 하나도 없으면 그 안경원에는 초안을 만들지 않습니다.
  이미 보낸 제품(proposals)은 뺍니다. 카드가 없는 안경원은 전체를 카드 1장처럼 ("찾으시는 안경").
- AI(prompts/mail_plan.md): 제목, 인사 한두 문장, 구역마다 이유 한 줄, 맺음. 제품·카드·숫자를 고르거나 지어내지 않습니다 (코드가 고른 것만 풀어 씀).
- 코드(render): 제목 줄·제품 사진·구역 모양은 코드가 조립합니다 (사진 주소는 공개 주소만, 스크립트 없음). 안경원 이름·연락처는 AI 입력에 없습니다.
- AI가 안 되면 이유 없는 짧은 기본 글(source=fallback)로 대신합니다.

초안은 proposal_drafts에 저장되고, 그룹 한 번에 승인한 뒤에 보냅니다 (promo.py).
"""

import html
import re

from pydantic import BaseModel, Field

from src.agent import llm, rules
from src.agent.registry import Ctx, register

MIN_FIT = 60  # 카드에 이만큼 맞아야 그 구역에 들어감 [가설]
PER_CARD = 2  # 카드마다 제품 수
MAX_CARDS = 6
MAX_CHARS = {"subject": 60, "intro": 120, "closing": 100, "why": 70}
ALL_CARD = "all"


class Prod(BaseModel):
    id: str = Field(max_length=60)
    name: str = Field(default="", max_length=80)
    facts: dict[str, str] = Field(default_factory=dict, max_length=20)  # {"소재": "티타늄", "무게": "14g"} 화면에 있는 값만
    image: str = Field(default="", max_length=400)  # 공개 주소(https) 또는 빈 글


class Section(BaseModel):
    want_id: str = Field(max_length=60)
    label: str = Field(default="", max_length=40)
    products: list[Prod] = Field(min_length=1, max_length=PER_CARD)


class In(BaseModel):
    brand: str = Field(default="", max_length=60)
    shop_id: str = Field(max_length=60)
    sections: list[Section] = Field(min_length=1, max_length=MAX_CARDS)
    catalog_link: str = Field(default="", max_length=20000)  # 웹 카탈로그 링크 (PDF로 저장·인쇄 단추가 있는 쪽)


def plan_sections(wants: list[dict], matches: list[dict], products: dict[str, Prod], sent: set[str]) -> list[Section]:
    """한 안경원의 구역 목록. wants=그 안경원의 찾는 안경 카드, matches=그 안경원의 저장된 점수 줄, sent=이미 보낸 제품 번호."""
    cards = sorted((w for w in wants if str(w.get("label") or "").strip()), key=lambda w: (w.get("priority") or 9))[:MAX_CARDS]
    fits: dict[str, dict[str, int]] = {}  # want_id -> product_id -> fit
    for m in matches:
        pid = str(m.get("product_id"))
        if pid not in products or pid in sent:
            continue
        for f in m.get("fit_by_want") or []:
            try:
                fits.setdefault(str(f.get("want_id")), {})[pid] = int(f.get("fit"))
            except (TypeError, ValueError):
                continue
        if not cards and m.get("final") is not None:  # 카드가 없으면 전체 점수를 카드 1장처럼
            fits.setdefault(ALL_CARD, {})[pid] = int(m["final"])
    if not cards:
        cards = [{"id": ALL_CARD, "label": "안경"}] if fits.get(ALL_CARD) else []
    out: list[Section] = []
    for c in cards:
        best = sorted(((f, pid) for pid, f in fits.get(str(c["id"]), {}).items() if f >= MIN_FIT), key=lambda t: (-t[0], t[1]))[:PER_CARD]
        if best:  # 맞는 제품이 없는 카드는 뺌
            out.append(Section(want_id=str(c["id"]), label=str(c["label"]).strip()[:40], products=[products[pid] for _, pid in best]))
    return out


def head(s: Section) -> str:
    """구역 제목: 안경원이 붙인 카드 이름을 그대로 씀."""
    return f"찾으시는 {s.label}에는 {', '.join(p.name for p in s.products)}"


def _line(x, limit: int, known: dict) -> str:
    text = str(x or "").strip()[:limit]
    return "" if not text or rules.mask(text) != text or "@" in text or rules.bad_line(text, known) else text


def known_of(inp: In) -> dict:
    k = {"브랜드": inp.brand}
    for s in inp.sections:
        k[f"카드 {s.want_id}"] = s.label
        for p in s.products:
            k[f"{p.id} 이름"] = p.name
            k.update({f"{p.id} {a}": b for a, b in p.facts.items()})
    return k


def by_rule(inp: In) -> dict:
    first = inp.sections[0].products[0].name
    return {"plan": {"subject": f"{inp.brand} {first} 소개"[:MAX_CHARS["subject"]].strip(), "intro": f"안녕하세요. {inp.brand}입니다."[:MAX_CHARS["intro"]],
                     "whys": {}, "closing": "회신 주시면 샘플과 거래 조건을 안내드리겠습니다."}}


def clean(out: dict, inp: In) -> dict:
    known = known_of(inp)
    ids = {s.want_id for s in inp.sections}
    whys: dict[str, str] = {}
    for w in out.get("whys") if isinstance(out.get("whys"), list) else []:
        wid = str((w or {}).get("want_id"))
        if wid in ids and wid not in whys and (t := _line((w or {}).get("why"), MAX_CHARS["why"], known)):
            whys[wid] = t
    plan = {"subject": _line(out.get("subject"), MAX_CHARS["subject"], known), "intro": _line(out.get("intro"), MAX_CHARS["intro"], known),
            "whys": whys, "closing": _line(out.get("closing"), MAX_CHARS["closing"], known)}
    base = by_rule(inp)["plan"]
    return {k: (v or base[k]) if k != "whys" else v for k, v in plan.items()}


def check(out: dict, inp: In):
    plan = out.get("plan") or {}
    problems = rules.check_rules({k: plan.get(k, "") for k in MAX_CHARS if k != "why"}, max_chars=MAX_CHARS, facts=known_of(inp))
    for wid, why in (plan.get("whys") or {}).items():
        if len(why) > MAX_CHARS["why"]:
            problems.append(rules.Problem("too_long", f"whys.{wid}", f"{len(why)}자"))
    if not plan.get("subject"):
        problems.append(rules.Problem("empty", "subject", "제목이 없음"))
    return problems


@register("mail_plan", In, graph="g3", role="maker", max_tool_calls=0, fallback=by_rule, check=check, prompt="mail_plan")
def run(ctx: Ctx, inp: In) -> dict:
    data = rules.mask_all({"brand": inp.brand, "sections": [{"want_id": s.want_id, "label": s.label, "products": [{"name": p.name, "facts": p.facts} for p in s.products]} for s in inp.sections]})
    out = llm.ask("mail_plan", data, {"subject": "제목 한 줄 (60자 안쪽)", "intro": "인사 한두 문장 (120자 안쪽)",
                                       "whys": [{"want_id": "sections의 want_id", "why": "그 구역 제품이 그 카드에 맞는 이유 한 줄 (70자 안쪽)"}], "closing": "맺음 한 문장 (100자 안쪽)"})
    ctx.step("llm", tool="mail_plan", input={"sections": len(inp.sections)}, output=out)
    return {"plan": clean(out, inp)}


# ---- 조립: 코드만 (AI 글은 칸에 넣을 뿐) --------------------------------------------------

PUBLIC = re.compile(r"^https://[^\s\"'<>]+$")  # 공개 https 주소만 (localhost·사설 주소·data: 는 메일에서 안 보임, T5-04)
PRIVATE = re.compile(r"^https://(localhost|127\.|10\.|192\.168\.|0\.0\.0\.0|\[::1\])", re.I)


def public_url(u: str) -> str:
    return u if PUBLIC.match(u or "") and not PRIVATE.match(u) else ""


def _img(p: Prod) -> str:
    u = public_url(p.image)
    return (f'<img src="{html.escape(u)}" alt="{html.escape(p.name)}" width="240" '
            'style="display:block;width:100%;max-width:240px;height:auto;border:0;border-radius:6px">') if u else ""


def _cell(p: Prod) -> str:
    e = html.escape
    facts = "".join(f'<p style="margin:0;font-size:13px;color:#7a746c">{e(a)} {e(b)}</p>' for a, b in list(p.facts.items())[:3])
    return f'<td style="padding:6px 8px 6px 0;vertical-align:top;width:50%">{_img(p)}<p style="margin:6px 0 0;font-size:14px;font-weight:700">{e(p.name)}</p>{facts}</td>'


def render(inp: In, plan: dict) -> dict:
    """메일 본문 HTML(표 기반, 스타일 인라인, 스크립트 없음)과 글자 본문을 만듭니다."""
    e = html.escape
    font = "font-family:'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;"
    parts, text = [], [plan["intro"], ""]
    for s in inp.sections:
        why = plan["whys"].get(s.want_id, "")
        why_html = f'<p style="margin:0 0 8px;font-size:14px;line-height:1.6">{e(why)}</p>' if why else ""
        parts.append(f'<tr><td style="padding:14px 24px;border-top:1px solid #e6e2dc"><p style="margin:0 0 6px;font-size:16px;font-weight:800">{e(head(s))}</p>'
                     f'{why_html}<table role="presentation" style="border-collapse:collapse"><tr>{"".join(_cell(p) for p in s.products)}</tr></table></td></tr>')
        text += [head(s)] + ([why] if why else []) + [f"- {p.name}" for p in s.products] + [""]
    link = inp.catalog_link if inp.catalog_link.startswith("https://") else ""
    if link:
        parts.append(f'<tr><td style="padding:14px 24px;border-top:1px solid #e6e2dc;font-size:14px">카탈로그 한 권: <a href="{e(link)}" style="color:#1f1f1f">웹에서 보기</a> (PDF로 저장·인쇄 단추가 있습니다)</td></tr>')
        text += [f"카탈로그: {link}", ""]
    text.append(plan["closing"])
    body = (f'<div style="max-width:600px;margin:0 auto;{font}"><table role="presentation" width="600" style="width:100%;max-width:600px;border-collapse:collapse;border:1px solid #e6e2dc;background:#ffffff;color:#1f1f1f">'
            f'<tr><td style="padding:22px 24px;font-size:15px;line-height:1.7">{e(plan["intro"])}</td></tr>{"".join(parts)}'
            f'<tr><td style="padding:16px 24px;border-top:1px solid #e6e2dc;font-size:14px;line-height:1.7">{e(plan["closing"])}<br><b>{e(inp.brand)}</b></td></tr></table></div>')
    return {"subject": plan["subject"], "body_text": "\n".join(text)[:4000], "body_html": body}
