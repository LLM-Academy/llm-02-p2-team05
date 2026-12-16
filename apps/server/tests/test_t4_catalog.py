"""T4-03 서버 쪽: 견본 표지 사진이 디자인 AI(모델)까지 가고, 모델이 낸 틀·색은 걸러져 돌아옴.

기준 목록의 방법은 E(화면)와 H(AI 답)지만 case_names가 하나(catalog_sample_cover_photo)이고 시험 이름은 모든 묶음에서 하나여야 해
(test_check_frame.py) 그 이름은 화면 시험(apps/web/tests/e2e/cases/t4_catalog.py)이 갖습니다. 서버 쪽은 실제 AI 없이 가짜 모델 답으로 여기서 봅니다.
화면이 표지 사진을 서버에 보내는 것은 화면 시험이, 서버가 받은 사진을 모델에 넘기는 것은 이 파일이 봅니다.
"""

import base64
import io

from PIL import Image

from src.agent import llm, tasks

PRODUCTS = [{"name": "무영 M-07", "소재": "티타늄", "무게": "14g (렌즈 제외)"}]


def photo() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (64, 48), "white").save(buf, "JPEG")
    return buf.getvalue()


def fake(monkeypatch, answer: dict) -> dict:
    seen = {}

    def ask(name, data, shape, **kw):
        seen.update(name=name, data=data, parts=kw.get("parts"))
        return answer
    monkeypatch.setattr(llm, "ask", ask)
    return seen


def test_cover_photo_reaches_the_model(monkeypatch):
    seen = fake(monkeypatch, {"tpl": "b", "main": "#111111", "accent": "#c9a54a", "paper": "#f4f1ea", "why": "지어낸 이유"})
    out = tasks.catalog({"브랜드 이름": "무영"}, PRODUCTS, part="design", photo=photo())
    assert seen["name"] == "catalog" and seen["parts"], "표지 사진을 모델에 넘기지 않음"
    assert out["design"]["tpl"] == "b" and out["design"]["colors"] == {"main": "#111111", "accent": "#c9a54a", "paper": "#f4f1ea"}


def test_without_photo_model_gets_no_image(monkeypatch):
    seen = fake(monkeypatch, {"tpl": "a", "why": ""})
    tasks.catalog({}, PRODUCTS, part="design")
    assert not seen["parts"]


def test_odd_template_and_colors_are_cleaned(monkeypatch):
    fake(monkeypatch, {"tpl": "zzz", "main": "red", "accent": "#C9A54A", "paper": "javascript:1", "why": "지어낸 이유"})
    d = tasks.catalog({}, PRODUCTS, part="design", photo=photo())["design"]
    assert d["tpl"] in tasks.CATALOG_TPLS and d["colors"] == {"accent": "#c9a54a"}


def test_route_decodes_photo_and_rejects_bad_base64(monkeypatch):
    from src.api import ai
    got = {}
    monkeypatch.setattr(ai.tasks, "catalog", lambda brand, products, note, avoid, photo, part: got.update(photo=photo, part=part) or {"design": {}})
    monkeypatch.setattr(ai, "run", lambda req, fn, *a: fn(*a))
    q = ai.CatalogIn(brand={}, products=PRODUCTS, photo=base64.b64encode(photo()).decode(), part="design")
    ai.catalog(None, q)
    assert got["photo"] == photo() and got["part"] == "design"


GROUP = {"label": "디자인 셀렉트숍", "trait": "개성 있는 뿔테를 찾음", "lead_product": "무영 M-07"}


def test_layout_keeps_only_known_values(monkeypatch):
    good = {"cover": "photo", "title": "serif", "goods": "1", "shots": "mosaic", "order": ["wear", "goods", "brand", "terms"]}
    fake(monkeypatch, {"tpl": "b", **good})
    assert tasks.catalog({}, PRODUCTS, part="design")["design"]["layout"] == good
    fake(monkeypatch, {"tpl": "b", "cover": "boom", "goods": "9", "shots": "strip", "order": ["wear", "wear", "brand", "terms"]})
    assert tasks.catalog({}, PRODUCTS, part="design")["design"]["layout"] == {"shots": "strip"}  # 모르는 값과 구역이 빠진 순서는 버림


def test_group_reaches_model_and_its_name_stays_out_of_text(monkeypatch):
    seen = fake(monkeypatch, {"intro": "디자인 셀렉트숍에 맞춘 안경", "wear": "개성이 보이는 뿔테", "features": [], "lines": []})
    monkeypatch.setattr(tasks, "review", lambda *a, **k: ({}, True))
    out = tasks.catalog({}, PRODUCTS, part="text", group=GROUP)
    assert seen["data"]["group"]["trait"] == GROUP["trait"]
    assert out["intro"] == "" and out["wear"] == "개성이 보이는 뿔테"


def test_web_layout_values_match_server():
    """화면(catalog_fit.js)의 CF_SET·CF_ORDER가 서버와 같음."""
    import json
    import re
    from pathlib import Path
    js = (Path(__file__).resolve().parents[2] / "web/js/catalog_fit.js").read_text(encoding="utf-8")
    got = json.loads(re.sub(r"(\w+):", r'"\1":', re.search(r"const CF_SET = (\{.*?\});", js)[1]))
    assert {k: tuple(v) for k, v in got.items()} == tasks.CATALOG_LAYOUT
    assert tuple(json.loads(re.search(r"const CF_ORDER = (\[.*?\]);", js)[1])) == tasks.CATALOG_ORDER
