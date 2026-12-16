# 20261217 CI 배포 조건: PR에서는 배포하지 않기

## 요청
- Vercel로 배포하는 모든 워크플로의 deploy 작업이 `needs: test` + `if: github.event_name != 'pull_request'`로 동작하게 해 달라.

## 결정
- `deploy-optical.yml`도 같은 조건으로 맞춤.
- `deploy-admin.yml`, `deploy-vercel.yml`의 deploy 작업 조건을 `github.ref == refs/heads/main && event_name != pull_request`로 통일 (PR 배포·미리보기 없음, main에서만).
- 후속 요청: PR 배포는 물론 미리보기도 main에서만 하도록 변경. 고르지 않은 대안: 같은 저장소 PR 미리보기 유지.

## 추가 요청
- Vercel 자체 Git 연동 빌드도 production만 하도록 `ignoreCommand`(`VERCEL_ENV`가 production이 아니면 exit 0 = 빌드 건너뜀)를 각 앱 `vercel.json`에 추가. `[ ]` 안 비교는 sh 호환을 위해 `==` 대신 `=` 사용.

## 바꾼 파일
- `.github/workflows/deploy-admin.yml`
- `.github/workflows/deploy-vercel.yml`
- `.github/workflows/deploy-optical.yml`
- `apps/{admin,server,web,optical}/vercel.json`

## 검증
- 조건 문자열 확인만 함. 실제 동작은 PR 실행 결과로 확인 `[확인 필요]`.

## 남은 일
- 없음.
