"""AI 하네스: 정해 둔 입력(cases_v1.json, 지어낸 공장·판매처)으로 배포된 AI 서버를 부르고 답을 코드로 채점합니다.

pytest가 모으지 않도록 파일 이름이 test_로 시작하지 않습니다. 실제 AI와 사용 횟수를 씁니다 (시험 5개 = 하루 한도에서 5번).
실행 (apps/server에서):
  python tests/harness/run_harness.py --target https://4sight-eyewear.vercel.app --out harness.json
환경 변수: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, TEST_ACCOUNT_EMAIL, TEST_ACCOUNT_PASSWORD (관리자 앱 "시험 데이터"로 만든 계정)
결과 파일: {"status": "passed|failed|error", "cases": [{name, status, ms, score, message, detail}]}
점수: 시험마다 검사 항목 중 통과한 비율 (0~1). 모두 통과해야 passed.
"""

import argparse
import json
import os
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
        ("강점 1~8개", 1 <= len(s) <= 8, f"{len(s)}개"),  # 근거가 있는 강점은 모두 (tasks.MAX_STRENGTHS)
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
        ("1~10곳 추천", 1 <= len(picks) <= 10, f"{len(picks)}곳"),  # 맞는 곳은 모두 (tasks.MAX_SHOPS)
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


def run_case(client: httpx.Client, target: str, token: str, case: dict, data: dict) -> dict:
    case = dict(case)
    case["body"] = fill(case["body"], data)
    if extra := case.get("extra_facts"):
        case["body"]["facts"] = {**case["body"]["facts"], **extra}
    facts = case["body"]["facts"]
    began = time.monotonic()
    try:
        r = client.post(target + case["route"], json=case["body"], headers={"Authorization": f"Bearer {token}"})
    except httpx.HTTPError as e:
        return {"name": case["name"], "status": "error", "message": f"연결 실패: {e.__class__.__name__}", "score": 0}
    ms = int((time.monotonic() - began) * 1000)
    if r.status_code != 200:
        detail = (r.json().get("detail") if r.headers.get("content-type", "").startswith("application/json") else "") or ""
        return {"name": case["name"], "status": "error", "ms": ms, "score": 0, "message": f"HTTP {r.status_code} {str(detail)[:200]}"}
    checks = CHECKS[case["kind"]](r.json(), facts, case)
    passed = sum(ok for _, ok, _ in checks)
    failed = [f"{name} ({why})" if why else name for name, ok, why in checks if not ok]
    return {"name": case["name"], "status": "passed" if not failed else "failed", "ms": ms,
            "score": round(passed / len(checks), 3), "message": "; ".join(failed)[:2000],
            "detail": {"checks": [{"name": n, "ok": ok} for n, ok, _ in checks], "route": case["route"]}}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--target", required=True)
    ap.add_argument("--out", default="harness.json")
    ap.add_argument("--cases", default=str(HERE / "cases_v1.json"))
    a = ap.parse_args()
    data = json.loads(Path(a.cases).read_text(encoding="utf-8"))
    results = []
    try:
        token = login()
        with httpx.Client(timeout=200) as client:
            for case in data["cases"]:
                results.append(run_case(client, a.target.rstrip("/"), token, case, data))
                print(f"{results[-1]['status']:7} {results[-1].get('score', 0):.2f} {case['name']} {results[-1].get('message', '')}")
        status = "passed" if all(r["status"] == "passed" for r in results) else "failed"
    except SystemExit as e:
        results.append({"name": "준비", "status": "error", "message": str(e)})
        status = "error"
    Path(a.out).write_text(json.dumps({"status": status, "cases": results}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"결과: {status} ({a.out})")


if __name__ == "__main__":
    main()
