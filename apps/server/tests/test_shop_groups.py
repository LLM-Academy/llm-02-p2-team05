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


# ==== ② 다시 묶기 ===========================================================================
# 지어낸 안경원 12곳, 제품 P1(티타늄)·P2(뿔테)·P3(선글라스). 지금 판 v1: 티타늄 6곳, 뿔테 4곳, 새로 들어온 곳 2곳.

from src.agent import llm, review as review_mod  # noqa: E402
from src.agent.registry import run_agent  # noqa: E402
from tests.test_shop_agents import db, fake_llm  # noqa: E402, F401

T = [f"1000000{i:02d}-0000-4000-8000-000000000000" for i in range(12)]  # 안경원 12곳


def old_state(extra_members=None):
    def g(i, key, label, lead, ids, kind="normal"):
        return {"id": i, "stable_key": key, "kind": kind, "label": label, "trait": "", "lead_product_id": lead,
                "members": [{"shop_id": s, "source": "full", "fit": 80, "pinned": False} for s in ids]}
    return [g("og1", "k-ti", "가벼운 티타늄", "P1", T[0:6]), g("og2", "k-ac", "두툼한 뿔테", "P2", T[6:10]), g("og3", "k-un", "새로 들어온 곳", None, T[10:12], "unassigned")]


def fits_for(best):
    """best: 안경원 번호 → 가장 맞는 제품. 맞는 제품 90, 나머지 30."""
    return {(s, p): (90 if best.get(s) == p else 30) for s in T for p in ("P1", "P2", "P3")}


def prop(*groups):
    return [{"label": l, "trait": "", "lead_product_id": p, "shop_ids": ids} for l, p, ids in groups]


def test_identical_input_keeps_keys_and_moves_nobody():
    best = {**{s: "P1" for s in T[0:6]}, **{s: "P2" for s in T[6:10]}, **{s: "P1" for s in T[10:12]}}
    out = group.stitch(old_state(), prop(("티타늄 가볍게", "P1", T[0:6]), ("뿔테", "P2", T[6:10])), fits_for(best), shops=T)
    keys = {g["key"] for g in out["groups"]}
    assert {"k-ti", "k-ac"} <= keys  # stable_key 이어짐
    assert out["stats"]["moved"] == 0 and out["stats"]["same"] == 2
    ti = next(g for g in out["groups"] if g["key"] == "k-ti")
    assert ti["label"] == "가벼운 티타늄"  # 앞세울 제품이 같으면 이름도 이어받음 (AI의 새 이름 "티타늄 가볍게"는 안 씀)
    un = next(g for g in out["groups"] if g["kind"] == "unassigned")
    assert [m["shop_id"] for m in un["members"]] == T[10:12] and un["key"] == "k-un"


def test_move_needs_15_point_gain():
    best = {**{s: "P1" for s in T[0:6]}, **{s: "P2" for s in T[6:10]}}
    fits = fits_for(best)
    fits[(T[0], "P1")], fits[(T[0], "P2")] = 70, 80  # 10점 차: 안 옮김
    fits[(T[1], "P1")], fits[(T[1], "P2")] = 60, 80  # 20점 차: 옮김
    out = group.stitch(old_state(), prop(("a", "P1", T[2:6]), ("b", "P2", [T[0], T[1], *T[6:10]])), fits, shops=T)
    where = {m["shop_id"]: g["key"] for g in out["groups"] for m in g["members"]}
    assert where[T[0]] == "k-ti" and where[T[1]] == "k-ac"
    assert out["stats"]["moved"] == 1
    moved = next(m for g in out["groups"] for m in g["members"] if m["shop_id"] == T[1])
    assert moved["source"] == "moved"


def test_overlap_50_percent_inherits_key_even_if_lead_changes():
    fits = fits_for({s: "P3" for s in T})
    out = group.stitch(old_state(), prop(("선글라스 쪽", "P3", T[0:4]), ("뿔테", "P2", T[6:10])), fits, shops=T)
    ti = next(g for g in out["groups"] if g["lead_product_id"] == "P3")
    assert ti["key"] == "k-ti" and ti["label"] == "선글라스 쪽"  # 키는 같고, 앞세울 제품이 바뀌어 이름은 새 것
    assert out["stats"]["renamed"] == 1


