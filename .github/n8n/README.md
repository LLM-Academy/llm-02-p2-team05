# n8n: 10라운드 점검 워크플로

n8n이 관리자 앱 API만 불러서 **점검 만들기 → 라운드마다 (브랜치 E2E · 안경원 E2E · 하네스) 실행 → 끝날 때까지 기다림 → 검토 작업(`test-review.yml`) 실행 → 다음 라운드**를 10번 돕니다. 설계: [docs/agent/20261215_done_criteria_v2.md](../../docs/agent/20261215_done_criteria_v2.md) 6-1·6-4.

- 쓰는 열쇠는 **`CHECK_ROBOT_TOKEN` 하나**뿐입니다. n8n 안의 Credential(이름 `CHECK_ROBOT_TOKEN`)에만 두고, 이 폴더의 파일에는 값이 없습니다. GitHub·Supabase·Anthropic 열쇠는 n8n에 두지 않습니다 (관리자 앱과 GitHub Secret이 가짐).
- 이 워크플로가 **지금 어디서도 실제로 돈 적은 없습니다** `[미검증]`. 진짜 n8n·관리자 앱 배포 주소·토큰이 사람 손에 달려 있어서, 아래 "시험한 것"처럼 가짜 관리자 API로만 확인했습니다.

| 파일 | 내용 |
| --- | --- |
| `eyeon_check_rounds_v1.json` | 워크플로 (n8n에서 Import from File) |
| `fake_admin_api.py` | 가짜 관리자 API (지어낸 데이터, 시험용) |
| `simulate_workflow.mjs` | 워크플로 JSON을 n8n 없이 흉내 내서 돌리는 도구 (Node) |
| `test_workflow_sim.py` | 위 둘로 10라운드·막힘 처리를 확인하는 pytest |

## 워크플로가 하는 일

| 순서 | 노드 | 부르는 API (모두 `X-Robot-Token`) |
| --- | --- | --- |
| 1 | 수동 시작 / 웹훅 시작 → `설정` → `설정 확인` | 없음. 주소 자리표시자가 남았으면 여기서 멈춤 |
| 2 | `점검 만들기` | `POST /api/checks` (이름, 세 주소, 라운드 수, 커밋) |
| 3 | `라운드 반복` (1..N) | - |
| 4 | `점검 상태 읽기` | `GET /api/checks/{id}`. 관리자 웹에서 [중지]했으면(`stopped`) 여기서 끝 |
| 5 | `라운드 실행` | `POST /api/checks/{id}/round` (`round_no`). 관리자 앱이 `e2e`·`e2e_optical`·`harness`를 한꺼번에 요청 |
| 6 | `1분 기다림` → `라운드 묶음 읽기` → `끝났나` | `GET /api/checks/{id}/round/{n}`. 세 실행이 `passed·failed·error`가 되면 다음으로, **25분**(`run_wait_min`)이 넘으면 기다리다 말고 다음으로 |
| 7 | `검토 요청` → 기다림 → `검토 실행 읽기` | `POST /api/tests/run` (`kind=review`, `review_of`=그 라운드 e2e 실행, `campaign_id`, `round_no`), `GET /api/tests/runs/{id}`. **60분**(`review_wait_min`)까지 기다림 |
| 8 | `라운드 결과` | 라운드를 한 줄로 기록(통과·시험 실패·막힘). **3번 연속 막히면** `POST /api/checks/{id}/stop` 후 멈춤 |
| 9 | (10라운드 뒤) `점검 끝내기` → `요약` | `POST /api/checks/{id}/finish`. 완료 판정·사람 확정은 관리자 앱·관리자 웹에서 |

