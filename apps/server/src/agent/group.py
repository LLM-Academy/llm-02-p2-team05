"""안경원 그룹 묶기(C2)의 코드 몫. 설계: docs/agent/20261216_shop_grouping_ops_v1.md 3절, docs/agent/20261215_agent_master_v7.md 3-3, 3-5, 9절.

이 파일의 규칙은 모두 코드입니다 (AI 없음, 같은 입력이면 같은 결과). 숫자는 [가설]이며 시험 자료로 보정합니다.
- 새 안경원 더하기: 그 안경원의 fit_base가 가장 높은 그룹(앞세울 제품과의 점수), 동점이면 구성원이 많은 그룹. ADD_MIN 미만이면 "새로 들어온 곳".
  지금 판에는 구성원 줄만 더합니다. 그룹의 이름·앞세울 제품·다른 구성원은 안 바뀝니다 (T1-08).
- 다시 묶기: AI(C2, prompts/group.md)는 지금 그룹을 입력으로 받아 묶음을 제안하고, 그 뒤 코드(stitch)가 흔들림을 줄입니다 (T1-09).
  이어 붙이기 50% 겹침 → stable_key·(앞세울 제품이 같으면) 이름을 이어받음 / 옮기는 문턱 15점 / 한 번에 30% 넘게 옮기면 "큰 변화" /
  고정(pinned)한 안경원은 안 옮김 / 구성원 2곳 미만 그룹은 가까운 그룹에 합치거나 "새로 들어온 곳".
  제안은 sql/shop_groups_v1.sql의 save_group_set으로 "제안" 판에 저장할 뿐 아무것도 안 바뀝니다. [적용]해야 새 판이 되고 이전 판은 보관됩니다. [버리기]는 제안 판만 dismissed.
"""

import hashlib
import uuid

from fastapi import HTTPException
from pydantic import BaseModel, Field

from src import supabase
from src.agent import llm, match, registry, rules
from src.agent import shop_vocab as v
from src.agent.registry import Ctx, register
from src.agent.review import review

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


# ==== 다시 묶기 ====================================================================

OVERLAP = 0.5  # 새 그룹과 지금 그룹의 구성원이 이만큼 겹치면 같은 그룹 [가설]
MOVE_GAIN = 15  # 옮기려면 새 그룹의 점수가 지금 그룹보다 이만큼 높아야 함 [가설]
BIG_MOVE = 0.30  # 옮겨지는 안경원이 전체의 이 비율을 넘으면 "큰 변화" [가설]
MIN_GROUP = 2  # 구성원이 이보다 적은 그룹은 만들지 않음
MAX_PRODUCTS = 8  # 다시 묶기에서 매칭하는 제품 수 (호출은 제품 × ⌈안경원/10⌉ ≤ 48번, 이미 저장된 것은 AI를 안 부름)
MAX_REGROUP_SHOPS = 60
MAX_GROUPS = 20
RUBRIC = "group-v1"  # 규칙을 바꾸면 올려서 같은 입력의 저장된 제안을 무효로 만듭니다
NS = uuid.UUID("5f0c1d2e-7a41-4f55-9a3b-0c4e8d9b6a11")  # 새 그룹의 stable_key를 같은 입력이면 같게 만드는 이름공간


def _members(g: dict) -> set[str]:
    return {str(m["shop_id"]) if isinstance(m, dict) else str(m) for m in g.get("members") or g.get("shop_ids") or []}


