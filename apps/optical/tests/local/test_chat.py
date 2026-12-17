"""안경원 웹: 문의 카드 보내기, 대화·홍보 구역, 읽음 표시 (예시 안경원 ?demo, 지어낸 값만).
실행 (저장소 맨 위에서): python -m pytest apps/optical/tests/local
"""

import datetime

from playwright.sync_api import expect


def tomorrow():
    return (datetime.date.today() + datetime.timedelta(days=1)).isoformat()


def open_ask(page, base):
    page.goto(base + "/?demo#ask/G01")
    expect(page.locator("#ask-form")).to_be_visible()


def test_card_form_has_every_field_and_prefills_area_and_traits(page, base):
    open_ask(page, base)
    form = page.locator("#ask-form")
    for name in ["type", "qty", "want_date", "asap", "area", "ship_to", "purpose", "delivery", "contact_method", "contact", "message"]:
        assert form.locator(f"[name={name}]").count() >= 1, name
    expect(form.locator("[name=area]")).to_have_value("동네 A")  # 회원가입 때 적은 지역
    expect(form.locator("[name=contact]")).to_have_value("010-0000-0000")
    expect(form).to_contain_text("업체 특성")
    assert form.locator("[name=message]").get_attribute("maxlength") == "240"
    assert not page.errors, page.errors


def test_card_form_blocks_bad_input_with_a_reason(page, base):
    open_ask(page, base)
    form = page.locator("#ask-form")
    submit = form.locator("[type=submit]")
    form.locator("[name=qty]").fill("0")
    submit.click()
    expect(page.locator("#ask-err")).to_contain_text("개수")
    form.locator("[name=qty]").fill("2")
    submit.click()
    expect(page.locator("#ask-err")).to_contain_text("날짜")  # 날짜도 '빠를수록 좋음'도 안 고름
    form.locator("[name=want_date]").evaluate("e => { e.min = ''; e.value = '2020-01-01'; }")
    submit.click()
    expect(page.locator("#ask-err")).to_contain_text("오늘 이후")
    form.locator("[name=want_date]").fill(tomorrow())
    form.locator("[name=ship_to]").fill("동네 A")
    form.locator("[name=purpose][value=display]").check()
    form.locator("[name=contact]").fill("")
    submit.click()
    expect(page.locator("#ask-err")).to_contain_text("연락처")


def test_valid_card_sends_and_shows_done(page, base):
    open_ask(page, base)
    form = page.locator("#ask-form")
    form.locator("[name=qty]").fill("2")
    form.locator("[name=want_date]").fill(tomorrow())
    form.locator("[name=ship_to]").fill("동네 A 예시로 1")
    form.locator("[name=purpose][value=display]").check()
    form.locator("[name=message]").fill("납기가 어떻게 되나요?")
    form.locator("[type=submit]").click()
    expect(page.locator(".empty h2")).to_have_text("문의를 보냈습니다")
    expect(page.get_by_role("link", name="보낸 문의 보기")).to_be_visible()  # 예시 안경은 보낸 문의 탭으로 (O3)


def test_asap_replaces_date(page, base):
    open_ask(page, base)
    form = page.locator("#ask-form")
    form.locator("[name=asap]").check()
    form.locator("[name=ship_to]").fill("동네 A 예시로 1")
    form.locator("[name=purpose][value=review]").check()
    form.locator("[type=submit]").click()
    expect(page.locator(".empty h2")).to_have_text("문의를 보냈습니다")


def test_validate_card_pure_rules(page, base):
    open_ask(page, base)
    r = page.evaluate("""() => {
      const x = { id: 'G01', name: 'A' }, ok = { type: 'sample', qty: '2', want_date: '2099-01-01', contact_method: 'sms', contact: '010', product_id: 'G01', item: 'A', ship_to: '대구', purpose: 'display' };
      return [validateCard({ ...ok, type: 'x' }, x).field, validateCard({ ...ok, qty: '1.5' }, x).field, validateCard({ ...ok, qty: '10001' }, x).field,
              validateCard({ ...ok, message: 'a'.repeat(241) }, x).field, validateCard({ ...ok, contact: 'a'.repeat(81) }, x).field,
              validateCard({ ...ok, contact_method: 'fax' }, x).field, validateCard({ ...ok, product_id: '' }, x).error ? 'noid' : '', !!validateCard(ok, x).card];
    }""")
    assert r == ["type", "qty", "qty", "message", "contact", "contact_method", "noid", True]


def open_inbox(page, base, tab):
    page.goto(base + f"/?demo#inbox?tab={tab}")
    expect(page.locator(".ib-tabs")).to_be_visible()


