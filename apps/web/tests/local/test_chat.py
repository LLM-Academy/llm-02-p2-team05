"""브랜드 웹: 받은 문의 카드·대화방, 홍보 결과 대시보드, 홍보 보내기 (예시 화면 ?screen=asks, 지어낸 값만).
실행 (저장소 맨 위에서): python -m pytest apps/web/tests/local
"""

from playwright.sync_api import expect


def open_asks(page, base):
    page.goto(base + "/?screen=asks")
    expect(page.locator(".ch-row").first).to_be_visible()


def open_promo(page, base):  # 내 작업실 > 안경원 소통 > 홍보 결과
    page.goto(base + "/?screen=list")
    page.locator('[data-wv="talk"]').first.click()
    page.locator("[data-talk=promo]").click()
    expect(page.locator("#pd-root")).to_be_visible()


def open_first(page):
    page.locator(".ch-row").first.click()
    expect(page.locator(".ch-thread .ch-card").first).to_be_visible()


def test_cards_show_every_field_and_open_clears_unread(page, base):
    open_asks(page, base)
    assert page.locator(".ch-row").count() == 2
    expect(page.locator(".ch-row").first.locator(".ask-n")).to_be_visible()  # 안 읽음 2
    open_first(page)
    card = page.locator(".ch-thread .ch-card").first
    for text in ["샘플 개수", "2개", "12/24", "대구 수성구", "대구 수성구 예시로 1, 1층", "진열용", "택배", "010-0000-0000"]:
        expect(card).to_contain_text(text)
    expect(card.locator(".ch-card-t")).to_have_text("[샘플 문의] 무영 M-07 · 검정, 갈색")
    expect(card).not_to_contain_text("문구")  # 문의사항은 카드 안이 아니라 다음 글로 따로 올라감
    expect(page.locator(".ch-m.you .ch-text").first).to_have_text("납기가 어떻게 되나요?")
    expect(page.locator(".ch-row").first.locator(".ask-n")).to_have_count(0)  # 열면 읽음 처리
    assert not page.errors, page.errors


def test_asap_and_empty_fields_are_handled(page, base):
    open_asks(page, base)
    page.locator(".ch-row").nth(1).click()
    card = page.locator(".ch-thread .ch-card").first
    expect(card).to_contain_text("빠를수록 좋음")
    expect(card).to_contain_text("[가격·조건 확인] 무영 B-12")
    expect(card).not_to_contain_text("업체 특성")  # 값이 없는 줄은 그리지 않음


def test_message_text_is_escaped_not_run(page, base):
    open_asks(page, base)
    page.locator(".ch-row").first.click()
    page.evaluate("""() => { CH.msgs.c1.push({ id: 'x1', sender_role: 'shop', kind: 'text', body: '<img src=x onerror="window.__x=1">', payload: {}, created_at: new Date().toISOString(), read_at: null, files: [] }); paintMarket(); }""")
    expect(page.locator(".ch-thread")).to_contain_text('<img src=x onerror="window.__x=1">')
    assert page.evaluate("window.__x") is None
    assert page.locator(".ch-thread img[src='x']").count() == 0


def test_reply_appears_with_unread_mark_and_clears_box(page, base):
    open_asks(page, base)
    open_first(page)
    page.fill("#ch-text", "샘플 2장 보내 드리겠습니다")
    page.locator(".ch-form button[type=submit]").click()
    mine = page.locator(".ch-m.me").last
    expect(mine).to_contain_text("샘플 2장 보내 드리겠습니다")
    expect(mine.locator(".ch-read")).to_have_text("안읽음")
    expect(page.locator("#ch-text")).to_have_value("")


def test_same_shop_cards_stay_in_one_thread(page, base):
    open_asks(page, base)
    open_first(page)
    page.evaluate("""() => { CH.msgs.c1.push({ ...CH.msgs.c1[0], id: 'x2', payload: { ...CH.msgs.c1[0].payload, qty: 5 } }); paintMarket(); }""")
    assert page.locator(".ch-thread .ch-card").count() == 2
    assert page.locator(".ch-row").count() == 2  # 방은 늘지 않음




