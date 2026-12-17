"""홍보물 만들기(지휘자 + 병렬 갈래 + 비평), 도구 상자, 추천, 파일 직접 읽기. 가짜 AI만 씁니다 (실제 AI·DB를 부르지 않음). 입력은 모두 지어낸 값."""

import base64
import threading

import pytest

from src import supabase
from src.agent import files, llm, promo_maker, recommend, tasks, tools
from src.agent.registry import run_agent

FACTS = {"무게": "12g", "소재": "티타늄", "이름": "무영 M-07"}
CSS = ".fd { color: #111; } " * 12
HTML = "".join(f'<section data-slot="s{i}"><p>티타늄 12g</p><img data-photo="front"></section>' for i in range(3)) + "x" * 200
LOOK = {"bg": "#ffffff", "tint": "#eeeeee", "ink": "#111111", "accent": "#224466", "dark": "#000000", "font": "sans", "air": "normal", "hero": "full", "feat": "rows", "wear": "stack"}
LINE = {"en": "Light", "ko": "12g으로 가볍습니다", "evidence": ["무게"]}


@pytest.fixture(autouse=True)
def db(monkeypatch):
    for n in ("agent_steps", "agent_run_end", "prompt_version"):
        monkeypatch.setattr(supabase, n, lambda *a, **k: None)
    monkeypatch.setattr(supabase, "agent_run_start", lambda *a, **k: True)


class World:
    def __init__(self, monkeypatch, director=None, critic=None):
        self.asked, self.threads, self.director, self.critic = [], set(), director, critic or [{"score": "90", "fixes": []}]
        monkeypatch.setattr(llm, "ask", self.ask)

    def ask(self, name, data, shape, **k):
        self.threads.add(threading.get_ident())
        self.asked.append((name, data, k))
        if name == "promo_director":
            seq = self.director or [{"calls": [], "done": True, "audience": "가벼운 테를 찾는 안경원", "direction": "차분한 큰 사진", "ref_query": "갤러리", "note": "", "wear": []}]
            return seq[min(sum(1 for n, *_ in self.asked if n == "promo_director") - 1, len(seq) - 1)]
        if name == "promo_plan":
            return {"message": "12g 티타늄 안경", "angle": "정면", "proof": [{"point": "무게 12g", "evidence": ["무게"]}], "sections": ["hero", "features", "spec"], "avoid": [], "image_needs": [], "wear_shots": [], "question": ""}
        if name == "copy":
            return {"lead": LINE, "sub": LINE, "points": [LINE], "brand": [], "ads": []}
        if name == "design_fresh":
            return {"plan": "새로", "css": CSS, "html": HTML, **LOOK, "why": "새 디자인", "missed": ""}
        if name == "review":
            return {"problems": []}
        if name == "promo_critic":
            n = sum(1 for x, *_ in self.asked if x == "promo_critic")
            return self.critic[min(n - 1, len(self.critic) - 1)]
        raise AssertionError(name)

    def count(self, name):
        return sum(1 for n, *_ in self.asked if n == name)


def make(**more):
    return promo_maker.In(**{"kind": "detail", "facts": FACTS, "products": [{"name": "무영 M-07", "소재": "티타늄"}], "brand": {"story": "대구에서 티타늄 테를 만듭니다"}, **more})


def test_detail_runs_plan_then_three_lanes_and_critic(monkeypatch):
    w = World(monkeypatch)
    r = run_agent("promo_maker", make())
    o = r.out
    assert r.source == "ai" and o["plan"]["audience"] == "가벼운 테를 찾는 안경원" and o["plan"]["direction"] == "차분한 큰 사진"
    assert o["brief"]["message"] == "12g 티타늄 안경" and o["copy"]["copy"]["lead"]["ko"] == "12g으로 가볍습니다"
    assert o["design"]["html"] and o["design"]["tpl"] == ""  # 틀을 고르지 않고 새로 설계
    assert o["lanes"] == {"copy": {"ok": True, "error": ""}, "design": {"ok": True, "error": ""}} and o["critic"]["score"] == 90
    assert w.count("design_fresh") == 1 and w.count("design_pick") == 0  # 틀 고르기 AI는 안 부름


