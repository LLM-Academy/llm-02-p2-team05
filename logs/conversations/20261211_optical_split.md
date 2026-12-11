# 안경원 화면을 apps/optical로 분리

- 날짜: 2026-12-11
- 담당: so-jung0729
- 도구: Claude Code (로컬)
- 브랜치 / PR: `rename/web-optical-page` (이동), `refactor/web-optical-split` (분리·배포)

## 요청
- 안경원 페이지의 구조를 보고, 브랜드 웹과 따로 Vercel에 배포할 수 있게 해 달라.
- 폴더도 브랜드용·안경원용·서버로 나누고, dev 기준으로 안경원 화면 분리부터 시작해 달라.

## 결정
- 안경원 화면은 `apps/optical/`에 두고 다른 Vercel 프로젝트로 배포한다.
  - 고르지 않은 것: `apps/web`을 두 Vercel 프로젝트가 같이 쓰기. 배포와 작업이 섞인다.
  - 고르지 않은 것: `apps/retail`, `apps/shop` 이름. `shop`은 코드에서 판매처 추천 단계에도 쓰여 헷갈린다.
- 로고·파비콘·예시 값은 `apps/web` 원본을 배포할 때 복사한다. 같은 이미지를 저장소에 두 번 올리지 않는 규칙 때문이다.
- 저장소 규칙에 따라 이동과 내용 수정을 PR 두 개로 나눈다.
- 로컬 Supabase는 지금 두지 않는다. 안경원 화면은 아직 Supabase를 쓰지 않는다.
- 제안만 하고 아직 정하지 않은 것 `[결정 필요]`: `apps/web`을 `apps/brand`로 바꾸기, 서버 폴더 하나에 시작 파일을 둘로 나누기.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동 | `apps/web/shop.html` → `apps/optical/index.html` | 이동 PR |
| 추가 | `apps/optical/css/optical.css`, `apps/optical/js/optical.js` | 안경원 화면이 쓰는 스타일·스크립트만 분리 |
| 추가 | `apps/optical/README.md`, `apps/optical/.vercelignore` | 실행·배포 방법, 배포에서 뺄 파일 |
| 추가 | `.github/workflows/deploy-optical.yml`, `.github/scripts/add_shared_to_optical.py` | 안경원 웹 배포, 공용 파일 복사 |
| 수정 | `.github/workflows/promote-dev-to-main.yml`, `.gitignore` | 승격 뒤 안경원 웹도 배포, 복사본 제외 |
| 수정 | `CLAUDE.md`, `README.md`, `apps/README.md`, `docs/plan/service/` 2개 | 폴더 설명과 경로 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 화면이 분리 전과 같다 | 4개 화면을 너비 5가지(1440·1000·700·375·340px)에서 요소별 위치·스타일 비교 | 통과 (눈에 보이는 차이 없음) |
| 메뉴 이동, 예시 값 불러오기 | 로컬 브라우저에서 누르고 콘솔 확인 | 통과 |
| Vercel 배포 | 안경원용 프로젝트가 아직 없음 | 미확인 |

## 남은 일
- Vercel에 안경원용 프로젝트를 만들고 GitHub Secrets에 `VERCEL_OPTICAL_PROJECT_ID` 넣기
- 배포 작업 파일이 바뀌어 자동 승격이 막히면 사람이 `dev → main` PR로 올리기 `[확인 필요]`
- 브랜드 웹 안에 남은 안경원 화면(`apps/web/js/screens.js`의 `retailHTML`) 정리
