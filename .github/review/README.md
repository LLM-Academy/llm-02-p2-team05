# .github/review/ — Claude Code 검토 작업

GitHub Actions에서 Claude Code가 한 라운드를 **사람 검토자처럼** 검토하고, 결과를 관리자 앱에 등록합니다.
설계: [완료 기준 v2 6-2](../../docs/agent/20261215_done_criteria_v2.md), UI 평가 [v3 4절](../../docs/agent/20261215_done_criteria_v3.md), 열쇠 [관리자 웹 v2 2-6](../../docs/plan/20261215_admin_page_needs_v2.md).

## 넣는 것 / 넣지 않는 것

- 넣는 것: 검토 지시문(`*.md`), 검토 작업의 파이썬(`review_bot.py`)과 그 시험(`test_review_bot.py`).
- 넣지 않는 것: 검토 결과, AI 답 원문, 키·토큰. (결과는 관리자 앱 DB, 원문은 Actions artifact에만)

| 파일 | 역할 |
| --- | --- |
| [test_review.md](test_review.md) | AI 답 검토 지시문: 첫 규칙, 줄 단위 대조, 인용 규칙, 심각/주의/참고, 출력 JSON |
| [ui_review.md](ui_review.md) | UI 평가 지시문: 사용자 입장(과업), 디자이너 입장(9항목 1~5점) |
| [review_bot.py](review_bot.py) | `prepare`(자료 만들기) → `review`(claude -p로 검토, 규칙을 코드로 다시 확인) → `post`(관리자 앱에 등록) |
| [test_review_bot.py](test_review_bot.py) | 가짜 관리자 앱·가짜 Claude로 하는 시험. `python -m pytest .github/review -q` |
| `../workflows/test-review.yml` | 위 셋을 이어 붙인 워크플로 (`workflow_dispatch`) |

파일 이름은 소문자·`_`만 씁니다. 지시문 파일 이름(`test_review.md`, `ui_review.md`)은 워크플로와 [done criteria](../../docs/agent/20261215_done_criteria_v2.md)가 부르므로 바꾸지 않습니다.

## 흐름

```mermaid
flowchart LR
  A[관리자 앱 또는 n8n<br/>POST /api/tests/run kind=review] --> W[test-review.yml]
  W --> P[prepare: GET 라운드 묶음<br/>세 실행의 artifact 내려받기]
  P --> R[review: claude -p<br/>Read·Grep·Glob만]
  R --> C[규칙을 코드로 다시 확인<br/>인용·보류·심각 재검토]
  C --> O[post: POST /api/reviews<br/>REVIEW_BOT_TOKEN만]
```

- 입력: 관리자 앱이 넘기는 `run_id`(이 검토 실행)에서 점검·라운드를 찾습니다. 직접 실행하면 `campaign_id`·`round_no`를 적습니다.
- `scope`: `round`(라운드 검토, 기본) / `final`(10라운드 뒤 종합) / `ui`(UI 평가 0·5·10회).
- 관리자 앱이 읽게 열어 둔 것만 씁니다: `GET /api/tests/runs/{id}`, `GET /api/checks/{id}`, `GET /api/checks/{id}/round/{n}`, `POST /api/reviews`, `POST /api/ui-reviews`. 점검 만들기·데이터 정리는 이 열쇠로 못 합니다.

## 지키는 규칙 (모델이 아니라 코드가 확인함, `test_review_bot.py`에 시험)