def test_dashboard_all_campaign_and_shop_levels(page, base):
    open_promo(page, base)
    assert page.evaluate("ratio(0, 0)") == "-" and page.evaluate("ratio(1, 3)") == "33%"
    tiles = page.locator(".pd-tiles li")
    expect(tiles.nth(0)).to_contain_text("3")
    expect(tiles.nth(1)).to_contain_text("2")
    expect(tiles.nth(1)).to_contain_text("67%")
    expect(tiles.nth(2)).to_contain_text("33%")
    assert page.locator(".pd-camp").count() == 2
    page.locator(".pd-camp", has_text="겨울 신제품").click()
    assert page.locator(".pd-detail .pd-shops li").count() == 3
    page.get_by_text("안 읽은 곳만 보기").click()
    assert page.locator(".pd-detail .pd-shops li").count() == 1
    expect(page.locator(".pd-detail .pd-shops li").first).to_contain_text("오름안경원")
    page.get_by_text("전체 보기").click()
    page.locator(".pd-detail [data-pd=shop]", has_text="담빛안경원").click()
    expect(page.locator(".pd-shop h3")).to_have_text("담빛안경원에 보낸 홍보")
    assert page.locator(".pd-shop .pd-shops li").count() == 2
    page.get_by_text("홍보 결과로").click()
    assert page.locator(".pd-camp").count() == 2
    assert not page.errors, page.errors


def test_dashboard_with_no_promo_shows_dash_not_nan(page, base):
    open_promo(page, base)
    page.evaluate("() => { PD.data = { total: { shops: 0, read: 0, replied: 0 }, campaigns: [] }; paintPromo(); }")
    expect(page.locator("#pd-root")).to_contain_text("아직 보낸 홍보가 없습니다")
    expect(page.locator(".pd-tiles li").nth(1)).to_contain_text("-")
    assert "NaN" not in page.locator("#pd-root").inner_text()


def test_compose_rejects_bad_files_and_sends(page, base):
    open_promo(page, base)
    page.get_by_role("button", name="새 홍보 보내기").click()
    files = page.locator("[data-pd-files]")
    files.set_input_files({"name": "run.exe", "mimeType": "application/octet-stream", "buffer": b"MZ"})
    expect(page.locator(".pd-form .error")).to_contain_text("보낼 수 없는 파일")
    files.set_input_files({"name": "big.pdf", "mimeType": "application/pdf", "buffer": b"0" * 10485761})
    expect(page.locator(".pd-form .error")).to_contain_text("10MB 이하")
    files.set_input_files({"name": "../x.pdf", "mimeType": "application/pdf", "buffer": b"%PDF"})
    expect(page.locator(".pd-form .error")).to_be_visible()
    page.locator(".pd-form button[type=submit]").click()
    expect(page.locator(".pd-form .error")).to_have_text("제목을 적어 주세요.")
    page.fill("[name=title]", "봄 신제품")
    page.fill("[name=html]", "<h1>안녕하세요</h1>")
    page.locator(".pd-form button[type=submit]").click()
    expect(page.locator(".pd-form .error")).to_have_text("받을 안경원을 골라 주세요.")
    page.get_by_role("button", name="모두 고르기").click()
    files.set_input_files({"name": "catalog.pdf", "mimeType": "application/pdf", "buffer": b"%PDF-1.4"})
    page.locator(".pd-form button[type=submit]").click()
    expect(page.locator("#pd-root .tip")).to_contain_text("곳에 보냈습니다")
    expect(page.locator(".pd-camp").first).to_contain_text("봄 신제품")
    assert not page.errors, page.errors


