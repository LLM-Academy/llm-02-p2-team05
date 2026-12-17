"""점검(10회 점검) 계산: 기준 목록, 시험 결과 → 기준 × 라운드 칸, 규칙 판정.

기준 원본은 sql/check_items_v1.json이고, 점검을 만들 때 check_items 표에 넣습니다 (이미 있으면 그대로 둠).
칸 하나의 값: pass · fail · hold(검토 보류, 통과 아님) · skip · unimpl(미구현).
출처가 둘 이상(시험·검토·수동)이면 나쁜 쪽을 보입니다: fail > hold > pass > skip > unimpl.
"""

import json
import math
from functools import lru_cache

from fastapi import HTTPException

from src import config, supabase

VERSION = "check_items_v1"
ORDER = {"fail": 0, "hold": 1, "pass": 2, "skip": 3, "unimpl": 4}
CASE_TO_RESULT = {"passed": "pass", "failed": "fail", "error": "fail", "skipped": "skip", "unimpl": "unimpl"}
RULE_NEED = {"10/10": 1.0, ">=9/10": 0.9, ">=8/10+no_critical": 0.8}


@lru_cache(maxsize=1)
def source() -> dict:
    return json.loads(config.CHECK_ITEMS_FILE.read_text(encoding="utf-8"))


def file_items() -> list[dict]:
    return [{"id": i["id"], "criteria_version": source()["criteria_version"], "track": i["track"], "title": i["title"],
             "methods": i.get("methods", []), "case_names": i.get("case_names", []), "rule": i["rule"],
             "importance": i.get("importance", "must"), "ready": i.get("ready", True)} for i in source()["items"]]


def ensure_items(version: str = VERSION) -> list[dict]:
    """check_items 표에 이 버전이 없으면 원본 파일에서 넣고, 기준 목록을 돌려줍니다."""
    rows = supabase.select("check_items", {"select": "*", "criteria_version": f"eq.{version}", "limit": "500"})
    if version != source()["criteria_version"]:
        if rows:
            return sorted(rows, key=lambda r: (int(r["track"][1:]), r["id"]))
        raise HTTPException(400, "없는 기준 버전입니다.")
    if len(rows) != len(file_items()):  # 비었거나 파일에 기준이 늘었으면 파일 내용으로 맞춤
        supabase.upsert("check_items", file_items(), "criteria_version,id")
        rows = file_items()
    return sorted(rows, key=lambda r: (int(r["track"][1:]), r["id"]))


def tracks() -> dict:
    return source()["tracks"]


def main_tracks() -> list[str]:
    return source()["main_tracks"]


def worst(values: list[str]) -> str | None:
    return min(values, key=lambda v: ORDER[v]) if values else None


def combine_cases(statuses: list[str], total: int) -> str | None:
    """한 기준을 채점하는 시험들의 결과를 하나로. 실패가 하나라도 있으면 fail, 다 통과해야 pass. 아직 다 안 왔으면 None."""
    res = [CASE_TO_RESULT[s] for s in statuses if s in CASE_TO_RESULT]
    if "fail" in res:
        return "fail"
    if len(res) < total:
        return None
    if all(r == "unimpl" for r in res):
        return "unimpl"
    if "pass" in res:
        return "pass"
    return "skip"


def ingest(campaign_id: str, round_no: int, items: list[dict] | None = None) -> int:
    """이 점검·라운드의 모든 실행(e2e·안경원 e2e·하네스)의 시험 결과를 모아 기준 칸(source=test_case)을 채웁니다."""
    items = items or ensure_items()
    runs = supabase.select("test_runs", {"select": "id,started_at", "campaign_id": f"eq.{campaign_id}", "round_no": f"eq.{round_no}",
                                         "order": "started_at.asc", "limit": "50"})
    if not runs:
        return 0
    ids = ",".join(r["id"] for r in runs)
    by_name: dict[str, dict] = {}
    for c in supabase.select("test_cases", {"select": "id,run_id,name,status", "run_id": f"in.({ids})", "order": "id.asc", "limit": "5000"}):
        by_name[c["name"]] = c  # 나중 실행이 앞선 것을 덮음 (다시 돌린 경우)
    rows = []
    for it in items:
        names = it.get("case_names") or []
        found = [by_name[n] for n in names if n in by_name]
        if not found:
            continue
        res = combine_cases([c["status"] for c in found], len(names))
        if res:
            rows.append({"campaign_id": campaign_id, "round_no": round_no, "item_id": it["id"], "result": res, "source": "test_case",
                         "test_case_id": found[0]["id"], "note": None})
    if rows:
        supabase.upsert("check_results", rows, "campaign_id,round_no,item_id,source")
    return len(rows)


