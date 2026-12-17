"""F2 1단계: A3 photo_analyze, A4 frame. 가짜 LLM·가짜 Supabase만 씁니다 (실제 AI를 부르지 않음)."""

import base64
import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from pydantic import ValidationError

from src import supabase
from src.agent import frame, llm, photo_analyze, rules
from src.agent.registry import run_agent
from src.main import app

client = TestClient(app)
SQL = Path(__file__).resolve().parents[1] / "sql" / "page_base_v1.sql"


def photo_b64() -> str:
    buf = io.BytesIO()
    Image.new("RGB", (64, 64), "white").save(buf, "JPEG")
    return base64.b64encode(buf.getvalue()).decode()


@pytest.fixture
def db(monkeypatch):
    got = {"steps": []}
    monkeypatch.setattr(supabase, "agent_run_start", lambda *a, **k: True)
    monkeypatch.setattr(supabase, "agent_steps", lambda token, rid, rows: got["steps"].append(rows))
    monkeypatch.setattr(supabase, "agent_run_end", lambda *a, **k: None)
    monkeypatch.setattr(supabase, "prompt_version", lambda *a, **k: None)
    return got


def fake_llm(monkeypatch, answer: dict | Exception):
    asked = []

    def ask(name, data, shape, **kw):
        asked.append((name, data))
        if isinstance(answer, Exception):
            raise answer
        return answer
    monkeypatch.setattr(llm, "ask", ask)
    return asked


GOOD_LOOK = {"glasses": "yes", "mood": ["단정한", "부드러운"], "target_gender": "unisex", "age_hint": ["20~30대", "아무나"],
             "suits_face": ["round", "heart", "neon"], "palette": ["짙은 갈색", "은색"], "finish": "matte", "scenes": ["출근길"],
             "detail_notes": ["다리 끝의 얇은 금속 장식"], "copy_seeds": ["가볍게 걸치는 하루"]}


# ----- A3 -----
def test_photo_analyze_keeps_only_known_values(monkeypatch, db):
    fake_llm(monkeypatch, GOOD_LOOK)
    r = run_agent("photo_analyze", {"photo": photo_b64()})
    a = r.out["analysis"]
    assert r.source == "ai" and a["glasses"] is True
    assert a["age_hint"] == ["20~30대"] and a["suits_face"] == ["round", "heart"]  # 모르는 값은 버림
    assert a["target_gender"] == "unisex" and a["finish"] == "matte" and a["copy_seeds"] == ["가볍게 걸치는 하루"]


def test_photo_analyze_drops_numbers_hype_and_contact(monkeypatch, db):
    bad = {**GOOD_LOOK, "copy_seeds": ["세계 최고의 안경", "무게 19g", "문의 a@b.com", "편안한 하루"], "scenes": ["010-1234-5678"]}
    fake_llm(monkeypatch, bad)
    a = run_agent("photo_analyze", {"photo": photo_b64()}).out["analysis"]
    assert a["copy_seeds"] == ["편안한 하루"]
    assert a["scenes"] == []


def test_photo_analyze_no_glasses_is_empty(monkeypatch, db):
    fake_llm(monkeypatch, {**GOOD_LOOK, "glasses": "no"})
    a = run_agent("photo_analyze", {"photo": photo_b64()}).out["analysis"]
    assert a["glasses"] is False and a["copy_seeds"] == [] and a["mood"] == []


def test_photo_analyze_falls_back_to_empty_when_ai_fails(monkeypatch, db):
    fake_llm(monkeypatch, llm.AIError("키 없음"))
    r = run_agent("photo_analyze", {"photo": photo_b64()})
    assert r.source == "fallback" and r.out["analysis"]["glasses"] is False


def test_photo_analyze_steps_hold_no_photo_or_text(monkeypatch, db):
    fake_llm(monkeypatch, GOOD_LOOK)
    run_agent("photo_analyze", {"photo": photo_b64()})
    text = str(db["steps"])
    assert photo_b64()[:30] not in text and "가볍게 걸치는 하루" not in text and "단정한" not in text


def test_photo_analyze_rejects_non_base64():
    with pytest.raises(ValidationError):
        photo_analyze.In(photo="이건 사진이 아님!!")


