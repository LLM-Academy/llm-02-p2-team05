# 관리자 앱: 화면 바로 뜨게 하기, 서비스 현황 홈, 브랜드 웹 같은 모양

- 날짜: 2026-12-17
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/admin-home-dashboard` / [PR 번호는 열린 뒤 채움]

## 요청
- 관리자 탭을 누르면 "불러오는 중"이 뜬 뒤에야 내용이 나온다. 켜자마자 바로 떠야 한다.
- 틀은 정적으로(HTML에 적어) 두고 값만 채운다.
- 관리자 UI를 우리 웹 사이트처럼 바꾼다 (템플릿 포함).
- 첫 화면은 점검 현황이 아니라 서비스 현황: 기능별 오늘 몇 건 돌았는지, 어느 화면에 사람이 많이 가는지(사용량).
- 나머지 메뉴도 같은 모양으로 바꾼다.
- 화면 방문 기록용 SQL은 터미널에서 직접 실행해 달라.

## 결정
- 틀(카드 제목, 표 머리, T1~T10 칸)은 `web/index.html`의 `<template data-frame="메뉴/탭">`에 HTML로 적고, JS는 값만 채운다. 처음에는 JS 안에 틀을 두었으나 사용자 요청으로 HTML로 옮김.
- 한 번 본 화면은 기억해 두고 다시 열면 먼저 보여 준 뒤 새 값으로 바꾼다. 로그인 뒤 다른 탭을 뒤에서 미리 읽는다. 로그아웃하면 기억한 화면을 비운다.
- 로그인 정보는 `onAuthStateChange`로 기억해 요청마다 `getSession`을 기다리지 않게 했다.
- 홈은 `GET /api/overview` 하나로 그린다. 예전 홈(점검 완료 현황)은 점검 메뉴 > 완료 현황으로 옮겼다.
- 어디에 사람이 많이 가나: 두 웹에 `track.js`를 넣어 화면이 바뀔 때 `track_view()`(Supabase RPC)로 한 줄 남긴다. 앱 이름·화면 이름·탭마다 임의 번호만 담고 로그인 id·글은 보내지 않는다. 내 컴퓨터와 자동 시험 브라우저(`navigator.webdriver`)에서는 보내지 않는다.
- 고르지 않은 것: 로그인 id를 같이 남기는 방식(개인정보를 늘리지 않으려고), 기능 주소를 T번호에 연결하는 표(어느 주소가 어느 트랙인지 확인하지 못해 추측하지 않음), 로고 이미지 복사(같은 이미지를 여러 곳에 복사하지 않는 규칙).
- 화면 방문 기록은 기존 "오래된 AI 호출·실행 기록" 정리 작업이 같이 지운다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/admin/src/api/overview.py` | 홈 대시보드용 API |
| 추가 | `apps/admin/tests/test_overview.py` | 방문 집계·기능별 현황·부분 실패 테스트 |
| 추가 | `apps/admin/web/screens_home.js` | 홈 화면 |
| 추가 | `apps/server/sql/page_views_v1.sql` | 화면 방문 표와 `track_view()` |
| 추가 | `apps/web/js/track.js`, `apps/optical/js/track.js` | 방문 기록 보내기 |
| 추가 | `docs/plan/20261217_admin_home_dashboard_v1.md` | 대시보드 구성 제안 |
| 수정 | `apps/admin/web/{admin.js,admin.css,index.html,screens_checks.js}` | 틀·미리 읽기·화면 모양·제목 띠 |
| 수정 | `apps/admin/src/{main.py,config.py,api/ai.py,api/data.py}` | 라우터 등록, 표 목록, 기능별 평균·p95, 정리 작업 |
| 수정 | `apps/web/index.html`, `apps/optical/index.html` | `track.js` 연결 |
| 수정 | `README.md`, `apps/admin/README.md` | 현재 상태, 동작 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 관리자 테스트 | `pytest` (apps/admin) | 98개 통과, 1개 실패. 실패는 작업 전부터 수정돼 있던 `check_items_v1.json`(T4를 메인으로)이 원인으로 보임 |
| 탭 틀이 바로 뜸 | 내 컴퓨터에서 서버를 띄우고 탭 클릭 직후 화면 글자 읽기 | 통과 (점검·검토·AI·데이터·팀) |
| 홈·점검 모양 | 지어낸 `/api/overview`·`/api/tests/runs` 응답을 넣고 화면 캡처 | 통과 (모양만. 실제 값 아님) |
| 방문 기록이 실제로 쌓임 | SQL 실행 후 두 웹 배포 필요 | 미확인 |
| 실제 서버 키가 있는 환경의 속도 | 키가 없는 내 컴퓨터에서만 확인 | 미확인 |

## 남은 일
- 두 웹을 배포하면 방문이 쌓인다. 화면 이름의 한글 표시는 추정이라 확인이 필요하다 `[확인 필요]`.
- AI를 쓰지 않는 기능의 사용 기록을 남길지 `[결정 필요]`.
- `check_items_v1.json` 변경(T4)은 이 PR에 넣지 않았다. 담당자가 따로 정리해야 한다.

## 출처
- `apps/admin/src/api/ai.py`(`live`, `keys`, `usage`), `apps/web/js/studio.js`(`document.body.dataset.screen`), `apps/optical/js/mall.js`(`readHash`), `apps/web/css/studio.css`(색·모서리)
