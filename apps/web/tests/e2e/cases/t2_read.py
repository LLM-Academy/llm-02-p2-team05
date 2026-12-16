"""T2 파일 올리기 → 글 뽑기 → AI 추천 (브랜드 웹). 기준: done_criteria_v3 2절 T2.

실제 AI·저장소 없이 같은 화면 코드 길을 탑니다: AI 서버 답(/ai/status, /ai/read)은 지어낸 값으로 가로채고, 저장소는 가짜(올린 경로와 지운 경로를 기록)로 꽂습니다.
서버 쪽 규칙(7개째·11MB·합계 15MB·hwp·암호 PDF)은 하네스 read_limits_server와 pytest(test_t2_read.py)가 봅니다.
"""

import json
import re

from e2e_common import WAIT, case, fixture, step
from playwright.sync_api import Page, expect

CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
MB = 1_000_000
FAKE_ID = "00000000-0000-4000-8000-000000000002"  # 지어낸 사용자 번호
READ = {  # 서버가 돌려주는 모양 (지어낸 제품)
    "files": [{"name": "spec.txt", "kind": "text"}], "glasses": [], "dropped": [], "checked": True, "email": "",
    "products": [[{"key": "name", "value": "무영 M-07", "quote": "무영 M-07", "sure": True}, {"key": "weight", "value": "14", "quote": "렌즈 제외 14g", "sure": True},
                  {"key": "size", "value": "48-21-145", "quote": "48-21-145", "sure": True}, {"key": "moq", "value": "30", "quote": "30개", "sure": True}]],
    "brand": [],
}


class Server:
    """가로챈 AI 서버 요청을 모읍니다."""

    def __init__(self, page: Page, reply: dict | None = None, status_ok: bool = True):
        self.reads: list[dict] = []
        self.reply = reply or READ
        page.route("**/ai/status", lambda r: self._status(r, status_ok))
        page.route("**/ai/read", self._read)

    def _status(self, route, ok):
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        if not ok:
            return route.abort()
        route.fulfill(content_type="application/json", headers=CORS, body=json.dumps({"text": True, "image": True}))

    def _read(self, route):
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        raw = (route.request.post_data_buffer or b"").decode("latin-1")
        self.reads.append({"files": re.findall(r'name="files"; filename="([^"]*)"', raw), "paths": re.findall(r'name="paths"\r\n\r\n([^\r]*)', raw),
                           "names": re.findall(r'name="names"\r\n\r\n([^\r]*)', raw)})
        route.fulfill(content_type="application/json", headers=CORS, body=json.dumps(self.reply, ensure_ascii=False))


def fake_storage(page: Page) -> None:
    """로그인·저장소가 있는 것처럼 만듭니다. 올린 경로는 __up, 지운 경로는 __rm에 남습니다."""
    page.evaluate("""() => {
      window.__up = []; window.__rm = [];
      sb = { auth: { getSession: async () => ({ data: { session: null } }) },
             storage: { from: () => ({ upload: async (path) => { window.__up.push(path); return { error: null }; }, remove: async (paths) => { window.__rm.push(...paths); return {}; } }) } };
      USER = { id: "%s" };
    }""" % FAKE_ID)


def open_read(page: Page, base: str, server_ok: bool = True, **kw) -> Server:
    """내 컴퓨터에서든 배포 주소에서든 예시 모드(?screen=)가 아닌 보통 화면에서 '파일 올리기' 화면을 엽니다."""
    srv = Server(page, status_ok=server_ok, **kw)
    page.add_init_script("try { localStorage.setItem('eyeon-side', 'off'); } catch {}")  # 왼쪽 메뉴를 접어 둠 (펼쳐 있으면 올리기 단추를 가림)
    page.goto(base + "/")
    page.wait_for_function("typeof AI !== 'undefined'", timeout=WAIT)
    if server_ok:
        page.wait_for_function("AI.text === true", timeout=WAIT)
    page.evaluate("() => { view = 'form'; render(); }")
    expect(page.get_by_role("heading", name="파일 올리기")).to_be_visible(timeout=WAIT)
    return srv


