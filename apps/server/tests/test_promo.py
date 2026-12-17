"""그룹 단위 카탈로그(A5 kind=catalog). 맞춤 메일은 없어진 기능. 가짜 AI·가짜 Supabase만 씁니다 (실제 AI·DB를 부르지 않음). 입력은 모두 지어낸 값.

켜지는 기준: T4 (카탈로그 쪽수·열림은 웹 시험 t4_catalog.py가 보고, 여기서는 그룹 카탈로그의 메시지·저장), T5 (공개 이미지 주소). 메일 관련 시험은 기능과 함께 뺌.
"""

import copy
import re
import threading
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src import supabase
from src.agent import llm, promo, promo_plan
from src.agent.registry import run_agent
from src.main import app

client = TestClient(app)
SQL = (Path(__file__).resolve().parents[1] / "sql" / "promo_v1.sql").read_text(encoding="utf-8")
SH = {c: f"0000000{i}-0000-4000-8000-000000000000" for i, c in enumerate("ABC", 1)}  # 지어낸 안경원 A~C
G, DOC = "00000000-0000-4000-8000-0000000000a1", "00000000-0000-4000-8000-0000000000d1"


@pytest.fixture
def db(monkeypatch):
    monkeypatch.setattr(supabase, "agent_run_start", lambda *a, **k: True)
    monkeypatch.setattr(supabase, "agent_steps", lambda *a, **k: None)
    monkeypatch.setattr(supabase, "agent_run_end", lambda *a, **k: None)
    monkeypatch.setattr(supabase, "prompt_version", lambda *a, **k: None)
    monkeypatch.setenv("SUPABASE_URL", "https://example-project.supabase.co")


# ---------- A5 promo_plan kind=catalog ----------
LEAD = {"label": "가벼운 티타늄", "summary": ""}
FACTS = {"제품 1 무게": "12g", "제품 1 소재": "티타늄", "주 카드": "가벼운 티타늄"}
GROUP = {"label": "가벼운 소재", "trait": "", "lead_card": LEAD, "products": ["무영 M-07", "무영 M-09"]}


def fake_plan(monkeypatch, answers):
    seen = []

    def ask(name, data, shape, **k):
        seen.append((name, data))
        a = answers[min(len(seen) - 1, len(answers) - 1)]
        if isinstance(a, Exception):
            raise a
        return a
    monkeypatch.setattr(llm, "ask", ask)
    return seen


def test_catalog_message_follows_lead_card(monkeypatch, db):
    seen = fake_plan(monkeypatch, [{"message": "가벼운 티타늄을 찾는 매장에 맞춘 두 가지", "angle": "표지", "proof": [{"point": "무게 12g", "evidence": ["제품 1 무게"]}],
                                    "sections": ["cover", "brand", "goods", "hero", "end"], "avoid": [], "image_needs": []}])
    r = run_agent("promo_plan", {"kind": "catalog", "facts": FACTS, "group": GROUP})
    b = r.out["brief"]
    assert r.source == "ai" and "가벼운 티타늄" in b["message"] and b["kind"] == "catalog"
    assert b["sections"] == ["cover", "brand", "goods", "end"]  # 상세페이지 구역(hero)은 카탈로그에서 버림
    assert seen[0][1]["group"]["lead_card"]["label"] == "가벼운 티타늄" and seen[0][1]["kind"] == "catalog"


def test_catalog_message_without_lead_card_retries_then_rule(monkeypatch, db):
    seen = fake_plan(monkeypatch, [{"message": "두 가지 안경을 소개합니다", "sections": ["cover", "goods", "end"]}])
    r = run_agent("promo_plan", {"kind": "catalog", "facts": FACTS, "group": GROUP})
    assert len(seen) == 2 and r.source == "fallback"  # 한 번 다시 돌고도 주 카드가 없으면 규칙
    assert r.out["brief"]["message"] == "가벼운 티타늄를 찾는 매장에" and r.out["brief"]["sections"] == ["cover", "brand", "goods", "compare", "end"]


def test_detail_plan_is_unchanged_without_group(monkeypatch, db):
    fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "features", "spec"]}])
    r = run_agent("promo_plan", {"facts": {"무게": "12g"}})
    assert r.out["brief"]["kind"] == "detail" and r.out["brief"]["sections"] == ["hero", "features", "spec"]


