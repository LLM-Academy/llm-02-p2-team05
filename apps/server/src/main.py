"""EyeOn 서버 시작 파일. 실행: uvicorn src.main:app --reload (apps/server에서)"""

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src import config
from src.api import ai, brand_ai, brand_group, health, shop_ai

app = FastAPI(title="EyeOn API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.WEB_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(health.router)
app.include_router(ai.open_router)
app.include_router(ai.router)
app.include_router(shop_ai.router)
app.include_router(brand_ai.router)
app.include_router(brand_group.router)
app.include_router(brand_group.free)

if missing := config.missing_keys():
    logging.getLogger("uvicorn.error").warning(".env에 비어 있는 키: %s", ", ".join(missing))
