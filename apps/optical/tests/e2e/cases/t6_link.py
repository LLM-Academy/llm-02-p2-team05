"""T6 두 웹 연결 (안경원 웹 쪽): 올린 제품이 목록에 사진과 함께 보임, 받은 제안, 샘플 문의 보내기. 기준: done_criteria_v3 2절 T6.
브랜드 웹 쪽은 apps/web/tests/e2e/cases/t6_link.py.

가짜 DB 방식 (T9와 같음): 로그인 설정을 가짜 주소로 바꾸고 그 주소로 가는 요청을 시험이 대신 답합니다.
실제 DB를 읽지도 쓰지도 않고, 시험 계정도 필요 없습니다. 연락처·이름은 지어낸 값입니다.
로그인한 안경원은 화면의 로그인 값(USER, sb)을 직접 채워 흉내 냅니다. 실제 계정 로그인은 optical_send_ask_product(t6_send_ask.py)가 봅니다."""

import base64
import json

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect

FAKE = "https://t6-fake.supabase.test"
FAKE_CONFIG = f'const AUTH_CONFIG = {{ url: "{FAKE}", key: "t6-fake-key", googleClientId: "" }};'
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAHnOcQAAAAABJRU5ErkJggg==")
BRAND = {"id": "b-t6", "name": "시험 브랜드 T6", "motto": "", "story": "", "founded_year": 2005, "target_ages": []}
MAKER = "b-t6"
SHOP = "s-t6"
PROPOSAL = {"id": "pr-t6", "maker_id": MAKER, "brand": BRAND["name"], "item_key": "pid-t6", "item": "시험 제안 안경", "message": "시험용 제안 글입니다",
            "link": "", "sent_at": "2026-12-16T00:00:00Z", "seen_at": None}


def product(pid: str, name: str, image_url: str | None) -> dict:
    """제품 표(products)에서 읽는 한 줄과 같은 모양. image_url은 product_images.image_url에 저장된 값."""
    return {"id": pid, "brand_id": BRAND["id"], "model_name": name, "product_type": "시력교정 안경", "frame_shape": "라운드", "rim_type": "풀림",
            "lens_width_mm": 48, "bridge_mm": 21, "temple_length_mm": 145, "front_material": "티타늄", "weight_g": 14, "price_band": "high",
            "moq": 30, "lead_time_days": 30, "sample_policy": "free", "created_at": "2026-12-16T00:00:00Z", "origin_status": "ok",
            "brands": BRAND, "product_colors": [{"color_name": "블랙", "color_group": "black", "sort": 0}], "pages": [],
            "product_images": [{"image_url": image_url, "image_type": "front", "sort": 0, "rights_confirmed": True}] if image_url else []}


# 브랜드 웹이 올리는 값(<사용자>/<제품>/<해시>.jpg)과, 고치기 전에 올라가 있던 견본 사진 값(sample:s2)
UPLOADED = product("pid-up", "시험 올린 사진 모델", "u-t6/pid-up/0123456789abcdef01234567.jpg")
LEGACY = product("pid-old", "시험 견본 사진 모델", "sample:s2")
NOPHOTO = product("pid-no", "시험 사진 없는 모델", None)


def fake_db(page: Page, products: list[dict] | None = None, tables: dict | None = None) -> dict:
    """제품 표를 가짜 값으로 바꾸고, 사진 요청은 작은 그림으로 답함. tables는 proposals·inquiries 표(넣은 줄이 쌓임)."""
    tables = {"proposals": [], "inquiries": []} | (tables or {})
    page.route("**/js/auth_config.js", lambda r: r.fulfill(body=FAKE_CONFIG, content_type="text/javascript"))
    page.route("https://images.unsplash.com/**", lambda r: r.fulfill(body=PNG, content_type="image/png", headers={"access-control-allow-origin": "*"}))

    def serve(route):
        url = route.request.url
        if "/storage/v1/object/public/" in url:
            return route.fulfill(body=PNG, content_type="image/png", headers={"access-control-allow-origin": "*"})
        if "/rest/v1/products?" in url:
            body = (products or []) if "offset=0" in url else []
        else:
            body = []
        route.fulfill(body=json.dumps(body), content_type="application/json", headers={"access-control-allow-origin": "*"})
    page.route(f"{FAKE}/**", serve)
    return tables


