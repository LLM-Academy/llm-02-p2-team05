# 제품 표 SQL

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/server-products-table`

## 요청
- 제품 표 설계안(`docs/spec/20261214_products_table_v1.md`, PR #208)대로 `products_v1.sql`을 만들어 달라

## 결정
- 표 5개(`brands`, `products`, `product_colors`, `product_images`, `pages`)는 표 칸 목록 이름 그대로 만들고, 지금 브랜드 웹이 묻지 않는 칸은 비어도 되게 함
- 쓰기는 함수 두 개로만 함: `publish_product`(승인할 때 5개 표에 한 번에), `set_product_hidden`(내리기·다시 올리기). 웹은 표를 읽기만 함
  - 설계안 7절은 함수를 security invoker로 둔다고 했으나 security definer로 바꿈. invoker면 웹이 표에 직접 쓰는 권한도 열어야 해서 승인한 때(`approved_at`)와 판 번호(`version`)를 웹이 고칠 수 있게 됨. 대신 함수 안에서 본인 제품·본인 폴더 사진만 받게 함
- 읽기 규칙 안에서 쓰는 `in_mall`, `owns_product`는 규칙이 서로를 부르며 맴돌지 않게 security definer로 둠 (설계안의 `[확인 필요]`)
- 팀이 정하기 전인 두 가지는 설계안 추천대로 둠 `[결정 필요]`: 로그인하지 않은 사람도 도매몰 안경을 읽음, 승인 뒤 고치는 동안에도 마지막 승인본이 남음
- 사진 상자 `product-photos`는 공개 읽기, 본인 폴더만 쓰기, 파일마다 5MB, jpg·png·webp만. 한도 `[확인 필요]`
- `inquiries`의 문의 규칙을 바꿈: 받은 제안 없이 문의하면 도매몰에 나오는 그 제품을 올린 브랜드에게만 보낼 수 있음 (전에는 아무 브랜드 번호나 넣을 수 있었음)
  - 고르지 않은 것: 문의 규칙을 그대로 두기 (안경원이 아무 브랜드에게나 문의를 보낼 수 있음)

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/products_v1.sql` | 표 5개, 읽기 권한, `publish_product`, `set_product_hidden`, 사진 상자, 문의 규칙 보강 |
| 수정 | `apps/server/README.md` | Supabase 준비 순서에 `products_v1.sql` 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| `proposals_v1.sql` 다음에 실행되고, 두 번 실행해도 오류 없음 | PGlite 0.6.3(PostgreSQL 19.0)에 Supabase의 `auth`·`storage`를 흉내 낸 표와 함수, `anon`·`authenticated` 역할을 만들고 실행 | 통과 |
| 권한 28가지 (올리기, 다시 승인하면 판 2, 패션몰용은 도매몰에 안 보임, 남의 제품·남의 폴더 거절, 표 직접 쓰기 거절, 내리기, 문의 규칙, 사진 상자) | 같은 환경에서 역할을 바꿔 가며 Node 스크립트로 실행 (스크립트는 저장소에 넣지 않음) | 통과 28, 실패 0 |
| 실제 Supabase(PostgreSQL 15 또는 17)에서 실행 | - | 미확인 |
| 브랜드 웹·도매몰에서 씀 | - | 미확인 (다음 PR) |

## 남은 일
- Supabase SQL Editor에서 `proposals_v1.sql` → `products_v1.sql` 실행 (사람이 함)
- 브랜드 웹: 승인할 때 사진 올리고 `publish_product` 부르기 (`feat/web-publish-product`)
- 도매몰: 표에서 읽기 (`feat/optical-mall-products`)
- 설계안(PR #208) 7절의 security invoker 문장을 이 결정에 맞게 고치기
- 팀이 정할 것: 로그인 없이 보여 줄지, 승인 뒤 고치는 동안 내릴지, 소재 묶음

## 출처
- `docs/spec/20261214_products_table_v1.md` (PR #208), `docs/plan/20261210_db_columns_v1.csv`, `apps/server/sql/proposals_v1.sql`, `apps/server/sql/ai_server_v1.sql` (`dev` 9aefdcf)
