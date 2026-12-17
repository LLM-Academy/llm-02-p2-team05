"""T6 두 웹 연결 (브랜드 웹 쪽): 견본 사진이 사진 상자에 올라감, EYEON 라인업 안내 문구, 안경원이 보낸 샘플 문의가 "받은 문의"에 보임.
안경원 쪽은 apps/optical/tests/e2e/cases/t6_link.py. 기준: done_criteria_v3 2절 T6, 작은 결정 9절 10·11번.

가짜 DB 방식 (T9와 같음): 로그인 설정을 가짜 주소로 바꾸고, 로그인한 브랜드는 화면의 로그인 값(USER, MEM, sb)을 직접 채워 흉내 냅니다.
실제 DB·시험 계정이 필요 없고 아무것도 실제로 올리지 않습니다. 이름·연락처는 지어낸 값입니다.
브랜드가 안경원에 제안을 보내는 쪽(proposals 쓰기)은 T5의 mall_proposal_once가 시험합니다 (T6-02의 안경원 쪽은 optical의 proposal_reaches_shop)."""

import base64
import re

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect

FAKE = "https://t6-fake.supabase.test"
FAKE_CONFIG = f'const AUTH_CONFIG = {{ url: "{FAKE}", key: "t6-fake-key", googleClientId: "" }};'
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAHnOcQAAAAABJRU5ErkJggg==")
ASK = {"id": "ask-t6", "shop_id": "s-t6", "item_key": "pid-t6", "item": "시험 문의 안경", "color": "블랙", "message": "[샘플] 시험 문의 안경 · 블랙\n시험용 문의입니다",
       "contact": "010-0000-0000", "created_at": "2026-12-16T01:00:00Z", "seen_at": None, "replied_at": None, "shops": {"name": "시험 안경원 T6", "area": "시험동"}}


def fake_config(page: Page) -> None:
    page.route("**/js/auth_config.js", lambda r: r.fulfill(body=FAKE_CONFIG, content_type="text/javascript"))
    # 견본 사진 주소(Unsplash)는 작은 그림으로 답함 (바깥 서버에 가지 않음)
    page.route("https://images.unsplash.com/**", lambda r: r.fulfill(body=PNG, content_type="image/png", headers={"access-control-allow-origin": "*"}))
    page.route(f"{FAKE}/**", lambda r: r.fulfill(body="[]", content_type="application/json", headers={"access-control-allow-origin": "*"}))


# 가짜 sb: 표 읽기·쓰기를 흉내 내고, 사진 상자(storage)에 올린 것과 부른 함수(rpc)를 window.__fake에 모아 둠
FAKE_SB = """(tables) => {
  const log = { uploads: [], rpcs: [], tables };
  const q = (t) => { const o = { select: () => o, eq: () => o, order: () => o, limit: () => o, update: () => o, insert: async (r) => { (tables[t] ||= []).push(r); return { error: null }; },
    then: (ok, bad) => Promise.resolve({ data: tables[t] || [], error: null }).then(ok, bad) }; return o; };
  USER = { id: "u-t6", email: "brand@eyeon.test", user_metadata: {} };
  MEM = { name: "시험 브랜드 T6", person: "시험", phone: "", area: "", news: false, joined_at: "2026-12-01T00:00:00Z" };
  sb = { from: q, rpc: async (name, args) => { log.rpcs.push({ name, args }); return { error: null }; },
    storage: { from: (bucket) => ({ upload: async (path, file, opt) => { log.uploads.push({ bucket, path, type: file.type, size: file.size }); return { error: null }; } }) },
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } };
  window.__fake = log;
}"""


def login_fake(page: Page, tables: dict | None = None) -> None:
    page.wait_for_function("() => typeof mlPhotos === 'function' && typeof loadMarket === 'function'", timeout=WAIT)
    page.evaluate(FAKE_SB, tables or {})


@case("T6", items=["T6-01"])
def mall_publish_then_listed(page: Page, base: str):
    """브랜드 웹이 EYEON 라인업에 올릴 때 견본 사진(sample:s2)을 `sample:` 이름 대신 사진 상자(product-photos)에 올린 주소로 저장함.
    EYEON 라인업 목록에 사진이 보이는지는 안경원 쪽 mall_listed_after_publish가 봅니다 (이 값이 그 시험의 입력)."""
    fake_config(page)
    page.goto(base + "/")
    login_fake(page)
    step(page, "첫 화면")
    out = page.evaluate("""async () => {
      const mine = { id: "pid-t6", kind: "optician", a: { name: "시험 견본 모델", photo: "s2" }, photo: "", extra: [] };
      const images = await mlPhotos(mine, "u-t6");
      return { images, uploads: window.__fake.uploads, sampleKeys: Object.keys(SAMPLES) };
    }""")
    assert "s2" in out["sampleKeys"], "견본 사진 s2가 없음"
    assert len(out["images"]) == 1, f"견본 사진이 올라가지 않음: {out['images']}"
    img = out["images"][0]
    assert not img["image_url"].startswith("sample:"), f"견본 사진이 아직 sample: 이름으로 저장됨: {img['image_url']}"
    assert img["image_type"] == "front" and img["rights_confirmed"] is True, f"사진 값이 다름: {img}"
    assert re.fullmatch(r"u-t6/pid-t6/[0-9a-f]{24}\.(jpg|png|webp)", img["image_url"]), f"사진 상자 경로 모양이 아님: {img['image_url']}"
    assert [u["bucket"] for u in out["uploads"]] == ["product-photos"] and out["uploads"][0]["path"] == img["image_url"], f"사진 상자에 올리지 않음: {out['uploads']}"
    # 직접 올린 사진도 그대로 올라감 (전과 같음)
    own = page.evaluate("""async () => {
      const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAHnOcQAAAAABJRU5ErkJggg==";
      return await mlPhotos({ id: "pid-own", kind: "optician", a: { name: "직접 올린" }, photo: png, extra: [] }, "u-t6");
    }""")
    assert len(own) == 1 and own[0]["image_url"].startswith("u-t6/pid-own/"), f"직접 올린 사진이 달라짐: {own}"
    # 견본 사진을 못 받아도 올리기를 막지 않고 사진 없이 올림
    page.unroute("https://images.unsplash.com/**")
    page.route("https://images.unsplash.com/**", lambda r: r.abort())
    none = page.evaluate("""async () => await mlPhotos({ id: "pid-t6b", kind: "optician", a: { name: "사진 못 받음", photo: "s3" }, photo: "", extra: [] }, "u-t6")""")
    assert none == [], f"견본 사진을 못 받았는데 사진이 있다고 올림: {none}"


