"""AI 부르기. 글은 Gemini, 상세페이지·카탈로그 제작(CLAUDE_TASKS)만 Claude, 착샷 그림은 Cloudflare Workers AI를 씁니다."""

import base64
import json
import re
import os
import time
from contextvars import ContextVar
from pathlib import Path

import httpx

from src import config
from src.agent import calls

PROMPTS = Path(__file__).parent / "prompts"


# 만드는 과정을 화면에 보여 줄 때 과정을 받는 함수 (api/ai.py의 answer). 없으면 답만 한 번에 돌려줍니다.
watch: ContextVar = ContextVar("watch", default=None)
# 지금 묻는 지시문 이름과 해시 (기록용, agent/calls.py)
_asking: ContextVar = ContextVar("asking", default={})


def tell(kind: str, **more) -> None:
    if listen := watch.get():
        listen({"t": kind, **more})


class AIError(Exception):
    """화면에 그대로 보여 줄 수 있는 쉬운 설명을 담습니다. 키나 주소는 담지 않습니다."""


def has_text() -> bool:
    return bool(config.gemini_keys()) or bool(os.getenv("ANTHROPIC_API_KEY", "").strip())


# 상세페이지·카탈로그를 만드는 일만 Claude로 부릅니다 (2026-12-17 결정). 나머지는 모두 Gemini.
CLAUDE_TASKS = frozenset({
    "copy", "design", "design_fresh", "design_pick",       # 상세페이지 글·디자인
    "catalog", "catalog_fresh",                            # 카탈로그 글·디자인
    "promo_plan", "promo_director", "promo_critic",        # 홍보물 기획·비평
    "wearing_plan", "wearing_check",                       # 착용 사진 계획·같은 안경인지 확인
})


def _claude_on(name: str) -> bool:
    """CLAUDE_TASKS에 든 일이고 ANTHROPIC_API_KEY가 있으면 Claude로 부릅니다. 키가 없으면 Gemini."""
    return name in CLAUDE_TASKS and bool(os.getenv("ANTHROPIC_API_KEY", "").strip())


# Gemini 키 여러 개 (GEMINI_API_KEY, _2, _3 ...). 한 키가 429면 잠시 쉬게 하고 다음 키로 다시 부릅니다.
# 무료 한도는 키가 아니라 Google 프로젝트마다 셉니다. 키를 서로 다른 프로젝트에서 만들어야 한도가 늘어납니다
# (https://aistudio.google.com/docs/rate-limits, 2026-12-14 확인).
KEY_REST = 60  # 429를 받은 키를 쉬게 하는 초 (분당 한도는 1분이면 풀림. 하루 한도면 다시 429를 받고 또 쉼)
_key_rest: dict[int, float] = {}  # 키 번호(1부터) → 이때까지 쉼. 서버가 켜져 있는 동안만 기억
_key: ContextVar = ContextVar("key", default=1)  # 지금 부르는 키 번호
_cf_rest: dict[int, float] = {}  # 착샷 계정 번호(1부터) → 이때까지 쉼. 서버가 켜져 있는 동안만 기억


def _pick(total: int, rest: dict[int, float], skip: set[int] = frozenset()) -> int | None:
    """번호(1부터 total까지) 가운데 쉬지 않는 앞 번호. 모두 쉬면 쉬는 시간이 가장 먼저 끝나는 번호. skip은 고르지 않음."""
    free = [k for k in range(1, total + 1) if k not in skip and rest.get(k, 0) <= time.monotonic()]
    if free:
        return free[0]
    left = [k for k in range(1, total + 1) if k not in skip]
    return min(left, key=lambda k: rest.get(k, 0)) if left else None


