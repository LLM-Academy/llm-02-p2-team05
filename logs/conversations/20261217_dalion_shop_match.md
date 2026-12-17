# Dalion 모델-안경원 매칭 데이터와 수업용 가상 안경원

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/research-dalion-shop-match` / [PR 번호]

## 요청
- 작업 폴더에 쌓인 미커밋 변경을 모두 정리해 커밋·PR로 올려 달라는 요청. 변경을 작업 단위로 나눠 PR 4개로 올림 (설계 문서, 기술·에이전트 조사, 안경원 매칭 데이터, 발표 자료).

## 결정
- 이미 dev에 같은 내용이 있는 파일(관리자 앱 6개, 관리자 테스트, 문서 7개)은 올리지 않음.
- 올리지 않은 것: `apps/web/js/auth_config.js`(로컬용 공개 키, 저장소에는 빈 값 유지), `apps/web/js/studio.js`(회원 탈퇴 폼 연결 한 줄 삭제, dev에서는 쓰는 줄이라 실수로 봄), `.claude/launch.json`(개인 PC 경로), 잘못 친 명령으로 생긴 파일 1개, `cloud_save.js`(#482에 따로 올림).
- 이 PR: 안경원별 맞는 Dalion 모델 추정표 v1·v2(`docs/research/data/`), 수업용 가상 안경원 20곳(`docs/persona/optical/`).
- 매칭표는 공공 인허가 자료의 업소 정보(관리번호·상호·주소)와 추정값. 개인 연락처·개인정보 없음 (전화번호처럼 보이는 숫자는 관리번호 일부로 확인).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/data/20261217_dalion_shop_match_v1.csv`, `_v2.csv` | 매칭 추정표 |
| 추가 | `docs/persona/optical/20261217_virtual_shops_class_v1.csv` | 가상 안경원 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 개인 연락처 없음 | 전화번호·이메일 모양 검색 | 통과 |
| 추정값 정확도 | - | 미확인 |