def test_tabs_split_talk_and_promo_with_counts(page, base):
    open_inbox(page, base, "talk")
    tabs = page.locator(".ib-tab")
    assert [t.inner_text().split("\n")[0] for t in tabs.all()] == ["받은 제안", "대화", "홍보", "보낸 문의"]
    expect(page.locator(".ib-tab", has_text="대화").locator("b")).to_have_text("1")  # 홍보 1통은 따로 셈
    expect(page.locator(".ib-tab", has_text="홍보").locator("b")).to_have_text("1")


def test_talk_shows_card_not_promo_and_marks_read_when_opened(page, base):
    open_inbox(page, base, "talk")
    page.locator(".ct-room").first.click()
    expect(page.locator(".ct-card").first).to_contain_text("[샘플 문의] 예시 모델 D · C1")
    expect(page.locator(".ct-card").first).to_contain_text("2개")
    expect(page.locator(".ct-card").first).to_contain_text("12/24")
    expect(page.locator(".ct-thread")).not_to_contain_text("겨울 신제품")  # 홍보는 홍보 구역에만
    expect(page.locator(".ct-room em")).to_have_count(0)  # 대화를 열었으니 안 읽은 표시가 사라짐 (홍보는 아직)
    expect(page.locator(".ib-tab", has_text="홍보").locator("b")).to_have_text("1")


def test_reply_text_is_escaped_and_marks_unread(page, base):
    open_inbox(page, base, "talk")
    page.locator(".ct-room").first.click()
    page.fill("#ct-text", '<img src=x onerror="window.__x=1">')
    page.locator(".ct-form [type=submit]").click()
    mine = page.locator(".ct-m.me").last
    expect(mine).to_contain_text('<img src=x onerror="window.__x=1">')
    expect(mine.locator(".ct-read")).to_have_text("안읽음")
    assert page.evaluate("window.__x") is None


def test_promo_html_runs_only_inside_sandbox_and_open_marks_read(page, base):
    open_inbox(page, base, "promo")
    expect(page.locator(".ct-promo.new")).to_have_count(1)
    page.locator(".ct-ph").first.click()
    frame = page.locator(".ct-pbody iframe")
    expect(frame).to_be_visible()
    assert frame.get_attribute("sandbox") == ""  # 스크립트·이동 모두 막힘
    assert page.evaluate("window.top.__x") is None
    expect(page.locator(".ct-promo.new")).to_have_count(0)  # 열어 보았으니 읽음
    expect(page.locator(".ib-tab", has_text="홍보").locator("b")).to_have_text("0")
    expect(page.locator(".ct-pbody")).to_contain_text("catalog.pdf")
    assert not page.errors, page.errors


def test_sample_needs_address_purpose_and_limits_count(page, base):
    open_ask(page, base)
    r = page.evaluate("""() => {
      const x = { id: 'G01', name: 'A' }, ok = { type: 'sample', qty: '2', want_date: '2099-01-01', contact_method: 'sms', contact: '010', product_id: 'G01', item: 'A', ship_to: '대구', purpose: 'display', colors: ['검정', '갈색'] };
      const order = { ...ok, type: 'order', qty: '500', ship_to: '', purpose: '' };
      return [validateCard({ ...ok, qty: '11' }, x).field, validateCard({ ...ok, ship_to: '  ' }, x).field, validateCard({ ...ok, purpose: 'gift' }, x).field,
              validateCard({ ...ok, colors: Array.from({ length: 9 }, (_, i) => 'c' + i) }, x).field, validateCard({ ...ok, ship_to: '가'.repeat(121) }, x).field,
              !!validateCard(order, x).card, validateCard(ok, x).card.color, validateCard(ok, x).body, validateCard({ ...ok, message: '납기?' }, x).question,
              validateCard({ ...ok, colors: undefined, color: '검정, 검정 ,갈색' }, x).card.colors.length];
    }""")
    assert r == ["qty", "ship_to", "purpose", "color", "ship_to", True, "검정, 갈색", "[샘플 문의] A · 검정, 갈색 샘플 2개", "납기?", 2]


def test_sample_only_fields_hide_for_other_types(page, base):
    open_ask(page, base)
    form = page.locator("#ask-form")
    expect(form.locator("[name=ship_to]")).to_be_visible()
    expect(form.locator("[name=purpose]").first).to_be_visible()
    form.locator("[name=type][value=order]").check()
    expect(form.locator("[name=ship_to]")).to_be_hidden()
    expect(form.locator("[name=purpose]").first).to_be_hidden()
    form.locator("[name=qty]").fill("500")  # 본 주문은 수량 500장도 됨
    form.locator("[name=asap]").check()
    form.locator("[type=submit]").click()
    expect(page.locator(".empty h2")).to_have_text("문의를 보냈습니다")


