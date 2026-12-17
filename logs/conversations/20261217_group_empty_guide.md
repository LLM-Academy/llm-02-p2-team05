# 안경원 그룹 화면 빈 상태 안내 문구 수정

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/web-group-empty-guide` / 아직 없음

## 요청
- "그룹 동기화가 안 되는 이유"를 확인하고, 그 이유가 화면에서 드러나도록 안내 문구를 고친다.

## 결정
- 원인은 동기화 끊김이 아니라 `public.products`에 EYEON 라인업에 올린 제품이 없어서였다.
  - 그룹은 서버의 `brand_group_inputs`가 돌려주는 `products`(라인업에 올린 제품, `hidden_at is null`)와 `candidates`(활성 "찾는 안경 카드"가 있는 안경원)로 묶는다.
  - 작업 자동 저장(`cloud_save.js`)은 `brand_works`·`brand_work_items`에 올리는 별개 경로라, 작업실에 제품이 있어도 라인업에 올리기 전에는 그룹에 쓰이지 않는다.
  - 확인한 값(2026-12-17 조회): 사용 계정의 `products` 0건, `brand_work_items` 25건. 활성 안경원 카드는 3건(안경원 2곳). 승인된 그룹 판은 전체 0건.
- 고친 방법
  - 화면: 라인업에 올린 제품이 0개면 "라인업에 올린 제품이 아직 없습니다" 안내와 "라인업에 제품 올리기" 버튼(라인업 제품 등록 화면으로 이동)을 보여 준다. 그 밖의 빈 상태 문구는 "등록한 제품"을 "라인업에 올린 제품"으로 바꿨다.
  - 서버: 하나였던 400 오류 문구를 제품이 없을 때와 안경원이 없을 때로 나눴다.
- 고르지 않은 것: 라인업에 올린 제품 수를 서버에서 받아 화면에 보여 주는 방법. 화면이 이미 알고 있는 올리기 상태(`mallState`)로 충분하고 서버 응답을 바꾸지 않아도 된다.
- 계정 판단: 이 계정이 AI 호출이 가장 많은 계정이라고 추정했다 `[확인 필요]`.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/js/groups.js` | 라인업에 올린 제품 수(`gsLineupN`)로 빈 상태 안내와 이동 버튼 분기 |
| 수정 | `apps/server/src/agent/group.py` | `regroup`의 400 오류 문구를 제품/안경원으로 나눔 |
| 추가 | `logs/conversations/20261217_group_empty_guide.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 제품 0개일 때 안내 | 브라우저에서 `gsPick()`을 빈 그룹 상태로 실행 | 통과 |
| 제품 1개일 때 기존 안내 | 같은 방법, `mall` 상태를 흉내 냄 | 통과 |
| 버튼 이동 | `look("mall")` 실행 | 통과 ("라인업 제품 등록" 화면) |
| 그룹 서버 테스트 | `pytest tests/test_shop_groups.py` | 통과 (36개) |
| 문법 | `node --check`, `py_compile` | 통과 |
| 로그인한 실제 계정 화면 | 로그인 정보가 없어 못 함 | 미확인 |

## 남은 일
- 서버 문구는 서버를 다시 켜야 반영된다.
- 제품을 라인업에 올린 뒤 "AI로 그룹 묶기"가 끝까지 되는지 확인한다. 활성 안경원이 2곳뿐이라 묶이는 그룹이 적을 수 있다.

## 출처
- `apps/server/sql/shop_groups_v1.sql`(`brand_group_inputs`), `apps/server/src/agent/group.py`(`regroup`), `apps/web/js/groups.js`, `apps/web/js/mall_link.js`(`mlPublish`, `mallState`), `apps/web/js/cloud_save.js`
