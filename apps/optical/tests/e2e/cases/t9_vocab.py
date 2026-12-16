"""T9 제품군·이미지 (안경원 웹): 제품·브랜드 목록이 뜨고, 브랜드 웹이 올린 제품이 분류 필터에 걸리고, 이미지에 alt가 있음.
깨진 이미지는 실행기가 모든 시험에서 모아 images_optical(T9-03)로 판정. 기준: done_criteria_v3 2절, 분류 값 사전 9절 9번(apps/web/js/vocab.js)."""

import json
from urllib.parse import quote

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect

FAKE = "https://t9-fake.supabase.test"  # 시험이 만든 가짜 DB 주소. 실제 DB를 읽지도 쓰지도 않음
FAKE_CONFIG = f'const AUTH_CONFIG = {{ url: "{FAKE}", key: "t9-fake-key", googleClientId: "" }};'
BRAND = {"id": "b-t9", "name": "시험 브랜드 T9", "motto": "", "story": "", "founded_year": 2005, "target_ages": []}


def row(pid: str, name: str, ptype: str, material: str, colors: list[tuple[str, str]], origin: str) -> dict:
    """제품 표(products)에서 읽는 한 줄과 같은 모양. 값은 브랜드 웹이 올린 값."""
    return {"id": pid, "brand_id": BRAND["id"], "model_name": name, "product_type": ptype, "frame_shape": "라운드", "rim_type": "풀림",
            "lens_width_mm": 48, "bridge_mm": 21, "temple_length_mm": 145, "front_material": material, "weight_g": 14, "price_band": "high",
            "moq": 30, "lead_time_days": 30, "sample_policy": "free", "created_at": "2026-12-16T00:00:00Z", "origin_status": origin,
            "brands": BRAND, "product_colors": [{"color_name": n, "color_group": g, "sort": i} for i, (n, g) in enumerate(colors)],
            "product_images": [], "pages": []}


# 새 값(지금 브랜드 웹이 저장) 한 줄과 옛 값(이 변경 전에 올라간) 한 줄. 둘 다 같은 필터에 걸려야 함
NEW = row("t9-new", "시험 새값 모델", "시력교정 안경", "티타늄", [("블랙", "black"), ("실버", "silver")], "ok")
OLD = row("t9-old", "시험 옛값 모델", "안경", "순티타늄", [("검정", "black"), ("은색", "silver")], "ok")
FILTERS = [("items", "use", "시력교정 안경"), ("items", "mat", "티타늄"), ("items", "color", "블랙"), ("items", "color", "실버")]


def fake_db(page: Page):
    """안경원 웹이 읽는 제품 표를 가짜 값으로 바꿔 줌. 로그인 설정도 가짜로 바꿔 실제 DB로 요청이 가지 않게 함."""
    page.route("**/js/auth_config.js", lambda r: r.fulfill(body=FAKE_CONFIG, content_type="text/javascript"))

    def serve(route):
        url = route.request.url
        if "/rest/v1/products?" in url:
            body = [NEW, OLD] if "offset=0" in url else []
        else:
            body = []
        route.fulfill(body=json.dumps(body), content_type="application/json", headers={"access-control-allow-origin": "*"})
    page.route(f"{FAKE}/**", serve)


@case("T9", items=[])  # 기준 목록에 없는 보조 화면: 사진을 불러오게 하고, 깨진 이미지는 images_optical(T9-03)이 모아 판정
def optical_items(page: Page, base: str):
    page.goto(base + "/#items")
    expect(page.get_by_role("heading", name="제품")).to_be_visible(timeout=WAIT)
    page.wait_for_load_state("networkidle")
    for _ in range(6):  # 아래로 내려 늦게 불러오는 사진까지
        page.mouse.wheel(0, 1600)
        page.wait_for_timeout(300)
    step(page, "제품 목록", full_page=True)


@case("T9", items=[])  # 위와 같음
def optical_brands(page: Page, base: str):
    page.goto(base + "/#brands")
    expect(page.get_by_role("heading", name="브랜드")).to_be_visible(timeout=WAIT)
    page.wait_for_load_state("networkidle")
    step(page, "브랜드 목록", full_page=True)


@case("T9", items=["T9-01"])
def optical_filter_brand_product(page: Page, base: str):
    """브랜드 웹이 올린 제품(새 값·옛 값)이 용도·색·소재·생산지 필터에 모두 걸림. 도매몰의 필터 값은 분류 값 사전(vocab.js)과 같아야 함."""
    fake_db(page)
    page.goto(base + "/#items")
    expect(page.get_by_role("heading", name="제품")).to_be_visible(timeout=WAIT)
    page.wait_for_function("() => ITEMS.some((i) => i.id === 't9-new')", timeout=WAIT)
    # 1) 도매몰이 거르는 값 = 사전 값
    same = page.evaluate("""() => Object.fromEntries([["use", "use"], ["mat", "material"], ["color", "color"], ["origin", "origin"]]
        .map(([k, v]) => [k, JSON.stringify(CAT_ITEM.find((c) => c.k === k).vals) === JSON.stringify(VOCAB[v])]))""")
    assert all(same.values()), f"필터 값이 분류 값 사전과 다릅니다: {same}"
    # 2) 새 값 제품과 옛 값 제품이 필터마다 보임
    missing = []
    for view, k, v in FILTERS:
        page.goto(base + f"/#{view}?{k}={quote(v)}")
        page.wait_for_timeout(300)
        for item in (NEW, OLD):
            if not page.get_by_text(item["model_name"]).first.is_visible():
                missing.append(f"{k}={v}: {item['model_name']}")
    # 생산지 필터는 브랜드 목록에 있음 (제품 목록에는 없음). 올린 제품의 origin_status가 ok면 "국내 제조" 브랜드로 걸림
    page.goto(base + f"/#brands?borigin={quote('국내 제조')}")
    page.wait_for_timeout(300)
    if not page.get_by_text(BRAND["name"]).first.is_visible():
        missing.append("borigin=국내 제조: " + BRAND["name"])
    # 결과가 걸러진 것인지 (아무 값이나 다 보이는 화면이 아님): 맞지 않는 색을 고르면 안 보여야 함
    page.goto(base + f"/#items?color={quote('호피')}")
    page.wait_for_timeout(300)
    assert not page.get_by_text(NEW["model_name"]).first.is_visible(), "필터가 걸러 내지 못합니다 (호피에 제품이 보임)"
    page.goto(base + f"/#brands?borigin={quote('해외 제조')}")
    page.wait_for_timeout(300)
    assert not page.get_by_text(BRAND["name"]).first.is_visible(), "생산지 필터가 걸러 내지 못합니다 (해외 제조에 브랜드가 보임)"
    step(page, "필터 결과", full_page=True)
    assert not missing, "필터에 안 걸림: " + ", ".join(missing)


def alts(page: Page) -> list[str]:
    """alt 속성이 아예 없는 이미지 (꾸밈 그림은 alt="" 로 비워 두면 통과)."""
    return page.evaluate("() => [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => (i.currentSrc || i.src).slice(-80))")


@case("T9", items=["T9-04"])
def img_alt_optical(page: Page, base: str):
    fake_db(page)
    bad = []
    for hash_ in ["#home", "#items", "#brands", "#item/t9-new", "#brand/D1"]:
        page.goto(base + "/" + hash_)
        page.wait_for_load_state("networkidle")
        page.wait_for_timeout(400)
        step(page, hash_.strip("#/") or "home")
        bad += [f"{hash_}: {s}" for s in alts(page)]
    assert not bad, f"alt가 없는 이미지 {len(bad)}개: " + " | ".join(bad[:5])