FAKE_SB = """(tables) => {
  const q = (t) => {
    const o = { select: () => o, eq: () => o, order: () => o, limit: () => o, update: () => o,
      insert: async (r) => {
        if (t === "inquiries" && tables.inquiries.some((x) => x.item_key === r.item_key)) return { error: { code: "23505" } };
        tables[t].push({ ...r, id: `${t}-${tables[t].length + 1}`, created_at: "2026-12-16T01:00:00Z", seen_at: null, replied_at: null, proposals: { brand: "%BRAND%" } });
        return { error: null };
      },
      then: (ok, bad) => Promise.resolve({ data: tables[t] || [], error: null }).then(ok, bad) };
    return o;
  };
  USER = { id: "%SHOP%", email: "shop@eyeon.test", user_metadata: {} };
  MEM = { name: "시험 안경원 T6", person: "시험", phone: "", area: "시험동", news: false, joined_at: "2026-12-01T00:00:00Z" };
  sb = { from: q, auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } };
  ready = true;
  window.__tables = tables;
}""".replace("%BRAND%", BRAND["name"]).replace("%SHOP%", SHOP)


def rows(page: Page, table: str) -> list[dict]:
    """가짜 DB 표에 지금 들어 있는 줄 (화면이 넣은 것을 읽음)."""
    return page.evaluate("(t) => window.__tables[t]", table)


def login_fake(page: Page, tables: dict) -> None:
    """안경원 로그인 상태를 흉내 냄 (실제 로그인 없이). 받은 제안·문의 표는 tables."""
    page.wait_for_function("() => typeof loadMall === 'function' && typeof ITEMS !== 'undefined'", timeout=WAIT)
    page.evaluate(FAKE_SB, tables)
    page.evaluate("() => loadMall(true)")


@case("T6", items=["T6-01"])
def mall_listed_after_publish(page: Page, base: str):
    """브랜드 웹이 올린 제품이 EYEON 라인업 목록에 사진과 함께 보임. 새로 올린 사진(저장소 주소)과, 고치기 전에 올라간 견본 사진(sample:s2) 둘 다."""
    fake_db(page, [UPLOADED, LEGACY, NOPHOTO])
    page.goto(base + "/#items")
    expect(page.get_by_role("heading", name="제품")).to_be_visible(timeout=WAIT)
    page.wait_for_function("() => ITEMS.some((i) => i.id === 'pid-up')", timeout=WAIT)
    page.wait_for_load_state("networkidle")
    step(page, "제품 목록", full_page=True)
    shown = page.evaluate("""() => Object.fromEntries(['pid-up', 'pid-old', 'pid-no'].map((id) => {
        const a = document.querySelector(`a[href="#item/${id}"]`), img = a && a.querySelector('img.art');
        return [id, { listed: !!a, photo: !!img && img.complete && img.naturalWidth > 0, src: (ITEMS.find((i) => i.id === id) || {}).photo || '' }];
      }))""")
    assert all(v["listed"] for v in shown.values()), f"목록에 안 보이는 제품: {[k for k, v in shown.items() if not v['listed']]}"
    for pid in ("pid-up", "pid-old"):
        assert shown[pid]["photo"], f"{pid}: 사진이 안 보임 (주소 {shown[pid]['src'][:120]})"
    assert "sample" not in shown["pid-old"]["src"].split("?")[0].lower() and shown["pid-old"]["src"].startswith("https://images.unsplash.com/"), \
        f"견본 사진 주소가 바뀌지 않았습니다: {shown['pid-old']['src'][:120]}"
    assert not shown["pid-no"]["photo"], "사진이 없는 제품에 사진이 보임"  # 없으면 그림으로 대신 보여 줌 (깨진 이미지가 아님)
    page.goto(base + "/#item/pid-old")
    expect(page.get_by_text(LEGACY["model_name"]).first).to_be_visible(timeout=WAIT)
    page.wait_for_load_state("networkidle")
    step(page, "견본 사진 제품 상세")
    assert page.evaluate("() => [...document.images].filter((i) => i.currentSrc && i.complete && i.naturalWidth === 0).length") == 0, "상세에 깨진 이미지가 있음"


