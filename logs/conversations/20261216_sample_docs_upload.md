# 안경 샘플 자료와 Dalion 시연 자료 업로드

- 날짜: 2026-12-16
- 담당: 한성지
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/research-sample-docs` / (PR 생성 후 기입)

## 요청
- 로컬 시연 이미지 폴더 전체(샘플 PDF 15개, 정리 문서 1개, Dalion 이미지 2장, Dalion 테크팩 시안 PDF 1개)를 GitHub에 올린다.
- 팀 GitHub 규칙에 맞춘다.
- 올리는 대상은 `dev`만 한다 (`main`, `presentation`에는 올리지 않는다).

## 결정
- 샘플 PDF 15개와 정리 문서는 `docs/research/samples/`에 둔다. 조사 자료이므로 `docs/research/` 아래 새 하위 폴더를 만들었다.
- Dalion 이미지 2장과 테크팩 시안 PDF는 `docs/design/dalion/`에 둔다.
- 파일명은 팀 규칙(영문 소문자, 숫자, `_`)에 맞춰 바꿨다. 샘플 PDF는 `a1_…`~`c1_…`로, 정리 문서는 `YYYYMMDD_<주제>_vN` 형식으로 바꿨다.
- 정리 문서 안의 "`samples/` 폴더" 설명은 새 위치를 가리키도록 고쳤다.
- 고려한 대안: 샘플 자료를 `docs/research/` 바로 아래에 두는 안. 같은 성격의 자료가 한 폴더에 모이도록 하위 폴더를 골랐다.
- 대분류 README(`docs/README.md`)의 "들어 있는 것" 표에 두 하위 폴더를 추가했다.
- 작업 브랜치는 최신 `origin/dev`에서 따고, 기존 로컬 브랜치의 미커밋 변경은 건드리지 않도록 별도 워크트리에서 작업했다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/samples/a1_…`~`c1_…` (15개) | 공개 사양서·기술시트·주문서·계좌 서류 PDF |
| 추가 | `docs/research/samples/20261214_sample_docs_summary_v1.md` | 자료 정리 문서 |
| 추가 | `docs/design/dalion/dalion_dl01_detail_demo.jpg` | Dalion DL-01 상세페이지 시연 이미지 |
| 추가 | `docs/design/dalion/dalion_dl01_catalog_demo.jpg` | Dalion DL-01 카탈로그 시연 이미지 |
| 추가 | `docs/design/dalion/dalion_techpack_draft_v3.pdf` | Dalion 테크팩 시안 v0.3 |
| 수정 | `docs/README.md` | 들어 있는 것 표에 두 하위 폴더 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 파일 개수 | `ls`로 세기 (샘플 15 + 정리 문서 1, Dalion 3) | 통과 |
| 파일명 규칙 | 영문 소문자, 숫자, `_`만 사용 | 통과 |
| 정리 문서의 옛 경로 | 텍스트에서 `samples/` 검색 후 고침 | 통과 |
| PDF 내용 | 열어서 확인하지 않음 | 미확인 |
| 재배포 허용 여부 | 브랜드별 이용 조건 확인하지 않음 | [확인 필요] |

## 남은 일
- 이 저장소는 공개이고, `docs/` 자료는 GitHub Pages에 배포된다. PDF가 Pages 배포 대상에 들어가는지 `[확인 필요]`.
- 브랜드 자료 재배포 가능 여부를 팀이 확인해야 한다 `[확인 필요]`.

## 출처
- 자료 정리 문서(`20261214_sample_docs_summary_v1.md`)의 공개 자료 설명.