# ----- A4 -----
FACTS = {"story": "대구에서 3대째 안경을 만듭니다", "weight": "12"}
STRENGTHS = ["가벼운 착용감", "소량 생산"]


def test_frame_order_only_from_given_strengths(monkeypatch, db):
    asked = fake_llm(monkeypatch, {"order": ["소량 생산", "없던 강점", "가벼운 착용감"], "tone": "따뜻",
                                   "direction": "가벼운 착용감을 먼저 보여 주기", "story": "대구에서 3대째 안경을 만듭니다"})
    f = run_agent("frame", {"facts": FACTS, "strengths": STRENGTHS}).out["frame"]
    assert f["order"] == ["소량 생산", "가벼운 착용감"] and f["tone"] == "따뜻"
    assert asked[0][0] == "frame"


def test_frame_adds_missing_strengths_at_the_end(monkeypatch, db):
    fake_llm(monkeypatch, {"order": ["소량 생산"], "tone": "세련", "direction": "", "story": ""})
    assert run_agent("frame", {"facts": FACTS, "strengths": STRENGTHS}).out["frame"]["order"] == ["소량 생산", "가벼운 착용감"]


def test_frame_unknown_tone_and_bad_lines_are_dropped(monkeypatch, db):
    fake_llm(monkeypatch, {"order": STRENGTHS, "tone": "화려한", "direction": "세계 최고 품질", "story": "만든 지 99년"})
    f = run_agent("frame", {"facts": FACTS, "strengths": STRENGTHS}).out["frame"]
    assert f["tone"] == "담백" and f["direction"] == "" and f["story"] == ""


def test_frame_masks_contact_before_asking_ai(monkeypatch, db):
    asked = fake_llm(monkeypatch, {"order": STRENGTHS, "tone": "담백", "direction": "", "story": ""})
    run_agent("frame", {"facts": {"story": "연락은 a@b.com 또는 010-1234-5678", "x": "1"}, "strengths": STRENGTHS})
    sent = str(asked[0][1])
    assert "a@b.com" not in sent and "010-1234-5678" not in sent


def test_frame_fallback_keeps_given_order(monkeypatch, db):
    fake_llm(monkeypatch, llm.AIError("한도"))
    r = run_agent("frame", {"facts": FACTS, "strengths": STRENGTHS})
    assert r.source == "fallback" and r.out["frame"]["order"] == STRENGTHS and r.out["frame"]["tone"] == "담백"
    assert r.out["frame"]["story"] == "대구에서 3대째 안경을 만듭니다"  # 숫자 '3'은 facts에 있어 통과


def test_frame_limits_strength_count():
    with pytest.raises(ValidationError):
        frame.In(facts={}, strengths=[str(i) for i in range(11)])


# ----- 길(route) -----
def test_routes_return_out_and_source(monkeypatch, db):
    fake_llm(monkeypatch, GOOD_LOOK)
    r = client.post("/ai/photo_analyze", json={"photo": photo_b64()})
    assert r.status_code == 200 and r.json()["source"] == "ai" and r.json()["out"]["analysis"]["glasses"] is True
    fake_llm(monkeypatch, {"order": STRENGTHS, "tone": "담백", "direction": "", "story": ""})
    r = client.post("/ai/frame", json={"facts": FACTS, "strengths": STRENGTHS})
    assert r.status_code == 200 and r.json()["out"]["frame"]["order"] == STRENGTHS


def test_route_rejects_wrong_shape():
    assert client.post("/ai/frame", json={"facts": "글"}).status_code == 422


def test_existing_look_and_summary_routes_still_exist():
    paths = set(client.get("/openapi.json").json()["paths"])
    assert {"/ai/look", "/ai/summary", "/ai/copy", "/ai/design"} <= paths


def test_prompts_are_in_one_place():
    base = Path(llm.__file__).parent / "prompts"
    assert (base / "photo_analyze.md").exists() and (base / "frame.md").exists()


def test_sql_save_functions_are_owner_only():
    text = SQL.read_text(encoding="utf-8")
    assert "brand_id = auth.uid()" in text and "where id = auth.uid()" in text  # 본인 줄만
    assert "revoke execute on function public.save_product_analysis(uuid, jsonb), public.save_brand_frame(jsonb) from public, anon" in text
    assert "publish_product" not in text.split("save_product_analysis(p_id", 1)[1]  # 승인 함수는 건드리지 않음


