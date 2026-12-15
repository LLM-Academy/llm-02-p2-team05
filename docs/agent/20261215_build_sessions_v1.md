# 구현 창 나누기 v1 — 관리자 웹과 기능 완료를 어떤 창에서 어떤 순서로

- 작성: 2026-12-15. 설계는 아래 문서에서 끝났고, 이 문서는 **구현을 여러 창(Claude Code 세션)에 나누는 방법**과 **창마다 붙여 넣을 지시문**입니다.
- 설계 문서 (모두 이 PR로 `dev`에 들어감):

| 문서 | 내용 |
| --- | --- |
| [완료 기준 v3](20261215_done_criteria_v3.md) | 트랙 T1~T10, 파일 나눠 갖기(3-2), UI 평가(4), 작은 결정(9) |
| [완료 기준 v2](20261215_done_criteria_v2.md) | 판정 규칙(2), 표(4), n8n·Claude 검토·보정(6) |
| [기준 목록 원본 `check_items_v1.json`](../../apps/admin/sql/check_items_v1.json) | 기준 50개, 기준마다 시험 이름(`case_names`) |
| [관리자 웹 v2](../plan/20261215_admin_page_needs_v2.md) | 계정·역할·로봇·메뉴·표·API |
| [관리자 웹 화면 구성 v1](../plan/20261215_admin_page_screens_v1.md) | 화면마다 구성 |
| [데이터·기능 확정표 v2](20261215_data_and_features_v2.md) | 전체 DB (2-7 관리자 웹 표) |
| [그룹핑 운영 설계 v1](20261216_shop_grouping_ops_v1.md) | 안경원 그룹 정기 묶기, 새 안경원 더하기, 이전 기록 지키기 (v7 3-3 보충) |
| [테스트할 기능 v1](20261215_test_features_v1.md) | 기준 55개의 확인 내용과 지금 상태 |
| `apps/admin/sql/admin_v2.sql`, `admin_v3.sql` | 팀원 표, 점검·검토 표 |

## 0. 규칙 (모든 창)

- 창 하나 = 브랜치 하나 = PR 하나. 최신 `dev`에서 자기 git worktree를 만들어 일함 (`CLAUDE.md` "저장소 작업").
- **자기 파일만 고침** (아래 표). 남의 파일이 필요하면 고치지 말고 그 창에 부탁하거나 PR 설명에 적음.
- 시험 이름은 `check_items_v1.json`의 `case_names` 그대로 만듦. 바꾸지 않음.
- 지어낸 시험 데이터만 씀. 실제 사용자 글·사진·연락처를 넣지 않음.
- PR 본문 `## 수용 기준 검증`에 자기 트랙 기준 번호와 결과(통과·실패·미구현)를 적음.
- 커밋·푸시는 사용자가 그 창에서 요청할 때.

## 1. 순서 (물결 4번)

```mermaid
flowchart LR
  D[설계 PR 병합<br/>+ admin_v2.sql 적용<br/>+ 첫 관리자] --> W1[창1 관리자 웹]
  D --> W2[창2 시험 공통 틀]
  W2 --> T7 & T9 & T3 & T1 & T2
  W1 --> RV[창 검토 작업]
  T3 --> T5
  T9 --> T6
  T7 --> T8
  T2 --> T4
  T1 & T2 & T3 & T4 & T5 & T6 & T7 & T8 & T9 & RV & W1 --> N8[n8n]
  N8 --> T10[T10 UI 평가 0회] --> R[보정 → 10회 점검 → 사람 확정]
```

