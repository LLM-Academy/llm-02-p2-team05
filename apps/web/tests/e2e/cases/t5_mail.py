"""T5 홍보 메일: 판매처 고르기 → 메일 글 → 임시보관함·메일 창·EYEON 라인업 제안 (브랜드 웹). 기준: done_criteria_v3 2절 T5.

예시 화면(?screen=send)에서 시작합니다. 실제 Google·Gmail·저장소는 부르지 않고, 화면 안의 저장소만 가짜로 꽂아
같은 코드 길을 탑니다 (T3 시험과 같은 방법). T5-06(실제 Gmail 저장)은 수동 한 번이라 이 파일에 없습니다.
"""

import base64
import email
import json
import re
from email import policy
from urllib.parse import urlparse

from e2e_common import WAIT, Skip, case, fixture, step
from playwright.sync_api import Page, expect

FAKE_ID = "00000000-0000-4000-8000-000000000005"  # 지어낸 사용자 번호
CLIENT_ID = "e2e-test-client.apps.example"  # 지어낸 Google 클라이언트 id. 실제 값은 auth_config.js에 사람이 넣음 (PR 설명)


def _close_menu(page: Page) -> None:
    """왼쪽 메뉴가 펼쳐져 제품 칸을 덮으면 접습니다."""
    tog = page.locator('.side-tog[aria-expanded="true"]')
    if tog.count():
        tog.click()
        expect(page.locator('.side-tog[aria-expanded="true"]')).to_have_count(0)


def _to_mail(page: Page, base: str, shop: str = "R2", goods: int = 2, photo: bool = False) -> None:
    """제품 고르기 → 판매처 고르기 → 보낼 메일 확인 화면까지."""
    page.goto(base + "/?screen=send")
    page.wait_for_load_state("networkidle")
    _close_menu(page)
    if shop.startswith("R"):  # 안경원 웹에 등록한 안경원이 없을 때의 예시 판매처(메일로 직접 보내는 곳)가 나오게 함
        page.evaluate("() => { MK = { ...MK, shops: [] }; render(); }")
    if photo:  # 직접 올린 사진이 있는 상태 (메일 본문에 data: 그림이 들어가 임시보관함에서 cid:로 바뀜)
        src = "data:image/png;base64," + base64.b64encode(fixture("photos/frame_metal.png").read_bytes()).decode()
        page.evaluate("""(src) => {
          for (const p of DB.items) for (const k of kvMade(p)) {  // 사진을 바꾸면 승인이 풀리므로, 승인했던 유형은 다시 승인한 것으로 맞춤
            const was = kvOk(p, k);
            inVer(p, k, () => withProduct(p, () => { p.photo = src; (p.a ||= {}).photo = 'upload'; if (was) { p.okInfo = infoKey(p); p.okPage = pageKey(p); } }), true);
          }
          render();
        }""", src)
    boxes = page.locator("[data-sf-good]:enabled")
    boxes.first.check(timeout=WAIT)
    for i in range(1, goods):
        boxes.nth(i).check()
    step(page, "제품 고름")
    page.get_by_role("button", name="판매처 고르기").last.click()
    page.locator(f'[data-sf-shop="{shop}"]').check(timeout=WAIT)
    step(page, "판매처 고름")
    page.get_by_role("button", name="다음", exact=True).click()  # 판매처 고르기의 다음 단추
    expect(page.get_by_role("heading", name="보낼 메일 확인")).to_be_visible(timeout=WAIT)
    expect(page.locator("#sf-mail")).not_to_be_empty()


@case("T5", items=["T5-01"])
def send_flow(page: Page, base: str):
    """예시 화면에서 제품 고르기부터 보내기까지. 예시라 실제로 보내지 않습니다."""
    page.goto(base + "/?screen=send")
    page.wait_for_load_state("networkidle")
    _close_menu(page)
    page.locator("[data-sf-good]:enabled").first.check(timeout=WAIT)
    page.locator("[data-sf-good]:enabled").nth(1).check()
    step(page, "제품 고름")
    page.get_by_role("button", name="판매처 고르기").last.click()
    page.locator('[data-sf2="none"]').click(timeout=WAIT)  # 추천 5곳을 미리 골라 두므로 비우고 시험할 곳만 고름
    page.locator("[data-sf-shop]:enabled").first.check()
    step(page, "판매처 고름")
    page.get_by_role("button", name="다음", exact=True).click()  # 판매처 고르기의 다음 단추
    expect(page.get_by_role("heading", name="보낼 메일 확인")).to_be_visible(timeout=WAIT)
    expect(page.locator("#sf-mail")).not_to_be_empty()  # 판매처마다 준비한 메일 본문
    step(page, "메일 확인")
    page.get_by_role("button", name="보내기 전 확인").click()
    page.locator('[data-sf="send"]').click()
    page.get_by_role("button", name="보낸 기록 보기").click()
    expect(page.get_by_role("heading", name="보낸 기록")).to_be_visible(timeout=WAIT)
    expect(page.locator(".sf-last li")).to_have_count(2)
    step(page, "보낸 기록")