def stitch(old_groups: list[dict], proposal: list[dict], fits: dict[tuple[str, str], int], *, shops: list[str], pinned: set[str] = frozenset(),
           seed: str = "") -> dict:
    """AI(또는 규칙)가 낸 묶음 proposal = [{label, trait, lead_product_id, shop_ids}]을 지금 그룹과 이어 붙여 흔들림을 줄입니다. AI 없음, 같은 입력 → 같은 결과.

    돌려줌: {groups: [{key, kind, label, trait, lead_product_id, members: [{shop_id, source, fit, pinned}], from_key}], stats}
    groups 맨 끝은 "새로 들어온 곳"(kind=unassigned)이며 구성원이 없으면 빠집니다."""
    old_n = [g for g in old_groups if g.get("kind") == "normal"]
    old_by_key = {str(g["stable_key"]): g for g in old_n}
    old_of = {s: str(g["stable_key"]) for g in old_n for s in _members(g)}
    prop = [{"label": str(p.get("label") or ""), "trait": str(p.get("trait") or ""), "lead": str(p.get("lead_product_id") or ""), "shops": sorted(set(map(str, p.get("shop_ids") or [])))} for p in proposal]
    # 1. 이어 붙이기: 겹침이 큰 짝부터, 새 그룹 하나는 지금 그룹 하나만 이어받음
    pairs = []
    for ni, n in enumerate(prop):
        for key, o in old_by_key.items():
            inter = len(set(n["shops"]) & _members(o))
            if inter and (inter / len(n["shops"]) >= OVERLAP or inter / len(_members(o)) >= OVERLAP):
                pairs.append((-inter, ni, key))
    inherit: dict[int, str] = {}
    taken: set[str] = set()
    for _, ni, key in sorted(pairs):
        if ni not in inherit and key not in taken:
            inherit[ni] = key
            taken.add(key)
    key_ni = {inherit[i]: i for i in inherit}
    # 2. 안경원마다 자리 정하기
    want = {s: ni for ni, n in enumerate(prop) for s in n["shops"]}
    place: dict[str, int | None] = {}
    how: dict[str, str] = {}
    for s in shops:
        target, cur = want.get(s), key_ni.get(old_of.get(s, ""))
        if s in pinned and cur is not None:
            place[s], how[s] = cur, "pinned"
        elif cur is not None and target != cur:
            a = fits.get((s, prop[target]["lead"])) if target is not None else None
            b = fits.get((s, prop[cur]["lead"]))
            if target is not None and a is not None and b is not None and a - b >= MOVE_GAIN:
                place[s], how[s] = target, "moved"
            else:
                place[s], how[s] = cur, "full"  # 문턱을 못 넘으면 그 자리
        else:
            same = target is not None and old_of.get(s) is not None and old_of[s] == inherit.get(target)
            place[s], how[s] = target, "moved" if old_of.get(s) and not same else "full"
    # 3. 너무 작은 그룹은 가까운 그룹에 합치거나 "새로 들어온 곳"
    for _ in range(3):
        count = {i: sum(1 for p in place.values() if p == i) for i in range(len(prop))}
        small = [i for i, c in count.items() if c < MIN_GROUP]
        if not small:
            break
        for s, p in list(place.items()):
            if p in small:
                best = max(((fits.get((s, prop[j]["lead"])), -j, j) for j in range(len(prop)) if j not in small and fits.get((s, prop[j]["lead"])) is not None), default=None)
                place[s] = best[2] if best and best[0] >= ADD_MIN else None
                how[s] = "moved" if old_of.get(s) else "full"
        for i in small:
            inherit.pop(i, None)
        key_ni = {inherit[i]: i for i in inherit}
    # 4. 묶음 만들기
    out, idx = [], {}
    for ni, n in enumerate(prop):
        mem = [s for s in shops if place.get(s) == ni]
        if len(mem) < MIN_GROUP:
            continue
        key = inherit.get(ni)
        old = old_by_key.get(key) if key else None
        same_lead = bool(old) and str(old.get("lead_product_id") or "") == n["lead"]
        label, trait = (old["label"], old.get("trait", "")) if old and same_lead else (n["label"], n["trait"])
        gkey = key or str(uuid.uuid5(NS, f"{seed}:{n['lead']}:{','.join(mem)}"))
        idx[ni] = len(out)
        out.append({"key": gkey, "kind": "normal", "label": label, "trait": trait, "lead_product_id": n["lead"] or None, "from_key": key,
                    "members": [{"shop_id": s, "source": how[s], "fit": fits.get((s, n["lead"])), "pinned": s in pinned} for s in mem]})
    left = [s for s in shops if place.get(s) is None or place.get(s) not in idx]
    if left:
        old_un = next((g for g in old_groups if g.get("kind") == "unassigned"), None)
        out.append({"key": str(old_un["stable_key"]) if old_un else str(uuid.uuid5(NS, f"{seed}:unassigned")), "kind": "unassigned", "label": "새로 들어온 곳", "trait": "",
                    "lead_product_id": None, "from_key": str(old_un["stable_key"]) if old_un else None,
                    "members": [{"shop_id": s, "source": "full", "fit": None, "pinned": False} for s in left]})
    return {"groups": out, "stats": stats_of(old_groups, out, shops)}


