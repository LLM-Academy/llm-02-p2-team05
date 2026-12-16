"""작업 자동 저장 로컬 시험: 가짜 Supabase(메모리)로 저장 → 다른 브라우저에서 복원, 사진 왕복, 기존 작업 보존, 서버 실패 시 표시를 봅니다.
진짜 서버·진짜 계정은 쓰지 않습니다. 실행 (저장소 맨 위에서):  python apps/web/tests/e2e/local_work_sync.py
"""
import base64, functools, http.server, json, re, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parents[2]
FAKE = (Path(__file__).parent / "fake_supabase.js").read_text(encoding="utf-8")
PNG = "data:image/png;base64," + base64.b64encode(bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201a5f645400000000049454e44ae426082")).decode()
UID = "11111111-1111-4111-8111-111111111111"


class Server:  # save_brand_work와 같은 규칙의 가짜 DB
    def __init__(self): self.work = None; self.items = {}; self.files = {}; self.fail = False; self.calls = 0
    def call(self, s):
        q = json.loads(s); op, arg = q["op"], q["arg"]
        if self.fail and op in ("rpc", "upload"): return json.dumps({"data": None, "error": {"message": "down"}})
        if op == "one" and arg == "members": return json.dumps({"data": {"name": "시험", "joined_at": "2026-12-16"}, "error": None})
        if op == "one" and arg == "brand_works": return json.dumps({"data": self.work, "error": None})
        if op == "all" and arg == "brand_work_items": return json.dumps({"data": [{"id": k, **v} for k, v in self.items.items()], "error": None})
        if op == "upload": a = arg; self.files[a["path"]] = (a["type"], a["data"]); return json.dumps({"data": {}, "error": None})
        if op == "download":
            f = self.files.get(arg["path"]); return json.dumps({"data": {"type": f[0], "data": f[1]} if f else None, "error": None if f else {"message": "nf"}})
        if op == "rpc":
            a = arg["arg"]; self.calls += 1; out = {"items": {}, "conflicts": [], "work_conflict": False}
            for k in a["p_gone"]: self.items.pop(k, None)
            if a["p_work"] is not None:
                if (self.work["rev"] if self.work else 0) != a["p_rev"]: out["work_conflict"] = True
                else: self.work = {"body": a["p_work"], "rev": (self.work["rev"] + 1) if self.work else 1}
            for i in a["p_items"]:
                cur = self.items.get(i["id"])
                if cur and cur["rev"] != i["rev"]: out["conflicts"].append(i["id"]); continue
                self.items[i["id"]] = {"body": i["body"], "rev": (cur["rev"] + 1) if cur else 1}; out["items"][i["id"]] = self.items[i["id"]]["rev"]
            out["rev"] = self.work["rev"] if self.work else 0
            return json.dumps({"data": out, "error": None})
        return json.dumps({"data": [], "error": None})


def main():
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a): super().__init__(*a, directory=str(WEB))
        def log_message(s, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_port}/"; db = Server()

    def page(p, ctx):
        p.expose_function("fakeCall", db.call)
        ctx.route(base, lambda r: r.fulfill(content_type="text/html; charset=utf-8", body=re.sub(r'<script src="https://cdn[^>]*supabase[^>]*></script>', '<script src="/fake_sb.js"></script>', (WEB / "index.html").read_text(encoding="utf-8"))))
        ctx.route("**/fake_sb.js", lambda r: r.fulfill(content_type="text/javascript; charset=utf-8", body=FAKE))
        ctx.route("**/auth_config.js", lambda r: r.fulfill(content_type="text/javascript; charset=utf-8", body='const AUTH_CONFIG={url:"http://127.0.0.1:9",key:"k",googleClientId:""};'))
        ctx.route("**/ai/status*", lambda r: r.abort())
        p.goto(base); p.evaluate(f"()=>localStorage.setItem('fake-user','{UID}')"); p.goto(base)
        p.wait_for_function("()=>{try{return !!USER&&!!MEM&&DBKEY===saveKey()}catch{return false}}")

    with sync_playwright() as pw:
        b = pw.chromium.launch()
        # A 브라우저: 제품과 사진을 만들면 서버에 올라간다
        ca = b.new_context(); a = ca.new_page(); page(a, ca)
        a.evaluate("(u)=>{S.a.name='내 안경'; S.photo=u; DB.brand.motto='문구'; render()}", PNG)
        a.wait_for_function("()=>CS.state==='ok'&&!CS.timer", timeout=8000) if False else a.wait_for_timeout(2500)
        assert db.work and len(db.items) == 1, ("서버에 안 올라감", db.work, len(db.items))
        body = next(iter(db.items.values()))["body"]
        assert "data:image" not in body and "eyeon-photo:" in body and len(db.files) == 1, "사진이 참조로 바뀌지 않음"
        print("1 저장: 제품 1개, 사진은 저장소로 이동 - 통과")
        # B 브라우저(새 저장 칸): 같은 계정으로 열면 그대로 복원, 사진 data URL도 같다
        cb = b.new_context(); c = cb.new_page(); page(c, cb)
        got = c.evaluate("()=>({n:DB.items[0].a.name,m:DB.brand.motto,same:DB.items[0].photo})")
        assert got["n"] == "내 안경" and got["m"] == "문구" and got["same"] == PNG, got
        print("2 다른 브라우저 복원(사진 글자까지 같음) - 통과")
        # 서버 장애: 표시가 뜨고 로컬은 유지, 복구 뒤 다시 시도하면 올라감
        db.fail = True; c.evaluate("()=>{S.a.name='바꾼 이름'; render()}"); c.wait_for_timeout(2500)
        assert c.evaluate("()=>document.getElementById('cloud-state').dataset.state") == "fail", "실패 표시 없음"
        assert "바꾼 이름" in c.evaluate("()=>localStorage.getItem(saveKey())")
        db.fail = False; c.click("#cloud-state button"); c.wait_for_timeout(2500)
        assert "바꾼 이름" in next(iter(db.items.values()))["body"], "복구 뒤 올라가지 않음"
        print("3 서버 장애 표시·재시도 - 통과")
        b.close()
    print("통과")

if __name__ == "__main__":
    main()
