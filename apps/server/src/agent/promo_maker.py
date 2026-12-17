"""홍보물 만들기 (상세페이지·카탈로그 공통). 설계: docs/agent/20261217_ai_design_docs_v2.html TOOL-02.

흐름
  1) 지휘자(promo_director AI)가 그룹·제품 사실을 보고 필요한 알아보기 도구(search_brand·search_refs·get_group)를 스스로 불러 자료를 모읍니다 (최대 MAX_ROUNDS번).
     그리고 받는 사람(audience)·디자인 방향(direction)·참고 검색어·착샷 계획을 정합니다.
  2) 홍보 기획안(promo_plan 에이전트)이 구역·메시지·근거를 정합니다 (코드 검사 포함).
  3) 세 갈래를 **동시에** 돌립니다: 글(카피 → 문구 확인) · 디자인(참고자료로 처음부터 → 페이지 확인) · 착샷(안경 사진이 있고 계획에 있을 때).
     한 갈래가 실패해도 다른 갈래 결과는 남기고, 실패한 갈래만 lanes에 이유를 적습니다.
  4) 비평 AI가 합친 결과를 보고 점수·고칠 점을 냅니다. 점수가 낮으면 해당 갈래만 한 번 다시 돕니다 (REVISE번).
승인·저장은 이 에이전트가 하지 않습니다 (저장은 부르는 쪽, 승인은 사람).

카탈로그의 디자인은 웹의 인쇄 틀(catalog_tpl.js)이 정해져 있어 틀·색·구성 순서를 새로 정하는 데까지만 합니다 (HTML을 새로 짜지 않음).
"""

import base64
import contextvars
import logging
from concurrent.futures import ThreadPoolExecutor
from typing import Literal

from pydantic import BaseModel, Field

from src.agent import llm, promo_plan, registry, rules, tasks, tools
from src.agent.registry import Ctx, register

log = logging.getLogger("uvicorn.error")

MAX_ROUNDS = 3  # 지휘자가 도구를 부르는 최대 왕복 [임시값]
REVISE = 1  # 비평 점수가 낮을 때 다시 도는 횟수 [임시값]
PASS_SCORE = 70  # 이 점수 아래면 다시 [가설]
MAX_WEAR = 2
READ_TOOLS = {"search_brand", "search_refs", "get_group"}


class In(BaseModel):
    kind: Literal["detail", "catalog"] = "detail"
    facts: dict[str, str] = Field(default_factory=dict, max_length=40)  # 확인된 제품·브랜드 사실 (근거 이름 → 값)
    brand: dict[str, str] = Field(default_factory=dict, max_length=20)
    products: list[dict] = Field(default_factory=list, max_length=12)  # 카탈로그: 담을 제품들 {이름, 소재 ...}. 상세페이지: 그 제품 하나
    group: dict = Field(default_factory=dict, max_length=9)  # {label, trait, lead_card, products, inner(카탈로그 글 AI에 줄 group)}
    shop: dict = Field(default_factory=dict, max_length=12)  # 상세페이지: 보낼 판매처 종류 (이름·연락처 없음)
    note: str = Field(default="", max_length=300)
    now: dict | None = None
    frame: dict = Field(default_factory=dict, max_length=6)
    analysis: dict = Field(default_factory=dict, max_length=12)
    photo: str = Field(default="", max_length=14_000_000)  # 디자인 참고 사진 (base64)
    glasses: str = Field(default="", max_length=14_000_000)  # 착샷 원본 안경 사진 (base64). 없으면 착샷 갈래는 쉼
    screenshot: str = Field(default="", max_length=14_000_000)  # 비평 AI에게 보일 화면 (웹이 캡처한 base64, 선택)
    revise: int = Field(default=REVISE, ge=0, le=2)


def _b64(x: str) -> bytes | None:
    try:
        return base64.b64decode(x, validate=True) if x else None
    except ValueError:
        return None


# ---- 지휘자 ----------------------------------------------------------------------------

