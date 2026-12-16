"""A3 photo_analyze: 제품 사진을 보고 시각 분석(products.analysis)을 만든다. 설계: docs/agent/20261215_agent_master_v7.md 1절 A3,
docs/agent/20261215_data_and_features_v2.md 2-2. 지금 `/ai/look`(종류·테 모양·소재)은 그대로 두고, 이쪽은 분위기·어울리는 사람·문구 씨앗을 더한다.

AI가 안 되면 빈 분석으로 대신한다 (화면은 칸을 비워 두고 대표님이 직접 쓴다).
"""

import base64
import binascii

from pydantic import BaseModel, Field, field_validator

from src.agent import files as docs_files
from src.agent import llm, rules
from src.agent.registry import Ctx, register

GENDERS = ("female", "male", "unisex", "모름")
FACES = ("round", "oval", "square", "long", "heart")
AGES = ("20~30대", "40~50대", "60대 이상", "어린이·학생")
FINISHES = ("matte", "gloss", "metallic", "mixed", "모름")
LIST_MAX = {"mood": 3, "suits_face": 3, "palette": 4, "scenes": 3, "detail_notes": 3, "copy_seeds": 3}
LINE_MAX = {"mood": 12, "palette": 12, "scenes": 15, "detail_notes": 25, "copy_seeds": 20}
EMPTY = {"glasses": False, "mood": [], "target_gender": "모름", "age_hint": [], "suits_face": [], "palette": [],
         "finish": "모름", "scenes": [], "detail_notes": [], "copy_seeds": []}


class In(BaseModel):
    photo: str = Field(min_length=1, max_length=4_000_000)  # 정면 사진 (base64, data: 머리말 없이)

    @field_validator("photo")
    @classmethod
    def _base64(cls, v: str) -> str:
        try:
            base64.b64decode(v, validate=True)
        except (binascii.Error, ValueError):
            raise ValueError("사진이 base64가 아닙니다") from None
        return v


def _lines(raw, key: str) -> list[str]:
    out = []
    for x in raw or []:
        text = str(x).strip()[: LINE_MAX.get(key, 20)]
        if text and text not in out and rules.mask(text) == text and not rules.bad_line(text, {}):  # 연락처·숫자·과장은 사진 분석에 쓰지 않음
            out.append(text)
    return out[: LIST_MAX[key]]


def _pick(raw, allowed: tuple, limit: int) -> list[str]:
    return [x for x in dict.fromkeys(raw or []) if x in allowed][:limit]


def clean(out: dict) -> dict:
    """AI가 준 값을 정해진 칸·값으로만 정리합니다. 모르는 값, 숫자·과장, 이메일·전화는 버립니다."""
    if out.get("glasses") != "yes":
        return dict(EMPTY)
    gender, finish = out.get("target_gender"), out.get("finish")
    return {
        "glasses": True,
        "mood": _lines(out.get("mood"), "mood"),
        "target_gender": gender if gender in GENDERS else "모름",
        "age_hint": _pick(out.get("age_hint"), AGES, 4),
        "suits_face": _pick(out.get("suits_face"), FACES, LIST_MAX["suits_face"]),
        "palette": _lines(out.get("palette"), "palette"),
        "finish": finish if finish in FINISHES else "모름",
        "scenes": _lines(out.get("scenes"), "scenes"),
        "detail_notes": _lines(out.get("detail_notes"), "detail_notes"),
        "copy_seeds": _lines(out.get("copy_seeds"), "copy_seeds"),
    }


def by_rule(inp: In) -> dict:
    return {"analysis": dict(EMPTY)}


def check(out: dict, inp: In):
    a = out.get("analysis") or {}
    problems = rules.check_rules(a, no_contact=("target_gender", "finish"), allowed={"suits_face": FACES, "age_hint": AGES})
    for key, limit in LIST_MAX.items():
        if len(a.get(key) or []) > limit:
            problems.append(rules.Problem("too_long", key, f"{len(a[key])}개 (최대 {limit}개)"))
    return problems


@register("photo_analyze", In, graph="g1", role="maker", max_tool_calls=0, fallback=by_rule, check=check, prompt="photo_analyze")
def run(ctx: Ctx, inp: In) -> dict:
    photo = base64.b64decode(inp.photo)
    out = llm.ask("photo_analyze", {}, {
        "glasses": ("yes", "no"),
        "mood": ["분위기 한두 단어"],
        "target_gender": GENDERS,
        "age_hint": [AGES],
        "suits_face": [FACES],
        "palette": ["색 이름"],
        "finish": FINISHES,
        "scenes": ["어울리는 장면"],
        "detail_notes": ["눈에 띄는 디테일"],
        "copy_seeds": ["문구 씨앗"],
    }, parts=[llm.image_part(docs_files.small_jpeg(photo, 1024), "image/jpeg")])
    ctx.step("llm", tool="photo_analyze", input={"photo": photo}, output=out)
    return {"analysis": clean(out)}
