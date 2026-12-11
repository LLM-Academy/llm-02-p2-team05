"""AI 부르기. 글은 Gemini, 착샷은 Cloudflare Workers AI를 씁니다."""

import base64
import json
import os
import time
from pathlib import Path

import httpx

PROMPTS = Path(__file__).parent / "prompts"


class AIError(Exception):
    """화면에 그대로 보여 줄 수 있는 쉬운 설명을 담습니다. 키나 주소는 담지 않습니다."""


def has_text() -> bool:
    return bool(os.getenv("GEMINI_API_KEY"))


def has_image() -> bool:
    return bool(os.getenv("CLOUDFLARE_ACCOUNT_ID") and os.getenv("CLOUDFLARE_API_TOKEN"))


def prompt(name: str) -> str:
    return (PROMPTS / f"{name}.md").read_text(encoding="utf-8")


def image_part(data: bytes, mime: str) -> dict:
    return {"inlineData": {"mimeType": mime, "data": base64.b64encode(data).decode()}}


def schema(x) -> dict:
    """짧은 표기를 Gemini의 responseSchema로. 글자는 설명, 리스트는 목록, dict는 묶음, 튜플은 정해진 값."""
    if isinstance(x, dict):
        return {"type": "OBJECT", "properties": {k: schema(v) for k, v in x.items()}, "required": list(x)}
    if isinstance(x, list):
        return {"type": "ARRAY", "items": schema(x[0])}
    if isinstance(x, tuple):
        return {"type": "STRING", "enum": list(x)}
    if x is bool:
        return {"type": "BOOLEAN"}
    return {"type": "STRING", "description": x}


def ask(name: str, data, shape: dict, smart: bool = False, parts: list[dict] | None = None, good=None) -> dict:
    """prompts/<name>.md 지시문으로 묻고 shape 모양의 답을 받습니다. 모양이 틀리면 다시 묻습니다 (모두 3번까지).

    good: 디자인처럼 답이 긴 일. 쓸 만한 답인지 보는 함수이고, 아니면 다음 모델에게 다시 묻습니다."""
    if not has_text():
        raise AIError("AI 키가 없습니다. 서버의 .env에 GEMINI_API_KEY를 넣어 주세요.")
    body = {
        "systemInstruction": {"parts": [{"text": prompt("common") + "\n\n" + prompt(name)}]},
        "contents": [{"role": "user", "parts": [*(parts or []), {"text": json.dumps(data, ensure_ascii=False)}]}],
        "generationConfig": {"responseMimeType": "application/json", "responseSchema": schema(shape)},
    }
    if good:
        out = None
        for model in filter(None, (os.getenv("GEMINI_MODEL_DESIGN"), *DESIGN_MODELS)):
            try:
                out = _gemini(model, body, shape, LONG_WAIT, 1)
            except AIError as e:
                error = e
                continue
            if good(out):
                return out
        if out is None:
            raise error
        return out
    global _rest_until
    if smart and time.monotonic() > _rest_until:
        try:
            return _gemini(os.getenv("GEMINI_MODEL_SMART", "gemini-4-hydrogen"), body, shape, SMART_WAIT)
        except AIError:
            _rest_until = time.monotonic() + SMART_REST  # 붐비면 잠시 작은 모델로
    return _gemini(os.getenv("GEMINI_MODEL_FAST", "gemini-3.5-flash-lite"), body, shape, 60)


# 무료 큰 모델은 붐빌 때 1분 넘게 걸립니다 (2026-12-11 측정: 같은 질문에 6~99초). 작은 모델은 2초.
SMART_WAIT, SMART_REST = 20, 300
# HTML을 쓸 때 앞에서부터 씁니다. 큰 모델(hydrogen)은 138초 걸리고 무료 횟수가 적어 뺐습니다 (2026-12-11 측정: flash는 19~23초).
DESIGN_MODELS, LONG_WAIT = ("gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"), 45  # 모두 더해 웹의 제한(240초) 안
_rest_until = 0.0


def _gemini(model: str, body: dict, shape: dict, wait: float, turns: int = 3) -> dict:
    for turn in range(turns):
        try:
            r = httpx.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                headers={"x-goog-api-key": os.environ["GEMINI_API_KEY"]}, json=body, timeout=wait,
            )
        except httpx.HTTPError:
            raise AIError("AI가 시간 안에 답하지 못했습니다. 잠시 뒤 다시 해 주세요.") from None
        if r.status_code == 429:
            raise AIError("무료 AI를 쓸 수 있는 횟수를 다 썼습니다. 잠시 뒤 다시 해 주세요.")
        if r.status_code == 503 and turn < turns - 1 and wait > SMART_WAIT:  # 작은 모델도 붐비면 잠깐 쉬고 다시
            time.sleep(2 + turn * 3)
            continue
        if r.status_code != 200:
            raise AIError(f"AI가 답하지 못했습니다 ({r.status_code}). 잠시 뒤 다시 해 주세요.")
        try:
            answer = r.json()["candidates"][0]["content"]["parts"]
            out = json.loads("".join(p.get("text", "") for p in answer if not p.get("thought")))
            if isinstance(out, dict) and all(k in out for k in shape):
                return out
        except (KeyError, IndexError, ValueError):
            pass
    raise AIError("AI의 답을 읽지 못했습니다. 다시 해 주세요.")


def draw(text: str, images: list[bytes], seed: int, size: tuple[int, int] = (768, 1024)) -> bytes:
    """사진(JPEG, 512px 아래)과 글로 새 그림을 만듭니다."""
    if not has_image():
        raise AIError("착샷 AI 키가 없습니다. 서버의 .env에 CLOUDFLARE_ACCOUNT_ID와 CLOUDFLARE_API_TOKEN을 넣어 주세요.")
    model = os.getenv("CLOUDFLARE_IMAGE_MODEL", "@cf/black-forest-labs/flux-2-klein-4b")
    form: dict = {"prompt": (None, text), "width": (None, str(size[0])), "height": (None, str(size[1])), "seed": (None, str(seed))}
    for i, img in enumerate(images):
        form[f"input_image_{i}"] = (f"{i}.jpg", img, "image/jpeg")
    try:
        for _ in range(2):  # 까닭 없이 400을 줄 때가 있어 한 번 더 해 봄
            r = httpx.post(
                f"https://api.cloudflare.com/client/v4/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID']}/ai/run/{model}",
                headers={"Authorization": "Bearer " + os.environ["CLOUDFLARE_API_TOKEN"]}, files=form, timeout=120,
            )
            if r.status_code != 400:
                break
    except httpx.HTTPError:
        raise AIError("착샷 AI가 시간 안에 답하지 못했습니다. 다시 해 주세요.") from None
    if r.status_code == 429:
        raise AIError("오늘 무료로 만들 수 있는 착샷을 다 썼습니다.")
    try:
        return base64.b64decode(r.json()["result"]["image"])
    except (KeyError, TypeError, ValueError):
        raise AIError(f"착샷을 만들지 못했습니다 ({r.status_code}). 다른 사진으로 해 주세요.") from None
