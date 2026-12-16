"""안경원 도매몰이 부르는 AI 주소 (안경원 팀 B1~B4, B7). 설계: docs/agent/20261215_agent_master_v7.md 1절, 7절.

모두 {out, source}로 돌려줍니다. source는 ai(AI가 만든 것) · fallback(규칙으로 대신) · empty(비움). 결과는 초안이고 저장하지 않습니다 (화면이 [맞아요]를 받아 저장).
"""

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile

from src import supabase
from src.agent import files as docs_files
from src.agent import llm, shop_agents, shop_inquiry, shop_picks
from src.api import ai

router = APIRouter(prefix="/ai", dependencies=[Depends(supabase.login)])  # 로그인해야 씀


@router.post("/wishes_chat")
def wishes_chat(req: Request, q: shop_agents.TalkIn):
    """B4: 이야기 글 → 찾는 안경 전체 + 카드 초안, 되물을 질문 1개."""
    return ai.agent(req, "wishes_chat", q)


@router.post("/want_photo")
def want_photo(req: Request, q: shop_agents.PhotoIn):
    """B7: 안경 사진 1~3장 → 카드 초안 1장."""
    return ai.agent(req, "want_photo", q)


@router.post("/shop_look")
def shop_look(req: Request, q: shop_agents.LookIn):
    """B1: 매장 사진 1~6장 → 분위기·진열·적은 안경 초안."""
    return ai.agent(req, "shop_look", q)


@router.post("/intro_draft")
def intro_draft(req: Request, q: shop_agents.IntroIn):
    """B3: 프로필·폼 → 소개글 초안."""
    return ai.agent(req, "intro_draft", q)


@router.post("/shop_read")
def shop_read(req: Request, files: list[UploadFile] = File(default=[]), note: str = Form(default="", max_length=20_000)):
    """B2: 매장 자료 파일·붙여 넣은 글 → 폼 칸 초안."""
    if not files and not note.strip():
        raise HTTPException(400, "파일이나 글을 넣어 주세요.")
    if len(files) > ai.MAX_FILES:
        raise HTTPException(400, f"파일은 한 번에 {ai.MAX_FILES}개까지 올릴 수 있습니다.")
    texts, parts, info, total = [note] if note.strip() else [], [], [], 0
    for i, f in enumerate(files):
        data = f.file.read(ai.MAX_FILE + 1)
        total += len(data)
        if len(data) > ai.MAX_FILE:
            raise HTTPException(400, f"{f.filename}: 10MB보다 큽니다.")
        if total > ai.MAX_ALL:
            raise HTTPException(400, "파일을 모두 더해 14MB까지 올릴 수 있습니다.")
        try:
            kind, text, raw = docs_files.read(f.filename or "", data)
        except docs_files.FileError as e:
            raise HTTPException(400, f"{f.filename}: {e}") from None
        info.append({"name": f.filename, "kind": kind})
        if text:
            texts.append(text)
        if raw:
            parts += [{"text": f"파일 {i + 1} ({kind})"}, llm.image_part(raw, "image/jpeg" if kind == "photo" else "application/pdf")]
    body = shop_agents.ReadIn(text="\n\n".join(texts)[:60_000], parts=parts)
    out = ai.agent(req, "shop_read", body)
    return {**out, "files": info}





@router.post("/shop_picks")
def shop_picks_route(req: Request, q: shop_picks.PicksIn):
    """B6: 찾는 안경 카드마다 도매몰 안경 추천. 입력이 바뀌었을 때와 [다시 추천]에서만 부름 (저장은 화면)."""
    return ai.agent(req, "shop_picks", q)


@router.post("/inquiry_draft")
def inquiry_draft_route(req: Request, q: shop_inquiry.InquiryIn):
    """B5: 샘플 문의 글 초안. 저장·전송은 하지 않음 (안경원이 고쳐 직접 보냄)."""
    return ai.agent(req, "inquiry_draft", q)