# ---- T5-02 Gmail 임시보관함 요청 (가짜 Google·가짜 Gmail) ----
FAKE_GSI = """window.google = { accounts: { oauth2: {
  initTokenClient: (c) => ({ requestAccessToken: () => setTimeout(() => c.callback({ access_token: 'fake-token', expires_in: 3600, scope: 'https://www.googleapis.com/auth/gmail.compose' }), 0) }),
  hasGrantedAllScopes: () => true } } };"""
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization,content-type", "access-control-allow-methods": "GET,POST,OPTIONS"}


def _fake_google(page: Page) -> list[dict]:
    """Google 로그인 도구와 Gmail 주소를 가짜로 바꾸고, Gmail로 가는 요청을 모아 돌려줍니다. 클라이언트 id도 이 쪽에서 채움 (코드는 안 고침)."""
    sent: list[dict] = []

    def config(route):
        text = route.fetch().text()
        assert 'googleClientId: ""' in text, "auth_config.js의 googleClientId 모양이 바뀜: 시험을 고쳐야 함"
        route.fulfill(status=200, body=text.replace('googleClientId: ""', f'googleClientId: "{CLIENT_ID}"'), content_type="application/javascript")

    def gmail(route):
        req = route.request
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        if req.method == "POST":
            sent.append({"url": req.url, "auth": req.headers.get("authorization", ""), "body": json.loads(req.post_data or "{}")})
            return route.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({"id": "d1", "message": {"id": "m1"}}))
        route.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({"emailAddress": "maker.test" + "\x40" + "example.test"}))

    page.route("**/js/auth_config.js", config)
    page.route("https://accounts.google.com/gsi/client", lambda r: r.fulfill(status=200, body=FAKE_GSI, content_type="application/javascript"))
    page.route("https://gmail.googleapis.com/gmail/v1/users/me/**", gmail)
    return sent


def _decode_draft(request: dict) -> email.message.EmailMessage:
    raw = request["body"]["message"]["raw"]
    assert re.fullmatch(r"[A-Za-z0-9_-]+", raw), "raw가 base64url이 아님 (+, /, = 가 남음)"
    return email.message_from_bytes(base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4)), policy=policy.default)


@case("T5", items=["T5-02"])
def gmail_draft_request_shape(page: Page, base: str):
    """임시보관함 만들기 요청: 받는 사람, 한글 제목 인코딩, 본문 그림이 cid:로 붙음. 보냈다고 기록하지 않음 (done_criteria_v3 9절 15)."""
    sent = _fake_google(page)
    _to_mail(page, base, shop="R2", photo=True)
    page.wait_for_function("typeof gm !== 'undefined' && !!gm.client", timeout=WAIT)  # 가짜 Google 도구가 불러져 로그인 창을 열 준비가 됨
    to = page.locator("#sf-to").input_value()
    subject = page.locator(".pt-subj").inner_text().strip()
    assert to and subject, f"받는 사람·제목이 비어 있음: {to!r} {subject!r}"
    sent_before = page.evaluate("(DB.sent || []).length")
    step(page, "임시보관함 단추")
    page.get_by_role("button", name="Gmail 임시보관함에 바로 만들기").click(timeout=WAIT)
    expect(page.locator(".pt-ok")).to_contain_text("Gmail 임시보관함에 만들었습니다", timeout=WAIT)
    step(page, "임시보관함에 만듦")
    assert len(sent) == 1, f"Gmail에 간 만들기 요청이 {len(sent)}번"
    req = sent[0]
    assert req["url"].endswith("/users/me/drafts") and req["auth"] == "Bearer fake-token", f"요청 주소·인증이 다름: {req['url']} {req['auth']}"
    msg = _decode_draft(req)
    assert msg["To"] == to, f"받는 사람이 다름: {msg['To']!r} ≠ {to!r}"
    raw_subject = next(l for l in re.split(r"\r\n(?! )", base64.urlsafe_b64decode(req["body"]["message"]["raw"] + "==").decode("utf-8", "replace").split("\r\n\r\n")[0]) if l.startswith("Subject:"))
    assert re.fullmatch(r"Subject: =\?UTF-8\?B\?[A-Za-z0-9+/=]+\?=", raw_subject), f"한글 제목이 UTF-8 base64로 인코딩되지 않음: {raw_subject[:80]}"
    assert msg["Subject"] == subject, f"제목이 화면과 다름: {msg['Subject']!r} ≠ {subject!r}"
    assert msg.get_content_type() == "multipart/related"
    html = msg.get_body(preferencelist=("html",)).get_content()
    text = msg.get_body(preferencelist=("plain",)).get_content()
    assert text.strip() and "<" not in text[:40], "글자 본문(plain)이 비었거나 HTML임"
    cids = re.findall(r'src="cid:([^"]+)"', html)
    assert cids, "본문 그림이 cid:로 바뀌지 않음"
    assert "data:image" not in html, "본문에 data: 그림이 그대로 남음 (메일 프로그램이 막음)"
    parts = {p["Content-ID"].strip("<>"): p for p in msg.walk() if p["Content-ID"]}
    for cid in cids:
        assert cid in parts, f"cid:{cid} 그림 조각이 없음"
        assert parts[cid].get_content_type().startswith("image/") and parts[cid].get_content()[:4] == b"\x89PNG", f"cid:{cid} 조각이 그림이 아님"
    assert page.evaluate("(DB.sent || []).length") == sent_before, "임시보관함에 만든 것을 '보냄'으로 기록함"


