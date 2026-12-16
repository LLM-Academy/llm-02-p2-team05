# 안경원 찾는 안경 ① shop_wants와 직접 고르기 화면

- 날짜: 2026-12-16
- 담당: 안경원 에이전트 창 (총괄 창이 연 자식 창)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/안경원-shop-agents` / 번호는 PR 설명 참고

## 요청
- 도매몰(`apps/optical`) 안경원 쪽 에이전트를 v7대로. 이 PR은 1단계: 찾는 안경 전체 1장 + 세부 카드 최대 6장(`shop_wants`), 지금 `shops.want` 옮기기, 직접 고르기 화면.
- SQL은 파일만 쓰고 적용은 총괄 창이 함. 로그인·탈퇴·비밀번호(T7), 분류 값 사전(T9) 파일은 건드리지 않음.

## 결정
- 카드는 [저장하기] 없이 바로 저장(매장 정보의 [저장하기]와 따로). 직접 만든 카드는 바로 켜짐, 초안은 AI가 만든 카드만 (다음 단계).
- `auth.js`는 세 줄만 고침: 옛 "더 필요한 안경" 칩 줄 삭제, `wantsSlot()` 자리 추가, 저장 때 `want`를 읽던 줄을 "기존 값 그대로"로. 새 코드는 `js/wants.js`·`css/wants.css`에 둬서 T7 창과 겹침을 줄임.
- 옛 값(`shops.want`)은 화면이 더 이상 덮어쓰지 않고, SQL 4절이 카드 1장으로 복사. `shops.want` 칸은 지우지 않음(나중 정리 단계).
- 고르지 않은 대안: 카드 편집을 내 매장 폼 안에 넣기(폼이 같이 저장돼 `dirty`와 섞임) → 별도 `<dialog>`로.
- 참고 사진 공개는 기본 끔(`ref_public=false`), 브랜드는 `brand_wants()` 함수로 켜진 카드만 읽음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/shop_wants_v1.sql` | `shop_wants`, `shop_want_talks`, `brand_wants()`, 6장 제한 트리거, 옛 want 옮기기 |
| 추가 | `apps/optical/js/wants.js`, `css/wants.css` | 찾는 안경 화면·저장·전체→카드 물려받기(`mergeWant`) |
| 수정 | `apps/optical/js/auth.js`, `index.html` | 자리 연결, 스크립트·CSS 추가 |
| 추가 | `apps/optical/tests/local/` | 로컬 화면 시험 8개 (Playwright, 예시 안경원) |
| 수정 | `apps/optical/README.md`, `README.md` | 설명·현재 상태 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 화면·저장·6장 제한·끄기/켜기/지우기·전체 고치기·물려받기·DB 저장소가 본인 줄만 | `python -m pytest apps/optical/tests/local` (예시 안경원, 가짜 supabase) | 통과 8개 |
| SQL 문법 | `pglast`로 23문장 파싱 | 통과 |
| SQL 실제 동작(RLS, 트리거, 옮기기) | 운영 DB에 적용 전 | 미확인 |

## 남은 일
- 총괄 창이 SQL 적용 → 실제 로그인으로 카드 저장 확인.
- 2단계: B4·B7·B1·B2·B3, 3단계: B6 `shop_picks`, 4단계: B5.