def test_detail_plan_gets_the_group_when_chosen(monkeypatch, db):
    seen = fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "wear", "spec"]}])
    r = run_agent("promo_plan", {"facts": {"무게": "12g"}, "group": {"label": "가벼운 소재", "trait": "가벼운 테를 찾음"}})
    assert seen[0][1]["group"]["trait"] == "가벼운 테를 찾음" and r.out["brief"]["kind"] == "detail"


# ---------- 주 카드·제품 고르기 ----------
def inputs(**more):
    base = {"group": {"id": G, "set_id": "s1", "stable_key": "k1", "label": "가벼운 소재", "trait": "", "lead_product_id": "P1"},
            "members": [SH["A"], SH["B"], SH["C"]],
            "products": [{"id": "P1", "name": "무영 M-07", "material_group": "titanium", "weight": 12, "image": "u/p1_front.jpg"},
                         {"id": "P2", "name": "무영 M-09", "material_group": "acetate", "weight": 24, "image": "sample:s2"},
                         {"id": "P3", "name": "무영 M-11", "material_group": "metal", "weight": 18, "image": "u/p3.jpg"}],
            "wants": [{"shop_id": SH["A"], "id": "wA1", "label": "가벼운 티타늄", "priority": 1}, {"shop_id": SH["A"], "id": "wA2", "label": "두툼한 뿔테", "priority": 2},
                      {"shop_id": SH["B"], "id": "wB1", "label": "가벼운 티타늄", "priority": 1},
                      {"shop_id": SH["C"], "id": "wC1", "label": "금속 라운드", "priority": 1}],
            "matches": [{"shop_id": SH["A"], "product_id": "P1", "best_want_id": "wA1", "final": 90, "fit_by_want": [{"want_id": "wA1", "fit": 90}, {"want_id": "wA2", "fit": 30}]},
                        {"shop_id": SH["A"], "product_id": "P2", "best_want_id": "wA2", "final": 80, "fit_by_want": [{"want_id": "wA1", "fit": 40}, {"want_id": "wA2", "fit": 80}]},
                        {"shop_id": SH["B"], "product_id": "P1", "best_want_id": "wB1", "final": 85, "fit_by_want": [{"want_id": "wB1", "fit": 85}]},
                        {"shop_id": SH["B"], "product_id": "P3", "best_want_id": "wB1", "final": 62, "fit_by_want": [{"want_id": "wB1", "fit": 62}]},
                        {"shop_id": SH["C"], "product_id": "P1", "best_want_id": None, "final": 20, "fit_by_want": [{"want_id": "wC1", "fit": 20}]}],
            "sent": []}
    return {**base, **more}


def test_lead_card_is_most_chosen_best_card_of_lead_product():
    assert promo.lead_card(inputs())["label"] == "가벼운 티타늄"  # A·B가 같은 이름의 카드를 가장 맞는 카드로 꼽음 (이름이 같으면 합쳐 셈)


def test_lead_card_falls_back_to_priority_one_then_group_label():
    i = inputs(matches=[])
    assert promo.lead_card(i)["label"] == "가벼운 티타늄"  # 우선순위 1 이름이 가장 많음
    assert promo.lead_card(inputs(matches=[], wants=[]))["label"] == "가벼운 소재"


def test_products_lead_first_then_by_total_fit():
    assert [p["id"] for p in promo.ordered_products(inputs())] == ["P1", "P2", "P3"]


