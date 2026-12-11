# 안경테 무게 관측표 v1, 12/11

- 작성일: 2026-12-11
- 작성: 소형
- 목적: 시연용 안경 무게 값(`20261211_demo_factories_v1.csv`)이 실제 판매처 기재값 범위 안에 있는지 확인합니다.
- **이 표는 범위를 정하는 근거가 아닙니다.** 판매처 상세 페이지에 적힌 값을 모은 것이고, 소재당 표본이 4~6개입니다. 표본이 적어서 "이 소재는 몇 g이다"라고 쓰지 않습니다.
- 단위: g. 값은 각 판매처 상세 페이지의 "Weight" 또는 "Lightweight" 표기입니다. 측정 조건(렌즈 포함 여부 등)은 페이지마다 다르며 확인하지 못했습니다 `[확인 필요]`.
- 확인 방식: **직접** = 이번 작업에서 페이지를 열어 읽음. **저장소** = 저장소 기록에 있던 값 (이번에 다시 열지 않음).
- 표기: `미상` = 페이지에 없음. `[미검증]` = 관측 없음.

## 분류 기준

| 구분 | 기준 | 값 |
| --- | --- | --- |
| 소재 | 페이지에 적힌 Material | 티타늄, 아세테이트, 스테인리스·메탈, TR90·플라스틱, 실리콘, 나일론 |
| 테 형태 | 페이지에 적힌 Rim | 풀림형(Full rim), 반무테(Semi-rimless·Half), 무테(Rimless), 미상 |
| 무게 표기 | 페이지 표기 그대로 | Weight 또는 Lightweight 라벨 |
| 목표 표본 | 소재당 최소 5개, 형태별 최소 2개 | 현재 소재별 표본 수는 아래 요약 표 참고 |

## 요약 (소재별)

| 소재 | 표본 수 | 관측 범위 (g) | 풀림형 관측 | 시연 값 | 판단 |
| --- | --- | --- | --- | --- | --- |
| 티타늄 | 6 | 9~21 | 9, 10, 17 (3개) | G01 22g, G06 24g | 두 값 모두 관측 최댓값(21g)보다 큼. G01 안쪽 조정 제안 |
| 아세테이트 | 5 | 14~31 | 14, 20, 31 (3개) | G02 31g | 31g는 관측 최댓값과 같음. 충돌 경로용으로 유지 가능 |
| 스테인리스·메탈 | 5 | 10~14 | 11 (1개) | G04 26g | 관측 최댓값보다 약 2배. 낮추기를 제안 |
| TR90·플라스틱 | 4 | 7~14 | 미상 | G03 18g (나일론) | 나일론 관측 없음. 18g는 TR90·플라스틱 최댓값보다 큼 `[미검증]` |
| 실리콘 | 0 | - | - | G05 15g | 관측 없음 `[미검증]` |
| 나일론 | 0 | - | - | G03 18g | 관측 없음 `[미검증]` |

## 전체 표

