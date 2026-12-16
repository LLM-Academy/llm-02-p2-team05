"""② 안경원 AI 도우미: 말로(B4), 사진으로(B7), 매장 사진(B1), 자료·글(B2), 소개글(B3). 서버 답은 지어낸 값으로 가로채 바꾼다 (실제 AI 호출 없음)."""

import json

from playwright.sync_api import expect

def _png():
    """8x8 빨간 PNG (지어낸 그림)."""
    import struct, zlib
    raw = b"".join(b"\x00" + b"\xff\x00\x00" * 8 for _ in range(8))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 8, 8, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


PNG = _png()


def answer(page, name, out, source="ai", status=200, calls=None):
    def h(route):
        if calls is not None:
            calls.append(route.request.post_data or "")
        route.fulfill(status=status, content_type="application/json", headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*"},
                      body=json.dumps({"out": out, "source": source}))
    page.route(f"**/ai/{name}", lambda r: r.fulfill(status=204, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}) if r.request.method == "OPTIONS" else h(r))


def open_my(page, base):
    page.goto(base + "/?demo#my")
    expect(page.locator("#wants-box .wcard").first).to_be_visible()


TALK = {"overall": {"story": "중장년 손님이 많아요", "spec": {"ages": ["middle"]}, "note": ""},
        "cards": [{"match_card_id": "", "label": "가벼운 금속 라운드", "spec": {"shape": ["round"], "material": ["ti"]}, "priority": 1, "note": ""},
                  {"match_card_id": "d2", "label": "투명 뿔테", "spec": {"color": ["clear"]}, "priority": None, "note": ""}],
        "question": ""}


def test_talk_accept_one_and_keep_rest_as_draft(page, base):
    calls = []
    answer(page, "wishes_chat", TALK, calls=calls)
    open_my(page, base)
    page.get_by_role("button", name="+ 말로 알려 주기").click()
    dlg = page.locator("#ai-dlg")
    dlg.locator("[name=talk]").fill("중장년 손님이 많고 가벼운 금속 라운드를 찾아요")
    dlg.get_by_role("button", name="읽어 보기").click()
    expect(dlg.locator(".wcard")).to_have_count(2)
    assert "금속 라운드" in calls[0] and "wishes_chat" not in calls[0]
    dlg.locator(".wcard").first.get_by_role("button", name="맞아요").click()
    expect(page.locator("#wants-box .wcard")).to_have_count(3)  # 데모 2장 + 새 카드
    dlg.get_by_role("button", name="나머지는 초안으로 두기").click()
    expect(dlg.locator(".wcard .wc-st")).to_have_count(2)
    page.get_by_role("button", name="닫기").last.click()
    assert page.locator("#wants-box .wc-st.draft").count() == 0  # 겹치는 카드(d2)는 새 카드가 아니라 기존 카드를 고침
    assert not page.errors, page.errors


def test_talk_asks_follow_up_max_twice(page, base):
    asks = {"overall": {"story": "", "spec": {}, "note": ""}, "cards": [], "question": "안경테인가요, 선글라스인가요?"}
    answer(page, "wishes_chat", asks)
    open_my(page, base)
    page.get_by_role("button", name="+ 말로 알려 주기").click()
    dlg = page.locator("#ai-dlg")
    dlg.locator("[name=talk]").fill("요즘 이런 게 잘 나가요")
    dlg.get_by_role("button", name="읽어 보기").click()
    expect(dlg.locator("[name=ans]")).to_be_visible()
    dlg.locator("[name=ans]").fill("안경테")
    dlg.get_by_role("button", name="답하고 다시 읽기").click()
    expect(dlg.locator(".ai-asked li")).to_have_count(1)
    dlg.locator("[name=ans]").fill("라운드")
    dlg.get_by_role("button", name="답하고 다시 읽기").click()
    expect(dlg.locator(".ai-asked li")).to_have_count(2)
    expect(dlg.locator("[name=ans]")).to_have_count(0)  # 세 번째 질문은 없음


def test_talk_failure_says_so_and_saves_nothing(page, base):
    answer(page, "wishes_chat", {}, status=502)
    open_my(page, base)
    page.get_by_role("button", name="+ 말로 알려 주기").click()
    dlg = page.locator("#ai-dlg")
    dlg.locator("[name=talk]").fill("가벼운 안경이요")
    dlg.get_by_role("button", name="읽어 보기").click()
    expect(dlg.locator("#ai-err")).to_contain_text("답하지 못했습니다")
    assert page.locator("#wants-box .wcard").count() == 2


