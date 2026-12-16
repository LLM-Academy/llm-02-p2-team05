"""안경원 그룹 묶기(C2) ① 새 안경원 더하기. 가짜 Supabase·가짜 매칭만 씁니다 (실제 AI·DB를 부르지 않음). 입력은 모두 지어낸 값.

켜지는 기준: T1-08 (새 안경원 1곳을 더하면 그 안경원만 그룹에 들어가거나 "새로 들어온 곳"으로 가고 다른 것은 안 바뀜).
"""

import copy
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src import supabase
from src.agent import group, match
from src.main import app

client = TestClient(app)
SQL = Path(__file__).resolve().parents[1] / "sql"
S = {c: f"0000000{i}-0000-4000-8000-000000000000" for i, c in enumerate("ABCDEF", 1)}  # 지어낸 안경원 A~F


def member(sid):
    return {"shop_id": S[sid], "source": "full", "fit": 80, "pinned": False}


def state(**more):
    base = {"set": {"id": "set1", "version": 1}, "settings": {"group_cadence": "monthly"},
            "groups": [{"id": "g-ti", "stable_key": "k1", "kind": "normal", "label": "가벼운 티타늄", "trait": "", "lead_product_id": "P1", "members": [member("A"), member("B")]},
                       {"id": "g-ac", "stable_key": "k2", "kind": "normal", "label": "두툼한 뿔테", "trait": "", "lead_product_id": "P2", "members": [member("C")]}],
            "products": [{"id": "P1", "name": "예시 모델 A"}, {"id": "P2", "name": "예시 모델 B"}],
            "candidates": [S[x] for x in "ABCDE"], "matches": []}
    return {**base, **more}


def row(sid, fit, source="ai"):
    return {"id": sid, "judged": True, "fit_base": fit, "final": fit, "from": source}


@pytest.fixture
def fake(monkeypatch):
    got = {"saved": [], "match": [], "scores": {}}

    def rpc(token, name, body):
        if name == "brand_group_inputs":
            return copy.deepcopy(got["state"])
        if name == "save_group_additions":
            got["saved"] += body["p_rows"]
            return len(body["p_rows"])
        raise AssertionError(name)

    def compute(token, pid, ids, request_id=None):
        got["match"].append((pid, list(ids)))
        return {"shops": [row(i, got["scores"].get((i, pid), 0)) for i in ids], "source": "ai"}

    monkeypatch.setattr(supabase, "rpc_json", rpc)
    monkeypatch.setattr(match, "compute", compute)
    got["state"] = state()
    return got


def test_new_shop_goes_to_best_group_and_only_it_is_saved(fake):
    fake["scores"] = {(S["D"], "P1"): 72, (S["D"], "P2"): 90}
    out = group.add_new_shops("t")
    assert {"shop_id": S["D"], "group_id": "g-ac", "fit": 90} in fake["saved"]
    assert [a["shop_id"] for a in out["added"]][0] == S["D"]
    assert {r["shop_id"] for r in fake["saved"]}.isdisjoint({S["A"], S["B"], S["C"]})  # 이미 있는 곳은 안 건드림


def test_below_threshold_goes_to_unassigned(fake):
    fake["scores"] = {(S["D"], "P1"): 55, (S["D"], "P2"): 40}
    group.add_new_shops("t")
    d = next(r for r in fake["saved"] if r["shop_id"] == S["D"])
    assert d["group_id"] == ""  # 새로 들어온 곳
    assert d["fit"] == 55


def test_tie_prefers_larger_group_then_stable_order(fake):
    s = state()
    fits = {(S["D"], "P1"): 70, (S["D"], "P2"): 70}
    assert group.choose_group(S["D"], s["groups"], fits)[0] == "g-ti"  # 구성원 2 > 1
    s["groups"][1]["members"] += [member("E"), member("F")]
    assert group.choose_group(S["D"], s["groups"], fits)[0] == "g-ac"


def test_no_new_shop_means_no_calls(fake):
    fake["state"] = state(candidates=[S["A"], S["B"]])
    out = group.add_new_shops("t")
    assert out["added"] == [] and fake["match"] == [] and fake["saved"] == []


def test_without_approved_set_does_nothing(fake):
    fake["state"] = state(set=None, groups=[])
    out = group.add_new_shops("t")
    assert out["no_set"] and fake["match"] == [] and fake["saved"] == []


def test_matches_only_lead_products_of_new_shops(fake):
    group.add_new_shops("t")
    assert sorted(p for p, _ in fake["match"]) == ["P1", "P2"]
    assert all(set(ids) == {S["D"], S["E"]} for _, ids in fake["match"])  # 기존 안경원은 다시 매칭하지 않음


def test_fallback_scores_are_not_used(fake, monkeypatch):
    monkeypatch.setattr(match, "compute", lambda *a, **k: {"shops": [row(S["D"], 99, "fallback"), row(S["E"], 99, "fallback")], "source": "fallback"})
    group.add_new_shops("t")
    assert all(r["group_id"] == "" for r in fake["saved"])  # AI가 안 됐을 땐 그룹에 넣지 않고 "새로 들어온 곳"


def test_route_returns_ids_and_note_only(fake):
    r = client.post("/ai/group/add")
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"added", "unassigned", "note", "no_set"} and "새 안경원" in body["note"]
    assert "name" not in str(body)  # 안경원 이름·연락처는 돌려주지 않음 (번호만)


def test_sql_has_snapshot_columns_and_one_approved_index():
    sql = (SQL / "shop_groups_v1.sql").read_text(encoding="utf-8")
    for needle in ("shop_group_sets_one_approved", "group_snapshot", "group_change", "resolution", "group_set_id", "group_key", "brand_settings", "suggestion_cards",
                   "save_group_additions", "proposal_group_marks", "record_proposal_group"):
        assert needle in sql
    assert "alter table public.proposals" not in sql  # 안경원이 읽는 표에는 그룹 칸을 안 더함
    v12 = (SQL / "ai_calls_v12.sql").read_text(encoding="utf-8")
    assert "/ai/group/add" in v12 and "'group'" in v12 and "'/ai/match'" in v12  # v11 허용 목록을 이어서


def test_match_calls_are_capped(fake):
    many = [{"id": f"g{i}", "stable_key": f"k{i}", "kind": "normal", "label": "x", "lead_product_id": f"P{i}", "members": [member("A")]} for i in range(30)]
    fake["state"] = state(groups=many, candidates=[f"0000{i:04d}-0000-4000-8000-000000000000" for i in range(60)])
    group.add_new_shops("t")
    assert len(fake["match"]) <= group.MAX_LEADS * 2  # 제품 8 × 안경원 20곳(10곳씩 2번)
