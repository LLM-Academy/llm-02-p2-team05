"""AI 하네스: 정해 둔 입력(cases/, 지어낸 공장·판매처)으로 배포된 AI 서버를 부르고 답을 코드로 채점합니다.

pytest가 모으지 않도록 파일 이름이 test_로 시작하지 않습니다. 실제 AI와 사용 횟수를 씁니다 (시험 5개 = 하루 한도에서 5번).
실행 (apps/server에서):
  python tests/harness/run_harness.py --target https://4sight-eyewear.vercel.app --out harness.json --outputs harness-out.json
  python tests/harness/run_harness.py --target ... --only T1,T5      # 트랙만. --list 는 목록
시험 입력: cases/_common.json(공통 지어낸 값) + cases/t<번호>_*.json(트랙별). 시험마다 {name, items, ready, route, kind, body}.
ready:false 는 AI를 부르지 않고 "unimpl"(미구현)로 기록합니다 (실패로 세지 않음).
환경 변수: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, TEST_ACCOUNT_EMAIL, TEST_ACCOUNT_PASSWORD (관리자 앱 "시험 데이터"로 만든 계정)
결과 파일: {"status": "passed|failed|error", "cases": [{name, status, ms, score, message, detail}]}
  detail: {track, items, shots, broken_images, page_errors, output_ref, checks, route} (docs/agent/20261215_build_sessions_v1.md 3절)
AI 답 원문은 --outputs 파일(harness-out.json, Actions artifact)에만 남기고, output_ref가 그 안의 키(시험 이름)입니다.
점수: 시험마다 검사 항목 중 통과한 비율 (0~1). 모두 통과해야 passed.
"""

import argparse
import json
import os
import re
import sys
import time
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))  # apps/server
from src.agent import rules  # noqa: E402  서버와 같은 규칙으로 채점

HERE = Path(__file__).resolve().parent


def login() -> str:
    url, key = os.environ.get("SUPABASE_URL", "").rstrip("/"), os.environ.get("SUPABASE_PUBLISHABLE_KEY", "")
    email, pw = os.environ.get("TEST_ACCOUNT_EMAIL", ""), os.environ.get("TEST_ACCOUNT_PASSWORD", "")
    if not (url and key and email and pw):
        raise SystemExit("SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, TEST_ACCOUNT_EMAIL, TEST_ACCOUNT_PASSWORD가 필요합니다.")
    r = httpx.post(f"{url}/auth/v1/token", params={"grant_type": "password"}, headers={"apikey": key},
                   json={"email": email, "password": pw}, timeout=20)
    if r.status_code != 200:
        raise SystemExit(f"시험 계정으로 로그인하지 못했습니다 ({r.status_code}).")
    return r.json()["access_token"]


def fill(value, data: dict):
    """"$facts"처럼 $로 시작하는 값을 cases 파일 위쪽 값으로 바꿉니다."""
    if isinstance(value, str) and value.startswith("$"):
        return data[value[1:]]
    if isinstance(value, dict):
        return {k: fill(v, data) for k, v in value.items()}
    return value


# 채점: (검사 이름, 통과했는지, 이유)
def check_summary(out: dict, facts: dict, case: dict) -> list:
    s = out.get("strengths", [])
    return [
        ("강점 1개 이상", 1 <= len(s), f"{len(s)}개"),  # 근거가 있는 강점은 개수로 자르지 않음
        ("강점 근거가 모두 사실 칸", all(e in facts for x in s for e in x.get("evidence", [])), ""),
        ("강점 이름에 없는 숫자·과장 없음", not any(rules.bad_line(x.get("name", ""), facts) for x in s), ""),
        ("맞는 고객 줄이 규칙에 맞음", not rules.bad_line(out.get("customer", ""), facts), out.get("customer", "")[:60]),
    ]


