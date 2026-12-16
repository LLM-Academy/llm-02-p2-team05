# 제품 사진 전체 보이게 (확대 잘림 수정)

- 날짜: 2026-12-16
- 담당: 저장소 작업자
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/optical-photo-contain` / PR 번호는 열린 뒤 기입 [확인 필요]

## 요청
- 카테고리 제품 목록에서 일부 제품 사진이 확대되어 잘려 보임. 확대하지 말고 사진 전체가 보이게 해 달라는 요청.

## 결정
- 원인: `apps/optical/css/preview.css`의 `img.art { object-fit: cover; }`가 `apps/optical/css/mall.css`의 `img.art { object-fit: contain; }`를 뒤에서 덮어씀. 사진이 2:1 칸을 꽉 채우도록 잘려서 확대돼 보였음.
- 고친 방법: `preview.css`에서 `object-fit`을 `contain`으로 바꿈. 사진 전체가 칸 안에 들어가고 잘리지 않음.
- 고려했지만 고르지 않은 것: 사진 칸 비율(2:1)을 바꾸는 방법. 사진마다 비율이 달라서 칸 비율을 바꿔도 잘리거나 여백이 생김.
- `preview.css`는 `apps/optical/index.html`에서만 불러옴 (저장소 안에서 직접 확인함). 다른 앱에는 영향 없음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/optical/css/preview.css` | `img.art`의 `object-fit`을 `cover`에서 `contain`으로 (한 줄) |
| 추가 | `logs/conversations/20261216_optical_photo_contain.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 적용된 규칙 | 로컬 서버 `?demo#items`에서 사진 요소의 계산된 `object-fit` 확인 | 통과: `contain` |
| 긴 사진이 잘리지 않음 | 세로로 긴 테스트 사진(400×800)을 브라우저 화면에만 넣고 스크린샷 확인 (저장 안 함) | 통과: 사진 전체가 칸 안에 보임 |
| 실제 제품 사진 | 데모 제품은 그림만 있어 실제 사진 없음 | 미확인 |
| 배포 사이트 | 병합 후 확인 필요 | 미확인 |

## 남은 일
- 병합 후 배포 사이트에서 "오벌 반무테 티타늄 안경" 같은 사진이 전체로 보이는지 확인 `[확인 필요]`.
- 사진 칸 비율(2:1)과 사진 여백은 그대로 둠. 여백 모양이 어색하면 따로 결정 `[결정 필요]`.

## 출처
- 원인 위치: `apps/optical/css/preview.css` 7행, `apps/optical/css/mall.css` 951행 (직접 확인함)
- 확인 화면: 로컬 서버 `http://127.0.0.1:5174/?demo#items` (직접 확인함)