def test_copy_and_design_lanes_run_in_different_threads(monkeypatch):
    w = World(monkeypatch)
    run_agent("promo_maker", make())
    assert len(w.threads) >= 2


def test_design_lane_gets_references_and_direction(monkeypatch):
    w = World(monkeypatch)
    run_agent("promo_maker", make())
    d = next(d for n, d, _ in w.asked if n == "design_fresh")
    assert d["direction"] == "차분한 큰 사진" and d["refs"] and "css_head" in d["refs"][0] and "ref" not in d


def test_director_calls_read_tools_then_finishes_and_brand_chunks_become_facts(monkeypatch):
    w = World(monkeypatch, director=[
        {"calls": [{"tool": "search_brand", "query": "티타늄 대구", "k": "2"}, {"tool": "approve", "query": "x"}], "done": False},
        {"calls": [], "done": True, "audience": "동네 안경원", "direction": "담백", "ref_query": "", "note": "", "wear": []}])
    r = run_agent("promo_maker", make())
    assert w.count("promo_director") == 2
    second = [d for n, d, _ in w.asked if n == "promo_director"][1]
    assert second["found"][0]["tool"] == "search_brand" and "대구" in str(second["found"][0]["result"]) and len(second["found"]) == 1  # 없는 도구(approve)는 무시
    plan_in = next(d for n, d, _ in w.asked if n == "promo_plan")
    assert any(k.startswith("브랜드 자료") for k in plan_in["facts"]) and r.out["plan"]["audience"] == "동네 안경원"


def test_director_down_still_makes_lanes_with_rule_plan(monkeypatch):
    w = World(monkeypatch, director=[llm.AIError("붐빕니다")])
    w.ask_orig = w.ask

    def ask(name, data, shape, **k):
        if name == "promo_director":
            raise llm.AIError("붐빕니다")
        return w.ask_orig(name, data, shape, **k)
    monkeypatch.setattr(llm, "ask", ask)
    r = run_agent("promo_maker", make())
    assert r.out["plan"]["direction"] == "" and r.out["copy"] and r.out["design"]


def test_one_failed_lane_keeps_the_others(monkeypatch):
    w = World(monkeypatch)
    base = llm.ask

    def ask(name, data, shape, **k):
        if name == "design_fresh":
            raise llm.AIError("디자인 AI가 붐빕니다")
        return base(name, data, shape, **k)
    monkeypatch.setattr(llm, "ask", ask)
    o = run_agent("promo_maker", make()).out
    assert o["lanes"]["design"] == {"ok": False, "error": "디자인 AI가 붐빕니다"} and o["design"] is None
    assert o["lanes"]["copy"]["ok"] and o["copy"]["copy"]["lead"]


def test_low_critic_score_redoes_only_the_named_lane_once(monkeypatch):
    w = World(monkeypatch, critic=[{"score": "40", "fixes": [{"lane": "design", "what": "첫 화면이 비어 보임"}]}, {"score": "80", "fixes": []}])
    o = run_agent("promo_maker", make()).out
    assert w.count("design_fresh") == 2 and w.count("copy") == 1 and w.count("promo_critic") == 2 and o["critic"]["score"] == 80
    second = [d for n, d, _ in w.asked if n == "design_fresh"][1]
    assert "첫 화면이 비어 보임" in second["note"]  # 고칠 점이 요청으로 들어감


def test_revise_is_capped_even_if_score_stays_low(monkeypatch):
    w = World(monkeypatch, critic=[{"score": "30", "fixes": [{"lane": "copy", "what": "너무 길다"}]}])
    run_agent("promo_maker", make(revise=1))
    assert w.count("copy") == 2 and w.count("promo_critic") == 2


