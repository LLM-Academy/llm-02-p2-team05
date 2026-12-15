# 2026-12-15 웹: 화면 글꼴을 Noto Sans KR로

## 요청 흐름
- 민지: 글꼴·글자 크기가 중구난방이라 통일하고 더 크게 보이면 좋겠다 → 시안(design_options/type_scale, 저장소 밖)으로 크기 A/B, 더 큰 크기, 눈누 글꼴 9개를 보여 줌.
- "글씨체는 바꾸지 말고 글자 크기 키우자" → 크기를 키운 CSS를 만들었으나 커밋 전.
- 최종: "폰트는 바꾸지 말고 크기도 원래대로 두고 폰트는 한다고 해도 noto sans로 해줄래?" → 크기 변경은 모두 되돌리고 글꼴만 Noto Sans KR로.
- 같은 날 화면 조화 시안(design_options/harmony, 모서리·단추·제목 맞춤)도 보여 줬으나 아직 고르지 않음. 이 변경에는 들어 있지 않음.

## 바꾼 것
- `apps/web/css/studio.css`: `--kr`을 "Noto Sans KR", "Pretendard", "Malgun Gothic", sans-serif로. 첫 화면 제목·단추에 직접 적힌 Pretendard 두 곳을 `var(--kr)`로.
- `apps/web/index.html`: 구글 글꼴 주소에 Noto Sans KR(300~800) 추가.
- `apps/web/js/editor.js`: 홍보물 글꼴 "고딕"은 `var(--kr)` 대신 Pretendard로 고정해, 상세페이지·카탈로그 모양이 바뀌지 않게.
- 글자 크기·굵기·색은 그대로.

## 확인
- 화면 글자 Noto Sans KR로 나옴, 크기 17px 그대로. 홍보물 안 글자는 Pretendard·나눔명조 그대로.
- 12개 화면 PC(1440)·휴대폰(390)에서 옆으로 넘치는 곳, 두 줄로 깨지는 짧은 단추 없음.