| 규칙 | 어떻게 |
| --- | --- |
| 시험마다 검토표 | R 기준이 있는 시험은 (시험, R 기준)마다, 없으면 첫 기준으로 한 줄. 모델이 빠뜨린 줄은 `hold` |
| 인용 없는 '예'는 통과가 아님 | `yes`인데 인용이 없거나, 인용이 입력·답 원문(`request.json`·`response.json`)에 없으면 `hold`로 바꿈. 인용은 200자까지 |
| 보류는 통과가 아님 | 관리자 앱이 `hold`를 통과로 세지 않음. 모델 출력을 못 읽어도(두 번 시도) 전부 `hold` |
| 심각은 한 번 더 | 처음 판단(이유·인용)을 빼고 새로 검토. 두 번 다 심각이면 확정(`recheck=true` 줄, scope `recheck` 검토), 갈리면 `hold`로 사람에게 |
| 줄 단위 대조 | 답의 숫자 중 입력에 없는 것을 코드가 먼저 뽑아 `case.json`의 `number_check`로 줌. 코드 채점이 놓친 문제는 `gap` 지적 |
| 지난 라운드와 비교 | 지난 라운드 하네스 artifact가 있으면 `prev_response.json`으로 줌 (흔들림) |
| AI 답 원문은 DB에 안 넣음 | 원문은 artifact(`harness-out.json`)에서만 읽고, 등록하는 것은 인용(≤200자)·판정·한 줄 이유뿐 |
| 읽기만, 비밀 값 보호 | 저장소 `contents: read`(`persist-credentials: false`), claude 도구는 `Read,Grep,Glob`이고 세 도구 모두 `/proc`·`.git`·키 파일 폴더를 거부. API 키는 환경 변수가 아니라 0600 파일 + `apiKeyHelper`로 넘기고, 검토 전에 `selftest`가 모델에게 `/proc` 환경을 읽혀 보아 실패하면 멈춤(fail closed). 시험 데이터 속 명령은 따르지 않음 |

## 첫 라운드 보정 (사람 20개와 맞춰 보기)

- 1라운드 검토는 **Claude 판정을 숨긴 채 저장**합니다. 관리자 웹 보정 화면은 사람이 20개를 다 넣기 전에는 Claude 판정을 돌려주지 않습니다 (`GET /api/calibration/{id}`).
- 저장소가 공개라 Actions 로그·요약·artifact는 누구나 봅니다. 그래서 1라운드는 로그에 판정을 찍지 않고, 요약과 `review-out` artifact를 만들지 않습니다 (`steps.post.outputs.hidden`).
- 18/20 이상 같으면 나머지 9라운드를 진행하고, 아니면 지시문을 고쳐 1라운드를 다시 합니다. **지시문을 고치면 `prompt_hash`가 바뀌므로 다시 보정**합니다.

## GitHub Secrets (사람이 넣음)

저장소 **Settings → Secrets and variables → Actions → New repository secret**. 없으면 워크플로 첫 단계("비밀 값 확인")가 어떤 것이 없는지 알려 주고 멈춥니다.

| 이름 | 값 | 비고 |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Claude API 키 | 검토에 비용이 듭니다. "검토" 단계에만 넘김 |
| `REVIEW_BOT_TOKEN` | 관리자 앱 Vercel 프로젝트 환경 변수 `REVIEW_BOT_TOKEN`과 **같은 값** | `TEST_REPORT_TOKEN`·`CHECK_ROBOT_TOKEN`과 다른 값 (같으면 관리자 앱이 503) |
| `ADMIN_URL` | 관리자 앱 주소 | e2e·하네스 워크플로가 이미 씀 |

저장소 변수(선택): `REVIEW_MODEL`(기본 `claude-opus-5-5`), `CLAUDE_CODE_VERSION`(기본 `2.1.322`).

## 아직 확인하지 못한 것

- 실제 `claude -p` 호출은 비용 때문에 돌리지 않았습니다. 플래그(`--tools`, `--output-format json`, `--no-session-persistence`, `--max-budget-usd`)는 로컬 `claude --help`(2.1.322)로 이름만 확인했습니다. `[확인 필요: Actions에서 첫 실행]`
- UI 평가가 읽는 캡처 이름 `<web|optical>__<화면>__<1280|768|375>.png`는 이 작업이 정한 약속입니다. T10 트랙 창이 캡처를 만들 때 맞춰야 합니다. `[결정 필요]`
- 검토 실행(`kind=review`)의 `test_runs` 줄은 이 열쇠로 상태를 바꿀 수 없어 `queued`로 남습니다 (아래 PR 설명의 "관리자 앱에 부탁").