def test_photo_url_is_public_and_skips_samples(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://example-project.supabase.co")
    assert promo.photo_url("u/p1.jpg") == "https://example-project.supabase.co/storage/v1/object/public/product-photos/u/p1.jpg"
    assert promo.photo_url("sample:s2") == "" and promo.photo_url("../x") == "" and promo.photo_url("") == ""
    monkeypatch.setenv("SUPABASE_URL", "http://localhost:54321")
    assert promo.photo_url("u/p1.jpg") == ""  # 공개 주소가 아니면 빈 글 (T5-04)


# ---------- 부르는 쪽: 그룹 → 안경원마다 병렬 → 저장 ----------
FRESH_CSS = ".cf .a { color: #111111; padding: 24px; } " * 6
FRESH_PAGES = [{"name": "표지", "html": '<div class="a"><img data-photo="cover"><h1 data-slot="title"></h1><p data-slot="intro"></p></div>'},
               {"name": "제품", "html": '<div class="a"><img data-photo="p1"><b data-slot="p1.name"></b><span>소재</span><i data-slot="p1.material"></i></div>'},
               {"name": "끝", "html": '<div class="a"><p data-slot="end"></p><p data-slot="email"></p></div>'}]
FRESH = {"css": FRESH_CSS, "pages": FRESH_PAGES, "main": "#223344", "accent": "#aa6633", "paper": "#f5f2ee", "why": "새로 짬"}


@pytest.fixture
def world(monkeypatch, db):
    got = {"rpc": [], "threads": set(), "asked": []}

    def rpc(token, name, body):
        got["rpc"].append((name, body))
        if name == "promo_group_inputs":
            return copy.deepcopy(got["inputs"])
        if name == "save_promo_doc":
            return {"id": DOC, "group_snapshot": {"label": "가벼운 소재", "shop_ids": got["inputs"]["members"]}}
        if name == "save_proposal_drafts":
            return {"ids": [f"d{i}" for i in range(len(body["p_rows"]))]}
        if name == "approve_promo":
            return {"approved": 3}
        raise AssertionError(name)

    def ask(name, data, shape, **k):
        got["threads"].add(threading.get_ident())
        got["asked"].append((name, data))
        if name == "promo_plan":
            return {"message": "가벼운 티타늄을 찾는 매장에", "sections": ["cover", "brand", "goods", "end"]}
        if name == "catalog":
            return {"tpl": "b", "main": "#223344", "collection": "Light Titanium", "intro": "가벼운 테", "brand_line": "", "features": [], "wear": "", "lines": [], "why": "지어낸 답"}
        if name == "review":
            return {"problems": []}
        if name == "catalog_fresh":
            return FRESH
        if name == "promo_director":
            return {"calls": [], "done": True, "audience": "가벼운 테를 찾는 안경원", "direction": "차분하고 큼직한 사진", "ref_query": "", "note": "", "wear": []}
        if name == "promo_critic":
            return {"score": "85", "fixes": []}
        raise AssertionError(name)

    monkeypatch.setattr(supabase, "rpc_json", rpc)
    monkeypatch.setattr(llm, "ask", ask)
    got["inputs"] = inputs()
    return got


def test_catalog_saves_doc_with_lead_card_message_and_group(world):
    out = promo.catalog("tok", G, {"site": "무영"})
    assert out["id"] == DOC and out["brief"]["message"] == "가벼운 티타늄을 찾는 매장에"
    assert out["doc"]["product_ids"] == ["P1", "P2", "P3"] and out["doc"]["lead_card"] == "가벼운 티타늄" and out["doc"]["design"]["fresh"] is True and len(out["doc"]["design"]["pages"]) == 3
    name, body = world["rpc"][-1]
    assert name == "save_promo_doc" and body["p_group"] == G and body["p_lead_product"] == "P1" and body["p_brief"]["kind"] == "catalog"
    cat = next(d for n, d in world["asked"] if n == "catalog")
    assert cat["brief"]["message"] == "가벼운 티타늄을 찾는 매장에"  # 디자인·글 AI가 기획안을 따름
    plan = next(d for n, d in world["asked"] if n == "promo_plan")
    assert plan["group"]["lead_card"]["label"] == "가벼운 티타늄" and SH["A"] not in str(plan)  # 안경원 번호는 AI 입력에 없음
    assert out["plan"]["direction"] == "차분하고 큼직한 사진" and out["critic"]["score"] == 85  # 지휘자의 계획과 비평이 같이 돌아옴


def test_catalog_runs_copy_and_design_lanes_in_parallel_threads(world):
    promo.catalog("tok", G, {"site": "무영"})
    asked = [n for n, _ in world["asked"]]
    assert asked.count("catalog") == 1 and asked.count("catalog_fresh") == 1  # 글 갈래와 디자인 갈래 (틀 고르기 없음)
    assert len(world["threads"]) >= 2


def test_catalog_is_not_saved_when_a_lane_fails(world, monkeypatch):
    base = llm.ask

    def ask(name, data, shape, **k):
        if name in ("catalog_fresh",) or (name == "catalog" and "tpl" in shape):
            raise llm.AIError("붐빕니다")
        return base(name, data, shape, **k)
    monkeypatch.setattr(llm, "ask", ask)
    with pytest.raises(Exception) as e:
        promo.catalog("tok", G, {"site": "무영"})
    assert getattr(e.value, "status_code", None) == 503 and not any(n == "save_promo_doc" for n, _ in world["rpc"])


def test_catalog_without_products_is_409(world):
    world["inputs"]["products"] = []
    with pytest.raises(Exception) as e:
        promo.catalog("tok", G, {})
    assert getattr(e.value, "status_code", None) == 409


def test_group_list_has_shop_numbers_new_count_and_suggested(monkeypatch):
    from datetime import datetime, timezone
    now = datetime(2026, 12, 16, tzinfo=timezone.utc)
    raw = {"set": {"id": "S1", "version": 2}, "suggested": {"id": "S2", "version": 3, "input_hash": "h"}, "products": [{"id": "P1", "name": "무영 M-07"}], "groups": [
        {"id": G, "label": "가벼운 소재", "trait": "", "kind": "normal", "lead_product_id": "P1", "members": [
            {"shop_id": SH["A"], "source": "ai", "added_at": "2026-12-01T00:00:00Z"}, {"shop_id": SH["B"], "source": "added", "added_at": "2026-12-14T00:00:00Z"}]},
        {"id": "u", "label": "새로 들어온 곳", "kind": "unassigned", "lead_product_id": None, "members": [{"shop_id": SH["C"]}]}]}
    monkeypatch.setattr(supabase, "rpc_json", lambda token, name, body: raw)
    out = promo.groups("tok", now=now)
    assert out == {"set_id": "S1", "suggested": {"id": "S2", "version": 3, "input_hash": "h"}, "groups": [
        {"id": G, "label": "가벼운 소재", "trait": "", "lead_product_id": "P1", "lead_name": "무영 M-07", "members": 2, "shop_ids": [SH["A"], SH["B"]], "new_count": 1}]}
    assert SH["C"] not in str(out)  # 새로 들어온 곳은 뺌


# ---------- 주소 ----------
def test_routes_exist_and_validate(monkeypatch, world):
    paths = set(client.get("/openapi.json").json()["paths"])
    assert {"/ai/group/list", "/ai/group/catalog", "/ai/group/promo/approve"} <= paths
    assert not {"/ai/group/mail", "/ai/group/promo/drafts", "/ai/group/promo/sent"} & paths  # 맞춤 메일은 없어진 기능
    assert client.post("/ai/group/promo/approve", json={"doc_id": DOC, "what": "send"}).status_code == 422
    assert client.post("/ai/group/promo/approve", json={"doc_id": DOC, "what": "mail"}).status_code == 422
    assert client.post("/ai/group/promo/approve", json={"doc_id": DOC, "what": "catalog"}).json() == {"approved": 3}
    assert client.post("/ai/group/catalog", json={"group_id": "x"}).status_code == 422


# ---------- SQL (적용은 총괄 창. 여기서는 약속한 모양만 봄) ----------
def test_sql_tables_have_snapshot_columns_ids_and_sent_at():
    for t in ("promo_docs", "proposal_drafts"):
        body = SQL.split(f"create table if not exists public.{t} (", 1)[1].split("\n);", 1)[0]
        for col in ("id uuid primary key", "brand_id uuid not null", "sent_at timestamptz", "group_set_id uuid", "group_key uuid", "group_snapshot jsonb", "group_change jsonb", "resolution text not null default 'kept'"):
            assert col in body, (t, col)


def test_sql_functions_are_maker_only_and_revoked_from_anon():
    for fn in ("promo_group_inputs", "save_promo_doc", "save_proposal_drafts", "approve_promo", "mark_drafts_sent", "promo_drafts_of"):
        part = SQL.split(f"function public.{fn}(", 1)[1].split("end $$;", 1)[0]
        assert "has_role('maker')" in part, fn
        assert re.search(rf"revoke all on function public\.{fn}\(.*\) from public, anon;", SQL) or f"revoke execute on function public.{fn}" in SQL, fn


def test_sql_has_no_destructive_statements():
    low = SQL.lower()
    assert "drop table" not in low and "drop column" not in low and "truncate" not in low


# ---------- 화면 (안경원 웹이 맞춤 메일을 안전하게 보여 주는지, 브랜드 웹이 약속한 주소를 부르는지) ----------
WEB = Path(__file__).resolve().parents[2]


def test_brand_web_calls_the_group_routes_and_has_no_mail_step():
    js = (WEB / "web" / "js" / "promo_group.js").read_text(encoding="utf-8")
    for route in ('"list"', '"catalog"', '"promo/approve"'):
        assert route in js, route
    assert '"mail"' not in js and "promo/drafts" not in js and "promo/sent" not in js  # 맞춤 메일 단계는 없음
    assert "promo_group.js" in (WEB / "web" / "index.html").read_text(encoding="utf-8")


# ---------- A5 promo_plan 되묻기 (상세페이지만) ----------
def test_detail_plan_asks_one_question_and_uses_the_answer(monkeypatch, db):
    fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "features", "spec"], "question": "주로 어떤 손님이 쓰나요?"}])
    r = run_agent("promo_plan", {"facts": {"무게": "12g"}})
    assert r.out["question"] == "주로 어떤 손님이 쓰나요?" and r.out["brief"]["message"] == "가볍습니다"
    # 대답을 받은 뒤: 같은 질문은 되풀이하지 않고, 대답을 근거(대답 1)로 쓴 proof가 남음
    asked = [{"q": "주로 어떤 손님이 쓰나요?", "a": "30대 직장인이 많습니다"}]
    seen = fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "features", "spec"], "question": "주로 어떤 손님이 쓰나요?",
                                    "proof": [{"point": "30대 직장인이 많이 씁니다", "evidence": ["대답 1"]}]}])
    d = run_agent("promo_plan", {"facts": {"무게": "12g"}, "asked": asked}).out
    assert d["question"] == "" and d["brief"]["proof"][0]["evidence"] == ["대답 1"]
    assert seen[0][1]["asked"] == asked


