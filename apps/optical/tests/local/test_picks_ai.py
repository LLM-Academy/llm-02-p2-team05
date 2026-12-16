"""③ 맞춤 추천 > 찾는 안경 카드별 AI 추천: 입력이 바뀔 때와 [다시 추천]에서만 부르고, 그 사이는 저장본. 서버 답은 가짜."""

import json

from playwright.sync_api import expect

CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}


def serve(page, outs, calls):
    """outs: 차례로 돌려줄 {status, out, source}. 마지막 것을 되풀이."""
    def h(route):
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        calls.append(json.loads(route.request.post_data))
        o = outs[min(len(calls), len(outs)) - 1]
        route.fulfill(status=o.get("status", 200), content_type="application/json", headers=CORS, body=json.dumps({"out": o.get("out", {}), "source": o.get("source", "ai")}))
    page.route("**/ai/shop_picks", h)


def answer(item_id, reason, want_ids=("d1", "d2")):
    first = {"want_id": want_ids[0], "picks": [{"id": item_id, "reason": reason, "evidence": [{"id": item_id, "name": "예시 모델", "key": "weight", "text": "무게 14g"}], "unknown": ""}], "none_reason": ""}
    rest = [{"want_id": w, "picks": [], "none_reason": "맞는 안경이 아직 없습니다."} for w in want_ids[1:]]
    return {"by_want": [first, *rest], "checked": True}


def open_picks(page, base):
    page.goto(base + "/?demo#picks")
    expect(page.locator("#card-picks-sec")).to_be_visible()


def test_cards_get_picks_and_reasons_with_evidence(page, base):
    calls = []
    serve(page, [{"out": answer("G03", "예시 모델 C의 무게가 14g이라 가볍습니다.")}], calls)
    open_picks(page, base)
    sec = page.locator("#card-picks")
    expect(sec.locator(".cp-want")).to_have_count(2)  # 켜진 세부 카드 2장
    expect(sec.locator(".cp-want").first).to_contain_text("가벼운 티타늄 반무테")
    expect(sec.locator(".cp-want").first).to_contain_text("예시 모델 C의 무게가 14g이라 가볍습니다.")
    expect(sec.locator(".cp-want").first.locator(".proof")).to_contain_text("무게 14g")
    expect(sec.locator(".cp-want").nth(1)).to_contain_text("맞는 안경이 아직 없습니다.")
    expect(sec).to_contain_text("검수 AI가 이유를 한 번 더 확인했습니다")
    assert len(calls) == 1
    body = calls[0]
    assert [w["id"] for w in body["wants"]] == ["d1", "d2"] and body["wants"][0]["spec"]["price"] == "high"  # 전체 조건을 물려받아 보냄
    assert not any(k in json.dumps(body, ensure_ascii=False) for k in ("shopName", "phone", "person"))
    assert not page.errors, page.errors


def test_saved_copy_is_shown_without_calling_ai_again(page, base):
    calls = []
    serve(page, [{"out": answer("G03", "저장된 이유입니다 14g")}], calls)
    open_picks(page, base)
    expect(page.locator("#card-picks .cp-want").first).to_contain_text("저장된 이유")
    page.evaluate("location.hash = '#home'")
    page.evaluate("location.hash = '#picks'")
    expect(page.locator("#card-picks .cp-want").first).to_contain_text("저장된 이유")
    assert len(calls) == 1  # 입력이 같으면 저장본


def test_ai_runs_again_when_card_changes_and_on_button(page, base):
    calls = []
    serve(page, [{"out": answer("G03", "처음 이유 14g")}, {"out": answer("G04", "고친 뒤 이유 15g", ("d2",))}, {"out": answer("G04", "다시 추천 이유 15g", ("d2",))}], calls)
    open_picks(page, base)
    expect(page.locator("#card-picks")).to_contain_text("처음 이유")
    page.evaluate("location.hash = '#my'")
    first = page.locator("#wants-box .wcard").first
    first.get_by_role("button", name="끄기").click()  # 카드가 바뀜
    expect(first).to_have_class("wcard is-off")
    page.evaluate("location.hash = '#picks'")
    expect(page.locator("#card-picks")).to_contain_text("고친 뒤 이유")
    assert len(calls) == 2
    page.get_by_role("button", name="다시 추천").click()
    expect(page.locator("#card-picks")).to_contain_text("다시 추천 이유")
    assert len(calls) == 3


def test_failure_shows_saved_copy_then_message(page, base):
    calls = []
    serve(page, [{"out": answer("G03", "저장해 둔 이유 14g")}, {"status": 502}], calls)
    open_picks(page, base)
    expect(page.locator("#card-picks")).to_contain_text("저장해 둔 이유")
    page.get_by_role("button", name="다시 추천").click()
    expect(page.locator("#card-picks")).to_contain_text("저장해 둔 추천을 보여 드립니다")
    expect(page.locator("#card-picks")).to_contain_text("저장해 둔 이유")


def test_fallback_source_is_labeled(page, base):
    serve(page, [{"out": answer("G03", "카드 조건에 맞는 무게 14g입니다."), "source": "fallback"}], [])
    open_picks(page, base)
    expect(page.locator("#card-picks")).to_contain_text("카드 조건으로 거른 목록")
    expect(page.locator("#card-picks")).not_to_contain_text("검수 AI")
