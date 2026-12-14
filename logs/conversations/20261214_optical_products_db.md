# 안경원 도매몰에 제품 표(DB) 연결

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/optical-products-db` / (PR 생성 후 기입)

## 요청
- DB(Supabase 4sight)에 있는 데이터를 웹에 띄우고 싶음. 웹에 DB 읽기 코드가 없다는 문제.
- 대상은 안경원 도매몰(`apps/optical`)로 정함. 근거: `mall_data.js` 주석에 "승인된 실제 안경은 DB 제품 표가 생긴 뒤에 나온다"고 적혀 있음.
- 그 뒤 "지금 DB에 있는 안경들을 바탕으로 가져가자"고 요청해 커밋·PR까지 진행.

## 결정
- 읽기 방식: 공개 키(`anon` 읽기 정책 `products: read`)로 REST 호출. 비밀 키와 로그인 정보는 쓰지 않음.
- 표가 비었거나 못 읽으면 기존 예시 데이터를 그대로 보여 줌 (화면이 깨지지 않게).
- `BRANDS`, `ITEMS`를 `const`에서 `let`으로 바꿔 읽어 온 값으로 교체. 새 파일(`products_db.js`)에 로직을 두어 기존 `mall.js`는 건드리지 않음.
- 브랜드 id는 DB에 브랜드 표가 없어서 `brand` 칸 이름으로 만든 임시 id(`D1`, `D2`...)를 씀.
- 고르지 않은 대안: `brands` 표를 읽는 방법 — `brands`는 소유자만 읽게 되어 있어 공개 화면에 쓰려면 정책 변경이 필요해서 이번에는 제외.
- `products`에 사진 칸이 없어 안경 그림은 기존 예시 그림을 씀.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/optical/js/products_db.js` | `products` 표를 읽어 도매몰 목록에 넣는 스크립트 |
| 수정 | `apps/optical/js/mall_data.js` | `BRANDS`, `ITEMS`: `const` → `let` |
| 수정 | `apps/optical/index.html` | `products_db.js` 스크립트 태그 추가 |
| 수정 | `README.md` | 안경원 화면 설명에 제품 표 읽기 반영 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 공개 키로 `products` 읽기 | 로컬 미리보기 페이지에서 REST 호출 | 통과 (HTTP 200, 6행) |
| 예시 화면 동작 (키 없음) | 로컬 미리보기 페이지 열기 | 통과 (예시 브랜드 3개 표시. 브라우저 오류 기록은 확인하지 않음) |
| DB 데이터가 화면에 그려지는지 | 로컬 미리보기에서 공개 키를 메모리에만 넣어 로더를 실행하고 목록 확인 (파일에는 키를 쓰지 않음) | 통과 (6개 표시) |
| 가격 칸 표기 | DB `price` 값(`high`/`mid`/`low`)을 등급으로 바꿔 목록에 표시 | 통과 (고가·중가·저가, 금액은 정하지 않음) |

## 남은 일
- `price`는 등급(고가·중가·저가)으로 표시. 금액 표기는 `결정 필요`.
- 브랜드 정보(소개, 생산지, 가격대)는 DB에 브랜드 공개 표가 없어 비어 있음. `brands` 공개 읽기 정책은 `결정 필요`.
- 안경 사진 칸이 없음. 사진을 쓰려면 칸 추가 필요 `결정 필요`.
- 승인되지 않은 제품 숨김(`set_product_hidden`)이 실제 표에 있는지 `[확인 필요]` (`apps/server/sql/products_v1.sql`에는 정의되어 있으나, 조회한 칸 목록에는 숨김 칸이 보이지 않음).

## 출처
- `apps/optical/js/mall_data.js` 1~5행 주석 (DB 제품 표 대기)
- `apps/server/sql/products_v1.sql` (표 설계, 읽기 정책)
- Supabase MCP 조회 (프로젝트 `yrxcpyiyzucprbswqwnz`, 표 목록과 `products: read` 정책)