- 실행이 끝나면 Actions가 결과를 관리자 앱에 보내고(`/api/tests/report`), 관리자 앱이 점검 표 칸을 채웁니다 (n8n이 하는 일 아님). 검토 기록은 검토 작업이 `POST /api/reviews`로 직접 등록합니다.
- "막힘" = 그 라운드를 시작하지 못함, 시간 초과로 기다리다 말았음, 세 실행이 모두 `error`, 검토 요청 실패. 시험이 **실패**한 것은 막힘이 아니라 정상 기록입니다 (멈추지 않음).
- 한 단계가 실패해도(HTTP 오류) 그 라운드를 막힘으로 적고 다음 라운드로 갑니다.
- 부르지 않는 것: `/api/data/*`, `/api/team`, `/api/reviews`(등록은 검토 작업), `/api/tests/otp`. (n8n 로봇은 서버에서도 막혀 있음)

## 설치·실행 (사람이 할 일)

n8n을 어디에 둘지는 `[결정 필요]`입니다 (done_criteria_v2 8절). 아래는 내 컴퓨터에서 먼저 돌려 보는 방법입니다.

1. **n8n 실행**: Docker가 있으면 `docker run -it --rm -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n`, 없으면 `npx n8n` (Node 20~24 권장 `[확인 필요: 공식 지원 범위]`). 이 작업에서 npm으로 설치해 본 n8n 2.50.12는 **Node 26에서 DB(sqlite3)가 열리지 않아** 실행하지 못했습니다. http://localhost:5678 에서 계정을 만듭니다. 팀원 PC가 꺼지면 점검이 멈추니, 10라운드를 돌릴 때는 켜 둡니다.
2. **Credential 만들기**: Credentials → Create → *Header Auth*. 이름 `CHECK_ROBOT_TOKEN`, Name `X-Robot-Token`, Value = 관리자 앱 Vercel 프로젝트의 환경 변수 `CHECK_ROBOT_TOKEN` 값 (아직 없으면 새로 정해 관리자 앱에 먼저 넣고 재배포. `REVIEW_BOT_TOKEN`·`TEST_REPORT_TOKEN`과 다른 값).
3. **워크플로 가져오기**: Workflows → Import from File → `eyeon_check_rounds_v1.json`. 열었을 때 `점검 만들기`·`점검 상태 읽기` 등 HTTP 노드마다 Credential이 비어 있으면 위 `CHECK_ROBOT_TOKEN`을 고릅니다 (HTTP 노드 8개).
4. **`설정` 노드의 주소 바꾸기**: `ADMIN_APP_URL`(관리자 앱), `WEB_APP_URL`(브랜드 웹 브랜치 배포 주소), `OPTICAL_APP_URL`(안경원 웹), `AI_SERVER_URL`(AI 서버)을 실제 `https://…vercel.app` 주소로. 시험할 주소는 관리자 앱 `E2E_HOSTS`에 맞아야 합니다 (아니면 400). 자리표시자가 남아 있으면 `설정 확인`에서 멈춥니다.
5. **웹훅(선택)**: `웹훅 시작` 노드의 path `eyeon-check-start-CHANGE_ME`를 **추측할 수 없는 값으로 바꾸고** 워크플로를 Active로. 이 웹훅은 열쇠 검사가 없어(열쇠를 하나로 제한하려고) path가 사실상 비밀입니다. 그래서 본문으로 받는 값은 `name`(80자), `commit_sha`(16진수만), `rounds`(1~10)뿐이고, **열쇠가 가는 주소(`admin_url`)와 시험 주소는 `설정` 노드에 고정된 값만 씁니다** (본문으로 바꾸게 하면 누구든 열쇠를 자기 서버로 보낼 수 있음). 기다리는 시간(25분·60분)도 고정입니다. 더 막으려면 웹훅에 Header Auth를 붙이거나(Credential 하나 더 필요) 웹훅을 쓰지 않고 `수동 시작`만 씁니다.
6. **GitHub 쪽 준비 확인** (n8n이 아니라 관리자 앱·저장소 일): 관리자 앱의 `GITHUB_TOKEN`(워크플로 dispatch), 저장소 Secret `ADMIN_URL`·`TEST_REPORT_TOKEN`·`REVIEW_BOT_TOKEN`·`ANTHROPIC_API_KEY` ([.github/workflows/test-review.yml](../workflows/test-review.yml) 머리말). Supabase에 `admin_v2.sql`·`admin_v3.sql` 적용.
7. **한 번 돌려 보기**: 처음에는 `설정`의 `rounds`를 1로 두고 Execute workflow. 관리자 웹 점검 표에 1라운드 칸이 채워지고 검토 탭에 검토 기록이 보이는지 확인한 뒤 10으로.
8. **AI 한도**: 하네스 10라운드는 AI 호출이 많아 하루 한도에 막힐 수 있습니다 (done_criteria_v2 6-1). 막히면 `rounds`를 5로 나눠 이틀에 돌립니다 `[결정 필요]`.