def test_web_calls_both_routes_and_saves_after_publish():
    web = Path(__file__).resolve().parents[2] / "web" / "js"
    ai, link = (web / "ai.js").read_text(encoding="utf-8"), (web / "mall_link.js").read_text(encoding="utf-8")
    assert 'callAI("photo_analyze"' in ai and 'callAI("frame"' in ai and "aiAnalyze(of, key)" in ai
    assert "save_product_analysis" in link and "save_brand_frame" in link and "mlSaveAI(p)" in link


def test_sql_adds_only_two_columns():
    text = SQL.read_text(encoding="utf-8")
    assert "products add column if not exists analysis jsonb" in text and "brands add column if not exists frame jsonb" in text
    assert "drop table" not in text.lower() and "drop column" not in text.lower()
    assert rules  # import 사용


# ----- A5 promo_plan (F2 2단계) -----
PLAN_FACTS = {"무게": "12g", "소재": "아세테이트", "story": "대구에서 만듭니다"}
GOOD_PLAN = {"message": "가볍게 하루 종일 쓰는 아세테이트 안경", "angle": "출근길 거울 앞의 가벼움",
             "proof": [{"point": "무게 12g", "evidence": ["무게"]}, {"point": "근거 없는 말", "evidence": ["없는이름"]}, {"point": "소재 이야기", "evidence": []}],
             "sections": ["hero", "wear", "wear", "없는구역", "spec", "story"], "avoid": ["소재 이름 단정", "연락처 a@b.com"],
             "image_needs": [{"view": "front", "why": "첫 화면"}, {"view": "아무거나", "why": "x"}, {"view": "front", "why": "겹침"}]}


def test_promo_plan_keeps_only_grounded_and_known_values(monkeypatch, db):
    asked = fake_llm(monkeypatch, GOOD_PLAN)
    r = run_agent("promo_plan", {"facts": PLAN_FACTS, "frame": {"tone": "담백"}, "strengths": ["가벼운 착용감"]})
    b = r.out["brief"]
    assert r.source == "ai" and asked[0][0] == "promo_plan"
    assert [p["point"] for p in b["proof"]] == ["무게 12g"]  # 근거 없는 것·없는 이름은 버림
    assert b["sections"] == ["hero", "wear", "spec", "story"]  # 겹침·모르는 구역 제거
    assert b["image_needs"] == [{"view": "front", "why": "첫 화면"}]
    assert b["avoid"] == ["소재 이름 단정"]  # 연락처가 든 줄은 버림


def test_promo_plan_keeps_only_known_wear_shots(monkeypatch, db):
    plan = {**GOOD_PLAN, "wear_shots": [{"model": "3", "scene": "cafe", "why": "30대가 주 고객"}, {"model": "99", "scene": "studio", "why": "없는 모델"},
                                      {"model": "6", "scene": "없는배경", "why": "배경은 비움"}, {"model": "1"}, {"model": "2"}, {"model": "4"}, {"model": "5"}, {"model": "7"}, {"model": "8"}]}
    fake_llm(monkeypatch, plan)
    b = run_agent("promo_plan", {"facts": PLAN_FACTS, "frame": {"tone": "담백"}, "strengths": ["가벼운 착용감"]}).out["brief"]
    assert [(x["model"], x["scene"]) for x in b["wear_shots"]] == [("3", "cafe"), ("6", ""), ("1", ""), ("2", ""), ("4", ""), ("5", "")]  # 없는 모델 제거, 모르는 배경은 비움, 최대 6장


def test_promo_plan_drops_numbers_not_in_facts(monkeypatch, db):
    fake_llm(monkeypatch, {**GOOD_PLAN, "message": "무게 99g의 최고 안경", "angle": "가벼운 장면"})
    b = run_agent("promo_plan", {"facts": PLAN_FACTS}).out["brief"]
    assert b["message"] == "" and b["angle"] == "가벼운 장면"