def test_plan_stops_asking_after_two_skips_contact_questions_and_catalog(monkeypatch, db):
    two = [{"q": "하나?", "a": "가"}, {"q": "둘?", "a": "나"}]
    fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "features", "spec"], "question": "또 있나요?"}])
    assert run_agent("promo_plan", {"facts": {"무게": "12g"}, "asked": two}).out["question"] == ""
    fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "features", "spec"], "question": "연락처 010-1234-5678 맞나요?"}])
    assert run_agent("promo_plan", {"facts": {"무게": "12g"}}).out["question"] == ""
    fake_plan(monkeypatch, [{"message": "가벼운 티타늄을 찾는 매장에 맞춘 두 가지", "sections": ["cover", "goods", "end"], "question": "물어도 되나요?"}])
    assert run_agent("promo_plan", {"kind": "catalog", "facts": FACTS, "group": GROUP}).out["question"] == ""  # 카탈로그는 묻지 않음
    fake_plan(monkeypatch, [RuntimeError("ai off")])
    assert run_agent("promo_plan", {"facts": {"무게": "12g"}}).out["question"] == ""


# ---------- 카탈로그 처음부터 새로 설계 (v2) ----------
from src.agent import tasks  # noqa: E402


def test_fresh_catalog_page_keeps_known_slots_and_drops_unknown_ones():
    html = '<div data-slot="p9.name"></div><div data-slot="p1.name"></div><img data-photo="p1" src="javascript:x"><img data-photo="zzz"><img data-photo="wear3">'
    out = tasks.cf_clean_page(html, 2)
    assert 'data-slot="p1.name"' in out and "p9.name" not in out  # 제품 수(2)를 넘는 번호는 칸이 아님
    assert 'data-photo="p1"' in out and 'data-photo="wear3"' in out and "zzz" not in out and "javascript" not in out  # src는 화면이 채움


