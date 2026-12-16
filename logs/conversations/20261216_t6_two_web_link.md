# T6 두 웹 연결 시험과 수정

- 날짜: 2026-12-16
- 담당: T6 창 (총괄 창이 연 자식 창)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `test/t6-두웹연결` / PR 번호는 PR 본문 참고

## 요청
- 트랙 T6(두 웹 연결) 기준 T6-01~04의 시험을 `case_names` 이름 그대로 만들고, "실패 예상" 두 가지(견본 사진 깨짐, MALL_OPEN 안내 문구)를 고침.
- T9(#336)와 F1 sendAsk(#319)가 병합됐으므로 T6-03을 ready=True로.

## 결정
- 작은 결정 9절 10번대로 `MALL_OPEN`을 지우고 안내를 "올린 제품은 도매몰에 바로 보입니다"로 바꿈 (안경원 웹이 이미 제품 표를 읽음).
- 9절 11번대로 견본 사진은 `sample:` 이름 대신 견본 사진을 `product-photos`에 올린 주소로 저장. 견본 사진을 못 받으면 사진 없이 올림 (올리기를 막지 않음).
- 이미 `sample:s2`로 올라간 옛 제품 행을 위해 안경원 웹 `products_db.js`도 견본 사진 주소로 바꿔 읽음.
- 시험은 T9처럼 가짜 DB (가짜 로그인 설정 + 화면의 USER·sb를 채워 흉내). 실제 DB·시험 계정·AI 호출 없음.
- 고르지 않은 것: 실제 브랜드·안경원 시험 계정으로 두 웹을 잇는 시험 (계정이 없어 미확인), 브랜드 쪽 제안 보내기 시험 (T5의 mall_proposal_once가 봄).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/js/mall_link.js` | MALL_OPEN 삭제·안내 문구, 견본 사진을 사진 상자에 올림 |
| 수정 | `apps/optical/js/products_db.js` | 예전 `sample:` 사진 행을 견본 사진 주소로 읽음 |
| 수정 | `apps/web/tests/e2e/cases/t6_link.py` | mall_publish_then_listed, mall_open_notice_true, ask_reaches_brand |
| 수정 | `apps/optical/tests/e2e/cases/t6_link.py` | mall_publish_then_listed, proposal_reaches_shop, optical_send_ask (ready=True) |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| T6 시험 6개 | 내 PC에서 정적 서버(localhost)로 두 웹 E2E | 통과 |
| 고치기 전 코드로 되돌려 실패하는지 | `mall_link.js`·`products_db.js`를 dev 것으로 바꿔 돌림 | 견본 사진·MALL_OPEN 시험이 실패 |
| 다른 트랙 영향 | 두 웹 E2E 전체 | T5 send_flow는 내 변경 없이도 실패 (T5 몫) |

## 남은 일
- Unsplash 사진을 브라우저에서 받아 올릴 때 CORS가 열려 있는지 `[미확인]` (시험은 가짜 응답).
- 실제 시험 계정으로 두 웹을 잇는 확인은 `[미확인]`.
- `apps/admin/sql/check_items_v1.json`의 T6-03 `ready`는 admin 창이 true로 올려야 함.