| 물결 | 창 (동시에) | 시작 조건 | 끝 |
| --- | --- | --- | --- |
| **0** | 지금 창 (설계) | - | 설계 PR 병합, Supabase에 `admin_v2.sql` + 첫 관리자 (사람) |
| **1** | **창1 관리자 웹**, **창2 시험 공통 틀** | 물결 0 | 창2: 빈 트랙으로 두 웹 E2E·하네스가 돌고 결과 JSON이 정한 모양. 창1: 로그인·팀·점검 표까지 |
| **2** | T7 계정, T9 제품군·이미지, T3 상세페이지, T1 매칭, T2 파일→추천, 검토 작업 | 창2 병합 (검토 작업은 창1의 검토 API 병합 뒤) | 트랙 must 기준이 한 라운드 통과 (미구현 제외) |
| **3** | T5 홍보 메일, T6 두 웹 연결, T8 매장 사진, T4 카탈로그 | T5←T3, T6←T9, T8←T7, T4←T2 병합 | 같음 |
| **4** | n8n, T10 UI 평가 | 물결 3 | 1라운드가 사람 손 없이 돌고 관리자 웹에 점검·검토 기록이 보임 |

- 한 번에 창을 너무 많이 열지 않음: 물결 2는 6개까지, 사람이 PR 리뷰를 따라갈 수 있는 만큼 `[내 결정]`.
- 창1(관리자 웹)은 물결 1~3 내내 한 창이 이어서 함 (A → B → C → D → E). 관리자 앱 파일을 다른 창이 고치지 않게.

## 2. 파일 맡기

| 창 | 맡는 파일 | 건드리지 않음 |
| --- | --- | --- |
| 창1 관리자 웹 | `apps/admin/**` (sql 포함), `apps/admin/README.md` | `.github/workflows/`, 사용자 웹 |
| 창2 시험 공통 틀 | `.github/scripts/e2e_common.py`(새로), `.github/scripts/report_tests.py`, `.github/workflows/e2e.yml`·`e2e_optical.yml`(새로)·`ai-harness.yml`, `apps/web/tests/e2e/run_e2e.py`, `apps/optical/tests/e2e/run_e2e.py`, `apps/server/tests/harness/run_harness.py`, `apps/server/tests/test_harness.py`, `apps/server/tests/fixtures/`(새로), 트랙 시험 파일의 **빈 틀** | `apps/admin/**`, 기능 코드 |
| 트랙 T1~T9 | 자기 시험 파일 `cases/t<n>_*`(두 웹·하네스), [완료 기준 v3](20261215_done_criteria_v3.md) 3-2의 "고칠 수 있는 코드" | 다른 트랙 시험 파일, 공통 틀, `apps/admin/**` |
| 검토 작업 | `.github/workflows/test-review.yml`(새로), 검토 지시문 `.github/review/test_review.md`·`ui_review.md`(새로) `[결정 필요: 위치]` | 나머지 |
| n8n | `n8n/eyeon_check_rounds_v1.json` `[결정 필요: 최상위 폴더는 팀 결정]` | 나머지 |

- 창1과 창2가 만나는 곳은 **결과 JSON 모양** 하나입니다 (3절). 둘 다 이 모양을 따르면 서로 기다리지 않습니다.

## 3. 결과 JSON 모양 (창1·창2 약속)

E2E·하네스가 `report_tests.py`로 관리자 앱 `POST /api/tests/report`에 보내는 몸:

```json
{"run_id": "uuid", "gh_run_id": 123, "commit_sha": "…", "status": "passed|failed|error|running",
 "cases": [{"name": "send_flow", "status": "passed|failed|skipped|error|unimpl", "ms": 812, "message": "",
            "score": null,
            "detail": {"track": "T5", "items": ["T5-01"], "shots": ["send_flow/01_제품_고름.png"],
                       "broken_images": [], "page_errors": [], "output_ref": null}}]}
```

- `unimpl`: 기능이 아직 없어 돌리지 않음 (시험 함수에 `ready=False`). 실패로 세지 않음.
- `shots`: Actions artifact 안의 파일 이름 (그림은 artifact에만). 하네스는 `output_ref`에 `harness-out.json` 안의 키.
- `items`는 `check_items_v1.json`과 같아야 함. 창2가 시험을 만들 때 `case_names`에서 거꾸로 찾아 넣고, 관리자 앱은 `case_names`로 다시 이음 (둘이 다르면 관리자 앱 기준).
- 지금 만들다 멈춘 틀(브랜치 `test/tests-check-frame`, 커밋 전, 작업 폴더 `.claude/worktrees/test-check-frame`)이 이미 이 모양으로 보냅니다. 창2는 여기서 이어감.