def stats_of(old_groups: list[dict], new_groups: list[dict], shops: list[str]) -> dict:
    """비교 화면의 요약: 그대로·이름만 바뀜·합쳐짐·나눠짐·새 그룹, 옮겨지는 안경원 수와 비율, 큰 변화."""
    old_n = {str(g["stable_key"]): g for g in old_groups if g.get("kind") == "normal"}
    new_n = [g for g in new_groups if g["kind"] == "normal"]
    inherited = {g["from_key"] for g in new_n if g.get("from_key")}
    same = renamed = split = fresh = 0
    for g in new_n:
        o = old_n.get(g.get("from_key") or "")
        if o:
            if o["label"] == g["label"]:
                same += 1
            else:
                renamed += 1
            continue
        parts = {k: len(_members(g) & _members(old_n[k])) for k in old_n if k in inherited}
        if parts and max(parts.values()) / len(_members(g)) >= OVERLAP:
            split += 1
        else:
            fresh += 1
    merged = 0
    for k, o in old_n.items():
        if k in inherited:
            continue
        for g in new_n:
            if len(_members(o) & _members(g)) / max(1, len(_members(o))) >= OVERLAP:
                merged += 1
                break
    old_key = {s: str(g["stable_key"]) for g in old_groups if g.get("kind") == "normal" for s in _members(g)}
    new_key = {m["shop_id"]: g["key"] for g in new_n for m in g["members"]}
    moved = sum(1 for s, k in old_key.items() if s in shops and new_key.get(s) != k)
    total = len({s for g in old_groups for s in _members(g)})
    pct = round(100 * moved / total) if total else 0
    return {"same": same, "renamed": renamed, "merged": merged, "split": split, "new": fresh, "moved": moved, "total": total, "moved_pct": pct,
            "big": bool(total) and moved / total > BIG_MOVE, "groups": len(new_n)}


def diff_view(old: dict | None, new: dict) -> dict:
    """변경 비교 화면: 새 판 그룹마다 들어옴·나감. old/new = {version, groups: [{stable_key, label, kind, members: [...]}]}. 안경원은 번호만."""
    old_groups = (old or {}).get("groups") or []
    old_of = {s: g for g in old_groups for s in _members(g)}
    new_of = {s: g for g in new.get("groups") or [] for s in _members(g)}
    old_by_key = {str(g["stable_key"]): g for g in old_groups}
    rows = []
    for g in new.get("groups") or []:
        o = old_by_key.get(str(g["stable_key"]))
        mine, theirs = _members(g), _members(o) if o else set()
        rows.append({"label": g["label"], "kind": g["kind"], "stable_key": str(g["stable_key"]), "old_label": o["label"] if o else None, "old_count": len(theirs), "new_count": len(mine),
                     "joined": [{"shop_id": s, "from": old_of[s]["label"] if s in old_of else None} for s in sorted(mine - theirs)],
                     "left": [{"shop_id": s, "to": new_of[s]["label"] if s in new_of else None} for s in sorted(theirs - mine)]})
    gone = [{"label": g["label"], "count": len(_members(g))} for g in old_groups if str(g["stable_key"]) not in {str(x["stable_key"]) for x in new.get("groups") or []}]
    return {"old_version": (old or {}).get("version"), "new_version": new.get("version"), "groups": rows, "dissolved": gone}


# ---- C2 AI 에이전트 -----------------------------------------------------------------

class GroupIn(BaseModel):
    products: list[dict] = Field(min_length=1, max_length=MAX_PRODUCTS)  # [{id, name}]
    shops: list[dict] = Field(min_length=1, max_length=MAX_REGROUP_SHOPS)  # [{id, fits: {product_id: fit}}]
    current: list[dict] = Field(default_factory=list, max_length=30)  # [{key, label, trait, lead_product_id, shop_ids}]


def best_product(fits: dict[tuple[str, str], int], shop: str, products: list[str]) -> tuple[str | None, int]:
    got = [(fits[(shop, p)], -i, p) for i, p in enumerate(products) if (shop, p) in fits]
    return (max(got)[2], max(got)[0]) if got else (None, 0)