## 시험한 것 (이 PR에서)

내 컴퓨터, 2026-12-16, 지어낸 가짜 관리자 API:

```powershell
python -m pytest .github/n8n -q          # 5개 통과: 구조·열쇠 값 없음, 웹훅 본문으로 주소를 못 바꿈, 10라운드, 2번 막힘은 계속, 3번 연속 막힘은 중지
```

- 시뮬레이터가 n8n의 식(`{{ }}`, `$('노드').last()`)·IF·반복·정적 데이터를 **흉내** 낸 것이라, 진짜 n8n에서 Import해 돌아가는지는 `[미검증]`입니다. 특히 확인할 곳: Wait 노드 1분 대기, IF·Set 노드 버전(2.2·3.4), `$getWorkflowStaticData`가 실행 중 유지되는지.
- 가짜 API로 직접 돌려 보려면: `python .github/n8n/fake_admin_api.py 18765`, 다른 창에서 `USE_WEBHOOK=1 node .github/n8n/simulate_workflow.mjs .github/n8n/eyeon_check_rounds_v1.json --default=admin_url=http://127.0.0.1:18765 --default=web=https://w.vercel.app --default=optical=https://o.vercel.app --default=ai=https://a.vercel.app`.

## 설계 문서와 다른 점, 관리자 앱(창1)에 부탁할 것

설계 6-1은 `POST /api/tests/run`을 세 번 부르는 것으로 썼지만, 만들어진 관리자 앱에는 한 번에 세 실행을 요청하는 `POST /api/checks/{id}/round`가 있어 그것을 씁니다. Slack 알림은 쓰지 않습니다 (열쇠를 `CHECK_ROBOT_TOKEN` 하나로 제한). 라운드 한 줄 요약은 n8n 실행 결과 마지막 노드(`요약`)에 남습니다.

`apps/admin`은 고치지 않았습니다. 아래는 PR 설명에도 적어 창1에 부탁합니다.

1. **검토 실행의 상태가 갱신되지 않습니다.** `test-review.yml`은 `test_runs`의 검토 줄을 `/api/tests/report`로 보고하지 않아 줄이 `queued`로 남습니다. 그래서 n8n은 검토가 끝났는지 알 수 없어 `review_wait_min`(60분)을 다 기다린 뒤 넘어갑니다. 부탁: 검토 작업이 끝날 때 그 줄을 `passed`/`failed`/`error`로 바꿔 주세요 (또는 n8n이 `GET /api/reviews?campaign=`을 읽게 허용).
2. **종합 검토(10라운드 뒤)**: `POST /api/tests/run`에 `scope=final`을 넘길 입력이 없어 n8n이 종합 검토를 요청하지 못합니다. 부탁: `Run`에 `scope`를 받아 워크플로 `scope` 입력으로 넘겨 주세요. (넘겨 주면 워크플로 `점검 끝내기` 뒤에 노드 하나만 더하면 됩니다.)
3. 25분을 넘긴 실행을 `error`로 표시하는 API가 없어, 시간 초과된 실행은 `queued`/`running`으로 남고 n8n은 라운드 줄에 "시간 초과"만 적습니다.
