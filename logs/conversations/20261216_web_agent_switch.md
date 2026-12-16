# 브랜드 웹을 새 에이전트 길로 옮기기

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `refactor/웹-agent-switch` / [PR 번호는 PR 설명 참고]

## 요청
- 브랜드 웹(apps/web)이 옛 `/ai/shops`, `/ai/kind`, 틀 선택(`/ai/design`의 옛 틀)을 부르지 않고 새 에이전트 길(`/ai/match`, A5 기획안 + A7 구역 디자인)로 이어지게 한다. 서버는 건드리지 않는다. 파일·함수 삭제는 하지 않고 "이제 안 부르는 코드" 목록만 남긴다.

## 결정
- 매칭: `match.js`의 `/ai/shops` 호출을 걷어내고 서버 `/ai/match` 점수(`match_results.final`, 안경원 웹과 같은 값)만 쓴다. PageRank 순위는 그대로 둔다(글로 적은 `said`는 비어 있음).
- 유형: 선택 화면과 `/ai/kind`를 없애고 상세페이지는 제품마다 안경 전문(`ONLY_KIND = "optician"`) 한 장. `p.kind`·`p.vers` 저장 모양은 남겨 옛 데이터와 호환한다. 옛 저장 데이터의 다른 유형은 불러올 때 안경 전문으로 옮긴다(안경 전문 장이 따로 있으면 그것을 보는 장으로, 나머지는 `vers`에 보관).
- 고르지 않은 대안: `S.kind` 필드 자체를 없애는 것(18개 파일, 저장 모양, 도매몰·보내기가 `optician`을 전제 → 위험이 커서 보류).
- 틀 선택: 서버 `/ai/design`은 바꾸지 않는다. 웹은 늘 기획안(A5)을 먼저 받아 `brief`와 함께 부르고(구역 표기가 붙은 HTML을 받음), 구역이 없으면 안내 글을 남긴다.
- 보내기 판매처 목록은 안경원 매칭 결과만 쓴다. 안경원 웹에 등록된 곳이 없을 때의 예시 판매처(R2·R4·E1)만 메일 직접 보내기 시험에 쓴다.

## 바뀐 파일
- `apps/web/js/match.js`, `ai.js`, `kinds.js`, `screens.js`, `studio.js`, `page_list.js`, `send_flow.js`, `README.md`
- 시험: `apps/web/tests/e2e/cases/t3_agent_path.py`(새), `t3_page.py`, `t5_mail.py`

## 검증
- 로컬 `python apps/web/tests/e2e/run_e2e.py --target http://localhost:<포트>` 전체 통과(skipped·unimpl 제외). 새 시험은 가짜 AI 서버로 매칭 → 상세페이지 → 카탈로그가 `/ai/kind`·`/ai/shops` 없이 이어지는지 확인.
- 실제 AI 호출·Supabase는 쓰지 않음(미확인).

## 남은 일
- F7 창이 서버의 `/ai/shops`·`/ai/kind`·옛 틀 코드를 지움(웹은 이제 부르지 않음).
- 웹의 안 쓰는 코드(PR 설명 목록)는 확인 뒤 정리.