def pick(page: Page, files: list[dict]) -> None:
    with page.expect_file_chooser() as fc:
        page.locator('[data-ai="pick-files"]').click()
    fc.value.set_files(files)


def blob(name: str, size: int) -> dict:
    return {"name": name, "mimeType": "application/pdf", "buffer": b"%PDF-1.4\n" + b"0" * size}


def txt(i: int) -> dict:
    return {"name": f"spec{i}.txt", "mimeType": "text/plain", "buffer": "무영 M-07 렌즈 제외 14g".encode()}


@case("T2", items=["T2-03"])
def upload_limits_web(page: Page, base: str):
    """7개째 파일은 말없이 빠지지 않고 안내가 나오고, 11MB·합계 15MB·hwp는 안내와 함께 거절됨."""
    srv = open_read(page, base)
    pick(page, [txt(i) for i in range(7)])
    expect(page.locator(".ai-read .bf-err")).to_contain_text("한 번에 6개까지 올릴 수 있어요. 나머지 1개는 다시 올려 주세요", timeout=WAIT)
    assert len(srv.reads) == 1 and len(srv.reads[0]["files"]) == 6, f"보낸 파일 {srv.reads}"
    step(page, "7개째 안내")

    srv = open_read(page, base)
    pick(page, [blob("big.pdf", 11 * MB)])
    expect(page.locator(".ai-read .bf-err")).to_contain_text("10MB보다 큽니다", timeout=WAIT)
    step(page, "11MB 거절")

    srv2 = open_read(page, base)
    pick(page, [blob("a.pdf", 7_500_000), blob("b.pdf", 7_500_000)])
    expect(page.locator(".ai-read .bf-err")).to_contain_text("14MB까지", timeout=WAIT)
    assert not srv.reads and not srv2.reads, "거절한 파일을 AI 서버로 보냄"
    step(page, "합계 15MB 거절")

    # hwp: 서버가 파일마다 돌려주는 안내를 화면이 그대로 보여 줌 (서버 문구: apps/server/src/agent/files.py)
    hwp = {"files": [{"name": "spec.hwp", "error": "HWP는 아직 읽지 못합니다. 한글에서 PDF나 HWPX로 저장해 올려 주세요."}], "products": [], "brand": [], "glasses": [], "dropped": [], "checked": True, "email": ""}
    open_read(page, base, reply=hwp)
    pick(page, [{"name": "spec.hwp", "mimeType": "application/octet-stream", "buffer": fixture("specs/spec.hwp").read_bytes()}])
    expect(page.locator(".ai-bad")).to_contain_text("HWP는 아직 읽지 못합니다", timeout=WAIT)
    step(page, "hwp 안내")


@case("T2", items=["T2-04"])
def upload_big_via_storage(page: Page, base: str):
    """4MB 넘는 파일은 저장소에 올라가고 AI 서버에는 위치만 가며, 읽은 뒤 저장소에서 지워짐. 4MB 안쪽은 바로 보냄."""
    srv = open_read(page, base)
    fake_storage(page)
    pick(page, [blob("spec_big.pdf", 5 * MB)])
    expect(page.get_by_role("heading", name="AI가 이렇게 읽었습니다")).to_be_visible(timeout=WAIT)
    up, rm = page.evaluate("[window.__up, window.__rm]")
    assert len(up) == 1 and up[0].startswith(FAKE_ID + "/"), f"저장소에 올린 경로: {up}"
    assert rm == up, f"읽은 뒤 지운 경로 {rm} (올린 경로 {up})"
    assert srv.reads[0]["files"] == [] and srv.reads[0]["paths"] == up and srv.reads[0]["names"] == ["spec_big.pdf"], f"AI 서버가 받은 것: {srv.reads}"
    step(page, "저장소 거쳐 읽음")

    srv = open_read(page, base)
    fake_storage(page)
    pick(page, [blob("spec_small.pdf", 1 * MB)])
    expect(page.get_by_role("heading", name="AI가 이렇게 읽었습니다")).to_be_visible(timeout=WAIT)
    assert page.evaluate("window.__up") == [] and srv.reads[0]["files"] == ["spec_small.pdf"], "4MB 안쪽은 저장소를 거치지 않고 바로 보냄"


