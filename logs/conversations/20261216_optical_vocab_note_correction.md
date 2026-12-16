# 안경원 웹 vocab.js 설명 정정

- 날짜: 2026-12-16
- 담당: 한성지
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/optical-vocab-correction` / (PR 생성 후 기록)
- 정정 대상: `logs/conversations/20261216_optical_home_category.md`의 "남은 일" 첫 항목 (이미 병합된 기록이라 고치지 않고 이 파일로 정정)

## 요청
- PR #346 대화 기록에 적힌 "`vocab.js` 누락을 별도 PR로 고쳐야 한다"는 내용을 바로잡는 기록을 PR로 올림.

## 결정
- 별도 코드 PR은 만들지 않음. `apps/optical/js/vocab.js`와 `apps/optical/assets/`는 `.github/scripts/add_shared_to_optical.py`가 `apps/web`에서 복사하는 파일이고, `.gitignore`가 복사본을 git에 올리지 않도록 막고 있음 (`apps/optical/README.md`의 실행 순서에도 같은 내용).
- 배포 워크플로(`.github/workflows/deploy-optical.yml`)가 배포 전에 같은 스크립트를 실행하므로 배포본에는 문제가 없음.
- 로컬에서 `apps/optical`을 열 때 스크립트를 실행하지 않으면 `VOCAB is not defined` 오류로 빈 화면이 나오고, 로고 이미지도 깨짐. 이것이 처음 본 증상의 원인.
- 고르지 않은 대안: `apps/optical/js/vocab.js`를 git에 직접 올리기 (복사본은 git에 올리지 않는다는 `.gitignore` 규칙과 어긋남), `index.html`의 경로를 `../web`으로 바꾸기 (두 웹이 서로 다른 파일 구조를 가져야 하는 배포 구조와 맞지 않음).
- 병합된 기록의 본문은 규칙("병합 뒤에는 고치지 않습니다")에 따라 건드리지 않고, 이 파일에서 정정함.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `logs/conversations/20261216_optical_vocab_note_correction.md` | 이 정정 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 복사 스크립트 대상 | `.github/scripts/add_shared_to_optical.py` 읽기 (`js/vocab.js`, `assets/logo_eyeon_horizontal.png`, favicon, `js/auth_config.js`, `favicon.ico`를 `apps/web`에서 복사) | 확인함 |
| git에 올리지 않는 규칙 | `.gitignore` 19–25번 줄 읽기 | 확인함 |
| 배포 워크플로가 복사 실행 | `.github/workflows/deploy-optical.yml` 67–68번 줄 읽기 | 확인함 |
| 복사 없이 열면 빈 화면 | 로컬 정적 서버에서 복사본 없이 열어 `VOCAB is not defined` 오류 확인 | 확인함 |
| 배포본 화면 | 배포 후 확인 안 함 | 미확인 |

## 남은 일
- 배포본에서 안경원 웹이 정상 표시되는지 확인 (`4sight-optical.vercel.app`).
- 이 정정으로 `apps/optical/README.md`의 실행 순서는 바꾸지 않음. 이미 같은 내용이 적혀 있음.

## 출처
- `.github/scripts/add_shared_to_optical.py`, `.github/workflows/deploy-optical.yml`, `.gitignore`, `apps/optical/README.md` (작업 폴더에서 직접 읽음)
