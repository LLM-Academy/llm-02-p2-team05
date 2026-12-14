# 시연 시나리오 v1 · 안경 브랜드 대표님 (계정 A)

- 기준일: 2026-12-14
- 용도: 팀 웹 시연 (브랜드 웹)
- 브랜드 웹: https://4sight-eyewear.vercel.app
- 표기: `[가상]` 임의로 정한 값 · 출처 칸에 적은 위치는 저장소 안의 파일 (줄 번호는 적지 않음)

## 1. 기본 정보
- 이름: 김나래 `[가상]`
- 전화번호: 010-5550-0123 `[가상]`
- 이메일: naerae.demo@example.com `[가상]`

## 2. 브랜드 정보

| 항목 | 값 | 출처 |
| --- | --- | --- |
| 브랜드명 (상호) | Dalion | `[가상]` |
| 공장 위치 | 대구 | 4일차 기획안 `docs/plan/service/20261210_day4_plan_v1.md` (대구 안경 공장) |
| 주 고객 | 가볍고 편한 안경을 찾는 30~50대 | `apps/web/templates/demo_data_ko.js` (`factory.brand.customer`) |
| 말투 | 담백하고 믿음이 가는 말투 | `apps/web/templates/demo_data_ko.js` (`factory.brand.tone`) |
| 브랜드 키워드 | 가벼움, 손으로 다듬음, 오래 쓰기 | `[가상]` |

**브랜드 이야기 (상세페이지 앞 문단)**
> 무게는 안경을 고를 때 가장 먼저 잊히고, 쓰고 나서 가장 늦게 불편해지는 것입니다. Dalion은 대구의 작은 공장에서 티타늄 테를 한 개씩 만듭니다. 마지막 연마는 사람 손으로 하고, 얼굴에 올렸을 때 쓰고 있는지 잊을 만큼 가벼운 테를 목표로 합니다. `[가상]`

**카피라이트 한 줄**
> 쓰고 있는 줄 잊을 만큼, 가볍게. `[가상]`

## 3. 제품 정보 (시연 제품 DL-01)

| 항목 | 값 | 출처 |
| --- | --- | --- |
| 제품명 | DL-01 (이전 이름 M-07) | 값은 `apps/web/templates/demo_data_ko.js`의 무영 시연 값을 가져와 임의로 씀. 안경원 웹 화면 `apps/optical/index.html`은 아직 M-07로 표시됨 |
| 색상 | 검정, 은색, 브라운 | `apps/web/templates/demo_data_ko.js` (`product.colors`). 안경원 웹은 검정만 보여 줌 |
| 렌즈 폭 / 브릿지 / 다리 길이 | 48 / 21 / 145 mm | `apps/web/templates/demo_data_ko.js` (`product.size_mm`), 안경원 웹 `index.html` |
| 무게 | 14 g (렌즈 제외) | `apps/web/templates/demo_data_ko.js` (`product.weight_g`). 티타늄 관측 9~21 g (표본 6, 범위로 쓰지 않고 확인용) `docs/research/data/20261211_weight_observations_v3.md` |
| 앞테 소재 | 순티타늄 | `demo_data_ko.js` (`product.materials`). 합금 종류는 업체 확인 원문으로만 씀 `docs/plan/spec.md` 5-1 |
| 다리 소재 | 베타티타늄 | `demo_data_ko.js` (`product.materials`) |
| 코받침 | 실리콘 | `demo_data_ko.js` (`product.materials`) |
| 제작 방식 | 마지막 연마를 손으로 함 | `demo_data_ko.js` (`product.craft_steps`) |
| 최소 주문 수량 | 주문당 30장, 색상 혼합 가능 | `demo_data_ko.js` (`product.supply.moq`) |
| 납기 | 28 영업일 (주문 생산 기준 가상 값) | `demo_data_ko.js` (`product.supply.lead_time_days`), `docs/research/data/20261211_demo_factories_v2.csv` |
| 샘플 | 유료 (샘플 금액 가상 10,000원) | `demo_data_ko.js`, `20261211_demo_factories_v2.csv` (G01 행) |
| 도매가 | 공개하지 않고 "문의"로 표시 | `demo_data_ko.js` (`product.supply.wholesale_price`) |
| 원산지 | 확인 전이라 원산지 문구를 쓰지 않음 (도금 외주가 있음) | `demo_data_ko.js` (`product.origin`). 확인 기준 `docs/plan/spec.md` 5-1 |
| 사진 | 흰 배경, 정면·측면 두 장 (직접 촬영 예정, 생성 이미지 쓰지 않음) | `docs/research/data/20261211_demo_data_v3.md` 3절 |

**제품 특징 (상세페이지 문구 재료)**
- 14 g으로 가벼움 (렌즈 제외)
- 순티타늄 앞테, 실리콘 코받침
- 마지막 연마를 손으로 함