def group_rule(inp: GroupIn) -> dict:
    """AI 없이: 안경원마다 점수가 가장 높은 제품(ADD_MIN 이상)을 앞세워 같은 제품끼리 묶음. 이름은 제품 이름으로."""
    ids = [str(p["id"]) for p in inp.products]
    fits = {(str(s["id"]), p): int(f) for s in inp.shops for p, f in (s.get("fits") or {}).items()}
    names = {str(p["id"]): str(p.get("name") or p["id"]) for p in inp.products}
    left = [str(s["id"]) for s in inp.shops if best_product(fits, str(s["id"]), ids)[1] < ADD_MIN]
    by = {}
    for s in inp.shops:
        p, f = best_product(fits, str(s["id"]), ids)
        if p and f >= ADD_MIN:
            by.setdefault(p, []).append(str(s["id"]))
    return {"groups": [{"label": f"{names[p]} 중심"[:40], "trait": "", "lead_product_id": p, "shop_ids": sh} for p, sh in sorted(by.items())], "unassigned": left, "checked": False}


SHAPE = {"groups": [{"label": "20자 안쪽 그룹 이름", "trait": "60자 안쪽 특징 한 문장", "lead_product_id": "products의 id", "shop_ids": ["shops의 id"]}], "unassigned": ["shops의 id"]}
HOW = "그룹 이름·특징이 입력의 제품 이름·점수 경향으로 뒷받침되는지 봅니다. 입력에 없는 성질, 장담, 안경원 정보를 말하면 문제입니다."


def clean_groups(out: dict, inp: GroupIn) -> list[dict]:
    """AI 답을 정해진 값으로: 모르는 안경원·제품 번호 버림, 안경원은 한 번만, 이름·특징은 글 정리, 구성원 2곳 미만은 이 단계에서 거르지 않음 (stitch가 합침)."""
    shops = {str(s["id"]) for s in inp.shops}
    products = {str(p["id"]): str(p.get("name") or "") for p in inp.products}
    fits = {(str(s["id"]), p): int(f) for s in inp.shops for p, f in (s.get("fits") or {}).items()}
    seen: set[str] = set()
    res = []
    for g in (out.get("groups") if isinstance(out.get("groups"), list) else [])[:MAX_GROUPS]:
        if not isinstance(g, dict):
            continue
        mem = []
        for s in g.get("shop_ids") if isinstance(g.get("shop_ids"), list) else []:
            if str(s) in shops and str(s) not in seen:
                seen.add(str(s))
                mem.append(str(s))
        if not mem:
            continue
        lead = str(g.get("lead_product_id") or "")
        if lead not in products:  # 모르는 제품이면 구성원이 가장 많이 꼽은 제품
            tally: dict[str, int] = {}
            for s in mem:
                p, _ = best_product(fits, s, list(products))
                if p:
                    tally[p] = tally.get(p, 0) + 1
            lead = max(tally, key=lambda k: (tally[k], k)) if tally else ""
        res.append({"label": v.text(g.get("label"), 20) or f"{products.get(lead) or '제품'} 중심"[:40], "trait": v.text(g.get("trait"), 60), "lead_product_id": lead, "shop_ids": mem})
    return res


@register("group", GroupIn, graph="g3", role="maker", max_tool_calls=0, fallback=group_rule, prompt="group")
def group_agent(ctx: Ctx, inp: GroupIn) -> dict:
    data = rules.mask_all({"products": inp.products, "shops": inp.shops, "current": inp.current})
    out = llm.ask("group", data, SHAPE)
    ctx.step("llm", tool="group", input={"shops": len(inp.shops)}, output=out)
    groups = clean_groups(out, inp)
    lines = [{"label": g["label"], "trait": g["trait"]} for g in groups]
    bad, checked = review("group", {"products": data["products"]}, lines, how=HOW)
    for n in bad:  # 검수에 걸린 이름·특징은 제품 이름 기반 이름으로 대신
        name = next((p.get("name") for p in inp.products if str(p["id"]) == groups[n]["lead_product_id"]), "")
        groups[n]["label"], groups[n]["trait"] = f"{name or '제품'} 중심"[:40], ""
    return {"groups": groups, "unassigned": [], "checked": checked}


# ---- 부르는 쪽 ------------------------------------------------------------------------

