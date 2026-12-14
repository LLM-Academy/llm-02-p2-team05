# 안경원 도매몰 화면

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/optical-mall`

## 요청
- 지금 작업 상황과 할 일을 정리해 달라
- 자동 배포가 실패하는 원인을 찾고, 운영 사이트를 최신 `main`으로 다시 배포해 달라
- 배포본과 내 컴퓨터에서 보던 화면이 다르다 → 커밋하지 않은 안경원 도매몰 작업(12/11 작성)을 PR로 올려 달라

## 결정
- 자동 배포 실패 원인: 12/11 17:05에 바꾼 `VERCEL_TOKEN` 이후로 `Project not found`. 프로젝트 ID와 팀 ID는 맞음 (내 컴퓨터 CLI로 `vercel pull` 통과). 토큰을 SJ 팀 범위로 다시 만들어 넣어야 함 `[확인 필요]`
- 운영 배포는 내 컴퓨터 Vercel CLI로 직접 함 (브랜드 웹 `4sight`, 안경원 웹 `4sight-optical`, 2026-12-14 09:28)
  - 고르지 않은 것: 워크플로처럼 `vercel build` 후 결과물 올리기. Windows 심볼릭 링크 권한 오류로 실패해, 소스를 올려 Vercel이 빌드하게 함
- 도매몰 작업은 12/11 `dev` 기준이라 최신 `dev`(#196) 위로 다시 올림. 겹친 곳은 README 두 줄(카탈로그 틀 줄은 남기고 안경원 설명만 바꿈)
- 안경 6개·브랜드 3곳은 지어낸 예시 값 그대로 둠. 브랜드 웹에서 승인한 안경을 여기 보여 주려면 제품 표가 필요함

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/optical/js/mall.js`, `apps/optical/css/mall.css` | 첫 화면, 안경 목록·검색, 브랜드관, 안경, 받은 제안, 샘플 문의 |
| 추가 | `apps/optical/js/mall_data.js` | 예시 안경 6개, 브랜드 3곳 (지어낸 값) |
| 삭제 | `apps/optical/js/optical.js` | 이전 시안 화면 (11~14번) |
| 수정 | `apps/optical/index.html`, `apps/optical/js/auth.js` | 위쪽 검색·메뉴, 분류 줄, `?demo` 둘러보기, 매장 정보를 `shops` 표에도 저장 |
| 수정 | `.github/scripts/add_shared_to_optical.py`, `.github/workflows/deploy-optical.yml` | 더 안 쓰는 예시 값 파일 복사 제거 |
| 수정 | `README.md`, `apps/README.md`, `apps/optical/README.md` | 화면 주소 표, 실제와 예시 구분 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 첫 화면, 안경 목록, 안경, 브랜드관, 받은 제안, 샘플 문의, 내 페이지가 열림 | `?demo`로 브라우저에서 | 통과 |
| 콘솔 오류 없음 | 위 화면을 모두 연 뒤 | 통과 |
| 휴대폰 폭(375px)에서 가로로 넘치지 않음 | 안경 화면 | 통과 |
| JS 문법 | `node --check` (mall.js, mall_data.js, auth.js) | 통과 |
| 실제 Supabase 로그인, `shops` 저장, 받은 제안·문의 | - | 미확인 |
| 운영 배포 | - | 미확인 (병합 뒤) |

## 남은 일
- `VERCEL_TOKEN`을 SJ 팀 범위로 다시 만들어 GitHub Secrets에 넣기
- Supabase에서 `apps/server/sql/proposals_v1.sql` 실행
- 브랜드 웹에서 승인한 안경을 도매몰에 보여 줄 제품 표 `[결정 필요]`
- 착샷 작업(`wear-shot-guard`) 미커밋 변경 정리
