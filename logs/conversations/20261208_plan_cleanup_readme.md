# plan 폴더 정리, 일차별 산출물 폴더, README 갱신

- 날짜: 2026-12-08
- 담당: [확인 필요] (작업 요청자 이름은 적지 않음)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/plan-cleanup-readme`, `rename/plan-archive-valuechain` / PR 번호는 열린 뒤 기록 `[확인 필요]`

## 요청
- plan 폴더를 정리하고, 정리한 내용을 README에 넣어 달라.
- 매일 산출물을 올릴 수 있도록 날짜별 폴더를 만들어 달라.
- 웹페이지 시작 부분에 Vercel 배포 주소(`https://4sight-eyewear.vercel.app/`)를 넣어 달라.
- 이후 매일 17:30에 저장소를 점검하고, 팀원별 활동을 보고받고 싶다고 요청.
- 정리 제안을 보고 이동을 승인하고, PR까지 올려 달라고 요청.

## 결정
- 파일 이동은 `archive/`로만 하고, 2건만 옮김. 대상은 기획 보드 페이지로 대체된 여정·가치사슬 HTML과 v1이 최신인 밸류체인 v0 md. 나머지는 이유와 함께 보류(`voc_v1.md` 대체 여부, 날짜 없는 이름 3개, 옛 브랜치 이름이 남은 분류표 내용).
  - 고려한 대안: 날짜 폴더 안으로 산출물 파일까지 옮기기. 기존 링크를 수십 곳 고쳐야 해서 고르지 않음.
- 일차별 산출물은 `docs/daily/YYYYMMDD/README.md`에 제출 목록과 링크만 둠. 파일은 `docs/plan/`, `docs/research/`에 그대로 둬서 같은 파일을 두 곳에 두지 않음.
- Pages 시작 카드는 `results.txt`의 바깥 링크 줄로 처리. HTML이 아닌 주소를 목차에 넣기 위해 `build_site.py`에 파싱을 추가.
- 이동 PR과 내용 수정 PR을 나눔 (CLAUDE.md "이동 PR에는 내용 수정을 섞지 않음"). 이동 PR에는 인용 링크 수정과 보관 목록만 넣음.
- 17:30 점검은 보고만 하는 예약 작업으로 둠. 자동 커밋이나 PR은 하지 않음 (커밋은 요청 시에만).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동 | `docs/plan/20261208_persona_journey_valuechain_v1.html` → `archive/docs_plan/` | 대체 문서 위치 주석 추가, 상대 링크 수정 |
| 이동 | `docs/research/20261208_daegu_eyewear_valuechain_v0.md` → `archive/docs_research/` | 대체 문서 안내 추가, 상대 링크 수정 |
| 수정 | `archive/README.md` | 보관 목록 두 건 |
| 수정 | `docs/research/20261208_daegu_eyewear_voc_v2.html`, `docs/research/20261208_daegu_eyewear_valuechain_v1.md`, `docs/research/20261208_eyewear_export_marketing_valuechain_v1.md`, `docs/plan/page_structure.md` | 옛 경로 링크를 새 위치로 |
| 수정 | `.github/scripts/build_site.py`, `.github/site/results.txt` | 바깥 링크 줄 지원, 첫 줄에 Vercel 주소 |
| 수정 | `README.md` | 배포 주소, 실행 방법, 폴더 구조에 `docs/daily/` |
| 수정 | `docs/README.md` | `daily/` 행 추가 |
| 추가 | `docs/daily/README.md`, `docs/daily/20261208/README.md` | 날짜 폴더 규칙, 2일차 제출 목록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| Pages 시작 카드 주소 | `build_site.py`를 임시 폴더에 실행, 생성된 `index.html` 확인 | 통과 |
| 이동 뒤 옛 경로 남은 곳 | 저장소 전체에서 옛 파일명 검색 (로그 제외) | 통과 (남은 참조 없음) |
| 옮긴 파일 안의 상대 링크 | 파일 안 링크 목록 확인 후 `../../docs/`로 수정 | 통과 |
| 로컬 빌드 경고 전체 | 콘솔 인코딩 문제로 경고 문구를 읽지 못함 | 미확인 |
| Vercel 배포 주소 응답 | `curl -sI` | 통과 (200) |

## 남은 일
- 17:30 점검 결과를 보고 그날 할 정리를 정함.
- 날짜 README가 3일차부터 생기면 같은 형식으로 추가.
- 보류 항목(`feedback_triage_v1.md` 등 이름 규칙, `voc_v1.md` 대체 여부, 분류표 브랜치 이름) 결정 필요.

## 출처
- 저장소 `CLAUDE.md` "폴더 구조 기준", "폐기·보류", "이동·이름 변경"
- `docs/plan/20261208_deliverable_map_v1.md` (일차별 산출물 기준)
- `archive/README.md` (보관 규칙)
