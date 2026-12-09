# 헤더의 "EyeOn" 글자를 로고로 바꾸기

- 날짜: 2026-12-09
- 담당: 소형 (결정), Claude
- 도구: Claude Code
- 브랜치 / PR: `feat/web-logo-replace-text` / 생성 후 기입

## 요청
- PR #75(화면 시안을 첫 화면 index.html로 옮기기) 충돌 해결.
- "로고는 기존 html의 eyeon 부분을 대체해서 들어가는 거야."

## 결정
- PR #75는 작업하는 사이 작성자가 충돌을 풀고 병합해서, 충돌 해결은 더 할 일이 없었음.
- dev의 index.html은 #74 방식(심볼 + "EyeOn" 글자)이라, 글자를 로고로 바꾸는 부분만 새 PR로 올림.
- 헤더 높이(68px)에 정사각형 로고를 그대로 넣으면 글자가 10px 아래로 작아져서, 채택 로고(3번안)의 심볼과 EYEON 글자를 가로로 놓은 `logo_eyeon_horizontal.png`를 만들어 씀. 모양과 색(#111111)은 원본 그대로.
- 고르지 않은 것: 심볼만 두고 글자 빼기 (메뉴 아이콘처럼 보일 수 있음), 정사각형 로고 그대로 넣기 (글자가 안 읽힘).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/web/public/logo_eyeon_horizontal.png` | 가로형 로고 |
| 수정 | `apps/web/index.html` | 헤더·사이드 "EyeOn" 글자를 로고 이미지로 교체 (alt="EyeOn") |
| 수정 | `apps/web/studio.css` | `.service .mark` → `.service .logo` (높이 1em) |
| 추가 | `logs/conversations/20261209_web_logo_replace_text.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 헤더에 로고가 보임 | 로컬 서버로 index.html 열어 확인 | 통과 (높이 28px) |
| 사이드바 로고 | 작업실 화면 직접 열어 보지 않음 | 미확인 |

## 남은 일
- 가로형 로고 배치를 팀이 확인 `[결정 필요]`