def test_big_change_flag_over_30_percent():
    old = [old_state()[0] | {"members": [{"shop_id": x} for x in T[0:6]]}, old_state()[1] | {"members": [{"shop_id": x} for x in T[6:12]]}]
    fits = {(s_, p): 30 for s_ in T for p in ("P1", "P2")}
    new1, new2 = T[0:3] + T[6:9], T[3:6] + T[9:12]  # 두 그룹이 절반씩 섞임
    for x in new1:
        fits[(x, "P1")] = 90
    for x in new2:
        fits[(x, "P2")] = 90
    out = group.stitch(old, prop(("a", "P1", new1), ("b", "P2", new2)), fits, shops=T)
    assert out["stats"]["moved"] == 6 and out["stats"]["moved_pct"] == 50 and out["stats"]["big"] is True


def test_group_with_one_member_is_merged_into_nearest():
    fits = {(s_, p): 10 for s_ in T for p in ("P1", "P2", "P3")}
    fits[(T[8], "P2")] = 70
    out = group.stitch(old_state(), prop(("a", "P1", T[0:6]), ("b", "P2", T[6:8]), ("lonely", "P3", [T[8]])), fits, shops=T[0:10])
    assert all(len(g["members"]) >= 2 for g in out["groups"])
    assert next(m for g in out["groups"] for m in g["members"] if m["shop_id"] == T[8])  # 어느 곳엔가 들어감 (사라지지 않음)


def test_pinned_shop_never_moves():
    fits = fits_for({s: "P2" for s in T})
    out = group.stitch(old_state(), prop(("a", "P1", T[1:6]), ("b", "P2", [T[0], *T[6:10]])), fits, shops=T, pinned={T[0]})
    m = next(m for g in out["groups"] for m in g["members"] if m["shop_id"] == T[0])
    assert next(g for g in out["groups"] if m in g["members"])["key"] == "k-ti" and m["source"] == "pinned"


def test_same_input_same_result_deterministic():
    fits = fits_for({s: "P1" for s in T})
    a = group.stitch([], prop(("a", "P1", T[0:6]), ("b", "P2", T[6:12])), fits, shops=T, seed="h")
    b = group.stitch([], prop(("a", "P1", T[0:6]), ("b", "P2", T[6:12])), fits, shops=T, seed="h")
    assert a == b and len({g["key"] for g in a["groups"]}) == 2


def test_clean_groups_drops_unknown_and_duplicate_shops():
    inp = group.GroupIn(products=[{"id": "P1", "name": "예시 모델 A"}], shops=[{"id": T[0], "fits": {"P1": 90}}, {"id": T[1], "fits": {"P1": 80}}])
    got = group.clean_groups({"groups": [{"label": "문의는 010-1234-5678", "trait": "", "lead_product_id": "PX", "shop_ids": [T[0], "unknown", T[0]]},
                                         {"label": "둘째", "lead_product_id": "P1", "shop_ids": [T[0], T[1]]}]}, inp)
    assert got[0]["shop_ids"] == [T[0]] and got[0]["lead_product_id"] == "P1" and "010" not in got[0]["label"]  # 연락처 든 이름은 버리고 제품 이름으로
    assert got[1]["shop_ids"] == [T[1]]  # 안경원은 한 번만


@pytest.fixture
def regroup_env(monkeypatch, db):
    got = {"saved": [], "rpc": [], "state": {"set": {"id": "set1", "version": 1}, "groups": old_state(), "products": [{"id": p, "name": f"모델 {p}"} for p in ("P1", "P2", "P3")],
                                                 "candidates": T, "matches": [], "suggested": None}}
    best = {**{s: "P1" for s in T[0:6]}, **{s: "P2" for s in T[6:10]}, **{s: "P1" for s in T[10:12]}}

    def rpc(token, name, body):
        got["rpc"].append(name)
        if name == "brand_group_inputs":
            return copy.deepcopy(got["state"])
        if name == "save_group_set":
            got["saved"].append(body)
            return {"id": "new1", "version": 2}
        if name == "brand_group_compare":
            groups = [{"id": f"n{i}", "stable_key": g["key"], "kind": g["kind"], "label": g["label"], "members": [{"shop_id": m["shop_id"]} for m in g["members"]]}
                      for i, g in enumerate(got["saved"][-1]["p_groups"])] if got["saved"] else []
            return {"new": {"id": "new1", "version": 2, "status": "suggested", "made_by": "ai", "stats": got["saved"][-1]["p_stats"], "groups": groups},
                    "old": {"id": "set1", "version": 1, "groups": [{"id": g["id"], "stable_key": g["stable_key"], "kind": g["kind"], "label": g["label"], "members": g["members"]} for g in old_state()]}}
        raise AssertionError(name)

    monkeypatch.setattr(supabase, "rpc_json", rpc)
    monkeypatch.setattr(match, "compute", lambda token, pid, ids, request_id=None: {"shops": [{"id": i, "judged": True, "from": "ai", "fit_base": 90 if best.get(i) == pid else 30, "final": 90} for i in ids], "source": "ai"})
    monkeypatch.setattr("src.agent.group.review", lambda *a, **k: ({}, True))
    got["db"] = db
    return got


