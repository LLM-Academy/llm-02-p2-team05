"""시험 이름·트랙·items가 기준 목록(apps/admin/sql/check_items_v1.json)과 맞는지 확인합니다.

두 웹 E2E의 트랙 파일은 playwright 없이 읽으려고 소스를 ast로 읽습니다 (@case(트랙, items=[...], ready=...)).
규칙: ① 시험 이름은 세 곳(브랜드 E2E, 안경원 E2E, 하네스)에서 겹치지 않음 ② items가 있으면 그 기준의
case_names에 이 시험 이름이 있고 트랙이 같음 ③ 기준의 case_names에 이 이름이 있으면 items에 그 기준이 모두 있음
④ items가 비어 있는 시험은 기준 목록에 없는 보조 화면뿐 (이름이 case_names에 없어야 함).
"""

import ast
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
ITEMS = {i["id"]: i for i in json.loads((ROOT / "apps/admin/sql/check_items_v1.json").read_text(encoding="utf-8"))["items"]}
BY_NAME: dict[str, set[str]] = {}
for i in ITEMS.values():
    for n in i["case_names"]:
        BY_NAME.setdefault(n, set()).add(i["id"])
# 공통 실행기가 만드는 시험 (e2e_common.images_case)
AUTO = {"images_web", "images_optical"}


def e2e_cases(web: str) -> list[dict]:
    found = []
    for path in sorted((ROOT / "apps" / web / "tests/e2e/cases").glob("t*.py")):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if not isinstance(node, ast.FunctionDef):
                continue
            for d in node.decorator_list:
                if isinstance(d, ast.Call) and getattr(d.func, "id", "") == "case":
                    kw = {k.arg: ast.literal_eval(k.value) for k in d.keywords}
                    found.append({"name": node.name, "track": ast.literal_eval(d.args[0]), "items": kw.get("items", []),
                                  "ready": kw.get("ready", True), "file": f"{web}/{path.name}"})
    return found


def harness_cases() -> list[dict]:
    spec = importlib.util.spec_from_file_location("run_harness", ROOT / "apps/server/tests/harness/run_harness.py")
    h = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(h)
    return [{"name": c["name"], "track": c["track"], "items": c["items"], "ready": c["ready"], "file": "harness"} for c in h.load()["cases"]]


ALL = e2e_cases("web") + e2e_cases("optical") + harness_cases()


def test_there_are_cases_in_every_suite():
    assert {c["file"].split("/")[0] for c in ALL} == {"web", "optical", "harness"}


def test_names_are_unique_across_suites():
    names = [c["name"] for c in ALL]
    assert len(names) == len(set(names)), sorted({n for n in names if names.count(n) > 1})
    assert not set(names) & AUTO


def test_items_and_track_match_check_items():
    bad = []
    for c in ALL:
        for item in c["items"]:
            if item not in ITEMS:
                bad.append(f"{c['file']} {c['name']}: 기준 {item}이 목록에 없음")
            elif c["name"] not in ITEMS[item]["case_names"]:
                bad.append(f"{c['file']} {c['name']}: {item}의 case_names에 이 이름이 없음")
            elif ITEMS[item]["track"] != c["track"]:
                bad.append(f"{c['file']} {c['name']}: 트랙 {c['track']} ≠ {item}의 {ITEMS[item]['track']}")
        want = BY_NAME.get(c["name"], set())
        if want and set(c["items"]) != want:
            bad.append(f"{c['file']} {c['name']}: items {sorted(c['items'])} ≠ 기준 목록의 {sorted(want)}")
        if not c["items"] and want:
            bad.append(f"{c['file']} {c['name']}: items가 비어 있는데 기준 목록에는 {sorted(want)}가 있음")
    assert not bad, "\n".join(bad)


def test_auto_cases_are_in_check_items():
    assert {n for n in AUTO} <= set(BY_NAME) and all(BY_NAME[n] == {"T9-03"} for n in AUTO)
