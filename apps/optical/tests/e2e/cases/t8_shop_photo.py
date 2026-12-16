"""T8 매장 사진 → 매장 정보 (안경원 웹). 기준: done_criteria_v3 2절 T8.

예시 안경원(?demo)으로 "내 매장"을 열어 시험합니다: 로그인·실제 DB·실제 AI가 필요 없습니다. 서버 답(/ai/shop_look)은 지어낸 값으로 가로채 바꿈.
(로그인 쪽 계정 시험은 t7_account.py, AI 답 채점은 apps/server/tests/harness/cases/t8_shop_photo.json)
"""

import json

from e2e_common import WAIT, case, fixture, step
from playwright.sync_api import Page, expect

CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
LOOK = {"vibe": ["밝은", "단정한"], "display": {"type": ["optical"], "material": ["metal"]},
        "gaps": [{"label": "무테 티타늄", "spec": {"rim": ["rimless"], "material": ["ti"]}}], "summary": "금속 테가 많은 진열", "unclear": []}
PHOTOS = ["photos/shop_front.png", "photos/shop_shelf.png", "photos/shop_counter.png"]


def fake_look(page: Page, sent: list) -> None:
    """/ai/shop_look을 지어낸 답으로 바꾸고, 보낸 사진 수를 sent에 모음. 그 밖의 서버 부름은 그대로 둠."""
    def handle(route):
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        sent.append(len(json.loads(route.request.post_data or "{}").get("photos", [])))
        route.fulfill(content_type="application/json", headers=CORS, body=json.dumps({"out": LOOK, "source": "ai"}))
    page.route("**/ai/shop_look", handle)


def open_look(page: Page, base: str):
    page.goto(base + "/?demo#my")
    page.locator("summary", has_text="매장 정보").click()
    page.get_by_role("button", name="매장 사진으로 분위기 읽기").click()
    return page.locator("#ai-dlg")


@case("T8", items=["T8-03"])
def optical_shop_photo_notice(page: Page, base: str):
    """안내와 실제가 같음: 사진 읽기 단추가 눌리면 "준비 중"이라 하지 않고, 꺼져 있으면 "준비 중"만 안내하고 "AI가 채워 드립니다"라 하지 않음 (9절 21)."""
    page.goto(base + "/?demo#my")
    page.locator("summary", has_text="매장 정보").click()
    box = page.locator(".my-upload")
    expect(box).to_be_visible(timeout=WAIT)
    step(page, "내 매장 사진 영역")
    look = page.get_by_role("button", name="매장 사진으로 분위기 읽기")
    if look.count() and look.is_enabled():
        expect(box).not_to_contain_text("준비 중")  # 켜졌으면 준비 중이라 하지 않음
    else:
        expect(box).to_contain_text("준비 중")
        expect(box).not_to_contain_text("채워 드립니다")


@case("T8", items=["T8-01"])
def optical_shop_photo_fill(page: Page, base: str):
    """사진 없이는 막고, 매장 사진 7장을 고르면 6장만 보내고, 분위기·진열·적은 안경 초안이 나오며, 안경원이 [맞아요]를 눌러야 저장됨."""
    sent: list = []
    fake_look(page, sent)
    dlg = open_look(page, base)
    drafts_before = page.locator("#wants-box .wc-st.draft").count()
    dlg.get_by_role("button", name="읽어 보기").click()  # 사진 없이 누르면 막고 안내, 서버를 부르지 않음
    expect(dlg).to_contain_text("사진을 1장 이상 골라 주세요")
    assert sent == []
    dlg.locator("[name=photos]").set_input_files([str(fixture(f)) for f in PHOTOS + PHOTOS[:3] + PHOTOS[:1]])  # 7장
    dlg.get_by_role("button", name="읽어 보기").click()
    expect(dlg).to_contain_text("금속 테가 많은 진열", timeout=WAIT)
    assert sent == [6], f"사진 7장을 골랐을 때 서버로 간 사진 수: {sent}"
    expect(dlg).to_contain_text("분위기: 밝은, 단정한")
    expect(dlg.locator(".wcard")).to_have_count(1)  # 적은 안경 초안 카드
    step(page, "초안")
    expect(dlg).not_to_contain_text("매장 정보에 저장했습니다")  # 확인하기 전에는 저장하지 않음
    assert page.locator("#wants-box .wc-st.draft").count() == drafts_before
    dlg.get_by_role("button", name="맞아요, 저장하기").click()
    expect(dlg).to_contain_text("매장 정보에 저장했습니다", timeout=WAIT)
    step(page, "저장 뒤")
    expect(page.locator("#wants-box .wc-st.draft")).to_have_count(drafts_before + 1)  # 적은 안경은 초안 카드로