@case("T6", items=["T6-04"])
def mall_open_notice_true(page: Page, base: str):
    """EYEON 라인업 올리기 화면의 안내 문구가 실제와 같음. EYEON 라인업은 이미 제품 표를 읽어 올린 제품을 바로 보여 주므로
    "예시 안경만 나옵니다" 같은 말이 없고, "바로 보입니다"로 안내하며 EYEON 라인업로 가는 링크가 있음 (done_criteria_v3 9절 10번)."""
    fake_config(page)
    page.goto(base + "/")
    page.wait_for_function("() => typeof mlGoHTML === 'function' && typeof MALL_STATE === 'object'", timeout=WAIT)
    assert page.evaluate("() => typeof MALL_OPEN") == "undefined", "MALL_OPEN이 아직 남아 있음 (9절 10번: 지움)"
    html = page.evaluate("() => mlGoHTML('live')")
    text = page.evaluate("(h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; }", html)
    assert "바로 보입니다" in text, f"'바로 보입니다' 안내가 없음: {text[:200]}"
    assert "예시 안경만" not in text and "기능이 열리면" not in text, f"실제와 다른 안내가 남아 있음: {text[:200]}"
    assert "EYEON 라인업에서 보기" in text, "EYEON 라인업에서 보기 링크가 없음"
    assert page.evaluate("() => MALL_STATE.live") == "EYEON 라인업에 보임", "목록 표시가 'EYEON 라인업에 보임'이 아님"
    # 올리기 전·내려 둔 안내는 그대로
    off = page.evaluate("() => { const d = document.createElement('div'); d.innerHTML = mlGoHTML('off'); return d.textContent; }")
    assert "내려 두었습니다" in off and "볼 수 없습니다" in off, f"내린 상태 안내가 달라짐: {off[:120]}"
    # 올리기 화면 맨 위 안내도 올리기 전에는 EYEON 라인업이 바뀌지 않는다고만 말함
    top = page.evaluate("() => { const d = document.createElement('div'); d.innerHTML = mallHTML(); return d.textContent; }")
    assert "예시 안경만" not in top, "올리기 화면에 실제와 다른 안내가 있음"
    step(page, "첫 화면")


@case("T6", items=["T6-03"])
def ask_reaches_brand(page: Page, base: str):
    """안경원이 보낸 샘플 문의(inquiries 한 줄)가 브랜드 웹 "받은 문의"에 새 문의로 보이고, 안경원 이름·연락처·보고 싶은 색이 같이 보임.
    안경원이 문의를 보내는 쪽은 optical의 optical_send_ask. 여기서는 그 문의가 표에 들어간 뒤 브랜드 화면에 뜨는지를 봄.
    실제 브랜드 시험 계정이 없어도 가짜 DB로 봅니다 (실제 계정으로 두 웹을 잇는 시험은 [미확인])."""
    fake_config(page)
    page.goto(base + "/")
    login_fake(page, {"inquiries": [dict(ASK)]})
    page.evaluate("async () => { await loadMarket(true); view = 'asks'; render(); }")
    expect(page.get_by_role("heading", name="받은 문의").first).to_be_visible(timeout=WAIT)
    expect(page.get_by_text("시험 안경원 T6").first).to_be_visible(timeout=WAIT)
    expect(page.get_by_text("새 문의").first).to_be_visible(timeout=WAIT)
    step(page, "받은 문의 목록")
    page.locator(f"details[data-ask='{ASK['id']}'] > summary").click(position={"x": 700, "y": 20})  # 한 건을 열면 본문이 보임 (왼쪽 메뉴에 가리지 않게 오른쪽을 누름)
    body = page.locator(f"details[data-ask='{ASK['id']}'] .ask-body")
    expect(body).to_contain_text("시험용 문의입니다", timeout=WAIT)
    expect(body).to_contain_text("010-0000-0000", timeout=WAIT)
    expect(body).to_contain_text("보고 싶은 색: 블랙", timeout=WAIT)
    step(page, "문의 한 건")