DIRECTOR_SHAPE = {
    "calls": [{"tool": tuple(sorted(READ_TOOLS)), "query": "찾을 내용 (search_brand·search_refs일 때)", "k": "개수 (숫자 글자, 선택)"}],
    "done": bool,
    "audience": "받는 사람 한 문장 (done일 때만)", "direction": "디자인 방향 한두 문장 (done일 때만)",
    "ref_query": "참고자료 검색어 (done일 때만)", "note": "글·디자인에게 줄 추가 지시 한 문장 (없으면 빈칸)",
    "wear": [{"model": "1~8", "scene": "studio beige sky dark white cafe street office 중 하나"}],
}


def direct(inp: In, box: tools.Toolbox, ctx: Ctx) -> dict:
    """지휘자 반복: 필요한 알아보기 도구를 부르고, 충분하면 계획을 냅니다. AI가 안 되면 규칙 계획."""
    found: list[dict] = []
    plan: dict = {}
    for rnd in range(1, MAX_ROUNDS + 1):
        data = rules.mask_all({"kind": inp.kind, "facts": inp.facts, "group": inp.group, "tools": tools.catalog_for_planner(READ_TOOLS),
                               "found": found, "round": rnd, "has_photo": bool(inp.glasses)})
        out = llm.ask("promo_director", data, DIRECTOR_SHAPE, smart=True)
        ctx.step("llm", tool="promo_director", input={"round": rnd}, output=out)
        last = rnd == MAX_ROUNDS
        for c in [] if (out.get("done") or last) and not out.get("calls") else (out.get("calls") or [])[:3]:
            name = str(c.get("tool"))
            if name not in READ_TOOLS:
                continue
            args = {"search_brand": {"query": str(c.get("query") or ""), "k": str(c.get("k") or "3")},
                    "search_refs": {"query": str(c.get("query") or ""), "kind": "catalog" if inp.kind == "catalog" else "page"}}.get(name, {})
            try:
                got = box.call(name, args)
            except tools.ToolError as e:
                got = {"ok": False, "error": str(e)}
            found.append({"tool": name, "args": args, "result": got})
            if name == "search_brand":  # 찾은 조각은 나중에 근거 이름을 붙여 사실에 더함
                keep = box.ctx.setdefault("found_chunks", [])
                keep += [f"{ch['source']}: {ch['text']}"[:300] for ch in got.get("chunks", []) if len(keep) < 5]
        if out.get("done") or last:
            plan = out
            break
    return clean_plan(plan, inp)


def clean_plan(out: dict, inp: In) -> dict:
    wear = []
    for w in (out.get("wear") or [])[:MAX_WEAR] if inp.glasses else []:
        model, scene = str(w.get("model") or ""), str(w.get("scene") or "")
        if model in promo_plan.WEAR_MODELS:
            wear.append({"model": model, "scene": scene if scene in promo_plan.WEAR_SCENES else "studio"})
    line = lambda x, n: (t if (t := rules.mask(str(x or "").strip()[:n])) and not rules.bad_line(t, {}) else "")
    return {"audience": line(out.get("audience"), 80), "direction": line(out.get("direction"), 200),
            "ref_query": str(out.get("ref_query") or "")[:60], "note": line(out.get("note"), 120), "wear": wear}


def rule_plan(inp: In) -> dict:
    return {"audience": "", "direction": "", "ref_query": "", "note": "", "wear": []}


# ---- 갈래 ------------------------------------------------------------------------------

def lane_copy(inp: In, brief: dict, plan: dict, fix: str = "") -> dict:
    note = " ".join(x for x in (inp.note, plan.get("note"), fix) if x)[:300]
    if inp.kind == "catalog":
        text = tasks.catalog(inp.brand, [{k: str(v) for k, v in p.items()} for p in inp.products], note, brief=brief, group=inp.group.get("inner") or None, part="text")
        return {"copy": {k: text[k] for k in ("collection", "intro", "brand_line", "features", "wear", "lines")}, "dropped": text["dropped"], "checked": text["checked"]}
    return tasks.copy(inp.facts, inp.shop, inp.now, note, brief=brief, frame=inp.frame)


