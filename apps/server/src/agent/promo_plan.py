"""A5 promo_plan: 브랜드 공통 틀(A4)과 제품 사실·사진 분석(A3)으로 상세페이지·카탈로그 홍보 기획안을 만든다.
설계: docs/agent/20261215_agent_master_v7.md 1절 A5, 3-1, 3-5. 기획안은 카피(A6)·디자인(A7)·이미지(A8)가 함께 읽는다.

카탈로그(kind=catalog)는 상세페이지와 같은 길을 타되 입력에 그룹(group)이 들어옵니다. 그룹의 **주 카드**(안경원들이 가장 많이 찾는 카드)가
카탈로그의 메시지가 됩니다: message에 주 카드 이름이 들어 있어야 하고, 아니면 한 번 다시 돈 뒤 규칙(주 카드 이름 + "찾는 매장에")으로 대신합니다.

v7은 "도구" 에이전트로 적었지만, 입력(사실·틀·분석)은 화면이 이미 갖고 있어 코드가 모아 넘기는 판단 방식으로 만들었다
(F0 틀의 max_tool_calls=0). 저장은 승인(올리기) 때 promo_briefs로. 지금은 상세페이지(detail)만, 카탈로그는 10단계.
AI가 안 되면 정해진 구역 순서만 담은 기본 기획안으로 대신한다.

되묻기(상세페이지만): 사실이 모자라 메시지·근거를 못 정할 때 기획안과 함께 질문 한 개를 돌려준다 (최대 2번, 같은 질문은 되풀이하지 않음).
대표의 대답은 facts처럼 근거("대답 1", "대답 2")가 되어 다시 기획할 때 반영된다. 카탈로그는 그룹이 정해져 있어 묻지 않는다.

대화 창에 적은 말(said): 질문이 떠 있는 동안 대표가 아무 말이나 적으면 AI가 읽고, 새 사실이면 한 줄로 정리한 learned를 돌려준다
(화면이 그것을 대답으로 저장해 기획·글을 다시 쓴다). 글 고치기 같은 요청이면 learned는 빈칸이고 화면이 평소처럼 고친다.
"""

from typing import Literal

from pydantic import BaseModel, Field

from src.agent import llm, rules
from src.agent.registry import Ctx, register

SECTIONS = ("hero", "features", "detail", "wear", "spec", "story", "supply")
VIEWS = ("front", "a45", "side", "zoom", "wear")
# 착용샷 모델과 배경 (화면 ai.js의 MODELS·SCENES와 같아야 합니다). 모델 번호: 1·2 20대, 3·4 30대, 5 40대, 6 60대, 7·8 10대(7 여, 8 남)
WEAR_MAX = 6  # 한 번에 정하는 착용 사진 수의 위쪽 한계 (화면 detail.js MAX_EXTRA=10 안에서, 편집숍·패션은 여러 장이 필요)
WEAR_MODELS = ("1", "2", "3", "4", "5", "6", "7", "8")
WEAR_SCENES = ("studio", "beige", "sky", "dark", "white", "cafe", "street", "office")
MAX_CHARS = {"message": 80, "angle": 40}
DEFAULT_SECTIONS = ["hero", "features", "detail", "spec", "story"]
CATALOG_SECTIONS = ("cover", "brand", "goods", "wear", "compare", "end")  # 카탈로그 쪽 구성 (인쇄용 catalog_tpl.js의 표지·브랜드 소개·제품·한눈에 비교·마지막)
CATALOG_DEFAULT = ["cover", "brand", "goods", "compare", "end"]


ASK_MAX = 2


class Asked(BaseModel):
    q: str = Field(max_length=100)
    a: str = Field(max_length=300)


class In(BaseModel):
    facts: dict[str, str] = Field(max_length=40)
    asked: list[Asked] = Field(default=[], max_length=ASK_MAX)  # 앞에서 되물은 질문과 대표의 대답
    said: str = Field(default="", max_length=300)  # 질문이 떠 있는 동안 대화 창에 적은 말 (답일 수도, 수정 요청일 수도 있음)
    frame: dict = Field(default={}, max_length=6)  # A4 결과
    analysis: dict = Field(default={}, max_length=12)  # A3 결과
    strengths: list[str] = Field(default=[], max_length=10)
    kind: Literal["detail", "catalog"] = "detail"
    group: dict = Field(default={}, max_length=8)  # 카탈로그: {label, trait, lead_card: {label, summary}, products: [제품 이름]}. 상세페이지: 보낼 그룹을 골랐을 때만 {label, trait}


def known_facts(inp: "In") -> dict[str, str]:
    """제품 사실 + 되묻기에 대한 대답 (대답도 근거로 쓸 수 있음)."""
    said = {"말": inp.said} if inp.said.strip() else {}
    return {**inp.facts, **{f"대답 {i + 1}": a.a for i, a in enumerate(inp.asked) if a.a.strip()}, **said}


def ask_clean(x, inp: "In") -> str:
    """되물을 질문 한 개. 카탈로그이거나, 두 번 물었거나, 같은 질문이거나, 연락처가 든 질문은 버립니다."""
    q = str(x or "").strip()[:80]
    if inp.kind != "detail" or inp.said.strip() or not q or len(inp.asked) >= ASK_MAX or q in {a.q for a in inp.asked} or rules.mask(q) != q:
        return ""
    return q


def learned_clean(x, inp: "In") -> str:
    """대표가 적은 말에서 새 사실을 한 줄로 정리한 것. 말이 없거나 연락처·모르는 숫자가 든 줄은 버립니다."""
    return _line(x, 100, known_facts(inp)) if inp.said.strip() and inp.kind == "detail" else ""


