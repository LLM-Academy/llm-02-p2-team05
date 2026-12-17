"""웹이 부르는 AI 주소."""

import base64
import json
import logging
import queue
import threading
from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    Header,
    HTTPException,
    Request,
    UploadFile,
)
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from src import config, supabase
from src.agent import brand_intro, calls, frame, llm, photo_analyze, promo_maker, promo_plan, recommend, registry, tasks, wearing
from src.agent.files import FileError

router = APIRouter(prefix="/ai", dependencies=[Depends(supabase.login)])  # 모두 로그인해야 씀
open_router = APIRouter(prefix="/ai")  # 로그인 없이
MAX_FILE, MAX_ALL, MAX_FILES = 10_000_000, 14_000_000, 6


def run(req: Request, fn, *args, track: bool = True):
    """일을 하고, 그동안 부른 AI의 기록을 남깁니다 (agent/calls.py).

    track이면 시작·끝도 남깁니다 (ai_runs, 관리자 앱 대시보드). 한 요청 안의 준비 일(큰 파일 가져오기)은 track=False.
    """
    rows = calls.start(req.url.path)
    token = supabase.token_of(req)
    started = track and supabase.run_start(token, calls.request_id(), req.url.path)
    ok = False
    try:
        out = fn(*args)
        ok = True
        return out
    except FileError as e:
        raise HTTPException(400, str(e)) from None
    except llm.AIError as e:
        raise HTTPException(503, str(e)) from None
    finally:
        supabase.save_calls(token, rows)
        if started:
            supabase.run_end(token, calls.request_id(), ok)


LIVE = "application/x-ndjson"
log = logging.getLogger("uvicorn.error")


def answer(req: Request, accept: str, fn, *args):
    """화면이 과정을 보고 싶다고 하면(Accept) 한 줄에 하나씩 JSON으로 흘려보냅니다. 마지막 줄은 done(결과)이나 error입니다."""
    if LIVE not in accept:
        return run(req, fn, *args)
    q: queue.SimpleQueue = queue.SimpleQueue()
    route, token = req.url.path, supabase.token_of(req)

    def work():
        llm.watch.set(q.put)
        rows = calls.start(route)
        started = supabase.run_start(token, calls.request_id(), route)
        try:
            last = {"t": "done", "out": fn(*args)}
        except (FileError, llm.AIError) as e:
            last = {"t": "error", "detail": str(e)}
        except Exception:
            log.exception("AI 작업 실패")
            last = {"t": "error", "detail": "AI가 처리하지 못했습니다. 다시 해 주세요."}
        supabase.save_calls(token, rows)  # 마지막 줄을 보내기 전에. 응답이 끝나면 서버가 멈출 수 있음
        if started:
            supabase.run_end(token, calls.request_id(), last["t"] == "done")
        q.put(last)

    def lines():
        threading.Thread(target=work, daemon=True).start()
        while True:
            x = q.get()
            yield json.dumps(x, ensure_ascii=False) + "\n"
            if x["t"] in ("done", "error"):
                return

    return StreamingResponse(lines(), media_type=LIVE, headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})


class FactsIn(BaseModel):
    facts: dict[str, str] = Field(max_length=40)


class ShopsIn(FactsIn):
    wants: dict = {}
    shops: list[dict] = Field(max_length=50)


class LiveIn(FactsIn):
    changed: list[str] = Field(default=[], max_length=20)  # 방금 바꾼 칸 이름


class BrandsIn(BaseModel):
    shop: dict = Field(max_length=10)  # 안경원 매장 정보. 연락처는 넣지 않습니다
    brands: list[dict] = Field(min_length=1, max_length=30)


class CopyIn(FactsIn):
    shop: dict = {}
    brief: dict = Field(default={}, max_length=10)  # A5 홍보 기획안 (있으면 글이 그 메시지를 따름)
    frame: dict = Field(default={}, max_length=6)  # A4 공통 틀


class DesignIn(CopyIn):
    note: str = Field(default="", max_length=200)
    now: dict = {}
    slots: dict[str, str] = Field(default={}, max_length=40)
    photos: dict[str, str] = Field(default={}, max_length=30)
    photo: str = Field(default="", max_length=1_000_000)  # 대표 사진 (base64)
    analysis: dict = Field(default={}, max_length=12)  # A3 사진 분석


class CatalogIn(BaseModel):
    brand: dict[str, str] = Field(default={}, max_length=20)
    products: list[dict[str, str]] = Field(min_length=1, max_length=30)
    note: str = Field(default="", max_length=200)
    avoid: str = Field(default="", max_length=1)  # 다시 만들 때 피할 지금 틀
    photo: str = Field(default="", max_length=1_000_000)  # 표지 사진 (base64)
    part: str = Field(default="", pattern="^(|text|design)$")
    group: dict[str, str] = Field(default={}, max_length=4)  # 보낼 안경원 그룹 {label, trait, lead_product}. 안경원 이름·연락처는 넣지 않습니다


