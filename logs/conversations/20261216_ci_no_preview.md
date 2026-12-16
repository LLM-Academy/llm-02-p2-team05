# PR 미리보기 배포 끄기

- 날짜: 2026-12-16
- 도구: Claude Code (로컬)
- 브랜치 / PR: `chore/ci-no-preview` / 미생성

## 요청

"지금 preview는 안하도록 하자."

## 배경

PR #419의 `deploy` 검사가 Vercel 무료 플랜 하루 배포 한도(100회, `api-deployments-free-per-day`)로 실패함. 코드 문제가 아니었음.

## 결정

- `deploy-vercel.yml`: dev로 가는 PR에서는 AI 서버 테스트만 하고 Vercel 단계(설정·빌드·배포·PR 댓글)는 건너뜀. main 병합과 직접 실행은 그대로 운영 배포.
- `deploy-optical.yml`: PR에서는 job 전체를 건너뜀.
- 채택하지 않은 것: PR 트리거 자체를 지우기(서버 테스트가 PR에서 안 돎).

## 바꾼 파일

`.github/workflows/deploy-vercel.yml`, `.github/workflows/deploy-optical.yml`

## 검증

두 파일 YAML 문법 확인. 실제 PR 실행은 미확인.

## 남은 일

병합 후 PR에서 job이 skipped로 보이는지, 서버 테스트가 도는지 확인.
