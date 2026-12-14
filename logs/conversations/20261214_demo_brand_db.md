# 시연용 브랜드 DB 저장소 올리기

- 날짜: 2026-12-14
- 담당: 한성지
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/server-demo-brand-db` / (PR 열면 기록)

## 요청
- 만들어 둔 시연용 브랜드 DB(브랜드 5곳, 제품 512개)를 저장소에 올리고 Supabase에도 올리고 싶다.

## 결정
- 텍스트 파일(JSON·CSV·SQL·README)만 `apps/server/sql/demo/`에 둔다. 같은 종류의 SQL 시드는 `products_v1.sql` 옆에 둔다.
- 사진(`images/`, 약 198MB)은 저장소에 올리지 않는다. 팀이 정한 대로 Supabase Storage `product-photos` 상자에만 올린다.
- Supabase 업로드는 사람이 SQL Editor에서 직접 실행한다. 저장소에는 비밀 키를 넣지 않고, 제가 DB에 직접 쓰지 않는다.
- 고려했지만 고르지 않은 것: 비밀 키로 스크립트를 짜서 REST API로 넣기. 브랜드마다 로그인 계정이 필요해서 준비가 더 든다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/demo/demo_brand_seed_v1.sql` | 시연용 시드 SQL (`products_v1.sql` 실행 후) |
| 추가 | `apps/server/sql/demo/demo_brand_db_v1.json` | 4개 표를 한 파일로 |
| 추가 | `apps/server/sql/demo/brands.csv`, `products.csv`, `product_colors.csv`, `product_images.csv` | 같은 내용 CSV |
| 추가 | `apps/server/sql/demo/README.md` | 출처, 파일 설명, 빈 칸 목록 |
| 수정 | `apps/server/README.md` | Supabase 실행 순서에 시연 시드 한 줄 추가 |
| 추가 | `apps/server/sql/demo/dalion_brand_seed_v1.sql` | 기존 Dalion 브랜드 1행과 제품 6행(옛 표에서 옮김), 색상, 도매몰용 상세페이지 (사진 제외, 개인 이메일 제외) |
| 추가 | `logs/conversations/20261214_demo_brand_db.md` | 이 기록 |

Dalion 옮기기 결정: 옛 표 `brands_old_20261214`·`products_old_20261214`에서 조회한 값을 씀. 옛 표 이름 바꾸기 → `products_v1.sql` 실행 → 이 파일 실행 순서로 Supabase에 적용. 도매몰 코드(`apps/optical/js/products_db.js`)는 아직 옛 구조를 읽으므로 이 PR에서 고치지 않음.

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 시드가 쓰는 표가 `products_v1.sql`에 있는지 | 시드의 `insert into public.*`와 표 정의 대조 | 통과 |
| 시연 제품이 도매몰에 안 보이는지 | 시드의 `hidden_at` 값 확인 (now()로 들어감) | 코드 확인만 통과, 실제 Supabase 실행 후 확인은 미확인 |
| Supabase SQL Editor에서 시드 실행 | 사람이 직접 실행 | 미확인 |
| 사진 상자 업로드와 주소 확인 | Storage `product-photos`에 `demo/images/` 구조 확인 | 미확인 |
