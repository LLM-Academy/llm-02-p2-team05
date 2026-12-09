# 기획 md를 웹 배포에 html로 올리기

- 날짜: 2026-12-09
- 담당: LEE SOJUNG (요청자)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/site-md-render` / (PR 생성 후 기록)

## 요청
- 정리된 md 기획 문서도 웹 배포(GitHub Pages)에서 볼 수 있게 해 달라.
- 배포 스크립트(`.github/scripts/build_site.py`)에 md 보기를 넣을 수 있는지 물었고, 된다고 판단해 진행했다.

## 결정
- md는 배포할 때 같은 경로의 html로 바꾼다. 저장소 원본 md는 그대로 둔다.
- 같은 이름의 html이 있으면 html을 쓴다 (`docs/plan/20261208_service_plan_v1` 등 5개). 같은 내용이 두 번 올라가지 않게 하려고.
- md 사이의 링크는 `.html`로 고쳐 연결한다. 배포하지 않는 md(`archive/`, 저장소 루트 문서)로 가는 링크는 GitHub 원본 화면으로 잇는다.
- 배포 워크플로에 `markdown` 패키지 설치 단계를 추가했다 (스크립트는 Python 표준 라이브러리 외에 이것만 쓴다).
- `docs/**/*.md`가 바뀌어도 배포가 돌도록 워크플로 트리거에 넣었다.
- `docs/daily/`(일차별 산출물 목록)와 `presentation/`(발표 자료)은 그대로 분리해 둔다. 이번 변경은 두 폴더의 파일을 옮기거나 복사하지 않는다. 사이트에서도 발표 파일은 "발표 자료" 탭, md는 "작업 과정·근거 자료" 탭으로 나뉜다.
- 고려했지만 고르지 않은 것: md를 그대로 복사해 GitHub 화면 링크만 두기 (사이트 안에서 바로 읽을 수 없어서 뺌).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `.github/scripts/build_site.py` | `docs/` 아래 md를 html로 변환해 배포, md 링크 연결, GitHub 원본 링크 대체 |
| 수정 | `.github/workflows/deploy-pages.yml` | `markdown` 설치 단계, `docs/**/*.md` 트리거 추가 |
| 수정 | `docs/git-convention.md` | 사이트 규칙에 md 변환 내용 한 줄 추가 |
| 추가 | `logs/conversations/20261209_site_md_render.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 스크립트 문법 | `python -m py_compile` | 통과 |
| 사이트 빌드 | 로컬에서 `build_site.py --out` 실행 (markdown 3.11.4) | 통과: md 26개를 html로 변환, 같은 이름 html 5개는 제외 |
| 변환 결과 | `docs/plan/spec.html` 제목, 표(table) 개수, 코드블록 확인 | 통과 (텍스트 확인) |
| 브라우저에서 화면 보기 | 생성된 사이트를 브라우저로 열지 않음 | 미확인 |
| 배포 후 사이트 동작 | GitHub Actions 실행 후 Pages 확인 | 미확인 |

경고 9개가 나온다. 대부분 md가 가리키는 루트 문서의 링크를 GitHub 링크로 바꾼 것이고, `presentation/`의 `.pptx` 참조 1개(dev에 없음)와 폴더 링크 `research/` 1개는 그대로 남는다 `[확인 필요]`.

## 남은 일
- 배포 후 사이트에서 md 페이지 모양과 링크를 직접 확인한다.
- 폴더 링크(`research/`)를 GitHub 폴더 화면으로 바꿀지 정한다 `[결정 필요]`.
- 발표 PDF는 `presentation` 브랜치 PR로 따로 올린다 (이 PR과 분리).

## 출처
- `.github/scripts/build_site.py` (`find_md`, `render_md`, `refs_in`, `main`)
- `docs/git-convention.md` "흐름"
- `docs/daily/README.md` (산출물 파일은 원래 자리에 두고 목록만 둠)

## 추가 변경 (같은 PR)
- md 페이지 화면을 다듬었다: 상단 바(목차 버튼·원본 경로), 제목 밑줄, 표 줄무늬, 인용문 강조, 모바일·인쇄 대응. 제목에 찾기용 id를 붙이도록 `toc` 확장을 켰다.
- 확인: 로컬 빌드 후 브라우저에서 `docs/plan/spec` 페이지와 목차를 열어 봄 (통과, 로컬 http 서버). 배포 후 확인은 `미확인`.
- 발표 PDF는 `presentation` 브랜치에만 있어서 dev 기준 미리보기의 "발표 자료" 탭은 0개다 (의도한 동작).

## 추가 변경 (같은 PR, 작업물 모음 화면)
- 탭 순서를 발표 자료 → 데일리 → 결과물 → 작업 과정·근거 자료로 바꾸고, 기본으로 발표 자료 탭이 열리게 했다.
- `docs/daily/` 페이지는 "데일리" 탭에 날짜 폴더별로 묶었다 (`GROUPS`에 `docs/daily/` 추가).
- 목차 디자인을 새로 다듬었다 (상단 소개, 세그먼트 탭과 개수 표시, 카드형 목록, 다크 모드).
- 확인: 로컬 빌드 후 브라우저에서 목차를 열어 봄 (통과). 배포 후 확인은 `미확인`.
