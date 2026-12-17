"""그룹 단위 카탈로그(A5 kind=catalog)와 맞춤 메일(C3 mail_plan). 가짜 AI·가짜 Supabase만 씁니다 (실제 AI·DB를 부르지 않음). 입력은 모두 지어낸 값.

켜지는 기준: T4 (카탈로그 쪽수·열림은 웹 시험 t4_catalog.py가 보고, 여기서는 그룹 카탈로그의 메시지·저장), T5 (카드마다 한 구역·안경원별 병렬·그룹 한 번에 승인·공개 이미지 주소).
"""

import copy
import re
import threading
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src import supabase
from src.agent import llm, mail_plan, promo, promo_plan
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


# ---------- C3 구역 정하기 ----------
def products():
    return {p["id"]: mail_plan.Prod(id=p["id"], name=p["name"], facts={}, image="") for p in inputs()["products"]}


def sections(shop, sent=()):
    i = inputs()
    return mail_plan.plan_sections(promo.wants_by_shop(i)[shop], [m for m in i["matches"] if m["shop_id"] == shop], products(), set(sent))


def test_one_section_per_card_and_card_without_fit_is_dropped():
    s = sections(SH["A"])
    assert [(x.label, [p.name for p in x.products]) for x in s] == [("가벼운 티타늄", ["무영 M-07"]), ("두툼한 뿔테", ["무영 M-09"])]
    assert mail_plan.head(s[0]) == "찾으시는 가벼운 티타늄에는 무영 M-07"  # 안경원이 붙인 이름 그대로


def test_up_to_two_products_per_card_and_best_first():
    s = sections(SH["B"])
    assert len(s) == 1 and [p.id for p in s[0].products] == ["P1", "P3"] and mail_plan.head(s[0]).endswith("무영 M-07, 무영 M-11")


def test_shop_with_no_fitting_product_has_no_section():
    assert sections(SH["C"]) == []  # 카드 하나뿐인데 점수가 낮음 → 초안 없음


def test_already_sent_product_is_left_out():
    assert [p.id for p in sections(SH["B"], sent={"P1"})[0].products] == ["P3"]


def test_shop_without_cards_uses_final_score_as_one_card():
    i = inputs()
    s = mail_plan.plan_sections([], [m for m in i["matches"] if m["shop_id"] == SH["B"]], products(), set())
    assert [x.want_id for x in s] == ["all"] and s[0].products[0].id == "P1"


# ---------- C3 에이전트: AI 글 거르기, 규칙 대체 ----------
def mail_in(**more):
    p = mail_plan.Prod(id="P1", name="무영 M-07", facts={"소재": "티타늄", "무게": "12g"}, image="https://example-project.supabase.co/storage/v1/object/public/product-photos/u/p1.jpg")
    base = {"brand": "무영", "shop_id": SH["A"], "sections": [mail_plan.Section(want_id="wA1", label="가벼운 티타늄", products=[p])], "catalog_link": "https://eyeon.example/#c=abc"}
    return mail_plan.In(**{**base, **more})


GOOD = {"subject": "무영 M-07 소개", "intro": "찾으시는 안경에 맞춰 골랐습니다.", "whys": [{"want_id": "wA1", "why": "무게 12g의 티타늄 테입니다."}, {"want_id": "zzz", "why": "없는 카드"}],
        "closing": "회신 주시면 샘플을 안내드리겠습니다."}


def test_mail_plan_keeps_known_cards_only(monkeypatch, db):
    fake_plan(monkeypatch, [GOOD])
    r = run_agent("mail_plan", mail_in())
    assert r.source == "ai" and r.out["plan"]["whys"] == {"wA1": "무게 12g의 티타늄 테입니다."}


def test_mail_plan_drops_contacts_numbers_and_hype(monkeypatch, db):
    bad = {**GOOD, "intro": "문의는 02-555-0123으로 주세요.", "whys": [{"want_id": "wA1", "why": "세계 최고의 안경입니다."}], "closing": "메일은 a" + "\x40" + "b.test 입니다. 14g입니다."}
    fake_plan(monkeypatch, [bad])
    r = run_agent("mail_plan", mail_in())
    p = r.out["plan"]
    assert "555" not in p["intro"] and p["whys"] == {} and "@" not in p["closing"] and "14g" not in p["closing"]  # 근거 없는 숫자(14g)·연락처·과장은 기본 글로


def test_mail_plan_ai_down_uses_rule_text(monkeypatch, db):
    fake_plan(monkeypatch, [llm.AIError("안 됨")])
    r = run_agent("mail_plan", mail_in())
    assert r.source == "fallback" and r.out["plan"]["subject"] == "무영 무영 M-07 소개" and r.out["plan"]["whys"] == {}