def evaluate(rule: str, cells: list[str | None], planned: int, critical: int = 0) -> dict:
    """한 기준의 라운드 칸들(없는 라운드는 None)로 규칙을 따져 상태를 냅니다.

    state: met(끝까지 충족) · ok(지금까지 충족, 진행 중) · fail(이제 채울 수 없음) · pending(아직 결과 없음) · unimpl(미구현)
    """
    decided = [c for c in cells if c in ("pass", "fail", "hold")]
    passes, fails = decided.count("pass"), len(decided) - decided.count("pass")
    flaky = passes > 0 and fails > 0
    if not decided:
        return {"state": "unimpl" if any(c == "unimpl" for c in cells) else "pending", "passes": 0, "decided": 0, "flaky": False}
    if rule == "once":
        state = "met" if passes else "fail"
    else:
        need = math.ceil(planned * RULE_NEED[rule] - 1e-9)
        if fails > planned - need or (rule == ">=8/10+no_critical" and critical):
            state = "fail"
        elif passes >= need:
            state = "met"
        else:
            state = "ok"
    return {"state": state, "passes": passes, "decided": len(decided), "flaky": flaky}


def campaign_matrix(camp: dict) -> dict:
    """점검 하나의 기준 × 라운드 표."""
    items = ensure_items(camp["criteria_version"])
    planned = camp["rounds_planned"]
    results = supabase.select("check_results", {"select": "round_no,item_id,result,source,test_case_id,note,entered_by,at",
                                                "campaign_id": f"eq.{camp['id']}", "limit": "10000"})
    sheets = _critical(camp["id"])
    cell: dict[tuple, list[dict]] = {}
    for r in results:
        cell.setdefault((r["item_id"], r["round_no"]), []).append(r)
    done_rounds = sorted({r["round_no"] for r in results})
    out: dict[str, dict] = {}
    for it in items:
        cells, dissent, sources = {}, {}, {}
        for n in range(1, planned + 1):
            rs = cell.get((it["id"], n), [])
            cells[n] = worst([r["result"] for r in rs])
            sources[n] = {r["source"]: r["result"] for r in rs}
            dissent[n] = len({r["result"] for r in rs}) > 1  # 출처끼리 다르게 봄
        ev = evaluate(it["rule"], [cells[n] for n in range(1, planned + 1)], planned, sheets.get(it["id"], 0))
        if not it.get("ready", True) and ev["state"] == "pending":
            ev["state"] = "unimpl"
        t = out.setdefault(it["track"], {"track": it["track"], "name": tracks().get(it["track"], ""), "items": [],
                                         "main": it["track"] in main_tracks(), "must_total": 0, "must_met": 0, "unimpl": 0})
        t["items"].append({"id": it["id"], "title": it["title"], "rule": it["rule"], "importance": it["importance"],
                           "methods": it["methods"], "case_names": it["case_names"], "ready": it.get("ready", True),
                           "cells": cells, "sources": sources, "dissent": dissent, "critical": sheets.get(it["id"], 0)} | ev)
        if it["importance"] == "must" and ev["state"] != "unimpl":
            t["must_total"] += 1
            t["must_met"] += ev["state"] in ("met", "ok")
        t["unimpl"] += ev["state"] == "unimpl"
    return {"campaign": camp, "rounds_planned": planned, "rounds_done": len(done_rounds), "done_rounds": done_rounds,
            "tracks": sorted(out.values(), key=lambda t: int(t["track"][1:]))}


def _critical(campaign_id: str) -> dict[str, int]:
    """검토표에서 '아니오 + 심각'으로 적힌 기준별 수 (다시 본 결과가 있으면 그것을 따름)."""
    revs = supabase.select("test_reviews", {"select": "id", "campaign_id": f"eq.{campaign_id}", "limit": "500"})
    if not revs:
        return {}
    ids = ",".join(str(r["id"]) for r in revs)
    out: dict[str, int] = {}
    rows = supabase.select("review_sheets", {"select": "item_id,answer,severity,recheck,case_name", "review_id": f"in.({ids})", "limit": "10000"})
    last: dict[tuple, dict] = {}
    for r in rows:  # 같은 시험·기준은 재검토 줄이 앞선 줄을 대신함
        k = (r["case_name"], r["item_id"])
        if k not in last or r.get("recheck"):
            last[k] = r
    for r in last.values():
        if r["answer"] == "no" and r.get("severity") == "critical":
            out[r["item_id"]] = out.get(r["item_id"], 0) + 1
    return out
