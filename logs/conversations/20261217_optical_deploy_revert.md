# 20261217 안경원 배포: #446 되돌리기

## 요청
- 안경원 배포를 원래 방식(Actions의 Vercel CLI)으로 두고, `vercel.json`의 `ignoreCommand`만 둔다.

## 결정
- #446의 "저장소 밖 임시 폴더에서 배포"를 되돌림 (`--cwd apps/optical`로 복귀).
- 고르지 않은 대안: 안경원도 웹처럼 Vercel Git 연동으로 이전 (promote 워크플로·README·Vercel 설정 변경이 커서 보류).
- 안경원 배포 실패(`api/index.py` functions 오류)의 원인은 확인하지 못함 `[확인 필요]`. 되돌린 뒤 같은 오류가 나면 별도로 조사.

## 바꾼 파일
- `.github/workflows/deploy-optical.yml`