def test_mail_input_has_no_contact_or_shop_name(monkeypatch, db):
    seen = fake_plan(monkeypatch, [GOOD])
    run_agent("mail_plan", mail_in())
    data = seen[0][1]
    assert set(data) == {"brand", "sections"} and "shop_id" not in str(data) and SH["A"] not in str(data)


def test_render_heading_images_and_escaping():
    inp = mail_in(sections=[mail_plan.Section(want_id="wA1", label="가벼운 <티타늄>", products=[
        mail_plan.Prod(id="P1", name="무영 M-07", facts={"소재": "티타늄"}, image="https://example-project.supabase.co/storage/v1/object/public/product-photos/u/p1.jpg"),
        mail_plan.Prod(id="P2", name="무영 M-09", facts={}, image="http://localhost:8000/x.jpg")])])
    out = mail_plan.render(inp, {"subject": "제목", "intro": "인사", "whys": {"wA1": "이유 <b>"}, "closing": "맺음"})
    html = out["body_html"]
    assert "찾으시는 가벼운 &lt;티타늄&gt;에는 무영 M-07, 무영 M-09" in html and "<script" not in html and "이유 &lt;b&gt;" in html
    imgs = re.findall(r'<img src="([^"]+)"', html)
    assert imgs == ["https://example-project.supabase.co/storage/v1/object/public/product-photos/u/p1.jpg"]  # localhost·data: 주소는 안 넣음
    assert "카탈로그: https://eyeon.example/#c=abc" in out["body_text"] and "찾으시는" in out["body_text"]


# ---------- 부르는 쪽: 그룹 → 안경원마다 병렬 → 저장 ----------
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
        if name == "mail_plan":
            return {**GOOD, "whys": [{"want_id": w["want_id"], "why": "이 카드에 맞는 테입니다."} for w in data["sections"]]}
        raise AssertionError(name)

    monkeypatch.setattr(supabase, "rpc_json", rpc)
    monkeypatch.setattr(llm, "ask", ask)
    got["inputs"] = inputs()
    return got


def test_mail_builds_per_shop_drafts_and_skips_shops_without_fit(world):
    out = promo.mail("tok", G, DOC, "무영", "https://eyeon.example/#c=abc")
    assert [d["shop_id"] for d in out["drafts"]] == [SH["A"], SH["B"]] and out["skipped"] == [{"shop_id": SH["C"], "reason": "맞는 제품이 없음"}]
    a = out["drafts"][0]
    assert [(s["label"], [p["name"] for p in s["products"]]) for s in a["sections"]] == [("가벼운 티타늄", ["무영 M-07"]), ("두툼한 뿔테", ["무영 M-09"])]
    name, body = world["rpc"][-1]
    assert name == "save_proposal_drafts" and body["p_doc"] == DOC and len(body["p_rows"]) == 2
    assert all(r["body_html"].startswith("<div") and r["source"] == "ai" for r in body["p_rows"])
    assert "찾으시는 두툼한 뿔테에는 무영 M-09" in body["p_rows"][0]["body_html"]
    assert "storage/v1/object/public/product-photos/u/p1_front.jpg" in body["p_rows"][0]["body_html"]  # 공개 주소
    assert "sample:" not in body["p_rows"][0]["body_html"]  # 예시 안경 이름은 주소가 되지 않음


def test_mail_calls_ai_once_per_shop_in_parallel_threads(world):
    promo.mail("tok", G, DOC, "무영")
    asked = [n for n, _ in world["asked"] if n == "mail_plan"]
    assert len(asked) == 2  # 맞는 제품이 있는 안경원 2곳만 (C는 AI를 안 부름)
    assert not any(SH["A"] in str(d) or SH["B"] in str(d) for n, d in world["asked"] if n == "mail_plan")  # 안경원 번호도 AI에 안 감


def test_mail_with_no_fitting_shop_saves_nothing(world):
    world["inputs"]["matches"] = []
    out = promo.mail("tok", G, DOC, "무영")
    assert out["drafts"] == [] and len(out["skipped"]) == 3 and not any(n == "save_proposal_drafts" for n, _ in world["rpc"])


def test_mail_leaves_out_products_already_sent(world):
    world["inputs"]["sent"] = [{"shop_id": SH["B"], "item_key": "P1"}]
    out = promo.mail("tok", G, DOC, "무영")
    b = next(d for d in out["drafts"] if d["shop_id"] == SH["B"])
    assert [p["name"] for p in b["sections"][0]["products"]] == ["무영 M-11"]


