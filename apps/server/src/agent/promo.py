"""그룹 단위 카탈로그(A5~A8)와 맞춤 메일(C3)을 만들어 저장하는 부르는 쪽. 설계: docs/agent/20261215_agent_master_v7.md 3-3, 3-5, 10절 10·11단계,
docs/agent/20261216_shop_grouping_ops_v1.md 4절.

흐름 (그룹 하나 기준, 사람이 누르는 곳은 ◆)
  ◆그룹 승인(F5) → catalog(): A5 홍보 기획(kind=catalog, **그룹의 주 카드가 메시지**) → 디자인·글(tasks.catalog, 기획안을 따름) → promo_docs 저장(그룹 스냅샷 굳힘)
  ◆카탈로그 승인(approve) → mail(): 안경원마다 병렬로 C3 mail_plan → 카드마다 한 구역, 맞는 제품 없는 카드는 뺌 → proposal_drafts 저장
  ◆메일 한 번에 승인(approve) → 웹이 보냄(임시보관함·proposals) → mark_sent()
PDF는 웹의 "PDF로 저장·인쇄"(웹 카탈로그 링크 화면)로 만듭니다. 서버는 PDF 파일을 만들지 않습니다.
안경원 이름·연락처는 AI 입력에도 응답에도 없습니다 (안경원 번호만).
"""

import contextvars
import os
from concurrent.futures import ThreadPoolExecutor

from fastapi import HTTPException

from src import supabase
from src.agent import mail_plan, promo_plan, registry, tasks

MAX_SHOPS = 40  # 한 번에 메일을 만드는 안경원 수 (호출은 안경원마다 AI 1번)
WORKERS = 6
MATERIAL = {"titanium": "티타늄", "acetate": "아세테이트", "metal": "금속", "soft": "유연 소재"}


def facts_of(p: dict) -> dict[str, str]:
    """제품 한 개의 사실 (이미 확인한 DB 값만, 글로 바꿈)."""
    out = {"이름": str(p.get("name") or "")}
    if m := MATERIAL.get(str(p.get("material_group") or "")):
        out["소재"] = m
    if p.get("weight"):
        out["무게"] = f"{p['weight']}g"
    if p.get("moq"):
        out["최소 주문"] = f"{p['moq']}개"
    if p.get("lead"):
        out["납기"] = f"{p['lead']}일"
    return {k: v for k, v in out.items() if v}


def photo_url(path: str) -> str:
    """product-photos 저장소의 공개 주소. 예시 안경('sample:s2')이나 주소를 못 만들면 빈 글."""
    base = os.getenv("SUPABASE_URL", "").rstrip("/")
    return f"{base}/storage/v1/object/public/product-photos/{path}" if base.startswith("https://") and path and not path.startswith("sample:") and ".." not in path else ""


def wants_by_shop(inputs: dict) -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = {}
    for w in inputs.get("wants") or []:
        out.setdefault(str(w["shop_id"]), []).append({"id": str(w["id"]), "label": w.get("label") or "", "priority": w.get("priority")})
    return out


def lead_card(inputs: dict) -> dict:
    """그룹의 주 카드: 앞세우는 제품에서 구성원이 가장 많이 "가장 맞는 카드"로 꼽은 카드 이름 (같은 이름은 합쳐 셈).
    없으면 구성원 카드 가운데 우선순위 1인 이름이 가장 많은 것, 그것도 없으면 그룹 이름."""
    g = inputs.get("group") or {}
    labels = {str(w["id"]): str(w.get("label") or "").strip() for w in inputs.get("wants") or []}
    count: dict[str, int] = {}
    for m in inputs.get("matches") or []:
        if str(m.get("product_id")) == str(g.get("lead_product_id")) and (lab := labels.get(str(m.get("best_want_id") or ""))):
            count[lab] = count.get(lab, 0) + 1
    if not count:
        for w in inputs.get("wants") or []:
            if w.get("priority") == 1 and (lab := str(w.get("label") or "").strip()):
                count[lab] = count.get(lab, 0) + 1
    if count:
        label = sorted(count.items(), key=lambda t: (-t[1], t[0]))[0][0]
        return {"label": label[:40], "summary": "", "shops": count[label]}
    return {"label": str(g.get("label") or "")[:40], "summary": str(g.get("trait") or "")[:80], "shops": 0}


