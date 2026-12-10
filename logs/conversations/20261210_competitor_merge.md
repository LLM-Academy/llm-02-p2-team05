# 상세페이지 만드는 곳 경쟁사 조사 통합

- 날짜: 2026-12-10
- 담당: 박민지
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/research-competitor-merge` / PR 생성 전

## 요청
- 경쟁사(상세페이지를 만드는 곳: ① 안경 도매 업체 ② AI 상세페이지 제작 사이트)에 관해 깃허브에 있는 내용을 HTML 하나로 합친다.
- 항목: 넣는 정보 → 만드는 과정 → 나오는 결과 / 가격 / 잘하는 점·부족한 점 / 캡처 / 링크
- 이어서 PR을 올린다.

## 결정
- `research/reference/` 앞쪽에 통합본 1개를 새로 두고, `backup/`의 원본은 그대로 둔다.
- 캡처는 HTML 안에 넣었다. Pages 배포가 `backup/`을 빼므로 `backup/images/`를 상대경로로 가리키면 배포 화면에서 그림이 깨진다. 같은 그림이 저장소에 두 번 들어가는 점은 리뷰에서 판단한다.
- 실제 안경 상세페이지 레퍼런스, 브랜드 홈페이지, VOC 조사는 "만드는 곳"이 아니어서 넣지 않았다 (도매 역할 표만 가져옴).
- 원본끼리 다른 값은 함께 적었다: 드랩아트 제작 시간(10분 안팎 / 3분 업체 주장), PagePilot 가격(공식 달러 / 앱 스토어 원화).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/reference/20261210_competitor_detail_page_merged_v1.html` | 통합본 |
| 수정 | `docs/README.md` | `research/reference/` 행에 통합본 추가 |
| 추가 | `logs/conversations/20261210_competitor_merge.md` | 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 화면과 캡처 표시 | 헤드리스 Edge로 윗부분과 일부 구역 캡처 | 통과 (전체 화면, 모바일 폭은 미확인) |
| 개인 PC 경로 없음 | HTML에서 경로 검색 | 통과 |
| 가격·링크의 현재 값 | 외부 사이트 재확인 | 미확인 (원본 조사값 그대로) |

## 남은 일
- 도매 업체에 상세페이지 제작 여부 직접 문의 `[확인 필요]`
- 드랩아트 제작 시간 원문 확인

## 출처
- `docs/research/reference/backup/`의 경쟁사 조사 문서 (`20261210_competitor_detail_page_v1.html`, `..._v1_seongji.md`, `20261210_detail_page_competitors_v1.html`·`v2.html`, `20261210_ai_detail_page_screens_v1.html`, `20261210_detail_page_research_index_v1.html`)
- `docs/research/voc/backup/20261210_wholesale_usage_v1.md`