def test_mark_deal_won_lost_and_undo_updates_sales_dashboard(page, base):
    open_asks(page, base)
    page.locator(".ch-row").first.click()
    form = page.locator(".ch-deal").first
    expect(form.locator("[name=qty]")).to_have_value("2")  # 문의 수량이 기본값
    form.locator("[name=qty]").fill("3")
    form.locator("[name=amount]").fill("90000")
    form.get_by_role("button", name="성사 표시").click()
    expect(page.locator(".ch-deal[data-st=won]")).to_contain_text("성사 · 3개 · 90,000원")
    page.locator("[data-ch=deal-clear]").click()
    expect(page.locator("form.ch-deal")).to_have_count(1)  # 되돌리면 다시 표시할 수 있음
    page.locator("[data-ch=deal-lost]").click()
    expect(page.locator(".ch-deal[data-st=lost]")).to_have_text("불발되돌리기")


def test_deal_rejects_bad_qty(page, base):
    open_asks(page, base)
    page.locator(".ch-row").first.click()
    form = page.locator(".ch-deal").first
    form.locator("[name=qty]").fill("0")
    form.get_by_role("button", name="성사 표시").click()
    expect(page.locator(".ch-thread .error")).to_contain_text("수량")
    assert page.locator(".ch-deal[data-st=won]").count() == 0


def test_sales_dashboard_totals_and_per_product(page, base):
    page.goto(base + "/?screen=list")
    page.locator('[data-wv="talk"]').first.click()
    page.locator("[data-talk=sales]").click()
    tiles = page.locator(".sd-tiles li")
    expect(tiles.nth(0)).to_contain_text("6")
    expect(tiles.nth(1)).to_contain_text("성사율 33%")
    expect(tiles.nth(2)).to_contain_text("5,400,000원")
    expect(tiles.nth(2)).to_contain_text("금액 미입력 1건")
    tiles = page.locator(".sd-tiles li")
    expect(tiles.nth(3)).to_contain_text("36")  # 본 주문 판매 수량만 (샘플 4개는 따로)
    expect(tiles.nth(3)).to_contain_text("샘플 4개")
    expect(page.locator(".sd-range")).to_have_text("전체 기간")
    page.get_by_role("button", name="최근 7일").click()
    expect(page.locator(".sd-range")).to_have_text("최근 7일")
    expect(page.locator(".sd-table caption").first).to_contain_text("최근 7일")
    kinds = page.locator(".sd-table").first.locator("tbody tr")
    assert kinds.count() == 3
    expect(kinds.nth(0)).to_contain_text("샘플")
    expect(kinds.nth(0)).to_contain_text("4개")
    expect(kinds.nth(1)).to_contain_text("본 주문")
    expect(kinds.nth(1)).to_contain_text("36장")
    expect(kinds.nth(2)).to_contain_text("가격·조건 확인")
    rows = page.locator(".sd-table").nth(1).locator("tbody tr")
    assert rows.count() == 3
    expect(rows.first).to_contain_text("무영 M-07")
    expect(rows.first).to_contain_text("36장")
    expect(rows.first).to_contain_text("샘플 4개".replace("샘플 ", "성사 1건 · "))
    page.evaluate("() => { SD.data = { total: { cards: 0, won: 0, lost: 0, open: 0, qty_won: 0, shops_won: 0 }, products: [] }; for (const k of ['sample','order','terms']) SD.data.total.by_type = { ...(SD.data.total.by_type||{}), [k]: { cards: 0, won: 0, lost: 0, qty_asked: 0, qty_won: 0 } }; paintSales(); }")
    expect(page.locator("#sd-root")).to_contain_text("이 기간에 받은 문의 카드가 없습니다")
    assert "NaN" not in page.locator("#sd-root").inner_text()
    expect(page.locator(".sd-tiles li").nth(1)).to_contain_text("성사율 -")
    assert not page.errors, page.errors


def test_card_with_malformed_traits_does_not_break_the_thread(page, base):
    open_asks(page, base)
    page.evaluate("() => { const m = CH.msgs[CH.open || 'c1'] || CH.msgs.c1; m[0].payload.traits = { ages: 5, styles: { a: 1 }, price: ['x'] }; }")
    page.locator(".ch-row").first.click()
    expect(page.locator(".ch-card").first).to_be_visible()
    assert not page.errors, page.errors
