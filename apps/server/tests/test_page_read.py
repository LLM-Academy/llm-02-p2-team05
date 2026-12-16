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
