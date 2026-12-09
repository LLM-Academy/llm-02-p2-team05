# apps/web·docs 폴더 정리 (주제별 하위 폴더)

- 날짜: 2026-12-09
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `rename/repo-folder-structure` / PR 번호는 PR 화면 참고

## 요청
- "dev로 동기화시켜주고.. 지금 app등 폴더링 안되어 있어.. 그냥 다 나열만 되어 있고 이거 변경해줄래?"
- "docs도 같이", usage_flow 파일도 포함

## 결정
- `apps/web/`: js는 `js/`, css는 `css/`, 로고·파비콘 png는 `assets/`로 옮겼다. `index.html`, `screens.html`, `favicon.ico`, `templates/`는 그대로 뒀다.
  - `favicon.ico`는 브라우저가 사이트 맨 위에서 자동으로 찾으므로 옮기지 않았다.
  - 이미지 폴더 이름을 `public/`로 하지 않았다. 지금 Vercel 설정은 `public/`이 있으면 그 폴더만 배포해 첫 화면이 404가 된다 (CLAUDE.md).
  - 이에 맞춰 CLAUDE.md 이미지 규칙 문장을 "앱 폴더 바로 아래" → "앱의 `assets/`"로 고쳤다.
- `docs/plan/`: 확정 명세 4개(`spec.md`, `page_structure.md`, `20261209_data_spec_v1.md`, `20261209_ai_guideline_v1.md`)만 바로 아래에 두고, 나머지는 `board/`, `service/`, `ax/`, `persona/`, `flow/`, `feedback/`으로 나눴다.
- `docs/research/`: `voc/`, `valuechain/`, `customer/`, `data/`, `reference/`로 모두 나눴다.
- `docs/spec/`(8개)은 파일이 적고 모두 에이전트 명세 초안이라 그대로 뒀다.
- `docs/plan/images/`는 그대로 두고 `flow/` 문서에서 `../images/`로 참조한다. `flow/images/`로 옮기면 3단계가 되어 CLAUDE.md "2단계까지"를 넘는다.
- 고르지 않은 것: 날짜 폴더(`plan/20261208/`)로 묶는 안. 파일 이름에 이미 날짜가 있어 찾는 데 도움이 적다.
- `docs/plan-usage-flow-buyer-mail` 브랜치가 `20261209_usage_flow_v1.md`를 고치고 있지만, 사용자 결정으로 이 파일도 함께 옮겼다.
- 작업 중 dev에 #82~#84가 병합되어 세 커밋을 최신 dev 위에 다시 올렸다. #82가 고친 이용 흐름, #84가 고친 서비스 기획 내용은 옮긴 파일에 그대로 들어갔고, #84가 새로 넣은 시안 링크(`../../apps/web/templates/mockups/`)는 한 단계 깊어진 위치에 맞게 고쳤다.
- 같은 폴더에서 다른 작업(가상 모델 Cloudflare 명세)이 동시에 진행되어 첫 커밋에 그쪽 수정이 섞였다. 다시 올리면서 그쪽 수정은 빼고, 이 작업의 링크 수정 한 줄만 남겼다.
- 링크는 스크립트로 고쳤다: 옮긴 파일을 가리키는 상대 링크, 옮긴 파일 안의 상대 링크, 저장소 기준 경로 글자(`docs/plan/...`)와 Pages 주소. `logs/`는 덧붙이기 기록이라 고치지 않았다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동 | `apps/web/*.js`, `*.css`, `*.png` (11개) | `apps/web/js/`, `css/`, `assets/` |
| 이동 | `docs/plan/` 28개, `docs/research/` 21개 | 주제 하위 폴더 |
| 수정 | `apps/web/index.html`, `screens.html`, `templates/mockups/glasses.js` | 옮긴 css·js·이미지 경로 |
| 수정 | 저장소의 md·html·js·txt 49개 | 옮긴 문서 링크, Pages 주소, `.github/site/results.txt` 목록 |
| 수정 | `docs/README.md`, `apps/README.md` | 하위 폴더 표 |
| 수정 | `CLAUDE.md` | 웹 이미지 위치 규칙 (`assets/`) |
| 추가 | `logs/conversations/20261209_folder_structure.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 웹 화면이 깨지지 않음 | `apps/web`을 로컬 서버로 띄워 첫 화면, `screens.html`, 상세페이지 시안 3종, 상세페이지 틀을 열고 요청 상태 확인 | 통과 (404 없음, `js/eyewear3d.js`·로고·파비콘 200) |
| 상대 링크가 새로 깨지지 않음 | 저장소의 md·html·js 등 상대 링크를 모두 풀어 파일이 있는지 검사, 이동 전과 비교 | 통과 (이동 전 17개 = 이동 후 17개, 모두 원래 있던 것) |
| Pages 사이트 빌드 | `build_site.py`로 dev와 이 브랜치를 각각 빌드해 경고 비교 | 통과 (경고 14개로 같음, 새 경고 없음) |
| Vercel 미리보기 배포 | PR 미리보기 주소에서 확인 | 미확인 |

## 남은 일
- 밖에 이미 공유한 Pages 주소(기획 보드, 기획 요약 v2, 페르소나 프로필 등)는 새 주소로 바뀌어 옛 링크가 깨진다. 슬랙·제출물에 붙인 링크가 있으면 새 주소로 다시 알려야 한다.
- `docs/plan-usage-flow-buyer-mail` 브랜치는 이 PR 병합 뒤 dev를 받아 `docs/plan/flow/20261209_usage_flow_v1.md`로 이어서 고친다.

## 출처
- `CLAUDE.md` "폴더 구조 기준", "이동·이름 변경", "이미지"
- `.github/scripts/build_site.py`, `.github/site/results.txt`