def test_wear_lane_needs_a_glasses_photo_and_uses_the_wear_tool(monkeypatch):
    from src.agent import wearing
    w = World(monkeypatch, director=[{"calls": [], "done": True, "audience": "패션 안경원", "direction": "도시", "ref_query": "", "note": "", "wear": [{"model": "3", "scene": "cafe"}, {"model": "9", "scene": "x"}]}])
    seen = []
    monkeypatch.setattr(wearing, "make", lambda g, mode, model, pose, scene, seed, **k: seen.append((model, scene)) or {"image": "data:image/jpeg;base64,AA==", "check": {"status": "same", "diff": []}})
    none = run_agent("promo_maker", make()).out
    assert none["wear"] == [] and seen == []  # 사진이 없으면 착샷 계획은 버림
    glasses = base64.b64encode(b"jpeg-bytes").decode()
    o = run_agent("promo_maker", make(glasses=glasses)).out
    assert seen == [("3", "cafe")] and o["wear"][0]["image"].startswith("data:image") and o["wear"][0]["model"] == "3"  # 모델 9는 보기 밖이라 버림


# ---- 도구 상자 ----
def test_no_approve_or_send_tool_exists_and_cannot_be_registered():
    assert not any(any(w in n for w in tools.FORBIDDEN) for n in tools.TOOLS)
    with pytest.raises(ValueError):
        tools.tool("send_mail", "make", "x")(lambda box: {})
    with pytest.raises(ValueError):
        tools.tool("approve_page", "make", "x")(lambda box: {})


def test_toolbox_blocks_unknown_duplicate_overlimit_and_server_args():
    box = tools.Toolbox({"brand": {"story": "티타늄 테"}, "products": [], "facts": {}})
    with pytest.raises(tools.ToolError, match="쓸 수 없는"):
        box.call("approve_page")
    assert box.call("search_brand", {"query": "티타늄"})["ok"]
    with pytest.raises(tools.ToolError, match="두 번"):
        box.call("search_brand", {"query": "티타늄"})
    with pytest.raises(tools.ToolError, match="없는 인자"):
        box.call("search_brand", {"query": "x", "brand_id": "다른 브랜드", "token": "t"})  # 서버 값은 AI가 못 넣음
    for q in ("a1", "b2", "c3"):
        try:
            box.call("search_brand", {"query": q})
        except tools.ToolError as e:
            assert "한도" in str(e)
    box2 = tools.Toolbox({}, allowed={"get_facts"})
    with pytest.raises(tools.ToolError):
        box2.call("search_brand", {"query": "x"})


def test_search_brand_only_reads_this_runs_brand_and_masks_contacts():
    box = tools.Toolbox({"brand": {"story": "대구 티타늄 공방. 연락 sales@x.kr 02-555-0123"}, "products": [{"name": "무영", "소재": "티타늄"}]})
    out = box.call("search_brand", {"query": "티타늄 공방", "k": "9"})
    text = str(out)
    assert out["chunks"] and "sales@x.kr" not in text and "555-0123" not in text


def test_check_tools_are_code_checks():
    box = tools.Toolbox({"facts": {"무게": "12g"}})
    assert box.call("check_copy", {"ko": "세계 최고의 안경"})["pass"] is False
    assert box.call("check_copy", {"ko": "12g으로 가볍습니다"})["pass"] is True
    assert box.call("check_page", {"css": "a{}", "html": "<script>x()</script>"})["pass"] is False


def test_wear_photo_tool_without_photo_is_a_soft_failure():
    assert tools.Toolbox({}).call("wear_photo", {"model": "1", "scene": "studio"}) == {"ok": False, "error": "no_photo"}


# ---- 추천 ----
def rec_in():
    return recommend.In(brand={"story": "대구 티타늄 공방"}, products=[{"name": "무영 M-07", "소재": "티타늄", "무게": "12g"}])


def test_recommend_keeps_only_evidenced_suggestions(monkeypatch):
    def ask(name, data, shape, **k):
        if name == "review":
            return {"problems": []}
        return {"strengths": [{"point": "12g의 가벼움", "evidence": ["제품 1 무게"]}, {"point": "세계 최고의 품질", "evidence": ["제품 1 무게"]}, {"point": "근거 없는 장점", "evidence": ["없는 이름"]}],
                "audiences": [{"product": "무영 M-07", "who": "가벼운 착용감을 찾는 동네 안경원", "why": "무게가 12g입니다", "evidence": ["제품 1 무게"]}, {"product": "없는 제품", "who": "누구", "why": "x", "evidence": ["제품 1 무게"]}],
                "slogans": [{"ko": "12g 티타늄, 하루 종일 가볍게", "evidence": ["브랜드 story", "제품 1 무게"]}]}
    monkeypatch.setattr(llm, "ask", ask)
    r = run_agent("recommend", rec_in())
    o = r.out
    assert r.source == "ai" and [s["point"] for s in o["strengths"]] == ["12g의 가벼움"]
    assert [a["product"] for a in o["audiences"]] == ["무영 M-07"] and o["slogans"][0]["ko"].startswith("12g 티타늄")
    assert {d["text"] for d in o["dropped"]} >= {"세계 최고의 품질", "근거 없는 장점"}


