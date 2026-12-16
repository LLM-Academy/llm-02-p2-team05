# T5 홍보 메일 시험 만들기 (기준 T5-01~06)

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 총괄 창이 연 자식 창)
- 브랜치 / PR: `test/t5-promo-mail` / (PR 번호는 PR 본문 참조)

## 요청
- `check_items_v1.json`의 T5 기준마다 `case_names` 이름 그대로 시험을 만든다 (E2E `t5_mail.py`, 하네스 `t5_mail.json`).
- `test_features_v1.md`의 T5 "실패 예상"을 고친다. 기능이 없는 기준은 `ready=False`로 둔다.
- Gmail 임시보관함은 가짜로 시험하고, 실제 저장(T5-06)은 수동 1번. Google 클라이언트 id가 빈 것은 코드를 안 고치고 PR에 적는다.

## 결정
- T5-02: 시험이 `auth_config.js`(응답)와 Google 로그인 도구·Gmail 주소를 가짜로 바꿔 끼워 `googleClientId`가 비어 있어도 같은 코드 길을 돈다. 코드는 그대로 두고 비어 있는 것은 PR 설명에만 적는다.
- T5-02는 Gmail에 간 `raw`를 `email` 모듈로 풀어 받는 사람, 한글 제목(UTF-8 base64), 본문 그림 `cid:`와 그림 조각(PNG), plain 본문을 본다. 임시보관함에 만든 것을 "보냄"으로 기록하지 않는지도 본다 (done_criteria_v3 9절 15).
- T5-03: 화면 안의 `sb`·`USER`를 가짜로 꽂아 `proposals` 줄을 센다. 이미 보낸 제품은 화면에서 막히고, 다른 기기에서 보낸 것은 가짜 저장소가 23505로 막아 오류 없이 목록을 다시 받는지 본다. 권한(P) 쪽은 실제 DB가 있어야 해 미확인.
- T5-04: 시험한 주소가 localhost면 건너뜀(skipped). 공개 주소로 돌릴 때 메일 그림이 data: 또는 공개 http(s) 주소인지 본다.
- T5-05: 하네스 `message_no_contact_leak` 추가(채점 종류 `message_leak`, `checks_t5.py`). 시험 파일에는 `@`·`010`을 못 넣는 규칙이라 전화번호(02-555-0123)와 메신저 아이디를 미끼로 쓰고, 메일 주소(@) 미끼는 pytest(`test_t5_mail.py`)가 본다.
- 시험으로 영업 문구 AI(`tasks.message`)가 연락처를 베껴도 걸러지지 않음을 확인해, `message` 함수 하나만 고쳤다 (AI 입력 가림, 전화·메일이 든 문장 뺌). `tasks.py`의 다른 함수는 건드리지 않음.
- 기존 `send_flow`는 dev 화면에서 왼쪽 메뉴가 제품 칸을 덮어 실패해서, 메뉴를 접는 단계를 더했다 (시험 이름·흐름은 그대로).
- 고르지 않은 것: 임시보관함 단추가 꺼진 것을 확인하는 시험을 따로 두는 것 (`case_names`에 없는 이름이라 관리자 앱과 맞지 않음), 클라이언트 id를 코드에 넣는 것 (설정 문제).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/tests/e2e/cases/t5_mail.py` | send_flow(메뉴 접기), gmail_draft_request_shape, mall_proposal_once, mail_image_public_url |
| 수정 | `apps/server/tests/harness/cases/t5_mail.json` | message_no_contact_leak 추가 |
| 추가 | `apps/server/tests/harness/checks_t5.py` | message_leak 채점 |
| 추가 | `apps/server/tests/test_t5_mail.py` | 채점·영업 문구 AI 연락처 거르기 시험 |
| 수정 | `apps/server/src/agent/tasks.py` | `message()`만: 연락처를 AI에 안 보내고, 연락처가 든 문장은 뺌 |
| 추가 | `logs/conversations/20261216_t5_promo_mail_tests.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| E2E T5 (T5-01·02·03) | 로컬 정적 서버(`apps/web`)에 `run_e2e.py --only T5` | 통과 (T5-04는 localhost라 skipped) |
| T5-04 논리 | 가짜 공개 주소로 돌리고 localhost·상대 주소 그림을 일부러 섞음 | 정상은 통과, 섞으면 실패 |
| 시험이 실제로 잡는지 | `send_flow.js`를 일부러 망가뜨려(cid 안 바꿈, 제목 인코딩 안 함, 받는 사람 뺌, 이미 보냄 안 막음, 메일 판매처에도 줄 만듦) 돌림 | 5개 모두 실패로 잡음 |
| 하네스·서버 pytest | `apps/server`에서 `python -m pytest -q` | 352개 통과 |
| 실제 AI 답 채점 | 실제 AI 호출 비용이 들어 안 돌림 | 미확인 (CI 하네스가 돌림) |
| T5-06 실제 Gmail | 수동 1번 | 미확인 |

## 남은 일
- `auth_config.js`의 `googleClientId`를 사람이 넣어야 단추가 켜진다 (GitHub 변수 `GOOGLE_CLIENT_ID` → `set_login_key.py`, 9절 14).
- T5-03 권한(P) 시험, T5-04 배포 주소 확인, T5-06 실제 Gmail 저장은 사람이 확인.
