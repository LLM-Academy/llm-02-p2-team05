# 카탈로그 레이아웃 틀 5종 (4면·8면)

- 날짜: 2026-12-11
- 담당: 팀원 (Claude Code 로컬)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/web-catalog-layouts` / 이 PR

## 요청
- 안경 제품 카탈로그 테스트 시안을 만들어 달라는 요청이 이어졌습니다. 레이아웃은 4면(한 면)과 8면(양면) 두 구성입니다.
- 디자인 5종은 서로 글씨체와 구조가 달라야 합니다. 색만 바꾼 것은 안 됩니다.
- 내용이 없는 레이아웃은 HTML 파일로 따로 만들어 달라고 했습니다.
- 모델 착용 정면 사진은 쓰지 말라고 했습니다.
- 이번 PR은 내용을 비운 틀 10개만 올립니다. 시안 PNG와 저장소 시연 값(무영 M-07)을 넣은 파일은 올리지 않았습니다.

## 결정
- 저장 위치: `apps/web/templates/catalog/`. 같은 대분류(`apps/web/templates/`, 홍보물 틀)에 두었습니다. `mockups/`는 상세페이지 시안 폴더라서 섞지 않았습니다.
- 파일명: 디자인 글자(`a_`~`e_`)와 면 수(`_4p`, `_8p`)를 붙였습니다. `mockups/`의 `a_gallery.html` 방식을 따랐습니다.
- 글씨체는 디자인마다 다르게 했습니다 (Arial, Impact, 바탕체·Georgia, Consolas). 구조도 다르게 했습니다 (프레임 그리드, 둥근 카드와 번호 목록, 치수선 프레임, 아치와 원형 프레임, 인덱스 타일).
- 4면은 앞면 한 장(1200×849), 8면은 앞·뒷면 두 장입니다.
- 사진은 넣지 않고 점선 칸으로 두었습니다. 타사 사진과 실존 인물 사진은 저작권과 초상권을 확인할 수 없어 쓰지 않았습니다.
- 고르지 않은 것: 저장소 시연 값을 넣은 버전은 이 PR에 넣지 않았습니다. 지어낸 값이라 틀과 섞이면 헷갈리기 때문입니다.
- 고르지 않은 것: `docs/`에 넣는 방안. 구현 틀로 쓸 가능성이 있어 `apps/web/templates/`에 두었습니다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/web/templates/catalog/a_swiss_mono_4p.html` | A 디자인, 4면 틀 |
| 추가 | `apps/web/templates/catalog/a_swiss_mono_8p.html` | A 디자인, 8면 틀 |
| 추가 | `apps/web/templates/catalog/b_cobalt_pop_4p.html` | B 디자인, 4면 틀 |
| 추가 | `apps/web/templates/catalog/b_cobalt_pop_8p.html` | B 디자인, 8면 틀 |
| 추가 | `apps/web/templates/catalog/c_night_spec_4p.html` | C 디자인, 4면 틀 |
| 추가 | `apps/web/templates/catalog/c_night_spec_8p.html` | C 디자인, 8면 틀 |
| 추가 | `apps/web/templates/catalog/d_wear_story_4p.html` | D 디자인, 4면 틀 |
| 추가 | `apps/web/templates/catalog/d_wear_story_8p.html` | D 디자인, 8면 틀 |
| 추가 | `apps/web/templates/catalog/e_terra_index_4p.html` | E 디자인, 4면 틀 |
| 추가 | `apps/web/templates/catalog/e_terra_index_8p.html` | E 디자인, 8면 틀 |
| 수정 | `apps/web/templates/README.md` | 하위 폴더 `catalog/` 표 줄과 "카탈로그 틀" 절 추가 |
| 수정 | `README.md` | 폴더 구조 트리에 `catalog/` 추가, 실행 안내에 카탈로그 틀 한 줄 추가 |
| 추가 | `logs/conversations/20261211_catalog_layout_templates.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 10개 파일 렌더링 | 헤드리스 Edge로 1200px 폭 PNG 생성 | 통과 (10개 모두 생성) |
| A 8면, B 4면, D 4면 화면 확인 | PNG를 눈으로 확인 | 통과. D 4면은 표지 글씨 대비를 고친 뒤 다시 보지 않았습니다 (`D 4면` 재확인 미확인) |
| A 4면, B 8면, C 4·8면, D 8면, E 4·8면 화면 확인 | PNG 육안 확인 | 미확인 |
| 저장소 시연 값·실제 사진 없음 | 파일 내 `MUYEONG`, `무영` 검색 | 통과 (검색 결과 없음) |
| 외부 리소스 없음 | 파일 내 `http`, 외부 이미지 검색 | 미확인 |

## 남은 일
- 미확인 항목의 화면 확인.
- 디자인 5종 중 어느 방향으로 다듬을지 결정 (`결정 필요`).
- 틀에 값을 넣는 방식(데이터 키, 시연 값 연결)은 틀 구조가 정해진 뒤 정합니다 (`결정 필요`).
- 제품 사진과 모델 착용 사진은 팀이 권리 있는 사진을 주면 칸에 넣습니다 (`[확인 필요]`).

## 출처
- 시연 브랜드·제품 값은 저장소 `docs/plan/spec.md` 5-1과 `docs/research/data/20261209_data_sources_v1.md` D38에서 확인했습니다. 이 PR에는 넣지 않았습니다.