## 4. 사람이 먼저 할 일

| 언제 | 할 일 |
| --- | --- |
| 물결 1 전 | 설계 PR 병합. Supabase SQL Editor에서 `admin_v2.sql` 실행, 첫 관리자 계정 만들고 한 줄 넣기 ([관리자 웹 v2](../plan/20261215_admin_page_needs_v2.md) 2-3) |
| 물결 1 중 | Supabase Redirect URLs에 관리자 주소. GitHub Secrets `TEST_SHOP_EMAIL`·`TEST_SHOP_PASSWORD` (안경원 시험 계정) |
| 창1 B 전 | `admin_v3.sql` 실행 |
| 검토 작업 전 | GitHub Secrets `ANTHROPIC_API_KEY`, `REVIEW_BOT_TOKEN`. 관리자 Vercel에 `REVIEW_BOT_TOKEN` |
| n8n 전 | `CHECK_ROBOT_TOKEN` (관리자 Vercel + n8n) |
| dev 배포 주소 | 시험할 주소를 dev 코드가 배포된 주소로 정함 ([완료 기준 v3](20261215_done_criteria_v3.md) 9절) `[확인 필요: Vercel dev 별칭]` |

## 5. 창마다 붙여 넣을 지시문

새 창을 열고 아래 한 덩어리를 그대로 붙여 넣습니다. (공통: "최신 dev에서 자기 worktree, 자기 파일만, 커밋은 내가 요청할 때")

### 창1 — 관리자 웹

```
관리자 웹(apps/admin)을 docs/plan/20261215_admin_page_needs_v2.md 11절 순서 A→B→C→D→E로 만들어 줘.
화면 구성은 docs/plan/20261215_admin_page_screens_v1.md, 표는 apps/admin/sql/admin_v2.sql·admin_v3.sql,
기준 목록은 apps/admin/sql/check_items_v1.json, 결과 JSON 모양은 docs/agent/20261215_build_sessions_v1.md 3절.
apps/admin/** 만 고쳐. 묶음(A, B…)마다 PR 하나. 완료 기준은 AW-01~09(needs_v2 8절)와 AS-01~07(screens_v1 9절).
pytest는 가짜 Supabase·GitHub로. 최신 dev에서 worktree를 만들고, 커밋·PR은 내가 말할 때 해.
```

### 창2 — 시험 공통 틀

```
시험 공통 틀(done_criteria_v3 3-1의 0단계)을 끝내 줘. 브랜치 test/tests-check-frame(작업 폴더 .claude/worktrees/test-check-frame)에
만들다 멈춘 것이 있어: e2e_common.py, 두 웹 E2E 트랙 파일, e2e_optical.yml. 이어서
① 하네스를 트랙별 파일(apps/server/tests/harness/cases/t<n>_*.json)로 나누고 AI 답을 harness-out.json artifact로 남기기, ready:false 건너뛰기
② report_tests.py가 detail·unimpl을 그대로 보내기 ③ 시험 자료 apps/server/tests/fixtures/ (지어낸 것만, done_criteria_v3 7절)
④ 시험 이름·items를 apps/admin/sql/check_items_v1.json에 맞추기. 옛 하네스 이름 5개는 그대로.
결과 JSON 모양은 docs/agent/20261215_build_sessions_v1.md 3절. apps/admin/** 와 기능 코드는 건드리지 마.
끝나는 기준: 빈 트랙으로 두 웹 E2E와 하네스가 돌고 결과 파일이 그 모양. apps/server pytest 통과. 커밋·PR은 내가 말할 때.
```

### 트랙 창 (T1~T9, 번호만 바꿔 씀)

```
트랙 T<n>(<이름>)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T<n>인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T<n> 줄.
① 기준마다 case_names 이름 그대로 시험을 만들고(E2E: apps/web·apps/optical tests/e2e/cases/t<n>_*.py, 하네스: apps/server/tests/harness/cases/t<n>_*.json)
② 1절 "지금 예상"에 적힌 실패를 고치고 ③ 기능이 아직 없는 기준은 ready=False로 둬.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 수용 기준 검증에 기준 번호별 결과를 적어. 최신 dev에서 worktree, 커밋·PR은 내가 말할 때.
```

