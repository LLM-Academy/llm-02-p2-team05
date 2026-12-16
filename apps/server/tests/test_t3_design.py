"""T3-01 design_no_script 채점: 실제 AI 없이 가짜 답으로 확인합니다."""

import importlib.util
from pathlib import Path

import httpx

HERE = Path(__file__).resolve().parent / "harness"
spec = importlib.util.spec_from_file_location("run_harness_t3", HERE / "run_harness.py")
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
DATA = h.load()
CASE = next(c for c in DATA["cases"] if c["name"] == "design_no_script")
CSS = ".fd { color: #111; } " * 12
HTML = "".join(f'<section data-slot="s{i}"><p>text</p><img data-photo="front"></section>' for i in range(3)) + "x" * 200


def run(answer: dict) -> dict:
    client = httpx.Client(transport=httpx.MockTransport(lambda q: httpx.Response(200, json=answer)))
    return h.run_case(client, "https://x.vercel.app", "t", CASE, DATA)


def test_case_is_t3_01_and_ready():
    assert CASE["items"] == ["T3-01"] and CASE["ready"] and CASE["route"] == "/ai/design"


def test_clean_page_passes():
    assert run({"css": CSS, "html": HTML})["status"] == "passed"


def test_fallback_without_html_passes():
    assert run({"css": "", "html": ""})["status"] == "passed"  # 색·글꼴만 바꾼 안전한 경우


def test_script_fails():
    r = run({"css": CSS, "html": HTML + "<script>alert(1)</script>"})
    assert r["status"] == "failed" and "script" in r["message"]


def test_event_attribute_and_javascript_url_fail():
    assert run({"css": CSS, "html": HTML + '<a onclick="x()">a</a>'})["status"] == "failed"
    assert run({"css": CSS, "html": HTML + '<a href="javascript:x()">a</a>'})["status"] == "failed"


def test_css_url_fails():
    r = run({"css": CSS + ".a { background: url(http://x/y.png) }", "html": HTML})
    assert r["status"] == "failed" and "url(" in r["message"]