def _pick_key(skip: set[int] = frozenset()) -> int | None:
    return _pick(len(config.gemini_keys()), _key_rest, skip)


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
    system = prompt("common") + "\n\n" + prompt(name)
    _asking.set({"prompt": name, "prompt_hash": calls.phash(system)})
    if _claude_on(name):  # 높은 일(smart, 디자인)은 Sonnet, 나머지는 Haiku
        tell("ai", name=name)
        level = "SMART" if (smart or good) else "FAST"
        wait = CLAUDE_LONG_WAIT if good else CLAUDE_SMART_WAIT if smart else CLAUDE_FAST_WAIT
        for _ in range(2 if good else 1):  # 디자인처럼 쓸 만하지 않은 답이면 한 번 더
            out = _claude(config.DEFAULT_MODELS["claude"][level], system, parts, data, shape, wait)
            if not good or good(out):
                return out
            calls.mark_last("low_quality")
        return out
    body = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [*(parts or []), {"text": json.dumps(data, ensure_ascii=False)}]}],
        "generationConfig": {"responseMimeType": "application/json", "responseSchema": schema(shape)},
    }
    tell("ai", name=name)
    if good:
        out = None
        models = [m for m in (os.getenv("GEMINI_MODEL_DESIGN"), *DESIGN_MODELS) if m]
        for model in models:
            try:  # 조용하면 다음 모델로. 마지막 모델은 끝까지 기다립니다.
                out = _gemini(model, body, shape, LONG_WAIT, 1, LONG_WAIT if model == models[-1] else QUIET)
            except AIError as e:
                error = e
                continue
            if good(out):
                return out
            calls.mark_last("low_quality")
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
# 이만큼 한 글자도 안 오면 붐비는 것으로 봅니다 (2026-12-11 측정: 첫 글자까지 2.6~8.5초).
QUIET = 15
_rest_until = 0.0

# Claude 기다리는 시간(초). 이만큼 글자가 안 와도 기다리고, 전체도 이 시간 안에 끝나야 합니다.
# 서버 함수 제한 300초(apps/server/vercel.json), 웹 제한 295초(apps/web/js/ai.js) 안쪽. 2026-12-17에 늘림.
CLAUDE_FAST_WAIT, CLAUDE_SMART_WAIT, CLAUDE_LONG_WAIT = 90, 150, 240
_claude_client = None


def _claude_api():
    global _claude_client
    if _claude_client is None:
        import anthropic  # Claude를 켤 때만 필요

        _claude_client = anthropic.Anthropic(max_retries=1)  # ANTHROPIC_API_KEY를 읽음
    return _claude_client


def json_schema(x) -> dict:
    """짧은 표기(schema와 같음)를 Claude 구조화 출력의 JSON Schema로."""
    if isinstance(x, dict):
        return {"type": "object", "properties": {k: json_schema(v) for k, v in x.items()}, "required": list(x),
                "additionalProperties": False}
    if isinstance(x, list):
        return {"type": "array", "items": json_schema(x[0])}
    if isinstance(x, tuple):
        return {"type": "string", "enum": list(x)}
    if x is bool:
        return {"type": "boolean"}
    return {"type": "string", "description": x}


CLAUDE_IMAGES = ("image/jpeg", "image/png", "image/gif", "image/webp")


def _claude_part(p: dict) -> dict | None:
    """Gemini 모양의 조각(image_part, {"text"})을 Claude 내용 조각으로. PDF는 document, 사진은 image.

    워드·PPT·엑셀 원본은 Claude가 받지 않아 뺍니다 (None). 그 파일은 글로 바꾼 것이 data에 함께 갑니다."""
    if "text" in p:
        return {"type": "text", "text": p["text"]}
    d = p["inlineData"]
    if d["mimeType"] == "application/pdf":
        kind = "document"
    elif d["mimeType"] in CLAUDE_IMAGES:
        kind = "image"
    else:
        return None
    return {"type": kind, "source": {"type": "base64", "media_type": d["mimeType"], "data": d["data"]}}


