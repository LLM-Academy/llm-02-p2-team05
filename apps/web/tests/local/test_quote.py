"""브랜드 웹: 견적서·확정서 작성 → 미리보기 → 보내기 (예시 화면 ?screen=asks, 지어낸 값만).
실행 (저장소 맨 위에서): python -m pytest apps/web/tests/local/test_quote.py
"""

from playwright.sync_api import expect


def open_room(page, base, n):  # n번째 대화방 (0: 샘플 문의 방, 1: 가격·조건 확인 방)
    page.goto(base + "/?screen=asks")
    page.locator(".ch-row").nth(n).click()
    expect(page.locator(".ch-card").first).to_be_visible()


def test_quote_is_prefilled_previewed_then_sent(page, base):
    open_room(page, base, 1)  # 가격·조건 확인 10장
    page.get_by_role("button", name="견적서 보내기").click()
    form = page.locator("[data-qd-form]")
    expect(form).to_contain_text("무영 B-12")
    expect(form).to_contain_text("10장")  # 카드에서 자동으로 채움
    expect(form.locator("[name=unit_price]")).to_have_value("10000")  # 지난 견적서 단가
    expect(page.locator("[data-qd-total]")).to_have_text("100,000원")
    form.locator("[name=unit_price]").fill("9500")
    expect(page.locator("[data-qd-total]")).to_have_text("95,000원")  # 칠 때 총액이 바로 바뀜
    form.locator("[name=promo]").fill("12월 한정 5% 할인")
    form.get_by_role("button", name="미리보기").click()
    preview = page.locator("[data-qd-step=preview]")
    expect(preview).to_contain_text("안경원에 보냅니다")
    expect(preview).to_contain_text("[견적서] 무영 B-12")
    expect(preview).to_contain_text("12월 한정 5% 할인")
    expect(preview).to_contain_text("95,000원")
    assert page.locator(".ch-m.me .ch-doc").count() == 0  # 아직 보내지 않음
    preview.get_by_role("button", name="수정").click()
    expect(page.locator("[data-qd-form] [name=unit_price]")).to_have_value("9500")  # 수정해도 값이 남음
    page.locator("[data-qd-form]").get_by_role("button", name="미리보기").click()
    page.locator("[data-qd=send]").click()
    doc = page.locator(".ch-m.me .ch-doc").last
    expect(doc).to_contain_text("[견적서] 무영 B-12")
    expect(doc).to_contain_text("95,000원")
    expect(doc.locator(".ch-promo-line")).to_have_text("12월 한정 5% 할인")
    expect(page.locator(".ch-sent")).to_contain_text("견적서 1회")
    assert page.locator("[data-qd-form]").count() == 0


def test_quote_blocks_bad_values_with_a_reason(page, base):
    open_room(page, base, 1)
    page.get_by_role("button", name="견적서 보내기").click()
    form = page.locator("[data-qd-form]")
    form.locator("[name=unit_price]").fill("")
    form.get_by_role("button", name="미리보기").click()
    expect(form.locator(".error")).to_contain_text("단가")
    form.locator("[name=unit_price]").fill("1000")
    form.locator("[name=lead_days]").fill("400")
    form.get_by_role("button", name="미리보기").click()
    expect(form.locator(".error")).to_contain_text("납기")
    form.locator("[name=lead_days]").fill("14")
    form.locator("[name=valid_until]").fill("2020-01-01")
    form.get_by_role("button", name="미리보기").click()
    expect(form.locator(".error")).to_contain_text("유효기간")
    assert page.locator("[data-qd-step=preview]").count() == 0
    form.get_by_role("button", name="취소").click()
    assert page.locator("[data-qd-form]").count() == 0


def test_sample_has_no_quote_but_confirm_note_after_won_without_price(page, base):
    open_room(page, base, 0)  # 샘플 2개
    assert page.get_by_role("button", name="견적서 보내기").count() == 0
    deal = page.locator("form.ch-deal")
    deal.get_by_role("button", name="성사 표시").click()
    expect(page.locator("[data-qd-form]")).to_contain_text("확인서")  # 성사 표시 뒤 초안이 바로 열림
    expect(page.locator("[data-qd-form]")).to_contain_text("2개")
    page.locator("[data-qd-form]").get_by_role("button", name="미리보기").click()  # 샘플은 단가 없이도 됨
    page.locator("[data-qd=send]").click()
    doc = page.locator(".ch-m.me .ch-doc").last
    expect(doc).to_contain_text("[확인서] 무영 M-07")
    expect(doc).to_contain_text("2개")
    assert doc.locator(".ch-total").count() == 0  # 금액 없음


