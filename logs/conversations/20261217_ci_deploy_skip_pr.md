# 20261217 CI 배포 조건: PR에서는 배포하지 않기

## 요청
- Vercel로 배포하는 모든 워크플로의 deploy 작업이 `needs: test` + `if: github.event_name != 'pull_request'`로 동작하게 해 달라.

## 결정
- `deploy-optical.yml`은 이미 같은 조건이라 그대로 둠.
- `deploy-admin.yml`, `deploy-vercel.yml`의 deploy 작업 조건을 `github.event_name != 'pull_request'`로 통일. (같은 저장소 PR이면 미리보기를 올리던 것을 없앰.)
- 고르지 않은 대안: 미리보기 배포 유지(비용·비밀 키 노출 부담 때문에 제외).

## 바꾼 파일
- `.github/workflows/deploy-admin.yml`
- `.github/workflows/deploy-vercel.yml`

## 검증
- 조건 문자열 확인만 함. 실제 동작은 PR 실행 결과로 확인 `[확인 필요]`.

## 남은 일
- 없음.