def test_fresh_catalog_rejects_text_written_outside_slots_and_bad_code():
    ok = FRESH_PAGES
    assert tasks.cf_bad(FRESH_CSS, ok) == ""
    long = [*ok, {"name": "x", "html": '<div class="a"><p>세계 최고의 안경을 만듭니다</p></div>' * 3}]
    assert "직접 쓴 글" in tasks.cf_bad(FRESH_CSS, long)
    assert tasks.cf_bad(FRESH_CSS + "@import 'x';", ok) and tasks.cf_bad(FRESH_CSS, ok[:2])
    assert tasks.cf_bad(FRESH_CSS, [*ok[:2], {"name": "x", "html": '<div class="a"><script>x()</script></div>' * 3}])
    assert tasks.cf_bad(FRESH_CSS, [*ok[:2], {"name": "x", "html": '<div class="a"><img src="https://x/y.png"></div>' * 3}])


def test_fresh_catalog_css_is_scoped_into_cf():
    css = tasks.cf_scope_css("body { margin: 0 } h1, .cf .b { color: #111 } * { box-sizing: border-box }")
    assert ".cf{margin: 0}" in css and ".cf h1,.cf .b{color: #111}" in css and ".cf,.cf *{box-sizing: border-box}" in css
    assert "body" not in css
