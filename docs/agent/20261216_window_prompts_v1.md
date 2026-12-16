# 새 창에 붙여 넣을 프롬프트 v1 (관리자 웹 · 시험 틀 · 기능·에이전트 구현 · 트랙 시험 · 검토 · n8n)

- 작성: 2026-12-16. [구현 창 나누기 v1](20261215_build_sessions_v1.md) 5절의 지시문을 **지금 상태에 맞게 다시 쓴 것**입니다. 창마다 코드 블록 하나를 새 창에 그대로 붙여 넣습니다.
- 지금 상태 (2026-12-16):

| 항목 | 상태 |
| --- | --- |
| 설계 PR #307 | dev에 병합됨 |
| 시험 공통 틀 PR #308 (`test/tests-check-frame`) | 열려 있음. 창2는 이것을 이어서 함 |
| Supabase (`4sight`) | `admin_v2.sql`(팀원 표), `admin_v3.sql`(점검·검토 표) **적용 끝**. 다시 실행하지 않음 (같은 파일을 고치면 구현 창이 새 파일로 이어서 적용) |
| 관리자 앱 로그인 | 됨 (`ADMIN_USER_IDS` 사용). 팀원 표를 읽는 코드는 아직 없음 → 창1 A단계 |
| 관리자 앱 AI > 대시보드 | **"불러오는 중..."에서 멈춤.** 원인을 아직 못 찾음 `[확인 필요]` → 창1이 맨 먼저 확인 |
| 아직 사람이 할 일 | GitHub Secrets `TEST_SHOP_EMAIL`·`TEST_SHOP_PASSWORD`(안경원 시험 계정), 검토 작업 전 `ANTHROPIC_API_KEY`·`REVIEW_BOT_TOKEN`, n8n 전 `CHECK_ROBOT_TOKEN`, Supabase Redirect URLs에 관리자 주소 |

## 열 순서

두 갈래가 동시에 갑니다. **기능·에이전트를 만드는 창(F)**과 **시험·점검을 만드는 창(관리자 웹, 시험 틀, 트랙, 검토, n8n)**입니다. 트랙 창은 시험을 만들고 지금 알려진 고장을 고치고, 새 기능과 에이전트는 F 창이 만듭니다.

| 순서 | 창 | 시작 조건 |
| --- | --- | --- |
| 1 | 창1 관리자 웹, 창2 시험 공통 틀, **F0 기반** | 지금. 서로 다른 파일만 고침 |
| 2 | **F1 샘플 문의 보내기**, **F2 브랜드 제작(상세페이지)**, 트랙 T7·T9·T3·T1·T2 | F0 병합 뒤 (F1은 F0, F2는 F0). 트랙은 창2 병합 뒤 |
| 3 | **F3 안경원 입력·추천·문의 초안** | F0, F1 병합 뒤 |
| 3 | **F4 매칭·문의 정리** | F2, F3의 찾는 안경 카드(`shop_wants`) 병합 뒤 |
| 4 | **F5 그룹 묶기·추천 카드**, 검토 작업 | F4 병합 뒤. 검토 작업은 창1의 검토 API 병합 뒤 |
| 5 | **F6 카탈로그·메일**, 트랙 T5·T6·T8·T4 | F5 병합 뒤. T5←T3, T6←T9, T8←T7, T4←T2 |
| 6 | **F7 총괄 기획 AI·정리**, n8n | 위가 다 병합된 뒤 |

공통: 창 하나 = 브랜치 하나 = PR 하나(큰 창은 단계마다 PR). 자기 파일만 고침. 커밋·PR은 그 창에서 내가 말할 때만. 공통 파일(`apps/server/src/agent/tasks.py` 등)은 새 에이전트를 **새 파일로 만들고 등록 한 줄만** 고쳐 충돌을 줄입니다.

## 1. 창1 — 관리자 웹

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
관리자 웹(apps/admin)을 docs/plan/20261215_admin_page_needs_v2.md 11절의 순서 A → B → C → D → E로 만들어 줘.
화면 구성은 docs/plan/20261215_admin_page_screens_v1.md, 표는 apps/admin/sql/admin_v2.sql·admin_v3.sql(Supabase에 이미 적용돼 있음, 칸을 바꾸려면 새 파일 admin_v4.sql로),
기준 목록은 apps/admin/sql/check_items_v1.json, 결과 JSON 모양은 docs/agent/20261215_build_sessions_v1.md 3절.

