"""① 찾는 안경: 전체 1장 + 세부 카드 최대 6장, 직접 고르기, 전체 → 카드 물려주기 (예시 안경원 ?demo, 지어낸 값만)."""

from playwright.sync_api import expect


def open_my(page, base):
    page.goto(base + "/?demo#my")
    expect(page.locator("#wants-box .wcard").first).to_be_visible()


def test_demo_cards_show_all_and_items(page, base):
    open_my(page, base)
    assert page.locator("#wants-box .wcard").count() == 2
    expect(page.locator("#wants-box .w-story")).to_have_text("중장년 손님이 많고 가벼운 테를 찾아요")
    expect(page.locator("#wants-box")).to_contain_text("최대 6개")
    page.locator("#my-wants").screenshot(path=str(page._shots / "wants_list.png")) if hasattr(page, "_shots") else None
    assert not page.errors, page.errors


def test_old_want_chips_are_gone_from_store_form(page, base):
    open_my(page, base)
    page.locator("summary", has_text="매장 정보").click()
    page.locator("button", has_text="세부 정보 수정").click()  # 세부 정보 창이 열림
    assert page.locator("#my-form [name^=w_]").count() == 0  # 예전 한 묶음 칩은 이제 카드로


def test_add_card_by_hand_and_limit_six(page, base):
    open_my(page, base)
    for i in range(4):  # 2장 + 4장 = 6장
        page.get_by_role("button", name="+ 안경 더하기: 직접").click()
        dlg = page.locator("#want-dlg")
        expect(dlg).to_be_visible()
        dlg.locator("label", has_text="라운드").first.click()
        dlg.locator("[name=label]").fill(f"시험 카드 {i + 1}")
        dlg.get_by_role("button", name="저장하기").click()
        expect(dlg).not_to_be_visible()
    assert page.locator("#wants-box .wcard").count() == 6
    expect(page.get_by_role("button", name="+ 안경 더하기: 직접")).to_be_disabled()
    expect(page.locator("#wants-box")).to_contain_text("6/6")


def test_card_needs_something_and_edit_off_on_delete(page, base):
    open_my(page, base)
    page.get_by_role("button", name="+ 안경 더하기: 직접").click()
    dlg = page.locator("#want-dlg")
    dlg.get_by_role("button", name="저장하기").click()
    expect(dlg.locator("#want-err")).to_contain_text("하나는 골라")
    dlg.get_by_role("button", name="닫기").click()
    first = page.locator("#wants-box .wcard").first
    first.get_by_role("button", name="끄기").click()
    expect(first).to_have_class("wcard is-off")
    expect(first.locator(".wc-st")).to_have_text("꺼짐")
    first.get_by_role("button", name="켜기").click()
    expect(first.locator(".wc-st")).to_have_text("켜짐")
    page.once("dialog", lambda d: d.accept())
    first.get_by_role("button", name="지우기").click()
    assert page.locator("#wants-box .wcard").count() == 1


def test_edit_overall_and_avoid(page, base):
    open_my(page, base)
    page.get_by_role("button", name="고치기").first.click()
    dlg = page.locator("#want-dlg")
    dlg.locator("[name=story]").fill("가벼운 테를 찾아요")
    dlg.locator("[name=avoid]").fill("너무 화려한 색, 무거운 테, a, b, c, d")
    dlg.get_by_role("button", name="저장하기").click()
    expect(page.locator("#wants-box .w-story")).to_have_text("가벼운 테를 찾아요")
    expect(page.locator("#wants-box")).to_contain_text("피하고 싶은 것: 너무 화려한 색, 무거운 테, a, b, c")  # 5개까지


def test_merge_card_overrides_all(page, base):
    open_my(page, base)
    out = page.evaluate("""() => mergeWant(
      {spec: {moq_max: 30, price: 'mid', ages: ['middle'], avoid: ['화려함'], material: ['ac']}, story: '가벼운 테'},
      {spec: {moq_max: 50, material: ['ti']}, label: 'x'})""")
    assert out["spec"]["moq_max"] == 50  # 카드 값이 이김
    assert out["spec"]["price"] == "mid" and out["spec"]["ages"] == ["middle"]  # 물려받음
    assert out["spec"]["avoid"] == ["화려함"] and out["spec"]["material"] == ["ti"]  # 피하고 싶은 것은 전체 것, 소재는 카드 것(전체의 소재는 안 섞임)
    assert out["story"] == "가벼운 테"


class FakeClient:
    """supabase-js처럼 연쇄로 부르는 가짜. 부른 것을 기록한다."""

    JS = """() => {
      window.__calls = [];
      const chain = (t, op, body) => { if (body !== undefined) window.__calls.push([t, op, '', '', body]); const c = { eq: (k, v) => (window.__calls.push([t, op, k, v, body]), c), order: () => c, select: () => c,
        single: () => Promise.resolve({ data: { id: 'n1', level: (body||{}).level || 'item', spec: (body||{}).spec || {}, status: (body||{}).status || 'active' } }),
        then: (res) => res({ data: [{ id: 'r1', level: 'item', label: '서버 카드', spec: { shape: ['round'] }, status: 'active', priority: 1 }] }) }; return c; };
      window.__sb = { from: (t) => ({ select: () => chain(t, 'select'), insert: (b) => chain(t, 'insert', b), update: (b) => chain(t, 'update', b), delete: () => chain(t, 'delete') }) };
    }"""


def test_db_store_scopes_rows_to_owner(page, base):
    open_my(page, base)
    page.evaluate(FakeClient.JS)
    out = page.evaluate("""async () => { const s = wantStore(window.__sb, 'u-1');
      await s.list(); await s.insert({ level: 'item', spec: {} }); await s.update('r1', { status: 'off' }); await s.remove('r1'); return window.__calls; }""")
    ops = [c[:3] for c in out]
    assert ["shop_wants", "select", "shop_id"] in ops and ["shop_wants", "update", "id"] in ops and ["shop_wants", "delete", "id"] in ops
    ins = next(c for c in out if c[1] == "insert")
    assert ins[4]["shop_id"] == "u-1"  # 보내는 줄의 주인은 늘 로그인한 사람


def test_error_codes_map_to_messages(page, base):
    open_my(page, base)
    got = page.evaluate("() => [wantErr({code:'PGRST205'}), wantErr({code:'23503'}), wantErr({message:'찾는 안경 세부 카드는 최대 6장입니다'}), wantErr({code:'x'})]")
    assert got == ["none", "shop", "max", "fail"]
