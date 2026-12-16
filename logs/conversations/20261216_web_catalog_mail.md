# 그룹 단위 카탈로그와 맞춤 메일 (A5~A8, C3)

- 날짜: 2026-12-16
- 담당: 총괄 창이 연 자식 창 (그룹 카탈로그·메일)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/웹-catalog-mail` / PR 번호는 열린 뒤 PR 본문에 있음

## 요청
- 그룹 단위 카탈로그(상세페이지와 같은 파이프라인, 그룹의 주 카드가 메시지, PDF)와 홍보 메일(C3: 안경원마다 병렬, 카드마다 한 구역, 맞는 제품 없는 카드는 뺌, 그룹 한 번에 승인 → 보내기, 초안은 `proposal_drafts`)을 만든다.
- `promo_docs`·`proposal_drafts`에 F5 스냅샷 다섯 칸을 넣고, 도매몰 받은 제안 HTML은 "카탈로그 한 권 + 맞춤 메일 + PDF 링크"로 한다.
- SQL은 `apps/server/sql/promo_v1.sql` 새 파일 (적용은 총괄 창). 켜지는 기준: T4-01~04, T5-01~06. 프롬프트 변경 전후 예시는 PR에.

## 결정
- **그룹 카탈로그는 서버에서 만든다**: 기존 `promo_plan`(A5)에 `kind=catalog`와 `group` 입력을 더해 같은 길을 쓰고, 디자인·글은 기존 `tasks.catalog`에 기획안(`brief`)만 더해 따르게 했다. 새 에이전트를 따로 만들지 않았다.
- **주 카드**는 코드가 정한다: 앞세우는 제품에서 구성원이 "가장 맞는 카드"로 가장 많이 꼽은 카드 이름(같은 이름은 합쳐 셈) → 없으면 우선순위 1 카드 이름 → 없으면 그룹 이름. AI가 정하지 않는다 (지어낼 수 없게).
- 카탈로그 메시지에 주 카드 이름이 없으면 검사(`lead_missing`)가 걸려 한 번 다시 돌고, 그래도 없으면 규칙 문장 "○○를 찾는 매장에"로 대신한다.
- **메일의 구역·제품 고르기는 코드**(`plan_sections`): 카드마다 맞음 60점 이상 제품 최대 2개, 이미 보낸 제품 제외, 없는 카드는 구역을 안 만듦, 아무 구역도 없으면 그 안경원은 초안을 안 만듦. AI는 제목·인사·구역별 이유·맺음만 쓴다 (고르는 일과 쓰는 일을 나눔).
- 안경원별 병렬은 스레드 풀(6개)로, AI 입력과 응답에는 안경원 이름·번호를 넣지 않는다. 이름은 웹이 시장 목록에서 붙인다.
- **PDF**는 서버가 만들지 않고 웹 카탈로그 링크 화면의 "PDF로 저장·인쇄"를 PDF 링크로 쓴다. 고르지 않은 대안: 서버에서 헤드리스 브라우저로 PDF 만들기(서버리스에 브라우저가 없어 무거움), 브라우저에서 PDF를 만들어 저장소에 올리기(저장소·권한 설계가 더 필요, 후속).
- 도매몰 받은 제안 HTML은 `proposals`에 `mail_html`·`catalog_link`·`pdf_link` 칸을 더하고, 안경원 웹은 sandbox iframe(스크립트·이동 막음)과 https 링크만 보인다. 칸이 아직 없는 DB에서도 받은 제안이 그대로 열리게 별도 읽기로 했다.
- Gmail 임시보관함 저장은 T5 창의 코드(`send_flow.js`·`gmail`)를 건드리지 않았다. 이 PR의 보내기는 도매몰 안경원(`proposals`)만이고, 메일로 직접 보내는 판매처는 기존 보내기 화면을 쓴다.
- T4 창(#356)이 고친 견본 표지 crossOrigin·웹 카탈로그 링크 사진은 겹치지 않게 손대지 않았다.
- 시험 이름은 `check_items_v1.json`의 `case_names` 그대로 두고 새 시험 이름을 만들지 않았다 (새 시험은 `apps/server/tests/test_promo.py`의 pytest).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/agent/promo_plan.py`, `prompts/promo_plan.md` | 카탈로그 기획(주 카드가 메시지) |
| 수정 | `apps/server/src/agent/tasks.py`, `prompts/catalog.md` | 디자인·글이 기획안을 따름 |
| 추가 | `apps/server/src/agent/mail_plan.py`, `prompts/mail_plan.md` | C3 맞춤 메일 |
| 추가 | `apps/server/src/agent/promo.py` | 그룹 카탈로그·메일 만들기·승인·보냄 표시 |
| 수정 | `apps/server/src/api/brand_group.py` | `/ai/group/{list,catalog,mail,promo/*}` |
| 추가 | `apps/server/sql/promo_v1.sql`, `ai_calls_v13.sql` | 표·함수·기록 허용 목록 |
| 추가 | `apps/server/tests/test_promo.py` | 가짜 AI·DB 시험 31개 |
| 추가·수정 | `apps/web/js/promo_group.js`, `catalog.js`, `index.html` | 그룹으로 보내기 칸 |
| 수정 | `apps/optical/js/mall.js`, `css/mall.css` | 받은 제안의 맞춤 메일 보기 |
| 수정 | `README.md`, `apps/server/README.md` | 현재 상태, 주소 표 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 전체 pytest | `python -m pytest` (apps/server) | 통과 481개 |
| 웹 E2E 전체 (T4-01~04, T5-01~03 포함) | 로컬 정적 서버로 `run_e2e.py` | 통과, 건너뜀은 로그인·공개 주소·서버 필요한 것 |
| T5-04 메일 이미지 공개 주소 | 로컬 주소는 시험이 스스로 건너뜀 | **미통과(로컬에서 못 돌림)**: 배포 미리보기에서 확인 필요 |
| T5-05 메일 글 채점 | 기존 하네스 pytest(`test_t5_mail.py`) | 통과 (실제 AI 하네스는 CI) |
| T5-06 실제 Gmail 저장 | 수동 | 미확인 (사람이 한 번) |
| 안경원 웹 E2E (T6) | 로컬 정적 서버 | 통과 |
| 그룹으로 보내기 화면 | 가짜 서버 응답으로 브라우저 스크립트 | 승인·보내기까지 오류 없이 동작 |
| `promo_v1.sql` | pglast로 문법만 | 문법 통과, 실제 DB 적용·권한은 `[미확인]` |

## 남은 일
- 운영 DB에 `promo_v1.sql` → `ai_calls_v13.sql` 적용 (총괄 창). 적용 전에는 새 화면이 서버 오류 문구만 보임.
- 실제 AI·DB·Gmail로 처음부터 끝까지 한 번 (T5-06 수동 포함).
- 그룹 화면(F5)이 웹에 아직 없어, 지금은 카탈로그 화면 아래 칸에서 그룹을 고름. 정리할 것(`group_change`) 화면 연결은 후속.
- 카탈로그 PDF를 서버에 저장해 메일에 첨부하는 일은 하지 않음.
