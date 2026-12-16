# api/

Vercel이 AI 서버를 찾는 자리입니다. Vercel은 프로젝트 루트의 `api/`에 있는 파일만 서버 함수로 잡아서 이 폴더가 필요합니다.

## 넣는 것
- `index.py` 하나: `apps/server/src/main.py`의 앱을 불러 와 `/ai/...`, `/health` 요청을 받습니다.

## 넣지 않는 것
- AI 서버 코드. `apps/server/`에 둡니다.

## 하위 폴더
없음.

## 이름 규칙
Vercel 규칙을 따릅니다 (`index.py`).