@case("T6", items=["T6-02"])
def proposal_reaches_shop(page: Page, base: str):
    """브랜드가 보낸 제안(proposals 한 줄)이 EYEON 라인업 "받은 제안"(제안·문의, 내 매장)에 새 제안으로 보임."""
    tables = fake_db(page, [UPLOADED], {"proposals": [dict(PROPOSAL)]})
    page.goto(base + "/#home")
    login_fake(page, tables)
    page.goto(base + "/#inbox?tab=new")
    expect(page.get_by_text(PROPOSAL["item"]).first).to_be_visible(timeout=WAIT)
    expect(page.get_by_text(BRAND["name"]).first).to_be_visible(timeout=WAIT)
    expect(page.get_by_text("새 제안").first).to_be_visible(timeout=WAIT)
    step(page, "받은 제안")
    page.get_by_text(PROPOSAL["item"]).first.click()  # 한 건을 열면 본문이 보이고 읽음 표시
    expect(page.get_by_text(PROPOSAL["message"]).first).to_be_visible(timeout=WAIT)
    step(page, "제안 한 건")


@case("T6", items=["T6-03"])
def optical_send_ask(page: Page, base: str):
    """받은 제안의 안경에 샘플 문의 → "문의를 보냈습니다", "보낸 문의"에 보임. 같은 안경 두 번째는 "이미 문의한 안경입니다".
    가짜 DB로 문의가 inquiries 표에 어떤 값으로 들어가는지(받는 브랜드·제안 번호·연락처)까지 봅니다. 브랜드 쪽에서 보이는 것은 ask_reaches_brand."""
    tables = fake_db(page, [UPLOADED], {"proposals": [dict(PROPOSAL)]})
    page.goto(base + "/#home")
    login_fake(page, tables)
    page.goto(base + f"/#ask/{PROPOSAL['id']}")
    form = page.locator("#ask-form")
    expect(form).to_be_visible(timeout=WAIT)
    form.locator("[name=contact]").fill("")
    form.locator("[type=submit]").click()
    expect(page.locator("#ask-err")).to_contain_text("연락처", timeout=WAIT)  # 연락처가 비면 막고 이유를 보임
    assert not rows(page, "inquiries"), "연락처가 없는데 문의가 들어감"
    form.locator("[name=contact]").fill("010-0000-0000")
    form.locator("[name=message]").fill("시험용 문의입니다")
    step(page, "문의 쓰기")
    form.locator("[type=submit]").click()
    expect(page.get_by_text("문의를 보냈습니다").first).to_be_visible(timeout=WAIT)
    step(page, "보낸 뒤")
    got = rows(page, "inquiries")
    assert len(got) == 1, f"문의가 표에 한 줄 들어가야 함: {len(got)}줄"
    row = got[0]
    assert row["maker_id"] == MAKER and row["proposal_id"] == PROPOSAL["id"] and row["contact"] == "010-0000-0000", f"문의 값이 다름: {row}"
    assert PROPOSAL["item"] in row["message"], "문의 글 앞에 받고 싶은 샘플(제품)이 적히지 않음"
    page.goto(base + "/#inbox?tab=sent")
    expect(page.get_by_text(PROPOSAL["item"]).first).to_be_visible(timeout=WAIT)
    step(page, "보낸 문의")
    # 같은 안경에 다시 문의하려 하면(새로 열었을 때): 이미 보낸 문의가 있어 "이미 문의한 안경입니다"이고 새 줄은 생기지 않음
    sent = rows(page, "inquiries")
    page.goto(base + "/#home")
    page.reload()
    login_fake(page, {"proposals": [dict(PROPOSAL)], "inquiries": sent})
    page.goto(base + f"/#ask/{PROPOSAL['id']}")
    expect(page.get_by_text("이미 문의한 안경입니다").first).to_be_visible(timeout=WAIT)
    step(page, "이미 문의함")
    assert len(rows(page, "inquiries")) == 1, "같은 안경에 문의가 두 번 들어감"