def gather_fits(token: str, inputs: dict, product_ids: list[str], shop_ids: list[str], request_id: str | None) -> dict[tuple[str, str], int]:
    """제품 × 안경원의 fit_base. 입력이 같은 쌍은 저장본(AI를 안 부름), 바뀐 쌍만 매칭 (C1). 규칙으로 대신한 점수는 쓰지 않음."""
    fits = {k: x for k, x in fit_map(inputs.get("matches") or []).items() if k[0] in set(shop_ids) and k[1] in set(product_ids)}
    for pid in product_ids:
        for i in range(0, len(shop_ids), match.MAX_SHOPS):
            out = match.compute(token, pid, shop_ids[i:i + match.MAX_SHOPS], request_id=request_id)
            for r in out["shops"]:
                if r.get("judged") and r.get("fit_base") is not None and r.get("from") != "fallback":
                    fits[(str(r["id"]), pid)] = int(r["fit_base"])
    return fits


def db_groups(groups: list[dict]) -> list[dict]:
    """stitch 결과 → save_group_set 입력"""
    return [{"key": g["key"], "kind": g["kind"], "label": g["label"], "trait": g["trait"], "lead_product_id": g["lead_product_id"],
             "members": [{"shop_id": m["shop_id"], "source": m["source"], "fit": m["fit"], "pinned": m["pinned"]} for m in g["members"]]} for g in groups]


def regroup(token: str, *, request_id: str | None = None) -> dict:
    """다시 묶기: 제안을 만들어 "제안" 판으로 저장하고 변경 비교를 돌려줍니다. 적용 전에는 아무것도 안 바뀝니다."""
    inputs = supabase.rpc_json(token, "brand_group_inputs", {})
    products = [p for p in inputs.get("products") or [] if isinstance(p, dict) and p.get("id")][:MAX_PRODUCTS]
    shops = sorted({str(s) for s in inputs.get("candidates") or []} | members_of(inputs.get("groups") or []))[:MAX_REGROUP_SHOPS]
    if not products:  # products는 EYEON 라인업에 올린 제품 (작업실에만 있는 제품은 없음)
        raise HTTPException(400, "EYEON 라인업에 올린 제품이 없습니다. 라인업 제품 등록에서 제품을 올린 뒤 다시 묶어 주세요.")
    if not shops:  # candidates는 켜진 찾는 안경 카드가 있는 안경원
        raise HTTPException(400, "묶을 안경원이 아직 없습니다. 찾는 안경 카드를 올린 안경원이 생기면 묶을 수 있습니다.")
    pids = [str(p["id"]) for p in products]
    current = [{"key": str(g["stable_key"]), "label": g["label"], "trait": g.get("trait", ""), "lead_product_id": g.get("lead_product_id"), "shop_ids": sorted(_members(g))}
               for g in inputs.get("groups") or [] if g.get("kind") == "normal"]
    cur = inputs.get("set") or {}
    # 같은 입력이면 저장된 제안을 다시 쓴다: 지금 판 id·안경원·제품·지금 그룹 구성이 같고 점수가 같을 때
    fits = gather_fits(token, inputs, pids, shops, request_id)
    if not fits:
        raise llm.AIError("매칭을 하지 못해 묶을 수 없습니다. 잠시 뒤 다시 해 주세요.")
    try:
        prompt = hashlib.sha256(llm.prompt("group").encode()).hexdigest()[:8]
    except OSError:
        prompt = ""
    pinned = {str(m["shop_id"]) for g in inputs.get("groups") or [] for m in g.get("members") or [] if m.get("pinned")}
    h = digest(RUBRIC, cur.get("id"), shops, pids, sorted(fits.items()), current, sorted(pinned), prompt)
    last = inputs.get("suggested") or {}
    if last.get("input_hash") == h and last.get("id"):
        return {**compare(token, last["id"]), "source": "saved", "reused": True}
    body = GroupIn(products=[{"id": str(p["id"]), "name": str(p.get("name") or "")[:80]} for p in products],
                   shops=[{"id": s, "fits": {p: fits[(s, p)] for p in pids if (s, p) in fits}} for s in shops], current=current)
    res = registry.run_agent("group", body, token=token, subject={"kind": "group", "id": str(cur.get("id") or "first")}, request_id=request_id,
                             waits="group_approve")  # 그룹 승인(apply·discard)에서 멈춤
    out = res.out if res.out.get("groups") is not None else group_rule(body)
    done = stitch(inputs.get("groups") or [], out["groups"], fits, shops=shops, pinned=pinned, seed=h)
    saved = supabase.rpc_json(token, "save_group_set", {"p_based_on": cur.get("id"), "p_made_by": "ai" if res.source == "ai" else "fallback", "p_input_hash": h,
                                                          "p_stats": done["stats"], "p_groups": db_groups(done["groups"])})
    return {**compare(token, saved["id"]), "source": res.source, "reused": False}