def test_photo_makes_one_card_after_confirm(page, base, tmp_path):
    answer(page, "want_photo", {"card": {"label": "투명 뿔테 라운드", "spec": {"shape": ["round"], "color": ["clear"]}, "note": ""}, "visual": {"shape": "round"}, "unclear": ["소재"]})
    open_my(page, base)
    pic = tmp_path / "a.png"
    pic.write_bytes(PNG)
    page.get_by_role("button", name="+ 사진으로").click()
    dlg = page.locator("#ai-dlg")
    expect(dlg).to_contain_text("위치 정보를 지웁니다")
    dlg.locator("[name=photos]").set_input_files(str(pic))
    dlg.get_by_role("button", name="읽어 보기").click()
    expect(dlg.locator(".wcard")).to_contain_text("투명 뿔테 라운드")
    expect(dlg).to_contain_text("잘 안 보여 비워 둔 것: 소재")
    dlg.get_by_role("button", name="맞아요").click()
    expect(page.locator("#wants-box .wcard")).to_have_count(3)
    expect(page.locator("#wants-box .wcard").last).to_contain_text("투명 뿔테 라운드")


def test_photo_sent_without_exif_and_resized(page, base, tmp_path):
    calls = []
    answer(page, "want_photo", {"card": None, "visual": {}, "unclear": []}, calls=calls)
    open_my(page, base)
    pic = tmp_path / "a.png"
    pic.write_bytes(PNG)
    page.get_by_role("button", name="+ 사진으로").click()
    page.locator("#ai-dlg [name=photos]").set_input_files(str(pic))
    page.locator("#ai-dlg").get_by_role("button", name="읽어 보기").click()
    expect(page.locator("#ai-dlg")).to_contain_text("안경이 잘 보이지 않아")
    sent = json.loads(calls[0])["photos"][0]
    import base64
    raw = base64.b64decode(sent)
    assert raw[:2] == b"\xff\xd8" and b"Exif" not in raw  # 다시 그린 JPEG, 위치 정보 없음


def test_store_photos_confirm_saves_and_gaps_become_drafts(page, base, tmp_path):
    answer(page, "shop_look", {"vibe": ["차분함"], "display": {"material": ["ti"]}, "gaps": [{"label": "선글라스", "spec": {"type": ["sun"]}}], "summary": "금속 테가 많은 진열", "unclear": []})
    open_my(page, base)
    pic = tmp_path / "a.png"
    pic.write_bytes(PNG)
    page.locator("summary", has_text="매장 정보").click()
    page.get_by_role("button", name="매장 사진으로 분위기 읽기").click()
    dlg = page.locator("#ai-dlg")
    dlg.locator("[name=photos]").set_input_files(str(pic))
    dlg.get_by_role("button", name="읽어 보기").click()
    expect(dlg).to_contain_text("금속 테가 많은 진열")
    dlg.get_by_role("button", name="맞아요, 저장하기").click()
    expect(dlg).to_contain_text("매장 정보에 저장했습니다")
    expect(page.locator("#wants-box .wc-st.draft")).to_have_count(1)  # 적은 안경은 초안 카드로


def test_read_fills_form_but_does_not_save(page, base, tmp_path):
    out = {"area": "대구 북구", "ages": ["middle"], "price": "mid", "style": ["fit"], "found": [{"key": "area", "value": "대구 북구", "quote": "대구 북구에서 15년째", "sure": True}]}
    answer(page, "shop_read", out)
    open_my(page, base)
    page.locator("summary", has_text="매장 정보").click()
    page.locator("summary", has_text="글을 붙여 넣기").click()
    page.locator("#ai-paste").fill("대구 북구에서 15년째 안경원을 합니다. 중장년 손님이 많아요.")
    page.get_by_role("button", name="글 읽기").click()
    dlg = page.locator("#ai-dlg")
    expect(dlg).to_contain_text("대구 북구에서 15년째")
    dlg.get_by_role("button", name="맞아요, 폼에 채우기").click()
    assert page.locator("#my-form [name=area]").input_value() == "대구 북구"
    expect(page.locator("#my-form input[name=price][value=mid]")).to_be_checked()
    expect(page.locator("#my-form input[name=ages][value=middle]")).to_be_checked()


def test_intro_draft_fills_only_after_yes(page, base):
    answer(page, "intro_draft", {"intro": "중장년 손님이 편하게 쓰는 가벼운 안경을 찾습니다."})
    open_my(page, base)
    page.locator("summary", has_text="매장 정보").click()
    page.locator("button", has_text="세부 정보 수정").click()  # 세부 정보 창이 열림
    before = page.locator("#my-form [name=intro]").input_value()
    page.get_by_role("button", name="AI 초안 만들기").click()
    dlg = page.locator("#ai-dlg")
    expect(dlg.locator(".ai-intro")).to_contain_text("가벼운 안경")
    assert page.locator("#my-form [name=intro]").input_value() == before  # 아직 칸은 그대로
    dlg.get_by_role("button", name="맞아요").click()
    assert "가벼운 안경" in page.locator("#my-form [name=intro]").input_value()
