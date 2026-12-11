# 가상 모델 6명 기획안 v1

2026-12-11 · 착용샷에 쓸 모델을 만드는 방법입니다. 화면 시안은 [모델 예시안](20261211_model_gallery_v1.html), 착용샷 전체 흐름은 [에이전트 구조 설계서](20261211_agent_architecture_v1.md) 6-5절에 있습니다.

## 1. 한눈에 보기

**모델 6명을 우리가 미리 한 번만 만들어 저장합니다.** 대표님은 고르기만 하고, 그때마다 AI는 안경만 씌웁니다.

![모델 만들기 구조도: 인물표, 얼굴 후보, 대표 사진, 포즈 사진, 검수, 저장 순서로 미리 만들고 대표님이 고르면 안경만 씌움](images/model_make_v1.svg)

| | |
| --- | --- |
| **만들 것** | 모델 6명 × 포즈 4개 = **사진 24장** |
| **만드는 AI** | 나노바나나 3. 얼굴을 유지하며 포즈를 바꿀 수 있음 |
| **배경** | 처음에는 **밝은 스튜디오 하나**. 나머지 3개는 나중에 `[결정 필요]` |
| **값** | 약 **2달러** (3절) |

미리 만들면 좋은 점은 세 가지입니다.

- 이상한 사진을 **우리가 먼저 걸러 낼** 수 있습니다.
- 대표님이 기다리는 시간이 줄어듭니다.
- 착용샷 한 번 값이 약 0.14달러에서 **약 0.11달러**로 줄어듭니다.

## 2. 모델 6명

여성 3명, 남성 3명입니다. 안경은 얼굴형에 따라 달라 보여 **얼굴형을 서로 다르게** 잡았습니다. 어느 판매처에 어울리는지는 `[가설]`입니다.

| 번호 | 이름 | 나이·성별 | 얼굴형 | 머리 | 옷 | 느낌 | 어울리는 판매처 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **모던 단발** | 20대 여성 | 갸름함 | 검은 단발, 귀 뒤로 넘김 | 검정 니트 | 세련됨 | 패션몰 |
| 2 | **산뜻한 짧은 머리** | 20대 남성 | 둥근형 | 짧은 갈색 머리 | 베이지 셔츠 | 깔끔함 | 패션몰, 종합몰 |
| 3 | **부드러운 긴 머리** | 30대 여성 | 달걀형 | 긴 갈색 머리, 한쪽 귀가 보임 | 크림색 니트 | 편안함 | 패션몰, 종합몰 |
| 4 | **단정한 직장인** | 30대 남성 | 각진형 | 옆 가르마 검은 머리 | 남색 재킷 | 믿음직함 | 안경 전문, 종합몰 |
| 5 | **차분한 묶음 머리** | 40대 여성 | 하트형 | 뒤로 묶은 머리 | 연녹색 셔츠 | 따뜻함 | 안경 전문, 종합몰 |
| 6 | **멋진 은발** | 60대 남성 | 긴형 | 짧은 은발 | 회색 재킷 | 여유 있음 | 안경 전문 |

**포즈 4개 (모두 같은 순서로 만듭니다)**

| 포즈 | 얼굴 방향 | 조심할 점 |
| --- | --- | --- |
| 정면 | 카메라를 봄 | 대표 사진. 다른 포즈의 기준 |
| 고개 기울이기 | 10도쯤 기울임 | 눈이 머리카락에 가리지 않게 |
| 턱 괴기 | 정면에 가깝게 | **손이 눈과 광대 위로 올라오지 않게** |
| 살짝 옆 | 25도쯤 돌림 | 귀가 보이게. 안경 45도 사진이 있을 때만 씀 `[가설]` |

## 3. 만드는 순서

| 순서 | 할 일 | 장수 | 누가 |
| --- | --- | --- | --- |
| 1 | 2절 인물표를 확정 | | 팀 |
| 2 | 사람마다 정면 얼굴 후보를 4장씩 만듦 | 24장 | 나노바나나 |
| 3 | 4장 가운데 1장을 **대표 사진**으로 고름 | | 팀 |
| 4 | 대표 사진을 보여 주며 나머지 포즈 3개를 2장씩 만들고 1장을 고름 | 36장 | 나노바나나, 팀 |
| 5 | 4절 표로 검수. 걸리면 다시 만듦 | | 팀 |
| 6 | 저장하고 화면에 연결 | 24장 | 팀 |