먼저 할 것 (0단계): 지금 운영 관리자 앱의 AI > 대시보드가 "불러오는 중..."에서 멈춰 있어. 로그인은 되고 (ADMIN_USER_IDS) 
apps/admin/web/admin.js의 SCREENS.dashboard가 /api/live, /api/keys, /api/usage를 부르는데 어디서 멈추는지 
로컬에서(ADMIN_LOGIN=off, 가짜 Supabase 또는 읽기 전용 조회) 재현해 원인을 찾고, 오류가 나면 화면에 이유가 보이게 고쳐 줘.
ai_usage 표가 운영 DB에 있는지 [확인 필요]. 이 수정은 A단계 PR과 따로 작은 PR로.

이어서:
A 계정·팀: auth.py가 팀원 표(admin_members)를 읽어 역할(owner·reviewer·viewer)로 확인, ADMIN_USER_IDS는 팀원 표가 비었을 때만 쓰는 비상 열쇠로. 팀 탭(초대 링크는 화면에 한 번만 보여 줌, 메일은 보내지 않음). 작업 기록에 actor_kind·role.
B 점검 표: check_items_v1.json을 check_items 표에 넣고, 점검 만들기·결과 받기 API(로봇 토큰은 TEST_REPORT_TOKEN, CHECK_ROBOT_TOKEN, REVIEW_BOT_TOKEN 서로 다른 값).
C 홈·점검 화면, D 검토·보정·승인, E AI·데이터 정리.

