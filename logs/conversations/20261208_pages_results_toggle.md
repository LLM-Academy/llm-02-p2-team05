# GitHub Pages 첫 배포 원인 확인과 결과물/작업 과정 토글

- 날짜: 2026-12-08
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `chore/config-pages-results` / 미정 (관련: dev → main 첫 승격 #30)

## 요청
- "https://llm-academy.github.io/llm-02-p2-team05/ 연결이 안 된다. html을 묶어 결과물이 배포되게 하고 싶다."
- "backup과 main 결과를 분류해서, 결과물만 메인에 있도록 해 달라."
- "폴더로 해야 해? 내용을 보고 어디로 연결할지 정할 수 없나?"
- "하루 끝났을 때 정리하는 걸로 하고, backup과 main은 토글로 나누면 될 것 같다."

## 결정
- 배포가 안 된 원인: Pages 설정(Source: GitHub Actions)은 맞았고, `main`에 첫 커밋 하나만 있어 html과 `deploy-pages.yml`이 없었다. 자동 승격은 `main`에 워크플로 파일이 없어 예약 실행이 안 됐고, 예전 PR 방식 실행 2번은 "Actions가 PR을 만들 수 없음"으로 실패했다. → 사람이 `dev → main` 첫 승격 PR(#30)을 열었다.
  - #30을 merge commit으로 병합하면 `main`에만 커밋이 생겨 이후 fast-forward 승격이 거절되므로, 병합 뒤 `main → dev` PR을 한 번 병합해야 한다 (PR 본문에 적음).
- 결과물 분류는 폴더 이동 대신 목록 파일(`.github/site/results.txt`)로 한다. 파일을 옮기지 않으니 링크가 깨지지 않고, 이동 규칙(이동 PR 분리, md·html 같은 폴더)과 부딪치지 않는다.
- 결과물(7): 기획 보드 홈, 서비스 기획 v1, 보드 VOC·페르소나·여정 지도·가치사슬·페인포인트. 내용상 기획 보드가 조사 자료를 요약·연결하는 허브이고 홈이 기획안까지 이어 준다.
- 작업 과정·근거 자료(6): 피드백·확정 주제, 페르소나 상세 프로필, 페르소나·여정·가치사슬 통합본(보드로 대체됨), VOC v2, 산업 밸류체인 맵, 수출 고객 여정 지도. 결과물에서 링크하므로 배포는 계속한다.
- 첫 화면은 "여기서 시작" 카드(목록 첫 줄) + 결과물/작업 과정 토글. 검색하면 두 쪽을 모두 찾는다.
- `results.txt`는 작업 PR마다 고치지 않고 하루 끝(18:07 승격 전)에 한 번 정리한다.
- 고르지 않은 것
  - 결과물이 아닌 html을 `docs/plan/backup/`, `docs/research/backup/`으로 `git mv`: 링크 수정과 md 짝 이동이 따라오고 이동 PR을 따로 내야 해서.
  - `exclude.txt`로 아예 빼기: 결과물(보드·기획안)이 피드백·페르소나 프로필을 링크해서 링크가 깨짐.
  - 접기(`<details>`): 처음 만들었으나 사용자 요청으로 토글로 바꿈.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `.github/site/results.txt` | 첫 화면 결과물 목록 (첫 줄 = 시작 카드), 하루 끝 정리 규칙 |
| 수정 | `.github/scripts/build_site.py` | `results.txt`를 읽어 시작 카드와 결과물/작업 과정 토글로 목차 생성, 목록에 없는 경로 경고 |
| 수정 | `docs/git-convention.md` | "HTML 배포" 절에 결과물 목록과 하루 끝 정리 규칙 |
| 수정 | `README.md` | "볼 수 있는 곳"의 작업물 모음 설명 |
| 수정 | `CLAUDE.md` | "발표 자료와 배포"에 `results.txt` 규칙 한 줄 |
| 추가 | `logs/conversations/20261208_pages_results_toggle.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 사이트 빌드 | 최신 `dev`를 깨끗한 작업 트리로 꺼내 `build_site.py` 실행 | 통과 (html 13개, 참조 파일 6개, 경고 없음) |
| 첫 화면 | 빌드 결과를 로컬 서버로 띄워 브라우저에서 시작 카드, 결과물 7개, 토글 전환 확인 | 통과 |
| 실제 Pages 배포 | #30 병합 후 Actions 실행 | 미확인 (#30 병합 전) |

## 남은 일
- #30(`dev → main`) 승인·병합, 이어서 `main → dev` PR 병합.
- 작업 중인 `docs/plan/20261208_plan_brief_v1.html`·`v2.html`(기획 요약)이 커밋되면, 결과물이라면 `results.txt` 첫 줄(시작 카드)로 올릴지 팀이 정한다. `결정 필요`
- 하루 끝 정리를 예약 작업으로 자동화할지. `결정 필요`

## 출처
- `.github/workflows/deploy-pages.yml`, `.github/workflows/promote-dev-to-main.yml`, `.github/scripts/build_site.py` (`origin/dev`)
- GitHub API `repos/LLM-Academy/llm-02-p2-team05/pages` 응답 (build_type: workflow), 승격 워크플로 실행 기록 (2026-12-08 확인)
