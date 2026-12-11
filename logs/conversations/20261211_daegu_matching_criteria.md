# 대구 안경 브랜드 ↔ 대형 위탁 판매업체 매칭 기준 정리

- 날짜: 2026-12-11
- 담당: 팀 5조 (작업자 정보는 PR 작성자 기준)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/research-daegu-matching-criteria` / [PR 번호는 열린 뒤 기록]

## 요청
- 대구 안경 브랜드(개인·소규모)에 맞는 대형 위탁 판매업체 후보를 찾고, 매칭 기준 문서를 정리한다.
- 판매처 유형을 홈페이지에서 확인한 내용을 근거로 다시 분류한다. 추측으로 적지 않는다. 한 판매처가 여러 유형에 걸치면 해당하는 유형을 모두 표시한다.
- 매칭 흐름을 2절 매칭 기준 표 순서와 맞춘다.
- 파일 이름을 오늘 날짜 v1로 저장하고 커밋·PR까지 한다.

## 결정
- 파일: `docs/research/matching/20261211_daegu_matching_criteria_v1.md`. 작업 중 버전 파일(v14)을 저장소 파일로 옮김.
- 유형 분류: 한 판매처에 여러 기호를 표시함. 근거는 홈페이지 문구와 메뉴 (표의 "근거" 열).
- H행(입점 조건 공개 여부)과 1·2번 탈락 / 3~6번 가점 순서는 삭제함. 둘 다 사용자 요청 없이 임의로 넣은 내용이었음. 탈락·가점 방식은 문서에 넣지 않음.
- 매칭 흐름: 2절 표의 행 순서(A-1·A-2, I, B·C, D, E, F, G)대로 다시 적음.
- 쿠팡: 2026-12-11 접속 시 HTTP 403. 2026-12-10에 확인한 판매자 가입 화면을 근거로 🟣 유지.
- G마켓(봇 확인 화면 403), 네이버쇼핑(브라우저 안전 설정으로 열리지 않음): 보류.
- 피콜로안경원, 보쿠다, 탑글라스(안경도매몰), 도매꾹: 홈페이지에서 브랜드 구성을 확인하지 못해 `[확인 필요]`로 둠.
- 가격대 구간: 나중에 결정 (사용자 확정).
- 수수료·위탁 조건: 추후 결정 (사용자 확정, 문서 판단 기준에서 제외).
- 다비치 입점 문의(davichmarket.com 입점 문의 화면): 이 작업에 포함하지 않음. 문의 양식은 제출하지 않음.
- 고려했지만 고르지 않은 것: 와디즈 조건부 후보 유지 여부 — 사용자 결정 대기 (문서 `[결정 필요]`).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/matching/20261211_daegu_matching_criteria_v1.md` | 대구 매칭 기준 v1 (흐름, 기준 표, 원문 근거, 판매처 후보, 결정 필요, 원문 정리본) |
| 추가 | `logs/conversations/20261211_daegu_matching_criteria.md` | 이번 대화 요약 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 원문 인용 일치 | v14 작성 때 `origin/dev` 원문과 대조 (26 블록, 0건 불일치). 이번 수정은 인용 블록을 건드리지 않음 | 이전 확인 통과, 이번 재실행은 미확인 |
| 개인정보 패턴 검색 | 이메일, 사용자 이름, 로컬 PC 경로, 전화번호 형식 검색 | 통과 (검출 0건) |
| 판매처 홈페이지 근거 | 2026-12-11 브라우저에서 각 홈페이지 본문 키워드 확인 (입점, 파트너, 하우스 브랜드, 수제, 도매, B2B, 매장 찾기 등) | 대부분 확인. 접근 불가 2곳(G마켓, 네이버쇼핑), 쿠팡은 2026-12-10 근거 |
| 커밋·PR 규칙 | `docs/git-convention.md`, `.claude/skills/git-task-commit/SKILL.md`, PR 템플릿 대조 | 확인 |

## 남은 일
- `[결정 필요]` 제품 용도(시력교정·선글라스·기능성·스포츠) 값 확정: 판매처별 근거 부족.
- `[결정 필요]` 가격대 구간 (나중에 결정).
- `[결정 필요]` 와디즈 조건부 후보 유지 여부 (입점 기준은 2024-09-10 공지로 확인함).
- `[확인 필요]` 피콜로안경원, 보쿠다, 탑글라스, 도매꾹의 브랜드 구성.
- `[미확인]` 쿠팡 가격 재측정 (접근 403).
- 이번 라운드 인용 재검증 (`origin/dev` 대조).

## 출처
- 홈페이지 확인 (2026-12-11, 브라우저 본문 키워드 확인): https://www.musinsa.com/ , https://www.29cm.co.kr/ , https://display.wconcept.co.kr/ , https://www.11st.co.kr/ , https://www.ssg.com/ , https://www.lotteon.com/ , https://www.ssense.com/ko-kr/men/sale , https://zigzag.kr/ , https://davichmarket.com/ , https://rounz.com/home.php , https://lookoptical.kr/ , https://stylehorn.co.kr/ , https://styleten.co.kr/ , https://lenomall.com/ , http://www.piccolo.kr/ , https://top50glasses.com/glasses , https://vokuda.co.kr/ , https://opticalomarket.com/ , https://www.domeggook.com/main/ , https://www.ssfshop.com/ , http://domeintroduce.kr/page/
- 와디즈 메이커센터 공지 (입점 기준, 2024-09-10): https://www.wadiz.io/web/maker/makercenter/board/basic/1206
- 저장소 문서: `docs/research/matching/20261210_partner_matching_criteria_v1.md`, `docs/research/category/20261210_eyewear_category_v1.md`