def lane_design(inp: In, brief: dict, plan: dict, box: tools.Toolbox, fix: str = "") -> dict:
    note = " ".join(x for x in (inp.note, fix) if x)[:300]
    photo = _b64(inp.photo)
    direction = plan.get("direction") or ""
    if inp.kind == "catalog":
        b = {**brief, "direction": direction}
        prods = [{k: str(v) for k, v in p.items()} for p in inp.products]
        if "refs" not in box.ctx:
            box.ctx["refs"] = box.call("search_refs", {"query": plan.get("ref_query") or direction or "깔끔한 제품 소개", "kind": "page"}) if "search_refs" in box.allowed else {"refs": []}
        try:  # 틀 없이 처음부터 새로 설계. 못 쓰는 답이면 예전 틀 방식으로 대신 (반쪽 카탈로그를 막음)
            got = tasks.catalog_fresh(inp.brand, prods, note, photo=photo, brief=b, refs=box.ctx["refs"].get("refs", []))
            return {**got, "dropped": [], "checked": True}
        except llm.AIError:
            text = tasks.catalog(inp.brand, prods, note, photo=photo, brief=b, part="design")
            return {"design": text["design"], "dropped": [], "checked": True, "fallback": "틀로 대신함"}
    if "refs" not in box.ctx:  # 다시 돌 때는 찾아 둔 참고자료를 그대로 (같은 인자로 도구를 두 번 부를 수 없음)
        box.ctx["refs"] = box.call("search_refs", {"query": plan.get("ref_query") or direction or "깔끔한 제품 소개", "kind": "page"}) if "search_refs" in box.allowed else {"refs": []}
    refs = box.ctx["refs"]
    out = tasks.design(inp.facts, inp.shop, note, inp.now, photo=photo, brief=brief, frame=inp.frame, analysis=inp.analysis,
                       fresh={"direction": direction, "refs": refs.get("refs", [])})
    chk = box.call("check_page", {"css": out["css"], "html": out["html"]}) if out.get("html") else {"pass": True}
    if not chk.get("pass"):  # 이미 tasks.design이 거르지만 한 번 더 (도구 기록용). 걸리면 색·글꼴만
        out["css"], out["html"] = "", ""
    return out


def lane_wear(inp: In, plan: dict, box: tools.Toolbox) -> list[dict]:
    shots = []
    for w in plan.get("wear") or []:
        try:
            got = box.call("wear_photo", {"model": w["model"], "scene": w["scene"]})
        except tools.ToolError as e:
            shots.append({"ok": False, "error": str(e)})
            continue
        shots.append({**w, **{k: v for k, v in got.items() if k in ("ok", "image", "check", "error")}})
    return shots


# ---- 비평 ------------------------------------------------------------------------------

def critique(inp: In, plan: dict, brief: dict, lanes: dict) -> dict:
    copy = lanes.get("copy") or {}
    page = lanes.get("design") or {}
    texts = tasks.page_texts(page.get("html") or "") if page.get("html") else []
    data = rules.mask_all({"kind": inp.kind, "audience": plan.get("audience"), "message": brief.get("message"), "direction": plan.get("direction"),
                           "copy": copy.get("copy"), "page": {"sections": brief.get("sections"), "texts": texts[:30]}})
    shot = _b64(inp.screenshot)
    parts = [{"text": "완성 화면"}, llm.image_part(shot, "image/jpeg")] if shot else None
    out = llm.ask("promo_critic", data, {"score": "0~100 숫자 글자", "fixes": [{"lane": ("copy", "design"), "what": "고칠 점 한 문장"}]}, parts=parts)
    score = int(out["score"]) if str(out.get("score", "")).strip().isdigit() else None
    fixes = [{"lane": f["lane"], "what": str(f.get("what") or "")[:120]} for f in (out.get("fixes") or [])[:3] if f.get("lane") in ("copy", "design") and f.get("what")]
    return {"score": score, "fixes": fixes}


# ---- 에이전트 --------------------------------------------------------------------------

def _run_lane(name: str, fn, *args) -> tuple[str, object, str]:
    try:
        return name, fn(*args), ""
    except llm.AIError as e:
        return name, None, str(e)
    except Exception as e:  # noqa: BLE001 한 갈래의 오류가 다른 갈래를 죽이지 않게
        log.exception("홍보물 갈래 오류: %s", name)
        return name, None, type(e).__name__