apps/admin/** 만 고쳐. 묶음(A, B…)마다 PR 하나, 0단계도 PR 하나. 완료 기준은 AW-01~09(needs_v2 8절)와 AS-01~07(screens_v1 9절).
pytest는 가짜 Supabase·GitHub로. 비밀 키는 apps/admin에만 두고 화면·로그에 값을 내보내지 마.
apps/admin/README.md와 루트 README를 바뀐 만큼 고쳐. 최신 dev에서 worktree·브랜치를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 2. 창2 — 시험 공통 틀

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
시험 공통 틀(docs/agent/20261215_done_criteria_v3.md 3-1의 0단계)을 끝내 줘.
브랜치 test/tests-check-frame은 PR #308로 올라가 있어 (병합됐으면 최신 dev에서 시작, 아니면 그 브랜치에서 이어서):
.github/scripts/e2e_common.py, 두 웹 E2E 트랙 파일, e2e_optical.yml이 들어 있어. 이어서
① 하네스를 트랙별 파일(apps/server/tests/harness/cases/t<n>_*.json)로 나누고, AI 답을 harness-out.json artifact로 남기고, ready:false는 건너뛰며 미구현으로 기록
② .github/scripts/report_tests.py가 detail(track, items, shots, broken_images, page_errors, output_ref)과 unimpl을 그대로 관리자 앱에 보내게
③ 시험 자료 apps/server/tests/fixtures/ (지어낸 것만, done_criteria_v3 7절): 안경원 A·B·C와 정답표, 지어낸 사양서·사진 목록
④ 시험 이름·items를 apps/admin/sql/check_items_v1.json에 맞추기 (예: 안경원 images_optical이 T9-03). 옛 시험·하네스 이름 5개는 그대로 둠.
결과 JSON 모양은 docs/agent/20261215_build_sessions_v1.md 3절. apps/admin/** 와 기능 코드는 건드리지 마.
GitHub Actions에서 실제로 한 번 돌려(workflow_dispatch) 결과를 PR에 적어. 안경원 시험 계정 Secret이 없으면 로그인 시험은 skipped가 정상.
끝나는 기준: 빈 트랙으로 두 웹 E2E와 하네스가 돌고 결과 파일이 그 모양. apps/server pytest 통과.
최신 dev에서 worktree·브랜치를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 3. 트랙 창 (시험 만들기 + 알려진 고장 고치기)

- 창2가 병합된 뒤에 엽니다. 새 기능·에이전트는 4절 F 창이 만들고, 이 창은 시험을 만들고 알려진 고장을 고칩니다. 한 창은 트랙 하나만 맡고, 서로 다른 파일을 고칩니다 (파일 나누기는 done_criteria_v3 3-2).
- 물결 2는 최대 5개까지 동시에 엽니다: T7, T9, T3, T1, T2. 물결 3은 괄호의 트랙이 병합된 뒤: T5, T6, T8, T4.

### T7 계정 — 물결 2

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T7(계정)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T7인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T7 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t7_*.py, 하네스: apps/server/tests/harness/cases/t7_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
탈퇴(두 웹), 안경원 아이디 찾기 안내, 비밀번호 규칙 통일, 안경원 PASSWORD_RECOVERY. 인증번호 시험은 관리자 앱 /api/tests/otp가 생기기 전까지 skipped.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t7-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```
### T9 제품군·이미지 — 물결 2

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T9(제품군·이미지)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T9인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T9 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t9_*.py, 하네스: apps/server/tests/harness/cases/t9_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
분류 값 사전(done_criteria_v3 9절)을 먼저 정해 두 웹이 같은 값을 쓰게. products_db.js는 T6보다 먼저 병합. 운영 안경원 웹의 깨진 제품 사진 6장은 dev에 고침이 있는지 먼저 확인.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t9-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```
### T3 상세페이지 — 물결 2

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T3(상세페이지)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T3인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T3 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t3_*.py, 하네스: apps/server/tests/harness/cases/t3_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
직접 올린 사진이 있어도 공유 링크가 비지 않게. 상세페이지 저장 위치는 done_criteria_v3 9절 결정대로. send_flow.js는 링크 부분만 고치고 T5보다 먼저 병합.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t3-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```
### T1 매칭 — 물결 2

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T1(매칭)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T1인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T1 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t1_*.py, 하네스: apps/server/tests/harness/cases/t1_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
매칭은 브랜드 웹과 안경원 웹이 같은 점수를 쓰게. 하네스 shops 입력 모양을 서버와 맞추기(cases_v1.json:20 ↔ tasks.py:226-227). T1-08~12(안경원 그룹핑 운영)는 docs/agent/20261216_shop_grouping_ops_v1.md대로 만들되 기능이 생기기 전까지 ready=False. 그룹을 가리키는 카탈로그·메일 초안 표를 만들 때는 스냅샷 칸(group_set_id, group_key, group_snapshot, group_change, resolution)을 처음부터 함께 넣을 것(나중에 넣으면 이미 만든 것의 구성을 알 수 없음).
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t1-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```
### T2 파일 → 글 뽑기 → 추천 — 물결 2

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T2(파일 → 글 뽑기 → 추천)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T2인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T2 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t2_*.py, 하네스: apps/server/tests/harness/cases/t2_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
ai.js는 이 트랙만 고침. 7개째 파일이 조용히 빠짐, 일괄 올리기에서 4MB 넘는 파일의 저장소 저장을 건너뜀, 연도 상한 2026을 고침.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t2-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```
### T5 홍보 메일 — 물결 3 (T3 병합 뒤)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T5(홍보 메일)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T5인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T5 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t5_*.py, 하네스: apps/server/tests/harness/cases/t5_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
T3 병합 뒤 시작. Gmail 임시보관함은 가짜 처리로 시험하고, 실제 저장(T5-06)은 수동 한 번. Google 클라이언트 id가 비어 단추가 꺼진 것(auth_config.js:12)은 설정 문제이니 코드는 고치지 말고 PR 설명에 적어.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t5-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```
### T6 두 웹 연결 — 물결 3 (T9 병합 뒤)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T6(두 웹 연결)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T6인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T6 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t6_*.py, 하네스: apps/server/tests/harness/cases/t6_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
T9 병합 뒤 시작. 견본 사진(sample:s2)이 도매몰에서 깨지는 것, MALL_OPEN=false 안내 문구를 고쳐. sendAsk 구현은 F1 창이 하니, F1이 병합되면 T6-03을 ready=True로 올려.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t6-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```
### T8 매장 사진 → 매장 정보 — 물결 3 (T7 병합 뒤)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T8(매장 사진 → 매장 정보)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T8인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T8 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t8_*.py, 하네스: apps/server/tests/harness/cases/t8_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
T7 병합 뒤 시작. 매장 사진 읽기 기능(B1 shop_look)은 F3 창이 만들어. 이 트랙은 시험만 만들고, F3가 병합되기 전까지 ready=False로 두었다가 병합되면 True로 올려.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t8-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```
### T4 카탈로그 — 물결 3 (T2 병합 뒤)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T4(카탈로그)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T4인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T4 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t4_*.py, 하네스: apps/server/tests/harness/cases/t4_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
T2 병합 뒤 시작. 견본 표지 사진 crossOrigin, 웹 카탈로그 링크에 실제 사진이 들어가게.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t4-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```
## 4. 기능·에이전트 구현 창 (F0~F7)

- 설계는 [에이전트 설계 v7](20261215_agent_master_v7.md) (에이전트 21개, 흐름 4개, 만드는 순서 10절)과 [데이터·기능 확정표 v2](20261215_data_and_features_v2.md)입니다. 아래 창은 v7의 만드는 순서 0~13단계를 일이 겹치지 않게 묶은 것입니다.
- 모든 사실은 `dev` 기준입니다. 다른 브랜치에 있는 구현은 근거로 쓰지 않습니다 (v7 요청 기록).
- **SQL은 파일만 씁니다** (`apps/server/sql/`, 이름은 `<주제>_v1.sql`). 운영 Supabase에 적용하는 것은 내가 하니, 적용이 필요한 시점에 PR 설명 맨 위에 적어 줘.
- AI 키는 서버 환경 변수에만. 프롬프트는 `apps/server/src/agent/prompts/` 한 곳. 프롬프트를 바꾸면 PR에 바뀌기 전후 응답 예시를 붙임. AI에 넘기는 글에서 이메일·전화번호는 가림(X3 `rules.mask`). 사용자의 실제 글·대화는 기록(`agent_steps`)에 원문으로 저장하지 않음.
- 에이전트마다 `check_items_v1.json`의 기준(시험 이름)과 이어집니다. 기능이 켜지면 해당 트랙의 `ready`를 올릴 수 있게 PR 설명에 "켜지는 기준 번호"를 적어 줘.

### F0 — 기반 (v7 10절 0단계)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
에이전트 기능을 올릴 기반을 만들어 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 6절(공통 규칙)·8-1(한도 ai_limits)·9절(DB)·10절 0단계,
docs/agent/20261215_data_and_features_v2.md 0절(조사로 알게 된 것)·2-5·2-6.
만들 것(각각 따로 커밋, 한 PR):
① 안경원 회원 확인: members 역할을 확인하고, shops를 안경원 회원만 읽게 (연락처·소개글·요구 글이 로그인한 누구에게나 읽히는 문제, 데이터 확정표 0절 6번). SQL은 apps/server/sql/shops_guard_v1.sql.
② agent_steps·agent_runs 기록 틀(원문 없이 요약만)과 prompt_versions, ai_limits(test·live 모드, 숫자는 시작값). apps/server/sql/agent_base_v1.sql.
③ 서버 쪽: 에이전트를 새 파일로 등록하는 틀(이름, 입력 모양 검사, 도구 호출 한도, 실패하면 규칙으로 대신하기), X3 rules.mask(이메일·전화 가림), X1 check_rules의 뼈대.
④ 기존 /ai/* 응답과 이름은 바꾸지 마. 기존 apps/server pytest가 그대로 통과해야 해.
테스트(pytest)는 가짜 LLM·가짜 Supabase로. SQL은 파일만 쓰고 운영 DB에 적용하지 마(적용할 순서를 PR 설명 맨 위에 적기).
apps/admin, apps/web, apps/optical은 건드리지 마. 최신 dev에서 worktree·브랜치(feat/서버-agent-base)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

### F1 — 샘플 문의 보내기 `sendAsk` (v7 1단계, AI 없음)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
도매몰(apps/optical)의 샘플 문의 보내기 sendAsk(form)를 만들어 줘. 지금은 mall.js의 폼 제출이 sendAsk를 부르는데 정의가 없어 문의가 안 가.
설계는 docs/agent/20261215_data_and_features_v2.md 6-5-1 (경우 3가지, 공통 처리, 오류 메시지, 중복 23505, 표 없음 PGRST205·42P01, 연락처 비면 막기).
inquiries 표 규칙은 apps/server/sql의 proposals_v1.sql 등 기존 SQL을 먼저 읽고, 칸이 부족하면 새 SQL 파일로 (적용은 내가 함).
카탈로그 문의는 받고 싶은 샘플(제품·색)을 문의 글에 자동으로 적어 줘(300자), items jsonb는 2차.
브랜드 웹의 받은 문의 화면(apps/web)에서 그 문의가 보이는지도 확인해 (브랜드 화면 고치는 건 이 PR에서 최소만).
시험: 안경원 E2E에 이 흐름을 더하되 T6-03(ready=True로 올림)은 T6 창과 겹치지 않게 PR 설명에 적기만 해. 실제 사용자 연락처 대신 지어낸 값만 써.
이 창의 끝나는 기준: 안경원이 샘플 문의를 보내면 브랜드 웹에서 문의가 보임(지어낸 계정 둘로 확인).
최신 dev에서 worktree·브랜치(feat/안경원-send-ask)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

### F2 — 브랜드 상세페이지 제작 (v7 2~4단계: A3~A8)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
브랜드 웹의 상세페이지 제작 에이전트를 v7대로 만들어 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1절 표의 A3~A8, 3-1·3-2(흐름),
5절 지시문 전문, docs/agent/20261211_page_make_v1.md(지금 상세페이지를 만드는 구조), docs/agent/20261215_data_and_features_v2.md 6-3(직접 편집기와 AI 제작 HTML).
단계마다 PR 하나씩: ① A3 사진 분석 확장, A4 요약·공통 틀 ② A5 홍보 기획, A6 카피, A7 디자인 HTML (data-block 구역 표시, 편집기가 구역 단위로 다룸) ③ A8 이미지와 자산 이력, X2 image_check.
지금 dev에 있는 /ai/look, /ai/copy, /ai/design 응답은 바꾸지 말고 새 길로 만들어 이어붙여. 기능이 안정되면 옛 길을 지우는 건 F7에서.
상세페이지 저장 위치는 docs/agent/20261215_done_criteria_v3.md 9절 결정(T3 창과 같은 결정)을 따라. T3 창이 send_flow.js 링크 부분을 고치니 그 파일은 건드리지 마.
시스템 프롬프트는 apps/server/src/agent/prompts/에만, 바꾸기 전후 응답 예시를 PR에. 이미지는 지어낸 안경 사진으로만 확인.
켜지는 기준: T3-01~T3-05, T9 일부. 끝나는 기준은 PR마다 지어낸 브랜드 하나로 A3→A7이 이어져 상세페이지 한 장이 나오는 것.
apps/admin·apps/optical은 건드리지 마. F0 병합 뒤 최신 dev에서 worktree·브랜치(feat/서버-page-agents)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

### F3 — 안경원 입력·AI 맞춤 추천·문의 초안 (v7 5, 5b, 6단계: B1~B7)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
도매몰(apps/optical)의 안경원 쪽 에이전트를 v7대로 만들어 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1-0절(찾는 안경 여러 개), 1절 표의 B1~B7,
3-2(안경원 입력 흐름)·3-5·7절(화면 ↔ 에이전트)·9절(shop_wants·shop_want_talks·shop_picks 표)·10절 5·5b·6단계.
단계마다 PR 하나씩: ① shop_wants(전체 1장 + 세부 카드 최대 6장)와 지금 shops.want 옮기기, 직접 고르기 화면 ② B4 이야기로 찾는 안경(최대 2번 되물음), B7 사진으로 찾는 안경,
   B1 매장 사진 읽기, B2 자료·폼 읽기, B3 소개글 초안 (AI 초안은 안경원이 [맞아요]를 눌러야 적용) ③ B6 AI 맞춤 추천: 지금 /ai/brands(apps/server tasks.py)를 shop_picks로 키우고, 입력이 바뀔 때·[다시 추천]일 때만 AI를 부르고 그 사이엔 저장본, 실패하면 규칙 추천
   ④ B5 문의 초안(F1의 sendAsk가 병합된 뒤): 초안만 만들고 안경원이 고쳐 보냄, X1이 제품·색이 실제 목록에 있는지 검사.
음성 입력은 만들지 않음. 참고 사진 공개는 기본 끔(카드마다 켜면 브랜드에게 보임). 안경원이 쓴 글은 AI에 넘기기 전에 X3로 이메일·전화를 가려.
SQL은 apps/server/sql/shop_wants_v1.sql 등 새 파일로 (적용은 내가 함). 시스템 프롬프트는 prompts/에만, 바꾸기 전후 응답 예시를 PR에.
T7 창이 로그인·탈퇴·비밀번호를, T9 창이 분류 값 사전을 고치니 그 파일은 건드리지 마.
켜지는 기준: T8-01·02(B1), T1·T2 일부, T6-03(F1과 함께). 끝나는 기준은 단계마다 지어낸 안경원으로 확인.
apps/admin·apps/web은 건드리지 마. F0·F1 병합 뒤 최신 dev에서 worktree·브랜치(feat/안경원-shop-agents)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

### F4 — 매칭과 문의 정리 (v7 7~8단계: C1, D1)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
브랜드 웹의 매칭(C1)과 받은 문의 정리(D1)를 만들어 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1절 C1·D1, 3-3·3-4·3-5(찾는 안경 카드별 매칭), 5-4(문의 의도가 매칭 interest로),
9절(match_results, inquiry_notes), 10절 7·8단계. 이미 있는 브라우저 PageRank 매칭과 /ai/shops는 지우지 말고 새 길로 이어붙여.
① C1: 제품 1개 × 안경원 10곳을 한 호출로, 카드별 fit_by_want와 가장 맞는 카드(best_want)로 match_results 저장. 코드가 카드 priority 가중치(1:1.0, 2:0.85, 3:0.7)와 전체의 avoid 조건을 적용. 입력이 같으면 input_hash로 저장본 재사용.
   브랜드 웹과 안경원 웹이 같은 점수를 쓰게 (T1 창이 시험을 만드니 시험은 건드리지 말고, 켜지는 기준 번호를 PR에 적기).
② D1: 받은 문의 ≤20건을 요약·의도(want_id 포함)·우선순위로 inquiry_notes에 저장, 브랜드만 읽음, 문의 원문은 다시 저장하지 않음, 열 때만 돎. 의도는 브랜드 쪽 요청에서만 읽어 안경원이 꾸며 낼 수 없게.
D2 답장 초안은 2차라 만들지 마. SQL은 apps/server/sql/match_notes_v1.sql 새 파일(적용은 내가 함).
F2(제품·승인 제품 읽기)와 F3(shop_wants)이 병합된 뒤 시작. 켜지는 기준: T1-01~07.
apps/admin·apps/optical은 건드리지 마. 최신 dev에서 worktree·브랜치(feat/서버-match-digest)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

### F5 — 안경원 그룹 묶기와 추천 카드 (v7 9단계: C2 + 운영 설계)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
브랜드 웹의 안경원 그룹 묶기(C2)와 추천 카드를 만들어 줘. 읽을 것: docs/agent/20261216_shop_grouping_ops_v1.md 전체(운영 설계, 이 문서가 v7 3-3의 "바뀌면 다시 묶기 추천"을 대체함),
docs/agent/20261215_agent_master_v7.md 1절 C2, 3-3, 3-5, 9절(suggestion_cards).
꼭 지킬 것: 기본은 월 1회 묶기 + 주 1회 점검(코드만, AI 없음), 새 안경원은 승인 없이 지금 그룹에 더함(매칭만),
다시 묶기는 제안 → 변경 비교 화면 → 사람이 [적용]해야 바뀜(버리면 아무것도 안 바뀜), 지금 그룹을 C2 입력에 넣고 코드가 이어 붙임(50% 겹침, 15점 문턱, 30% 큰 변화 표시),
그룹을 가리키는 기록은 스냅샷(group_set_id, group_key, group_snapshot, group_change, resolution)을 가져 이전 기록이 어긋나지 않게, 적용 뒤 "정리할 것" 목록(4-3).
SQL은 apps/server/sql/shop_groups_v1.sql (shop_group_sets, shop_groups, shop_group_members, brand_settings, suggestion_cards 포함, 적용은 내가 함).
카탈로그·메일 초안 표(F6)보다 **먼저** 이 스냅샷 칸이 있어야 해 (그래서 F6보다 앞).
시험은 T1 창이 만드니 건드리지 말고, 켜지는 기준 T1-08~12를 PR에 적어. 단계마다 PR: ① 표·새 안경원 더하기 ② 다시 묶기·비교·적용 ③ 정리할 것·점검 카드·주기 설정.
F4 병합 뒤 최신 dev에서 worktree·브랜치(feat/서버-shop-groups)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

### F6 — 카탈로그와 홍보 메일 (v7 10~11단계: A5~A8 카탈로그, C3)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
그룹 단위 카탈로그와 홍보 메일을 만들어 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1절 A5~A8·C3, 3-3·3-5(카드마다 한 구역), 10절 10·11단계,
docs/agent/20261215_data_and_features_v2.md 3-1(브랜드 웹 화면)·4(두 곳을 잇는 흐름)·6-1(저장 위치), docs/agent/20261216_shop_grouping_ops_v1.md 4절(그룹 바뀔 때 기록).
① 카탈로그: 상세페이지와 같은 파이프라인으로 그룹의 주 카드가 메시지가 되게, PDF. 견본 표지 사진 crossOrigin·웹 카탈로그 링크 사진은 T4 창이 고치니 겹치지 않게 PR에 적기.
② 메일(C3): 안경원마다 병렬로, 카드마다 한 구역("찾으시는 ○○에는 A, B"), 맞는 제품이 없는 카드는 뺌, 그룹 한 번에 승인 → 보내기, 초안은 proposal_drafts.
   proposal_drafts와 카탈로그 표에는 F5의 스냅샷 칸을 넣고, 도매몰 받은 제안 HTML은 "카탈로그 한 권 + 맞춤 메일 + PDF 링크"로.
   Gmail 임시보관함 저장은 T5 창이 시험하니, 그 코드의 모양은 바꾸지 마.
SQL은 apps/server/sql/promo_v1.sql 새 파일(적용은 내가 함). 시스템 프롬프트 변경 전후 응답 예시를 PR에. 지어낸 데이터만.
켜지는 기준: T4-01~04, T5-01~06. F5 병합 뒤 최신 dev에서 worktree·브랜치(feat/웹-catalog-mail)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

### F7 — 총괄 기획 AI와 정리 (v7 12~13단계: A1)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
총괄 기획 AI(A1)와 정리를 해 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1절 A1, 3절(그래프 4개), 10절 12·13단계, 8절(한도).
① 총괄이 에이전트를 부르는 루프(도구 호출 한도, 사람 확인 지점에서 멈춤)와 관리자 앱에서 실행 기록(agent_runs, agent_steps)을 보는 화면에 필요한 읽기 API는 apps/admin 창1이 하니, 이 창은 서버 쪽 기록만 맞춰.
② 정리: kind 칸, 옛 /ai/shops, 틀 선택 코드를 지우되 지우기 전에 지울 목록을 보여 줘서 내가 확인한 뒤에 지워. 코드는 archive로 옮기지 않고 지움.
③ 한도 ai_limits의 test·live 모드가 모든 에이전트에 적용되는지 확인.
위 모든 F 창이 병합된 뒤 시작. 최신 dev에서 worktree·브랜치(refactor/서버-agent-cleanup)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 5. 검토 작업 창 (창1의 검토 API 병합 뒤)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
GitHub Actions에서 Claude Code가 한 라운드를 사람 검토자처럼 빡세게 검토하는 작업을 만들어 줘.
읽을 것: docs/agent/20261215_done_criteria_v2.md 6-2(검토 방법), v3 4절(UI 평가 두 입장), docs/plan/20261215_admin_page_needs_v2.md 2-6(review-bot 열쇠),
표는 apps/admin/sql/admin_v3.sql의 test_reviews·review_sheets·ui_reviews.
만들 것: ① .github/workflows/test-review.yml ② 검토 지시문 test_review.md, ui_review.md (위치는 .github/review/ 아래 새로, README에 적기)
③ 결과를 관리자 앱 POST /api/reviews로 보내기 (REVIEW_BOT_TOKEN만 씀).
규칙: 시험마다 검토표(review_sheets)를 쓰고 인용이 없는 '예'는 통과가 아님, 보류는 통과가 아님, 심각 지적은 다시 한 번 봄.
AI 답 원문은 Actions artifact(harness-out.json)에서만 읽고 DB에 넣지 않음. 지어낸 시험 데이터만 인용(200자까지).
첫 라운드에서는 사람 검토 20개와 맞춰 보는 보정을 위해 Claude 판정을 숨겨 둔 채 저장 (관리자 웹 보정 화면과 맞춤).
GitHub Secrets ANTHROPIC_API_KEY, REVIEW_BOT_TOKEN은 사람이 넣음: 없으면 어디에 넣어야 하는지 PR 설명에 적기.
창1·창2·트랙 파일은 건드리지 마. 최신 dev에서 worktree·브랜치를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 6. n8n 창 (맨 마지막)

```
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
docs/agent/20261215_done_criteria_v2.md 6-1·6-4대로 n8n 워크플로를 만들어 줘.
순서: 관리자 앱에 점검 만들기(POST) → 라운드마다 브랜치 E2E·안경원 E2E·하네스를 GitHub Actions로 실행 → 끝나기를 기다림(관리자 앱에서 상태 확인) →
검토 작업(test-review) 실행 → 다음 라운드. 10번. 중간에 실패하면 그 라운드를 실패로 기록하고 멈추지 말고 다음으로(단, 같은 곳에서 3번 연속 막히면 멈춤).
쓰는 열쇠는 CHECK_ROBOT_TOKEN 하나뿐 (관리자 앱 API만 부름). 워크플로 JSON은 .github/n8n/ 아래 새로 두고, 열쇠 값은 파일에 넣지 말고 n8n Credential 이름만 적어.
n8n 설치·실행 방법과 사람이 할 일을 .github/n8n/README.md에 적어.
끝나는 기준: 1라운드가 사람 손 없이 돌고 관리자 웹 점검 표의 칸이 채워지며 검토 기록이 보임.
n8n 작업은 apps/admin을 고치지 않음 (필요한 API가 없으면 창1에 부탁하는 글을 PR 설명에 적기). 커밋·PR은 내가 말할 때만 해.
```

## 7. 확인하지 못한 것

- AI > 대시보드 멈춤 원인은 아직 모름. 코드를 읽어 본 범위에서 DB의 `ai_runs`·`ai_calls` 표와 행은 있고(2026-12-16 Supabase에서 확인), 운영 주소의 `/api/live` 등은 로그인 없이 부르면 0.3초 안에 401이 돌아옴(함수는 살아 있음). `ai_usage` 표 확인은 못 했음.
- 시험 틀 PR #308의 GitHub Actions 실행은 아직 안 해 봄.
- `.github/review/`, `.github/n8n/` 위치는 내가 정한 것 `[내 결정]`. 팀이 다른 곳을 원하면 해당 창 지시문에서 바꿈.
- F 창 8개의 읽을 문서·단계는 v7 만드는 순서(10절)를 묶은 것이고, 지금 dev 코드와 맞는지는 각 창이 처음에 읽어 확인합니다. 파일 위치(`apps/server/sql/*_v1.sql` 이름 등)는 내가 정한 것 `[내 결정]`.
- F 창끼리 같은 파일(`tasks.py`, `apps/optical` 화면 파일)을 고칠 수 있어, 위 열 순서대로 병합하고 새 에이전트는 새 파일로 만드는 규칙으로 충돌을 줄임. 실제로 충돌이 나는지는 미확인.
- n8n을 어디서 실행할지(로컬, 클라우드)는 `[결정 필요]`.
