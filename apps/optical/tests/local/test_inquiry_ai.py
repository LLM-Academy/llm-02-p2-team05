"""④ 샘플 문의 쓰기 > AI 초안 만들기. 서버 답은 가짜. 초안만 채우고 보내지 않는다."""

import json

from playwright.sync_api import expect

CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}


def serve(page, out, calls, status=200):
    def h(route):
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        calls.append(json.loads(route.request.post_data))
        route.fulfill(status=status, content_type="application/json", headers=CORS, body=json.dumps({"out": out, "source": "ai"}))
    page.route("**/ai/inquiry_draft", h)


def open_ask(page, base):
    page.goto(base + "/?demo#ask/G01")
    expect(page.locator("#ask-form")).to_be_visible()


GOOD = {"picks": [{"product_id": "G01", "color": "C2", "why": "가벼운 티타늄"}], "message": "안녕하세요. 중장년 손님이 많은 안경원입니다. 샘플을 받아 보고 싶습니다.", "missing": ["납기"]}


def test_draft_fills_message_and_color_but_does_not_send(page, base):
    calls = []
    serve(page, GOOD, calls)
    open_ask(page, base)
    page.get_by_role("button", name="AI 초안 만들기").click()
    expect(page.locator("#ask-form [name=message]")).to_have_value(GOOD["message"])
    expect(page.locator("#iq-msg")).to_contain_text("읽고 고쳐서 보내 주세요")
    expect(page.locator("#iq-msg")).to_contain_text("납기")
    assert len(calls) == 1 and calls[0]["target"]["products"][0]["id"] == "G01"
    assert all(p["id"] != "G01" for p in calls[0]["target"]["products"][1:])  # 같은 브랜드의 다른 안경만 더함
    assert not any(k in json.dumps(calls[0], ensure_ascii=False) for k in ("shopName", "phone", "person"))
    expect(page.locator("#ask-form")).to_be_visible()  # 보내지 않았으니 문의 화면 그대로
    assert not page.errors, page.errors


def test_existing_text_is_kept_unless_confirmed(page, base):
    serve(page, GOOD, [])
    open_ask(page, base)
    page.locator("#ask-form [name=message]").fill("내가 쓰던 글")
    page.once("dialog", lambda d: d.dismiss())
    page.get_by_role("button", name="AI 초안 만들기").click()
    expect(page.locator("#ask-form [name=message]")).to_have_value("내가 쓰던 글")
    page.once("dialog", lambda d: d.accept())
    page.get_by_role("button", name="AI 초안 만들기").click()
    expect(page.locator("#ask-form [name=message]")).to_have_value(GOOD["message"])


def test_empty_or_failed_draft_says_so_and_keeps_form(page, base):
    serve(page, {"picks": [], "message": "", "missing": []}, [])
    open_ask(page, base)
    page.get_by_role("button", name="AI 초안 만들기").click()
    expect(page.locator("#iq-msg")).to_contain_text("직접 적어 주세요")
    expect(page.locator("#ask-form [name=message]")).to_have_value("")
