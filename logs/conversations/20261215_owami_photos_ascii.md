# 오와미 한글 폴더 사진 57장 영문 경로 처리

- 날짜: 2026-12-15
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/owami-photos-ascii-path` / [미확인] (PR 전)

## 요청
- 한글 폴더명 때문에 Storage에 올라가지 못한 오와미 사진을 처리해 달라고 요청.

## 결정
- 실제로 빠진 사진은 58장이 아니라 57장(오와미). 나머지 1장은 프로젝트 프로덕트의 GIF이고, `product-photos` 상자가 GIF를 받지 않아 이번에는 건드리지 않음.
- 한글이 든 폴더 이름은 끝 6자리 id만 남긴 `p_<id>`로 바꿔 올림 (`owm/akari-아카리-등불-f84eb4/01.jpg` → `owm/p_f84eb4/01.jpg`).
- 원본 폴더가 이 PC에 없어서, 시드 JSON의 `source_url`(공식몰)에서 57장을 다시 받음(13.6MB, 이미지 확장자 확인).
- 파일 업로드는 비밀 키가 필요해서 사용자가 직접 실행. 키는 저장소와 대화에 적지 않음.
- DB 경로 변경 SQL은 새 경로의 파일이 실제로 있는 행만 바꾸도록 해서, 올리기 전에 실행해도 아무것도 바뀌지 않게 함.
- 고르지 않은 대안: 한글 경로를 그대로 두고 화면에서 숨기기(사진이 계속 안 보임).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/sql/demo/upload_demo_photos.py` | 한글 폴더명을 `p_<id>` 영문 경로로 바꿔 올림 |
| 추가 | `apps/server/sql/demo/owami_photos_ascii_v1.sql` | DB `image_url`을 영문 경로로 변경(파일이 있는 행만) |
| 수정 | `apps/server/sql/demo/README.md` | 위 처리 설명 한 줄 |
| 수정 | `docs/spec/20261215_db_data_build_v1.md` | 결과 반영, 해결된 항목 정리 |

## 검증 결과
- 업로드 후 `product-photos`에 `demo/images/owm/p_*` 파일 57개 확인.
- SQL 실행으로 57행 갱신, 한글이 남은 경로 0개.
- 새 경로 샘플 14장 HTTP 200(png·jpg). 57장 전체 확인은 하지 않음 `[미확인]`.
- 파일이 없는 행 1개(GIF)만 남음.

## 남은 일
- 프로젝트 프로덕트 GIF 1장: 상자가 GIF를 받지 않음. JPG/PNG로 변환해 올리거나 상자 설정을 바꿔야 함.
- `dalion_photos_v2.sql`은 쓰지 않아 커밋하지 않음.