def test_confirm_uses_won_qty_and_amount(page, base):
    open_room(page, base, 1)
    form = page.locator("form.ch-deal")
    form.locator("[name=qty]").fill("12")
    form.locator("[name=amount]").fill("108000")
    form.get_by_role("button", name="성사 표시").click()
    qd = page.locator("[data-qd-form]")
    expect(qd).to_contain_text("확정서")
    expect(qd).to_contain_text("12장 (성사 수량)")
    expect(qd).to_contain_text("108,000원")  # 성사 표시의 금액이 총액
    qd.get_by_role("button", name="미리보기").click()  # 금액이 있으면 단가 없이도 됨
    page.locator("[data-qd=send]").click()
    doc = page.locator(".ch-m.me .ch-doc").last
    expect(doc).to_contain_text("[확정서] 무영 B-12")
    expect(doc).to_contain_text("확정 금액")
    expect(doc).to_contain_text("108,000원")
    expect(page.locator(".ch-sent")).to_contain_text("확정서 1회")


def test_confirm_needs_price_when_no_amount(page, base):
    open_room(page, base, 1)
    form = page.locator("form.ch-deal")
    form.get_by_role("button", name="성사 표시").click()  # 금액을 안 적음 (본 주문·가격 확인은 단가가 있어야 함)
    qd = page.locator("[data-qd-form]")
    qd.locator("[name=unit_price]").fill("")
    qd.get_by_role("button", name="미리보기").click()
    expect(qd.locator(".error")).to_contain_text("단가")
    qd.locator("[name=unit_price]").fill("9000")
    expect(page.locator("[data-qd-total]")).to_have_text("90,000원")


def test_doc_text_is_escaped(page, base):
    open_room(page, base, 1)
    page.evaluate("""() => { CH.msgs[CH.open].push({ id: 'x1', sender_role: 'maker', kind: 'quote', body: '', files: [], created_at: new Date().toISOString(), read_at: null,
      payload: { doc: 'quote', card_id: 'zz', type: 'order', item: '<img src=x onerror=window.__x=1>', qty: 1, unit_price: 1, total: 1, terms: '<b>굵게</b>', promo: '<script>window.__y=1</script>' } }); paintMarket(); }""")
    expect(page.locator(".ch-doc").last).to_contain_text("<img src=x")
    assert page.evaluate("() => !window.__x && !window.__y")
    assert not page.errors, page.errors


def test_card_shows_shop_name_and_person(page, base):
    open_room(page, base, 0)
    card = page.locator(".ch-card").first
    expect(card).to_contain_text("안경원")
    expect(card).to_contain_text("담빛안경원 · 담당 홍길동")


def test_brand_sees_shop_answer_under_quote_and_in_talk(page, base):
    open_room(page, base, 1)
    page.evaluate("""() => { const q = { id: 'qq1', sender_role: 'maker', kind: 'quote', body: '', files: [], created_at: new Date().toISOString(), read_at: null,
        payload: { doc: 'quote', type: 'terms', item: '무영 B-12', qty: 10, unit_price: 10000, total: 100000 } };
      CH.msgs[CH.open].push(q, { id: 'qr1', sender_role: 'shop', kind: 'quote_reply', body: '', files: [], created_at: new Date().toISOString(), read_at: null,
        payload: { quote_id: 'qq1', action: 'revise', note: '<b>단가 11,000원</b>', item: '무영 B-12' } }); paintMarket(); }""")
    expect(page.locator(".ch-qreply")).to_contain_text("안경원 답: 수정 요청")
    expect(page.locator(".ch-qreply")).to_contain_text("<b>단가 11,000원</b>")  # 글자 그대로 (태그로 해석 안 됨)
    expect(page.locator(".ch-m.you .ch-text").last).to_contain_text("견적서 수정 요청")
