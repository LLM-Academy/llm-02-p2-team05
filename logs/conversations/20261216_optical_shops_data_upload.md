# 안경원 DB 보강 자료 저장소 등록

- 날짜: 2026-12-16
- 담당: 저장소 작업자
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/research-optical-shops-data` / PR 번호는 열린 뒤 기입 [확인 필요]

## 요청
- 로컬 폴더의 안경원 DB 보강 자료 4개를 저장소 규칙에 맞춰 올려 달라는 요청.

## 결정
- 위치: 기존 안경원 데이터 파일(`20261211_demo_optical_shops_v1.csv`)과 같은 `docs/research/data/`에 둠. 같은 성격의 자료를 여러 폴더에 나누지 않는 규칙을 따름.
- 파일명: 저장소 규칙 `YYYYMMDD_<주제>_vN`에 맞춰 날짜 `20261215`(자료 생성일), `_v1`을 붙임. 원래 이름은 `optical_shops_*_20261215`.
- 보강 결과 md: 저장소 조사 문서 머리 항목(작성일·하는 일·이전 판·방법·표기)과 `## 0. 요약`을 추가함. 본문 수치는 바꾸지 않음. 파일 표의 이름만 새 파일명으로 고침.
- 샘플 HTML(`20261215_optical_shops_image_sample_v1.html`): 카카오·네이버 CDN 사진을 바로 가져와 보여 주는 내부 검토용 화면이라, `.github/site/exclude.txt`에 넣어 Pages에 배포하지 않게 함. 저장소 자체는 공개라 파일 목록은 GitHub에서 보임.
- 고려했지만 고르지 않은 것: 원본 입력 CSV(`optical_shops_active_20261215.csv`)는 이 폴더에 없어서 올리지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/data/20261215_optical_shops_enriched_v1.csv` | 안경원 11,005곳 보강 CSV |
| 추가 | `docs/research/data/20261215_optical_shops_images_v1.csv` | 관리번호별 매장 이미지 URL (49,151행) |
| 추가 | `docs/research/data/20261215_optical_shops_enrichment_report_v1.md` | 보강 결과 보고서 |
| 추가 | `docs/research/data/20261215_optical_shops_image_sample_v1.html` | 이미지·추정값 샘플 (Pages 배포 제외) |
| 수정 | `.github/site/exclude.txt` | 샘플 HTML 배포 제외 한 줄 추가 |
| 수정 | `docs/README.md` | `research/data/` 설명에 안경원 DB 보강 자료 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 파일 4개 복사 및 이름 확인 | `ls` | 통과 |
| 보고서 안 파일명 갱신 | 보고서 3절 표를 `grep` | 통과 |
| 행 수(11,005행 / 49,151행) | `wc -l` 로 원본과 비교 | 미확인 |
| 샘플 HTML 배포 제외 | 빌드 스크립트 실행 전 | 미확인 |
| PR 병합 후 Pages 배포 | 워크플로 실행 기록 | 미확인 |

## 남은 일
- 입력 원본 CSV(`optical_shops_active_20261215.csv`)는 이 저장소에 없음. 위치 확인 필요 `[확인 필요]`.
- 보고서 6절의 재실행 스크립트(`eyeboot.js`, `cls3.js`, `cls4.js`)는 세션 임시 폴더에 있었고 저장소에 없음. 재현하려면 스크립트를 따로 올려야 함 `[결정 필요]`.
- 추정값(고객층·브랜드 스타일·가격대)은 공식 정보가 아님. 사용 전 `[추정]` 표기 확인 필요.
- 매장 사진 URL은 카카오·네이버 CDN 주소라 만료될 수 있음. DB에 넣을 때는 내려받아 보관할지 `[결정 필요]`.

## 출처
- 원본 자료: 로컬 폴더 `eyeon_optical_shops_20261215` (4개 파일, 2026-12-16 확인)
- 저장소 규칙: `CLAUDE.md`, `docs/git-convention.md`, `.claude/skills/git-task-commit/SKILL.md`
