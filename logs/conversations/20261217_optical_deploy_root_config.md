# 20261217 안경원 배포 실패 원인 확인과 수정

## 요청
- deploy-optical이 계속 실패: `The pattern "api/index.py" defined in functions doesn't match any Serverless Functions inside the api directory.`

## 확인한 것 (Vercel `4sight-optical` 프로젝트, 2026-12-17)
- 성공한 마지막 배포는 `bbd4971`. 실패는 `f8eedcd`, `caa67cc`, `e8d0bd6` 세 번. 그 사이에 #445가 저장소 루트에 `vercel.json`(functions: `api/index.py`)과 `api/index.py`를 넣음.
- 실패 배포(`dpl_APV8PCafZuDW97pWvUky6kzmVxLo`)에 올라간 파일은 `apps/optical`의 49개뿐이고, 올라간 `vercel.json`도 안경원 것(functions 없음)이었음.
- 그런데 빌드 오류는 `functions` 설정을 가리킴 → 저장소 안에서 `vercel deploy`를 하면 CLI가 루트 `vercel.json`의 설정을 배포 요청에 넣는 것으로 판단 `[추정: CLI 동작 문서로는 미확인]`.
- #446(저장소 밖 복사본에서 배포)은 운영에 한 번도 실행되지 않음. `caa67cc`에는 #446과 되돌림 #447이 함께 들어가 있어 결과적으로 원래 방식으로 배포됨.

## 결정
- #446과 같은 방식으로 다시 고침: `apps/optical`을 `$RUNNER_TEMP/optical`로 복사해 거기서 배포. Actions의 Vercel CLI로 배포하는 원래 방식은 그대로.
- 고르지 않은 대안
  - 루트 `vercel.json` 제거: 브랜드 웹·AI 서버 배포가 깨짐.
  - `vercel deploy --local-config apps/optical/vercel.json`: 루트 설정을 확실히 빼는지 확인하지 못함.
  - 안경원도 Vercel Git 연동으로 이전: 바꿀 곳이 많아 보류.

## 바꾼 파일
- `.github/workflows/deploy-optical.yml`

## 검증
- 아직 못 함. `main`에 들어간 뒤 deploy-optical을 수동 실행(workflow_dispatch)해 확인해야 함 `[확인 필요]`.

## 남은 일
- 병합·승격 후 deploy-optical 실행 결과 확인.
