"""웹이 부르는 AI 주소."""

import base64
import json
import logging
import queue
import threading
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from src import supabase
from src.agent import llm, tasks, wearing
from src.agent.files import FileError

router = APIRouter(prefix="/ai", dependencies=[Depends(supabase.login)])  # 모두 로그인해야 씀
open_router = APIRouter(prefix="/ai")  # 로그인 없이
MAX_FILE, MAX_ALL, MAX_FILES = 10_000_000, 14_000_000, 6


def run(fn, *args):
    try:
        return fn(*args)
    except FileError as e:
        raise HTTPException(400, str(e)) from None
    except llm.AIError as e:
        raise HTTPException(503, str(e)) from None


LIVE = "application/x-ndjson"
log = logging.getLogger("uvicorn.error")


def answer(accept: str, fn, *args):
    """화면이 과정을 보고 싶다고 하면(Accept) 한 줄에 하나씩 JSON으로 흘려보냅니다. 마지막 줄은 done(결과)이나 error입니다."""
    if LIVE not in accept:
        return run(fn, *args)
    q: queue.SimpleQueue = queue.SimpleQueue()

    def work():
        llm.watch.set(q.put)
        try:
            q.put({"t": "done", "out": fn(*args)})
        except (FileError, llm.AIError) as e:
            q.put({"t": "error", "detail": str(e)})
        except Exception:
            log.exception("AI 작업 실패")
            q.put({"t": "error", "detail": "AI가 처리하지 못했습니다. 다시 해 주세요."})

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


class CopyIn(FactsIn):
    shop: dict = {}


class DesignIn(CopyIn):
    note: str = Field(default="", max_length=200)
    now: dict = {}
    slots: dict[str, str] = Field(default={}, max_length=40)
    photos: dict[str, str] = Field(default={}, max_length=30)
    photo: str = Field(default="", max_length=1_000_000)  # 대표 사진 (base64)


class ChatIn(CopyIn):
    text: str = Field(min_length=1, max_length=500)
    page: dict = {}
    now: dict | None = None


@open_router.get("/status")
def status():
    """어떤 AI를 쓸 수 있는지. 키 값은 돌려주지 않습니다."""
    return {"text": llm.has_text(), "image": llm.has_image()}


@router.post("/read")
def read(
    files: list[UploadFile] = File(default=[]), note: str = Form(default="", max_length=20_000),
    paths: list[str] = Form(default=[]), names: list[str] = Form(default=[]),  # 크기가 커서 Supabase에 올려 둔 파일의 위치와 이름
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
        data = run(supabase.take_file, token, path)
        if len(data) > MAX_FILE:
            raise HTTPException(400, f"{name}: 10MB보다 큽니다.")
        uploads.append((name, data))
    if sum(len(d) for _, d in uploads) > MAX_ALL:
        raise HTTPException(400, "파일을 모두 더해 14MB까지 올릴 수 있습니다.")
    return run(tasks.read_files, uploads, note)


@router.post("/summary")
def summary(q: FactsIn):
    return run(tasks.summary, q.facts)


@router.post("/shops")
def shops(q: ShopsIn):
    return run(tasks.shops, q.facts, q.wants, q.shops)


@router.post("/copy")
def copy(q: CopyIn, accept: str = Header("")):
    return answer(accept, tasks.copy, q.facts, q.shop)


@router.post("/design")
def design(q: DesignIn, accept: str = Header("")):
    try:
        photo = base64.b64decode(q.photo, validate=True)
    except ValueError:
        raise HTTPException(400, "사진을 열지 못했습니다.") from None
    return answer(accept, tasks.design, q.facts, q.shop, q.note, q.now, q.slots, q.photos, photo)


@router.post("/message")
def message(q: CopyIn):
    return run(tasks.message, q.facts, q.shop)


@router.post("/chat")
def chat(q: ChatIn, accept: str = Header("")):
    return answer(accept, tasks.chat, q.text, q.facts, q.shop, q.page, q.now)


@router.post("/wear")
def wear(
    photo: UploadFile = File(), mode: Literal["wear", "product"] = Form("wear"), model: Literal["1", "2", "3", "4", "5", "6", "7", "8"] = Form("1"),
    shot: Literal["zoom", "close", "face", "half", "wide", "full"] = Form("face"),
    pose: Literal["front", "tilt", "turn", "temple", "chin", "cup", "pocket", "walk"] = Form("front"),
    scene: Literal["studio", "beige", "sky", "white", "cafe", "street", "office", "dark"] = Form("studio"),
    angle: Literal["front", "a45", "side", "zoom"] = Form("front"),
    seed: int = Form(1, ge=1, le=1_000_000), note: str = Form("", max_length=300), accept: str = Header(""),
):
    data = photo.file.read(MAX_FILE + 1)
    if len(data) > MAX_FILE:
        raise HTTPException(400, "사진이 10MB보다 큽니다.")
    return answer(accept, wearing.make, data, mode, model, pose, scene, seed, shot, note, angle)
