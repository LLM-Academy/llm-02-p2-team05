# 발표 backup 폴더와 HTML 배포 (GitHub Pages)

- 날짜: 2026-12-08
- 담당: [확인 필요]
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/config-pages-deploy` / 이 기록과 같은 PR

## 요청
- 발표 자료를 만들 때 만드는 과정은 전부 backup으로 두고, 최종만 앞에 나오게 하자.
- TREAGENT처럼 html로 만드는 것들은 전부 배포해서 내용이 보이게 하되, backup 부분은 넣지 않고 싶다.
- (이어서) 만들 때부터 backup에 넣어 놓고 작업하는 게 좋지 않나?
- 배포 사이트는 어디에 있고 배포가 가능한지 물음. 발표는 PPT가 아니라 HTML로 만들고 PPT로 내보내도록 규칙을 정해 달라고 함.

## 결정
- 발표 폴더: `presentation/YYYYMMDD/backup/`에서 처음부터 만들고, 발표할 버전만 `git mv`로 날짜 폴더 바로 아래로 올림. 새 최종본이 생기면 이전 최종본은 `backup/`으로 내림.
  - 파일명에 `final`, `최종`을 쓰지 않는 규칙이 있어서 최종본은 위치로 구분.
  - `backup/`은 `assets/`와 같은 깊이라 "하위 폴더 2단계" 규칙 안.
  - 고르지 않은 것: 날짜 폴더에서 만들고 나중에 이전 버전을 `backup/`으로 내리는 방식. 정리하다 빠뜨리면 미완성 파일이 앞에 남음 (사용자 제안으로 바꿈).
- 이미지 경로: `backup/` 안 html은 `../assets/`, 올리면 `assets/`로 고쳐야 함. 그래서 "이동 PR에 내용 수정 섞지 않기"에 예외를 둠: 최종본 올리기는 한 PR, 커밋만 나눔(`rename/발표` → `fix/발표`).
- 배포: TREAGENT의 `deploy-pages.yml`, `build_site.py`, `exclude.txt`를 가져옴.
  - `backup/`(어느 위치든)과 `apps/`(웹앱 코드)는 항상 뺌. 최종본이 `backup/` 파일을 참조해도 복사하지 않고 경고만 냄 (backup이 사이트로 새지 않게).
  - 목차 분류를 우리 폴더에 맞춤: 발표, 기획, 리서치, 에이전트 설계, 문서, 보관.
  - TREAGENT의 `dev/` 제외는 우리 저장소에 없는 폴더라 뺌.
  - HTML이 하나도 없으면 TREAGENT 스크립트는 실패로 끝났음. 지금 저장소에 html이 없어서, 빈 목차를 만들고 성공하도록 바꿈.
  - 자동 승격 뒤 배포를 직접 다시 실행 (TREAGENT와 같음. 봇의 병합은 다른 워크플로를 깨우지 않음). 이를 위해 `actions: write` 권한 추가.
  - 고르지 않은 것: backup도 배포하되 목차에서만 숨기기. 주소를 알면 열려서 "backup은 넣지 않는다"와 맞지 않음.
- 배포 가능 여부: 저장소가 공개라 Pages를 쓸 수 있고, 사용자 계정이 저장소 관리자 권한을 가짐(`gh api` 확인). 아직 Pages가 꺼져 있어(`has_pages: false`) 사이트는 없음.
- 발표 형식: HTML이 원본. 슬라이드는 `<section class="slide">`, 16:9(1280×720). PPT는 최종본에서만 `.github/scripts/html_to_pptx.py`로 내보내 같은 폴더에 같은 이름 `.pptx`로 둠.
  - 내보내기 방식: 브라우저(Playwright Chromium)로 슬라이드마다 화면을 찍어 PPT에 이미지로 넣음. 디자인은 그대로지만 PPT에서 글자는 못 고침.
  - 고르지 않은 것: 글자를 고칠 수 있는 PPT로 변환. HTML 배치를 PPT 도형으로 옮기면 자주 어긋나 발표용으로 불안정.
  - 스크립트 위치: 저장소 도구라 `.github/scripts/`에 둠 (새 대분류를 만들지 않기 위해).
- 알아 둘 점: 저장소가 공개(public)라 `backup/`은 사이트에 없어도 GitHub에서 누구나 볼 수 있음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `.github/workflows/deploy-pages.yml` | `main`의 html을 Pages로 배포 |
| 추가 | `.github/scripts/build_site.py` | 사이트 폴더와 목차 만들기, `backup/`·`apps/` 제외 |
| 추가 | `.github/site/exclude.txt` | 배포에서 뺄 경로 목록 (처음엔 비어 있음) |
| 추가 | `.github/scripts/html_to_pptx.py` | HTML 발표를 슬라이드별 이미지 PPT로 내보내기 |
| 수정 | `.github/workflows/promote-dev-to-main.yml` | 승격 뒤 Pages 다시 배포, `actions: write` |
| 수정 | `presentation/README.md` | `backup/` 구조, HTML로 만들고 PPT 내보내기, 만드는 순서, 최종본 올릴 때 경로 |
| 수정 | `CLAUDE.md` | 발표 폴더 설명, 이동 규칙 예외, "발표 자료와 배포" 절 |
| 수정 | `docs/git-convention.md` | "HTML 배포" 절, 승격 순서, 이동 규칙 예외 |
| 수정 | `README.md` | 폴더 구조, 협업에 자료 사이트 안내 |
| 추가 | `logs/conversations/20261208_pages_deploy.md` | 이 파일 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 두 워크플로 YAML 문법, 권한(`pages`, `id-token`, `actions: write`) | PyYAML로 읽기 | 통과 |
| html이 없는 지금 저장소에서 빈 목차를 만들고 성공 | `build_site.py`를 로컬 실행 | 통과 |
| `presentation/*/backup/`, `archive/backup/`, `apps/`의 html이 사이트에 없음 | 가짜 저장소(최종본·backup·docs·apps·archive html)로 로컬 실행 후 결과 파일 목록 확인 | 통과 |
| 최종본이 참조하는 `assets/` 이미지는 복사, `backup/` 이미지는 복사하지 않고 경고 | 같은 방법 | 통과 |
| 없는 파일 참조, `<title>` 없는 html에 경고 | 같은 방법 | 통과 |
| `exclude.txt`에 적은 html이 빠짐 | 같은 방법 | 통과 |
| 목차 분류(발표·기획·문서) | 같은 방법, `index.html`의 제목 확인 | 통과 |
| HTML → PPT 내보내기: 슬라이드 3장, 16:9, 한글·이미지 표시, 슬라이드쇼 스크립트로 숨긴 장도 나옴 | 예제 HTML로 실행 후 PPT에서 이미지를 꺼내 눈으로 확인 | 통과 |
| 결과 파일이 저장소와 다른 드라이브일 때 | 같은 실행에서 처음엔 마지막 출력의 경로 계산 오류로 실패 → 고친 뒤 다시 실행 | 통과 |
| 실제 GitHub Pages 배포와 자동 승격 뒤 재배포 | Pages 설정 후 Actions에서 확인 | 미확인 |

## 남은 일
- 저장소 관리자: Settings > Pages > Source를 "GitHub Actions"로 바꾸기. 그 전에는 배포 워크플로가 실패함.
- 실제 배포 확인: 이 PR이 `main`에 올라간 뒤(자동 승격) Actions의 "HTML 배포" 실행과 사이트 주소 확인.

## 출처
- `k-1026/TREAGENT`의 `.github/workflows/deploy-pages.yml`, `.github/scripts/build_site.py`, `.github/site/exclude.txt`, `.github/workflows/promote-dev-to-main.yml` (로컬 클론, 2026-12-08 확인)
- 저장소 공개 여부: `gh api repos/LLM-Academy/llm-02-p2-team05` → `public` (2026-12-08)
