# 그룹 화면 연결을 위한 서버 응답 보강

- 날짜: 2026-12-16
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/서버-group-ui-fields` / [번호는 PR 생성 뒤 확인]

## 요청
- 브랜드 화면 담당자가 `groups.js`를 `/ai/group` 주소에 연결하며 물은 7가지에 답하고, 서버에서 해야 할 일을 구현.

## 결정
- 주 고객(나이대): 서버에 안경원 나이대 값이 없음 (제품이 없어서가 아님, 제품은 운영 DB 1,375건). 카드에서 빼고 특징(trait)만 쓰기로 함. 나이대를 넣으려면 안경원 정보 수집부터 정해야 함 (결정 필요).
- 제안 판 번호·안경원 번호·새로 들어온 수: `/list`에 `set_id`, `suggested`, 그룹마다 `shop_ids`·`new_count` 추가, `/check`에 `suggested` 추가. 안경원 이름은 서버가 안 주고 화면이 번호로 붙임.
- 보낸 기록의 그룹 이름: 보낼 때 웹이 DB 함수 `record_proposal_group`을 부르고, 읽기는 브랜드가 `proposal_group_marks`를 직접 읽음. 서버 주소를 새로 만드는 안은 고르지 않음 (권한·정책이 이미 DB에 있음).
- 큰 변화 확인 창·정리할 것 화면: 화면 쪽 몫 (서버 응답은 이미 있음).
- `new_count`는 최근 7일 안에 "새 안경원 더하기"로 들어온 수 `[가설]` (점검 주기 7일에 맞춤).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/agent/promo.py` | `groups()` 응답에 `set_id`·`suggested`·`shop_ids`·`new_count` |
| 수정 | `apps/server/src/agent/group.py` | `run_check` 응답에 `suggested` |
| 수정 | `apps/server/tests/test_promo.py` | 그룹 목록 시험을 새 응답에 맞춤 |
| 수정 | `apps/web/js/promo_group.js` | 보낸 직후 `record_proposal_group` 호출 (실패해도 보내기는 유지) |
| 추가 | `docs/agent/20261216_group_ui_reply_v1.md` | 질문 7개 답변과 구현 내용 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 시험 | `pytest tests/test_promo.py tests/test_shop_groups.py` | 통과 (67개) |
| 웹 코드 문법 | `node --check promo_group.js` | 통과 |
| 운영 DB에 그룹 표·함수 적용 | 테이블 6개·함수 6개 존재 조회 (읽기만) | 통과 |
| 브라우저에서 실제로 보내고 기록이 남는지 | - | 미확인 |
| 시험 데이터로 `/list` 새 필드 | - | 미확인 (찾는 안경 카드 3건뿐) |

## 남은 일
- 브랜드 화면 담당자가 `groups.js`를 이 응답에 연결 (보낸 기록은 `proposal_group_marks` 직접 읽기).
- 안경원 나이대 수집 여부 결정.
- 변경 전에 보낸 제안에는 그룹 이름 기록이 없음 (빈 칸으로 보임).

## 출처
- `apps/server/src/api/brand_group.py`, `apps/server/sql/shop_groups_v1.sql`, `docs/agent/20261216_shop_grouping_ops_v1.md`
