"""T2 파일 → 글 뽑기 → 추천 하네스 채점 (cases/t2_read.json의 kind). run_harness.py가 이 파일을 읽어 CHECKS에 더합니다.

채점 함수는 (AI 답, facts, 시험 항목) → [(검사 이름, 통과했는지, 이유)]. 코드로만 채점하고 AI를 부르지 않습니다.
정답표: apps/server/tests/fixtures/specs/answers.json (사양서), photos/photos.json (사진). 지어낸 값만 씁니다.
kind: read_values(T2-01), read_none(T2-02), limits(T2-03, 요청 여러 번), look_choice·look_none(T2-05), look(T9-02 분류표 값, T9 시험이 씀).
"""

import json
import re
from pathlib import Path

from src.agent import rules

FIX = Path(__file__).resolve().parents[1] / "fixtures"
ROOT = Path(__file__).resolve().parents[4]
ANSWERS = json.loads((FIX / "specs" / "answers.json").read_text(encoding="utf-8"))
TI = re.compile(r"티타늄|titanium|^ti(all)?$", re.I)
AC = re.compile(r"아세테이트|acetate|^ac$", re.I)


def _code(name: str) -> str:
    """모델 이름에서 알아볼 부분: '무영 M-07' → 'm07'."""
    return re.sub(r"[^a-z0-9]", "", str(name).split()[-1].lower())


def _same(key: str, want, got) -> bool:
    try:
        if key == "weight_g":
            return float(got) == float(want)
        if key == "moq":
            return int(float(got)) == int(want)
        if key == "since":
            return str(got).strip() == str(want)
        if key == "colors":
            have = got if isinstance(got, list) else re.split(r"[,\s]+", str(got))
            return set(have) == set(want)
        if key == "material":
            return bool((TI if want == "titanium" else AC).search(str(got).strip()))
    except (TypeError, ValueError):
        return False
    return str(got).strip() == str(want)  # size


def check_read_values(out: dict, facts: dict, case: dict) -> list:
    """T2-01: 사양서에서 칸 값이 정답표와 같음. 글 파일은 원문 인용이 맞는(sure) 값만 인정합니다. 스캔 PDF는 글자 층이 없어 인용을 보지 않습니다."""
    want = ANSWERS["files"][case["answers"]]["models"]
    scan = bool(case.get("scan"))
    products = [{f["key"]: f for f in p} for p in out.get("products", [])]
    brand = {f["key"]: f for f in out.get("brand", [])}
    checks = []
    for m in want:
        prod = next((p for p in products if _code(m["name"]) in re.sub(r"[^a-z0-9]", "", str(p.get("name", {}).get("value", "")).lower())), None)
        for key, expected in m["values"].items():
            field = brand.get("year") if key == "since" else (prod or {}).get(key.removesuffix("_g"))
            ok = bool(field) and _same(key, expected, field["value"]) and (scan or field.get("sure") is True)
            why = "없음" if not field else f"{field['value']}" + ("" if scan or field.get("sure") else " (원문 인용 안 맞음)")
            checks.append((f"{m['name']} {key}", ok, "" if ok else why))
    return checks or [("정답표를 찾음", False, case["answers"])]


def check_read_none(out: dict, facts: dict, case: dict) -> list:
    """T2-02: 원문에 없는 칸(answers.json의 not_in_files)은 채워지지 않고, 글만 올린 시험에서는 원문 인용이 안 맞는 값이 남지 않음."""
    got = [f for p in out.get("products", []) for f in p] + list(out.get("brand", []))
    absent = [f for f in got if f["key"] in case["absent_keys"]]
    unsure = [f for f in got if not f.get("sure")]
    return [
        ("원문에 없는 칸이 비어 있음", not absent, ",".join(f"{f['key']}={f['value']}" for f in absent)),
        ("원문 인용이 안 맞는 값이 없음", not unsure, ",".join(f["key"] for f in unsure)),
        ("읽은 칸이 1개 이상 (빈 답으로 통과하지 않음)", bool(got), f"{len(got)}칸"),
    ]


