# 한국어 단일 표시 · 착용샷 기획 연동 · 카탈로그 흐름 (2026-12-17)

## 요청
- 상세페이지에 영어와 한국어가 함께 나오는 것을 한국어 한 가지로 (내국인 대상).
- 착용 사진을 고정 모델 하나가 아니라 기획의 장수·모델대로 자동 생성.
- 카탈로그: 제품 → 그룹 → AI 추천(모델·장수 포함) → 브랜드 확인 순서, 진행은 팝업, 만든 결과는 크게, 만든 뒤 수정.

## 결정
- 데이터는 `{en, ko}` 그대로 두고 화면만 `ko || en`으로 그림. (서버 응답 형식을 바꾸지 않음)
- 구역 글 고치기는 한 칸(한국어)만 보여 줌. 구역 모드는 `data-ko`만 저장.
- 착용샷: 기획안에 `wear_shots[{model, scene, why}]` 추가(최대 3). 없으면 대표 화보 + 착용 1장.
- 고르지 않은 대안: 서버가 장수까지 강제 / 화면에서 고정 규칙으로만 정함.

## 바꾼 파일
- apps/web/js: studio, detail, free, blocks, block_edit, editor, screens, ai, catalog, catalog_tpl, catalog_fit, brand_ideas, css/menu.css
- apps/server: promo_plan.py, prompts/promo_plan.md, tests/test_page_read.py

## 검증
- 서버 테스트 test_page_read, test_promo 통과 (wear_shots 테스트 추가).
- 브라우저에서 예시 값으로 상세페이지 글을 뽑아 영어 단어 0개 확인, 카탈로그 설정 화면·팝업·결과 화면 문자열 렌더 확인.
- [미검증] 실제 AI 서버로 착용샷 2~3장 생성, 카탈로그 생성 후 결과 화면 실제 모양.

## 남은 일
- 도매몰 브랜드 소개 생성기, 그룹과 안경원 매칭 통합, 제작 화면의 상세페이지·카탈로그 동시 제시 여부(별도 작업).