def test_regroup_saves_suggestion_only_and_returns_compare(regroup_env, monkeypatch):
    ai = {"groups": [{"label": "티타늄 새 이름", "trait": "가벼운 티타늄을 찾는 곳", "lead_product_id": "P1", "shop_ids": T[0:6] + T[10:12]},
                     {"label": "두툼한 뿔테", "trait": "", "lead_product_id": "P2", "shop_ids": T[6:10]}], "unassigned": []}
    asked = fake_llm(monkeypatch, ai)
    out = group.regroup("t")
    assert set(regroup_env["rpc"]) <= {"brand_group_inputs", "save_group_set", "brand_group_compare"}  # apply·discard는 부르지 않음: 지금 판은 안 바뀜
    assert asked[0][0] == "group" and "current" in asked[0][1] and asked[0][1]["current"][0]["key"] == "k-ti"  # 지금 그룹이 입력에 들어감
    assert out["source"] == "ai" and out["stats"]["moved"] == 0 and out["big"] is False
    saved = regroup_env["saved"][0]
    assert saved["p_based_on"] == "set1" and saved["p_made_by"] == "ai"
    ti = next(g for g in saved["p_groups"] if g["key"] == "k-ti")
    assert len(ti["members"]) == 8 and ti["label"] == "가벼운 티타늄"  # 새로 들어온 곳 2곳이 티타늄에 들어옴, 이름은 이어받음
    assert any(g["label"] == "가벼운 티타늄" and len(g["joined"]) == 2 for g in out["view"]["groups"])
    assert "name" not in str(out["view"]["groups"][0].get("joined"))  # 번호만


def test_regroup_without_ai_uses_rule_and_marks_fallback(regroup_env, monkeypatch):
    fake_llm(monkeypatch, llm.AIError("down"))
    out = group.regroup("t")
    assert out["source"] == "fallback" and regroup_env["saved"][0]["p_made_by"] == "fallback"
    assert out["stats"]["moved"] == 0  # 규칙 묶음도 지금 그룹과 이어 붙임


def test_regroup_reuses_saved_suggestion_for_same_input(regroup_env, monkeypatch):
    fake_llm(monkeypatch, {"groups": [{"label": "a", "lead_product_id": "P1", "shop_ids": T[0:6]}, {"label": "b", "lead_product_id": "P2", "shop_ids": T[6:10]}], "unassigned": []})
    group.regroup("t")
    h = regroup_env["saved"][0]["p_input_hash"]
    regroup_env["state"]["suggested"] = {"id": "new1", "input_hash": h}
    asked = fake_llm(monkeypatch, {"groups": []})
    out = group.regroup("t")
    assert asked == [] and out["reused"] is True  # 같은 입력이면 AI를 다시 부르지 않음 (캐시)


def test_apply_requires_confirm_for_big_change(monkeypatch):
    calls = []

    def rpc(token, name, body):
        calls.append(name)
        return {"new": {"stats": {"big": True}}} if name == "brand_group_compare" else {"id": "x"}
    monkeypatch.setattr(supabase, "rpc_json", rpc)
    r = client.post("/ai/group/apply", json={"set_id": "11111111-1111-4111-8111-111111111111"})
    assert r.status_code == 409 and "apply_group_set" not in calls
    r = client.post("/ai/group/apply", json={"set_id": "11111111-1111-4111-8111-111111111111", "confirm_big": True})
    assert r.status_code == 200 and "apply_group_set" in calls


