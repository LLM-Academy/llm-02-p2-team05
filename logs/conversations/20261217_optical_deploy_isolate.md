# 20261217 안경원 배포 실패 수정

## 요청
- deploy-optical 실행 로그: `The pattern "api/index.py" defined in functions doesn't match any Serverless Functions inside the api directory.`

## 원인 (추정 `[확인 필요]`)
- 성공(bbd4971) → 실패(f8eedcd) 사이에 #445가 저장소 루트에 `vercel.json`(functions: api/index.py)과 `api/index.py`를 추가함. 안경원 배포가 이 루트 설정을 같이 읽는 것으로 보임.

## 결정
- `vercel deploy`를 저장소 밖 임시 폴더(`$RUNNER_TEMP/optical`)로 복사한 `apps/optical`에서 실행.
- 고르지 않은 대안: 루트 vercel.json 제거(웹 배포가 깨짐).

## 바꾼 파일
- `.github/workflows/deploy-optical.yml`

## 검증
- 아직 못 함. main에서 workflow_dispatch로 실행해 확인해야 함 `[확인 필요]`.

## 남은 일
- 병합 후 deploy-optical 수동 실행으로 확인.