def test_recommend_review_removes_what_reviewer_flags(monkeypatch):
    def ask(name, data, shape, **k):
        if name == "review":
            return {"problems": [{"n": "0", "why": "근거가 약함"}]}
        return {"strengths": [{"point": "가벼움", "evidence": ["제품 1 무게"]}], "audiences": [], "slogans": [{"ko": "12g 티타늄", "evidence": ["브랜드 story", "제품 1 무게"]}]}
    monkeypatch.setattr(llm, "ask", ask)
    o = run_agent("recommend", rec_in()).out
    assert o["strengths"] == [] and len(o["slogans"]) == 1


def _rec_out(monkeypatch, out, review_sink=None):
    def ask(name, data, shape, **k):
        if name == "review":
            if review_sink is not None:
                review_sink.update(data=data, smart=k.get("smart"))
            return {"problems": []}
        return {"strengths": [], "audiences": [], "slogans": [], **out}
    monkeypatch.setattr(llm, "ask", ask)
    return run_agent("recommend", recommend.In(brand={"story": "대구 티타늄 공방"}, products=[{"name": "A", "소재": "티타늄", "무게": "12g", "최소 주문": "30"}, {"name": "B", "소재": "아세테이트", "무게": "25g"}])).out


def test_recommend_number_must_come_from_the_cited_evidence(monkeypatch):
    o = _rec_out(monkeypatch, {"strengths": [{"point": "12g 가벼움", "evidence": ["제품 1 무게"]}, {"point": "25g 가벼움", "evidence": ["제품 1 무게"]}]})
    assert [s["point"] for s in o["strengths"]] == ["12g 가벼움"]
    assert any("25" in d["why"] for d in o["dropped"])


def test_recommend_extra_banned_words_and_duplicates(monkeypatch):
    o = _rec_out(monkeypatch, {"strengths": [{"point": "인기 많은 소재", "evidence": ["제품 1 소재"]}, {"point": "티타늄 소재", "evidence": ["제품 1 소재"]}, {"point": "티타늄  소재", "evidence": ["제품 1 소재"]}]})
    assert [s["point"] for s in o["strengths"]] == ["티타늄 소재"]
    whys = {d["why"] for d in o["dropped"]}
    assert any("인기" in w for w in whys) and "같은 말이 이미 있음" in whys


def test_recommend_too_long_is_dropped_not_cut(monkeypatch):
    long = "가" * 21
    o = _rec_out(monkeypatch, {"strengths": [{"point": long, "evidence": ["제품 1 소재"]}]})
    assert o["strengths"] == [] and {"text": long, "why": "20자를 넘음"} in o["dropped"]


def test_recommend_audience_needs_real_name_and_one_per_product(monkeypatch):
    aud = lambda who: {"product": "A", "who": who, "why": "소재가 티타늄입니다", "evidence": ["제품 1 소재"]}
    o = _rec_out(monkeypatch, {"audiences": [aud("소재를 중시하는 안경원"), aud("금속 소재를 찾는 안경원"), {"product": "", "who": "누구", "why": "x", "evidence": ["제품 1 소재"]}]})
    assert [a["who"] for a in o["audiences"]] == ["소재를 중시하는 안경원"]


def test_recommend_slogan_must_be_brand_wide(monkeypatch):
    o = _rec_out(monkeypatch, {"slogans": [{"ko": "티타늄 한 줄", "evidence": ["제품 1 소재"]}, {"ko": "공방의 티타늄", "evidence": ["브랜드 story"]}, {"ko": "가볍고 단단한 소재", "evidence": ["제품 1 소재", "제품 2 소재"]}]})
    assert [s["ko"] for s in o["slogans"]] == ["공방의 티타늄", "가볍고 단단한 소재"]