def test_discard_only_calls_discard(monkeypatch):
    calls = []
    monkeypatch.setattr(supabase, "rpc_json", lambda token, name, body: calls.append(name) or {"id": "x", "status": "dismissed"})
    assert client.post("/ai/group/discard", json={"set_id": "11111111-1111-4111-8111-111111111111"}).status_code == 200
    assert calls == ["discard_group_set"]


def test_sql_regroup_functions():
    sql = (SQL / "shop_groups_v1.sql").read_text(encoding="utf-8")
    for needle in ("save_group_set", "apply_group_set", "discard_group_set", "brand_group_compare", "'archived'", "'dismissed'", "stale"):
        assert needle in sql
    assert "revoke all on function public.group_set_groups(uuid) from public, anon, authenticated" in sql  # 안쪽 도우미는 직접 못 부름


# ==== ③ 정리할 것·점검 카드·주기 ==============================================================
# 켜지는 기준: T1-11 ([적용] 뒤 안 보낸 카탈로그·메일 초안에 "그룹이 바뀜" 표시와 선택, 같은 그룹에 남은 초안은 pending 아님), T1-10 일부 (보낸 기록은 안 건드림).

from datetime import datetime, timedelta, timezone  # noqa: E402

NOW = datetime(2026, 12, 21, 9, 0, tzinfo=timezone.utc)


def ng(key, label, lead, shops):
    return {"stable_key": key, "kind": "normal", "label": label, "lead_product_id": lead, "members": [{"shop_id": s} for s in shops]}


SNAP = {"label": "가벼운 티타늄", "lead_product": "P1", "shop_ids": T[0:6], "taken_at": "2026-12-01"}


def test_classify_members_changed():
    ch = group.classify(SNAP, "k-ti", [ng("k-ti", "가벼운 티타늄", "P1", T[1:6] + T[10:12])], at="2026-12-21")
    assert ch["kind"] == "members_changed" and ch["added"] == T[10:12] and ch["removed"] == [T[0]] and "+2 −1" in ch["text"]


def test_classify_lead_changed_and_dissolved_with_merge_target():
    assert group.classify(SNAP, "k-ti", [ng("k-ti", "x", "P3", T[0:6])])["kind"] == "lead_changed"
    ch = group.classify(SNAP, "k-ti", [ng("k-new", "가벼운 소재", "P1", T[0:6] + T[6:8])])
    assert ch["kind"] == "dissolved" and ch["merged_into"]["label"] == "가벼운 소재" and "합쳐졌습니다" in ch["text"]
    assert group.classify(SNAP, "k-ti", [ng("k-ti", "x", "P1", T[0:6])]) is None  # 안 바뀌면 정리할 것이 아님


def test_draft_of_shop_that_stays_in_same_group_is_not_pending():
    new = [ng("k-ti", "가벼운 티타늄", "P1", T[1:6] + T[10:12])]  # 구성원은 바뀜
    assert group.classify(SNAP, "k-ti", new, shop_id=T[2]) is None  # 이 안경원은 같은 그룹에 남음 → pending 아님
    assert group.classify(SNAP, "k-ti", [ng("k-ac", "뿔테", "P2", [T[0], T[6]]), *new], shop_id=T[0])["kind"] == "members_changed"  # 옮겨진 안경원은 정리할 것


@pytest.fixture
def refs(monkeypatch):
    got = {"saved": [], "calls": []}
    got["items"] = [
        {"table": "promo_docs", "id": "c1", "group_key": "k-ti", "snapshot": SNAP, "change": None, "resolution": "kept", "shop_id": None},
        {"table": "proposal_drafts", "id": "d1", "group_key": "k-ti", "snapshot": SNAP, "change": None, "resolution": "kept", "shop_id": T[2]},
        {"table": "proposal_drafts", "id": "d2", "group_key": "k-ti", "snapshot": SNAP, "change": None, "resolution": "kept", "shop_id": T[0]},
        {"table": "promo_docs", "id": "c2", "group_key": "k-ti", "snapshot": SNAP, "change": {"kind": "members_changed"}, "resolution": "kept", "shop_id": None},  # 브랜드가 그대로 쓰기로 고름
        {"table": "promo_docs", "id": "c3", "group_key": "k-ti", "snapshot": SNAP, "change": {"kind": "members_changed"}, "resolution": "discarded", "shop_id": None}]
    groups = [ng("k-ti", "가벼운 티타늄", "P1", T[1:6] + T[10:12]), ng("k-ac", "뿔테", "P2", [T[0], *T[6:10]])]

    def rpc(token, name, body):
        got["calls"].append(name)
        if name == "brand_group_refs":
            return {"items": copy.deepcopy(got["items"]), "set": "set2", "groups": groups}
        if name == "save_group_changes":
            got["saved"] += body["p_rows"]
            for r in body["p_rows"]:
                it = next(i for i in got["items"] if i["id"] == r["id"])
                it["change"], it["resolution"] = r["change"], "pending" if r["pending"] else "kept"
            return len(body["p_rows"])
        if name == "resolve_group_item":
            return None
        raise AssertionError(name)
    monkeypatch.setattr(supabase, "rpc_json", rpc)
    return got


