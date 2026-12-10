# 판매업체 후보 검증 1단계 결과와 매칭 기준 정리 (v8)

- 날짜: 2026-12-10
- 담당: 작업자 (Claude Code 로컬)
- 도구: Claude Code (로컬), 브라우저 패널로 사이트 직접 열람
- 브랜치 / PR: `docs/research-daegu-matching-candidates` / (PR 생성 후 기입)

## 요청
- 대구 안경 브랜드에 맞는 대형 위탁 판매업체 후보를 모으고, 매칭 기준 문서를 만든다.
- 파일을 고칠 때 새 내용이 추가된 경우에만 버전을 올린다. 순서 변경이나 삭제는 같은 버전에서 고친다.
- 후보 검증은 4단계(접속과 안경 취급 → 입점·위탁 조건 → 가격대와 고객층 → 상품 속성 필터)로 나누고, 단계별 상황을 보고한다.
- 추측으로 적은 문장과 유형 표시는 지운다. 확인이 필요한 문장은 따로 알려준다.
- 이번 PR에는 1단계 결과와 2단계 일부만 담는다. 나머지는 내일 이어서 한다.

## 결정
- 후보 유형은 이미지 표의 7개 유형을 기준으로 쓰되, 이미지에 없던 판매처는 유형을 "미정"으로 둔다. 근거 없는 유형 분류는 적지 않는다.
- 와디즈 스토어는 기존 7개 유형에 맞지 않아 새 유형 ⚫ "펀딩 연계 메이커 스토어"로 표시했다. 대형 위탁 판매업체인지는 아직 정하지 않았다 (`[결정 필요]`).
- 세컨아이즈는 선글라스·안경 카테고리와 브랜드 목록, 오프라인 매장을 확인했다. 유형은 미정으로 둔다.
- 블로그 요약이나 검색 요약에만 있던 수수료·심사 기간 같은 내용은 지웠다. 직접 연 페이지에서 확인한 내용만 남겼다.
- 이 PR에는 2단계 일부(입점 안내 페이지 열람)까지만 담았다. 3단계와 4단계는 시작하지 않았다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/matching/20261210_daegu_matching_criteria_v8.md` | 매칭 기준 표, 판매업체 후보 1단계 결과, 2단계 일부, 확인할 것 |
| 추가 | `logs/conversations/20261210_daegu_candidate_verify.md` | 이번 대화 요약 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 원문 인용 줄이 원본과 같은지 | 인용 블록마다 `git show origin/dev:<경로>`의 해당 줄과 비교 (12개 블록, 28줄) | 통과 (불일치 0). 이동된 파일 경로(`reference/backup/`)로 고침 |
| 1단계: 사이트 접속과 안경 취급 | 브라우저 패널에서 메인 또는 검색 결과를 열고 안경·선글라스 문구와 표시 가격을 셈 | 통과 19곳, 미확인 3곳 (지그재그, 롯데온, 도매꾹), 접근 불가 3곳 (G마켓, 네이버쇼핑, 탑글라스) |
| 2단계: 입점·위탁 조건 | 입점 안내 페이지 열람 (무신사, 29CM, W컨셉, 쿠팡, 11번가, 와디즈 도움말) | 일부 확인. 수수료와 위탁 조건은 아직 확인하지 못함 |
| 3단계, 4단계 | 시작하지 않음 | 미확인 |

## 남은 일
- 2단계: 나머지 판매처의 입점·위탁 조건 (수수료, 정산 주기, 위탁 계약 여부). 내일 이어서 한다.
- 3단계: 가격대와 고객층. SSENSE의 달러 가격을 어떤 환율로 볼지 정해야 한다.
- 4단계: 상품 속성 필터.
- `[결정 필요]` 와디즈 스토어를 대형 위탁 판매업체 후보에 넣을지.
- `[결정 필요]` 매칭 기준의 "위탁"이 판매 위탁인지 생산 위탁인지 (기존 `docs/research/matching/20261210_partner_matching_criteria_v1.md`의 정의와 충돌).
- `[확인 필요]` 이미지의 "스타일온"과 검색된 "스타일텐", 원본의 "스타일호른"이 같은 곳인지.
- `[확인 필요]` 와디즈 자격 조건이 모두 충족해야 하는지, 하나만 충족해도 되는지.
- `[확인 필요]` 세컨아이즈의 "HOUSE" 표기 의미.
- 내일 검증 결과를 보고한 뒤 매칭 조건(2절)을 수정한다.

## 출처
- 직접 연 페이지: https://www.ssense.com/ko-kr/men/sale, https://partner.musinsa.com/entry/apply, https://www.29cm.co.kr/customer/contact-us, https://wconceptpartner.co.kr/brand-apply, https://wing.coupang.com/tenants/vendor-signup/signup, https://soffice.11st.co.kr/view/intro, https://helpcenter.wadiz.io/hc/ko/articles/25514312023321-%EC%8A%A4%ED%86%A0%EC%96%B4-%EC%9E%85%EC%A0%90-%EC%8B%A0%EC%B2%AD%EC%9D%80-%EC%96%B4%EB%96%BB%EA%B2%8C-%ED%95%98%EB%82%98%EC%9A%94 (2026-12-10 확인)
- 1단계에서 연 사이트 목록은 PR 본문과 `docs/research/matching/20261210_daegu_matching_criteria_v8.md` 3-3 ~ 3-5절에 있습니다.
- 원문 인용: `docs/research/category/20261210_eyewear_category_v1.md`, `docs/research/reference/backup/20261210_mall_category_filter_v1.md`, `docs/research/matching/20261210_partner_matching_criteria_v1.md` (origin/dev 기준)