def test_catalog_saves_doc_with_lead_card_message_and_group(world):
    out = promo.catalog("tok", G, {"site": "무영"})
    assert out["id"] == DOC and out["brief"]["message"] == "가벼운 티타늄을 찾는 매장에"
    assert out["doc"]["product_ids"] == ["P1", "P2", "P3"] and out["doc"]["lead_card"] == "가벼운 티타늄" and out["doc"]["design"]["tpl"] == "b"
    name, body = world["rpc"][-1]
    assert name == "save_promo_doc" and body["p_group"] == G and body["p_lead_product"] == "P1" and body["p_brief"]["kind"] == "catalog"
    cat = next(d for n, d in world["asked"] if n == "catalog")
    assert cat["brief"]["message"] == "가벼운 티타늄을 찾는 매장에"  # 디자인·글 AI가 기획안을 따름
    plan = next(d for n, d in world["asked"] if n == "promo_plan")
    assert plan["group"]["lead_card"]["label"] == "가벼운 티타늄" and SH["A"] not in str(plan)  # 안경원 번호는 AI 입력에 없음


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
    assert {"/ai/group/list", "/ai/group/catalog", "/ai/group/mail", "/ai/group/promo/approve", "/ai/group/promo/drafts", "/ai/group/promo/sent"} <= paths
    assert client.post("/ai/group/mail", json={"group_id": G, "doc_id": DOC, "catalog_link": "http://localhost/x"}).status_code == 422  # 공개(https) 주소만
    assert client.post("/ai/group/promo/approve", json={"doc_id": DOC, "what": "send"}).status_code == 422
    assert client.post("/ai/group/promo/approve", json={"doc_id": DOC, "what": "mail"}).json() == {"approved": 3}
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


def test_sql_mail_approval_needs_approved_catalog_and_sent_needs_approved_draft():
    assert "catalog not approved" in SQL and "status = 'approved' and sent_at is null" in SQL
    assert "alter table public.proposals add column if not exists mail_html" in SQL and "pdf_link" in SQL and "catalog_link" in SQL


def test_sql_has_no_destructive_statements():
    low = SQL.lower()
    assert "drop table" not in low and "drop column" not in low and "truncate" not in low


# ---------- 화면 (안경원 웹이 맞춤 메일을 안전하게 보여 주는지, 브랜드 웹이 약속한 주소를 부르는지) ----------
WEB = Path(__file__).resolve().parents[2]


def test_optical_shows_custom_mail_only_in_sandbox_and_https_links():
    js = (WEB / "optical" / "js" / "mall.js").read_text(encoding="utf-8")
    assert 'sandbox=""' in js and "srcdoc=" in js and "httpsOnly" in js and "esc(p.mail_html)" in js  # 스크립트·이동이 막힌 칸막이, https 링크만, 글은 esc
    assert "mail_html,catalog_link,pdf_link" in js and "catch { return { data: [] }; }" in js  # SQL 적용 전에도 받은 제안이 그대로 열림


def test_brand_web_calls_the_group_routes_in_order():
    js = (WEB / "web" / "js" / "promo_group.js").read_text(encoding="utf-8")
    for route in ('"list"', '"catalog"', '"promo/approve"', '"mail"', '"promo/drafts"', '"promo/sent"'):
        assert route in js, route
    assert js.index('what: "catalog"') < js.index('what: "mail"')  # 카탈로그 승인이 메일 승인보다 먼저
    assert 'status === "approved"' in js  # 승인한 초안만 보냄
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


def test_plan_reads_said_text_as_fact_or_ignores_edit_request(monkeypatch, db):
    seen = fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "features", "spec"], "question": "또?", "learned": "30대 직장인이 주 손님입니다",
                                    "proof": [{"point": "30대 직장인이 씁니다", "evidence": ["말"]}]}])
    d = run_agent("promo_plan", {"facts": {"무게": "12g"}, "said": "30대 직장인이 많이 써요"}).out
    assert d["learned"] == "30대 직장인이 주 손님입니다" and d["brief"]["proof"][0]["evidence"] == ["말"]
    assert d["question"] == "" and seen[0][1]["said"] == "30대 직장인이 많이 써요"  # 말을 읽은 호출에서는 새로 묻지 않음
    fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "features", "spec"], "learned": ""}])
    assert run_agent("promo_plan", {"facts": {"무게": "12g"}, "said": "더 고급스럽게 써 줘"}).out["learned"] == ""
    fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "features", "spec"], "learned": "문의는 010-1234-5678로"}])
    assert run_agent("promo_plan", {"facts": {"무게": "12g"}, "said": "문의는 010-1234-5678로"}).out["learned"] == ""  # 연락처가 든 줄은 버림
    fake_plan(monkeypatch, [{"message": "가볍습니다", "sections": ["hero", "features", "spec"], "learned": "아무 말"}])
    assert run_agent("promo_plan", {"facts": {"무게": "12g"}}).out["learned"] == ""  # said가 없으면 learned도 없음
