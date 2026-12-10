# 12/10 상세페이지 조사 묶음 (VOC, 경쟁사, 레퍼런스, 카테고리, 브랜드 홈페이지)

- 날짜: 2026-12-10
- 담당: [확인 필요]
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/research-detail-page-1210` / PR 번호는 PR 본문 참고

## 요청
- 할 일 목록을 순서대로, 바뀐 기획안에 맞게 조사: 1) VOC → CSV + 요약(TOP 5), 2) 상세페이지를 만드는 경쟁사 → HTML, 3) 실제 안경 상세페이지 레퍼런스 → HTML, 4) 안경 카테고리 기준 → 표. 파일은 주제별로 따로.
- 기준은 팀 발표 자료(12/10 멘토링 v7)로 확인하고 그 기준으로 조사.
- 홈페이지도 정리: 조사 모아 보기 첫 페이지와 안경 브랜드 홈페이지 조사 "둘 다".
- VOC 부분만 PDF로 만들기. 이어서 PR 올리기.

## 결정
- 조사 기준: v7 3쪽 "최종 기획" (대구 안경 브랜드 ↔ 대형 위탁업체 매칭, 매칭된 판매처용 상세페이지·책자). 그래서 VOC는 보는 사람(구매자)과 만드는 사람(판매자) 두 쪽에서 모음.
- `dev`에 같은 이름의 `20261210_eyewear_category_v1.md`(매칭 기준, 팀 의견)가 이미 있어, 이번 쇼핑몰 카테고리·필터 조사는 `20261210_mall_category_filter_v1.md`로 이름을 바꿔 올림. 두 문서를 합칠지는 `[결정 필요]`.
- 원래 작업 폴더는 이미 병합된 옛 브랜치에 남의 미커밋 웹 변경이 있어, 최신 `dev`에서 별도 작업 폴더를 만들어 조사 파일만 복사해 커밋함.
- 다른 세션이 만든 `20261210_consignment_company_v1.html`·`.pdf`는 이번 요청 밖이라 넣지 않음.
- 캡처는 문서 옆 `images/`에 둠. 팀 내부 조사용이며 서비스 화면·홍보물에는 쓰지 않는다고 문서에 적음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/voc/20261210_detail_page_voc_v1.csv` | VOC 60건 (누가, 원문, 유형, 링크 등) |
| 추가 | `docs/research/voc/20261210_detail_page_voc_summary_v1.md` | TOP 5와 대표 원문, 기획 연결, 한계 |
| 추가 | `docs/research/voc/20261210_detail_page_voc_v1.pdf` | 요약 + 원자료 표 (A4 8쪽) |
| 추가 | `docs/research/reference/20261210_competitor_detail_page_v1.html` | 안경 도매·위탁 업체와 AI 상세페이지 사이트 비교 |
| 추가 | `docs/research/reference/20261210_eyewear_detail_page_reference_v1.html` | 판매처별 실제 안경 상세페이지 7곳 |
| 추가 | `docs/research/reference/20261210_mall_category_filter_v1.md` | 쇼핑몰 13곳 카테고리·필터와 우리 분류 항목(안) |
| 추가 | `docs/research/reference/20261210_eyewear_brand_homepage_v1.html` | 안경 브랜드 홈페이지 9곳, 책자 목차(안) |
| 추가 | `docs/research/reference/20261210_detail_page_research_index_v1.html` | 위 조사 5개 모아 보기 |
| 추가 | `docs/research/reference/images/{competitor,reference,homepage}_*` | 문서용 캡처 |
| 수정 | `docs/README.md` | research/voc, research/reference 줄에 새 파일 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| HTML 화면 | 로컬 정적 서버로 열어 스크린숏 확인 | 통과 |
| 문서 안 상대 링크·이미지 | 스크립트로 모든 로컬 링크 존재 확인 | 통과 |
| VOC PDF | 첫·중간·마지막 쪽 이미지로 글자·표 확인 | 통과 |
| VOC 원문 대조 | V031, V052 페이지를 다시 열어 대조 | 통과 (나머지는 조사 때 연 페이지 기준) |

## 남은 일
- 위탁업체·편집숍 MD 인터뷰 (판매처 쪽 VOC 없음) `[확인 필요]`
- 쿠팡·네이버 스마트스토어 상세페이지는 접속이 막혀 보지 못함
- 카테고리 문서 두 개(매칭 기준, 쇼핑몰 필터) 합칠지 `[결정 필요]`
- 책자 목차(안) 확정 `[결정 필요]`

## 출처
- `presentation/20261210/20261210_mentoring_v7.html` 3쪽 (기획 기준)
- 각 문서에 적은 URL (조사 때 직접 연 페이지)
