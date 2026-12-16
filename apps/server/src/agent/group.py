"""안경원 그룹 묶기(C2)의 코드 몫. 설계: docs/agent/20261216_shop_grouping_ops_v1.md 3절, docs/agent/20261215_agent_master_v7.md 3-3, 3-5, 9절.

이 파일의 규칙은 모두 코드입니다 (AI 없음, 같은 입력이면 같은 결과). 숫자는 [가설]이며 시험 자료로 보정합니다.
- 새 안경원 더하기: 그 안경원의 fit_base가 가장 높은 그룹(앞세울 제품과의 점수), 동점이면 구성원이 많은 그룹. ADD_MIN 미만이면 "새로 들어온 곳".
  지금 판에는 구성원 줄만 더합니다. 그룹의 이름·앞세울 제품·다른 구성원은 안 바뀝니다 (T1-08).
"""

import hashlib

from src import supabase
from src.agent import match

ADD_MIN = 60  # 새 안경원이 그룹에 들어가는 최소 점수 [가설]
MAX_ADD = 20  # 한 번에 더하는 안경원 수 (매칭은 10곳씩이므로 제품마다 최대 2번)
MAX_LEADS = 8  # 매칭할 앞세울 제품 수. 호출은 제품 × ⌈안경원/10⌉ ≤ 16번 (AI 사용량 상한을 넘지 않게). 남는 안경원은 다음에 더함


def fit_map(matches: list[dict]) -> dict[tuple[str, str], int]:
    """(안경원, 제품) → fit_base"""
    return {(str(m["shop_id"]), str(m["product_id"])): int(m["fit_base"]) for m in matches if isinstance(m, dict) and m.get("fit_base") is not None}


def choose_group(shop_id: str, groups: list[dict], fits: dict[tuple[str, str], int]) -> tuple[str | None, int | None]:
    """새 안경원이 들어갈 그룹. (그룹 id, 점수). 맞는 곳이 없으면 (None, 가장 높은 점수나 None).

    앞세울 제품이 없는 그룹·"새로 들어온 곳" 칸은 후보가 아닙니다. 점수가 같으면 구성원이 많은 그룹, 그것도 같으면 id 순서(고정)."""
    best: tuple[int, int, str] | None = None
    top: int | None = None
    for g in groups:
        lead = g.get("lead_product_id")
        if g.get("kind") != "normal" or not lead:
            continue
        s = fits.get((shop_id, str(lead)))
        if s is None:
            continue
        top = s if top is None else max(top, s)
        key = (s, len(g.get("members") or []), str(g["id"]))
        if s >= ADD_MIN and (best is None or (key[0], key[1]) > (best[0], best[1]) or ((key[0], key[1]) == (best[0], best[1]) and key[2] < best[2])):
            best = key
    return (best[2], best[0]) if best else (None, top)


def members_of(groups: list[dict]) -> set[str]:
    return {str(m["shop_id"]) for g in groups for m in g.get("members") or []}


def new_shops(inputs: dict) -> list[str]:
    """켜진 찾는 안경 카드가 있고 지금 판에 아직 없는 안경원 (번호 순서 고정)."""
    have = members_of(inputs.get("groups") or [])
    return sorted({str(s) for s in inputs.get("candidates") or []} - have)


def add_new_shops(token: str, *, request_id: str | None = None) -> dict:
    """새 안경원만 매칭해 지금 그룹에 더합니다. 승인한 판이 없으면 아무것도 안 합니다 (먼저 다시 묶기로 첫 판을 만듦)."""
    inputs = supabase.rpc_json(token, "brand_group_inputs", {})
    cur = inputs.get("set")
    if not cur:
        return {"added": [], "unassigned": [], "note": "", "no_set": True}
    fresh = new_shops(inputs)[:MAX_ADD]
    if not fresh:
        return {"added": [], "unassigned": [], "note": "", "no_set": False}
    groups = inputs.get("groups") or []
    fits = fit_map(inputs.get("matches") or [])
    lead_ids = sorted({str(g["lead_product_id"]) for g in groups if g.get("kind") == "normal" and g.get("lead_product_id")})[:MAX_LEADS]
    for pid in lead_ids:  # 그 안경원 × 그룹 앞세울 제품만 매칭 (그 안경원 수 ÷ 10 호출)
        for i in range(0, len(fresh), match.MAX_SHOPS):
            out = match.compute(token, pid, fresh[i:i + match.MAX_SHOPS], request_id=request_id)
            for r in out["shops"]:
                if r.get("judged") and r.get("fit_base") is not None and r.get("from") != "fallback":  # 규칙으로 대신한 점수는 쓰지 않음
                    fits[(str(r["id"]), pid)] = int(r["fit_base"])
    rows, added, unassigned = [], [], []
    for sid in fresh:
        gid, score = choose_group(sid, groups, fits)
        rows.append({"shop_id": sid, "group_id": gid or "", "fit": score})
        (added if gid else unassigned).append({"shop_id": sid, "group_id": gid, "fit": score} if gid else {"shop_id": sid, "fit": score})
    supabase.rpc_json(token, "save_group_additions", {"p_rows": rows})
    note = f"새 안경원 {len(rows)}곳을 더했습니다" + (f" (그중 {len(unassigned)}곳은 '새로 들어온 곳')" if unassigned else "")
    return {"added": added, "unassigned": unassigned, "note": note, "no_set": False}


def digest(*parts) -> str:
    return hashlib.sha256(repr(parts).encode()).hexdigest()[:32]