class ChatIn(CopyIn):
    text: str = Field(min_length=1, max_length=500)
    page: dict = {}
    now: dict | None = None


@open_router.get("/status")
def status():
    """어떤 AI를 쓸 수 있는지. 키 값은 돌려주지 않습니다."""
    return {"text": llm.has_text(), "image": llm.has_image(), "text_keys": len(config.gemini_keys())}  # 키 개수만 (관리자 앱 대시보드)


@router.post("/read")
def read(
    req: Request, files: list[UploadFile] = File(default=[]), note: str = Form(default="", max_length=20_000),
    paths: list[str] = Form(default=[]), names: list[str] = Form(default=[]),  # 크기가 커서 Supabase에 올려 둔 파일의 위치와 이름
    brand: str = Form(default="", max_length=6000),  # 이미 적어 둔 브랜드 값 (JSON 글, 선택). 읽은 값과 다르면 알려 줌
    token: str = Depends(supabase.login),
):
    if len(paths) != len(names):
        raise HTTPException(400, "파일 이름이 빠졌습니다. 다시 올려 주세요.")
    if not files and not paths and not note.strip():
        raise HTTPException(400, "파일이나 글을 넣어 주세요.")
    if len(files) + len(paths) > MAX_FILES:
        raise HTTPException(400, f"파일은 한 번에 {MAX_FILES}개까지 올릴 수 있습니다.")
    uploads = []
    for f in files:
        data = f.file.read(MAX_FILE + 1)
        if len(data) > MAX_FILE:
            raise HTTPException(400, f"{f.filename}: 10MB보다 큽니다.")
        uploads.append((f.filename or "", data))
    for path, name in zip(paths, names):
        data = run(req, supabase.take_file, token, path, track=False)
        if len(data) > MAX_FILE:
            raise HTTPException(400, f"{name}: 10MB보다 큽니다.")
        uploads.append((name, data))
    if sum(len(d) for _, d in uploads) > MAX_ALL:
        raise HTTPException(400, "파일을 모두 더해 14MB까지 올릴 수 있습니다.")
    try:
        known = {str(k)[:20]: str(v)[:300] for k, v in list((json.loads(brand) if brand.strip() else {}).items())[:20]}
    except (ValueError, AttributeError):
        known = {}
    return run(req, tasks.read_files, uploads, note, known)


@router.post("/summary")
def summary(req: Request, q: FactsIn):
    return run(req, tasks.summary, q.facts)


class LookIn(BaseModel):
    photo: str = Field(min_length=1, max_length=4_000_000)  # 정면 사진 (base64, data: 머리말은 빼고)


@router.post("/look")
def look(req: Request, q: LookIn):
    """사진을 올리자마자 부릅니다: 정면 사진에서 종류, 테 모양, 림, 색, 소재를 짐작합니다."""
    try:
        photo = base64.b64decode(q.photo, validate=True)
    except ValueError:
        raise HTTPException(400, "사진을 열지 못했습니다.") from None
    return run(req, tasks.look_photo, photo)


def agent(req: Request, name: str, body: BaseModel, subject: dict | None = None):
    """등록된 에이전트(agent/registry.py)를 돌려 {out, source}로 돌려줍니다. source: ai | fallback | empty."""
    def go():
        r = registry.run_agent(name, body, token=supabase.token_of(req), subject=subject, request_id=calls.request_id())
        return {"out": r.out, "source": r.source}
    return run(req, go)


@router.post("/photo_analyze")
def photo_analyze_route(req: Request, q: photo_analyze.In):
    return agent(req, "photo_analyze", q)


@router.post("/frame")
def frame_route(req: Request, q: frame.In):
    return agent(req, "frame", q)


@router.post("/brand_intro")
def brand_intro_route(req: Request, q: brand_intro.In):
    """도매몰 브랜드관 소개 초안 (제품 이야기는 뺌)."""
    return agent(req, "brand_intro", q)


@router.post("/recommend")
def recommend_route(req: Request, q: recommend.In):
    """읽은 데이터로 강점·제품별 추천 대상·홍보 문구 후보 제안 (저장은 사람이 확인한 뒤 화면이)."""
    return agent(req, "recommend", q)


