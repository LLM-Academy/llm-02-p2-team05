# 제품 표 설계

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/spec-products-table`

## 요청
- 도매몰 작업이 어떻게 되어 가는지 알려 달라
- 브랜드 웹에서 승인한 안경을 도매몰에 보여 줄 제품 표를 어떻게 만들지 정리해 달라

## 결정
- 승인할 때 그 순간의 내용을 `products` 표에 올리는 방식을 추천함. 브랜드 웹은 지금처럼 브라우저에 저장하고 승인 한 곳만 고침
  - 고르지 않은 것: 브랜드 웹 저장을 모두 Supabase로 옮기기 (저장·불러오기·충돌 처리를 새로 만들어야 해 시연 전에는 큼), 표 칸 목록의 5개 표를 한 번에 만들기 (지금 화면이 쓰지 않는 칸이 대부분)
- 표의 `id`는 브랜드 웹이 제안 보낼 때 만드는 제품 번호(`S.id`)를 그대로 씀. `proposals.item_key`와 이어짐
- 칸은 지금 브랜드 웹이 묻는 것만 넣음. 색·사진·상세페이지 표는 쓸 화면이 생길 때 나눔
- 직접 올린 사진은 승인할 때 Storage 공개 상자 `product-photos`에 올림
- 작업은 PR 3개로 나눔: SQL → 브랜드 웹 올리기 → 도매몰 읽기
- 팀이 정할 것 4가지: 로그인 없이 보여 줄지, 승인 뒤 고치는 동안 내릴지, 소재 묶음, 브랜드 표를 지금 만들지 `[결정 필요]`

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/spec/20261214_products_table_v1.md` | 제품 표 설계안 (칸, 두 웹 값 맞추기, 사진, 권한, SQL 초안, 작업 순서) |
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