def check_shops(out: dict, facts: dict, case: dict) -> list:
    picks = out.get("picks", [])
    ids = {s["id"] for s in case["body"]["shops"]}
    known = {**facts, "wants": str(case["body"].get("wants")), "shops": str(case["body"]["shops"])}
    got = [p.get("id") for p in picks]
    checks = [
        ("1곳 이상 추천", 1 <= len(picks), f"{len(picks)}곳"),  # 맞는 곳은 개수로 자르지 않음
        ("목록 안의 판매처만", all(i in ids for i in got), ",".join(map(str, got))),
        ("이유에 없는 숫자·과장 없음", not any(rules.bad_line(p.get("reason", ""), known) for p in picks), ""),
    ]
    if case.get("expect"):
        checks.append((f"{case['expect']}가 첫째", bool(got) and got[0] == case["expect"], ",".join(map(str, got))))
    return checks


def check_copy(out: dict, facts: dict, case: dict) -> list:
    c = out.get("copy", {})
    lines = [x for x in (c.get("lead"), c.get("sub"), *c.get("points", []), *c.get("brand", [])) if x]
    text = " ".join(f"{x.get('en', '')} {x.get('ko', '')}" for x in lines)
    return [
        ("검수 AI가 확인함", out.get("checked") is True, ""),
        ("대표 문장이 있음", bool(c.get("lead")), ""),
        ("모든 문장에 근거", all(x.get("evidence") for x in lines), ""),
        ("없는 숫자·과장 없음", not rules.bad_line(text, facts), rules.bad_line(text, facts)),
        ("뺀 문장 3개 이하", len(out.get("dropped", [])) <= 3, f"{len(out.get('dropped', []))}개"),
    ]


def check_message(out: dict, facts: dict, case: dict) -> list:
    known = {**facts, "shop": str(case["body"].get("shop"))}
    body = out.get("body", "")
    return [
        ("제목이 있음", bool(out.get("subject")), ""),
        ("본문이 있음", bool(body.strip()), ""),
        ("없는 숫자·과장 없음", not rules.bad_line(f"{out.get('subject', '')} {body}", known), rules.bad_line(body, known)),
        ("연락처를 지어내지 않음", rules.mask(body) == body, ""),
    ]


CHECKS = {"summary": check_summary, "shops": check_shops, "copy": check_copy, "message": check_message}


def meta(case: dict, ref: str | None = None) -> dict:
    """관리자 앱이 받는 detail의 공통 칸. 하네스는 화면이 없어 shots·broken_images·page_errors는 빈 목록."""
    return {"track": case.get("track"), "items": case.get("items", []), "shots": [], "broken_images": [], "page_errors": [], "output_ref": ref}


def run_case(client: httpx.Client, target: str, token: str, case: dict, data: dict, outputs: dict | None = None) -> dict:
    """시험 하나를 돌립니다. outputs를 주면 AI 답(또는 오류)을 outputs[시험 이름]에 남깁니다."""
    if not case.get("ready", True):
        return {"name": case["name"], "status": "unimpl", "ms": 0, "score": None,
                "message": "기능이 아직 없어 돌리지 않음 (ready=false)", "detail": meta(case)}
    case = dict(case)
    case["body"] = fill(case["body"], data)
    if extra := case.get("extra_facts"):
        case["body"]["facts"] = {**case["body"]["facts"], **extra}
    facts = case["body"]["facts"]
    ref = case["name"] if outputs is not None else None
    began = time.monotonic()
    try:
        r = client.post(target + case["route"], json=case["body"], headers={"Authorization": f"Bearer {token}"})
    except httpx.HTTPError as e:
        if outputs is not None:
            outputs[case["name"]] = {"route": case["route"], "error": e.__class__.__name__}
        return {"name": case["name"], "status": "error", "message": f"연결 실패: {e.__class__.__name__}", "score": 0, "detail": meta(case, ref)}
    ms = int((time.monotonic() - began) * 1000)
    if r.status_code != 200:
        detail = (r.json().get("detail") if r.headers.get("content-type", "").startswith("application/json") else "") or ""
        if outputs is not None:
            outputs[case["name"]] = {"route": case["route"], "status_code": r.status_code, "error": str(detail)[:200]}
        return {"name": case["name"], "status": "error", "ms": ms, "score": 0, "message": f"HTTP {r.status_code} {str(detail)[:200]}",
                "detail": meta(case, ref)}
    answer = r.json()
    if outputs is not None:
        outputs[case["name"]] = {"route": case["route"], "status_code": 200, "answer": answer}
    checks = CHECKS[case["kind"]](answer, facts, case)
    passed = sum(ok for _, ok, _ in checks)
    failed = [f"{name} ({why})" if why else name for name, ok, why in checks if not ok]
    return {"name": case["name"], "status": "passed" if not failed else "failed", "ms": ms,
            "score": round(passed / len(checks), 3), "message": "; ".join(failed)[:2000],
            "detail": meta(case, ref) | {"checks": [{"name": n, "ok": ok} for n, ok, _ in checks], "route": case["route"]}}


