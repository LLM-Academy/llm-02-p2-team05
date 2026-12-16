"""EyeOn 관리자 앱 (개발자용). 실행: uvicorn src.main:app --reload --port 8798 (apps/admin에서)

화면(web/)과 API(/api)를 한 곳에서 냅니다. 사용자 웹과 다른 Vercel 프로젝트에 올립니다.
"""

import json
import logging

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from src import config
from src.api import ai, checks, data, overview, reviews, team, tests

WEB = config.ROOT / "web"
app = FastAPI(title="EyeOn 관리자", docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(ai.router)
app.include_router(data.router)
app.include_router(tests.router)
app.include_router(team.router)
app.include_router(checks.router)
app.include_router(reviews.router)
app.include_router(overview.router)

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
    if request.url.path.startswith("/api") or request.url.path == "/config.js":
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

if missing := [k for k in config.KEYS if not config.env(k)]:
    logging.getLogger("uvicorn.error").warning("관리자 앱 .env에 비어 있는 키: %s", ", ".join(missing))