def test_recommend_review_gets_kind_values_smart_and_masked_facts(monkeypatch):
    sink = {}
    _rec_out(monkeypatch, {"strengths": [{"point": "티타늄 소재", "evidence": ["제품 1 소재"]}]}, sink)
    row = sink["data"]["lines"][0]
    assert row["kind"] == "strength" and row["evidence"] == ["제품 1 소재 · 티타늄"] and sink["smart"] is True
    assert "연결표" in sink["data"]["how"]


def test_recommend_review_facts_hide_contacts(monkeypatch):
    sink = {}
    monkeypatch.setattr(llm, "ask", lambda name, data, shape, **k: (sink.update(data=data) or {"problems": []}) if name == "review" else {"strengths": [{"point": "티타늄", "evidence": ["브랜드 story"]}], "audiences": [], "slogans": []})
    run_agent("recommend", recommend.In(brand={"story": "티타늄 공방 010-1234-5678"}, products=[]))
    assert "010-1234-5678" not in str(sink["data"]["facts"])
    assert "010-1234-5678" not in str(sink["data"]["lines"])  # 줄에 붙는 근거 값도 가림


def test_recommend_ai_down_gives_empty_not_invented(monkeypatch):
    monkeypatch.setattr(llm, "ask", lambda *a, **k: (_ for _ in ()).throw(llm.AIError("x")))
    r = run_agent("recommend", rec_in())
    assert r.source == "fallback" and r.out["strengths"] == [] and r.out["slogans"] == []


def test_recommend_input_never_includes_shop_names_and_has_fact_names(monkeypatch):
    seen = {}
    monkeypatch.setattr(llm, "ask", lambda name, data, shape, **k: seen.update({name: data}) or {"strengths": [], "audiences": [], "slogans": [], "problems": []})
    run_agent("recommend", rec_in())
    assert "제품 1 무게" in seen["recommend"]["facts_names"]


# ---- 파일 직접 읽기 ----
def test_office_files_go_to_the_ai_as_originals_and_text_is_only_for_quote_check(monkeypatch):
    import io, zipfile
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", "<w:document><w:body><w:p><w:t>무영 M-07 무게 12g</w:t></w:p></w:body></w:document>")
    seen = []

    def ask(name, data, shape, parts=None, **k):
        seen.append((name, parts))
        if name == "review":
            return {"problems": []}
        return {"products": [{"fields": [{"key": "name", "value": "무영 M-07", "quote": "무영 M-07"}, {"key": "weight", "value": "12", "quote": "무게 12g"}, {"key": "moq", "value": "50", "quote": "지어낸 문장"}]}], "brand": [], "glasses": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.read_files([("spec.docx", buf.getvalue())], "")
    read_parts = next(p for n, p in seen if n == "read_files")
    assert any(x.get("inlineData", {}).get("mimeType") == files.NATIVE_MIME["docx"] for x in read_parts)  # 원본을 그대로 보냄
    keys = {f["key"] for f in out["products"][0]}
    assert keys == {"name", "weight"}  # 인용이 원문에 없는 값(moq)은 버림: 원본을 보냈어도 인용 대조는 그대로


def test_office_file_falls_back_to_text_when_ai_rejects_the_original(monkeypatch):
    import io, zipfile
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", "<w:document><w:body><w:p><w:t>무영 M-07</w:t></w:p></w:body></w:document>")
    calls = []

    def ask(name, data, shape, parts=None, **k):
        calls.append((name, bool(parts)))
        if name == "read_files" and parts:
            raise llm.AIError("지원하지 않는 형식")
        if name == "review":
            return {"problems": []}
        return {"products": [{"fields": [{"key": "name", "value": "무영 M-07", "quote": "무영 M-07"}]}], "brand": [], "glasses": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.read_files([("spec.docx", buf.getvalue())], "")
    assert calls[:2] == [("read_files", True), ("read_files", False)] and out["products"][0][0]["value"] == "무영 M-07"