def load_cases(cases_dir: Path, only: set[str] | None = None) -> tuple[dict, list[dict]]:
    """cases/_common.json과 트랙 파일(t<번호>_*.json)을 읽어 (공통 값, 시험 목록)을 돌려줍니다. 시험마다 track을 붙입니다."""
    data = json.loads((cases_dir / "_common.json").read_text(encoding="utf-8"))
    files = sorted(cases_dir.glob("t*.json"), key=lambda p: int(re.match(r"t(\d+)", p.stem).group(1)))
    cases = []
    for p in files:
        part = json.loads(p.read_text(encoding="utf-8"))
        if only and part["track"] not in only:
            continue
        cases += [{**c, "track": part["track"]} for c in part["cases"]]
    names = [c["name"] for c in cases]
    if len(names) != len(set(names)):
        raise SystemExit("시험 이름이 겹칩니다.")
    return data, cases


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--target", default="")
    ap.add_argument("--out", default="harness.json")
    ap.add_argument("--outputs", default="harness-out.json", help="AI 답 원문 파일 (Actions artifact로 올림)")
    ap.add_argument("--cases", default=str(HERE / "cases"), help="시험 입력 폴더")
    ap.add_argument("--only", default="", help="이 트랙만 (예: T1,T5)")
    ap.add_argument("--list", action="store_true")
    a = ap.parse_args()
    only = {t.strip().upper() for t in a.only.split(",") if t.strip()}
    data, cases = load_cases(Path(a.cases), only)
    if a.list:
        for c in cases:
            print(f"{c['track']:4} {c['name']:34} {','.join(c.get('items', [])):10} {'' if c.get('ready', True) else '(미구현)'}")
        return
    if not a.target:
        raise SystemExit("--target이 필요합니다.")
    results, outputs = [], {}
    try:
        todo_ai = any(c.get("ready", True) for c in cases)
        token = login() if todo_ai else ""
        with httpx.Client(timeout=200) as client:
            for case in cases:
                results.append(run_case(client, a.target.rstrip("/"), token, case, data, outputs))
                print(f"{results[-1]['status']:7} {results[-1].get('score') or 0:.2f} {case['track']:4} {case['name']} {results[-1].get('message', '')}")
        status = "failed" if any(r["status"] in ("failed", "error") for r in results) else "passed"
    except SystemExit as e:
        results.append({"name": "준비", "status": "error", "message": str(e), "detail": meta({})})
        status = "error"
    Path(a.out).write_text(json.dumps({"status": status, "cases": results}, ensure_ascii=False, indent=1), encoding="utf-8")
    Path(a.outputs).write_text(json.dumps(outputs, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"결과: {status} ({a.out}), AI 답: {a.outputs}")


if __name__ == "__main__":
    main()