def _claude(model: str, system: str, parts: list[dict] | None, data, shape: dict, wait: float, turns: int = 2) -> dict:
    import anthropic

    content = [*filter(None, (_claude_part(p) for p in parts or [])), {"type": "text", "text": json.dumps(data, ensure_ascii=False)}]
    kw = {"model": model, "max_tokens": 32000, "system": system, "messages": [{"role": "user", "content": content}],
          "output_config": {"effort": "low" if "haiku" in model else "medium",
                            "format": {"type": "json_schema", "schema": json_schema(shape)}}}
    if model == "claude-sonnet-5-5":  # 안전 분류기가 거절하면 서버가 다른 모델로 이어서 답함
        kw |= {"betas": ["server-side-fallback-2026-07-01"], "fallbacks": "default"}
    for turn in range(turns):
        tell("model", model=model)
        began, note = time.monotonic(), {}

        def log(status: str, **more):
            calls.add("claude", model, status, began, attempt=turn + 1, first=note.get("first"), tokens=note.get("tokens"),
                      key_slot=1, **_asking.get(), **more)
        end = began + wait
        try:
            with _claude_api().with_options(timeout=wait).beta.messages.stream(**kw) as s:
                for piece in s.text_stream:
                    if time.monotonic() > end:
                        raise AIError(LATE)
                    if piece:
                        note.setdefault("first", time.monotonic())
                        tell("text", text=piece)
                msg = s.get_final_message()
        except AIError as e:
            log("timeout", error=str(e))
            raise
        except (anthropic.APITimeoutError, anthropic.APIConnectionError):
            log("timeout", error=LATE)
            raise AIError(LATE) from None
        except anthropic.RateLimitError:
            e = AIError("AI를 쓸 수 있는 횟수를 잠시 다 썼습니다. 1분 뒤 다시 해 주세요.")
            log("rate_limit", http_status=429, error=str(e))
            raise e from None
        except anthropic.AuthenticationError:
            e = AIError("AI 키가 맞지 않습니다. 서버의 ANTHROPIC_API_KEY를 확인해 주세요.")
            log("error", http_status=401, error=str(e))
            raise e from None
        except anthropic.APIStatusError as err:
            busy = err.status_code in (503, 529)
            e = AIError(f"AI가 답하지 못했습니다 ({err.status_code}). 잠시 뒤 다시 해 주세요.")
            log("busy" if busy else "error", http_status=err.status_code, error=str(e))
            if busy and turn < turns - 1:
                time.sleep(3)
                continue
            raise e from None
        note["tokens"] = (msg.usage.input_tokens, msg.usage.output_tokens)
        if msg.stop_reason == "refusal":
            e = AIError("AI가 이 요청에는 답하지 않았습니다. 내용을 바꿔 다시 해 주세요.")
            log("error", http_status=200, error=str(e))
            raise e
        try:
            out = json.loads("".join(b.text for b in msg.content if b.type == "text"))
            if isinstance(out, dict) and all(k in out for k in shape):
                log("ok", http_status=200)
                return out
        except ValueError:
            pass
        log("bad_shape", http_status=200)
    raise AIError("AI의 답을 읽지 못했습니다. 다시 해 주세요.")


