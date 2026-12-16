# 시험 자료 (fixtures)

AI 하네스(`../harness`)와 두 웹 E2E(`apps/web/tests/e2e`, `apps/optical/tests/e2e`)가 같이 쓰는 **지어낸** 자료입니다. 근거: [완료 기준 v3](../../../../docs/agent/20261215_done_criteria_v3.md) 7절.
E2E는 같은 파일을 복사하지 않고 `e2e_common.fixture("specs/spec_txt.txt")`로 이 폴더에서 읽습니다.

- 실제 업체·사람·연락처·사진은 없습니다. 브랜드 "무영"과 안경원 A·B·C는 모두 가상입니다.
- 사진은 `make_fixtures.py`가 Pillow로 직접 그린 그림이라 저작권이 없습니다.
- 고치려면 `make_fixtures.py`를 고쳐 `python make_fixtures.py`로 다시 만듭니다 (파일을 손으로 고치지 않음).

| 자료 | 파일 | 정답표 | 쓰는 기준 |
| --- | --- | --- | --- |
| 사양서 (모델 3개) | `specs/spec_txt.txt`, `spec_docx.docx`, `spec_xlsx.xlsx`, `spec_pdf_text.pdf` (영어·숫자만) | `specs/answers.json` | T2-01 |
| 스캔 사양서 (모델 2개, 글자 층 없음) | `specs/spec_pdf_scan.pdf` | 같음 | T2-01 |
| 거절 시험: hwp | `specs/spec.hwp` (빈 껍데기) | - | T2-03 |
| 거절 시험: 큰 PDF 4MB 넘는 것(약 4.5MB)·11MB 넘는 것(약 12MB), 암호 PDF | 저장소에 없음. `python make_fixtures.py --big <폴더>` | - | T2-03, T2-04 |
| 안경 정면 사진 (금속·아세테이트·하금테) + 안경 없는 사진 | `photos/frame_*.png`, `not_glasses.png` | `photos/photos.json` | T2-05, T9-02 |
| 매장 외관·진열·카운터 사진 (사람 없음) | `photos/shop_*.png` | `photos/photos.json` | T8-01, T8-02 |
| 안경 1개 + 안경원 A·B·C (`want`·`stock` 포함) | `shops_abc.json` | 같은 파일의 `expected` | T1-01, T1-05 |

## 정답표 읽는 법

- `specs/answers.json`: 파일마다 모델별 `values`(정규화한 값)와 `quotes`(파일에 적힌 글 그대로). AI가 낸 값은 원문 인용이 맞을 때만 인정합니다.
  `not_in_files`의 칸은 원문에 없으므로 값이 채워지면 지어낸 것입니다 (T2-02).
- `photos/photos.json`: 안경 사진은 `material`·`rim`·`shape`(코드는 `apps/web/js/studio.js`), 안경 아님은 `glasses: false`, 매장 사진은 `people: false`.
- `shops_abc.json`의 `expected`: 순서 A > B > C, C는 "조건 다름". `hits`·`fit`은 `match.js` 규칙을 읽고 손으로 계산한 값이라 **`match.js`를 직접 돌려 맞춰 보는 일은 T1 창의 몫** `[미검증]`.

## 아직 없는 것

- 한글이 든 글자 PDF: 표준 글꼴로는 한글을 못 써서 `spec_pdf_text.pdf`는 영어·숫자만입니다. 한글 PDF는 글꼴 포함 PDF가 필요 `[결정 필요: 글꼴 라이선스]`.
- 안경 "착샷"(사람 얼굴이 든 사진)은 만들지 않았습니다. 사람 사진을 넣지 않는 것이 규칙입니다.
