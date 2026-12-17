"""T9 제품군·이미지 (브랜드 웹): EYEON 라인업에 올리는 값이 분류 값 사전(apps/web/js/vocab.js)의 값이고, 이미지에 alt가 있음.
깨진 이미지는 공통 실행기가 모든 시험에서 모아 images_web(T9-03)으로 판정. 기준: done_criteria_v3 2절, 9절 9번.
안경원 웹 쪽 시험은 apps/optical/tests/e2e/cases/t9_vocab.py (optical_filter_brand_product가 T9-01)."""

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect

SCREENS = ["home", "list", "asks", "mall", "goods", "pages", "cata", "brand", "form", "info", "type", "match", "detail", "send", "sent",
           "ready", "more", "share", "buyer", "bookweb", "wear", "about", "signup", "role", "biz", "link"]  # studio.js의 FULL 화면 이름


@case("T9", items=[])  # 기준 목록에 없는 보조 시험: T9-01의 브랜드 쪽(올릴 때 사전 값으로 바뀜). 안경원 쪽은 optical_filter_brand_product
def web_mall_body_in_vocab(page: Page, base: str):
    page.goto(base + "/")
    expect(page.locator("body")).to_be_visible(timeout=WAIT)
    page.wait_for_function("() => typeof mallBody === 'function' && typeof VOCAB === 'object'", timeout=WAIT)
    step(page, "첫 화면")
    bad = page.evaluate("""() => {
      const out = [], mats = ["ti", "tiall", "ac", "mix", "금속", "직접 쓴 소재"], types = TYPES.map((t) => t[0]), colors = COLORS.map((c) => c[0]);
      for (const type of types) for (const material of mats) {
        const b = mallBody({ id: "t9", kind: "optician", a: { name: "T9", type, material, colors, shape: "round", rim: "full", origin: "ok" }, extra: [] });
        const at = `${type}/${material}`, pr = b.product;
        if (!VOCAB.use.includes(pr.product_type)) out.push(`${at}: 종류 ${pr.product_type}`);
        if (material !== "직접 쓴 소재" && !VOCAB.material.includes(pr.front_material)) out.push(`${at}: 소재 ${pr.front_material}`);
        if (pr.temple_material && material !== "직접 쓴 소재" && !VOCAB.material.includes(pr.temple_material)) out.push(`${at}: 다리 소재 ${pr.temple_material}`);
        for (const c of b.colors) if (!VOCAB.color.includes(c.color_name)) out.push(`${at}: 색 ${c.color_name}`);
      }
      return [...new Set(out)];
    }""")
    assert not bad, "분류 값 사전에 없는 값을 올립니다: " + " | ".join(bad[:6])


@case("T9", items=["T9-04"])
def img_alt_web(page: Page, base: str):
    bad = []
    for name in SCREENS:
        page.goto(base + f"/?screen={name}")
        page.wait_for_load_state("domcontentloaded")
        page.wait_for_timeout(500)
        if name in ("home", "mall", "buyer", "wear"):
            step(page, name)
        miss = page.evaluate("() => [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => (i.currentSrc || i.src).slice(-80))")
        bad += [f"{name}: {s}" for s in miss]  # 꾸밈 그림은 alt=""로 비워 두면 통과
    assert not bad, f"alt가 없는 이미지 {len(bad)}개: " + " | ".join(bad[:5])
