"""EyeOn 관리자 앱 (개발자용). 실행: uvicorn src.main:app --reload --port 8798 (apps/admin에서)

화면(web/)과 API(/api)를 한 곳에서 냅니다. 배포할 때는 브랜드 웹(4sight) 안의 /admin 아래에 붙습니다
(under("/admin"), .github/scripts/add_server_to_web.py). 화면은 상대 경로만 써서 두 곳에서 같이 동작합니다.
"""

import json
import logging

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles

from src import config
from src.api import ai, data, tests

WEB = config.ROOT / "web"
app = FastAPI(title="EyeOn 관리자", docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(ai.router)
app.include_router(data.router)
app.include_router(tests.router)

CSP = ("default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self'; img-src 'self' data:; "
       "connect-src 'self' https://*.supabase.co; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")


@app.middleware("http")
async def headers(request: Request, call_next):
    r = await call_next(request)
    r.headers["Content-Security-Policy"] = CSP
    r.headers["X-Frame-Options"] = "DENY"
    r.headers["X-Content-Type-Options"] = "nosniff"
    r.headers["Referrer-Policy"] = "no-referrer"
    r.headers["X-Robots-Tag"] = "noindex, nofollow"
    path = request.url.path[len(request.scope.get("root_path", "")):]  # /admin 아래에 붙어도 같은 기준
    if path.startswith("/api") or path == "/config.js":
        r.headers["Cache-Control"] = "no-store"
    return r


@app.exception_handler(Exception)
async def unknown(request: Request, exc: Exception):
    logging.getLogger("uvicorn.error").exception("관리자 API 실패")
    return JSONResponse({"detail": "처리하지 못했습니다. 서버 로그를 보세요."}, status_code=500)


@app.get("/config.js", include_in_schema=False)
def login_config():
    """화면이 로그인할 때 쓰는 공개 값. 비밀 키는 넣지 않습니다."""
    body = {"url": config.env("SUPABASE_URL"), "key": config.env("SUPABASE_PUBLISHABLE_KEY"), "loginOff": config.login_off()}
    return Response(f"window.ADMIN_CONFIG = {json.dumps(body)};", media_type="text/javascript")


@app.get("/", include_in_schema=False)
def index():
    return FileResponse(WEB / "index.html")


app.mount("/", StaticFiles(directory=WEB), name="web")


def under(prefix: str) -> FastAPI:
    """관리자 앱을 prefix(예: /admin) 아래에 붙인 앱. /admin 은 /admin/ 로 보내 화면의 상대 경로가 맞게 합니다."""
    outer = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

    @outer.get(prefix, include_in_schema=False)
    def slash():
        return RedirectResponse(prefix + "/", status_code=308)

    outer.mount(prefix, app)
    return outer

if missing := [k for k in config.KEYS if not config.env(k)]:
    logging.getLogger("uvicorn.error").warning("관리자 앱 .env에 비어 있는 키: %s", ", ".join(missing))
