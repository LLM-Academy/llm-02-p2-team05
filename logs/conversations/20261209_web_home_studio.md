# 배포 첫 화면을 화면 시안(studio)으로 바꾸기

- 날짜: 2026-12-09
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/web-studio-home` / (PR 번호는 열린 뒤 기록)

## 요청
- Vercel 배포 주소의 첫 화면이 "준비 중" 소개 페이지(`index.html`)로 나온다. 우리 앱 화면을 첫 화면으로 넣고 싶다.
- 화면 시안(`studio.html`)에 AI 기능을 붙일 예정이므로 목업이 따로 필요 없다. 웹이니 시안을 그대로 앱으로 쓰자.

## 결정
- `studio.html`을 `index.html`로 옮기고, 기존 소개 페이지는 `archive/apps_web/index.html`로 보관했습니다. 배포되는 `/`가 앱 화면이 됩니다.
- 이유: `studio.js` 첫 줄에 "나중에 `submit()`과 `revise()`를 에이전트 API로 바꿉니다"라고 적혀 있어, 이 파일이 AI를 붙일 대상입니다.
- 고려했지만 고르지 않은 것:
  - `vercel.json`으로 `/`를 `studio.html`로 보내기: 소개 페이지가 남고 두 파일이 같은 역할을 하게 되어 고르지 않았습니다.
  - `screens.html`을 첫 화면으로: 11개 화면을 한눈에 보는 목록이라 사용자용 첫 화면이 아닙니다.
- `studio.css`, `studio.js` 파일 이름은 바꾸지 않았습니다. 이동 PR에 내용 수정을 섞지 않기 위해서입니다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동 | `apps/web/studio.html` → `apps/web/index.html` | 화면 시안을 첫 화면으로 |
| 이동 | `apps/web/index.html` → `archive/apps_web/index.html` | 준비 중 소개 페이지 보관, 맨 위에 대체 위치 주석 |
| 수정 | `apps/web/screens.html` | 화면 링크와 iframe 주소를 `studio.html`에서 `index.html`로 |
| 수정 | `docs/plan/20261209_userflow_v3.md` | 시안 경로 문구 |
| 수정 | `archive/README.md` | 보관 목록 한 줄 추가 |
| 수정 | `README.md` | 첫 화면 설명, 그림 설명, 실행 방법의 주소 |
| 수정 | `apps/README.md` | `web/` 설명 |
| 추가 | `logs/conversations/20261209_web_home_studio.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 옛 `studio.html` 경로 참조가 남았는지 | 저장소 전체 `grep` (`logs/`, `archive/` 제외) | 통과 (남은 것: 기록용 문구 2곳, 이전 이름이라고 적은 것) |
| `screens.html` 링크가 `index.html`을 가리키는지 | 파일 내용 확인 | 통과 (코드 실행 확인은 아님) |
| 배포 후 `/`가 앱 화면으로 열리는지 | Vercel 미리보기 또는 배포 주소 열기 | 미확인 |
| `studio.css`, `studio.js` 상대 경로 | 같은 폴더라 파일명 변경 없음 | 통과 (파일 열어 보기는 미확인) |

## 남은 일
- 배포 후 `/`와 `/screens.html`에서 화면이 정상으로 나오는지 확인합니다.
- `docs/plan/spec.md` 227행, `docs/plan/20261208_deliverable_map_v1.md`, `docs/plan/feedback_triage_v1.md`에는 "`apps/web/index.html` = 소개 페이지"라는 옛 설명이 남아 있습니다. 내용 수정이므로 별도 PR로 고칩니다 `[확인 필요]`.
- 작업물 모음(GitHub Pages)이 `apps/`를 올리지 않는지 확인이 필요합니다 `[확인 필요]`.
- README의 그림(`docs/images/readme_hero.png`)은 이전 소개 페이지입니다. 새 그림은 아직 없습니다.
- AI 연결: `studio.js`의 `submit()`, `revise()`를 에이전트 API 호출로 바꿉니다. 서버 쪽 키 관리는 `apps/server/`에서 정합니다 `[결정 필요]`.

## 출처
- `apps/web/studio.js` 1행 주석 (직접 확인)
- `archive/README.md`, `apps/README.md`, `CLAUDE.md` 이동 규칙 (직접 확인)
