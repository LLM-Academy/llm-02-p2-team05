# 도매몰 브랜드관 소개 생성기 · 그룹·매칭 통합 (2026-12-17)

## 요청
- 도매몰 등록에서 브랜드관 소개와 상품 등록을 나눔(브랜드 소개에는 제품이 들어가지 않게).
- 도매몰 브랜드 소개 생성기가 있어야 하고, 내용이 빈약해 보이지 않게.
- 안경원 매칭 = 그룹 만들기 + 맞는 안경원 찾기라서 따로 둘 이유가 없음. 합치기.

## 결정
- 화면 분리: "도매몰 브랜드관"(`mallbrand`, 새 `mall_brand.js`)과 "도매몰 상품 등록"(`mall`). 상품 쪽 탭에서 브랜드관 탭을 뺌. 브랜드관은 `save_brand_profile`만 호출(제품 올리기와 분리).
- 생성기: 서버 에이전트 `brand_intro`. 사실에 있는 것만 쓰고(금칙어, 모르는 숫자, 제품 이름, 근거 없는 강점은 `clean`에서 거름), 연혁·공장·공정·품질은 AI가 쓰지 않고 대표가 적게 함(빈 칸 안내). AI 초안은 "이 초안으로 채우기"를 눌러야 반영되고 대표가 고친 뒤 올림. 기존 "대표가 적은 글을 AI가 새로 쓰지 않음" 원칙은 "AI는 초안, 올리는 글은 대표 확인"으로 바꿈.
- 소개 글·강점은 도매몰이 읽는 `story_long`에 합쳐 올림(새 DB 칸 없음).
- 그룹·매칭 통합: 메뉴를 "안경원 그룹·매칭" 하나로, 화면은 탭(그룹, 안경원 매칭, 그룹 변경, 보낸 기록). 화면 코드(`groups.js`, `match.js`)는 그대로 두고 탭만 공유.
- 고르지 않은 대안: 매칭 코드를 groups.js 안으로 합치기(이동·수정이 섞여 위험이 큼), 연혁·공장도 AI가 쓰기(사실을 지어낼 수 있음).

## 바꾼 파일
- apps/web: js/mall_brand.js(새), mall_link.js, menu.js, studio.js, screens.js, groups.js, match.js, index.html, css/mall_link.css
- apps/server: src/agent/brand_intro.py, prompts/brand_intro.md(새), src/api/ai.py, sql/ai_calls_v16.sql(새), tests/test_brand_intro.py(새)
- README.md

## 검증
- 서버 전체 테스트 514개 통과(새 테스트 2개: 제품 이름·모르는 숫자·근거 없는 강점 걸러내기, AI 실패 시 사실만 이은 대체 초안).
- `node --check` 통과(mall_brand, mall_link, menu, studio, screens, groups, match).
- 브라우저(예시 화면): 브랜드관 화면이 열리고, 가짜 AI 응답으로 초안 받기·채우기가 미리보기와 `story_long`에 반영됨. 그룹·매칭 탭 이동과 메뉴 강조 확인.
- [미검증] 실제 AI 서버 초안 품질, 실제 `save_brand_profile` 저장, `ai_calls_v16.sql` 적용, 기존 e2e 테스트.

## 남은 일
- 제작 화면의 상세페이지·카탈로그 동시 제시 여부(별도 작업).
- 옛 이름("AI 안경원 매칭", "도매몰 등록")이 남은 안내 문구가 있는지 사람이 한 번 더 확인.
