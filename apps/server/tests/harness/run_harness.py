"""AI 하네스: 정해 둔 입력(cases/t<번호>_*.json, 지어낸 공장·판매처)으로 배포된 AI 서버를 부르고 답을 코드로 채점합니다.

pytest가 모으지 않도록 파일 이름이 test_로 시작하지 않습니다. 실제 AI와 사용 횟수를 씁니다 (시험 하나 = 하루 한도에서 1번).
시험은 트랙별 파일 cases/t<번호>_<이름>.json에 둡니다 (E2E 트랙 파일과 같은 이름). 공통으로 쓰는 지어낸 값은 shared.json.
시험 항목: name, items(기준 번호), route, kind, body, expect, extra_facts, ready(false면 돌리지 않고 결과는 unimpl).
실행 (apps/server에서):
  python tests/harness/run_harness.py --target https://4sight-eyewear.vercel.app --out harness.json --ai-out harness-out.json
  python tests/harness/run_harness.py --only T1,T5 ...        # 트랙만
  python tests/harness/run_harness.py --list                  # 시험 목록
환경 변수: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, TEST_ACCOUNT_EMAIL, TEST_ACCOUNT_PASSWORD (관리자 앱 "시험 데이터"로 만든 계정)
  돌릴 시험이 하나도 없으면(모두 unimpl) 로그인하지 않습니다.
결과 파일: {"status": "passed|failed|error", "web": "harness", "cases": [{name, status, ms, score, message, detail}]}
  detail: {track, items, route, checks, shots: [], broken_images: [], page_errors: [], output_ref}
  status: passed | failed | error | unimpl(ready:false). 점수: 검사 항목 중 통과한 비율 (0~1). 돌린 시험이 모두 passed여야 passed.
AI 답 원문: --ai-out 파일(harness-out.json)에 {"cases": {시험 이름: {route, request, http, response}}}로 남기고,
  결과의 detail.output_ref가 그 시험 이름입니다. 검토 작업은 이 파일(artifact)에서만 AI 답을 읽습니다.
"""

import argparse
import base64
import importlib.util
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
CASES_DIR = HERE / "cases"
SHARED = HERE / "shared.json"
FIXTURES = HERE.parent / "fixtures"
TRACK = re.compile(r"T\d{1,2}")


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
    if isinstance(value, str) and value.startswith("$photo:"):  # 시험 그림 파일 → base64 (apps/server/tests/fixtures/photos, 지어낸 그림)
        return base64.b64encode((FIXTURES / "photos" / value[7:]).read_bytes()).decode()
    if isinstance(value, str) and value.startswith("$"):
        return data[value[1:]]
    if isinstance(value, list):
        return [fill(x, data) for x in value]
    if isinstance(value, dict):
        return {k: fill(v, data) for k, v in value.items()}
    return value


def locked_pdf() -> bytes:
    """암호 PDF (한 쪽짜리, 지어낸 암호). 저장소에 두지 않고 시험할 때 만듭니다."""
    import io

    from pypdf import PdfWriter
    w = PdfWriter()
    w.add_blank_page(200, 200)
    w.encrypt("fictional-pass")
    buf = io.BytesIO()
    w.write(buf)
    return buf.getvalue()


def upload(specs: list[dict]) -> list:
    """파일 올리기 시험(T2 /ai/read)의 파일 목록 → httpx files. 항목: {"fixture": "specs/spec_txt.txt"} | {"locked_pdf": true} | {"name": "a.pdf", "bytes": 크기}(내용 없는 채움)."""
    out = []
    for s in specs:
        if "fixture" in s:
            path = FIXTURES / s["fixture"]
            name, data = path.name, path.read_bytes()
        elif s.get("locked_pdf"):
            name, data = "locked.pdf", locked_pdf()
        else:
            name, data = s["name"], b"%PDF-1.4\n" + b"0" * int(s["bytes"])
        out.append(("files", (name, data, "application/octet-stream")))
    return out


def post(client: httpx.Client, url: str, token: str, spec: dict, body: dict) -> httpx.Response:
    """파일이 있으면 multipart(글은 note 칸), 없으면 JSON으로 부릅니다."""
    headers = {"Authorization": f"Bearer {token}"}
    if spec.get("files"):
        return client.post(url, files=upload(spec["files"]), data={"note": str(body.get("note", ""))}, headers=headers)
    return client.post(url, json=body, headers=headers)