def compare(token: str, set_id: str) -> dict:
    """제안 판과 지금 판의 변경 비교 (읽기만)."""
    raw = supabase.rpc_json(token, "brand_group_compare", {"p_set_id": set_id})
    new, old = raw.get("new") or {}, raw.get("old")
    return {"set_id": new.get("id"), "version": new.get("version"), "status": new.get("status"), "made_by": new.get("made_by"), "stats": new.get("stats") or {},
            "big": bool((new.get("stats") or {}).get("big")), "view": diff_view(old, new)}


def apply(token: str, set_id: str, *, confirm_big: bool = False) -> dict:
    """[적용]: 큰 변화(30% 초과)면 확인 칸(confirm_big)이 있어야 합니다. 이전 판은 보관(archived)."""
    raw = supabase.rpc_json(token, "brand_group_compare", {"p_set_id": set_id})
    if (raw.get("new") or {}).get("stats", {}).get("big") and not confirm_big:
        raise HTTPException(409, "옮겨지는 안경원이 많은 큰 변화입니다. 확인한 뒤 다시 적용해 주세요.")
    out = supabase.rpc_json(token, "apply_group_set", {"p_set_id": set_id})
    try:
        marks = mark_unsent(token)  # 안 보낸 카탈로그·메일 초안에 "그룹이 바뀜" 표시 (설계 4-3)
    except HTTPException:  # 적용은 이미 됐으므로 실패해도 막지 않음. 정리할 것 목록을 열 때 다시 비교함
        marks = {"checked": 0, "pending": 0, "failed": True}
    return {**out, "cleanup": marks}


def discard(token: str, set_id: str) -> dict:
    """[버리기]: 제안 판만 dismissed로. 지금 판·그룹·구성원은 하나도 안 바뀜."""
    return supabase.rpc_json(token, "discard_group_set", {"p_set_id": set_id})


# ==== 정리할 것 (적용한 뒤 아직 안 보낸 카탈로그·메일 초안) ==================================
# 설계 4-3. 이미 보낸 것(proposals)은 어떤 경우에도 안 바뀝니다. 아무것도 안 골라도 보내기는 막지 않고 스냅샷(만들 때의 구성원)대로 보낼 수 있습니다.

CHANGE_TEXT = {"members_changed": "그룹 구성원이 바뀜", "lead_changed": "이 그룹이 이제 다른 제품을 앞세웁니다", "dissolved": "그룹이 없어졌습니다"}
CHOICES = {"members_changed": ["kept", "remade"], "lead_changed": ["remade", "kept", "discarded"], "dissolved": ["remade", "kept", "discarded"]}
# kept = 그대로 쓰기(옛 구성대로 보내기 포함), remade = 다시 만들기, discarded = 버리기. 첫 항목이 권하는 선택.


def classify(snapshot: dict, group_key: str, new_groups: list[dict], *, shop_id: str | None = None, at: str = "") -> dict | None:
    """스냅샷(만들 때의 그룹)을 새 판과 비교해 group_change를 만듭니다. 바뀐 것이 없으면 None (정리할 것이 아님).

    shop_id가 있으면(메일 초안은 안경원 단위) 그 안경원이 같은 그룹에 남았으면 다른 구성원이 바뀌어도 None입니다 (T1-11).
    group_change = {kind: members_changed·lead_changed·dissolved, added[], removed[], text, at, merged_into?}. 안경원은 번호만."""
    snap = {str(s) for s in (snapshot or {}).get("shop_ids") or []}
    by_key = {str(g["stable_key"]): g for g in new_groups}
    now_group = by_key.get(str(group_key))
    where = {str(m["shop_id"]): str(g["stable_key"]) for g in new_groups for m in g.get("members") or []}
    if shop_id is not None:
        if where.get(str(shop_id)) == str(group_key) and now_group:
            return None
        if now_group:
            return {"kind": "members_changed", "added": [], "removed": [str(shop_id)], "text": "이 안경원이 다른 그룹으로 옮겨졌습니다", "at": at}
    if not now_group:
        tally: dict[str, int] = {}
        for s in snap:
            if s in where:
                tally[where[s]] = tally.get(where[s], 0) + 1
        to = max(tally, key=lambda k: (tally[k], k)) if tally else None
        into = by_key.get(to) if to else None
        text = f"'{(snapshot or {}).get('label', '')}' 그룹이 '{into['label']}'에 합쳐졌습니다" if into else CHANGE_TEXT["dissolved"]
        return {"kind": "dissolved", "added": [], "removed": sorted(snap), "text": text, "at": at, **({"merged_into": {"key": to, "label": into["label"]}} if into else {})}
    now = _members(now_group)
    added, removed = sorted(now - snap), sorted(snap - now)
    if str(now_group.get("lead_product_id") or "") != str((snapshot or {}).get("lead_product") or ""):
        return {"kind": "lead_changed", "added": added, "removed": removed, "text": CHANGE_TEXT["lead_changed"], "at": at}
    if added or removed:
        return {"kind": "members_changed", "added": added, "removed": removed, "text": f"{CHANGE_TEXT['members_changed']}: +{len(added)} −{len(removed)}", "at": at}
    return None


