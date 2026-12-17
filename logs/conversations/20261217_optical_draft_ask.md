# 안경원 웹 소개글·문의 초안 AI가 되묻기 (2026-12-17)

## 요청
- 브랜드관 소개(#465)·상세페이지 기획(#466)·파일 읽기(#468)에 이어 안경원 쪽 `intro_draft`(소개글 초안)와 `inquiry_draft`(샘플 문의 초안)에도 되묻기를 넣어 달라고 함.

## 결정
- 두 에이전트 모두 초안을 먼저 쓰고 질문 한 개를 함께 돌려줌 (최대 2번, 같은 질문·연락처가 든 질문은 버림). 사장님의 대답은 입력(`사장님 대답`, `answers`)으로 들어가 다시 쓸 때 반영됨. `ask_q`는 `shop_agents.py` 한 곳에 두고 문의 초안이 가져다 씀. 기존 `Asked`(wishes_chat용)를 재사용.
- 소개글: 소개글 창에 질문 칸. 문의 초안: 글칸 아래에 질문 칸, 글은 이미 채워진 상태. 둘 다 "묻지 않고 쓰기"/"묻지 않기"로 건너뜀.
- 고르지 않은 대안: 질문이 나오면 초안을 막는 방식.

## 바꾼 파일
- apps/server/src/agent/shop_agents.py, shop_inquiry.py, prompts/intro_draft.md, prompts/inquiry_draft.md, tests/test_shop_agents.py, tests/test_shop_inquiry.py
- apps/optical/js/shop_ai.js, apps/optical/js/inquiry_ai.js, apps/optical/css/wants.css, README.md

## 검증
- 서버 테스트 521개 통과 (되묻기 테스트 2개 추가).
- 브라우저(로컬 정적 서버)에서 AI 응답을 가짜로 바꿔 두 화면 모두 질문 표시 → 답하고 다시 쓰기 → 앞의 질문·대답이 요청에 실려 감을 확인.
- 실제 AI 질문 품질은 `[미확인]`. 로그인한 상태의 실제 화면 흐름은 눌러 보지 않음 `[미검증]`.

## 남은 일
- 로그인 상태에서 실제 화면으로 확인, 실제 AI로 질문 품질 확인.