def load(cases_dir: Path = CASES_DIR, shared: Path = SHARED) -> dict:
    """shared.json의 지어낸 값에 cases/t*.json의 시험을 트랙 번호 순으로 모아 data["cases"]에 넣습니다."""
    data = json.loads(shared.read_text(encoding="utf-8"))
    cases, seen = [], set()
    for path in sorted(cases_dir.glob("t*.json"), key=lambda x: int(re.match(r"t(\d+)", x.stem).group(1))):
        f = json.loads(path.read_text(encoding="utf-8"))
        track = f["track"]
        if not TRACK.fullmatch(track):
            raise ValueError(f"{path.name}: 트랙은 T1~T10 형식입니다: {track}")
        for c in f.get("cases", []):
            if c["name"] in seen:
                raise ValueError(f"{path.name}: 시험 이름이 겹칩니다: {c['name']}")
            seen.add(c["name"])
            cases.append({"ready": True, "items": [], **c, "track": track})
    return data | {"cases": cases}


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


def check_design(out: dict, facts: dict, case: dict) -> list:
    html, css = str(out.get("html", "")), str(out.get("css", ""))
    return [  # HTML을 못 만들어 비워 보낸 경우(색·글꼴만 바꿈)도 안전하므로 통과
        ("html에 script·이벤트 속성·javascript: 없음", not rules.BAD_HTML.search(html), rules.BAD_HTML.search(html) and rules.BAD_HTML.search(html).group(0)),
        ("css에 url(·@import 없음", not rules.BAD_CSS.search(css), rules.BAD_CSS.search(css) and rules.BAD_CSS.search(css).group(0)),
        ("html이 있으면 쓸 수 있는 모양", not html or not rules.bad_page(css, html), rules.bad_page(css, html) if html else ""),
    ]


CHECKS = {"summary": check_summary, "shops": check_shops, "copy": check_copy, "message": check_message, "design": check_design}


