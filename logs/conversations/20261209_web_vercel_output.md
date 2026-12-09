# 배포 주소 404 고치기 (public 폴더 없애기)

- 날짜: 2026-12-09
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/web-vercel-output` / (PR 번호는 열린 뒤 기록)
- 이전 기록: [20261209_web_home_studio.md](20261209_web_home_studio.md)

## 요청
- 배포 주소(`4sight-eyewear.vercel.app`)가 열리지 않는다. 다시 봐 달라.
- (설정 파일로 고치는 안을 본 뒤) `public` 말고, 따로 두지 말고 그냥 진행해 달라.

## 결정
- 원인: Vercel 프로젝트 `4sight`의 설정이 Framework Preset "Other", Output Directory "`public` if it exists, or `.`"입니다. 로고·파비콘 PR(#74)로 `apps/web/public/`이 생기면서, 배포에 `public/` 안의 그림만 올라가고 `index.html` 등은 빠졌습니다.
- 해결: `apps/web/public/`의 그림 7개를 `apps/web/` 바로 아래로 옮기고(`git mv`), HTML의 `public/` 경로를 지웠습니다. `public/`이 없으면 Vercel이 `apps/web/` 전체를 배포합니다.
- `CLAUDE.md` 이미지 규칙("웹 이미지는 `apps/web/public/`")을 "`apps/web/` 바로 아래, `public/` 폴더는 만들지 않음"으로 고쳤습니다. 다시 `public/`을 만들면 같은 404가 나기 때문입니다. 팀 규칙 변경이라 PR에서 확인받습니다.
- 고려했지만 고르지 않은 것:
  - `apps/web/vercel.json`에 `"outputDirectory": "."` 넣기: 로컬 빌드로 동작은 확인했지만, 사용자가 `public`을 따로 두지 않는 쪽을 골랐습니다.
  - Vercel 대시보드에서 Output Directory 바꾸기: 저장소에 기록이 남지 않아 고르지 않았습니다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동 | `apps/web/public/*` (7개) → `apps/web/` | 파비콘 4개, 로고 3개 |
| 수정 | `apps/web/index.html`, `apps/web/screens.html` | `public/` 경로 지움 |
| 수정 | `CLAUDE.md` | 웹 이미지 위치 규칙 |
| 수정 | `README.md`, `docs/README.md` | `public/` 폴더를 만들지 않는다는 설명, 로고 위치 |
| 추가 | `logs/conversations/20261209_web_vercel_output.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 운영 주소가 404인지 | `curl`로 `/`, `/index.html`, `/screens.html` 요청 | 모두 404 (`X-Vercel-Error: NOT_FOUND`) |
| 운영 배포에 `public/`만 올라갔는지 | `curl`로 `/favicon.ico`, `/logo_eyeon.png` 요청 | 둘 다 200 → `public/`이 사이트 루트가 됨 |
| 프로젝트 설정 | `vercel project inspect 4sight` | Root Directory `apps/web`, Preset Other, Output `public` if exists |
| 고친 뒤 빌드 결과 | 이 브랜치의 `apps/web/`을 임시 폴더에 복사해 `vercel build` | 통과 (`index.html`, `screens.html`, `studio.*`, 그림 7개, `templates/` 모두 들어감. HTML이 참조하는 그림 파일 모두 있음) |
| 남은 `public/` 참조 | `apps/web` 전체 `grep` | 통과 (없음) |
| 병합·배포 후 운영 주소 `/`가 열리는지 | 배포 후 주소 열기 | 미확인 |

## 남은 일
- 병합 뒤 `main`으로 승격되고 운영 배포가 돌면 `/`가 열리는지 확인합니다.
- PR 미리보기 주소는 Vercel 로그인(배포 보호)이 걸려 있어 로그인 없이는 볼 수 없습니다. 풀지 말지는 팀이 정합니다 `[결정 필요]`.
- 로컬 `apps/web/.vercel/project.json`은 없어진 옛 프로젝트(`llm-02-p2-team05`)를 가리킵니다. 실제 프로젝트는 `4sight`입니다. 로컬에서 CLI를 쓸 사람은 `vercel link`를 다시 해야 합니다 `[확인 필요]`.

## 출처
- GitHub Actions "웹 배포 (Vercel)" 실행 로그 (main, 2026-12-09)
- `vercel project inspect 4sight --scope sj-f5cf` 출력 (2026-12-09)
