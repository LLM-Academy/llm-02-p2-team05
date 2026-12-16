"""T4 카탈로그 (제품 고르기 → 글·디자인·착샷 → PDF·HTML·PNG·웹 링크). 기준: done_criteria_v3 2절 T4.

실제 AI·저장소 없이 같은 화면 코드 길을 탑니다. 예시 화면(?screen=cata)의 지어낸 제품 4개를 쓰고,
AI 서버 답(/ai/status, /ai/ideas, /ai/catalog)과 견본 사진 주소(unsplash)는 지어낸 값·그림으로 가로챕니다.
AI가 디자인을 정하는 서버 쪽은 하네스 catalog_sample_cover_photo와 pytest(test_t4_catalog.py)가 봅니다.
"""

import base64
import json
import re

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect

CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")  # 지어낸 그림 (1×1)
FAKE_ID = "00000000-0000-4000-8000-000000000004"  # 지어낸 사용자 번호
STORE = "**/storage/v1/object/public/product-photos/**"
SAMPLE_PHOTO = "**/images.unsplash.com/**"  # 견본 사진 주소


def _fake_photos(page: Page) -> None:
    """견본 사진(unsplash)과 우리 저장소 사진을 지어낸 그림으로 바꿉니다. CORS 머리글이 있어, 사진을 요청하는 쪽이 crossOrigin을 켰을 때만 캔버스에 쓸 수 있음."""
    for pattern in (SAMPLE_PHOTO, STORE):
        page.route(pattern, lambda r: r.fulfill(status=200, body=PNG, content_type="image/png", headers=CORS))


def _open(page: Page, base: str, view: str = "mail") -> None:
    """예시 카탈로그 화면: 지어낸 제품 4개(확인함)가 다 들어 있음."""
    _fake_photos(page)
    page.add_init_script("try { localStorage.setItem('eyeon-side', 'off'); } catch {}")  # 왼쪽 메뉴를 접어 둠 (펼쳐 있으면 체크칸을 가림)
    page.goto(base + "/?screen=cata")
    page.wait_for_function("typeof DB !== 'undefined' && view === 'cata' && catItems().length === 4", timeout=WAIT)
    page.evaluate("(v) => { catNow().view = v; catPaint(); }", view)


def _pick(page: Page, keep: int) -> list[str]:
    """앞에서 keep개만 남기고 나머지 체크를 뺍니다. 남은 제품 이름을 차례로 돌려줍니다."""
    boxes = page.locator('[data-cat="item"]')
    for i in range(boxes.count() - 1, keep - 1, -1):
        boxes.nth(i).uncheck()
    return page.evaluate("catItems().map((p) => p.a.name)")


def _frame_ready(page: Page) -> None:
    page.wait_for_function("document.querySelector('#cat-frame')?.dataset.ready === '1'", timeout=WAIT)


