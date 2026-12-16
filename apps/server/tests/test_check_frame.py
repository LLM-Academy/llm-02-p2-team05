"""시험 공통 틀 점검: 시험 이름·items가 apps/admin/sql/check_items_v1.json과 같은지, 시험 자료가 지어낸 것인지, 결과를 관리자 앱 모양으로 보내는지.
브라우저·AI·네트워크를 쓰지 않습니다 (E2E 파일은 코드를 읽기만 함)."""

import ast
import importlib.util
import json
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[3]
ITEMS = {i["id"]: i for i in json.loads((ROOT / "apps/admin/sql/check_items_v1.json").read_text(encoding="utf-8"))["items"]}
ITEM_OF_NAME: dict[str, set[str]] = {}
for _i in ITEMS.values():
    for _n in _i["case_names"]:
        ITEM_OF_NAME.setdefault(_n, set()).add(_i["id"])
OLD_E2E = {"home", "login_screen", "signup_screen", "test_account_login", "send_flow", "example_share", "page_list", "must_fields", "all_screens"}


def e2e_cases() -> list[tuple[str, str, str, list[str], str]]:
    """(웹, 시험 이름, 트랙, items, 파일). @case 데코레이터를 코드에서 읽음."""
    found = []
    for web in ("web", "optical"):
        for path in sorted((ROOT / f"apps/{web}/tests/e2e/cases").glob("t*.py")):
            for fn in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
                if not isinstance(fn, ast.FunctionDef):
                    continue
                for d in fn.decorator_list:
                    if isinstance(d, ast.Call) and getattr(d.func, "id", "") == "case":
                        track = ast.literal_eval(d.args[0])
                        items = next((ast.literal_eval(k.value) for k in d.keywords if k.arg == "items"), [])
                        found.append((web, fn.name, track, items, path.name))
    return found


def harness_cases() -> list[tuple[str, dict]]:
    out = []
    for p in sorted((ROOT / "apps/server/tests/harness/cases").glob("t*.json")):
        part = json.loads(p.read_text(encoding="utf-8"))
        out += [(part["track"], c) for c in part["cases"]]
    return out


@pytest.mark.parametrize("web,name,track,items,file", e2e_cases())
def test_e2e_case_matches_check_items(web, name, track, items, file):
    if not items:  # 화면을 열어 이미지를 모으는 시험 (판정은 images_<웹>)
        return
    for item in items:
        assert item in ITEMS, f"{name}: 없는 기준 {item}"
        assert ITEMS[item]["track"] == track, f"{name}: 트랙 {track} ≠ {item}"
        assert name in ITEMS[item]["case_names"], f"{name}이 {item}의 case_names에 없음"


def test_e2e_file_names_follow_track():
    for _web, name, track, _items, file in e2e_cases():
        assert file.startswith(f"t{track[1:]}_"), f"{name}: {file}은 {track} 파일이 아님"


@pytest.mark.parametrize("track,case", harness_cases())
def test_harness_case_matches_check_items(track, case):
    for item in case["items"]:
        assert ITEMS[item]["track"] == track and case["name"] in ITEMS[item]["case_names"], f"{case['name']} ↔ {item}"


def test_images_cases_are_in_t9_03():
    assert {"images_web", "images_optical"} <= set(ITEMS["T9-03"]["case_names"])


def test_every_item_is_unique_per_name_and_old_names_known():
    names = [n for n, ids in ITEM_OF_NAME.items() if n in OLD_E2E]
    assert set(names) == OLD_E2E  # 옛 시험 이름이 기준 목록에 모두 있음 (바꾸지 않음)


def test_fixtures_are_fictional_and_manifest_consistent():
    fx = ROOT / "apps/server/tests/fixtures"
    manifest = json.loads((fx / "manifest.json").read_text(encoding="utf-8"))
    for f in manifest["files"]:
        assert (fx / f["path"]).exists() == f["exists"], f["path"]
    text = "".join(p.read_text(encoding="utf-8") for p in fx.rglob("*") if p.suffix in (".json", ".txt"))
    assert "@" not in text and "010" not in text and "http" not in text
    abc = json.loads((fx / "shops_abc.json").read_text(encoding="utf-8"))
    assert [s["id"] for s in abc["shops"]] == abc["expect"]["order"]
    assert all("가상" in s["name"] and "want" in s and "stock" in s for s in abc["shops"])


def load_report():
    spec = importlib.util.spec_from_file_location("report_tests", ROOT / ".github/scripts/report_tests.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_report_sends_detail_and_unimpl_as_is(tmp_path, monkeypatch):
    r = load_report()
    monkeypatch.setenv("RUN_ID", "x")
    res = {"status": "passed", "web": "web", "cases": [
        {"name": "send_flow", "status": "passed", "ms": 812, "detail": {"track": "T5", "items": ["T5-01"], "shots": ["send_flow/01_a.png"],
                                                                         "broken_images": [], "page_errors": ["e"], "output_ref": None}},
        {"name": "ask_reaches_brand", "status": "unimpl", "ms": 0, "message": "미구현", "detail": {"track": "T6", "items": ["T6-03"]}},
        {"name": "summary_basic", "status": "passed", "ms": 5, "score": 1.0, "detail": {"track": "T2", "items": ["T2-02"], "output_ref": "summary_basic", "checks": []}},
        {"name": "old_shape", "status": "passed"},
        {"name": "weird", "status": "???"}]}
    p = tmp_path / "r.json"
    p.write_text(json.dumps(res), encoding="utf-8")
    body = r.body(str(p))
    by = {c["name"]: c for c in body["cases"]}
    assert by["ask_reaches_brand"]["status"] == "unimpl" and by["ask_reaches_brand"]["detail"]["items"] == ["T6-03"]
    assert by["send_flow"]["detail"] == {"track": "T5", "items": ["T5-01"], "shots": ["send_flow/01_a.png"], "broken_images": [], "page_errors": ["e"], "output_ref": None}
    assert by["summary_basic"]["detail"]["output_ref"] == "summary_basic" and by["summary_basic"]["score"] == 1.0 and "checks" in by["summary_basic"]["detail"]
    for c in body["cases"]:  # 모든 칸이 3절 모양
        assert set(c["detail"]) >= {"track", "items", "shots", "broken_images", "page_errors", "output_ref"}
        assert set(c) == {"name", "status", "ms", "message", "score", "detail"}
    assert by["weird"]["status"] == "error"
    assert body["run_id"] == "x" and body["status"] == "passed"


def test_report_without_result_file_is_error(tmp_path):
    body = load_report().body(str(tmp_path / "none.json"))
    assert body["status"] == "error" and body["cases"][0]["detail"]["items"] == []