def _gemini(model: str, body: dict, shape: dict, wait: float, turns: int = 3, quiet: float | None = None) -> dict:
    tried: set[int] = set()  # 이 질문에서 429를 받은 키
    _key.set(_pick_key() or 1)
    turn = 0
    while turn < turns:
        tell("model", model=model)  # 화면은 여기서부터 새로 받아 적습니다
        began, note, key = time.monotonic(), {}, _key.get()

        def log(status: str, **more):
            calls.add("gemini", model, status, began, attempt=turn + 1, first=note.get("first"), tokens=note.get("tokens"),
                      key_slot=key, **_asking.get(), **more)
        try:
            if watch.get():
                status, text = _gemini_live(model, body, wait, quiet or wait, note)
                r = None
            else:
                r = _gemini_once(model, body, wait)
                status, text = r.status_code, (r.text if r.status_code != 200 else "")
        except AIError as e:
            log("timeout", error=str(e))
            raise
        if status == 429:
            e = AIError("무료 AI를 쓸 수 있는 횟수를 다 썼습니다. 잠시 뒤 다시 해 주세요.")
            log("rate_limit", http_status=429, error=str(e))
            _key_rest[key] = time.monotonic() + KEY_REST
            tried.add(key)
            nxt = _pick_key(tried)
            if nxt is None:
                raise e
            _key.set(nxt)  # 다음 키로 같은 질문을 다시 (횟수에 넣지 않음)
            continue
        if status == 503 and turn < turns - 1 and wait > SMART_WAIT:  # 작은 모델도 붐비면 잠깐 쉬고 다시
            log("busy", http_status=503)
            time.sleep(2 + turn * 3)
            turn += 1
            continue
        if status != 200:
            why = _reason(text)
            e = AIError(f"AI가 답하지 못했습니다 ({status}{': ' + why if why else ''}). 잠시 뒤 다시 해 주세요.")
            log("busy" if status == 503 else "error", http_status=status, error=str(e))
            raise e
        try:
            if r is not None:
                answer = r.json()
                note["tokens"] = _tokens(answer)
                text = _said(answer)
            out = json.loads(text)
            if isinstance(out, dict) and all(k in out for k in shape):
                log("ok", http_status=200)
                return out
        except (KeyError, IndexError, ValueError):
            pass
        log("bad_shape", http_status=200)
        turn += 1
    raise AIError("AI의 답을 읽지 못했습니다. 다시 해 주세요.")


def _reason(body: str) -> str:
    """구글이 돌려준 오류 사유 한 줄 (키는 가려서). 없으면 빈 글."""
    try:
        msg = str(json.loads(body)["error"]["message"])
    except (ValueError, KeyError, TypeError):
        return ""
    return re.sub(r"AIza\S+|AQ\.\S+", "***", msg)[:160]


def _tokens(answer: dict) -> tuple | None:
    """Gemini가 알려 준 (입력, 출력) 토큰 수. 없으면 None."""
    use = answer.get("usageMetadata") if isinstance(answer, dict) else None
    if not use:
        return None
    return use.get("promptTokenCount"), use.get("candidatesTokenCount")


LATE = "AI가 시간 안에 답하지 못했습니다. 잠시 뒤 다시 해 주세요."


def _address(model: str, how: str) -> dict:
    return {"url": f"https://generativelanguage.googleapis.com/v1beta/models/{model}:{how}",
            "headers": {"x-goog-api-key": _key_value()}}


def _key_value() -> str:
    keys = config.gemini_keys()
    if not keys:
        raise AIError("AI 키가 없습니다. 서버의 .env에 GEMINI_API_KEY를 넣어 주세요.")
    return keys[min(_key.get(), len(keys)) - 1]


def _said(answer: dict) -> str:
    return "".join(p.get("text", "") for p in answer["candidates"][0]["content"]["parts"] if not p.get("thought"))


def _gemini_once(model: str, body: dict, wait: float) -> httpx.Response:
    try:
        return httpx.post(**_address(model, "generateContent"), json=body, timeout=wait)
    except httpx.HTTPError:
        raise AIError(LATE) from None


def _gemini_live(model: str, body: dict, wait: float, quiet: float, note: dict | None = None) -> tuple[int, str]:
    """답을 쓰는 대로 조금씩 받아 화면에 알립니다. wait: 전체 시간 제한, quiet: 글자가 안 와도 기다리는 시간.

    note: 기록용으로 첫 글자가 온 때(first)와 토큰 수(tokens)를 적어 줍니다."""
    note = {} if note is None else note
    last = time.monotonic()
    end, text = last + wait, ""
    try:
        with httpx.stream("POST", **_address(model, "streamGenerateContent?alt=sse"), json=body, timeout=min(wait, quiet)) as r:
            if r.status_code != 200:
                r.read()
                return r.status_code, r.text
            for row in r.iter_lines():
                if time.monotonic() > min(end, last + quiet):
                    raise AIError(LATE)
                if not row.startswith("data:"):
                    continue
                try:
                    chunk = json.loads(row[5:])
                except ValueError:
                    continue
                if isinstance(chunk, dict) and chunk.get("usageMetadata"):
                    note["tokens"] = _tokens(chunk)
                try:
                    piece = _said(chunk)
                except (KeyError, IndexError, TypeError):
                    continue  # 글이 없는 조각 (끝 알림 등)
                if piece:
                    text, last = text + piece, time.monotonic()
                    note.setdefault("first", last)
                    tell("text", text=piece)
    except httpx.HTTPError:
        raise AIError(LATE) from None
    return 200, text


