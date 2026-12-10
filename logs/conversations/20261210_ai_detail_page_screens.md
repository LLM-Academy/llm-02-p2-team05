# AI 상세페이지 서비스 화면 구조 조사

- 날짜: 2026-12-10
- 담당: jjining
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/research-detail-page-tools`

## 요청
- AI로 상세페이지를 만들어 주는 서비스를 찾고, 공통점과 화면 구성을 알려 달라.
- 화면 구조를 캡처해서 md나 html로 정리해 달라.

## 결정
- 캡처를 나란히 보기 쉽도록 HTML 한 장으로 만들었다 (md는 고르지 않음).
- 로그인하지 않고 공개된 공식 사이트·가이드·매뉴얼·블로그만 캡처했다. 드랩아트와 PagePilot의 편집 화면은 `[미확인]`.
- 미리클(미리캔버스)과 캔바는 공식 페이지를 읽지 못해(403) 문서에서 뺐다.
- 저장소가 공개라 다른 회사의 화면 캡처도 공개된다는 점을 알렸고, 사용자가 PR 올리기를 골랐다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/reference/20261210_ai_detail_page_screens_v1.html` | 서비스 5곳의 화면 구조, 비교표, 참고할 점 |
| 추가 | `docs/research/reference/images/` | 캡처 이미지 16개 |
| 수정 | `docs/README.md` | 조사 문서 한 줄 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 이미지 경로 | HTML이 쓰는 16개 경로에 파일이 있는지 스크립트로 확인 | 통과 |
| PC 화면 | 너비 1280px로 열어 캡처를 눈으로 확인 | 통과 |
| 휴대폰 화면 | - | 미확인 |
| GitHub Pages 배포 | - | 미확인 |

## 남은 일
- 제디터 샘플 3개의 후기 수가 모두 1,284개라 AI가 지어낸 것으로 보인다 `[추정]`.
- 드랩아트와 PagePilot의 편집 화면 확인.

## 출처
- 젠시 가이드: https://docs.gency.ai/guide/2/create/ , https://docs.gency.ai/guide/2/editor/
- 제디터: https://aieditor.gabia.com/ , https://manual-geditor.gabia.com/ai/pdp3 , https://manual-geditor.gabia.com/ai/chat , https://manual-geditor.gabia.com/block
- GemPages: https://gempages.net/de/blogs/shopify/ai-product-page-builder
- 드랩아트: https://draph.art/en/overview/detail-page-maker/industry/living-goods
- PagePilot: https://pagepilot.ai/