| 소재 | 테 형태 | 무게 (g) | 판매처 (제품) | 출처 | 확인 방식 | 비고 |
| --- | --- | --- | --- | --- | --- | --- |
| 티타늄 | 풀림형 | 9 | Zenni Pure Titanium Full Rim | https://zennioptical.com/p/pure-titanium-full-rim-frame/5237/523721 | 직접 | Lightweight 표기 |
| 티타늄 | 풀림형 | 10 | Zenni Bendable Memory Flex Titanium Full Rim | https://zennioptical.com/p/bendable-memory-titanium-full-rim-frame/3164/316412 | 직접 | Flex Titanium |
| 티타늄 | 무테 | 10 | Yesglasses e14852 Titanium Rimless | https://www.yesglasses.com/shop/eyeglasses/e14852 | 직접 | 페이지 표기는 Rimless |
| 티타늄 | 미상 | 16 | Zenni 직사각 티타늄 (1393/139311) | https://zennioptical.com/p/mens-titanium-rectangle-eyeglass-frames/1393/139311 | 직접 | 테 형태 미상 |
| 티타늄 | 풀림형 | 17 | Zenni Titanium Browline (1374/137412) | https://zennioptical.com/p/titanium-browline-eyeglass-frames/1374/137412 | 직접 | Lightweight 라벨 |
| 티타늄 (저장소) | 미상 | 20.8 | 클린프로젝트 상품 (AR-30052 안경테) | `docs/research/reference/20261210_competitor_detail_page_merged_v1.html` | 저장소 | 소재 세부 `[확인 필요]` |
| 티타늄 (저장소) | 미상 | 21 | 블루엘리펀트 GOAT silver (합금 테) | `docs/research/reference/20261210_eyewear_detail_page_reference_v1.html` | 저장소 | 합금 테 |
| 티타늄 | 미상 | 5 | Yesglasses e11584 | https://www.yesglasses.com/shop/eyeglasses/e11584 | 직접 | **이상치**. 관측 범위에서 제외하지 않고 표시만 함 |
| 티타늄 | - | 확인 못 함 | JINS Airframe Ultra Light Titanium 078 | https://us.jins.com/products/airframe-ultra-light-titanium-078 | 직접 | "Our Lightest Model Ever"라고만 있고 g 값 없음 |
| 아세테이트 | 풀림형 | 14 | Zenni Acetate Square (44271) | https://www.zennioptical.com/p/acetate-square-eyeglass-frames/44271 | 직접 | 캐시본 (2026-11-24) |
| 아세테이트 | 풀림형 | 20 | Zenni Acetate Round (44284/4428412) | https://www.zennioptical.com/p/acetate-round-eyeglass-frames/44284/4428412 | 직접 | 가벼움 라벨 |
| 아세테이트 | 풀림형 | 31 | Zenni Men's Full Rim Acetate Rectangle (1064/106415) | https://www.zennioptical.com/p/mens-fullrim-acetate-plastic-rectangle-eyeglass-frames/1064/106415 | 직접 | 관측 최댓값 |
| 아세테이트 | 미상 | 15 | Julbo Brooklyn | https://www.julbo.com/en_wo/optics/brooklyn | 직접 | 테 형태 미상 |
| 아세테이트 | 미상 | 20 | Yesglasses e10563 | https://www.yesglasses.com/shop/eyeglasses/e10563 | 직접 | 테 형태 미상 |
| 스테인리스 | 풀림형 | 11 | Zenni Stainless Steel Full Rim Spring Hinge (3207/320712) | https://www.zennioptical.com/p/stainless-steel-full-rim-frame-with-spring-hinge/3207/320712 | 직접 | 풀림형 유일 관측 |
| 스테인리스 | 무테 | 13 | Zenni Rimless Stainless Steel (32127) | https://zennioptical.com/p/rimless-stainless-steel-eyeglass-frames/32127 | 직접 | 무테 |
| 메탈 | 미상 | 14 | Yesglasses e14237 (옥타곤 메탈) | https://www.yesglasses.com/shop/eyeglasses/e14237 | 직접 | 테 형태 미상 |
| 메탈 | 미상 | 14 | Yesglasses e14225 (옥타곤 메탈) | https://www.yesglasses.com/shop/eyeglasses/e14225 | 직접 | e14237과 설명이 같음. 중복 가능성 `[확인 필요]` |
| 메탈 (메모리 합금) | 미상 | 10 | Yesglasses e11661 | https://www.yesglasses.com/shop/eyeglasses/e11661 | 직접 | 메모리 합금 |
| TR90 | 미상 | 14 | Yesglasses e12380 | https://www.yesglasses.com/shop/eyeglasses/e12380 | 직접 | 테 형태 미상 |
| TR90 + 티타늄 다리 | 미상 | 7 | Yesglasses e15715 | https://www.yesglasses.com/shop/eyeglasses/e15715 | 직접 | 다리만 티타늄. 이상치 가능성 |
| 마그네슘 합금 + 티타늄 | 미상 | 6 | Yesglasses e14176 | https://www.yesglasses.com/shop/eyeglasses/e14176 | 직접 | 소재가 TR90이 아님. 참고만 |
| 플라스틱 | 미상 | 11 | Yesglasses e12169 | https://www.yesglasses.com/shop/eyeglasses/e12169 | 직접 | 소재 세부 미상 |
| 플라스틱 | 미상 | 11 | Yesglasses e12189 | https://www.yesglasses.com/shop/eyeglasses/e12189 | 직접 | 테 형태 미상 |
| 실리콘 | - | 없음 | - | - | - | 3회 검색, 관측 없음 `[미검증]` |
| 나일론 | - | 없음 | - | - | - | 관측 없음 `[미검증]` |

## 기준 참고 (무게 없이 쓰는 기준)
- 가벼운 안경 기준: 렌즈 없이 약 20g 미만 (Warby Parker, https://www.warbyparker.com/learn/lightest-eyeglass-frames, 직접 확인). 이것은 "가볍다"는 소비자 기준이지 소재 범위가 아닙니다.
- 아세테이트가 금속이나 TR-90보다 무겁다는 서술 (같은 페이지, 직접 확인). 위 표의 아세테이트 값(14~31g)이 금속(10~14g), TR90(7~14g)보다 높은 경향과 맞습니다. 표본이 적어 단정하지 않습니다.

## 한계
- 소재별 표본이 4~6개입니다. 실리콘과 나일론은 0개입니다.
- 렌즈 포함 여부와 측정 방법은 페이지마다 확인하지 못했습니다.
- 대부분 해외 판매처(Zenni, Yesglasses, Julbo)입니다. 국내 공장 제품 무게는 확인하지 못했습니다 `[확인 필요]`.
- 테 형태가 미상인 행이 많습니다. 형태별 비교는 아직 할 수 없습니다.

## 다음 조사
1. 실리콘 테 2개 이상 (소재 필터나 "silicone frame" 검색을 판매처 안에서 확인)
2. 나일론 테 2개 이상
3. 풀림형 메탈 3개 이상 (목표: 메탈 풀림형 표본 확보)
4. 국내 판매처 또는 공장 제품 무게 2개 이상