def ordered_products(inputs: dict) -> list[dict]:
    """카탈로그에 담을 제품: 앞세우는 제품이 먼저, 나머지는 구성원 점수 합이 높은 순."""
    lead = str((inputs.get("group") or {}).get("lead_product_id") or "")
    total: dict[str, int] = {}
    for m in inputs.get("matches") or []:
        total[str(m.get("product_id"))] = total.get(str(m.get("product_id")), 0) + int(m.get("final") or 0)
    return sorted(inputs.get("products") or [], key=lambda p: (str(p["id"]) != lead, -total.get(str(p["id"]), 0), str(p["id"])))


NEW_DAYS = 7  # 새로 들어온 곳으로 세는 기간 (group.CHECK_DAYS와 같음)


def _new_count(members: list[dict], now) -> int:
    """지금 그룹에 새 안경원 더하기(source=added)로 들어온 지 NEW_DAYS일 안인 구성원 수."""
    from datetime import datetime
    n = 0
    for m in members:
        try:
            when = datetime.fromisoformat(str(m.get("added_at")).replace("Z", "+00:00"))
        except ValueError:
            continue
        if m.get("source") == "added" and 0 <= (now - when).total_seconds() < NEW_DAYS * 86400:
            n += 1
    return n


def groups(token: str, *, now=None) -> dict:
    """지금 승인된 판의 그룹 목록 (읽기만, AI 없음). 안경원은 번호만 돌려줍니다 (이름·연락처 없음, 화면이 번호로 붙임). "새로 들어온 곳"(unassigned)은 카탈로그를 만들 수 없어 뺍니다.
    set_id = 지금 판 번호 (보낸 기록에 적음), suggested = 아직 적용 안 한 제안 판 {id, version, input_hash} 또는 None (변경 비교는 이 id로 /compare)."""
    from datetime import datetime, timezone
    now = now or datetime.now(timezone.utc)
    raw = supabase.rpc_json(token, "brand_group_inputs", {})
    names = {str(p["id"]): str(p.get("name") or "") for p in raw.get("products") or []}
    return {"set_id": (raw.get("set") or {}).get("id"), "suggested": raw.get("suggested"),
            "groups": [{"id": g["id"], "label": g.get("label") or "", "trait": g.get("trait") or "", "lead_product_id": g.get("lead_product_id"),
                        "lead_name": names.get(str(g.get("lead_product_id")), ""), "members": len(g.get("members") or []),
                        "shop_ids": [str(m["shop_id"]) for m in g.get("members") or []], "new_count": _new_count(g.get("members") or [], now)}
                       for g in raw.get("groups") or [] if g.get("kind") != "unassigned" and g.get("lead_product_id")]}


def _inputs(token: str, group_id: str) -> dict:
    try:
        return supabase.rpc_json(token, "promo_group_inputs", {"p_group": group_id})
    except HTTPException:
        raise
    except Exception as e:  # noqa: BLE001
        raise HTTPException(404, "그룹을 찾지 못했습니다.") from e


def catalog(token: str, group_id: str, brand: dict[str, str], note: str = "", *, request_id: str | None = None) -> dict:
    """그룹 카탈로그 한 권: 기획(A5) → 디자인·글 → 저장. 같은 그룹의 아직 안 보낸 옛 카탈로그는 "다시 만듦"으로 표시됩니다."""
    inputs = _inputs(token, group_id)
    prods = ordered_products(inputs)
    if not prods:
        raise HTTPException(409, "이 그룹에 담을 제품이 없습니다. 먼저 매칭을 해 주세요.")
    card = lead_card(inputs)
    g = inputs["group"]
    facts = {f"제품 {i + 1} {k}": v for i, p in enumerate(prods) for k, v in facts_of(p).items()}
    facts["주 카드"] = card["label"]
    plan = registry.run_agent("promo_plan", promo_plan.In(kind="catalog", facts=facts, group={"label": g["label"], "trait": g.get("trait") or "", "lead_card": card, "products": [p["name"] for p in prods]}),
                              token=token, subject={"kind": "group", "id": group_id}, request_id=request_id)
    brief = (plan.out or {}).get("brief") or {}
    group = {"label": str(g.get("label") or ""), "trait": str(g.get("trait") or ""), "lead_product": str(prods[0]["name"])}
    if group["label"] == card["label"]:  # 카드가 없어 그룹 이름이 메시지가 된 경우: 이름을 글에서 빼는 검사를 하지 않습니다
        group.pop("label")
    text = tasks.catalog(brand, [facts_of(p) | {"name": str(p["name"])} for p in prods], note, brief=brief, group=group)
    doc = {"brief_message": brief.get("message", ""), "lead_card": card["label"], "product_ids": [str(p["id"]) for p in prods], "text": {k: text[k] for k in ("collection", "intro", "brand_line", "features", "wear", "lines")}, "design": text["design"]}
    saved = supabase.rpc_json(token, "save_promo_doc", {"p_group": group_id, "p_lead_product": g.get("lead_product_id"), "p_brief": brief, "p_doc": doc})
    return {"id": saved["id"], "brief": brief, "doc": doc, "source": plan.source, "group_snapshot": saved.get("group_snapshot")}


