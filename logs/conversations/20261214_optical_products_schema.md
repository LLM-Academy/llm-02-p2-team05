# 안경원 도매몰 제품 읽기를 새 표 구조로 바꾸기

- 날짜: 2026-12-14
- 담당: 한성지
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/optical-products-schema` / (PR 열면 기입)

## 요청
- 시연용 Dalion 제품을 새 표로 옮긴 뒤, 도매몰 코드가 새 구조를 읽도록 고쳐 달라.

## 결정
- 옛 구조(`brand`, `item_key`, `colors` 배열) 대신 새 구조(`brands` 조인, `model_name`, `product_colors` 표)를 읽습니다.
- 제품 번호는 새 표의 `id`(uuid)를 씁니다. 문의·제안 기록도 `id`를 씁니다 (`inquiries`의 `item_key`와 같은 값).
- 브랜드 이름·소개는 `brands` 표에서 가져옵니다. 원산지와 도매가는 새 표에 칸이 없어서 비워 둡니다.
- 판매 방식: 정렬은 `created_at` 내림차순입니다. 옛 코드의 `updated_at`은 새 표에 없습니다.
- 고려했지만 고르지 않은 것: 옛 표를 계속 읽게 두기. 옛 표는 이름이 바뀌어 읽을 수 없습니다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/optical/js/products_db.js` | 새 표 구조 읽기 (brands 조인, product_colors 포함) |
| 수정 | `apps/optical/README.md` | 제품을 어디서 읽는지 설명 고침 |
| 추가 | `logs/conversations/20261214_optical_products_schema.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 스크립트 문법 | `node --check apps/optical/js/products_db.js` | 통과 |
| 도매몰 화면에 Dalion 6개가 이름·브랜드와 함께 나오는지 | 설정 파일(`auth_config.js`)이 있는 환경에서 도매몰 열기 | 미확인 |
| 색상 개수와 거래 조건 표시 | 같은 화면에서 제품 상세 열기 | 미확인 |