def test_mark_unsent_flags_catalog_and_moved_shop_only(refs):
    out = group.mark_unsent("t", at="2026-12-21")
    by = {r["id"]: r for r in refs["saved"]}
    assert by["c1"]["pending"] and by["c1"]["change"]["kind"] == "members_changed"  # 카탈로그: 구성원 바뀜
    assert by["d1"]["pending"] is False and by["d1"]["change"] is None  # 같은 그룹에 남은 초안
    assert by["d2"]["pending"] is True  # 옮겨진 안경원의 초안
    assert "c2" not in by and "c3" not in by  # 이미 고른 것은 안 건드림
    assert out == {"checked": 3, "pending": 2}


def test_cleanup_list_has_choices_and_never_blocks_sending(refs):
    out = group.cleanup_list("t")
    assert {i["id"] for i in out["items"]} == {"c1", "d2"} and out["count"] == 2
    cat = next(i for i in out["items"] if i["id"] == "c1")
    assert cat["choices"] == ["kept", "remade"] and "고르지 않아도 보낼 수 있습니다" in cat["note"]  # 구성원만 바뀜: 그대로 쓰기가 첫째
    assert group.cleanup_list("t") == out  # 몇 번을 불러도 같은 결과


def test_cleanup_routes_validate_and_resolve(refs):
    ok = client.post("/ai/group/cleanup/resolve", json={"table": "promo_docs", "id": "c1", "resolution": "remade"})
    assert ok.status_code == 200 and "resolve_group_item" in refs["calls"]
    assert client.post("/ai/group/cleanup/resolve", json={"table": "proposals", "id": "p1", "resolution": "discarded"}).status_code == 422  # 보낸 기록은 못 바꿈
    assert client.post("/ai/group/cleanup/resolve", json={"table": "promo_docs", "id": "c1", "resolution": "sent"}).status_code == 422


def check_state(**more):
    base = state(settings={"group_cadence": "monthly", "last_check_at": (NOW - timedelta(days=8)).isoformat(), "last_regroup_at": (NOW - timedelta(days=10)).isoformat()})
    base["candidates"] = [S[x] for x in "ABC"]
    for g in base["groups"]:
        for m in g["members"]:
            m["added_at"] = (NOW - timedelta(days=3)).isoformat()
    return {**base, **more}


def test_check_counts_and_recommends_by_threshold():
    inp = check_state(candidates=[S[x] for x in "ABCDE"])
    inp["groups"][0]["members"][0]["source"] = "added"
    inp["groups"].append({"id": "g-un", "stable_key": "k3", "kind": "unassigned", "label": "새로 들어온 곳", "lead_product_id": None, "members": [member("D")]})
    inp["matches"] = [{"shop_id": S["B"], "product_id": "P1", "fit_base": 60}]  # B는 들어올 때 80 → 지금 60: 20점 하락
    s = group.check_summary(inp, NOW)
    assert s["added"] == 1 and s["unassigned"] == 1 and s["weak"] == [S["B"]] and s["waiting"] == 1  # candidates A~E 중 아직 구성원이 아닌 곳은 E뿐 (D는 "새로 들어온 곳"에 이미 있음)
    assert s["recommend"] is True  # (1+1)/5 = 40% ≥ 20%
    assert s["regroup_due"] is False  # 월 1회: 10일밖에 안 지남


