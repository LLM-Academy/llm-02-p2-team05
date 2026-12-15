# 시연 사진 Storage 업로드와 업로드 스크립트 저장소 반영

- 날짜: 2026-12-15
- 담당: 한성지
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/server-demo-photo-upload` / (PR 열면 기입)

## 요청
- 시연 사진 2,857장을 Supabase Storage `product-photos`의 `demo/images/` 아래에 올리는 스크립트를 만들고, 실행해 달라.
- 모든 단계는 사용자 허락을 받고 진행한다.

## 결정
- 업로드 스크립트는 저장소의 `apps/server/sql/demo/upload_demo_photos.py`에 두었다. 시연 시드와 같은 폴더라 찾기 쉽다.
- 저장소 안의 스크립트는 개인 PC 경로를 기본값으로 두지 않는다. 사진 폴더(`--src`)는 실행할 때 지정한다.
- 완료·실패 기록(`done.txt`, `failed.txt`)은 저장소 밖 사용자 홈 폴더(`.eyeon_upload_state`)에 둔다. 저장소에 올리지 않는다.
- 비밀 키(`SUPABASE_SECRET_KEY`)는 파일에 적지 않는다. 실행할 때 PowerShell에 직접 입력한다.
- 실패한 58장은 다시 올리지 않기로 했다. 한글 폴더명 57장과 GIF 1장이다.
  - 고려했지만 고르지 않은 것: (1) 한글 폴더를 영문으로 바꿔 다시 올리기 — 사진 주소 목록도 고쳐야 해서 보류. (2) GIF를 png로 바꿔 올리기 — 보류.
- 도매몰은 `demo/`로 시작하는 사진 주소를 읽지 않으므로, 실패한 사진이 화면에 영향을 주지 않는다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/demo/upload_demo_photos.py` | 사진 업로드 스크립트 (dry-run 지원, 이어 올리기, 5MB 초과 파일 제외) |
| 수정 | `apps/server/sql/demo/README.md` | 스크립트 설명과 업로드 결과(2,799장 성공, 58장 실패 원인) 추가 |
| 추가 | `logs/conversations/20261215_demo_photo_upload.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 스크립트 문법 | `python -m py_compile` | 통과 |
| 올릴 파일 개수 | `--dry-run` | 통과 (2,857장, 200.6MB) |
| 실제 업로드 | 사용자가 PowerShell에서 실행 | 2,799장 성공, 58장 실패 |
| Storage 개수 | `storage.objects`에서 `demo/images/%` 개수 (사용자가 SQL 실행) | 통과 (2799) |
| 샘플 사진 주소 열기 | 브라우저에서 `demo/images/neoteria/lobs-0365ff/01.jpg` | 통과 (사용자가 확인) |
| 실패 58장 원인 | `failed.txt` 집계 | 57장 `InvalidKey` (한글 폴더명), 1장 `invalid_mime_type` (gif) |
| 저장소 버전의 실행 | 저장소 버전으로 실제 업로드 | 미확인 (dry-run만 함) |

## 남은 일
- 실패 58장 처리: 한글 폴더명 57장을 영문으로 바꿔 올릴지, GIF 1장을 png로 바꿀지 `결정 필요`.
- 한글 폴더 거부 원인 확인 `[확인 필요]`: Supabase Storage 문서에서 키 문자 제한을 확인해야 함.
- 저장소 버전 스크립트는 이번에 실제 업로드로 실행하지 않았다.

## 출처
- 로컬 실행 결과: `failed.txt` 집계 (사용자 PC, 저장소 밖), Supabase SQL Editor의 개수 조회 결과 2799.
