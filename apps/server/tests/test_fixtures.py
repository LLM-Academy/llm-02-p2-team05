"""시험 자료(tests/fixtures)가 정답표와 맞는지 확인합니다. 큰 파일은 임시 폴더에 만들어 크기·암호만 봅니다."""

import importlib.util
import json
import zipfile
from pathlib import Path

import pytest
from pypdf import PdfReader

FIX = Path(__file__).resolve().parent / "fixtures"
spec = importlib.util.spec_from_file_location("make_fixtures", FIX / "make_fixtures.py")
mk = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mk)
ANS = json.loads((FIX / "specs/answers.json").read_text(encoding="utf-8"))["files"]


def text_of(name: str) -> str:
    path = FIX / "specs" / name
    if name.endswith(".txt"):
        return path.read_text(encoding="utf-8")
    if name.endswith((".docx", ".xlsx")):
        with zipfile.ZipFile(path) as z:
            return " ".join(z.read(n).decode("utf-8") for n in z.namelist() if n.endswith(".xml"))
    return " ".join(p.extract_text() or "" for p in PdfReader(str(path)).pages)


@pytest.mark.parametrize("name", [n for n, a in ANS.items() if not a.get("scan")])
def test_every_quote_is_in_the_file(name):
    text = text_of(name)
    for m in ANS[name]["models"]:
        assert m["name"] in text, m["name"]
        for field, quote in m["quotes"].items():
            assert quote in text, f"{name} {m['name']} {field}: {quote}"


def test_scan_pdf_has_no_text_layer_and_one_image():
    r = PdfReader(str(FIX / "specs/spec_pdf_scan.pdf"))
    assert not "".join(p.extract_text() or "" for p in r.pages).strip()
    assert len(r.pages[0].images) == 1


def test_answers_cover_values_the_file_does_not_have():
    a = json.loads((FIX / "specs/answers.json").read_text(encoding="utf-8"))
    for fields in [a["not_in_files"]["fields"]]:
        assert {"lead_days", "price_krw", "address"} == set(fields)
    for name in ("spec_txt.txt", "spec_docx.docx", "spec_xlsx.xlsx"):
        assert "납기" not in text_of(name) and "주소" not in text_of(name)


def test_hwp_is_ole_header():
    assert (FIX / "specs/spec.hwp").read_bytes()[:8] == bytes.fromhex("D0CF11E0A1B11AE1")


def test_photos_manifest_matches_files():
    m = json.loads((FIX / "photos/photos.json").read_text(encoding="utf-8"))["photos"]
    assert {p.name for p in (FIX / "photos").glob("*.png")} == set(m)
    assert [n for n, t in m.items() if t.get("glasses") is False] == ["not_glasses.png"]
    assert all(t["people"] is False for n, t in m.items() if n.startswith("shop_"))
    assert {t["rim"] for n, t in m.items() if t.get("glasses")} == {"full", "half"}


def test_files_are_small_enough_to_commit():
    assert sum(p.stat().st_size for p in FIX.rglob("*") if p.is_file()) < 500_000


# ---- 안경원 A·B·C: match.js의 항목 비교 규칙(같은 칸 겹침, 무게·최소 주문·납기는 안경 ≤ 안경원 한도)을 다시 계산 ----
DATA = json.loads((FIX / "shops_abc.json").read_text(encoding="utf-8"))


def hits(p: dict, x: dict) -> list[str]:
    w, got = x["want"], []
    pick = lambda key, have, want: [key] if set([have] if isinstance(have, str) else have) & set(want or []) else []
    got += pick("type", p["type"], w.get("type")) + pick("shape", p["shape"], w.get("shape")) + pick("rim", p["rim"], w.get("rim"))
    got += pick("material", p["material"], w.get("material"))
    got += ["weight"] if p["weight"] <= w.get("weight", 0) else []
    got += pick("color", p["colors"], w.get("color")) + pick("price", p["price"], [x["price"]])
    got += ["moq"] if p["moq"] <= w.get("moq", 0) else []
    got += ["lead"] if p["lead"] <= w.get("lead", 0) else []
    got += ["sample"] if w.get("sample") == "any" or p["sample"] == "free" and w.get("sample") else []
    got += pick("age", DATA["brand_target"], x["ages"])
    return got


def test_shops_abc_expected_hits_and_order():
    p, exp = DATA["product"], DATA["expected"]
    got = {x["id"]: hits(p, x) for x in DATA["shops"]}
    assert got == exp["hits"], got
    stock = {x["id"]: [k for k in ("type", "shape", "rim", "material", "color") if set(x["stock"].get(k, [])) & set([p[k if k != "color" else "colors"]] if k != "color" else p["colors"])] for x in DATA["shops"]}
    assert not stock["C"] and stock["A"] and stock["B"]
    fit = {i: ("맞음" if got[i] or stock[i] else "조건 다름") for i in got}
    assert fit == exp["fit"]
    assert sorted(got, key=lambda i: -len(got[i])) == exp["order"] == ["A", "B", "C"]


def test_shops_have_want_and_stock():
    assert all(x["want"] and x["stock"] for x in DATA["shops"]) and "@" not in json.dumps(DATA)


def test_big_files_are_made_on_demand(tmp_path):
    f = mk.make_big(tmp_path)
    assert f["big_4mb.pdf"].stat().st_size > 4 * 1024 * 1024 and f["big_11mb.pdf"].stat().st_size > 11 * 1024 * 1024
    assert f["big_11mb.pdf"].stat().st_size < 13 * 1024 * 1024
    assert PdfReader(str(f["tiny_ok.pdf"])).pages and not PdfReader(str(f["tiny_ok.pdf"])).is_encrypted
    assert PdfReader(str(f["locked.pdf"])).is_encrypted
    assert len(PdfReader(str(f["big_4mb.pdf"])).pages) == 1
