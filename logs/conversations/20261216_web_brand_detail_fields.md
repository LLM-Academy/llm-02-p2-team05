# 브랜드 상세 소개 입력·상세페이지·카탈로그·도매몰 동기화, 오류 문구, 관리자 홈

- 날짜: 2026-12-16
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/web-brand-detail-fields` / [PR 번호는 PR 본문 참고]

## 요청
- 안경원 "자료에서 매장 정보 찾기"의 "AI가 지금 답하지 못했습니다"와 관리자 홈 `/api/home` 500을 고친다.
- 현직자 1명 면담(설문)을 바탕으로 상세페이지 지시문을 바꾸고, 도매몰 상세페이지처럼 브랜드 연혁·스토리·공장·품질이 상세페이지와 카탈로그에 들어가게 한다.
- 도매몰까지 동기화하고, 관리자 홈은 읽기에 실패해도 기본 화면이 항상 뜨게 한다.

## 결정
- 입력 칸 5개(연혁, 만드는 생각, 공장, 만드는 순서, 품질)를 브랜드 정보 "더 적기"에 추가. 대표가 적은 글을 그대로 싣고 AI는 바꾸지 않는다.
- 도매몰 동기화는 `publish_product`를 건드리지 않고 새 함수 `save_brand_profile`(본인 브랜드만, 허용 7칸만, null이면 삭제)을 제품 올린 뒤 부른다. 실패해도 제품은 올라간 것으로 본다.
- 관리자 홈은 부분별로 읽고 실패한 부분만 `warnings`에 적는다. 화면도 API가 실패해도 기본 틀을 그린다.
- 오류 문구는 원인(로그인, 크기, 한도, 시간 초과, 연결)별로 나눔. 실제 원인은 운영 로그를 못 봐서 `[확인 필요]`.
- 고르지 않은 것: 디자인 팀·대표 라인업·FAQ(이번 범위 밖), 매칭 화면(별도 PR).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/web/js/brand_profile.js` | 5개 항목 정의와 변환 |
| 수정 | `apps/web/js/` (screens, detail, free, catalog_tpl, inputs, ai, brand_ideas, mall_link) | 입력·상세페이지·카탈로그·도매몰 올리기 |
| 수정 | `apps/web/css/studio.css`, `apps/web/index.html` | 브랜드 이야기 구역 |
| 수정 | `apps/optical/js/shop_ai.js`, `mall.js` | 오류 문구, 공장 소개 한 줄 |
| 수정 | `apps/server/src/agent/` (rules, tasks, prompts 4개) | 새 칸 읽기, 지시문 |
| 추가 | `apps/server/sql/brand_profile_v1.sql` | `save_brand_profile` (Supabase에 적용함) |
| 수정 | `apps/admin/` (checks.py, screens_checks.js, .vercelignore, 테스트) | 홈 부분 읽기, 점검 기준 파일 배포 포함 |
| 추가 | `apps/server/tests/test_brand_profile.py` | 2개 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 테스트 | pytest (.env 없이) | 통과 (500개 + 신규 2개) |
| 관리자 테스트 | pytest | 통과 (95개, 홈 읽기 실패 시험 포함) |
| 입력·상세페이지·카탈로그 화면 | 로컬 브라우저 | 통과 |
| `save_brand_profile` | 롤백 트랜잭션에서 허용 칸·유지·삭제 확인 | 통과 |
| 브랜드 웹 → 도매몰 올리기 실제 로그인 | - | 미확인 |
| 관리자 `/api/home` 500 원인(.vercelignore) | 재배포 필요 | 미확인 `[확인 필요]` |
| AI 오류 원인 | 운영 로그 접근 불가 | 미확인 |
