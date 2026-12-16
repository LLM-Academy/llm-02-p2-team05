# 서버: 안경원 그룹 묶기(C2) 표·새 안경원 더하기·다시 묶기·정리할 것

- 날짜: 2026-12-16
- 담당: 총괄 창이 연 자식 창 (서버 그룹)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/서버-shop-groups` / ① 단계 PR

## 요청
- 브랜드 웹의 안경원 그룹 묶기(C2)와 추천 카드를 서버에 만든다. 운영 설계는 `docs/agent/20261216_shop_grouping_ops_v1.md` (v7 3-3의 "바뀌면 다시 묶기 추천"을 대체).
- 단계마다 PR: ① 표·새 안경원 더하기 ② 다시 묶기·비교·적용 ③ 정리할 것·점검 카드·주기 설정. 카탈로그·메일 초안(F6)보다 먼저 스냅샷 칸이 있어야 함.

## 결정
- ① 새 안경원 더하기는 코드가 고른다 (AI 아님): 그룹 앞세울 제품과의 `fit_base`가 가장 높은 그룹, 동점이면 구성원이 많은 그룹, 60점 미만이면 "새로 들어온 곳". 매칭은 그 안경원 × 그룹 앞세울 제품만 (기존 `match.compute` 재사용).
- 규칙으로 대신한 점수(AI 실패)는 그룹 고르는 데 쓰지 않는다. 가짜 점수로 그룹에 넣는 것보다 "새로 들어온 곳"이 되돌리기 쉽다.
- 승인한 판이 없으면 더하기는 아무것도 하지 않는다 (첫 판은 ②의 다시 묶기에서 만듦).
- F6 표(`promo_docs`, `proposal_drafts`)는 아직 없어서 스냅샷 다섯 칸은 표가 있을 때만 `alter`하고, F6 SQL이 같은 칸을 가져야 한다고 SQL 주석에 적음. `proposals`는 안경원도 읽는 표라서 그룹 칸을 더하지 않고, 브랜드만 읽는 `proposal_group_marks`(보낼 때의 그룹 이름, insert만)에 둠 (보안 검토 반영). 매칭 호출은 제품 8 × 안경원 20곳 ≤16번으로 상한.
- 새 주소는 `/ai/group/*`, 호출 기록 허용 목록은 `ai_calls_v12.sql` (v11을 이어서). AI를 쓰지 않는 적용·버리기·점검은 기록 대상이 아님.
- 고르지 않은 것: 브랜드 웹 파일, `brand_ai.py`(다른 창 PR과 겹치지 않게 새 라우터 파일), `my_picks()`.

## 바꾼 파일
- `apps/server/sql/shop_groups_v1.sql`, `apps/server/sql/ai_calls_v12.sql`
- `apps/server/src/agent/group.py`, `apps/server/src/api/brand_group.py`, `apps/server/src/main.py`
- `apps/server/tests/test_shop_groups.py`, `apps/server/README.md`

## 검증
- `python -m pytest tests/test_shop_groups.py` 통과 (가짜 매칭·가짜 Supabase). 전체 `pytest tests`는 다른 창의 시험 이름 중복 1건(`mall_publish_then_listed`) 외 통과.
- SQL은 파일만 씀. 실제 DB 적용은 총괄 창이 함 (미확인).

## 남은 일
- ② 다시 묶기·비교·적용, ③ 정리할 것·점검 카드·주기 설정.
