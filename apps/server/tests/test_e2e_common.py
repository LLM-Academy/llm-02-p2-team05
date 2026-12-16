"""E2E 공통 실행기(.github/scripts/e2e_common.py)의 결과 모양. 브라우저 없이 확인합니다."""

import importlib.util
import sys
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[3] / ".github" / "scripts" / "e2e_common.py"


def fresh():
    spec = importlib.util.spec_from_file_location("e2e_common_under_test", SCRIPT)
    m = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = m  # dataclass가 모듈을 찾음
    spec.loader.exec_module(m)
    return m


DETAIL = {"track", "items", "shots", "broken_images", "page_errors", "output_ref"}


def test_unimpl_case_is_not_run_and_has_full_shape():
    e = fresh()

    @e.case("T6", items=["T6-03"], ready=False)
    def ask_reaches_brand(page, base):
        raise AssertionError("돌면 안 됨")

    r = e.run_one(None, e.REGISTRY[0], "http://x", Path("."))
    assert r["status"] == "unimpl" and r["score"] is None and r["ms"] == 0
    assert set(r["detail"]) == DETAIL and r["detail"]["items"] == ["T6-03"] and r["detail"]["output_ref"] is None


def test_case_rejects_bad_track_and_duplicate_name():
    e = fresh()
    with pytest.raises(ValueError):
        e.case("X1")
    e.case("T1")(lambda p, b: None)
    f = lambda p, b: None  # noqa: E731
    f.__name__ = "<lambda>"
    with pytest.raises(ValueError):
        e.case("T2")(f)


def test_images_case_collects_broken_images_into_t9_03():
    e = fresh()
    ok = {"name": "a", "status": "passed", "detail": e.detail_of("T1", [])}
    bad = {"name": "b", "status": "failed", "detail": e.detail_of("T2", [], broken_images=["404 https://x/a.png"])}
    skipped = {"name": "c", "status": "skipped", "detail": e.detail_of("T3", [], broken_images=["404 https://x/never.png"])}
    r = e.images_case("optical", [ok, bad, skipped])
    assert r["name"] == "images_optical" and r["status"] == "failed" and "a.png" in r["message"] and "never" not in r["message"]
    assert r["detail"]["items"] == ["T9-03"] and r["detail"]["track"] == "T9" and set(r["detail"]) == DETAIL and r["score"] is None
    assert e.images_case("web", [ok])["status"] == "passed"
    assert e.images_case("web", [skipped]) is None


def test_fixture_helper_points_at_server_fixtures():
    e = fresh()
    assert e.fixture("specs/spec_txt.txt").exists() and e.fixture("shops_abc.json").exists()
    with pytest.raises(FileNotFoundError):
        e.fixture("없는파일.txt")
