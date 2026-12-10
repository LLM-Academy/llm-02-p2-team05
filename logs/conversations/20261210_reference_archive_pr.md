# 레퍼런스 조사 자료 정리 및 archive 이동

- 날짜: 2026-12-10
- 담당: 소형
- 도구: Claude Code (로컬)
- 브랜치 / PR: `claude/project-thread-lj4uab` / (PR 생성 후 기재)

## 요청
- 조사 자료 커밋과 푸시 요청 (프로젝트 대화, 2026-12-10 07:57 KST 전후).
- 지금 올리는 상세페이지 레퍼런스 HTML을 빼고, 나머지 레퍼런스 조사 자료는 전부 `archive/`로 옮겨 달라는 요청.
- 이후 PR 생성 요청.

## 결정
- 기준 브랜치는 `origin/dev`(02c4623)에서 새로 만듦. 원격에 같은 이름 브랜치가 없었음.
- 현행 파일은 `docs/research/reference/20261210_eyewear_detail_page_reference_v1.html` 하나. 이 HTML이 `images/` 아래 273개 이미지를 참조하므로 그 이미지는 원래 자리에 둠.
- 참조되지 않는 이미지 109개와 `20261209_wearing_photo_methods_v1.html`은 `archive/docs_research/reference/`로 `git mv`함.
- 고려했지만 고르지 않은 것: 이미지 전체를 archive로 옮기는 안. 현행 HTML이 깨지므로 제외.
- 조정 요청(착용 사진 HTML을 reference 폴더로 되돌리는 요청)은 이 PR에 반영하지 않음. 사용자 최신 결정이 확인된 뒤 처리.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/reference/20261210_eyewear_detail_page_reference_v1.html` | 상세페이지 레퍼런스 (패치 0001) |
| 이동 | `docs/research/reference/` 레퍼런스 자료 21개 | `archive/docs_research/reference/`로 이동 (패치 0002) |
| 이동 | `docs/research/reference/20261209_wearing_photo_methods_v1.html` | `docs/research/reference/backup/`로 이동 (커밋 3244fd1) |
| 이동 | `docs/research/reference/images/` 이미지 109개 | `docs/research/reference/backup/images/`로 이동 (커밋 3244fd1) |
| 수정 | `archive/README.md` | 보관 목록에 이동 내역 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 현행 HTML 이미지 참조 누락 없음 | HTML의 `images/` 경로 273개가 디스크에 존재하는지 확인 | 통과 |
| 이동 후 `docs/research/reference`에 현행 파일만 남음 | `git ls-tree`로 확인 | 통과 |
| 원격 브랜치 HEAD 확인 | `git ls-remote` | 통과 (푸시 시점 HEAD와 일치) |
| 옛 경로 검색 후 링크 수정 | md·html에서 옛 경로 검색 | 미확인 |

## 남은 일
- 착용 사진 비교 HTML(`20261209_wearing_photo_methods_v1.html`)을 `docs/research/reference`로 되돌릴지 결정 필요.
- 옛 경로(`docs/research/reference/…`)를 가리키는 md·html 링크 점검은 미확인.

## 출처
- 로컬 저장소 `llm-02-p2-team05`의 git 이력 (커밋 e3cef5c, f50e5c5, 1b92810).