def test_promo_plan_too_few_sections_get_default(monkeypatch, db):
    fake_llm(monkeypatch, {**GOOD_PLAN, "sections": ["hero"]})
    assert run_agent("promo_plan", {"facts": PLAN_FACTS}).out["brief"]["sections"] == ["hero", "features", "detail", "spec", "story"]


def test_promo_plan_fallback_and_masking(monkeypatch, db):
    asked = fake_llm(monkeypatch, {**GOOD_PLAN})
    run_agent("promo_plan", {"facts": {"story": "문의 a@b.com", "무게": "12g"}, "frame": {"story": "010-1234-5678"}})
    assert "a@b.com" not in str(asked[0][1]) and "010-1234-5678" not in str(asked[0][1])
    fake_llm(monkeypatch, llm.AIError("한도"))
    r = run_agent("promo_plan", {"facts": PLAN_FACTS})
    assert r.source == "fallback" and r.out["brief"]["proof"] == [] and len(r.out["brief"]["sections"]) >= 3


def test_promo_plan_route_and_kind():
    assert client.post("/ai/promo_plan", json={"facts": PLAN_FACTS, "kind": "mail"}).status_code == 422  # 지금은 상세페이지만


def test_copy_receives_brief_and_frame_only_when_given(monkeypatch):
    from src.agent import tasks
    seen = []

    def ask(name, data, shape, **kw):
        seen.append((name, data))
        return {"lead": None, "sub": None, "points": [], "brand": [], "ads": []} if name == "copy" else {"problems": []}
    monkeypatch.setattr(llm, "ask", ask)
    tasks.copy({"무게": "12g"}, {})
    tasks.copy({"무게": "12g"}, {}, brief={"message": "연락 a@b.com"}, frame={"tone": "따뜻"})
    plain, planned = seen[0][1], next(d for n, d in seen[1:] if n == "copy")
    assert "brief" not in plain and "frame" not in plain  # 예전 호출은 그대로
    assert planned["frame"] == {"tone": "따뜻"} and "a@b.com" not in str(planned["brief"])


def test_promo_briefs_sql_is_owner_only():
    text = (SQL.parent / "promo_briefs_v1.sql").read_text(encoding="utf-8")
    assert "enable row level security" in text and "revoke all on public.promo_briefs from anon, authenticated" in text
    assert "brand_id = (select auth.uid())" in text and "x.brand_id = me" in text  # 읽기도 쓰기도 본인 것만
    assert "insert" not in text.split("grant select")[1].split("create or replace function")[0]  # 웹에 직접 쓰기 권한 없음
    assert "version <= v - 10" in text


def test_web_plans_before_copy_and_saves_brief():
    web = Path(__file__).resolve().parents[2] / "web" / "js"
    ai, link = (web / "ai.js").read_text(encoding="utf-8"), (web / "mall_link.js").read_text(encoding="utf-8")
    assert 'callAI("promo_plan"' in ai and "await aiPlan(of)" in ai and "save_promo_brief" in link


# ----- A7 design: 구역 표기(data-block) -----
from src.agent import tasks

PAGE = ('<section class="a"><p data-slot="x">1</p></section><section class="b" data-block="WRONG!"><img data-photo="p"></section>'
        '<section class="c"><section class="inner"></section></section><section class="d"></section>')


def test_top_sections_ignore_nested():
    assert len(rules.top_sections(PAGE)) == 4 and len(rules.top_sections('<section><section></section></section>')) == 1


def test_bad_blocks_catches_missing_wrong_and_duplicate():
    assert rules.bad_blocks(PAGE)
    assert rules.bad_blocks('<section data-block="hero"></section><section data-block="hero"></section>')
    assert rules.bad_blocks('<section data-block="hero"></section><section data-block="spec"></section>') == ""
    assert rules.bad_blocks("<div>구역 없음</div>") == ""


def test_mark_blocks_fills_in_brief_order_and_keeps_good_names():
    html = tasks.mark_blocks('<section data-block="story"></section>' + PAGE, ["hero", "story", "wear", "spec"])
    keys = [rules.BLOCK_ATTR.search(m.group(0)).group(1) for m in rules.top_sections(html)]
    assert keys == ["story", "hero", "wear", "spec", "extra"]  # 이미 바른 story는 두고, 나머지는 기획안 순서, 모자라면 extra
    assert rules.bad_blocks(html) == ""
    again = tasks.mark_blocks(html, ["hero"])
    assert again == html  # 두 번 해도 같음


