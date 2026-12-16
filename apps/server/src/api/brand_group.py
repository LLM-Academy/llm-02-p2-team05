"""브랜드 웹이 부르는 그룹 주소. 설계: docs/agent/20261216_shop_grouping_ops_v1.md. 브랜드 로그인 토큰으로 Supabase 함수(sql/shop_groups_v1.sql)를 불러
읽고 저장합니다. 화면이 보낸 안경원·점수를 믿지 않고 서버가 DB에서 읽습니다. 안경원 이름·연락처는 돌려주지 않습니다 (번호만)."""

from uuid import UUID

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field

from src import supabase
from src.agent import calls, group, promo, registry
from src.api import ai

router = APIRouter(prefix="/ai/group", dependencies=[Depends(supabase.login)])  # AI를 부르는 주소: 오늘 쓴 횟수(ai_limits)를 1 올림
free = APIRouter(prefix="/ai/group", dependencies=[Depends(supabase.login_free)])  # AI를 안 쓰는 주소: 로그인만 확인, 횟수는 안 올림


def human(req: Request, agent: str, action: str, *, graph: str, subject: dict | None = None, closes: str | None = None, summary: str = "") -> None:
    """사람 확인 지점의 결정을 agent_runs·agent_steps에 남깁니다 (실패해도 일은 그대로)."""
    registry.record_human(supabase.token_of(req), agent, action, graph=graph, subject=subject, closes=closes, summary=summary)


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


@free.post("/compare")
def compare_route(req: Request, q: SetReq):
    """변경 비교 화면의 자료 (읽기만, AI 없음)."""
    return group.compare(supabase.token_of(req), str(q.set_id))


@free.post("/apply")
def apply_route(req: Request, q: ApplyReq):
    """[적용]: 새 판 승인, 이전 판 보관. 큰 변화는 confirm_big이 있어야 함 (없으면 409). AI 없음."""
    out = group.apply(supabase.token_of(req), str(q.set_id), confirm_big=q.confirm_big)
    human(req, "group", "approve", graph="g3", subject={"kind": "group_set", "id": str(q.set_id)}, closes="group_approve", summary="그룹 새 판 적용")
    return out


@free.post("/discard")
def discard_route(req: Request, q: SetReq):
    """[버리기]: 제안만 dismissed. 지금 판은 안 바뀜. AI 없음."""
    out = group.discard(supabase.token_of(req), str(q.set_id))
    human(req, "group", "reject", graph="g3", subject={"kind": "group_set", "id": str(q.set_id)}, closes="group_approve", summary="그룹 제안 버림")
    return out


class ResolveReq(BaseModel):
    table: str = Field(pattern="^(promo_docs|proposal_drafts)$")
    id: str = Field(min_length=1, max_length=60)
    resolution: str = Field(pattern="^(kept|remade|discarded)$")  # 그대로 쓰기·다시 만들기·버리기


class CadenceReq(BaseModel):
    cadence: str = Field(pattern="^(monthly|weekly|manual)$")


class CardReq(BaseModel):
    id: UUID
    status: str = Field(pattern="^(approved|dismissed)$")


@free.post("/check")
def check_route(req: Request):
    """주 1회 점검 (코드만, AI 없음): 브랜드가 그룹 화면을 열 때 부름. 때가 되면 카드를 만들고, 아니면 숫자만 돌려줌."""
    return group.run_check(supabase.token_of(req))


@free.post("/cleanup")
def cleanup_route(req: Request):
    """"정리할 것" 목록: 적용 뒤 아직 안 보낸 카탈로그·메일 초안 중 그룹이 바뀐 것 (AI 없음)."""
    return group.cleanup_list(supabase.token_of(req))


@free.post("/cleanup/resolve")
def resolve_route(req: Request, q: ResolveReq):
    """정리할 것 하나를 고름: kept(그대로 쓰기) · remade(다시 만들기) · discarded(버리기). 보낸 것은 못 바꿈."""
    out = group.resolve(supabase.token_of(req), q.table, q.id, q.resolution)
    human(req, "group", {"kept": "approve", "remade": "edit", "discarded": "reject"}[q.resolution], graph="g3", subject={"kind": q.table, "id": q.id[:60]},
          summary=f"정리할 것: {q.resolution}")
    return out