# ---- T5-03 EYEON 라인업 안경원에는 proposals 1줄 ----
FAKE_DB = """() => {
  window.__rows = []; window.__loads = 0;
  demo = false; USER = { id: '%s' };
  window.loadMarket = async () => { window.__loads++; };
  sb = { rpc: async () => ({ data: null, error: { message: 'no rpc' } }), from: (t) => ({ insert: async (row) => {
    if (t !== 'proposals') return { error: { message: 'unexpected ' + t } };
    if (window.__rows.some((r) => r.shop_id === row.shop_id && r.item_key === row.item_key)) return { error: { code: '23505', message: 'duplicate key' } };
    window.__rows.push(row); return { error: null };
  } }) };
}""" % FAKE_ID


def _pick_first_product_and_shop(page: Page, shop: str, extra: str | None = None) -> None:
    boxes = page.locator("[data-sf-good]:enabled")
    boxes.first.check(timeout=WAIT)
    page.get_by_role("button", name="판매처 고르기").last.click()
    page.locator('[data-sf2="none"]').click(timeout=WAIT)  # 추천 5곳을 미리 골라 두므로 비우고 시험할 곳만 고름
    for s in (shop, extra):
        if s and page.locator(f'[data-sf-shop="{s}"]:enabled').count():
            page.locator(f'[data-sf-shop="{s}"]').check()
    page.get_by_role("button", name="다음", exact=True).click()
    expect(page.get_by_role("heading", name="보낼 메일 확인")).to_be_visible(timeout=WAIT)
    page.get_by_role("button", name="보내기 전 확인").click()


