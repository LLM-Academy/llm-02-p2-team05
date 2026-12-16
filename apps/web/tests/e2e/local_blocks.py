"""구역 모드 2차 로컬 E2E: 지어낸 브랜드 하나로 구역 하나의 글과 사진만 바뀌고 나머지 구역은 그대로인지 봅니다.

진짜 서버(/ai/block_text 포함)와 진짜 브라우저(Playwright)를 쓰되 AI는 가짜입니다 (비용 없음, 실제 키 안 씀).
실행 (저장소 맨 위에서):  python apps/web/tests/e2e/local_blocks.py [--shots 폴더]
"""

import argparse
import base64
import json
import os
import re
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
PHOTOS = ROOT / "apps" / "server" / "tests" / "fixtures" / "photos"  # 지어낸 안경 사진
SERVER_CODE = """
import uvicorn
from src.agent import llm
llm.has_text = lambda: True
llm.has_image = lambda: False
def ask(name, data, shape, **k):
    if name == "review":
        return {"problems": []}
    assert name == "block_text", name
    ev = list(data["facts"])[:1]
    return {"lines": [{"slot": s, "en": "Light frame for daily wear", "ko": "매일 쓰기 좋은 가벼운 안경", "evidence": ev} for s in data["slots"]]}
llm.ask = ask
from src.main import app
uvicorn.run(app, host="127.0.0.1", port=%d, log_level="warning")
"""
CSS = ".sec{padding:24px}.hero{background:#f4f2ed}"
HTML = ('<section data-block="hero" class="sec hero"><h1 data-slot="lead"></h1><p data-slot="sub"></p><img data-photo="front"></section>'
        '<section data-block="features" class="sec"><h2 data-slot="points_title"></h2><p data-slot="point1"></p><img data-photo="wear1"></section>'
        '<section data-block="spec" class="sec"><h2 data-slot="specs_title"></h2><div data-slot="specs"></div></section>')


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_port(port: int) -> None:
    for _ in range(100):
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", port)) == 0:
                return
        time.sleep(0.1)
    raise RuntimeError(f"포트 {port}가 열리지 않음")


def data_url(name: str) -> str:
    return "data:image/png;base64," + base64.b64encode((PHOTOS / name).read_bytes()).decode()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="")
    args = ap.parse_args()
    api = free_port()
    web = next(x for x in (8798, 8797, 5173, 5174) if socket.socket().connect_ex(("127.0.0.1", x)) != 0)  # 서버가 허용한 웹 주소 (src/config.py WEB_ORIGINS)
    env = {**os.environ, "AI_LOGIN": "off", "PYTHONUTF8": "1"}
    env.pop("VERCEL", None)
    procs = [
        subprocess.Popen([sys.executable, "-c", SERVER_CODE % api], cwd=ROOT / "apps" / "server", env=env),
        subprocess.Popen([sys.executable, "-m", "http.server", str(web), "--bind", "127.0.0.1"], cwd=ROOT / "apps" / "web", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL),
    ]
    try:
        wait_port(api), wait_port(web)
        run(f"http://localhost:{web}/?screen=page&ai={api}", Path(args.shots) if args.shots else None)
        reopen(f"http://localhost:{web}/?ai={api}", Path(args.shots) if args.shots else None)
    finally:
        for p in procs:
            p.terminate()
    print("통과")
    return 0