def mark_unsent(token: str, *, at: str = "") -> dict:
    """[적용] 뒤 호출: 안 보낸 카탈로그·메일 초안마다 스냅샷과 지금 판을 비교해 group_change와 resolution(pending/kept)을 저장합니다.
    고르지 않은 것만 다시 비교하고, 브랜드가 이미 고른 것(remade·discarded)과 보낸 것은 건드리지 않습니다. 몇 번을 불러도 같은 결과."""
    raw = supabase.rpc_json(token, "brand_group_refs", {})
    groups = raw.get("groups") or []
    rows = []
    for it in raw.get("items") or []:
        if not (it.get("resolution") == "pending" or (it.get("resolution") == "kept" and not it.get("change"))):
            continue  # 브랜드가 이미 고른 것(그대로 쓰기로 고른 것 포함, remade·discarded)은 다시 건드리지 않음
        ch = classify(it.get("snapshot") or {}, str(it.get("group_key") or ""), groups, shop_id=it.get("shop_id"), at=at)
        rows.append({"table": it["table"], "id": str(it["id"]), "change": ch, "pending": ch is not None})
    if rows:
        supabase.rpc_json(token, "save_group_changes", {"p_rows": rows})
    return {"checked": len(rows), "pending": sum(1 for r in rows if r["pending"])}


def cleanup_list(token: str) -> dict:
    """"정리할 것" 목록: 적용 뒤 pending인 안 보낸 것. 항목마다 보이는 문구와 선택(권하는 것이 첫 번째). 적용한 판이 없으면 빈 목록."""
    try:
        mark_unsent(token)  # 적용 때 표시를 못 남겼어도 여기서 다시 맞춤 (몇 번을 불러도 같은 결과)
    except HTTPException:
        pass
    raw = supabase.rpc_json(token, "brand_group_refs", {})
    items = []
    for it in raw.get("items") or []:
        ch = it.get("change")
        if it.get("resolution") != "pending" or not isinstance(ch, dict):
            continue
        snap = it.get("snapshot") or {}
        items.append({"table": it["table"], "id": str(it["id"]), "label_then": snap.get("label", ""), "kind": ch.get("kind"), "text": ch.get("text", ""),
                      "added": ch.get("added", []), "removed": ch.get("removed", []), "merged_into": ch.get("merged_into"), "choices": CHOICES.get(ch.get("kind"), ["kept"]),
                      "note": "고르지 않아도 보낼 수 있습니다. 보낼 때 \"그룹이 바뀐 뒤에도 옛 구성입니다\" 한 줄이 보입니다."})
    return {"items": items, "count": len(items)}


def resolve(token: str, table: str, item_id: str, resolution: str) -> dict:
    supabase.rpc_json(token, "resolve_group_item", {"p_table": table, "p_id": item_id, "p_resolution": resolution})
    return {"table": table, "id": item_id, "resolution": resolution}


# ==== 주 1회 점검 (코드만, AI 없음) ===========================================================

CHECK_DAYS = 7  # 점검 주기
REGROUP_DAYS = {"monthly": 30, "weekly": 7}  # 묶는 주기 (manual은 없음)
RECOMMEND_PCT, RECOMMEND_COUNT = 0.20, 5  # 다시 묶기를 앞당겨 추천하는 기준: 전체의 20% 이상 또는 5곳 이상 [가설]
CADENCES = ("monthly", "weekly", "manual")


def _when(raw):
    from datetime import datetime
    try:
        return datetime.fromisoformat(str(raw).replace("Z", "+00:00")) if raw else None
    except ValueError:
        return None