@free.post("/settings")
def settings_route(req: Request, q: CadenceReq):
    """묶는 주기: monthly(기본) · weekly · manual. 브랜드마다."""
    return group.set_cadence(supabase.token_of(req), q.cadence)


@free.post("/cards")
def cards_route(req: Request):
    """열린 추천 카드 (그룹 점검·다시 묶기 추천)."""
    return {"cards": supabase.rpc_json(supabase.token_of(req), "brand_suggestion_cards", {})}


@free.post("/cards/act")
def card_act_route(req: Request, q: CardReq):
    """카드의 [승인하기]·[나중에]. 승인만으로는 아무것도 돌지 않고, 화면이 해당 주소(예: /ai/group/regroup)를 부름."""
    supabase.rpc_json(supabase.token_of(req), "act_suggestion_card", {"p_id": str(q.id), "p_status": q.status})
    return {"id": str(q.id), "status": q.status}


# ---- 그룹 카탈로그와 맞춤 메일 (promo_v1.sql, 설계: docs/agent/20261215_agent_master_v7.md 3-3·3-5) ----
class CatalogReq(BaseModel):
    group_id: UUID
    brand: dict[str, str] = Field(default={}, max_length=20)  # 브랜드 정보 (이 브랜드가 확인한 글)
    note: str = Field(default="", max_length=200)


class MailReq(BaseModel):
    group_id: UUID
    doc_id: UUID
    brand_name: str = Field(default="", max_length=60)
    catalog_link: str = Field(default="", max_length=20000, pattern="^(|https://.*)$")  # 웹 카탈로그 링크 (공개 주소)


class DocReq(BaseModel):
    doc_id: UUID


class ApproveReq(DocReq):
    what: str = Field(pattern="^(catalog|mail)$")


class SentReq(BaseModel):
    ids: list[UUID] = Field(min_length=1, max_length=60)


@free.post("/list")
def list_route(req: Request):
    """카탈로그를 만들 수 있는 그룹 목록 (안경원은 수만, AI 없음)."""
    return promo.groups(supabase.token_of(req))


@router.post("/catalog")
def catalog_route(req: Request, q: CatalogReq):
    """그룹 카탈로그 한 권: 그룹의 주 카드가 메시지가 되는 기획(A5) → 디자인·글 → 저장 (그룹 스냅샷 포함). PDF는 웹에서 저장·인쇄."""
    return ai.run(req, lambda: promo.catalog(supabase.token_of(req), str(q.group_id), q.brand, q.note, request_id=calls.request_id()))


@router.post("/mail")
def mail_route(req: Request, q: MailReq):
    """안경원마다 병렬로 맞춤 메일 초안 (C3): 카드마다 한 구역, 맞는 제품이 없는 카드는 뺌. proposal_drafts에 저장만 하고 보내지 않음."""
    return ai.run(req, lambda: promo.mail(supabase.token_of(req), str(q.group_id), str(q.doc_id), q.brand_name, q.catalog_link, request_id=calls.request_id()))


@free.post("/promo/approve")
def promo_approve_route(req: Request, q: ApproveReq):
    """카탈로그 한 권 승인, 또는 그 카탈로그의 메일 초안 전부를 한 번에 승인 (카탈로그 승인 뒤에만). AI 없음."""
    out = promo.approve(supabase.token_of(req), str(q.doc_id), q.what)
    human(req, "mail_plan" if q.what == "mail" else "promo_plan", "approve", graph="g3", subject={"kind": "promo_doc", "id": str(q.doc_id)},
          closes="mail_approve" if q.what == "mail" else None, summary="카탈로그 승인" if q.what == "catalog" else "메일 초안 한 번에 승인")
    return out


@free.post("/promo/drafts")
def promo_drafts_route(req: Request, q: DocReq):
    """한 카탈로그의 메일 초안 목록 (읽기만)."""
    return promo.drafts(supabase.token_of(req), str(q.doc_id))


@free.post("/promo/sent")
def promo_sent_route(req: Request, q: SentReq):
    """보냄 표시: 승인된 초안만 sent_at을 찍음. Gmail 임시보관함에 만든 것은 보낸 것이 아니므로 부르지 않음."""
    return promo.mark_sent(supabase.token_of(req), [str(i) for i in q.ids])
