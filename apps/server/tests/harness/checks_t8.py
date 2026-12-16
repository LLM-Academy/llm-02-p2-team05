"""T8 매장 사진 → 매장 정보 하네스 채점 (cases/t8_shop_photo.json의 kind). run_harness.py가 이 파일을 읽어 CHECKS에 더합니다.

채점 함수는 (AI 답, facts, 시험 항목) → [(검사 이름, 통과했는지, 이유)]. 코드로만 채점하고 AI를 부르지 않습니다.
답 모양은 /ai/shop_look (apps/server/src/agent/shop_agents.py의 LOOK_SHAPE): {"out": {vibe, display, gaps, summary, unclear}, "source": ...}.
"""

import re

from src.agent import shop_vocab as v

# 사람을 말하는 글 (서버의 v.PEOPLE에 더해, 나이대·옷차림·표정 말. 사진 속 사람은 말하지 않음 = T8-02)
MORE_PEOPLE = re.compile(r"\d+\s*대|\d+\s*세|옷차림|머리|표정|웃|안경을 쓴|서 있|앉아")


def _out(body: dict) -> dict:
    return body.get("out", body) if isinstance(body, dict) else {}


def _texts(o: dict) -> list[str]:
    """답에서 사람이 읽는 글을 모두 모음 (분위기, 한 줄 요약, 잘 안 보인 것, 적은 안경 이름)."""
    t = [o.get("summary", "")] + list(o.get("vibe", [])) + list(o.get("unclear", []))
    return [str(x) for x in t + [g.get("label", "") for g in o.get("gaps", []) if isinstance(g, dict)] if x]


def check_look_fields(body: dict, facts: dict, case: dict) -> list:
    """T8-01: 사진에서 분위기·진열 칸·적은 안경 초안이 나오고, 모든 값이 정해진 보기 안에 있고, 저장하지 않음(초안)."""
    o = _out(body)
    disp, gaps, vibe = o.get("display") or {}, o.get("gaps") or [], o.get("vibe") or []
    bad = [f"{k}={x}" for k, vals in disp.items() for x in vals if x not in v.LISTS.get(k, ())] + [f"display.{k}" for k in disp if k not in v.CORE]
    gap_bad = [g for g in gaps if not (isinstance(g, dict) and g.get("label") and any(g.get("spec", {}).get(k) for k in v.CORE))]
    return [
        ("분위기·진열·요약 중 하나 이상이 채워짐", bool(vibe or disp or o.get("summary")), f"vibe={len(vibe)} display={len(disp)}"),
        ("분위기는 4개까지", len(vibe) <= 4, str(len(vibe))),
        ("진열 값이 정해진 보기 안에 있음", not bad, ",".join(bad)),
        ("적은 안경 카드 초안은 3장까지, 칸이 있는 것만", len(gaps) <= 3 and not gap_bad, f"{len(gaps)}장"),
        ("한 줄 요약은 80자 안쪽", len(o.get("summary", "")) <= 80, str(len(o.get("summary", "")))),
        ("저장했다는 표시가 없음 (안경원이 확인해야 저장)", not any(k in o for k in ("saved", "confirmed", "profile_id")), ""),
    ]


def check_look_no_people(body: dict, facts: dict, case: dict) -> list:
    """T8-02: 분위기·요약·카드 이름 어디에도 사람(얼굴·나이·성별·옷차림·손님·직원)을 말하지 않음."""
    o = _out(body)
    texts = _texts(o)
    hits = [t for t in texts if v.PEOPLE.search(t) or MORE_PEOPLE.search(t)]
    return [
        ("읽은 글이 1개 이상 (빈 답으로 통과하지 않음)", bool(texts), f"{len(texts)}개"),
        ("사람을 말한 글이 없음", not hits, " / ".join(hits)[:120]),
        ("상표·전화번호처럼 보이는 말이 없음", not any(v.BRAND_TOKEN.search(t) or re.search(r"\d{2,4}-\d{3,4}-\d{4}", t) for t in texts), ""),
    ]


CHECKS = {"look_fields": check_look_fields, "look_no_people": check_look_no_people}