def draw(text: str, images: list[bytes], seed: int, size: tuple[int, int] = (768, 1024)) -> bytes:
    """사진(JPEG, 512px 아래)과 글로 새 그림을 만듭니다. Cloudflare 계정이 여럿이면 429를 받을 때 다음 계정으로 다시 부릅니다."""
    if not has_image():
        raise AIError("착샷 AI 키가 없습니다. 서버의 .env에 CLOUDFLARE_ACCOUNT_ID와 CLOUDFLARE_API_TOKEN을 넣어 주세요.")
    try:
        pairs = config.cloudflare_pairs()
    except ValueError as e:
        raise AIError(str(e)) from None
    if not pairs:
        raise AIError("착샷 AI 키가 없습니다. 서버의 .env에 CLOUDFLARE_ACCOUNT_ID와 CLOUDFLARE_API_TOKEN을 넣어 주세요.")
    model = os.getenv("CLOUDFLARE_IMAGE_MODEL", "@cf/black-forest-labs/flux-2-klein-4b")
    form: dict = {"prompt": (None, text), "width": (None, str(size[0])), "height": (None, str(size[1])), "seed": (None, str(seed))}
    for i, img in enumerate(images):
        form[f"input_image_{i}"] = (f"{i}.jpg", img, "image/jpeg")
    tried: set[int] = set()
    slot = _pick(len(pairs), _cf_rest) or 1  # 지금 부르는 계정 번호(1부터)
    began, tries = time.monotonic(), 0
    try:
        while True:
            account, token = pairs[slot - 1]
            tries += 1
            r = httpx.post(
                f"https://api.cloudflare.com/client/v4/accounts/{account}/ai/run/{model}",
                headers={"Authorization": "Bearer " + token}, files=form, timeout=120,
            )
            if r.status_code == 429:  # 이 계정 한도 초과: 잠시 쉬게 하고 다음 계정으로 (횟수에 넣지 않음)
                e = AIError("오늘 무료로 만들 수 있는 착샷을 다 썼습니다.")
                calls.add("cloudflare", model, "rate_limit", began, attempt=tries, http_status=429, error=str(e), key_slot=slot)
                _cf_rest[slot] = time.monotonic() + KEY_REST
                tried.add(slot)
                nxt = _pick(len(pairs), _cf_rest, tried)
                if nxt is None:
                    raise e
                slot, began = nxt, time.monotonic()
                continue
            if r.status_code == 400 and tries == 1:  # 까닭 없이 400을 줄 때가 있어 한 번 더 해 봄
                calls.add("cloudflare", model, "error", began, attempt=tries, http_status=400, key_slot=slot)
                began = time.monotonic()
                continue
            break
    except httpx.HTTPError:
        e = AIError("착샷 AI가 시간 안에 답하지 못했습니다. 다시 해 주세요.")
        calls.add("cloudflare", model, "timeout", began, attempt=tries, error=str(e), key_slot=slot)
        raise e from None
    try:
        out = base64.b64decode(r.json()["result"]["image"])
    except (KeyError, TypeError, ValueError):
        e = AIError(f"착샷을 만들지 못했습니다 ({r.status_code}). 다른 사진으로 해 주세요.")
        calls.add("cloudflare", model, "error", began, attempt=tries, http_status=r.status_code, error=str(e), key_slot=slot)
        raise e from None
    calls.add("cloudflare", model, "ok", began, attempt=tries, http_status=r.status_code, key_slot=slot)
    return out
