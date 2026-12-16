# 편집기 구역 모드 2차 (구역별 글 고치기·이미지 바꾸기)

- 날짜: 2026-12-16
- 담당: 총괄 창이 연 자식 창 (F2 3단계 2차)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/웹-editor-blocks` / 아래 PR

## 요청
- #333의 구역 모드 1차(▲▼ 순서) 위에 ① 구역별 글 고치기(직접·AI가 그 구역만 다시 쓰기) ② 구역별 이미지 바꾸기(A8 이력·product_assets)를 만든다.
- `/ai/look`·`/ai/copy`·`/ai/design` 응답은 바꾸지 않고 새 길로 잇는다. `data-block`이 없는 디자인은 지금처럼 구역 UI가 안 나온다. 프롬프트는 `prompts/`에만.

## 결정
- 글: 새 길 `/ai/block_text`. 고친 글은 구역 HTML에 `data-en`·`data-ko`로 적는다. 고르지 않은 대안: `S.copy`를 고치기(다른 구역 글까지 바뀜), `S.look`에 따로 덮어쓰기 표 두기(구역 순서 바꾸기·공유 링크 z와 따로 놀아야 함).
- 사진: 사진 바이트는 HTML에 넣지 않고 `data-photo` 열쇠만 바꾼다(`data-was`로 원래 열쇠 기록, 안 그러면 원래 사진이 맨 아래에 다시 붙음). 후보는 정면+만들어 넣은 사진, 배지는 `product_assets`·`asset`.
- AI가 다시 쓴 글은 바로 넣지 않고 입력칸에 채워 보여 주고, 사람이 "이 구역에 적용"을 눌러야 들어간다.
- 구역 순서를 바꾸면 공유 링크용 `z`가 옛 모습이던 1차의 빈틈도 `commitBlockDoc`으로 함께 고침.
- 호출 기록 허용 목록: `ai_calls_v14.sql` (적용은 총괄 창).

## 바꾼 파일
- 서버: `src/agent/tasks.py`(block_text), `src/api/ai.py`(/block_text), `prompts/block_text.md`, `sql/ai_calls_v14.sql`, `tests/test_block_text.py`, `README.md`
- 웹: `js/block_edit.js`(새 파일), `js/editor.js`, `js/free.js`, `css/studio.css`, `index.html`, `tests/e2e/local_blocks.py`

## 검증
- `pytest` 전체 통과(486개). 서버 시험은 가짜 AI.
- 로컬 E2E(진짜 서버+Chromium, 가짜 AI, 지어낸 브랜드·안경 사진): 구역 하나의 글(AI 다시 쓰기+직접 고침)과 사진만 바뀌고 나머지 구역 HTML·`S.copy`는 그대로, 맨 아래 덧붙임 변화 없음, 공유용 `z` 갱신, 순서 바꾸기에도 고친 내용 유지 — 통과.

## 남은 일
- 고친 구역을 저장해 다시 열기(T3-04)는 예시 화면이 저장하지 않아 E2E로 못 봄 `[미확인]`.
- 실제 AI 문장 품질, `product_assets` 운영 DB 읽기(SQL 적용 뒤) `[미확인]`.
