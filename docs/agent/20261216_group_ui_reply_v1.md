# 그룹 화면(groups.js) 질문 7개 답변과 서버 쪽 할 일

- 작성: 2026-12-16. 근거: `apps/server/src/api/brand_group.py`, `src/agent/group.py`, `src/agent/promo.py`, `sql/shop_groups_v1.sql` (읽은 코드), 운영 DB 조회(읽기만, 같은 날).

## 먼저: "주 고객(40~50대)"이 없는 이유

- **제품이 DB에 없어서가 아닙니다.** 제품은 1,375건 있습니다 (운영 DB `products`, 2026-12-16 조회).
- 서버가 안경원 나이대·고객층을 **아예 모릅니다.** SQL 어디에도 그런 칸이 없습니다.
- 그룹은 안경원이 올린 "찾는 안경 카드"(`shop_wants`)와 이 브랜드의 매칭 점수(`match_results`)로 묶습니다. 묶음의 이름(label)과 특징(trait)은 **제품 이름과 점수 경향으로만** 쓰게 되어 있습니다 (`prompts/group.md`).
- 그러니 "40~50대"는 지금 어디서도 만들 수 없는 값입니다. 화면에 넣으면 지어낸 값이 됩니다.
- 다른 걱정: 찾는 안경 카드가 DB에 **3건뿐**입니다. 실제 데이터로는 그룹이 거의 안 나올 수 있어, 화면 확인은 시험용 데이터(최근 커밋 e2e fixtures)로 해야 합니다.

## 질문별 답

| # | 답 | 서버 수정 |
| --- | --- | --- |
| 1 제안 판 번호 | 맞습니다. `brand_group_inputs`에 `suggested {id, version, input_hash}`가 이미 있고, `/regroup` 응답에는 `set_id`가 있습니다. 이미 만들어 둔 제안을 다시 열 때를 위해 `/check`(또는 `/list`)에도 넣겠습니다. `/check` 응답에 이미 있는지는 `[확인 필요]` | 필요 (작음) |
| 2 안경원 번호·새로 들어온 수 | 지금 `/list`는 `members`가 **수**만입니다. 데이터는 있습니다 (`members[].shop_id`, `added_at`). 그룹마다 `shop_ids`와 `new_count`(지난 점검 뒤 들어온 수)를 더하겠습니다. 이름은 서버가 안 주는 것이 맞고, 화면이 `MK.shops`로 붙입니다 | 필요 |
| 3 주 고객 | 위 설명대로 값이 없습니다. **카드에서 빼고 `trait`(특징)만** 쓰세요. 연령대를 넣고 싶으면 안경원 정보 수집부터 정해야 합니다 (기획 결정) | 없음 |
| 4 보낸 기록의 그룹 이름 | 쓰는 함수 `record_proposal_group(p_proposal, p_label, p_set)`는 DB에 있지만, **부르는 코드가 서버·웹 어디에도 없습니다.** 읽는 주소도 없습니다. 정해야 할 것: 보내기 직후 이 함수를 부르는 곳(웹 보내기 코드 또는 서버), 읽기는 브랜드 본인만 `select` 가능 | 결정 필요 |
| 5 큰 변화 확인·정리할 것 | **화면 쪽 몫**이 자연스럽습니다. 서버는 이미 줍니다: `/compare`의 `big`·`stats.moved_pct`, `/cleanup`의 `items[]`(`text`, `choices`, `added`, `removed`), 고르기는 `/cleanup/resolve`. 큰 변화면 확인 창을 띄우고 `confirm_big: true`로 `/apply`를 부르면 됩니다 | 없음 |
| 6 "선택한 그룹으로 진행" 다음 | 이어 붙여도 됩니다. `promo_group.js`는 `group_id`가 필요한데 `/list`의 `id`가 그 값입니다. 그룹 화면도 `/list`를 같은 원본으로 쓰면 두 곳이 하나로 정리됩니다. 단 `/list`는 "새로 들어온 곳"과 앞세울 제품이 없는 그룹을 뺍니다. 화면에도 그렇게 보이는 것이 맞습니다 | 없음 |
| 7 DB 적용 | **들어가 있습니다.** 테이블 6개(`shop_group_sets`, `shop_groups`, `shop_group_members`, `proposal_group_marks`, `promo_docs`, `proposal_drafts`)와 함수 6개를 운영 DB에서 확인했습니다 (2026-12-16) | 없음 |

## 내가 구현할 것

1. `/ai/group/list`: 그룹마다 `shop_ids`, `new_count` 추가, 응답 맨 위에 `suggested` 추가.
2. `/ai/group/check`: 응답에 `suggested`가 있는지 확인하고 없으면 추가.
3. 보낸 기록(4번): 결정 후 구현. 권하는 안은 두 가지입니다.
   - 쓰기: 보내기 코드가 `record_proposal_group`을 부름 (DB 함수는 이미 브랜드 권한 확인함).
   - 읽기: `proposal_group_marks`를 브랜드가 직접 `select` (권한·정책 이미 있음). 서버 주소를 새로 안 만들어도 됨.
4. 시험 데이터로 그룹이 나오는지 확인 (찾는 안경 카드 3건만으로는 부족).
5. 같은 PR에 `README.md`·대화 기록 갱신, 이동 아님.

## 보낼 답장 요약

1·2번은 서버에 추가하겠습니다. 3번은 값이 없으니 trait만 쓰세요. 4번은 아직 연결이 없어 먼저 정하겠습니다. 5·6번은 화면에서 진행해도 됩니다 (서버 응답 준비됨). 7번은 이미 적용되어 있습니다.

## 진행 (2026-12-16, 브랜치 `feat/서버-group-ui-fields`, 커밋 전)

- `/ai/group/list`: 응답에 `set_id`, `suggested`, 그룹마다 `shop_ids`(번호만), `new_count`(최근 7일 안에 새 안경원 더하기로 들어온 수) 추가. `apps/server/src/agent/promo.py`
- `/ai/group/check`: 응답에 `suggested` 추가. `apps/server/src/agent/group.py`
- 보내기: `promo_group.js`가 제안을 보낸 직후 `record_proposal_group`을 부름 (실패해도 보내기는 그대로).
- 시험: `test_promo.py`, `test_shop_groups.py` 67개 통과.

### 보낸 기록 화면(groups.js)에서 읽는 법

브랜드 로그인 클라이언트로 `sb.from("proposal_group_marks").select("proposal_id, group_label_then, group_set_id")`를 읽고, 같은 `proposal_id`의 `proposals`(안경원 번호·보낸 날·제품)와 이어 붙입니다. 안경원 이름은 `MK.shops`에서 번호로 붙입니다.
