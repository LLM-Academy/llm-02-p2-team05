"""T3 상세페이지: 카피 → 디자인 → 편집 → 저장 → 공유 (브랜드 웹). 기준: done_criteria_v3 2절 T3."""

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect


@case("T3", items=["T3-02"])
def example_share(page: Page, base: str):
    page.goto(base + "/?screen=share")
    expect(page.locator("body")).not_to_be_empty(timeout=WAIT)
    page.wait_for_load_state("networkidle")
    step(page, "공유 화면")


@case("T3", items=["T3-04"])
def page_list(page: Page, base: str):
    page.goto(base + "/?screen=pages")  # 상세페이지 메뉴: 맨 앞 "제품 추가" + 제품 카드 (예시 제품 4개는 모두 만든 상태)
    expect(page.locator(".pg-card2[data-kv]")).to_have_count(4, timeout=WAIT)
    expect(page.get_by_role("button", name="제품 추가")).to_be_visible()
    step(page, "상세페이지 카드")
    page.evaluate("menuGo('made')")  # 만든 목록은 내 작업실의 만든 홍보물 안에 있음
    cards = page.locator(".pg-card")
    expect(cards).to_have_count(4, timeout=WAIT)
    expect(page.get_by_role("heading", name="만든 홍보물")).to_be_visible()  # 판매처 거르기와 표 보기는 지금 화면에 없어 확인하지 않음
    step(page, "만든 홍보물")


# ---- 공유 링크 (T3-02, T3-03). 예시 화면에서 저장소만 가짜로 꽂아 돌림: 실제 계정·저장소 없이 같은 코드 길을 탐 ----
import base64
from e2e_common import fixture

FAKE_ID = "00000000-0000-4000-8000-000000000001"  # 지어낸 사용자 번호
STORE = "**/storage/v1/object/public/product-photos/**"


def _photo_url() -> str:
    return "data:image/png;base64," + base64.b64encode(fixture("photos/frame_metal.png").read_bytes()).decode()


def _fake_storage(page: Page) -> list[str]:
    """로그인·저장소가 있는 것처럼 만들어 올리기를 흉내 냅니다. 올린 경로를 돌려줍니다."""
    page.evaluate("""() => {
      window.__up = [];
      sb = { storage: { from: () => ({ upload: async (path) => { window.__up.push(path); return { error: null }; } }) } };
      USER = { id: "%s" };
    }""" % FAKE_ID)
    return []


def _serve_photo(page: Page) -> None:
    png = fixture("photos/frame_metal.png").read_bytes()
    page.route(STORE, lambda r: r.fulfill(status=200, body=png, content_type="image/png", headers={"access-control-allow-origin": "*"}))


def _open_in_new_window(page: Page, link: str) -> Page:
    other = page.context.new_page()
    _serve_photo(other)
    other.goto(link)
    expect(other.locator(".buyer")).to_be_visible(timeout=WAIT)
    return other


@case("T3", items=["T3-02"])
def share_link_same_look(page: Page, base: str):
    """보낸 사람이 보는 받는 분 화면과 링크를 새 창에서 연 화면의 글이 같음."""
    page.goto(base + "/?screen=send")
    page.wait_for_load_state("networkidle")
    link = page.evaluate("sfLink()")
    assert "#b=" in link, f"링크가 비어 있음: {link!r}"
    # 링크에는 영어 글만 담기므로(받는 분은 영어 화면) 보낸 쪽도 한글 줄 없이 그려 비교. 공백 차이는 무시
    SENDER = """(() => { S.korean = false; const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:-9999px;width:1100px'; d.innerHTML = viewHTML('page'); document.body.append(d); const t = d.innerText.replace(/\\s+/g, ''); d.remove(); return t; })()"""
    other = _open_in_new_window(page, link)
    step(other, "새 창에서 연 링크")
    theirs = other.evaluate("document.querySelector('.buyer').innerText.replace(/\\s+/g, '')")
    for _ in range(8):  # 사진을 자른 그림 같은 것은 잠깐 뒤에 그려지므로 두 쪽이 자리 잡을 때까지 기다림
        mine = page.evaluate(SENDER)
        theirs = other.evaluate("document.querySelector('.buyer').innerText.replace(/\\s+/g, '')")
        if mine == theirs:
            break
        page.wait_for_timeout(500)
    assert mine and theirs, "화면에 글이 없음"
    if mine != theirs:
        i = next((n for n, (x, y) in enumerate(zip(mine, theirs)) if x != y), min(len(mine), len(theirs)))
        raise AssertionError(f"모양(글)이 다름: {i}번째 글자부터 보낸 쪽 {mine[i:i+40]!r} / 새 창 {theirs[i:i+40]!r}")
    other.close()


@case("T3", items=["T3-03"])
def share_link_with_user_photo(page: Page, base: str):
    """직접 올린 사진이 있어도 링크가 비지 않고, 새 창에서 그 사진이 보임."""
    page.goto(base + "/?screen=send")
    page.wait_for_load_state("networkidle")
    _fake_storage(page)
    page.evaluate("(src) => { S.photo = src; S.a.photo = 'upload'; }", _photo_url())
    assert page.evaluate("sfLink()") == "", "올리기 전에는 링크가 비어야 함(사진이 아직 저장소에 없음)"
    page.evaluate("sharePhoto(S)")  # 보낼 때(sfSend)가 하는 일과 같음
    link = page.evaluate("sfLink()")
    assert "#b=" in link, "직접 올린 사진이 있는데 링크가 비어 있음"
    ups = page.evaluate("window.__up")
    assert len(ups) == 1 and ups[0].startswith(FAKE_ID + "/share/"), f"올린 경로가 이상함: {ups}"
    assert not link.startswith("data:") and "base64" not in link, "링크에 사진 원본이 들어감"
    other = _open_in_new_window(page, link)
    img = other.locator(".buyer img[src*='/storage/v1/object/public/product-photos/']").first
    expect(img).to_be_visible(timeout=WAIT)
    assert other.evaluate("document.querySelector(\".buyer img[src*='product-photos']\").naturalWidth") > 0, "받는 분 화면의 사진이 깨짐"
    step(other, "사진이 있는 링크")
    other.close()


@case("T3", items=["T3-04"], ready=False)  # 서버 표 promo_docs가 아직 없음 (done_criteria_v3 9절 12) → 미구현
def page_reopen_same(page: Page, base: str):
    """다른 브라우저에서 로그인해도 만든 상세페이지가 그대로 (서버 저장 뒤에 켬)."""
