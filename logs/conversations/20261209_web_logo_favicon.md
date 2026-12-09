# 서비스 로고(EYEON 3번안)와 파비콘을 웹 시안에 넣기

- 날짜: 2026-12-09
- 담당: 소형 (결정), Claude
- 도구: Claude Code
- 브랜치 / PR: `feat/web-logo-favicon` / 생성 후 기입

## 요청
- 로고 후보 세 장(eyeon 1·2·3) 중 3번(정사각형, 막대 세 개 심볼 아래 EYEON 글자, O 안이 빈 것)으로 확정.
- 로고 색은 웹사이트 시안 색에 맞춤. 채택 로고를 웹사이트에 넣고, 파비콘은 EYEON 글자 윗부분 심볼만 잘라 정사각형으로 만들기. 채택하지 않은 안도 자료 폴더에 올리기.

## 결정
- 로고 색은 시안의 본문 글자색 `--ink` #111111로 바꿈 (원본은 #000000). 시안 색 변수는 바꾸지 않음.
- 헤더에는 정사각형 로고 전체를 넣지 않고, 심볼만 기존 "EyeOn" 글자 앞에 붙임. 헤더 높이(68px)에 정사각형 로고를 넣으면 EYEON 글자가 10px 아래로 작아져 읽히지 않기 때문.
- 파비콘은 흰 바탕 정사각형에 심볼(여백 약 10%). 32·180·512 px PNG와 ico(16·32·48).
- 후보 원본은 `docs/design/logo_candidates/`에 안 번호와 채택 여부를 붙여 둠.
- 고르지 않은 것: 소개 화면 큰 로고 배치 (이번 범위 밖).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/web/public/logo_eyeon.png` | 채택 로고 전체 (투명 배경, 512px) |
| 추가 | `apps/web/public/logo_symbol.png` | 심볼만 (투명 배경) |
| 추가 | `apps/web/public/favicon.ico`, `favicon_32.png`, `favicon_180.png`, `favicon_512.png` | 파비콘 |
| 추가 | `docs/design/logo_candidates/20261209_eyeon_logo_{1,2}_rejected.png`, `_3_adopted.png` | 후보 원본 |
| 수정 | `apps/web/studio.html`, `apps/web/studio.css` | 헤더·사이드 "EyeOn" 앞 심볼, 파비콘 링크 |
| 수정 | `apps/web/index.html`, `apps/web/screens.html` | 파비콘 링크 |
| 수정 | `docs/README.md` | `design/` 하위 폴더 줄 |
| 추가 | `logs/conversations/20261209_web_logo_favicon.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 헤더에 심볼이 보임 | 로컬 서버로 studio.html을 열어 화면 확인 | 통과 |
| 파비콘·로고 파일이 열림 | 같은 화면에서 4개 주소 요청 | 모두 200 |
| 파비콘이 브라우저 탭에 보임 | 탭 아이콘 직접 확인 안 함 | 미확인 |
| 로고 출처·상표 | 생성 도구와 이용 조건, 비슷한 상표 검색 안 함 | 미확인 `[확인 필요]` |

## 남은 일
- 로고 이미지를 만든 도구와 이용 조건 기록 `[확인 필요]`
- 비슷한 상표가 있는지 확인 `[확인 필요]`
- 작은 크기에서 심볼이 메뉴 아이콘(≡)처럼 보일 수 있음. 팀 의견 `[결정 필요]`
