# 제품 표 설계

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/spec-products-table`

## 요청
- 도매몰 작업이 어떻게 되어 가는지 알려 달라
- 브랜드 웹에서 승인한 안경을 도매몰에 보여 줄 제품 표를 어떻게 만들지 정리해 달라

## 결정
- 처음에는 승인한 내용을 `products` 표 하나에 올리는 안(A)을 추천했으나, 사용자 요청으로 표 칸 목록대로 5개 표(`brands`, `products`, `product_colors`, `product_images`, `pages`)를 한 번에 만드는 안(C)으로 바꿈. 두 웹이 같은 표를 보고, 나중에 표를 다시 나누지 않아도 됨
  - 고르지 않은 것: 표 하나(A, 색·사진·브랜드관이 필요해지면 다시 나눠야 함), 브랜드 웹 저장을 모두 Supabase로 옮기기(B, 시연 전에는 큼)
- 브랜드 웹은 지금처럼 브라우저에 저장하고, 승인할 때 `publish_product` 함수 하나로 5개 표에 한 번에 올림 (중간에 끊겨 반쯤 올라가지 않게)
- 도매몰에 나오는 조건: `listing_type = 'optician'`으로 승인한 판이 있고 숨기지 않은 제품. 브랜드 웹의 판매처 유형 안내("안경 전문은 승인하면 나옵니다")와 같음
- `products.id`는 브랜드 웹이 제안 보낼 때 만드는 제품 번호(`S.id`)를 그대로 씀. `proposals.item_key`와 이어짐
- 지금 웹이 묻지 않는 칸은 비워 둠. 소재는 칸 목록대로 앞테·다리 둘로 나누고, 도매몰 분류용 `material_group`을 더함
- 직접 올린 사진은 승인할 때 Storage 공개 상자 `product-photos`에 올림
- 작업은 PR 3개로 나눔: SQL → 브랜드 웹 올리기 → 도매몰 읽기
- 팀이 정할 것: 로그인 없이 보여 줄지, 승인 뒤 고치는 동안 내릴지, 소재 묶음, 칸 목록에 이미 있던 결정 3가지 `[결정 필요]`

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/spec/20261214_products_table_v1.md` | 제품 표 5개 설계안 (칸, 두 웹 값 맞추기, 사진, 권한, 올리는 순서, SQL 초안, 작업 순서) |
| 수정 | `docs/README.md` | `spec/` 줄에 한 항목 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 문서 안 다른 문서 링크 | 경로가 실제 파일인지 스크립트로 검사 | 통과 |
| SQL 초안 | - | 미확인 (실행하지 않음) |
| Storage 파일 크기 한도 | - | 미확인 |

## 남은 일
- 팀이 정할 것 4가지
- `apps/server/sql/products_v1.sql` 작성과 Supabase 실행
- 브랜드 웹 승인 시 올리기, 도매몰에서 표 읽기
- `VERCEL_TOKEN` 다시 넣기 (안경원 웹 자동 배포 계속 실패)

## 출처
- `apps/web/js/studio.js`, `apps/web/js/market.js`, `apps/optical/js/mall.js`, `apps/optical/js/mall_data.js`, `apps/server/sql/proposals_v1.sql`, `docs/plan/20261210_db_columns_v1.csv` (`dev` 9aefdcf)