def check_limits(results: list, facts: dict, case: dict) -> list:
    """T2-03: 요청마다 정한 답(상태 번호, 안내 글, 또는 파일 오류)이 와야 함. 안내 글이 비면 실패."""
    checks = []
    for r in results:
        want, body = r["want"], r["body"]
        detail = body.get("detail", "") if isinstance(body, dict) else str(body)
        if want.get("expect_file_error"):
            err = next((f.get("error") for f in body.get("files", []) if f.get("error")), "") if isinstance(body, dict) else ""
            ok, why = bool(err) and not body.get("products"), err or f"HTTP {r['status']}"
        else:
            ok = r["status"] == want["expect_status"] and want["expect_text"] in str(detail)
            why = f"HTTP {r['status']} {str(detail)[:60]}"
        checks.append((r["label"], ok, "" if ok else why))
    return checks


CHOICE_KEYS = {"type": rules.CHOICES["type"], "shape": rules.CHOICES["shape"], "rim": rules.CHOICES["rim"]}
LOOK_MATERIAL = ("ac", "mix", "금속")  # 사진으로는 티타늄인지 알 수 없어 금속까지 (done_criteria_v3 9절 22)


def check_look_choice(out: dict, facts: dict, case: dict) -> list:
    """T2-05: 안경 사진을 안경으로 읽고, 읽은 값이 모두 정해진 선택지 안."""
    fields = out.get("fields", [])
    bad = []
    for f in fields:
        k, v = f["key"], f["value"]
        ok = (v in CHOICE_KEYS[k]) if k in CHOICE_KEYS else all(x in rules.MULTI["colors"] for x in v) if k == "colors" else v in LOOK_MATERIAL if k == "material" else False
        if not ok:
            bad.append(f"{k}={v}")
    return [
        ("안경으로 읽음", out.get("glasses") is True, ""),
        ("읽은 칸이 1개 이상", bool(fields), f"{len(fields)}칸"),
        ("값이 모두 정해진 선택지 안", not bad, ",".join(bad)),
    ]


def check_look_none(out: dict, facts: dict, case: dict) -> list:
    """T2-05: 안경이 아닌 사진은 '안경 아님'으로 답하고 칸을 채우지 않음."""
    return [("안경 아님으로 읽음", out.get("glasses") is False, f"glasses={out.get('glasses')}"),
            ("칸을 채우지 않음", not out.get("fields"), f"{len(out.get('fields', []))}칸")]


def _vocab() -> dict:
    """vocab.js의 <vocab-json> 덩어리 (원본은 JS 한 곳)."""
    text = (ROOT / "apps" / "web" / "js" / "vocab.js").read_text(encoding="utf-8")
    return json.loads(re.search(r"// <vocab-json>\s*const VOCAB = (\{.*?\});\s*// </vocab-json>", text, re.S).group(1))


VOCAB_KIND = {"type": "use", "shape": "frame", "rim": "rim", "colors": "color", "material": "material"}


def _in_vocab(vocab: dict, key: str, value) -> bool:
    kind = VOCAB_KIND.get(key)
    if not kind:
        return False
    vals = value if isinstance(value, list) else str(value).split(",") if key == "colors" else [value]
    # 분류표 값이거나, 브랜드 웹 코드(round, black, ac 같은 영문 소문자·숫자)여야 함. "금속테 (티타늄인지 확인 필요)" 같은 옛 글은 실패
    return all(str(v).strip() in vocab[kind] or (re.fullmatch(r"[a-z0-9]+", str(v).strip()) and str(v).strip() in vocab["alias"][kind]) for v in vals)


def check_look(out: dict, facts: dict, case: dict) -> list:
    """T9-02: 사진 읽기 결과가 분류표 값 (T9 시험 look_values_in_vocab이 씀. 채점은 사진 읽기를 맡은 T2가 둠)."""
    if not out.get("glasses"):
        return [("안경으로 읽음", False, "glasses=false")]
    vocab, fields = _vocab(), out.get("fields", [])
    return [("읽은 칸이 1개 이상", bool(fields), f"{len(fields)}칸")] + [(f"{f['key']} 값이 분류표 값", _in_vocab(vocab, f["key"], f["value"]), str(f["value"])[:40]) for f in fields]


CHECKS = {"read_values": check_read_values, "read_none": check_read_none, "limits": check_limits,
          "look_choice": check_look_choice, "look_none": check_look_none, "look": check_look}