def _mail_one(inp: mail_plan.In, token: str, request_id: str | None) -> dict:
    res = registry.run_agent("mail_plan", inp, token=token, subject={"kind": "shop", "id": inp.shop_id}, request_id=request_id, waits="mail_approve")
    plan = (res.out or {}).get("plan") or mail_plan.by_rule(inp)["plan"]
    return {"shop_id": inp.shop_id, "source": res.source if res.source == "ai" else "fallback", "sections": inp.sections, "plan": plan, **mail_plan.render(inp, plan)}


def mail(token: str, group_id: str, doc_id: str, brand_name: str, catalog_link: str = "", *, request_id: str | None = None) -> dict:
    """안경원마다 병렬로 맞춤 메일 초안을 만들어 저장합니다. 맞는 제품이 하나도 없는 안경원은 초안을 만들지 않고 skipped에 이유를 적습니다."""
    inputs = _inputs(token, group_id)
    products = {str(p["id"]): mail_plan.Prod(id=str(p["id"]), name=str(p.get("name") or ""), facts={k: v for k, v in facts_of(p).items() if k != "이름"}, image=photo_url(str(p.get("image") or ""))) for p in inputs.get("products") or []}
    wants, sent = wants_by_shop(inputs), {}
    for s in inputs.get("sent") or []:
        sent.setdefault(str(s["shop_id"]), set()).add(str(s["item_key"]))
    shops = [str(s) for s in inputs.get("members") or []][:MAX_SHOPS]
    jobs, skipped = [], []
    for sid in shops:
        mine = [m for m in inputs.get("matches") or [] if str(m.get("shop_id")) == sid]
        sections = mail_plan.plan_sections(wants.get(sid, []), mine, products, sent.get(sid, set()))
        if sections:
            jobs.append(mail_plan.In(brand=brand_name, shop_id=sid, sections=sections, catalog_link=catalog_link))
        else:
            skipped.append({"shop_id": sid, "reason": "맞는 제품이 없음"})
    if not jobs:
        return {"doc_id": doc_id, "drafts": [], "skipped": skipped}
    with ThreadPoolExecutor(max_workers=min(WORKERS, len(jobs))) as pool:  # 안경원마다 병렬
        drafts = list(pool.map(lambda j: contextvars.copy_context().run(_mail_one, j, token, request_id), jobs))
    rows = [{"shop_id": d["shop_id"], "subject": d["subject"], "body_text": d["body_text"], "body_html": d["body_html"], "source": d["source"],
             "sections": [{"want_id": s.want_id, "label": s.label, "products": [{"id": p.id, "name": p.name} for p in s.products], "why": d["plan"]["whys"].get(s.want_id, "")} for s in d["sections"]]} for d in drafts]
    saved = supabase.rpc_json(token, "save_proposal_drafts", {"p_doc": doc_id, "p_rows": rows})
    return {"doc_id": doc_id, "drafts": [{k: r[k] for k in ("shop_id", "subject", "body_text", "source", "sections")} for r in rows], "ids": saved.get("ids", []), "skipped": skipped}


def approve(token: str, doc_id: str, what: str) -> dict:
    return supabase.rpc_json(token, "approve_promo", {"p_doc": doc_id, "p_what": what})


def drafts(token: str, doc_id: str) -> dict:
    return {"drafts": supabase.rpc_json(token, "promo_drafts_of", {"p_doc": doc_id})}


def mark_sent(token: str, ids: list[str]) -> dict:
    return {"sent": supabase.rpc_json(token, "mark_drafts_sent", {"p_ids": ids})}
