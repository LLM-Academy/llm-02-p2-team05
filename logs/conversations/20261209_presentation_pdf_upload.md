# 12/8 대구 안경 에이전트 발표 PDF 올리기

- 날짜: 2026-12-09
- 담당: LEE SOJUNG (요청자)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/presentation-daegu-agent-20261208` / (PR 생성 후 기록)

## 요청
- 12/8에 발표한 자료 PDF(`대구안경_에이전트_발표_v2.pdf`)를 저장소에 넣어 달라.
- 기획 md 문서들도 웹 배포에 넣고 싶다는 요청이 있었다. 이번 PR에는 md를 넣지 않았다 (아래 "남은 일").

## 결정
- 발표일 폴더 `presentation/20261208/`에 최종본으로 바로 올렸다 (`presentation/README.md`: 날짜 폴더 바로 아래에는 최종본만).
- 파일명은 영문 소문자·숫자·`_` 규칙에 맞춰 `20261208_daegu_eyewear_agent_v2.pdf`로 바꿨다 (원본 이름은 한글).
- 작업 브랜치는 `origin/presentation`에서 따서 PR 대상도 `presentation`으로 했다 (`docs/git-convention.md` 발표 자료 규칙).
- PDF만 있고 HTML 원본·PPTX·대본은 이 저장소에 없다. 규칙상 원본은 HTML이므로 `[확인 필요]`로 남긴다.
- 고려했지만 고르지 않은 것: `backup/`에 넣기 (발표한 최종본이므로 날짜 폴더 바로 아래가 맞다고 판단).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `presentation/20261208/20261208_daegu_eyewear_agent_v2.pdf` | 12/8 발표 PDF (원본 파일명 한글 → 영문 규칙으로 변경) |
| 수정 | `presentation/README.md` | 발표 목록에 12/8 줄 추가 |
| 추가 | `logs/conversations/20261209_presentation_pdf_upload.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 파일이 PDF인지 | 파일 첫 바이트 확인 (`%PDF-1.7`) | 통과 |
| 페이지 내용 확인 | PDF 렌더링 도구가 없어 내용을 열어 보지 않음 | 미확인 |
| 사이트 배포 목록에 PDF가 나오는지 | `build_site.py`의 `find_presentation_files`가 `presentation/` 아래 `.pdf`를 발표 탭에 올림 (코드 읽기) | 미확인 (배포 후 확인 필요) |

## 남은 일
- 기획 md 문서를 웹 배포에 넣는 방식과 대상 파일 정하기 (`결정 필요`). `build_site.py`는 html만 올리므로 md 변환 또는 링크 방식이 필요하다.
- 발표 HTML 원본이 있으면 `backup/`이 아니라 날짜 폴더에 함께 넣을지 정하기 `[결정 필요]`.

## 출처
- `.github/scripts/build_site.py` (`find_presentation_files`, `PRESENTATION_FILE_EXT`)
- `docs/git-convention.md` "발표 자료 (presentation 브랜치)"
- `presentation/README.md`
