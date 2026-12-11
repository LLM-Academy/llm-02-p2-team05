# 긴 상세페이지, 왼쪽 메뉴, 자유 디자인

- 날짜: 2026-12-11
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/web-detail-page` / (PR 번호는 열린 뒤 기록)

## 요청
- 상세페이지를 길게 만들고 구역마다 맞는 이미지를 넣기
- 왼쪽 메뉴를 내 작업실, 브랜드 정보, 제품 정보, 제품 상세페이지, 카탈로그, 착샷 만들기로 바꾸기
- "종류별 디자인"을 없애고 디자인을 자유롭게 하기

## 결정
- "종류별 디자인"(쇼룸·도록·컬러)은 예전 시안이 남은 것이라 지움.
- AI는 색·글꼴·여백·사진 배치를 정해진 값 안에서 고름. AI가 블록 HTML을 직접 쓰는 방식은 이번에 하지 않음.
- 옆면, 다른 색상, 케이스는 AI로 지어내지 않음. 사진이 없으면 편집 화면에 "사진 넣기" 칸만 보이고 판매처 화면에서는 뺌.
- 확대 사진은 정면 사진에서 그림이 촘촘한 곳을 찾아 자름. 정해진 위치를 자르면 빈 배경만 나와서 고르지 않음.
- 추가 사진은 3장에서 10장으로 늘림.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/web/js/detail.js` | 긴 상세페이지, 디자인, 사진 자르기, 치수 그림 |
| 추가 | `apps/server/src/agent/prompts/design.md` | 디자인 지시문 |
| 수정 | `apps/web/js/`, `apps/web/css/studio.css`, `apps/web/index.html`, `apps/web/screens.html` | 메뉴, 편집 화면, 착샷 4장 한 번에, 홍보물 고르기 화면 삭제 |
| 수정 | `apps/server/src/agent/tasks.py`, `apps/server/src/agent/prompts/planner.md`, `apps/server/src/api/ai.py`, `apps/server/tests/test_ai.py` | `POST /ai/design` |
| 수정 | `apps/server/src/agent/files.py` | 엑셀 읽기 보안 수정 |
| 수정 | `README.md`, `apps/README.md`, `apps/server/README.md` | 현재 상태 |

## 검증
지어낸 제품으로 로컬 브라우저에서 확인.

| 확인 | 결과 |
| --- | --- |
| 서버 테스트 (pytest) | 38개 통과 |
| 디자인 AI, 말로 디자인 바꾸기, 착샷 4장 | 통과 |
| 빈칸이 편집 화면에만 보임, 사진 넣기, 되돌리기, 메뉴 6개, 링크에 디자인 담김 | 통과 |
| 휴대폰 폭 375px | 가로로 넘치지 않음 |

## 남은 일
- 올린 사진과 착샷은 공유 링크에 담기지 않음 (서버가 있어야 함). 지금은 PDF로 보냄.
- 사진은 브라우저에 저장되어 많이 올리면 저장이 안 될 수 있음 [미검증]
- `/ai`의 로그인 확인과 횟수 제한 (배포 전)
- README의 화면 캡처는 예전 모습