def _expected_sheets(n: int) -> int:
    """표지 + 브랜드 소개 + 제품(제품 6개까지 2개씩, 넘으면 4개씩) + 한눈에 비교(12개씩). catalog_tpl.js catBook과 같은 규칙"""
    per = 4 if n > 6 else 2
    return 1 + 1 + -(-n // per) + -(-n // 12)


@case("T4", items=["T4-01"])
def catalog_pdf_count(page: Page, base: str):
    """고른 제품만 인쇄용(PDF) 쪽에 들어가고, 쪽수가 규칙대로임. [PDF 받기]는 그 화면을 인쇄함."""
    for keep in (4, 3, 1):
        _open(page, base, "print")
        names = _pick(page, keep)
        assert len(names) == keep, f"고른 제품 {names}"
        _frame_ready(page)
        info = page.evaluate("""() => { const d = document.querySelector('#cat-frame').contentDocument; return {
          sheets: d.querySelectorAll('.sheet').length, cards: [...d.querySelectorAll('.card .model')].map((x) => x.textContent.trim()),
          label: document.querySelector('#cat-pages').textContent.trim() }; }""")
        assert info["cards"] == names, f"쪽에 들어간 제품 {info['cards']} / 고른 제품 {names}"
        assert info["sheets"] == _expected_sheets(keep), f"{keep}개인데 {info['sheets']}쪽 (규칙 {_expected_sheets(keep)}쪽)"
        assert info["label"] == f"{info['sheets']}쪽", f"화면에 적힌 쪽수 {info['label']!r}"
        step(page, f"제품 {keep}개 {info['sheets']}쪽")
    # [PDF 받기] → 인쇄 창을 부름 (실제 인쇄 창 대신 부른 것만 기록)
    page.evaluate("document.querySelector('#cat-frame').contentWindow.print = () => { window.__printed = true; }")
    page.get_by_role("button", name="PDF 받기").click()
    page.wait_for_function("window.__printed === true", timeout=WAIT)
    # 제품이 하나도 없으면 단추가 꺼짐
    page.evaluate("() => { catNow().items = []; catPaint(); }")
    expect(page.get_by_role("button", name="PDF 받기")).to_be_disabled()


@case("T4", items=["T4-02"])
def catalog_html_opens(page: Page, base: str):
    """[HTML 받기]로 받은 파일을 따로 열면 글·제품·쪽이 그대로 보이고, 화면 스크립트 오류가 없음."""
    _open(page, base, "print")
    names = _pick(page, 3)
    _frame_ready(page)
    with page.expect_download(timeout=WAIT) as dl:
        page.get_by_role("button", name="HTML 받기").click()
    got = dl.value
    assert got.suggested_filename.endswith("_catalog.html"), f"받은 파일 이름: {got.suggested_filename}"
    html = open(got.path(), encoding="utf-8").read()
    assert not re.search(r"<script|\son\w+\s*=|javascript:", html, re.I), "받은 HTML에 스크립트가 들어 있음"
    other = page.context.new_page()
    errors: list[str] = []
    other.on("pageerror", lambda e: errors.append(str(e)[:200]))
    _fake_photos(other)
    other.set_content(html)  # 받은 파일을 그대로 엶 (저장소 밖 주소의 글꼴은 못 받아도 글은 보임)
    sheets = other.locator(".sheet")
    assert sheets.count() == _expected_sheets(3), f"받은 파일 쪽수 {sheets.count()} (규칙 {_expected_sheets(3)})"
    assert other.evaluate("[...document.querySelectorAll('.card .model')].map((x) => x.textContent.trim())") == names
    expect(sheets.first).to_be_visible()
    assert other.evaluate("document.title").endswith("카탈로그"), "제목이 없음"
    assert not errors, f"화면 스크립트 오류: {errors}"
    step(other, "받은 HTML 파일")
    other.close()


@case("T4", items=["T4-03"])
def catalog_sample_cover_photo(page: Page, base: str):
    """견본 사진이 표지인 카탈로그에서도 AI 생성을 누르면 디자인 AI에 표지 사진이 감 (견본 사진은 다른 주소라 crossOrigin이 없으면 캔버스가 막힘)."""
    asked: list[dict] = []

    def catalog(r):
        if r.request.method == "OPTIONS":
            return r.fulfill(status=204, headers=CORS)
        body = json.loads(r.request.post_data or "{}")
        asked.append(body)
        out = {"design": {"tpl": "b", "colors": {}, "why": "지어낸 답"}} if body.get("part") == "design" else {"collection": "Light Line", "intro": "가벼운 테", "brand_line": "", "features": [], "wear": "", "lines": {}}
        r.fulfill(content_type="application/json", headers=CORS, body=json.dumps(out))

    page.route("**/ai/catalog", catalog)
    page.route("**/ai/ideas", lambda r: r.fulfill(status=500, headers=CORS, content_type="application/json", body="{}") if r.request.method != "OPTIONS" else r.fulfill(status=204, headers=CORS))
    _open(page, base)
    page.evaluate("() => { AI.text = true; AI.image = false; catPaint(); }")  # 예시 화면은 AI 서버 연결을 확인하지 않으므로 켜진 것으로 둠 (착샷은 끔)
    assert page.evaluate("catItems()[0].photo") in (None, "", False) and page.evaluate("catItems()[0].a.photo") == "sample", "표지 제품이 견본 사진이어야 함"
    page.get_by_role("button", name="AI 생성하기").click()
    page.wait_for_function("!catAiBusy", timeout=WAIT)
    design = [b for b in asked if b.get("part") == "design"]
    assert design, f"디자인 AI를 부르지 않음: {[b.get('part') for b in asked]}"
    photo = design[0].get("photo", "")
    assert len(photo) > 50, "디자인 AI에 표지 사진이 가지 않음 (견본 사진 crossOrigin)"
    assert page.evaluate("catNow().design?.tpl") is not None
    step(page, "AI 생성 뒤")


@case("T4", items=["T4-04"])
def catalog_web_link_photos(page: Page, base: str):
    """웹 카탈로그 링크(#c=)를 새 창에서 열면, 올린 사진은 저장소 주소로, 견본 사진은 견본으로 실제 사진이 나옴 (그림으로 빠지지 않음)."""
    _open(page, base)
    page.evaluate("""(id) => {
      window.__up = [];
      sb = { storage: { from: () => ({ upload: async (path) => { window.__up.push(path); return { error: null }; } }) } };
      USER = { id: id };
      const [a] = catItems();
      a.photo = "data:image/png;base64,%s"; a.okInfo = infoKey(a);  // 첫 제품: 직접 올린 사진 (사진이 바뀌면 확인이 풀리므로 다시 확인한 것으로 둠)
    }""" % base64.b64encode(PNG).decode(), FAKE_ID)
    ids = page.evaluate("catItems().map((p) => p.id).slice(0, 2)")  # 첫 제품(올린 사진)과 둘째 제품(견본 사진)
    page.evaluate("(ids) => catLink(ids)", ids)  # 보내기 화면이 링크를 만들 때 부르는 함수. 올리기를 시작함
    page.wait_for_function("window.__up.length > 0", timeout=WAIT)
    page.wait_for_function("sharePathOf(catItems()[0]) !== ''", timeout=WAIT)
    link = page.evaluate("(ids) => catLink(ids)", ids)
    assert "#c=" in link and "base64" not in link, f"링크 모양: {link[:80]}"
    assert len(page.evaluate("window.__up")) == 1, "같은 사진을 두 번 올림"
    other = page.context.new_page()
    _fake_photos(other)
    other.goto(link)
    expect(other.locator(".cat-web")).to_be_visible(timeout=WAIT)
    other.wait_for_function("[...document.querySelectorAll('.cat-pic')].length >= 2", timeout=WAIT)
    pics = other.evaluate("[...document.querySelectorAll('.cat-pic')].slice(0, 2).map((d) => ({ img: !!d.querySelector('img'), svg: !!d.querySelector('svg'), src: d.querySelector('img')?.getAttribute('src') || '' }))")
    assert pics[0]["img"] and "/storage/v1/object/public/product-photos/" in pics[0]["src"], f"올린 사진이 링크에 안 들어감: {pics[0]}"
    assert pics[1]["img"] and "images.unsplash.com" in pics[1]["src"], f"견본 사진이 링크에 안 들어감: {pics[1]}"
    other.wait_for_function("[...document.querySelectorAll('.cat-pic img')].slice(0, 2).every((i) => i.complete && i.naturalWidth > 0)", timeout=WAIT)
    step(other, "웹 카탈로그 링크")
    other.close()
