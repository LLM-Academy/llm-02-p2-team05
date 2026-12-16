"""브랜드 웹이 부르는 AI 주소: 매칭(C1)과 받은 문의 정리(D1). 설계: docs/agent/20261215_agent_master_v7.md 1절, 3-3, 3-4, 5-4.

둘 다 브랜드 로그인 토큰으로 Supabase 함수를 불러 입력을 읽고(sql/match_notes_v1.sql) 저장합니다. 화면이 보낸 글을 AI 입력으로 쓰지 않습니다
(안경원 글·문의 의도를 브랜드나 안경원이 꾸며 낼 수 없게). 브랜드 회원이 아니면 함수가 거절하고 403을 돌려줍니다.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field

from src import supabase
from src.agent import calls, inquiry_digest, match
from src.api import ai

router = APIRouter(prefix="/ai", dependencies=[Depends(supabase.login)])  # 로그인해야 씀


class MatchReq(BaseModel):
    product_id: str = Field(min_length=1, max_length=60)  # 내 제품의 번호 (DB에서 내 것인지 확인)
    shop_ids: list[UUID] = Field(min_length=1, max_length=match.MAX_SHOPS)


class DigestReq(BaseModel):
    limit: int = Field(default=60, ge=1, le=100)  # 읽어 볼 최근 문의 수 (새로 정리하는 것은 그중 20건까지)


@router.post("/match")
def match_route(req: Request, q: MatchReq):
    """C1: 제품 1개 × 안경원 ≤10곳 → 카드별 맞음과 가장 맞는 카드, final 점수. 같은 입력이면 저장본을 씀. 기존 /ai/shops는 그대로 둠."""
    return ai.run(req, lambda: match.compute(supabase.token_of(req), q.product_id, [str(i) for i in q.shop_ids], request_id=calls.request_id()))


@router.post("/inquiry_digest")
def inquiry_digest_route(req: Request, q: DigestReq):
    """D1: 받은 문의 → 요약·의도(want_id)·우선순위 저장. 브랜드가 문의를 열 때만 부름. 문의 원문은 돌려주지도 다시 저장하지도 않음."""
    return ai.run(req, lambda: inquiry_digest.compute(supabase.token_of(req), limit=q.limit, request_id=calls.request_id()))