def test_check_no_recommend_when_stable_and_cadence_rules():
    s = group.check_summary(check_state(), NOW)
    assert s["recommend"] is False and s["weak"] == [] and s["check_due"] is True
    old = check_state(settings={"group_cadence": "monthly", "last_check_at": None, "last_regroup_at": (NOW - timedelta(days=31)).isoformat()})
    assert group.check_summary(old, NOW)["regroup_due"] is True
    wk = check_state(settings={"group_cadence": "weekly", "last_check_at": None, "last_regroup_at": (NOW - timedelta(days=8)).isoformat()})
    assert group.check_summary(wk, NOW)["regroup_due"] is True
    man = check_state(settings={"group_cadence": "manual", "last_check_at": None, "last_regroup_at": (NOW - timedelta(days=400)).isoformat()})
    assert group.check_summary(man, NOW)["regroup_due"] is False  # 직접만: 추천 카드 없음
    first = check_state(set=None, groups=[])
    assert group.check_summary(first, NOW)["regroup_due"] is True  # 첫 묶기


def test_run_check_makes_cards_only_when_due_and_never_calls_ai(monkeypatch):
    calls = []
    inp = check_state()
    inp["groups"].append({"id": "g-un", "stable_key": "k3", "kind": "unassigned", "label": "새로 들어온 곳", "lead_product_id": None, "members": [member("D"), member("E"), member("F")]})

    def rpc(token, name, body):
        calls.append((name, body))
        return copy.deepcopy(inp) if name == "brand_group_inputs" else {"cards": ["c1", "c2"]}
    monkeypatch.setattr(supabase, "rpc_json", rpc)
    monkeypatch.setattr(llm, "ask", lambda *a, **k: (_ for _ in ()).throw(AssertionError("점검은 AI를 부르지 않음")))
    out = group.run_check("t", now=NOW)
    assert out["checked"] is True and [c["kind"] for _, b in calls if "p_cards" in b for c in b["p_cards"]] == ["group_check", "group_regroup"]
    inp["settings"]["last_check_at"] = (NOW - timedelta(days=2)).isoformat()  # 이틀 전에 점검함 → 이번엔 안 함
    calls.clear()
    assert group.run_check("t", now=NOW)["checked"] is False and [n for n, _ in calls] == ["brand_group_inputs"]


def test_cadence_route_and_card_routes(monkeypatch):
    seen = []
    monkeypatch.setattr(supabase, "rpc_json", lambda token, name, body: seen.append((name, body)) or ([] if name == "brand_suggestion_cards" else None))
    assert client.post("/ai/group/settings", json={"cadence": "weekly"}).json() == {"cadence": "weekly"}
    assert client.post("/ai/group/settings", json={"cadence": "daily"}).status_code == 422
    assert client.post("/ai/group/cards").json() == {"cards": []}
    assert client.post("/ai/group/cards/act", json={"id": "11111111-1111-4111-8111-111111111111", "status": "dismissed"}).status_code == 200
    assert client.post("/ai/group/cards/act", json={"id": "11111111-1111-4111-8111-111111111111", "status": "sent"}).status_code == 422


def test_apply_marks_unsent_and_survives_mark_failure(monkeypatch):
    seq = []

    def rpc(token, name, body):
        seq.append(name)
        if name == "brand_group_compare":
            return {"new": {"stats": {"big": False}}}
        if name == "apply_group_set":
            return {"id": "x"}
        raise HTTPException(503, "x")  # 정리 표시 단계 실패
    from fastapi import HTTPException  # noqa: E402
    monkeypatch.setattr(supabase, "rpc_json", rpc)
    out = group.apply("t", "set2")
    assert out["id"] == "x" and out["cleanup"]["failed"] is True and seq[:2] == ["brand_group_compare", "apply_group_set"]


def test_sql_cleanup_functions():
    sql = (SQL / "shop_groups_v1.sql").read_text(encoding="utf-8")
    for needle in ("brand_group_refs", "save_group_changes", "resolve_group_item", "save_group_check", "brand_suggestion_cards", "act_suggestion_card", "set_group_cadence",
                   "sent_at is null", "resolution in (''kept'', ''pending'')"):
        assert needle in sql
    assert "('promo_docs', 'proposal_drafts')" in sql and "proposals" not in sql.split("resolve_group_item", 1)[1].split("-- 15.", 1)[0]  # 보낸 기록 표는 안 건드림