@router.post("/promo")
def promo_route(req: Request, q: promo_maker.In):
    """홍보물 만들기: 지휘자가 계획하고 글·디자인·착샷을 동시에 만듦 (상세페이지 detail · 카탈로그는 /ai/group/catalog). 저장·승인은 하지 않음."""
    return agent(req, "promo_maker", q)


@router.post("/promo_plan")
def promo_plan_route(req: Request, q: promo_plan.In):
    return agent(req, "promo_plan", q)


@router.post("/strengths")
def strengths(req: Request, q: FactsIn):
    """브랜드 강점 보기 가운데 근거가 있는 것을 추천합니다."""
    return run(req, tasks.strengths, q.facts)


@router.post("/shops")
def shops(req: Request, q: ShopsIn):
    return run(req, tasks.shops, q.facts, q.wants, q.shops)


@router.post("/live")
def live(req: Request, q: LiveIn):
    """적는 동안 부르는 검사. 화면이 1초쯤 쉬었다가 부릅니다."""
    return run(req, tasks.live, q.facts, q.changed)


@router.post("/brands")
def brands(req: Request, q: BrandsIn):
    """안경원 도매몰(apps/optical)의 브랜드 추천."""
    return run(req, tasks.brands, q.shop, q.brands)


@router.post("/copy")
def copy(req: Request, q: CopyIn, accept: str = Header("")):
    return answer(req, accept, tasks.copy, q.facts, q.shop, None, "", q.brief, q.frame)


class BlockTextIn(FactsIn):
    shop: dict = {}
    block: str = Field(pattern=r"^[a-z][a-z0-9_]{0,20}$")  # 구역 이름 (data-block)
    slots: dict[str, dict[str, str]] = Field(min_length=1, max_length=12)  # 그 구역의 글 칸 {칸 이름: {en, ko}}
    note: str = Field(default="", max_length=200)


@router.post("/block_text")
def block_text(req: Request, q: BlockTextIn):
    """편집기 구역 모드 2차: 구역 하나의 글만 다시 씁니다 (/ai/copy와 /ai/design 응답은 그대로)."""
    return run(req, tasks.block_text, q.facts, q.shop, q.block, q.slots, q.note)


@router.post("/design")
def design(req: Request, q: DesignIn, accept: str = Header("")):
    try:
        photo = base64.b64decode(q.photo, validate=True)
    except ValueError:
        raise HTTPException(400, "사진을 열지 못했습니다.") from None
    return answer(req, accept, tasks.design, q.facts, q.shop, q.note, q.now, q.slots, q.photos, photo, q.brief, q.frame, q.analysis)


class IdeasIn(BaseModel):
    brand: dict[str, str] = Field(default={}, max_length=20)
    products: list[dict[str, str]] = Field(default=[], max_length=30)


@router.post("/ideas")
def ideas(req: Request, q: IdeasIn):
    """브랜드 한 문장·소개 글·강점·고객층 추천."""
    return run(req, tasks.brand_ideas, q.brand, q.products)


@router.post("/catalog")
def catalog(req: Request, q: CatalogIn):
    """카탈로그 디자인(틀과 색)과 짧은 글."""
    try:
        photo = base64.b64decode(q.photo, validate=True)
    except ValueError:
        raise HTTPException(400, "사진을 열지 못했습니다.") from None
    return run(req, tasks.catalog, q.brand, q.products, q.note, q.avoid, photo, q.part, *([None, q.group] if q.group else []))


@router.post("/message")
def message(req: Request, q: CopyIn):
    return run(req, tasks.message, q.facts, q.shop)


@router.post("/chat")
def chat(req: Request, q: ChatIn, accept: str = Header("")):
    return answer(req, accept, tasks.chat, q.text, q.facts, q.shop, q.page, q.now)


@router.post("/wear")
def wear(
    req: Request, photo: UploadFile = File(), mode: Literal["wear", "product"] = Form("wear"), model: Literal["1", "2", "3", "4", "5", "6", "7", "8"] = Form("1"),
    shot: Literal["zoom", "close", "face", "half", "wide", "full"] = Form("face"),
    pose: Literal["front", "tilt", "turn", "temple", "chin", "cup", "pocket", "walk"] = Form("front"),
    scene: Literal["studio", "beige", "sky", "white", "cafe", "street", "office", "dark"] = Form("studio"),
    angle: Literal["front", "a45", "side", "zoom"] = Form("front"),
    seed: int = Form(1, ge=1, le=1_000_000), note: str = Form("", max_length=300), accept: str = Header(""),
):
    data = photo.file.read(MAX_FILE + 1)
    if len(data) > MAX_FILE:
        raise HTTPException(400, "사진이 10MB보다 큽니다.")
    return answer(req, accept, wearing.make, data, mode, model, pose, scene, seed, shot, note, angle)