def lead_label(inp: "In") -> str:
    return str(((inp.group or {}).get("lead_card") or {}).get("label") or "").strip()[:40]


def sections_of(inp: "In") -> tuple[tuple, list]:
    return (CATALOG_SECTIONS, CATALOG_DEFAULT) if inp.kind == "catalog" else (SECTIONS, DEFAULT_SECTIONS)


def _line(x, limit: int, facts: dict[str, str]) -> str:
    text = str(x or "").strip()[:limit]
    return "" if not text or rules.mask(text) != text or rules.bad_line(text, facts) else text


def clean(out: dict, inp: In) -> dict:
    """AI 답을 정해진 칸·값으로만 정리. 근거 없는 proof, 보기 밖의 구역·사진 종류, 숫자·과장·연락처는 버립니다."""
    facts = known_facts(inp)
    proof = []
    for p in out.get("proof") or []:
        ev = [e for e in dict.fromkeys(p.get("evidence") or []) if e in facts]
        point = _line(p.get("point"), 30, facts)
        if point and ev:
            proof.append({"point": point, "evidence": ev})
    allowed, default = sections_of(inp)
    sections = [s for s in dict.fromkeys(out.get("sections") or []) if s in allowed][:7]
    if len(sections) < 3:
        sections = list(default)
    needs = []
    for n in out.get("image_needs") or []:
        view, why = n.get("view"), _line(n.get("why"), 30, facts)
        if view in VIEWS and view not in [x["view"] for x in needs]:
            needs.append({"view": view, "why": why})
    wear_shots = []
    for n in out.get("wear_shots") or []:
        model, scene = str(n.get("model") or ""), str(n.get("scene") or "")
        if model in WEAR_MODELS:
            wear_shots.append({"model": model, "scene": scene if scene in WEAR_SCENES else "", "why": _line(n.get("why"), 30, facts)})
    return {
        "wear_shots": wear_shots[:WEAR_MAX],
        "kind": inp.kind, "message": _line(out.get("message"), MAX_CHARS["message"], facts),
        "angle": _line(out.get("angle"), MAX_CHARS["angle"], facts), "proof": proof[:4], "sections": sections,
        "avoid": [t for t in (_line(x, 30, {}) for x in out.get("avoid") or []) if t][:3], "image_needs": needs[:4],
    }


def by_rule(inp: In) -> dict:
    label = lead_label(inp)
    message = f"{label}를 찾는 매장에" if inp.kind == "catalog" and label else ""
    return {"brief": {"kind": inp.kind, "message": message, "angle": "", "proof": [], "sections": list(sections_of(inp)[1]), "avoid": [], "image_needs": [], "wear_shots": []}, "question": "", "learned": ""}


def check(out: dict, inp: In):
    b = out.get("brief") or {}
    problems = rules.check_rules(b, max_chars=MAX_CHARS, facts=known_facts(inp), allowed={"sections": sections_of(inp)[0]})
    if inp.kind == "catalog" and lead_label(inp) and lead_label(inp) not in (b.get("message") or ""):
        problems.append(rules.Problem("lead_missing", "message", "카탈로그 메시지에 그룹의 주 카드 이름이 들어가야 함"))
    if not 3 <= len(b.get("sections") or []) <= 7:
        problems.append(rules.Problem("bad_count", "sections", "구역은 3~7개"))
    for i, p in enumerate(b.get("proof") or []):
        if not p.get("evidence"):
            problems.append(rules.Problem("no_evidence", f"proof[{i}]", "근거가 없음"))
    return problems


@register("promo_plan", In, graph="g1", role="maker", max_tool_calls=0, fallback=by_rule, check=check, prompt="promo_plan")
def run(ctx: Ctx, inp: In) -> dict:
    data = rules.mask_all({"facts": inp.facts, **({"asked": [a.model_dump() for a in inp.asked]} if inp.asked else {}), **({"said": inp.said} if inp.said.strip() else {}), "frame": inp.frame, "analysis": inp.analysis, "strengths": inp.strengths, "kind": inp.kind, **({"group": inp.group} if inp.group else {})})
    out = llm.ask("promo_plan", data, {
        "message": "핵심 메시지 한 줄 (80자 안쪽)", "angle": "첫 화면에서 보여 줄 한 가지 (40자 안쪽)",
        "proof": [{"point": "근거 한 줄 (30자 안쪽)", "evidence": ["facts의 이름"]}],
        "sections": [sections_of(inp)[0]], "avoid": ["넣지 말 것"], "image_needs": [{"view": VIEWS, "why": "이유 (30자 안쪽)"}],
        "wear_shots": [{"model": WEAR_MODELS, "scene": WEAR_SCENES, "why": "이 모델과 배경을 고른 이유 (30자 안쪽)"}],
        **({"learned": "said가 새 사실이면 한 줄로 정리 (100자 안쪽), 글 수정 요청이거나 사실이 아니면 빈칸"} if inp.said.strip() else {}),
        **({"question": "기획을 더 정확히 하려고 대표에게 꼭 물어야 할 것 한 가지 (80자 안쪽). 충분하면 빈칸"} if inp.kind == "detail" else {}),
    })
    ctx.step("llm", tool="promo_plan", input=data, output=out)
    return {"brief": clean(out, inp), "question": ask_clean(out.get("question"), inp), "learned": learned_clean(out.get("learned"), inp)}
