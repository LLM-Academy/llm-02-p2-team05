"""브랜드 웹이 부르는 그룹 주소. 설계: docs/agent/20261216_shop_grouping_ops_v1.md. 브랜드 로그인 토큰으로 Supabase 함수(sql/shop_groups_v1.sql)를 불러
읽고 저장합니다. 화면이 보낸 안경원·점수를 믿지 않고 서버가 DB에서 읽습니다. 안경원 이름·연락처는 돌려주지 않습니다 (번호만)."""

from fastapi import APIRouter, Depends, Request

from src import supabase
from src.agent import calls, group
from src.api import ai

router = APIRouter(prefix="/ai/group", dependencies=[Depends(supabase.login)])


@router.post("/add")
def add_route(req: Request):
    """새 안경원 더하기: 그 안경원만 매칭해 지금 그룹에 더함 (승인 없이, 다른 그룹은 안 바뀜)."""
    return ai.run(req, lambda: group.add_new_shops(supabase.token_of(req), request_id=calls.request_id()))
