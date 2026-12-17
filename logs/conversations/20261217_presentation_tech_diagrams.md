# 발표 자료: 기술 파트 구조도·에이전트 도면, 최종 덱 수정

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/presentation-tech-diagrams` / [PR 번호]

## 요청
- 작업 폴더에 쌓인 미커밋 변경을 모두 정리해 커밋·PR로 올려 달라는 요청. 변경을 작업 단위로 나눠 PR 4개로 올림 (설계 문서, 기술·에이전트 조사, 안경원 매칭 데이터, 발표 자료).

## 결정
- 이미 dev에 같은 내용이 있는 파일(관리자 앱 6개, 관리자 테스트, 문서 7개)은 올리지 않음.
- 올리지 않은 것: `apps/web/js/auth_config.js`(로컬용 공개 키, 저장소에는 빈 값 유지), `apps/web/js/studio.js`(회원 탈퇴 폼 연결 한 줄 삭제, dev에서는 쓰는 줄이라 실수로 봄), `.claude/launch.json`(개인 PC 경로), 잘못 친 명령으로 생긴 파일 1개, `cloud_save.js`(#482에 따로 올림).
- 이 PR: `backup/`에 기술 파트 구조도 pptx v1~v7, 기술 파트 슬라이드 html, 에이전트 도면 html 2개. 최종 덱 PDF 추가. 최종 덱 v7과 backup v5 pptx는 PowerPoint에서 고친 판을 그대로 올림.
- 규칙(새 버전은 새 파일)과 달리 v7·v5를 제자리에서 고친 상태. 새 번호로 나눌지 리뷰에서 정함.
- presentation 브랜치에 먼저 올리고, 병합 뒤 같은 파일을 dev에도 PR로 넣어야 함.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `presentation/20261218/20261216_ppt_deck_v7.pptx` | 최종 덱 수정 |
| 수정 | `presentation/20261218/backup/20261216_ppt_deck_v5.pptx` | 이전 덱 수정 |
| 추가 | `presentation/20261218/20261216_ppt_deck_v7.pdf` | 최종 덱 PDF |
| 추가 | `presentation/20261218/backup/20261217_*` (10개) | 구조도·도면 |
| 수정 | `presentation/README.md` | 발표 목록 줄 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 덱 내용 | - | 미확인 |

## 남은 일
- 병합 뒤 같은 파일을 dev로 PR.