def _parallel(jobs: list[tuple]) -> dict:
    """갈래를 동시에 돌립니다. 각 갈래는 현재 컨텍스트(기록·화면 알림)를 이어받습니다."""
    with ThreadPoolExecutor(max_workers=max(1, len(jobs))) as pool:
        futs = [pool.submit(contextvars.copy_context().run, _run_lane, *j) for j in jobs]
        return {name: (val, err) for name, val, err in (f.result() for f in futs)}


def by_rule(inp: In) -> dict:
    return {"plan": rule_plan(inp), "brief": promo_plan.by_rule(promo_plan.In(facts=inp.facts, kind=inp.kind, group=inp.group))["brief"],
            "lanes": {}, "copy": None, "design": None, "wear": [], "critic": {"score": None, "fixes": []}, "tools": [], "dropped": []}


def check(out: dict, inp: In):
    problems = []
    if not isinstance(out.get("lanes"), dict):
        problems.append(rules.Problem("bad_output", "lanes", "갈래 결과가 없음"))
    return problems


@register("promo_maker", In, graph="g1", role="maker", max_tool_calls=0, fallback=by_rule, check=check, prompt="promo_director")
def run(ctx: Ctx, inp: In) -> dict:
    box = tools.Toolbox({"brand": inp.brand, "products": inp.products, "group": inp.group, "facts": inp.facts, "glasses": _b64(inp.glasses)})
    try:
        plan = direct(inp, box, ctx)
    except llm.AIError:
        plan = rule_plan(inp)  # 지휘자가 안 되면 계획 없이 갈래만 (규칙)
        ctx.step("code", tool="director_fallback", ok=False, error="AIError")
    # 찾은 브랜드 자료 조각은 근거 이름을 붙여 사실에 더합니다 (카피·기획안이 인용할 수 있게)
    facts = dict(inp.facts)
    for i, c in enumerate(box.ctx.setdefault("found_chunks", []), 1):
        facts[f"브랜드 자료 {i}"] = c
    asked = registry.run_agent("promo_plan", promo_plan.In(kind=inp.kind, facts=facts, frame=inp.frame, analysis=inp.analysis, group=inp.group), token=ctx.token)
    brief = (asked.out or {}).get("brief") or promo_plan.by_rule(promo_plan.In(facts=facts, kind=inp.kind, group=inp.group))["brief"]
    ctx.step("code", tool="brief", output=brief)

    jobs = [("copy", lane_copy, inp, brief, plan), ("design", lane_design, inp, brief, plan, box)]
    if plan.get("wear"):
        jobs.append(("wear", lane_wear, inp, plan, box))
    done = _parallel(jobs)
    lanes = {k: {"ok": err == "", "error": err} for k, (_, err) in done.items()}
    result = {k: v for k, (v, _) in done.items()}

    critic = {"score": None, "fixes": []}
    for attempt in range(inp.revise + 1):
        try:
            critic = critique(inp, plan, brief, result)
        except llm.AIError:
            ctx.step("code", tool="critic", ok=False, error="AIError")
            break
        ctx.step("llm", tool="promo_critic", output=critic)
        redo = [f for f in critic["fixes"] if f["lane"] in ("copy", "design")]
        if attempt >= inp.revise or critic["score"] is None or critic["score"] >= PASS_SCORE or not redo:
            break
        again = []
        for lane in dict.fromkeys(f["lane"] for f in redo):
            fix = "; ".join(f["what"] for f in redo if f["lane"] == lane)
            again.append((lane, lane_copy if lane == "copy" else lane_design, inp, brief, plan, *([] if lane == "copy" else [box]), fix))
        for name, (val, err) in _parallel(again).items():  # 고친 갈래만 바꿔 끼움 (실패하면 이전 결과 유지)
            if val is not None:
                result[name] = val
                lanes[name] = {"ok": True, "error": ""}

    copy, design = result.get("copy"), result.get("design")
    return {"plan": plan, "brief": brief, "lanes": lanes, "copy": copy, "design": design, "wear": result.get("wear") or [], "critic": critic,
            "tools": box.log, "dropped": [*(copy or {}).get("dropped", []), *(design or {}).get("dropped", [])]}
