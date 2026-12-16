# 웹 배포 스크립트: git의 vercel.json과 합치기

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/ci-merge-web-vercel-json` / #[번호는 PR 본문 참고]

## 요청
- Gemini 키를 고친 뒤 운영 배포를 다시 하려 했는데, Vercel 대시보드 Redeploy는 "Prebuilt deployments cannot be redeployed"라며 안 됨.
- 대시보드에서 다시 배포하게 하거나, 안 되면 다른 방법으로 `main`에서 배포.

## 결정
- 대시보드 Redeploy는 이 구조에서 안 됨. 배포가 GitHub Actions에서 서버 코드를 `apps/web/api/`로 복사해 빌드하는 `--prebuilt` 방식이고, Vercel이 직접 빌드하는 Git 방식은 빌드 중에 만든 `api/`를 함수로 잡는지 `[미검증]`.
- 대신 GitHub Actions의 "웹 배포 (Vercel)"을 `main`에서 수동 실행(Run workflow)하는 것을 한 번에 다시 배포하는 방법으로 씀.
- 그런데 이 워크플로가 `AI 서버를 웹에 합치기`에서 실패함. `main`에 `apps/web/vercel.json`(커밋 1040a99, ignoreCommand)이 올라간 뒤로, 스크립트가 "vercel.json이 이미 있으면 멈춤"이라서 그 뒤 수동 실행 2번이 모두 실패.
- 고침: `vercel.json`이 있으면 그 설정은 두고 `functions`·`rewrites`만 덮어씀. `api/`가 이미 있으면 멈추는 것은 그대로.
- 고르지 않은 것: `vercel.json`을 git에서 빼기(다른 작업의 의도를 깨뜨림), 서버 복사본을 git에 올리기(복사본은 올리지 않는다는 기존 규칙).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `.github/scripts/add_server_to_web.py` | 기존 `vercel.json`과 합침 |
| 추가 | `logs/conversations/20261217_deploy_script_merge_vercel_json.md` | 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 기존 vercel.json이 있을 때 합쳐짐 | 임시 폴더에 서버·웹 복사 후 스크립트 실행, `ignoreCommand`·`functions`·`rewrites` 확인 | 통과 |
| api/가 있으면 멈춤 | 같은 폴더에서 한 번 더 실행 | 통과 |
| 실제 Actions 배포 성공 | `main`에 반영된 뒤 수동 실행 | 미확인 |

## 남은 일
- 병합 뒤 `dev → main` 승격(자동 또는 수동)이 끝나면 `main`에서 "웹 배포 (Vercel)"을 수동 실행.