def check_summary(inputs: dict, now) -> dict:
    """점검 숫자: 새로 더한 곳(지난 점검 뒤), 아직 못 더한 새 안경원, 새로 들어온 곳에 남은 곳, 지금 그룹과 덜 맞게 된 곳(들어올 때보다 15점 이상 낮음), 추천 여부."""
    st = inputs.get("settings") or {}
    groups = inputs.get("groups") or []
    last_check, last_regroup = _when(st.get("last_check_at")), _when(st.get("last_regroup_at"))
    cadence = st.get("group_cadence") if st.get("group_cadence") in CADENCES else "monthly"
    fits = fit_map(inputs.get("matches") or [])
    added = unassigned = 0
    weak: list[str] = []
    for g in groups:
        for m in g.get("members") or []:
            if g.get("kind") == "unassigned":
                unassigned += 1
                continue
            when = _when(m.get("added_at"))
            if m.get("source") == "added" and when and (last_check is None or when > last_check):
                added += 1
            joined, cur = m.get("fit"), fits.get((str(m["shop_id"]), str(g.get("lead_product_id"))))
            if isinstance(joined, int) and cur is not None and joined - cur >= MOVE_GAIN:
                weak.append(str(m["shop_id"]))
    total = sum(len(g.get("members") or []) for g in groups)
    waiting = len(new_shops(inputs)) if inputs.get("set") else 0
    pending = unassigned + len(weak)
    recommend = bool(total) and (pending / total >= RECOMMEND_PCT or pending >= RECOMMEND_COUNT)
    if not inputs.get("set"):
        due = bool(inputs.get("candidates"))  # 첫 묶기
    elif cadence == "manual":
        due = False
    else:
        due = last_regroup is None or (now - last_regroup).days >= REGROUP_DAYS[cadence]
    return {"cadence": cadence, "added": added, "waiting": waiting, "unassigned": unassigned, "weak": sorted(weak), "total": total, "recommend": recommend, "regroup_due": due,
            "check_due": last_check is None or (now - last_check).days >= CHECK_DAYS}


def run_check(token: str, *, now=None) -> dict:
    """브랜드가 그룹 화면을 열 때 부름. 점검 때가 됐으면(주 1회) 숫자를 세어 카드를 만들고, 아니면 숫자만 돌려줍니다. AI를 안 씁니다."""
    from datetime import datetime, timezone
    now = now or datetime.now(timezone.utc)
    inputs = supabase.rpc_json(token, "brand_group_inputs", {})
    s = check_summary(inputs, now)
    cards = []
    if s["check_due"]:
        if inputs.get("set"):
            cards.append({"kind": "group_check", "subject": {"added": s["added"], "waiting": s["waiting"], "unassigned": s["unassigned"], "weak": len(s["weak"]),
                                                              "text": f"이번 주: 새 안경원 {s['added']}곳을 그룹에 더했습니다 · 새로 들어온 곳 {s['unassigned']}곳 · 지금 그룹과 덜 맞는 곳 {len(s['weak'])}곳"}})
        if s["weak"]:
            cards.append({"kind": "group_shop_moved", "subject": {"shop_ids": s["weak"][:50], "text": f"{len(s['weak'])}곳이 지금 그룹과 덜 맞습니다. 옮겨 볼까요?"}})
        if s["recommend"] or s["regroup_due"]:
            why = "첫 묶기" if not inputs.get("set") else "묶을 때가 됐습니다" if s["regroup_due"] else "다시 묶기를 추천합니다"
            cards.append({"kind": "group_regroup", "subject": {"reason": why, "unassigned": s["unassigned"], "weak": len(s["weak"]), "text": f"{why}. 제안을 보고 [적용]해야 바뀝니다."}})
        out = supabase.rpc_json(token, "save_group_check", {"p_cards": cards[:5]})
        return {**s, "checked": True, "cards": out.get("cards", []), "suggested": inputs.get("suggested")}
    return {**s, "checked": False, "cards": [], "suggested": inputs.get("suggested")}


def set_cadence(token: str, cadence: str) -> dict:
    if cadence not in CADENCES:
        raise HTTPException(400, "묶는 주기는 매월·매주·직접만 중 하나입니다.")
    supabase.rpc_json(token, "set_group_cadence", {"p_cadence": cadence})
    return {"cadence": cadence}