def run(url: str, shots: Path | None) -> None:
    from playwright.sync_api import expect, sync_playwright

    seed = """([css, html, front, wear]) => {
      AI.text = true; // 예시 화면은 서버에 상태를 묻지 않아 글 AI를 켠 것으로 둡니다 (서버는 가짜 AI로 실제로 떠 있음)
      S.a.name = "무영 M-07 (지어낸 시험 브랜드)";
      S.photo = front;
      S.extra = [{ src: wear, kind: "wear", ai: true, cut: "face", asset: { ref: "a_test0001", view: "wear", status: "same", diff: [], guessed: false, params: {} } }];
      S.look = { ...LOOK0, css, html };
      DT.edit = true; render();
    }"""
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={"width": 1400, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        page.wait_for_function("typeof S !== 'undefined' && typeof LOOK0 !== 'undefined'", timeout=15000)
        page.evaluate(seed, [CSS, HTML, data_url("frame_metal.png"), data_url("frame_acetate.png")])
        expect(page.locator(".ed-blocks li")).to_have_count(3, timeout=10000)

        def blocks() -> dict:
            return page.evaluate("Object.fromEntries([...document.querySelectorAll('.fd [data-block]')].map((x) => [x.dataset.block, x.outerHTML]))")

        rest = lambda: page.evaluate("[...document.querySelectorAll('.fd .rest')].map((x) => x.innerHTML).join('|')")  # 디자인에 자리가 없어 맨 아래에 붙는 것
        rest_before = rest()
        before, copy_before = blocks(), page.evaluate("JSON.stringify([S.copy, S.copyKey, S.a])")
        assert set(before) == {"hero", "features", "spec"}, before.keys()
        if shots: shots.mkdir(parents=True, exist_ok=True); page.screenshot(path=str(shots / "1_before.png"))

        # ① 글: AI에게 hero 글만 다시 쓰게 하고, 읽어 본 뒤 적용
        page.locator('.ed-blocks li:nth-child(1) [data-ed="btxt:0"]').click()
        dlg = page.locator("dialog.be")
        expect(dlg).to_be_visible()
        dlg.locator("#be-note").fill("가볍게")
        dlg.get_by_role("button", name="이 구역 글만 AI로 다시 쓰기").click()
        expect(dlg.locator('[data-be="en:lead"]')).to_have_value("Light frame for daily wear", timeout=10000)
        dlg.locator('[data-be="ko:lead"]').fill("직접 고친 첫 문장")  # 사람이 한 칸을 더 고침
        dlg.get_by_role("button", name="이 구역에 적용").click()
        expect(dlg).to_have_count(0)
        mid = blocks()
        assert "Light frame for daily wear" in mid["hero"] and "직접 고친 첫 문장" in mid["hero"], mid["hero"]
        assert mid["features"] == before["features"] and mid["spec"] == before["spec"], "글을 고쳤는데 다른 구역이 바뀜"
        assert page.evaluate("JSON.stringify([S.copy, S.copyKey, S.a])") == copy_before, "구역 글을 고쳤는데 글 전체(S.copy)가 바뀜"

        # ② 사진: hero의 정면 사진을 만들어 둔 착용 사진으로
        page.locator('.ed-blocks li:nth-child(1) [data-ed="bpic:0"]').click()
        expect(dlg).to_be_visible()
        expect(dlg.locator(".be-cands button")).to_have_count(2)  # 정면 + 착용 (이력 배지가 붙음)
        expect(dlg.locator(".be-cands small").first).to_contain_text("원본과 같음")
        dlg.locator('[data-be="pic:0:wear1"]').click()
        dlg.get_by_role("button", name="이 구역에 적용").click()
        after = blocks()
        wear = data_url("frame_acetate.png")
        hero_src = page.evaluate("document.querySelector('.fd [data-block=hero] img').src")
        assert hero_src == wear, "hero 사진이 바뀌지 않음"
        assert after["features"] == before["features"] and after["spec"] == before["spec"], "사진을 바꿨는데 다른 구역이 바뀜"
        assert 'data-was="front"' in page.evaluate("S.look.html"), "원래 사진 표시가 없음"
        assert rest() == rest_before, "바꾼 사진이 맨 아래에 다시 붙음"
        assert page.evaluate("JSON.stringify([S.copy, S.copyKey])") == json.dumps(json.loads(copy_before)[:2], separators=(",", ":"), ensure_ascii=False), "글 전체가 바뀜"
        # 공유 링크용 z도 새 모습을 담음
        page.wait_for_function("S.look.z && S.look.z.length > 0")
        z = page.evaluate("unpackFree(S.look.z).then((x) => x.html)")
        assert "data-en" in z and 'data-photo="wear1"' in z, "공유용 z가 옛 모습"
        # 구역 순서 바꾸기(1차)는 고친 내용을 그대로 들고 감
        page.locator('.ed-blocks li:nth-child(1) [data-ed="blk:0:1"]').click()
        moved = blocks()
        norm = lambda h: re.sub(r'class="f\d+ ', 'class="f ', h)  # 화면이 위치마다 붙이는 f0, f1 이름은 뺌
        assert norm(moved["hero"]) == norm(after["hero"]) and list(moved) == ["features", "hero", "spec"], list(moved)
        if shots: page.screenshot(path=str(shots / "2_after.png"))
        assert not errors, errors
        b.close()


def reopen(url: str, shots: Path | None) -> None:
    """T3-04: 구역 하나를 고쳐 저장한 뒤 새로고침해서 다시 열면, 고친 구역만 바뀌어 있고 나머지는 그대로.
    예시 화면(?screen=)은 저장하지 않으므로, 보통 화면에서 이 브라우저의 localStorage(시험용 빈 브라우저)에 저장되게 합니다."""
    from playwright.sync_api import expect, sync_playwright

    seed = """([css, html, front, wear]) => {
      AI.text = true;
      const item = exampleItems(true)[0];
      DB = { ...DB, items: [item], at: 0 }; S = item;
      S.a.name = "무영 M-07 (지어낸 시험 브랜드)"; S.photo = front;
      S.extra = [{ src: wear, kind: "wear", ai: true, cut: "face", asset: { ref: "a_test0001", view: "wear", status: "same", diff: [], guessed: false, params: {} } }];
      S.look = { ...LOOK0, css, html }; S.step = "page"; DT.edit = true; view = ""; render(); save(); // 보통 화면은 홈(view)에서 시작하므로 작업 화면으로
    }"""
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={"width": 1400, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        page.wait_for_function("typeof S !== 'undefined' && typeof exampleItems !== 'undefined'", timeout=15000)
        assert page.evaluate("!!saveKey()"), "저장 위치가 없음 (로그인 없이 저장되는 설정이어야 함)"
        page.evaluate(seed, [CSS, HTML, data_url("frame_metal.png"), data_url("frame_acetate.png")])
        expect(page.locator(".ed-blocks li")).to_have_count(3, timeout=10000)
        norm = lambda h: re.sub(r'class="f\d+ ', 'class="f ', h)
        blocks = lambda: {k: norm(v) for k, v in page.evaluate("Object.fromEntries([...document.querySelectorAll('.fd [data-block]')].map((x) => [x.dataset.block, x.outerHTML]))").items()}
        before = blocks()
        dlg = page.locator("dialog.be")
        page.locator('.ed-blocks li:nth-child(2) [data-ed="btxt:1"]').click()  # 가운데 구역(features) 하나만 고침
        dlg.locator('[data-be="en:points_title"]').fill("Edited points title")
        dlg.locator('[data-be="ko:points_title"]').fill("고친 특징 제목")
        dlg.get_by_role("button", name="이 구역에 적용").click()
        page.locator('.ed-blocks li:nth-child(2) [data-ed="bpic:1"]').click()
        dlg.locator('[data-be="pic:0:front"]').click()  # features의 착용 사진을 정면 사진으로
        dlg.get_by_role("button", name="이 구역에 적용").click()
        edited = blocks()
        assert "고친 특징 제목" in edited["features"] and edited["hero"] == before["hero"] and edited["spec"] == before["spec"]
        page.wait_for_function("S.look.z && S.look.z.length > 0")
        stored = page.evaluate("localStorage.getItem(saveKey()) || ''")
        assert "data-en" in stored and "고친 특징 제목" in stored, "저장소에 고친 내용이 없음"
        # 다시 열기: 브라우저를 새로 고침
        page.reload()
        page.wait_for_function("typeof S !== 'undefined' && typeof LOOK0 !== 'undefined'", timeout=15000)
        page.evaluate("AI.text = true; DT.edit = true; view = \"\"; render()")
        expect(page.locator(".ed-blocks li")).to_have_count(3, timeout=10000)
        again = blocks()
        assert again == edited, {k: (again[k] == edited[k]) for k in edited}
        assert again["hero"] == before["hero"] and again["spec"] == before["spec"], "다시 열었더니 고치지 않은 구역이 바뀜"
        assert "고친 특징 제목" in again["features"] and 'data-was="wear1"' in page.evaluate("S.look.html")
        if shots: page.screenshot(path=str(shots / "3_reopened.png"))
        assert not errors, errors
        b.close()


if __name__ == "__main__":
    raise SystemExit(main())
