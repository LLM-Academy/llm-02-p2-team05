"""E2E 공통 실행기: 브랜드 웹(apps/web/tests/e2e)과 안경원 웹(apps/optical/tests/e2e)이 같이 씁니다.

시험은 트랙 파일(cases/t<번호>_<이름>.py)에 함수로 두고 @case로 트랙과 기준 번호를 붙입니다.
기준 번호와 트랙은 docs/agent/20261215_done_criteria_v3.md 2절, 기준 목록 원본은 apps/admin/sql/check_items_v1.json.

    from e2e_common import case, step, fixture, Skip

    @case("T5", items=["T5-01"])
    def send_flow(page, base):
        page.goto(base + "/?screen=send")
        step(page, "제품 고름")   # 단계 화면을 찍어 둠 (통과해도 남김, 검토 작업이 봄)

    @case("T6", items=["T6-03"], ready=False)   # 아직 기능이 없음 → 돌리지 않고 결과는 "unimpl"
    def ask_reaches_brand(page, base): ...

- 시험 이름(함수 이름)은 한 번 정하면 바꾸지 않습니다. 이름이 바뀌면 라운드끼리 비교가 끊깁니다.
- 모든 시험에서 화면 스크립트 오류(pageerror)와 깨진 이미지를 모읍니다. 깨진 이미지는 시험마다 실패시키지 않고,
  끝에 "images_<웹>" 시험(T9-03) 하나로 모아 판정합니다.
결과 파일: {"status": "passed|failed", "web": "...", "cases": [{name, status, ms, message, score(늘 null), detail}]}
  detail: {track, items, shots, broken_images, page_errors, output_ref(늘 null)}
status: passed | failed | skipped(조건이 없어 건너뜀) | unimpl(기능이 아직 없음) | error
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import os
import re
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = ROOT / "apps" / "server" / "tests" / "fixtures"  # 시험 자료 (지어낸 것만). 하네스와 같은 파일을 복사하지 않고 읽음
WAIT = 15_000  # ms
DESKTOP = {"width": 1280, "height": 800}
VIEWPORTS = {"desktop": DESKTOP, "tablet": {"width": 768, "height": 1024}, "mobile": {"width": 375, "height": 812}}
TRACK = re.compile(r"T\d{1,2}")


def fixture(rel: str) -> Path:
    """시험 자료 경로 (예: fixture("specs/spec_txt.txt"), page.set_input_files(str(...)). 없으면 바로 알림."""
    path = FIXTURES / rel
    if not path.exists():
        raise FileNotFoundError(f"시험 자료가 없습니다: {rel} (apps/server/tests/fixtures/README.md)")
    return path


class Skip(Exception):
    """시험할 조건이 없을 때 (시험 계정 비밀번호가 없는 등). 결과는 skipped."""


@dataclass
class Case:
    fn: Callable
    track: str
    items: list[str]
    ready: bool
    viewport: dict

    @property
    def name(self) -> str:
        return self.fn.__name__


REGISTRY: list[Case] = []


def case(track: str, items: list[str] | tuple = (), ready: bool = True, viewport: str = "desktop"):
    """시험 함수에 트랙(T1~T10), 기준 번호, 준비 여부를 붙여 등록합니다."""
    if not TRACK.fullmatch(track):
        raise ValueError(f"트랙은 T1~T10 형식입니다: {track}")

    def wrap(fn):
        if any(c.name == fn.__name__ for c in REGISTRY):
            raise ValueError(f"시험 이름이 겹칩니다: {fn.__name__}")
        REGISTRY.append(Case(fn, track, list(items), ready, VIEWPORTS[viewport]))
        return fn
    return wrap


@dataclass
class _Now:  # 지금 돌고 있는 시험의 화면 저장 위치
    folder: Path | None = None
    shots: list[str] = field(default_factory=list)
    root: Path | None = None


_NOW = _Now()


def _safe(label: str) -> str:
    return re.sub(r"[^0-9A-Za-z가-힣_-]+", "_", label).strip("_")[:40] or "화면"


def step(page, label: str, full_page: bool = False) -> None:
    """지금 화면을 찍어 남깁니다. 통과한 시험도 남겨 검토 작업과 UI 평가가 봅니다."""
    if _NOW.folder is None:
        return
    _NOW.folder.mkdir(parents=True, exist_ok=True)
    path = _NOW.folder / f"{len(_NOW.shots) + 1:02d}_{_safe(label)}.png"
    try:
        page.screenshot(path=str(path), full_page=full_page)
        _NOW.shots.append(str(path.relative_to(_NOW.root)).replace("\\", "/"))
    except Exception as e:  # noqa: BLE001 화면을 못 찍어도 시험 결과는 그대로
        print(f"  (화면 저장 실패: {label}: {e.__class__.__name__})")


BROKEN_JS = """() => [...document.images]
  .filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc)
  .map((i) => i.currentSrc.slice(0, 300))"""


def _load(cases_dir: Path) -> None:
    sys.path.insert(0, str(cases_dir))  # 트랙 파일이 같은 폴더의 도우미(_login.py 등)를 부를 수 있게
    for path in sorted(cases_dir.glob("t*.py"), key=lambda x: int(re.match(r"t(\d+)", x.stem).group(1))):
        spec = importlib.util.spec_from_file_location(f"e2e_cases_{cases_dir.parent.parent.name}_{path.stem}", path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)


def _tracks(only: str) -> set[str]:
    want = {t.strip().upper() for t in only.split(",") if t.strip()}
    bad = [t for t in want if not TRACK.fullmatch(t)]
    if bad:
        raise SystemExit(f"--only는 T1,T5 처럼 씁니다: {bad}")
    return want


def detail_of(track: str, items: list[str], **more) -> dict:
    """결과 detail의 공통 모양 (관리자 앱과 약속한 칸: docs/agent/20261215_build_sessions_v1.md 3절). E2E는 output_ref가 늘 null."""
    return {"track": track, "items": list(items), "shots": [], "broken_images": [], "page_errors": [], "output_ref": None} | more


def run_one(browser, c: Case, base: str, shots: Path) -> dict:
    meta = detail_of(c.track, c.items)
    if not c.ready:
        return {"name": c.name, "status": "unimpl", "ms": 0, "message": "기능이 아직 없어 돌리지 않음 (ready=False)", "score": None, "detail": meta}
    ctx = browser.new_context(viewport=c.viewport, locale="ko-KR")
    page = ctx.new_page()
    errors: list[str] = []
    bad_img: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)[:200]))
    page.on("response", lambda r: bad_img.append(f"{r.status} {r.url[:300]}")
            if r.request.resource_type == "image" and r.status >= 400 else None)
    _NOW.folder, _NOW.shots, _NOW.root = shots / c.name, [], shots
    began = time.monotonic()
    try:
        c.fn(page, base)
        if errors:
            raise AssertionError("화면 스크립트 오류: " + " | ".join(errors[:3]))
        r = {"status": "passed"}
    except Skip as e:
        r = {"status": "skipped", "message": str(e)}
    except Exception as e:  # noqa: BLE001 어떤 실패든 결과로 남김
        r = {"status": "failed", "message": str(e).splitlines()[0][:2000] if str(e) else e.__class__.__name__}
    ms = int((time.monotonic() - began) * 1000)
    step(page, "끝" if r["status"] == "passed" else "실패", full_page=True)
    try:
        bad_img += page.evaluate(BROKEN_JS)
    except Exception:  # noqa: BLE001 페이지가 닫혔으면 응답으로 모은 것만
        pass
    ctx.close()
    meta |= {"shots": _NOW.shots, "broken_images": sorted(set(bad_img))[:30], "page_errors": errors[:5]}
    _NOW.folder = None
    return {"message": ""} | r | {"name": c.name, "ms": ms, "score": None, "detail": meta}


def images_case(web: str, results: list[dict]) -> dict | None:
    """모든 시험에서 모은 깨진 이미지를 시험 하나(T9-03)로 판정합니다."""
    ran = [r for r in results if r["status"] in ("passed", "failed")]
    if not ran:
        return None
    seen: dict[str, list[str]] = {}
    for r in ran:
        for u in r["detail"].get("broken_images", []):
            seen.setdefault(u, []).append(r["name"])
    msg = "; ".join(f"{u} ({', '.join(sorted(set(n))[:3])})" for u, n in list(seen.items())[:10])
    return {"name": f"images_{web}", "status": "failed" if seen else "passed", "ms": 0,
            "message": f"깨진 이미지 {len(seen)}개: {msg}"[:2000] if seen else "",
            "score": None, "detail": detail_of("T9", ["T9-03"], broken_images=list(seen)[:50])}


def main(web: str, cases_dir: Path, argv: list[str] | None = None) -> None:
    from playwright.sync_api import sync_playwright

    ap = argparse.ArgumentParser(description=f"{web} E2E")
    ap.add_argument("--target", required=True)
    ap.add_argument("--out", default="e2e.json")
    ap.add_argument("--shots", default="e2e-shots")
    ap.add_argument("--only", default="", help="이 트랙만 (예: T1,T5). 비우면 전부")
    ap.add_argument("--list", action="store_true", help="시험 목록만 보기")
    a = ap.parse_args(argv)
    _load(cases_dir)
    only = _tracks(a.only)
    todo = [c for c in REGISTRY if not only or c.track in only]
    if a.list:
        for c in todo:
            print(f"{c.track:4} {c.name:32} {','.join(c.items):20} {'' if c.ready else '(미구현)'}")
        return
    base, shots = a.target.rstrip("/"), Path(a.shots)
    shots.mkdir(parents=True, exist_ok=True)
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("E2E_CHROME") or None)  # 내 컴퓨터에 이미 있는 브라우저를 쓸 때
        for c in todo:
            r = run_one(browser, c, base, shots)
            results.append(r)
            print(f"{r['status']:7} {c.track:4} {c.name} {r.get('message', '')}")
        browser.close()
    if img := images_case(web, results):
        results.append(img)
        print(f"{img['status']:7} T9   {img['name']} {img['message'][:200]}")
    status = "failed" if any(r["status"] in ("failed", "error") for r in results) else "passed"
    Path(a.out).write_text(json.dumps({"status": status, "web": web, "cases": results}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"결과: {status} ({a.out}), 화면: {shots}")
