"""A4 frame: 확인된 제품·브랜드 사실로 공통 틀(brands.frame: order, tone, direction, story)을 만든다.
설계: docs/agent/20261215_agent_master_v7.md 1절 A4, docs/agent/20261215_data_and_features_v2.md 2-1.
지금 `/ai/summary`(강점·꼭 넣을 내용·고객)는 그대로 두고, 그 강점 이름을 받아 순서와 말투·방향·이야기 씨앗을 더한다.

AI가 안 되면 받은 강점 순서 그대로, 말투는 담백, 방향은 비우고, 이야기는 브랜드 소개 글(있으면)로 대신한다.
"""

from pydantic import BaseModel, Field

from src.agent import llm, rules
from src.agent.registry import Ctx, register

TONES = ("담백", "따뜻", "세련", "활기")
MAX_CHARS = {"direction": 60, "story": 200}


class In(BaseModel):
    facts: dict[str, str] = Field(max_length=40)
    strengths: list[str] = Field(default=[], max_length=10)  # 요약 카드에서 확인된 강점 이름
    analyses: list[dict] = Field(default=[], max_length=10)  # 제품 사진 분석 (있으면)


def _safe(inp: In) -> dict:
    """AI에 넘길 입력. 이메일·전화는 가립니다 (X3)."""
    return rules.mask_all({"facts": inp.facts, "strengths": inp.strengths, "analyses": inp.analyses})


def clean(out: dict, inp: In) -> dict:
    """AI 답을 정해진 칸으로만 정리: order는 받은 강점 안에서만, tone은 보기에서만, 글은 길이 안쪽."""
    known = list(dict.fromkeys(inp.strengths))
    order = [x for x in dict.fromkeys(out.get("order") or []) if x in known]
    order += [x for x in known if x not in order]  # 빠뜨린 강점은 뒤에 (강점을 AI가 지우지 못하게)
    tone = out.get("tone")
    direction = str(out.get("direction") or "").strip()
    story = str(out.get("story") or "").strip()
    return {
        "order": order, "tone": tone if tone in TONES else "담백",
        "direction": "" if rules.bad_line(direction, inp.facts) else direction[: MAX_CHARS["direction"]],
        "story": "" if rules.bad_line(story, inp.facts) else story[: MAX_CHARS["story"]],
    }


def by_rule(inp: In) -> dict:
    story = rules.mask(inp.facts.get("story", "")).strip()
    return {"frame": {"order": list(dict.fromkeys(inp.strengths)), "tone": "담백", "direction": "",
                      "story": "" if rules.bad_line(story, inp.facts) else story[: MAX_CHARS["story"]]}}


def check(out: dict, inp: In):
    f = out.get("frame") or {}
    return rules.check_rules(f, max_chars=MAX_CHARS, facts=inp.facts, allowed={"order": inp.strengths, "tone": TONES})


@register("frame", In, graph="g1", role="maker", max_tool_calls=0, fallback=by_rule, check=check, prompt="frame")
def run(ctx: Ctx, inp: In) -> dict:
    out = llm.ask("frame", _safe(inp), {
        "order": ["strengths 안의 강점 이름"], "tone": TONES,
        "direction": "홍보물이 가야 할 방향 한 줄 (60자 안쪽)", "story": "브랜드 이야기 씨앗 (200자 안쪽)",
    })
    ctx.step("llm", tool="frame", input=_safe(inp), output=out)
    return {"frame": clean(out, inp)}
