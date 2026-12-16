# 매칭용 DB 데이터 구축과 도매몰 브랜드·사진 누락 수정

- 날짜: 2026-12-15
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/optical-mall-brands-photos` / [미확인] (PR 전)

## 요청
- 어제 Supabase에 올린 브랜드 데이터를 다시 올릴지, 매칭이 잘 되게 DB를 설계할 수 있는지 물음.
- 이어서 "설계가 아니라 데이터를 구축하고, 매칭하다 생기는 데이터 문제를 고치는 것"이라고 방향을 바꿈.
- 성지님이 올린 제품 데이터(Dalion)와 대구 실제 안경 업체 조사도 넣고, 테스트 회원(`test_brand` 형태)을 만들어 연결하도록 요청.
- `mall_link.js`의 한글 라벨 불일치 수정, 도매몰에 브랜드 3곳이 안 보이는 문제와 사진 연결 요청.

## 결정
- 재업로드하지 않고 제품 id를 유지한 채 칸을 추가하고 빈 칸만 채움 (재업로드하면 `proposals`·사진 연결이 끊김).
- 값마다 출처(`attr_src`: rule, ai_vision 등)와 데이터 구분(`data_source`)을 달음. 모르는 값은 지어내지 않고 `null`/빈 칸.
- 모양·림은 대표 사진을 AI가 읽어 채우고, 확인하지 않은 값이라 `attrs_confirmed_at`은 비워 둠. 애매한 70개는 `conf=low`.
- 최소 주문·납기·샘플은 소비자몰에 없어 채우지 않음. 필요하면 `terms_src='assumed'`로 넣고 화면에 "가정" 표시.
- 대구 업체 조사 79곳은 로그인 계정이 없어 `brands`가 아니라 새 표 `brand_candidates`에 넣음.
- 로그인 계정이 없던 브랜드 6곳은 `testbrand_<이름>@example.test` 회원(잠금 비밀번호)을 만들어 연결. 처음에는 외래키 검사를 끄고 Dalion을 넣었으나, 이후 회원 생성 방식으로 id를 새 회원 id로 옮김.
- Dalion 사진은 `product-photos`에 파일이 없어 `product-images`의 파일을 가리키는 행으로 연결하고, 도매몰 코드가 `product-images/` 접두 경로를 읽게 함. 고르지 않은 대안: 사진을 `product-photos`로 다시 올리기 (비밀 키가 필요해 보류, `dalion_photos_v2.sql`은 커밋하지 않음).
- 도매몰이 최신순 200개만 읽어 네오테리아·블루엘리펀트·프로젝트 프로덕트가 빠지던 문제는 `limit=1000`으로 해결.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/js/mall_link.js` | 모양·림·종류를 코드(`round`)가 아니라 DB 값(`라운드`, `풀림`, `안경`)으로 보냄 |
| 수정 | `apps/optical/js/products_db.js` | 읽는 제품 수 200→1000, `demo/` 사진 제외 조건 삭제, `product-images/` 접두 경로 지원 |
| 수정 | `apps/optical/js/mall.js` | 안 열리는 사진은 `onerror`로 숨김 |
| 추가 | `docs/spec/20261215_db_design_v1.md` | DB 설계 |
| 추가 | `docs/spec/20261215_db_data_build_v1.md` | 데이터 구축 결과와 채움 비율 |

DB 변경(저장소 밖, Supabase `4sight`): 마이그레이션 `db_data_v1_columns_vocab`, `db_data_v1_brand_src`, `db_data_v1_brand_candidates`, `db_data_v1_dalion`, `db_data_v1_test_brand_accounts`. 제품 모양·림 502개, 소재 분류, 품절 100개, 장점 문구 채움, `안경테`→`안경` 통일.

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| JS 문법 | `node --check` 3개 파일 | 통과 |
| 도매몰 브랜드·제품 수 | 로컬 도매몰에 공개 키로 연결해 `BRANDS`/`ITEMS` 확인 | 통과 (18곳, 676개, 사진 주소 676개) |
| 사진 열림 | 6개 브랜드 표본 18장, 전체 표본 130장 HEAD 요청 | 통과 (열리지 않은 2장은 오와미 한글 경로) |
| 브랜드·회원 연결 | SQL로 로그인 계정·members·고아 제품 확인 | 통과 (18곳 모두 연결, 고아 제품 0) |
| 제품 상세 화면의 사진 배치 | 눈으로 확인 | 미확인 |
| `mall_link.js`로 실제 올리기 | 브랜드 화면에서 올리기 | 미확인 |

## 남은 일
- 한글 폴더명 때문에 Storage에 못 올라간 사진 58장(오와미 11개 제품) 처리.
- 소재 `other` 90개(대부분 프랭크커스텀)와 합성 39개.
- 모양·림 AI 판독값의 표본 확인 (`attrs_confirmed_at` 채우기).
- `product_reads`, `shop_reads`, `match_scores`, 그룹 표는 아직 안 만듦.
- 빈 표 `*_old_20261214` 3개 삭제 여부.
