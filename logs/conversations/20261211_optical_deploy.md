# 안경원 웹 첫 배포와 주소 표시

- 날짜: 2026-12-11
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/docs-optical-url`

## 요청
- 안경원 웹(`apps/optical`)을 Vercel에 배포하는 방법을 알려 달라.
- GitHub에 브랜드 웹과 안경원 웹이 둘 다 보이게 하고, 저장소 옆(About)에도 주소가 뜨게 해 달라.

## 결정
- 안경원용 Vercel 프로젝트 `4sight-optical`을 따로 만들고 Git 연동은 하지 않음. 배포는 GitHub Actions가 하므로, 연동하면 두 번 배포될 수 있음.
- 자동 배포가 `Project not found`로 실패해 첫 운영 배포는 Vercel CLI로 직접 함. 원인은 `VERCEL_TOKEN`의 권한 범위로 추정 `[확인 필요]`.
- About의 웹사이트 칸에는 주소를 하나만 넣을 수 있어 브랜드 웹을 그대로 두고, 안경원 주소는 설명 칸에 넣음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `README.md` | 맨 위와 "볼 수 있는 곳"에 두 웹 주소, 안경원 배포 상태 |
| 추가 | `logs/conversations/20261211_optical_deploy.md` | 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 안경원 웹 접속 | 첫 화면, CSS, JS, 로고, 예시 값 응답 코드 | 통과 (모두 200) |
| `#11` 매장 정보 화면 | 브라우저로 열어 내용 확인 | 통과 |
| `#12`~`#14` 화면 | - | 미확인 |
| GitHub Actions 자동 배포 | `dev`에서 2번 실행 | 실패 (`Project not found`) |

## 남은 일
- `VERCEL_TOKEN`을 SJ 팀 범위로 다시 만들어 넣고 자동 배포 확인