트랙별 덧붙임:

| 트랙 | 덧붙일 한 줄 |
| --- | --- |
| T1 | 매칭은 브랜드 웹과 안경원 웹이 같은 점수를 쓰게. 하네스 shops 입력 모양을 서버와 맞추기 (`cases_v1.json:20` ↔ `tasks.py:226-227`) **안경원 그룹핑 운영(T1-08~12)은 [그룹핑 운영 설계](20261216_shop_grouping_ops_v1.md)대로. 그룹을 가리키는 기록의 스냅샷 칸을 카탈로그·메일 초안 표를 만드는 PR에 함께 넣을 것 (나중에 넣으면 이미 만든 것의 구성을 알 수 없음). 기능이 생기기 전까지 `ready=False`** |
| T2 | `ai.js`는 이 트랙만 고침. 7개째 파일 조용히 빠짐, 일괄 올리기 4MB 넘는 파일 저장소 건너뜀, 연도 상한 2026 |
| T3 | 직접 올린 사진이 있어도 공유 링크. 저장 위치는 v3 9절 결정. `send_flow.js`는 링크 부분만, T5보다 먼저 병합 |
| T4 | 견본 표지 사진 `crossOrigin`, 웹 카탈로그 링크 사진 |
| T5 | T3 병합 뒤 시작. Gmail 임시보관함은 가짜 처리로 시험, 실제 저장은 수동(T5-06) |
| T6 | T9 병합 뒤 시작. `sendAsk`를 만들면 T6-03을 ready=True로. `MALL_OPEN` 안내 문구 |
| T7 | 탈퇴(두 웹), 안경원 아이디 찾기 안내, 비밀번호 규칙 통일, 안경원 PASSWORD_RECOVERY. 인증번호는 관리자 앱 `/api/tests/otp`가 생기기 전까지 skipped |
| T8 | T7 병합 뒤 시작. 기능(v7 B1 shop_look)부터 만들고 시험 |
| T9 | 분류 값 사전(v3 9절)을 먼저. `products_db.js`는 T6보다 먼저 병합 |

### 검토 작업 창

```
Actions에서 Claude Code가 한 라운드를 사람 검토자처럼 검토하는 작업을 만들어 줘.
docs/agent/20261215_done_criteria_v2.md 6-2(검토 방법), v3 4절(UI 평가 두 입장), 관리자 웹 v2 2-6(review-bot 열쇠),
표는 apps/admin/sql/admin_v3.sql의 test_reviews·review_sheets·ui_reviews.
① .github/workflows/test-review.yml ② 검토 지시문 test_review.md, ui_review.md ③ 결과를 관리자 앱 POST /api/reviews로 보내기.
인용 없는 '예'는 통과가 아님, 보류는 통과가 아님, 심각은 다시 봄. AI 답 원문은 artifact에서만 읽음.
창1의 검토 API가 병합된 뒤 시작. 커밋·PR은 내가 말할 때.
```

### n8n 창 (물결 4)

```
docs/agent/20261215_done_criteria_v2.md 6-1·6-4대로 n8n 워크플로를 만들어 줘: 관리자 앱 점검 만들기 →
라운드마다 브랜드 E2E·안경원 E2E·하네스 실행 → 끝나기 기다림 → 검토 작업 → 다음 라운드, 10번. CHECK_ROBOT_TOKEN만 씀.
1라운드가 사람 손 없이 돌고 관리자 웹 점검 표에 칸이 채워지면 끝.
```

## 6. 확인하지 못한 것

- 시험 공통 틀(`test/tests-check-frame`)의 시험별 `items`가 `check_items_v1.json`과 몇 군데 다름 (예: `optical_items`는 틀에서 T9-03, 목록에서는 `images_optical`이 T9-03). 창2 ④에서 맞춤.
- `admin_v2.sql`, `admin_v3.sql`은 실제 Postgres에서 아직 실행해 보지 않음 (이 PC에 Postgres 없음).
- 검토 지시문·n8n 파일 위치, Vercel dev 배포 주소.