@case("T2", items=["T2-04"])
def bulk_big_via_storage(page: Page, base: str):
    """카탈로그 일괄 올리기도 4MB가 넘는 자료는 저장소를 거친 뒤 지워짐 (옛 코드는 건너뛰고 바로 보냄)."""
    srv = Server(page)
    page.add_init_script("try { localStorage.setItem('eyeon-side', 'off'); } catch {}")
    page.goto(base + "/")
    page.wait_for_function("typeof AI !== 'undefined' && AI.text === true", timeout=WAIT)
    fake_storage(page)
    page.evaluate("() => { view = 'cata'; render(); }")
    page.wait_for_selector("#cat-files", state="attached", timeout=WAIT)
    page.set_input_files("#cat-files", [blob("techpack_big.pdf", 5 * MB)])
    page.wait_for_function("window.__rm.length > 0", timeout=WAIT)
    up, rm = page.evaluate("[window.__up, window.__rm]")
    assert len(up) == 1 and rm == up, f"올린 경로 {up}, 지운 경로 {rm}"
    assert srv.reads and srv.reads[0]["files"] == [] and srv.reads[0]["paths"] == up, f"AI 서버가 받은 것: {srv.reads}"
    step(page, "일괄 올리기 저장소 거침")


@case("T2", items=["T2-06"])
def read_confirm_checked_only(page: Page, base: str):
    """확인 화면에서 체크한 칸만 제품 정보에 들어가고, 체크를 뺀 칸은 비어 있음."""
    open_read(page, base)
    pick(page, [txt(1)])
    expect(page.get_by_role("heading", name="AI가 이렇게 읽었습니다")).to_be_visible(timeout=WAIT)
    for k in ("name", "weight", "size", "moq"):
        expect(page.locator(f'[data-take="p:{k}"]')).to_be_checked()  # 새 칸은 처음에 모두 체크됨
    page.locator('[data-take="p:moq"]').uncheck()
    step(page, "확인 화면")
    page.get_by_role("button", name="고른 것 채우기").click()
    page.wait_for_function("AI.read === null", timeout=WAIT)
    got = page.evaluate("({ weight: S.a.weight, size: S.a.size, moq: S.a.moq })")
    assert got == {"weight": "14", "size": "48-21-145", "moq": None}, f"채워진 칸: {got}"
    step(page, "고른 칸만 채움")


@case("T2", items=["T2-06"])
def must_fields(page: Page, base: str):
    page.goto(base + "/?screen=info")
    page.locator('#pform [name="size"]').fill("")
    page.evaluate("() => { delete S.a.size; render(); }")  # 예시 제품에서 필수 하나를 비움
    page.locator('#in-live [data-do="confirm"]').click()
    expect(page.locator("#pform .bf-err")).to_contain_text("필수", timeout=WAIT)
    expect(page.get_by_role("heading", name="세부 정보")).to_be_visible()
    step(page, "필수 칸 안내")


@case("T2", items=["T2-07"])
def upload_ai_off_notice(page: Page, base: str):
    """AI 서버에 연결되지 않으면 '파일 올리기' 단추가 꺼지고, 연결되지 않았다는 안내가 보임."""
    open_read(page, base, server_ok=False)
    expect(page.locator('[data-ai="pick-files"]')).to_be_disabled()
    expect(page.locator(".ai-read .inote")).to_contain_text("AI 서버에 연결되어 있지 않습니다")
    step(page, "AI 꺼짐 안내")
