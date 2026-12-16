"""가짜 관리자 앱 API (시험용). n8n 워크플로(eyeon_check_rounds_v1.json)가 실제 관리자 앱 없이 도는지 확인할 때만 씁니다.

실제 관리자 앱(apps/admin/src/api/checks.py, tests.py)의 경로·응답 모양만 흉내 냅니다. 지어낸 데이터만 돌려주고 Supabase·GitHub를 부르지 않습니다.
실행: python fake_admin_api.py [포트]   (열쇠는 환경 변수 FAKE_ROBOT_TOKEN, 없으면 시험용 값)
시험 조작(환경 변수): FAKE_FAIL_ROUNDS=2,3,4  → 그 라운드의 /round 가 409를 돌려줌 (막힘 시험)
                      FAKE_REVIEW_STUCK=1    → 검토 실행이 끝나지 않음 (POST /api/tests/expire 로만 error가 됨)
확인: GET /fake/state 에 점검·실행·검토 요청·요청 로그가 쌓입니다.
"""
import json
import os
import sys
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TOKEN = os.environ.get("FAKE_ROBOT_TOKEN", "fake-test-token")
STUCK = os.environ.get("FAKE_REVIEW_STUCK") == "1"
FAIL_ROUNDS = {int(x) for x in os.environ.get("FAKE_FAIL_ROUNDS", "").split(",") if x.strip()}
S = {"campaigns": {}, "runs": {}, "reviews": [], "log": [], "cells": {}, "expire": []}
KINDS = ("e2e", "e2e_optical", "harness")


def _advance(run):
    """읽을 때마다 queued → running → passed 로 한 칸씩."""
    if run["status"] in ("passed", "failed", "error") or (STUCK and run["kind"] == "review"):
        return
    run["reads"] = run.get("reads", 0) + 1
    run["status"] = "running" if run["reads"] == 1 else ("passed" if run["kind"] != "review" or run["reads"] >= 2 else "running")


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body):
        data = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(n) or b"{}") if n else {}

    def _route(self, method):
        path = self.path.split("?")[0]
        if path == "/fake/state":
            return self._send(200, S)
        S["log"].append(f"{method} {path}")
        if self.headers.get("X-Robot-Token") != TOKEN:
            return self._send(401, {"detail": "열쇠가 없거나 다릅니다."})
        p = [x for x in path.split("/") if x]  # api, checks, ...
        body = self._body() if method == "POST" else {}
        if p[:2] == ["api", "checks"]:
            if method == "POST" and len(p) == 2:
                cid = str(uuid.uuid4())
                S["campaigns"][cid] = {"id": cid, "name": body.get("name"), "status": "running", "rounds_planned": body.get("rounds", 10),
                                       "targets": {k: body[k] for k in ("web", "optical", "ai") if body.get(k)}, "rounds": {}}
                return self._send(200, {k: v for k, v in S["campaigns"][cid].items() if k != "rounds"})
            c = S["campaigns"].get(p[2]) if len(p) > 2 else None
            if not c:
                return self._send(404, {"detail": "없는 점검입니다."})
            if method == "GET" and len(p) == 3:
                return self._send(200, {"campaign": {k: v for k, v in c.items() if k != "rounds"}, "runs": []})
            if method == "POST" and p[3] == "round":
                if c["status"] != "running":
                    return self._send(409, {"detail": "끝났거나 중지된 점검입니다."})
                n = body.get("round_no") or len(c["rounds"]) + 1
                if n in FAIL_ROUNDS:
                    return self._send(409, {"detail": f"가짜 실패: 라운드 {n}"})
                ids = []
                for k in KINDS:
                    r = {"id": str(uuid.uuid4()), "kind": k, "status": "queued", "campaign_id": c["id"], "round_no": n}
                    S["runs"][r["id"]] = r
                    ids.append(r["id"])
                c["rounds"][n] = ids
                return self._send(200, {"round_no": n, "runs": [{"kind": S["runs"][i]["kind"], "id": i, "status": "queued"} for i in ids]})
            if method == "GET" and p[3] == "round":
                n = int(p[4])
                runs = [S["runs"][i] for i in c["rounds"].get(n, [])]
                for r in runs:
                    _advance(r)
                    if r["status"] == "passed":
                        r["passed"], r["failed"] = 5, 0
                res = [{"item_id": f"T1-{i:02d}", "round_no": n, "result": "pass"} for i in range(1, 4) if all(r["status"] == "passed" for r in runs)]
                S["cells"][f"{c['id']}:{n}"] = res
                return self._send(200, {"campaign": {"id": c["id"]}, "round_no": n, "runs": runs, "cases": [], "results": res})
            if method == "POST" and p[3] in ("stop", "finish"):
                if c["status"] == "running":
                    c["status"] = "stopped" if p[3] == "stop" else "done"
                return self._send(200, {k: v for k, v in c.items() if k != "rounds"})
        if p[:3] == ["api", "tests", "run"] and method == "POST":
            if body.get("kind") not in ("e2e", "e2e_optical", "harness", "review"):
                return self._send(422, {"detail": "kind"})
            final = body["kind"] == "review" and body.get("scope") == "final"
            if final and body.get("campaign_id") not in S["campaigns"]:
                return self._send(400, {"detail": "종합 검토에는 campaign_id가 필요합니다."})
            if body["kind"] == "review" and not final and body.get("review_of") not in S["runs"]:
                return self._send(404, {"detail": "검토할 실행이 없습니다."})
            r = {"id": str(uuid.uuid4()), "kind": body["kind"], "status": "queued", "campaign_id": body.get("campaign_id"), "round_no": None if final else body.get("round_no")}
            S["runs"][r["id"]] = r
            if r["kind"] == "review":
                S["reviews"].append({"run": r["id"], "of": body.get("review_of"), "round_no": r["round_no"], "scope": body.get("scope") or "round"})
            return self._send(200, {"id": r["id"], "status": "queued"})
        if p[:3] == ["api", "tests", "expire"] and method == "POST":
            S["expire"].append(body)
            ids = [i for i, r in S["runs"].items() if r["status"] in ("queued", "running") and (not body.get("campaign_id") or r.get("campaign_id") == body["campaign_id"])]
            for i in ids:
                S["runs"][i]["status"] = "error"
            return self._send(200, {"expired": len(ids), "ids": ids})
        if p[:3] == ["api", "tests", "runs"] and method == "GET" and len(p) == 4:
            r = S["runs"].get(p[3])
            if not r:
                return self._send(404, {"detail": "없는 실행입니다."})
            _advance(r)
            return self._send(200, {"run": r, "cases": []})
        self._send(404, {"detail": "가짜 API에 없는 경로: " + path})

    def do_GET(self):
        self._route("GET")

    def do_POST(self):
        self._route("POST")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