**값 계산:** 1K 한 장 0.0336달러([값](https://ai.google.dev/gemini-api/docs/pricing), 2026-12-11 확인) × (얼굴 24장 + 포즈 36장) ≈ **2달러**. 검수에 걸려 다시 만들면 조금 더 듭니다.

**API 키가 없어도 시작할 수 있습니다.** [Gemini 웹](https://gemini.google.com)에서 사람이 직접 만들면 됩니다. Google 계정으로 로그인해야 하고, 나노바나나 3은 [18살부터](https://support.google.com/gemini/answer/14286560) 쓸 수 있습니다. 무료 계정으로 하루에 몇 장까지 되는지, 눈에 보이는 표시가 붙는지는 `[확인 필요]`입니다.

**1번 모델 하나로 먼저 시험합니다.** 정면 사진에 안경을 씌워 봐서 괜찮으면 나머지 5명을 만듭니다.

## 4. 통과 기준

| 볼 것 | 통과 | 걸리면 |
| --- | --- | --- |
| 안경 | 안경을 쓰고 있지 않음 | 다시 |
| 눈과 코 | 두 눈과 콧대가 모두 잘 보임 | 다시 |
| 귀 | 안경다리가 걸릴 귀가 한쪽 이상 보임 | 다시 |
| 손 | 손가락 모양이 자연스럽고 눈을 가리지 않음 | 다시 |
| 같은 사람 | 포즈 4장이 같은 사람으로 보임 | 대표 사진을 다시 보여 주고 만듦 |
| 실제 사람 | 아는 연예인이나 실제 사람과 닮지 않음 | 버림 |
| 로고와 글자 | 옷과 배경에 없음 | 다시 |

## 5. AI에게 줄 지시문

괄호만 바꿔 씁니다. 영어가 더 잘 되는지는 `[확인 필요]`라 1번 모델로 한국어와 비교합니다.

**① 얼굴 후보 만들기**

```text
Photorealistic studio portrait of a fictional Korean [woman] in [her 20s].
[slim] face shape, [black bob hair tucked behind both ears], wearing a [plain black knit].
Head and shoulders, facing the camera, calm expression, eyes open.
No glasses. Both eyes, the nose bridge and both ears are clearly visible.
Soft even light, plain light warm-gray background, natural skin texture.
Not resembling any real person. No jewelry, logo or text. Vertical 3:4.
```

**② 포즈 바꾸기 (대표 사진을 함께 넣음)**

```text
Use the attached photo as the reference. Keep exactly the same person:
same face, hairstyle, clothes, background and lighting.
Change only the pose: [resting the chin lightly on one hand, fingers below the cheekbones].
No glasses. Both eyes and the nose bridge stay fully visible. Vertical 3:4.
```

**사람마다 바꿔 넣을 말**

| 번호 | 사람 | 얼굴형 | 머리 | 옷 |
| --- | --- | --- | --- | --- |
| 1 | woman in her 20s | slim | black bob hair tucked behind both ears | plain black knit |
| 2 | man in his 20s | round | short dark-brown hair | plain beige shirt |
| 3 | woman in her 30s | oval | long brown hair, one side tucked behind the ear | cream knit |
| 4 | man in his 30s | square | black side-parted short hair | navy jacket over a white T-shirt |
| 5 | woman in her 40s | heart-shaped | dark-brown hair tied back | sage-green shirt |
| 6 | man in his 60s | long | short silver hair | charcoal jacket over a white T-shirt |

3번 모델은 한쪽 귀만 보이므로 ①의 `both ears`를 `one ear`로 바꿉니다.

**포즈마다 바꿔 넣을 말**

| 포즈 | 넣을 말 |
| --- | --- |
| 고개 기울이기 | tilting the head about 10 degrees |
| 턱 괴기 | resting the chin lightly on one hand, fingers below the cheekbones |
| 살짝 옆 | turning the face about 25 degrees to the left, the near ear visible |

## 6. 저장과 사용

- **위치:** 코드를 만들 때 `apps/web/assets/models/` `[결정 필요]`
- **파일 이름:** `model_1_front.png`, `model_1_tilt.png`, `model_1_chin.png`, `model_1_turn.png`
- **함께 적어 둘 것:** 만든 날, 쓴 AI 이름, 쓴 지시문. 나중에 같은 방식으로 다시 만들 수 있습니다.
- **착용샷을 만들 때:** 고른 모델 사진 1장 + 안경 사진 → 나노바나나 1장, FASHN 1장
- 마땅한 모델이 없을 때 대표님이 새 모델을 만드는 기능은 나중으로 미룹니다.

## 7. 팀이 정할 것

- [ ] 2절의 인물 6명 `[결정 필요]`
- [ ] 배경을 처음에 하나만 쓸지. 제안: 하나 `[결정 필요]`
- [ ] 누가 만들지: Gemini 웹에서 직접, 또는 API 키를 받아서 `[결정 필요]`