@case("T5", items=["T5-03"])
def mall_proposal_once(page: Page, base: str):
    """안경원(EYEON 라인업)에는 제품마다 proposals 1줄, 같은 제품을 또 보내려 하면 막힘. 메일만 받는 판매처에는 줄이 없음. 저장소는 가짜."""
    page.goto(base + "/?screen=send")
    page.wait_for_load_state("networkidle")
    _close_menu(page)
    page.evaluate(FAKE_DB)
    _pick_first_product_and_shop(page, "d15", extra="R2")  # d15 EYEON 라인업 안경원, R1 메일로 직접 보내는 판매처
    step(page, "보내기 전 확인")
    page.locator('[data-sf="send"]').click()
    expect(page.get_by_role("button", name="보낸 기록 보기")).to_be_visible(timeout=WAIT)
    rows = page.evaluate("window.__rows")
    assert [r["shop_id"] for r in rows] == ["d15"], f"proposals에 간 줄이 안경원 1곳이 아님: {[r['shop_id'] for r in rows]}"
    row = rows[0]
    assert row["item_key"] and row["item"] and row["brand"], f"빈 칸이 있음: {row}"
    assert 0 < len(row["message"]) <= 600, f"message 길이 {len(row['message'])}자 (1~600자여야 함)"
    assert row["link"].startswith("http") and "#b=" in row["link"] and len(row["link"]) <= 20000, f"link가 이상함: {row['link'][:80]}"
    step(page, "보냄")
    # 같은 제품을 같은 안경원에 또 보내기: 화면에서 막힘 (이미 보냄)
    page.get_by_role("button", name="보낸 기록 보기").click()
    page.locator('[data-sf="new"]').click()
    _tick = page.locator("[data-sf-good]:enabled")
    _tick.first.check(timeout=WAIT)
    page.get_by_role("button", name="판매처 고르기").last.click()
    expect(page.locator(".sf2-sent")).to_be_visible(timeout=WAIT)  # 이미 보낸 곳은 고르는 목록에서 빠지고 아래 "이미 보낸 곳" 줄에 나옴
    expect(page.locator('[data-sf-shop="d15"]')).to_have_count(0)
    page.locator('[data-sf2="none"]').click()  # 미리 고른 다른 곳은 비움 (아래에서 억지로 보내도 새 줄이 없는지만 봄)
    step(page, "이미 보낸 제품은 막힘")
    page.evaluate("sfSend()")  # 막힌 것을 억지로 보내도 새 줄이 생기지 않음
    page.wait_for_timeout(300)
    assert page.evaluate("window.__rows.length") == 1, "이미 보낸 제품이 또 proposals에 들어감"
    # 이 기기가 모르는 이전 발송(다른 기기): 서버가 중복(23505)으로 막고, 화면은 오류 없이 목록을 다시 받음
    page.evaluate("() => { MK.sent = []; DB.sent = []; DB.send = sfNew(DB.items.filter((p) => kvOk(p, 'optician')).slice(0, 1), 2); look('send'); }")
    page.get_by_role("button", name="판매처 고르기").last.click()
    page.locator('[data-sf2="none"]').click(timeout=WAIT)  # 추천 5곳을 미리 골라 두므로 비우고 시험할 곳만 고름
    page.locator('[data-sf-shop="d15"]').check(timeout=WAIT)
    loads = page.evaluate("window.__loads")
    page.get_by_role("button", name="다음", exact=True).click()
    page.get_by_role("button", name="보내기 전 확인").click()
    page.locator('[data-sf="send"]').click()
    expect(page.get_by_role("button", name="보낸 기록 보기")).to_be_visible(timeout=WAIT)
    assert page.evaluate("window.__rows.length") == 1, "다른 기기에서 이미 보낸 제품이 또 저장됨"
    assert page.evaluate("window.__loads") > loads, "중복이 나면 보낸 목록을 다시 받아야 함"
    expect(page.locator(".error")).to_have_count(0)


# ---- T5-04 메일 이미지 주소 ----
def _is_public_url(url: str) -> bool:
    """메일 받는 사람이 열 수 있는 주소인가: https(또는 http)와 공개 호스트. localhost·사설 주소·상대 주소는 아님."""
    u = urlparse(url)
    host = (u.hostname or "").lower()
    if u.scheme not in ("http", "https") or not host:
        return False
    if host == "localhost" or host.endswith((".localhost", ".local", ".internal")) or "." not in host:
        return False
    if re.fullmatch(r"\d+\.\d+\.\d+\.\d+", host):
        a, b = (int(x) for x in host.split(".")[:2])
        return not (a in (0, 10, 127) or (a == 169 and b == 254) or (a == 172 and 16 <= b <= 31) or (a == 192 and b == 168))
    return ":" not in host  # IPv6 주소는 공개 여부를 알 수 없어 공개로 보지 않음


@case("T5", items=["T5-04"])
def mail_image_public_url(page: Page, base: str):
    """메일 본문의 그림 주소: 받는 사람이 열 수 있는 공개 주소이거나 메일에 붙는 그림(data:). localhost·상대 주소가 아님."""
    if not _is_public_url(base):
        raise Skip(f"시험한 주소({urlparse(base).hostname})가 공개 주소가 아니라 건너뜀: 배포된 주소로 돌릴 때만 봄")
    _to_mail(page, base, shop="R2", goods=2)
    pics = page.evaluate("""() => sfPicked().flatMap((x) => [...new DOMParser().parseFromString(sfMail(x).html, 'text/html').images].map((i) => [x.id, i.getAttribute('src') || '']))""")
    assert pics, "메일 본문에 그림이 하나도 없음"
    bad = [f"{shop}: {src[:80]}" for shop, src in pics if not src.startswith("data:image/") and not _is_public_url(src)]
    assert not bad, f"공개 주소가 아닌 그림 {len(bad)}개: {'; '.join(bad[:3])}"
    step(page, "메일 그림")
