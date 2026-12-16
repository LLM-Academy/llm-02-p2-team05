# 기획 근거 자료 공유용 PDF 추가

- 날짜: 2026-12-15
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/planning-evidence-pdf` / (PR 생성 후 기재)

## 요청
- 기획 근거 자료를 모두 정리해 카카오톡으로 보낼 수 있게 변환. 자료는 발표 backup 폴더에 둠.

## 결정
- 카톡에서는 md가 서식 없이 보이므로 한 파일 PDF로 묶음. 같은 내용의 html을 같은 폴더에 둠(같은 내용의 다른 형식은 같은 폴더).
- 구성: 기획 수치 정리 v2, 왜 대구·가설·검증, Backup 7장 글, 원자료 CSV 부록. 원자료 CSV는 표가 길어 따로도 보낼 수 있게 CSV 파일도 유지.
- 포지셔닝 맵은 mermaid 대신 그림(svg)으로 변환해 PDF에 넣음.
- 이동은 별도 PR(`rename/발표: 기획 근거 자료 5개를 발표 backup으로 이동`)로 나눔. 이 PR의 PDF는 이동 후 파일 이름을 기준으로 "원본" 표기를 적음.
- 고르지 않은 것: PPTX·카드뉴스 변환(요청 없음).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `presentation/20261215/backup/20261215_planning_evidence_v1.html` | 공유용 근거 자료 (인쇄용 스타일) |
| 추가 | `presentation/20261215/backup/20261215_planning_evidence_v1.pdf` | 위 html을 PDF로 변환 (36쪽, 약 1.4MB) |
| 수정 | `presentation/README.md` | 발표 목록 행 갱신 |
| 추가 | `logs/conversations/20261215_planning_evidence_pdf.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 변환 후 서식 기호 잔존 | html 본문에서 `**`, 백틱, 표 구분선 검색 | 통과 (없음) |
| PDF 쪽 수 | 파일 구조 확인 | 36쪽 |
| PDF 화면 확인(포지셔닝 맵 그림, 표 폭, 쪽 나눔) | 직접 열어 보지 못함 | 미확인 |
| 개인 경로·계정 문자열 | html에서 검색 | 통과 (없음) |