def test_mark_blocks_numbers_extra_sections():
    html = tasks.mark_blocks("<section></section><section></section><section></section>", [])
    assert [rules.BLOCK_ATTR.search(m.group(0)).group(1) for m in rules.top_sections(html)] == ["extra", "extra2", "extra3"]


def test_check_rules_blocks_option():
    out = {"html": PAGE}
    assert [p.code for p in rules.check_rules(out, blocks=("html",))] == ["bad_blocks"]
    assert rules.check_rules({"html": tasks.mark_blocks(PAGE)}, blocks=("html",)) == []


def test_design_marks_blocks_only_with_brief(monkeypatch):
    css = "a{color:#111}" * 30
    html = "".join(f'<section class="s{i}"><h2 data-slot="t{i}"></h2><img data-photo="p{i}"></section>' for i in range(4))
    calls = []

    def ask(name, data, shape, **kw):
        calls.append((name, data))
        if name == "review":
            return {"problems": []}
        if name == "design_pick":
            return {"tpl": "c", "why": ""}
        return {"plan": "p", "css": css, "html": html, "why": "w", "missed": "", **{k: (v[0] if isinstance(v, tuple) else "#112233") for k, v in tasks.LOOK.items()}}
    monkeypatch.setattr(llm, "ask", ask)
    plain = tasks.design({}, {})
    assert "data-block" not in plain["html"] and "blocks" not in plain  # 기획안이 없으면 예전과 같음
    planned = tasks.design({}, {}, brief={"sections": ["hero", "features", "wear", "spec"], "angle": "연락 a@b.com"}, frame={"tone": "따뜻"}, analysis={"mood": ["단정"]})
    assert planned["blocks"] == ["hero", "features", "wear", "spec"] and 'data-block="hero"' in planned["html"]
    sent = [d for n, d in calls if n == "design"][-1]
    assert sent["frame"] == {"tone": "따뜻"} and "a@b.com" not in str(sent["brief"]) and sent["analysis"] == {"mood": ["단정"]}


def test_design_prompt_and_web_know_blocks():
    prompt = (Path(llm.__file__).parent / "prompts" / "design.md").read_text(encoding="utf-8")
    assert "data-block" in prompt and "brief.sections" in prompt
    web = Path(__file__).resolve().parents[2] / "web" / "js"
    assert "dataset.block" in (web / "free.js").read_text(encoding="utf-8")
    assert 'callAI("design"' in (web / "ai.js").read_text(encoding="utf-8") and "briefOf(of) || await aiPlan(of)" in (web / "ai.js").read_text(encoding="utf-8")


# ----- A8·X2: 이미지 이력(product_assets), 편집기 구역 순서 -----
def test_product_assets_sql_is_owner_only_and_keeps_no_image_bytes():
    sql = (Path(__file__).resolve().parents[1] / "sql" / "product_assets_v1.sql").read_text(encoding="utf-8")
    assert "enable row level security" in sql and "revoke all on public.product_assets from anon, authenticated" in sql
    assert "grant select on public.product_assets to authenticated" in sql and "insert" not in sql.split("grant select")[1].split("create or replace")[0]
    assert "brand_id = (select auth.uid())" in sql and "x.brand_id = me" in sql  # 본인 줄·본인 제품만
    assert "revoke execute on function public.save_product_asset" in sql and "from public, anon" in sql
    assert "base64" not in sql and "bytea" not in sql  # 이미지 파일은 표에 넣지 않음
    assert "'same', 'different', 'unknown'" in sql  # X2 확인 결과


def test_web_records_asset_history_and_reorders_blocks():
    web = Path(__file__).resolve().parents[2] / "web" / "js"
    ai, link, ed = ((web / n).read_text(encoding="utf-8") for n in ("ai.js", "mall_link.js", "editor.js"))
    assert "asset" in ai and "check?.status" in ai  # 만든 사진마다 조건과 원본 확인 결과
    assert "save_product_asset" in link and "e.asset" in link
    assert "moveBlock" in ed and "blk:" in ed and "data-block" in ed