def test_sample_form_blocks_missing_address_and_purpose(page, base):
    open_ask(page, base)
    form = page.locator("#ask-form")
    form.locator("[name=asap]").check()
    form.locator("[name=ship_to]").fill("")
    form.locator("[type=submit]").click()
    expect(page.locator("#ask-err")).to_contain_text("주소")
    form.locator("[name=ship_to]").fill("동네 A")
    form.locator("[type=submit]").click()
    expect(page.locator("#ask-err")).to_contain_text("용도")
    form.locator("[name=qty]").fill("11")
    form.locator("[type=submit]").click()
    expect(page.locator("#ask-err")).to_contain_text("샘플 개수")


def test_talk_card_shows_sample_fields_and_question_as_separate_message(page, base):
    open_inbox(page, base, "talk")
    page.locator(".ct-room").first.click()
    card = page.locator(".ct-card").first
    for t in ["샘플 개수", "2개", "동네 A 예시로 1, 1층", "진열용", "업체 위치"]:
        expect(card).to_contain_text(t)
    expect(card).not_to_contain_text("문구")
    expect(page.locator(".ct-m.me .ct-text").first).to_have_text("납기가 어떻게 되나요?")


def test_talk_shows_quote_doc_from_brand_with_total_and_promo(page, base):
    open_inbox(page, base, "talk")
    page.locator(".ct-room").first.click()
    doc = page.locator(".ct-doc").first
    for t in ["[견적서] 예시 모델 D · C1", "50장", "12,000원", "600,000원", "주문 후 14일", "2027-01-15까지", "선입금 30%", "동네 A 예시로 1, 1층"]:
        expect(doc).to_contain_text(t)
    expect(doc.locator(".ct-promo-line")).to_have_text("12월 한정 5% 할인")
    expect(page.locator(".ct-m.you .ct-doc")).to_have_count(1)  # 브랜드가 보낸 쪽(왼쪽)에 보임
    expect(page.locator(".ct-thread")).not_to_contain_text("겨울 신제품")


def test_quote_doc_text_is_escaped_and_confirm_has_own_name(page, base):
    open_inbox(page, base, "talk")
    page.locator(".ct-room").first.click()
    page.evaluate("""() => { CT.msgs[CT.open].push({ id: 'x2', sender_role: 'maker', kind: 'quote', body: '', files: [], created_at: new Date().toISOString(), read_at: null,
      payload: { doc: 'confirm', type: 'sample', item: '<img src=x onerror=window.__x=1>', qty: 2, terms: '<b>굵게</b>', promo: '<script>window.__y=1</script>' } }); paintMall(); }""")
    last = page.locator(".ct-doc").last
    expect(last).to_contain_text("[확인서] <img src=x")
    expect(last).to_contain_text("2개")
    assert last.locator(".ct-total").count() == 0  # 샘플 확인서는 금액이 없음
    assert page.evaluate("() => !window.__x && !window.__y")


def open_quote_room(page, base):
    open_inbox(page, base, "talk")
    page.locator(".ct-room").first.click()
    expect(page.locator(".ct-doc").first).to_be_visible()


def test_shop_accepts_quote_and_sees_my_answer(page, base):
    open_quote_room(page, base)
    page.get_by_role("button", name="수락").click()
    expect(page.locator(".ct-qreply")).to_contain_text("내 답: 수락")
    expect(page.locator(".ct-m.me .ct-text").last).to_contain_text("견적서 수락")
    assert page.get_by_role("button", name="수락").count() == 0  # 답한 뒤에는 버튼이 사라짐


def test_shop_revise_needs_note_then_sends(page, base):
    open_quote_room(page, base)
    page.get_by_role("button", name="수정 요청", exact=True).click()
    form = page.locator("[data-ct-qr]")
    form.get_by_role("button", name="수정 요청 보내기").click()
    expect(page.locator(".error")).to_contain_text("내용을 적어")
    form.locator("[name=note]").fill("단가를 11,000원으로 부탁드립니다")
    form.get_by_role("button", name="수정 요청 보내기").click()
    expect(page.locator(".ct-qreply")).to_contain_text("수정 요청 · 단가를 11,000원으로 부탁드립니다")


def test_shop_declines_and_confirm_doc_has_no_answer_buttons(page, base):
    open_quote_room(page, base)
    page.get_by_role("button", name="거절").click()
    expect(page.locator(".ct-qreply")).to_contain_text("내 답: 거절")
    page.evaluate("""() => { CT.msgs[CT.open].push({ id: 'x9', sender_role: 'maker', kind: 'quote', body: '', files: [], created_at: new Date().toISOString(), read_at: null,
      payload: { doc: 'confirm', type: 'order', item: '예시 모델 D', qty: 5, total: 60000 } }); paintMall(); }""")
    assert page.locator(".ct-doc[data-doc=confirm] ~ .ct-qacts").count() == 0
    assert page.locator("[data-ct=qr]").count() == 0
