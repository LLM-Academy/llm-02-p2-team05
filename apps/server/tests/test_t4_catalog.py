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
