"""브랜드 웹이 부르는 그룹 주소. 설계: docs/agent/20261216_shop_grouping_ops_v1.md. 브랜드 로그인 토큰으로 Supabase 함수(sql/shop_groups_v1.sql)를 불러
읽고 저장합니다. 화면이 보낸 안경원·점수를 믿지 않고 서버가 DB에서 읽습니다. 안경원 이름·연락처는 돌려주지 않습니다 (번호만)."""

from uuid import UUID

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel

from src import supabase
from src.agent import calls, group
from src.api import ai

router = APIRouter(prefix="/ai/group", dependencies=[Depends(supabase.login)])


@router.post("/add")
def add_route(req: Request):
    """새 안경원 더하기: 그 안경원만 매칭해 지금 그룹에 더함 (승인 없이, 다른 그룹은 안 바뀜)."""
    return ai.run(req, lambda: group.add_new_shops(supabase.token_of(req), request_id=calls.request_id()))


class SetReq(BaseModel):
    set_id: UUID


class ApplyReq(SetReq):
    confirm_big: bool = False  # 옮겨지는 안경원이 30%를 넘는 "큰 변화"를 확인했는지


@router.post("/regroup")
def regroup_route(req: Request):
    """다시 묶기: 지금 그룹을 입력으로 C2가 묶음을 제안하고 코드가 지금 그룹과 이어 붙임. "제안" 판으로 저장만 하고 아무것도 안 바뀜. 응답은 변경 비교(안경원은 번호만)."""
    return ai.run(req, lambda: group.regroup(supabase.token_of(req), request_id=calls.request_id()))


@router.post("/compare")
def compare_route(req: Request, q: SetReq):
    """변경 비교 화면의 자료 (읽기만, AI 없음)."""
    return group.compare(supabase.token_of(req), str(q.set_id))


@router.post("/apply")
def apply_route(req: Request, q: ApplyReq):
    """[적용]: 새 판 승인, 이전 판 보관. 큰 변화는 confirm_big이 있어야 함 (없으면 409). AI 없음."""
    return group.apply(supabase.token_of(req), str(q.set_id), confirm_big=q.confirm_big)


@router.post("/discard")
def discard_route(req: Request, q: SetReq):
    """[버리기]: 제안만 dismissed. 지금 판은 안 바뀜. AI 없음."""
    return group.discard(supabase.token_of(req), str(q.set_id))