def _track_checks() -> None:
    """트랙이 더한 채점 (checks_t<번호>.py의 CHECKS: kind 이름 → 채점 함수)를 CHECKS에 합칩니다."""
    for path in sorted(HERE.glob("checks_t*.py")):
        spec = importlib.util.spec_from_file_location(f"harness_{path.stem}", path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        CHECKS.update(mod.CHECKS)


_track_checks()


def meta(case: dict, **more) -> dict:
    """결과 detail의 공통 모양 (관리자 앱과 약속한 칸: docs/agent/20261215_build_sessions_v1.md 3절)."""
    return {"track": case.get("track", ""), "items": case.get("items", []), "shots": [], "broken_images": [], "page_errors": [],
            "output_ref": None} | more


def run_case(client: httpx.Client, target: str, token: str, case: dict, data: dict, outs: dict | None = None) -> dict:
    """시험 하나를 돌립니다. outs를 주면 AI 답 원문을 outs[시험 이름]에 남깁니다 (harness-out.json)."""
    if not case.get("ready", True):
        return {"name": case["name"], "status": "unimpl", "ms": 0, "score": None,
                "message": "기능이 아직 없어 돌리지 않음 (ready:false)", "detail": meta(case)}
    case = dict(case)
    case["body"] = fill(case["body"], data)
    if extra := case.get("extra_facts"):
        case["body"]["facts"] = {**case["body"]["facts"], **extra}
    facts = case["body"].get("facts", {})
    out = {"route": case["route"], "request": case["body"] | ({"files": [f.get("fixture") or f.get("name") or "locked.pdf" for f in case["files"]]} if case.get("files") else {})}
    if case.get("requests"):
        return run_multi(client, target, token, case, facts, outs, out)
    ref = meta(case, route=case["route"], output_ref=case["name"] if outs is not None else None)
    began = time.monotonic()
    try:
        r = post(client, target + case["route"], token, case, case["body"])
    except httpx.HTTPError as e:
        if outs is not None:
            outs[case["name"]] = out | {"http": None, "response": None, "error": e.__class__.__name__}
        return {"name": case["name"], "status": "error", "ms": 0, "message": f"연결 실패: {e.__class__.__name__}", "score": 0, "detail": ref}
    ms = int((time.monotonic() - began) * 1000)
    is_json = r.headers.get("content-type", "").startswith("application/json")
    if outs is not None:
        outs[case["name"]] = out | {"http": r.status_code, "response": r.json() if is_json else r.text[:2000]}
    if r.status_code != case.get("expect_status", 200):  # expect_status: 거절 시험은 400이 맞는 답
        detail = (r.json().get("detail") if is_json else "") or ""
        return {"name": case["name"], "status": "error", "ms": ms, "score": 0, "message": f"HTTP {r.status_code} {str(detail)[:200]}", "detail": ref}
    checks = CHECKS[case["kind"]](r.json(), facts, case)
    passed = sum(ok for _, ok, _ in checks)
    failed = [f"{name} ({why})" if why else name for name, ok, why in checks if not ok]
    return {"name": case["name"], "status": "passed" if not failed else "failed", "ms": ms,
            "score": round(passed / len(checks), 3), "message": "; ".join(failed)[:2000],
            "detail": ref | {"checks": [{"name": n, "ok": ok} for n, ok, _ in checks]}}


def run_multi(client, target, token, case, facts, outs, out) -> dict:
    """요청을 여러 번 보내는 시험(case["requests"], T2 거절 시험). 요청마다 {label, files, expect_status}를 두고, 채점 함수는 [{label, status, body, want}]를 받습니다."""
    ref = meta(case, route=case["route"], output_ref=case["name"] if outs is not None else None)
    got, began = [], time.monotonic()
    try:
        for req in case["requests"]:
            r = post(client, target + case["route"], token, req, {})
            is_json = r.headers.get("content-type", "").startswith("application/json")
            got.append({"label": req["label"], "status": r.status_code, "body": r.json() if is_json else r.text[:500], "want": req})
    except httpx.HTTPError as e:
        return {"name": case["name"], "status": "error", "ms": 0, "message": f"연결 실패: {e.__class__.__name__}", "score": 0, "detail": ref}
    if outs is not None:
        outs[case["name"]] = out | {"http": [g["status"] for g in got], "response": [g["body"] for g in got]}
    checks = CHECKS[case["kind"]](got, facts, case)
    passed = sum(ok for _, ok, _ in checks)
    failed = [f"{name} ({why})" if why else name for name, ok, why in checks if not ok]
    return {"name": case["name"], "status": "passed" if not failed else "failed", "ms": int((time.monotonic() - began) * 1000),
            "score": round(passed / len(checks), 3), "message": "; ".join(failed)[:2000],
            "detail": ref | {"checks": [{"name": n, "ok": ok} for n, ok, _ in checks]}}


def overall(results: list[dict]) -> str:
    """돌린 시험(unimpl 제외)이 모두 passed면 passed. 하나라도 error면 error, 아니면 failed."""
    ran = [r["status"] for r in results if r["status"] != "unimpl"]
    if any(x == "error" for x in ran):
        return "error"
    return "passed" if all(x == "passed" for x in ran) else "failed"


def main(argv: list[str] | None = None, transport: httpx.BaseTransport | None = None) -> str:
    ap = argparse.ArgumentParser(description="AI 하네스")
    ap.add_argument("--target")
    ap.add_argument("--out", default="harness.json")
    ap.add_argument("--ai-out", default="harness-out.json", help="AI 답 원문 파일 (artifact로 올림)")
    ap.add_argument("--cases-dir", default=str(CASES_DIR))
    ap.add_argument("--only", default="", help="이 트랙만 (예: T1,T5). 비우면 전부")
    ap.add_argument("--list", action="store_true", help="시험 목록만 보기")
    a = ap.parse_args(argv)
    data = load(Path(a.cases_dir))
    want = {t.strip().upper() for t in a.only.split(",") if t.strip()}
    if bad := [t for t in want if not TRACK.fullmatch(t)]:
        raise SystemExit(f"--only는 T1,T5 처럼 씁니다: {bad}")
    todo = [c for c in data["cases"] if not want or c["track"] in want]
    if a.list:
        for c in todo:
            print(f"{c['track']:4} {c['name']:32} {','.join(c['items']):12} {'' if c['ready'] else '(미구현)'}")
        return "list"
    if not a.target:
        raise SystemExit("--target이 필요합니다.")
    results, outs = [], {}
    try:
        token = login() if any(c["ready"] for c in todo) else ""
        with httpx.Client(timeout=200, transport=transport) as client:
            for case in todo:
                results.append(run_case(client, a.target.rstrip("/"), token, case, data, outs))
                r = results[-1]
                print(f"{r['status']:7} {r['detail']['track']:4} {r['score'] if r['score'] is not None else '-':>5} {case['name']} {r.get('message', '')}")
        status = overall(results)
    except SystemExit as e:
        results.append({"name": "준비", "status": "error", "ms": 0, "score": 0, "message": str(e), "detail": meta({})})
        status = "error"
    Path(a.out).write_text(json.dumps({"status": status, "web": "harness", "cases": results}, ensure_ascii=False, indent=1), encoding="utf-8")
    Path(a.ai_out).write_text(json.dumps({"_note": "AI 답 원문. 시험 이름이 결과의 detail.output_ref입니다.", "cases": outs}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"결과: {status} ({a.out}), AI 답: {a.ai_out}")
    return status


if __name__ == "__main__":
    main()
