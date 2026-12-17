# Dalion 사진 연결 SQL v2 (옛 worktree에서 옮겨 올림)

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/db-dalion-photos-v2` / #(PR 번호는 열린 뒤 확인)

## 요청
- 로컬 브랜치 정리 중, 병합이 끝난 `fix/owami-photos-ascii-path`(PR #305) worktree에 커밋되지 않은 `dalion_photos_v2.sql`이 남아 있음을 찾음.
- "PR로 올려 줘": 새 브랜치로 옮겨 PR로 올림.

## 결정
- 최신 `origin/dev`에서 새 브랜치를 따고 파일을 그대로 복사 (내용 수정 없음).
- 데이터 명세 `docs/spec/20261215_db_data_build_v1.md`가 v1을 실행하라고 적고 있어 v2를 가리키게 한 줄 고침. v1 파일은 기록으로 남겨 둠 (지우지 않음).
- SQL은 실행하지 않음. 사진이 아직 Storage에 없어 실행하면 파일 안의 검사에서 멈춤.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/demo/dalion_photos_v2.sql` | 바뀐 브랜드 id 폴더로 사진 10장 연결 |
| 수정 | `docs/spec/20261215_db_data_build_v1.md` | 실행할 파일을 v2로 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 새 브랜드 id가 DB에 있음, 옛 id는 없음 | Supabase `4sight`에 읽기 SQL | 통과 (새 1, 옛 0) |
| 제품 6개가 새 브랜드 id에 묶여 있음 | 같은 읽기 SQL | 통과 (6) |
| 사진 10장이 `product-photos`에 올라가 있음 | 같은 읽기 SQL | 아직 0장 (실행 전 올려야 함) |
| SQL 실행 | - | 미확인 (실행 안 함) |

## 남은 일
- 사진 10장을 `product-photos/9700cbd1-.../dalion/`에 올린 뒤 SQL 실행.

## 출처
- `apps/server/sql/demo/dalion_photos_v1.sql`, `docs/spec/20261215_db_data_build_v1.md` 43줄 (`db_data_v1_test_brand_accounts`)
