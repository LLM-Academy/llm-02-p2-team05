# Dalion 제품 사진 9장 저장소 추가

- 날짜: 2026-12-14
- 담당: 안경원 웹·시나리오 담당 (작성은 Claude Code)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/web-dalion-product-images` / (PR 생성 후 기입)

## 요청
- 제품 사진 폴더(Dalion 제품샷)의 사진을 DL-01~DL-06 이름으로 바꿔 저장소에 올리기.
- 처음에는 직접 찍은 사진이라고 답해서 올렸지만, 이후 GPT로 생성한 이미지라고 정정함 (정정 내용은 아래 "정정" 참고).

## 정정 (2026-12-14)
- 올린 9장은 **GPT로 생성한 이미지**입니다. 처음 커밋 메시지와 이 기록에 "직접 촬영"이라고 적은 것은 틀린 내용입니다.
- 팀 결정: 생성 이미지를 사용하기로 함 (2026-12-14 회의, 소형 님 결정 전 팀 확인 완료 `[확인 필요]` 기록 대상). 이 결정에 따라 이미지 9장을 유지함.

## 결정
- 이름 변환: 예전 이름 M-03, M-07, M-11, M-15, M-21, M-30을 DL-02, DL-01, DL-03, DL-04, DL-05, DL-06으로 바꿈.
- DL-05 정면: `정면 대칭의 블랙 타원형 안경-8`을 쓰고, `M-21 정면 타원형 안경-6`은 올리지 않음 (사용자 확인).
- DL-01 정면: 아직 없음. 나중에 따로 올림.
- 위치 정보: 사진에 EXIF와 위치 정보가 없어서 지우는 작업은 하지 않음.
- 고려했지만 고르지 않은 것: 시연 이미지 폴더의 `samples/` PDF 15개 (다른 회사 서류, 계좌 정보 가능성, 저장소 공개 상태). 이번 PR에 넣지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/web/assets/products/dalion/dl01_side.png` | DL-01 측면 |
| 추가 | `apps/web/assets/products/dalion/dl02_front.png` | DL-02 정면 |
| 추가 | `apps/web/assets/products/dalion/dl03_front.png` | DL-03 정면 |
| 추가 | `apps/web/assets/products/dalion/dl03_side.png` | DL-03 측면 |
| 추가 | `apps/web/assets/products/dalion/dl04_front.png` | DL-04 정면 |
| 추가 | `apps/web/assets/products/dalion/dl04_side.png` | DL-04 측면 |
| 추가 | `apps/web/assets/products/dalion/dl05_front.png` | DL-05 정면 |
| 추가 | `apps/web/assets/products/dalion/dl05_side.png` | DL-05 측면 |
| 추가 | `apps/web/assets/products/dalion/dl06_front.png` | DL-06 정면 |
| 추가 | `apps/web/assets/products/dalion/dl06_side.png` | DL-06 측면 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 사진 9장 복사 | `ls`로 파일 목록 확인 | 통과 |
| 위치 정보 없음 | PIL로 EXIF와 GPS 확인 | 통과 (없음) |
| 웹 화면에 표시 | 아직 연결하지 않음 | 미확인 |

## 남은 일
- DL-01 정면 사진 추가 `결정 필요` (촬영 후 올림)
- 제품 사진을 웹 화면에 연결 (별도 작업, 승인 필요)
- 시연 이미지 폴더의 상세페이지·카탈로그 JPG, 테크팩 PDF 위치 `결정 필요`

## 출처
- 사용자가 직접 찍은 사진 (폴더 `Dalion 제품샷`)
