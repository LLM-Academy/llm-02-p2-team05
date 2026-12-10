# 상세페이지 만드는 곳 경쟁사 조사 (레퍼런스 2번)

- 날짜: 2026-12-10
- 담당: 한성지
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `docs/research-competitor-detail-v2` / PR 번호는 PR 본문 참고 (대상 `dev`)

## 요청
- 4일차 레퍼런스 조사 2번: 상세페이지를 만드는 곳 (① 안경 도매 업체, ② AI 상세페이지 제작 사이트)을 md로 정리.
- 확인 안 된 항목을 따로 정리하고 다시 조사.
- 1-2(확인 안 된 항목)는 md에서 빼고 따로 보고. 2-0 요금 비교는 보기 쉽게 표로.
- 사용자가 준 상세페이지 구성안을 레퍼런스에 추가.

## 결정
- 안경 도매 업체 상세페이지 대행은 확인하지 못함. 안경 명시 대행 기록은 아이엔샵(2006년 기사) 한 곳.
- 아이엔샵 현재 운영 여부는 확인하지 못함. md 근거는 2006년 기사뿐이라 "미확인"이 아니라 "운영 여부 확인 필요"로 표기 (3곳: 0절 요약, 판정, U7). 처음 적은 "현재 운영 표시 확인(2026-12 입점 신청 표기)"은 md 근거와 맞지 않아 취소.
- 젠시·드랩아트 요금은 처음 잘못된 주소(gency.ai 루트, drapart.ai)를 읽어 "확인 안 됨"으로 적었음. 사용자가 준 주소(gency.ai/ko/pricing, draph.art/ko/pricing)와 캡처로 정정.
- 1-2 확인 안 된 항목과 재시도 결과는 md에서 뺌 (사용자 요청).
- 2-0 요금 비교는 3열 표로 줄이고, 대상·요금 단위·출처는 표 아래 목록.
- HTML 대신 md로 작성 (사용자 요청).
- 고르지 않은 것: HTML 버전. 캡처 이미지는 `images/`에 두고 md에서 참조.
- 발견: dev에 같은 날 팀원이 올린 `20261210_detail_page_competitors_v1.html`, `_v2.html`, `20261210_detail_page_research_index_v1.html`이 있어 주제가 겹침. 이 브랜치의 md는 그 자료와 중복. README는 dev 쪽 행을 그대로 둠.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/reference/20261210_competitor_detail_page_v1_seongji.md` | 경쟁사 조사 md (1-1 도매몰 4곳, 1-2 대행 후보, 2 AI 제작 사이트, 3 확인 안 된 항목, 4 구성안) |
| 추가 | `docs/research/reference/images/tools_gency_pricing.webp` | 젠시 요금 화면 (사용자 캡처) |
| 추가 | `docs/research/reference/images/tools_draph_pricing.png` | 드랩아트 요금 화면 (사용자 캡처) |
| 추가 | `logs/conversations/20261210_competitor_detail.md` | 이 기록 |
| 수정 | `docs/research/reference/20261210_competitor_detail_page_v1_seongji.md` | 아이엔샵 운영 여부 표기 3곳 `[미확인]` → 확인 필요 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 아이엔샵 표기 변경 3곳 | 커밋 diff로 변경 줄 확인 | 통과 |
| 이미지 경로 | md의 `images/` 참조 존재 확인 | 통과 |
| 표 칸 내용 보존 | 변환 전후 표 칸 텍스트 대조 | 통과 (누락 0) |
| 요금 원문 | 공식 페이지 (제디터, GemPages, PagePilot, 젠시) 원문 확인, 드랩아트는 사용자 캡처 | 통과 (드랩아트 월간 가격 미확인) |
| 팀원 자료와 중복 | dev의 같은 날 파일 목록 확인 | 중복 있음 |

## 남은 일
- 이 md를 팀원의 `20261210_detail_page_competitors_v2.html`과 합칠지, 이 md를 빼고 팀원 자료를 쓸지 결정.
- 3절의 확인 안 된 항목 목록이 1-2와 같은 U1~U8을 포함. 함께 뺄지 결정.
- 드랩아트 월간 가격, GemPages AI 한도, PagePilot 연간 가격 확인.

## 출처
- 제디터 요금 https://aieditor.gabia.com/price
- GemPages 요금 https://gempages.net/pricing
- PagePilot 요금 https://pagepilot.ai/pricing
- 젠시 요금 https://gency.ai/ko/pricing (원문 확인)
- 드랩아트 요금 https://draph.art/ko/pricing (사용자 캡처)
