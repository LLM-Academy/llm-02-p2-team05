# 개발 로그: PR별 변경 내용

- 날짜별 요약: [dev_log.md](dev_log.md)
- 작업 PR이 `dev`에 병합되면 `.github/workflows/dev-log.yml`이 자동으로 덧붙입니다. 손으로 고치지 않습니다.
- PR 본문의 "변경 내용"과 "수용 기준 검증"의 `미확인` 행을 옮긴 것입니다. 작성 당시 설명이며 다시 검증하지 않았습니다.

## 2026-12-08

### [#1](https://github.com/LLM-Academy/llm-02-p2-team05/pull/1) chore/설정: PR 소식을 Slack 하루 스레드로 알림

- `so-jung0729` · `chore/config-pr-slack-notify` → `dev` · 12:03 병합 · 파일 5개 · +174 −2
- 대화 기록: [20261208_pr_slack_notify.md](conversations/20261208_pr_slack_notify.md)
- 변경 내용

    **무엇을 바꿨나**
    PR을 열거나(리뷰 준비 완료 포함) 병합·닫으면 Slack `실전프로젝트-5조` 채널의 "📋 MM/DD PR 스레드"에 답글로 알리는 워크플로(`pr-slack-notify.yml`)를 추가했습니다. 채널에는 하루에 메시지 1개만 올라옵니다.

    **왜 바꿨나**
    `docs/git-convention.md`의 `결정 필요` 항목(Slack 알림)을 정했습니다. PR마다 채널 메시지가 생기면 팀 대화가 묻혀서, 하루 스레드 하나에 모으는 방식을 골랐습니다. GitHub 앱과 Incoming Webhook은 정해 둔 메시지 아래로 답글을 달 수 없어 고르지 않았습니다.
- 미확인
    - | 6 | 병합하면 같은 날 스레드에 "병합됨" 답글이 달린다 | 병합 후 확인 | 미확인 |

### [#2](https://github.com/LLM-Academy/llm-02-p2-team05/pull/2) fix/설정: Slack PR 알림 부모 중복 수정, 답글 TREAGENT 형식

- `so-jung0729` · `fix/config-slack-thread-message` → `dev` · 12:18 병합 · 파일 3개 · +100 −22
- 대화 기록: [20261208_slack_thread_message.md](conversations/20261208_slack_thread_message.md)
- 변경 내용

    **무엇을 바꿨나**
    Slack PR 알림에서 하루 부모 메시지가 이벤트마다 새로 생기던 버그를 고쳤습니다. 부모 메시지는 안내 문장으로, 답글은 TREAGENT 알림 형식으로 바꿨고, PR 링크 미리보기(본문 펼침)를 껐습니다.

    **왜 바꿨나**
    PR #1을 열고 병합했을 때 부모 메시지(`📋 12/08 PR 스레드`)가 두 개 생겼습니다. 부모를 글 전체가 같은지로 찾았는데, Slack은 이모지를 `:clipboard:` 같은 이름으로 저장해서 항상 못 찾았습니다 [미검증: 저장된 원문은 직접 보지 못함]. 이제 봇이 쓴 글(`bot_id` 있음) 중 `MM/DD 오늘의 PR`이 들어 있는 것으로 찾고, 여러 개면 먼저 만든 것에 답글을 답니다.

    답글 아래에 PR 본문("이슈 / 해당 없음 / 변경 종류 ...")이 펼쳐져 나와서 `unfurl_links: false`로 껐습니다. 답글 내용은 팀이 익숙한 TREAGENT 형식으로 맞췄습니다. 병합 알림에는 "작업 시작 전에 dev를 받아 가세요"가 들어갑니다.

    ```
    📋 12/08 오늘의 PR
       오늘 올라온 PR은 이 스레드에 모아요. 리뷰 요청이 보이면 확인 부탁드려요 🙏
      └ 👀 리뷰 요청 — sojung님이 PR을 올렸어요.
        feat/웹: 에이전트 대화 화면 추가
        `feat/web-chat-panel` → `dev`
        확인 부탁해요: https://github.com/.../pull/12
      └ ✅ dev 반영 — feat/웹: 에이전트 대화 화면 추가
        pmj님이 dev에 병합했어요. 작업 시작 전에 dev를 받아 가세요.
    ```
- 미확인
    - | 6 | 병합 답글이 실제 Slack에서 이 PR의 리뷰 요청 답글과 같은 부모에 달린다 | 병합 후 확인 | 미확인 |
    - | 7 | 실제 Slack에서 PR 본문 미리보기가 나오지 않는다 (GitHub 앱 미리보기까지 막히는지 [미검증]) | 병합 후 확인 | 미확인 |

### [#3](https://github.com/LLM-Academy/llm-02-p2-team05/pull/3) feat/설정: HTML 자료 Pages 배포와 발표 backup·PPT 내보내기 규칙

- `so-jung0729` · `feat/config-pages-deploy` → `dev` · 12:48 병합 · 파일 10개 · +554 −10
- 대화 기록: [20261208_pages_deploy.md](conversations/20261208_pages_deploy.md)
- 변경 내용

    **무엇을 바꿨나**
    - TREAGENT처럼 `main`의 html을 GitHub Pages로 배포합니다 (`deploy-pages.yml`, `build_site.py`, `exclude.txt`). `backup/` 폴더(어느 위치든)와 `apps/`는 배포하지 않습니다.
    - 발표 자료는 처음부터 `presentation/YYYYMMDD/backup/`에서 만들고, 발표할 최종본만 `git mv`로 날짜 폴더 바로 아래로 올립니다.
    - 발표는 HTML로 만들고(`<section class="slide">`, 16:9), PPT가 필요하면 최종본에서 `html_to_pptx.py`로 내보냅니다.
    - 자동 승격 뒤 Pages 배포를 다시 실행합니다.

    **왜 바꿨나**
    발표를 만드는 과정 파일이 최종본과 섞이지 않게 하고, html 자료를 웹에서 바로 볼 수 있게 하되 과정(backup)은 사이트에 넣지 않기 위해서입니다. 원본을 HTML 하나로 두면 배포와 PPT를 같은 원본에서 만들 수 있습니다.
- 미확인
    - | 7 | 실제 GitHub Pages 배포, 자동 승격 뒤 재배포 | Pages를 켠 뒤 Actions에서 확인 | 미확인 |

### [#4](https://github.com/LLM-Academy/llm-02-p2-team05/pull/4) docs/기획: 주제 발표 피드백 정리와 확정 주제 문서 추가

- `lovechoi527` · `docs/plan-topic-feedback` → `dev` · 15:02 병합 · 파일 3개 · +197 −1
- 대화 기록: [20261208_topic_feedback.md](conversations/20261208_topic_feedback.md)
- 변경 내용

    **무엇을 바꿨나**
    12/8 주제 발표 피드백 정리와 확정 주제 문서(v1)를 `docs/plan/`에 추가했습니다.

    **왜 바꿨나**
    확정 주제, 에이전트 역할, 범위, 협업 업체 확보 일정을 팀이 같은 문서로 보기 위해서입니다. 첨부받은 원본을 내용 수정 없이 그대로 옮겼습니다.
- 미확인
    - | 3 | 문서 안의 사실·수치가 출처와 맞다 | 출처 대조 | 미확인 |

### [#5](https://github.com/LLM-Academy/llm-02-p2-team05/pull/5) docs/리서치: 대구 안경 제조업체 VOC 조사 추가

- `so-jung0729` · `docs/research-daegu-eyewear-voc` → `dev` · 15:07 병합 · 파일 3개 · +141 −1
- 대화 기록: [20261208_daegu_eyewear_voc.md](conversations/20261208_daegu_eyewear_voc.md)
- 변경 내용

    **무엇을 바꿨나**
    대구 안경 제조업체·안경원 VOC를 웹 기사에서 모아 `docs/research/`에 조사 문서로 추가했습니다. VOC 표, 기존 인용 3개의 원 출처, 주제별 어려움, 페르소나 가설 3개 검증, 박람회 홍보물 대행 경쟁 업체 표가 들어 있습니다.

    **왜 바꿨나**
    업체가 직접 한 말이 2차 인용 3개뿐이었고, 그 원 출처도 확인되지 않았습니다. 확인 결과 인용 ①은 매일신문 2025-03-11의 이름 없는 업계 관계자 발언(설문 아님), 인용 ②는 한국안경신문 2021-11-18 자체 설문(안경원 100곳)이었습니다.
- 미확인
    - | 2 | 인용 문구가 원문과 같다 | 가져오기 도구 요약본 기준으로만 확인 | 미확인 |

### [#6](https://github.com/LLM-Academy/llm-02-p2-team05/pull/6) docs/리서치: 대구 안경테 수출 마케팅 밸류체인 맵 v1 추가

- `lovechoi527` · `docs/research-eyewear-export-valuechain` → `dev` · 15:24 병합 · 파일 3개 · +279 −1
- 대화 기록: [20261208_export_marketing_valuechain.md](conversations/20261208_export_marketing_valuechain.md)
- 변경 내용

    **무엇을 바꿨나**
    대구 자체 브랜드 안경테 제조사의 수출 마케팅 구간(소재 정리 → 콘텐츠 제작 → 노출·배포 → 상담·샘플 → 주문·재주문)을 Day 10 강의의 네 층(활동·이해관계자·돈·데이터) 틀로 정리한 밸류체인 맵 v1을 추가했습니다. Mermaid 맵, 병목 2·비용 2·기회 3 마커와 근거, 우선순위, 검증 목록, 출처(S1~S12)가 들어 있습니다.

    **왜 바꿨나**
    확정 주제(수출용 다국어 상세페이지 생성 에이전트)가 밸류체인 어디에 들어가는지 근거와 함께 보이기 위해서입니다. 우선 기회는 "한 번 입력 → 다국어 상세페이지·카탈로그 생성"으로 정리됐습니다.
- 미확인
    - | 3 | Mermaid 맵이 GitHub에서 그려짐 | PR Files changed 화면 | 미확인 |

### [#7](https://github.com/LLM-Academy/llm-02-p2-team05/pull/7) docs/리서치: 페르소나 조사와 상세 프로필 추가

- `pmj1124` · `docs/research-persona` → `dev` · 15:28 병합 · 파일 5개 · +657 −2
- 대화 기록: [20261208_persona.md](conversations/20261208_persona.md)
- 변경 내용

    **무엇을 바꿨나**
    페르소나 3명(제조사 대표, 수출 실무자, 해외 바이어)의 조사 근거와 상세 프로필을 추가하고, 프로필을 HTML로도 정리했습니다.

    **왜 바꿨나**
    화면 기획, 프롬프트, 시연에서 같은 인물을 기준으로 이야기하기 위해서입니다. VOC 조사에 없던 수출 쪽과 해외 바이어 쪽 근거를 보충했습니다.
- 미확인
    - | 3 | 인물 설정이 실제 업체와 맞다 | 업체 인터뷰 필요 | 미확인 |

### [#8](https://github.com/LLM-Academy/llm-02-p2-team05/pull/8) docs/리서치: 페인포인트 정의서 v1 추가

- `lovechoi527` · `docs/research-painpoint` → `dev` · 15:37 병합 · 파일 3개 · +336 −1
- 대화 기록: [20261208_painpoint.md](conversations/20261208_painpoint.md)
- 변경 내용

    **무엇을 바꿨나**
    Day 11 강의 방법으로 페인포인트 정의서 v1을 추가했습니다. VOC 35건 정리(번호·여정 단계·좋음/나쁨), 대표 페르소나(칸마다 VOC 번호), 6단계 여정 지도, 가치사슬(소재 → 제조 → 유통 → 주문 → 판매), 점수 기반 Top 3와 보류 목록을 담았습니다.

    **왜 바꿨나**
    다음 단계(AX 기회, spec)의 입력이 될 문제 정의가 필요해서입니다. Top 3는 P1 강점 정리 못함(45), P2 제작비 지원 의존(24), P3 바이어 판단 근거 부족(24)입니다.
- 미확인
    - | 2 | VOC 표본 20건 사람 재분류 | - | 미확인 |
    - | 3 | Mermaid 그림이 GitHub에서 깨지지 않는다 | GitHub 화면 | 미확인 |

### [#9](https://github.com/LLM-Academy/llm-02-p2-team05/pull/9) docs/리서치: 협업 후보 업체 인벤토리 v1 추가

- `lovechoi527` · `docs/research-partner-inventory` → `dev` · 15:53 병합 · 파일 3개 · +224 −1
- 대화 기록: [20261208_partner_inventory.md](conversations/20261208_partner_inventory.md)
- 변경 내용

    **무엇을 바꿨나**
    협업 후보 업체 인벤토리 v1을 추가했습니다. 기사 속 자체 브랜드 업체 8곳, MIDO 2026 대구공동관 18곳, DIOPS 2026 국내 완제품 업체 67곳을 표로 정리했고, 중복을 빼면 후보는 81곳(대구 소재 확인 21곳)입니다. 칸마다 대구 소재, 자체 브랜드, 수출, 연락 경로, 근거 출처, 상태를 적었고 확인 못 한 칸은 `[확인 필요]`입니다.

    **왜 바꿨나**
    주제 발표 피드백대로 실제 업체 1곳과 함께 진행해야 해서입니다. 12/9~10 연락, 12/11 업체 확정에 쓸 목록입니다. 우선 연락 후보는 팬텀옵티칼, 어반아이웨어, 반도옵티칼, 정스옵티칼입니다.
- 미확인
    - | 3 | 기사 내용이 원문과 맞다 | 웹 가져오기 도구 요약으로만 확인 | 미확인 |

### [#10](https://github.com/LLM-Academy/llm-02-p2-team05/pull/10) docs/리서치: 수출 고객 여정 지도 v1 추가

- `pmj1124` · `docs/research-voc-journey` → `dev` · 16:09 병합 · 파일 4개 · +150 −1
- 대화 기록: [20261208_export_journey.md](conversations/20261208_export_journey.md)
- 변경 내용

    **무엇을 바꿨나**
    페인포인트 정의서의 여섯 단계와 P1~P3에 맞춰, 칸마다 근거 번호를 붙인 수출 고객 여정 지도를 추가했습니다. 대구 업체 25곳의 영문 제품 페이지도 직접 확인했습니다.

    **왜 바꿨나**
    정의서에 `[확인 필요]`로 남은 부분의 근거를 찾기 위해서입니다.

    - P1: 25곳 중 18곳에 영어로 된 특징 설명이 없음. 원인은 아직 모름
    - P2: 수출바우처 자부담은 매출 100억 원 미만 기준 30%. "지원이 끊기면 못 만든다"는 직접 근거는 없음
    - P3: 최소 주문·납기·샘플 조건을 적은 곳이 25곳 중 0곳. 카탈로그는 확인하지 못함
- 미확인
    - | 3 | 25곳 판정이 맞다 | AI가 두 번 확인함 (두 번째에 특징 설명 6→7곳, 무게 1→2곳으로 고침). 사람 확인 필요 | 미확인 |

### [#11](https://github.com/LLM-Academy/llm-02-p2-team05/pull/11) docs/리서치: 숫자 교차검증표 v1 추가와 기획·리서치 문서 수치 수정

- `lovechoi527` · `docs/research-crosscheck` → `dev` · 16:10 병합 · 파일 8개 · +219 −10
- 대화 기록: [20261208_crosscheck.md](conversations/20261208_crosscheck.md)
- 변경 내용

    **무엇을 바꿨나**
    기획·리서치 문서 6개의 숫자를 문서끼리, 그리고 원출처와 대조한 교차검증표를 추가하고, 찾은 불일치 중 3건을 기존 문서에 반영했습니다.

    **왜 바꿨나**
    같은 수치가 문서마다 다른 연도·출처로 적혀 있었습니다. 자체 브랜드 비중 15.7%→20.6%의 비교 연도, 대구 제조업체 약 70%의 "(2024)" 표기와 출처 날짜, DIOPS 2026 참가 135곳(해외 11개사 포함)을 협업 후보 수로 쓴 부분입니다.
- 미확인
    - | 4 | 자체 브랜드 비중 비교 연도 확정 | 진흥원 통계지표조사 원문 | 미확인 |

### [#12](https://github.com/LLM-Academy/llm-02-p2-team05/pull/12) feat/웹: 서비스 소개 index.html 추가와 배포 사이트 구분

- `so-jung0729` · `feat/web-minimal-page` → `dev` · 16:13 병합 · 파일 5개 · +116 −9
- 대화 기록: [20261208_web_minimal_page.md](conversations/20261208_web_minimal_page.md)
- 변경 내용

    **무엇을 바꿨나**
    `apps/web/index.html`에 디자인 없는 서비스 소개 "준비 중" 페이지를 추가하고, README에 사이트 두 개(작업물 모음 = GitHub Pages, 프로젝트 결과 웹페이지 = Vercel)를 구분하는 "배포" 절을 넣었습니다.

    **왜 바꿨나**
    Vercel의 GitHub 조직 연동은 조직 소유자 승인이 필요해 대기 중입니다. 승인 없이 Vercel CLI로 배포하기로 했고, 웹 프레임워크가 아직 정해지지 않아 정적 페이지 한 장으로 배포 경로부터 확인하려고 합니다. README의 Pages 문구("아직 Pages를 켜지 않음")도 실제 상태에 맞게 고쳤습니다.
- 미확인
    - | 4 | Vercel로 배포된다 | - | 미확인 (이 PR 뒤에 진행) |

### [#13](https://github.com/LLM-Academy/llm-02-p2-team05/pull/13) docs/리서치: 대구 안경 VOC 조사 v1 출처 확인 추가

- `seongjihan-19` · `docs/research-voc-source-check` → `dev` · 16:14 병합 · 파일 3개 · +174 −1
- 대화 기록: [20261208_daegu_eyewear_voc_source_check.md](conversations/20261208_daegu_eyewear_voc_source_check.md)
- 변경 내용

    **무엇을 바꿨나**
    대구 안경 VOC 조사 v1의 인용과 수치를 원문 기사와 대조한 출처확인 문서를 추가했습니다.

    **왜 바꿨나**
    v1은 웹 도구가 요약한 본문 기준이라, 핵심 기사 7개와 추가 자료 4개를 원문으로 다시 읽어 v1과 다르게 읽히는 부분(페르소나 ③ 근거, "각 분야 1~2명"의 단위, 인터뷰 업체 규모)을 정리했습니다.
- 미확인
    - | 1 | 인용이 원문과 맞는다 | 결과 문서 3장 (브라우저로 원문 대조, 문서 작성 시) | 미확인 (이 PR 작성자는 다시 확인하지 않음) |

### [#14](https://github.com/LLM-Academy/llm-02-p2-team05/pull/14) docs/리서치: 대구 안경테 산업 전체 밸류체인 맵 v0 추가

- `seongjihan-19` · `docs/research-daegu-eyewear-valuechain` → `dev` · 16:14 병합 · 파일 4개 · +267 −1
- 대화 기록: [20261208_daegu_eyewear_valuechain.md](conversations/20261208_daegu_eyewear_valuechain.md)
- 변경 내용

    **무엇을 바꿨나**
    Day10 「산업 밸류체인 맵핑」 프레임(네 층 + 병목·비용·기회)으로 대구 안경테 산업 전체 밸류체인 맵 v0를 추가하고, 기존 수출 마케팅 밸류체인 맵 v1과 서로 링크했습니다.

    **왜 바꿨나**
    기존 v1은 수출 마케팅 구간 세부를 다루고, 원자재·하청 가공·국내 도매 유통은 `[확인 필요]`로 비어 있었습니다. 이 칸들을 원문 자료(KOTRA MIDO 2027 공고, 2013년 도매 유통 논문, 2011년 안경산업 보고서)로 채운 산업 전체 개요를 별도 문서로 둡니다. 모든 칸에 출처 번호와 확인 수준(A 원문 직접 추출 / B 웹 도구가 읽은 본문 / C 팀 대조 완료)을 붙였고, 금액·비율은 원문에 있는 것만 적었습니다.
- 미확인
    - | 2 | B등급 출처 내용이 원문과 맞는다 | 웹 도구가 기사 본문을 읽어 정리한 내용 기준 | 미확인 |
    - | 4 | Mermaid 그림이 GitHub에서 그려진다 | PR Files changed 미리보기 | 미확인 |
    - | 5 | 강의 4교시 팀 검증(원페이지 대조, 불일치 목록) | 팀 토론 | 미확인 |

### [#15](https://github.com/LLM-Academy/llm-02-p2-team05/pull/15) docs/기획: 상세페이지 구성 규칙과 서비스 명세 v1 추가

- `lovechoi527` · `docs/plan-page-structure-spec` → `dev` · 16:23 병합 · 파일 4개 · +482 −1
- 대화 기록: [20261208_page_structure_spec.md](conversations/20261208_page_structure_spec.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지 구성 규칙 v1(`docs/plan/page_structure.md`)과 서비스 명세 v1(`docs/plan/spec.md`)을 추가했습니다.

    **왜 바꿨나**
    확정 주제의 "7개 섹션 상세페이지"와 에이전트 6개가 문서로 정해져 있지 않아, 카피·검수 기준과 입력·출력·흐름을 한곳에 정리했습니다.
    - 7개 섹션: 첫 화면, 핵심 사양, 디자인과 착용감, 만듦새와 원산지, 브랜드, 거래 조건, 문의 (바이어 읽는 순서 기준)
    - 사이즈 표기: `48-21-145 mm` 한 줄 + 렌즈폭·브릿지·다리 길이 표 (ISO 8624 정의 확인)
    - 원산지: 업체가 기준 충족을 확인한 경우에만 `Made in Korea`
- 미확인
    - | 4 | 대외무역관리규정 현행 조문, ISO 12870 □ 표기 | 원문 확인 | 미확인 (`[확인 필요]`로 표시) |

### [#16](https://github.com/LLM-Academy/llm-02-p2-team05/pull/16) docs/기획: VOC v2와 주제별 기획 보드(페르소나·여정 지도·가치사슬·페인포인트), 서비스 기획 v1 추가

- `so-jung0729` · `docs/research-voc-v2-persona-journey` → `dev` · 16:30 병합 · 파일 16개 · +2627 −1
- 대화 기록: [20261208_voc_v2_persona_journey.md](conversations/20261208_voc_v2_persona_journey.md)
- 변경 내용

    **무엇을 바꿨나**
    VOC를 48건으로 늘려 CSV·HTML로 저장하고, 페르소나·여정 지도·가치사슬·페인포인트를 정리했습니다. 이를 주제별 카드형 "기획 보드" 6페이지로 나누어 서로 연결하고, 여정 지도(감정 곡선)·가치사슬(흐름도)·VOC·페인포인트는 그래프로 그렸습니다. 기획안 링크 대상인 서비스 기획 v1(md·html)도 함께 넣었습니다.

    **왜 바꿨나**
    VOC 24건으로는 원인 묶음을 세우기 부족했고, 기획 산출물이 문서 여러 개에 흩어져 팀원이 한눈에 보기 어려웠습니다. 보드에서 카드를 누르면 근거 VOC와 다른 페이지 카드가 그 자리에서 열립니다.
- 미확인
    - | 8 | 기사 인용이 원문과 같다 | - | 미확인 (V07, V29, V39) |
    - | 9 | 모바일 화면에서 깨지지 않는다 | - | 미확인 |

### [#17](https://github.com/LLM-Academy/llm-02-p2-team05/pull/17) docs/기획: 프로젝트 소개형 README와 README 그림 추가

- `so-jung0729` · `docs/plan-service-definition` → `dev` · 16:33 병합 · 파일 8개 · +336 −51
- 대화 기록: [20261208_service_plan_readme.md](conversations/20261208_service_plan_readme.md)
- 변경 내용

    **무엇을 바꿨나**
    루트 `README.md`를 프로젝트 소개 페이지로 다시 썼고, README에 쓰는 그림 5개를 `docs/images/`에 추가했습니다.
    - 맨 위 바로가기: 우리 웹페이지(Vercel, 준비 중) / 작업물 모음(GitHub Pages) / 진행 상황
    - 대상, 결과물(구성 그림), 이용 흐름(6단계 그림)
    - "지금 개발 중인 것": 일차별 진행표, 영역별 담당·상태, 팀이 정할 것
    - "볼 수 있는 곳": 두 사이트 구분, 작업물 미리보기, 기획 보드·서비스 기획·서비스 명세 링크
    - 폴더 구조·협업 규칙은 맨 아래 접기로 옮김

    **왜 바꿨나**
    README가 규칙 문서에 가까워서, 처음 보는 사람이 무엇을 만드는지, 어디까지 왔는지, 결과물을 어디서 보는지 알기 어려웠습니다. 출처 표는 README에서 빼고 기획·조사 문서에 맡겼습니다.
- 미확인
    - | 3 | GitHub PR 화면에서 README와 그림이 제대로 보인다 | Files changed에서 확인 | 미확인 |
    - | 4 | Pages 링크(작업물 모음, 미리보기, 기획 보드)가 열린다 | - | 미확인 `[확인 필요: Pages 첫 배포 전]` |

### [#18](https://github.com/LLM-Academy/llm-02-p2-team05/pull/18) docs/리서치: 산업 전체 밸류체인 맵 v1 최신 자료 반영과 HTML 추가

- `seongjihan-19` · `docs/research-valuechain-recent-sources` → `dev` · 16:45 병합 · 파일 3개 · +530 −0
- 대화 기록: [20261208_daegu_eyewear_valuechain_v1.md](conversations/20261208_daegu_eyewear_valuechain_v1.md)
- 변경 내용

    **무엇을 바꿨나**
    산업 전체 밸류체인 맵 v0에 최근 자료(2022~2026)를 반영한 v1과, 이를 한 화면(1280×720)으로 옮긴 HTML을 추가했습니다.

    **왜 바꿨나**
    v0의 여러 칸이 2011·2013년 자료에 기대고 있었습니다. 최근 3년(없으면 5년) 자료로 다시 찾아 새 출처 6개(S18~S23)를 넣고, 최근 자료를 찾지 못한 칸은 지우지 않고 `[5년 초과]`로 표시했습니다. 병목 1은 무역협회 조사(해외마케팅·홍보 역량 부족 56.5%, 2026)로 근거를 바꿨고, 기회 3의 데이터 접근 문제는 진흥원 국가별 수출 요약표가 공개되어 있어 해소했습니다.
- 미확인
    - | 6 | 강의 4교시 팀 검증 | 팀 토론 | 미확인 |

### [#19](https://github.com/LLM-Academy/llm-02-p2-team05/pull/19) chore/설정: Vercel 자동 배포(Actions)와 PR 없는 자동 승격

- `so-jung0729` · `chore/config-vercel-deploy` → `dev` · 17:06 병합 · 파일 5개 · +192 −58
- 대화 기록: [20261208_vercel_actions_deploy.md](conversations/20261208_vercel_actions_deploy.md)
- 변경 내용

    **무엇을 바꿨나**
    1. `apps/web/`을 GitHub Actions + Vercel CLI로 배포하는 워크플로(`deploy-vercel.yml`)를 추가했습니다. `dev`로 가는 PR은 미리보기 배포와 주소 댓글, `main`은 운영 배포입니다.
    2. `dev → main` 자동 승격을 PR 없이 fast-forward push로 바꿨습니다.

    **왜 바꿨나**
    - Vercel GitHub 연동은 조직 소유자의 앱 설치 승인이 필요해 막혀 있습니다. Vercel 문서의 CI 방식(`vercel pull` → `vercel build` → `vercel deploy --prebuilt`)으로 승인 없이 자동 배포합니다.
    - 자동 승격이 오늘 두 번 실패했습니다: "GitHub Actions is not permitted to create or approve pull requests". 조직 정책으로 저장소 설정이 잠겨 있어 켤 수 없습니다. 그래서 `main`이 계속 예전 상태이고, Pages 워크플로가 `main`에 없어 작업물 모음 사이트가 404입니다.
    - `main`에 보호 규칙이 없고 `main`이 `dev`의 조상이라 fast-forward push가 가능합니다. 병합 커밋이 없어지므로 "main을 dev에 합치기" 단계도 지웠습니다.
- 미확인
    - | 3 | `gh pr comment --edit-last --create-if-none` 옵션이 있다 | 로컬 `gh` 2.103 도움말 | 통과 (러너 버전은 미확인) |
    - | 4 | PR에서 Vercel 미리보기 주소가 댓글로 달린다 | - | 미확인 (Secrets 미등록) |
    - | 5 | 자동 승격이 PR 없이 `main`을 올린다 | - | 미확인 (`main`에 올라간 뒤 확인) |

### [#29](https://github.com/LLM-Academy/llm-02-p2-team05/pull/29) docs/기획: README를 현재 상태 중심으로 정리하고 데일리 산출물 분류표 추가

- `so-jung0729` · `docs/plan-readme-daily-issues` → `dev` · 17:10 병합 · 파일 4개 · +220 −111
- 대화 기록: [20261208_readme_daily_issues.md](conversations/20261208_readme_daily_issues.md)
- 변경 내용

    **무엇을 바꿨나**
    README를 저장소 현재 상태 중심으로 줄였습니다. 일정·영역 상태는 일차별 이슈(#20~#28)로, 작업물 미리보기는 `docs/README.md`로 옮겼습니다. 데일리 산출물(1일차~최종)마다 다시 쓸 강의 산출물을 정리한 분류표를 추가했습니다.

    **왜 바꿨나**
    README에 기획 설명과 일정 표가 길게 들어가 폴더 구조·실행 방법 같은 현재 상태가 묻혀 있었습니다. 진행 상황은 LMS 제출 단위(일차)로 이슈에서 체크하는 편이 맞아서 옮겼습니다.
- 미확인
    - | 4 | docs/README의 그림·링크가 깨지지 않는다 | GitHub 화면에서 확인 | 미확인 |
    - | 5 | 분류표가 강의 산출물을 빠짐없이 담았다 | 강의 노트 "오늘의 목표와 산출물" 절과 본문 파일 경로 기준, 본문 전체는 읽지 않음 | 미확인 |

### [#31](https://github.com/LLM-Academy/llm-02-p2-team05/pull/31) docs/기획: 발표 피드백 반영·보류·질문 분류표 v1 추가

- `lovechoi527` · `docs/plan-feedback-triage` → `dev` · 17:23 병합 · 파일 3개 · +152 −1
- 대화 기록: [20261208_feedback_triage.md](conversations/20261208_feedback_triage.md)
- 변경 내용

    **무엇을 바꿨나**
    주제 발표 피드백 정리 v1의 1~5장 피드백 26개 항목을 반영 완료 14건, 반영 0건, 보류 10건, 질문 2건으로 나눈 분류표를 추가했습니다. 항목마다 근거 파일과 다음 행동을 적었습니다.

    **왜 바꿨나**
    피드백 중 이미 문서에 들어간 것과 팀 결정이나 확인이 남은 것이 섞여 있어 다음 회의에서 무엇을 정할지 보기 어려웠습니다. 업체 직접 문의는 보류로 두었고, 결과물 범위가 문서마다 다른 점(C5)을 다음 회의 첫 안건으로 제안했습니다.

### [#32](https://github.com/LLM-Academy/llm-02-p2-team05/pull/32) chore/설정: Pages 첫 화면을 결과물/작업 과정 토글로 나누기

- `so-jung0729` · `chore/config-pages-results` → `dev` · 17:35 병합 · 파일 6개 · +161 −22
- 대화 기록: [20261208_pages_results_toggle.md](conversations/20261208_pages_results_toggle.md)
- 변경 내용

    **무엇을 바꿨나**
    GitHub Pages 첫 화면(자동 목차)을 "여기서 시작" 카드와 **결과물 / 작업 과정·근거 자료 토글**로 나눴습니다. 결과물은 `.github/site/results.txt`에 적은 html이고, 이 목록은 하루 끝(18:07 승격 전)에 한 번 정리합니다.

    **왜 바꿨나**
    지금 목차는 html 13개를 폴더별로 모두 같은 무게로 보여 줘서, 팀 결과물(기획 보드·기획안)과 과정·근거 자료가 섞여 있었습니다. 파일을 `backup/`으로 옮기면 결과물 속 링크(보드 → 피드백, 기획안 → 페르소나 프로필)가 깨지고 이동 PR을 따로 내야 해서, 파일은 그대로 두고 목록 파일로 나눴습니다. 결과물이 아닌 html도 배포는 계속됩니다.
- 미확인
    - | 3 | 실제 GitHub Pages에 같은 화면이 나온다 | #30 병합 후 Actions 배포 | 미확인 |

### [#33](https://github.com/LLM-Academy/llm-02-p2-team05/pull/33) chore/설정: main의 첫 승격 병합 커밋을 dev에 반영

- `so-jung0729` · `main` → `dev` · 17:35 병합 · 파일 0개 · +0 −0
- 대화 기록: [20261208_pages_results_toggle.md](conversations/20261208_pages_results_toggle.md)
- 변경 내용

    **무엇을 바꿨나**
    #30(`dev → main` 첫 승격)을 merge commit으로 병합하면서 `main`에만 생긴 병합 커밋을 `dev`로 가져옵니다. 파일 내용 변화는 없습니다.

    **왜 바꿨나**
    자동 승격(`promote-dev-to-main.yml`)은 `main`을 `dev` 위치로 fast-forward합니다. `main`에 `dev`에 없는 커밋이 있으면 push가 거절되어 18:07 승격부터 멈춥니다. 이 PR을 병합하면 `dev`가 `main`을 포함해 승격이 다시 돕니다.

    **병합 방식: Create a merge commit** (squash 하면 `main`의 커밋이 `dev`에 들어오지 않아 문제가 그대로 남습니다.)
- 미확인
    - | 1 | 병합 후 `main`이 `dev`의 조상이다 | `git merge-base --is-ancestor origin/main origin/dev` | 미확인 (병합 전) |
    - | 2 | 다음 자동 승격이 성공한다 | Actions의 승격 실행 기록 | 미확인 |

### [#34](https://github.com/LLM-Academy/llm-02-p2-team05/pull/34) docs/README: 첫 화면·주요 기능·기술 스택 형식으로 다시 쓰기

- `so-jung0729` · `docs/plan-readme-layout` → `dev` · 17:36 병합 · 파일 2개 · +108 −26
- 대화 기록: [20261208_readme_layout.md](conversations/20261208_readme_layout.md)
- 변경 내용

    **무엇을 바꿨나**
    README 첫 화면을 가운데 정렬 제목·한 줄 소개·배지·링크 줄로 바꾸고, 소개 문단, 주요 기능 표(7개), 기술 스택 배지 표를 추가했습니다. 폴더 구조와 협업 규칙은 접어 두었습니다.

    **왜 바꿨나**
    처음 들어온 사람이 서비스가 무엇이고 무엇으로 만드는지 한눈에 보기 어려웠습니다. 다른 프로젝트 README 형식을 참고해 위쪽에 요약을 모았습니다. 정하지 않은 것(MVP 범위, 웹 프레임워크·서버·LLM)은 `[결정 필요]`로 적었습니다.
- 미확인
    - | 3 | 배지 그림이 GitHub에서 나온다 | 이 PR의 Files changed에서 README 보기 | 미확인 |

### [#35](https://github.com/LLM-Academy/llm-02-p2-team05/pull/35) docs/기획: 제출용 기획 요약 v2와 기획 보드 통합 PDF 추가

- `so-jung0729` · `docs/plan-brief-pdf` → `dev` · 17:38 병합 · 파일 5개 · +566 −1
- 대화 기록: [20261208_plan_brief_pdf.md](conversations/20261208_plan_brief_pdf.md)
- 변경 내용

    **무엇을 바꿨나**
    제출용 기획 요약 v2(HTML·PDF 8쪽)와, 기획 보드 7개 페이지를 하나로 합친 PDF(23쪽)를 추가했습니다.

    **왜 바꿨나**
    기획 보드 HTML은 공통 css·js와 다른 페이지 6개가 함께 있어야 보여서 파일 하나로 제출할 수 없습니다. 요약 v2는 무엇을 만드는지(서비스 흐름도, 상세페이지 예시)를 먼저 보여 주고, 근거(VOC 묶음 막대, 여정 감정 곡선, 가치사슬 흐름도, 페인포인트 점수)는 보드의 그래프를 그대로 넣어 뒤에 붙였습니다. 결과물은 다국어, 입력은 브랜드 스토리 기준입니다.
- 미확인
    - | 4 | 예시의 일본어·중국어 문구가 자연스럽다 | 원어민 확인 | 미확인 |

### [#36](https://github.com/LLM-Academy/llm-02-p2-team05/pull/36) docs/기획: 분류표에서 담당 표현 모두 삭제

- `lovechoi527` · `docs/plan-triage-owner-cleanup` → `dev` · 17:40 병합 · 파일 2개 · +32 −4
- 대화 기록: [20261208_feedback_triage_02.md](conversations/20261208_feedback_triage_02.md)
- 변경 내용

    **무엇을 바꿨나**
    발표 피드백 분류표(`docs/plan/feedback_triage_v1.md`)에 남아 있던 "담당" 표현을 모두 지웠습니다 (D7, E3, E4, 회의 안건 3번).

    **왜 바꿨나**
    소형님 요청으로 분류표에서 담당 내용을 뺍니다. #31에서 E3의 담당자 이름 문장을 뺐고, 이번에 나머지 표현을 정리합니다. 분류 결과와 건수는 그대로입니다.

### [#37](https://github.com/LLM-Academy/llm-02-p2-team05/pull/37) docs/기획: 발표 피드백 분류표 v2 갱신 (C5·E1·D6)

- `lovechoi527` · `docs/plan-triage-v2` → `dev` · 17:47 병합 · 파일 2개 · +41 −7
- 대화 기록: [20261208_feedback_triage_v2.md](conversations/20261208_feedback_triage_v2.md)
- 변경 내용

    **무엇을 바꿨나**
    발표 피드백 분류표(`docs/plan/feedback_triage_v1.md`)의 기준 커밋을 `dev` 7f32445로 올리고, 그 뒤 들어온 기획 요약 v2(#35)·루트 README(#33)·이슈 #28을 근거로 C5·E1·D6을 고쳤습니다.

    **왜 바꿨나**
    분류표가 47a7b05 기준이라 기획 요약 v2와 새 README의 결과물 범위, 이슈 #28의 최종 제출일이 빠져 있었습니다.
    - C5 결과물 범위: 보류(팀 결정) 유지. 근거를 1종 쪽(명세)과 여러 종 쪽(서비스 기획 v1, 웹 소개 페이지, 기획 요약 v2, 이슈 #28)으로 나누고, README가 두 안을 함께 `[결정 필요]`로 적는다고 표시
    - E1 시연 채널: 보류(팀 결정) → 보류(초안 있음). 기획 요약 v2의 결과물 순위(상세페이지 1, 책자 QR 2, 인스타 3)와 상세페이지로 잇는 흐름을 근거로 적음. 결과물 순위라 시연 채널 1개를 정한 것은 아님
    - D6 발표일: 질문 유지. "최종 제출 12/17은 확인됨. 발표일은 `[확인 필요]`"로 좁힘

### [#38](https://github.com/LLM-Academy/llm-02-p2-team05/pull/38) feat/웹: 상세페이지 틀 v0과 시연용 데이터 추가

- `seongjihan-19` · `feat/web-detail-page-template` → `dev` · 18:09 병합 · 파일 8개 · +500 −1
- 대화 기록: [20261208_detail_page_template.md](conversations/20261208_detail_page_template.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지 틀 v0과 시연용 데이터를 `apps/web/templates/`에 추가했습니다. 제품 정보·문구 JSON 하나를 받아 `page_structure.md`의 7개 섹션을 그리고, 같은 문서의 규칙(글자 수, 금지 표현, 사이즈·무게 표기, 원산지 문구 조건, 거래 조건 "Ask us", 업체 미확인 항목)을 틀 안에서 자동 점검합니다. 바이어 화면(영어만)과 업체 확인 화면(`?view=maker`, 한국어 대조문·빠진 섹션·점검 결과) 두 가지로 볼 수 있습니다.

    **왜 바꿨나**
    결과물 범위(C5)가 어느 쪽으로 정해져도 상세페이지는 들어가므로 먼저 만들었습니다. 데이터 키를 `spec.md` 5-1 제품 정보 JSON과 맞춰, 에이전트가 같은 모양을 내주면 틀이 그대로 그립니다. 프레임워크가 정해지지 않아 설치 없는 HTML·JS로 두고, 정해지면 옮깁니다.
- 미확인
    - | 6 | 업체·바이어 관점에서 읽힌다 | 협업 업체 확인 | 미확인 |

### [#39](https://github.com/LLM-Academy/llm-02-p2-team05/pull/39) chore/설정: presentation 브랜치 분리와 Pages 발표 자료 탭, 장수 브랜치 삭제 방지

- `so-jung0729` · `chore/config-presentation-branch` → `dev` · 18:10 병합 · 파일 8개 · +133 −18
- 대화 기록: [20261208_branch_protect_presentation.md](conversations/20261208_branch_protect_presentation.md)
- 변경 내용

    **무엇을 바꿨나**
    발표 자료를 `presentation` 브랜치로 분리하고, GitHub Pages 첫 화면에 "발표 자료" 탭을 따로 만들었습니다. `main`·`dev`·`presentation`에 걸린 삭제·강제 푸시 금지 규칙을 규칙 문서에 적었습니다.

    **왜 바꿨나**
    2026-12-08 08:35(UTC)에 PR #33(`main → dev`)을 병합하자 저장소 설정 "병합 후 브랜치 자동 삭제"가 `main`을 지웠습니다. `main`은 되살렸고(`b913be7` → 승격 후 `dev`와 같은 위치), 저장소 규칙(ruleset)으로 세 장수 브랜치의 삭제와 강제 푸시를 막았습니다. 같은 요청으로 발표 자료는 `dev`를 거치지 않고 `presentation` 브랜치에서 바로 Pages에 나오게 했습니다.

    - Pages 환경은 `main`에서만 배포할 수 있습니다. 그래서 배포는 언제나 `main` 기준으로 돌고, `presentation/` 폴더만 `presentation` 브랜치에서 가져옵니다.
    - `presentation`에 push되면 `deploy-pages-presentation.yml`이 `deploy-pages.yml`을 `main` 기준으로 다시 실행합니다.
- 미확인
    - | 3 | 실제 삭제 시도가 거절된다 | - | 미확인 (삭제 시험 안 함) |
    - | 5 | `presentation` push 때 Pages가 다시 배포된다 | - | 미확인 (병합 후 동기화 뒤 확인) |

### [#40](https://github.com/LLM-Academy/llm-02-p2-team05/pull/40) rename/보관: 밸류체인 v0와 기획 보드 이전 판을 archive로 옮김

- `so-jung0729` · `rename/plan-archive-valuechain` → `dev` · 18:55 병합 · 파일 7개 · +12 −8
- 대화 기록: [20261208_plan_cleanup_readme.md](conversations/20261208_plan_cleanup_readme.md)
- 변경 내용

    **무엇을 바꿨나**
    기획 보드 페이지와 밸류체인 v1로 대체된 두 문서를 `archive/`로 옮기고, 옛 경로를 가리키던 링크를 새 위치로 고쳤습니다. 내용 수정은 하지 않았습니다 (옮긴 파일 맨 위 안내 주석과 상대 링크 경로만 변경).

    **왜 바꿨나**
    `docs/plan/`과 `docs/research/`에 대체된 판이 함께 남아 어느 판이 최신인지 헷갈렸습니다. `CLAUDE.md` "폐기·보류" 규칙에 따라 지우지 않고 `archive/docs_plan/`, `archive/docs_research/`로 옮겼습니다.
- 미확인
    - | 3 | 빌드 스크립트에서 옮긴 파일 경로 오류가 없다 | `build_site.py` 로컬 실행 | 미확인 (콘솔 인코딩 때문에 경고 문구를 읽지 못함) |

### [#41](https://github.com/LLM-Academy/llm-02-p2-team05/pull/41) docs/문서: 일차별 산출물 폴더와 배포 주소 반영

- `so-jung0729` · `docs/plan-cleanup-readme` → `dev` · 18:55 병합 · 파일 7개 · +128 −7
- 대화 기록: [20261208_plan_cleanup_readme.md](conversations/20261208_plan_cleanup_readme.md)
- 변경 내용

    **무엇을 바꿨나**
    1. 작업물 모음(Pages)의 "여기서 시작" 카드가 서비스 웹페이지(Vercel 배포)를 가리키도록 했습니다. `build_site.py`가 `results.txt`의 `https://주소 | 제목 | 설명` 줄을 바깥 링크로 처리합니다.
    2. 일차별 산출물을 모으는 `docs/daily/`를 만들었습니다. 날짜 폴더 `YYYYMMDD/`마다 README 하나만 두고 파일은 원래 자리에 둡니다. 2일차(`20261208`) 제출 목록을 먼저 채웠습니다.
    3. README에 Vercel 배포 주소와 `docs/daily/`를 반영했습니다.

    **왜 바꿨나**
    매일 산출물을 올릴 자리가 없었고, Pages 첫 화면은 배포된 서비스 화면으로 이어지지 않았습니다. 같은 파일을 여러 곳에 복사하지 않도록 날짜 폴더는 링크만 둡니다.
- 미확인
    - | 2 | 날짜 폴더 README의 링크가 실제 파일을 가리킨다 | 링크 대상 파일 존재 확인 (수동) | 미확인 |
    - | 4 | 빌드 스크립트 경고가 없다 | 로컬 실행 경고 출력 확인 | 미확인 (콘솔 인코딩 때문에 경고 문구를 읽지 못함) |

### [#42](https://github.com/LLM-Academy/llm-02-p2-team05/pull/42) chore/설정: 발표 자료 탭에 내보낸 PPT·PDF 올리기

- `so-jung0729` · `chore/settings-pages-presentation` → `dev` · 19:36 병합 · 파일 1개 · +38 −1
- 대화 기록: [20261208_plan_cleanup_readme.md](conversations/20261208_plan_cleanup_readme.md)
- 변경 내용

    **무엇을 바꿨나**
    작업물 모음의 "발표 자료" 탭에 `presentation/` 아래의 내보낸 PPT(`.pptx`)와 PDF를 다운로드 링크로 올리도록 `build_site.py`를 고쳤습니다. `backup/` 폴더는 여전히 뺍니다.

    **왜 바꿨나**
    빌드 스크립트는 HTML만 복사해서, 내보낸 PPT가 발표 자료 탭에 나오지 않았습니다.

### [#43](https://github.com/LLM-Academy/llm-02-p2-team05/pull/43) docs/기획: 페인포인트 Top 3 v2와 JTBD 잡 스토리 추가

- `lovechoi527` · `docs/plan-ax-gap-fill` → `dev` · 22:38 병합 · 파일 4개 · +199 −1
- 대화 기록: [20261208_plan_gap_fill.md](conversations/20261208_plan_gap_fill.md)
- 변경 내용

    **무엇을 바꿨나**
    - 페인포인트 정의서 v2 추가: 기획 보드 기준 Top 3 (P1 12점, P2 11점, P3 8점)과 점수 기준표
    - JTBD 잡 스토리 v1 추가: Top 3를 잡 스토리 3개로 옮김 (J1 핵심)
    - 일차 산출물 목록(`docs/daily/20261208/README.md`)에 v2·JTBD 링크 추가

    **왜 바꿨나**
    - 페인포인트 v1(VOC 35건, 곱셈 점수)과 기획 보드·기획 요약 v2(VOC 48건, 합산 점수)의 Top 3가 달랐음. 제출본 기준으로 하나로 맞춤.
    - 아직 안 만든 항목(한 장 기획서, AX 기회 매트릭스, 리스크 4종, AX 아이디어 Top 3, 산업 리서치 원페이지)은 이번 PR에 넣지 않음.
- 미확인
    - | 3 | 빌드·화면 확인 | 문서만 바꿈 | 미확인 (해당 없음) |

## 2026-12-09

### [#44](https://github.com/LLM-Academy/llm-02-p2-team05/pull/44) feat/웹: 홍보물 에이전트 화면 시안 추가

- `pmj1124` · `feat/web-ui-prototype` → `dev` · 09:26 병합 · 파일 12개 · +1654 −4
- 대화 기록: [20261209_web_ui_prototype.md](conversations/20261209_web_ui_prototype.md)
- 변경 내용

    **무엇을 바꿨나**
    제품 정보 입력부터 착용 사진, 상세페이지, 책자·인스타, 공유, 바이어 페이지까지 눌러 볼 수 있는 화면 시안을 추가했습니다. AI는 아직 연결하지 않았고, 정해진 질문과 문장 틀로 움직입니다.

    **왜 바꿨나**
    지금까지 웹에는 소개 글과 상세페이지 틀만 있어, 서비스 전체 흐름을 화면으로 보며 논의하기 어려웠습니다.
- 미확인
    - | 4 | PDF 저장, 휴대폰 QR 인식, 실제 제품 사진 올리기 | - | 미확인 |
    - | 5 | 사진을 바꾼 뒤에도 공유 링크가 열린다 | - | 미확인 |

### [#45](https://github.com/LLM-Academy/llm-02-p2-team05/pull/45) docs/기획: 2일차 남은 기획 산출물 (한 장 기획서, AX 매트릭스, 리스크, AX Top 3)

- `lovechoi527` · `docs/plan-day2-remaining` → `dev` · 09:52 병합 · 파일 6개 · +234 −0
- 대화 기록: [20261208_plan_day2_remaining.md](conversations/20261208_plan_day2_remaining.md)
- 변경 내용

    **무엇을 바꿨나**
    2일차 남은 기획 산출물 4개(한 장 기획서, AX 기회 매트릭스 10개, 리스크 4종 점검, AX 아이디어 Top 3)를 추가하고, 2일차 목록과 대화 기록을 갱신했습니다. 매트릭스는 강의 양식(기회 문장, 잡스토리, 리스크 통과 열)에 맞췄고, PR 전 점검에서 나온 수정(CSV 따옴표, 출처 표기, 동점 이유, `[확인 필요]` 표시)을 반영했습니다.

    **왜 바꿨나**
    2일차 체크리스트 중 비어 있던 한 장 기획서, AX 매트릭스, 리스크 점검, AX Top 3를 채워 3일차로 넘어가기 위해서입니다.
- 미확인
    - | 4 | 인공지능기본법 생성물 표시 의무 조항 | 기사만 확인, 법제처 원문 미확인 | 미확인 |
    - | 5 | 매트릭스 점수와 Top 3 3위를 팀이 확인 | 팀 리뷰 | 미확인 |

### [#46](https://github.com/LLM-Academy/llm-02-p2-team05/pull/46) docs/research: 산업 리서치 원페이지 (팬텀옵티칼) 추가

- `lovechoi527` · `docs/research-industry-onepager` → `dev` · 10:06 병합 · 파일 3개 · +133 −1
- 대화 기록: [20261209_industry_onepager_fantom.md](conversations/20261209_industry_onepager_fantom.md)
- 변경 내용

    **무엇을 바꿨나**
    2일차에 보류했던 산업 리서치 원페이지를 팬텀옵티칼(Plume) 기준으로 추가하고, 2일차 목록에 올렸습니다. 기업 개요, 사업 모델, 밸류체인 위치, VOC 6건과 페인포인트, 맞는 점과 맞지 않는 점, 업체 질문 5개, 확인하지 못한 것을 담았습니다.

    **왜 바꿨나**
    업체 1곳을 정하지 못해 2일차 산출물 중 이것만 비어 있었습니다. 인벤토리 v1 A등급 1순위이고 VOC 발언이 가장 많은(공동 1위) 팬텀옵티칼로 정했습니다. 다만 팀 출처확인 문서 2.3에 따라 이 업체는 목표 고객(9명 이하)보다 크고 이미 홍보에 어느 정도 성공한 사례라서, "전환을 먼저 겪은 기준 사례"로 썼습니다.
- 미확인
    - | 3 | 기사 원문 재확인 | 팀 문서 인용만 씀, 원문 다시 열지 않음 | 미확인 |
    - | 4 | 업체 확인 (직원 수, 매출, 영문 자료, 연락처) | 업체 연락 보류 중 | 미확인 |

### [#47](https://github.com/LLM-Academy/llm-02-p2-team05/pull/47) docs/research: 3일차 데이터·자료 목록 추가

- `lovechoi527` · `docs/research-data-sources-day3` → `dev` · 10:23 병합 · 파일 6개 · +544 −0
- 대화 기록: [20261209_data_sources.md](conversations/20261209_data_sources.md)
- 변경 내용

    **무엇을 바꿨나**
    3일차 데이터·자료 목록(자료 38행 CSV와 설명 문서, 서비스 데이터 명세 R1~R9 포함)과 이용 흐름·AI·사람 역할 문서를 추가하고, 3일차 제출 체크리스트와 날짜 목록을 만들었습니다.

    **왜 바꿨나**
    3일차 LMS 요구(데이터·자료 목록, 입력 → 처리 → 결과 흐름, AI가 할 일과 사람이 확인할 부분)를 채우기 위해서입니다. 근거는 기존 `docs/`가 인용한 주소에서 골랐고 새 웹 조사는 하지 않았습니다.
- 미확인
    - | 3 | 자료 주소가 열린다 | 주요 자료 35개 + VOC 기사 34개 + 진흥원 PDF 페이지 요청 (2026-12-09) | 통과 (모두 200, 내용 변경 여부는 미확인) |
    - | 5 | Mermaid 그림이 렌더된다 | GitHub에서 확인 | 미확인 |

### [#48](https://github.com/LLM-Academy/llm-02-p2-team05/pull/48) rename/docs: 20261208 기회 매트릭스를 archive로 이동, 20261209 PC판 추가

- `lovechoi527` · `docs/move-opportunity-matrix` → `dev` · 10:24 병합 · 파일 7개 · +131 −3
- 대화 기록: [20261208_plan_day2_remaining.md](conversations/20261208_plan_day2_remaining.md)
- 변경 내용

    **무엇을 바꿨나**
    2일차 AX 기회 매트릭스(O1~O10, `docs/plan/20261208_opportunity_matrix_v1.csv`)를 `archive/docs_plan/`으로 옮기고, PC에서 만든 매트릭스(A01~A10, `docs/plan/20261209_ax_opportunity_matrix_v1.csv`·`.md`)를 내용 수정 없이 추가했습니다. 옛 경로를 가리키던 링크 3곳은 경로만 archive로 바꿨습니다.

    **왜 바꿨나**
    매트릭스가 두 판으로 나뉘어 있어서, 소형님 결정에 따라 PC판을 최신본으로 정했습니다. 저장소 규칙대로 이동 PR에는 내용 수정을 섞지 않았고, Top 3와 한 장 기획서를 PC판 기준으로 고치는 일은 뒤따르는 PR에서 합니다.
- 미확인
    - | 4 | PC판 매트릭스 점수가 맞다 | 팀 리뷰 | 미확인 |

### [#49](https://github.com/LLM-Academy/llm-02-p2-team05/pull/49) docs/plan: AX Top 3와 한 장 기획서를 PC판 매트릭스 기준으로 수정

- `lovechoi527` · `docs/ax-top3-pc-matrix` → `dev` · 10:24 병합 · 파일 8개 · +206 −33
- 대화 기록: [20261209_ax_top3_pc_matrix.md](conversations/20261209_ax_top3_pc_matrix.md)
- 변경 내용

    **무엇을 바꿨나**
    AX 아이디어 Top 3를 PC판 매트릭스(A01~A10) 기준으로 다시 썼습니다. 1위 A02 국·영문 상세페이지(10점), 2위 A01 소재 에이전트(9점), 3위 A03 전시 카탈로그·QR(8점)입니다. 한 장 기획서와 2일차 daily README의 매트릭스 링크를 PC판으로 바꿨습니다.

    **왜 바꿨나**
    #48에서 PC판을 최신본으로 정했는데, 이전 Top 3는 O 번호(O2·O1·O7)와 다른 점수를 근거로 삼고 있었습니다. 특히 이전 3위 O7(거래 조건 섹션)은 PC판에 따로 있는 기회가 아닙니다.
- 미확인
    - | 4 | 매트릭스 점수 자체가 맞다 | 팀 리뷰 | 미확인 |

### [#50](https://github.com/LLM-Academy/llm-02-p2-team05/pull/50) docs/기획: 유저 플로우와 화면 흐름도 추가

- `pmj1124` · `docs/plan-userflow-diagrams` → `dev` · 10:25 병합 · 파일 5개 · +133 −1
- 대화 기록: [20261209_userflow_diagrams.md](conversations/20261209_userflow_diagrams.md)
- 변경 내용

    **무엇을 바꿨나**
    유저 플로우(목표 흐름)와 화면 흐름도(지금 만든 화면 시안) 그림 두 장, 두 그림을 설명하는 문서를 추가했습니다.

    **왜 바꿨나**
    3일차 이용 흐름을 발표와 Figma에서 쓸 그림으로 보여 주기 위해서입니다. 한 장 기획서 v1을 기준으로 그렸습니다.
- 미확인
    - | 5 | Figma에서 열고 고칠 수 있다 | - | 미확인 |

### [#51](https://github.com/LLM-Academy/llm-02-p2-team05/pull/51) docs/기획: 결과물 4종 범위로 명세와 기획 문서 맞춤

- `so-jung0729` · `docs/plan-scope-four-outputs` → `dev` · 10:28 병합 · 파일 6개 · +141 −36
- 대화 기록: [20261209_plan_scope_four_outputs.md](conversations/20261209_plan_scope_four_outputs.md)
- 변경 내용

    **무엇을 바꿨나**
    결과물 범위를 4종(다국어 상세페이지, 착용 사진, 다국어 브랜드 책자, 인스타 글)으로 확정하고, 명세와 관련 기획 문서를 같은 기준으로 맞췄습니다. 명세에는 입력 항목에 브랜드 스토리를 추가했고, 시연용 브랜드 이름을 `MUYEONG`으로 통일했습니다.

    **왜 바꿨나**
    명세와 구성 규칙은 영문 상세페이지 1종 기준이었고, 기획 요약 v2와 서비스 기획 v1은 4종 기준이라 문서끼리 범위가 달랐습니다. 2026-12-09 팀 결정으로 4종을 기준으로 정했습니다.
- 미확인
    - | 3 | 문서 링크와 표 형식이 깨지지 않는다 | 미리보기 확인 | 미확인 |

### [#52](https://github.com/LLM-Academy/llm-02-p2-team05/pull/52) docs/plan: 팀 AI 사용 가이드라인 v1 추가

- `lovechoi527` · `docs/plan-day3-ai-guideline` → `dev` · 10:40 병합 · 파일 3개 · +101 −1
- 대화 기록: [20261209_ai_guideline.md](conversations/20261209_ai_guideline.md)
- 변경 내용

    **무엇을 바꿨나**
    팀 AI 사용 가이드라인 v1(`docs/plan/20261209_ai_guideline_v1.md`)을 추가했습니다. 강의 Day19 가이드라인 다섯 절(작업별 모델 · 맡기는 일 · 세션 관리 · 검증 · 권리·정보)을 우리 서비스에 맞춰 "~할 때는 ~한다" 규칙으로 옮기고, 각 규칙에 근거 파일·절을 달았습니다. 3일차 데일리 README에 링크를 추가하고 "아직 없는 것" 항목을 남은 `[결정 필요]` 항목으로 바꿨습니다.

    **왜 바꿨나**
    3일차 LMS 항목 "AI가 할 일 / 사람이 확인할 부분"의 팀 규칙이 없었습니다. 데일리 README의 "아직 없는 것"에 AI 사용 가이드라인이 남아 있었습니다.
- 미확인
    - | 4 | 5절의 법 조항(인공지능기본법 생성물 표시 의무 등) 내용이 맞다 | 원문 대조 안 함 | 미확인 |

### [#53](https://github.com/LLM-Academy/llm-02-p2-team05/pull/53) feat/웹: docs 아래 md를 사이트에 html로 올리기

- `so-jung0729` · `feat/site-md-render` → `dev` · 10:50 병합 · 파일 4개 · +202 −2
- 대화 기록: [20261209_site_md_render.md](conversations/20261209_site_md_render.md)
- 변경 내용

    **무엇을 바꿨나**
    배포 스크립트가 `docs/` 아래 md를 같은 경로의 html로 바꿔 GitHub Pages에 올립니다. 같은 이름의 html이 있으면 html을 씁니다. md 사이 링크는 html로 연결하고, 배포하지 않는 md 링크는 GitHub 원본 화면으로 잇습니다. 배포 워크플로에 `markdown` 설치 단계와 `docs/**/*.md` 트리거를 넣었습니다.

    **왜 바꿨나**
    정리된 기획 md 문서를 웹 배포에서 바로 읽을 수 있게 하려고 합니다. `docs/daily/`와 `presentation/`은 그대로 분리해 둡니다 (파일 이동·복사 없음).
- 미확인
    - | 4 | 브라우저에서 화면이 정상이다 | 사이트 열어 보기 | 미확인 |
    - | 5 | 배포 후 Pages에 md 페이지가 나온다 | 병합 후 Actions·Pages 확인 | 미확인 |

### [#54](https://github.com/LLM-Academy/llm-02-p2-team05/pull/54) docs/plan: 산출물 지도 2일차 체크를 실제 파일에 맞춤

- `lovechoi527` · `docs/plan-deliverable-map-day2` → `dev` · 10:50 병합 · 파일 2개 · +38 −0
- 대화 기록: [20261209_deliverable_map_day2.md](conversations/20261209_deliverable_map_day2.md)
- 변경 내용

    **무엇을 바꿨나**
    산출물 지도(`docs/plan/20261208_deliverable_map_v1.md`) 2일차 표에 강의 체크 항목 5행(한 장 기획서, 산업 리서치 원페이지, AX 기회 매트릭스, 리스크 4종 점검, AX 아이디어 Top 3)을 추가하고 저장소 파일 경로를 적었습니다. 한 장 기획서만 ✅, 나머지는 확인할 것이 남아 🟡입니다.

    **왜 바꿨나**
    2일차를 다시 점검해 보니, 이 산출물들이 저장소에 있는데도 산출물 지도 2일차 표에는 행이 없었습니다.
- 미확인
    - | 3 | 🟡 항목의 남은 내용(점수, 법 조항, 공시·IR)이 맞다 | 팀 확인 전 | 미확인 |

### [#55](https://github.com/LLM-Academy/llm-02-p2-team05/pull/55) docs/기획: 상세페이지 데이터셋 명세 v1 추가

- `seongjihan-19` · `docs/plan-data-spec` → `dev` · 10:55 병합 · 파일 5개 · +235 −11
- 대화 기록: [20261209_data_spec.md](conversations/20261209_data_spec.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지 틀(`apps/web/templates/`)이 받는 JSON의 키마다 형식·필수 여부·쓰는 섹션·비었을 때 동작을 정리한 데이터셋 명세 v1을 추가했습니다. spec.md 5-1을 demo_data.js와 같은 값으로 맞췄습니다.

    **왜 바꿨나**
    3일차 이슈 #22의 "데이터셋 명세" 항목입니다. spec.md 5-1에는 `product`만 있고 `images`·`copy`는 정리된 문서가 없었습니다. 또 spec.md와 demo_data.js의 값이 4곳에서 달랐습니다. 에이전트 결과물과 틀이 같은 모양을 쓰도록 기준을 하나로 만들었습니다.

    결정한 것 (2026-12-09)
    - 브랜드 표기 `MUYEONG`, 창업 연도 2005, 공정 값은 코드(`final_polishing_by_hand`)로: demo_data.js 기준
    - 업체 확인 목록(`confirmed_by_maker`) 7개 유지. `founded_year`는 섹션 5(브랜드)가 페이지에 나갈 때만 확인 (틀 코드는 아직 안 고침, 아래 "병합 후 할 일")
    - page_structure에는 있는데 데이터에 자리가 없는 선택 항목 6개는 MVP 제작 단계에서 추가
- 미확인
    - | 3 | demo_data.js 수정 후 화면이 그대로다 | 브라우저 확인 | 미확인 (주석만 바뀜) |

### [#56](https://github.com/LLM-Academy/llm-02-p2-team05/pull/56) docs/기획: spec.md 5-1 빠진 키 되살리고 명세에 소재 카드 관계 추가

- `seongjihan-19` · `docs/plan-spec-restore-keys` → `dev` · 11:06 병합 · 파일 3개 · +56 −2
- 대화 기록: [20261209_data_spec_02.md](conversations/20261209_data_spec_02.md)
- 변경 내용

    **무엇을 바꿨나**
    #55(데이터셋 명세)를 병합할 때 충돌 해결 과정에서 빠진 #51의 spec.md 5-1 내용(`brand_story`, `target.languages`, MUYEONG 통일 문장)을 되살렸습니다. 데이터셋 명세에 소재 카드와의 관계(1-1절)를 추가했습니다.

    **왜 바꿨나**
    #55와 #51이 spec.md 5-1의 같은 곳을 고쳐 충돌이 났고, 병합된 결과에는 #55 쪽만 남았습니다. 지금 `dev`의 5-1은 결과물 4종 결정 이전 모양(`"language": "en"`, `brand_story` 없음)입니다. 두 PR의 내용을 모두 살리는 것이 목적입니다. 확인 목록 7개와 공정 코드(#55 결정)는 그대로입니다.

### [#57](https://github.com/LLM-Academy/llm-02-p2-team05/pull/57) docs/research: 산업 리서치 원페이지를 자료용으로 문구 정정

- `lovechoi527` · `docs/research-onepager-reference` → `dev` · 11:09 병합 · 파일 3개 · +37 −5
- 대화 기록: [20261209_onepager_reference.md](conversations/20261209_onepager_reference.md)
- 변경 내용

    **무엇을 바꿨나**
    팬텀옵티칼 산업 리서치 원페이지에서 협업·연락 재개를 전제로 한 문구 4줄을 "참고 자료"로 고쳤습니다. 산출물 지도 2일차 표의 행 이름에도 "참고 자료"를 붙였습니다. 조사 내용은 바꾸지 않았습니다.

    **왜 바꿨나**
    원페이지는 협업용이 아니라 자료로 쓰려고 만든 문서입니다. 피드백에 따라 기업 협업은 일정상 하지 않기로 했는데, 기존 문구는 협업을 앞둔 문서처럼 읽혔습니다.

### [#58](https://github.com/LLM-Academy/llm-02-p2-team05/pull/58) docs/plan: 웹사이트 AI 생성 방향 반영, 자료용 문서 정리

- `lovechoi527` · `docs/plan-web-ai-direction` → `dev` · 11:11 병합 · 파일 6개 · +48 −15
- 대화 기록: [20261209_web_ai_direction.md](conversations/20261209_web_ai_direction.md)
- 변경 내용

    **무엇을 바꿨나**
    - 서비스 기획 v1 0절 표에 "웹사이트는 AI로 생성, 업체 협업은 하지 않음" 행을 추가했습니다. 협업 업체를 전제로 한 4곳(제공 방식, 일정 1~2일차·9~11일차, 7절 검증 방법)에는 `[변경: 2026-12-09 업체 협업 안 함, 대체 방법 결정 필요]` 표시를 붙였습니다. 내용은 지우지 않았습니다.
    - 산업 리서치 원페이지의 7절 "업체에 물어볼 것"을 삭제했습니다.
    - 인벤토리 문서 제목을 "업체 인벤토리 v1 (자료용)"으로 바꾸고, 옛 제목을 쓰던 링크 글자 2곳도 맞췄습니다.

    **왜 바꿨나**
    피드백에 따라 기업 협업은 일정상 하지 않고, 웹사이트는 AI로 생성하기로 했습니다 (2026-12-09 소형님 결정). 원페이지와 인벤토리는 협업용이 아니라 자료용입니다.
- 미확인
    - | 4 | 협업 없이 검증하는 대체 방법 | 팀 결정 전 | 미확인 |

### [#61](https://github.com/LLM-Academy/llm-02-p2-team05/pull/61) docs/기획: 1일차 팀 규칙 md 올리기와 2일차 요약 결과물 연결

- `so-jung0729` · `docs/daily-20261207-team-rules` → `dev` · 11:14 병합 · 파일 6개 · +176 −0
- 대화 기록: [20261209_daily_1day_team_rules.md](conversations/20261209_daily_1day_team_rules.md)
- 변경 내용

    **무엇을 바꿨나**
    월요일(12/7) 팀 규칙 md를 `docs/plan/20261207_team_rules_v1.md`로 올리고, 1일차 산출물 목록(`docs/daily/20261207/README.md`)과 날짜 목록을 추가했습니다. 2일차 목록에 기획 요약 v2를 더하고, 그 요약을 웹 "결과물" 탭에 올렸습니다.

    **왜 바꿨나**
    월요일 산출물을 저장소에 두고, 날짜별 산출물 목록을 맞추기 위해서입니다. 파일은 원래 자리(`docs/plan/`)에 두고 목록에는 링크만 둡니다.
- 미확인
    - | 3 | 사이트 빌드에서 결과물 목록이 맞게 나온다 | 미리보기 빌드 | 미확인 |

### [#60](https://github.com/LLM-Academy/llm-02-p2-team05/pull/60) docs/plan: 서비스 기획의 협업 전제 항목 정리

- `lovechoi527` · `docs/plan-collab-cleanup` → `dev` · 11:14 병합 · 파일 2개 · +37 −9
- 대화 기록: [20261209_collab_cleanup.md](conversations/20261209_collab_cleanup.md)
- 변경 내용

    **무엇을 바꿨나**
    #58 위에 이어서 만든 PR입니다. 병합 순서는 #57 → #58 → 이 PR이고, #57·#58은 이미 병합돼 지금은 이 PR만 남았습니다.
    서비스 기획 v1에서 업체 협업을 전제로 한 문구를 정리했습니다.
    - #58에서 `[변경]` 표시한 4곳: "협업 업체 1곳 무료 제공"과 1~2일차 "업체 연락 시작"을 지웠습니다. 9~11일차는 "팀 밖 사용자 테스트"만 남겼습니다. 7절 첫 질문의 확인 방법은 "VOC 조사 자료로 확인"으로 바꿨습니다.
    - 같은 전제의 나머지: 일정 앞 "업체 섭외 일정" 문장, 9~11일차 기준의 "업체 평가", "업체를 구하지 못하면…" 줄, 역할 분담의 "업체 섭외", 7절의 "업체에게 … 질문" 2곳.

    **왜 바꿨나**
    기업 협업은 하지 않기로 했고(2026-12-09 소형님 결정), 따로 대체 방법은 두지 않기로 했습니다.
- 미확인
    - | 3 | 7절 "업체가 결과물을 실제로 쓰겠다고 하는가?" 확인 방법 | 팀 결정 전 | 미확인 |

### [#62](https://github.com/LLM-Academy/llm-02-p2-team05/pull/62) docs/plan: 7절 평가 질문을 팀 밖 사용자 테스트로 변경

- `lovechoi527` · `docs/plan-eval-question` → `dev` · 11:15 병합 · 파일 2개 · +2 −1
- 대화 기록: [20261209_collab_cleanup.md](conversations/20261209_collab_cleanup.md)
- 변경 내용

    **무엇을 바꿨나**
    서비스 기획 v1 7절 마지막 검증 질문을 바꿨습니다.
    - 전: "업체가 결과물을 실제로 쓰겠다고 하는가?" → 실제 제품으로 생성 → "이걸로 팔 수 있겠다" 5점 평가
    - 후: "사용자가 결과물을 실제로 쓰겠다고 하는가?" → 팀 밖 사용자 테스트에서 "이걸로 팔 수 있겠다" 5점 평가

    **왜 바꿨나**
    업체 협업을 하지 않기로 해서 업체 평가는 할 수 없습니다. 소형님 결정("대체질문으로 바꿔줘")에 따라 팀 밖 사용자 테스트로 바꿨습니다. #60이 먼저 병합돼서 별도 PR로 올립니다.

### [#63](https://github.com/LLM-Academy/llm-02-p2-team05/pull/63) docs/문서: 3일차 체크리스트에 데이터셋 명세 연결

- `seongjihan-19` · `docs/daily-day3-data-spec-link` → `dev` · 11:16 병합 · 파일 2개 · +37 −2
- 대화 기록: [20261209_daily_day3_data_spec_link.md](conversations/20261209_daily_day3_data_spec_link.md)
- 변경 내용

    **무엇을 바꿨나**
    3일차 제출 체크리스트(`docs/daily/20261209/README.md`)의 "서비스가 쓰는 데이터 명세" 칸에 상세페이지 데이터셋 명세 v1(#55) 링크를 넣었습니다. "아직 없는 것"에서 결과물 범위 결정을 뺐습니다.

    **왜 바꿨나**
    데이터 명세 칸에 데이터·자료 목록 2절만 걸려 있었습니다. 결과물 범위는 오늘 4종으로 정해졌는데(#51, spec.md 6절) 체크리스트에는 아직 없는 것으로 남아 있었습니다. 상태는 🟡로 둡니다 (저장 형식, 사진 저장 위치 `[결정 필요]`).
- 미확인
    - | 2 | 링크가 사이트에서 열린다 | Pages 배포 후 확인 | 미확인 |

### [#64](https://github.com/LLM-Academy/llm-02-p2-team05/pull/64) docs/기획: 12/9 정리 자료(명세 초안)를 데일리 3일차에 연결

- `so-jung0729` · `docs/daily-20261209-spec-draft` → `dev` · 11:23 병합 · 파일 4개 · +205 −0
- 대화 기록: [20261209_daily_spec_draft.md](conversations/20261209_daily_spec_draft.md)
- 변경 내용

    **무엇을 바꿨나**
    12/9 서비스 명세 초안을 `docs/spec/`에 올리고, 데일리 3일차 목록에 링크 한 줄을 더했습니다. `docs/README.md`에 `spec/` 줄을 추가했습니다.

    **왜 바꿨나**
    정리 자료를 데일리 탭에서 바로 찾을 수 있게 하려고 합니다. 초안은 확정 명세(`plan/spec.md`)와 분리해 둡니다.
- 미확인
    - | 2 | 데일리 탭에 12/9 목록이 나온다 | 미리보기 빌드 | 미확인 |

### [#65](https://github.com/LLM-Academy/llm-02-p2-team05/pull/65) docs/plan: AI 사용 가이드라인 미정 항목에 추천안 반영

- `lovechoi527` · `docs/plan-ai-guideline-decisions` → `dev` · 11:26 병합 · 파일 2개 · +40 −7
- 대화 기록: [20261209_ai_guideline_decisions.md](conversations/20261209_ai_guideline_decisions.md)
- 변경 내용

    **무엇을 바꿨나**
    팀 AI 사용 가이드라인 v1(#52)의 `[결정 필요]` 3가지에 추천안을 반영했습니다.
    - 작업별 모델 (1절): 자료 정리·초안은 빠른 모델, 최종 문구·검수는 더 정확한 모델. 구체 모델명은 개발 조원이 정함.
    - 검수 (4절): 검수 기준표가 생기기 전에도 AI 결과는 사람이 원본 자료와 대조한 뒤에만 씀. 기준표 자체는 계속 `[결정 필요]`.
    - AI 표시 (5절): 상세페이지와 소개 페이지에 "AI로 생성된 이미지·문구이며 실제 제품과 다를 수 있습니다." 최종 문장과 위치는 `[결정 필요]`.
    - 요약 표와 "남은 일" 목록도 같은 내용으로 맞췄습니다.

    **왜 바꿨나**
    소형님이 추천안대로 일단 정해 두자고 했습니다("그래 일단 그렇게 해놔").
- 미확인
    - | 2 | 5절 법 조항(인공지능기본법 표시 의무) | 원문 대조 안 함 | 미확인 |

### [#66](https://github.com/LLM-Academy/llm-02-p2-team05/pull/66) chore/배포: Pages 배포 기준을 main에서 dev로 바꾸기

- `so-jung0729` · `chore/deploy-pages-from-dev` → `dev` · 11:31 병합 · 파일 5개 · +52 −14
- 대화 기록: [20261209_deploy_from_dev.md](conversations/20261209_deploy_from_dev.md)
- 변경 내용

    **무엇을 바꿨나**
    HTML 배포(GitHub Pages)의 기준 브랜치를 `main`에서 `dev`로 바꿨습니다. `deploy-pages.yml`은 `dev` 푸시에서 돌고 `dev`를 체크아웃합니다. `deploy-pages-presentation.yml`은 `dev` 기준으로 재실행합니다. 규칙 문서 두 곳도 맞췄습니다.

    **왜 바꿨나**
    작업물 모음 페이지를 `dev`의 최신 내용으로 보기 위해서입니다. Vercel 운영 배포(`apps/web/`)는 그대로 `main` 기준입니다.
- 미확인
    - | 1 | `dev` 병합 뒤 Pages 배포가 돈다 | Actions 실행 확인 (환경 설정 후) | 미확인 |
    - | 2 | 작업물 모음에 dev 내용이 나온다 | 배포 사이트 확인 | 미확인 |

### [#67](https://github.com/LLM-Academy/llm-02-p2-team05/pull/67) feat/웹: 작업물 모음 탭 순서와 디자인 바꾸기 (dev 반영)

- `so-jung0729` · `feat/site-index-restyle` → `dev` · 11:38 병합 · 파일 2개 · +183 −75
- 대화 기록: [20261209_site_md_render.md](conversations/20261209_site_md_render.md)
- 변경 내용

    **무엇을 바꿨나**
    작업물 모음 목차의 탭 순서를 발표 자료 → 데일리 → 결과물 → 작업 과정·근거 자료로 바꾸고, 기본 탭을 발표 자료로 했습니다. `docs/daily/` 페이지는 "데일리" 탭에 날짜별로 묶었습니다. 목차 디자인을 새로 다듬었고, md 페이지 읽기 화면을 다듬은 커밋도 함께 넣었습니다.

    **왜 바꿨나**
    앞서 만든 두 커밋(`4e7f06d`, `29fc9d9`)이 `feat/site-md-render`에 있었는데, 그 PR(#53)이 먼저 병합되어 `dev`에 들어가지 못했습니다. 이 PR이 빠진 부분을 `dev`에 넣습니다.
- 미확인
    - | 3 | 배포 후 Pages 목차에 데일리 탭이 나온다 | 병합 뒤 배포 확인 | 미확인 |

### [#68](https://github.com/LLM-Academy/llm-02-p2-team05/pull/68) docs/research: 출처 목록·메타데이터 추가, R9 HS 9003 통계 반영

- `lovechoi527` · `docs/research-sources-metadata` → `dev` · 11:48 병합 · 파일 5개 · +230 −9
- 대화 기록: [20261209_sources_metadata.md](conversations/20261209_sources_metadata.md)
- 변경 내용

    **무엇을 바꿨나**
    - `20261209_data_sources_v1.csv`에서 스크립트로 출처 목록 `20261209_sources_v1.md`(Day03 sources 틀)와 `20261209_metadata_v1.csv`(Day05 메타데이터 틀)를 만들었습니다.
    - R9(HS 9003) 통계를 새 자료 D39로 넣었습니다. 출처는 한국무역협회 K-stat(stat.kita.net) 품목 수출입 총괄(국내통계)입니다. 단위는 천 달러입니다.
      - 2024년 총계 수출 72,973 (-14.3%)
      - 2025년 연간(1~12월) 수출 71,859 (-1.5%), 수입 100,692
      - 2026년 1~10월 누계 수출 59,954 (-1.0%), 수입 92,656 (+14.1%). 증감률은 2025년 같은 기간(1~10월) 대비이며 2025년 연간과 직접 비교하지 않습니다.
      - 수출 품목: 플라스틱 제 것(9003110000), 기타(9003199000), 부분품(9003900000), 귀금속 사용 것(9003191000)
    - D24 인공지능기본법 시행일을 정책브리핑 보도자료(newsId=148958380) 기준 2026-01-22로 적고, law.go.kr의 "시행 2026. 7. 21."과 다르다는 메모를 남겼습니다.
    - 그래서 목록이 38행에서 39행이 됐습니다 (통계 5 → 6).

    **왜 바꿨나**
    3일차 데이터·자료 목록을 Day03 `sources.md`와 Day05 메타데이터 형식으로도 내야 하고, R9에 비어 있던 HS 9003 통계를 채우기 위해서입니다. 클라우드에서 만든 같은 파일(커밋 7616b1b)은 옮길 수 없어서, 소형님 선택에 따라 PC에서 같은 원본으로 다시 만들었습니다.
- 미확인
    - | 4 | K-stat 숫자가 화면과 같다 | 이번에 화면을 다시 보지 않음 | 미확인 |
    - | 5 | 클라우드 생성본과 같다 | 비교할 파일 없음. 출처 md는 89줄 예상과 달리 123줄(메모 절 포함) | 미확인 |

### [#69](https://github.com/LLM-Academy/llm-02-p2-team05/pull/69) feat/웹: mermaid 도식 그리기와 데일리 탭에 날짜별 산출물 연결

- `so-jung0729` · `feat/site-mermaid-daily` → `dev` · 11:49 병합 · 파일 2개 · +101 −6
- 대화 기록: [20261209_site_mermaid_daily.md](conversations/20261209_site_mermaid_daily.md)
- 변경 내용

    **무엇을 바꿨나**
    - md 페이지의 mermaid 블록을 그림으로 그립니다 (mermaid.js를 해당 페이지에만 붙임).
    - 데일리 탭에서 날짜 폴더마다 README가 링크한 산출물 목록을 보여 줍니다. 파일은 원래 자리의 페이지로 연결하고 복사하지 않습니다.

    **왜 바꿨나**
    유저 플로우 도식이 글자로만 보이고, 데일리 탭에 날짜별 산출물이 빠져 있었습니다.
- 미확인
    - | 3 | 배포 후 같은 모습이다 | Pages 확인 | 미확인 |

### [#70](https://github.com/LLM-Academy/llm-02-p2-team05/pull/70) docs/research: 메타데이터 수집일·저작권 보유자, R1~R9 갱신 주기, AI 가이드라인 상표·착용 사진 표시 보완

- `lovechoi527` · `docs/research-sources-metadata-fixes` → `dev` · 12:21 병합 · 파일 6개 · +100 −53
- 대화 기록: [20261209_sources_metadata_fixes.md](conversations/20261209_sources_metadata_fixes.md)
- 변경 내용

    **무엇을 바꿨나**
    - 메타데이터 CSV에 `collected_at`(수집일)과 `rights_holder`(저작권 보유자) 열을 넣었습니다. 수집일은 원문 내용을 확인한 날입니다. D39 K-stat 값은 옮긴 값이라 상태를 "부분 확인 (값 옮김 · 화면 미확인)"으로 바꾸고 메모를 붙였습니다.
    - 데이터·자료 목록 2절 R1~R9 표에 갱신 주기 열을 넣었습니다. R9는 월별입니다.
    - AI 사용 가이드라인 5절에 상표 규칙과 착용 사진(가상 모델) 표시 규칙 초안을 넣었습니다. 문구는 `[결정 필요]`입니다.
    - 출처 목록에 Day03 5단계 등급 밖의 학술·팀 조사·팀 설정 분류를 설명하는 한 줄을 넣었습니다.

    **왜 바꿨나**
    3일차 체크리스트(#22)를 강의 양식에 대 보니, 메타데이터에 수집 일시와 저작권 보유자가 없고, 데이터 명세에 갱신 주기가 없고, AI 가이드라인의 상표·가상 모델 표시가 한 줄뿐이었습니다.
- 미확인
    - | 3 | K-stat 숫자가 화면과 같다 | 화면 다시 보지 않음 | 미확인 |
    - | 4 | R9 월별 갱신 | K-stat 공표 주기 원문 확인 안 함 | 미확인 |

### [#71](https://github.com/LLM-Academy/llm-02-p2-team05/pull/71) feat/웹: 화면 시안을 EyeOn 웹사이트로 개편

- `pmj1124` · `feat/web-maker-admin` → `dev` · 12:22 병합 · 파일 9개 · +682 −315
- 대화 기록: [20261209_web_eyeon_site.md](conversations/20261209_web_eyeon_site.md)
- 변경 내용

    **무엇을 바꿨나**
    화면 시안(`studio.html`)을 EyeOn(아이온) 웹사이트로 다시 만들었습니다. 서비스 소개 첫 화면, 제품 관리, 디자인 고르기, 브랜드 홈페이지가 이어집니다. 색은 검정·흰색·금색입니다.

    **왜 바꿨나**
    이전 시안은 제품 하나를 만드는 흐름만 있었고, 착용 사진에 실제 사람 사진을 썼습니다. 이제 제품을 여러 개 관리하고, 대표가 승인해야 바이어 링크가 나오며, 착용 사진은 마네킹으로 보여 줍니다. AI는 아직 연결되지 않았습니다.
- 미확인
    - | 4 | PDF 저장, 실제 휴대폰으로 QR 찍기 | - | 미확인 |

### [#72](https://github.com/LLM-Academy/llm-02-p2-team05/pull/72) docs/데일리: 날짜별 체크리스트와 제출 원본 정리

- `so-jung0729` · `docs/daily-checklist-files` → `dev` · 12:32 병합 · 파일 25개 · +2291 −92
- 대화 기록: [20261209_daily_checklist_files.md](conversations/20261209_daily_checklist_files.md)
- 변경 내용

    **무엇을 바꿨나**
    - 데일리 탭: 일정 카드를 누르면 그날 산출물 표가 펼쳐집니다. 가장 최근 제출일은 기본으로 펼쳐 둡니다.
    - 예정 날짜(4일차 이후)에 GitHub 이슈 #23~#28의 `산출물` 체크리스트를 넣었습니다.
    - 1일차 팀 규칙(md), 2일차 기획 요약(PDF)을 날짜 폴더로 옮기고 "제출 원본" 절을 추가했습니다.
    - 사용자 작업 파일 6개를 3일차 표에 연결하고 `docs/spec/`, `docs/research/`에 추가했습니다.

    **왜 바꿨나**
    날짜별로 낼 것과 그날 나온 산출물을 한눈에 보려고 했습니다. 이슈 체크리스트는 빌드가 GitHub에 접속하지 않도록 `docs/daily/README.md`에 옮겨 적었습니다.
- 미확인
    - | 5 | 배포 사이트에서 같은 모습이다 | Pages 배포 후 확인 | 미확인 |

### [#73](https://github.com/LLM-Academy/llm-02-p2-team05/pull/73) docs/spec: 에이전트 구조 설계 v1(소비자·바이어 구분)과 문서 맞추기 목록 추가

- `so-jung0729` · `docs/spec-agent-architecture` → `dev` · 12:39 병합 · 파일 12개 · +512 −246
- 대화 기록: [20261209_agent_architecture_consumer.md](conversations/20261209_agent_architecture_consumer.md)
- 변경 내용

    **무엇을 바꿨나**
    에이전트 구조 설계 v1(md + 구조도 SVG 8장)을 추가했습니다. 결과물을 대상별로 나눴습니다: 상세페이지 · 인스타 · 착용 사진은 소비자(오픈마켓), 영문 책자 PDF만 바이어. 바이어 기준으로 남은 팀 문서에서 바뀌어야 할 곳을 줄 번호로 정리한 목록도 넣었습니다. 앞서 만들어 두고 올리지 않은 에이전트 명세 v1 · v2, 구조도 시안 HTML, 참고 상세페이지 분석, 착용 사진 방법 비교도 함께 올립니다.

    **왜 바꿨나**
    - 판매자가 직접 가입해 쓰는 셀프 서비스로 보고, 상세페이지를 쿠팡 · 네이버 같은 오픈마켓에 올리는 소비자용으로 다시 설계했습니다. 실제 안경테 상세페이지(다비치마켓) 구조를 근거로 썼습니다.
    - 착용 사진은 A(가상 모델 + 실물 안경 코드 합성)가 기본이고, B(AI 분위기 컷)는 선택입니다. B는 안경 일치 검사, 정면 컷 실물 덮기, 판매자 승인을 거친 컷만 표시를 붙여 씁니다.
    - 의료기사법(제1조의2, 제12조 ⑤, 제14조)과 상품정보 고시(패션잡화 항목)를 국가법령정보센터 원문으로 확인해 반영했습니다.
- 미확인
    - | 2 | 구조도 글자가 박스 밖으로 나가지 않는다 | 브라우저로 열어 확인 (전체 · 오케스트레이터 · 렌더 · 착용 사진) | 통과. 나머지 4장은 미확인 |
    - | 6 | 쿠팡 · 네이버 상세 이미지 규격 | 공식 도움말 접근 시도 (로그인 필요 · 자동 접근 차단) | 미확인 |

### [#74](https://github.com/LLM-Academy/llm-02-p2-team05/pull/74) feat/웹: EYEON 로고(3번안)와 파비콘 추가

- `lovechoi527` · `feat/web-logo-favicon` → `dev` · 12:39 병합 · 파일 15개 · +56 −3
- 대화 기록: [20261209_web_logo_favicon.md](conversations/20261209_web_logo_favicon.md)
- 변경 내용

    **무엇을 바꿨나**
    - 확정한 로고(EYEON 3번안: 정사각형, 막대 세 개 심볼 아래 EYEON 글자)를 웹 시안에 넣었습니다.
      - 위치: 기존 헤더의 "EyeOn" 버튼(상단 `.top`)과 작업실 사이드바의 "EyeOn" 앞에 심볼을 붙였습니다. 정사각형 로고 전체는 헤더 높이(68px)에서 EYEON 글자가 10px 아래로 작아져서 넣지 않았고, `apps/web/public/logo_eyeon.png`로만 올렸습니다.
      - 색: 시안 본문 글자색 `--ink` #111111로 맞췄습니다 (원본은 #000000). 시안의 색 변수는 바꾸지 않았습니다.
    - 파비콘: 로고에서 EYEON 글자 윗부분 심볼만 잘라 흰 바탕 정사각형으로 만들었습니다. `favicon.ico`(16·32·48), `favicon_32.png`, `favicon_180.png`, `favicon_512.png`. `studio.html`, `screens.html`, `index.html`에 연결했습니다.
    - 후보 원본 세 장을 `docs/design/logo_candidates/`에 안 번호와 채택 여부를 붙여 올렸습니다.

    **왜 바꿨나**
    소형님이 로고를 3번안으로 확정하고, 시안 색에 맞춰 웹사이트에 넣고 파비콘을 만들자고 했습니다.
- 미확인
    - | 3 | 브라우저 탭에 파비콘이 보인다 | 직접 확인 안 함 | 미확인 |
    - | 4 | 로고 생성 도구·이용 조건, 비슷한 상표 | 확인 안 함 | 미확인 |

### [#75](https://github.com/LLM-Academy/llm-02-p2-team05/pull/75) rename/웹: 화면 시안을 첫 화면 index.html로 옮기고 소개 페이지 보관

- `so-jung0729` · `feat/web-studio-home` → `dev` · 12:41 병합 · 파일 9개 · +138 −90
- 대화 기록: [20261209_web_home_studio.md](conversations/20261209_web_home_studio.md)
- 변경 내용

    **무엇을 바꿨나**
    배포 첫 화면(`/`)을 준비 중 소개 페이지에서 EyeOn 화면 시안(`studio`)으로 바꿨습니다. `studio.html`을 `index.html`로 옮기고, 기존 소개 페이지는 `archive/apps_web/`에 보관했습니다.

    **왜 바꿨나**
    화면 시안에 AI를 붙일 예정이라 목업을 따로 두지 않고 앱 화면을 첫 화면으로 쓰기로 했습니다. `studio.js`의 `submit()`, `revise()`가 나중에 에이전트 API 호출로 바뀝니다.
- 미확인
    - | 3 | 배포 후 `/`가 앱 화면으로 열린다 | Vercel 미리보기 또는 배포 주소 열기 | 미확인 |
    - | 4 | `studio.css`, `studio.js`가 그대로 로드된다 | 같은 폴더, 파일명 변경 없음 | 미확인 (브라우저 열기 안 함) |

### [#76](https://github.com/LLM-Academy/llm-02-p2-team05/pull/76) feat/웹: 헤더의 "EyeOn" 글자를 채택 로고(가로형)로 교체

- `lovechoi527` · `feat/web-logo-replace-text` → `dev` · 12:43 병합 · 파일 4개 · +36 −3
- 대화 기록: [20261209_web_logo_replace_text.md](conversations/20261209_web_logo_replace_text.md)
- 변경 내용

    **무엇을 바꿨나**
    - 첫 화면(`apps/web/index.html`) 헤더와 작업실 사이드바의 "EyeOn" 글자를 채택 로고 이미지로 바꿨습니다 (`alt="EyeOn"`).
    - 헤더 높이에 맞도록 채택 로고(3번안)의 심볼과 EYEON 글자를 가로로 놓은 `apps/web/public/logo_eyeon_horizontal.png`를 만들었습니다. 모양과 색(#111111)은 #74의 채택 로고 그대로입니다.

    **왜 바꿨나**
    소형님이 "로고는 기존 html의 eyeon 부분을 대체해서 들어가는 거야"라고 했습니다. #74는 심볼을 "EyeOn" 글자 앞에 붙이는 방식이었습니다.
- 미확인
    - | 2 | 작업실 사이드바 로고 | 작업실 화면 직접 열어 보지 않음 | 미확인 |

### [#77](https://github.com/LLM-Academy/llm-02-p2-team05/pull/77) fix/웹: public 폴더를 없애 배포 첫 화면 404 고치기

- `so-jung0729` · `fix/web-vercel-output` → `dev` · 13:45 병합 · 파일 13개 · +58 −10
- 대화 기록: [20261209_web_vercel_output.md](conversations/20261209_web_vercel_output.md)
- 변경 내용

    **무엇을 바꿨나**
    `apps/web/public/`의 그림 7개(파비콘 4개, 로고 3개)를 `apps/web/` 바로 아래로 옮기고, HTML에서 `public/` 경로를 지웠습니다. `CLAUDE.md` 이미지 규칙과 README도 맞춰 고쳤습니다.

    **왜 바꿨나**
    운영 주소(`4sight-eyewear.vercel.app`)의 `/`, `/index.html`, `/screens.html`이 모두 404였습니다. Vercel 프로젝트 `4sight` 설정이 "Framework Other, Output Directory: `public` if it exists, or `.`"이라서, 로고·파비콘 PR(#74)로 `public/`이 생긴 뒤에는 `public/` 안의 그림만 배포되고 있었습니다(`/favicon.ico`는 200). `public/`을 없애면 `apps/web/` 전체가 배포됩니다.
- 미확인
    - | 4 | 병합·배포 후 운영 주소 `/`가 열린다 | 배포 후 주소 열기 | 미확인 |

### [#78](https://github.com/LLM-Academy/llm-02-p2-team05/pull/78) fix/웹: 탭 제목을 "EYEON 아이온"으로 변경

- `lovechoi527` · `fix/web-tab-title` → `dev` · 13:47 병합 · 파일 2개 · +28 −1
- 대화 기록: [20261209_web_tab_title.md](conversations/20261209_web_tab_title.md)
- 변경 내용

    **무엇을 바꿨나**
    첫 화면(`apps/web/index.html`)의 브라우저 탭 제목을 "EyeOn 아이온 (화면 시안)"에서 "EYEON 아이온"으로 바꿨습니다.

    **왜 바꿨나**
    소형님 요청입니다. 채택 로고의 표기(EYEON)에 맞춥니다.

### [#79](https://github.com/LLM-Academy/llm-02-p2-team05/pull/79) docs/데일리: 제출 원본을 날짜 카드에 넣고 산출물 표 접기

- `so-jung0729` · `docs/daily-upload-cards` → `dev` · 13:53 병합 · 파일 3개 · +79 −5
- 대화 기록: [20261209_daily_upload_cards.md](conversations/20261209_daily_upload_cards.md)
- 변경 내용

    **무엇을 바꿨나**
    - 제출 원본(LLM에 실제로 올린 파일)을 `docs/daily/README.md`의 날짜·일차·파일 표로 관리하고, 같은 날짜 카드 안에 표시합니다. 날마다 제출이 생기면 표에 행을 더합니다.
    - 산출물 표는 "산출물 목록 펼치기"로 접었고, 열 이름 "담을 것"은 "산출물"로 바꿨습니다.

    **왜 바꿨나**
    제출 원본이 날마다 이어져야 하고, 날짜 카드에서 바로 보여야 한다는 요청이 있었습니다. 표를 접어 두면 카드가 한눈에 들어옵니다.
- 미확인
    - | 4 | 배포 사이트에서 같은 모습이다 | Pages 배포 후 확인 | 미확인 |

### [#80](https://github.com/LLM-Academy/llm-02-p2-team05/pull/80) feat/웹: 상세페이지 디자인 시안 3종 추가

- `seongjihan-19` · `feat/web-detail-page-mockups` → `dev` · 14:12 병합 · 파일 13개 · +1086 −2
- 대화 기록: [20261209_detail_page_mockups.md](conversations/20261209_detail_page_mockups.md)
- 변경 내용

    **무엇을 바꿨나**
    서비스가 만들어 내보낼 결과물 상세페이지의 디자인 시안 3종(A 잡지형 흑백, B 사양서·타일형 네이비 격자, C 이야기형 숲색)과, 한글판·영어판을 나란히 보는 비교 화면을 `apps/web/templates/mockups/`에 추가했습니다. 세 시안은 내용이 같고 화면 구성과 색만 다릅니다.

    **왜 바꿨나**
    지금 상세페이지 틀 v0는 시연 데이터에 없는 칸을 숨겨 바이어가 볼 정보가 적었습니다. 참고 상세페이지(크몽·스톰데이즈·툴디)의 배치를 참고해, `page_structure.md`의 모든 칸이 사진과 글 자리로 보이는 틀 후보를 만들었습니다. 고른 시안은 다음 작업에서 `detail_page.*` 틀에 옮깁니다.

    정한 것 (2026-12-09)
    - 결과물 페이지이므로 위쪽 메뉴(섹션 이동 버튼) 없음
    - 내용은 `demo_data.js`·`page_structure.md` 값만. 자료에 없는 칸은 항목 이름으로 된 점선 빈칸
    - 가상 이름(MUYEONG, M-07, 무영광학)은 "브랜드명·상품명·회사명" 빈칸
    - 예시 안경은 `apps/web/eyewear3d.js`를 복사하지 않고 불러 씀. 착용 사진은 `drawing.js`와 같은 방식(Unsplash 모델 사진 + 예시 안경 합성)
    - 한국어 색 이름은 블랙·실버·브라운, 화면의 "원산지" 칸 이름은 "제조국" (`page_structure.md`는 그대로)
    - 바이어 고민 제기·시험 수치 블록은 넣지 않음
- 미확인
    - | 5 | 휴대폰 화면이 깨지지 않는다 | - | 미확인 |

### [#81](https://github.com/LLM-Academy/llm-02-p2-team05/pull/81) docs/plan: As-Is → To-Be 시나리오 v1 추가

- `lovechoi527` · `docs/plan-scenario-asis-tobe` → `dev` · 14:22 병합 · 파일 3개 · +134 −1
- 대화 기록: [20261209_scenario_asis_tobe.md](conversations/20261209_scenario_asis_tobe.md)
- 변경 내용

    **무엇을 바꿨나**
    박정호 대표(가상 페르소나) 한 사람의 하루를 두 번 쓴 As-Is → To-Be 시나리오 v1을 추가했습니다. As-Is 7장면, To-Be 8장면이고 이용 흐름 v1 2절의 장면(S1~S6)과 1:1로 맞췄습니다.

    - 이용 흐름 v1 S4의 "초청 메일"은 KOTRA 공고 원문에 맞춰 "관심 바이어에게 직접 연락하는 메일"로 썼습니다. 공고에는 명단을 받은 업체가 직접 연락한다고만 있습니다.

    **왜 바꿨나**
    강의 양식("같은 사람의 두 하루")에 맞춘 시나리오가 없었습니다. 이용 흐름 v1의 장면표를 사람의 하루로 풀어 발표와 시연에서 쓰기 위해서입니다.

### [#82](https://github.com/LLM-Academy/llm-02-p2-team05/pull/82) docs/plan: 이용 흐름 v1의 초청 메일 표현을 바이어 연락 메일로 맞춤

- `lovechoi527` · `docs/plan-usage-flow-buyer-mail` → `dev` · 14:41 병합 · 파일 2개 · +36 −2
- 대화 기록: [20261209_usage_flow_buyer_mail.md](conversations/20261209_usage_flow_buyer_mail.md)
- 변경 내용

    **무엇을 바꿨나**
    이용 흐름 v1의 S4 장면(64행)과 US4 유저 스토리(101행)에 있던 "초청 메일"을 "관심 바이어에게 직접 연락하는 메일"로 바꿨습니다. S4 근거는 "여정 E1·E4"에서 "여정 E1"로 줄였습니다.

    **왜 바꿨나**
    시나리오 v1 PR(#81)에서 KOTRA MIDO 2027 공고(E1)에 맞춰 같은 표현을 바꿨습니다. 공고에는 명단을 받은 업체가 바이어에게 직접 연락한다고 되어 있고, "초청장"이나 보내는 시기는 없습니다. 두 문서의 표현을 맞추려는 수정입니다. 서비스는 메일 본문을 쓰지 않고, 메일에 붙일 링크와 QR까지만 만듭니다(US4). 이 범위는 바뀌지 않습니다.

### [#83](https://github.com/LLM-Academy/llm-02-p2-team05/pull/83) fix/웹: 상세페이지 시안 모바일 가로 스크롤 고치기

- `lovechoi527` · `fix/mockup-mobile-overflow` → `dev` · 14:41 병합 · 파일 2개 · +35 −0
- 대화 기록: [20261209_mockup_mobile_overflow.md](conversations/20261209_mockup_mobile_overflow.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지 시안 3종(#80)이 휴대폰 폭(375px)에서 옆으로 스크롤되던 문제를 고쳤습니다. `anim.js`에 폭 720px 이하에서는 옆에서 들어오는 등장 효과를 아래에서 올라오는 효과로 바꾸는 규칙 한 줄을 넣었습니다.

    **왜 바꿨나**
    원인은 사진·그림 칸의 폭이 아니라 등장 애니메이션이었습니다. `data-reveal="left"`·`"right"` 칸이 화면에 들어오기 전까지 옆으로 48px 밀려 있어서, 페이지가 화면보다 A 48px, B 30px, C 26px 넓었습니다. 넓은 화면의 동작, 인물 사진, 색, 글꼴, 흐르는 띠 문구는 바꾸지 않았습니다.
- 미확인
    - | 4 | 실제 휴대폰 | 확인 안 함 | 미확인 |

### [#84](https://github.com/LLM-Academy/llm-02-p2-team05/pull/84) docs/plan: 서비스 기획에 상세페이지 테마 고르기 추가

- `lovechoi527` · `docs/plan-theme-selection` → `dev` · 14:41 병합 · 파일 3개 · +92 −5
- 대화 기록: [20261209_plan_theme_selection.md](conversations/20261209_plan_theme_selection.md)
- 변경 내용

    **무엇을 바꿨나**
    서비스 기획 v1에 "상세페이지 테마 고르기"를 넣었습니다. 업체(사장님)가 상세페이지 시안 A·B·C(#80) 가운데 하나를 고르고, 그 테마의 색과 글꼴을 그대로 쓰고, 빈칸만 채워 완성하는 흐름입니다.
    - 이용 흐름: 홍보물 생성 바로 앞에 "테마 고르기" 단계 추가 (6단계 → 7단계)
    - 3절: "상세페이지 테마 고르기" 소절 (단계 표, 시안 3종 모양, 색은 그대로 둔다는 결정, 착용 사진은 샘플)
    - 8절: 테마 관련 정할 것 한 줄

    **왜 바꿨나**
    시안 점검 뒤 소형님 결정: 테마 선택 방식을 기획서에 넣고, 시안 색과 샘플 인물 사진은 지금 그대로 둠.

    정하지 않은 것은 `[결정 필요]`로 두었습니다: 업체당 하나인지 제품마다인지, 나중에 바꿀 수 있는지, 책자·인스타도 같은 테마를 따르는지. 숫자나 가격은 넣지 않았습니다.
- 미확인
    - | 5 | html 화면 | 브라우저로 열어 보지 않음 | 미확인 |

### [#85](https://github.com/LLM-Academy/llm-02-p2-team05/pull/85) rename/문서: apps/web·docs를 주제 폴더로 정리

- `so-jung0729` · `rename/repo-folder-structure` → `dev` · 14:45 병합 · 파일 89개 · +389 −325
- 대화 기록: [20261209_folder_structure.md](conversations/20261209_folder_structure.md)
- 변경 내용

    **무엇을 바꿨나**
    `apps/web/`의 js·css·이미지를 `js/`·`css/`·`assets/`로, `docs/plan/`·`docs/research/`의 문서를 주제별 하위 폴더로 옮기고, 옮긴 파일을 가리키는 링크를 모두 새 경로로 고쳤습니다.

    **왜 바꿨나**
    파일이 폴더 하나에 다 나열되어 있어 찾기 어려웠습니다 (`apps/web` 바로 아래 13개, `docs/plan` 32개, `docs/research` 21개). 이동만 하고 문서 내용은 바꾸지 않았습니다. 바뀐 글자는 경로뿐입니다.
- 미확인
    - | 5 | Vercel 미리보기에서 첫 화면이 뜬다 | PR 미리보기 주소 | 미확인 |

### [#86](https://github.com/LLM-Academy/llm-02-p2-team05/pull/86) feat/웹: 첫 화면 사진·상자, EyeOn 소개, 브랜드 정보 대화

- `pmj1124` · `feat/web-top-menu` → `dev` · 14:52 병합 · 파일 7개 · +253 −74
- 대화 기록: [20261209_web_home_brand_chat.md](conversations/20261209_web_home_brand_chat.md)
- 변경 내용

    **무엇을 바꿨나**
    웹 시안의 첫 화면(메뉴, 모델 사진, 누를 수 있는 결과물 상자)을 고치고, EyeOn 소개 페이지를 추가했습니다. '우리 공장'은 '브랜드 정보'로 바꿔 대화형으로 묻게 했습니다.

    **왜 바꿨나**
    - 서비스 대상은 공장이 아니라 자체 브랜드입니다. 그래서 공장 이야기를 모두 빼고, 브랜드의 철학·시작한 이야기·강점·대표님 한마디를 묻도록 바꿨습니다. 질문 항목은 안경 브랜드 소개 페이지 3곳(Barton Perreira, illesteva, MOSCOT)과 국내 기사를 참고했습니다.
    - 문구가 바이어만 보고 있어서, 손님(소비자)도 함께 보도록 다시 썼습니다.
    - 결과물 상자를 누르면 예시 화면이 새 탭으로 열립니다. 예시 화면은 저장하지 않습니다.
- 미확인
    - | 6 | 사진 사용 동의 문구가 바뀌었다 | 직접 사진을 올려야 보이는 화면이라 코드만 확인 | 미확인 |

### [#87](https://github.com/LLM-Academy/llm-02-p2-team05/pull/87) docs/기획: 제품 사진 속성 표 v1 추가

- `lovechoi527` · `docs/plan-products-vision-schema` → `dev` · 15:10 병합 · 파일 2개 · +49 −0
- 대화 기록: [20261209_products_vision_schema.md](conversations/20261209_products_vision_schema.md)
- 변경 내용

    **무엇을 바꿨나**
    사진 한 장에서 뽑을 제품 속성 15개를 표로 정리했습니다 (`docs/plan/20261209_products_vision_v1.csv`). 열은 속성명, 사진 판별 가능 여부(가능·부분·불가, 불가는 업체 입력), 확신도 기준, 업체 확인 필요 여부, R4 제품 카드 항목 대응, 예시 값, 비고입니다.

    **왜 바꿨나**
    3일차 남은 항목 "제품 사진 → 속성 표(Day22)"의 최소판입니다. 사진이 실제로 없어서 어떤 속성을 사진에서 얻고 어떤 것을 업체 메모로 받을지 먼저 정합니다.
- 미확인
    - | 실제 사진과 대조 | 사진 없음 | 미확인 |

### [#88](https://github.com/LLM-Academy/llm-02-p2-team05/pull/88) docs/데이터: 자료 목록 빠진 항목 채우기

- `lovechoi527` · `docs/plan-data-gaps` → `dev` · 15:22 병합 · 파일 6개 · +86 −3
- 대화 기록: [20261209_data_gaps.md](conversations/20261209_data_gaps.md)
- 변경 내용

    **무엇을 바꿨나**
    앞선 점검에서 나온 빈 곳을 데이터·자료 목록과 명세에 채웠습니다.
    - 데이터·자료 목록에 R1 사진 요건(촬영 목록) 추가: 기본 3~4장, 근접 3종(힌지·코받침·템플 끝), 원산지 각인 사진
    - 제품 속성 표(#87)를 자료 목록 D40으로 등록 (본문 1-6절, CSV 40행)
    - 명세 5-1에 업체 확인 7개 항목의 확인 기록 표 추가 (값은 모두 미확인)
    - 분류표의 데이터·자료 목록 위치를 실제 파일로 고치고, 일일 목록의 CSV 행 수를 38 → 40으로 고침

    **왜 바꿨나**
    사진 요건, 속성 표 등록, 확인 기록 칸이 문서에 없었고, 분류표와 일일 목록의 위치·행 수가 실제와 달랐습니다.

    **남긴 결정 항목**
    - `[결정 필요]` 근접 사진 촬영 거리·해상도 기준 (검수 근거표와 함께 정함)
    - `[팀 기준]` 확인 기록의 확인자는 개인 이름 대신 역할로 씀
    - 이번 PR에서 뺀 것: 검수 근거표, 착용 사진 시험 기준, R3·R4 경계, R7 톤 규칙표

### [#89](https://github.com/LLM-Academy/llm-02-p2-team05/pull/89) docs/데이터: R1 사진 요건에 촬영 임시 기준 넣기

- `lovechoi527` · `docs/plan-shoot-standard` → `dev` · 15:23 병합 · 파일 7개 · +121 −3
- 대화 기록: [20261209_shoot_standard.md](conversations/20261209_shoot_standard.md)
- 변경 내용

    **무엇을 바꿨나**
    자료 목록 R1 사진 요건의 "촬영 거리, 해상도 기준 `[결정 필요]`"를 `[임시 기준]`으로 바꾸고 값을 적었습니다.
    - 거리: 정면 기준 30~40cm
    - 해상도: 긴 변 2000px 이상
    - 배경: 흰색 또는 밝은 단색
    - 빛: 창가 자연광
    - 근접 컷: 확대하지 않고 가까이 가서 찍음, 초점이 맞아야 함

    **왜 바꿨나**
    촬영 요건에 기준이 비어 있어 업체에 안내할 수 없었습니다. 실제로 찍어 본 뒤 조정하는 임시 값이고, 근거 자료 없이 정한 값이라고 문서에 적었습니다.
- 미확인
    - | 3 | 실제 촬영으로 값이 맞는지 | 하지 않음 | 미확인 |

### [#90](https://github.com/LLM-Academy/llm-02-p2-team05/pull/90) docs/문서: docs/README의 design 행에 favicon.ico 위치 바로잡기

- `lovechoi527` · `docs/readme-design-path` → `dev` · 15:23 병합 · 파일 2개 · +29 −1
- 대화 기록: [20261209_readme_design_path.md](conversations/20261209_readme_design_path.md)
- 변경 내용

    **무엇을 바꿨나**
    `docs/README.md`의 `design/` 행 한 줄을 실제 파일 위치에 맞췄습니다. 로고·파비콘 PNG는 `apps/web/assets/`, `favicon.ico`만 `apps/web/` 바로 아래입니다.

    **왜 바꿨나**
    #74에서 적은 `apps/web/public/` 경로는 #85에서 이미 `apps/web/assets/`로 고쳐졌습니다. 남은 차이는 `favicon.ico` 위치 하나였습니다 (CLAUDE.md 이미지 규칙과 같게 맞춤).

### [#91](https://github.com/LLM-Academy/llm-02-p2-team05/pull/91) docs/plan: 시나리오의 초청 메일 문장, To-Be 순서, 하루 표 설명 고치기

- `lovechoi527` · `docs/plan-scenario-fixes` → `dev` · 15:29 병합 · 파일 2개 · +33 −2
- 대화 기록: [20261209_scenario_fixes.md](conversations/20261209_scenario_fixes.md)
- 변경 내용

    **무엇을 바꿨나**
    As-Is → To-Be 시나리오 v1(#81)의 점검에서 나온 세 군데를 고쳤습니다. 표와 시각은 바꾸지 않고 메모 문장만 고쳤습니다.
    1. **"초청 메일" 문장 (4절):** #82에서 이용 흐름 S4가 "바이어 연락 메일"로 바뀌었는데 시나리오에는 옛 표현이 남아 있었습니다. 단어만 바꾸면 뒷말("논문의 표현")과 어긋나서 "'초청장'은 논문(E4)의 표현이라 이용 흐름도 '바이어 연락 메일'로 맞췄다"로 다시 썼습니다.
    2. **To-Be 순서 (3절):** B6(S5, 18:05)이 B7(S4, 18:10)보다 먼저입니다. 링크를 보내기 전에 거래 조건을 확인하는 쪽이 자연스러워서 행과 시각은 그대로 두고, 장면 번호 순서와 다른 이유를 메모 한 줄로 적었습니다. 행 순서를 바꾸면 보낸 뒤에 조건을 확인하는 흐름이 됩니다.
    3. **하루 표 설명 (1절):** "하루 표를 그대로 쓴다"를 "하루 표에서 가져왔다. 오전 라인 작업(09:00~12:00)은 홍보 장면과 관계없어 뺐다"로 고쳤습니다. 행을 넣으면 A·B 번호가 모두 밀려 대응표와 메모를 다 고쳐야 해서 문장을 고치는 쪽을 골랐습니다. 프로필 1절 하루 표와 맞습니다.

    **왜 바꿨나**
    문서 안의 설명이 실제 표나 다른 문서와 맞지 않았습니다.

### [#92](https://github.com/LLM-Academy/llm-02-p2-team05/pull/92) docs/plan: 결과물 범위를 4종, 상세페이지 먼저로 문서 맞추기

- `lovechoi527` · `docs/plan-deliverable-order` → `dev` · 16:30 병합 · 파일 5개 · +49 −16
- 대화 기록: [20261209_deliverable_order.md](conversations/20261209_deliverable_order.md)
- 변경 내용

    **무엇을 바꿨나**
    결과물 범위를 "4종, 상세페이지 먼저"(2026-12-09 소형님 결정)로 세 문서에 맞췄습니다. 상세페이지를 실제로 만드는 작업은 넣지 않았습니다.
    - **이용 흐름 v1 0절:** `[결정 필요]`를 "결과물 범위: 4종, 상세페이지 먼저"로 바꿈. 명세를 "영어 상세페이지 1종"이라고 적은 옛 비교표를 지움 (명세는 이미 4종). 착용 사진·책자·인스타는 "그다음"
    - **명세 6절:** 결과물 행과 범위 메모에 "상세페이지 먼저, 나머지 3종은 그다음"
    - **서비스 기획 v1 (md·html):** 0절의 "어느 쪽으로 갈지 정해야 한다"를 결정 내용으로, 5절 첫 문장에 만드는 순서, 8절에 남은 결정. html 8절의 옛 질문(1종이냐 4종이냐)은 남은 결정으로 바꿈

    **왜 바꿨나**
    서비스 기획 v1은 "4종 확정", 이용 흐름 0절은 `[결정 필요]`, 그리고 이용 흐름이 명세를 "1종"이라고 적고 있어 서로 맞지 않았습니다.

    **남긴 결정 항목**
    - `[결정 필요]` 착용 사진, 책자, 인스타 글 사이의 만드는 순서

    **이번에 고치지 않은 곳**
    - 유저 플로우 v3 3절: 결과물 범위가 `[결정 필요]`로 남아 있고, 그림이 착용 사진을 기본 흐름에 둡니다. 그림까지 고쳐야 해서 뺐습니다.
    - 피드백 분류표 C5, 일일 목록 18행의 범위 메모

### [#93](https://github.com/LLM-Academy/llm-02-p2-team05/pull/93) docs/리서치: LangGraph·RAG·메모리 기술 정리와 우리 필요 여부

- `so-jung0729` · `docs/research-langgraph-tech-map` → `dev` · 16:30 병합 · 파일 3개 · +211 −1
- 대화 기록: [20261209_langgraph_tech_map.md](conversations/20261209_langgraph_tech_map.md)
- 변경 내용

    **무엇을 바꿨나**
    위키독스 「LangGraph 가이드북 [ver 1.0+]」 목차를 기준으로 LangGraph·LangChain·RAG·메모리 등 기술을 정리하고, 우리 에이전트에 필수 / 나중 / 안 씀으로 판정한 문서를 추가했습니다. 책에 없지만 필요한 기술(렌더, 이미지 처리, 평가 세트, 파일 저장, 비용 제한 등)도 9절에 넣었습니다.

    **왜 바꿨나**
    서버·에이전트 구현 전에 어떤 기술을 먼저 익히고 무엇을 빼도 되는지 팀이 한 곳에서 보기 위해서입니다. 여러 LLM(Claude·Gemini)을 바꿔 쓰는 계획에 맞춰 LangGraph + LangChain 모델 층 구성을 기준으로 했습니다.
- 미확인
    - | 3 | 각 장 본문 내용과 설명이 맞다 | 본문은 열지 않음, 문서에 `[확인 필요]` 표시 | 미확인 |
    - | 4 | 9절 라이브러리 설명이 맞다 | 작성자 지식 기준 | 미확인 |

### [#94](https://github.com/LLM-Academy/llm-02-p2-team05/pull/94) docs/research: 상세페이지 주장-근거 표 v1 추가

- `lovechoi527` · `docs/research-evidence-table` → `dev` · 16:43 병합 · 파일 2개 · +169 −0
- 대화 기록: [20261209_evidence_table.md](conversations/20261209_evidence_table.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지·명세의 주장에 근거 자료 id(D번호)와 판정을 붙인 주장-근거 표 v1과 팩트체크 체크리스트를 추가합니다. 근거는 `dev`의 데이터·자료 목록(D01~D40)과 출처 목록에서만 가져왔습니다. 근거가 없는 주장은 "확인 안 됨"으로 두고, 숫자를 지어내지 않았습니다.

    **왜 바꿨나**
    점검에서 분류표의 "검수 기준(factcheck·evidence, 주장-근거 표)"이 비어 있다고 나왔습니다. 검수 에이전트와 사람 검수자가 주장을 대조할 기준표가 필요합니다.

    판정 개수: 확인됨 12, 일부 확인 16, 확인 안 됨 12, 상충 3 (합계 43행).
    - 확인 안 됨 12건과 상충 3건은 본문에 그대로 드러냈습니다. 예: 인공지능기본법 시행일 (2026-01-22와 2026-07-21 상충), 대외무역관리규정 제86조 부가가치 비율 (원문 대조 안 함), 페르소나·시연 브랜드의 지어낸 값.
    - 판정은 자료 목록의 상태·메모를 따랐습니다. 원문 주소를 이번에 다시 열어 숫자를 대조하지는 않았습니다.
    - [미검증] 3건: 829곳 기준 (출처 확인 필요), 인공지능기본법 시행일 (2026-01-22 대 2026-07-21), K-stat 2024 값 (파일 직접 읽기 못함). 원문을 열지 못해 정하지 않았습니다.
- 미확인
    - | 5 | 원문 링크가 열리는지 | 이번에 다시 열지 않음 (자료 목록의 링크 확인일 2026-12-09 기준) | 미확인 |
    - | 6 | 숫자를 원문과 다시 대조 | 이번에 다시 열지 않음 | 미확인 |

### [#95](https://github.com/LLM-Academy/llm-02-p2-team05/pull/95) docs/research: 주장-근거 표 정정 (829곳 표기, 미검증 표시)

- `lovechoi527` · `docs/research-evidence-table` → `dev` · 16:46 병합 · 파일 2개 · +4 −5
- 대화 기록: [20261209_evidence_table.md](conversations/20261209_evidence_table.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지·명세의 주장에 근거 자료 id(D번호)와 판정을 붙인 주장-근거 표 v1과 팩트체크 체크리스트를 추가합니다. 근거는 `dev`의 데이터·자료 목록(D01~D40)과 출처 목록에서만 가져왔습니다. 근거가 없는 주장은 "확인 안 됨"으로 두고, 숫자를 지어내지 않았습니다.

    **왜 바꿨나**
    점검에서 분류표의 "검수 기준(factcheck·evidence, 주장-근거 표)"이 비어 있다고 나왔습니다. 검수 에이전트와 사람 검수자가 주장을 대조할 기준표가 필요합니다.

    판정 개수: 확인됨 13, 일부 확인 16, 확인 안 됨 12, 상충 2 (합계 43행).
    - 확인 안 됨 12건과 상충 2건은 본문에 그대로 드러냈습니다. 예: 인공지능기본법 시행일 (2026-01-22와 2026-07-21 상충), 대외무역관리규정 제86조 부가가치 비율 (원문 대조 안 함), 페르소나·시연 브랜드의 지어낸 값.
    - [미검증] 2건: 인공지능기본법 시행일 (법령 목록 2026-07-21 대 뉴시스 기사 2026-01-22), K-stat 2024 값 (동적 페이지라 열지 못함). 계도기간 1년은 기사 설명이라 [미검증]입니다. 829곳은 2020년 기사 원문으로 "국내 안경 제조업체 829곳 중 611곳(73.7%)가 대구에 있어"를 확인해 "전국 829곳 중 대구 611곳"으로 정정했습니다.
    - 판정은 자료 목록의 상태·메모를 따랐습니다. 원문 주소를 이번에 다시 열어 숫자를 대조하지는 않았습니다.
- 미확인
    - | 5 | 원문 링크가 열리는지 | 이번에 다시 열지 않음 (자료 목록의 링크 확인일 2026-12-09 기준) | 미확인 |
    - | 6 | 숫자를 원문과 다시 대조 | 이번에 다시 열지 않음 | 미확인 |

### [#96](https://github.com/LLM-Academy/llm-02-p2-team05/pull/96) docs: 메타데이터에 D40 제품 속성 표 추가

- `lovechoi527` · `docs/metadata-d40` → `dev` · 17:02 병합 · 파일 1개 · +1 −0
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    메타데이터 CSV에 D40 행(제품 속성 표 v1)을 추가했습니다. 출처는 "팀 작성(내부 자료)"입니다.

    **왜 바꿨나**
    자료 목록(`20261209_data_sources_v1.csv`)에는 D40이 있는데 메타데이터에는 D39까지만 있어 두 파일의 행 수가 달랐습니다. 이제 둘 다 40행입니다.

### [#97](https://github.com/LLM-Academy/llm-02-p2-team05/pull/97) docs/spec: 가상 모델 추천을 FLUX로, 명세 v2 구조도를 SVG로

- `so-jung0729` · `docs/spec-flux-model` → `dev` · 17:18 병합 · 파일 8개 · +319 −22
- 대화 기록: [20261209_virtual_model_flux.md](conversations/20261209_virtual_model_flux.md)
- 변경 내용

    **무엇을 바꿨나**
    가상 모델(합성 A) 추천을 Gemini 이미지에서 Cloudflare Workers AI FLUX.1 [schnell]로 바꾸고, 에이전트 명세 v2의 HTML 구조도 두 개를 SVG 파일로 뽑아 md 안에 넣었습니다. 예전 그림 3개의 가상 모델 이름표도 FLUX로 맞췄습니다.

    **왜 바꿨나**
    가상 모델은 API로 부를 수 있고 무료로 시작할 수 있어야 합니다 (하루 10,000 Neurons 무료, 2026-12-09 Cloudflare 가격 페이지 확인). 구조도는 md에서 바로 보이도록 SVG로 둡니다. `dev`의 `docs/daily/20261209/README.md` · `docs/spec/20261209_doc_alignment_v1.md`가 이미 `agent_architecture_v2.svg` · `agent_graph_v2.svg`를 가리키고 있어 지금은 링크가 깨져 있는데, 이 PR로 고쳐집니다.
- 미확인
    - | 3 | GitHub에서 md와 SVG가 제대로 보인다 | PR 미리보기 | 미확인 |
    - | 4 | FLUX로 안경 없는 정면 얼굴이 나온다 | 직접 생성 | 미확인 `[확인 필요]` |

### [#98](https://github.com/LLM-Academy/llm-02-p2-team05/pull/98) docs: 속성 표 스키마, 오케스트레이터 문서, 3일차 JSON 확정 반영

- `lovechoi527` · `docs/schema-orchestrator-readme` → `dev` · 17:18 병합 · 파일 4개 · +96 −17
- 대화 기록: [20261209_schema_orchestrator_json.md](conversations/20261209_schema_orchestrator_json.md)
- 변경 내용

    **무엇을 바꿨나**
    - 제품 속성 표(`products_vision_v1.csv`)에 자료형, 허용 값, 필수 여부 열 3개를 추가했습니다. 기존 8개 열과 값은 그대로입니다.
    - 오케스트레이터 문서를 `docs/agent/orchestrator.md`로 새로 만들었습니다. 노드 13개 목록, 사람 확인 지점, 되돌림 규칙을 담고 자세한 내용은 에이전트 구조 설계 v1의 5절로 링크합니다.
    - 3일차 README에 "저장 형식: JSON으로 확정 (2026-12-09)" 문단을 추가하고, 데이터 명세 행의 저장 형식 표시를 같은 내용으로 맞췄습니다.

    **왜 바꿨나**
    - 체크리스트에 남아 있던 "제품 사진 → 속성 표" 스키마 항목과 "에이전트 파이프라인(orchestrator.md)" 항목을 채우기 위해서입니다.
    - 상세페이지 틀이 이미 JSON을 읽고, 중첩 구조가 CSV로 맞지 않아 저장 형식은 JSON으로 정했습니다.
    - 오케스트레이터 문서는 CLAUDE.md의 폴더 기준에 따라 `docs/agent/`에 두었습니다.
- 미확인
    - | 3 | `orchestrator.md`의 5절 링크가 열린다 | 파일 경로와 앵커를 대조 | 미확인 (렌더링 미확인) |
    - | 4 | 3일차 README 문단이 렌더링된다 | 마크다운 미리보기 | 미확인 |

### [#99](https://github.com/LLM-Academy/llm-02-p2-team05/pull/99) docs/spec: 에이전트 구조 3층 · 결과물별 시안 · 새 이용 순서

- `so-jung0729` · `docs/spec-agent-architecture` → `dev` · 17:19 병합 · 파일 11개 · +1014 −354
- 대화 기록: [20261209_agent_brand_output_runs.md](conversations/20261209_agent_brand_output_runs.md)
- 변경 내용

    **무엇을 바꿨나**
    에이전트 구조 설계(`docs/spec/20261209_agent_architecture_v1.md`)를 다시 썼습니다.
    - 3층 구조: 기초(브랜드 · 제품 에이전트) → 재료(룩북 · 카피북 · 정보 그래픽) → 결과물 에이전트 4개. 결과물은 상세페이지(블록 채우기형) · 인스타(배치형) · 카탈로그(조립 + 반복형) · 홈페이지(증분 갱신형)로 구조가 다릅니다.
    - 결과물마다 HTML 디자인 시안을 따로 둡니다. 이용 순서는 결과물 · 시안 → 브랜드 → 제품 → 모델 시안 → 챗으로 고치기 → 승인입니다.
    - 제품 · 브랜드 에이전트는 점검 + 대화형입니다. 점검 기준은 모든 시안의 블록 · 정보 그래픽 · 룩북 촬영 목록 · 전략 · 표시 규칙에서 모읍니다.
    - 피드백은 공용 피드백 해석이 6개 범위로 나누고, 재료가 바뀌면 "반영할까요?"만 붙입니다.
    - 그림 6개를 새로 그렸고, 참고 자료(상세페이지 참고 · 착용 사진 방법 · LangGraph 기술 정리)와 설계의 차이를 문서 2개로 남겼습니다.

    **왜 바꿨나**
    결과물마다 하는 일이 달라 에이전트 하나 + 실행 3개 구조로는 담기 어려웠습니다. 결과물을 만드는 도중에 빠진 정보를 채우는 방식은 결과물 에이전트가 아래층을 불러야 하고 같은 재료를 동시에 요청하는 문제가 생겨서, 브랜드 · 제품 · 모델 시안을 결과물 앞에서 차례로 채우는 순서로 바꿨습니다. 지금 웹의 쇼룸 · 도록 · 컬러(`DESIGNS`)는 시안이 아니라 테마라서, 홈페이지 시안은 "없음 (새로 만듦)"으로 바로잡았습니다.
- 미확인
    - | 4 | GitHub에서 md와 SVG가 제대로 보인다 | PR 미리보기 | 미확인 |

### [#100](https://github.com/LLM-Academy/llm-02-p2-team05/pull/100) rename/보관: agent_intake_v1.svg를 archive로 옮김

- `so-jung0729` · `rename/archive-agent-intake` → `dev` · 17:20 병합 · 파일 3개 · +42 −0
- 대화 기록: [20261209_archive_agent_intake.md](conversations/20261209_archive_agent_intake.md)
- 변경 내용

    **무엇을 바꿨나**
    `docs/spec/images/agent_intake_v1.svg`(입력 정리 흐름 그림)를 `git mv`로 `archive/docs_spec_images/`에 옮기고, `archive/README.md` 보관 목록에 한 줄 더했습니다.

    **왜 바꿨나**
    에이전트 구조 설계(#99)에서 입력 정리 흐름이 제품 에이전트(점검 + 대화형)로 대체되어, 설계 문서가 이 그림을 더 쓰지 않습니다. 대체 그림은 `docs/spec/images/agent_product_v1.svg`입니다. 이동 PR에 내용 수정을 섞지 않는 규칙에 따라 SVG 안에는 대체 위치를 적지 않고, 보관 목록에만 적었습니다.

### [#101](https://github.com/LLM-Academy/llm-02-p2-team05/pull/101) docs/데일리: 3일차 입력 → 처리 → 결과 흐름 HTML · PDF 추가

- `so-jung0729` · `docs/daily-io-flow` → `dev` · 17:28 병합 · 파일 4개 · +325 −0
- 대화 기록: [20261209_daily_io_flow.md](conversations/20261209_daily_io_flow.md)
- 변경 내용

    **무엇을 바꿨나**
    3일차 산출물 "입력 → 처리 → 결과 흐름"을 HTML 한 장과 PDF(A4 가로 5쪽)로 추가하고, 3일차 daily README에 한 줄 추가했습니다.

    **왜 바꿨나**
    기존 이용 흐름 문서(`20261209_usage_flow_v1.md`)는 이전 에이전트 구조(그래프 하나, 노드 13개) 기준입니다. 새 에이전트 구조 설계(`docs/spec/20261209_agent_architecture_v1.md`)에 맞춰 내용을 정리했습니다. 기준은 3층 에이전트, 결과물별 시안, 이용 6단계입니다. 문서에 담은 것은 다음과 같습니다.
    - 판매자가 무엇을 넣으면 어떤 에이전트가 무엇을 처리해 무엇이 나오는지
    - 판매자가 확인하는 곳 3곳
    - 피드백 범위 6가지
- 미확인
    - | 4 | 다른 PC에서 PDF 글꼴이 같게 보인다 | - | 미확인 |

### [#102](https://github.com/LLM-Academy/llm-02-p2-team05/pull/102) docs/명세: 데이터 목록 · DB 구조 v1 추가

- `so-jung0729` · `docs/spec-data-inventory` → `dev` · 17:30 병합 · 파일 7개 · +911 −0
- 대화 기록: [20261209_spec_data_inventory.md](conversations/20261209_spec_data_inventory.md)
- 변경 내용

    **무엇을 바꿨나**
    일일 산출물인 HTML·PDF는 `docs/daily/20261209/`에, 원본 CSV·md와 DB 그림은 `docs/spec/`에 둡니다. 홍보물 에이전트가 쓰고 만드는 데이터 49종의 목록과 DB 구조(제안)를 추가했습니다. 목록의 기준 원본은 팀 메타데이터(`docs/research/data/20261209_metadata_v1.csv`)와 같은 칸 15개로 쓴 CSV이고, md·HTML·PDF(일일 산출물)는 이 CSV에서 만듭니다.

    **왜 바꿨나**
    웹과 에이전트를 만들기 전에, 어떤 데이터를 누가 만들고 어디에 두며 지금 무엇이 비어 있는지 한곳에서 보기 위해서입니다.
    - 번호는 `A-01`~`A-49`로 씁니다. 메타데이터의 `D01`~`D40`과 겹치지 않게 했고, 연결되는 곳은 근거에 적었습니다 (A-20 ↔ D40, A-24 ↔ D38).
    - `grade`는 누가 만든 값인지입니다: 업체 제공 14, 팀 작성 9, 팀 설정 1, AI 생성 11, 코드 생성 14.
    - `status`는 grade마다 다른 것을 봅니다.
      - 업체 제공: 받는 칸·화면이 있나
      - 팀 작성·팀 설정: 파일이 있나
      - AI 생성·코드 생성: 만드는 코드가 있나
    - 업체 값 중 웹 시안에 받는 곳이 아예 없는 것은 3개입니다: 브랜드 자료(로고·공방 사진·소개 글), 브랜드 디자인, 판매자 계정. 칸이 일부만 있는 것은 10개입니다.
- 미확인
    - | 5 | PDF 쪽 나눔이 자연스럽다 | 쪽마다 확인하지 않음 | 미확인 |

### [#103](https://github.com/LLM-Academy/llm-02-p2-team05/pull/103) docs/plan: spec.md v1 초안과 협업 업체 문구 제거

- `lovechoi527` · `docs/spec-v1` → `dev` · 17:55 병합 · 파일 4개 · +215 −5
- 대화 기록: [20261209_spec_v1.md](conversations/20261209_spec_v1.md), [20261209_spec_collab_removed.md](conversations/20261209_spec_collab_removed.md)
- 변경 내용

    **무엇을 바꿨나**
    4일차 체크리스트의 "spec.md v1" 초안을 `docs/plan/20261209_spec_v1.md`로 추가했습니다 (목표 · 사용자 · 기능 · 제약 · 완료 기준, 초안 상태). 확정본 `docs/plan/spec.md`에서는 협업 업체 문구를 지웠습니다. 머리말과 8절의 "협업 업체 1곳", "12/11 업체 확정"을 없애고 시연 대상을 가상 브랜드 `MUYEONG`으로 적었습니다.

    **왜 바꿨나**
    2026-12-09 소형님 결정으로 협업 업체를 두지 않기로 했습니다. 확정 명세가 이 결정과 어긋나 있었습니다. 초안의 기능 ID(H1~H8, X1~X11)는 기능 목록 v1을 따랐습니다.
- 미확인
    - | 4 | 상대 링크가 열린다 | 링크 검사 도구 실행 | 미확인 |

### [#104](https://github.com/LLM-Academy/llm-02-p2-team05/pull/104) docs/plan: 유저 스토리와 인수 조건 v1 (핵심 H1~H8)

- `lovechoi527` · `claude/project-thread-jnj3mn` → `dev` · 17:55 병합 · 파일 2개 · +200 −0
- 대화 기록: [20261209_user_stories_day4.md](conversations/20261209_user_stories_day4.md)
- 변경 내용

    **무엇을 바꿨나**
    - 4일차 LMS 항목 "유저 스토리 + 인수 조건" 초안 v1을 추가했습니다.
    - 기능 목록 v1의 핵심 8개(H1~H8)마다 스토리 하나와 인수 조건을 썼습니다. 스토리 형식은 "~로서, ~하고 싶다, ~하기 위해"이고, 인수 조건은 화면에서 예/아니오로 확인되는 문장만 씁니다.
    - 표기: `[결정 필요]` 팀이 정할 것, `[팀 기준]` 근거 없이 팀이 정한 값, `[미검증]` 근거나 측정이 없는 값.
    - 기준 문서인 기능 목록 v1(`origin/docs/feature-list-v1`, eb3b7d3)은 아직 `dev`에 없습니다 `[확인 필요]`. 핵심 개수와 이름은 이 문서가 기능 목록 v1을 따릅니다.
    - 범위: 핵심 8개를 모두 10일 안 목표로 두었습니다. 결과물은 상세페이지, 착용 사진, 영문 책자, 인스타 글 4종입니다 (2026-12-09 소형님 지시, 팀 확인 전). 업체 협업 내용은 넣지 않았고, 사용자는 안경테 제조사 대표 1명(페르소나 A)으로 씁니다.

    **왜 바꿨나**
    - 기존 이용 흐름 v1의 US1~US8은 기능 목록 v1과 단위가 맞지 않아, 기능 단위로 다시 쓴 스토리와 인수 조건이 필요했습니다.
    - 1차 커밋(a4d7cbb)은 초안이고, 2차 커밋(821b203)에서 기능 목록의 핵심 H1~H8 기준으로 다시 썼습니다.
- 미확인
    - | 2 | 문서 안의 상대 링크(기능 목록 v1, 이용 흐름 v1)가 열린다 | 링크 대상 파일 존재 여부 확인 | 미확인 (기능 목록 v1은 dev에 아직 없음) |

### [#105](https://github.com/LLM-Academy/llm-02-p2-team05/pull/105) feat/웹: 첫 화면 안경 사진형, EyeOn 소개 구역, 가입·간편 로그인 준비, 브랜드 정보 카드형

- `pmj1124` · `feat/web-home-photo-hero` → `dev` · 18:00 병합 · 파일 15개 · +701 −54
- 대화 기록: [20261209_web_home_photo_hero.md](conversations/20261209_web_home_photo_hero.md)
- 변경 내용

    **무엇을 바꿨나**
    첫 화면을 검정 배경 안경 사진형으로 바꾸고, 그 아래에 결과물 예시 그림 3개("사진 한 장이, 이렇게 달라집니다")와 EyeOn 소개 구역을 넣었습니다. 위쪽 메뉴(EyeOn 소개·디자인·이용 방법)는 없애고, 첫 화면에서는 위 줄을 검정으로 했습니다. 가입 화면에 Google 버튼을 넣고 간편 로그인 연결을 준비했으며(키·서버 없음), 브랜드 정보 입력을 대화형에서 한 화면 카드형으로 바꿨습니다.

    **왜 바꿨나**
    사장님이 첫 화면에서 바로 결과물 수준을 믿을 수 있게 실물 같은 안경 사진과 결과물 예시를 앞에 두었습니다. 3D 안경은 여러 번 시도했지만 실물감이 부족해 사진으로 바꿨습니다. 브랜드 정보는 대화로 하나씩 받으면 번거로워 한 화면에서 고르고 쓰게 했습니다.
- 미확인
    - | 6 | 간편 로그인이 실제로 된다 | 서버·키 없음 | 미확인 |
    - | 7 | Vercel 미리보기 화면 | PR 미리보기 | 미확인 |

### [#106](https://github.com/LLM-Academy/llm-02-p2-team05/pull/106) docs/plan: MVP 정의서 v1 초안

- `lovechoi527` · `claude/project-thread-13bpae` → `dev` · 18:03 병합 · 파일 2개 · +163 −0
- 대화 기록: [20261209_mvp_definition_v1.md](conversations/20261209_mvp_definition_v1.md)
- 변경 내용

    **무엇을 바꿨나**
    4일차 MVP 정의서 v1 초안을 추가했습니다. 기능 목록 v1의 핵심 8개(H1~H8)는 MVP 포함, 확장 11개(X1~X11)는 제외 범위로 정리했습니다.

    **왜 바꿨나**
    팀이 MVP 범위를 확정하기 전에 쓸 초안입니다. 근거 없는 값은 [미검증], 팀이 정할 값은 [결정 필요], 측정 전 목표는 [목표값]으로 표시했습니다. 기능 목록 v1은 dev에 아직 없고 docs/feature-list-v1 브랜치(커밋 eb3b7d3)에 있어서 그 커밋을 근거로 적었습니다. 명세 spec 3절(일본어·중국어 포함)과 기능 목록 X1(확장)의 불일치는 A2로 올렸습니다. 협업 업체 내용은 넣지 않았습니다.

### [#107](https://github.com/LLM-Academy/llm-02-p2-team05/pull/107) docs/README: 로고·파비콘 위치 문장을 실제 위치에 맞춤

- `so-jung0729` · `docs/readme-logo-path` → `dev` · 18:05 병합 · 파일 2개 · +31 −1
- 대화 기록: [20261209_readme_logo_path.md](conversations/20261209_readme_logo_path.md)
- 변경 내용

    **무엇을 바꿨나**
    README "볼 수 있는 곳" 아래의 로고·파비콘 위치 문장을 실제 위치로 고쳤습니다: PNG는 `apps/web/assets/`, `favicon.ico`만 `apps/web/` 바로 아래.

    **왜 바꿨나**
    README에는 "로고·파비콘은 `apps/web/` 바로 아래에 둡니다"라고 적혀 있었지만, 폴더 정리(#85) 뒤 PNG는 `apps/web/assets/`에 있습니다. CLAUDE.md "이미지" 절도 이 위치로 적혀 있어 README만 어긋나 있었습니다. 매일 저장소 점검에서 찾았습니다.

## 2026-12-10

### [#108](https://github.com/LLM-Academy/llm-02-p2-team05/pull/108) docs/plan: MVP 정의서에 일본어·중국어 판 포함 (A2 확정)

- `lovechoi527` · `claude/mvp-a2-ja-zh` → `dev` · 11:27 병합 · 파일 1개 · +17 −6
- 대화 기록: [20261209_mvp_definition_v1.md](conversations/20261209_mvp_definition_v1.md)
- 변경 내용

    **무엇을 바꿨나**
    MVP 정의서에서 A2(일본어·중국어 문구 포함 여부)를 포함으로 확정했습니다. X1(일본어·중국어 문구)을 MVP 포함 범위의 2-1절로 옮기고, 제외 범위는 확장 10개가 됐습니다. A13(일본어·중국어 문장 검수자, 미정)을 추가했습니다.

    **왜 바꿨나**
    소형님이 2026-12-09 일본어·중국어 판을 MVP에 넣으라고 지시했습니다. 명세 spec 3절 표기("영어 필수, 일본어·중국어 각 1개 추가")와 맞추기 위한 변경입니다. PR #106은 이미 병합돼 있어서 이 변경은 새 PR로 올립니다.
- 미확인
    - | 제목 정리와 링크 확인 | 문서 제목과 내부 링크를 확인하지 않음 | 미확인 |

### [#109](https://github.com/LLM-Academy/llm-02-p2-team05/pull/109) docs/plan: 4일차 팀 담당과 단계별 제작 일정 v1

- `lovechoi527` · `docs/team-plan-v1` → `dev` · 11:28 병합 · 파일 2개 · +144 −0
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - 4일차 팀 담당과 단계별 제작 일정 v1 (`docs/plan/20261209_team_plan_v1.md`)을 추가합니다.
    - 역할 표는 발표 자료 10쪽 분담(소형 기획, 민지 UI/UX, 소정 AI·DB, 성지 상세페이지·데이터)과 조장 박민지 기준입니다. 검증은 별도 담당을 두지 않습니다.
    - 단계 일정은 주요 진행 일정 이미지(12/10~12/18)에 맞췄습니다. 확인할 산출물도 이미지 기준입니다.
    - 부족한 부분(G1~G5)과 팀이 정할 결정(D1~D11)을 3절에 적었습니다.

    **왜 바꿨나**
    - 4일차 체크리스트의 "팀원별 담당 업무"와 "단계별 제작 일정"을 채우기 위해서입니다. 확인되지 않은 담당은 `미정`으로 둡니다.

### [#110](https://github.com/LLM-Academy/llm-02-p2-team05/pull/110) docs/plan: 4일차 기능 목록 v1 (X1 MVP 포함)

- `lovechoi527` · `docs/feature-list-v1` → `dev` · 11:28 병합 · 파일 2개 · +157 −0
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - 4일차 기능 목록 v1 (`docs/plan/20261209_feature_list_v1.md`)을 추가합니다.
    - X1(일본어·중국어 문구)을 확장 목록에서 빼고, MVP 포함 항목으로 옮겼다고 적었습니다. 확장은 11개에서 10개입니다.

    **왜 바꿨나**
    - 2026-12-09 소형님 결정으로 일본어·중국어 판을 MVP에 넣었습니다 (MVP 정의서 2-1절, A2). 기능 목록도 같은 기준으로 맞췄습니다.

### [#112](https://github.com/LLM-Academy/llm-02-p2-team05/pull/112) docs/plan: 2·3일차 기획 변경 이력 v1 (4일차 보완 기획안)

- `lovechoi527` · `docs/revision-log-v1` → `dev` · 11:28 병합 · 파일 2개 · +113 −0
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - 2·3일차(12/8, 12/9) 기획 변경 33건을 "바뀐 부분 / 왜 바꿨나 / 근거 PR"으로 정리한 변경 이력 v1 (`docs/plan/20261209_revision_log_v1.md`)을 추가합니다. 4일차 보완 기획안의 바탕입니다.
    - 근거 PR이 없는 1건(29번, R1 촬영 기준)은 "근거 없음"으로 표시했습니다. 이 값은 `[임시 기준]`이며 아직 `미확정`입니다.
    - 아직 `[결정 필요]`인 항목(AI 표시 문구, 테마 적용 범위, DB 표 이름, 근접 사진 거리)은 "남은 결정"으로 따로 적었습니다.

    **왜 바꿨나**
    - 4일차 준비물 "보완한 기획안: 바꾼 부분과 이유 한 줄씩"을 채우기 위해서입니다.

### [#113](https://github.com/LLM-Academy/llm-02-p2-team05/pull/113) docs/plan: 12/10 현직자 멘토링 피드백 추가

- `lovechoi527` · `docs/mentoring-feedback-1210` → `dev` · 11:28 병합 · 파일 3개 · +116 −1
- 대화 기록: [20261210_mentoring_feedback_pr.md](conversations/20261210_mentoring_feedback_pr.md)
- 변경 내용

    - 12/10 현직자 멘토링 회의록을 `docs/plan/feedback/20261210_mentoring_feedback_v1.md`로 추가 (원본 파일명의 한글을 영문 규칙에 맞춰 바꿈, 내용 동일)
    - `docs/README.md`의 `plan/feedback/` 설명에 새 파일 한 줄 추가

### [#114](https://github.com/LLM-Academy/llm-02-p2-team05/pull/114) docs/plan: 유저 플로우와 웹페이지 순서도 v4 초안 추가

- `so-jung0729` · `docs/plan-userflow-v4` → `dev` · 11:40 병합 · 파일 5개 · +396 −1
- 대화 기록: [20261210_userflow_v4.md](conversations/20261210_userflow_v4.md)
- 변경 내용

    **무엇을 바꿨나**
    안경 브랜드가 정보를 넣으면 판매처를 추천하고 그 판매처에 맞춘 상세페이지와 책자를 만드는 유저 플로우와 웹페이지 순서도(화면 10개) 초안을 추가했습니다.

    **왜 바꿨나**
    서비스 방향을 바꾸려는데 지금 흐름(v3)은 나라를 기준으로 홍보물 4종을 만드는 그림이라, 팀이 새 흐름을 보고 정할 자료가 필요했습니다. 아직 팀이 확정한 방향은 아닙니다 `[결정 필요]`.
- 미확인
    - | 3 | Figma에서 열어 고칠 수 있다 | - | 미확인 |

### [#115](https://github.com/LLM-Academy/llm-02-p2-team05/pull/115) docs/조사: AI 상세페이지 서비스 화면 구조 정리 추가

- `so-jung0729` · `docs/research-detail-page-tools` → `dev` · 12:12 병합 · 파일 19개 · +222 −1
- 대화 기록: [20261210_ai_detail_page_screens.md](conversations/20261210_ai_detail_page_screens.md)
- 변경 내용

    **무엇을 바꿨나**

    AI 상세페이지 제작 서비스 5곳(젠시, 제디터, GemPages, 드랩아트, PagePilot)의 화면을 캡처하고 구조를 비교한 HTML 문서를 추가했습니다.

    **왜 바꿨나**

    우리 서비스의 입력·편집 화면을 설계할 때 참고할 자료가 없었습니다. 편집 화면을 확인한 세 곳은 모두 왼쪽에 도구, 가운데에 결과물, 위쪽에 저장·내보내기를 두고 있었습니다.
- 미확인
    - | 3 | 휴대폰에서 화면이 깨지지 않는다 | - | 미확인 |
    - | 4 | GitHub Pages에서 열린다 | - | 미확인 |

### [#117](https://github.com/LLM-Academy/llm-02-p2-team05/pull/117) docs/발표: presentation 브랜치의 발표 자료를 dev에도 추가

- `so-jung0729` · `docs/presentation-sync-dev` → `dev` · 12:18 병합 · 파일 16개 · +523 −1
- 대화 기록: [20261210_presentation_sync_dev.md](conversations/20261210_presentation_sync_dev.md)
- 변경 내용

    **무엇을 바꿨나**
    `presentation` 브랜치(`d7e92d0`)의 `presentation/` 폴더 파일 14개를 `dev`에도 올리고, 발표 목록에 두 줄을 추가했습니다.

    **왜 바꿨나**
    지금까지의 발표 자료를 `dev`에서도 볼 수 있게 하려는 요청입니다.
- 미확인
    - | 4 | 병합 뒤 Pages가 정상이다 | 병합 전 | 미확인 |

### [#118](https://github.com/LLM-Academy/llm-02-p2-team05/pull/118) docs/조사: 상세페이지 경쟁사 레퍼런스 추가

- `so-jung0729` · `docs/research-detail-page-competitors` → `dev` · 15:07 병합 · 파일 40개 · +338 −1
- 대화 기록: [20261210_detail_page_competitors.md](conversations/20261210_detail_page_competitors.md)
- 변경 내용

    **무엇을 바꿨나**
    안경 도매, AI 상세페이지 제작 사이트, 외주 제작을 비교한 레퍼런스 HTML 2개와 캡처를 추가했습니다. v1은 가격·과정·장단점, v2는 화면·카테고리·상세페이지 구성 중심입니다.

    **왜 바꿨나**
    우리 상세페이지 제작 화면과 결과물을 정할 때 다른 곳의 실제 화면을 보고 비교하기 위해서입니다.
- 미확인
    - | 3 | Photta·드랩아트의 로그인 뒤 화면을 확인한다 | 로그인이 필요해 보지 못함 | 미확인 |

### [#120](https://github.com/LLM-Academy/llm-02-p2-team05/pull/120) docs/조사: 브랜드와 판매처 매칭 기준 추가

- `so-jung0729` · `docs/research-eyewear-category` → `dev` · 15:41 병합 · 파일 2개 · +194 −0
- 대화 기록: [20261210_eyewear_matching_criteria.md](conversations/20261210_eyewear_matching_criteria.md)
- 변경 내용

    **무엇을 바꿨나**
    안경 브랜드를 국내 판매처·해외 바이어와 매칭하는 기준(의견)과, 근거로 본 쇼핑몰 15곳의 카테고리 조사를 추가했습니다.

    **왜 바꿨나**
    팀 조사 과제 4번 "안경 카테고리 기준"입니다. 확정이 아니라 **팀이 의견을 나누기 위한 자료**입니다.

    - 1단계: 거래가 되는 곳만 남기기 (제품 종류, 가격대, 주문 수량, 파는 방법, 나라)
    - 2단계: 잘 팔 수 있는 곳을 위로 (소재와 주 고객을 중요하게 봄)
    - 도매는 경쟁사라서 매칭 대상에서 뺐습니다.
- 미확인
    - | 4 | 매칭 기준이 업체·판매처의 실제 거래와 맞다 | 업체·판매처 확인 필요 | 미확인 |

### [#121](https://github.com/LLM-Academy/llm-02-p2-team05/pull/121) docs/조사: 안경 업계 현황과 주체별 VOC 추가

- `so-jung0729` · `docs/research-eyewear-voc` → `dev` · 15:42 병합 · 파일 21개 · +3140 −1
- 대화 기록: [20261210_eyewear_voc.md](conversations/20261210_eyewear_voc.md)
- 변경 내용

    **무엇을 바꿨나**
    안경 업계가 돌아가는 방식과 주체별(안경 업체, 도매상, 온라인 도매몰, 안경원, 소비자, 해외 안경원) VOC를 정리하고, 근거 자료를 CSV로 추가했습니다.

    **왜 바꿨나**
    기획이 "중계 사이트 + 상세페이지 제작"으로 바뀌어서, 이 서비스가 왜 필요한지 보여 줄 근거가 필요했습니다.

    **핵심 결과**
    - 안경 업체의 가장 또렷한 어려움은 **팔 곳을 찾기 어렵다**는 것입니다.
    - 도매상과 온라인 도매몰은 **경쟁자**로 정리했습니다.
    - "상세페이지 만들기가 힘들다"고 안경 업체가 직접 한 말은 찾지 못했습니다.
- 미확인
    - | 4 | VOC가 원문과 맞다 | 진저아이웨어 대표 2023년 인터뷰 1건만 이번에 원문 대조 | 미확인 (나머지는 대부분 조사 도구 요약 기준) |
    - | 5 | Pages에서 흐름도(mermaid)가 보인다 | 배포 전이라 확인 못 함 | 미확인 |

### [#122](https://github.com/LLM-Academy/llm-02-p2-team05/pull/122) docs/조사: 12/10 안경 VOC와 바이어용 카테고리 기준 추가

- `lovechoi527` · `docs/research-20261210` → `dev` · 15:45 병합 · 파일 4개 · +170 −0
- 대화 기록: [20261210_research_commit.md](conversations/20261210_research_commit.md)
- 변경 내용

    **무엇을 바꿨나**
    12/10 안경 VOC 원자료(CSV)와 요약(MD), 바이어용 카테고리 분류 기준 초안을 추가합니다.

    **왜 바꿨나**
    오늘 만든 리서치 산출물을 저장소에 남기고 팀이 함께 볼 수 있게 하려고 합니다.

    - VOC 원자료와 요약은 `docs/research/voc/`에 둡니다.
    - 카테고리 문서는 `docs/research/reference/`에 둡니다. dev에 같은 이름의 다른 문서(브랜드·판매처 매칭 기준)가 있어, 덮어쓰지 않도록 `20261210_eyewear_category_buyer_v1.md`로 이름을 달리했습니다.
    - 리서치 참고 보드와 AI 사이트 보드는 게시된 아티팩트라 파일로 넣지 않고 아래 링크로 대신합니다.
      - 참고 보드: https://claude.ai/artifact/NW6iCSbMw3HP3WBhucnxHw
      - AI 사이트 보드: https://claude.ai/artifact/DK9grN8EVQMWegBb3WWiUD
      - 추가 보드: https://claude.ai/artifact/8zgyZautJb1YZZKmpZ1q6N
- 미확인
    - | 3 | 마크다운 링크와 표 형식이 깨지지 않는다 | 렌더링 확인 | 미확인 |

### [#123](https://github.com/LLM-Academy/llm-02-p2-team05/pull/123) docs/계획: 12/10 프로토타입 범위 문서 추가

- `lovechoi527` · `docs/prototype-scope-1211` → `dev` · 15:45 병합 · 파일 2개 · +92 −0
- 대화 기록: [20261210_prototype_scope_pr.md](conversations/20261210_prototype_scope_pr.md)
- 변경 내용

    **무엇을 바꿨나**
    12/10 프로토타입 범위 문서(`docs/plan/20261210_prototype_scope_v1.md`)를 추가합니다.

    **왜 바꿨나**
    오늘 정리한 프로토타입 범위를 저장소 기획 문서로 남기고, 팀이 같은 기준으로 다음 작업을 나누도록 하려고 합니다.
- 미확인
    - | 2 | 마크다운 표 형식이 깨지지 않는다 | 렌더링 확인 | 미확인 |

### [#119](https://github.com/LLM-Academy/llm-02-p2-team05/pull/119) docs/조사: 안경 상세페이지 레퍼런스 91곳 추가

- `so-jung0729` · `docs/research-eyewear-detail-reference` → `dev` · 15:45 병합 · 파일 276개 · +903 −1
- 대화 기록: [20261210_eyewear_detail_page_reference.md](conversations/20261210_eyewear_detail_page_reference.md)
- 변경 내용

    **무엇을 바꿨나**
    실제 안경 상세페이지 91곳을 HTML 한 파일로 정리했습니다. 페이지마다 구성 순서, 사진 종류, 들어간 정보, 문구 요약, 가져올 점, 캡처, 링크가 있습니다.

    **왜 바꿨나**
    우리가 만들 안경 상세페이지의 참고 자료가 4곳뿐이었습니다. 12월 10일 멘토링에서 레퍼런스를 더 많이 조사하라는 의견을 받았습니다.
- 미확인
    - | 4 | Pages에서 보인다 | 병합 뒤 확인 | 미확인 |
    - | 5 | 원래 페이지 링크가 지금도 열린다 | 다시 열어 보지 않음 | 미확인 |

### [#124](https://github.com/LLM-Academy/llm-02-p2-team05/pull/124) docs/조사: 안경 브랜드가 들어갈 대형 유통업체 조사 추가

- `pmj1124` · `docs/research-retail-channel` → `dev` · 15:47 병합 · 파일 11개 · +125 −0
- 대화 기록: [20261210_research_retail_channel.md](conversations/20261210_research_retail_channel.md)
- 변경 내용

    **무엇을 바꿨나**
    대구 안경 브랜드가 입점·납품을 신청할 수 있는 대형 업체 9곳을 조사하고, 매칭 기준(안)을 정리했습니다.

    **왜 바꿨나**
    서비스의 2단계인 업체 매칭에 쓸 근거 자료가 없었습니다.
- 미확인
    - | 3 | 업체별 계약 조건·고객층이 맞다 | 공개되지 않아 확인 못 함 | 미확인 |

### [#126](https://github.com/LLM-Academy/llm-02-p2-team05/pull/126) docs/조사: 판매처 매칭용 안경 상세페이지 레퍼런스 추가

- `pmj1124` · `docs/research-retailer-matching` → `dev` · 15:47 병합 · 파일 17개 · +296 −0
- 대화 기록: [20261210_retailer_matching_reference.md](conversations/20261210_retailer_matching_reference.md)
- 변경 내용

    **무엇을 바꿨나**
    안경 상세페이지·판매처 안내 예시 11곳과 실제 판매처 후보 8곳을 매칭 기준에 맞춰 정리하고, 조원 공유용 PDF(12쪽, 1쪽이 요약)를 추가했습니다.

    **왜 바꿨나**
    확정 기획(브랜드와 판매처 매칭 + 판매처용 홍보물)에 맞는 참고 자료가 필요했습니다.
- 미확인
    - | 3 | 실제 판매처가 위탁 판매를 한다 | 확인하지 않음 | 미확인 |
    - | 4 | Pages에서 보인다 | 병합 뒤 확인 | 미확인 |

### [#125](https://github.com/LLM-Academy/llm-02-p2-team05/pull/125) docs/조사: 12/10 상세페이지 조사 묶음 추가 (VOC·경쟁사·레퍼런스·카테고리·브랜드 홈페이지)

- `pmj1124` · `docs/research-detail-page-1210` → `dev` · 15:47 병합 · 파일 45개 · +1278 −2
- 대화 기록: [20261210_detail_page_research.md](conversations/20261210_detail_page_research.md)
- 변경 내용

    **무엇을 바꿨나**
    12/10 바뀐 기획(멘토링 v7 3쪽: 대구 안경 브랜드 ↔ 대형 위탁업체 매칭, 판매처용 상세페이지·책자)에 맞춘 조사 5개와 모아 보기 페이지, VOC PDF를 추가했습니다.

    **왜 바꿨나**
    상세페이지·책자를 만들기 전에 구매자·판매자 불만(VOC), 상세페이지를 만들어 주는 경쟁사, 판매처별 실제 안경 상세페이지, 쇼핑몰 분류 방식, 브랜드 홈페이지의 판매처용 화면을 한곳에서 보기 위해서입니다.

    - VOC 60건 TOP 5: 사이즈·핏을 알 수 없음(19), 안 맞아서 반품(8), 상세페이지 만들기 부담(8), 착용컷 문제(7), 마케팅 인력·판로 부족(7)
    - 경쟁사 12곳 중 안경 사이즈·핏을 다루거나 판매처를 매칭해 주는 곳은 찾지 못함
    - 브랜드 홈페이지 9곳 모두 카탈로그 PDF를 공개하지 않음 → 판매처 맞춤 책자가 차별점
- 미확인
    - | 5 | GitHub Pages 배포 화면 | 병합 후 확인 | 미확인 |

### [#127](https://github.com/LLM-Academy/llm-02-p2-team05/pull/127) docs/조사: 구매자·판매자·판매처 VOC v3 추가 (작성자 이름 포함)

- `seongjihan-19` · `docs/research-voc-v3` → `dev` · 15:58 병합 · 파일 4개 · +296 −1
- 대화 기록: [20261210_eyewear_voc_v3.md](conversations/20261210_eyewear_voc_v3.md)
- 변경 내용

    **무엇을 바꿨나**
    구매자·판매자·판매처 VOC 원문 62개(CSV)와 요약 md를 추가했습니다. 파일명에 작성자 이름(`seongji`)을 넣어 다른 팀원 자료와 구분했습니다.

    **왜 바꿨나**
    4일차 레퍼런스 조사 1번(VOC → CSV + 요약)입니다. 바뀐 기획(판매처 매칭 + 판매처에 맞춘 홍보물)의 근거로, 판매자 불만 1위인 판로·거래처 찾기와 판매처 요구 조건을 정리했습니다.
- 미확인
    - | 3 | B11(토탈선글라스 리뷰) 원문 확인 | 페이지 열람 | 미확인 (본문 약 71%만 읽힘, 인용 제외) |
    - | 4 | 2023년 이후 통계 원 보고서 확인 | 원 보고서 열람 | 미확인 (16%, 90.1→79.8%, 70.9%, 791→666) |

### [#128](https://github.com/LLM-Academy/llm-02-p2-team05/pull/128) docs/조사: 상세페이지 만드는 곳 경쟁사 조사 md 추가 (작성자 이름 포함)

- `seongjihan-19` · `docs/research-competitor-detail` → `dev` · 15:59 병합 · 파일 5개 · +291 −1
- 대화 기록: [20261210_competitor_detail.md](conversations/20261210_competitor_detail.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지를 만드는 곳 경쟁사 조사 md(안경 도매 4곳, 안경 도매 대행 후보 5곳, AI 상세페이지 제작 사이트 5곳의 요금·입력·결과, 사용자 제공 구성안)를 추가했습니다. 파일명에 작성자 이름(`seongji`)을 넣었습니다.

    **왜 바꿨나**
    4일차 레퍼런스 조사 2번(상세페이지를 만드는 곳)입니다. 확인하지 못한 항목은 1-2, 3절에 따로 남겼습니다. 같은 날 팀원이 올린 `20261210_detail_page_competitors_v2.html`과 주제가 겹칩니다. 중복 여부는 리뷰에서 정해 주세요.
- 미확인
    - | 2 | 드랩아트 요금이 캡처와 같음 | 사용자 캡처 대조 | 통과 (월간 가격은 미확인) |
    - | 3 | 확인 못 한 항목이 `미확인`으로 표시됨 | 본문 표기 확인 | 통과 |
    - | 5 | 안경 도매 상세페이지 대행 여부 | 도매몰과 일반 업체 페이지 확인 | 미확인 (대행 근거 없음, 아이엔샵 2006년 기사만 확인) |

### [#129](https://github.com/LLM-Academy/llm-02-p2-team05/pull/129) docs/조사: 안경 카테고리 기준과 생산 위탁업체 매칭 조사 추가

- `pmj1124` · `docs/research-eyewear-category` → `dev` · 16:29 병합 · 파일 4개 · +185 −0
- 대화 기록: [20261210_eyewear_category_matching.md](conversations/20261210_eyewear_category_matching.md)
- 변경 내용

    **무엇을 바꿨나**
    안경 제품 분류 기준(쇼핑몰별 분류 방식 비교)과 안경 생산 위탁업체(OEM·ODM 발주처) 매칭 기준·후보 조사를 추가했습니다.

    **왜 바꿨나**
    서비스 목적(대구 안경 브랜드와 대형 위탁업체 매칭 + 홍보물 생성)에 맞는 카테고리 기준표가 필요했습니다.
- 미확인
    - | 2 | 출처 내용이 문서와 일치 | 핵심 페이지 일부만 다시 열어 확인 | 미확인 (전수 확인 안 함) |
    - | 3 | 업체의 실제 발주 여부·최소 수량 | 업체 문의 안 함 | 미확인 |

### [#130](https://github.com/LLM-Academy/llm-02-p2-team05/pull/130) docs/조사: 아이엔샵 운영 여부 표기를 확인 필요로 수정

- `seongjihan-19` · `docs/research-competitor-detail-v2` → `dev` · 16:41 병합 · 파일 2개 · +8 −5
- 대화 기록: [20261210_competitor_detail.md](conversations/20261210_competitor_detail.md)
- 변경 내용

    **무엇을 바꿨나**
    - 상세페이지 경쟁사 조사 md에서 아이엔샵의 "현재 운영 여부"를 `[미확인]`에서 "운영 여부 확인 필요"로 바꿨습니다 (3곳: 0절 요약, 판정, 확인 안 된 항목 U7).
    - 대화 기록의 브랜치 이름과 결정 내용을 현재 상태에 맞췄습니다.

    **왜 바꿨나**
    - 아이엔샵은 2006년 기사만 근거가 있고 현재 운영 여부는 확인하지 못했습니다. `[미확인]`은 확인 시도가 끝난 것처럼 읽힐 수 있어서, 확인이 더 필요하다는 뜻이 드러나도록 바꿨습니다.

### [#131](https://github.com/LLM-Academy/llm-02-p2-team05/pull/131) rename/조사: 이전 VOC 파일을 backup 폴더로 이동

- `so-jung0729` · `rename/docs-voc-backup` → `dev` · 17:03 병합 · 파일 55개 · +66 −37
- 대화 기록: [20261210_voc_backup.md](conversations/20261210_voc_backup.md)
- 변경 내용

    **무엇을 바꿨나**
    `docs/research/voc/`의 조사 파일 30개를 `docs/research/voc/backup/`으로 옮겼습니다. 옮긴 파일을 가리키는 링크와 폴더 안내도 고쳤습니다. 옮긴 문서의 내용은 바꾸지 않았고, 링크 경로만 고쳤습니다.

    **왜 바꿨나**
    흩어진 VOC를 하나로 합쳤습니다. 앞에는 결과만 두어 찾기 쉽게 합니다. 결과 파일은 다음 PR(`docs/research-voc-merge`)로 올립니다.
- 미확인
    - | 2 | 팀 사이트가 문제없이 만들어진다 | 로컬에 markdown 패키지가 없어 실행하지 못함 | 미확인 |

### [#132](https://github.com/LLM-Academy/llm-02-p2-team05/pull/132) docs/조사: VOC 957건을 의견별 사람 수로 정리하고 페인포인트 v3 추가

- `so-jung0729` · `docs/research-voc-merge` → `dev` · 17:04 병합 · 파일 6개 · +2059 −1
- 대화 기록: [20261210_voc_merge.md](conversations/20261210_voc_merge.md)
- 변경 내용

    **무엇을 바꿨나**
    팀의 VOC를 겹치는 것 없이 957건으로 합쳤습니다. 이를 의견 430가지로 묶고, 의견마다 몇 명이 말했는지 세었습니다. 이를 바탕으로 우리 페인포인트(v3)를 정리했습니다.

    **왜 바꿨나**
    VOC가 여러 파일에 흩어져 있어, 어떤 의견이 많이 나왔는지 한눈에 보기 어려웠습니다.

    핵심 페인포인트: 작은 안경 업체는 안경을 만들어도, 판매처가 "우리 가게에 들이겠다"고 정할 만한 자료를 만들지 못한다.
- 미확인
    - | 3 | 출처 링크가 열리고 원문과 맞는다 | 다시 열어 보지 않음 | 미확인 |
    - | 4 | 의견을 묶은 기준이 알맞다 | Claude가 정함. 팀원 확인 필요 | 미확인 |

### [#134](https://github.com/LLM-Academy/llm-02-p2-team05/pull/134) feat/웹: 화면을 10단계 순서도에 맞추고 착용 사진·내 홈페이지·인스타 코드 정리

- `pmj1124` · `feat/web-flow-10-steps` → `dev` · 17:27 병합 · 파일 9개 · +521 −370
- 대화 기록: [20261210_web_flow_cleanup.md](conversations/20261210_web_flow_cleanup.md)
- 변경 내용

    **무엇을 바꿨나**
    웹 시안(`apps/web`)을 순서도 v2(화면 10개)와 유저 플로우 v4에 맞췄습니다. 순서는 첫 화면, 로그인, 내 작업실, 브랜드 정보, 제품 정보, 정보 확인, 판매처 추천, 홍보물 고르기, 홍보물 확인·수정, 내보내기입니다. 순서도에서 빼기로 한 착용 사진, 내 홈페이지, 인스타 글 코드는 지웠습니다. 공장과 손 공정 문구도 뺐습니다.

    **왜 바꿨나**
    - 기획이 판매처 매칭으로 바뀌어 화면 흐름도 새 순서도를 따라야 했습니다.
    - 공장 내용은 넣지 않기로 했습니다.
    - 지운 화면 코드는 흐름에서 닿지 않는데도 공유 링크로는 열려서 정리했습니다.
- 미확인
    - | 7 | 휴대폰 크기에서 깨지지 않는다 | - | 미확인 |

### [#135](https://github.com/LLM-Academy/llm-02-p2-team05/pull/135) docs/리드미: EyeOn 이름과 새 기획, 웹 화면 캡처 반영

- `so-jung0729` · `docs/readme-plan-update` → `dev` · 17:39 병합 · 파일 8개 · +76 −19
- 대화 기록: [20261210_readme_eyeon.md](conversations/20261210_readme_eyeon.md)
- 변경 내용

    **무엇을 바꿨나**
    README의 서비스 이름을 EyeOn으로 바꾸고, 판매처 추천과 상세페이지·책자를 만드는 새 기획(유저 플로우 v4)에 맞춰 다시 썼습니다. 그림은 새 웹 화면 캡처 5장으로 바꿨습니다.

    **왜 바꿨나**
    README에 예전 가칭과 예전 기획(홍보물 4종), 예전 소개 페이지 그림이 남아 있었습니다.

### [#133](https://github.com/LLM-Academy/llm-02-p2-team05/pull/133) rename/조사: 레퍼런스 조사 자료 정리와 archive 이동

- `lovechoi527` · `claude/project-thread-lj4uab` → `dev` · 17:40 병합 · 파일 138개 · +549 −10
- 대화 기록: [20261210_reference_archive_pr.md](conversations/20261210_reference_archive_pr.md)
- 변경 내용

    **무엇을 바꿨나**
    레퍼런스 조사 자료를 정리했습니다. 현행 상세페이지 레퍼런스 HTML(`20261210_eyewear_detail_page_reference_v1.html`)만 `docs/research/reference/`에 남기고, 나머지 조사 자료는 `archive/docs_research/reference/`로 옮겼습니다. 착용 사진·상세페이지 레퍼런스에 실제 화면과 추가 조사를 반영했습니다.

    **왜 바꿨나**
    조사 자료가 `docs/research/reference/`에 여러 판으로 쌓여 현행본을 찾기 어려웠습니다. 폐기·보류 자료는 `archive/`로 옮기는 규칙(CLAUDE.md)에 맞춥니다. 현행 HTML이 참조하는 이미지 273개는 깨지지 않도록 원래 자리에 두었습니다.
- 미확인
    - | 3 | 옛 경로 링크가 깨지지 않는다 | md·html에서 옛 경로 검색 | 미확인 |

### [#138](https://github.com/LLM-Academy/llm-02-p2-team05/pull/138) docs/research: 판매업체 후보 1단계 검증 결과 추가 (매칭 기준 v8)

- `seongjihan-19` · `docs/research-daegu-matching-candidates` → `dev` · 17:59 병합 · 파일 2개 · +512 −0
- 대화 기록: [20261210_daegu_candidate_verify.md](conversations/20261210_daegu_candidate_verify.md)
- 변경 내용

    **무엇을 바꿨나**
    - 대구 안경 브랜드용 매칭 기준 문서 v8 추가 (`docs/research/matching/20261210_daegu_matching_criteria_v8.md`)
    - 판매업체 후보 26곳의 1단계(접속과 안경 취급) 확인 결과와 2단계(입점·위탁 조건) 일부를 넣음
    - 추측으로 적은 유형 표시와 블로그 요약 문장은 지우고, 유형은 "미정"으로 둠
    - 와디즈 스토어를 새 유형 ⚫ "펀딩 연계 메이커 스토어"로 추가 (`[결정 필요]`: 대형 위탁 판매업체 후보에 넣을지)

    **왜 바꿨나**
    - 매칭 조건을 고치기 전에 후보가 실제로 안경을 취급하는지, 입점 조건이 어떤지 확인된 사실부터 모으기 위해서
- 미확인
    - | 1단계: 사이트 접속과 안경 취급 (브라우저로 직접 열람) | 19곳 통과, 3곳 미확인 (지그재그, 롯데온, 도매꾹), 3곳 접근 불가 (G마켓, 네이버쇼핑, 탑글라스) |
    - | 2단계: 입점·위탁 조건 | 미확인 (일부 입점 안내 페이지만 확인, 수수료와 위탁 조건은 나머지 판매처에서 확인 필요) |
    - | 3단계: 가격대·고객층 | 미확인 (시작하지 않음) |
    - | 4단계: 상품 속성 필터 | 미확인 (시작하지 않음) |

## 2026-12-11

### [#136](https://github.com/LLM-Academy/llm-02-p2-team05/pull/136) feat/웹: 내 작업실에 6단계 안내 띠와 제품별 지금 단계 표시

- `pmj1124` · `feat/web-workspace-steps` → `dev` · 00:37 병합 · 파일 3개 · +55 −2
- 대화 기록: [20261210_web_workspace_steps.md](conversations/20261210_web_workspace_steps.md)
- 변경 내용

    **무엇을 바꿨나**
    내 작업실의 제품 카드 위에 "제품 하나, 이렇게 만듭니다" 띠를 넣었습니다. 띠에는 6단계(제품 정보 → 정보 확인 → 판매처 추천 → 홍보물 고르기 → 홍보물 확인·수정 → 내보내기)와 짧은 설명이 들어갑니다. 제품 카드에는 "6단계 중 N. 단계 이름"을 표시합니다.

    **왜 바꿨나**
    지금은 제품을 열어야 왼쪽 메뉴에 6단계가 보여서, 처음 들어온 사람은 순서도대로 무엇을 하는지 알기 어려웠습니다. 시안 A(왼쪽 메뉴)와 B(카드 위 띠) 중 B를 골랐습니다.

### [#139](https://github.com/LLM-Academy/llm-02-p2-team05/pull/139) docs/조사: 상세페이지 만드는 곳 경쟁사 조사 통합본 추가

- `pmj1124` · `docs/research-competitor-merge` → `dev` · 00:37 병합 · 파일 3개 · +343 −1
- 대화 기록: [20261210_competitor_merge.md](conversations/20261210_competitor_merge.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지를 만드는 곳(안경 도매 업체, AI 상세페이지 제작 사이트, 참고: 사람 대행)의 경쟁사 조사를 HTML 하나로 합쳤습니다. 업체마다 넣는 정보 → 만드는 과정 → 나오는 결과 / 가격 / 잘하는 점·부족한 점 / 캡처 / 링크 순서입니다.

    **왜 바꿨나**
    같은 주제의 조사가 `backup/` 안 여러 문서에 나뉘어 있었고, `backup/`은 Pages에 배포되지 않습니다. 원본은 바꾸지 않았습니다.
- 미확인
    - | 1 | 화면과 캡처가 보인다 | 헤드리스 Edge로 윗부분과 일부 구역 캡처 | 통과 (전체 화면·모바일 폭은 미확인) |
    - | 3 | 가격·링크가 지금도 같다 | 외부 사이트 재확인 | 미확인 (원본 조사값 그대로) |

### [#140](https://github.com/LLM-Academy/llm-02-p2-team05/pull/140) feat/웹: 홍보물 직접 편집과 필수 입력 추가

- `so-jung0729` · `feat/web-required-fields` → `dev` · 00:37 병합 · 파일 9개 · +1436 −43
- 대화 기록: [20261211_web_editor.md](conversations/20261211_web_editor.md)
- 변경 내용

    **무엇을 바꿨나**
    홍보물 확인·수정 화면에서 AI가 만든 내용을 직접 고치고, 스킨·블록·미니블록·이미지·요소·텍스트를 넣고 바꿀 수 있게 했습니다. 제품 정보에 종류·테 모양·림 형태와 추가 사진의 종류를 받는 칸을 더하고, 지금 받아야 하는 정보를 DB 열 목록으로 정리했습니다.

    **왜 바꿨나**
    지금까지는 채팅으로만 홍보물을 고칠 수 있었습니다. 이제 채팅을 그대로 두고 직접 고칠 수도 있습니다.
- 미확인
    - | 8 | 배포본(Vercel)에서 같게 동작한다 | 확인하지 않음 | 미확인 |

### [#137](https://github.com/LLM-Academy/llm-02-p2-team05/pull/137) docs/기획: 공장 웹과 안경원 웹으로 나눈 4일차 산출물과 PDF 추가

- `so-jung0729` · `docs/plan-day4-two-webs` → `dev` · 08:56 병합 · 파일 6개 · +204 −2
- 대화 기록: [20261210_day4_plan.md](conversations/20261210_day4_plan.md)
- 변경 내용

    **무엇을 바꿨나**
    4일차 산출물(보완한 기획안, 기능 목록, 담당, 일정)을 공장 사장님 웹과 안경원 사장님 웹으로 나눠 쓰고, 제출용 PDF 4쪽을 추가했습니다. 판매처 추천은 LLM이 하는 것으로 정리했습니다.

    **왜 바꿨나**
    공장과 안경원은 넣는 정보와 보고 싶은 내용이 달라 한 웹으로 묶기 어렵습니다. 팀 확인 전 초안이라 제안은 `[결정 필요]`로 표시했습니다.
- 미확인
    - | 4 | 팀이 내용을 확인했다 | - | 미확인 |

### [#141](https://github.com/LLM-Academy/llm-02-p2-team05/pull/141) feat/서버: FastAPI 기본 폴더와 상태 확인 주소 추가

- `so-jung0729` · `feat/server-base` → `dev` · 09:40 병합 · 파일 13개 · +175 −3
- 대화 기록: [20261211_server_base.md](conversations/20261211_server_base.md)
- 변경 내용

    **무엇을 바꿨나**
    `apps/server/`에 Python + FastAPI 서버의 기본 코드를 추가했습니다. 지금은 서버가 켜졌는지 확인하는 `/health`만 있습니다.

    **왜 바꿨나**
    안경원 추천 등 LLM 기능을 붙이려면 API 키를 브라우저에 내려보내지 않고 숨겨 둘 서버가 필요합니다. 추천 기능은 아직 기획 중이라 이 PR에 넣지 않았습니다.
- 미확인
    - | 4 | 실제 서버에 배포된다 | 배포할 곳을 정하지 않음 | 미확인 |

### [#142](https://github.com/LLM-Academy/llm-02-p2-team05/pull/142) feat/웹: 이메일·카카오·Google 로그인 추가

- `so-jung0729` · `feat/web-login` → `dev` · 09:46 병합 · 파일 13개 · +329 −80
- 대화 기록: [20261211_web_login.md](conversations/20261211_web_login.md)
- 변경 내용

    **무엇을 바꿨나**
    Supabase로 이메일·카카오·Google 로그인을 추가했습니다. 로그인해야 작업실에 들어가고, 작업 내용은 계정별로 나눠 이 브라우저에 저장합니다.

    **왜 바꿨나**
    지금까지는 로그인 화면이 시안이라 누구나 바로 작업실로 들어갔습니다. **Supabase 공개 키가 아직 비어 있어, 이 PR을 병합해도 키를 넣기 전까지는 지금처럼 시안으로 동작합니다.**
- 미확인
    - | 5 | 실제 Supabase·카카오·Google로 로그인한다 | 공개 키와 앱 설정이 아직 없음 | 미확인 |

### [#143](https://github.com/LLM-Academy/llm-02-p2-team05/pull/143) docs/에이전트: 에이전트 기획 v3와 구조 설계서 추가

- `so-jung0729` · `docs/agent-plan-v3` → `dev` · 09:46 병합 · 파일 31개 · +3322 −1
- 대화 기록: [20261211_agent_architecture_plan.md](conversations/20261211_agent_architecture_plan.md)
- 변경 내용

    **무엇을 바꿨나**
    에이전트 기획 v3, 구조 설계서, 도구 문서, 착용샷 모델 기획안과 구조도를 `docs/agent/`에 추가했습니다. 전체를 한 장으로 보는 `20261211_architecture_v1.html`도 있습니다. 코드는 없습니다.

    **왜 바꿨나**
    12/9 설계는 결과물별로 에이전트를 나눴습니다. 이번에는 정보 입력부터 영업까지 6단계로 넓히고, 기획 AI 하나가 도구 11개를 골라 쓰도록 바꿨습니다. 쓰는 사람은 "자체 브랜드 대표님"과 "안경원 사장님"으로 부릅니다.
- 미확인
    - | 4 | FASHN이 안경을 원본처럼 씌운다 | 만들어 보지 않음 | 미확인 |
    - | 5 | 에이전트가 설계대로 움직인다 | 코드가 아직 없음 | 미확인 |

### [#145](https://github.com/LLM-Academy/llm-02-p2-team05/pull/145) docs/기획: 12/10 기획 변경을 반영한 v2 문서와 파일 정리

- `lovechoi527` · `claude/project-thread-g7aacb` → `dev` · 10:19 병합 · 파일 27개 · +609 −58
- 대화 기록: [20261211_feedback_triage_v2.md](conversations/20261211_feedback_triage_v2.md)
- 변경 내용

    **무엇을 바꿨나**
    12/10 기획 변경(공장 사장님과 안경원 사장님, 두 웹, 확정 주제 "대구 안경 공장과 안경원을 잇는 서비스")을 기획·조사 문서에 반영했습니다. 한 장 기획서, 페인포인트 Top 3, JTBD, 리스크 점검, AX 아이디어 Top 3, 발표 피드백 분류를 v2(12/10 UPDATE)로 새로 만들었습니다. 이전 판은 각 폴더의 backup/로 옮기고 맨 위에 새 판 위치를 적었습니다. 착용 사진 AI와 유형 고르기는 MVP 핵심으로, 카탈로그 PDF는 12/16 확장으로 두었습니다. 인스타그램은 결과물에서 뺐습니다.

    **왜 바꿨나**
    12/10 멘토링 이후 기획이 바뀌어 기존 문서와 실제 기획이 어긋났습니다. 파일명은 기존 버전과 구별되도록 v2와 12/10 UPDATE 표기를 씁니다.
- 미확인
    - | 2 | 옛 경로가 활성 문서에서 남지 않는다 | 저장소 md에서 옛 파일명 검색 | 미확인 |
    - | 3 | 개인정보와 키가 없다 | 변경 파일에서 키·토큰 패턴 검색 | 미확인 |

### [#144](https://github.com/LLM-Academy/llm-02-p2-team05/pull/144) docs/기획: 3일차 체크리스트 기준 12/10 UPDATE (v2)

- `lovechoi527` · `docs/plan-day3-12-10-update` → `dev` · 10:21 병합 · 파일 31개 · +757 −27
- 대화 기록: [20261211_day3_checklist_check.md](conversations/20261211_day3_checklist_check.md)
- 변경 내용

    **무엇을 바꿨나**
    3일차 LMS 체크리스트를 12/10 기획에 맞춰 점검하고, 문서를 v2(12/10 UPDATE)로 갱신했습니다. 판매처는 안경원과 온라인몰, 우선 결과물은 상세페이지로 정했습니다. 시연용 한국어 데이터와 한국어 시연 화면 파일을 추가했습니다.

    **왜 바꿨나**
    12/09 문서는 수출 바이어 기준이라 12/10 기획(공장 사장님과 안경원 사장님, 두 웹)과 맞지 않았습니다. 옛 파일은 지우지 않고 `backup/`으로 옮겨 이력을 남겼습니다.
- 미확인
    - | 유저 플로우·화면 순서도 그림 | XML 파싱 | 통과, 브라우저에서 열어 본 것은 미확인 |
    - | 한국어 시연 화면 | Node 샌드박스에서 데이터 읽기와 그리기 | 통과 (8개 섹션), 브라우저 확인은 미확인 |

### [#146](https://github.com/LLM-Academy/llm-02-p2-team05/pull/146) feat/웹: 로그인·회원가입 화면 분리, PC 회원가입 화면

- `pmj1124` · `feat/web-signup-pages` → `dev` · 10:28 병합 · 파일 6개 · +210 −69
- 대화 기록: [20261211_login_signup_pages.md](conversations/20261211_login_signup_pages.md)
- 변경 내용

    **무엇을 바꿨나**
    로그인과 회원가입을 서로 다른 화면으로 나눴습니다. 회원가입은 PC용 넓은 카드 하나로 다시 만들었습니다. 받는 항목은 하시는 일(안경 브랜드 / 안경원), 이메일(아이디 @ 주소 고르기), 비밀번호, 업체 정보, 약관 동의입니다. 위쪽 메뉴는 "내 작업실, 회원가입, 로그인" 순서이고, 메뉴 줄은 모든 화면에서 검정입니다.

    **왜 바꿨나**
    기존 가입 화면은 모바일처럼 좁았고, 로그인과 가입이 한 화면에 섞여 있었습니다. 대상도 "안경 공장"이 아니라 "안경 브랜드 대표님"입니다. 색은 사이트에 이미 있는 값(베이지 바탕, 흰 카드, 골드 버튼)에 맞췄습니다. 메뉴 줄을 통일해서 로고 색이 화면마다 바뀌지 않게 했습니다.
- 미확인
    - | 8 | 실제 Supabase 가입·로그인 | 키가 없어 실행하지 않음 | 미확인 |

### [#147](https://github.com/LLM-Academy/llm-02-p2-team05/pull/147) docs/기획: 4일차 기획 초안 v2 (팀 가이드 기준)

- `lovechoi527` · `claude/project-thread-035ch3` → `dev` · 10:35 병합 · 파일 9개 · +758 −3
- 대화 기록: [20261211_day4_docs.md](conversations/20261211_day4_docs.md)
- 변경 내용

    **무엇을 바꿨나**
    팀 가이드(12/11)와 전체 아키텍처 v1 기준으로 4일차 기획 초안 v2를 추가했습니다. 기능 목록 v2, 유저 스토리 v2, 정보 구조 v1, 유저 플로우 v5, 요약 AI 지시문과 검수 기준 v1, MVP 정의서 v2, 제작 계획 v1이 들어 있습니다. 모두 팀 확인 전 초안이며, 아직 정하지 않은 항목은 `[결정 필요]`로 표시했습니다. `docs/README.md` 색인의 `plan/flow/`, `plan/service/` 행에 12/11 초안 항목을 덧붙였습니다. 기존 색인 행은 origin/dev의 최신 항목을 그대로 유지했습니다.

    **왜 바꿨나**
    12/09 기능 목록 v1, 12/09 유저 스토리 v1, 12/09 MVP v1, 12/10 유저 플로우 v4를 12/11 팀 가이드 기준 v2 문서로 대체하기 위해서입니다.
- 미확인
    - | 3 | 검수 테스트 10문장의 기대 판정이 정해져 있다 | `docs/agent/20261211_prompts_v1.md` 확인 | 미확인 (실제 AI 실행 아님, 판정 확인은 이 PR 작성자가 하지 않음) |
    - | 4 | Mermaid 흐름도가 렌더링된다 | GitHub 미리보기에서 확인 | 미확인 |
    - | 5 | 팀 확인 | 팀원 검토 | 미확인 |

### [#148](https://github.com/LLM-Academy/llm-02-p2-team05/pull/148) docs/기획: 2~3일차 작업물 보완 (팀 가이드 절 번호, 옛 판 폴더·README 반영)

- `lovechoi527` · `docs/plan-day3-12-10-update` → `dev` · 10:50 병합 · 파일 3개 · +7 −5
- 대화 기록: 없음
- 변경 내용

    (PR 본문에 변경 내용 없음)

### [#149](https://github.com/LLM-Academy/llm-02-p2-team05/pull/149) docs/리서치: 대구 매칭 기준 v1 추가

- `seongjihan-19` · `docs/research-daegu-matching-criteria` → `dev` · 10:53 병합 · 파일 2개 · +464 −0
- 대화 기록: [20261211_daegu_matching_criteria.md](conversations/20261211_daegu_matching_criteria.md)
- 변경 내용

    **무엇을 바꿨나**
    대구 안경 브랜드와 대형 위탁 판매업체의 매칭 기준 문서를 v1 파일로 추가했습니다. 판매처 유형은 홈페이지에서 확인한 내용을 근거로 다시 분류했고, 한 판매처가 여러 유형이면 해당 기호를 모두 표시했습니다. 매칭 흐름은 기준 표 순서에 맞췄습니다.

    **왜 바꿨나**
    기존 유형 분류가 추측에 가까웠습니다. 기준 표의 H행과 탈락·가점 순서는 요청 없이 들어간 내용이라 뺐습니다.
- 미확인
    - | 3 | 원문 인용이 origin/dev 원문과 일치한다 | v14 작성 시 26블록 0건 불일치. 이번 라운드 재실행 | 미확인 |

### [#150](https://github.com/LLM-Academy/llm-02-p2-team05/pull/150) feat/웹: 첫 화면 문구·배치 다시 잡기, 결과물 구역 3칸

- `pmj1124` · `feat/web-home-hero` → `dev` · 12:27 병합 · 파일 3개 · +80 −24
- 대화 기록: [20261211_home_hero.md](conversations/20261211_home_hero.md)
- 변경 내용

    **무엇을 바꿨나**
    첫 화면 문구를 "안경은 대표님이, / 판매처는 EyeOn이"로 바꾸고, 글과 안경 사진 배치를 다시 잡았습니다. "사진 한 장이, 이렇게 달라집니다" 구역은 4칸에서 3칸으로 바꿨습니다.

    **왜 바꿨나**
    - 첫 화면: 글이 안경과 겹치고, 넓은 화면에서 양옆이나 가운데가 비어 붕 떠 보였습니다. 문구도 길었습니다.
      - 이제 안경 사진은 화면 폭의 95%로 오른쪽 끝에 붙습니다.
      - 글 여백, 큰 글씨, 사진이 모두 화면 폭에 비례해 1280~2560px에서 구도가 같습니다.
    - 큰 글씨: Pretendard로 바꾸고 첫 줄 얇게(300), 둘째 줄 굵게(800), 모두 흰색으로 통일했습니다. 기존 Noto Sans KR은 600 굵기만 불러와 굵기 차이가 안 보였습니다.
    - "예시로 해 보기"를 테두리 단추로 바꾸고, 첫 화면 높이를 700px로 줄였습니다.
    - 결과물 구역: 칸이 4개인데 3개만 들어 있어 오른쪽이 비었습니다. 3칸으로 바꾸고, 왼쪽 여백을 첫 화면 글과 맞췄습니다. 휴대폰은 2칸입니다.
    - 320px 휴대폰에서 위쪽 메뉴 줄이 45px 넘치던 것(#146 때 생김)도 고쳤습니다.
- 미확인
    - | 6 | 900px 안팎 태블릿 폭에서 깨지지 않는다 | 최종본으로는 보지 않음 | 미확인 |

### [#151](https://github.com/LLM-Academy/llm-02-p2-team05/pull/151) feat/웹: 파일로 정보 채우기, 착샷 페이지, AI 기능 연결

- `so-jung0729` · `feat/web-ai-features` → `dev` · 12:30 병합 · 파일 36개 · +1355 −61
- 대화 기록: [20261211_ai_features.md](conversations/20261211_ai_features.md)
- 변경 내용

    **무엇을 바꿨나**
    - 파일로 정보 채우기: PDF·워드·엑셀·PPT·HWPX·사진을 읽어 제품·브랜드 칸을 채움. 근거 문장을 보여 주고 대표가 고른 것만 넣음
    - 착샷 만들기 페이지: 안경 사진 한 장으로 가상 모델 착용샷과 제품컷을 만들고 원본과 비교
    - AI 연결: 요약, 판매처 추천, 홍보물 글과 검수, 말로 고치기, 보낼 글
    - 첫 화면과 작업실을 기능 카드 위주로 바꿈. 첫 화면의 소개 구역과 마지막 구역은 뺌

    **왜 바꿨나**
    - 화면 시안만 있고 AI가 연결되지 않았음. 이제 로컬에서 서버를 켜면 실제로 동작하고, 꺼져 있으면 기존 시안 그대로 동작함
- 미확인
    - | 7 | 워드·엑셀·PPT·HWPX를 실제 AI로 읽는다 | - | 미확인 |
    - | 8 | 실제 업체 안경 사진으로 착샷을 만든다 | - | 미확인 |

### [#152](https://github.com/LLM-Academy/llm-02-p2-team05/pull/152) feat/웹: 이메일 인증번호와 비밀번호 찾기 추가, 로그인 키를 Vercel에서 읽기

- `so-jung0729` · `feat/web-account-recovery` → `dev` · 12:44 병합 · 파일 10개 · +274 −12
- 대화 기록: [20261211_login_code.md](conversations/20261211_login_code.md)
- 변경 내용

    **무엇을 바꿨나**
    이메일 가입을 메일 인증번호로 확인하게 하고, 아이디·비밀번호 찾기 화면을 추가했습니다. 로그인에 쓰는 Supabase 공개 키는 배포할 때 Vercel 환경 변수에서 읽습니다.

    **왜 바꿨나**
    배포된 웹은 공개 키가 비어 있어 로그인을 눌러도 실제 로그인 없이 작업실로 들어갑니다. 비밀번호를 잊었을 때 찾는 방법도 없었습니다.
- 미확인
    - | 4 | 실제 인증번호 메일이 온다 | 배포 뒤 가입 | 미확인 |
    - | 5 | 카카오·Google 로그인이 끝까지 된다 | 배포 뒤 로그인 | 미확인 |
    - | 6 | Vercel 환경 변수의 키로 배포된다 | 환경 변수를 넣고 배포 | 미확인 |

### [#153](https://github.com/LLM-Academy/llm-02-p2-team05/pull/153) feat/웹: 첫 화면 아래 구역을 사진 벽·기능 01~03 흐름으로 다시 꾸밈

- `pmj1124` · `feat/web-home-sections` → `dev` · 12:44 병합 · 파일 3개 · +218 −47
- 대화 기록: [20261211_home_sections.md](conversations/20261211_home_sections.md)
- 변경 내용

    **무엇을 바꿨나**
    첫 화면에서 결과물 구역 아래를 hookable.ai 흐름으로 다시 꾸몄습니다. 순서는 사진 벽 → 기능 01 찾기·만들기 → 기능 02 고치기 → 기능 03 보내기 → 마지막 권유입니다. 첫 화면과 결과물 구역은 그대로입니다.

    **왜 바꿨나**
    - 아래 구역이 글 위주라 무엇이 나오는지 한눈에 보이지 않았습니다.
    - 새 구역은 안경 사진과 결과물 그림으로 보여 줍니다. "판매처 찾기 → 만들기 → 고치기 → 보내기"를 기능 순서대로 설명합니다.
    - 내용이 겹치는 예전 구역(EyeOn 소개, 세 단계, 평소처럼 말씀하세요, 예전 마지막 구역)은 첫 화면에서 지웠습니다. 소개는 소개 페이지에 그대로 있습니다.
    - 후기·요금 구역은 실제 자료가 없어 넣지 않았습니다.
- 미확인
    - | 6 | 900px 안팎 태블릿 폭에서 깨지지 않는다 | 보지 않음 | 미확인 |

### [#154](https://github.com/LLM-Academy/llm-02-p2-team05/pull/154) feat/웹: 작업실 화면에도 위 메뉴 줄 보이기

- `pmj1124` · `feat/web-workspace-topbar` → `dev` · 12:44 병합 · 파일 3개 · +50 −1
- 대화 기록: [20261211_workspace_topbar.md](conversations/20261211_workspace_topbar.md)
- 변경 내용

    **무엇을 바꿨나**
    첫 화면에 있는 EYEON 검정 메뉴 줄(로고, 내 작업실·회원가입·로그인)이 작업실 화면에도 나옵니다. 작업실 화면은 내 작업실, 브랜드 정보, 제품 만드는 단계입니다.

    **왜 바꿨나**
    - 작업실 화면에서는 메뉴 줄이 숨겨져 있었습니다. 그래서 첫 화면과 모양이 달랐고, 첫 화면으로 돌아가거나 로그인 상태를 볼 곳이 없었습니다.
    - PC에서는 메뉴 줄을 맨 위 전체 폭에 두고, 왼쪽 메뉴를 그 아래로 내렸습니다.
    - 휴대폰에서는 메뉴 줄 → 왼쪽 메뉴 → 단계 표시 → 내용 순서로 쌓습니다.
    - 왼쪽 메뉴 맨 위 로고는 메뉴 줄 로고와 겹쳐 숨겼습니다.
- 미확인
    - | 5 | 공유 링크로 연 화면에서는 메뉴 줄이 숨는다 | 코드 조건만 확인, 화면으로는 보지 않음 | 미확인 |

### [#155](https://github.com/LLM-Academy/llm-02-p2-team05/pull/155) docs/규칙: 발표 자료를 dev에도 두는 규칙 반영, 깨진 링크 수정

- `so-jung0729` · `docs/rules-presentation-dev` → `dev` · 12:45 병합 · 파일 11개 · +46 −16
- 대화 기록: [20261211_rules_links.md](conversations/20261211_rules_links.md)
- 변경 내용

    **무엇을 바꿨나**
    발표 자료를 `presentation`에 먼저 올리고 `dev`에도 두는 규칙을 문서에 적고, 옛 경로를 가리키던 링크를 고쳤습니다.

    **왜 바꿨나**
    규칙은 바뀌었는데 문서에 없었고, 파일을 옮긴 뒤 링크가 깨져 있었습니다.

### [#156](https://github.com/LLM-Academy/llm-02-p2-team05/pull/156) chore/서버: 환경 변수와 LLM별 모델 정리, 키 목록 문서 추가

- `so-jung0729` · `chore/server-env-and-models` → `dev` · 12:45 병합 · 파일 8개 · +354 −41
- 대화 기록: [20261211_server_env_models.md](conversations/20261211_server_env_models.md)
- 변경 내용

    **무엇을 바꿨나**
    `.env.example`을 `apps/server/`로 옮기고, LLM(Gemini·Claude)마다 쓸 모델을 고르는 설정과 받아 올 키 목록 문서를 넣었습니다.

    **왜 바꿨나**
    키를 쓰는 곳이 서버뿐이고, 무료인 Gemini부터 쓰다가 다른 모델로 바꿀 수 있어야 합니다. 설정만 넣었고 AI 코드(`llm.py`)는 아직 Gemini만 씁니다.
- 미확인
    - | 2 | 실제 키로 각 AI를 부른다 | - | 미확인 |

### [#160](https://github.com/LLM-Academy/llm-02-p2-team05/pull/160) docs/기획: 팀 안내 문서와 화면 캡처 추가

- `so-jung0729` · `docs/plan-team-guide-v1` → `dev` · 12:45 병합 · 파일 17개 · +436 −0
- 대화 기록: [20261211_team_guide.md](conversations/20261211_team_guide.md)
- 변경 내용

    **무엇을 바꿨나**
    프로젝트 설명, 화면 14개, 역할과 일정을 한 문서로 모은 초안입니다.

    **왜 바꿨나**
    팀원이 한 곳에서 전체를 볼 문서가 없었습니다.

### [#158](https://github.com/LLM-Academy/llm-02-p2-team05/pull/158) feat/웹: 긴 상세페이지와 자유 디자인, 왼쪽 메뉴 6개

- `so-jung0729` · `feat/web-long-detail-page` → `dev` · 12:46 병합 · 파일 21개 · +586 −307
- 대화 기록: [20261211_long_detail_page.md](conversations/20261211_long_detail_page.md)
- 변경 내용

    **무엇을 바꿨나**
    - 상세페이지를 구역마다 이미지가 들어가는 긴 페이지로 바꿨습니다. 순서: 대표 사진, 브랜드 한 줄, 착용컷, 특징, 색상, 확대, 치수, 구성품, 사양, 거래 조건, 문의
    - "종류별 디자인"(쇼룸·도록·컬러)과 홍보물 고르기 화면을 없애고, AI가 제품마다 색·글꼴·여백·사진 배치를 정합니다 (`POST /ai/design`).
    - 왼쪽 메뉴를 내 작업실, 브랜드 정보, 제품 정보, 제품 상세페이지, 카탈로그, 착샷 만들기로 바꿨습니다.
    - 착샷을 "상세페이지용 4장 한 번에" 만들 수 있고, 추가 사진은 3장에서 10장으로 늘었습니다.
    - 엑셀 파일 읽기의 보안 문제(ReDoS: 특정 입력에서 처리가 매우 오래 걸림)를 고쳤습니다.

    **왜 바꿨나**
    - 상세페이지가 짧고 필요한 이미지가 다 들어가지 않았습니다.
    - 디자인은 자유롭게 하기로 정했는데 예전 시안 3가지가 남아 있었습니다.
- 미확인
    - | 7 | 사진을 많이 올려도 저장된다 | - | 미확인 |
    - | 8 | PDF로 내보내기 | - | 미확인 |

### [#159](https://github.com/LLM-Academy/llm-02-p2-team05/pull/159) docs/기획: DB 열 표에 안경원 웹의 계정·추천·제안·문의 추가

- `so-jung0729` · `docs/plan-db-columns-two-webs` → `dev` · 12:46 병합 · 파일 2개 · +72 −13
- 대화 기록: [20261211_db_columns_two_webs.md](conversations/20261211_db_columns_two_webs.md)
- 변경 내용

    **무엇을 바꿨나**
    DB 열 표에 계정·추천·보낸 제안·샘플 문의 표를 더하고, 상세페이지를 입점 유형마다 한 벌로 바꿨습니다.

    **왜 바꿨나**
    에이전트 기획 v3에서 안경원 웹이 생겼습니다.

### [#161](https://github.com/LLM-Academy/llm-02-p2-team05/pull/161) docs: 소형 몫 요약 지시문 v2, 시연 데이터, 무게·납기 관측표 (12/11)

- `lovechoi527` · `docs/data-sohyeong-prompts-v2` → `dev` · 13:56 병합 · 파일 13개 · +785 −1
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**


    **왜 바꿨나**
- 미확인
    - | 3 | 예) 모바일 화면에서 대화창이 깨지지 않는다 | 휴대폰 크기 화면으로 확인 | 미확인 |

### [#162](https://github.com/LLM-Academy/llm-02-p2-team05/pull/162) docs/기획: 결정 기록 v1, 스펙 v2, 범위 정리 (12/11 팀 가이드 기준)

- `lovechoi527` · `docs/plan-decision-spec-12-11` → `dev` · 14:05 병합 · 파일 6개 · +221 −10
- 대화 기록: [20261211_day4_docs.md](conversations/20261211_day4_docs.md)
- 변경 내용

    **무엇을 바꿨나**
    - 결정 기록 v1 (`docs/plan/service/20261211_decision_log_v1.md`): 결정 필요와 확인 필요 항목 45개를 상태·근거와 함께 모음 (새 파일)
    - 스펙 v2 (`docs/plan/service/20261211_spec_v2_update.md`): 목표, 사용자, 기능, 제약, 완료 기준 (12/08 스펙 대체, 새 파일)
    - 피처 리스트 v2, 유저 스토리 v2: 종합몰, AI 디자인, 채팅 고치기는 팀 가이드의 "시간이 모자라면 뺌" 목록에 맞춰 나중으로 옮김
    - MVP 정의 v2: 흐름 E를 흐름 D에 합쳐 4개 흐름(A~D), 성공 기준 "팀 밖 5명 중 3명"으로 통일
    - 대화 기록 `logs/conversations/20261211_day4_docs.md` 추가

    **왜 바꿨나**
    - 12/11 팀 가이드 기준으로 범위와 성공 기준을 맞추기 위함

### [#163](https://github.com/LLM-Academy/llm-02-p2-team05/pull/163) docs/research: G01 무게 22g→20g 반영

- `lovechoi527` · `claude/project-thread-it22iu` → `dev` · 14:21 병합 · 파일 11개 · +432 −2
- 대화 기록: [20261211_g01_weight_20g.md](conversations/20261211_g01_weight_20g.md)
- 변경 내용

    **무엇을 바꿨나**
    시연 제품 G01(가상)의 무게를 22g에서 20g으로 바꾸고, 같은 값을 쓰는 시연 데이터, 무게 관측표, 요약 AI 지시문의 검수 테스트(T01, T06)를 맞췄습니다. 고친 문서는 v를 올린 새 파일로 만들었고 이전 버전은 `backup/`으로 옮겼습니다. 제목에 `12/11 UPDATE`를 붙였습니다.

    **왜 바꿨나**
    티타늄 관측 범위는 9~21g(n=6)이라 22g는 관측 최댓값보다 1g 컸습니다. 12/11 소형님이 20g으로 확정했습니다.

    커밋은 두 개입니다. 첫 커밋은 이동과 새 버전 복사, 둘째 커밋은 내용 수정입니다.

### [#164](https://github.com/LLM-Academy/llm-02-p2-team05/pull/164) feat/웹: 안경원 화면 11~14와 예시 값 추가

- `seongjihan-19` · `feat/web-retailer-screens` → `dev` · 14:28 병합 · 파일 8개 · +470 −9
- 대화 기록: [20261211_summary_block_examples.md](conversations/20261211_summary_block_examples.md)
- 변경 내용

    **무엇을 바꿨나**
    - 안경원(위탁업체 사장님) 화면 11~14를 추가했습니다: 매장 정보, 받은 제안, 맞는 브랜드, 제품 보기·샘플 문의.
    - 안경원 역할로 로그인하면 "준비 중" 대신 이 화면들이 작업실과 같은 왼쪽 메뉴, 같은 디자인으로 보입니다.
    - 요약 카드 예시, 블록 10개 예시 값, 예시 값 확인 화면을 추가했습니다. 모두 지어낸 값입니다.

    **왜 바꿨나**
    - 12/11 제작 계획의 성지님 몫(안경원 웹 11~14, 블록 10개 틀의 예시 값)을 시작하기 위해서입니다.
    - 샘플 문의 "보내기"는 서버 연결 전이라 비활성입니다.

    **dev 병합**
    - 작업 중 dev가 54개 커밋 앞서 나가 `apps/web/js/studio.js`에서 충돌이 났습니다. dev의 변경(화면 목록, 위쪽 줄 표시)을 유지하고, 안경원 화면 연결을 그 위에 얹었습니다.
- 미확인
    - | 1 | 안경원 역할로 로그인하면 화면 11~14가 보인다 | 로컬에 로그인 서버가 없어 역할 판정을 거치지 못함. `look("retail")`로 화면 직접 호출 | 미확인 (직접 호출만 확인) |
    - | 5 | 모바일 화면에서 깨지지 않는다 | 휴대폰 크기 화면 확인 | 미확인 |

### [#165](https://github.com/LLM-Academy/llm-02-p2-team05/pull/165) feat/웹: 첫 화면 사진 벽에 입력 카드 → 결과물 벽 모션 추가

- `pmj1124` · `feat/web-home-wall-motion` → `dev` · 14:46 병합 · 파일 4개 · +174 −3
- 대화 기록: [20261211_home_wall_motion.md](conversations/20261211_home_wall_motion.md)
- 변경 내용

    **무엇을 바꿨나**
    첫 화면 "안경 사진만 올리면" 구역이 hookable.ai처럼 움직입니다.
    1. 구역이 화면에 들어오면 입력 카드에 안경 사진 4장이 채워지고, 제품 이름이 타자 치듯 써진 뒤 "AI로 내용 채우기" 단추가 눌립니다.
    2. 스크롤을 내리면 카드가 사라지고, 결과물 벽이 크게 확대된 채 들어와 스크롤만큼 위로 흘러갑니다.

    **왜 바꿨나**
    - 기존 사진 벽은 제목 아래에서 저절로 흐르기만 해서, "사진만 올리면 결과물이 나온다"는 흐름이 잘 보이지 않았습니다.
    - 입력 카드는 검정 단추와 밝은 배경 사진 4장으로 정리했습니다. 처음 시안의 탁한 금색 단추가 촌스럽다는 의견을 반영했습니다.
    - 결과물 벽은 화면보다 넓게 깔아 타일을 크게 보여 줍니다.
    - "동작 줄이기" 설정이면 움직이지 않고 카드와 벽을 그대로 보여 줍니다.
- 미확인
    - | 6 | "동작 줄이기" 설정에서 움직임 없이 보인다 | CSS만 넣음, 화면으로는 보지 않음 | 미확인 |
    - | 7 | 태블릿 900px 전후 화면 | 보지 않음 | 미확인 |

### [#167](https://github.com/LLM-Academy/llm-02-p2-team05/pull/167) feat/서버: AI 서버 Vercel 배포 준비와 로그인·큰 파일 처리 추가

- `so-jung0729` · `feat/server-vercel-ai` → `dev` · 14:47 병합 · 파일 21개 · +436 −21
- 대화 기록: [20261211_vercel_ai_server.md](conversations/20261211_vercel_ai_server.md)
- 변경 내용

    **무엇을 바꿨나**
    AI 서버(`apps/server`)를 Vercel 서버리스로 배포할 준비를 했습니다. `/ai`에 로그인 확인과 하루 횟수 제한을 넣고, 4MB가 넘는 파일은 Supabase Storage를 거쳐 읽게 했습니다.

    **왜 바꿨나**
    배포된 사이트에는 화면만 올라가 있어 AI가 꺼져 있습니다. 그대로 배포하면 누구나 우리 API 키를 쓸 수 있고, Vercel의 요청 크기 제한(4.5MB) 때문에 큰 PDF를 올릴 수 없습니다. 이 PR을 병합해도 아래 "병합 후 할 일"을 마치기 전까지 배포본의 AI는 지금처럼 꺼져 있습니다.
- 미확인
    - | 4 | 실제 Supabase와 Vercel에서 동작한다 | - | 미확인 |

### [#166](https://github.com/LLM-Academy/llm-02-p2-team05/pull/166) feat/웹: 가입을 이메일로 통일하고 카카오·Google 계정 연결 추가

- `so-jung0729` · `feat/web-social-signup-finish` → `dev` · 15:13 병합 · 파일 10개 · +443 −62
- 대화 기록: [20261211_social_signup_finish.md](conversations/20261211_social_signup_finish.md)
- 변경 내용

    **무엇을 바꿨나**
    - 회원가입을 이메일로 통일했습니다. 카카오·Google은 가입 직후나 "업체 정보" 화면에서 연결하고, 로그인에만 씁니다.
    - 연결하지 않은 카카오·Google로는 새 계정이 만들어지지 않게 했습니다 (Supabase Before User Created 훅, `docs/spec/20261211_social_hook_v1.sql`).
    - 하시는 일을 동그라미로 고르고, 업체 정보를 계정(`user_metadata`)에 저장하며, "업체 정보" 화면에서 고칩니다.

    **왜 바꿨나**
    - 카카오·Google로 가입하면 업체 정보와 약관 동의를 건너뛰고 바로 작업실로 들어갔습니다.
    - 카카오 로그인이 `KOE205`로 막혔습니다. Supabase가 요청하는 이메일 항목이 원인으로 보여 닉네임만 요청하게 했습니다.
    - 인증을 끝내지 않은 이메일로 다시 가입하면 처음 비밀번호가 남아, 남이 먼저 정한 비밀번호로 계정이 열릴 수 있었습니다. 인증번호가 맞으면 마지막에 적은 내용으로 바꿉니다.
    - 가입 화면에 적던 글이나 비밀번호가 지워지는 문제, 로그인한 안경원이 메뉴를 눌러도 첫 탭으로 돌아가는 문제를 고쳤습니다.
- 미확인
    - | 7 | 인증번호 메일이 온다 | 배포 뒤 직접 확인 | 미확인 |
    - | 8 | 훅이 실제로 막고, 카카오·Google 연결과 로그인이 된다 | 배포 뒤 직접 확인 | 미확인 |

### [#168](https://github.com/LLM-Academy/llm-02-p2-team05/pull/168) feat/웹: 내 작업실에 받은 문의 칸 추가

- `pmj1124` · `feat/web-workspace-asks` → `dev` · 15:16 병합 · 파일 3개 · +74 −1
- 대화 기록: [20261211_workspace_asks.md](conversations/20261211_workspace_asks.md)
- 변경 내용

    - 팀 안내 문서 3번(내 작업실) "받은 문의 목록 추가"를 반영했습니다.
    - 내 작업실 맨 아래에 "받은 문의" 칸을 붙였습니다. 기존 배너, 제품 카드, 브랜드 정보 안내는 그대로입니다.
    - 지금은 문의가 없으므로 빈 상태("아직 받은 문의가 없습니다")가 보입니다.
    - 문의가 들어오면 한 줄에 동그란 첫 글자, 매장 이름, 지역·제품, 문의 내용 한 줄 미리보기, 날짜, 상태(새 문의/답장함)가 나옵니다. 새 문의는 베이지 바탕입니다. 줄을 누르면 전체 내용과 답장 받을 이메일이 펼쳐집니다.
    - `screens.js`의 `ASKS`는 빈 배열입니다. 서버(소정)와 안경원 웹 14번(성지)이 연결되면 여기에 채웁니다.
    - 참고 화면: Faire 브랜드 앱 문의함, 크몽 전문가 메시지 화면.
- 미확인
    - | 서버에서 실제 문의 받아 오기 | 미확인 (서버 미연결) |
    - | 태블릿 폭 (~900px) | 미확인 |

### [#170](https://github.com/LLM-Academy/llm-02-p2-team05/pull/170) feat/웹: 브랜드 정보 미리보기 아래에 AI 정리 칸 추가

- `pmj1124` · `feat/web-brand-ai-summary` → `dev` · 15:27 병합 · 파일 3개 · +52 −1
- 대화 기록: [20261211_brand_ai_summary.md](conversations/20261211_brand_ai_summary.md)
- 변경 내용

    - 팀 안내 문서 4번(브랜드 정보) "옆에 AI 정리 결과: 이야기, 주 고객, 말투"를 반영했습니다.
    - 오른쪽 "브랜드 소개 미리보기" 아래에 "AI 정리" 칸을 붙였습니다. 왼쪽 질문 카드와 미리보기는 그대로입니다.
    - 지금은 빈 상태("아직 정리한 내용이 없습니다")가 보입니다. 채워지면 이야기 / 주 고객 / 말투(+말투 낱말)가 한 줄씩 나오고, "상세페이지와 영업 문구를 이 말투로 씁니다" 안내가 붙습니다.
    - `screens.js`의 `BRAND_AI`는 `null`입니다. AI(서버)와 이으면 `{ story, who, tone, words }`로 채웁니다.
- 미확인
    - | AI에서 실제 정리 결과 받아 오기 | 미확인 (서버 미연결) |
    - | 태블릿 폭 (~900px) | 미확인 |

### [#169](https://github.com/LLM-Academy/llm-02-p2-team05/pull/169) feat/웹: 착샷 모델·구도·배경을 화보 방식으로 바꾸고 상세페이지에 자동 삽입

- `so-jung0729` · `feat/web-wear-shot-prompts` → `dev` · 15:27 병합 · 파일 22개 · +356 −74
- 대화 기록: [20261211_wear_shot_prompts.md](conversations/20261211_wear_shot_prompts.md)
- 변경 내용

    **무엇을 바꿨나**
    착샷의 손·구도·옷·배경을 안경 브랜드 화보 방식으로 바꾸고, 모델을 8명(10대 2명 포함)으로 늘렸습니다. 원하는 장면을 직접 적어서 만들 수 있고, 상세페이지를 처음 만들 때 착샷 5장이 빈 사진 자리에 자동으로 들어갑니다.

    **왜 바꿨나**
    손이 이상하게 나오고 구도와 옷이 비슷비슷했습니다. 단색 배경의 무표정한 화보를 주로 쓰는 브랜드 상세페이지와도 분위기가 달랐습니다.
- 미확인
    - | 4 | 단색 화보 5장의 실제 모습 | 무료 한도를 다 써서 만들지 못함 | 미확인 |
    - | 5 | 버튼부터 실제 생성까지 한 번에 | 실제 서버 연결 | 미확인 |

### [#171](https://github.com/LLM-Academy/llm-02-p2-team05/pull/171) feat/서버: AI 서버를 웹과 같은 Vercel 프로젝트로 배포

- `so-jung0729` · `feat/server-merge-into-web` → `dev` · 15:34 병합 · 파일 11개 · +113 −36
- 대화 기록: [20261211_server_merge_into_web.md](conversations/20261211_server_merge_into_web.md)
- 변경 내용

    **무엇을 바꿨나**
    AI 서버(`apps/server`)를 웹과 같은 Vercel 프로젝트(`4sight`), 같은 주소의 `/ai/...`로 함께 배포합니다.

    **왜 바꿨나**
    AI 서버용 Vercel 프로젝트와 `VERCEL_SERVER_PROJECT_ID`가 없어 AI 서버가 한 번도 배포되지 않았고, 배포본의 AI가 꺼져 있었습니다. AI 키는 이미 웹 프로젝트에 있어, 프로젝트를 따로 두는 대신 합쳤습니다. 배포할 때 `apps/server`를 `apps/web/api`로 복사하며, 복사본은 git에 올리지 않습니다.
- 미확인
    - | 5 | GitHub Actions로 미리보기가 배포된다 | 이 PR의 검사 | 미확인 |
    - | 6 | 운영에서 로그인한 뒤 AI를 쓸 수 있다 | SQL 실행과 운영 배포 뒤 | 미확인 |

### [#172](https://github.com/LLM-Academy/llm-02-p2-team05/pull/172) feat/웹: AI가 상세페이지 배치를 HTML로 직접 짜도록 변경

- `so-jung0729` · `feat/agent-html-design` → `dev` · 15:36 병합 · 파일 20개 · +543 −84
- 대화 기록: [20261211_html_design.md](conversations/20261211_html_design.md)
- 변경 내용

    **무엇을 바꿨나**
    디자인 AI(Gemini)가 상세페이지 배치를 HTML·CSS로 직접 짭니다. 원하는 느낌을 말로 적으면 새로 짭니다.

    **왜 바꿨나**
    전에는 AI가 정해진 보기에서 색·글꼴·여백만 골라 어떤 요청에도 배치가 비슷했습니다. 이제 "90년대 잡지처럼 사진을 겹치고"처럼 말하면 배치가 바뀝니다. 글은 AI가 쓰지 않고 정보 카드에서 채웁니다. 못 들어준 요청은 이유를 알려 줍니다.
- 미확인
    - | 7 | PDF 모양 | - | 미확인 |
    - | 8 | 배포한 사이트에서 동작 | - | 미확인 |
    - | 9 | 실제 착샷이 들어간 디자인 모양 | - | 미확인 |

### [#173](https://github.com/LLM-Academy/llm-02-p2-team05/pull/173) feat/웹: 제품 정보에 AI가 찾은 정보 칸 추가, 브랜드·제품 정보 폼을 설정 화면형으로 정리

- `pmj1124` · `feat/web-product-ai-form` → `dev` · 15:46 병합 · 파일 3개 · +125 −1
- 대화 기록: [20261211_product_ai_form.md](conversations/20261211_product_ai_form.md)
- 변경 내용

    - 팀 안내 문서 5번(제품 정보) "옆에 AI가 찾은 정보가 바로 보이게"를 반영했습니다.
      - 오른쪽 "적은 내용" 아래에 "AI가 찾은 정보" 칸을 붙였습니다. 사진에서 / 크기·소재 / 공급 조건으로 나누고, 줄마다 찾은 값, 찾은 곳(예: 카탈로그 3쪽), "넣기" 단추가 있습니다.
      - "넣기"를 누르면 왼쪽 칸이 채워지고 "넣음 ✓"으로 바뀝니다.
      - 지금은 빈 상태입니다. `screens.js`의 `FOUND`는 빈 배열이며, AI(서버)와 이으면 채웁니다.
    - 브랜드 정보·제품 정보의 질문 상자 모양을 설정 화면형으로 바꿨습니다. 질문·보기·문구는 그대로입니다.
      - 묶음(사진 / 사양 / 가격대 / 공급 조건)마다 상자 하나, 질문 사이는 가는 선
      - 왼쪽 질문과 설명, 오른쪽 보기·입력 칸
      - 보기 3개 이하는 한 줄 묶음 단추, 4개 이상이거나 직접 쓰기 칸이 붙으면 둥근 단추
      - 채움 표시는 질문 맨 앞 동그라미(빈 동그라미 → 금색 체크)
      - 휴대폰은 질문 아래에 답이 오는 한 칸 배치
- 미확인
    - | AI에서 실제 찾은 정보 받아 오기 | 미확인 (서버 미연결) |
    - | 태블릿 폭 (~900px) | 미확인 |

### [#174](https://github.com/LLM-Academy/llm-02-p2-team05/pull/174) docs/데이터: 시연 데이터 빠진 칸과 온라인몰 보완

- `lovechoi527` · `docs/data-demo-gaps` → `dev` · 15:46 병합 · 파일 8개 · +120 −26
- 대화 기록: [20261211_demo_data_gaps.md](conversations/20261211_demo_data_gaps.md)
- 변경 내용

    **무엇을 바꿨나**
    - 시연 데이터 CSV에 빠진 칸을 채웠습니다 (브릿지, 다리 길이, 렌즈 포함 무게, 앞테·다리 소재, 최소 주문 수량, 원산지 확인 상태, 샘플 방식·금액·비고, 판매처 구분).
    - 온라인몰 2곳(E1, E2)을 추가해 온라인몰 5곳으로 맞췄습니다.
    - G03 무게를 14g으로, 납기를 주문 생산 기준 영업일 값으로 바꾸고 열 이름을 `납기(영업일)`로 맞췄습니다.
    - 앱 템플릿(`demo_data.js`, `demo_data_ko.js`)의 납기를 28 영업일로 맞췄습니다.
    - 검수 시험 T03의 예시 값을 28 영업일로 바꿨습니다.

    **왜 바꿨나**
    - 4일차 기획 v2의 데이터 완료 기준(D01~D03)과 데이터셋 명세의 필수 칸에 빠진 것이 있었습니다.
    - 새 값은 모두 지어낸 값이며 `[미검증]`입니다. 납기 값은 2차 자료(주문 생산 25~35 영업일)를 기준으로 골랐습니다.
- 미확인
    - | 6 | 사진이 있다 (D01) | 사진 상태 확인 | 미확인 (촬영 예정) |
    - | 7 | 앱 템플릿 화면에서 납기 문구가 맞게 보인다 | 화면 실행 | 미확인 |

### [#177](https://github.com/LLM-Academy/llm-02-p2-team05/pull/177) fix/배포: 빌드 전에 uv를 설치해 Vercel 배포 실패 수정

- `so-jung0729` · `fix/deploy-uv-install` → `dev` · 16:22 병합 · 파일 2개 · +38 −0
- 대화 기록: [20261211_deploy_uv_install.md](conversations/20261211_deploy_uv_install.md)
- 변경 내용

    **무엇을 바꿨나**
    웹 배포 워크플로에서 빌드 전에 `uv`를 설치합니다.

    **왜 바꿨나**
    #171에서 AI 서버(Python)를 웹과 함께 빌드하게 된 뒤 `vercel build`가 `uv`를 찾지 못해 배포가 모두 실패하고 있습니다 (`[UV_ERROR] uv is required but was not found in PATH`).
- 미확인
    - | 3 | Vercel 빌드와 배포가 된다 | 이 PR의 "웹 배포 (Vercel)" 검사 | 미확인 (PR을 올린 시점) |

### [#175](https://github.com/LLM-Academy/llm-02-p2-team05/pull/175) fix/웹: 브랜드 이름 한글·영어 안내, 브랜드·제품 정보 질문 배치와 네모 모양 정리

- `pmj1124` · `fix/web-brand-name-hint` → `dev` · 16:28 병합 · 파일 3개 · +39 −2
- 대화 기록: 없음
- 변경 내용

    (PR 본문에 변경 내용 없음)

### [#176](https://github.com/LLM-Academy/llm-02-p2-team05/pull/176) feat/웹: 이메일 인증을 마쳐야 가입되게 변경

- `so-jung0729` · `feat/web-signup-email-check` → `dev` · 16:29 병합 · 파일 8개 · +180 −57
- 대화 기록: [20261211_signup_email_check.md](conversations/20261211_signup_email_check.md)
- 변경 내용

    **무엇을 바꿨나**
    회원가입 화면에서 이메일 인증번호를 먼저 확인해야 가입할 수 있게 했습니다. 로그인 서버 오류 문구도 원인에 따라 나눴습니다.

    **왜 바꿨나**
    - 전에는 가입하기를 누른 뒤 다른 화면에서 인증번호를 적었습니다. 이제 이메일 칸 아래에서 "이메일 인증하기" → 인증번호 → "확인"을 마친 뒤 가입합니다.
    - 비밀번호를 인증 뒤에 저장하므로, 남이 같은 이메일로 먼저 정한 비밀번호가 남지 않습니다.
    - 서버 안의 오류(500번대)도 모두 "로그인 서버에 연결하지 못했습니다"로 나와 원인을 알 수 없었습니다.

    **해결하지 못한 것:** 운영 사이트에서 가입 요청이 500 오류로 실패하고 메일이 오지 않습니다. SMTP 설정이 원인일 가능성이 크지만 확정하지 못했습니다 `[확인 필요]`. 이 PR은 그 문제를 고치지 않습니다.
- 미확인
    - | 6 | 실제 메일이 오고 운영 사이트에서 가입된다 | - | 미확인 |
    - | 7 | 휴대폰 크기에서 화면이 깨지지 않는다 | - | 미확인 |

### [#178](https://github.com/LLM-Academy/llm-02-p2-team05/pull/178) docs/plan: 12/11 발표 피드백 요약 추가

- `lovechoi527` · `claude/project-thread-quzlwf` → `dev` · 16:29 병합 · 파일 2개 · +83 −0
- 대화 기록: [20261211_presentation_feedback.md](conversations/20261211_presentation_feedback.md)
- 변경 내용

    **무엇을 바꿨나**
    12/11 발표 회의 요약을 피드백 문서로 저장했습니다. 맨 위에 요약 5줄을 두고, 그 아래 회의 요약 원문(시간 표기 포함)을 그대로 옮겼습니다.

    **왜 바꿨나**
    시연 영상 구성, B2B·B2C 방향, 타 팀 발표 평가, 데이터·기술 결정, 할 일을 한 파일에서 찾을 수 있게 하기 위해서입니다.
- 미확인
    - | 3 | 마크다운 렌더링이 깨지지 않는다 | GitHub 화면에서 확인 | 미확인 |

### [#179](https://github.com/LLM-Academy/llm-02-p2-team05/pull/179) feat/웹: 사이트 전체 둥근 모서리를 네모형(4px)으로 통일

- `pmj1124` · `feat/web-square-corners` → `dev` · 16:31 병합 · 파일 2개 · +130 −104
- 대화 기록: [20261211_square_corners.md](conversations/20261211_square_corners.md)
- 변경 내용

    - 사이트 전체의 둥근 모서리를 네모형(모서리 4px)으로 통일했습니다.
      - 카드, 로그인 상자, 첫 화면 입력 카드, 판매처 카드, 편집 화면 패널, 단추, 입력 칸, 작은 표시, 대화 말풍선
      - `studio.css`의 `border-radius` px 값 104곳 → 4px (0은 그대로). #175 병합 뒤 다시 적용해 #175의 묶음 상자 모서리도 포함
    - 원래 동그라미인 것(`50%`: 채움 체크, 받은 문의 첫 글자, 진행 점, 로딩 표시 등)은 그대로 둡니다.
    - 상세페이지·카탈로그 안에 AI가 만드는 디자인(`editor.js`의 도형 모서리)은 건드리지 않았습니다.
    - 색, 글, 배치, 순서는 바꾸지 않았습니다.

### [#180](https://github.com/LLM-Academy/llm-02-p2-team05/pull/180) rename/웹: 안경원 화면을 apps/optical로 이동

- `so-jung0729` · `rename/web-optical-page` → `dev` · 16:40 병합 · 파일 2개 · +41 −0
- 대화 기록: [20261211_optical_split.md](conversations/20261211_optical_split.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 화면 `apps/web/shop.html`을 `apps/optical/index.html`로 옮겼습니다. 내용은 그대로입니다.

    **왜 바꿨나**
    안경원 화면을 브랜드 웹과 따로 배포하기 위해서입니다.

### [#181](https://github.com/LLM-Academy/llm-02-p2-team05/pull/181) refactor/웹: 안경원 화면 분리와 별도 배포 추가

- `so-jung0729` · `refactor/web-optical-split` → `dev` · 16:40 병합 · 파일 15개 · +300 −43
- 대화 기록: [20261211_optical_split.md](conversations/20261211_optical_split.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 화면(`apps/optical/`)이 쓰는 스타일과 스크립트를 브랜드 웹에서 분리하고, 별도 Vercel 프로젝트로 배포하는 작업을 추가했습니다.

    **왜 바꿨나**
    안경원 화면이 브랜드 웹의 스타일 파일(`studio.css`)을 통째로 쓰고 같은 Vercel 프로젝트에 묶여 있어 따로 배포할 수 없었습니다.

    > **#180(이동 PR)을 먼저 병합한 뒤 바로 이 PR을 병합해 주세요.** 그 전까지는 Files changed에 #180의 이동도 함께 보입니다.
- 미확인
    - | 3 | 안경원 웹이 Vercel에 배포된다 | 안경원용 Vercel 프로젝트가 아직 없음 | 미확인 |

### [#182](https://github.com/LLM-Academy/llm-02-p2-team05/pull/182) docs/조사: 경쟁 사이트 점검 보고서와 캡처 41장 추가

- `pmj1124` · `docs/research-competitor-site-audit` → `dev` · 17:08 병합 · 파일 43개 · +99 −0
- 대화 기록: [20261211_competitor_site_audit.md](conversations/20261211_competitor_site_audit.md)
- 변경 내용

    (PR 본문에 변경 내용 없음)
- 미확인
    - | 합친 경쟁사 보고서(`competitor_detail_page_merged_v1.html`)와 겹치는 부분 | 미확인 |

### [#184](https://github.com/LLM-Academy/llm-02-p2-team05/pull/184) docs/기획: 데이터 명세 v2 착용샷을 12/11 기획안 기준으로 맞춤

- `lovechoi527` · `claude/project-thread-vha02q` → `dev` · 17:09 병합 · 파일 3개 · +199 −2
- 대화 기록: [20261211_data_spec_wearing_shot.md](conversations/20261211_data_spec_wearing_shot.md)
- 변경 내용

    **무엇을 바꿨나**
    데이터 명세 v2의 제품 사진 절에서 착용 사진을 "확장"에서 "이번 판 포함"으로 바꿨습니다. 기준은 12/11 에이전트 기획 v3의 사진 스튜디오 절입니다. 수정 전 옛 판은 `docs/plan/backup/`에 그대로 보관했습니다. 대화 기록도 함께 넣었습니다.

    **왜 바꿨나**
    12/11 기획안에서 착용샷을 AI가 만들기로 정했는데, 데이터 명세 v2는 아직 "확장, 이번 판 자리 없음"이라고 적혀 있어 서로 어긋났습니다. 생성 이미지 금지 문장에도 착용샷 예외를 더했습니다.

### [#185](https://github.com/LLM-Academy/llm-02-p2-team05/pull/185) docs/문서: README에 안경원 웹 배포 주소 추가

- `so-jung0729` · `docs/docs-optical-url` → `dev` · 17:09 병합 · 파일 2개 · +36 −3
- 대화 기록: [20261211_optical_deploy.md](conversations/20261211_optical_deploy.md)
- 변경 내용

    **무엇을 바꿨나**
    README 맨 위와 "볼 수 있는 곳" 표에 안경원 웹 주소(<https://4sight-optical.vercel.app/>)를 넣고, "우리 웹페이지" 이름을 "브랜드 웹"으로 바꿨습니다.

    **왜 바꿨나**
    안경원 웹을 처음 배포했는데 README에는 브랜드 웹 주소만 있고 안경원 웹은 "배포 전"으로 적혀 있었습니다.
- 미확인
    - | 3 | `#12`~`#14` 화면이 나온다 | - | 미확인 |

### [#186](https://github.com/LLM-Academy/llm-02-p2-team05/pull/186) fix/웹: 6번 정보 확인 화면 정리 (질문 상자 색·모양, 사진·정보 반반)

- `pmj1124` · `fix/web-info-check-layout` → `dev` · 17:14 병합 · 파일 3개 · +60 −4
- 대화 기록: [20261211_info_check_layout.md](conversations/20261211_info_check_layout.md)
- 변경 내용

    - 6번 정보 확인 화면을 정리했습니다. 글과 순서는 그대로입니다.
      - 빠진 항목 질문 상자: 주황 대신 흰 바탕·연한 테두리·왼쪽 골드 줄. "빠진 항목 N개"(작은 회색)와 질문(검정 굵게)을 두 줄로. 보기 단추 4px 네모, 입력 칸과 검정 "입력" 단추를 한 덩어리로. "확인할 것" 상자도 같은 모양
      - 사진과 정보를 반반으로 (사진 300px → 약 511px), 사진은 세로 가운데
      - 질문 상자와 안내 문구를 카드 아래로 옮겨, 상자가 열려도 사진이 움직이지 않음
      - 값의 점선 밑줄 대신 마우스를 올리면 "고치기" 표시 (휴대폰은 늘 보임)
    - #183(요약 카드) 병합 뒤 이어진 수정입니다.

### [#187](https://github.com/LLM-Academy/llm-02-p2-team05/pull/187) docs/기획: 안경원 도매몰 유저 플로우와 화면 예시 구도 추가

- `so-jung0729` · `docs/plan-optical-flow` → `dev` · 17:14 병합 · 파일 3개 · +283 −1
- 대화 기록: [20261211_optical_mall_userflow.md](conversations/20261211_optical_mall_userflow.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 웹을 도매몰로 바꾸는 유저 플로우와 화면 6개의 예시 구도를 추가했습니다. 로그인 전에는 브랜드와 안경을 둘러보고, 로그인하면 매장에 맞는 브랜드를 추천받고 받은 제안을 모아 봅니다.

    **왜 바꿨나**
    지금 안경원 웹은 매장 정보가 첫 화면이라 브랜드와 안경을 둘러볼 수 없습니다. 코드를 고치기 전에 팀이 화면 구성을 먼저 확인하기 위한 문서입니다.
- 미확인
    - | 3 | GitHub Pages에서 열린다 | 병합 후 확인 | 미확인 |

### [#188](https://github.com/LLM-Academy/llm-02-p2-team05/pull/188) feat/web: 7번 유형 고르기 화면 추가

- `pmj1124` · `feat/web-type-pick` → `dev` · 17:28 병합 · 파일 4개 · +84 −7
- 대화 기록: [20261211_type_pick.md](conversations/20261211_type_pick.md)
- 변경 내용

    - 팀 안내서 7번 "유형 고르기" 화면을 더했습니다. 위쪽 진행 단계에서 "정보 확인" 다음에 들어가고, 정보 확인의 "맞아요"를 누르면 이 화면으로 옵니다.
    - 카드 3장(안경 전문 / 패션몰 / 종합몰)마다 어떤 곳, 앞에 오는 내용, 글 말투, 보내는 글, 안경원 웹에 나오는지를 보여 줍니다. 내용은 `docs/agent/20261210_agent_plan_v3.md` 3-3절, 4절 표(`[가설]`) 그대로입니다.
    - 세 카드는 구성이 같아 줄 높이가 맞고, 글자는 크게·가운데 정렬입니다. 사이트 색과 4px 모서리를 씁니다.
    - 유형 추천 AI 자리는 비워 두었습니다(`TYPE_AI = null`). 값이 들어오면 카드 위 베이지 띠에 이유 한 줄, 추천 카드에 "AI 추천" 표시가 나옵니다.
    - "팔 곳이 이미 정해져 있어요"로 이 단계를 건너뜁니다.
- 미확인
    - | 실제 AI 추천 값 연결 | 미확인 (AI 쪽 작업) |
    - | 유형에 따른 상세페이지 순서·말투 반영 | 미확인 (제작 쪽 작업) |

### [#189](https://github.com/LLM-Academy/llm-02-p2-team05/pull/189) fix/웹: 카카오 연결 때 동의 항목을 요청하지 않도록 수정

- `so-jung0729` · `fix/web-kakao-scope` → `dev` · 17:28 병합 · 파일 3개 · +39 −4
- 대화 기록: [20261211_kakao_scope.md](conversations/20261211_kakao_scope.md)
- 변경 내용

    **무엇을 바꿨나**
    카카오 연결·로그인 때 동의 항목(닉네임)을 요청하지 않도록 바꿨습니다.

    **왜 바꿨나**
    카카오 연결하기를 누르면 `KOE205` 오류가 났습니다. 이 오류는 카카오 앱에서 켜지 않은 동의 항목을 요청할 때 납니다. 로그인에는 카카오 회원번호만 필요하고 닉네임을 쓰는 화면이 없어, 요청을 비웠습니다. 카카오 앱의 동의 항목 설정은 직접 확인하지 못했습니다 `[확인 필요]`.
- 미확인
    - | 3 | 카카오 계정으로 끝까지 연결된다 | 배포한 뒤 실제 계정으로 확인 | 미확인 |

### [#190](https://github.com/LLM-Academy/llm-02-p2-team05/pull/190) docs/데일리: 5일차 1차 시제품과 시연 피드백 PDF 추가

- `so-jung0729` · `docs/daily-prototype` → `dev` · 17:45 병합 · 파일 18개 · +132 −1
- 대화 기록: [20261211_daily_prototype.md](conversations/20261211_daily_prototype.md)
- 변경 내용

    **무엇을 바꿨나**
    5일차 산출물 PDF(5쪽)와 원본 HTML, 화면 캡처를 추가하고 데일리 일정 표에 연결했습니다.

    **왜 바꿨나**
    오늘 낼 1차 시제품, 시연 피드백과 보완 목록, 안 되는 부분과 원인 가설을 한 파일로 제출하기 위해서입니다.
- 미확인
    - | 4 | 배포본에서 로그인 뒤 AI가 동작한다 | - | 미확인 |

### [#191](https://github.com/LLM-Academy/llm-02-p2-team05/pull/191) docs/기획: 안경원 도매몰 화면 10개 기획서 추가

- `so-jung0729` · `docs/plan-optical-screens` → `dev` · 17:52 병합 · 파일 3개 · +285 −1
- 대화 기록: [20261211_optical_mall_screens.md](conversations/20261211_optical_mall_screens.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 도매몰 유저 플로우에 나오는 화면 10개의 기획서를 추가했습니다. 화면마다 구도 그림, 보이는 것, 누르면 가는 곳, 비었거나 실패했을 때, 쓰는 데이터, 완료 기준이 있습니다.

    **왜 바꿨나**
    유저 플로우 v1에는 그림만 있어, 만들 때 필요한 동작과 예외가 정해져 있지 않았습니다. 그림이 없던 화면 4개(로그인과 회원가입, 샘플 문의, 안경 목록, 브랜드 목록)도 채웠습니다.
- 미확인
    - | 4 | 안경원 사장님에게 필요한 화면이 맞다 | 안경원에 물어봐야 함 | 미확인 |

### [#192](https://github.com/LLM-Academy/llm-02-p2-team05/pull/192) feat/안경원: 로그인과 내 페이지 추가

- `so-jung0729` · `feat/optical-login` → `dev` · 17:54 병합 · 파일 12개 · +557 −27
- 대화 기록: [20261211_optical_login.md](conversations/20261211_optical_login.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 웹에 로그인, 회원가입, 비밀번호 찾기, 내 페이지(매장 정보)를 넣었습니다. 브랜드 웹과 같은 Supabase 계정을 씁니다.

    **왜 바꿨나**
    안경원 웹은 예시 값만 보여 주는 시안이라 누가 쓰는지 알 수 없었습니다. 이제 매장 정보, 받은 제안, 맞는 브랜드는 로그인해야 보이고, 제품 보기는 로그인 없이 보입니다.
- 미확인
    - | 6 | 실제 Supabase로 가입하고 인증 메일을 받는다 | - | 미확인 |
    - | 7 | 카카오·Google로 로그인한다 | - | 미확인 |
    - | 8 | GitHub에서 자동으로 배포된다 | - | 미확인 |

### [#193](https://github.com/LLM-Academy/llm-02-p2-team05/pull/193) feat/웹: 상세페이지를 만드는 과정 실시간으로 보기

- `so-jung0729` · `feat/web-make-live` → `dev` · 17:54 병합 · 파일 18개 · +735 −62
- 대화 기록: [20261211_make_live.md](conversations/20261211_make_live.md)
- 변경 내용

    **무엇을 바꿨나**
    - AI가 상세페이지를 만드는 과정(글, 사진, HTML)을 실시간으로 보여 줍니다.
    - 글, 사진, 디자인을 동시에 시작합니다. 디자인 AI가 15초 동안 한 글자도 안 보내면 다음 모델로 넘어갑니다(마지막 모델은 45초).
    - 만드는 동안 다른 탭을 보면 디자인이 멈추던 문제를 고쳤습니다.
    - 지금 구조를 그린 구조도를 추가했습니다.

    **왜 바꿨나**
    - 만드는 동안 무엇을 하는지 보이지 않았고, 사진이 끝나야 디자인을 시작해 오래 걸렸습니다.
- 미확인
    - | 7 | 실제 AI 착샷이 만들어지는 과정이 보인다 | 무료 횟수가 끝나 가짜 응답으로만 확인 | 미확인 |
    - | 8 | 사진이 늦게 열려도 글을 가리지 않는다 | 코드만 고침 | 미확인 |
    - | 9 | Vercel에서 조각이 실시간으로 온다 | - | 미확인 |

### [#194](https://github.com/LLM-Academy/llm-02-p2-team05/pull/194) docs/기획: 브랜드 사장님 웹 화면 15개 기획서 추가

- `so-jung0729` · `docs/plan-brand-screens` → `dev` · 17:57 병합 · 파일 3개 · +254 −1
- 대화 기록: [20261211_brand_screens.md](conversations/20261211_brand_screens.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 사장님 웹의 화면 15개 기획서를 추가했습니다. 형식은 안경원 도매몰 기획서(#191)와 같습니다.

    **왜 바꿨나**
    안경원 쪽만 화면 기획서가 있어, 브랜드 쪽 화면의 동작과 예외를 한곳에서 볼 수 없었습니다.
- 미확인
    - | 4 | 브랜드 사장님에게 필요한 화면이 맞다 | 사장님께 물어봐야 함 | 미확인 |

### [#195](https://github.com/LLM-Academy/llm-02-p2-team05/pull/195) feat/웹: 안경원에 제안 보내기와 받은 문의 추가

- `so-jung0729` · `feat/web-proposals` → `dev` · 17:57 병합 · 파일 10개 · +337 −22
- 대화 기록: [20261211_web_proposals.md](conversations/20261211_web_proposals.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹에 "안경원에 제안 보내기"(내보내기 화면)와 "받은 문의"(새 메뉴)를 추가했습니다. 두 웹을 잇는 Supabase 표 3개의 SQL도 넣었습니다.

    **왜 바꿨나**
    기획에 있지만 빠져 있던 기능입니다. 받은 문의는 자리만 있고 늘 비어 있었습니다. **DB 표를 만들고 안경원 웹을 잇기 전에는 실제로 오가지 않으며**, 화면에 "준비하고 있습니다"가 나옵니다. 내 작업실의 "5단계 중"도 실제에 맞게 6단계로 고쳤습니다.
- 미확인
    - | 7 | 실제 Supabase에서 제안과 문의가 오간다 | 표를 아직 만들지 않음 | 미확인 |

### [#196](https://github.com/LLM-Academy/llm-02-p2-team05/pull/196) feat/웹: 카탈로그 레이아웃 틀 10종 추가

- `seongjihan-19` · `feat/web-catalog-layouts` → `dev` · 17:59 병합 · 파일 13개 · +751 −1
- 대화 기록: [20261211_catalog_layout_templates.md](conversations/20261211_catalog_layout_templates.md)
- 변경 내용

    **무엇을 바꿨나**
    안경 카탈로그 빈 레이아웃 5종(A~E, 디자인마다 글씨체·칸 구조가 다름)을 4면(앞면 한 장)과 8면(앞·뒷면) 두 구성으로 추가했습니다. 사진과 시연 값은 넣지 않고 칸만 둡니다.

    **왜 바꿨나**
    카탈로그 테스트 시안 작업에서 레이아웃 틀을 먼저 저장소에 두고, 이후 디자인 수정은 이 틀에서 이어 가기 위해서입니다. 이번 PR은 수정 전 상태 그대로 올립니다.
- 미확인
    - | 3 | 10개 모두 화면을 눈으로 확인했다 | PNG 육안 확인 | 미확인 (A 8면, B 4면, D 4면만 확인. 나머지 7개는 미확인) |

## 2026-12-14

### [#197](https://github.com/LLM-Academy/llm-02-p2-team05/pull/197) feat/웹: 예시 버튼을 로그인 없이 열기

- `lovechoi527` · `claude/project-thread-mmimh6` → `dev` · 10:01 병합 · 파일 4개 · +42 −4
- 대화 기록: [20261214_example_no_login.md](conversations/20261214_example_no_login.md)
- 변경 내용

    **무엇을 바꿨나**
    - 첫 화면의 "예시로 해 보기"가 로그인 화면으로 넘어가던 것을, 로그인 없이 예시 흐름(정보 확인 → 판매처 추천 → 홍보물 확인 → 내보내기)을 열도록 바꿨습니다.
    - 예시 내용은 저장하지 않고, 로그인한 뒤에만 저장합니다.

    **왜 바꿨나**
    - 배포 주소에서 "예시로 해 보기"를 누르면 로그인 화면이 떠서, 중간 시제품 흐름을 로그인 없이 보여 줄 수 없었습니다.
    - 결정 카드에서 "로그인 없이 열기"를 골랐습니다 (소형님).
- 미확인
    - | 2 | "예시로 해 보기"가 로그인 화면으로 가지 않는다 | 로컬 브라우저 확인 | 미확인 |
    - | 3 | 배포 주소에서 판매처 추천 → 홍보물 → 내보내기까지 이어진다 | 병합 뒤 배포본에서 확인 | 미확인 |

### [#198](https://github.com/LLM-Academy/llm-02-p2-team05/pull/198) docs/기획: 개발자용 관리자 앱에 필요한 것 정리 (화면 맵·배포 구조·에이전트 구조)

- `so-jung0729` · `docs/plan-admin-page-needs` → `dev` · 10:01 병합 · 파일 3개 · +611 −0
- 대화 기록: [20261214_admin_page_needs.md](conversations/20261214_admin_page_needs.md)
- 변경 내용

    **무엇을 바꿨나**
    개발자용 관리자 앱에 필요한 것을 기획 문서(md)와 발표용 그림(html, 화면 맵 v1과 같은 형식)으로 정리했습니다. 관리자 앱은 메뉴 3개(AI 기록 · 데이터 관리 · 테스트 실행)로 나누고, 먼저 만들 화면 11개와 나중 화면 2개를 정했습니다. 그림은 화면 맵, 배포 구조, AI 에이전트 구조 3장입니다.

    **왜 바꿨나**
    지금 AI 서버는 호출 기록을 어디에도 남기지 않습니다 (실패만 로그 한 줄). 그래서 AI가 어떻게 돌았는지, 왜 실패했는지, 얼마나 썼는지 볼 수 없습니다. e2e와 AI 하네스도 없고, 테스트는 서버 단위 테스트(pytest 51개)뿐입니다. 관리자 앱은 안경원 웹처럼 다른 Vercel 프로젝트로 배포하는 안입니다. 이렇게 하면 Supabase 비밀 키와 GitHub 토큰을 사용자 쪽 프로젝트에 두지 않아도 됩니다.
- 미확인
    - | 4 | Gemini 응답의 토큰 수 칸, Vercel에서 메모리 값 유지, Vercel 함수에서 브라우저 실행 | 확인하지 않음 | 미확인 |

### [#199](https://github.com/LLM-Academy/llm-02-p2-team05/pull/199) feat/안경원: 도매몰 화면 추가 (둘러보기, 브랜드관, 받은 제안, 샘플 문의)

- `so-jung0729` · `feat/optical-mall` → `dev` · 10:01 병합 · 파일 12개 · +577 −150
- 대화 기록: [20261214_optical_mall.md](conversations/20261214_optical_mall.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 웹(`apps/optical`)의 예시 화면(11~14번)을 도매몰로 바꿨습니다. 첫 화면, 안경 목록·검색, 안경, 브랜드관, 받은 제안, 샘플 문의, 내 페이지가 있습니다.

    **왜 바꿨나**
    12/11에 만든 도매몰 작업이 커밋되지 않아, 내 컴퓨터에서 보던 화면과 배포본이 달랐습니다. 중간 발표(12/14)에서 안경원 쪽 화면을 보여 주려고 올립니다.

    - 안경 6개·브랜드 3곳은 지어낸 예시 값(`js/mall_data.js`)입니다. 여기에 한 문의는 브랜드에 가지 않습니다.
    - 받은 제안과 그 문의는 Supabase 표(`proposals_v1.sql`)를 씁니다. 실제 연결은 `[미확인]`입니다.
    - 주소 끝에 `?demo`를 붙이면 로그인 없이 예시 안경원으로 안쪽 화면까지 봅니다. 아무것도 저장하지 않습니다.
- 미확인
    - | 5 | 실제 로그인, `shops` 저장, 받은 제안·문의가 Supabase에 맞게 동작한다 | - | 미확인 |

### [#200](https://github.com/LLM-Academy/llm-02-p2-team05/pull/200) feat/서버: AI 호출 기록 남기기 (ai_calls 표, 시도마다 한 줄)

- `so-jung0729` · `feat/server-ai-call-log` → `dev` · 10:02 병합 · 파일 9개 · +479 −48
- 대화 기록: [20261214_ai_call_log.md](conversations/20261214_ai_call_log.md)
- 변경 내용

    **무엇을 바꿨나**
    AI를 부를 때마다(다시 묻기 포함) 기능, 지시문, 모델, 몇 번째 시도인지, 걸린 시간(전체·첫 글자), 결과, 토큰을 한 줄씩 모읍니다. 요청이 끝날 때 Supabase `ai_calls` 표에 한 번에 남깁니다. 개발자용 관리자 앱이 이 표를 읽습니다.

    **왜 바꿨나**
    지금은 AI 호출 기록이 어디에도 남지 않아, 어떤 모델이 답했는지, 왜 실패했는지, 얼마나 썼는지 볼 수 없습니다.

    - 기록은 비밀 키 없이 사용자 토큰으로 RPC `log_ai_call()`을 불러 남깁니다. 지금 `use_ai()`와 같은 방식입니다.
    - 사용자가 넣은 글과 AI 답, 키는 남기지 않습니다.
    - 기록을 남기지 못해도 AI 답은 막지 않습니다.
- 미확인
    - | 4 | Supabase에서 SQL이 실행되고 실제 요청에서 줄이 쌓인다 | 실행하지 않음 | 미확인 |
    - | 5 | 실제 Gemini 응답에서 토큰 수가 들어온다 | 가짜 응답으로만 확인 | 미확인 |

### [#202](https://github.com/LLM-Academy/llm-02-p2-team05/pull/202) docs/plan: 스펙 v2 (UPDATE, 12/14)와 수용 기준 확인표 추가

- `lovechoi527` · `claude/project-thread-r96zbg` → `dev` · 10:02 병합 · 파일 4개 · +350 −0
- 대화 기록: [20261214_spec_v2_acceptance.md](conversations/20261214_spec_v2_acceptance.md)
- 변경 내용

    - `docs/plan/service/20261214_spec_v2_update.md` 추가: 스펙 v2 (UPDATE, 12/14). 화면 14개, 데이터 D01~D05, 기능 F01~F13별 수용 기준 A-01~A-17, AI 구성, 제약, 범위 밖, 아직 정할 것. 12/14 소형님 답변 반영.
    - `docs/plan/service/20261214_acceptance_v2_update.md` 추가: 수용 기준 확인표. 모든 항목 `미확인`으로 시작.
    - `docs/plan/service/20261214_progress_v1.md` 추가: 진행 기록.
    - 12/11 초안(`20261211_spec_v2_update.md`)과 12/08 스펙 v1은 고치지 않음.
- 미확인
    - | 구현 상태 대조 | 저장소 코드와 화면 | 미확인 (이 PR은 문서만 다룸) |

### [#201](https://github.com/LLM-Academy/llm-02-p2-team05/pull/201) feat/웹: 착샷을 한 장씩 만들고 안경 컷 각도 추가 (실시간 진행 칸 유지)

- `so-jung0729` · `fix/web-wear-shot-guard` → `dev` · 10:30 병합 · 파일 11개 · +226 −81
- 대화 기록: [20261214_wear_shot_one_by_one.md](conversations/20261214_wear_shot_one_by_one.md)
- 변경 내용

    **무엇을 바꿨나**
    착샷을 누를 때마다 한 장씩 만들고, 안경만 찍는 컷에 각도(정면·45도·측면·확대)를 고르게 했습니다. #193의 실시간 진행 칸은 그대로 살렸습니다. 상세페이지를 처음 만들 때는 대표 화보 1장만 자동으로 넣고, 나머지는 편집 화면의 구역마다 한 장씩 만들어 원본과 나란히 본 뒤 넣습니다.

    **왜 바꿨나**
    - 2장·5장을 한 번에 만들면 무료 사용량이 빨리 닳고, 원본과 다른 사진도 같이 나옵니다.
    - 12/11에 따로 만든 이 작업과 #193(만드는 과정 보기)이 같은 곳을 바꿔서, "1장씩 + 실시간 진행 칸"으로 합쳤습니다 (대표님 결정, 2026-12-14).
    - 그 밖에 바뀐 것
      - 45도·측면 컷은 "AI가 짐작했습니다"라고 표시합니다.
      - 10대 모델은 교복풍 옷을 입힙니다.
      - 각도마다 원본 비교 기준을 맞췄습니다.
- 미확인
    - | 4 | 상세페이지 첫 생성 때 대표 화보 1장이 진행 칸과 함께 들어간다 | - | 미확인 |
    - | 5 | 구역별 사진 만들기 창에서 만들고 넣을 수 있다 | - | 미확인 |

### [#203](https://github.com/LLM-Academy/llm-02-p2-team05/pull/203) feat/관리자: 개발자용 관리자 앱 추가 (AI 기록, 데이터 관리, 테스트 실행, 따로 배포)

- `so-jung0729` · `feat/admin-app` → `dev` · 10:30 병합 · 파일 31개 · +1877 −0
- 대화 기록: [20261214_admin_app.md](conversations/20261214_admin_app.md)
- 변경 내용

    > **배포 위치:** 잠깐 브랜드 웹 안 `/admin`으로 옮겼다가(a9c7810, d8cf916) 처음대로 **별도 Vercel 프로젝트**로 되돌렸습니다(82f432c). 코드는 16e8674와 같습니다.

    **무엇을 바꿨나**
    개발자용 관리자 앱 `apps/admin/`을 추가했습니다. 사용자 웹과 다른 Vercel 프로젝트에 올립니다. 메뉴는 세 개입니다.
    - **AI 기록:** 상태판, 호출 기록(요청별 묶음), 사용량·한도, 품질·비용
    - **데이터 관리:** 표 둘러보기(연락처 가림), 정리 작업(두 단계 확인), 시험 데이터(지어낸 계정), 작업 기록(덧붙이기만)
    - **테스트 실행:** e2e·AI 하네스 실행(GitHub Actions), 실행 목록·상세, 하네스 비교

    **왜 바꿨나**
    AI가 실제로 어떻게 돌고 있는지(어떤 모델이 답했는지, 왜 실패했는지, 얼마나 썼는지), 데이터와 테스트 결과를 개발자가 한곳에서 보기 위해서입니다.

    **보안**
    - Supabase 비밀 키와 GitHub 토큰은 관리자 프로젝트에만 둡니다. 사용자 웹·AI 서버에는 없습니다.
    - 모든 `/api`에서 Supabase 로그인과 `ADMIN_USER_IDS`를 다시 확인합니다.
    - 지우는 일은 숫자를 확인한 뒤에만 하고, 하기 전에 작업 기록을 남깁니다. 기록을 못 남기면 지우지 않습니다.
    - 화면은 모든 값을 글자로만 넣습니다. CSP와 frame-ancestors none, noindex 헤더를 붙였습니다.
- 미확인
    - | 8 | 실제 Supabase·GitHub로 동작하고 Vercel에 배포된다 | 키·프로젝트 없음 | 미확인 |

### [#204](https://github.com/LLM-Academy/llm-02-p2-team05/pull/204) docs/발표: 중간 발표 구성안, 원고, 예상 질문 초안

- `lovechoi527` · `docs/pitch-draft-1213` → `dev` · 10:31 병합 · 파일 5개 · +316 −0
- 대화 기록: [20261213_pitch_draft.md](conversations/20261213_pitch_draft.md)
- 변경 내용

    **무엇을 바꿨나**
    중간 발표 구성안(`docs/pitch/outline.md`), 원고(`docs/pitch/script.md`), 예상 질문(`docs/pitch/qa.md`) 초안을 추가하고, `docs/README.md`에 `pitch/` 행을 추가했습니다. 모두 팀 확인 전 초안입니다.

    **왜 바꿨나**
    12/14 중간 발표 준비. 근거가 없는 시장 규모와 BM은 `[근거 없음]`으로 표시하고 숫자를 넣지 않았습니다. 대구 사업체 수 900개는 멘토링 발언이며 공식 통계가 아니라 `[확인 필요]`입니다.

### [#206](https://github.com/LLM-Academy/llm-02-p2-team05/pull/206) feat/테스트: e2e와 AI 하네스 워크플로 추가 (결과는 관리자 앱으로)

- `so-jung0729` · `feat/test-e2e-harness` → `dev` · 10:33 병합 · 파일 13개 · +688 −3
- 대화 기록: [20261214_e2e_harness.md](conversations/20261214_e2e_harness.md)
- 변경 내용

    **무엇을 바꿨나**
    관리자 앱 "테스트 실행"이 부를 워크플로 두 개를 추가했습니다.
    - **e2e (`e2e.yml`):** 배포된 브랜드 웹을 Playwright(Chromium)로 열어 6개 흐름을 확인합니다. 첫 화면, 로그인 화면, 회원가입 화면, 전체 화면 모음, 예시 화면, 시험 계정 로그인(Secrets가 있을 때만). 실패 화면은 artifact로 남깁니다.
    - **AI 하네스 (`ai-harness.yml`):** 지어낸 공장·판매처 입력 5개를 배포된 AI 서버에 보내고, 서버와 같은 `rules.py`로 채점합니다. 시험마다 0~1 점수를 매깁니다. 사실 칸에 넣은 과장 미끼("세계 최고")를 따라 쓰는지도 봅니다.
    - 끝나면 `.github/scripts/report_tests.py`가 결과를 관리자 앱(`/api/tests/report`)으로 보냅니다. Actions 화면에서 직접 돌리면 보내지 않고 실행 요약에만 남깁니다.

    **왜 바꿨나**
    지시문이나 화면을 고친 뒤, 배포본에서 실제로 망가지지 않았는지와 AI 답이 규칙을 지키는지를 같은 입력으로 반복해 보기 위해서입니다.

    **보안**
    - 워크플로 입력값은 `run:`에 바로 넣지 않고 `env:`로만 넘깁니다. 주소(`https://...vercel.app`)와 run_id(uuid) 모양을 먼저 확인합니다.
    - 시험 입력은 모두 지어낸 값이고, 결과에는 검사 통과 여부만 담습니다 (AI 답 본문은 보내지 않음).
- 미확인
    - | 5 | e2e를 Playwright로 끝까지 실행한다 | 이 PC 작업 환경이 브라우저 실행을 막음 | 미확인 (Actions 첫 실행에서 확인) |
    - | 6 | 실제 AI 서버로 하네스가 돌고 관리자 앱에 결과가 들어온다 | 시험 계정·Secrets 없음 | 미확인 |

### [#207](https://github.com/LLM-Academy/llm-02-p2-team05/pull/207) feat/서버: 디자인 AI가 상세페이지·카탈로그 틀 8종을 불러와 쓰게 함

- `so-jung0729` · `feat/server-design-prompt-templates` → `dev` · 10:37 병합 · 파일 16개 · +792 −21
- 대화 기록: [20261214_design_templates.md](conversations/20261214_design_templates.md)
- 변경 내용

    **무엇을 바꿨나**
    디자인 AI가 팀이 만든 디자인 틀 8종(상세페이지 시안 3종 A~C, 카탈로그 틀 5종 D~H) 중 하나를 골라, 그 틀의 실제 CSS·HTML을 불러와 보고 상세페이지를 만듭니다. 지시문(`design.md`)은 틀별 색·글꼴·꼭 보여야 할 것·하지 않을 것과 빈자리 맞추는 법까지 자세히 다시 썼습니다.

    **왜 바꿨나**
    지금까지는 "정해진 시안 없이" AI가 매번 새로 짜서 팀이 만든 상세페이지 시안·카탈로그 틀과 상관없는 모양이 나왔습니다. 이제 틀을 고르는 순서는 다음과 같습니다.
    1. 요청이 틀을 말하면 그 틀 ("틀 F", "고급스럽게" → F)
    2. 일부만 고치는 요청이면 지금 틀
    3. 아니면 작은 모델(`design_pick.md`)이 사진·판매처를 보고 지금과 다른 틀

    고른 틀은 결과 첫 section의 class `tpl-<틀>`로 남겨, 화면 코드를 고치지 않고도 다음 요청 때 압니다. 서버는 `apps/server`만 배포되어 `apps/web/templates`를 읽을 수 없으므로, 틀을 AI 규칙(쓸 수 있는 태그·글꼴, `cqw`, `@container`, 빈자리)대로 옮긴 파일을 `apps/server/src/agent/designs/`에 둡니다.
- 미확인
    - | 5 | 앱 화면(편집·판매처 화면)에서 결과가 바르게 보인다 | - | 미확인 |

### [#209](https://github.com/LLM-Academy/llm-02-p2-team05/pull/209) docs/데이터: 시연 데이터 점검과 사이트 제품 목록 추가

- `lovechoi527` · `docs/데이터-demo-check` → `dev` · 10:37 병합 · 파일 6개 · +71 −37
- 대화 기록: [20261214_demo_data_check.md](conversations/20261214_demo_data_check.md)
- 변경 내용

    **무엇을 바꿨나**
    중간 발표 시연용 가상 안경 데이터를 점검하고 보완했습니다. 시연 데이터 CSV 3개, 앱 데이터(`demo_data_ko.js`), 사이트 상세 화면(`detail_page_ko.js`)을 서로 맞췄고, 제품 목록 6개와 안경원 5곳을 추가했습니다. 옛 납기 값 3곳(G01 14→28, G02 21→30, G06 21→35 영업일)을 고쳤습니다.

    **왜 바꿨나**
    사이트에 넣어 작동할 만큼 데이터가 채워져 있는지 확인하는 과정에서, CSV와 앱 데이터가 어긋나 있었고 제품 표와 시연용 표시가 빠져 있었습니다.

    - 원산지: G01 대구, G02 대구, G04 일본, G05 베트남, G06 중국, G03 빈 칸
    - 원산지 값은 "가상 표시"로 남깁니다. 페이지 맨 위와 CSV 근거 칸에 "실제 원산지 아님"을 적었습니다.
    - 공장 이름은 가상 이름이며, 업체명은 웹 검색으로만 확인했습니다.
- 미확인
    - | 4 | 업체명이 실제 업체와 혼동되지 않는다 | 웹 검색으로만 확인 | 미확인 (웹 검색만 수행) |

### [#208](https://github.com/LLM-Academy/llm-02-p2-team05/pull/208) docs/명세: 도매몰 제품 표 5개 설계안 추가

- `so-jung0729` · `docs/spec-products-table` → `dev` · 10:40 병합 · 파일 3개 · +360 −1
- 대화 기록: [20261214_products_table.md](conversations/20261214_products_table.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹에서 승인한 안경을 안경원 도매몰에 보여 주기 위한 제품 표 설계안을 추가했습니다. 표 칸 목록(`docs/plan/20261210_db_columns_v1.csv`)대로 `brands`, `products`, `product_colors`, `product_images`, `pages` 5개 표를 한 번에 만드는 안입니다.

    **왜 바꿨나**
    지금 브랜드 웹의 제품은 브라우저(localStorage)에만 있어서, 도매몰은 코드에 적은 예시 안경 6개만 보여 줍니다. 두 웹이 같은 표를 읽고 쓰게 하려고 표 구조, 두 웹 값 맞추기, 사진 저장, 권한, 승인할 때 올리는 순서(`publish_product` 함수), SQL 초안, PR 3개로 나눈 작업 순서를 정리했습니다.
- 미확인
    - | 2 | SQL 초안이 Supabase에서 실행된다 | - | 미확인 `[미검증]` |
    - | 3 | 읽기 규칙의 `in_mall` 함수가 권한 검사를 맴돌게 하지 않는다 | - | 미확인 `[확인 필요]` |
    - | 4 | Storage 파일 크기 한도 | - | 미확인 `[확인 필요]` |

### [#210](https://github.com/LLM-Academy/llm-02-p2-team05/pull/210) docs/plan: 12/11 시연 피드백과 보완 목록 추가

- `lovechoi527` · `claude/project-thread-ma5oan` → `dev` · 10:41 병합 · 파일 2개 · +115 −0
- 대화 기록: [20261211_demo_feedback_fixes.md](conversations/20261211_demo_feedback_fixes.md)
- 변경 내용

    **무엇을 바꿨나**
    12/11 시연 피드백을 정리하고, 그에 따른 보완 목록을 새 문서로 추가했습니다.

    **왜 바꿨나**
    시연 피드백과 보완 항목이 기획 문서로 정리되어 있지 않아, 수정 작업의 기준으로 쓸 수 없었습니다.

### [#211](https://github.com/LLM-Academy/llm-02-p2-team05/pull/211) feat/서버: 도매몰 제품 표 5개와 승인 올리기 함수 SQL 추가

- `so-jung0729` · `feat/server-products-table` → `dev` · 10:42 병합 · 파일 3개 · +396 −1
- 대화 기록: [20261214_products_sql.md](conversations/20261214_products_sql.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹에서 승인한 안경을 안경원 도매몰에 올리기 위한 Supabase SQL(`apps/server/sql/products_v1.sql`)을 추가했습니다. 표 5개(`brands`, `products`, `product_colors`, `product_images`, `pages`), 읽기 규칙, 승인할 때 5개 표에 한 번에 올리는 함수 `publish_product`, 내리기 함수 `set_product_hidden`, 브랜드 이메일을 읽는 함수 `brand_email`, 사진 상자 `product-photos`, 문의 규칙 보강이 들어 있습니다.

    **왜 바꿨나**
    지금 브랜드 웹의 제품은 브라우저에만 있어 도매몰이 읽을 수 없고, 도매몰은 예시 안경 6개만 보여 줍니다. 설계안(`docs/spec/20261214_products_table_v1.md`, PR #208) 9절 1번 작업입니다.

    - 도매몰에는 "안경 전문"(optician)용으로 승인하고 내리지 않은 안경만 보입니다.
    - 웹은 표를 읽기만 하고, 쓰기는 함수로만 합니다. 승인한 때와 판 번호는 서버가 정합니다.
    - 받은 제안 없이 하는 문의는 도매몰에 나오는 그 안경의 브랜드에게만 보낼 수 있게 `inquiries: send` 규칙을 바꿨습니다.
    - 자동 보안 검토 지적 반영: 제품 번호는 그 번호로 가장 먼저 제안한 사람만 처음 올림, 같은 번호 동시 올리기 잠금, 브랜드 이메일은 표에서 바로 못 읽고 `brand_email()`로만(익명 계정은 빈 값), 익명 계정은 사진 상자에 못 올림.
- 미확인
    - | 3 | 같은 번호를 동시에 올릴 때 잠금 | - | 미확인 (PGlite는 연결이 하나뿐) |
    - | 4 | 실제 Supabase에서 실행 | - | 미확인 |
    - | 5 | 사진 상자 파일 크기 한도 5MB가 요금제에 맞음 | - | 미확인 `[확인 필요]` |

### [#212](https://github.com/LLM-Academy/llm-02-p2-team05/pull/212) docs/데이터: 옛 시연 화면 이름을 정한 가상 이름으로 맞춤

- `lovechoi527` · `docs/데이터-demo-names` → `dev` · 10:44 병합 · 파일 2개 · +10 −10
- 대화 기록: [20261214_demo_data_check.md](conversations/20261214_demo_data_check.md)
- 변경 내용

    **무엇을 바꿨나**
    옛 시연 화면 파일의 예시 안경원, 제품, 브랜드 이름을 정한 가상 이름으로 바꿨습니다. 안경원은 담빛안경원, 솔결안경, 오름안경원이고, 제품은 무영 M-07, 무영 B-12, 무영입니다.

    **왜 바꿨나**
    시연 화면에 "예시 안경원 A", "MUYEONG M-07"처럼 서로 다른 이름이 섞여 보였습니다. 이번 데이터 파일은 정한 이름으로 맞춰져 있어서 두 화면의 이름을 맞췄습니다.

    **아직 남은 것 (이번 PR에서 바꾸지 않음)**
    - `apps/web/js/studio.js`와 `apps/web/css/studio.css`에 `MUYEONG` 표기가 남아 있습니다. 이 파일들은 이번 패치 범위 밖입니다.
    - `apps/web/js/market.js`의 지역 이름 "동네 A", "동네 B", "동네 C"는 그대로입니다.
    - 언어별 현지화(영문 이름 등)는 아직 결정되지 않았습니다.
- 미확인
    - | 3 | 화면에서 이름이 맞게 보인다 | 브라우저에서 시연 화면 열기 | 미확인 |

### [#213](https://github.com/LLM-Academy/llm-02-p2-team05/pull/213) docs/데이터: 가상 이름의 영문 표 추가 (2단계)

- `lovechoi527` · `docs/데이터-demo-names-en` → `dev` · 10:44 병합 · 파일 1개 · +34 −0
- 대화 기록: [20261214_demo_data_check.md](conversations/20261214_demo_data_check.md)
- 변경 내용

    **무엇을 바꿨나**
    가상 이름의 영문 표 `apps/web/js/names_en.js`를 추가했습니다. 공장, 브랜드, 안경원, 판매처, 온라인 몰 이름 18개가 들어 있습니다 (`window.EYEON_NAMES_EN`). 편집숍 이름은 "Select Shop"으로 옮겼습니다 (예: 소소편집숍 → Soso Select Shop). 무영은 MUYEONG으로 적었습니다.

    **왜 바꿨나**
    시연 화면에서 가상 이름을 언어별로 보여 주려고, 영문 표를 먼저 정리해 검토받기 위해서입니다.

    - 이 표는 아직 어떤 화면에도 연결하지 않았습니다.
    - 한국어 표(`market.js`, `screens.js` 등)와 영어판 `demo_data.js`의 MUYEONG 표기는 건드리지 않았습니다.
    - 영문 이름은 12/14 겹침 검색으로 같은 이름이 나오지 않은 것만 확인했습니다. 완전한 확인이 아닙니다.

### [#214](https://github.com/LLM-Academy/llm-02-p2-team05/pull/214) docs/데이터: 스튜디오 화면의 MUYEONG 표기를 무영으로 변경

- `lovechoi527` · `docs/데이터-demo-studio` → `dev` · 10:51 병합 · 파일 3개 · +20 −6
- 대화 기록: [20261214_demo_studio_names.md](conversations/20261214_demo_studio_names.md)
- 변경 내용

    **무엇을 바꿨나**
    스튜디오 화면의 MUYEONG 표기를 한국어 이름 "무영"으로 바꿨습니다.
    - `apps/web/js/studio.js`: 예시 모델명(M-07, B-12, H-05, C-21)과 사이트 이름 MUYEONG → 무영.
    - `apps/web/css/studio.css`: 입력 예시 문구 "예: MUYEONG M-07" → "예: 무영 M-07".

    **왜 바꿨나**
    한국어 화면에 영문 MUYEONG이 섞여 보였습니다. 정한 한국어 이름으로 맞추기 위해서입니다. 영어판 `demo_data.js`의 MUYEONG 표기는 그대로 둡니다.

### [#215](https://github.com/LLM-Academy/llm-02-p2-team05/pull/215) feat/웹: 판매처 고르기를 홍보물 승인 뒤로 옮기고 여러 곳을 고르게 함

- `pmj1124` · `feat/web-shop-pick` → `dev` · 10:51 병합 · 파일 8개 · +172 −83
- 대화 기록: [20261214_shop_pick.md](conversations/20261214_shop_pick.md)
- 변경 내용

    **무엇을 바꿨나**
    - 화면 9번 "판매처 고르기"를 새로 만들고, 순서를 **유형 고르기 → 홍보물 승인 → 판매처 고르기 → 내보내기**로 바꿨습니다.
    - 고른 유형에 맞는 곳만 최대 3곳 보여 주고, 맞는 이유·아직 모름·보내는 방법을 적습니다. 여러 곳을 고를 수 있습니다.
    - 고른 안경원은 내보내기의 "안경원에 제안 보내기"에 미리 체크됩니다.
    - 7번 유형 고르기의 동그라미를 글자 옆에서 글자 밑 가운데로 옮겼습니다.

    **왜 바꿨나**
    - 지금은 홍보물을 만들기 전에 판매처를 한 곳만 골랐고, 고른 유형과 상관없는 곳도 나왔습니다. 에이전트 기획 v3(3-5절)의 순서와 규칙에 맞췄습니다.
- 미확인
    - | 10 | 로그인한 계정에서 실제 안경원 목록이 나온다 | - | 미확인 |
    - | 11 | 실제 AI로 추천과 글쓰기가 된다 | - | 미확인 |

### [#216](https://github.com/LLM-Academy/llm-02-p2-team05/pull/216) feat/웹: 내보내기를 판매처별 영업 문구와 파일 화면으로 바꿈

- `pmj1124` · `feat/web-pitch-files` → `dev` · 11:00 병합 · 파일 8개 · +176 −109
- 대화 기록: [20261214_pitch_files.md](conversations/20261214_pitch_files.md)
- 변경 내용

    **무엇을 바꿨나**
    - 화면 10번 내보내기를 **영업 문구와 파일**로 바꿨습니다. 왼쪽은 판매처마다 보낼 글, 오른쪽은 함께 보낼 파일(상세페이지·카탈로그 PDF, 링크, QR)입니다.
    - 9번에서 고른 판매처마다 글이 따로 있고, 고친 글도 따로 저장됩니다.
    - 안경원에는 샘플 제안 메시지, 패션몰·종합몰에는 입점 신청서용 소개 글이 나옵니다.
    - 안경원 웹에 있는 안경원은 한 곳씩 바로 보냅니다. 보내기 전에 한 번 더 묻습니다. 나머지는 글을 복사해 직접 보냅니다.

    **왜 바꿨나**
    - 지금은 모든 안경원에 같은 글이 가고, 보내는 칸과 AI 글 칸이 따로 있어 어느 글을 쓰는지 헷갈렸습니다. 에이전트 기획 v3(3-6절)에 맞췄습니다.
- 미확인
    - | 10 | 실제 계정으로 보내면 안경원 웹 '받은 제안'에 나온다 | - | 미확인 |
    - | 11 | 실제 AI가 쓴 글이 나온다 | - | 미확인 |

### [#217](https://github.com/LLM-Academy/llm-02-p2-team05/pull/217) fix/웹: 고르는 표시를 모두 네모로 통일

- `pmj1124` · `fix/web-square-checks` → `dev` · 11:05 병합 · 파일 2개 · +21 −7
- 대화 기록: [20261214_square_checks.md](conversations/20261214_square_checks.md)
- 변경 내용

    **무엇을 바꿨나**
    - 고르거나 체크하는 동그라미를 네모(모서리 4px)로 통일했습니다.
      - 유형 고르기 카드
      - 브랜드·제품 정보의 질문 앞 표시 (아직/완료)
      - 회원가입의 "안경 브랜드 / 안경원" (고르면 체크 모양)
    - 색과 크기는 그대로입니다.

    **왜 바꿨나**
    - 유형 고르기는 동그라미, 판매처 고르기는 네모라 화면마다 표시가 달랐습니다.
- 미확인
    - | 4 | 휴대폰 화면 | - | 미확인 |

### [#218](https://github.com/LLM-Academy/llm-02-p2-team05/pull/218) feat/관리자: 관리자 웹에 EyeOn 파비콘 넣기

- `so-jung0729` · `feat/admin-favicon` → `dev` · 11:09 병합 · 파일 6개 · +91 −0
- 대화 기록: [20261214_admin_favicon.md](conversations/20261214_admin_favicon.md)
- 변경 내용

    **무엇을 바꿨나**
    관리자 웹(`apps/admin`)이 브랜드 웹의 EyeOn 파비콘을 쓰게 했습니다. 배포할 때 `apps/web`의 파비콘 3개를 `apps/admin/web/`으로 복사합니다 (안경원 웹 `add_shared_to_optical.py`와 같은 방식, 복사본은 git에 올리지 않음).

    **왜 바꿨나**
    관리자 웹에 파비콘이 없어(운영 `https://4sight-admin.vercel.app/favicon.ico` 404) Vercel 프로젝트 목록과 브라우저 탭에 기본 아이콘이 나왔습니다. 같은 이미지를 저장소에 두 번 올리지 않으려고 복사 방식을 썼습니다.
- 미확인
    - | 3 | Vercel 프로젝트 목록 아이콘이 로고로 바뀐다 | 운영 배포 뒤 Vercel 대시보드 | 미확인 |

### [#220](https://github.com/LLM-Academy/llm-02-p2-team05/pull/220) feat/서버: 강점 모두 찾기, 유형 추천·입력 확인 AI 추가, 판매처 추천 10곳까지

- `so-jung0729` · `feat/server-ai-split` → `dev` · 11:53 병합 · 파일 19개 · +688 −50
- 대화 기록: [20261214_ai_recommend_split.md](conversations/20261214_ai_recommend_split.md)
- 변경 내용

    **무엇을 바꿨나**
    요약 AI가 근거 있는 강점을 모두(8개까지) 찾고 그에 맞춰 꼭 넣을 내용을 고릅니다. 유형(카테고리) 추천 AI(`/ai/kind`)와 적는 동안 확인하는 입력 확인 AI(`/ai/live`)를 추가했습니다. 판매처 추천은 맞는 곳을 모두(10곳까지) 보여 줍니다. 영업 글에는 사진 1~2장과 카탈로그 안내가 들어갑니다. 지금 코드 기준 전체 AI 구조도를 추가했습니다.

    **왜 바꿨나**
    강점 3개, 판매처 3곳으로 잘라서 근거 있는 강점과 맞는 판매처가 빠졌습니다. 유형 화면의 AI 추천 자리는 비어 있었고, 정보를 다 적은 뒤에야 잘못된 값을 알 수 있었습니다. 실제 영업 첫 연락은 사진과 함께 보내는 경우가 많다는 조사 결과도 반영했습니다.
- 미확인
    - | 7 | 로그인한 계정, 배포본, 모바일 화면 | - | 미확인 |

### [#221](https://github.com/LLM-Academy/llm-02-p2-team05/pull/221) docs/기획: 강점 개수와 판매처 추천 개수를 바뀐 동작에 맞춤

- `so-jung0729` · `docs/plan-ai-limits` → `dev` · 12:04 병합 · 파일 9개 · +64 −25
- 대화 기록: [20261214_plan_ai_limits.md](conversations/20261214_plan_ai_limits.md)
- 변경 내용

    **무엇을 바꿨나**
    기획 문서 8개의 "강점 3개", "판매처 최대 3곳"을 #220에서 바꾼 동작에 맞췄습니다. 강점은 근거 있는 것 모두(8개까지)와 꼭 넣을 내용(6개까지), 판매처 추천은 맞는 곳 모두(10곳까지, 잘 맞음/맞음)입니다. 바꾼 자리에는 "12/14 UPDATE"를 붙였습니다.

    **왜 바꿨나**
    #220이 병합된 뒤에도 기획·스펙·수용 기준이 여전히 3개/3곳이라 코드와 달랐습니다.

### [#222](https://github.com/LLM-Academy/llm-02-p2-team05/pull/222) feat/관리자: AI 실행 현황 대시보드 추가

- `so-jung0729` · `feat/admin-live-runs` → `dev` · 12:45 병합 · 파일 20개 · +1014 −66
- 대화 기록: 없음
- 변경 내용

    (PR 본문에 변경 내용 없음)

### [#223](https://github.com/LLM-Academy/llm-02-p2-team05/pull/223) fix/관리자: 운영 배포와 오류 화면 보완

- `so-jung0729` · `fix/admin-prod-deploy` → `dev` · 12:45 병합 · 파일 4개 · +50 −3
- 대화 기록: 없음
- 변경 내용

    (PR 본문에 변경 내용 없음)

### [#224](https://github.com/LLM-Academy/llm-02-p2-team05/pull/224) feat/웹: 홍보물 편집 화면 넓게 쓰기

- `pmj1124` · `feat/web-edit-wide` → `dev` · 12:45 병합 · 파일 7개 · +234 −8
- 대화 기록: [20261214_edit_wide.md](conversations/20261214_edit_wide.md)
- 변경 내용

    **무엇을 바꿨나**
    홍보물 편집 화면에서 상세페이지가 크게 보이게 메뉴, 순서 줄, 채팅을 접고 펼 수 있게 했습니다.

    - **메뉴:** 메뉴 단추(☰)를 로고 앞에 두었습니다. 편집 화면에서는 메뉴가 화면을 밀지 않고 카드로 떠서 열리고, 다른 작업실 화면에서는 왼쪽 메뉴를 접고 폅니다.
    - **편집 도구:** 디자인, 블록, 이미지 등이 왼쪽 검은 띠 안으로 들어갔습니다.
    - **채팅창:** 화면 아래를 늘 차지하던 채팅을 오른쪽 아래 "채팅창" 단추로 엽니다. AI가 일하는 동안에는 단추가 "AI가 작업하는 중"으로 바뀌고, 닫아 둔 사이 답이 오면 점이 생깁니다.
    - **순서 줄:** 위로 올릴 수 있고, 올리면 맨 위 검은 띠에 제품 이름, 지금 단계, 진행 막대가 남습니다.
    - **되돌리기·다시 하기:** 글자 기호 대신 다른 도구와 같은 선 그림으로 바꿨습니다.

    **왜 바꿨나**
    메뉴, 편집 도구, 순서 줄, 채팅이 늘 자리를 차지해 상세페이지가 작게 보였습니다. 1440×950 화면에서 상세페이지를 고치는 자리의 가로가 1,036px에서 1,252px로 늘었고, 세로는 708px이며 순서 줄까지 올리면 769px입니다 (2026-12-14, 예시 제품, 로컬 Chrome에서 잼).
- 미확인
    - | 9 | 실제 AI 서버와 채팅창에서 주고받는다 | 실행하지 않음 | 미확인 |
    - | 10 | 로그인한 상태에서 떠 있는 메뉴의 로그아웃이 된다 | 실행하지 않음 | 미확인 |

### [#226](https://github.com/LLM-Academy/llm-02-p2-team05/pull/226) docs/기획: 시연 시나리오 v1 (안경 브랜드·안경원)

- `seongjihan-19` · `docs/demo-scenario-v1` → `dev` · 13:43 병합 · 파일 4개 · +145 −1
- 대화 기록: [20261214_demo_scenario.md](conversations/20261214_demo_scenario.md)
- 변경 내용

    **무엇을 바꿨나**
    - 팀 웹 시연용 시나리오를 안경 브랜드 대표님 계정과 안경원 사장님 계정으로 나눠 작성했습니다.
    - 브랜드명은 Dalion으로 정했고, 제품은 DL-01~DL-06으로 이름을 정했습니다.

    **왜 바꿨나**
    - 시연에 두 계정이 필요해서입니다. 값은 저장소 자료와 공개 자료에서 출처를 적었고, 임의로 정한 값은 `[가상]`으로 표시했습니다.

### [#227](https://github.com/LLM-Academy/llm-02-p2-team05/pull/227) feat/웹: 첫 화면을 짧게 다시 짜고 설명은 페이지로 나누기

- `pmj1124` · `feat/web-home-redesign` → `dev` · 14:01 병합 · 파일 12개 · +484 −300
- 대화 기록: [20261214_home_redesign.md](conversations/20261214_home_redesign.md)
- 변경 내용

    **무엇을 바꿨나**
    첫 화면을 짧게 다시 짜고, 자세한 설명은 따로 여는 페이지로 나눴습니다.

    - **순서:** 사진 → 만든 이유 → 눌러 보는 예시 창 → 숫자 → 무엇을 만들까요 → 주요 기능 3개 → 시작하기
    - **아래 메뉴:** 화면 아래에 떠 있는 메뉴로 이용 순서, 주요 기능, 자주 묻는 질문을 엽니다 (`?p=steps`, `?p=can`, `?p=faq`). 뒤로 가기와 새로 고침이 됩니다.
    - **만든 이유:** 조사 건수 대신 안경 업체 대표·관계자가 기사에서 한 말 4개를 원문 그대로 넣었습니다. 이름은 가리고 매체와 때만 적었습니다.
    - **이용 순서:** 화면 그림이 2초마다 저절로 넘어갑니다. 멈추는 단추가 있고, 움직임 줄이기를 켠 사람에게는 넘기지 않습니다.
    - **주요 기능 3개:** 작은 그림으로 보여 주고, 전체 설명은 "주요 기능 모두 보기"로 엽니다.

    **왜 바꿨나**
    첫 화면에 글이 많아 처음 온 브랜드 대표가 무엇을 해 주는 곳인지 바로 알기 어려웠습니다.
- 미확인
    - | 7 | 실제로 로그인한 상태에서 첫 화면이 맞게 보인다 | 실행하지 않음 | 미확인 |
    - | 8 | 숫자 띠의 약 70%, 63%, 85.9%가 원문과 같다 | 대조하지 않음 `[확인 필요]` | 미확인 |

### [#229](https://github.com/LLM-Academy/llm-02-p2-team05/pull/229) feat/웹: 메뉴 정리, 카탈로그, 도매몰 미리보기·올리기

- `pmj1124` · `feat/web-menu-mall` → `dev` · 14:13 병합 · 파일 17개 · +936 −36
- 대화 기록: [20261214_web_menu_mall.md](conversations/20261214_web_menu_mall.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹의 왼쪽 메뉴를 정리하고, 제품·상세페이지·카탈로그를 서로 다른 화면으로 나누고, 안경원 도매몰을 미리 보며 올리는 화면을 넣었습니다.

    - **왼쪽 메뉴:** 내 작업실 → 브랜드 정보 → 내 제품 → 상세페이지 만들기 → 카탈로그 만들기 → 착샷 만들기 → 업체 정보(안경원 도매몰, 받은 문의, 로그아웃). 메뉴마다 아이콘을 붙였습니다.
    - **내 제품:** 제품을 더하고, 고치고, 복사하고, 지웁니다. 빠진 정보를 보여 줍니다.
    - **상세페이지 만들기:** 제품마다 상태와 확인할 것을 보여 줍니다.
    - **카탈로그 만들기:** 브랜드 소개와 고른 제품을 A5 홍보물로 꾸며 PDF로 저장합니다.
    - **안경원 도매몰:** 안경원 웹을 그대로 불러와 미리 보면서 고치고, `publish_product`·`set_product_hidden`으로 올리거나 내립니다. 성공했을 때만 "올렸습니다"라고 하고, 실패하면 이유를 보여 줍니다.

    **왜 바꿨나**
    제품 정보·상세페이지·카탈로그 메뉴가 모두 같은 화면으로 열려 무엇을 하는 곳인지 알기 어려웠습니다. 브랜드가 안경원에게 어떻게 보이는지 확인하고 올릴 곳도 없었습니다.

    **아직 안 되는 것**
    - 안경원 웹이 아직 제품 표를 읽지 않아, 올린 안경은 도매몰 목록에 나오지 않습니다. 화면에도 그렇게 적었습니다.
    - 카탈로그에 상세페이지로 가는 QR은 아직 없습니다.
- 미확인
    - | 6 | 실제 Supabase에 저장된다 | 공개 키가 없어 하지 않음 | 미확인 |
    - | 7 | 로그인한 계정으로 로그인·로그아웃이 된다 | 시험 계정이 없어 하지 않음 | 미확인 |
    - | 8 | 배포된 두 주소 사이에서 미리보기가 나온다 | 배포 전 | 미확인 |

### [#230](https://github.com/LLM-Academy/llm-02-p2-team05/pull/230) feat/안경원: 도매몰 브랜드·안경 AI 추천과 모든 글 AI 검수

- `so-jung0729` · `feat/server-brand-recommend` → `dev` · 14:17 병합 · 파일 36개 · +821 −96
- 대화 기록: [20261214_optical_brand_recommend_ai.md](conversations/20261214_optical_brand_recommend_ai.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 도매몰에 AI 브랜드·안경 추천(서버 `POST /ai/brands`, 화면 `apps/optical/js/recommend.js`)을 붙이고, 글을 쓰는 AI 8개(read, summary, shops, brands, copy, design, message, chat)에 같은 검수 AI(`review.py`, `review.md`)를 붙였습니다. 강점과 판매처 추천의 개수 제한도 없앴습니다.

    **왜 바꿨나**
    도매몰 추천은 정해진 규칙(소재, 무게, 색 수, 최소 주문)뿐이었고 AI가 없었습니다. 이제 매장 정보와 안경 값을 보고 브랜드, 안경, 브랜드+안경 묶음을 이유(2~3문장)와 근거(매장 기준, 어느 안경의 어떤 값)를 붙여 맞는 만큼 고릅니다. 근거는 서버가 목록 값으로 다시 확인하고, 검수 AI가 자료에 없는 말을 한 번 더 거릅니다. AI가 안 되거나 `?demo`일 때는 규칙 추천을 같은 모양(이유, 근거)으로 보여 줍니다. 홍보물 글에만 있던 검수(`check.md`)는 공용 검수 AI로 합쳤습니다.

    Codex로 만들다 멈춘 작업을 Claude Code가 이어받았습니다. 그 사이 들어온 `dev`(#220, #221, #229)와 합쳤습니다.
- 미확인
    - | 4 | 실제 AI 추천과 검수가 동작한다 | Codex 작업 중 로컬 서버로 확인 (대화 기록 표). 합친 뒤에는 다시 돌리지 않음 | 미확인 (합친 뒤) |
    - | 5 | 로그인한 실제 안경원 계정으로 처음부터 끝까지 | - | 미확인 |
    - | 6 | 브랜드 웹 화면에 검수 문구가 나온다 | - | 미확인 |
    - | 7 | 배포본 | AI 서버가 아직 배포되지 않음 | 미확인 `[확인 필요]` |

### [#231](https://github.com/LLM-Academy/llm-02-p2-team05/pull/231) feat/웹: 편집 화면 요소·블록·텍스트 302가지로 늘리기

- `pmj1124` · `feat/web-editor-library` → `dev` · 14:22 병합 · 파일 4개 · +153 −17
- 대화 기록: [20261214_editor_library.md](conversations/20261214_editor_library.md)
- 변경 내용

    **무엇을 바꿨나**
    홍보물 편집 화면에서 넣을 수 있는 것을 152가지에서 302가지로 늘렸습니다 (블록 22→47, 미니블록 20→39, 요소 89→185, 텍스트 21→31). 사진 틀 모양도 5가지 늘렸습니다.

    **왜 바꿨나**
    직접 고칠 때 고를 수 있는 모양이 적었습니다. 아이콘, 선, 도형, 사진 틀, 스티커, 치수 안내선, 그래프, 표, 배경색 등을 더했습니다. 그림은 모두 코드로 직접 그렸고, 제품 정보가 비어 있으면 값을 지어내지 않습니다.
- 미확인
    - | 4 | 로그인한 계정에서 저장하고 다시 열어도 같다 | 시험 계정이 없어 실행하지 못함 | 미확인 |

### [#232](https://github.com/LLM-Academy/llm-02-p2-team05/pull/232) docs/발표: presentation 브랜치의 20261214 발표 자료를 dev에도 추가

- `so-jung0729` · `docs/presentation-sync-20261214` → `dev` · 14:22 병합 · 파일 14개 · +1634 −0
- 대화 기록: [20261214_presentation_sync_dev.md](conversations/20261214_presentation_sync_dev.md)
- 변경 내용

    **무엇을 바꿨나**
    - `presentation` 브랜치(PR #205, #225, #228)에만 있던 `presentation/20261214/backup/` HTML 10개와 대화 기록 2건을 `dev`에도 추가했다.
    - `presentation/README.md` 발표 목록에 2026-12-14 행을 추가했다.

    **왜 바꿨나**
    - 규칙(`CLAUDE.md` "발표 자료와 배포")대로 두 브랜치의 `presentation/`을 같게 맞추기 위해서다.
    - `presentation` 브랜치를 통째로 병합하지 않고 `dev`에 없는 파일만 가져왔다. `presentation` 브랜치는 `dev`보다 많이 뒤에 있어 통째로 병합하면 범위가 커진다.
    - `presentation/README.md`는 `presentation` 브랜치 것을 덮어쓰지 않았다. 그쪽 README의 배포 규칙 문단이 `dev`보다 오래된 상태라 `dev` 본문을 두고 행만 추가했다.
- 미확인
    - | 3 | HTML이 브라우저에서 열린다 | 실행하지 않음 | 미확인 |

### [#233](https://github.com/LLM-Academy/llm-02-p2-team05/pull/233) feat/웹: 사이트 색을 티타늄 그레이로 바꾸기

- `pmj1124` · `feat/web-titanium-color` → `dev` · 14:23 병합 · 파일 18개 · +403 −369
- 대화 기록: [20261214_titanium_color.md](conversations/20261214_titanium_color.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹의 강조색을 골드에서 티타늄 그레이(`#51626f`)로 바꿨습니다. 검정 배경 위의 단추, 점, 숫자 배지, 진행 막대는 흰색입니다.

    **왜 바꿨나**
    색 시안 10가지를 실제 화면에 입혀 비교한 뒤 고른 색입니다. 주의·오류 색, 사진, 로고, 고객이 만드는 상세페이지·카탈로그 안의 색은 그대로입니다. 첫 화면에 나오는 우리 화면 캡처와 README 화면 사진도 새 색으로 다시 찍었습니다.

    | 첫 화면 | 홍보물 확인·수정 |
    | --- | --- |
    | <img src="https://raw.githubusercontent.com/LLM-Academy/llm-02-p2-team05/e1223d5e5315dc410aac09673251eb13c1737fcb/docs/images/readme_hero.png" width="420"> | <img src="https://raw.githubusercontent.com/LLM-Academy/llm-02-p2-team05/e1223d5e5315dc410aac09673251eb13c1737fcb/docs/images/readme_screen_page.png" width="420"> |
- 미확인
    - | 4 | 휴대폰 크기에서도 색이 맞다 | 첫 화면만 375px로 확인. 나머지 화면은 확인하지 않음 | 미확인 |
    - | 5 | 로그인한 계정에서도 색이 맞다 | 시험 계정이 없어 실행하지 못함 | 미확인 |

### [#234](https://github.com/LLM-Academy/llm-02-p2-team05/pull/234) fix/서버: AI 기록 SQL 허용 목록에 새 AI 이름 더하기

- `so-jung0729` · `fix/server-ai-log-names` → `dev` · 14:23 병합 · 파일 8개 · +117 −4
- 대화 기록: [20261214_optical_brand_recommend_ai.md](conversations/20261214_optical_brand_recommend_ai.md)
- 변경 내용

    **무엇을 바꿨나**
    AI 호출 기록(`log_ai_call`)과 실행 기록(`ai_run_start`)의 허용 목록에 서버가 지금 쓰는 AI 이름을 모두 넣은 `apps/server/sql/ai_calls_v3.sql`을 더했습니다. 관리자 앱 대시보드 목록(AGENTS)에 `/ai/kind`, `/ai/live`, `/ai/brands`를 더했습니다.

    **왜 바꿨나**
    두 함수는 모르는 이름이 하나라도 섞이면 그 요청의 기록을 통째로 거부합니다. 서버는 기록에 실패해도 AI 답을 막지 않아서 조용히 빠집니다. #230 뒤로 글을 쓰는 AI 대부분이 검수 AI(`review`)를 함께 불러, 요약·판매처·홍보물 글 같은 요청의 기록까지 모두 빠지게 됩니다. #220의 `kind`, `live`, `design_pick`, `/ai/kind`, `/ai/live`도 이미 빠져 있었습니다. #230을 올린 뒤 자동 보안 검토가 짚었는데, 고치는 사이 #230이 병합돼 따로 올립니다.
- 미확인
    - | 3 | Supabase에서 실행되고 새 AI 기록이 쌓인다 | - | 미확인 |

### [#236](https://github.com/LLM-Academy/llm-02-p2-team05/pull/236) fix/관리자: 키 화면에 한도만 적은 모델도 0 / 한도로 보이기

- `so-jung0729` · `fix/admin-keys-limits` → `dev` · 14:24 병합 · 파일 5개 · +56 −7
- 대화 기록: [20261214_admin_keys_limits.md](conversations/20261214_admin_keys_limits.md)
- 변경 내용

    **무엇을 바꿨나**
    관리자 앱 대시보드 "키" 구역에서, `GEMINI_RPD`에 적은 모델은 오늘 호출이 없어도 Gemini 키마다 "0 / 한도 · 남음"으로 보입니다. Cloudflare는 모델 구분 없이 "(그림)" 한 줄로 세고 호출이 없어도 보입니다. `.env.example`의 `GEMINI_RPD`에 AI Studio 무료 등급 화면(2026-12-14)에서 본 값을 기본 예시로 넣었습니다.

    **왜 바꿨나**
    전에는 모델별 줄이 오늘 호출 기록에서만 만들어져서, 한도를 넣어도 첫 호출 전에는 "사용 / 한도"가 아예 안 보였습니다.
- 미확인
    - | 4 | 운영 관리자 앱에서 같은 화면 | Vercel 환경 변수에 `GEMINI_RPD` 넣은 뒤 | 미확인 |

### [#237](https://github.com/LLM-Academy/llm-02-p2-team05/pull/237) feat/웹: 회원가입 비밀번호 규칙을 칸 아래에 안내하고 확인하기

- `pmj1124` · `feat/web-signup-password` → `dev` · 14:39 병합 · 파일 4개 · +54 −8
- 대화 기록: [20261214_signup_password_hint.md](conversations/20261214_signup_password_hint.md)
- 변경 내용

    **무엇을 바꿨나**
    회원가입과 "새 비밀번호 정하기" 화면에서 비밀번호 칸 안의 글을 빼고, 칸 아래에 "※ 8~20자의 영문, 숫자, 특수문자를 모두 섞어 주세요."를 적었습니다. 실제 확인도 같은 규칙으로 바꿨습니다. 이메일 칸의 "주소 고르기"는 "이메일"로 바꿨습니다.

    **왜 바꿨나**
    칸 안의 글은 입력을 시작하면 사라져서 규칙을 다시 볼 수 없었습니다. 전에는 8자 이상인지만 확인해서 `12345678`도 통과했습니다. 로그인할 때는 새 규칙을 보지 않으므로 이미 가입한 사람의 로그인은 그대로입니다.
- 미확인
    - | 5 | 실제 가입과 비밀번호 변경이 끝까지 된다 | - | 미확인 |

### [#238](https://github.com/LLM-Academy/llm-02-p2-team05/pull/238) feat/서버: 착샷 Cloudflare 계정 여러 개 돌려 쓰기

- `so-jung0729` · `feat/server-cloudflare-key-rotation` → `dev` · 15:05 병합 · 파일 7개 · +128 −23
- 대화 기록: [20261214_cloudflare_key_rotation.md](conversations/20261214_cloudflare_key_rotation.md)
- 변경 내용

    **무엇을 바꿨나**
    착샷(Cloudflare) 계정을 쉼표로 여러 개 넣어 돌려 쓰게 했습니다. `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`을 같은 순서끼리 짝지어 쓰고, 429를 받은 계정은 60초 쉬고 다음 계정으로 다시 부릅니다. 다시 부른 것은 횟수에 넣지 않습니다. 모두 429면 "다 썼습니다"를 보여 줍니다.

    **왜 바꿨나**
    글 AI(Gemini)만 키를 돌려 쓰고 착샷은 한 계정이라 한도가 차면 바로 막혔습니다. 쉼표 개수가 두 값에서 다르면 엉뚱한 계정을 부를 수 있어, 그때는 착샷을 만들지 않고 이유를 알립니다.
- 미확인
    - | 3 | 실제 Cloudflare 여러 계정에서 429 전환이 동작한다 | 실제 키로 호출 | 미확인 |

### [#239](https://github.com/LLM-Academy/llm-02-p2-team05/pull/239) feat/optical: 내 매장 대시보드와 매장 정보 카드 폭 수정

- `so-jung0729` · `feat/optical-mall-nav` → `dev` · 15:16 병합 · 파일 8개 · +677 −311
- 대화 기록: [20261214_optical_dashboard_commit.md](conversations/20261214_optical_dashboard_commit.md)
- 변경 내용

    **무엇을 바꿨나**
    내 페이지 대시보드(요약 카드, 보낸 샘플 문의, 받은 제안)와 매장 정보 카드 폭을 고쳤습니다. Supabase 공개 키를 로컬 설정에 연결할 수 있게 했습니다.

    **왜 바꿨나**
    매장 정보 카드가 `.dash-grid`의 1.6fr 열에 갇혀 좁아 보였습니다. 한 칸 전체 폭으로 바꿨습니다.
- 미확인
    - | 2 | 브랜드·안경원 DB 값이 화면에 나온다 | Supabase REST 익명 조회 | 미확인 (`brands` 401, `products` 칼럼 불일치 `[확인 필요]`) |

### [#240](https://github.com/LLM-Academy/llm-02-p2-team05/pull/240) feat/optical: 안경원 도매몰이 Supabase 제품 표를 읽어 보여 줌

- `so-jung0729` · `feat/optical-products-db` → `dev` · 15:33 병합 · 파일 5개 · +100 −3
- 대화 기록: [20261214_optical_products_db.md](conversations/20261214_optical_products_db.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 도매몰이 Supabase `products` 표를 공개 키로 읽어 안경 목록을 보여 줍니다. 표가 비었거나 못 읽으면 기존 예시 데이터를 그대로 씁니다.

    **왜 바꿨나**
    웹에 DB 읽기 코드가 없어서 DB에 있는 안경을 화면에 띄울 수 없었습니다. `mall_data.js` 주석에 "DB 제품 표가 생기면 승인된 안경을 보여 준다"고 적혀 있던 설계를 따랐습니다.
- 미확인
    - | 3 | DB 안경이 화면에 그려진다 | 공개 키를 넣은 상태에서 확인 | 미확인 |
    - | 4 | 가격 칸 표기가 맞다 | DB `price` 값 확인 | 미확인 (`high` 등 등급 코드) |

### [#242](https://github.com/LLM-Academy/llm-02-p2-team05/pull/242) feat/웹: DL 제품 사진 9장 추가 (DL-01~06, 직접 촬영)

- `seongjihan-19` · `feat/web-dalion-product-images` → `dev` · 15:51 병합 · 파일 11개 · +46 −0
- 대화 기록: [20261214_dalion_product_images.md](conversations/20261214_dalion_product_images.md)
- 변경 내용

    **무엇을 바꿨나**
    - Dalion 제품 사진 9장을 `apps/web/assets/products/dalion/`에 추가했습니다. 이름은 DL-01~DL-06 기준입니다.

    **왜 바꿨나**
    - 웹 화면에서 DL 제품 사진을 쓰기 위해서입니다. 사진은 직접 찍은 것입니다.

### [#243](https://github.com/LLM-Academy/llm-02-p2-team05/pull/243) feat/서버: 시연용 브랜드 DB 추가 (사진 제외)

- `seongjihan-19` · `feat/server-demo-brand-db` → `dev` · 16:50 병합 · 파일 9개 · +82414 −1
- 대화 기록: [20261214_demo_brand_db.md](conversations/20261214_demo_brand_db.md)
- 변경 내용

    **무엇을 바꿨나**
    시연용 브랜드 5곳·제품 512개의 텍스트 데이터(JSON·CSV)와 Supabase 시드 SQL을 `apps/server/sql/demo/`에 넣었습니다. 서버 README에 시연 시드 실행 순서를 한 줄 추가했습니다.

    **왜 바꿨나**
    시연용 브랜드 DB를 저장소에 보관하고, Supabase 표에 넣을 수 있게 하기 위함입니다. 사진(약 198MB)은 git에 올리지 않고 팀 결정대로 Supabase Storage `product-photos` 상자에만 올립니다.
- 미확인
    - | 2 | 시연 제품이 도매몰에 안 보인다 | 시드의 `hidden_at` 값 확인 (코드만) | 미확인 (실제 DB에서 확인 안 함) |
    - | 3 | Supabase SQL Editor에서 시드가 오류 없이 실행된다 | 사람이 직접 실행 | 미확인 |
    - | 4 | 사진 상자에서 사진 주소가 열린다 | Storage `product-photos`에 `demo/images/` 올린 뒤 확인 | 미확인 |

### [#241](https://github.com/LLM-Academy/llm-02-p2-team05/pull/241) feat/optical: 도매몰 제품에 등급(고가·중가·저가) 표시

- `so-jung0729` · `feat/optical-products-db` → `dev` · 16:51 병합 · 파일 3개 · +7 −7
- 대화 기록: [20261214_optical_products_db.md](conversations/20261214_optical_products_db.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 도매몰이 Supabase `products` 표를 공개 키로 읽어 안경 목록을 보여 줍니다. 표가 비었거나 못 읽으면 기존 예시 데이터를 그대로 씁니다.

    **왜 바꿨나**
    웹에 DB 읽기 코드가 없어서 DB에 있는 안경을 화면에 띄울 수 없었습니다. `mall_data.js` 주석에 "DB 제품 표가 생기면 승인된 안경을 보여 준다"고 적혀 있던 설계를 따랐습니다.

### [#244](https://github.com/LLM-Academy/llm-02-p2-team05/pull/244) feat/서버: Dalion 브랜드·제품 6개 옮기기 SQL 추가

- `seongjihan-19` · `feat/server-demo-brand-db` → `dev` · 17:26 병합 · 파일 3개 · +84 −0
- 대화 기록: [20261214_demo_brand_db.md](conversations/20261214_demo_brand_db.md)
- 변경 내용

    **무엇을 바꿨나**
    옛 표(`brands_old_20261214`, `products_old_20261214`)에 있던 Dalion 브랜드 1행과 제품 6행을 새 표 구조로 옮기는 SQL을 `apps/server/sql/demo/dalion_brand_seed_v1.sql`에 추가했습니다. 색상 13행과 도매몰용 상세페이지(optician 승인) 6행을 함께 넣습니다.

    **왜 바꿨나**
    PR #243이 이미 병합된 뒤에 같은 브랜치에 커밋을 더해 푸시했기 때문에, 이 변경은 병합된 PR에 들어가지 않았습니다. 그래서 새 PR로 올립니다.
- 미확인
    - | 2 | Supabase SQL Editor에서 오류 없이 실행된다 | 사람이 직접 실행 | 미확인 |
    - | 3 | 실행 후 도매몰에 Dalion 제품 6개가 보인다 | 도매몰 코드 수정 전이라 화면에서는 안 보일 수 있음 | 미확인 |

### [#245](https://github.com/LLM-Academy/llm-02-p2-team05/pull/245) fix/안경원: 도매몰 제품을 새 제품 표 구조로 읽기

- `seongjihan-19` · `fix/optical-products-schema` → `dev` · 17:30 병합 · 파일 4개 · +113 −20
- 대화 기록: [20261214_optical_products_schema.md](conversations/20261214_optical_products_schema.md)
- 변경 내용

    **무엇을 바꿨나**
    `apps/optical/js/products_db.js`가 새 제품 표 구조(`brands` 조인, `model_name`, `product_colors`)를 읽도록 고쳤습니다. README의 설명 한 문단도 맞췄습니다.

    **왜 바꿨나**
    제품 표를 새 구조로 바꾸면서 옛 표 이름이 바뀌었습니다. 이 코드가 그대로면 Dalion 제품이 "브랜드", "이름 없음"으로 보입니다.
- 미확인
    - | 2 | 도매몰에 Dalion 6개가 브랜드명·제품명과 함께 나온다 | 설정 파일이 있는 환경에서 도매몰 열기 | 미확인 |
    - | 3 | 제품 상세의 색상 개수와 거래 조건이 맞게 나온다 | 같은 화면에서 상세 열기 | 미확인 |

### [#246](https://github.com/LLM-Academy/llm-02-p2-team05/pull/246) feat/웹: 회원가입을 브랜드만 받고 안경원 도매몰 링크 넣기

- `pmj1124` · `feat/web-signup-brand` → `dev` · 18:16 병합 · 파일 10개 · +99 −52
- 대화 기록: [20261214_signup_brand_only.md](conversations/20261214_signup_brand_only.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹 회원가입에서 "어떤 일을 하시나요?"(안경 브랜드·안경원) 칸을 빼고 브랜드만 가입하게 했습니다. 안경원 도매몰(<https://4sight-optical.vercel.app/>)로 가는 링크를 모든 화면의 위쪽 줄, 첫 화면의 주요 기능 아래, 가입 화면 아래에 넣었습니다.

    **왜 바꿨나**
    안경원은 안경원 웹에서 따로 가입하므로 브랜드 웹에서 고를 필요가 없습니다. 브랜드 웹에 들어온 안경원이 도매몰을 찾을 길도 없었습니다.
- 미확인
    - | 5 | 실제 인증 메일을 받아 가입한다 | - | 미확인 |
    - | 6 | 기존 안경원 계정으로 로그인한다 | - | 미확인 |

### [#247](https://github.com/LLM-Academy/llm-02-p2-team05/pull/247) feat/optical: 헤더 EYEON 로고 이미지 적용, 사이드 목록 위 공백 수정

- `lovechoi527` · `feat/optical-logo-header` → `dev` · 18:16 병합 · 파일 4개 · +55 −3
- 대화 기록: [20261214_optical_category_prototype.md](conversations/20261214_optical_category_prototype.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 웹 헤더의 "EYEON" 글자를 로고 이미지로 바꾸고, 사이드 카테고리 상단 링크의 class를 `tree-top`으로 바꿔 헤더 규칙과 겹쳐 생기던 아래 공백을 없앴습니다.

    **왜 바꿨나**
    로고를 화면에 맞추기 위해서이고, 사이드 목록 위·아래 여백이 헤더 스타일을 같이 받아 생긴 공백을 고치기 위해서입니다. 로고 파일은 배포 워크플로가 `apps/web/assets/`에서 복사하므로 이 PR에 넣지 않았습니다.
- 미확인
    - | 2 | "전체 브랜드", "전체 제품" 선택 시 아래 공백이 없다 | 브라우저에서 선택 후 아래 여백 확인 | 미확인 |
    - | 3 | 미리보기 배포가 성공한다 | PR 미리보기 배포 확인 | 미확인 |

### [#248](https://github.com/LLM-Academy/llm-02-p2-team05/pull/248) docs/plan: 안경원 카테고리 재구성 프로토타입 v2와 목업 v2 추가

- `lovechoi527` · `docs/plan-optical-category-prototype` → `dev` · 18:16 병합 · 파일 2개 · +1086 −0
- 대화 기록: [20261214_optical_category_prototype.md](conversations/20261214_optical_category_prototype.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 도매몰 카테고리 재구성안을 확인하는 프로토타입 v2(클릭 이동, 필터, 정렬 드롭다운, 페이지 나눔, 홈 배너, 내 매장·맞춤 추천 가상 화면)와 현재안·재구성안 목업 v2를 추가했습니다.

    **왜 바꿨나**
    정적 비교안만으로는 화면 흐름과 클릭 동작을 확인하기 어려워서, 실제처럼 누를 수 있는 비교 자료가 필요했습니다.
- 미확인
    - | 2 | 배너 순환, ☰ 패널, 정렬 드롭다운이 실제로 동작한다 | 브라우저에서 클릭 | 미확인 |

### [#249](https://github.com/LLM-Academy/llm-02-p2-team05/pull/249) feat/웹: 내 작업실을 화이트톤으로 바꾸기 (윗줄만 검정)

- `pmj1124` · `feat/web-workspace-white` → `dev` · 18:22 병합 · 파일 10개 · +84 −46
- 대화 기록: [20261214_workspace_white.md](conversations/20261214_workspace_white.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹의 작업실 화면을 화이트톤으로 바꿨습니다. 맨 윗줄은 검정 그대로 두고 왼쪽 메뉴, 내 작업실 배너, 홍보물 편집 도구 줄, 채팅창을 밝게 했습니다. 검정으로 채우던 이름표와 고른 칸 테두리는 연회색과 티타늄 그레이로 바꿨습니다.

    **왜 바꿨나**
    윗줄, 왼쪽 메뉴, 배너가 모두 검정이라 화면이 무거워 보였습니다. 시안 세 가지 중 "윗줄만 검정"으로 정했습니다. 메뉴 순서, 글자, 배치와 첫 화면은 그대로입니다.
- 미확인
    - | 5 | 로그인한 실제 계정에서도 같게 보인다 | - | 미확인 |

### [#251](https://github.com/LLM-Academy/llm-02-p2-team05/pull/251) fix/서버: 시연 시드의 중복 제품 10개 제거, 숨김 상태 맞추기

- `seongjihan-19` · `fix/server-demo-seed-cleanup` → `dev` · 18:23 병합 · 파일 2개 · +434 −412
- 대화 기록: [20261214_demo_seed_cleanup.md](conversations/20261214_demo_seed_cleanup.md)
- 변경 내용

    **무엇을 바꿨나**
    - 시연 시드 파일에서 같은 제품 번호가 두 번 들어간 행 10개를 지웠습니다. 제품은 512행이 아니라 502개입니다.
    - 시연 제품 502행을 숨김 상태(`hidden_at = now()`)로 맞췄습니다. 원래 계획은 숨김이었습니다.

    **왜 바꿨나**
    Supabase에 시드를 넣은 뒤 확인하니 제품이 508개(기대 518개), 숨김이 100개(기대 512개)였습니다. 파일 자체가 이렇게 되어 있었기 때문입니다. Supabase에는 이미 숨김 처리를 적용했고, 이 PR은 저장소 파일을 같은 상태로 맞춥니다.
- 미확인
    - | 3 | Supabase에서 시드 파일을 처음부터 다시 실행해도 오류가 없다 | 사람이 실행 | 미확인 |

## 2026-12-15

### [#252](https://github.com/LLM-Academy/llm-02-p2-team05/pull/252) feat/안경원: 도매몰을 프로토타입에 맞춤 (카테고리 서랍, 제안·문의, 맞춤 추천)

- `lovechoi527` · `feat/optical-category-layout` → `dev` · 03:22 병합 · 파일 6개 · +746 −114
- 대화 기록: [20261215_optical_category_layout.md](conversations/20261215_optical_category_layout.md)
- 변경 내용

    (PR 본문에 변경 내용 없음)
- 미확인
    - | 휴대폰(375px) 레이아웃 | - | 미확인 |
    - | 실제 Supabase 로그인·저장 | 데모 모드(`?demo`)만 확인 | 미확인 |

### [#253](https://github.com/LLM-Academy/llm-02-p2-team05/pull/253) feat/안경원: 가상 브랜드·상품 상세페이지와 사진 표시

- `so-jung0729` · `fix/optical-photo-fallback` → `dev` · 03:23 병합 · 파일 5개 · +214 −5
- 대화 기록: [20261215_optical_virtual_data.md](conversations/20261215_optical_virtual_data.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 도매몰 상품 상세 화면을 상세페이지 형태로 바꾸고, 상품 사진과 브랜드 로고를 Supabase Storage 공개 주소로 불러오도록 함. 상세 문구는 승인된 `pages.copy`에서 읽음.

    **왜 바꿨나**
    기존 상세 화면은 사진 한 장과 짧은 정보만 있었음. 브랜드 템플릿 8종별 레이아웃, 사진 여러 장, 치수 그림, 사양 띠를 보여 주려고 함. 실제 브랜드 데이터는 숨김 처리하고, 지어낸 가상 브랜드 12곳·상품 168개로 시연할 수 있게 함.

    **이 PR에 없는 변경 (DB·Storage 직접 변경)**
    코드가 아니라 Supabase 데이터를 직접 바꿨음. 리뷰어는 아래를 알고 있어야 함.
    - 실제 브랜드 5곳·상품 508개: `hidden_at`으로 숨김 (삭제 아님)
    - 실제 사진 2,809개: Storage `product-photos`에서 삭제 (사용자 승인)
    - 가상 브랜드 12곳, 상품 168개, 색상, 상세 문구, 사진 행 904개, 로고 12개 추가
    - 가상 사진 904장 중 얼굴 검출·수동 확인을 거쳐 577장만 공개. 나머지 327장은 숨김
    - 테스트 계정 `test1`~`test13` 추가 (이메일 `testN@example.test`)
- 미확인
    - | 4 | 사진 공개 후 8개 템플릿 화면을 다시 본다 | 사진 공개 상태에서 화면 확인 | 미확인 |
    - | 5 | 신규 브랜드 4곳(베타포인트 등) 상세 화면이 나온다 | 화면 확인 | 미확인 |

### [#254](https://github.com/LLM-Academy/llm-02-p2-team05/pull/254) feat/안경원: 브랜드 목록에 브랜드 로고 표시

- `so-jung0729` · `feat/optical-brand-logo` → `dev` · 04:16 병합 · 파일 4개 · +45 −1
- 대화 기록: [20261215_optical_brand_logo.md](conversations/20261215_optical_brand_logo.md)
- 변경 내용

    - 안경원 도매몰 브랜드 목록에서 글자 원 대신 브랜드 로고를 보여 줍니다.
    - 로고 주소는 승인된 상세 문구(`pages.copy.brand_page.logo`)의 값을 그대로 씁니다. 새 로고 파일은 만들지 않았습니다.
    - 로고가 없는 브랜드는 기존 글자 원을 씁니다.
    - 바뀐 파일: `apps/optical/js/products_db.js`, `apps/optical/js/mall.js`, `apps/optical/css/mall.css`

### [#256](https://github.com/LLM-Academy/llm-02-p2-team05/pull/256) docs/조사: 안경 산업 실태 분석

- `so-jung0729` · `docs/research-eyewear-industry-analysis` → `dev` · 09:01 병합 · 파일 8개 · +2373 −1
- 대화 기록: [20261215_eyewear_industry_analysis.md](conversations/20261215_eyewear_industry_analysis.md)
- 변경 내용

    - 안경 산업 실태 분석 문서 추가: `docs/research/valuechain/20261215_eyewear_industry_analysis_v1.md` (+ 같은 내용 html)
      - 산업 구조도, 업체 유형별 흐름(순수 OEM / 공장+자체 브랜드 / 브랜드 / 수입 유통 / 체인)
      - 가치사슬과 돈의 흐름, 막히는 단계
      - 포터 5가지 힘 (업체 유형별)
      - KOIA 수출입동향(2026년 1~10월), KOIA 결산 7년치, 브랜드 지원 공고
      - DART 공시(젠틀몬스터, 블루엘리펀트, 태석광학, 다비치), KOSIS 제조·도매·소매 통계
      - 우리 웹을 쓸 사람들(대구 10인 미만 공장, 자체 브랜드 전환), 판관비·홍보 방법
    - 첫 흐름도 `20261215_eyewear_industry_flow_v1.html`, 구조도 SVG 3개 `docs/research/valuechain/images/`
    - 근거마다 `[원문]`, `[DART]`, `[기사]`, `[블로그]`, `[인터뷰·미검증]`, `(판단)` 표시

### [#250](https://github.com/LLM-Academy/llm-02-p2-team05/pull/250) feat/웹: 유형별 상세페이지 여러 장과 여러 제품 함께 보내기, 왼쪽 메뉴 정리

- `pmj1124` · `feat/web-pages-send` → `dev` · 09:27 병합 · 파일 25개 · +1123 −508
- 대화 기록: [20261214_web_pages_send.md](conversations/20261214_web_pages_send.md)
- 변경 내용

    **무엇을 바꿨나**
    - 왼쪽 메뉴를 하는 순서대로 큰 제목과 세부 메뉴, 설명으로 나눴습니다.
    - 제품 하나에 판매처 유형(6개)마다 상세페이지를 한 장씩 만들고 따로 승인합니다. 만든 장은 목록에서 거르고, 정렬하고, 세 가지 모양으로 봅니다.
    - 만들기(제품마다 4단계)와 보내기(여러 제품을 한 번에, 4단계)를 나누고 보낸 기록을 넣었습니다.
    - 정보 받기를 파일 올리기와 세부 정보로 나눴습니다. 적는 대로 옆의 정보 확인에 나오고, 필수 항목이 비면 그 질문으로 데려갑니다.
    - 내 작업실에는 이어서 할 일과 새 문의만 둡니다. 제품 목록은 "내 제품"에만 있습니다.

    **왜 바꿨나**
    - 제품이 여러 개면 판매처 고르기와 보내기를 제품 수만큼 되풀이해야 했고, 유형을 바꾸면 먼저 만든 상세페이지가 남지 않았습니다.
    - 메뉴가 잘게 나뉘지 않아 무엇을 어떤 순서로 하는지 알기 어려웠고, 내 작업실과 내 제품이 겹쳤습니다.
- 미확인
    - | 2 | 시험 계정으로 로그인된다 | 같은 시험 | 미확인 (계정이 없어 건너뜀) |
    - | 9 | 실제 Supabase로 안경원에 보내진다 | - | 미확인 |
    - | 10 | 실제 AI 응답으로 글과 디자인이 유형마다 나온다 | - | 미확인 |

### [#257](https://github.com/LLM-Academy/llm-02-p2-team05/pull/257) feat/서버: 시연 사진을 Storage에 올리는 스크립트 추가

- `seongjihan-19` · `feat/server-demo-photo-upload` → `dev` · 09:37 병합 · 파일 3개 · +194 −0
- 대화 기록: [20261215_demo_photo_upload.md](conversations/20261215_demo_photo_upload.md)
- 변경 내용

    **무엇을 바꿨나**
    - `apps/server/sql/demo/upload_demo_photos.py`: 시연 사진을 Storage `product-photos`의 `demo/images/` 아래에 올리는 스크립트를 추가했습니다. `--dry-run`, 이어 올리기, 5MB 초과 파일 건너뛰기를 지원합니다.
    - `apps/server/sql/demo/README.md`: 스크립트 설명과 업로드 결과를 추가했습니다.

    **왜 바꿨나**
    시연 사진 2,857장을 올리려면 실행 가능한 스크립트가 필요했습니다. 실제로 실행해 2,799장을 올렸고, 나머지 58장은 한글 폴더명(57장)과 gif(1장) 때문에 실패해 그대로 둡니다. 도매몰은 `demo/`로 시작하는 사진을 읽지 않으므로 화면에는 영향이 없습니다.
- 미확인
    - | 6 | 저장소 버전 스크립트로 실제 업로드가 된다 | 저장소 버전 실행 | 미확인 |

### [#258](https://github.com/LLM-Academy/llm-02-p2-team05/pull/258) feat/optical: 홈 브랜드 카드 소재 칸을 알약 안에서 줄바꿈하고 주요 소재 2개만 표시

- `seongjihan-19` · `feat/optical-home-brand-card` → `dev` · 11:49 병합 · 파일 3개 · +45 −1
- 대화 기록: [20261215_optical_home_brand_card.md](conversations/20261215_optical_home_brand_card.md)
- 변경 내용

    **무엇을 바꿨나**
    홈 브랜드 카드의 소재 칸이 카드 밖으로 넘치지 않도록 고쳤습니다. 알약 모양은 그대로 둡니다. 소재는 제품 수가 많은 순으로 최대 2개만 씁니다.

    **왜 바꿨나**
    `class="sub"`의 `white-space: nowrap` 때문에 긴 소재 목록이 칸을 넘쳤습니다.
- 미확인
    - | 3 | 실제 브랜드 데이터에서 넘치지 않는다 | 배포 미리보기 확인 | 미확인 |
    - | 4 | 모바일 화면에서 깨지지 않는다 | 모바일 크기 확인 | 미확인 |

### [#259](https://github.com/LLM-Academy/llm-02-p2-team05/pull/259) feat/웹: 첫 화면에서 떠 있는 메뉴, EyeOn 소개 링크, 예시로 해 보기 단추 지우기

- `pmj1124` · `feat/web-home-trim` → `dev` · 12:06 병합 · 파일 3개 · +26 −4
- 대화 기록: [20261215_web_home_trim.md](conversations/20261215_web_home_trim.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹 첫 화면에서 세 부분을 지웠습니다: 아래 떠 있는 메뉴(이용 순서 · 주요 기능 · 자주 묻는 질문), 맨 아래 "EyeOn 아이온 · EyeOn 소개", 맨 위 "예시로 해 보기" 단추.

    **왜 바꿨나**
    첫 화면을 단순하게 해서 "시작하기" 하나에 눈이 가도록 했습니다. 떠 있는 메뉴는 휴대폰에서 아래 단추를 가리기도 했습니다.
- 미확인
    - | 4 | 운영 사이트에 반영된다 | 병합·승격 뒤 확인 | 미확인 |

### [#260](https://github.com/LLM-Academy/llm-02-p2-team05/pull/260) feat/웹: 사진으로 테 모양·소재 자동 판독, 강점 AI 추천

- `so-jung0729` · `feat/web-ai-photo-strengths` → `dev` · 12:07 병합 · 파일 17개 · +408 −11
- 대화 기록: [20261215_ai_photo_strengths.md](conversations/20261215_ai_photo_strengths.md)
- 변경 내용

    **무엇을 바꿨나**
    정면 사진을 올리자마자 AI(`/ai/look`)가 종류·테 모양·림·색·소재를 읽어 빈 칸을 채우고 "사진에서"로 표시합니다. 브랜드 강점은 AI(`/ai/strengths`)가 적은 정보에서 근거 있는 보기를 3개까지 추천해 위에 두고 나머지는 접어 둡니다. 제품 "자랑할 점"도 무게·소재로 추천합니다.

    **왜 바꿨나**
    대표님이 사진을 보고 모양·소재를 하나씩 고르고, 강점 보기 전체를 보고 고르던 것을 줄이기 위해서입니다. 소재는 사진으로 아세테이트·혼합·금속까지만 짐작하고, 티타늄은 "확인 필요"로 둡니다 (사진으로는 알 수 없음). 파일 올리기(`/ai/read`)도 사진만 있을 때 같은 기준으로 소재를 짐작합니다.
- 미확인
    - | 4 | 로그인한 상태로 실제 휴대폰 사진 업로드 | - | 미확인 |
    - | 5 | Supabase에 `ai_calls_v4.sql` 실행 후 기록 남음 | - | 미확인 |

### [#261](https://github.com/LLM-Academy/llm-02-p2-team05/pull/261) feat/웹: 왼쪽 메뉴 큰 제목에서 1·2·3 번호 지우기

- `pmj1124` · `feat/web-menu-no-number` → `dev` · 12:44 병합 · 파일 4개 · +23 −4
- 대화 기록: [20261215_web_menu_no_number.md](conversations/20261215_web_menu_no_number.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹 왼쪽 메뉴의 큰 제목(정보 넣기, 홍보물 만들기, 판매처에 보내기) 앞에 있던 1·2·3 번호를 지웠습니다.

    **왜 바꿨나**
    메뉴를 더 간단하게 보이게 하려고 번호를 뺐습니다. 큰 제목, 제목 아래 설명, 세부 메뉴, "필수" 표시는 그대로입니다.
- 미확인
    - | 3 | 휴대폰 메뉴에서도 번호가 없다 | 휴대폰 크기로 확인 | 미확인 |

### [#263](https://github.com/LLM-Academy/llm-02-p2-team05/pull/263) feat/웹: 회원가입 인증 문구 자리와 비밀번호 안내 정리

- `lovechoi527` · `feat/web-signup-remove-biz` → `dev` · 12:47 병합 · 파일 8개 · +207 −32
- 대화 기록: [20261215_signup_remove_brand_fields.md](conversations/20261215_signup_remove_brand_fields.md), [20261215_signup_remove_brand_fields_02.md](conversations/20261215_signup_remove_brand_fields_02.md), [20261215_signup_remove_brand_fields_03.md](conversations/20261215_signup_remove_brand_fields_03.md)
- 변경 내용

    **무엇을 바꿨나**
    - 회원가입 화면에서 브랜드 정보 칸(브랜드 이름, 담당자, 연락처, 지역)을 뺌. 가입 검사는 약관 동의만 확인
    - 이메일 줄: 아이디·도메인 칸을 넓히고, 인증번호 칸과 버튼(인증하기 → 확인 → 인증완료)을 같은 줄 오른쪽에 둠. 버튼 폭 고정
    - 인증 문구는 이메일 제목 줄 오른쪽에 띄우고, 재발송·고치기 링크는 인증번호 칸 아래에 둠. 두 자리는 미리 잡아 두어 칸이 움직이지 않음
    - 시안 안내 문구와 인증 성공 문구 제거
    - 비밀번호: 규칙 안내를 "비밀번호 *" 오른쪽에 항상 표시. 규칙이 안 맞으면 입력칸 아래에 빨간 경고. 규칙이 다 맞을 때만 확인칸 아래에 일치(초록)·불일치(빨강) 문구
    - "약관 동의"·"계정 정보" 소제목 제거, 약관 박스 위에 선
    - 가입 화면 문구 "안경원 사장님이신가요?"로 변경

    **왜 바꿨나**
    - 브랜드 가입 흐름에서 안경원 정보를 받지 않도록 정리하고, 인증·비밀번호 입력 중에 화면이 흔들리지 않게 하기 위함
- 미확인
    - | 4 | 인증하기 → 확인 → 인증완료 흐름이 동작한다 | 브라우저에서 인증 버튼을 누르는 작업이 권한 거부로 막힘 | 미확인 |
    - | 5 | e2e 전체 실행 | Playwright 실행 안 함 | 미확인 |
    - | 6 | 실제 메일로 가입·로그인 | 서버 미연결 시안 | 미확인 |

### [#264](https://github.com/LLM-Academy/llm-02-p2-team05/pull/264) feat/optical: 홈을 카드 3개로 바꾸고 내 매장 제안·문의를 칸 형식으로 정리

- `seongjihan-19` · `feat/optical-my-home-ui` → `dev` · 12:47 병합 · 파일 5개 · +95 −25
- 대화 기록: [20261215_optical_my_home_ui.md](conversations/20261215_optical_my_home_ui.md)
- 변경 내용

    **무엇을 바꿨나**
    - 홈: 배너 3개를 카드 3개(맞춤 추천, 제품 보기, 브랜드 보기)로 바꿈. 카드 색은 메인 사이트 색 중 1번 세트(검정, 티타늄 그레이, 연한 하늘 그레이), 카드마다 다른 색. 검색창은 카드 아래 가운데.
    - 내 매장: 받은 제안과 보낸 샘플 문의를 두 칸으로 나눠 매장 정보 위에 둠. 매장 정보와 로그인 방법은 접음. 요약 줄을 지우고 브랜드·제품 이름만 볼드로 남김. 상태 표시는 받은 제안 오른쪽 위("샘플 문의"·"본 제안"·"새 제안"), 보낸 샘플 문의 오른쪽 아래("읽음"·"안읽음").

    **왜 바꿨나**
    사용자 요청에 따른 디자인 정리. 카드 색과 두 칸 구성은 테스트 화면에서 사용자가 고른 안.
- 미확인
    - | 3 | 실제 브랜드 데이터로 같은 화면이 나온다 | 배포 미리보기 확인 | 미확인 |
    - | 4 | 모바일 화면에서 깨지지 않는다 | 모바일 크기 확인 | 미확인 |
    - | 5 | 안읽음 표시가 보낸 샘플 문의 오른쪽 아래에 나온다 | 안읽음 항목이 있는 데이터로 확인 | 미확인 (예시 데이터에 안읽음 없음) |

### [#262](https://github.com/LLM-Academy/llm-02-p2-team05/pull/262) feat/웹: 내 작업실을 한곳에서 보는 화면으로, 메뉴 번호와 설명 글 빼기

- `pmj1124` · `feat/web-workspace-hub` → `dev` · 12:53 병합 · 파일 7개 · +122 −31
- 대화 기록: [20261215_web_workspace_hub.md](conversations/20261215_web_workspace_hub.md)
- 변경 내용

    **무엇을 바꿨나**
    - 내 작업실을 다섯 영역으로 바꿨습니다: 내 제품(목록 + 제품 등록하기), 만든 홍보물(카탈로그 / 상세페이지 / 착용샷 탭 + 만들기 단추), 보낸 기록, 받은 문의, 브랜드 정보 바로가기.
    - 왼쪽 메뉴에서 "보낸 기록"과 "받은 문의"를 빼고 내 작업실로 옮겼습니다.
    - 상세페이지 메뉴를 누르면 목록 없이 바로 만들기 화면(제품과 판매처 고르기)이 나옵니다.
    - 왼쪽 메뉴의 1·2·3 번호와 설명 글, 내 작업실 위쪽 "새 제품 등록" 단추를 지웠습니다.

    **왜 바꿨나**
    내 작업실에 할 일이 한 줄로 나열돼 헷갈렸습니다. 대표님이 등록하고, 만들고, 주고받은 것을 한곳에서 보고, 메뉴는 짧게 하려고 바꿨습니다.
- 미확인
    - | 6 | 저장소 화면 시험 (`run_e2e.py`) | Playwright 브라우저가 없어 실행 못 함 | 미확인 |
    - | 7 | 실제 계정 데이터로 확인 | 하지 않음 | 미확인 |

### [#265](https://github.com/LLM-Academy/llm-02-p2-team05/pull/265) feat/웹: 내 작업실을 블록 네 개로 (보낸 기록과 문의는 한 블록)

- `pmj1124` · `feat/web-workspace-blocks` → `dev` · 12:57 병합 · 파일 6개 · +60 −22
- 대화 기록: [20261215_web_workspace_hub.md](conversations/20261215_web_workspace_hub.md)
- 변경 내용

    **무엇을 바꿨나**
    - 내 작업실 첫 화면을 블록 네 개로 바꿨습니다: 내 제품, 만든 홍보물, 보낸 기록과 문의, 브랜드 정보. 블록마다 숫자 하나와 한 줄이 있고, 새 문의나 빈 필수 칸이 있으면 테두리가 진해집니다.
    - 블록을 누르면 그 내용만 크게 보고 "← 내 작업실"로 돌아옵니다. 브랜드 정보 블록은 바로 브랜드 정보 화면으로 갑니다.
    - 받은 문의와 보낸 기록을 한 블록으로 합쳤습니다. 들어가면 받은 문의(답장할 것)가 위, 보낸 기록이 아래입니다. 보낸 기록의 "문의 보기"도 이 화면으로 옵니다.

    **왜 바꿨나**
    #262에서 다섯 영역을 한 화면에 다 펼쳤더니 길고 복잡했습니다. 시안 4개(`design_options/workspace_blocks`) 중 A안(블록)을 골랐고, 주고받은 것은 한곳에서 보게 했습니다.
- 미확인
    - | 5 | 저장소 화면 시험 (`run_e2e.py`) | Playwright 브라우저가 없어 실행 못 함 | 미확인 |
    - | 6 | 실제 계정 데이터로 확인 | 하지 않음 | 미확인 |

### [#266](https://github.com/LLM-Academy/llm-02-p2-team05/pull/266) feat/웹: 로그인 이메일 칸을 비밀번호 칸 너비로

- `lovechoi527` · `feat/web-signup-remove-biz` → `dev` · 12:57 병합 · 파일 3개 · +32 −1
- 대화 기록: [20261215_login_email_width.md](conversations/20261215_login_email_width.md)
- 변경 내용

    **무엇을 바꿨나**
    - 로그인 화면과 아이디·비밀번호 찾기 화면의 이메일 줄을 칸 전체 폭으로 넓힘 (`mail-plain`). 비밀번호 칸과 같은 폭

    **왜 바꿨나**
    - 인증 칸이 없는 이메일 줄이 두 칸 중 한 칸에만 들어가서 좁게 보였음

### [#267](https://github.com/LLM-Academy/llm-02-p2-team05/pull/267) feat/로그인: 사이트별 회원가입(members 표)과 업체 정보를 브랜드 정보·내 매장 정보로 옮기기

- `so-jung0729` · `feat/auth-site-join` → `dev` · 13:23 병합 · 파일 14개 · +296 −89
- 대화 기록: [20261215_site_join_members.md](conversations/20261215_site_join_members.md)
- 변경 내용

    **무엇을 바꿨나**
    한 이메일·비밀번호로 브랜드 웹과 안경원 웹에 따로 가입할 수 있게 Supabase에 사이트별 회원 표 `members`를 두었습니다. 가입은 이메일·비밀번호·약관 동의만 받고, 가입 때 받던 담당자·연락처(필수)는 브랜드 웹 "브랜드 정보", 안경원 웹 "내 매장 정보"에서 받습니다. 안경원 웹 헤더에 회원가입 버튼을 넣었습니다.

    **왜 바꿨나**
    가입 정보가 두 웹이 같이 쓰는 계정의 user_metadata 한 곳에 있어서, 같은 이메일로 다른 사이트에 따로 가입할 수 없었습니다. 또 dev에서 가입 화면의 업체 정보 칸을 뺀 뒤 그 정보를 받을 곳이 정해지지 않았습니다.

    - `members`: (계정, 사이트)마다 한 줄. 웹은 `join_site`(약관 동의로 가입), `save_member`(업체 정보 저장) 함수로만 쓰고, 읽기는 자기 줄만 (RLS)
    - 다른 사이트에 이미 가입한 이메일로 가입하면, 메일 인증 뒤 그 비밀번호로 로그인하라고 안내하고 "가입 마무리"에서 약관 동의만으로 이 사이트 가입을 마침
    - 브랜드 웹 담당자·연락처는 제품·상세페이지·AI 입력에 섞이지 않게 따로 두고 members에만 저장. "업체 정보" 화면은 소식 받기와 로그인 방법만
    - **운영 DB 적용 완료 (2026-12-15)**: 마이그레이션 `members_v1`. 사용자 확인 뒤, 누군가 직접 만든 `accounts` 표·`accounts_sync` 트리거를 `drop_accounts_sync`로 지움
- 미확인
    - | 7 | 배포본에서 실제 메일 인증번호로 두 사이트 가입, members 저장 | - | 미확인 |

### [#269](https://github.com/LLM-Academy/llm-02-p2-team05/pull/269) feat/웹: 회원가입 칸 폭을 맞추고 카드 너비와 필수 표시를 정리

- `lovechoi527` · `feat/web-signup-remove-biz` → `dev` · 13:24 병합 · 파일 2개 · +48 −8
- 대화 기록: [20261215_signup_layout_width.md](conversations/20261215_signup_layout_width.md)
- 변경 내용

    **무엇을 바꿨나**
    - 회원가입 카드 너비를 820px로 줄임
    - 비밀번호·비밀번호 확인 칸과 이메일·인증번호 칸을 1:1 폭으로 맞춤 (326px)
    - 비밀번호 안내 문구("※ 8~20자의 영문, 숫자, 특수문자를 모두 섞어 주세요.")가 잘리지 않도록 칸 폭 확보
    - 약관 동의 줄은 넘치지 않게 감싸기 (두 줄)
    - 필수 표시 `*`를 주황색(#e8590c)으로, 모든 칸에서 글자 끝 3px 간격으로 맞춤

    **왜 바꿨나**
    - 카드가 넓어져 화면 비율이 어색했고, 두 칸의 폭이 달라 줄이 맞지 않았음
- 미확인
    - | 4 | 인증 버튼 흐름 | 권한 거부로 미실행 | 미확인 |

### [#270](https://github.com/LLM-Academy/llm-02-p2-team05/pull/270) chore/배포: main의 병합 커밋을 dev로 가져오기 (승격이 다시 되도록)

- `pmj1124` · `chore/sync-main-into-dev` → `dev` · 13:25 병합 · 파일 1개 · +14 −0
- 대화 기록: [20261215_sync_main_into_dev.md](conversations/20261215_sync_main_into_dev.md)
- 변경 내용

    **무엇을 바꿨나**
    - main에만 있던 병합 커밋 `250f41b`(12:52, 손으로 dev → main 병합)를 dev로 가져옵니다. 코드와 화면 파일은 하나도 바뀌지 않습니다. 대화 기록 한 개만 더합니다.

    **왜 바꿨나**
    - 자동 승격(`promote-dev-to-main.yml`)은 main을 dev 위치로 앞으로만 옮깁니다. main에 dev에 없는 커밋이 있어 12:59 실행이 `non-fast-forward`로 실패했습니다([실행 기록](https://github.com/LLM-Academy/llm-02-p2-team05/actions/runs/49459349437)). 이 PR이 병합되면 승격이 다시 됩니다.
- 미확인
    - | 2 | 병합 뒤 승격이 성공 | 병합 후 다시 실행 | 미확인 |

### [#268](https://github.com/LLM-Academy/llm-02-p2-team05/pull/268) feat/웹: 판매처 영업 메일을 뉴스레터형으로 (카탈로그 따름, Gmail, 짧은 링크)

- `so-jung0729` · `feat/web-pitch-mail` → `dev` · 13:31 병합 · 파일 15개 · +625 −30
- 대화 기록: [20261215_pitch_mail.md](conversations/20261215_pitch_mail.md)
- 변경 내용

    **무엇을 바꿨나**
    보내기 3단계("보낼 메일 확인")에서 판매처마다 실제 영업 메일을 만듭니다. 카탈로그가 메일 안에 바로 보이는 뉴스레터형이고, 메일 앱이나 Gmail로 열어 보낼 수 있습니다. Gmail 임시보관함에 바로 만드는 기능과 Supabase 짧은 링크도 더했습니다.

    **왜 바꿨나**
    그전에는 "[브랜드] … / [제품] …" 같은 글 칸만 있어 실제 메일로 쓰기 어려웠고, 링크가 1,000자가 넘었습니다. 이제 이렇게 동작합니다.
    - 메일은 카탈로그 설정(제목·색·표지·보여 줄 정보·맺는 말)을 따릅니다. 카탈로그를 바꾸면 고친 메일도 새로 씁니다.
    - 받는 사람은 판매처를 고르면 채워집니다. 실제 안경원 주소는 공개하지 않으므로 대표가 한 번 적으면 기억합니다.
    - 화면은 왼쪽에 받는 사람·Gmail/메일 앱 열기·첨부 파일(PDF), 오른쪽에 메일 내용입니다.
    - 메일에는 QR을 넣지 않고(인쇄물에만), 도매가도 넣지 않습니다("회신 주시면 안내드리겠습니다").
    - "Gmail로 열기"는 Google 로그인을 거쳐 작성 창으로 갑니다. 작성 창 주소를 바로 열면 로그인 안 한 브라우저는 Gmail 소개 페이지로 갔습니다.
- 미확인
    - | 7 | 로그인한 브라우저에서 작성 창이 바로 열린다 | - | 미확인 |
    - | 8 | Gmail 임시보관함 만들기 | 가짜 응답으로 요청 내용 확인. 실제 Google 계정은 안 함 | 미확인 |
    - | 10 | 배포 웹에서 짧은 링크로 카탈로그가 열린다 | - | 미확인 |

### [#271](https://github.com/LLM-Academy/llm-02-p2-team05/pull/271) feat/웹: 브랜드 정보 화면의 질문 칸과 확인 상자를 둥글게

- `pmj1124` · `feat/web-brand-rounded` → `dev` · 13:53 병합 · 파일 2개 · +20 −0
- 대화 기록: [20261215_web_brand_rounded.md](conversations/20261215_web_brand_rounded.md)
- 변경 내용

    **무엇을 바꿨나**
    - 브랜드 정보 화면의 질문 칸(왼쪽)과 "브랜드 정보 확인" 상자(오른쪽) 모서리를 12px로 둥글게 했습니다.
    - 그 안의 입력 칸, 고르는 단추, 강점 항목, 저장하기 단추는 8px로 맞췄습니다.

    **왜 바꿨나**
    - 민지 요청: 각진 블록을 둥글게. 내 작업실 블록과 느낌을 맞춥니다.
- 미확인
    - | 3 | 저장소 화면 시험 (`run_e2e.py`) | Playwright 브라우저가 없어 실행 못 함 | 미확인 |

### [#272](https://github.com/LLM-Academy/llm-02-p2-team05/pull/272) feat/optical: 홈 카드에 일러스트 넣고 멘트·검색창 키우기

- `seongjihan-19` · `feat/optical-my-home-ui` → `dev` · 13:53 병합 · 파일 7개 · +21 −8
- 대화 기록: [20261215_optical_my_home_ui.md](conversations/20261215_optical_my_home_ui.md)
- 변경 내용

    **무엇을 바꿨나**
    - 홈 카드 3개에 안경 일러스트를 넣음. 파일 이름으로 카드를 고름: `내 매장에 맞는 안경.png` → 맞춤 추천, `새로 들어온 안경.png` → 제품 보기, `매장에 들일 안경을 찾는다면.png` → 브랜드 보기. 원본 투명도 그대로, 가로 560px로 줄여 저장.
    - 세 카드 높이를 같게 맞추고 일러스트 높이를 170px로 고정.
    - 검색창 위 멘트를 "매장에 맞는 안경, 여기서 찾아보세요."로 하고 카드 제목 크기(30px)로 키움. 검색창은 폭 640px, 높이 60px, 흰 배경과 검정 테두리.
    - `.gitignore`: `/apps/optical/assets/`를 `/apps/optical/assets/*`와 `!/apps/optical/assets/illustrations/`로 바꿈. 공용 파일 복사본(`add_shared_to_optical.py`가 만드는 파일)은 여전히 무시하고, 안경원 전용 일러스트만 올림.

    **왜 바꿨나**
    일러스트가 `apps/optical/assets/` 아래에 있는데, 이 폴더 전체가 복사본용으로 무시되고 있어서 git에 올라가지 않았음.
- 미확인
    - | 3 | 실제 배포 화면에서 일러스트가 보인다 | 배포 미리보기 확인 | 미확인 |
    - | 4 | 모바일 화면에서 깨지지 않는다 | 모바일 크기 확인 | 미확인 |

### [#273](https://github.com/LLM-Academy/llm-02-p2-team05/pull/273) feat/웹: 왼쪽 메뉴에서 집 모양 내 작업실 빼고, 내 작업실 제목을 내 제품 블록 위에 맞추기

- `pmj1124` · `feat/web-workspace-title` → `dev` · 13:53 병합 · 파일 5개 · +23 −4
- 대화 기록: [20261215_web_workspace_title.md](conversations/20261215_web_workspace_title.md)
- 변경 내용

    **무엇을 바꿨나**
    - 왼쪽 메뉴 맨 위의 집 모양 "내 작업실" 항목을 뺐습니다. 메뉴는 "정보 넣기"부터 시작합니다. 내 작업실은 위쪽 줄의 "내 작업실" 단추로 엽니다.
    - 내 작업실의 큰 제목이 넓은 화면에서 화면 왼쪽 끝에 붙어 블록과 어긋났습니다. 제목을 블록과 같은 폭 안에 두어 "내 제품" 블록 바로 위에 오게 했습니다.

    **왜 바꿨나**
    - 민지 요청: 메뉴에 같은 단추가 두 번(위쪽 줄과 왼쪽 메뉴) 있었고, 넓은 화면에서 제목과 블록 위치가 맞지 않았습니다.
- 미확인
    - | 4 | 저장소 화면 시험 (`run_e2e.py`) | Playwright 브라우저가 없어 실행 못 함 | 미확인 |

### [#274](https://github.com/LLM-Academy/llm-02-p2-team05/pull/274) feat/웹: 계정 관리 메뉴와 로그아웃 위치 정리

- `lovechoi527` · `feat/web-account-menu` → `dev` · 13:56 병합 · 파일 7개 · +56 −10
- 대화 기록: [20261215_account_menu.md](conversations/20261215_account_menu.md)
- 변경 내용

    **무엇을 바꿨나**
    - 왼쪽 메뉴의 "내 계정" 묶음과 로그아웃 항목을 없앰
    - 헤더의 내 작업실 옆에 환경설정(톱니) 아이콘과 "계정 관리" 버튼을 넣음 (업체 정보 화면으로 연결)
    - 로그아웃을 업체 정보 화면 맨 아래로 옮기고 나가기 아이콘을 붙임 (안경원 계정에도 보임)
    - 내 작업실과 계정 관리는 로그인한 상태에서만 보임

    **왜 바꿨나**
    - 계정 설정과 로그아웃을 한 곳에 모으고, 로그인 전에는 쓸 수 없는 메뉴를 숨기기 위함
- 미확인
    - | 4 | 로그인 상태에서 헤더 버튼과 로그아웃이 동작한다 | 로컬에서 로그인할 수 없어 확인 못함 | 미확인 |

### [#275](https://github.com/LLM-Academy/llm-02-p2-team05/pull/275) feat/웹: 브랜드 정보 확인 상자가 스크롤할 때 통째로 따라오게, 상자 안 줄도 둥글게

- `pmj1124` · `feat/web-brand-rounded` → `dev` · 14:24 병합 · 파일 2개 · +5 −0
- 대화 기록: [20261215_web_brand_rounded.md](conversations/20261215_web_brand_rounded.md)
- 변경 내용

    **무엇을 바꿨나**
    - 브랜드 정보 화면 오른쪽 "브랜드 정보 확인" 상자가 PC 폭에서 스크롤할 때 저장하기까지 통째로 따라 내려옵니다.
    - 상자 안 줄(이름, 담당자 …)과 고른 줄 표시를 8px로 살짝 둥글게 했습니다.

    **왜 바꿨나**
    - 상자는 이미 따라오게(sticky) 되어 있었지만, 담당자·연락처·지역 줄이 늘어 상자가 화면보다 길어졌습니다. 그래서 아래가 잘리고 상자 안에서 따로 스크롤되어 자연스럽지 않았습니다. 높이를 화면에 맞췄습니다(`100dvh - 116px`).
    - #271(둥글게)에 이어지는 요청인데, #271이 먼저 병합되어 새 PR로 올립니다.
- 미확인
    - | 4 | 저장소 화면 시험 (`run_e2e.py`) | Playwright 브라우저가 없어 실행 못 함 | 미확인 |

### [#276](https://github.com/LLM-Academy/llm-02-p2-team05/pull/276) feat/웹: 왼쪽 메뉴를 기능 이름만 남기고 묶음으로 정리 (펼치기, 단계 번호·요약 빼기)

- `pmj1124` · `feat/web-sidebar-simple` → `dev` · 14:25 병합 · 파일 5개 · +94 −16
- 대화 기록: [20261215_web_sidebar_simple.md](conversations/20261215_web_sidebar_simple.md)
- 변경 내용

    **무엇을 바꿨나**
    - 왼쪽 메뉴를 기능 이름만 남기고 새 구조로 정리했습니다.
      - 내 제품
      - 안경원에 제안하기 ▸ 카탈로그 만들기 / 안경원에 보내기
      - 도매몰에 올리기 ▸ 상세페이지 만들기 / 도매몰 등록
      - 추가 서비스: 착용샷 만들기
    - 묶음 안 메뉴는 처음엔 접혀 있고, 묶음 이름을 누르면 펼쳐집니다. 지금 화면이 든 묶음은 펼쳐 둡니다. 펼친 상태와 메뉴 접기 상태는 이 브라우저에 기억해서 화면을 옮기거나 새로 고쳐도 그대로입니다.
    - 메뉴는 글자만 보입니다(아이콘, "필수" 표시 뺌). 메뉴를 접으면 전처럼 완전히 숨습니다.
    - 수정 화면에서 펼치는 메뉴의 제품 사진·"4단계 중" 요약을 뺐습니다.
    - 위쪽 단계 줄(파일 올리기 ~ 홍보물 확인·수정)의 1·2·3·4 번호를 숨겼습니다.
    - 휴대폰에서는 위쪽 한 줄에 기능 이름만 나란히 둡니다.

    **왜 바꿨나**
    - 민지 요청: 사이드바에 정보가 많아 복잡하고, 번호 때문에 모두 순서대로 해야 하는 것처럼 보였습니다.
- 미확인
    - | 5 | 로그인한 계정으로 위쪽 단추 확인 | 하지 않음 | 미확인 |
    - | 6 | 저장소 화면 시험 (`run_e2e.py`) | Playwright 브라우저가 없어 실행 못 함 | 미확인 |

### [#277](https://github.com/LLM-Academy/llm-02-p2-team05/pull/277) feat/웹: 업체 정보를 계정 관리 화면으로 정리

- `lovechoi527` · `feat/web-account-page` → `dev` · 14:32 병합 · 파일 7개 · +151 −21
- 대화 기록: [20261215_account_page.md](conversations/20261215_account_page.md)
- 변경 내용

    - 업체 정보 화면을 "계정 관리"로 바꾸고 순서를 아이디·비밀번호 → 로그인 방법 → 소식 받기 → 회원 탈퇴 → 로그아웃으로 정리
    - 아이디(가입한 메일) 표시와 새 비밀번호 설정 팝업(변경 → 저장/취소) 추가
    - 소식 받기 체크박스와 저장 버튼을 한 줄에 배치
    - 회원 탈퇴는 버튼만 둠. 실제 탈퇴 처리는 범위와 유예 기간을 정한 뒤 구현
    - 안경원 도매몰 묶음은 왼쪽 메뉴와 겹쳐서 이 화면에서 뺌
    - 헤더 로그인·로그아웃 단추는 로그인 상태에서 숨김 (기존 dev 변경과 합침)
    - 버튼 크기·글자 크기 통일, 구분선과 로그아웃 위치 조정

### [#278](https://github.com/LLM-Academy/llm-02-p2-team05/pull/278) feat/웹: 계정 관리 글자 크기와 버튼 테두리 맞춤

- `lovechoi527` · `feat/web-account-page` → `dev` · 14:41 병합 · 파일 3개 · +19 −10
- 대화 기록: [20261215_account_page.md](conversations/20261215_account_page.md)
- 변경 내용

    - 소식 받기 제목과 체크박스·저장 버튼을 한 줄에 배치
    - 탈퇴하기·로그아웃·변경·연결 버튼의 테두리를 맞춤 (탈퇴하기는 붉은빛 회색, 나머지는 연한 회색, 굵기 1.5px)
    - 변경 버튼의 기본 테두리 제거
    - 아이디·새 비밀번호 설정과 이메일·카카오·Google 글자를 16px로 맞춤
    - PR #277 병합 뒤에 이어서 한 변경

### [#279](https://github.com/LLM-Academy/llm-02-p2-team05/pull/279) feat/웹: AI 안경원 매칭 화면과 안경원 매장 조건 입력 추가

- `so-jung0729` · `feat/web-ai-matching` → `dev` · 14:54 병합 · 파일 22개 · +597 −47
- 대화 기록: [20261215_web_ai_matching.md](conversations/20261215_web_ai_matching.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹에 "AI 안경원 매칭" 화면을 넣고, 안경원 웹 "매장 정보"에서 "지금 들이는 안경"과 "더 필요한 안경"을 받게 했습니다.

    **왜 바꿨나**
    안경원 추천이 가격대·나이대 정도만 보고 있었습니다. 이제 안경과 안경원의 속성, 샘플 문의를 그래프로 이어 순서를 내고, ⓘ에서 맞는 점과 다른 점을 봅니다. 매칭된 곳에만 제안합니다. 순서가 실제로 잘 맞는지는 검증하지 않았습니다.

    **아직 덜 된 것 (설계를 다시 볼 예정)**
    - 안경원 입력 줄이 많아 채우기 부담스럽습니다.
    - 속성 하나만 겹쳐도 매칭이라 예시 35곳 전부에 "제안하기"가 붙습니다.
- 미확인
    - | 4 | 로그인한 안경원의 저장과 실제 매칭 | SQL을 실행하지 않아 확인하지 못함 | 미확인 |

### [#280](https://github.com/LLM-Academy/llm-02-p2-team05/pull/280) feat/웹: 상세페이지 한 화면과 카탈로그 만들기 (한꺼번에 올리기, AI 생성, 광고 카피)

- `so-jung0729` · `feat/web-detail-catalog` → `dev` · 14:56 병합 · 파일 31개 · +1392 −125
- 대화 기록: [20261215_web_detail_catalog.md](conversations/20261215_web_detail_catalog.md)
- 변경 내용

    **무엇을 바꿨나**
    - 상세페이지를 한 화면으로 바꿨습니다. 왼쪽에 AI 생성·홍보 문구·제품 정보, 오른쪽에 미리보기가 있고, "수정하기"를 누를 때만 편집 화면으로 갑니다. 첫 장은 유형을 묻지 않고 가격대·주 손님에 가장 잘 맞는 유형으로 만듭니다.
    - 카탈로그: 제품샷·자료를 한꺼번에 올려 AI가 채우고 확인 뒤 저장, AI "내세울 점" 추천, 이메일용(PNG)·인쇄용(PDF) 미리보기.
    - 글 생성에 광고 카피 3개를 더했습니다 (`copy.md`).

    **왜 바꿨나**
    - 제품을 하나씩 적고 유형을 고르는 단계가 많았고, 상세페이지와 카탈로그의 화면 모양이 달랐습니다.

    판매처 매칭 관련 작업은 뺐습니다. 에이전트 설계와 기능 설계를 다시 한 뒤 정합니다.
- 미확인
    - | 4 | dev 위로 옮긴 뒤 AI 생성 | AI 서버 연결 | 미확인 (옮기기 전 브랜치에서는 1회 확인) |
    - | 5 | PDF 인쇄 창, 좁은 화면 | 직접 눌러 보기 | 미확인 |

### [#282](https://github.com/LLM-Academy/llm-02-p2-team05/pull/282) feat/웹: 화면 글꼴을 Noto Sans KR로

- `pmj1124` · `feat/web-font-noto` → `dev` · 15:06 병합 · 파일 5개 · +23 −6
- 대화 기록: [20261215_web_font_noto.md](conversations/20261215_web_font_noto.md)
- 변경 내용

    **무엇을 바꿨나**
    웹 화면(메뉴·제목·단추·본문) 글꼴을 Pretendard에서 Noto Sans KR로 바꿨습니다. 글자 크기·굵기·색은 그대로입니다.

    **왜 바꿨나**
    민지 요청: 글꼴이 통일되고 보기 편했으면 함. 크기 키우기·눈누 글꼴 시안을 본 뒤 "크기는 원래대로, 글꼴은 Noto Sans로"로 결정했습니다. 상세페이지·카탈로그 같은 홍보물은 이미 만든 것의 모양이 바뀌지 않도록 "고딕"을 Pretendard로 고정했습니다.

### [#283](https://github.com/LLM-Academy/llm-02-p2-team05/pull/283) docs/발표: presentation 브랜치의 발표 자료를 dev에도 추가

- `so-jung0729` · `docs/presentation-dev-sync-v49` → `dev` · 15:40 병합 · 파일 23개 · +12724 −5
- 대화 기록: [20261215_mid_presentation_upload.md](conversations/20261215_mid_presentation_upload.md), [20261214_mid_presentation_v43.md](conversations/20261214_mid_presentation_v43.md), [20261215_structure_pages.md](conversations/20261215_structure_pages.md)
- 변경 내용

    **무엇을 바꿨나**
    `presentation`에만 있거나 올리는 중(#281)인 발표 자료를 `dev`에도 넣었습니다. 중간발표 v43~v49(v45 PDF, v49 PPTX 포함), 12-15 장표 9개, v42 문구 수정본, 발표 목록 두 줄, 대화 기록 3개입니다.

    **왜 바꿨나**
    두 브랜치의 발표 자료를 같게 맞추기 위해서입니다.
- 미확인
    - | 2 | 장표 화면과 수치 | - | 미확인 |

### [#284](https://github.com/LLM-Academy/llm-02-p2-team05/pull/284) feat/optical: 브랜드 분류(가격대·고객층·생산지)와 가나다 찾기, 제품 정렬 바꾸기

- `seongjihan-19` · `feat/optical-brand-index` → `dev` · 16:00 병합 · 파일 6개 · +168 −21
- 대화 기록: [20261215_optical_brand_index.md](conversations/20261215_optical_brand_index.md)
- 변경 내용

    **무엇을 바꿨나**
    - 브랜드 목록: 로고와 이름만 있는 칸, 누르면 브랜드관. 브랜드 큰 카테고리에서만 ㄱ~ㅎ·A~Z 칸과 브랜드명 검색을 보임.
    - 브랜드 분류: 가격대(제품 등급), 고객층(브랜드 주 손님 나이대), 생산지(원산지 확인 상태: 국내 제조 / 국내+해외 / 해외 제조 / 미확인).
    - 제품 정렬: 추천순, 가격등급순(고가순·저가순), 문의 많은 순, 최근 등록 순.
    - 헤더 검색창은 메인 화면에만 보임.

    **왜 바꿨나**
    안경원 도매몰에서 브랜드를 찾고 고르기 쉽게 하고, 제품 정렬 이름과 방향을 요청대로 맞춤.
- 미확인
    - | 4 | 실제 DB 데이터로 분류와 정렬이 맞다 | 배포 미리보기 확인 | 미확인 |
    - | 5 | 문의 수 정렬이 실제 값으로 작동한다 | SQL 실행 후 확인 | 미확인 |
    - | 6 | 모바일 화면에서 깨지지 않는다 | 모바일 크기 확인 | 미확인 |

### [#285](https://github.com/LLM-Academy/llm-02-p2-team05/pull/285) feat/optical: 제품 카드를 이름·브랜드만 보이게 하고 분류를 소재·디자인·용도로 정리

- `seongjihan-19` · `feat/optical-product-cats` → `dev` · 16:36 병합 · 파일 3개 · +48 −6
- 대화 기록: [20261215_optical_product_cats.md](conversations/20261215_optical_product_cats.md)
- 변경 내용

    **무엇을 바꿨나**
    - 제품 카드: 사진 아래에 제품 이름과 브랜드 이름만 보임 (사양·등급 줄 제거).
    - 제품 분류: 소재 / 디자인 / 용도 순서. 모양·크기 → 디자인, 착용감 → 중량(소재 안으로).
    - 디자인 안: 테 모양, 테 색상, 림 형태, 렌즈 폭. 소재 안: 소재, 중량(15g 이하, 15g~20g, 20g 이상).
    - 착용감 값은 화면 분류에서 모두 뺌 (데이터와 추천 이유 문구는 그대로).

    **왜 바꿨나**
    안경원 제품 목록을 더 단순하게 보고 고르기 쉽게 하려고.
- 미확인
    - | 4 | 실제 제품 데이터에서 중량 구간이 맞음 | 배포 미리보기 확인 | 미확인 |
    - | 5 | 모바일 화면에서 깨지지 않음 | 모바일 크기 확인 | 미확인 |

### [#286](https://github.com/LLM-Academy/llm-02-p2-team05/pull/286) feat/웹: 상세페이지 만들기 화면을 제품 위·판매처 아래로, 이미 만든 곳은 따로 한 줄

- `pmj1124` · `feat/web-pages-blocks` → `dev` · 17:16 병합 · 파일 5개 · +88 −10
- 대화 기록: [20261215_web_pages_blocks.md](conversations/20261215_web_pages_blocks.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹 "상세페이지 만들기" 화면에서 제품을 위에, 판매처를 아래에 두고 번호(1, 2)와 큰 사진·단추로 잘 보이게 했습니다. 이미 만든 판매처는 단추에서 빼고 아래 "이미 만든 곳" 한 줄로 보여 줍니다. 내 작업실 "만든 홍보물"에서는 탭과 카드 사이 여백을 넣고, 카드 테두리 선과 안쪽 그림을 맞췄습니다.

    **왜 바꿨나**
    - 회색 판 안에 제품과 판매처가 좌우로 작게 놓여 블록이 잘 보이지 않았습니다.
    - 만든 판매처만 테두리 없는 흐린 글자 "(만듦)"으로 나와 단추 줄이 들쭉날쭉했습니다.
    - 만든 홍보물의 탭이 카드에 붙어 있었고, 카드 안 그림에 편집 화면용 바깥 여백(양옆 28px)이 남아 선 안쪽에 흰 띠가 보였습니다.
- 미확인
    - | 4 | 여섯 곳을 모두 만든 제품이면 안내 글이 나온다 | 예시 데이터에 그런 제품이 없음 | 미확인 |
    - | 7 | e2e 테스트 | 로컬에 Playwright 브라우저가 없어 실행하지 못함 | 미확인 |

### [#287](https://github.com/LLM-Academy/llm-02-p2-team05/pull/287) feat/optical: 내 매장 제목·미리보기 2개와 제안·문의 화면을 칸 형식으로 정리

- `seongjihan-19` · `feat/optical-my-titles` → `dev` · 17:16 병합 · 파일 4개 · +76 −10
- 대화 기록: [20261215_optical_my_titles.md](conversations/20261215_optical_my_titles.md)
- 변경 내용

    **무엇을 바꿨나**
    - 내 매장: 받은 제안, 보낸 문의, 매장 정보, 로그인 방법 제목을 20px로 통일. 화살표는 제목 옆. "보낸 샘플 문의" → "보낸 문의".
    - 내 매장 미리보기: 받은 제안과 보낸 문의 각각 2개만 보이고, 더 있으면 "더 보기"로 제안·문의 페이지의 그 탭을 엶.
    - 제안·문의 페이지: 탭 이름 "보낸 문의", 받은 제안과 보낸 문의를 칸 형식으로.
    - 받은 제안 한 건 화면: 왼쪽 목록 없이 그 제안 내용만. 돌아가기 링크 "제안·문의 목록으로"(제안·문의 카드 화면). 버튼 "안경 자세히" → "제품 정보".

    **왜 바꿨나**
    내 매장과 제안·문의 화면을 요청대로 정리하고, 제목 스타일이 무시되던 문제를 고침.
- 미확인
    - | 5 | 실제 DB 데이터로 같은 화면 | 배포 미리보기 확인 | 미확인 |
    - | 6 | 모바일 화면에서 깨지지 않음 | 모바일 크기 확인 | 미확인 |

### [#289](https://github.com/LLM-Academy/llm-02-p2-team05/pull/289) feat/웹: 상세페이지 화면의 '+ 유형 더하기' 단추를 맨 끝으로

- `pmj1124` · `feat/web-kind-add-last` → `dev` · 17:34 병합 · 파일 2개 · +39 −1
- 대화 기록: [20261215_web_kind_add_last.md](conversations/20261215_web_kind_add_last.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹 상세페이지 화면의 위쪽 단추 줄에서 "+ 유형 더하기"를 카탈로그 단추 뒤(맨 끝)로 옮겼습니다.

    **왜 바꿨나**
    더하기 단추가 유형 단추와 카탈로그 단추 사이에 끼어 있어, 보는 단추(유형·카탈로그)가 둘로 나뉘어 보였습니다. 글자와 동작은 그대로입니다.
- 미확인
    - | 2 | 유형을 모두 만든 제품에서는 더하기 단추가 안 나온다 | 조건은 그대로 둠, 화면으로는 보지 않음 | 미확인 |
    - | 3 | e2e 테스트 | 로컬에 Playwright 브라우저가 없어 실행하지 못함 | 미확인 |

### [#290](https://github.com/LLM-Academy/llm-02-p2-team05/pull/290) feat/optical: 매장 정보는 4칸만 직접 적고 나머지는 파일 올리기와 세부 정보 수정으로

- `seongjihan-19` · `feat/optical-my-form-upload` → `dev` · 17:34 병합 · 파일 4개 · +70 −1
- 대화 기록: [20261215_optical_my_form_upload.md](conversations/20261215_optical_my_form_upload.md)
- 변경 내용

    **무엇을 바꿨나**
    - 매장 정보: 직접 입력은 안경원 이름, 담당자 이름, 연락처, 주소지(지역)만 남김.
    - '파일 올리기' 칸 추가 (버튼과 붙여 넣기 칸은 아직 동작하지 않음. 기술은 다른 사람이 붙임). 안내 문구는 안경원 화면에 맞춤.
    - '세부 정보 수정'을 열면 나이대, 가격대, 스타일, 지금 들이는 안경, 더 필요한 안경, 매장 소개 칸이 나옴. 저장 방식은 이전과 같음.

    **왜 바꿨나**
    매장 정보를 한 번에 다 적는 부담을 줄이고, 파일로 채운 뒤 고치는 흐름으로 맞추기 위함.
- 미확인
    - | 4 | 저장할 때 세부 정보 칸 값이 맞게 저장됨 | 실제 저장 확인 | 미확인 |
    - | 5 | 실제 데이터로 같은 화면 | 배포 미리보기 확인 | 미확인 |
    - | 6 | 모바일 화면에서 깨지지 않음 | 모바일 크기 확인 | 미확인 |

### [#291](https://github.com/LLM-Academy/llm-02-p2-team05/pull/291) docs/데일리: 12/15 사용 확인 자료 추가

- `so-jung0729` · `docs/daily-usage-check` → `dev` · 17:35 병합 · 파일 5개 · +152 −1
- 대화 기록: [20261215_usage_check_daily.md](conversations/20261215_usage_check_daily.md)
- 변경 내용

    **무엇을 바꿨나**
    7일차(12/15) 사용 확인 제출 자료를 추가했습니다. 받은 멘토 피드백별로 우리가 하는 일과 지금 상태, 영역별 담당, 사용 확인 결과(실제 사용자 / 시연을 본 사람 / 팀 모의 / 자동 확인 구분), 발견한 오류·불편, 고칠 순서를 PDF로 담았습니다.

    **왜 바꿨나**
    오늘 제출 항목이 "사용 확인 결과, 오류·불편 사항"이라서입니다. 실제 사용자 확인은 아직 하지 못해 그대로 적었고, 발표자료·안경원 웹 일부 진행 상태는 `[확인 필요]`로 표시했습니다.
- 미확인
    - | 4 | PDF가 깨지지 않고 열린다 | 쪽별 화면 확인 | 미확인 (이미지 변환 도구 없음, 파일 생성만 확인) |
    - | 5 | 담당 이름이 실제 역할과 맞다 | 팀 확인 | 미확인 |

### [#292](https://github.com/LLM-Academy/llm-02-p2-team05/pull/292) docs/기획: 기획 파트 인포그래픽 v4와 수치 데이터 정리 추가

- `so-jung0729` · `docs/plan-planning-data-infographic` → `dev` · 17:46 병합 · 파일 12개 · +4415 −3
- 대화 기록: [20261215_planning_infographic.md](conversations/20261215_planning_infographic.md)
- 변경 내용

    **무엇을 바꿨나**
    12/15 중간발표 피드백(왜 대구인가, 가설과 검증)을 반영한 기획 보강안, 기획 파트 인포그래픽 장표(v1~v4), 기획 수치 데이터 정리(v1·v2)와 원자료 CSV, Backup 7장의 글 정리를 추가했다.

    **왜 바꿨나**
    발표에서 "대구를 왜?"가 약하다는 피드백을 받았다. 산업 구조, 시장(판촉물 비용), 대구 문제, 문제 정의, 해결 방안 순서로 장표를 다시 짜고, 장표에 쓴 수치의 출처와 신뢰도를 한 문서에 모았다. 인터넷으로 추가 조사한 항목은 `planning_data_v2.md` 18절에 정리했다.
- 미확인
    - | 4 | 크몽 단가, 도매몰 조건, 설문, 중소기업 AI 활용률 | 검색 요약만 확인 | 미확인 |
    - | 5 | PPTX 내보내기 | 실행하지 않음 | 미확인 |

### [#293](https://github.com/LLM-Academy/llm-02-p2-team05/pull/293) rename/발표: 기획 근거 자료 5개를 발표 backup으로 이동

- `so-jung0729` · `docs/rename-planning-evidence` → `dev` · 18:06 병합 · 파일 7개 · +45 −14
- 대화 기록: [20261215_planning_files_move.md](conversations/20261215_planning_files_move.md)
- 변경 내용

    **무엇을 바꿨나**
    12/15 기획 근거 자료 5개를 `docs/` 아래에서 발표 폴더 `presentation/20261215/backup/`으로 옮겼다. 내용은 바꾸지 않았고, 인용 위치(경로·링크)만 함께 고쳤다.

    **왜 바꿨나**
    근거 자료는 발표에 딸린 자료라 발표 폴더에 두기로 했다. PR #292가 이동 전에 병합돼 별도 PR로 나눴다. 공유용 PDF는 다른 PR(내용 추가)로 올린다.

### [#295](https://github.com/LLM-Academy/llm-02-p2-team05/pull/295) feat/웹: 내 작업실에 카테고리 탭 줄 넣고 내 제품을 가로 블록 2칸과 선명한 사진으로

- `pmj1124` · `feat/web-workspace-tabs` → `dev` · 18:06 병합 · 파일 7개 · +122 −14
- 대화 기록: [20261215_web_workspace_tabs.md](conversations/20261215_web_workspace_tabs.md)
- 변경 내용

    **무엇을 바꿨나**
    내 작업실의 블록 안쪽 화면과 브랜드 정보 화면 맨 위에 카테고리 탭 줄을 넣고, 내 제품을 가로 블록 2칸과 선명한 사진으로 바꿨습니다.

    **왜 바꿨나**
    - 블록에 들어가면 다른 카테고리로 바로 갈 수 없어 '← 내 작업실'로 나갔다가 다시 골라야 했고, 지금 어디인지 표시가 없었습니다. → 탭 줄(지금 카테고리는 굵은 글씨 + 아래 줄, 할 일이 있으면 주황 점)과 위쪽 줄 '내 작업실' 단추의 흰 줄.
    - 내 제품은 짙은 단추가 5개라 무엇부터 누를지 흐렸고, 1400×896 사진을 120×86 칸에 그대로 줄여 가는 안경테가 깨져 보였습니다. → 왼쪽 사진(220px) + 오른쪽 이름·할 일·단추인 가로 블록 2칸, '제품 등록하기'는 선 단추, 사진은 480px로 받아 오고 직접 올린 사진은 화면에서 미리 줄여 보여 줍니다(원본과 저장된 데이터는 그대로).
    - "승인을 기다립니다" → "상세페이지 N장을 확인해 주세요".
- 미확인
    - | 6 | 자동 테스트 | `apps/web/tests/e2e` | 미확인 |
    - | 7 | 로그인한 실제 계정과 실제로 올린 사진 | - | 미확인 |

### [#294](https://github.com/LLM-Academy/llm-02-p2-team05/pull/294) docs/발표: 기획 근거 자료 공유용 PDF 추가

- `so-jung0729` · `docs/planning-evidence-pdf` → `dev` · 18:17 병합 · 파일 4개 · +2367 −1
- 대화 기록: [20261215_planning_evidence_pdf.md](conversations/20261215_planning_evidence_pdf.md)
- 변경 내용

    **무엇을 바꿨나**
    기획 근거 자료(수치 정리 v2, 왜 대구·가설·검증, Backup 7장 글, 원자료 CSV)를 한 파일로 묶은 공유용 `planning_evidence_v1`(html, pdf 36쪽)을 추가했다.

    **왜 바꿨나**
    근거 자료를 카카오톡으로 보내야 하는데 md와 CSV는 폰에서 서식이 풀린다. PDF 한 파일이면 바로 열린다. 근거 자료 파일의 이동은 별도 PR(#293)로 나눴다.
- 미확인
    - | 3 | PDF가 깨지지 않고 열린다(그림, 표 폭, 쪽 나눔) | 직접 열어 확인하지 못함 | 미확인 |

### [#296](https://github.com/LLM-Academy/llm-02-p2-team05/pull/296) fix/안경원: 도매몰에서 빠진 브랜드·사진을 보이게 하고 DB 데이터 구축 문서 추가

- `so-jung0729` · `fix/optical-mall-brands-photos` → `dev` · 18:17 병합 · 파일 6개 · +380 −6
- 대화 기록: [20261215_db_data_build.md](conversations/20261215_db_data_build.md)
- 변경 내용

    **무엇을 바꿨나**
    - 안경원 도매몰이 제품을 최신순 200개만 읽어 네오테리아·블루엘리펀트·프로젝트 프로덕트 브랜드가 통째로 빠지던 것을 1000개로 늘렸습니다.
    - 도매몰이 `demo/` 사진을 일부러 제외해 크롤링 4개 브랜드 사진 2,799장이 안 보이던 조건을 지웠습니다. 열리지 않는 사진은 깨진 그림 대신 숨깁니다.
    - `product-images/`로 시작하는 사진 경로는 그 상자에서 읽습니다 (Dalion 사진 10장이 이 상자에 있음).
    - 브랜드 화면의 도매몰 올리기(`mall_link.js`)가 모양·림·종류를 코드(`round`, `full`, `optical`)로 보내던 것을 DB·도매몰이 쓰는 한글 값(`라운드`, `풀림`, `안경`)으로 바꿨습니다.
    - DB 설계(`docs/spec/20261215_db_design_v1.md`)와 데이터 구축 결과(`20261215_db_data_build_v1.md`), 대화 기록을 추가했습니다.

    **왜 바꿨나**
    - 도매몰 브랜드 목록에 18곳 중 15곳만 나오고, 실제 크롤링 브랜드 사진이 하나도 안 나왔습니다.
    - 브랜드 화면에서 올린 제품은 모양·림 값이 도매몰 필터의 한글 값과 달라 필터에 걸리지 않았습니다.
- 미확인
    - | 4 | 제품 상세 화면에서 사진 배치가 정상이다 | 눈으로 확인 | 미확인 |
    - | 5 | 브랜드 화면에서 올리면 한글 값이 DB에 저장된다 | 브랜드 화면에서 실제 올리기 | 미확인 |

### [#298](https://github.com/LLM-Academy/llm-02-p2-team05/pull/298) feat/optical: 제품 사진을 칸 비율에 맞춰 찌그러지지 않게

- `seongjihan-19` · `feat/optical-photo-fit` → `dev` · 18:18 병합 · 파일 1개 · +3 −0
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - 제품 사진(`img.art`)에 `object-fit: contain`을 넣어 사진 비율을 지키며 칸 안에 맞춤.

    **왜 바꿨나**
    사진 칸의 기본 맞춤 방식이 없어서, 비율이 다른 사진이 찌그러지거나 칸에 따라 크게 보였음.
- 미확인
    - | 2 | 사진마다 크기 차이가 줄어듦 | 적용 전과 비교 | 미확인 (적용 전 캡처 없음) |
    - | 3 | 모바일 화면 | 모바일 크기 확인 | 미확인 |

### [#297](https://github.com/LLM-Academy/llm-02-p2-team05/pull/297) feat/웹: 왼쪽 메뉴 '추가 서비스'를 묶음 제목 크기로, '착용샷 만들기'를 아래 항목 크기로

- `pmj1124` · `feat/web-menu-extra-size` → `dev` · 18:19 병합 · 파일 3개 · +42 −3
- 대화 기록: [20261215_web_menu_extra_size.md](conversations/20261215_web_menu_extra_size.md)
- 변경 내용

    **무엇을 바꿨나**
    왼쪽 메뉴의 '추가 서비스'를 다른 묶음 제목과 같은 크기로, 그 아래 '착용샷 만들기'를 다른 아래 항목과 같은 크기로 바꿨습니다.

    **왜 바꿨나**
    묶음 이름인 '추가 서비스'가 작은 회색 글씨(13px)이고 그 아래 항목인 '착용샷 만들기'가 큰 글씨(17px)라 위계가 거꾸로 보였습니다. 이제 '추가 서비스'는 17px·굵게·검정(안경원에 제안하기, 도매몰에 올리기와 같음), '착용샷 만들기'는 16px·보통 굵기·들여쓰기(AI 안경원 매칭 등과 같음)입니다.
- 미확인
    - | 6 | 자동 테스트 | `apps/web/tests/e2e` | 미확인 |

### [#299](https://github.com/LLM-Academy/llm-02-p2-team05/pull/299) feat/웹: 내 작업실·안경원 소통·가입 화면 다듬기

- `lovechoi527` · `feat/web-account-page` → `dev` · 18:44 병합 · 파일 17개 · +557 −170
- 대화 기록: [20261215_workspace_polish_round3.md](conversations/20261215_workspace_polish_round3.md)
- 변경 내용

    **무엇을 바꿨나**
    - 내 작업실 홈: 제작물·브랜드 정보·내 제품 칸 정리, 내 제품 썸네일 최대 6개, 제목 크기 통일.
    - 안경원 소통 화면 신설: 위 줄에 보낸 제작물·받은 문의 탭, 받은 문의 안에 안경원·도매몰 대화 목록. 홈 버튼 배지는 새 문의와 답장 총합.
    - 제작하기 화면: 제품 목록 6개씩 쪽 나눔, 검색 유지. 착용샷 화면 정리.
    - 메뉴·레이아웃: 선택 항목 표시 정리, 페이지를 바꾸면 메뉴 접기, 페이지 제목 위치와 폭 통일.
    - 가입·계정 화면: 동의 항목 한 줄, 소식 받기 위치 조정.

    **왜 바꿨나**
    - 디자인 검토에서 나온 위계·간격·배치 문제를 한꺼번에 정리했습니다.
    - 보낸 제작물과 문의가 같은 B2B 소통이라 한 화면에 묶고, 안경원과 도매몰은 목록으로 나눴습니다.
- 미확인
    - | 4 | 가입 동의 항목이 데스크톱 폭에서 한 줄에 들어간다 | 코드 검토만 | 미확인 |
    - | 5 | 착용샷 화면의 사진 올리기·제작 버튼 배치가 맞다 | 코드 검토만 | 미확인 |
    - | 6 | 화면을 바꾸면 왼쪽 메뉴가 접힌다 | 코드 검토만 | 미확인 |

### [#300](https://github.com/LLM-Academy/llm-02-p2-team05/pull/300) test/웹: 자동 테스트의 상세페이지 목록·보내기 흐름을 지금 화면에 맞춤

- `pmj1124` · `test/web-e2e-screens` → `dev` · 18:44 병합 · 파일 2개 · +41 −5
- 대화 기록: [20261215_web_e2e_screens.md](conversations/20261215_web_e2e_screens.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹 자동 테스트(`run_e2e.py`)의 `page_list`, `send_flow` 두 시험을 지금 화면에 맞게 고쳤습니다. 로그인·회원가입 시험은 그대로입니다.

    **왜 바꿨나**
    로컬과 배포본 모두에서 두 시험이 실패했습니다. 화면은 정상인데 시험이 개편 전 화면을 기대하고 있었습니다.
    - `page_list`: `?screen=pages`는 이제 '상세페이지 만들기' 화면입니다. '만든 상세페이지 10장 보기'를 누른 뒤 카드 10장을 확인합니다.
    - `send_flow`: 옛 글상자(`#sf-text`) 대신 '보낼 메일 확인' 화면의 메일 본문(`#sf-mail`)이 채워졌는지 확인합니다.
- 미확인
    - | 3 | 시험 계정 로그인 | 시험 계정 정보가 없어 건너뜀 | 미확인 |
    - | 4 | GitHub Actions에서 실행 | - | 미확인 |

### [#301](https://github.com/LLM-Academy/llm-02-p2-team05/pull/301) feat/웹: 만든 상세페이지 목록에 판매처 거르기·정렬·보기 단추 다시 넣기

- `pmj1124` · `feat/web-made-filter` → `dev` · 18:45 병합 · 파일 3개 · +46 −3
- 대화 기록: [20261215_web_made_filter.md](conversations/20261215_web_made_filter.md)
- 변경 내용

    **무엇을 바꿨나**
    '내 작업실 › 만든 홍보물 › 상세페이지' 탭에 판매처 거르기, 정렬, 보기(자세히 · 그리드 · 앨범) 단추 줄을 다시 넣었습니다.

    **왜 바꿨나**
    만든 상세페이지 목록이 내 작업실로 옮겨지면서 이 단추들이 어느 화면에도 나오지 않게 됐습니다. 단추를 그리는 코드(`pgToolsHTML`, `pgRow`)와 모양은 남아 있고 부르는 곳만 없었습니다. 남아 있던 것을 그대로 써서 목록 위에 다시 붙였습니다. 처음 열었을 때는 전과 같은 그리드·최근 만든 순입니다.
- 미확인
    - | 5 | 자동 테스트 | `apps/web/tests/e2e` (이 브랜치에서는 돌리지 않음) | 미확인 |

### [#302](https://github.com/LLM-Academy/llm-02-p2-team05/pull/302) feat/optical: 제안 목록을 제안·문의로 보내고 중복 정리

- `seongjihan-19` · `feat/optical-brand-search-remove` → `dev` · 18:45 병합 · 파일 4개 · +40 −8
- 대화 기록: [20261215_optical_cleanup_search_proposals.md](conversations/20261215_optical_cleanup_search_proposals.md)
- 변경 내용

    **무엇을 바꿨나**
    - 브랜드 화면의 브랜드명 검색 칸과 관련 코드, 스타일 삭제 (헤더 검색과 역할이 겹침).
    - 왼쪽 목록이 있는 받은 제안 화면(`#proposals`)을 열면 제안·문의의 "받은 제안" 탭으로 이동. 제안 한 건 화면(`#proposals?p=…`)은 그대로.

    **왜 바꿨나**
    같은 내용의 화면과 같은 역할의 검색이 여러 곳에 있어서 정리함.
- 미확인
    - | 4 | 실제 데이터로 같은 화면 | 배포 미리보기 확인 | 미확인 |
    - | 5 | 모바일 화면 | 모바일 크기 확인 | 미확인 |

### [#303](https://github.com/LLM-Academy/llm-02-p2-team05/pull/303) docs/plan: 안경원 카테고리와 내 작업실 메뉴 목업 파일 추가

- `lovechoi527` · `docs/plan-flow-mockups-1215` → `dev` · 19:03 병합 · 파일 29개 · +7457 −0
- 대화 기록: 없음
- 변경 내용

    (PR 본문에 변경 내용 없음)

### [#304](https://github.com/LLM-Academy/llm-02-p2-team05/pull/304) feat/웹: 브랜드 정보 화면 정리와 왼쪽 메뉴 접기

- `lovechoi527` · `feat/web-brand-info-layout` → `dev` · 21:32 병합 · 파일 10개 · +88 −20
- 대화 기록: [20261215_web_brand_info_layout.md](conversations/20261215_web_brand_info_layout.md)
- 변경 내용

    (PR 본문에 변경 내용 없음)
- 미확인
    - | 단계 전환 시 글자 흔들림 | - | 미확인 |
    - | 휴대폰 너비 | - | 미확인 |
    - | 실제 AI 서버 연결 | - | 미확인 |

### [#305](https://github.com/LLM-Academy/llm-02-p2-team05/pull/305) fix/서버: 오와미 한글 폴더 사진 57장을 영문 경로로 올리고 DB 경로 변경 SQL 추가

- `so-jung0729` · `fix/owami-photos-ascii-path` → `dev` · 22:14 병합 · 파일 5개 · +82 −4
- 대화 기록: [20261215_owami_photos_ascii.md](conversations/20261215_owami_photos_ascii.md)
- 변경 내용

    **무엇을 바꿨나**
    - 한글 폴더 이름이 든 오와미 사진 57장을 영문 경로(`demo/images/owm/p_<id>/NN.jpg`)로 올리도록 `upload_demo_photos.py`를 고쳤습니다.
    - DB의 `product_images.image_url`을 같은 영문 경로로 바꾸는 `owami_photos_ascii_v1.sql`을 추가했습니다. 새 경로의 파일이 실제로 있는 행만 바꾸므로 여러 번 실행해도 안전합니다.
    - 결과 문서 `docs/spec/20261215_db_data_build_v1.md`를 갱신했습니다.

    **왜 바꿨나**
    - Storage가 한글이 든 키를 `Invalid key`로 거부해서 오와미 사진 57장이 올라가지 못했고, 도매몰에서 사진이 보이지 않았습니다.
    - 이미 Supabase에는 적용했습니다(`4sight`): 파일 57개 업로드(사용자 실행), SQL로 57행 갱신, 한글 경로 0개.
- 미확인
    - | 3 | 새 경로의 사진이 열린다 | 공개 주소 14장 HEAD 확인 | 통과 (14/14, 57장 전체는 미확인) |
    - | 4 | 도매몰 화면에서 오와미 사진이 보인다 | 화면에서 확인 | 미확인 |

### [#306](https://github.com/LLM-Academy/llm-02-p2-team05/pull/306) docs/에이전트: 에이전트 재구조화 v7과 데이터·기능 확정표 추가

- `so-jung0729` · `docs/agent-redesign-v7` → `dev` · 22:17 병합 · 파일 14개 · +6064 −1
- 대화 기록: [20261215_agent_redesign_v7.md](conversations/20261215_agent_redesign_v7.md)
- 변경 내용

    **무엇을 바꿨나**
    AI 에이전트 구조를 다시 짠 설계 v7(21개 에이전트, 4개 흐름)과, 두 웹에 필요한 데이터·AI가 아닌 기능(연결, 버튼, 미구현 목록)을 정리한 확정표를 추가했습니다.

    **왜 바꿨나**
    문의·맞춤 추천·찾는 안경 입력에 AI를 붙이기로 하면서 에이전트 구조를 다시 정리할 필요가 있었고, dev 기준으로 아직 안 된 기능(샘플 문의 보내기 `sendAsk` 등)과 만드는 순서를 한곳에 모았습니다. 코드는 바꾸지 않았습니다.
- 미확인
    - | 4 | 설계대로 동작한다 | 코드 미작성 | 미확인 |

## 2026-12-16

### [#307](https://github.com/LLM-Academy/llm-02-p2-team05/pull/307) docs/에이전트: 완료 기준·관리자 웹 재설계·구현 창 나누기·그룹핑 운영 설계

- `so-jung0729` · `docs/agent-check-design` → `dev` · 00:19 병합 · 파일 14개 · +3496 −2
- 대화 기록: [20261216_check_design_admin.md](conversations/20261216_check_design_admin.md)
- 변경 내용

    **무엇을 바꿨나**
    - 기능 완료 기준(트랙 T1~T10, 기준 55개)과 테스트할 기능 목록, 구현을 여러 창으로 나누는 계획과 창별 지시문을 새로 썼습니다.
    - 관리자 웹을 계정부터 다시 설계했습니다: 팀원 표 `admin_members`(관리자·검토자·보기), 로봇 토큰 분리, 메뉴 6개, 화면 구성, 점검·검토 표.
    - 안경원 그룹핑 운영 방식을 정했습니다: 월 1회 묶기 + 주 1회 점검, 새 안경원은 지금 그룹에 더함, 그룹이 바뀔 때 이전 기록이 어긋나지 않게 스냅샷을 둠.

    **왜 바꿨나**
    - 지금 관리자 웹은 들어갈 아이디가 없고, 기능이 "다 됐다"를 판단할 기준과 점검 기록을 볼 곳이 없습니다. 구현을 다른 창에서 병렬로 하려면 설계가 dev에 먼저 있어야 합니다.
    - 코드는 바꾸지 않았습니다. SQL 두 개는 설계 파일입니다.
- 미확인
    - | 5 | `admin_v3.sql`이 실제 DB에서 동작 | 실행 안 함 | 미확인 |
    - | 6 | 테스트할 기능 문서의 "실패 예상" 15건 | dev 코드를 읽고 찾은 것, 시험으로 돌리지 않음 | 미확인 |
    - | 7 | 설계대로 동작 | 코드 미작성 | 미확인 |

### [#308](https://github.com/LLM-Academy/llm-02-p2-team05/pull/308) test/e2e: 시험 공통 틀(트랙 나누기·화면 저장)과 안경원 웹 E2E

- `so-jung0729` · `test/tests-check-frame` → `dev` · 00:42 병합 · 파일 23개 · +728 −146
- 대화 기록: [20261216_e2e_check_frame.md](conversations/20261216_e2e_check_frame.md)
- 변경 내용

    **무엇을 바꿨나**
    - E2E 시험을 트랙(T1~T10)별 파일로 나누고, 시험마다 기준 번호(`items`)와 구현 여부(`ready`)를 붙이는 공통 틀(`e2e_common.py`)을 만들었습니다.
    - 단계마다 화면을 저장하고(통과해도), 깨진 이미지는 모든 시험에서 모아 T9-03 하나로 판정합니다. 기능이 아직 없으면 실패가 아니라 `unimpl`(미구현)로 기록합니다.
    - 안경원 웹 E2E와 워크플로(`e2e_optical.yml`)를 새로 만들었습니다.

    **왜 바꿨나**
    - [완료 기준 v3](docs/agent/20261215_done_criteria_v3.md) 3-1의 0단계입니다. 10번 점검(n8n)과 Claude 검토가 시험마다 기준 번호·화면·결과 모양을 읽을 수 있어야 합니다. 시험 이름은 옛 것을 그대로 두어 관리자 앱의 기존 화면이 깨지지 않습니다.
    - 하네스 쪽 트랙 분리는 이 PR에 없습니다 (창2에서 이어서).
- 미확인
    - | 6 | GitHub Actions에서 실행 | 병합 전이라 안 돌림 | 미확인 |
    - | 7 | 하네스 트랙 분리 | 이 PR에 없음 | 미확인 |

### [#309](https://github.com/LLM-Academy/llm-02-p2-team05/pull/309) feat/DB: 가상 브랜드 54곳·안경 873개 목업, 로고·브랜드 이야기, 상세페이지 접기

- `so-jung0729` · `feat/db-mock-brands` → `dev` · 00:42 병합 · 파일 79개 · +12442 −28
- 대화 기록: [20261215_db_mock_brands_v2.md](conversations/20261215_db_mock_brands_v2.md)
- 변경 내용

    **무엇을 바꿨나**
    - 에이전트 매칭 개발용 가상 브랜드 DB를 늘렸다: 가상 브랜드 54곳·안경 873개(브랜드마다 12~30개, 모양 7 x 소재 6 칸 전부, 찾기 칸 ㄱ~ㅎ·A~Z·기타 전부에 브랜드). 브랜드 로고 42개, 브랜드 이야기(`brands.public_profile`), 제품별 사진 기반 설명 699개.
    - 사진과 사양이 어긋난 제품 188개를 사진에 맞게 보정했다.
    - 도매몰(`apps/optical`): 목록은 가벼운 질의로 읽고 상세 글·사진은 제품을 열 때 읽는다(읽기량 약 13MB → 약 2.2MB). 제품이 1,000개를 넘어도 모두 읽는다. 상세 글을 접을 수 있게 했고(핵심 4칸만 펼침), 브랜드 이야기는 브랜드관에만 둔다. 상세페이지 글자 깨짐(좁은 칸, 생산지 코드값 노출)을 고쳤다.

    **왜 바꿨나**
    - 매칭에 쓸 만큼 브랜드·제품 정보가 두껍고 모든 조합이 있어야 해서. 제품이 1,000개를 넘자 도매몰이 일부만 읽던 문제도 같이 고쳤다.
    - **DB 데이터는 이미 Supabase `4sight`에 직접 넣었다.** 이 PR에는 만든 스크립트·입력 자료·설계만 있고, 병합과 DB는 별개다. 지울 때는 `attr_src->>'_batch'`가 `mock_v2`·`mock_v3`·`mock_v4`인 행(문서 8·11절).
- 미확인
    - | 5 | 상세 템플릿 8종이 깨지지 않음 | 로컬에서 8종 렌더, 본문 폭 700px 이상(화면 폭 800px 기준) | 통과 (넓은 화면은 미확인) |
    - | 6 | 사진 설명과 사양이 맞음 | 불일치 메모 360건 중 188개 보정. 사진을 다시 보고 확인한 것은 아님 | 미확인 |

### [#310](https://github.com/LLM-Academy/llm-02-p2-team05/pull/310) test/e2e: 시험용 가상 브랜드·안경원·치수 도면 데이터 추가

- `so-jung0729` · `test/tests-e2e-fixtures` → `dev` · 01:30 병합 · 파일 46개 · +39296 −1
- 대화 기록: [20261216_e2e_fixtures.md](conversations/20261216_e2e_fixtures.md)
- 변경 내용

    **무엇을 바꿨나**
    e2e·n8n 시험용 가상 데이터를 파일로 추가했습니다. 가상 브랜드 10곳, 제품 100개, 브랜드별 치수 도면 10개(JSON·SVG·PDF, 도면마다 제품 6~10개), 가상 안경원 10곳, DXF 경로 칸과 매장 사진 자리입니다. 생성 스크립트(`make_fixtures.py`, `make_pdfs.py`, SEED 고정)도 함께 넣었습니다.

    **왜 바꿨나**
    시험에 쓸 입력이 없었습니다. DB에는 쓰지 않고 파일로만 두었고, 안경 사진은 시연 DB의 가상 안경 사진 주소를 참조만 합니다. 매장 사진 `.jpg`는 실제 매장 이름·모델 얼굴이 보여 `.gitignore`로 제외했습니다(로컬 e2e 전용). 카카오맵 사진은 약관상 가져오지 않았습니다. DXF는 칸만 있고 파일과 3D 값은 없습니다.
- 미확인
    - | 7 | `want`·`stock` 값을 웹 매칭이 읽는다 | 실행 안 함 | 미확인 |
    - | 8 | e2e 케이스(`run_e2e.py`)·n8n에 연결 | 안 함 | 미확인 |

### [#311](https://github.com/LLM-Academy/llm-02-p2-team05/pull/311) feat/안경원: 로그인·가입 화면을 브랜드 구조로, 내 매장 버튼과 푸른 색 정리

- `lovechoi527` · `feat/optical-login-nav-theme` → `dev` · 09:02 병합 · 파일 9개 · +199 −64
- 대화 기록: [20261216_optical_login_nav_theme.md](conversations/20261216_optical_login_nav_theme.md)
- 변경 내용

    **무엇을 바꿨나**
    - 안경원 웹 로그인·회원가입 화면을 브랜드 웹과 같은 구조로 맞춤 (이메일 아이디 @ 주소 고르기, 인증 칸, 비밀번호 규칙 안내, 소셜 버튼 아이콘). 둥근 테두리와 창 크기(로그인 520px, 회원가입 720px)는 안경원 웹 그대로.
    - 로그인하면 상단의 회원가입·로그인 버튼을 숨기고 내 매장을 보임. 로그아웃 상태에서는 반대로 보임.
    - 사이트 색을 갈색 계열에서 브랜드 웹과 같은 푸른 회색 계열로 바꿈.
    - 상단 "제품" 드롭다운 코드를 지움 (데스크톱에서 보이지 않고 모바일에서도 열리지 않던 코드). 제품 목록은 ☰ 카테고리 창에서 계속 열 수 있음.
    - 카테고리 창 글자를 15→17px, 14→16px로 키움.
    - 브랜드 웹 회원가입·로그인 창: 회원가입 창 폭 820→720px, 카드 모서리 4→24px.

    **왜 바꿨나**
    - 안경원 회원가입 화면이 브랜드 웹과 구조가 달라서, 같은 기능을 두 웹에서 다르게 쓰는 문제가 있었음.
    - 로그인 상태에서도 로그인·회원가입 버튼이 그대로 보여 헷갈렸음.
    - 갈색 계열 색이 브랜드 웹과 맞지 않았음.
    - 상단 드롭다운은 실제로 열리지 않는 코드였음 (`mall.css`의 상단 카테고리 줄이 1024px 이상에서 `display:none`이고, 드롭다운은 마우스 올림에서만 열림).
- 미확인
    - | 5 | 실제 로그인·가입이 된다 | Supabase 연결 상태에서 확인 | 미확인 |
    - | 6 | 카카오·Google 로그인이 된다 | 소셜 설정 상태에서 확인 | 미확인 |
    - | 7 | 브랜드 웹 회원가입 창이 720px, 모서리 24px로 보인다 | 브랜드 웹 미리보기 | 미확인 |
    - | 8 | 모바일 폭에서 가입 화면이 깨지지 않는다 | 휴대폰 폭 확인 | 미확인 |

### [#313](https://github.com/LLM-Academy/llm-02-p2-team05/pull/313) feat/서버: 에이전트 기반 F0 (기록·한도 표, 등록 틀, shops 읽기 제한)

- `so-jung0729` · `feat/서버-agent-base` → `dev` · 09:02 병합 · 파일 8개 · +1069 −0
- 대화 기록: [20261216_agent_base_f0.md](conversations/20261216_agent_base_f0.md)
- 변경 내용

    **무엇을 바꿨나**
    - `shops` 읽기를 본인과 브랜드 회원으로 제한하고, 쓰기는 안경원 회원의 본인 줄만 허용 (`has_role()`).
    - 에이전트 기록 표(`agent_runs`, `agent_steps`), 지시문 버전(`prompt_versions`), 한도(`ai_limits`, `ai_limit_mode`)와 기록 함수 4개. 웹에서는 읽기·쓰기 불가.
    - `use_ai(p_role)`이 `ai_limits`를 읽음. 역할 값을 주면 내 `members`에 그 역할 줄이 있어야 하고 아니면 `role mismatch`로 거부 (안경원이 브랜드 한도를 받는 우회를 막음).
    - 서버: 에이전트 등록 틀(`registry.py`), `check_rules`, `mask_all`, 기록 함수 4개. 기존 `/ai/*`는 그대로.

    **왜 바꿨나**
    에이전트 기능 F1~F7이 공통으로 쓸 기반을 먼저 둠. 안경원 정보 노출을 줄이고, 호출 기록은 원문 없이 요약만 남기며, 한도는 표에서 바꿀 수 있게 함.
- 미확인
    - | 4 | 안경원·브랜드 계정으로 `shops` 읽기 | 실제 로그인 필요 (SQL Editor는 RLS 우회) | 미확인 |
    - | 5 | `role mismatch` 거부 | 실제 로그인으로 호출 필요 | 미확인 |

### [#315](https://github.com/LLM-Academy/llm-02-p2-team05/pull/315) feat/서버: 상세페이지 에이전트 1단계 (A3 사진 분석, A4 공통 틀)

- `so-jung0729` · `feat/서버-page-agents` → `dev` · 09:26 병합 · 파일 14개 · +636 −9
- 대화 기록: [20261216_page_agents_step1.md](conversations/20261216_page_agents_step1.md)
- 변경 내용

    **무엇을 바꿨나**
    - 서버에 F0 등록 틀을 쓴 첫 에이전트 둘: `POST /ai/photo_analyze`(A3: 분위기·성별·나이대·얼굴형·색·마감·장면·디테일·문구 씨앗), `POST /ai/frame`(A4: 강점 순서·말투·방향·이야기 씨앗). 응답은 `{out, source}`.
    - 정해진 칸·값 밖의 것, 숫자·과장, 이메일·전화는 코드가 버림. AI가 안 되면 A3는 빈 분석, A4는 받은 순서 그대로.
    - 지시문 `prompts/photo_analyze.md`, `frame.md` (새로 만든 것이라 바꾸기 전 글 없음).
    - 브랜드 웹: 사진 판독 뒤 `photo_analyze`, 요약 뒤 `frame`을 부르고, 승인(올리기) 성공 뒤 저장 함수로 새 칸에 저장. 실패해도 기존 기능은 그대로. 화면에 새로 보이는 것은 없음.
    - 기존 `/ai/look`, `/ai/summary` 등 응답·이름은 그대로.

    **왜 바꿨나**
    상세페이지 기획·카피·디자인(2단계 이후)이 읽을 재료(분석, 공통 틀)를 먼저 만들어 둠.
- 미확인
    - | 5 | 실제 Gemini로 지어낸 안경 사진 분석 | 비용이 들어 하지 않음 | 미확인 |
    - | 6 | 브라우저에서 사진 업로드 → 분석 붙음 → 승인 뒤 DB 저장 | 서버·Supabase·Gemini 필요 | 미확인 |
    - | 7 | 웹 E2E | 돌리지 않음 | 미확인 |
    - | 9 | 로그인 계정으로 저장 함수 실행 | 실제 로그인 필요 | 미확인 |

### [#316](https://github.com/LLM-Academy/llm-02-p2-team05/pull/316) feat/웹: 보내기 단계 세로 배치, 브랜드 정보 고정, 연락처 형식, 왼쪽 메뉴 시안

- `lovechoi527` · `feat/web-brand-info-polish` → `dev` · 09:26 병합 · 파일 10개 · +97 −14
- 대화 기록: [20261216_web_brand_info_polish.md](conversations/20261216_web_brand_info_polish.md)
- 변경 내용

    **무엇을 바꿨나**
    보내기 화면의 단계를 가로 줄에서 오른쪽 세로 목록으로 바꾸고, 브랜드 정보 확인 패널을 맨 위에서 시작해 고정했습니다. 연락처는 000-0000-0000 형식으로 맞추고, AI 빈칸 추천 문구를 버튼 옆에 두었으며, 왼쪽 메뉴를 시안처럼 바꿨습니다.

    **왜 바꿨나**
    보내기 화면 제목이 다른 화면과 위치가 달랐고, 브랜드 정보 확인은 스크롤해야 전체가 보였습니다. 연락처는 하이픈 없이 저장된 값이 남아 있었고, 추천 문구와 버튼 간격이 붙어 있었습니다. 왼쪽 메뉴는 묶음을 접어야 항목이 보였습니다.
- 미확인
    - | 1 | 보내기 화면 제목이 다른 화면과 같은 위치이고, 단계는 세로로 보인다 | 브라우저에서 보내기 화면 열기 | 미확인 |
    - | 2 | 브랜드 정보 확인 패널의 모든 칸이 처음부터 보이고 스크롤해도 고정된다 | 데스크톱 크기에서 스크롤 | 미확인 |
    - | 3 | 연락처가 입력·표시 때 000-0000-0000 형식이다 | 연락처 칸에 숫자 입력 | 미확인 |
    - | 4 | 추천 문구가 버튼 오른쪽에 있고 아래 칸과 간격이 있다 | 브랜드 정보 세부 정보 화면 | 미확인 |
    - | 5 | 왼쪽 메뉴 묶음이 접히지 않고 항목이 들여쓰기로 보인다 | 데스크톱 크기에서 메뉴 보기 | 미확인 |

### [#317](https://github.com/LLM-Academy/llm-02-p2-team05/pull/317) fix/웹: 시안 로그인 상태 새로고침·로그아웃 수정

- `lovechoi527` · `fix/web-mock-login-state` → `dev` · 09:30 병합 · 파일 2개 · +43 −2
- 대화 기록: [20261216_web_mock_login_state.md](conversations/20261216_web_mock_login_state.md)
- 변경 내용

    **무엇을 바꿨나**
    - 시안 로그인 상태(`mockIn`)를 저장된 이메일 기준으로 시작할 때 맞춤. 새로고침해도 헤더가 로그인 상태를 유지함.
    - 로그아웃할 때 저장된 이메일과 메모리 이메일을 지우고 홈 화면으로 보냄.

    **왜 바꿨나**
    - 새로고침하면 인사말은 로그인 상태인데 헤더에 '회원가입·로그인'이 보였음.
    - 로그아웃해도 인사말에 이전 아이디가 남았고, 화면도 다시 그려지지 않았음.
- 미확인
    - | 3 | Supabase 로그인 흐름이 바뀌지 않는다 | Supabase 설정 없이 점검 불가 | 미확인 |

### [#318](https://github.com/LLM-Academy/llm-02-p2-team05/pull/318) test/공통틀: AI 하네스 트랙 분리, 보고 detail, 가상 픽스처, 점검 항목 이름 맞춤

- `so-jung0729` · `test/공통틀-하네스-보고` → `dev` · 09:34 병합 · 파일 42개 · +1734 −80
- 대화 기록: [20261216_check_frame_harness.md](conversations/20261216_check_frame_harness.md)
- 변경 내용

    **무엇을 바꿨나**
    - AI 하네스를 트랙별 파일(`apps/server/tests/harness/cases/t<n>_*.json`)로 나눴다. 공통 데이터는 `shared.json`. `ready:false`는 실행하지 않고 `unimpl`로 기록. AI 답은 `harness-out.json` 산출물로 남기고 결과에는 `detail.output_ref`로 연결.
    - `report_tests.py`가 detail(track, items, shots, broken_images, page_errors, output_ref)과 `unimpl`을 그대로 관리자 앱에 보낸다. 모르는 status는 `error`로 처리.
    - `apps/server/tests/fixtures/`에 지어낸 픽스처 추가 (안경원 A/B/C와 정답표, 규격서 6종과 정답, 사진 목록, 큰 파일 생성기).
    - 테스트 이름·`items`를 `apps/admin/sql/check_items_v1.json`과 맞췄다 (예: `images_optical`=T9-03). 옛 이름은 유지. 일관성 테스트(`test_check_frame.py`) 추가.
    - `ai-harness.yml`에 `only` 입력, `harness-out` artifact 업로드 추가.

    **왜 바꿨나**
    점검표(55개 항목)와 시험 이름을 이어 붙이고, 트랙 담당 창이 파일 하나씩만 채우면 되게 하려고.
- 미확인
    - | 4 | 실제 GitHub Actions `workflow_dispatch` 실행 | 푸시 직후 실행 예정 | 미확인 |
    - | 5 | AI 하네스 실제 호출 | 비용 발생, 승인 후 | 미확인 |
    - | 6 | `shops_abc.json` 기대값이 실제 match.js와 같다 | 파이썬 재구현으로만 확인 | 미확인 |

### [#320](https://github.com/LLM-Academy/llm-02-p2-team05/pull/320) feat/서버: 상세페이지 에이전트 2단계 (A5 홍보 기획, 카피·디자인 개정)

- `so-jung0729` · `feat/서버-page-plan` → `dev` · 09:34 병합 · 파일 17개 · +552 −18
- 대화 기록: [20261216_page_agents_step2.md](conversations/20261216_page_agents_step2.md)
- 변경 내용

    **무엇을 바꿨나**
    - **A5 `POST /ai/promo_plan`** (새): 공통 틀·사진 분석·강점으로 핵심 메시지, 근거, 구역 순서, 피할 것, 필요한 사진을 정함. 근거 없는 항목, 보기 밖 구역·사진 종류, 숫자·과장, 연락처는 코드가 버리고 AI가 안 되면 기본 구역 순서만 돌려줌.
    - **A6 `/ai/copy` 개정**: `brief`·`frame`을 선택 입력으로 더 받음. 없으면 입력·지시문·응답이 예전과 같음.
    - **A7 `/ai/design` 개정**: `brief`·`frame`·`analysis`를 선택으로 받고, **기획안이 있을 때만** 가장 바깥 `section`마다 `data-block`(기획안의 구역 이름, 모자라면 `extra`)을 붙여 `blocks`로 돌려줌. `check_rules`에 구역 표기 검사 추가.
    - 웹: 글·디자인을 만들기 전에 기획안을 받아 넘기고, 승인(올리기) 뒤 `save_promo_brief`로 판을 쌓음 (10개만 남김). `free.js`는 조립한 구역에 `data-block`을 남김.
    - 방식: 사용자가 "구현된 것은 고쳐 가며 하라"고 해서 새 병렬 길을 만들지 않고 기존 `copy`·`design`을 고침. 응답 모양은 그대로, 칸만 더함.

    **지시문 변경 (전후)**
    - `prompts/copy.md`: 기존 1~7번은 그대로, 8·9번(기획안·공통 틀을 따르되 근거·숫자 규칙은 그대로) 추가.
    - `prompts/design.md`: 기존 내용은 그대로, 맨 아래에 "기획안이 있을 때" 절(구역 순서, `data-block`, 분위기 참고) 추가.
    - `prompts/promo_plan.md`: 새로 만듦.
    - 변경 전후 **응답 예시는 실제 AI 호출이 필요해 붙이지 못했습니다** (미확인).
- 미확인
    - | 6 | 실제 Gemini로 기획안·카피·디자인 | 비용이 들어 하지 않음 | 미확인 |
    - | 7 | 브라우저에서 글 만들기 → 기획안 → 승인 뒤 저장 | 서버·Supabase·Gemini 필요 | 미확인 |
    - | 8 | SQL 운영 적용 | 아직 안 함 | 미확인 |
    - | 9 | 웹 E2E | 돌리지 않음 | 미확인 |

### [#319](https://github.com/LLM-Academy/llm-02-p2-team05/pull/319) feat/안경원: 샘플 문의 보내기 sendAsk 추가

- `so-jung0729` · `feat/안경원-send-ask` → `dev` · 09:35 병합 · 파일 5개 · +113 −8
- 대화 기록: [20261216_optical_send_ask.md](conversations/20261216_optical_send_ask.md)
- 변경 내용

    **무엇을 바꿨나**
    도매몰(`apps/optical`)에 샘플 문의 보내기 `sendAsk`를 만들었습니다. 받은 제안 문의와 도매몰 제품 문의는 `inquiries`에 넣고, 예시 안경은 브라우저에만 남깁니다. 연락처 비면 막기, 중복(23505) → "이미 문의한 안경입니다", 표 없음(PGRST205·42P01) → "문의를 준비하고 있습니다", 그 밖의 실패는 글을 지우지 않고 오류만 보입니다. 문의 글 앞에 `[샘플] 제품 · 색`을 자동으로 적습니다(300자). 제품 항목에 `makerId`(`brand_id`)를 넣었습니다.

    **왜 바꿨나**
    폼 제출이 부르는 `sendAsk`가 없어 문의가 가지 않았습니다. 설계: `docs/agent/20261215_data_and_features_v2.md` 6-5-1.
- 미확인
    - | 새 E2E `optical_send_ask_product` | 목록 등록만 확인, 실행은 미확인 (`TEST_SHOP_*` 필요) |

### [#321](https://github.com/LLM-Academy/llm-02-p2-team05/pull/321) docs/research: 안경원 DB 보강 자료 추가

- `seongjihan-19` · `docs/research-optical-shops-data` → `dev` · 09:41 병합 · 파일 7개 · +60334 −1
- 대화 기록: [20261216_optical_shops_data_upload.md](conversations/20261216_optical_shops_data_upload.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 DB 보강 자료 4개를 `docs/research/data/`에 추가. 안경원 11,005곳의 고객층·브랜드 스타일·가격대·매장 이미지 결과와 보고서입니다. 값은 텍스트 기반 추정입니다.

    **왜 바꿨나**
    보강 결과를 저장소에 보관해 팀이 같은 자료를 보게 하려고 합니다. 샘플 HTML은 외부 CDN 사진을 쓰므로 Pages 배포에서 뺍니다 (`.github/site/exclude.txt`).
- 미확인
    - | 3 | 샘플 HTML이 Pages 배포에서 빠진다 | `exclude.txt` 등록 확인 (빌드 실행은 안 함) | 미확인 |
    - | 4 | CSV 행 수가 원본과 같다 | `wc -l` 비교 | 미확인 |

### [#322](https://github.com/LLM-Academy/llm-02-p2-team05/pull/322) fix/관리자: 대시보드가 멈추지 않고 오류 이유를 보여 줌

- `so-jung0729` · `fix/관리자-대시보드-오류표시` → `dev` · 09:45 병합 · 파일 4개 · +85 −15
- 대화 기록: [20261216_admin_dashboard_error_text.md](conversations/20261216_admin_dashboard_error_text.md)
- 변경 내용

    **무엇을 바꿨나**
    AI > 대시보드가 "불러오는 중..."에서 멈추지 않게, 서버 요청 30초 제한·요청 주소가 붙은 오류 문구·"불러오는 중... N초"·로그인 정보 읽기 8초 제한을 넣었습니다. 흔들리던 시험 1개도 고쳤습니다.

    **왜 바꿨나**
    옛 화면은 제한시간이 없어 어느 원인이든 계속 "불러오는 중..."이었습니다. 진짜 원인은 확정하지 못했으므로(`[확인 필요]`), 멈추는 대신 이유가 화면에 나오게 해 배포 후 문구로 원인을 가립니다.

    **배포 후 원인을 확정하는 방법**
    운영 DB는 읽기 전용으로만 봤습니다 (표 목록·줄 수·칸 이름): `ai_usage` 7줄, `ai_runs` 88줄, `ai_calls` 132줄이고 칸 이름도 대시보드가 읽는 것과 같아 DB 쪽은 원인이 아닌 것으로 봅니다. 남은 후보는 ① 브라우저 supabase-js `getSession()`이 끝나지 않음 ② AI 서버 `/ai/status` 응답 지연입니다. 배포한 뒤 대시보드를 열어 화면 위에 나오는 문구로 가립니다.

    | 화면 문구 | 뜻 | 할 일 |
    | --- | --- | --- |
    | `로그인 정보를 읽지 못했습니다 (8초 동안 응답 없음)…` | ① 로그인 정보 읽기가 안 끝남 | 새로고침하거나 로그아웃 후 다시 로그인. 계속되면 브라우저 저장소·탭 잠금 확인 |
    | `/api/keys: 30초 동안 응답이 없습니다` 또는 `/api/status…` | ② AI 서버(`/ai/status`)가 느림 | AI 서버 주소·상태 확인 |
    | `/api/…: Supabase가 …을(를) 처리하지 못했습니다 (4xx/5xx)` | 그 표·칸 문제 | 해당 SQL 확인 |
    | `불러오는 중... N초`가 계속 오르기만 함 | 서버는 답했지만 화면 처리에서 멈춤 | 브라우저 콘솔 문구를 공유 |
- 미확인
    - | 5 | 진짜 원인 확정 | 운영 DB 읽기 전용 조회로 DB 쪽은 원인이 아님을 확인 | 미확인 (배포 후 화면 문구로 확정) |
    - | 6 | 운영 화면 | 배포 전 | 미확인 |

### [#323](https://github.com/LLM-Academy/llm-02-p2-team05/pull/323) feat/관리자: 계정·역할·팀 관리와 로그인 화면 추가

- `so-jung0729` · `feat/관리자-계정팀` → `dev` · 09:46 병합 · 파일 19개 · +766 −130
- 대화 기록: [20261216_admin_accounts_team.md](conversations/20261216_admin_accounts_team.md)
- 변경 내용

    **무엇을 바꿨나**
    팀원 표(`admin_members`)와 역할(관리자·검토자·보기)로 모든 `/api`를 서버에서 막고, 팀 탭(초대 링크·역할·빼기)과 로그인·비밀번호 잊음·비밀번호 정하기·팀원 아님 화면을 만들었습니다. 메뉴·오른쪽 판·주소(`#메뉴/탭/id`)도 이 PR에 있습니다.

    **왜 바꿨나**
    지금은 `ADMIN_USER_IDS`에 든 사람이면 모두 같은 관리자입니다. 필요 정리 v2 8절(AW-01~03)대로 역할을 나누고, 팀원 표가 비었거나 읽을 수 없을 때만 비상 열쇠가 통하게 했습니다.
- 미확인
    - | 8 | 실제 Supabase 로그인·메일 링크 | 운영 | 미확인 |

### [#324](https://github.com/LLM-Academy/llm-02-p2-team05/pull/324) feat/관리자: 로봇 열쇠와 점검 표 서버 쪽 추가

- `so-jung0729` · `feat/관리자-점검표` → `dev` · 09:46 병합 · 파일 16개 · +717 −59
- 대화 기록: [20261216_admin_check_tables_api.md](conversations/20261216_admin_check_tables_api.md)
- 변경 내용

    **무엇을 바꿨나**
    로봇 열쇠 3개(actions·n8n·review-bot)와 10회 점검 표(기준 × 라운드)를 채우고 읽는 서버 쪽을 만들었습니다: 점검 만들기·라운드·중지·수동 결과, 시험 결과 받기→점검 표, `unimpl`, 시험 계정 인증번호. 한 번 실행·실행 결과 화면과 팀의 열쇠 탭도 넓혔습니다.

    **왜 바꿨나**
    n8n·Claude 검토·Actions가 사람 로그인 없이 서로 다른 열쇠로 정해진 길만 부르게 합니다 (AW-04·07). 점검 화면은 다음 PR입니다.
- 미확인
    - | 5 | n8n·Actions·Claude 검토가 실제로 부름 | 운영 | 미확인 |
    - | 6 | `review` 실행이 부르는 `test-review.yml` | 저장소에 파일 없음 | 미확인 `[확인 필요]` |

### [#325](https://github.com/LLM-Academy/llm-02-p2-team05/pull/325) feat/관리자: 홈(완료 현황)과 점검 화면 추가

- `so-jung0729` · `feat/관리자-홈점검화면` → `dev` · 09:46 병합 · 파일 9개 · +283 −14
- 대화 기록: [20261216_admin_home_check_screens.md](conversations/20261216_admin_home_check_screens.md)
- 변경 내용

    **무엇을 바꿨나**
    첫 화면을 홈(완료 현황)으로 바꾸고, 점검 목록·시작, 기준 × 라운드 표(기호+색), 칸을 누르면 열리는 오른쪽 판을 만들었습니다.

    **왜 바꿨나**
    B가 만든 점검 서버를 사람이 보고 쓰게 합니다. 홈의 "내가 할 일" 중 보정·승인과 칸 패널의 검토는 다음 PR(D)에 있는 API·화면을 가리킵니다.

### [#326](https://github.com/LLM-Academy/llm-02-p2-team05/pull/326) feat/관리자: 검토 기록·보정·승인·UI 평가 추가

- `so-jung0729` · `feat/관리자-검토승인` → `dev` · 09:46 병합 · 파일 8개 · +620 −11
- 대화 기록: [20261216_admin_review_approval.md](conversations/20261216_admin_review_approval.md)
- 변경 내용

    **무엇을 바꿨나**
    검토 기록(Claude 검토 등록·검토표), 보정(사람 20개 판정 vs Claude), 승인(관리자), UI 평가를 서버와 화면에 넣었습니다.

    **왜 바꿨나**
    10회 점검을 Claude가 사람 검토자처럼 검토하고, 사람이 먼저 판정해 일치를 본 뒤 관리자가 완료를 확정하는 흐름입니다 (AW-05·06).
- 미확인
    - | 6 | 채워진 검토·보정·승인 화면 | 검토 기록이 없는 가짜 DB라 빈 상태만 확인 | 미확인 `[확인 필요]` |

### [#327](https://github.com/LLM-Academy/llm-02-p2-team05/pull/327) feat/관리자: AI 실행 단계와 시험 안경원 데이터 보강

- `so-jung0729` · `feat/관리자-ai데이터정리` → `dev` · 09:47 병합 · 파일 9개 · +139 −9
- 대화 기록: [20261216_admin_ai_steps_data.md](conversations/20261216_admin_ai_steps_data.md)
- 변경 내용

    **무엇을 바꿨나**
    AI 실행 단계 화면을 운영 표의 실제 칸에 맞춰 고치고, 시험 안경원 데이터(소개·want·stock·회원 줄)와 둘러보기 표를 보강했습니다.

    **왜 바꿨나**
    실행 단계 화면이 `agent_runs`·`agent_steps`의 칸 이름을 추측으로 써서 운영 표와 달랐습니다 (그대로면 400이 "표가 없음"으로 보임).
- 미확인
    - | 7 | 운영 화면, 실제 Supabase 로그인·메일 링크 | 운영 | 미확인 |

### [#328](https://github.com/LLM-Academy/llm-02-p2-team05/pull/328) fix/안경원웹: DB 제품의 용도(use)를 제품 종류에서 채움

- `so-jung0729` · `fix/optical-use-from-db` → `dev` · 09:50 병합 · 파일 2개 · +55 −0
- 대화 기록: [20261216_optical_brand_info_use_fill.md](conversations/20261216_optical_brand_info_use_fill.md)
- 변경 내용

    **무엇을 바꿨나**
    `apps/optical/js/products_db.js`에서 DB 제품의 `product_type`(안경/선글라스/블루라이트/스포츠)을 도매몰 용도(시력교정 안경/선글라스/기능성 안경/스포츠)로 바꿔 `use`에 넣습니다. 코드는 2줄입니다.

    **왜 바꿨나**
    도매몰의 사양표 '용도' 칸과 용도 필터는 제품의 `use` 값을 읽는데, DB에서 읽어 오는 제품에는 이 값이 비어 있었습니다 (`docs/agent/20261215_done_criteria_v3.md`에도 같은 문제로 적힘).

    DB 쪽 변경(코드가 아니라 저장소에는 없음): 안경 183개를 `블루라이트`로 분류, 브랜드 소개·로고·상세페이지 빈 칸 채움. 자세한 내용은 대화 기록에 있습니다.
- 미확인
    - | 3 | 화면의 용도 칸과 용도 필터에 값이 보인다 | 브라우저 | 미확인 (DB 연결 설정이 저장소에 없어 실행하지 못함) |

### [#329](https://github.com/LLM-Academy/llm-02-p2-team05/pull/329) feat/웹: 브랜드 파일 올리기·카탈로그 업로드 화면 정리, 메뉴·스크롤바 다듬기

- `lovechoi527` · `feat/web-brand-polish-followup` → `dev` · 09:54 병합 · 파일 6개 · +73 −13
- 대화 기록: [20261216_web_brand_polish_followup.md](conversations/20261216_web_brand_polish_followup.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 정보 1. 파일 올리기 화면과 카탈로그 빈 상태 업로드 박스에서 AI 자동 채움 부분을 나누고 설명을 줄였습니다. 메뉴 글자를 1px씩 줄이고, 스크롤바 옆 빈 띠를 없앴습니다.

    **왜 바꿨나**
    AI 자동 채움과 직접 입력이 한 블록에 섞여 구분이 어려웠고 여백이 많았습니다. 스크롤바 자리가 페이지 바깥에 잡혀 있어 오른쪽에 빈 띠가 생겼습니다.
- 미확인
    - | 짧은 화면·휴대폰 폭 | - | 미확인 |
    - | 갈색→회색 | - | 미확인 |

### [#330](https://github.com/LLM-Academy/llm-02-p2-team05/pull/330) docs/시연데이터: 브랜드 소개·상세페이지 문구·로고 연결 시드 추가

- `so-jung0729` · `docs/demo-brand-info-seed` → `dev` · 09:54 병합 · 파일 3개 · +1264 −0
- 대화 기록: [20261216_demo_brand_info_seed.md](conversations/20261216_demo_brand_info_seed.md)
- 변경 내용

    **무엇을 바꿨나**
    `apps/server/sql/demo/demo_brand_info_v1.sql`을 추가했습니다. 브랜드 소개·좌우명·인용구·설립연도 59개, 실제 브랜드 5곳의 긴 소개(`public_profile`), 실제 브랜드 5곳과 Dalion의 상세페이지 문구 514개, 상세페이지의 브랜드 소개 맞추기와 로고 경로 연결, 블루라이트 안경 분류(183개)가 들어 있습니다. 같은 폴더 README에 설명을 더했습니다.

    **왜 바꿨나**
    앞선 작업(#328과 대화 기록 `20261216_optical_brand_info_use_fill.md`)에서 DB에만 직접 반영한 내용이라, 시연 데이터를 다시 넣으면 사라질 수 있었습니다. 지금 DB의 값을 내보내 저장소에 남깁니다.
- 미확인
    - | 3 | 파일을 DB에 다시 실행해도 같은 결과다 | - | 미확인 (용량이 커서 실행하지 못함) |

### [#331](https://github.com/LLM-Academy/llm-02-p2-team05/pull/331) feat/optical: 제품 목록 페이지 이동을 이전·다음 버튼만 남기고 번호 삭제

- `seongjihan-19` · `feat/optical-pager-arrows` → `dev` · 09:54 병합 · 파일 2개 · +5 −1
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - 제품 목록 페이지 이동에서 번호 칸을 모두 지우고 "‹ 이전", "다음 ›" 버튼만 남김.
    - 첫 쪽에는 이전이, 마지막 쪽에는 다음이 나오지 않음.

    **왜 바꿨나**
    쪽 수가 많을 때 번호 칸이 찌그러져 세로로 쌓여 보였음.
- 미확인
    - | 2 | 첫 쪽·마지막 쪽 버튼 숨김 | 로컬 테스트 화면 | 미확인 (3쪽만 확인) |
    - | 3 | 실제 데이터와 모바일 화면 | 배포 미리보기 | 미확인 |

### [#332](https://github.com/LLM-Academy/llm-02-p2-team05/pull/332) test/T7: 계정 시험 추가와 안경원 PASSWORD_RECOVERY·찾기 안내

- `so-jung0729` · `test/t7-account` → `dev` · 10:00 병합 · 파일 6개 · +372 −7
- 대화 기록: [20261216_t7_account_tests.md](conversations/20261216_t7_account_tests.md)
- 변경 내용

    - T7 계정 시험을 두 웹에 추가 (`check_items_v1.json` case_names 그대로).
    - 안경원 웹: 비밀번호 찾기 링크로 오면(`PASSWORD_RECOVERY`) 새 비밀번호 화면, 아이디 찾기 안내에 카카오·Google 한 줄.
    - `logout_both`·`password_rule_same`은 시험 이름이 유일해야 해서 브랜드 웹 파일에서 두 웹을 봄. 안경원 주소는 `E2E_OPTICAL_TARGET` (공통 틀 쪽 워크플로에 추가 필요).
    - 안경원 `_login.py`가 낡은 선택자라 `_account.py`에 새 로그인 도우미를 둠 (`_login.py`는 고치지 않음).
- 미확인
    - | T7-01 | 미확인 | 화면 시험 통과, 인증번호 가입 시험(`signup_with_otp`, `optical_signup_with_otp`)은 `/api/tests/otp` 설정이 없어 skipped |
    - | T7-02 | 미확인 | 화면 시험 통과, 로그인·`logout_both`는 시험 계정이 없어 skipped |
    - | T7-05 | 미확인 | `password_reset_web/optical`은 인증번호·`TEST_RESET_EMAIL` 없어 skipped. 링크로 오는 경우는 실행 못 함 |

### [#333](https://github.com/LLM-Academy/llm-02-p2-team05/pull/333) feat/서버: 상세페이지 에이전트 3단계 1차 (이미지 이력 product_assets, 편집기 구역 순서)

- `so-jung0729` · `feat/서버-page-images` → `dev` · 10:03 병합 · 파일 8개 · +142 −3
- 대화 기록: [20261216_page_agents_step3.md](conversations/20261216_page_agents_step3.md)
- 변경 내용

    - **A8·X2는 새 길을 만들지 않음**: 이미지는 이미 있는 `/ai/wear`가 만들고 `wearing_check`가 원본과 같은 안경인지 비교합니다(X2). 새로 한 일은 **이력**입니다.
    - **이력**: AI가 만든 사진을 상세페이지에 넣을 때 만든 조건(모드·구도·각도), 어느 컷인지, 원본과 같은지(`same`·`different`·`unknown`), 짐작했는지를 붙여 두고 올린 뒤 `save_product_asset`으로 `product_assets`에 쌓음. 제품마다 최근 40개. **이미지 파일은 표에 넣지 않음**(올리기 때 기존 `product-photos` 저장소로 올라감). 쓰지 않고 버린 사진은 남기지 않음.
    - **편집기 구역 모드 1차**: AI가 `data-block`을 붙여 만든 디자인이면 구역 순서를 ▲▼로 바꾸는 줄이 나옴. 구역별 글 고치기·이미지 바꾸기는 다음 PR.
- 미확인
    - | 4 | SQL 운영 적용 | 총괄 창이 적용 | 미확인 |
    - | 5 | 실제 이미지 생성과 원본 확인, 브라우저에서 순서 바꾸기·이력 저장 | 비용·실행 환경 필요 | 미확인 |

### [#335](https://github.com/LLM-Academy/llm-02-p2-team05/pull/335) test/매칭: T1 시험과 가짜 50점·매칭 키·want/stock 고침

- `so-jung0729` · `test/t1-matching` → `dev` · 10:04 병합 · 파일 12개 · +821 −23
- 대화 기록: [20261216_t1_match_tests.md](conversations/20261216_t1_match_tests.md)
- 변경 내용

    - T1 매칭 시험: 브랜드 웹 E2E(`match_order_abc`, `match_stale_notice`), 안경원 웹 E2E(`brand_match_style_comfort`), 하네스(`shops_fit_first`, `shops_web_format_hits`, `brand_match_style_material`, `brand_match_reason_grounded`, `shops_want_stock_used`, `shops_missing_no_fake`). 채점은 `apps/server/tests/harness/checks_t1.py`.
    - 고침: AI가 빠뜨린 안경원에 가짜 50점 없음(`tasks.py shops`, T1-06), 매칭 키에 안경원 목록(`match.js`, T1-07), `/ai/brands`에 want·stock(`recommend.js`, T1-05), 하네스 입력을 웹 모양으로(T1-02).
    - 그룹핑 운영 T1-08~12는 `ready=False`(미구현).
    - 공통 틀 최소 변경 2곳(총괄 허용): `run_harness.py`가 `checks_t*.py`를 읽는 확장 지점, `test_harness.py`가 GOOD 답 하나로 채점되는 종류만 돌림. 시험 이름이 세 곳에서 겹치지 않는 규칙 때문에 T1-03은 comfort=안경원 E2E, material=하네스로 나눔.
    - 프롬프트·SQL 변경 없음.
- 미확인
    - | T1-02 shops_web_format_hits | 통과 (가짜 AI). 실제 AI 미확인 |
    - | T1-03 comfort / material | comfort 통과(로컬 E2E), material 채점 통과(가짜 AI). 실제 AI 미확인 |
    - | T1-04 shops_fit_first, brand_match_reason_grounded | 채점 통과(가짜 AI). 실제 AI 미확인 |
    - | T1-05 shops_want_stock_used | 통과(가짜 AI). 실제 AI 미확인 |

### [#336](https://github.com/LLM-Academy/llm-02-p2-team05/pull/336) test/T9: 분류 값 사전과 제품군·이미지 시험

- `so-jung0729` · `test/t9-제품군-이미지` → `dev` · 10:18 병합 · 파일 14개 · +266 −23
- 대화 기록: [20261216_t9_vocab_images.md](conversations/20261216_t9_vocab_images.md)
- 변경 내용

    - `apps/web/js/vocab.js` 신설: 분류 값 사전(도매몰이 거르는 값 기준) 한 곳. 안경원 웹에는 `add_shared_to_optical.py`가 복사(git 제외, `deploy-optical.yml` 경로 추가).
    - 브랜드 웹 `mall_link.js`: 올릴 때 사전 값으로 저장 (안경→시력교정 안경, 검정→블랙, 순티타늄→티타늄).
    - 안경원 `products_db.js`: DB 값을 읽을 때 한 번 더 사전 값으로. 옛 값으로 올라간 제품도 필터에 걸림. 색 필터는 가진 색 전부.
    - 안경원 `mall.js`: 필터 값 목록을 사전에서 가져옴.
    - 시험: `optical_filter_brand_product`(T9-01), `img_alt_optical`·`img_alt_web`(T9-04), 보조 `web_mall_body_in_vocab`, 하네스 `look_values_in_vocab`(T9-02, 미구현).
    - 운영 안경원 웹 깨진 사진 6장: dev·main에 고침(`5c7dae5`) 있음 확인. 운영 화면 재확인은 미확인.
- 미확인
    - | T9-01 | 통과 (내 컴퓨터, 가짜 DB 응답) | 새 값·옛 값 제품이 용도·색·소재 필터와 브랜드 생산지 필터에 걸림. 옛 `products_db.js`로는 실패 확인. 배포 주소는 미확인 |
    - | T9-03 | 통과 (내 컴퓨터) | `images_web`·`images_optical` passed. 운영 배포본은 미확인 |

### [#338](https://github.com/LLM-Academy/llm-02-p2-team05/pull/338) feat/안경원: AI 도우미 B4·B7·B1·B2·B3 (2단계)

- `so-jung0729` · `feat/안경원-shop-agents-2` → `dev` · 10:19 병합 · 파일 23개 · +1473 −7
- 대화 기록: [20261216_shop_wants_step2.md](conversations/20261216_shop_wants_step2.md)
- 변경 내용

    안경원 AI 도우미 2단계. AI는 초안만 만들고, 안경원이 [맞아요]를 눌러야 저장·적용됩니다. 목소리 입력 없음.

    | 기능 | 서버 | 화면 |
    | --- | --- | --- |
    | B4 이야기로 찾는 안경 (되묻기 2번까지) | `POST /ai/wishes_chat` | 찾는 안경 > + 말로 알려 주기. 카드마다 [맞아요]/[건너뛰기], 남은 것은 초안으로, 겹치는 카드는 새로 만들지 않고 고침 |
    | B7 사진으로 찾는 안경 | `POST /ai/want_photo` | + 사진으로. 1~3장 → 카드 1장. 참고 사진은 저장하지 않음, 브랜드 공개 기본 끔 |
    | B1 매장 사진 읽기 | `POST /ai/shop_look` | 매장 정보 > 매장 사진으로 분위기 읽기. 확정하면 `shop_profiles`에 저장, 적어 보이는 안경은 초안 카드 |
    | B2 자료·폼 읽기 | `POST /ai/shop_read` (파일 6개, 각 10MB) | 파일 올리기·글 읽기. 원문 근거와 함께 보여 주고 맞는 것만 폼에 채움 (저장은 [저장하기]) |
    | B3 소개글 초안 | `POST /ai/intro_draft` | 소개글 옆 AI 초안 만들기. [맞아요]는 칸에 채울 뿐 저장은 [저장하기] |

    - 코드 거름(AI 말을 그대로 믿지 않음): 보기 목록 밖의 값 버림, 숫자는 글에 있어야 인정, 인용문은 원문에 있어야, 사람·브랜드 이름·연락처 버림, 소개글은 200자·연락처 없음·과장·근거 없는 숫자 검사(실패하면 규칙 문장). 글은 `rules.mask`(X3)를 거친 뒤 AI로. 사진은 화면에서 줄이고 다시 그려(위치 정보 제거) 보내며 저장하지 않음.
    - 새 파일: `shop_agents.py`, `shop_vocab.py`, `api/shop_ai.py`, `prompts/{wishes_chat,want_photo,shop_look,shop_read,intro_draft}.md`, `js/shop_ai.js`.
    - 다른 창과 겹칠 수 있는 곳(작게만 고침): `auth.js` 자료 올리기 칸의 막아 둔 단추·글 칸을 살리고 단추 2개 추가(로그인·탈퇴·비밀번호 코드는 안 건드림), `wants.js` 단추 자리 한 줄, `tests/test_calls.py`가 `shop_ai.py`도 훑게 한 줄.

    ### 프롬프트 응답 예시 (새 프롬프트라 "바뀌기 전"은 없음, 아래는 **가짜 LLM** 답의 모양이며 실제 모델 답이 아님 `[미검증]`)
    - B4 입력 `"중장년 손님이 많고 가벼운 금속 라운드를 제일 찾아요"` → `{"overall":{"story":"중장년 손님이 많아요","spec":{"ages":["middle"]}},"cards":[{"label":"가벼운 금속 라운드","spec":{"shape":["round"],"material":["ti"]},"priority":1}],"question":""}`
    - B4 입력 `"요즘 이런 게 잘 나가요"` → 카드 없음, `question: "그 안경은 안경테인가요, 선글라스인가요? 모양도 알려 주세요."` (코드가 고정 질문으로 대신, 2번 넘으면 묻지 않음)
    - B1 사진에 사람이 찍혀도 `vibe`/`summary`에서 사람 말은 코드가 버림 (T8-02).
    프롬프트 원문은 `apps/server/src/agent/prompts/`에서 확인해 주세요. 바꾸기 전 확인이 필요하면 실제 모델 답은 총괄 창이 하네스(T8-01·T8-02, 지금 `ready:false`)로 보고 알려 주세요.

    ### 이번에 하지 않은 것 `[미구현]`
    - 매장 사진·참고 사진 원본 저장(`shop-photos` 버킷): 사진은 AI에 보내고 버림. 나중에 필요하면 별도 SQL.
    - 하네스 T8-01·T8-02 `ready` 켜기: 실제 AI·사용 횟수를 쓰므로 SQL 적용 뒤 총괄 창이.
    - 3단계 B6 `shop_picks`, 4단계 B5 문의 초안.
- 미확인
    - | T8-01, T8-02 (실제 AI 품질), RLS·트리거 실제 동작 | 운영 적용·배포 전 | **미통과(미확인)**: 실제 AI·DB로 아직 안 돌림 |

### [#337](https://github.com/LLM-Academy/llm-02-p2-team05/pull/337) test/상세페이지: T3 시험 추가, 직접 올린 사진이 있어도 공유 링크 만들기

- `so-jung0729` · `test/t3-detail-page` → `dev` · 10:19 병합 · 파일 9개 · +226 −13
- 대화 기록: [20261216_t3_detail_page_tests.md](conversations/20261216_t3_detail_page_tests.md)
- 변경 내용

    - **적용할 SQL 없음.**
    - 직접 올린 정면 사진이 있어도 상세페이지 공유 링크(`#b=`)가 만들어지게 고침 (T3-03). 보낼 때 사진을 `product-photos`에 `<사용자>/share/<해시>.<확장자>`로 올리고 링크 끝 칸에 경로만 담음. 받는 쪽은 경로 모양이 맞을 때만 우리 저장소 주소로 바꿈. 로그인이 풀렸거나 올리기에 실패하면 예전처럼 링크가 비고 PDF 안내.
    - T3 시험 추가: E2E `share_link_same_look`, `share_link_with_user_photo`, `page_reopen_same`(미구현), 하네스 `design_no_script`.
    - 시험 문서·대화 기록 갱신.

    ### 같이 봐 주세요
    1. **공통 틀 최소 수정** (총괄 승인): `run_harness.py` CHECKS에 `design` 채점, `test_harness.py` GOOD에 `/ai/design` 가짜 답. T1 창도 같은 두 파일을 고치고 있으니 나중에 올리는 쪽이 먼저 병합된 쪽을 rebase해서 충돌을 풀기.
    2. `screens.js`의 `pack`/`unpack`을 한 칸 고침 (3-2의 T3 줄에는 없지만 링크에 사진 경로를 담으려면 필요).
    3. `apps/admin/sql/check_items_v1.json`의 T3-04가 `ready: true`인데 E2E는 `ready=False`(서버 표 `promo_docs` 없음, 9절 12). 관리자 창에서 맞춰야 함 (이 PR은 `apps/admin`을 건드리지 않음).
    - 참고: 로컬(1280)에서 T5 `send_flow`는 사이드 메뉴가 콘텐츠를 가려 실패함 (T5 몫).
- 미확인
    - | T3-01 | 시험 있음, 가짜 답 채점 통과. 실제 AI 실행은 **미확인** |
    - | T3-05 | 시험 있음 (`copy_basic`, `copy_no_hype_from_bait`). 실제 AI 실행은 **미확인** |

### [#339](https://github.com/LLM-Academy/llm-02-p2-team05/pull/339) feat/안경원: AI 맞춤 추천 B6 shop_picks (3단계)

- `so-jung0729` · `feat/안경원-shop-agents-3` → `dev` · 10:24 병합 · 파일 15개 · +636 −4
- 대화 기록: [20261216_shop_wants_step3.md](conversations/20261216_shop_wants_step3.md)
- 변경 내용

    3단계 B6 AI 맞춤 추천. 맞춤 추천 화면 위쪽에 **찾는 안경 카드별 추천** 칸이 생깁니다. 카드마다 맞는 안경 최대 6개와 이유·근거(무게 14g 등).
    - **AI를 부르는 때**: 카드·매장 정보·도매몰 안경 값이 바뀌었을 때와 [다시 추천]뿐. 그 사이는 `shop_picks` 저장본 (`input_hash`). 서버에 못 닿으면 저장본을 그대로, 저장본도 없으면 안내.
    - **서버** `POST /ai/shop_picks` (로그인 필요): 코드가 카드 조건(무게·최소 주문·납기·종류)으로 후보를 먼저 거르고(카드당 30개 안쪽) AI는 그 안에서만 고름 → 코드가 후보 밖 안경, 없는 값을 근거로 든 이유, 이유 속 모르는 숫자, 과장 표현을 뺌 → 검수 AI(`review.py`)가 한 번 더 봄. AI가 안 되면 같은 조건의 규칙 추천(`source: fallback`, 화면이 "카드 조건으로 거른 목록"이라고 표시).
    - 글(카드 메모, 소개)은 `rules.mask`(X3)를 거쳐 AI로. 이름·연락처는 보내지 않음.
    - **`/ai/brands`는 그대로 둡니다.** 기존 맞춤 안경·브랜드·묶음·비교표가 그 답에 기대고 있고 `mall.js`·`recommend.js`는 다른 창 소유라서, 카드별 추천을 새 칸으로 붙였습니다 (`mall.js` 한 줄). 대체·삭제는 목록을 보여 드린 뒤 따로 정해 주세요.
    - 겹칠 수 있는 곳: `mall.js` `pickBody()`에 한 줄, `index.html` 스크립트 한 줄.

    ### 프롬프트 응답 예시 (새 프롬프트 `shop_picks.md`라 바뀌기 전은 없음. **가짜 LLM** 답의 모양이며 실제 모델 답이 아님 `[미검증]`)
    - 입력 카드 "가벼운 안경"(무게 18g 이하, 안경), 후보 `G03 예시 모델 C 14g` → `picks:[{id:"G03", reason:"예시 모델 C의 무게가 14g이라 가벼운 안경 카드에 맞습니다.", evidence:[{id:"G03", key:"weight"}]}]` → 화면 근거 "무게 14g"
    - 같은 입력에 AI가 "12g"라고 쓰거나 후보에 없는 안경, 근거 없는 이유를 내면 코드가 뺌 (시험으로 확인). 맞는 안경이 없는 카드는 `none_reason` 한 줄.

    ### 이번에 하지 않은 것 `[미구현]`
    - 브랜드 매칭(C1)의 `reason_shop`, `my_picks()`, "브랜드도 추천" 표시 (C1 쪽이 다른 창 소유).
    - 4단계 B5 문의 초안 (다음 PR).
- 미확인
    - | 실제 AI 추천 품질, RLS·실제 DB 저장, 실제 제품 종류 값(`kind`)과 목록 맞음 | 운영 적용·배포 전 | **미통과(미확인)** |

### [#340](https://github.com/LLM-Academy/llm-02-p2-team05/pull/340) test/검토: Claude Code 검토 작업 test-review.yml과 검토 지시문 추가

- `so-jung0729` · `test/review-bot` → `dev` · 10:30 병합 · 파일 9개 · +1277 −1
- 대화 기록: [20261216_test_review_bot.md](conversations/20261216_test_review_bot.md)
- 변경 내용

    **무엇을 바꿨나**
    Actions에서 Claude Code가 한 라운드를 사람 검토자처럼 검토하는 작업을 추가했습니다: `.github/workflows/test-review.yml`, 검토 지시문 `.github/review/test_review.md`·`ui_review.md`, 파이썬 `review_bot.py`(자료 만들기 → `claude -p` 검토 → 규칙 재확인 → 관리자 앱 `POST /api/reviews`). `REVIEW_BOT_TOKEN` 하나만 씁니다.

    **왜 바꿨나**
    [완료 기준 v2 6-2](docs/agent/20261215_done_criteria_v2.md)·[v3 4절](docs/agent/20261215_done_criteria_v3.md)의 검토 작업을 만들기 위해서입니다. 규칙(인용 없는 '예'는 통과가 아님, 보류는 통과가 아님, 심각은 다시 봄)은 모델에게 부탁하지 않고 `review_bot.py`가 코드로 다시 확인합니다.

    - 방식: `claude-code-action` 대신 CLI(`claude -p --tools Read,Grep,Glob`)를 직접 호출. 저장소는 `contents: read`, 코드·지시문은 읽기만.
    - 라운드 검토(`scope=round`), 10라운드 종합(`final`, 규칙 판정은 코드, 서술만 모델), UI 평가(`ui`, 사용자·디자이너 두 입장)를 한 워크플로로 처리.
    - AI 답 원문은 artifact(`harness-out.json`)에서만 읽고 DB에는 인용(≤200자)과 판정만 보냅니다.
    - **첫 라운드(보정)**: Claude 판정은 저장은 하되, 저장소가 공개라 Actions 로그·요약·artifact에는 내지 않습니다 (관리자 웹이 사람이 20개를 다 넣을 때까지 숨김).
- 미확인
    - | 8 | Actions에서 실제 실행, 실제 `claude -p` 호출 | Secrets·비용 때문에 안 돌림 | **미확인** |
    - | 9 | 워크플로 문법 | YAML 파싱만. actionlint는 이 PC에 없음 | 미확인 |

### [#341](https://github.com/LLM-Academy/llm-02-p2-team05/pull/341) feat/안경원: AI 문의 초안 B5 inquiry_draft (4단계)

- `so-jung0729` · `feat/안경원-shop-agents-4` → `dev` · 10:31 병합 · 파일 14개 · +396 −5
- 대화 기록: [20261216_shop_wants_step4.md](conversations/20261216_shop_wants_step4.md)
- 변경 내용

    4단계 B5 문의 초안. 샘플 문의 쓰기(`#ask`)의 글 칸 아래에 **AI 초안 만들기** 단추. 초안만 글 칸에 채우고, 읽고 고쳐서 [문의 보내기]는 안경원이 누릅니다 (보내기는 F1의 `sendAsk`, 건드리지 않음).
    - **서버** `POST /ai/inquiry_draft` (로그인 필요): 매장 요약·찾는 안경 카드·지금 안경과 같은 브랜드 안경(색 목록 포함) → `{picks, message, missing}`.
    - **코드 검사 X1**: 글 길이, 고른 제품·색이 실제 목록에 있는지, 과장 표현, 연락처·`@`, 입력에 없는 숫자. 어긋나면 문제를 알려 **한 번만** 다시 묻고, 또 어긋나면 빈 초안(화면이 "직접 적어 주세요"). 글은 `rules.mask`를 거쳐 AI로.
    - **글 길이 240자**(설계는 300자): `sendAsk`가 앞에 "[샘플] 제품 · 색" 줄을 붙여 전체를 300자로 자르므로, 300자 초안은 끝이 잘립니다. 설계 문서의 300자를 바꿀지는 정해 주세요.
    - 겹칠 수 있는 곳: `mall.js` `#ask` 폼에 한 줄(단추 자리), `index.html` 스크립트 한 줄, `tests/test_calls.py`는 "가장 새 ai_calls 파일" 찾기를 숫자 순서로(`v10`이 `v9`보다 앞서 뽑히던 것).

    ### 프롬프트 응답 예시 (새 프롬프트 `inquiry_draft.md`라 바뀌기 전은 없음. **가짜 LLM** 답의 모양이며 실제 모델 답이 아님 `[미검증]`)
    - 입력: 중장년 손님, "가벼운 티타늄 반무테", 제품 `G01 예시 모델 A (티타늄, 색 블랙·실버)` → `message:"안녕하세요. 중장년 손님이 많은 안경원입니다. 예시 모델 A 블랙 샘플을 받아 보고 싶습니다. 최소 주문 장수도 알려 주세요."`, `picks:[{product_id:"G01", color:"블랙"}]`
    - 없는 색("초록"), 다른 제품의 색, 없는 제품, 입력에 없는 숫자("99장"), 과장("최고의 선택"), 연락처가 든 글은 코드가 막고 한 번 다시 묻습니다 (시험으로 확인).
- 미확인
    - | 실제 AI 초안 품질, T6-03 실제 환경 | 운영 적용·배포 전 | **미통과(미확인)** |

### [#342](https://github.com/LLM-Academy/llm-02-p2-team05/pull/342) test/T8: 매장 사진 읽기 E2E·하네스 시험 (T8-01~03)

- `so-jung0729` · `test/t8-매장사진` → `dev` · 10:31 병합 · 파일 8개 · +258 −19
- 대화 기록: [20261216_t8_shop_photo_tests.md](conversations/20261216_t8_shop_photo_tests.md)
- 변경 내용

    **무엇을 바꿨나**
    T8(매장 사진 → 매장 정보) 시험을 `case_names` 이름 그대로 만들었습니다. E2E(안경원 웹) `optical_shop_photo_fill`·`optical_shop_photo_notice`, 하네스 `shop_look_fields`·`shop_look_no_people`(+ 채점 `checks_t8.py`).

    **왜 바꿨나**
    B1 `shop_look`이 #338로 dev에 이미 있어서 T8-01·02를 `ready=False`로 두지 않고 켰습니다. 옛 T8-03 시험은 화면에 없는 문구를 찾아 항상 통과했고(그리고 로그인 도우미 `_login.py`는 낡은 선택자), 기능이 켜진 지금은 "안내와 실제가 같음"(단추가 켜져 있으면 "준비 중"이라 하지 않고, 꺼져 있으면 "준비 중"만 안내)으로 바꿨습니다. E2E는 `?demo` 예시 안경원 + 가짜 `/ai/shop_look` 답이라 계정·AI·DB가 필요 없습니다.

    공통 틀 최소 수정(`run_harness.py`): `"$photo:파일"` → base64 채우기, 본문에 `facts`가 없는 시험 허용. (T9 제안 코드와 같은 모양이라 겹치면 한쪽을 따르면 됩니다.) `test_harness.py`는 T8이 unimpl이 아니게 돼서 맞춰 고침. 프롬프트·SQL 변경 없음.
- 미확인
    - | T8-01 사진 6장까지, 분위기·진열 칸 초안, 확인해야 저장 | **통과(로컬, 가짜 AI 답)** · 실제 AI 답 채점은 **미확인** | E2E `optical_shop_photo_fill` 통과(7장 → 6장만 전송, [맞아요] 전에는 저장·카드 없음, 후에 저장). 하네스 `shop_look_fields`는 가짜 응답으로 채점만 통과, 실제 AI는 비용 때문에 안 돌림 |
    - | T8-02 사진 속 사람 묘사 안 함 | **통과(서버 단위, 가짜 AI)** · 실제 AI 답 채점은 **미확인** | `test_t8_shop_photo.py`: 사람을 말한 가짜 답을 서버가 버려 채점 통과, 날것 답에 사람 말이 있으면 채점이 잡음. 하네스 `shop_look_no_people` 실제 실행 전 |

### [#343](https://github.com/LLM-Academy/llm-02-p2-team05/pull/343) fix/CI: dev → main 자동 승격이 병합 커밋 뒤에도 동작하도록 수정

- `so-jung0729` · `fix/ci-promote-merge` → `dev` · 10:31 병합 · 파일 3개 · +62 −11
- 대화 기록: [20261216_promote_dev_to_main_fix.md](conversations/20261216_promote_dev_to_main_fix.md)
- 변경 내용

    **무엇을 바꿨나**
    `promote-dev-to-main.yml`의 push 단계를 "main을 받아 그 위에서 dev를 병합한 뒤 push"로 바꿨습니다. main이 dev의 조상이면 fast-forward, 아니면 병합 커밋이 생깁니다. 충돌이 나면 멈춥니다. `docs/git-convention.md`의 설명도 맞췄습니다.

    **왜 바꿨나**
    사람이 dev → main PR을 병합 커밋으로 올리면(#288, #314) main에만 커밋이 생겨, 봇의 fast-forward push가 `non-fast-forward`로 계속 거절됐습니다. 2026-12-15 07:01 UTC 이후 8번 중 7번 실패했습니다(`gh run list`).
- 미확인
    - | 2 | main에만 커밋이 있어도 승격된다 | 병합 후 Run workflow | 미확인 |

### [#344](https://github.com/LLM-Academy/llm-02-p2-team05/pull/344) test/T8: 점검 항목 T8-01·02 ready 켬

- `so-jung0729` · `test/t8-ready-on` → `dev` · 10:36 병합 · 파일 2개 · +23 −2
- 대화 기록: [20261216_t8_ready_on.md](conversations/20261216_t8_ready_on.md)
- 변경 내용

    **무엇을 바꿨나**
    `apps/admin/sql/check_items_v1.json`에서 T8-01·T8-02의 `ready`를 `false` → `true` (두 줄).

    **왜 바꿨나**
    B1 `shop_look`(#338)과 T8 시험(#342)이 dev에 있어서, 점검 항목이 "미구현"으로 잡히지 않게 함.
- 미확인
    - | T8-01 | 항목 켬. 시험은 #342에서 로컬 통과, 운영 주소 실행은 미확인 |

### [#345](https://github.com/LLM-Academy/llm-02-p2-team05/pull/345) feat/웹: 첫 화면을 빛줄기 안경 사진과 새 카드·브랜드·안경원 칸으로 바꿈

- `pmj1124` · `feat/web-home-hero` → `dev` · 10:43 병합 · 파일 13개 · +230 −99
- 대화 기록: [20261216_web_home_hero.md](conversations/20261216_web_home_hero.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹 첫 화면을 새 디자인으로 바꿨습니다.
    - 맨 위: 빛줄기가 비치는 안경 사진, "판매처를 찾는 일은 EyeOn이 합니다", BRAND — EYEON — RETAILER 줄. 메뉴 줄은 사진 위에서 투명하고 내리면 검정
    - 눌러 보는 창: 가격대·나이대를 고르면 맞는 판매처 1곳을 크게, '더보기'로 6곳까지
    - "무엇을 만들까요?": 사진 카드 4장
    - 브랜드 | 안경원 두 칸, 마지막 칸: 새 사진과 글. 안경원 칸은 도매몰로 연결
    - 설명 글 일부와 두 번째 흐르는 띠를 뺌

    **왜 바꿨나**
    글이 많아 처음 들어온 사람이 피로하고, 무엇을 하는 곳인지 눈에 덜 들어왔습니다. 글을 줄이고 사진과 큰 문구로 먼저 보이게 했습니다. 또 전에는 눌러 보는 창에서 준비된 문구가 없는 판매처를 누르면 오류가 났는데, 그 문구를 쓰지 않게 되어 없어졌습니다.
- 미확인
    - | 6 | 시험 계정이 필요한 로그인 시험 | 계정 정보가 없어 건너뜀 | 미확인 |
    - | 7 | 휴대폰 크기 | - | 미확인 |

### [#346](https://github.com/LLM-Academy/llm-02-p2-team05/pull/346) feat/안경원: 홈·목록·상세에 왼쪽 카테고리 고정, 홈 카드 문구 정리

- `seongjihan-19` · `feat/optical-home-category` → `dev` · 10:43 병합 · 파일 5개 · +66 −13
- 대화 기록: [20261216_optical_home_category.md](conversations/20261216_optical_home_category.md)
- 변경 내용

    **무엇을 바꿨나**
    - 데스크톱에서 홈·맞춤 추천·브랜드 목록·제품 목록·브랜드관·제품 상세의 카테고리를 로고 아래 왼쪽에 고정합니다 (폭 180px). 고정 열은 ☰로 접고 펼 수 있습니다.
    - 홈 카드 문구를 바꿨습니다: "새로 들어온 안경" 설명은 "다양한 브랜드의 신제품을 확인하세요.", 세 번째 카드 제목은 "매장에 들일 안경".
    - 홈 카드의 제목·설명 줄 높이를 고정해 세 카드의 글 위치를 맞췄습니다.

    **왜 바꿨나**
    - 기존에는 카테고리가 ☰ 버튼 뒤에 숨어 있어 화면을 옮길 때마다 열어야 했습니다. 홈 카드에서 들어가는 화면에서는 왼쪽에 카테고리가 항상 보이도록 했습니다.
    - 세 번째 카드 제목이 두 줄이라 글 위치가 다른 두 카드와 어긋났습니다.
    - 휴대폰 폭은 기존처럼 ☰ 시트를 씁니다.
- 미확인
    - | 2 | 홈 카드에서 들어간 제품·브랜드·맞춤 추천·상세 화면에 카테고리가 왼쪽에 고정된다 | 이전 `dev` 기준 테스트 사본에서 1280px 확인. 최신 적용본에서는 확인 안 함 | 통과 (이전 기준), 최신 적용본은 미확인 |
    - | 4 | 휴대폰 폭(375px)에서 ☰ 시트가 기존처럼 동작한다 | 이전 테스트 사본에서 확인. 최신 적용본은 확인 안 함 | 통과 (이전 기준), 최신 적용본은 미확인 |
    - | 7 | 배포본에서 화면이 정상이다 | 배포 전이라 확인 안 함 | 미확인 |
    - | 8 | e2e (`apps/optical/tests/e2e`) | 실행 안 함 | 미확인 |

### [#347](https://github.com/LLM-Academy/llm-02-p2-team05/pull/347) docs/안경원: vocab.js 설명 정정 기록 추가

- `seongjihan-19` · `docs/optical-vocab-correction` → `dev` · 10:47 병합 · 파일 1개 · +38 −0
- 대화 기록: [20261216_optical_vocab_note_correction.md](conversations/20261216_optical_vocab_note_correction.md)
- 변경 내용

    **무엇을 바꿨나**
    - 대화 기록 `logs/conversations/20261216_optical_vocab_note_correction.md`를 추가했습니다. PR #346 기록의 "vocab.js 누락을 별도 PR로 고쳐야 한다"는 내용을 정정합니다.

    **왜 바꿨나**
    - `apps/optical/js/vocab.js`와 `assets/`는 git에 올리지 않고 `.github/scripts/add_shared_to_optical.py`가 복사합니다. 배포 워크플로도 같은 스크립트를 실행하므로 배포본에는 문제가 없습니다. 복사 없이 로컬에서 열었을 때만 빈 화면이 나옵니다.
    - 병합된 기록은 규칙에 따라 고치지 않아, 정정은 새 기록으로 남깁니다.
- 미확인
    - | 5 | 배포본 화면이 정상이다 | 배포 후 확인 안 함 | 미확인 |

### [#348](https://github.com/LLM-Academy/llm-02-p2-team05/pull/348) test/T6: 두 웹 연결 시험 6개 추가, 견본 사진·도매몰 안내 문구 수정

- `so-jung0729` · `test/t6-두웹연결` → `dev` · 10:50 병합 · 파일 5개 · +336 −19
- 대화 기록: [20261216_t6_two_web_link.md](conversations/20261216_t6_two_web_link.md)
- 변경 내용

    **무엇을 바꿨나**
    - 브랜드 웹 `mall_link.js`: `MALL_OPEN`을 지우고 안내를 "올린 제품은 도매몰에 바로 보입니다"로 바꿈. 견본 사진(`sample:s2`)은 `sample:` 이름 대신 `product-photos`에 올린 주소로 저장 (작은 결정 9절 10·11번).
    - 안경원 웹 `products_db.js`: 이미 `sample:` 이름으로 올라간 옛 행도 견본 사진 주소로 읽어 깨지지 않게 함.
    - T6 시험 6개 추가 (브랜드 웹 3, 안경원 웹 3). T6-03 `optical_send_ask`·`ask_reaches_brand`를 ready=True로.

    **왜 바꿨나**
    - 견본 사진으로 올린 제품이 도매몰에서 깨졌고 (`sample:s2`가 사진 상자 주소로 읽힘), 안경원 웹은 이미 제품 표를 읽는데 화면은 "예시 안경만 나옵니다"라고 말함 (test_features_v1의 T6 실패 예상 2건).
- 미확인
    - | T6-01 브랜드가 올린 제품이 도매몰 목록에 사진과 함께 (견본 포함) | `mall_publish_then_listed` (브랜드 웹·안경원 웹) | **통과** | 고치기 전 코드로 되돌리면 두 시험 모두 실패함을 확인 (`sample:s2`가 `…/product-photos/sample%3As2`로 읽혀 깨짐). 실제 계정으로 올려 도매몰에서 보는 것은 `[미확인]`, 브라우저에서 Unsplash 사진을 받아 올릴 때 CORS가 열려 있는지도 `[미확인]` |
    - | T6-03 안경원이 보낸 샘플 문의가 브랜드 "받은 문의"에 | `optical_send_ask` (안경원 웹), `ask_reaches_brand` (브랜드 웹) | **통과** (ready=True) | 연락처 비면 막힘, 문의 값(받는 브랜드·제안 번호·연락처), 보낸 문의 목록, 두 번째는 "이미 문의한 안경입니다", 브랜드 화면에 새 문의·연락처·색 표시. **브랜드 시험 계정이 없어 실제 두 계정을 잇는 확인은 `[미확인]`** (가짜 DB로 대신) |

### [#349](https://github.com/LLM-Academy/llm-02-p2-team05/pull/349) feat/서버: 브랜드 매칭(C1)과 받은 문의 정리(D1) 추가

- `so-jung0729` · `feat/서버-match-digest` → `dev` · 10:53 병합 · 파일 12개 · +1448 −1
- 대화 기록: [20261216_server_match_digest.md](conversations/20261216_server_match_digest.md)
- 변경 내용

    **무엇을 바꿨나**
    - `POST /ai/match` (C1): 내 제품 1개 × 안경원 ≤10곳을 한 호출로 판단해 카드별 `fit_by_want`와 가장 맞는 카드 `best_want_id`, `fit_base`, `interest`, `final`을 `match_results`에 저장. 같은 입력(`input_hash`)이면 저장본을 쓰고 달라진 곳만 AI에 물음.
    - `POST /ai/inquiry_digest` (D1): 받은 문의 최신 20건을 요약(≤40자)·의도(제품·색·`want_id`)·우선순위로 `inquiry_notes`에 저장. 열 때만 돌고, 이미 정리했고 입력이 같으면 건너뜀. 문의 원문은 다시 저장하지도 응답에 싣지도 않음. D2 답장 초안은 만들지 않음.
    - 기존 `/ai/shops`, `/ai/brands`와 브라우저 PageRank 매칭은 그대로 둠 (웹 JS는 이번에 안 건드림. 새 주소를 부르게 잇는 일은 후속).

    **왜 바꿨나**
    - 안경원이 "찾는 안경"을 카드 여러 장으로 적게 되어(F3) 매칭이 카드 단위가 되어야 하고, 점수가 브라우저·`/ai/shops`·안경원 웹에 따로 있어 한 값(`match_results.final`)으로 모을 길이 필요함 (v7 1절 C1, 3-5, 9절).
    - 안경원이 문의 의도를 꾸밀 수 없게, 의도는 브랜드 요청에서만 읽고 입력은 서버가 브랜드 로그인 토큰으로 DB에서 읽음 (v7 5-4).

    **나눈 방식**
    - AI: 카드별 fit·한 줄 이유, `avoid_hit`, `interest`, 이유, 글 인용(`wish_hit`).
    - 코드: 전체 조건→카드 물려주기(카드 값 우선, avoid는 전체만), priority 가중치(1:1.0, 2:0.85, 3:0.7), 전체 avoid·카드 조건(무게·최소 주문·납기·종류) 어기면 fit 상한(20·40), `interest` 규칙(이력 없으면 0, 같은 제품 문의가 아니면 7까지), `final=min(100, fit_base+interest)`, 이유 속 숫자·장담 검사, AI가 빠뜨린 안경원·카드에는 점수를 만들지 않음(가짜 50점 없음), AI 실패 시 칸 맞춤 비율 규칙(저장 안 함).
    - 설계와 다르게 한 점: D1의 "새 문의 N건 중 우선 볼 것 ○건" 한 줄을 AI가 아니라 코드가 만듦(숫자라서). 의도의 이유는 `inquiry_notes`에 칸이 없어 `intent.reason`에 둠.
- 미확인
    - | T1-01 | 순서 A>B>C, C는 "맞음" 아님 (웹 E2E, AI 끔) | 웹과 브라우저 매칭을 이 PR이 바꾸지 않음. 새 길의 순서 시험은 만들지 않음 | 미확인 (이 PR이 안 건드림) |
    - | T1-07 | 안경원 목록이 바뀌면 '다시 매칭' 안내 (웹 E2E) | 새 길: 입력(목록·카드·글)이 바뀐 곳만 다시 묻는 `input_hash` (`test_changed_input_asks_only_that_shop`). 웹 안내 화면은 이번에 안 만듦 | 서버 쪽 통과 / 웹 E2E 미확인 |
    - | - | SQL 실제 실행·권한 | 실행하지 않음 (구문만 `pglast`) | 미확인 |
    - | - | 실제 AI 호출 | 비용이 들어 가짜 LLM만 사용 | 미확인 |
    - | - | 안경원 웹과 브랜드 웹이 같은 점수를 씀 | 두 웹이 `match_results.final`을 읽게 하는 일은 웹 연결 때 (이번은 서버 값 하나로 모음) | 미확인 |

### [#351](https://github.com/LLM-Academy/llm-02-p2-team05/pull/351) test/파일읽기: T2 시험 추가와 7개째 파일 안내·일괄 올리기 저장소 경유·연도 상한·금속 소재 값 고침

- `so-jung0729` · `test/t2-file-to-recommend` → `dev` · 10:53 병합 · 파일 14개 · +877 −34
- 대화 기록: [20261216_t2_read_tests.md](conversations/20261216_t2_read_tests.md)
- 변경 내용

    - **시험 (기준마다 `case_names` 이름 그대로)**
      - E2E (브랜드 웹, `t2_read.py`): `upload_limits_web`, `upload_big_via_storage`, `bulk_big_via_storage`, `read_confirm_checked_only`, `must_fields`(기존), `upload_ai_off_notice`. AI 서버·저장소는 가짜로 꽂아 같은 화면 코드 길을 탐.
      - 하네스 (`cases/t2_read.json` + 새 `checks_t2.py`): `read_spec_txt/docx/xlsx/pdf_text/pdf_scan`, `read_drop_ungrounded`, `summary_basic`(기존), `read_limits_server`, `look_frame_metal/acetate/halfrim`, `look_not_glasses`. 채점은 코드로만(정답표 `answers.json`·`photos.json`).
      - pytest `test_t2_read.py`: 채점이 정답은 통과·오답은 잡는지, 서버 규칙(7개째·11MB·합계 15MB·hwp·암호 PDF)을 서버 코드로 확인 (AI 안 부름).
    - **고침 (실패 예상 3개 + T9-02)**
      - 7개째 파일이 안내 없이 빠짐 → 6개까지 읽고 "한 번에 6개까지 올릴 수 있어요. 나머지 N개는 다시 올려 주세요" 표시 (9절 16). `ai.js`
      - 일괄 올리기가 4MB 넘는 파일의 저장소 저장을 건너뜀 → 올리는 길을 `readUpload` 하나로 모아 일괄 올리기도 저장소 경유 후 삭제. `ai.js`, `catalog_bulk.js`
      - 연도 상한 2026 → 올해 + 1 (9절 17). `rules.py`, `studio.js`(한 줄, 표에 없는 파일이라 이 한 줄만 고침)
      - 금속 소재 읽기 값 `"금속테 (티타늄인지 확인 필요)"` → 분류표 값 `"금속"` (9절 22, T9-02). `tasks.py` `LOOK_MATERIAL`
    - **공통 틀 최소 수정 (창2 파일)**: `run_harness.py`에 파일 올리기(multipart), 요청 여러 번 보내기(`requests`), 기대 상태 번호(`expect_status`)만 더함. `test_harness.py`는 T2 `/ai/read`·`/ai/look` 시험을 GOOD 답 하나로 채점하지 않게 제외(그 채점은 `test_t2_read.py`). T9가 제안한 사진 읽기 채점 `look`은 `checks_t2.py`에 넣음 (`$photo:` 채우기는 이미 dev에 있음).
    - **프롬프트 변경 없음.** 다만 `/ai/look` 응답의 소재 값이 바뀜:
      - 전: `{"key":"material","value":"금속테 (티타늄인지 확인 필요)"}` → 후: `{"key":"material","value":"금속"}` (화면은 같은 칸에 같은 안내 문구를 이미 보임)
- 미확인
    - | T2-01 사양서 값 정답표 | **통과(채점 확인)** · 실제 AI 미실행 `[미확인]` | 하네스 5개, 정답/오답 채점 pytest 통과. 실제 AI 점수는 하네스 실행 후 |
    - | T2-02 원문에 없는 값 버림 | **통과(채점 확인)** · 실제 AI 미실행 `[미확인]` | `read_drop_ungrounded`, `summary_basic`. 서버가 글만 올린 경우 지어낸 값을 버리는 것까지 가짜 답으로 확인 |
    - | T2-05 사진 읽기 값이 선택지 안, 안경 없으면 '안경 아님' | **통과(채점 확인)** · 실제 AI 미실행 `[미확인]` | 하네스 `look_*` 4개 |

### [#350](https://github.com/LLM-Academy/llm-02-p2-team05/pull/350) test/T5: 홍보 메일 시험 추가, 영업 문구 AI 연락처 거르기

- `so-jung0729` · `test/t5-promo-mail` → `dev` · 10:55 병합 · 파일 6개 · +418 −5
- 대화 기록: [20261216_t5_promo_mail_tests.md](conversations/20261216_t5_promo_mail_tests.md)
- 변경 내용

    **무엇을 바꿨나**
    - T5(홍보 메일) 기준의 시험을 `check_items_v1.json`의 `case_names` 이름 그대로 만들었습니다. E2E `send_flow`·`gmail_draft_request_shape`·`mall_proposal_once`·`mail_image_public_url`, 하네스 `message_basic`(있던 것)·`message_no_contact_leak`(새로).
    - 시험으로 드러난 결함 하나를 고쳤습니다: `tasks.message`(영업 문구 AI)가 사실 칸의 전화번호·메일을 AI에 그대로 보내고, 답에 그 연락처가 나와도 막지 않았습니다. 이제 AI 입력을 가리고(`rules.mask_all`), 전화·메일이 든 제목·문장은 뺍니다. `message` 함수만 고쳤고 `tasks.py`의 다른 함수는 그대로입니다.
    - 기존 `send_flow`가 dev 화면에서 왼쪽 메뉴가 제품 칸을 덮어 시간 초과로 실패해(로컬 dev 서버에서 확인), 메뉴를 접는 한 줄을 더했습니다.

    **왜 바꿨나**
    - 완료 기준 v3 2절 T5. 시험 이름은 한 번 정하면 바꾸지 않는 규칙(`build_sessions_v1.md` 0절)을 따랐습니다.

    **Google 클라이언트 id가 비어 임시보관함 단추가 꺼진 것 (`auth_config.js:12`)**: 설정 문제라 코드는 고치지 않았습니다. 사람이 GitHub 변수 `GOOGLE_CLIENT_ID`(공개 값)를 넣으면 `.github/scripts/set_login_key.py`가 채웁니다 (done_criteria_v3 9절 14). 시험 `gmail_draft_request_shape`는 시험 안에서만 값을 채워 넣고 가짜 Google·Gmail로 돌리므로 id가 비어 있어도 통과합니다. 이 시험은 "단추가 켜져 있는가"가 아니라 "켜졌을 때 요청이 맞는가"를 봅니다.
- 미확인
    - | T5-03 | 도매몰 안경원에는 proposals 1줄, 같은 제품 두 번은 막힘 | 같음. 가짜 저장소로 줄 수·칸·글자 수, 화면에서 막힘, 다른 기기 발송(23505) 처리 확인. 망가뜨린 코드 2종(안 막음·메일 판매처에도 줄 만듦) 모두 잡음 | 통과 (E 부분). 권한(P) 부분은 실제 DB가 필요해 **미확인** |
    - | T5-04 | 메일 이미지 주소가 공개 주소 (localhost 아님) | 로컬은 localhost라 건너뜀(skipped). 가짜 공개 주소로 돌려 정상 통과, localhost·상대 주소 그림을 섞으면 실패함을 확인. 배포 미리보기 주소로 돌린 것은 아직 없음 | **미확인** (배포 주소로 돌려야 확정. 미리보기가 로그인 보호 뒤면 공개 여부를 못 봄 `[확인 필요]`) |
    - | T5-05 | 메일 글의 숫자·과장·연락처 검사 | 하네스 채점은 가짜 AI 답으로 `pytest` 352개 통과(새 9개 포함). 실제 AI 답 채점은 비용 때문에 안 돌림. Claude 검토(R)는 검토 작업 몫 | 채점 코드 통과 / 실제 AI 답은 **미확인** |
    - | T5-06 | 실제 Gmail로 임시보관함 저장·모양 | 수동 1번 (실제 Google 계정 동의 필요, 클라이언트 id가 먼저 필요) | **미확인** |

### [#352](https://github.com/LLM-Academy/llm-02-p2-team05/pull/352) feat/웹: 문의 정리와 안경원 매칭 점수 연결

- `so-jung0729` · `feat/웹-match-digest-link` → `dev` · 11:00 병합 · 파일 9개 · +116 −18
- 대화 기록: [20261216_web_match_digest_link.md](conversations/20261216_web_match_digest_link.md)
- 변경 내용

    - 브랜드 웹 `match.js`: 매칭 뒤 `/ai/match`를 부름(안경원 ≤10곳). 줄마다 `점수 N (문의 +M)`과 서버 이유를 보이고 서버 점수로 먼저 정렬. 실패하면 기존 PageRank 결과 그대로. `/ai/shops`·PageRank는 그대로 둠.
    - 브랜드 웹 `market.js`: 받은 문의에 저장된 요약·우선순위(`inquiry_notes`, AI 호출 없음)를 보이고, `[AI로 문의 정리하기]`를 눌렀을 때만 `/ai/inquiry_digest`를 부름. 데모에서는 버튼 숨김.
    - 안경원 웹 `picks_ai.js`(이번 단계만 최소): `my_picks()`로 순위와 `reason_shop`만 읽어 카드별 추천 줄에 "브랜드도 추천"을 표시하고 순서에 반영. 점수는 보이지 않음(v7 9절). 함수가 없으면 조용히 건너뜀.
    - `my_picks_v1.sql`: 안경원 본인 줄의 제품·순위·`best_want_id`·`reason_shop`만 돌려주는 보안 정의 함수. 브랜드용 이유·점수·브랜드 id는 안 줌.
    - README 현재 상태, 대화 기록.

### [#354](https://github.com/LLM-Academy/llm-02-p2-team05/pull/354) feat/서버: 안경원 그룹 표(shop_groups_v1.sql)와 새 안경원 더하기 (그룹 ①)

- `so-jung0729` · `feat/서버-shop-groups` → `dev` · 11:01 병합 · 파일 8개 · +581 −1
- 대화 기록: [20261216_server_shop_groups.md](conversations/20261216_server_shop_groups.md)
- 변경 내용

    **무엇을 바꿨나**
    - 표: `brand_settings`, `shop_group_sets`(판, 브랜드마다 approved 하나), `shop_groups`(stable_key, kind), `shop_group_members`(source, left_at, pinned), `suggestion_cards`, 모두 브랜드 본인만 읽기(RLS), 쓰기는 함수로만.
    - 스냅샷 칸: 보낸 기록의 "보낼 때의 그룹 이름"은 안경원도 읽는 `proposals`가 아니라 브랜드만 읽는 `proposal_group_marks`(insert만, 함수 `record_proposal_group`)에, `promo_docs`·`proposal_drafts`는 표가 있을 때 다섯 칸을 더함.
    - 함수 `brand_group_inputs()`, `save_group_additions()`; 서버 `src/agent/group.py`, `POST /ai/group/add`.
    - 새 안경원 더하기: 그 안경원 × 그룹 앞세울 제품만 매칭(C1) → `fit_base` 최고 그룹(동점이면 큰 그룹, 60점 미만이면 "새로 들어온 곳"). 승인 없이, 구성원 줄만 더해 다른 그룹·승인한 카탈로그·메일 초안은 안 바뀜. AI가 안 되면 규칙 점수는 쓰지 않고 "새로 들어온 곳".

    **왜 바꿨나**
    - 그룹이 자주 흔들리면 이미 만든 카탈로그·메일 초안이 어긋나므로, 스냅샷 칸을 F6보다 먼저 두고 새 안경원은 그룹을 건드리지 않고 더함 (`docs/agent/20261216_shop_grouping_ops_v1.md`).

### [#353](https://github.com/LLM-Academy/llm-02-p2-team05/pull/353) fix/테스트: T6 시험 이름 중복 해소

- `so-jung0729` · `fix/테스트-t6-이름중복` → `dev` · 11:01 병합 · 파일 4개 · +17 −3
- 대화 기록: [20261216_test_t6_name_dup.md](conversations/20261216_test_t6_name_dup.md)
- 변경 내용

    - `dev`에서 깨진 `test_names_are_unique_across_suites` 해소: 안경원 웹 T6 시험 `mall_publish_then_listed` → `mall_listed_after_publish`, 웹 쪽 주석 수정, `check_items_v1.json` T6-01 `case_names`에 새 이름 추가. 시험 내용은 그대로.

### [#355](https://github.com/LLM-Academy/llm-02-p2-team05/pull/355) feat/서버: 안경원 다시 묶기·변경 비교·적용 (그룹 ②)

- `so-jung0729` · `feat/서버-shop-groups-regroup` → `dev` · 11:06 병합 · 파일 7개 · +724 −1
- 대화 기록: [20261216_server_shop_groups.md](conversations/20261216_server_shop_groups.md)
- 변경 내용

    **무엇을 바꿨나**
    - `POST /ai/group/regroup`: 지금 그룹을 C2 입력에 넣고 묶음을 **제안** → 코드가 이어 붙여 "제안" 판으로 저장 (지금 판은 안 바뀜) → 변경 비교(요약 통계, 그룹마다 들어옴·나감, 안경원은 번호만) 반환.
    - 코드 규칙(`group.stitch`, AI 없음): 구성원 50% 겹치면 `stable_key`(앞세울 제품이 같으면 이름도) 이어받음 / 옮기는 문턱 15점 / 고정 안경원 안 옮김 / 2곳 미만 그룹은 가까운 그룹이나 "새로 들어온 곳" / 옮겨지는 안경원 30% 초과면 "큰 변화".
    - `POST /ai/group/compare`, `apply`(큰 변화는 `confirm_big` 없으면 409, 이전 판은 `archived`로 보관), `discard`(제안만 `dismissed`).
    - 새 지시문 `prompts/group.md` (C2). AI가 안 되면 규칙 묶음(`made_by=fallback`). 같은 입력이면 저장된 제안을 다시 씀 (AI 호출 없음).
    - SQL(`shop_groups_v1.sql`): 위 함수들. 브랜드 본인만, 같은 브랜드의 동시 호출은 advisory lock, 제안을 만드는 사이 지금 판이 바뀌면 `stale`.

    **왜 바꿨나**
    - 월 1회 다시 묶기를 "제안 → 비교 → 사람이 [적용]"으로만 바뀌게 하고, 흔들림을 코드로 줄여 이미 만든 카탈로그·메일 초안이 어긋나지 않게 (`docs/agent/20261216_shop_grouping_ops_v1.md` 3-3).

    **프롬프트 변경 (새 지시문 `group.md`, 바뀌기 전 응답은 없음)**
    - 전: C2 지시문 없음. 그룹 묶기는 코드가 안경원별 최고 점수 제품으로 묶던 규칙(설계만, 구현 없음).
    - 후 응답 예시 (지어낸 값, 지금 그룹 2개에 새 안경원 2곳이 들어온 경우):
    ```json
    {"groups": [
      {"label": "가벼운 티타늄", "trait": "예시 모델 A의 점수가 높은 곳이 모였습니다.", "lead_product_id": "P1", "shop_ids": ["<안경원 번호 ×8>"]},
      {"label": "두툼한 뿔테", "trait": "예시 모델 B를 앞세웁니다.", "lead_product_id": "P2", "shop_ids": ["<안경원 번호 ×4>"]}],
     "unassigned": []}
    ```
      코드가 이름을 지금 그룹과 같게 이어받고(앞세울 제품이 같을 때), 안경원이 한 번만 나오게·모르는 번호는 버리게 정리하며, 이름·특징은 검수 AI가 한 번 더 봄 (걸리면 "<제품 이름> 중심").

### [#356](https://github.com/LLM-Academy/llm-02-p2-team05/pull/356) test/카탈로그: T4 시험 4개 추가, 견본 표지 crossOrigin·웹 카탈로그 링크 사진 고침

- `so-jung0729` · `test/t4-catalog` → `dev` · 11:07 병합 · 파일 6개 · +256 −7
- 대화 기록: [20261216_t4_catalog_tests.md](conversations/20261216_t4_catalog_tests.md)
- 변경 내용

    **무엇을 바꿨나**
    - T4 카탈로그 시험 4개 추가: `catalog_pdf_count`, `catalog_html_opens`, `catalog_sample_cover_photo`, `catalog_web_link_photos` (브랜드 웹 E2E, 공통 틀 `@case` 그대로).
    - 시험 기능 문서의 T4 "실패 예상" 2건 고침: 견본 표지 사진 `crossOrigin`(`catalog_tpl.js catPhoto`), 웹 카탈로그 링크에 올린 사진 담기(`catalog.js catLink`가 `sharePhotoKick`을 불러 저장소에 올림).
    - 서버 단위 시험 `test_t4_catalog.py` (표지 사진이 모델에 가고, 이상한 틀·색은 걸러짐).

    **왜 바꿨나**
    - 견본 사진은 다른 주소라 `crossOrigin`이 없으면 캔버스가 막혀 디자인 AI에 사진이 빈 값으로 감.
    - 카탈로그 링크는 직접 올린 사진을 저장소에 올린 경로가 없어 사진 없이 그림으로 나옴.

    **공통 틀·다른 트랙 파일**: 고치지 않음. `send_flow.js`의 기존 `sharePhotoKick`만 불러 씀.

    **프롬프트 변경**: 없음 (전후 응답 예시 해당 없음).

### [#357](https://github.com/LLM-Academy/llm-02-p2-team05/pull/357) feat/서버: 그룹 정리할 것·주 1회 점검 카드·묶는 주기 설정 (그룹 ③)

- `so-jung0729` · `feat/서버-shop-groups-cleanup` → `dev` · 11:08 병합 · 파일 6개 · +576 −3
- 대화 기록: [20261216_server_shop_groups.md](conversations/20261216_server_shop_groups.md)
- 변경 내용

    **무엇을 바꿨나**
    - **정리할 것 (설계 4-3)**: [적용] 뒤 `group.mark_unsent`가 안 보낸 카탈로그·메일 초안마다 스냅샷과 새 판을 비교해 `group_change`(구성원만 바뀜 / 앞세울 제품 바뀜 / 그룹 없어짐+합쳐진 곳)와 `resolution`(pending/kept)을 적음. `POST /ai/group/cleanup`은 문구와 선택(그대로 쓰기·다시 만들기·버리기, 권하는 것이 첫째), `/cleanup/resolve`로 고름. 메일 초안은 안경원 단위: 같은 그룹에 남은 초안은 pending이 아님. 고르지 않아도 보내기는 막지 않음. 보낸 기록은 어떤 경우에도 안 바뀜(함수가 `sent_at is null`만 건드림).
    - **주 1회 점검 (코드만, AI 없음)** `POST /ai/group/check`: 7일이 지났으면 새로 더한 곳·아직 못 더한 새 안경원·"새로 들어온 곳"에 남은 곳·들어올 때보다 15점 이상 떨어진 곳을 세어 카드(`group_check`, `group_shop_moved`, `group_regroup`)를 만듦. 다시 묶기 추천은 전체의 20% 이상 또는 5곳 이상, 또는 주기(매월 30일·매주 7일, 직접만은 없음)가 됐을 때. 추천일 뿐 누르기 전에는 안 돎. 열린 같은 종류 카드는 새로 안 만들고 내용만 고침.
    - **묶는 주기 설정** `POST /ai/group/settings` (매월 기본·매주·직접만, 브랜드마다), 카드 읽기·[승인하기]·[나중에] `POST /ai/group/cards`, `/cards/act`.
    - 프롬프트 변경 없음 (이 PR은 AI를 쓰지 않음).

    **왜 바꿨나**
    - 그룹이 바뀐 뒤에도 이미 만든 카탈로그·메일 초안이 어긋나지 않게 하고(스냅샷 비교 + 브랜드가 하나씩 정함), 월 1회 묶기 + 주 1회 점검(AI 없음)을 완성 (`docs/agent/20261216_shop_grouping_ops_v1.md` 2·4-3절).

### [#358](https://github.com/LLM-Academy/llm-02-p2-team05/pull/358) feat/웹: 그룹 단위 카탈로그와 안경원별 맞춤 메일 (C3)

- `so-jung0729` · `feat/웹-catalog-mail` → `dev` · 11:23 병합 · 파일 19개 · +1316 −18
- 대화 기록: [20261216_web_catalog_mail.md](conversations/20261216_web_catalog_mail.md)
- 변경 내용

    - **카탈로그 (그룹 단위)**: 상세페이지와 같은 길(A5 `promo_plan` → 디자인·글 `tasks.catalog`)로, **그룹의 주 카드가 카탈로그의 메시지**가 되게 함. 주 카드는 코드가 정함(구성원이 앞세우는 제품에 가장 맞는 카드로 가장 많이 꼽은 이름). 기획안 메시지에 주 카드 이름이 없으면 한 번 다시 돌고, 그래도 없으면 "○○를 찾는 매장에". `promo_docs`에 **그룹 스냅샷 다섯 칸**과 함께 저장. PDF는 웹의 "PDF로 저장·인쇄"(서버가 PDF 파일을 만들지는 않음).
    - **메일 (C3)**: 안경원마다 **병렬**(스레드 6개), **카드마다 한 구역** "찾으시는 ○○에는 A, B"(안경원이 붙인 카드 이름 그대로, 카드당 제품 최대 2개, 이미 보낸 제품 제외), **맞는 제품이 없는 카드는 뺌**, 맞는 게 하나도 없는 안경원은 초안을 안 만듦. 코드가 고르고(구역·제품·제목 줄·사진), AI는 제목·인사·구역별 이유·맺음만 씀. `proposal_drafts`에 저장(스냅샷 다섯 칸 포함) → **카탈로그 승인 → 메일 그룹 한 번에 승인 → 보내기**(승인 안 된 초안은 못 보냄).
    - **도매몰 받은 제안 HTML**: "카탈로그 한 권(웹 링크) + 맞춤 메일 + PDF 링크". 메일 글은 `sandbox` iframe 안에서만 보임(스크립트·이동 막힘), 링크는 https만.
    - 화면: 브랜드 웹 카탈로그 화면 아래 "그룹으로 보내기" 칸(`apps/web/js/promo_group.js`). 그룹 화면(F5)이 웹에 아직 없어 여기서 그룹을 고름.
    - 서버: `POST /ai/group/{list,catalog,mail,promo/approve,promo/drafts,promo/sent}`.

    ### 겹치지 않게 (다른 창)
    - **T4 창(#356)**: 견본 표지 `crossOrigin`·웹 카탈로그 링크 사진(`catalog.js`의 `catLink`, `catalog_tpl.js`)은 **고치지 않았다**. `catalog.js`는 칸 하나를 끼우는 두 줄만 더함.
    - **T5 창(#350)**: Gmail 임시보관함 저장 코드(`send_flow.js`, `auth.js`의 gm)는 **건드리지 않았다**. 이 PR의 보내기는 도매몰 안경원(`proposals`)만이고, 메일로 직접 보내는 판매처는 기존 보내기 화면을 그대로 씀.
- 미확인
    - | T5-06 실제 Gmail 저장·모양 | **미확인** | 수동 한 번 (사람) |

### [#359](https://github.com/LLM-Academy/llm-02-p2-team05/pull/359) refactor/서버: 에이전트 기록(사람 확인)·한도 분리, 지울 목록 확인 대기

- `so-jung0729` · `refactor/서버-agent-cleanup` → `dev` · 11:36 병합 · 파일 10개 · +429 −26
- 대화 기록: [20261216_server_agent_records.md](conversations/20261216_server_agent_records.md)
- 변경 내용

    - **① 서버 기록**: 사람 확인에서 멈추는 실행은 `waiting_owner`(+`waiting_for`)로 끝나고(`run_agent(waits=)`: 그룹 다시 묶기 `group_approve`, 메일 초안 `mail_approve`), 사람이 [적용]·[버리기]·정리할 것·카탈로그/메일 승인을 누르면 `human` 단계(`human_action` approve·reject·edit)로 기록되고 멈춘 실행이 닫힙니다. `suggested_by` 기본값 `user`(카드·총괄은 직접 넘김). 값은 담지 않고 번호·건수 요약만.
    - **③ 한도 확인**: 모든 AI 주소(등록 에이전트 14개 포함)가 `login` → `use_ai()` → `ai_limit_mode`·`ai_limits`를 거치고 시험 계정은 항상 test 값. **발견·수정**: AI를 안 쓰는 그룹 주소 13곳(적용·버리기·목록·카드·승인 등)도 하루 횟수를 올리고 있었음 → `login_free`(로그인만 확인)로 분리.
    - **남은 한도 문제(이 PR에서 안 고침)**: `image_per_user_day`는 어디서도 세지 않음. `ai_calls_v13`의 `per_user constant 100`이 live 브랜드 한도(200)보다 작아 100번 뒤 호출·실행 기록이 막힘(다른 창이 같이 고치는 허용 목록 파일이라 v14 때 함께).

### [#360](https://github.com/LLM-Academy/llm-02-p2-team05/pull/360) feat/웹: 편집기 구역 모드 2차 (구역별 글 고치기·사진 바꾸기)

- `so-jung0729` · `feat/웹-editor-blocks` → `dev` · 11:36 병합 · 파일 13개 · +544 −6
- 대화 기록: [20261216_web_editor_blocks.md](conversations/20261216_web_editor_blocks.md)
- 변경 내용

    - 구역 줄(▲▼ 옆)에 **글**·**사진** 단추가 생겨 대화창이 열림. `data-block`이 없는 디자인(기획안 없음)은 지금처럼 구역 줄 자체가 안 나옴.
    - **글 고치기**: 그 구역의 글 칸만 영어·한국어로 직접 고치거나, "이 구역 글만 AI로 다시 쓰기"(새 길 `POST /ai/block_text`). AI 글은 입력칸에 채워 보여 주고 사람이 "이 구역에 적용"을 눌러야 들어감. 고친 글은 구역 HTML의 `data-en`·`data-ko`에 적혀 다른 구역과 글 전체(`S.copy`)는 그대로.
    - **사진 바꾸기**: 정면 사진과 만들어 넣은 사진 중 고름. 사진 바이트는 HTML에 안 넣고 `data-photo` 열쇠만 바꿈(원래 열쇠는 `data-was`, 안 그러면 맨 아래에 다시 붙음). A8 이력 배지(원본과 같음·다름·확인 못 함·짐작)는 `product_assets`(본인 줄 읽기)와 올릴 때 붙인 값. "다름"은 확인창.
    - 1차 빈틈 보완: 구역 순서를 바꿔도 공유 링크용 `z`가 옛 모습이던 것을 `commitBlockDoc`으로 같이 갱신.
    - `/ai/look`·`/ai/copy`·`/ai/design` 응답은 그대로 (코드 안 건드림).

    ### 지시문 `prompts/block_text.md` (새 파일, 기존 지시문은 안 바꿈) — 응답 예시

    기존 `/ai/copy` 응답은 바뀌지 않음(전/후 동일). 새 길 응답 (가짜 AI, 지어낸 값):

    요청: `{"block":"hero","slots":{"lead":{"en":"Light titanium","ko":"가벼운 티타늄"},"sub":{...}},"note":"가볍게"}`

    ```json
    {"block": "hero",
     "lines": [{"slot": "lead", "en": "Light frame for daily wear", "ko": "매일 쓰기 좋은 가벼운 안경", "evidence": ["무게"]}],
     "dropped": [{"slot": "sub", "text": "무게 18g", "why": "숫자가 근거와 다름"}],
     "checked": true}
    ```
    입력에 없는 칸 이름은 버리고, 근거 없는 줄·facts에 없는 숫자·과장은 코드가, 그 밖은 검수 AI가 뺌. 뺀 칸은 돌려주지 않아 화면이 그 칸을 바꾸지 않음. (실제 AI 문장 품질은 `[미확인]`)
- 미확인
    - | 5 | 고친 구역을 저장했다가 다시 열기 | 예시 화면은 저장하지 않음 | 미확인 |
    - | 6 | SQL 운영 적용, 실제 AI 문장 품질, 운영 `product_assets` 읽기 | 총괄 창·실서버 필요 | 미확인 |

### [#362](https://github.com/LLM-Academy/llm-02-p2-team05/pull/362) refactor/웹: 브랜드 웹을 새 에이전트 길로 (/ai/match, 유형 제거, A7 디자인)

- `so-jung0729` · `refactor/웹-agent-switch` → `dev` · 11:48 병합 · 파일 12개 · +182 −131
- 대화 기록: [20261216_web_agent_switch.md](conversations/20261216_web_agent_switch.md)
- 변경 내용

    **무엇을 바꿨나**
    - ① 매칭: `match.js`가 옛 `/ai/shops`를 더 부르지 않고 서버 `/ai/match` 점수(`match_results.final`, 안경원 웹과 같은 값)만 씁니다. `aiShops`와 보내기 판매처의 AI 추천 호출도 걷어냈고, 판매처 목록은 안경원 매칭 결과(`matchPicks`)로 정합니다.
    - ② 유형: `/ai/kind`와 유형 고르기 화면을 없앴습니다. 상세페이지는 제품마다 안경 전문(`ONLY_KIND`) 한 장이고, 제품 정보를 확인하면 바로 만들어집니다. `p.kind`·`p.vers` 저장 모양은 남겨 옛 데이터와 호환하고, 옛 저장 데이터의 다른 유형은 불러올 때 안경 전문으로 옮깁니다. 단계 표시줄에서 "유형 고르기"가 빠졌고, `?screen=type`은 상세페이지로 이어집니다. 제품군·분류 값(T9 `vocab.js`)은 유형과 무관해 그대로입니다.
    - ③ 디자인: 서버 `/ai/design`은 그대로 두고, 웹이 늘 홍보 기획안(A5) `brief`를 먼저 받아 함께 보내 구역(`data-block`)이 붙은 HTML(A7)을 받습니다. 구역이 없는 답이면 안내 글을 남깁니다. 웹은 틀 이름을 더 쓰지 않습니다(서버 안의 옛 틀 선택은 F7이 지움).
    - 시험: 새 E2E `t3_agent_path.py`(가짜 AI 서버로 지어낸 안경 하나가 매칭 → 상세페이지 → 카탈로그까지 `/ai/kind`·`/ai/shops` 없이 이어짐, `/ai/match`·기획안 `brief` 포함 `/ai/design` 호출 확인). `t3_page`(만든 상세페이지 10장 → 4장)와 `t5_mail`(판매처 R1 → R2, 안경원 목록을 비워 메일 직접 보내기 판매처가 나오게 함)은 유형이 하나가 된 예시에 맞게 고쳤습니다.

    **왜 바꿨나**
    - 서버에 새 에이전트 길(`/ai/match`, A5·A7)이 병합됐는데 웹이 옛 길을 불러, F7 창이 서버의 옛 코드를 지울 수 없었습니다.
- 미확인
    - | 실제 AI 서버·Supabase | 호출하지 않음 | 미확인 |

### [#363](https://github.com/LLM-Academy/llm-02-p2-team05/pull/363) feat/웹: 안경원 그룹 화면 추가 (그룹·그룹 변경·보낸 기록, 예시 값)

- `pmj1124` · `feat/web-shop-groups` → `dev` · 11:57 병합 · 파일 9개 · +208 −8
- 대화 기록: [20261216_web_shop_groups.md](conversations/20261216_web_shop_groups.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹 왼쪽 메뉴 보내기에 "안경원 그룹" 화면(`?screen=groups`)을 더했습니다. AI가 묶은 안경원 그룹을 제품 사진 카드로 고르고(그룹 이름 옆 ⓘ에 주 고객·특징·추천 제품), 업데이트 주기·이번 주 새 안경원·그룹 변경 확인과 적용·보낸 기록을 위쪽 탭(그룹 / 그룹 변경 / 보낸 기록)으로 봅니다. 밑줄 탭이 사이트 단추의 둥근 모서리 때문에 휘어 보이던 것을 직선으로 고쳤습니다.

    **왜 바꿨나**
    흐름을 "매칭 → 그룹 묶기 → 그룹 승인 → 카탈로그 → 메일"로 정했고, 브랜드가 AI 그룹을 보고 고르는 화면이 없었습니다. 서버 그룹 표(`shop_groups`)가 아직 없어 지금은 예시 값이고, 로그인한 실제 계정에는 "예시 그룹입니다" 안내가 나옵니다. "선택한 그룹으로 진행"은 지금의 보내기 화면으로 이어집니다.
- 미확인
    - | 8 | 서버 그룹 데이터를 읽는다 | 서버 표 없음 | 미확인 |
    - | 9 | 자동 E2E 시험 | 실행하지 않음 | 미확인 |

### [#364](https://github.com/LLM-Academy/llm-02-p2-team05/pull/364) refactor/서버: 웹이 안 부르는 /ai/kind 삭제

- `so-jung0729` · `refactor/서버-legacy-cleanup` → `dev` · 11:57 병합 · 파일 6개 · +31 −52
- 대화 기록: [20261216_server_kind_removal.md](conversations/20261216_server_kind_removal.md)
- 변경 내용

    서버 `/ai/kind` 삭제 (위).

### [#365](https://github.com/LLM-Academy/llm-02-p2-team05/pull/365) fix/테스트: T3-04 case_names에 새 시험 이름 추가

- `so-jung0729` · `fix/테스트-t3-case-names` → `dev` · 11:59 병합 · 파일 2개 · +22 −1
- 대화 기록: [20261216_t3_case_names_fix.md](conversations/20261216_t3_case_names_fix.md)
- 변경 내용

    **무엇을 바꿨나**
    `apps/admin/sql/check_items_v1.json`의 T3-04 `case_names`에 `agent_path_match_page_catalog`를 더했습니다.

    **왜 바꿨나**
    #362에서 생긴 웹 시험 이름이 기준 목록에 없어 `test_check_frame.py::test_items_and_track_match_check_items`가 dev CI에서 실패했습니다.

### [#366](https://github.com/LLM-Academy/llm-02-p2-team05/pull/366) docs/관리자: 운영 웹과 검토 기록 링크 추가

- `so-jung0729` · `codex/docs-admin-web` → `dev` · 11:59 병합 · 파일 1개 · +3 −3
- 대화 기록: 없음
- 변경 내용

    (PR 본문에 변경 내용 없음)

### [#367](https://github.com/LLM-Academy/llm-02-p2-team05/pull/367) test/웹: 구역 고치기 저장 뒤 다시 열기 E2E, 점검 기준 후보, 실제 AI 3건

- `so-jung0729` · `test/웹-editor-blocks-reopen` → `dev` · 12:00 병합 · 파일 3개 · +78 −1
- 대화 기록: [20261216_web_editor_blocks_reopen.md](conversations/20261216_web_editor_blocks_reopen.md)
- 변경 내용

    - `apps/web/tests/e2e/local_blocks.py`에 **저장→새로고침→다시 열기** 시험 추가. 예시 화면은 저장하지 않으므로 보통 화면에서 빈 브라우저의 localStorage에 앱의 `save()`로 저장되게 함. 가운데 구역(features)의 글과 사진만 고쳐 저장한 뒤 새로고침하면 그 구역만 고친 모습이고 hero·spec은 처음과 같음을 확인.
    - 코드(앱·서버)는 안 바꿈. README 한 줄, 대화 기록 추가.
- 미확인
    - | 4 | 로그인 계정 저장(Supabase 저장소)에서의 다시 열기 | 시험 계정 필요 | 미확인 |

### [#368](https://github.com/LLM-Academy/llm-02-p2-team05/pull/368) feat/n8n: 10라운드 점검 워크플로 (가짜 관리자 API로 시험)

- `so-jung0729` · `feat/n8n-rounds` → `dev` · 12:07 병합 · 파일 7개 · +1584 −1
- 대화 기록: [20261216_n8n_rounds.md](conversations/20261216_n8n_rounds.md)
- 변경 내용

    **무엇을 바꿨나**
    n8n 워크플로 `eyeon_check_rounds_v1.json`(점검 만들기 → 라운드마다 브랜치 E2E·안경원 E2E·하네스 실행 → 끝 기다림 → 검토 작업 → 다음 라운드, 10번). 쓰는 열쇠는 Credential 이름 `CHECK_ROBOT_TOKEN` 하나, 값은 파일에 없음. 가짜 관리자 API와 n8n 없이 워크플로를 흉내 내는 시뮬레이터, pytest 4개, 설치·사람이 할 일 README.

    **왜 바꿨나**
    점검 10라운드를 사람 손 없이 돌리기 위해 (done_criteria_v2 6-1·6-4, build_sessions 물결 4). 실제 관리자 앱 API에 맞춰 라운드 실행은 `POST /api/checks/{id}/round` 한 번으로 씀. `apps/admin`은 고치지 않음.
- 미확인
    - | 4 | 진짜 n8n에서 Import·실행 | n8n 2.50.12를 Node 26에 설치했으나 sqlite3가 없어 DB가 안 열림 | **미확인** |
    - | 5 | 진짜 관리자 앱·Actions로 점검 표 칸이 채워지고 검토 기록이 보임 | 배포 주소·`CHECK_ROBOT_TOKEN` 필요 | **미확인** |

### [#370](https://github.com/LLM-Academy/llm-02-p2-team05/pull/370) feat/안경원: 맞춤 추천 화면 정리 (한눈에 비교, 매장이 찾는 안경 추천, 맞춤 브랜드)

- `seongjihan-19` · `feat/optical-picks-layout` → `dev` · 12:36 병합 · 파일 5개 · +137 −20
- 대화 기록: [20261216_optical_picks_layout.md](conversations/20261216_optical_picks_layout.md)
- 변경 내용

    **무엇을 바꿨나**
    맞춤 추천 화면의 순서와 구성을 바꿨습니다. 순서는 요약 → 한눈에 비교 → 매장이 찾는 안경 추천 → 맞춤 브랜드 → 묶음(맨 아래)입니다.
    - 한눈에 비교: 매장이 찾는 안경 추천 결과에서 제품 4개를 뽑아 표로 보여 줍니다. 매칭 기준 칸에는 맞은 기준 이름만 적습니다.
    - 매장이 찾는 안경 추천: 설명 문장을 빼고 제품 이름(링크)과 칩만 가로 카드 칸으로 보여 줍니다.
    - 맞춤 안경 목록은 없앴습니다. 브랜드와 묶음은 4개까지 보이고 나머지는 더보기로 펼칩니다.
    - 강조 색은 첨부 이미지의 남보라 `#2c247c`를 씁니다. 샘플 문의와 문의함 버튼도 같은 톤으로 맞췄습니다.

    **왜 바꿨나**
    화면이 길고, 같은 제품이 여러 섹션에 반복되어서 정리했습니다. 강조 표시가 눈에 잘 띄지 않아 색을 바꿨습니다.
- 미확인
    - | 4 | 실제 AI 추천 결과에서 위 1~3이 맞는다 | 로그인 키가 없어 확인 불가 | 미확인 |
    - | 5 | 모바일 폭에서 레이아웃이 깨지지 않는다 | 확인하지 않음 | 미확인 |

### [#371](https://github.com/LLM-Academy/llm-02-p2-team05/pull/371) fix/안경원: 안경원 본문을 가운데로 정렬 (넓은 화면에서 왼쪽 쏠림 수정)

- `seongjihan-19` · `fix/optical-side-center` → `dev` · 12:46 병합 · 파일 2개 · +41 −1
- 대화 기록: [20261216_optical_side_center.md](conversations/20261216_optical_side_center.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 웹의 카테고리 화면(메인, 브랜드, 제품 목록)에서 본문이 넓은 화면의 왼쪽에 쏠려 있던 문제를 고쳤습니다. `apps/optical/css/mall.css`의 `.side-main`에 `margin: 0 auto;` 한 줄을 넣었습니다. 카테고리 목록은 그대로 두고, 본문만 남은 영역 가운데로 옮깁니다.

    **왜 바꿨나**
    `.side-main`에 최대 너비(1320px)만 있고 가운데 정렬이 없어서, 넓은 화면에서 본문이 카테고리 목록 바로 오른쪽에 붙고 오른쪽에 빈 공간이 남았습니다.
- 미확인
    - | 4 | 좁은 화면에서 깨지지 않는다 | 확인하지 않음 | 미확인 |
    - | 5 | 배포 사이트에서 같은 결과가 나온다 | 병합 후 확인 필요 | 미확인 |

### [#373](https://github.com/LLM-Academy/llm-02-p2-team05/pull/373) feat/안경원: 찾는 안경 카드를 이미지·이름·매칭 기준만, 묶음은 제품 2개로

- `seongjihan-19` · `feat/optical-picks-card-simplify` → `dev` · 13:09 병합 · 파일 4개 · +51 −2
- 대화 기록: [20261216_optical_picks_card_simplify.md](conversations/20261216_optical_picks_card_simplify.md)
- 변경 내용

    **무엇을 바꿨나**
    - 매장이 찾는 안경 추천 카드: 제품명 아래 반복되던 근거 칩을 빼고, 제품 이미지·제품명·매칭 기준(이름만)만 보이게 했습니다.
    - 브랜드와 함께 들일 안경 묶음: 브랜드당 제품을 2개만 보이게 했습니다.
    - 묶음 카드: 카드 높이를 내용에 맞추고, "브랜드관 보기" 버튼 크기를 모든 카드에서 같게 고정했습니다.

    **왜 바꿨나**
    제품명 아래 내용이 반복되어 화면이 길었고, 묶음 카드에 제품이 너무 많이 보였습니다. 버튼 크기가 카드마다 달라 보여서 맞췄습니다.
- 미확인
    - | 4 | 실제 AI 추천 결과와 사진이 있는 제품 | 로그인 키가 없어 확인 못 함 | 미확인 |

### [#372](https://github.com/LLM-Academy/llm-02-p2-team05/pull/372) feat/관리자: n8n 요청 3가지 (검토 줄 상태, scope=final, expire API)

- `so-jung0729` · `feat/admin-n8n-api` → `dev` · 13:09 병합 · 파일 5개 · +165 −3
- 대화 기록: [20261216_admin_n8n_api.md](conversations/20261216_admin_n8n_api.md)
- 변경 내용

    **무엇을 바꿨나** (PR #368 "창1에 부탁할 것" 3가지)
    1. `POST /api/reviews` 등록 시 그 검토 실행 줄(`test_runs`, kind=review)을 `passed`(pass)·`failed`(fail·hold)로 갱신. 줄은 선택 `run_id`로, 없으면 같은 점검·라운드의 가장 오래된 queued 줄로 찾음(검토 봇 본문에 run_id가 없어서).
    2. `POST /api/tests/run`이 `kind=review`에서 `scope`(round|final|ui)를 받아 워크플로로 넘김. `final`은 `campaign_id`만 필요. 기존 동작은 그대로.
    3. `POST /api/tests/expire`: 오래된(기본 90분) queued·running 줄을 error로. `CHECK_ROBOT_TOKEN`(n8n) 전용.

    **왜 바꿨나**
    n8n이 검토마다 60분을 기다리지 않게, 10라운드 뒤 종합 검토를 요청하게, 멈춘 실행을 정리하게 하려고.
- 미확인
    - | 5 | 진짜 Supabase·n8n·Actions 연결 | - | 미확인 |

### [#374](https://github.com/LLM-Academy/llm-02-p2-team05/pull/374) fix/안경원: 제품 사진을 잘리지 않고 전체가 보이게

- `seongjihan-19` · `fix/optical-photo-contain` → `dev` · 13:22 병합 · 파일 2개 · +38 −1
- 대화 기록: [20261216_optical_photo_contain.md](conversations/20261216_optical_photo_contain.md)
- 변경 내용

    **무엇을 바꿨나**
    제품 목록의 사진이 확대되어 잘려 보이던 문제를 고쳤습니다. `apps/optical/css/preview.css`의 `img.art` `object-fit`을 `cover`에서 `contain`으로 바꿨습니다.

    **왜 바꿨나**
    `preview.css`는 `mall.css`보다 뒤에 불러와져서, `mall.css`의 `contain` 설정을 덮어쓰고 있었습니다. 그래서 세로로 긴 사진이 2:1 칸을 꽉 채우도록 잘렸습니다.
- 미확인
    - | 3 | 실제 제품 사진에서 보인다 | 데모에는 실제 사진이 없음 | 미확인 |
    - | 4 | 배포 사이트에서 같은 결과 | 병합 후 확인 필요 | 미확인 |

### [#375](https://github.com/LLM-Academy/llm-02-p2-team05/pull/375) feat/n8n: 시간 초과 expire·10라운드 뒤 종합 검토·검토 대기 정리

- `so-jung0729` · `feat/n8n-expire-final` → `dev` · 13:34 병합 · 파일 7개 · +778 −89
- 대화 기록: [20261216_n8n_expire_final.md](conversations/20261216_n8n_expire_final.md)
- 변경 내용

    **무엇을 바꿨나**
    관리자 앱 #372에 맞춰 n8n 워크플로를 고침: ① 실행(25분)·라운드 검토(60분)가 시간을 넘기면 `POST /api/tests/expire`(`older_than_min`, `campaign_id`)로 정리하고 다음으로, ② 10라운드 뒤 `POST /api/tests/run`(`kind=review`, `scope=final`, `campaign_id`)으로 종합 검토를 요청하고 기다린 뒤 `점검 끝내기`, ③ 검토 줄이 `passed/failed/error`가 되면 바로 다음으로(60분은 상한). `.github/review/review_bot.py`는 매니페스트에 `run_id`가 있을 때만 검토 본문에 실어 보냄. 가짜 관리자 API·시뮬레이터·pytest도 맞춤.

    **왜 바꿨나**
    #372로 검토 상태 갱신·`scope=final`·expire가 생겼기 때문. 고친 버그: 반복 노드의 끝 출력이 항목 10개를 한꺼번에 내보내 뒤 노드가 10번 되풀이됨(종합 검토 10번 요청, 끝내기 10번 호출). `라운드 모두 끝` 노드로 한 항목으로 줄임 (#368의 `점검 끝내기`도 같은 문제였음).
- 미확인
    - | 5 | 진짜 n8n·관리자 앱에서 동작 | - | **미확인** |

### [#376](https://github.com/LLM-Academy/llm-02-p2-team05/pull/376) docs/웹: AI 안경원 매칭 화면 바꾸기 정리 추가

- `pmj1124` · `docs/web-match-view-plan` → `dev` · 13:37 병합 · 파일 7개 · +223 −2
- 대화 기록: [20261216_web_match_view_plan.md](conversations/20261216_web_match_view_plan.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹 "AI 안경원 매칭" 화면을 어떻게 바꿀지 정리한 문서(`docs/plan/20261216_match_view_change_v1.md`)와 시안 캡처 4장을 추가했습니다. 코드는 바꾸지 않았습니다.

    **왜 바꿨나**
    매칭 기능(서버 `/ai/match`, 순위 계산)은 있는데, 화면은 누르기 전엔 단추 하나, 누른 뒤엔 이름·지역·ⓘ만 보여 어디부터 제안할지 알기 어렵습니다. 화면 방향(들어오면 자동으로 찾기, 위쪽 띠 + 다시 찾기 단추, 막대 줄 + ⓘ)을 정했고, `match.js` 담당인 소정 님이 어느 부분을 어떻게 바꾸는지 볼 수 있게 기능 설명·줄 번호·보완할 점을 함께 적었습니다.
- 미확인
    - | 5 | Pages에서 문서 그림이 보인다 | 배포 뒤 확인 | 미확인 |

### [#377](https://github.com/LLM-Academy/llm-02-p2-team05/pull/377) fix/안경원: 한눈에 비교 표 폭·줄바꿈, 맞춤 브랜드 카드, 카테고리 본문 폭 수정

- `seongjihan-19` · `fix/optical-picks-table-brands` → `dev` · 13:44 병합 · 파일 2개 · +51 −0
- 대화 기록: [20261216_optical_table_brand_width.md](conversations/20261216_optical_table_brand_width.md)
- 변경 내용

    **무엇을 바꿨나**
    - 본문 폭: 브랜드 목록과 브랜드 분류 화면(가격대·고객층·생산지)이 좁게 가운데 모여 있던 문제를 고쳤습니다. `.side-main`에 `width: 100%`를 더해 최대 1320px을 가운데에 씁니다.
    - 한눈에 비교 표: 칸 폭을 고정하고, 한글 단어는 끊지 않고 긴 단어만 줄바꿈합니다.
    - 맞춤 브랜드 카드: 로고 아래에 브랜드 이름을 카드 안에 전체 폭으로 둡니다.

    **왜 바꿨나**
    앞서 넣은 `.side-main`의 `margin: 0 auto`가 격자 칸을 내용 폭으로 줄였습니다. 그래서 브랜드 목록이 약 760px로 좁아졌습니다. 표는 칸 폭이 내용에 따라 달라져서 넓이가 들쭉날쭉했고, 브랜드 이름은 가로 배치에서 잘려 보였습니다.
- 미확인
    - | 4 | 긴 브랜드 이름과 실제 데이터 | 데모 데이터에는 없음 | 미확인 |
    - | 5 | 브랜드 분류 칸의 실제 브랜드 카드 | 데모에 칸 내용이 없음 | 미확인 |
    - | 6 | 배포 사이트 | 병합 후 확인 필요 | 미확인 |

### [#378](https://github.com/LLM-Academy/llm-02-p2-team05/pull/378) feat/웹: 왼쪽 메뉴 보내기에 AI 안경원 매칭 추가

- `pmj1124` · `feat/web-menu-match` → `dev` · 14:02 병합 · 파일 3개 · +41 −2
- 대화 기록: [20261216_web_menu_match.md](conversations/20261216_web_menu_match.md)
- 변경 내용

    **무엇을 바꿨나**
    왼쪽 메뉴 "보내기" 묶음 맨 위에 "AI 안경원 매칭"을 넣었습니다. 순서는 AI 안경원 매칭 → 안경원 그룹 → 안경원에 보내기 → 도매몰 등록입니다.

    **왜 바꿨나**
    매칭 화면(`match.js`)은 있는데 왼쪽 메뉴에서 갈 길이 없었습니다. 아이콘·위치 표시·화면 열기는 이미 있어 `MENU_MAIN` 한 줄만 바꿨습니다. README의 왼쪽 메뉴 설명이 예전 묶음 이름으로 남아 있어 함께 고쳤습니다. 매칭 화면 모양은 바꾸지 않았습니다 (#376 정리 문서, 소정 님 답 뒤 따로).
- 미확인
    - | 4 | 배포본에서 같다 | 병합 뒤 확인 | 미확인 |

### [#379](https://github.com/LLM-Academy/llm-02-p2-team05/pull/379) feat/안경원: 카테고리 메뉴에 AI 추천을 맨 위에 두고 데스크톱에서 고정

- `seongjihan-19` · `feat/optical-menu-ai` → `dev` · 14:08 병합 · 파일 3개 · +49 −1
- 대화 기록: [20261216_optical_menu_ai_sticky.md](conversations/20261216_optical_menu_ai_sticky.md)
- 변경 내용

    **무엇을 바꿨나**
    - 카테고리 대분류 맨 위에 "AI 추천"을 넣고 맞춤 추천 화면(`#picks`)으로 연결했습니다. 순서는 AI 추천 → 브랜드 → 제품입니다.
    - 데스크톱(화면 폭 821px 이상)에서 카테고리 메뉴가 스크롤해도 화면에 남도록 고정했습니다. 메뉴가 화면보다 길면 메뉴 안에서 스크롤됩니다.

    **왜 바꿨나**
    맞춤 추천이 메뉴에서 바로 보이게 하고, 긴 화면을 내려가도 메뉴를 다시 올리지 않아도 되게 하려고 했습니다.

    **되돌린 것**
    착용감 소분류 분리는 적용하지 않았습니다. 소재 메뉴의 중량 칸은 그대로 있습니다.
- 미확인
    - | 4 | 배포 사이트에서 같은 결과 | 병합 후 확인 필요 | 미확인 |
    - | 5 | 실제 제품 데이터가 있는 화면 | 데모 데이터 기준 | 미확인 |

### [#380](https://github.com/LLM-Academy/llm-02-p2-team05/pull/380) feat/웹: 브랜드 정보·착용샷 화면 3차 다듬기

- `lovechoi527` · `feat/web-brand-polish-round3` → `dev` · 14:15 병합 · 파일 8개 · +96 −19
- 대화 기록: [20261216_web_brand_polish_round3.md](conversations/20261216_web_brand_polish_round3.md)
- 변경 내용

    **무엇을 바꿨나**
    착용샷 화면이 선택·업로드·결과 생성 때 흔들리지 않게 고정했습니다. 브랜드 정보 1·2단계의 제목·탭 위치를 맞추고, 확인 칸을 처음부터 질문 칸 줄에 두어 화면 가운데에 고정했습니다. 필수 항목은 `이름*`으로 표시하고 빈 값은 `-`로 표시합니다. 불필요한 문구("선택", "(가치)", "모든 안경원", 필수 개수, 파일 올리기 설명)를 지웠습니다. 계정 관리 아이디가 새로 고침 뒤 "—"로 나오던 문제를 고쳤습니다. 페이지를 옮기면 떠 있는 메뉴가 닫힙니다.

    **왜 바꿨나**
    선택 버튼과 결과 칸이 바뀌면서 화면이 밀렸고, 탭과 확인 칸이 단계마다 다른 자리에 있었습니다. 확인 칸은 처음에 아래가 잘렸습니다. 같은 뜻을 여러 번 말하는 문구와 설명 용어가 화면을 복잡하게 했습니다.
- 미확인
    - | 파일 안내 정렬 | - | 미확인 |
    - | 탭 위치 미세 조정 | - | 미확인 |
    - | 문구 삭제·표시 | 코드 확인 | 미확인 (화면 확인 전) |
    - | 짧은 화면·휴대폰 폭 | - | 미확인 |

### [#381](https://github.com/LLM-Academy/llm-02-p2-team05/pull/381) fix/웹: 화면에 남은 "안경 전문용·유형" 문구를 "상세페이지"로 정리

- `pmj1124` · `fix/web-kind-copy` → `dev` · 14:16 병합 · 파일 9개 · +62 −15
- 대화 기록: [20261216_web_kind_copy.md](conversations/20261216_web_kind_copy.md)
- 변경 내용

    **무엇을 바꿨나**
    화면에 남은 "안경 전문용", "유형 고르기" 같은 문구를 "상세페이지"로 바꾸거나 뺐습니다. **보이는 글자만** 바꿨고 동작은 그대로입니다.

    | 화면 | 전 | 후 |
    | --- | --- | --- |
    | 보내기 1단계 안내 | "…어떤 유형을 보낼지는 판매처에 맞춰 자동으로 정합니다." | 그 문장 뺌 |
    | 보내기 1단계·승인 뒤 칩 | 안경 전문용 승인함 / 승인 전 | 상세페이지 승인함 / 승인 전 |
    | 보내기 2단계 판매처 카드 제목 | 안경 전문용 상세페이지로 보냅니다 | 보낼 제품 |
    | 보내기 2단계 뺀 이유 | 안경 전문용이 아직 승인 전입니다 / 없습니다 | 상세페이지가 아직 승인 전입니다 / 없습니다 |
    | 보내기 2단계 판매처 없음 | 다른 유형의 상세페이지를 만들면… | 상세페이지를 승인한 제품을 더 고르면 더 많은 판매처가 나옵니다. |
    | 승인 뒤 제목 | ○○ 안경 전문용을 승인했습니다 | ○○ 상세페이지를 승인했습니다 |
    | 상세페이지 탭 / 미리보기 옆 | 안경 전문 / 안경 전문용 · 승인함 | 상세페이지 / 승인함 |
    | 내 제품 자세히 | 안경 전문용 승인함 | 승인함 |
    | 정보 확인 큰 단추 (만든 제품) | 맞아요, 유형 고르기 | 맞아요, 상세페이지 보기 |
    | 정보 확인 뒤 채팅 칩 | 유형 고르기 | 상세페이지 보기 |
    | 도매몰 "아직 올릴 수 없습니다" | '안경 전문'을 고르면… / 유형 고르기 | 상세페이지를 먼저 만들어 주세요. / 상세페이지 만들기 |
    | AI 매칭 승인 전 안내 | 제안하려면 안경 전문용 상세페이지를… | 제안하려면 상세페이지를 먼저 승인해 주세요. |
    | 채팅 메시지 | 안경 전문용을 승인했습니다 / 안경 전문용으로 글을 썼습니다 | 상세페이지를 승인했습니다 / 상세페이지 글을 썼습니다 |

    **왜 바꿨나**
    상세페이지는 이제 제품마다 한 장(`ONLY_KIND = "optician"`)이고 유형 고르기 화면도 없습니다. 고를 것이 없는데 "유형"이 보여 헷갈렸습니다. "유형 고르기" 단추는 눌러도 상세페이지가 열렸습니다 (`go("type")` → `studio.js` 251 `step = "page"`).

    **바꾸지 않은 것**
    - AI·서버에 보내는 유형 이름 "안경 전문" (`screens.js` KINDS, `match.js` 106). 바꾸면 매칭 `input_hash`가 달라져 저장된 매칭이 모두 다시 계산됩니다.
    - 저장 데이터(`kind`, `vers`), `kvName()` 함수(카탈로그에서도 씀).
- 미확인
    - | 4 | 매칭 승인 전 안내가 새 문구로 나온다 | 서버 매칭 결과가 없어 "제안하기"가 안 나와 화면으로 못 봄 (코드만 확인) | 미확인 |

### [#382](https://github.com/LLM-Academy/llm-02-p2-team05/pull/382) feat/웹: 보내기 화면 정리·메뉴 자동 닫기·중복 버튼 제거 (4차)

- `lovechoi527` · `feat/web-brand-polish-round4` → `dev` · 14:20 병합 · 파일 4개 · +48 −9
- 대화 기록: [20261216_web_brand_polish_round4.md](conversations/20261216_web_brand_polish_round4.md)
- 변경 내용

    **무엇을 바꿨나**
    내 작업실 제작물 카드의 중복 "보낸 제작물" 버튼을 뺐습니다(보낸 목록은 안경원 소통 탭). 화면이 바뀌면 떠 있는 메뉴가 자동으로 닫힙니다. 안경원에 보내기 화면은 제목을 다른 화면과 같은 맨 위에 두고, 네 단계를 가로 줄로 바꿨습니다.

    **왜 바꿨나**
    같은 보낸 목록이 두 곳에서 열려 중복이었습니다. 메뉴가 화면을 옮긴 뒤에도 떠 있었습니다. 보내기 화면의 제목 위치와 단계 모양이 다른 화면과 달랐습니다.
- 미확인
    - | 메뉴 자동 닫기 | - | 미확인 |
    - | 중복 버튼 제거 | - | 미확인 (코드만 확인) |

### [#383](https://github.com/LLM-Academy/llm-02-p2-team05/pull/383) feat/웹: 보내기·가입·그룹·도매몰 화면 정리 (5차)

- `lovechoi527` · `feat/web-brand-polish-round5` → `dev` · 14:31 병합 · 파일 6개 · +50 −10
- 대화 기록: [20261216_web_brand_polish_round5.md](conversations/20261216_web_brand_polish_round5.md)
- 변경 내용

    **무엇을 바꿨나**
    보내기 첫 단계 대제목을 "안경원에 보내기"로 바꿨습니다. 가입 화면 약관 칸이 박스 밖으로 나오지 않게 줄바꿈을 켰습니다. 안경원 그룹 화면은 제목을 맨 위로, 탭을 제목 아래로 옮겼습니다. 도매몰 페이지 제목을 메뉴 이름 "도매몰 등록"과 맞췄습니다. 보낸 기록의 설명 문구를 빼고 표 칸을 가운데 정렬했습니다.

    **왜 바꿨나**
    제목이 메뉴 이름과 달랐고, 화면마다 제목 위치가 달랐습니다. 약관 칸은 넓은 화면에서 마지막 항목이 박스 밖으로 나왔습니다.
- 미확인
    - | 보낸 기록 정렬·문구 | - | 미확인 |
    - | 도매몰 제목 | - | 미확인 |

### [#384](https://github.com/LLM-Academy/llm-02-p2-team05/pull/384) feat/웹: 브랜드 상세 소개 입력·상세페이지·카탈로그·도매몰 동기화, 오류 문구, 관리자 홈 보강

- `so-jung0729` · `feat/web-brand-detail-fields` → `dev` · 14:33 병합 · 파일 27개 · +304 −37
- 대화 기록: [20261216_web_brand_detail_fields.md](conversations/20261216_web_brand_detail_fields.md)
- 변경 내용

    **무엇을 바꿨나**
    - 브랜드 정보에 연혁·만드는 생각·공장·만드는 순서·품질 칸을 추가하고(소개서를 올리면 AI가 찾아 채움), 상세페이지(기본·AI 디자인)와 카탈로그에 "브랜드 이야기"로 싣고, 도매몰 브랜드관(`brands.public_profile`)에도 올림. 대표가 적은 글을 그대로 싣고 AI는 바꾸지 않음.
    - 상세페이지·카탈로그 지시문에 현직자 면담(1명) 내용을 반영.
    - 안경원 "자료에서 매장 정보 찾기"의 AI 오류 문구를 원인별(로그인·크기·한도·시간 초과·연결)로 구분.
    - 관리자 `/api/home`을 부분별로 읽어 일부를 못 읽어도 홈이 뜨게 하고, `.vercelignore`가 점검 기준 파일(`sql/check_items_v1.json`)을 배포에서 빼던 것을 `sql/*.sql`만 빼도록 수정.

    **왜 바꿨나**
    - 도매몰 상세처럼 판매처가 되묻는 정보(연혁·공장·품질)가 브랜드 웹 상세페이지·카탈로그에 없었음. 오류 두 건은 원인을 알 수 없는 같은 문구/500만 나왔음.
- 미확인
    - | 5 | 로그인해서 도매몰에 실제로 올리기 | - | 미확인 |
    - | 6 | 관리자 홈 500이 `.vercelignore` 때문인지 `[확인 필요]` | 재배포 후 확인 필요 | 미확인 |
    - | 7 | AI 오류의 실제 원인 `[확인 필요]` | 운영 로그 접근 불가 | 미확인 |
    - | 8 | 디자인 팀·대표 라인업·FAQ | 이번 범위 밖 | 미확인 |

### [#385](https://github.com/LLM-Academy/llm-02-p2-team05/pull/385) feat/웹: AI 안경원 매칭 화면 개편 (자동 찾기, 맞는 정도 막대, 이유 창)

- `so-jung0729` · `feat/web-match-view` → `dev` · 14:33 병합 · 파일 6개 · +197 −56
- 대화 기록: [20261216_web_match_view.md](conversations/20261216_web_match_view.md)
- 변경 내용

    **무엇을 바꿨나**
    - 매칭 화면의 모양과 찾는 시점만 바꿈 (서버·순위 계산은 그대로). 들어오면 단추 없이 알아서 찾고(입력이 바뀌면 다시), 위쪽 띠(안경 사진·제목·다시 찾기·찾은 때), 맞는 정도 막대·맞은 항목이 있는 결과 줄, ⓘ 작은 창(Esc·바깥 클릭으로 닫힘)으로 바꿈. 목록 칸 안에서만 스크롤.
    - 문서 6절 확인할 것 4가지: AI 점수가 없으면 막대 숨김 / 조건 다름은 맨 아래 흐리게·단추 없이 / 저장본이 있고 입력이 같으면 부르지 않음 / 문의 +n은 ⓘ 창에만.

    **왜 바꿨나**
    - 누르기 전에는 무엇이 나올지 모르고, 결과는 점수 없이 이름·지역뿐이라 어디부터 제안할지 알기 어려웠음.
- 미확인
    - | 3 | 실제 AI·로그인 상태의 운영 화면 | - | 미확인 |
    - | 4 | 휴대폰 화면 | 문서대로 만들지 않음 | 미확인 |

### [#386](https://github.com/LLM-Academy/llm-02-p2-team05/pull/386) fix/optical: 브랜드 이야기 글머리 목록이 화면을 덮던 문제 고침

- `seongjihan-19` · `fix/optical-brand-bullets` → `dev` · 14:34 병합 · 파일 3개 · +47 −5
- 대화 기록: [20261216_optical_brand_bullets.md](conversations/20261216_optical_brand_bullets.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 이야기의 공장 설비 목록과 품질 기준 목록에 `bullets` 클래스를 주고, CSS 선택자를 `.bstory .bullets`로 바꿨습니다.

    **왜 바꿨나**
    이 목록들이 홈 배너 점 표시용 `.dots`(absolute, flex)를 같이 써서, 목록이 페이지 왼쪽 끝에 가로로 펼쳐지며 사이드바와 제품 카드 위로 겹쳤습니다. 공통 `.dots`는 그대로 둬서 홈 배너에는 영향이 없습니다.
- 미확인
    - | 4 | 배포 사이트에서 실제 데이터로 확인한다 | 병합 후 4sight-optical.vercel.app에서 확인 | 미확인 |

### [#388](https://github.com/LLM-Academy/llm-02-p2-team05/pull/388) feat/안경원: 맞춤 추천 섹션 순서 변경, 같은 화면 링크 맨 위로, 배너 문구 AI 추천 보기

- `seongjihan-19` · `feat/optical-picks-order-cta` → `dev` · 14:37 병합 · 파일 2개 · +50 −3
- 대화 기록: [20261216_optical_picks_order_cta.md](conversations/20261216_optical_picks_order_cta.md)
- 변경 내용

    **선행 PR**
    이 브랜치는 PR #379(카테고리 AI 추천 대분류, 데스크톱 고정) 위에 있습니다. #379를 먼저 병합해야 이 PR의 변경만 남습니다.

    **무엇을 바꿨나**
    - 맞춤 추천 섹션 순서: 매장이 찾는 안경 추천 → 한눈에 비교 → 맞춤 브랜드 → 브랜드와 함께 들일 안경
    - 이미 보고 있는 주소(`#picks`)의 링크를 누르면 맨 위로 올라가게 했습니다. 맞춤 추천 화면에서 스크롤한 뒤 카테고리 AI 추천을 누르면 화면이 그대로 남던 문제를 고쳤습니다.
    - 메인 배너 문구: "맞춤 추천 보기" → "AI 추천 보기"

    **왜 바꿨나**
    매장이 찾는 안경 추천을 먼저 보여 주려고 순서를 바꿨습니다. 카테고리와 배너가 같은 화면을 보여 주도록 맨 위로 올리는 동작을 넣었습니다.
- 미확인
    - | 4 | 실제 AI 추천 결과 | 로그인 키가 없어 확인 못 함 | 미확인 |
    - | 5 | 배포 사이트 | 병합 후 확인 필요 | 미확인 |

### [#389](https://github.com/LLM-Academy/llm-02-p2-team05/pull/389) fix/웹: 홈에서 다른 화면으로 갈 때 위쪽 메뉴 흔들림 수정

- `lovechoi527` · `feat/web-home-header-transition` → `dev` · 14:39 병합 · 파일 2개 · +27 −2
- 대화 기록: [20261216_web_home_header_transition.md](conversations/20261216_web_home_header_transition.md)
- 변경 내용

    **무엇을 바꿨나**
    홈 화면의 위쪽 메뉴 전환 효과를 홈에서 헤더가 줄어드는 상태에만 적용했습니다.

    **왜 바꿨나**
    홈을 벗어나도 높이·배경색 전환이 남아 있어, 내 작업실·계정 관리로 넘어갈 때 메뉴가 흔들렸습니다.
- 미확인
    - | 홈에서 메뉴 클릭 시 흔들림 | - | 미확인 |

### [#391](https://github.com/LLM-Academy/llm-02-p2-team05/pull/391) fix/테스트: T1 시험 기준을 최근 동작에 맞추고 잘못된 연결 제거

- `lovechoi527` · `fix/test-check-frame-t1` → `dev` · 14:47 병합 · 파일 3개 · +37 −3
- 대화 기록: [20261216_test_check_frame_t1.md](conversations/20261216_test_check_frame_t1.md)
- 변경 내용

    **무엇을 바꿨나**
    T1-07 시험 기준을 최근 동작(안내 없이 자동으로 다시 찾음)에 맞추고, 시험 이름을 `match_stale_refind`로 바꿨습니다. T1-01에 잘못 걸려 있던 웹 E2E `match_view_parts`의 기준 연결을 뺐습니다.

    **왜 바꿨나**
    AI 서버 테스트가 이 불일치 때문에 실패해서, 웹 배포 워크플로가 `main`에서 멈춰 있었습니다.
- 미확인
    - | 배포 워크플로 | 병합 후 GitHub Actions 확인 | 미확인 |

### [#393](https://github.com/LLM-Academy/llm-02-p2-team05/pull/393) fix/웹: 브랜드 정보 확인 칸 가운데 고정 유지, 항목 제목 한 줄

- `lovechoi527` · `fix/web-brand-detail-layout` → `dev` · 14:53 병합 · 파일 2개 · +3 −3
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    브랜드 정보 확인 칸의 항목 제목이 줄바꿈되지 않도록 제목 칸 너비를 132px로 넓혔습니다. 확인 칸은 `transform` 없이 `top: calc(50% - 380px)`로 가운데에 고정해, 페이지 끝까지 내려도 위로 밀리지 않게 했습니다.

    **왜 바꿨나**
    "공장과 생산 능력" 같은 제목이 두 줄로 나뉘어 거슬렸습니다. 끝까지 스크롤하면 `transform` 때문에 확인 칸이 위로 올라갔습니다.
- 미확인
    - | 좁은 화면 | - | 미확인 |

### [#394](https://github.com/LLM-Academy/llm-02-p2-team05/pull/394) feat/웹: 보내기 판매처 고르기를 순위 목록으로 (추천 5곳 미리 고름, 이유 한 줄과 ⓘ)

- `pmj1124` · `feat/web-send-shops-list` → `dev` · 15:12 병합 · 파일 5개 · +142 −23
- 대화 기록: [20261216_web_send_shops_list.md](conversations/20261216_web_send_shops_list.md)
- 변경 내용

    **무엇을 바꿨나**
    보내기 2단계 "판매처 고르기"를 카드 3열에서 순위 목록으로 바꿨습니다. 한 줄 = 고르기 · 순위 · 이름 · 맞는 정도 막대 · 이유 한 줄 · ⓘ. 추천 · 그 밖의 안경원 · 이미 보낸 곳으로 나누고, 가장 잘 맞는 5곳은 미리 골라 둡니다.

    **왜 바꿨나**
    1366×768로 본 지금 화면은 35곳이 똑같은 카드 3열로 나오고(제품 1개일 때 3,887px), 모두 "맞음"이라 순위가 안 보이고, 긴 이유 글이 반복되고, 체크 칸이 두 겹이며, 한 번에 고르기가 없고, 고른 수는 맨 아래에만 보였습니다. 레퍼런스 4장(에누리 순위 목록, IBM Carbon 선택 줄, MUI 줄 고르기, GitHub Primer 여러 개 고르기)으로 시안 A~E를 만들어 E로 정했습니다.

    - 위쪽 선택 줄(스크롤해도 늘 보임): "N곳 고름 · 전체 N곳", 추천 5곳 고르기 · 모두 고르기 · 지우기, "N곳에 보낼 글 보기" (다음 단추는 여기 하나만)
    - 줄 어디를 눌러도 고름. ⓘ는 이유 바로 옆, Esc·바깥 누르면 닫힘
    - 처음엔 10줄, "더 보기 ⌄" ↔ "접기 ⌃"
    - 점수·이유·ⓘ 창은 `match.js`의 `matchRows` · `matchShort` · `matchWhyHTML` · `matchPlace`를 그대로 불러 써서 AI 안경원 매칭 화면과 같은 값을 보입니다. 서버 점수가 없으면(예시 모드) 막대 칸을 접습니다.
    - 판매처마다 제품 체크 칸은 뺐습니다. 두 제품 중 하나만 맞는 곳은 "H-05만" 표시
- 미확인
    - | 6 | 로그인 후 실제 /ai/match 결과로 보기 | 하지 않음 | 미확인 |

### [#395](https://github.com/LLM-Academy/llm-02-p2-team05/pull/395) fix/optical: 브랜드관 제품 쪽 나눔, 상세페이지 배경 칸 제거와 가운데 정렬

- `seongjihan-19` · `fix/optical-brand-page-layout` → `dev` · 15:37 병합 · 파일 3개 · +126 −9
- 대화 기록: [20261216_optical_brand_page_layout.md](conversations/20261216_optical_brand_page_layout.md)
- 변경 내용

    **무엇을 바꿨나**
    - 브랜드관 제품을 한 쪽 3개씩 3줄(9개)로 보이고, 쪽 번호로 넘김
    - 브랜드관 왼쪽 메뉴(브랜드 이야기·소개·거래 조건)에 지금 보는 항목 표시
    - 브랜드 로고 주위의 테두리 제거
    - 제품 상세의 브랜드 이야기는 첫 문장만 보이고 나머지는 접기
    - 긴 글(브랜드 이야기·소개)은 문장마다 한 줄로 나눔
    - 상세페이지의 배경색 칸과 사진의 둥근 연회색 칸 제거, 상세 내용 전체 가운데 정렬

    **왜 바꿨나**
    - 브랜드관에 제품이 한꺼번에 많이 떠서 읽기 어려웠음 → 9개씩 쪽 나눔
    - 상세페이지가 배경 칸으로 나뉘어 있고 정렬이 제품마다 달라 보였음 → 한 면, 가운데 정렬
    - 스크롤하면 제품 사진과 설명이 겹쳤음 → 원인은 사진 칸의 `position: sticky`, 이 설정을 없앰
    - 긴 글의 줄 바꿈이 자리마다 달라 읽기 어려웠음 → 문장마다 한 줄
- 미확인
    - | 6 | 상세 내용이 가운데 정렬이다 | 제품 8cd96106(c_night_spec), b6929bad(a_swiss_mono) | 통과 (다른 템플릿은 미확인) |
    - | 11 | 배포된 사이트에서 같은 모습이다 | 배포 후 실제 주소 확인 | 미확인 |

### [#396](https://github.com/LLM-Academy/llm-02-p2-team05/pull/396) feat/서버: 그룹 화면 연결용 응답 보강 (안경원 번호·새 수·제안 판·보낸 기록 그룹)

- `so-jung0729` · `feat/서버-group-ui-fields` → `dev` · 15:55 병합 · 파일 6개 · +134 −16
- 대화 기록: [20261216_server_group_ui_fields.md](conversations/20261216_server_group_ui_fields.md)
- 변경 내용

    **무엇을 바꿨나**
    `/ai/group/list`에 `set_id`, `suggested`, 그룹마다 `shop_ids`(번호만)·`new_count`를 더하고, `/ai/group/check`에 `suggested`를 더했습니다. 제안을 보낸 직후 `record_proposal_group`을 불러 보낼 당시의 그룹 이름을 남깁니다.

    **왜 바꿨나**
    브랜드 화면(`groups.js`)을 서버 그룹 주소에 연결하려면 제안 판 번호, 그룹별 안경원 번호·새로 들어온 수, 보낸 기록의 그룹 이름이 필요한데 화면이 받을 길이 없었습니다. 안경원 나이대("주 고객")는 서버에 없는 값이라 넣지 않고 특징(trait)만 씁니다 (제품이 없어서가 아님).
- 미확인
    - | 3 | 브라우저에서 보낸 뒤 `proposal_group_marks`에 기록 | - | 미확인 |
    - | 4 | 시험 데이터로 `/list` 새 필드 확인 | - | 미확인 |

### [#397](https://github.com/LLM-Academy/llm-02-p2-team05/pull/397) fix/optical: 상세페이지 사진 흰 바탕 통일, 순서 로고→소개→사진→사양, 가운데 정렬

- `seongjihan-19` · `fix/optical-detail-order` → `dev` · 16:20 병합 · 파일 3개 · +139 −18
- 대화 기록: [20261216_optical_detail_order.md](conversations/20261216_optical_detail_order.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지 제품 사진의 연회색 바탕을 흰색으로 맞추고, 상세 순서를 브랜드 로고 → 브랜드 소개 → 제품 이미지 → 제품 사양으로 맞췄습니다. 사진 묶음과 사양은 가운데로 모았고, 상세 중간의 "모두 펼치기 / 모두 접기" 버튼을 없앴습니다. 다솜광학 형태(a_swiss_mono)는 체크포인트 1개 다음 사진 1개씩 세로로 보이도록 바꿨습니다.

    **왜 바꿨나**
    - 제품마다 사진 바탕이 달라 연회색 칸이 남아 보였습니다. 사진 파일은 그대로 두고 화면에서 바탕 색을 흰색으로 맞춥니다. 바탕이 어두운 사진은 건드리지 않습니다.
    - 상세 형태마다 순서가 달라 사양이 사진 위에 오거나 흩어졌습니다. 형태(템플릿)는 그대로 두고 순서만 맞췄습니다.
    - 접기 버튼은 브랜드 소개의 접기와 역할이 겹쳐 없앴습니다.
- 미확인
    - | 4 | 나머지 상세 형태 6개가 같은 순서로 보인다 | 같은 방법으로 확인 | 미확인 |
    - | 5 | 밝은 제품 부분이 흰 바탕 처리로 흐려지지 않는다 | 실제 제품 사진 육안 확인 | 미확인 |
    - | 6 | 콘솔 오류가 없다 | 브라우저 콘솔 확인 | 미확인 |
    - | 7 | 배포본에서 같은 결과가 난다 | 배포 후 실제 주소 확인 | 미확인 |

### [#398](https://github.com/LLM-Academy/llm-02-p2-team05/pull/398) feat/웹: 판매처 고르기를 한 줄 목록·쪽 나누기로, 추천 표시·막대만·선택 줄 웹 용어

- `pmj1124` · `feat/web-send-shops-paging` → `dev` · 16:20 병합 · 파일 5개 · +99 −44
- 대화 기록: [20261216_web_send_shops_paging.md](conversations/20261216_web_send_shops_paging.md)
- 변경 내용

    #394(병합됨) 뒤에 판매처 고르기 화면을 더 다듬었습니다.
    - 첫 화면을 한 줄 목록 하나로: 머리글(순위 · 안경원 · 맞는 정도 · 이유) 한 번, 한 쪽에 10곳, 아래 ‹ 1 2 3 4 ›로 넘김
    - 위 5곳은 이름 옆에 "추천" 표시, 처음부터 선택해 둠 (두 칸 배치 · 더 보기 · 따로 여는 페이지 · 돌아가기는 없앰)
    - 맞는 정도는 막대만, 숫자 없음. 막대 색 세 가지(80점 이상 · 60~79점 · 60점 아래, 사이트 회색). 화면 읽기 프로그램은 "맞는 정도 92점"으로 읽음
    - 줄의 이유는 서버가 쓴 한 줄만, 조건 이름("종류 · 림 형태")은 ⓘ 창에서. ⓘ는 줄 맨 오른쪽
    - 위쪽 선택 줄을 웹 용어로: "N곳 선택" / "선택한 곳 없음", 추천 선택 · 전체 선택 · 선택 해제, 다음 단추는 "다음" ("전체 N곳"은 뺌)
    - 보낼 제품 띠의 "고른 곳마다 함께 보내요" 뺌

    **@소정 님께 (T5 시험 파일을 고쳤습니다)** `apps/web/tests/e2e/cases/t5_mail.py`에서 다음 단추를 "보낼 글 보기" 대신 이름이 정확히 "다음"인 단추로 찾게 바꿨습니다 (쪽 넘김의 "다음 쪽"과 겹치지 않게 `exact=True`). 다른 부분은 그대로입니다.

    | 파일 | 내용 |
    | --- | --- |
    | `apps/web/js/send_flow.js` | `sfStep2` 한 줄 목록 · 쪽 나누기 · 추천 표시 · 막대만 · 선택 줄 글 |
    | `apps/web/css/send_flow.css` | 머리글, 쪽 번호, 추천 표시, 막대 색 |
    | `apps/web/tests/e2e/cases/t5_mail.py` | 다음 단추 찾는 이름 |
    | `README.md` | 이용 순서 "판매처 고르기" 설명 |
- 미확인
    - | 로그인 후 실제 /ai/match 결과로 보기 | 하지 않음 | 미확인 |

### [#399](https://github.com/LLM-Academy/llm-02-p2-team05/pull/399) docs/리서치: 안경 샘플 자료와 Dalion 시연 자료 추가

- `seongjihan-19` · `docs/research-sample-docs` → `dev` · 16:21 병합 · 파일 21개 · +169 −0
- 대화 기록: [20261216_sample_docs_upload.md](conversations/20261216_sample_docs_upload.md)
- 변경 내용

    **무엇을 바꿨나**
    안경 샘플 자료(공개 사양서·기술시트·주문서·계좌 서류 PDF 15개와 자료 정리 문서 1개)와 Dalion DL-01 시연 이미지 2장, Dalion 테크팩 시안 PDF 1개를 `dev`에 올린다. 대분류 README(`docs/README.md`) 표에 새 하위 폴더 두 개를 추가한다.

    **왜 바꿨나**
    시연 자료가 로컬에만 있어서 팀이 볼 수 없었다. 팀 규칙에 맞게 `docs/research/samples/`(조사 자료)와 `docs/design/dalion/`(디자인 자료)에 나눠 둔다.
- 미확인
    - | 4 | PDF 내용을 열어 확인했다 | 열지 않음 | 미확인 |
    - | 5 | 브랜드 자료 재배포가 허용된다 | 이용 조건 확인 안 함 | 미확인 `[확인 필요]` |

### [#400](https://github.com/LLM-Academy/llm-02-p2-team05/pull/400) docs/디자인: Dalion DL-01 시연용 제작 도면 추가

- `so-jung0729` · `docs/design-dl01-drawing` → `dev` · 16:41 병합 · 파일 6개 · +499 −1
- 대화 기록: [20261216_dl01_demo_drawing.md](conversations/20261216_dl01_demo_drawing.md)
- 변경 내용

    **무엇을 바꿨나**
    시연 모델 Dalion DL-01의 제작 도면(A3 4쪽)을 HTML 원본과 PDF로 추가했습니다. 1쪽 조립도와 치수표, 2쪽 부품 상세도, 3쪽 부품표·색상·제작 순서, 4쪽 검사·포장·거래 조건과 값의 근거입니다.

    **왜 바꿨나**
    테크팩 시안 v0.3에는 렌즈 높이, 전체 폭, 두께, 공차, 부품, 포장, 시험 칸이 비어 있어서, 시연에 쓸 수 있게 채운 도면이 필요했습니다.

    **값에 대해 알아 둘 점**
    - 실물을 잰 값이 아닙니다. 모든 쪽에 생산에 쓰지 말라는 안내를 넣었습니다.
    - 크기 48-21-145, 무게, 소재, 색상, 거래 조건은 기존 시연 자료와 같습니다.
    - 렌즈 높이 31 mm, 전체 폭 124 mm 등은 제품 사진 비율로 계산했습니다.
    - 나사, 포장, 시험 조건과 공차 대부분은 시연용 가정입니다 `[확인 필요]`.
- 미확인
    - | 4 | 시연 화면에 올리면 AI가 칸을 채운다 | 해 보지 않음 | 미확인 |

### [#401](https://github.com/LLM-Academy/llm-02-p2-team05/pull/401) fix/optical: 대분류 화면 12개씩 나눔과 정렬 칸 위치 정리

- `seongjihan-19` · `fix/optical-detail-flow` → `dev` · 16:50 병합 · 파일 3개 · +38 −32
- 대화 기록: [20261216_optical_detail_order.md](conversations/20261216_optical_detail_order.md)
- 변경 내용

    **무엇을 바꿨나**
    대분류 화면(가격대·고객층·생산지·소재·디자인·용도)을 브랜드·제품 목록처럼 12개씩 나눠 보여 주고, 이전·다음 버튼으로 넘기도록 했습니다. 정렬 버튼은 칩 칸 아래 왼쪽으로 옮겼습니다.

    **왜 바꿨나**
    - 대분류를 고르면 값별 묶음으로 모든 제품이 한 페이지에 펼쳐져 길었습니다.
    - 정렬 버튼이 제목 줄 오른쪽에 있어 칩 선택과 떨어져 있었습니다.
    - 브랜드 대분류 화면에는 정렬 메뉴가 원래 없었습니다. 이번에 칩 아래 같은 자리에 추가했습니다 (추천순·가격 낮은 순·가격 높은 순·제품 많은 순).
- 미확인
    - | 4 | 가격대·고객층·생산지·디자인·용도 화면을 각각 눈으로 확인 | 같은 코드 경로, 일부만 화면 확인 | 미확인 |
    - | 5 | 모바일에서 "더 보기"로 이어 보인다 | 375px 크기 확인 | 미확인 |
    - | 6 | 콘솔 오류가 없다 | 브라우저 콘솔 확인 | 미확인 |
    - | 7 | 배포본에서 같은 결과가 난다 | 배포 후 실제 주소 확인 | 미확인 |

### [#402](https://github.com/LLM-Academy/llm-02-p2-team05/pull/402) fix/웹: 카탈로그·상세페이지에서 병합 때 빠진 CSS 되살리기

- `so-jung0729` · `fix/web-catalog-css` → `dev` · 16:58 병합 · 파일 2개 · +109 −0
- 대화 기록: [20261216_web_catalog_css_restore.md](conversations/20261216_web_catalog_css_restore.md)
- 변경 내용

    **무엇을 바꿨나**
    카탈로그·상세페이지 화면의 탭, AI 생성 칸, 진행 상태, 정보 표, 좌우 배치 CSS 69줄을 `menu.css`에 되살렸습니다.

    **왜 바꿨나**
    `7496182`(#280)에서 넣은 규칙이 병합 `c84c49d`(#299) 때 빠져, 화면이 기본 모양으로 나오고 PC 폭에서 미리보기가 [AI 생성하기]를 가렸습니다. 지금 코드가 쓰는 규칙만 되살렸고, #299에서 일부러 바꾼 메뉴 규칙(`.side`, `.mg-*`)은 그대로입니다.

    **겹치는 작업**
    `feat/web-page-by-group`과 같은 규칙(`.cat-two` 좌우 배치)이 겹침. 그쪽이 먼저 병합되면 이 부분을 빼고 다시 맞출 것. git 충돌 없이 두 번 들어갈 수 있어 직접 확인해야 합니다.
- 미확인
    - | 5 | 실제 AI 서버로 생성 | - | 미확인 |

### [#403](https://github.com/LLM-Academy/llm-02-p2-team05/pull/403) fix/optical: 브랜드 정렬을 제품과 같은 기준으로 바꾸고 최근 등록 순은 브랜드 가입 날짜로

- `seongjihan-19` · `fix/optical-brand-sort` → `dev` · 17:36 병합 · 파일 4개 · +84 −3
- 대화 기록: [20261216_optical_brand_sort.md](conversations/20261216_optical_brand_sort.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 대분류 화면(가격대·고객층·생산지)의 정렬을 제품과 같은 기준으로 바꿨습니다: 추천순, 가격등급순, 문의 많은 순, 최근 등록 순, 제품 많은순. 최근 등록 순은 브랜드의 웹 가입 날짜로 정합니다.

    **왜 바꿨나**
    - 브랜드 정렬의 "가격 낮은순·높은순"은 브랜드의 가격 값을 쓰는데, 실제 데이터에서 그 값이 채워지지 않아 추천순과 같게 나왔습니다.
    - 최근 등록 순이 브랜드 쪽에 없었습니다. 제품 등록일은 모두 같은 시각이라 쓸 수 없어서 브랜드 웹 가입 날짜를 씁니다.
- 미확인
    - | 5 | 콘솔 오류가 없다 | 브라우저 콘솔 확인 | 미확인 |

### [#404](https://github.com/LLM-Academy/llm-02-p2-team05/pull/404) feat/optical: 내 매장 화면 다듬기

- `seongjihan-19` · `feat/optical-my-page-polish` → `dev` · 17:41 병합 · 파일 9개 · +115 −32
- 대화 기록: [20261216_optical_my_page_polish.md](conversations/20261216_optical_my_page_polish.md)
- 변경 내용

    **무엇을 바꿨나**
    내 매장 화면을 다듬었습니다. 매장 정보와 찾는 안경을 받은 제안·보낸 문의와 같은 두 칸으로 맞추고, 세부 정보 수정을 팝업으로 열며, 파일 올리기 버튼 크기를 맞추고, 맞춤 추천 보기 버튼과 더 보기의 (N개)·밑줄을 지웠습니다. 새 제안·읽음 표시는 초록 계열로 맞추고, 찾는 안경 카드는 '세부 조건' 명칭, '고치기' 버튼, '최대 6개' 표시로 바꿨습니다.

    **왜 바꿨나**
    화면 정리 요청을 반영했습니다. 기존 화면은 두 칸이 맞지 않았고, 세부 정보 수정이 접힌 영역 안에 있었으며, '세부'라는 말이 무엇을 가리키는지 헷갈렸습니다. 끄기 버튼은 카드를 추천에서 빼고 내용은 남기는 기능이라 유지했습니다.
- 미확인
    - | 8 | `apps/optical/tests/local` Python 테스트 통과 | 이 PC에 Python 없음 | 미확인 |
    - | 9 | 실제 Supabase 로그인 흐름에서 동작 | 데모 모드만 확인 | 미확인 |

### [#405](https://github.com/LLM-Academy/llm-02-p2-team05/pull/405) feat/optical: 매장 정보 파일 올리기 아래 안내 박스로 바꾸기

- `seongjihan-19` · `feat/optical-upload-limits-box` → `dev` · 17:58 병합 · 파일 3개 · +42 −3
- 대화 기록: [20261216_optical_upload_limits_box.md](conversations/20261216_optical_upload_limits_box.md)
- 변경 내용

    **무엇을 바꿨나**
    매장 정보의 '글을 붙여 넣기' 아래 문장을 지우고, 브랜드 웹과 같은 회색 안내 박스(형식, 개수, 비밀 자료, 합계 4MB)를 넣었습니다. 파일 올리기와 매장 사진으로 분위기 읽기 버튼 사이에 간격 12px을 넣었습니다.

    **왜 바꿨나**
    화면 정리 요청을 반영했습니다. 올리기 안내를 브랜드 웹과 같은 모양으로 맞춥니다.
- 미확인
    - | 3 | `apps/optical/tests/local` Python 테스트 통과 | 이 PC에 Python 없음 | 미확인 |
    - | 4 | 실제 Supabase 로그인 흐름에서 동작 | 데모 모드만 확인 | 미확인 |

### [#406](https://github.com/LLM-Academy/llm-02-p2-team05/pull/406) fix/optical: 고객층 나이대 순서를 어린이·학생 먼저로 맞춤

- `seongjihan-19` · `fix/optical-age-order` → `dev` · 18:38 병합 · 파일 3개 · +44 −2
- 대화 기록: [20261216_optical_age_order.md](conversations/20261216_optical_age_order.md)
- 변경 내용

    **무엇을 바꿨나**
    - 내 매장 설정의 "주 손님 나이대" 버튼 순서를 어린이·학생 → 20~30대 → 40~50대 → 60대 이상으로 바꿨습니다.
    - 도매몰 고객층 칩도 같은 순서로 맞췄습니다.

    **왜 바꿨나**
    - 어린이·학생 버튼이 맨 뒤에 있어 찾기 어려웠습니다. 두 화면의 순서가 달랐습니다.

    **바뀌지 않은 것**
    - 저장되는 값(`young`, `middle`, `senior`, `kids`)과 기존 데이터는 그대로입니다.
- 미확인
    - | 4 | 콘솔 오류가 없다 | 브라우저 콘솔 확인 | 미확인 (연결 거부 오류 1건, 원인 [확인 필요]) |

### [#407](https://github.com/LLM-Academy/llm-02-p2-team05/pull/407) fix/optical: 맞춤 추천에서 내 매장 세부 정보를 팝업으로 바로 고치기

- `seongjihan-19` · `fix/optical-shop-popup` → `dev` · 18:51 병합 · 파일 6개 · +102 −12
- 대화 기록: [20261216_optical_shop_popup.md](conversations/20261216_optical_shop_popup.md)
- 변경 내용

    **무엇을 바꿨나**
    - 맞춤 추천 화면의 "내 매장에서 정보 수정"을 누르면 내 매장 화면으로 가지 않고, 팝업에서 바로 기본 정보와 세부 정보를 고칩니다.
    - 팝업은 박스 없이 항목마다 분리선을 넣고, 항목 이름은 크게 볼드로 씁니다. 닫기는 상단 오른쪽 X 버튼입니다.
    - 팝업 저장은 내 매장 저장과 같은 함수를 씁니다. 저장 후 추천 화면을 다시 그립니다.
    - 세부 정보 칸은 한 함수(`shopDetailHTML`)로 묶어 내 매장 창과 팝업이 같이 씁니다.
    - 안내 문장("나이대, 가격대, 스타일, 재고, 매장 소개를 적습니다. / 저장하기를 누르면 …")을 두 줄로 나눴습니다.

    **왜 바꿨나**
    - 추천 화면에서 매장 정보를 고치려면 내 매장 화면으로 갔다 와야 했습니다. 바로 고치게 하려고 팝업으로 바꿨습니다.
- 미확인
    - | 6 | 운영 DB에 실제로 저장된다 | 운영 환경 저장 | 미확인 |
    - | 7 | 모바일 화면에서 팝업이 맞다 | 좁은 화면 확인 | 미확인 |
    - | 8 | 콘솔 오류가 없다 | 브라우저 콘솔 확인 | 미확인 (AI 서버 연결 거부 오류, 관계 [확인 필요]) |

### [#408](https://github.com/LLM-Academy/llm-02-p2-team05/pull/408) fix/optical: 세부 정보 창 모양을 팝업과 맞추고 다시 추천 버튼을 제목 옆으로

- `seongjihan-19` · `fix/optical-shop-dialog-style` → `dev` · 19:00 병합 · 파일 4개 · +65 −13
- 대화 기록: [20261216_optical_dialog_style.md](conversations/20261216_optical_dialog_style.md)
- 변경 내용

    **무엇을 바꿨나**
    - 내 매장 화면의 세부 정보 창을 팝업과 같은 모양으로 맞췄습니다. 박스 테두리를 없애고 항목마다 분리선을 넣었고, 항목 이름은 크게 볼드로 했습니다. 상단 오른쪽 X로 닫고, 아래 닫기 버튼은 없앴습니다.
    - 맞춤 추천 화면의 "다시 추천" 버튼을 "매장이 찾는 안경 추천" 제목 옆으로 옮겼습니다. 버튼 앞에 ↻ 아이콘을 넣었습니다.
    - 맞춤 추천 카드 제목 아래의 조건 줄("매장 전체 10만~20만 원 · 20~30대" 같은 문구)을 지웠습니다.

    **왜 바꿨나**
    - 팝업과 내 매장 창의 모양이 달라 같은 정보 창으로 보이지 않았습니다.
    - 다시 추천 버튼이 카드 목록 아래에 있어 찾기 어려웠습니다.
- 미확인
    - | 6 | 내 매장 창에서 저장하기가 동작한다 | 저장 후 값 확인 | 미확인 |
    - | 7 | 다시 추천 클릭 시 AI 추천을 다시 받는다 | 로컬 AI 서버 없음 | 미확인 |
    - | 8 | 모바일 화면에서 맞다 | 좁은 화면 확인 | 미확인 |

### [#409](https://github.com/LLM-Academy/llm-02-p2-team05/pull/409) fix/optical: 브랜드 정렬 목록에서 가격등급순 빼고 순서와 글자 정리

- `seongjihan-19` · `fix/optical-brand-sort-menu` → `dev` · 19:25 병합 · 파일 2개 · +40 −5
- 대화 기록: [20261216_optical_brand_sort_menu.md](conversations/20261216_optical_brand_sort_menu.md)
- 변경 내용

    **무엇을 바꿨나**
    - 브랜드 세부 카테고리(가격대, 고객층, 생산지)의 정렬 목록에서 "가격등급순"을 뺐습니다.
    - 정렬 순서를 추천순 → 문의 많은 순 → 제품 많은 순 → 최근 등록 순으로 바꿨습니다.
    - "제품 많은순"을 "제품 많은 순"으로 고쳤습니다.

    **왜 바꿨나**
    - 브랜드 목록에서 가격 등급으로 다시 고르는 정렬이 필요하지 않다고 정했습니다.
    - 메뉴 순서와 글자를 요청한 순서에 맞췄습니다.
- 미확인
    - | 4 | 콘솔 오류가 없다 | 브라우저 콘솔 확인 | 미확인 |

### [#410](https://github.com/LLM-Academy/llm-02-p2-team05/pull/410) fix(web): 제품 파일 읽은 뒤 세부 정보로 넘어가고 여러 제품 등록 (피드백 10~15)

- `pmj1124` · `feat/web-product-one-page` → `dev` · 19:53 병합 · 파일 5개 · +49 −13
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - "고른 것 채우기"를 누르면 바로 세부 정보 화면으로 넘어갑니다.
    - 파일에서 읽은 다른 제품도 내 제품에 등록하고, "제품 n개를 내 제품에 등록했습니다" 알림을 띄웁니다.
    - 세부 정보 맨 위에 파일에서 읽은 제품 이름을 한 줄로 보여 줍니다. 누르면 그 제품의 세부 정보로 바뀝니다.
    - 정면 사진을 파일 올리기에서 빼고 세부 정보 맨 위로 옮겼습니다.
    - 세부 정보 오른쪽에 "제품만 등록하기" 단추를 넣었습니다(누르면 내 제품으로). "맞아요, 상세페이지 만들기"와 따로 있습니다.
    - 파일 올리기를 필수로 바꿨습니다. 파일을 읽기 전에는 "다음"으로 넘어가지 않고 안내를 띄웁니다. 위쪽 단계 탭은 그대로 둡니다. 예시 제품과 예전에 파일로 채운 제품은 막지 않습니다.

    **왜 바꿨나**
    - 피드백: 도면 6개를 읽고 고른 것 채우기를 해도 다음 페이지로 안 넘어가고, 제품마다 세부 정보를 넣을 곳이 없고, 제품 등록이 안 되는 것처럼 보였습니다.
    - 피드백: 제품 등록과 상세페이지 만들기를 따로 할 수 있어야 하고, 사진은 세부 정보에 있어야 합니다.
- 미확인
    - | 6 | 실제 AI로 파일 읽기 | 로컬 AI 서버 없음 | 미확인 |

### [#411](https://github.com/LLM-Academy/llm-02-p2-team05/pull/411) fix(web): 상세페이지 승인 뒤 도매몰 올리기 · 제품 홍보 · 다른 제품도 만들기 (피드백 16)

- `pmj1124` · `fix/web-after-approve` → `dev` · 19:53 병합 · 파일 1개 · +5 −5
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - 상세페이지를 승인한 뒤 "이어서 할 일" 화면의 카드를 피드백에 적힌 대로 세 개로 바꿨습니다: 도매몰 올리기 · 제품 홍보 · 다른 제품도 만들기.
    - "도매몰 올리기"를 진한 단추로 맨 앞에 두었습니다. 누르면 도매몰 등록 화면이 열립니다.
    - "제품 홍보"는 안경원에 보내기(판매처 고르기)로 이어집니다. 승인한 제품이 2개 이상이면 함께 보내기 링크가 같이 나옵니다.
    - 피드백에 없던 "다른 유형도 만들기" 카드는 뺐습니다.

    **왜 바꿨나**
    - 피드백: 상세페이지를 만들면 도매몰에 올리는 것을 바탕으로 해야 하는데, 지금은 제품 보내기(판매처 고르기)로 바로 갑니다.
- 미확인
    - | 3 | 실제로 상세페이지를 승인한 뒤 이 화면으로 온다 | 승인한 제품이 없어 화면만 띄움 | 미확인 |

### [#412](https://github.com/LLM-Academy/llm-02-p2-team05/pull/412) fix(web): 카탈로그 받기를 "다운로드 ▽" 하나로 (PDF · PNG · HTML) (피드백 19)

- `pmj1124` · `fix/web-catalog-download` → `dev` · 19:53 병합 · 파일 5개 · +21 −4
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - 카탈로그 맨 위의 "PDF 받기" 자리에 "다운로드 ▽" 단추 하나를 두었습니다. 누르면 PDF · PNG · HTML을 고릅니다.
    - 이메일용·인쇄용 어느 탭을 보고 있어도 세 가지를 모두 받을 수 있습니다.
    - 미리보기 안에 따로 있던 "PNG 받기"(이메일용)와 "HTML 받기"(인쇄용)는 뺐습니다. "이미지 복사"와 "수정하기"는 그대로 둡니다.
    - 펼친 목록은 바깥을 누르거나 Esc를 누르면 닫힙니다.

    **왜 바꿨나**
    - 피드백: HTML, PNG 말고도 다운로드▽ → pdf, png, html 이렇게 나와야 합니다. 지금은 받기 단추가 세 곳에 나뉘어 있어 PNG는 이메일용 탭에서만, HTML은 인쇄용 탭에서만 보였습니다.
- 미확인
    - | 5 | PDF를 고르면 인쇄 창이 뜬다 | 인쇄 창이 테스트를 멈춰 누르지 않음, 예전 PDF 받기와 같은 함수 | 미확인 |

### [#413](https://github.com/LLM-Academy/llm-02-p2-team05/pull/413) feat(web): 카탈로그 "계정에 저장하기" (피드백 20)

- `pmj1124` · `fix/web-catalog-save` → `dev` · 19:54 병합 · 파일 6개 · +27 −5
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - 카탈로그 맨 위 "다운로드 ▽" 왼쪽에 "계정에 저장하기" 단추를 넣었습니다.
    - 누르면 단추 옆에 "계정에 저장함 · 날짜"가 나오고, 화면 위에 "내 작업실 › 만든 홍보물 › 카탈로그에서 다시 열 수 있습니다" 알림이 한 번 뜹니다.
    - 내 작업실 › 만든 홍보물 › 카탈로그 줄에 저장한 날을 보여 줍니다.
    - 로그인 전이거나 예시 모드이면 로그인 화면으로 보냅니다.

    **왜 바꿨나**
    - 피드백: 카탈로그에 "계정에 저장하기"가 있어야 합니다.

    **알아 둘 점**
    - 저장 위치는 바꾸지 않았습니다. 지금처럼 로그인한 계정별 브라우저 저장소에 저장하고, 저장 표시와 날짜(`DB.cat.saved`)를 남깁니다. 다른 기기에서도 보이게 하려면 서버 표가 따로 필요합니다.
- 미확인
    - | 5 | 실제 로그인 계정에서 저장된다 | 로컬은 로그인 시안 모드 | 미확인 |

### [#414](https://github.com/LLM-Academy/llm-02-p2-team05/pull/414) fix/optical: 카테고리별 정렬 순서와 글자순·가격 등급 칩 정리

- `seongjihan-19` · `fix/optical-category-sort` → `dev` · 19:54 병합 · 파일 4개 · +83 −21
- 대화 기록: [20261216_optical_category_sort.md](conversations/20261216_optical_category_sort.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 도매몰 목록의 정렬을 카테고리별로 맞추고, 글자순과 가격 등급 칩을 추가했습니다.
    - 브랜드(전체·가격대·고객층·생산지): 추천순 - 글자순 - 문의 많은 순 - 제품 많은 순 - 최근 등록 순
    - 제품(전체·소재·디자인·용도): 추천순 - 글자순 - 가격 등급 순 - 문의 많은 순 - 제품 많은 순 - 최근 등록 순
    - 글자순을 고르면 ㄱ~ㅎ·A~Z 칸을 보입니다. 전체 브랜드 화면에 항상 보이던 칸은 없앴습니다.
    - 가격 등급 순을 고르면 고가·중가·저가 칩을 정렬 버튼 옆에 따로 보여 줍니다.
    - 정렬 버튼은 항목 이름 아래에 둡니다.
    - 브랜드 카테고리(가격대·고객층·생산지) 선택 칩은 제품 수가 0인 값도 보이게 했습니다.

    **왜 바꿨나**
    - 정렬 목록이 요청과 달랐고, 글자순 칸이 항상 보여 화면이 복잡했습니다.
    - 가격 등급 선택이 정렬 메뉴 안에 있어 찾기 어려웠습니다.
    - 브랜드 카테고리 칩은 제품 수가 0인 값을 숨기는 규칙 때문에 예시 데이터에서 모두 사라졌습니다. 0인 값도 보이게 해서 선택 칩이 항상 보이도록 했습니다.
    - 정렬을 바꿔도 분류(카테고리)와 선택 칩은 그대로 유지됩니다.
- 미확인
    - | 6 | 실서버에서 브랜드 카테고리 칩과 정렬이 실제 데이터로 동작한다 | 실서버 DB 화면 | 미확인 |
    - | 7 | 브라우저 콘솔 오류가 없다 | 콘솔 확인 | 미확인 |
    - | 8 | 모바일 화면에서 정렬 줄과 칩이 깨지지 않는다 | 좁은 화면 확인 | 미확인 |

### [#416](https://github.com/LLM-Academy/llm-02-p2-team05/pull/416) feat(web): 카탈로그 저장 뒤 "이어서 할 일" (피드백 21)

- `pmj1124` · `fix/web-catalog-next` → `dev` · 20:08 병합 · 파일 2개 · +18 −4
- 대화 기록: 없음
- 변경 내용

    **무엇을 바꿨나**
    - 카탈로그에서 "계정에 저장하기"를 누르면, 화면 위에 "이어서 할 일" 칸 3개를 보여 줍니다.
      - 안경원에 보내기: 보내기 화면으로 갑니다(`data-sf="new"`).
      - 파일로 받기: 맨 위 "다운로드 ▽" 목록(PDF · PNG · HTML)을 펼칩니다.
      - 내 작업실에서 보기: 내 작업실 › 만든 홍보물 › 카탈로그를 엽니다.
    - ✕로 닫을 수 있고, 다른 화면에 갔다가 돌아오면 다시 나오지 않습니다.

    **왜 바꿨나**
    - 피드백: 계정에 저장한 뒤 이어서 할 것도 같이 나오면 좋겠습니다.
    - 칸 3개의 내용은 글에 정해져 있지 않아, 카탈로그를 만든 뒤 하는 일(보내기 · 받기 · 다시 보기)로 골랐습니다.

### [#417](https://github.com/LLM-Academy/llm-02-p2-team05/pull/417) fix/서버: 나이대 목록 순서를 안경원 웹과 맞춤

- `so-jung0729` · `fix/server-ages-order` → `dev` · 20:38 병합 · 파일 2개 · +34 −1
- 대화 기록: [20261216_server_ages_order.md](conversations/20261216_server_ages_order.md)
- 변경 내용

    **무엇을 바꿨나**
    서버 `shop_vocab.py`의 `AGES`를 `("kids", "young", "middle", "senior")`로 바꿨다.

    **왜 바꿨나**
    `2ef139a`에서 안경원 웹 `auth.js`의 `AGES`가 `kids` 먼저로 바뀌었는데 서버 순서는 그대로여서, `test_vocab_matches_optical_web`이 CI에서 실패했다. 웹 변경이 의도한 것이라 서버를 맞췄다.
- 미확인
    - | 2 | PR의 CI 통과 | Actions | 미확인 |

### [#418](https://github.com/LLM-Academy/llm-02-p2-team05/pull/418) fix/웹: 뒤로 가기 주소·메뉴 닫기·브랜드 정보 순서·카탈로그 생성 중 화면 (피드백)

- `pmj1124` · `fix/web-feedback-nav-brand-catalog` → `dev` · 21:25 병합 · 파일 12개 · +215 −45
- 대화 기록: [20261216_web_feedback_nav_brand_catalog.md](conversations/20261216_web_feedback_nav_brand_catalog.md)
- 변경 내용

    **무엇을 바꿨나**
    - **뒤로 가기·페이지별 주소**: 화면마다 주소에 `?w=`를 남깁니다 (`?w=list`, `?w=brand`, `?w=brand-detail`, `?w=cata`, 제품 단계 `?w=info.0`). 뒤로·앞으로 가기, 새로 고침, 주소로 열기가 그 화면으로 갑니다.
    - **메뉴 닫기**: PC 왼쪽 메뉴는 ☰를 눌렀을 때만 열고, 화면 이동·창 줄임·본문 누름·Esc로 닫습니다.
    - **브랜드 정보 순서**: 늘 1. 파일 올리기부터 엽니다. 파일을 읽어 "고른 것 채우기"를 누르면 세부 정보로 넘어가고, 1단계 아래에 "다음" 단추를 두었습니다.
    - **브랜드 정보 확인 칸**: 721~900px에서도 왼쪽 입력 · 오른쪽 결과 두 단을 지키고, 휴대폰에서는 확인 칸이 위에 붙어 따라옵니다. 소개 글 입력칸이 카드 밖으로 넘치던 것도 고쳤습니다.
    - **저장 단추**: "저장하고 상세페이지 만들기"(제품 파일 올리기로)와 "저장만 하기"(내 작업실로). 넘어간 제품 화면에는 "브랜드 정보를 저장했습니다" 안내 띠와 "제품 파일 올리기" 제목을 둡니다.
    - **제품 추가**: 브랜드 정보가 비어 있어도 브랜드 화면으로 먼저 보내지 않고 바로 제품 등록으로 갑니다.
    - **카탈로그**: AI 생성 중에는 작은 미리보기 대신 화면 전체에 "생성 중"(글·착샷·디자인 진행)을 크게 보여 줍니다. 다운로드 단추의 ▽를 받기 화살표 아이콘으로 바꿨습니다.
    - **카탈로그 이어서 할 일**: "파일로 받기" 칸의 다운로드를 누르면 위쪽 목록이 펼쳐져 세 번째 칸과 닫기(✕)를 가렸습니다. 칸 안에 PDF · PNG · HTML 단추를 바로 두고, 760px 이하에서는 세 칸을 위아래로 둡니다 (전에는 글자가 한 자씩 꺾였음).

    **왜 바꿨나**
    - 뒤로 가기를 누르면 첫 화면으로 갔습니다. 화면 상태를 메모리에만 두고 주소에 남기지 않았기 때문입니다.
    - 메뉴는 화면을 옮길 때 접어도, 다시 그릴 때 저장된 "열림"(기본값)으로 다시 열려 본문을 가렸습니다.
    - 브랜드 정보에 값이 하나라도 있으면(가입 때 적은 담당자 등) 세부 정보가 먼저 떴습니다.
    - 821~900px에서는 한 단으로 바뀌면서 확인 칸이 없는 둘째 열에 놓여 맨 아래로 떨어졌습니다.
    - 제품 보내기 → 제품 추가를 누르면 브랜드 등록부터 나왔습니다. 가입 때 자동으로 채운 정보는 브랜드 정보로 세지 않아 계속 브랜드 화면으로 돌아갔습니다.

    이미 다른 PR로 반영된 피드백 항목은 건드리지 않았습니다: #410(제품 파일·등록), #411(승인 뒤 도매몰), #412(다운로드), #413(계정 저장), #416(이어서 할 일), #402(카탈로그 두 단·미리보기 겹침).
- 미확인
    - | 5 | 파일을 채우면 세부 정보로 넘어감 | AI 읽기 결과를 가짜 값으로 넣고 "고른 것 채우기" | 통과 (실제 AI 서버로는 미확인) |
    - | 9a | 이어서 할 일의 PDF · PNG · HTML 단추가 칸 안에 있고 다른 칸을 가리지 않음, 휴대폰은 한 줄에 한 칸 | 980px·375px에서 저장 뒤 화면 | 통과 (실제 파일 받기는 미확인) |
    - | 9 | 카탈로그 AI 생성 중 큰 화면 | 예시 화면(`?screen=cata`)에서 생성 중 상태로 그림 | 통과 (실제 AI 생성은 미확인) |
    - | 11 | e2e (`apps/web/tests/e2e`) | - | 미확인 |
    - | 12 | 실제 로그인(Supabase)에서 `?w=` 주소 열기 | - | 미확인 |

### [#419](https://github.com/LLM-Academy/llm-02-p2-team05/pull/419) feat/웹: 작업 DB 자동 저장, 끌어다 놓기, 파일 종류 확대, 도매몰 조회 개선

- `so-jung0729` · `feat/web-db-autosave` → `dev` · 21:25 병합 · 파일 23개 · +638 −16
- 대화 기록: [20261216_work_autosave.md](conversations/20261216_work_autosave.md)
- 변경 내용

    **무엇을 바꿨나**
    - 브랜드 웹: 로그인 계정의 작업(브랜드 정보·제품·상세페이지·카탈로그·사진)을 DB(`brand_works`, `brand_work_items`, 비공개 `work-photos`)에 자동 저장하고 다른 기기에서 복원. 저장 상태를 왼쪽 아래에 표시.
    - 로그인 직후 읽기 전의 빈 값이 이 브라우저의 저장된 작업을 덮어쓰던 버그 수정.
    - 브랜드·안경원 웹 모두 끌어다 놓기 추가. 서버가 읽는 파일 종류 확대 (마크다운·JSON·HTML·ODT, DXF·SVG 도면, STL·OBJ·STEP 3D).
    - 안경원 웹의 도매몰 제품 조회를 동시 3개에서 순서대로 1개로, 재시도 간격 확대. `pages_in_mall` 색인 추가.

    **왜 바꿨나**
    - 작업이 `localStorage`에만 있어 서버에 올라간 적이 없었음. 로그에서 `publish_product` 요청 0건.
    - 도매몰 제품 조회가 3초 제한(statement timeout)을 넘겨 24시간 중 5건 실패 (동시 요청이 겹칠 때).

    **리뷰어가 볼 것**
    - Supabase 4sight에 `apps/server/sql/brand_works_v1.sql`, `mall_read_index_v1.sql`을 이미 적용함 (추가만 했고 기존 표·정책은 그대로).
    - 색인이 시간 초과를 얼마나 줄이는지는 측정하지 못함 [미검증]. 정책 변경·제한 시간 변경은 하지 않음.
    - 안경원 웹의 자동 저장은 이미 DB 표에 직접 저장하는 구조라 붙이지 않음 [확인 필요].

### [#420](https://github.com/LLM-Academy/llm-02-p2-team05/pull/420) chore/CI: dev PR 미리보기 배포 끄기

- `so-jung0729` · `chore/ci-no-preview` → `dev` · 21:26 병합 · 파일 4개 · +44 −15
- 대화 기록: [20261216_ci_no_preview.md](conversations/20261216_ci_no_preview.md)
- 변경 내용

    **무엇을 바꿨나**
    - `dev`로 가는 PR에서 Vercel 미리보기 배포를 하지 않음. 브랜드 웹은 AI 서버 테스트만 돌리고 Vercel 단계와 PR 주소 댓글을 건너뜀. 안경원 웹은 PR에서 job 전체를 건너뜀.
    - `main` 병합과 직접 실행(workflow_dispatch)은 그대로 운영 배포.

    **왜 바꿨나**
    - PR #419의 `deploy` 검사가 Vercel 무료 플랜 하루 배포 한도(100회, `api-deployments-free-per-day`)로 실패함. 코드 문제가 아님.
    - PR 트리거를 지우지 않은 이유: AI 서버 테스트가 PR에서 계속 돌아야 하기 때문.

### [#421](https://github.com/LLM-Academy/llm-02-p2-team05/pull/421) docs/자료: Dalion·망원 옵티컬 시연 자료 묶음 추가

- `so-jung0729` · `docs/samples-dalion-pack` → `dev` · 22:55 병합 · 파일 16개 · +769 −2
- 대화 기록: [20261216_dalion_demo_pack.md](conversations/20261216_dalion_demo_pack.md)
- 변경 내용

    **무엇을 바꿨나**
    Dalion(김나래 대표)과 망원 옵티컬(박도윤 사장) 시연용 가상 자료를 추가했습니다. 제품 10종 제작 도면(A3 html), 브랜드·제품 정리, 안경원 10곳 표, 그리고 사장님들이 실제로 들고 있을 법한 단가표·견적서·거래조건·소개서·카톡·폰 메모·매입 장부·거래처 등록 신청서입니다.

    **왜 바꿨나**
    시험할 때 정리된 입력값이 아니라 실제 업무 자료(엑셀, PDF, 메신저, 메모)를 올려 AI가 읽고 거르는지 보기 위해서입니다. DL-08 납기 빈칸, DL-06 반무테/풀림 불일치, 근거 없는 효능 문구 같은 흠을 일부러 넣었습니다. 모든 이름·연락처·숫자는 가상 값입니다.
- 미확인
    - | 2 | 도면 나머지 쪽 (DL-04·05·06·08·10) | 개별 확인 안 함 | 미확인 |
    - | 4 | 앱에 올려 읽히는지 | 실행 안 함 | 미확인 |

### [#422](https://github.com/LLM-Academy/llm-02-p2-team05/pull/422) feat/웹: 문의 카드·대화방·홍보 결과·판매 현황 추가

- `so-jung0729` · `feat/chat-cards` → `dev` · 23:57 병합 · 파일 28개 · +2733 −38
- 대화 기록: [20261216_inquiry_chat_db.md](conversations/20261216_inquiry_chat_db.md)
- 변경 내용

    **무엇을 바꿨나**
    - 안경원 문의를 카드(문의 종류·수량·받고 싶은 날짜·업체 위치·받는 방법·업체 특성·연락 방법)로 보낸다. 샘플 문의는 개수(10개까지)·받고 싶은 색(여러 개)·받을 주소·용도가 필수다. 문의사항은 카드 다음에 글로 따로 올라간다.
    - 브랜드×안경원 한 쌍당 대화방 하나, 읽음 표시, 첨부(10MB·5개·허용 확장자), 홍보 보내기(이미지·HTML·첨부·링크)와 안경원 쪽 홍보 탭(대화와 분리).
    - 브랜드 웹: 받은 문의 카드·대화방, 홍보 결과 대시보드(전체·홍보별·안경원별 보냄·읽음·답함), 판매 현황(카드마다 성사(수량·금액)·불발 표시, 기간·종류·제품별 집계).
    - DB: `apps/server/sql/chat_v1.sql` (대화·메시지·읽음·첨부·홍보·판매 기록 표와 RPC, 비공개 저장소, 옛 문의 이전 함수).

    **왜 바꿨나**
    - 문의가 글 한 줄이라 수량·날짜·주소를 매번 되물어야 했고, 홍보와 대화가 섞였으며, 홍보가 읽혔는지·답이 왔는지 볼 수 없었다.

### [#423](https://github.com/LLM-Academy/llm-02-p2-team05/pull/423) feat/서버: 상세페이지 문구를 제품 중심으로, 길이 제한 없이

- `so-jung0729` · `feat/server-copy-product-only` → `dev` · 23:58 병합 · 파일 4개 · +62 −15
- 대화 기록: [20261216_dalion_copy_prompt.md](conversations/20261216_dalion_copy_prompt.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지·카탈로그 문구 AI가 제품 정보와 카피 중심으로 쓰도록 프롬프트를 바꾸고, 길이 제한을 없앴습니다. 홍보 문장은 한국어로 쓰고 영어는 짧은 단어만 씁니다.

    **왜 바꿨나**
    상세페이지에 브랜드 이야기가 섞여 나왔고, 글이 짧았고, 영어 문장과 한국어 번역이 함께 나와 한국인 대상 홍보 문구로 쓰기 어려웠습니다.
- 미확인
    - | 3 | Dalion 10종 모두 첫 문장이 나온다 | 제품별 1회 생성 | 미확인 (DL-08~10 첫 문장 검수에서 빠짐) |
    - | 5 | 화면에서 상세페이지 반영 | 브라우저 | 미확인 |

## 2026-12-17

### [#424](https://github.com/LLM-Academy/llm-02-p2-team05/pull/424) fix/관리자: 홈 뼈대를 먼저 보이고 지금 움직이는 상태 추가

- `so-jung0729` · `fix/admin-first-paint` → `dev` · 00:11 병합 · 파일 5개 · +105 −7
- 대화 기록: [20261216_admin_first_paint.md](conversations/20261216_admin_first_paint.md)
- 변경 내용

    **무엇을 바꿨나**
    - 관리자 홈 화면의 HTML 뼈대(완료 현황, 지금 점검, 내가 할 일, 메인·부가 기능 T1–T10, 최근 일)를 처음부터 보이게 했습니다. 로그인 확인과 데이터는 뒤에 채웁니다.
    - 홈 맨 위에 "지금 움직이는 것" 칸을 추가했습니다. 실행 중 건수, 실행 사용자, 접속자, 오늘 호출·오류를 `/api/live`로 5초마다 다시 읽습니다. 홈을 떠나면 멈춥니다.

    **왜 바꿨나**
    - 운영 관리자 웹은 화면 전체를 자바스크립트로 그립니다. 로그인 확인이 끝날 때까지 `#app`이 숨겨져 있어서, 처음 열면 빈 화면이 보였습니다.
    - 홈에는 실시간 상태가 없어서, 지금 움직이는 것을 홈에서 바로 보게 하려고 추가했습니다.
- 미확인
    - | 1 | 처음 열 때 홈 뼈대가 바로 보인다 | 배포된 미리보기 주소에서 로그인 전후 화면 확인 | 미확인 |
    - | 2 | 홈 맨 위 "지금 움직이는 것"이 5초마다 값이 바뀐다 | 미리보기에서 로그인 후 실행 중 값이 갱신되는지 확인 | 미확인 |
    - | 3 | 로그인하지 않은 사용자는 로그인 화면이 보인다 | 미리보기 로그아웃 상태에서 확인 | 미확인 |

### [#425](https://github.com/LLM-Academy/llm-02-p2-team05/pull/425) feat/채팅: 견적서·확정서 보내기, 안경원 답하기, 카드에 안경원 이름 추가

- `so-jung0729` · `feat/quote-docs` → `dev` · 00:28 병합 · 파일 15개 · +793 −12
- 대화 기록: [20261217_quote_docs.md](conversations/20261217_quote_docs.md)
- 변경 내용

    - 견적서·확정서: 브랜드가 본 주문·가격 확인 카드에 견적서(단가·납기·유효기간·조건·프로모션 문구 한 줄, 총액=수량×단가), 성사 표시 뒤 확정서(샘플은 금액 없는 확인서)를 카드 내용 자동 채움 → 미리보기 → 보내기로 대화방에 올림
    - 안경원이 견적서에 수락·수정 요청(내용 필수)·거절로 답함 (`quote_reply`), 브랜드 화면에 답이 보임
    - 문의 카드에 안경원 이름·담당자 이름을 서버 트리거가 채워 브랜드 카드에 표시
    - SQL: `apps/server/sql/quote_v1.sql` (chat_v1 뒤에 실행). 설계: `docs/plan/20261217_quote_docs_design_v1.md`

### [#426](https://github.com/LLM-Academy/llm-02-p2-team05/pull/426) fix/서버: 카드 이름 트리거 함수의 호출 권한 회수

- `so-jung0729` · `fix/server-quote-trigger-revoke` → `dev` · 01:08 병합 · 파일 2개 · +16 −0
- 대화 기록: [20261217_quote_trigger_revoke.md](conversations/20261217_quote_trigger_revoke.md)
- 변경 내용

    - `quote_v1.sql`에 `messages_card_who()` 호출 권한 회수 한 줄 추가 (#425 병합 때 빠진 것). 운영 DB에는 이미 같은 내용을 적용함.

### [#429](https://github.com/LLM-Academy/llm-02-p2-team05/pull/429) rename/문서: Dalion·망원 옵티컬 자료를 docs/persona/로 이동

- `so-jung0729` · `rename/docs-persona-folder` → `dev` · 02:02 병합 · 파일 19개 · +39 −9
- 대화 기록: [20261216_dalion_demo_pack.md](conversations/20261216_dalion_demo_pack.md)
- 변경 내용

    **무엇을 바꿨나**
    PR #421이 병합된 뒤에 올린 이동 커밋이 dev에 들어가지 않아 따로 올립니다. 페르소나 자료를 `docs/plan/`에서 `docs/persona/`로 옮깁니다. 내용은 고치지 않고 링크와 README 경로만 맞췄습니다.

    **왜 바꿨나**
    조사 자료나 기획 문서가 아니라 시연 페르소나(김나래 대표, 박도윤 사장)별 자료라서 페르소나 폴더로 모읍니다. 폴더 이름은 영문 소문자 규칙에 맞춰 `persona/brand`, `persona/optical`로 했습니다.
- 미확인
    - | 3 | 브랜드 md의 상대 링크가 열린다 | 링크 대상 파일 존재 확인은 하지 않음 | 미확인 |

### [#432](https://github.com/LLM-Academy/llm-02-p2-team05/pull/432) rename/문서: 브랜드 자료를 about과 product 폴더로 나눔

- `so-jung0729` · `rename/persona-brand-split` → `dev` · 02:02 병합 · 파일 12개 · +32 −6
- 대화 기록: [20261216_persona_brand_split.md](conversations/20261216_persona_brand_split.md)
- 변경 내용

    **무엇을 바꿨나**
    `docs/persona/brand/` 안의 자료를 브랜드 설명(`about/`)과 제품(`product/`) 폴더로 나눴습니다. 내용은 고치지 않았고 상대 링크와 README 경로만 맞췄습니다.

    **왜 바꿨나**
    브랜드 소개·거래 자료와 제품 자료가 한 폴더에 섞여 있어 찾기 어려웠습니다.

    **참고:** #429 → #430 → 이 PR 순서로 쌓여 있어 base는 `docs/persona-product-needs`입니다. 앞 PR이 병합되면 base를 차례로 `dev`로 바꿉니다.
- 미확인
    - | 2 | 브랜드 정리 md 링크가 열린다 | 링크 대상 존재 확인은 하지 않음 | 미확인 |

### [#433](https://github.com/LLM-Academy/llm-02-p2-team05/pull/433) docs/발표: 최종 발표 PPT v7(36쪽)와 내용·대본 v8 올리기 (dev)

- `so-jung0729` · `docs/presentation-ppt-deck-v7-dev` → `dev` · 02:03 병합 · 파일 85개 · +23805 −4
- 대화 기록: [20261217_ppt_deck_final.md](conversations/20261217_ppt_deck_final.md)
- 변경 내용

    **무엇을 바꿨나**
    최종 발표 PPT(36쪽, 편집 가능한 네이티브 PPTX v7)와 내용·대본 md v8을 `presentation/20261218/` 바로 아래에 올렸습니다. 만드는 과정(이전 덱 v1~v6, 내용 v1~v7, 구성안 v2~v11, 생성 스크립트)은 `backup/`, 덱에 쓴 이미지는 `assets/`에 두었습니다. `presentation/README.md` 발표 목록을 갱신했습니다.

    **왜 바꿨나**
    #431로 `presentation`에 올린 같은 자료를 `dev`에도 두기 위해서입니다 (발표 자료 규칙). `presentation/20261218/`에 이미 있던 구성안·근거 보충자료·이미지도 함께 들어옵니다.

### [#434](https://github.com/LLM-Academy/llm-02-p2-team05/pull/434) docs/에이전트: 작업 창 프롬프트와 인수인계 자료 추가

- `so-jung0729` · `docs/agent-window-prompts-2` → `dev` · 02:41 병합 · 파일 6개 · +1230 −0
- 대화 기록: [20261216_agent_window_prompts.md](conversations/20261216_agent_window_prompts.md)
- 변경 내용

    **무엇을 바꿨나**
    작업 창별 프롬프트, 총괄 창 프롬프트, 붙여넣기용 프롬프트(v1·v2), 인수인계 자료를 추가했습니다.

    **왜 바꿨나**
    워크트리 `check-design`에 커밋되지 않고 남아 있던 파일을 최신 `dev` 기준으로 옮겼습니다. 옛 브랜치는 `dev`보다 423커밋 뒤처져 있어 그 위에 커밋하면 `dev`의 변경을 되돌리게 됩니다.
- 미확인
    - | 1 | 프롬프트 내용이 현재 설계와 맞는다 | 읽기 검토 | 미확인 |

### [#435](https://github.com/LLM-Academy/llm-02-p2-team05/pull/435) feat/DB: 안경원 후보 적재 SQL·스크립트와 제외 목록 추가

- `so-jung0729` · `feat/db-shop-candidates-2` → `dev` · 02:43 병합 · 파일 5개 · +260 −1
- 대화 기록: [20261216_shop_candidates.md](conversations/20261216_shop_candidates.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 후보 적재 SQL과 적재 스크립트를 추가하고, 적재에서 제외된 후보 목록 CSV를 추가했습니다. 설계 문서에 한 줄을 고쳤습니다.

    **왜 바꿨나**
    워크트리 `shop-candidates`에 커밋되지 않고 남아 있던 파일을 최신 `dev` 기준으로 옮겼습니다. 옛 브랜치는 `dev`보다 102커밋 뒤처져 있었습니다.
- 미확인
    - | 1 | SQL이 오류 없이 실행된다 | 테스트 DB에서 실행 | 미확인 |
    - | 2 | 적재 스크립트가 제외 목록과 맞게 동작한다 | 스크립트 실행 후 결과 대조 | 미확인 |

### [#436](https://github.com/LLM-Academy/llm-02-p2-team05/pull/436) feat/웹: 그룹별 페이지 구성과 카탈로그 맞춤 화면 반영

- `so-jung0729` · `feat/web-page-by-group-2` → `dev` · 02:43 병합 · 파일 30개 · +642 −133
- 대화 기록: [20261216_page_by_group.md](conversations/20261216_page_by_group.md)
- 변경 내용

    **무엇을 바꿨나**
    그룹별 페이지 구성과 카탈로그 맞춤 화면 변경을 반영했습니다. 새 파일 `catalog_fit.js`가 추가됐고, 스튜디오·발송 흐름·카탈로그·AI 호출 관련 파일이 바뀌었습니다.

    **왜 바꿨나**
    워크트리 `page-compose`에 커밋되지 않고 남아 있던 최신 UI 작업입니다. 옛 브랜치는 `dev`보다 114커밋 뒤처져 있어, 충돌 3파일(`README.md`, `copy.md`, `menu.css`)은 워크트리 최신 쪽을 택해 해결했습니다.
- 미확인
    - | 1 | 그룹별 페이지가 화면에 뜬다 | 로컬 웹 실행 후 확인 | 미확인 |
    - | 2 | 서버 테스트가 통과한다 | `test_promo.py`, `test_t4_catalog.py` 실행 | 미확인 |

### [#437](https://github.com/LLM-Academy/llm-02-p2-team05/pull/437) test/하네스: 체크 프레임 시험 틀과 케이스 자료 반영

- `so-jung0729` · `test/tests-check-frame-2` → `dev` · 02:47 병합 · 파일 10개 · +293 −274
- 대화 기록: [20261216_e2e_check_frame.md](conversations/20261216_e2e_check_frame.md)
- 변경 내용

    **무엇을 바꿨나**
    체크 프레임 시험 틀(하네스)과 케이스 자료를 반영했습니다. 하네스 실행 스크립트, 리포트 스크립트, 워크플로, 시험 케이스 JSON(t1~t9), 시험 자료(fixtures)가 바뀌었습니다.

    **왜 바꿨나**
    워크트리 `test-check-frame`에 커밋되지 않고 남아 있던 변경입니다. 옛 브랜치는 `dev`보다 413커밋 뒤처져 있어 충돌이 많았습니다. 그래서 워크트리의 최신 파일로 덮어썼습니다.
- 미확인
    - | 1 | 하네스가 로컬에서 실행된다 | `run_harness.py` 실행 | 미확인 |
    - | 2 | 워크플로가 CI에서 통과한다 | CI 실행 결과 확인 | 미확인 |

### [#438](https://github.com/LLM-Academy/llm-02-p2-team05/pull/438) fix/관리자: 대시보드 화면 최신 변경 반영

- `so-jung0729` · `fix/admin-dashboard-screens` → `dev` · 02:53 병합 · 파일 5개 · +45 −13
- 대화 기록: [20261216_admin_web_wrapup.md](conversations/20261216_admin_web_wrapup.md)
- 변경 내용

    **무엇을 바꿨나**
    관리자 대시보드 화면을 최신 변경으로 맞췄습니다. 관리자 웹(`admin.js`, `index.html`, `admin.css`), 설정, 시험 파일, 관리자 README와 루트 README가 바뀌었습니다.

    **왜 바꿨나**
    워크트리 `admin-dash`에 커밋되지 않고 남아 있던 최신 변경입니다. 옛 브랜치는 `dev`보다 423커밋 뒤처져 있었습니다. 충돌 6파일은 워크트리 쪽을 택해 해결했습니다.
- 미확인
    - | 1 | 관리자 화면이 뜨고 주요 메뉴가 동작한다 | 로컬 실행 후 확인 | 미확인 |
    - | 2 | 관리자 시험이 통과한다 | `apps/admin/tests` 실행 | 미확인 |

### [#439](https://github.com/LLM-Academy/llm-02-p2-team05/pull/439) feat/계정: 회원 탈퇴 추가 (브랜드·안경원 두 웹)

- `so-jung0729` · `feat/account-withdraw` → `dev` · 03:02 병합 · 파일 7개 · +173 −5
- 대화 기록: [20261217_account_withdraw.md](conversations/20261217_account_withdraw.md)
- 변경 내용

    **무엇을 바꿨나**
    두 웹(브랜드 웹, 안경원 웹)에 회원 탈퇴를 넣었습니다. 계정 관리(브랜드)와 내 매장(안경원)에 [탈퇴하기] 버튼과 확인 창이 생기고, 확인 문구 `탈퇴합니다`를 정확히 적어야 진행됩니다. DB 함수 `delete_my_account()`가 계정을 지웁니다.

    **왜 바꿨나**
    탈퇴 버튼이 있었지만 누르면 아무 일도 없었습니다 (완료 기준 v3 T7-03, 점검 기록 6-4절 2번). 완료 기준 9절 5번의 결정을 따랐습니다.

    처리 순서: 내 업로드 파일 목록을 받음 → 브라우저가 Storage API로 그 파일을 지움 → `delete_my_account`가 `auth.users`를 지움. Supabase는 storage 표를 SQL로 지우지 못하게 막아 두므로 파일은 브라우저가 먼저 지웁니다. 남은 파일이 있으면 DB 함수가 거부합니다.

    계정 한 줄을 지우면 members, brands, products, shops, proposals, conversations 등 `on delete cascade`로 연결된 내 줄이 함께 지워집니다. 대화·AI 기록은 `user_id`만 비워 남깁니다 (`on delete set null`). 같은 계정을 두 웹이 쓰므로 한 번 탈퇴하면 두 웹 모두에서 탈퇴됩니다.
- 미확인
    - | 2 | 확인 문구가 `탈퇴합니다`와 다르면 진행하지 않는다 | 코드 검토 (`submitWithdraw`, `delete_my_account`) | 미확인 (화면에서 입력 확인 안 함) |
    - | 3 | 탈퇴하면 계정과 내 데이터가 지워지고 다시 로그인이 안 된다 (두 웹) | 전용 시험 계정으로 두 웹에서 실행 | 미확인 |
    - | 4 | 안경원 웹 내 매장에 [회원 탈퇴] 확인 창이 뜬다 | 로컬 웹에서 확인 | 미확인 |
    - | 5 | SQL 두 함수가 Supabase에서 실행된다 | Supabase SQL Editor에서 `withdraw_v1.sql` 실행 | 미확인 |

### [#440](https://github.com/LLM-Academy/llm-02-p2-team05/pull/440) feat/관리자: 서비스 현황 홈, 탭 즉시 표시, 화면 방문 기록, 브랜드 웹 같은 모양

- `so-jung0729` · `feat/admin-home-dashboard` → `dev` · 04:19 병합 · 파일 20개 · +804 −63
- 대화 기록: [20261217_admin_home_dashboard.md](conversations/20261217_admin_home_dashboard.md)
- 변경 내용

    **무엇을 바꿨나**
    - 관리자 홈을 점검 현황에서 **서비스 현황 대시보드**로 바꿨습니다 (`GET /api/overview`): 지금 실행 중·오늘 AI 요청·오늘 화면 방문·오늘 오류, 주의할 것, 기능별 오늘 건수·성공률·평균/느린 시간, 어느 화면에 사람이 많이 가나(7일), 최근 7일 추이, 품질 점검 한 줄. 예전 홈은 점검 > 완료 현황으로 옮겼습니다.
    - 탭을 누르면 "불러오는 중..." 없이 화면 틀이 바로 뜹니다. 틀은 `index.html`의 `<template>`에 HTML로 적고, 값만 채웁니다. 한 번 본 화면은 기억하고 로그인 뒤 다른 탭을 미리 읽습니다.
    - 화면 방문 기록: 두 웹의 `track.js`가 화면이 바뀔 때 `track_view()`로 남깁니다 (앱 이름·화면 이름·탭마다 임의 번호만. 로그인 id·글은 안 보냄. 내 컴퓨터·자동 시험 브라우저는 안 보냄).
    - 모든 메뉴에 제목 띠와 공통 스타일을 입혀 브랜드 웹과 같은 분위기로 맞췄습니다.

    **왜 바꿨나**
    - 관리자가 열자마자 알고 싶은 것은 서비스가 지금 멀쩡한지, 기능별로 얼마나 썼는지, 사람이 어디를 많이 보는지입니다. 점검은 개발 품질 확인용이라 첫 화면으로 맞지 않았습니다.
    - 탭마다 서버를 기다리는 동안 빈 화면과 "불러오는 중"만 보였습니다.
- 미확인
    - | 4 | 방문 기록이 실제로 쌓인다 | SQL 실행 + 두 웹 배포 후 확인 | 미확인 |
    - | 5 | 키가 있는 실제 환경에서의 속도 | 내 컴퓨터엔 키가 없음 | 미확인 |

### [#441](https://github.com/LLM-Academy/llm-02-p2-team05/pull/441) fix/서버: 파일을 파일마다 읽고 AI가 전체에서 합치기, Gemini 키 쉼표 입력 허용

- `so-jung0729` · `fix/server-gemini-keys-read-per-file` → `dev` · 04:35 병합 · 파일 8개 · +263 −16
- 대화 기록: [20261217_read_files_per_file_merge.md](conversations/20261217_read_files_per_file_merge.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 정보 "파일 올리기"에서 올린 파일과 붙여 넣은 글을 파일마다 따로 AI가 읽고 검수합니다. 마지막에 AI(`merge_read`)가 전체에서 같은 제품을 묶고, 여러 파일에서 값이 다르게 나온 브랜드 칸의 값을 번호로 고릅니다(값은 새로 만들지 못함). 다른 값은 응답의 `conflicts`로 알립니다. 합치기가 실패하면 이름이 같은 제품만 코드로 합칩니다. Gemini 키를 한 칸에 쉼표·줄바꿈으로 넣어도 나눠 읽고, 구글이 돌려준 오류 사유를 오류 문구와 호출 기록에 남깁니다.

    **왜 바꿨나**
    배포본에서 "AI가 답하지 못했습니다 (400)"이 났습니다. 로컬에서는 키와 모델이 정상이고 재현되지 않아, 원인은 Vercel 쪽 값(키를 쉼표로 한 칸에 넣음)으로 보입니다 `[확인 필요]`. 파일을 한 요청에 모두 보내던 구조도 요청이 커지는 문제가 있어 파일별로 나눴습니다.
- 미확인
    - | 4 | 실제 Gemini로 파일 여러 개를 합친다 | - | 미확인 |
    - | 5 | Vercel 배포본에서 400이 사라진다 | - | 미확인 |

### [#442](https://github.com/LLM-Academy/llm-02-p2-team05/pull/442) fix/관리자: 모든 화면 틀을 먼저 보이고, 홈을 전체·브랜드·안경원으로 나눔

- `so-jung0729` · `fix/admin-blank-screen` → `dev` · 04:47 병합 · 파일 9개 · +230 −75
- 대화 기록: [20261217_admin_blank_screen.md](conversations/20261217_admin_blank_screen.md)
- 변경 내용

    **무엇을 바꿨나**
    - 열자마자 윗줄만 보이던 빈 화면을 고쳤습니다. 로그인한 적이 있는 브라우저는 로그인 확인이 끝나기 전에 메뉴와 화면 틀을 먼저 보여 줍니다.
    - 모든 탭과 상세 화면의 틀을 `index.html`의 `<template>`에 HTML로 적고, "불러오는 중" 글자를 없앴습니다. 서버 응답이 실패해도 틀은 그대로 두고 위에 오류 상자만 보입니다.
    - 홈을 **전체** → AI 서버·응답 모델 → **브랜드 웹 / 안경원 웹 2단**(오늘 요청·성공률·오류·방문, 많이 쓴 기능 3개, 접어 둔 전체 기능 표, 기능별 마지막 성공 시각)으로 바꿨습니다. 글자·칸 구조는 HTML, JS는 값만 채웁니다.
    - 글자·여백·표 머리글 대비를 키워 읽기 쉽게 했습니다.

    **왜 바꿨나**
    - PR #440 뒤에도 틀이 들어 있는 `#app`이 로그인 확인(서버 두 번 왕복)까지 숨겨져 빈 화면이 보였고, 틀이 없는 화면과 서버 실패 때 화면이 비거나 "불러오는 중"만 보였습니다.
- 미확인
    - | 5 | 운영 주소에서 틀이 먼저 보이고 실제 값이 채워진다 | 키가 있는 환경 필요 | 미확인 |
    - | 6 | 모바일 크기 화면 | 확인 안 함 | 미확인 |

### [#443](https://github.com/LLM-Academy/llm-02-p2-team05/pull/443) fix/CI: Vercel 배포(미리보기 포함)는 main에서만 실행

- `so-jung0729` · `fix/ci-deploy-skip-pr` → `dev` · 04:53 병합 · 파일 8개 · +50 −8
- 대화 기록: [20261217_ci_deploy_skip_pr.md](conversations/20261217_ci_deploy_skip_pr.md)
- 변경 내용

    - deploy-admin / deploy-vercel / deploy-optical의 deploy 작업을 `github.ref == 'refs/heads/main' && github.event_name != 'pull_request'`로 통일 (PR 배포 없음, 미리보기도 main에서만)
    - 각 앱(admin, server, web, optical) `vercel.json`에 `ignoreCommand` 추가: `VERCEL_ENV`가 production이 아니면 Vercel Git 연동 빌드를 건너뜀

### [#444](https://github.com/LLM-Academy/llm-02-p2-team05/pull/444) fix/CI: 웹 배포 스크립트가 git의 vercel.json과 합치도록

- `so-jung0729` · `fix/ci-merge-web-vercel-json` → `dev` · 05:05 병합 · 파일 2개 · +39 −3
- 대화 기록: [20261217_deploy_script_merge_vercel_json.md](conversations/20261217_deploy_script_merge_vercel_json.md)
- 변경 내용

    **무엇을 바꿨나**
    `.github/scripts/add_server_to_web.py`가 `apps/web/vercel.json`이 이미 있으면 멈추던 것을, 그 설정(`ignoreCommand` 등)은 두고 `functions`·`rewrites`만 덮어쓰도록 바꿨습니다. `api/`가 이미 있으면 멈추는 것은 그대로입니다.

    **왜 바꿨나**
    커밋 1040a99가 `apps/web/vercel.json`을 git에 올린 뒤로 "웹 배포 (Vercel)"의 `AI 서버를 웹에 합치기` 단계가 "이미 있습니다. 덮어쓰지 않고 멈춥니다."로 실패합니다 (2026-12-17 수동 실행 2번 실패, 로그 확인). 그 결과 `main`에서 운영 배포를 다시 할 수 없고, 환경 변수를 고쳐도 반영할 수 없습니다.
- 미확인
    - | 3 | 실제 Actions 배포가 성공한다 | `main` 반영 후 수동 실행 | 미확인 |

### [#445](https://github.com/LLM-Academy/llm-02-p2-team05/pull/445) chore/CI: 웹·AI 서버 배포를 Vercel Git 연동으로 (main만, 대시보드 Redeploy 가능)

- `so-jung0729` · `chore/web-git-deploy-main-only` → `dev` · 05:10 병합 · 파일 14개 · +118 −141
- 대화 기록: [20261217_web_git_deploy_main_only.md](conversations/20261217_web_git_deploy_main_only.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹과 AI 서버(Vercel 프로젝트 `4sight`)의 배포를 GitHub Actions의 `--prebuilt` 배포에서 **Vercel Git 연동**으로 바꿨습니다.
    - 루트 `vercel.json`: 빌드 명령(`set_login_key.py -`), 출력 폴더 `apps/web`, 서버 함수 `api/index.py`, 재작성 규칙, `ignoreCommand`(운영 배포일 때만 빌드)
    - `api/index.py`: `apps/server/src/main.py`의 앱을 불러 오는 서버 함수 진입점. 루트 `requirements.txt`, `.python-version`
    - `set_login_key.py`: 인자가 `-`면 빌드 환경 변수에서 공개 키를 읽음
    - `deploy-vercel.yml`: 배포하지 않고 AI 서버 테스트만
    - 삭제: `apps/web/vercel.json`(루트로 이동), `add_server_to_web.py`(복사 단계 불필요)

    **왜 바꿨나**
    `--prebuilt` 배포는 Vercel 대시보드에서 Redeploy할 수 없어, 환경 변수(Gemini 키)를 고쳐도 반영하려면 Actions를 돌려야 했습니다. 그마저 `apps/web/vercel.json`(커밋 1040a99) 때문에 `main` 수동 배포가 실패 중이었습니다. 이제 배포는 두 가지뿐입니다: `main`이 바뀔 때 자동, 그리고 대시보드 Redeploy.
- 미확인
    - | 4 | Vercel이 `api/`를 함수로 잡고 빌드가 성공 | 병합 후 첫 배포 | 미확인 |
    - | 5 | `/ai/status`가 켜짐, 대시보드 Redeploy 동작 | 병합 후 확인 | 미확인 |

### [#446](https://github.com/LLM-Academy/llm-02-p2-team05/pull/446) fix/CI: 안경원 배포를 저장소 밖 복사본에서 실행

- `so-jung0729` · `fix/optical-deploy-isolate` → `dev` · 05:13 병합 · 파일 2개 · +23 −1
- 대화 기록: [20261217_optical_deploy_isolate.md](conversations/20261217_optical_deploy_isolate.md)
- 변경 내용

    - deploy-optical.yml: apps/optical을 $RUNNER_TEMP로 복사해 `vercel deploy` 실행. #445에서 생긴 루트 vercel.json(functions: api/index.py) 영향으로 배포가 실패하는 문제 대응

### [#447](https://github.com/LLM-Academy/llm-02-p2-team05/pull/447) fix/CI: 안경원 배포를 원래 방식으로 되돌림 (#446 취소)

- `so-jung0729` · `fix/optical-deploy-revert` → `dev` · 05:22 병합 · 파일 2개 · +13 −3
- 대화 기록: [20261217_optical_deploy_revert.md](conversations/20261217_optical_deploy_revert.md)
- 변경 내용

    - deploy-optical.yml의 `vercel deploy`를 `--cwd apps/optical`로 되돌림 (#446 취소). vercel.json의 ignoreCommand는 그대로

### [#448](https://github.com/LLM-Academy/llm-02-p2-team05/pull/448) feat/웹: 한국어 단일 표시, 착용샷 기획 연동, 카탈로그 흐름 정리

- `so-jung0729` · `feat/web-catalog-ko-wear` → `dev` · 09:17 병합 · 파일 18개 · +218 −106
- 대화 기록: [20261217_catalog_ko_wear.md](conversations/20261217_catalog_ko_wear.md)
- 변경 내용

    **무엇을 바꿨나**
    - 상세페이지·카탈로그·구역 편집의 글을 한국어 한 가지로만 보여 줌 (영어 병기·"한국어 뜻" 체크박스·영어 번역 경고 제거, 영어로 박힌 문구와 편집기 블록 제목을 한국어로).
    - 홍보 기획안에 `wear_shots`(모델·배경·이유, 최대 3)를 더하고, 상세페이지를 만들 때 기획이 정한 장수(2~3장)·모델로 착용샷을 자동 생성. 한 장이 실패해도 이어서 만듦. 기획 호출은 글·사진이 한 번만 하게 합침.
    - 카탈로그: 제품 → 그룹 → AI 추천(내세울 점 + 착용 사진 모델·장수) → 브랜드 확인 → 만들기 순서. 만드는 중은 팝업, 만든 뒤 결과를 크게 보여 주고 수정하기/설정 바꿔 다시 만들기 제공.

    **왜 바꿨나**
    내국인 판매처 대상인데 영어·한국어가 같이 나오고, 착용사진이 고정 모델 하나라 사람이 직접 넣어야 했음. 카탈로그는 단계 순서와 진행 표시가 불편하다는 피드백.

### [#449](https://github.com/LLM-Academy/llm-02-p2-team05/pull/449) feat/웹: 제품 등록 흐름 정리 (단계 안내, 여러 제품 등록, 사진·요약 자동)

- `so-jung0729` · `feat/web-product-flow` → `dev` · 09:19 병합 · 파일 12개 · +233 −23
- 대화 기록: [20261217_web_product_flow.md](conversations/20261217_web_product_flow.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 저장 뒤 제품 등록 4단계 안내, 파일에서 읽은 여러 제품의 제품별 등록과 제품 목록 이동, 제품 목록 줄의 "상세페이지 작성"·"카탈로그 보내기"(보낼 그룹 분기), 파일에서 찾은 사진 자동 배치, 강점 요약 자동 실행과 2단 배치.

    **왜 바꿨나**
    브랜드 정보 다음에 안내 없이 제품 등록이 나오고, 여러 제품을 읽어도 세부 정보는 하나만 보이며, 사진은 안 보이고 요약은 버튼을 눌러야 나왔음. 그룹이 없으면 매칭 화면, 있으면 그룹을 알리고 바꿀지 물음(새 저장 필드 없음). 요약 카드의 "정보가 바뀌었습니다"가 늘 뜨던 비교 오류도 고침.
- 미확인
    - | 6 | 실제 AI 서버, 카탈로그 일괄 등록 뒤 그룹 묻기, 데모 경로 | - | 미확인 |

### [#450](https://github.com/LLM-Academy/llm-02-p2-team05/pull/450) feat/웹: 승인 뒤 화면·보내는 방법 선택·안경원별 메일 문단

- `so-jung0729` · `feat/web-send-flow-fix` → `dev` · 09:19 병합 · 파일 9개 · +136 −55
- 대화 기록: [20261217_web_send_flow_fix.md](conversations/20261217_web_send_flow_fix.md)
- 변경 내용

    **무엇을 바꿨나**
    - 승인 화면: "보내기 전에 확인해 주세요", 단추를 승인하기 · 결과 보기 · 수정하기로 정리, 채울 정보는 "수정하시겠습니까?"로 묻기, 사진 확인 문구 단축.
    - 승인한 바로 뒤 화면: 결과 미리보기를 먼저 보여 주고 안경원 웹으로 보내기 / 메일로 보내기 / 결과 보기 / 수정하기 / 여러 제품 한 번에 보내기를 고르게 함.
    - 보내는 방법(안경원 웹 · 메일 · 둘 다)을 승인 뒤 화면, 상세페이지 결과 화면, 보낼 내용 확인 단계에서 고르게 함.
    - 메일 본문에 안경원별 문단(안경원이 적어 둔 손님·가격대·취향·찾는 조건과 맞은 까닭). 규칙으로 먼저 쓰고 "AI로 이 안경원에 맞춰 쓰기"는 `/ai/message`(`message.md`에 형식 한 줄 추가). 도매몰에 올린 제품만 도매몰 링크.
    - 보내기 화면의 작은 설명글 축소, 메일 안 영어 "CATALOG · SINCE" 한국어로.

    **왜 바꿨나**
    승인 직후인데 "대표님이 승인해야…"로 묻는 등 범주·문구가 틀렸고, 메일이 모두 같은 글이며, 결과에서 바로 보내는 선택이 없었음.
- 미확인
    - | 5 | AI 맞춤 문단 단추, 실제 메일·Gmail 발송 | - | 미확인 |
    - | 6 | 직접 올린 사진이 있는 제품의 승인 화면 | - | 미확인 |
    - | 7 | 기존 e2e (`apps/web/tests/e2e`) | - | 미확인 |

### [#451](https://github.com/LLM-Academy/llm-02-p2-team05/pull/451) feat/웹: 내 작업실 미리보기, 메뉴 정리, 보낸 제작물 상세 추가

- `so-jung0729` · `feat/web-workspace-thumbs` → `dev` · 09:22 병합 · 파일 7개 · +185 −23
- 대화 기록: [20261217_web_workspace_thumbs_sent_detail.md](conversations/20261217_web_workspace_thumbs_sent_detail.md)
- 변경 내용

    **무엇을 바꿨나**
    - 내 작업실 첫 화면의 제작물·내 제품 칸에 상세페이지·카탈로그 표지·착용샷·제품 사진 미리보기와 승인 여부·만든 날을 표시했습니다. 방치돼 있던 `wsSum`·`wsTile` 요약 칸도 대시보드에 되살렸습니다.
    - 왼쪽 메뉴 맨 위에 "내 작업실" 묶음(대시보드, 안경원 소통[받은 문의 / 보낸 제작물], 제품, 제작물, 브랜드 정보)을 추가했습니다.
    - 보낸 제작물 카드에 썸네일을 넣고, 누르면 보낸 글·메일 본문·받는 사람·그룹 이름과 함께 보낸 상세페이지·카탈로그 미리보기를 보는 상세를 만들었습니다. 보낼 때 `msg`·`mail`·`to`·`grp`·`cat`을 기록에 함께 저장하며, 칸이 없는 옛 기록도 오류 없이 열립니다.

    **왜 바꿨나**
    - 작업실에 제작물·제품 이미지가 안 나오고, 안경원 소통이 메뉴에 없고, 보낸 제작물의 내용을 볼 수 없다는 사용자 피드백.
- 미확인
    - | 4 | 직접 보내는 곳의 메일 스냅샷 | `sfSnap` 직접 호출 | 통과 (실제 발송 미확인) |
    - | 5 | 로그인 계정(Supabase)에서 저장 후 다시 읽기 | - | 미확인 |

### [#452](https://github.com/LLM-Academy/llm-02-p2-team05/pull/452) feat/웹: 도매몰 브랜드관 소개 생성기와 그룹·매칭 한 화면 통합

- `so-jung0729` · `feat/web-mall-brand-intro` → `dev` · 10:09 병합 · 파일 16개 · +443 −20
- 대화 기록: [20261217_mall_brand_intro.md](conversations/20261217_mall_brand_intro.md)
- 변경 내용

    - 도매몰 등록을 "브랜드관"(제품 없음)과 "상품 등록"으로 분리. 브랜드관은 `save_brand_profile`만 호출.
    - 브랜드 소개 생성기: 서버 `/ai/brand_intro`가 브랜드 사실만으로 한 줄·소개 글·만드는 생각·눈여겨볼 강점 초안을 씀. 제품 이름·정보에 없는 숫자·근거 없는 강점은 코드가 거름. 연혁·공장·공정·품질은 AI가 쓰지 않고 대표가 적도록 빈 칸을 안내. 초안은 대표가 "채우기"를 누르고 고친 뒤 올림.
    - 안경원 그룹과 AI 안경원 매칭을 메뉴 하나("안경원 그룹·매칭"), 탭 한 화면으로 합침.
    - `apps/server/sql/ai_calls_v16.sql` 추가(호출 기록 허용 목록에 brand_intro).

### [#453](https://github.com/LLM-Academy/llm-02-p2-team05/pull/453) feat/웹: 제작 화면 세 곳에 상세페이지·카탈로그·착용샷 탭 추가

- `so-jung0729` · `feat/web-make-together` → `dev` · 10:11 병합 · 파일 6개 · +46 −7
- 대화 기록: [20261217_make_tabs.md](conversations/20261217_make_tabs.md)
- 변경 내용

    - 제작 메뉴의 상세페이지·카탈로그·착용샷 화면 위에 같은 탭을 둠.
    - 상세페이지 화면에 `[상세페이지와 카탈로그 함께 만들기]` 추가: 상세페이지를 만든 뒤 "카탈로그를 이어서 만들 차례" 안내와 탭 표시를 띄우고, 카탈로그에는 그 제품 하나만 골라 둠. AI를 자동으로 이어 돌리지는 않음.

### [#454](https://github.com/LLM-Academy/llm-02-p2-team05/pull/454) feat/웹: 상세페이지 메뉴 카드 화면, 늘 보이는 단추, 편집 화면 잘림 고치기

- `pmj1124` · `feat/web-pages-cards` → `dev` · 10:20 병합 · 파일 8개 · +150 −74
- 대화 기록: [20261217_web_pages_cards.md](conversations/20261217_web_pages_cards.md)
- 변경 내용

    **무엇을 바꿨나**
    상세페이지 메뉴를 제품 카드 화면으로 바꾸고(맨 앞 "+ 제품 추가", 카드 한 번 누르기, 만들기 뒤 6초 취소), 마우스를 올려야 보이던 글자·단추를 늘 보이게 했습니다. '확인 전' 칩은 검정, 만든 홍보물 처음 보기는 앨범입니다. 메뉴를 접으면 편집 도구 띠가 편집 패널을 가리던 문제도 고쳤습니다.

    **왜 바꿨나**
    - 상세페이지는 제품마다 하나만 만드는데(50a0347), 이미 만든 제품을 고르면 "이미 만든 제품입니다"로 막혀서 고칠 길이 없었습니다.
    - 클릭 수와 읽을 글자를 줄이고(Canva 목록·Notion 갤러리 보고 만든 E안), 무엇을 누르면 되는지 미리 보이게 했습니다.
    - PR 451에서 왼쪽 메뉴가 화면 위에 덮이는 방식으로 바뀌면서, 고정된 편집 도구 띠(76px) 자리를 비우던 규칙이 무시되어 패널 앞부분과 "디자인" 단추가 가려졌습니다 (dev에서도 같음).

    **PR 453과 합치기**
    PR 453(제작 화면 탭 + 상세페이지와 카탈로그 함께 만들기)이 같은 `page_list.js`를 고쳐 dev를 합쳤습니다. 위쪽 탭 줄과 "카탈로그를 이어서 만들 차례" 안내는 그대로 두고, 함께 만들기 단추는 옛 고르기 화면 대신 카드마다 오른쪽 아래 `카탈로그도 만들기`로 옮겼습니다(만든 제품은 바로 카탈로그, 안 만든 제품은 상세페이지를 만들고 이어서 안내). @so-jung0729 님 확인 부탁드립니다.
- 미확인
    - | 7 | e2e T3 | 로컬에 Playwright 브라우저 없음 | 미확인 |
    - | 8 | 실제 AI 서버로 만들기·취소 | 서버 안 켬 | 미확인 |
    - | 9 | 정보 줄 "고치기" 늘 보임 | 이 모양을 쓰는 화면을 못 찾음 | 미확인 |

### [#455](https://github.com/LLM-Academy/llm-02-p2-team05/pull/455) fix/optical: 제품 색 박스 제거, 다른 안경 4개, 시작한 이야기 2문장

- `seongjihan-19` · `fix/optical-item-brand-tweaks` → `dev` · 10:20 병합 · 파일 2개 · +46 −4
- 대화 기록: [20261217_optical_item_brand_tweaks.md](conversations/20261217_optical_item_brand_tweaks.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원 웹 제품 페이지와 브랜드관의 표시를 세 가지 고쳤습니다. (1) 제품 이미지 아래 컬러명 박스와 "기타" 박스 제거 (2) "이 브랜드의 다른 안경"을 4개만 표시 (3) 브랜드관 "시작한 이야기"를 기존 문장의 앞 두 문장만 표시.

    **왜 바꿨나**
    이미지 아래 색상 박스가 불필요하게 보였고, 다른 안경 목록이 길었으며, 브랜드 이야기가 길어 소개 화면이 무거웠습니다. 색상 정보는 스펙 표의 "색상" 행에 그대로 남아 있습니다.
- 미확인
    - | 4 | 실제 배포 화면에서 위 세 가지가 보인다 | 4sight-optical.vercel.app | 미확인 (배포 후 확인 필요) |

### [#456](https://github.com/LLM-Academy/llm-02-p2-team05/pull/456) fix/관리자: 점검 기준 T11~T20 추가와 점검 끝내기·종합 검토·UI 평가 화면

- `so-jung0729` · `fix/admin-check-tracks` → `dev` · 10:46 병합 · 파일 13개 · +963 −17
- 대화 기록: [20261217_admin_check_tracks.md](conversations/20261217_admin_check_tracks.md)
- 변경 내용

    **무엇을 바꿨나**
    점검 기준에 트랙 T11~T20(제품 문의, 문의 AI, 대화, 안경원 AI, 착용, 그룹 묶기, 라이브, 부가 기능, 흐름 점검, 끊긴 버튼)을 더하고, 관리자 점검 화면에 [점검 끝내기]·[종합 검토 시작]·UI 평가 입력 폼을 만들었습니다.

    **왜 바꿨나**
    기준 표(`check_items`)가 T1~T10만 받아 새 기준을 넣으면 점검 만들기가 500으로 막혔고(정규식 3곳 포함), 점검을 끝내는 길·종합 검토를 시작하는 길·UI 평가를 넣는 길이 화면에 없어 승인 조건을 채울 수 없었습니다. 기준이 이미 DB에 있으면 파일의 새 기준이 안 들어오는 문제도 고쳤습니다.
- 미확인
    - | 3 | 화면 3개가 브라우저에서 동작한다 | - | 미확인 (문법 검사만 `node --check` 통과) |
    - | 4 | 종합 검토 자동 실행이 결과를 등록한다 | GitHub Actions | 미확인 |

### [#458](https://github.com/LLM-Academy/llm-02-p2-team05/pull/458) fix/웹: 등록→상세→카탈로그→매칭→보내기 이동 연결과 그룹 화면 서버 연결

- `so-jung0729` · `fix/web-flow-groups` → `dev` · 10:47 병합 · 파일 12개 · +213 −18
- 대화 기록: [20261217_web_flow_groups.md](conversations/20261217_web_flow_groups.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹에서 제품 등록 → 상세페이지 → 카탈로그 → 매칭 → 보내기 사이의 끊긴 이동을 이었습니다. 상세페이지 승인 화면에 카탈로그·착용샷·매칭 카드, 카탈로그에서 보내기를 누르면 제품이 미리 골라짐, 매칭 화면의 도매몰 올리기·승인 안내, 되돌아가기, 안경 정보 적기가 가격대 칸으로 가기, 착용 화면의 제품 0개 안내입니다. 안경원 그룹 화면은 예시 데이터 대신 서버 그룹과 이어지고, 고른 그룹의 안경원이 보내기 2단계에 미리 선택됩니다. AI가 꺼져 있으면 제품 등록 첫 화면에서 직접 입력으로 계속할 수 있습니다.

    **왜 바꿨나**
    끊긴 버튼 지도(`docs/research/20261217_button_map_v1.md`, 관리자 PR에 포함) B1~B9. 순서대로 쓰려면 메뉴로 돌아가야 했고, 그룹 화면은 서버와 이어지지 않았으며, AI 서버가 꺼지면 등록이 첫 단계에서 막혔습니다.
- 미확인
    - | 4 | 합친 뒤 브라우저에서 등록→보내기 흐름 | - | 미확인 |
    - | 5 | 그룹의 안경원 번호가 보내기 화면의 번호와 같은 체계 | - | 미확인 `[미검증]` |

### [#457](https://github.com/LLM-Academy/llm-02-p2-team05/pull/457) fix/서버: 소개글 AI 스타일 한도를 선택지 수(5개)에 맞춤

- `so-jung0729` · `fix/server-intro-style-limit` → `dev` · 10:47 병합 · 파일 3개 · +37 −1
- 대화 기록: [20261217_server_intro_style_limit.md](conversations/20261217_server_intro_style_limit.md)
- 변경 내용

    **무엇을 바꿨나**
    소개글 AI 초안 요청(`IntroIn`)의 스타일 최대 개수를 4에서 5로 늘렸습니다.

    **왜 바꿨나**
    안경원 웹의 스타일 선택지가 5개인데 서버는 4개까지만 받아, 5개를 다 고르면 422로 초안이 실패했습니다.
- 미확인
    - | 3 | 실제 AI로 초안이 나온다 | - | 미확인 |

### [#459](https://github.com/LLM-Academy/llm-02-p2-team05/pull/459) fix/안경원: 카드 문의가 보낸 문의에 보이게 하고 대화 진입·매장 저장 끊김 고침

- `so-jung0729` · `fix/optical-ask-inbox-save` → `dev` · 10:47 병합 · 파일 10개 · +145 −38
- 대화 기록: [20261217_optical_ask_inbox_save.md](conversations/20261217_optical_ask_inbox_save.md)
- 변경 내용

    **무엇을 바꿨나**
    - 카드(샘플·본 주문·가격 조건)로 보낸 문의가 '보낸 문의'·문의함·제품 상세 버튼("문의 보냄 · 대화 보기")·제안 상태("문의함")에 반영됩니다. 대화방의 문의 카드를 읽어 합치는 방식이라 SQL 변경이 없습니다.
    - 옛 문의 경로·예시 안경으로 보낸 뒤 성공 화면이 '보낸 문의'로 가고, 색을 여러 개 골라도 40자 제한에서 거절되지 않습니다.
    - 헤더에 '제안·문의' 링크와 새 알림 배지, 내 매장에 받은 제안·대화·홍보·보낸 문의 바로가기. 문의 화면에 제품 상세·목록으로 돌아가는 링크.
    - 대화의 이미지 첨부가 보이고, 대화 불러오기 실패 때 '다시 시도'가 있습니다. 문의 AI 초안이 고른 색을 반영합니다.
    - 내 매장 저장이 실패하면 "저장했습니다" 대신 실패 안내를 보이고 창을 닫지 않습니다. 소개글 AI가 422일 때 이유를 보입니다.

    **왜 바꿨나**
    끊긴 버튼 지도 O1~O9 (`docs/research/20261217_button_map_v1.md`, 관리자 PR에 포함). 카드로 보낸 문의가 어디에도 안 보였고, 대화·견적서 화면으로 들어가는 상시 링크가 없었으며, 매장 저장 실패가 숨겨졌습니다.
- 미확인
    - | 4 | 실제 Supabase에서 카드 → 보낸 문의 | - | 미확인 |
    - | 5 | 브라우저에서 직접 눌러 보기 | - | 미확인 |

### [#460](https://github.com/LLM-Academy/llm-02-p2-team05/pull/460) docs/README: ai_calls_v16 적용 완료 표시

- `so-jung0729` · `docs/readme-ai-calls-v16` → `dev` · 10:47 병합 · 파일 2개 · +18 −1
- 대화 기록: [20261217_readme_ai_calls_v16.md](conversations/20261217_readme_ai_calls_v16.md)
- 변경 내용

    - README의 `ai_calls_v16.sql` "실행 필요" 문구를 적용 완료(2026-12-17, 실제 호출 기록은 `[미확인]`)로 고침.

### [#461](https://github.com/LLM-Academy/llm-02-p2-team05/pull/461) fix/optical: 추천 이유를 매장 정보 기반 문구로 바꿈

- `seongjihan-19` · `fix/optical-reason-display` → `dev` · 11:07 병합 · 파일 2개 · +71 −9
- 대화 기록: [20261217_optical_reason_display.md](conversations/20261217_optical_reason_display.md)
- 변경 내용

    **무엇을 바꿨나**
    추천 이유 문구를 고쳤습니다. (1) 제품 이유: 매장 손님 나이대·소개 키워드를 앞에 두고, "찾는 기준 기준에 맞춰 고른 안경입니다."로 끝냄. 사양 숫자는 쓰지 않음 (2) 브랜드 이유: 같은 앞부분 뒤에 "{브랜드}에는 맞는 안경이 N개 있습니다."로 끝냄. 제품 설명은 넣지 않음 (3) 추천 이유 상자의 매칭 기준·제품 이름 칩과 제품 페이지의 "맞춤 안경 N위"를 지움.

    **왜 바꿨나**
    브랜드와 제품 이유가 같아 보였고, 항목을 그대로 나열한 문장이 단조로웠습니다. 매장 정보를 바탕으로 한 추천 문구가 필요했습니다.
- 미확인
    - | 3 | 소개 글 전체를 읽고 쓴 이유 | AI 없이는 불가. 키워드 4개만 봄 | 미확인 (설계상 한계, 결정 필요) |
    - | 4 | 실제 배포 화면 | 4sight-optical.vercel.app | 미확인 |

### [#462](https://github.com/LLM-Academy/llm-02-p2-team05/pull/462) fix/optical: 제품·브랜드 추천 이유는 AI 결과가 있을 때만 표시

- `seongjihan-19` · `fix/optical-ai-only-reason` → `dev` · 11:17 병합 · 파일 2개 · +49 −2
- 대화 기록: [20261217_optical_reason_ai_only.md](conversations/20261217_optical_reason_ai_only.md)
- 변경 내용

    **무엇을 바꿨나**
    제품·브랜드 추천 이유를 AI 결과가 있을 때만 보여 줍니다. (1) 제품 페이지: AI 추천 줄(찾는 안경 추천)이나 AI 제품 목록에 든 제품만 AI가 쓴 이유를 보여 줌. 그 밖의 제품에는 이유 상자가 없음 (2) 브랜드 페이지: AI 결과가 있을 때만 이유를 보여 줌.

    **왜 바꿨나**
    규칙으로 만든 문장이 모든 제품에 붙어서, AI 추천 줄에서 들어간 제품은 이유가 없고 다른 제품은 이유가 보이는 어긋남이 있었습니다. 추천 이유는 AI가 쓴 것만 보여 줘야 합니다.
- 미확인
    - | 4 | 실제 AI 결과가 있는 배포 화면 | 4sight-optical.vercel.app | 미확인 |

### [#463](https://github.com/LLM-Academy/llm-02-p2-team05/pull/463) feat/optical: 한눈에 비교 후보를 팝업에서 4개 고르기

- `seongjihan-19` · `feat/optical-candidate-pick` → `dev` · 11:18 병합 · 파일 4개 · +97 −4
- 대화 기록: [20261217_optical_candidate_pick.md](conversations/20261217_optical_candidate_pick.md)
- 변경 내용

    **무엇을 바꿨나**
    AI 추천의 "한눈에 비교"에서 "찾는 안경 추천에서 N개" 글자를 "후보 바꾸기" 버튼으로 바꿨습니다. 버튼을 누르면 "매장이 찾는 안경 추천"에 나온 안경 가운데 4개를 고르는 팝업이 열리고, 적용하면 비교표가 고른 4개로 바뀝니다. 팝업 안 안경은 한 줄에 2개씩 보이고, 닫기는 오른쪽 위 ✕ 버튼입니다.

    **왜 바꿨나**
    비교표에 들어갈 제품을 매장이 직접 고를 수 있어야 한다는 요청이 있었습니다.
- 미확인
    - | 5 | 실제 배포 화면 | 4sight-optical.vercel.app | 미확인 |

### [#464](https://github.com/LLM-Academy/llm-02-p2-team05/pull/464) fix/optical: 맞춤 브랜드·함께 들일 안경을 추천 제품 기준으로 바꿈

- `seongjihan-19` · `feat/optical-brand-from-picks` → `dev` · 11:51 병합 · 파일 4개 · +73 −6
- 대화 기록: [20261217_optical_picks_brand_source.md](conversations/20261217_optical_picks_brand_source.md)
- 변경 내용

    **무엇을 바꿨나**
    - 맞춤 브랜드와 브랜드와 함께 들일 안경을 '매장이 찾는 안경 추천'에 나온 제품 기준으로 만듭니다. 맞춤 브랜드는 추천 제품의 브랜드를 많이 나온 순으로, 함께 들일 안경은 브랜드당 추천 제품 최대 2개로 보여 줍니다. 추천 결과가 없으면 두 항목을 숨깁니다.
    - 항목 이름 줄 오른쪽에 더보기 버튼을 두고, 4개를 넘을 때만 보입니다. 테두리 없이 글자만 씁니다.
    - 카드 제목 "매장 전체"는 화면에서 지웁니다. AI에 보내는 카드 이름은 그대로입니다.

    **왜 바꿨나**
    규칙으로 고르던 목록은 기준이 넓어서 카드가 너무 많았습니다. 두 항목을 '매장이 찾는 안경 추천'과 같은 기준으로 맞추기 위해서입니다.
- 미확인
    - | 5 | 실제 배포 화면 | 4sight-optical.vercel.app | 미확인 |

### [#465](https://github.com/LLM-Academy/llm-02-p2-team05/pull/465) feat/웹: 브랜드관 소개 AI가 모자란 정보를 되묻기

- `so-jung0729` · `feat/web-brand-intro-ask` → `dev` · 12:11 병합 · 파일 7개 · +106 −12
- 대화 기록: [20261217_brand_intro_ask.md](conversations/20261217_brand_intro_ask.md)
- 변경 내용

    - `brand_intro`가 초안과 함께 질문 한 개를 돌려줌 (최대 2번, 같은 질문·연락처·제품 이름이 든 질문은 버림). 대표의 대답은 `대답 1`, `대답 2`로 근거에 쓰고 이메일·전화번호는 가림
    - 도매몰 브랜드관 화면에 질문 칸 추가: 답하고 다시 쓰기 / 묻지 않고 이 초안 쓰기
    - 안경원 쪽 `wishes_chat`의 되묻기 방식을 가져옴. 다른 화면은 이번에 하지 않음

### [#466](https://github.com/LLM-Academy/llm-02-p2-team05/pull/466) feat/웹: 상세페이지 홍보 기획 AI가 모자란 정보를 되묻기

- `so-jung0729` · `feat/web-promo-plan-ask` → `dev` · 12:11 병합 · 파일 7개 · +107 −13
- 대화 기록: [20261217_promo_plan_ask.md](conversations/20261217_promo_plan_ask.md)
- 변경 내용

    - `promo_plan`(상세페이지만)이 기획안과 함께 질문 한 개를 돌려줌 (최대 2번, 같은 질문·연락처가 든 질문은 버림, 카탈로그는 묻지 않음). 대답은 `대답 1`, `대답 2`로 근거에 쓰고 이메일·전화번호는 가림
    - 상세페이지 대화 창에 질문이 올라오고, 다음 입력이 답이 됨. 답하면 기획과 글을 다시 씀. "건너뛰기"로 생략
    - 브랜드관 소개 되묻기(#465)와 같은 방식. 두 PR은 서로 다른 파일이라 순서 상관없이 병합 가능
    - 알려진 한계: 질문이 떠 있는 동안은 일반 수정 요청도 답으로 받아들여짐 ("건너뛰기"로 해제)

### [#467](https://github.com/LLM-Academy/llm-02-p2-team05/pull/467) fix/optical: 제품 화면 제품 정보 칸을 스크롤해도 보이게 고정

- `seongjihan-19` · `feat/optical-sticky-buybox` → `dev` · 12:11 병합 · 파일 3개 · +53 −2
- 대화 기록: [20261217_optical_sticky_buybox.md](conversations/20261217_optical_sticky_buybox.md)
- 변경 내용

    **무엇을 바꿨나**
    - 제품 화면(웹)의 오른쪽 제품 정보 칸이 스크롤해도 화면 위쪽에 계속 보이도록 고정했습니다. 칸의 안쪽 스크롤은 없앴습니다.
    - 상세페이지는 사진 아래 왼쪽 열로 옮기고, "이 브랜드의 다른 안경"은 전체 너비로 아래에 둡니다.

    **왜 바꿨나**
    제품 정보를 보면서 상세페이지를 읽을 수 있어야 한다는 요청이 있었습니다.
- 미확인
    - | 5 | 실제 배포 화면 | 4sight-optical.vercel.app | 미확인 |

### [#468](https://github.com/LLM-Academy/llm-02-p2-team05/pull/468) feat/웹: 파일 읽기에서 값이 다르게 읽힌 칸을 AI가 되묻기

- `so-jung0729` · `feat/web-read-ask` → `dev` · 12:23 병합 · 파일 4개 · +48 −2
- 대화 기록: [20261217_read_ask.md](conversations/20261217_read_ask.md)
- 변경 내용

    - 정보 입력(파일 올리기)의 읽은 결과 화면에서, 파일마다 값이 다르게 읽힌 칸(서버가 이미 돌려주던 `conflicts`)을 AI의 질문으로 보여 줌: "OO 값이 파일마다 다르게 적혀 있습니다. 어느 쪽이 맞나요?" + 두 값 버튼, 한 번에 2개까지
    - 고른 값으로 채울 목록이 바뀌고 질문은 사라짐. 서버는 바꾸지 않음
    - 정보 입력은 파일을 읽는 흐름이라 앞의 두 화면(#465, #466)과 달리 대화가 아니라 값 고르기로 함

### [#469](https://github.com/LLM-Academy/llm-02-p2-team05/pull/469) fix/웹: 판매처 찾기를 로그인 상태에 따라 나눔

- `seongjihan-19` · `fix/web-start-route` → `dev` · 12:23 병합 · 파일 2개 · +42 −1
- 대화 기록: [20261217_web_start_route.md](conversations/20261217_web_start_route.md)
- 변경 내용

    **무엇을 바꿨나**
    - 메인 "판매처 찾기" 버튼: 로그아웃 상태는 로그인 화면, 로그인 상태는 AI 안경원 매칭 화면으로 보냅니다.

    **왜 바꿨나**
    - 기존: 로그아웃 상태에서 회원가입 화면으로 갔고, 로그인 상태에서는 작업실(또는 브랜드 정보)로 갔습니다. 요청한 동작과 달랐습니다.
- 미확인
    - | 3 | 실제 Supabase 로그인 상태에서 1, 2가 같다 | 테스트 계정으로 배포 전 확인 | 미확인 |
    - | 4 | 배포 사이트에서 1, 2가 같다 | 병합·배포 뒤 확인 | 미확인 |

### [#470](https://github.com/LLM-Academy/llm-02-p2-team05/pull/470) feat/optical: 소개글·문의 초안 AI가 모자란 정보를 되묻기

- `so-jung0729` · `feat/optical-draft-ask` → `dev` · 12:36 병합 · 파일 11개 · +124 −21
- 대화 기록: [20261217_optical_draft_ask.md](conversations/20261217_optical_draft_ask.md)
- 변경 내용

    - 안경원 웹의 매장 소개글 초안(`intro_draft`)과 샘플 문의 초안(`inquiry_draft`)이 초안과 함께 질문 한 개를 돌려줌 (최대 2번, 같은 질문·연락처가 든 질문은 버림). 사장님의 대답은 입력으로 들어가 다시 쓸 때 반영
    - 소개글 창과 문의 글칸 아래에 질문 칸 추가: 답하고 다시 쓰기 / 묻지 않기
    - 앞의 되묻기 PR(#465, #466, #468)과 같은 방식이고 서로 다른 파일이라 병합 순서는 상관없음

### [#471](https://github.com/LLM-Academy/llm-02-p2-team05/pull/471) feat/서버: 기획 에이전트와 도구 호출 도입, 카탈로그 새로 짜기, 맞춤 메일 제거

- `so-jung0729` · `feat/server-agent-planner` → `dev` · 14:52 병합 · 파일 37개 · +3699 −504
- 대화 기록: [20261217_agent_planner_v2_server.md](conversations/20261217_agent_planner_v2_server.md)
- 변경 내용

    **무엇을 바꿨나**
    - 홍보물 만들기를 기획 에이전트가 도구(search_brand, get_facts, get_group, search_refs, check_copy, check_page, wear_photo)로 자료를 찾아 방향을 정하고, 글·디자인·착샷이 병렬로 돌고, 비평 AI가 낮은 갈래를 1회 다시 돌리는 구조로 바꿈 (`POST /ai/promo`). 도구 호출은 코드 문지기(`Toolbox`)가 허용·반복·횟수를 막고 승인·보내기 도구는 없음.
    - 카탈로그를 고정 틀 없이 AI가 새로 짬. 글자는 칸에만 들어가고 코드가 검사하며, 실패하면 기존 틀로 대신.
    - 읽기: Office 원본을 AI에 직접 보내고(안 되면 글로 대체), 첫 읽기 뒤 빈 칸을 search_source·view_file·search_brand로 되짚어 채움. 원문 인용 검사와 검수 AI를 통과한 값만 들어감. `/ai/read`가 선택 입력 `brand`를 받아 다른 값을 conflicts로 알림.
    - 추천 에이전트(`POST /ai/recommend`)와 공용 도구 반복(`scout`) 추가.
    - 맞춤 메일 기능과 `/ai/group/mail`·`/promo/drafts`·`/promo/sent` 삭제. 웹 `promo_group.js`는 카탈로그 만들기·승인만 남김. 웹 `catalog_tpl.js`는 새로 짠 카탈로그를 그림.
    - 구현 확인표, 지시문 모음, AI 설계 문서 추가.

    **왜 바꿨나**
    - 구조도 v4 기준으로 읽기·추천·자료 만들기에서 AI가 필요할 때만 도구를 부르게 하고, 고정 틀과 맞춤 메일을 없애기 위해.

### [#472](https://github.com/LLM-Academy/llm-02-p2-team05/pull/472) feat/웹: 카테고리를 왼쪽에 늘 펼치고 화면 배경색을 따르게 함

- `seongjihan-19` · `feat/web-login-menu` → `dev` · 14:56 병합 · 파일 8개 · +134 −26
- 대화 기록: [20261217_web_login_menu.md](conversations/20261217_web_login_menu.md)
- 변경 내용

    **무엇을 바꿨나**
    - 왼쪽 "카테고리"를 가로 화면에서 늘 펼쳐 둠 (폭 200px, 스크롤 없이 전부 보임). ☰로 접고 펼침.
    - 카테고리 배경은 지금 보이는 화면의 배경색을 따름. 첫 화면은 메인 이미지와 같은 검정, 다른 화면은 흰색 (`paintSide`).
    - 첫 화면에도 카테고리를 넣음. 카테고리에서 내 작업실 묶음은 뺌 (내 작업실은 위쪽 줄에서 엶).
    - 위쪽 줄 띠를 화면 전체 폭으로 검정색으로 맞춤.
    - 로그인 화면에서 로그인하면 메인 화면으로 감.

    **왜 바꿨나**
    - 안경원 웹(`apps/optical/`)처럼 카테고리를 상시 보이게 하고 접을 수 있게 해 달라는 요청.
    - 판매처 찾기 분기(PR #469)는 이미 `dev`에 있고, 이 브랜치는 `dev` 최신 기준으로 다시 맞춤.
- 미확인
    - | 7 | 실제 Supabase 로그인 후 메인 화면 | - | 미확인 |
    - | 8 | 배포 사이트 확인 | - | 미확인 |
    - | 9 | 모바일 (820px 이하) 레이아웃 | - | 미확인 |
    - | 10 | 편집 화면(홍보물 고치기)의 메뉴 | - | 미확인 |

### [#473](https://github.com/LLM-Academy/llm-02-p2-team05/pull/473) fix/웹: 추천 판매처 찾기를 AI 안경원 매칭으로 연결, 카테고리 색 기준 수정

- `seongjihan-19` · `feat/web-login-menu` → `dev` · 15:05 병합 · 파일 3개 · +10 −2
- 대화 기록: [20261217_web_login_menu.md](conversations/20261217_web_login_menu.md)
- 변경 내용

    **무엇을 바꿨나**
    - 메인 화면 "추천 판매처 찾기" 버튼: 로그인한 사람은 AI 안경원 매칭(`?w=match`), 로그아웃 상태는 로그인 화면. 판매처 찾기 버튼과 같은 분기 (`act("start")`).
    - 메인 화면 카테고리 색은 검정(`#040404`)으로 고정. 스크롤해도 바뀌지 않음. 다른 화면은 그 화면 배경색을 따름.
    - 카테고리 배경색을 읽을 때 위쪽 검정 띠를 읽던 문제 수정 (띠 아래 화면 색을 읽음).

    **왜 바꿨나**
    - 메인 버튼이 AI 안경원 매칭으로 가야 한다는 요청과, 메인 카테고리 색을 첫 메인 화면과 같게 해 달라는 요청.
- 미확인
    - | 5 | 실제 Supabase 로그인 후 동작 | - | 미확인 |
    - | 6 | 모바일 (820px 이하) | - | 미확인 |

### [#474](https://github.com/LLM-Academy/llm-02-p2-team05/pull/474) feat/웹: 제품 등록→AI 매칭→홍보물→홍보하기→대시보드 순서로 화면 재정리

- `so-jung0729` · `feat/web-flow-order` → `dev` · 15:27 병합 · 파일 18개 · +528 −85
- 대화 기록: [20261217_web_flow_order_promote.md](conversations/20261217_web_flow_order_promote.md)
- 변경 내용

    **무엇을 바꿨나**
    브랜드 웹의 화면 흐름을 "제품 등록 → AI 매칭 → 카탈로그·상세페이지 → 홍보하기 → 대시보드" 순서로 다시 짰습니다. 메뉴를 새 구조로 바꾸고, 보내기를 "홍보하기"로 바꿨습니다. 홍보하기는 카탈로그를 늘 보내고, 상세페이지는 골라서 함께 보냅니다.

    **왜 바꿨나**
    - 상세페이지와 카탈로그가 한 화면에 섞여 있었고, 제품마다 "카탈로그 보내기"가 있어 카탈로그가 제품 홍보물처럼 보였습니다.
    - 카탈로그는 브랜드 홍보(제품 모두, 한 제품을 앞세우지 않음)이고, 상세페이지는 제품마다의 홍보물입니다. 상세페이지는 안경원 웹(도매웹)에 올리고, 카탈로그를 보낼 때 골라서 함께 보냅니다. 기본은 함께 보내지 않습니다.
    - 대시보드를 누르면 전에 보던 하위 화면이 열렸습니다. 이제 늘 첫 화면이 열립니다.
- 미확인
    - | 8 | 4단계 실제 보내기 | - | 미확인 |
    - | 9 | AI 서버·서버 그룹 연동 상태 | - | 미확인 |
    - | 10 | 모바일 크기 화면 | - | 미확인 |

### [#475](https://github.com/LLM-Academy/llm-02-p2-team05/pull/475) fix/CI: 안경원 배포를 저장소 밖 복사본에서 실행 (루트 vercel.json functions 오류)

- `so-jung0729` · `fix/ci-optical-deploy-root-config` → `dev` · 15:44 병합 · 파일 2개 · +32 −1
- 대화 기록: [20261217_optical_deploy_root_config.md](conversations/20261217_optical_deploy_root_config.md)
- 변경 내용

    **무엇을 바꿨나**
    deploy-optical이 `apps/optical`을 `$RUNNER_TEMP/optical`(저장소 밖)로 복사한 뒤 그 폴더에서 `vercel deploy`를 실행하도록 바꿨습니다.

    **왜 바꿨나**
    #445 이후 안경원 운영 배포가 3번 연속 `unused_function`(`The pattern "api/index.py" defined in functions doesn't match ...`)으로 실패했습니다. 실패한 배포(`dpl_APV8PCafZuDW97pWvUky6kzmVxLo`)에 올라간 파일은 `apps/optical`의 49개뿐이고 `vercel.json`도 안경원 것이었는데, 빌드는 루트 `vercel.json`의 functions 설정을 읽었습니다. 저장소 안에서 배포하면 CLI가 루트 설정을 배포 요청에 넣는 것으로 판단했습니다 `[확인 필요: Vercel CLI 문서로는 미확인]`.
    #446이 같은 방식이었지만 #447 되돌림과 같은 승격(`caa67cc`)에 들어가 한 번도 실행되지 않았습니다.
- 미확인
    - | 3 | main에서 안경원 배포가 성공한다 | 승격 후 deploy-optical 수동 실행 | 미확인 |

### [#476](https://github.com/LLM-Academy/llm-02-p2-team05/pull/476) fix/CI: Vercel 배포를 Git 연동만으로 (Actions 배포 워크플로 제거)

- `so-jung0729` · `fix/ci-vercel-git-only` → `dev` · 15:56 병합 · 파일 13개 · +67 −203
- 대화 기록: [20261217_vercel_git_only_deploy.md](conversations/20261217_vercel_git_only_deploy.md)
- 변경 내용

    **무엇을 바꿨나**
    GitHub Actions에서 Vercel CLI로 배포하던 워크플로(`deploy-optical.yml`, `deploy-server.yml`, `deploy-admin.yml`의 배포 단계, 자동 승격의 배포 호출)를 모두 지우고, 배포는 각 Vercel 프로젝트의 Git 연동만 하도록 바꿨습니다. Actions에서 하던 빌드 전 준비는 각 앱 `vercel.json`의 `buildCommand`로 옮겼습니다.

    **왜 바꿨나**
    안경원 배포가 루트 `vercel.json`의 `functions: api/index.py`를 같이 읽어 `doesn't match any Serverless Functions` 오류로 계속 실패했습니다 (#446, #447, #475에서 고쳐도 반복). 안경원 프로젝트의 Root Directory를 `apps/optical`로 두고 Vercel이 직접 빌드하면 루트 설정을 읽지 않습니다.
- 미확인
    - | 3 | Vercel Git 연동으로 안경원 웹이 빌드된다 | Vercel 배포 | 미확인 |
    - | 4 | FastAPI 프로젝트(관리자·AI 서버)에서 `vercel.json` buildCommand가 실행된다 | Vercel 배포 | 미확인 `[확인 필요]` |

### [#477](https://github.com/LLM-Academy/llm-02-p2-team05/pull/477) fix/서버: 루트 requirements.txt에 의존성 직접 적기 (Vercel이 -r을 못 읽음)

- `so-jung0729` · `fix/ci-root-requirements` → `dev` · 16:27 병합 · 파일 4개 · +65 −3
- 대화 기록: [20261217_vercel_cli_deploy_requirements.md](conversations/20261217_vercel_cli_deploy_requirements.md)
- 변경 내용

    **무엇을 바꿨나**
    저장소 루트 `requirements.txt`를 `-r apps/server/requirements.txt` 한 줄 대신 의존성을 직접 적는 파일로 바꾸고, 두 파일이 같은지 확인하는 테스트를 더했습니다. README 배포 표에 관리자 앱 주소와 2026-12-17 CLI 배포 상황을 적었습니다.

    **왜 바꿨나**
    브랜드 웹(`4sight`)을 Vercel이 직접 빌드하면 `PYTHON_REQUIREMENTS_PARSE_ERROR: Error parsing included file in /vercel/build/requirements.txt`로 실패합니다. 의존성 설치(uv)는 되지만 그 뒤 Vercel 파이썬 빌더가 `-r`을 읽지 못합니다. 지금까지는 Actions가 미리 빌드(prebuilt)해서 드러나지 않았습니다. 같은 내용을 직접 적은 파일로 CLI 배포했을 때 통과했습니다.
- 미확인
    - | 4 | Git 연동 빌드 | Vercel Git 연결 뒤 | 미확인 (아직 연결 안 됨) |

### [#478](https://github.com/LLM-Academy/llm-02-p2-team05/pull/478) fix/서버: 글 AI를 Claude(Sonnet·Haiku)로 바꿀 수 있게 하고 기다리는 시간 늘림

- `so-jung0729` · `fix/server-claude-switch` → `dev` · 17:35 병합 · 파일 8개 · +210 −5
- 대화 기록: [20261217_server_claude_switch.md](conversations/20261217_server_claude_switch.md)
- 변경 내용

    **무엇을 바꿨나**
    서버의 글 AI(`llm.ask()`)를 Claude로 부를 수 있게 했습니다. `LLM_PROVIDERS` 맨 앞이 `claude`이고 `ANTHROPIC_API_KEY`가 있으면 높은 일·디자인은 `claude-sonnet-5-5`, 나머지는 `claude-haiku-5-5`를 부릅니다. 기다리는 시간도 늘렸습니다 (Claude 빠른 일 90초, 높은 일 150초, 디자인 240초. 웹 요청 제한 240초 → 295초).

    **왜 바꿨나**
    배포 사이트에서 카탈로그의 글·착용 사진·디자인이 모두 실패했습니다. Vercel 로그와 Supabase `ai_calls`를 보니 Gemini 호출이 전부 `400 API key not valid`로 끝났습니다 (2026-12-17 09시(KST)부터 성공 0건). 착용 사진은 그림은 만들어졌지만, 원본과 같은지 보는 Gemini 확인이 실패해서 넣지 않았습니다. 그래서 유료 Claude로 바꾸기로 했습니다.
- 미확인
    - | 5 | 배포 사이트에서 카탈로그 글·디자인이 만들어진다 | 병합·배포 뒤 Vercel에서 시험 | 미확인 |

### [#479](https://github.com/LLM-Academy/llm-02-p2-team05/pull/479) fix/서버: Claude는 상세페이지·카탈로그 제작에만 쓰고 나머지는 Gemini로

- `so-jung0729` · `fix/server-claude-promo-only` → `dev` · 17:55 병합 · 파일 5개 · +60 −16
- 대화 기록: [20261217_server_claude_promo_only.md](conversations/20261217_server_claude_promo_only.md)
- 변경 내용

    **무엇을 바꿨나**
    Claude는 상세페이지·카탈로그 제작에만 쓰고, 나머지 글 AI는 모두 Gemini로 돌렸습니다. `llm.py`의 `CLAUDE_TASKS`에 든 일만 Claude로 갑니다: `copy`, `design`, `design_fresh`, `design_pick`, `catalog`, `catalog_fresh`, `promo_plan`, `promo_director`, `promo_critic`, `wearing_plan`, `wearing_check`.

    **왜 바꿨나**
    #478은 `LLM_PROVIDERS=claude`이면 모든 글 AI를 Claude로 보냈습니다. 유료 호출을 제작 일로만 줄이자는 결정에 따라 바꿨습니다. 이제 `LLM_PROVIDERS`는 읽지 않습니다. `ANTHROPIC_API_KEY`가 없으면 제작 일도 Gemini로 갑니다.
- 미확인
    - | 3 | 배포 사이트에서 카탈로그·상세페이지가 Claude로 만들어진다 | 배포 뒤 `ai_calls`의 provider 확인 | 미확인 |

### [#480](https://github.com/LLM-Academy/llm-02-p2-team05/pull/480) feat/웹: 브랜드 정보 탭·다음 정리, 직접 입력 버튼, 저장·카테고리 이름 정리

- `seongjihan-19` · `feat/web-login-menu` → `dev` · 17:57 병합 · 파일 36개 · +241 −189
- 대화 기록: [20261217_web_lineup_rename.md](conversations/20261217_web_lineup_rename.md)
- 변경 내용

    - 브랜드 정보: "1. 파일 올리기 / 2. 세부 정보" 탭 삭제
    - 브랜드 정보 파일 올리기 화면의 "다음" 버튼 삭제. AI가 파일·글을 읽고 "고른 것 채우기"를 누르면 세부 정보로 자동 이동 (코드 확인 `apps/web/js/ai.js` takeRead)
    - 파일 올리기 화면 맨 아래 오른쪽에 "직접 입력" 버튼 추가 (제품 정보 화면과 같은 kd-bar 위치·스타일), 세부 정보로 이동
    - 이전 커밋(d72acd5 이전까지)의 변경 포함: AI 자동 채움 태그 위치·색, 브랜드 "저장하기", 제품 "등록하기 → 제품 목록", 카테고리 이름(내 브랜드 · 제품 정보 · 라인업 제품 등록)
    - README 왼쪽 메뉴 설명 갱신
    - dev 최신(d1dfff2 등)을 병합 (충돌 없음)

### [#481](https://github.com/LLM-Academy/llm-02-p2-team05/pull/481) fix/웹: 작업 사진 저장 400 반복 수정, 관리자 1인 AI 한도 표시 300

- `so-jung0729` · `fix/web-photo-save-upsert` → `dev` · 18:34 병합 · 파일 4개 · +56 −5
- 대화 기록: [20261217_web_photo_save_ai_limit.md](conversations/20261217_web_photo_save_ai_limit.md)
- 변경 내용

    **무엇을 바꿨나**
    작업 자동 저장이 사진을 덮어쓰기(upsert) 없이 올리고, "이미 있음" 응답은 성공으로 처리합니다. 관리자 앱의 1인 AI 한도 표시를 300으로 맞췄습니다.

    **왜 바꿨나**
    `work-photos` 상자에는 수정(update) 권한이 없어, 이미 올라간 사진을 `upsert: true`로 다시 올리면 400이 납니다. 사진 하나가 실패하면 저장 전체가 실패하고 몇 초마다 다시 시도해, 배포 사이트 콘솔에 같은 사진 주소 400이 수십 번 찍히고 "서버에 저장하지 못했습니다"가 계속 떴습니다. 사진 이름은 내용으로 만든 값이라 같은 이름이면 같은 사진이므로 덮어쓸 필요가 없습니다.
    `/ai/match` 429는 Google 키 한도가 아니라 앱 자체 한도(test 모드 1인 하루 100번)였습니다. Supabase `ai_limits`에서 300으로 올렸고(DB에 직접 적용), 관리자 화면 표시 값도 맞췄습니다.
- 미확인
    - | 4 | 배포 뒤 사진이 있는 작업이 "저장됨"으로 끝난다 | 병합·배포 뒤 로그인해 확인 | 미확인 |

### [#482](https://github.com/LLM-Academy/llm-02-p2-team05/pull/482) fix/웹: 작업 사진 중 이미 올린 것은 다시 올리지 않음

- `so-jung0729` · `fix/web-photo-skip-existing` → `dev` · 18:47 병합 · 파일 2개 · +53 −4
- 대화 기록: [20261217_web_photo_skip_existing.md](conversations/20261217_web_photo_skip_existing.md)
- 변경 내용

    **무엇을 바꿨나**
    작업 자동 저장이 사진을 올리기 전에 계정 폴더(`work-photos/<계정>/`)의 목록을 한 번 읽고, 이미 있는 사진은 다시 올리지 않습니다.

    **왜 바꿨나**
    배포 화면에서 `work-photos` 업로드 POST가 400으로 반복됐습니다. 같은 내용의 사진이 이미 있는데 덮어쓰려 해서(수정 권한 없음) 실패한 것입니다. #481로 "이미 있음"은 성공으로 보게 고쳤지만, 새로고침 뒤 저장할 때마다 사진 수만큼 400 요청이 계속 나갑니다. 이제 이미 있는 사진은 요청 자체를 보내지 않습니다. 목록을 못 읽으면 #481 방식으로 처리합니다.
- 미확인
    - | 3 | 로그인 후 사진이 든 작업 저장 시 콘솔에 400 없음 | 배포 화면에서 확인 | 미확인 |

### [#484](https://github.com/LLM-Academy/llm-02-p2-team05/pull/484) docs/리서치: 기술 파트 4개·에이전트 전환 조사 문서 추가

- `so-jung0729` · `docs/research-tech-four-agent` → `dev` · 18:47 병합 · 파일 6개 · +422 −0
- 대화 기록: [20261217_tech_four_agent_docs.md](conversations/20261217_tech_four_agent_docs.md)
- 변경 내용

    **무엇을 바꿨나**
    기술 파트 4개 구현 상태·강조점, 에이전트 전환 목록, 자율 에이전트 계획, AI 사용처 목록 문서 5개를 추가합니다.

    **왜 바꿨나**
    작업 폴더에만 있던 조사 문서를 저장소에 올립니다. 문서가 가리키는 도면은 presentation 브랜치 PR에 있습니다.
- 미확인
    - | 1 | 문서 내용 사실 확인 | - | 미확인 (작성 당시 내용 그대로) |

### [#483](https://github.com/LLM-Academy/llm-02-p2-team05/pull/483) docs/기획: 설계 문서 v1과 화면 캡처 79장 추가

- `so-jung0729` · `docs/plan-design-docs-v1` → `dev` · 18:48 병합 · 파일 81개 · +4713 −0
- 대화 기록: [20261217_design_docs_v1.md](conversations/20261217_design_docs_v1.md)
- 변경 내용

    **무엇을 바꿨나**
    설계 문서 `docs/plan/20261217_design_docs_v1.html`과 문서가 쓰는 캡처 79장을 추가합니다.

    **왜 바꿨나**
    작업 폴더에만 있던 문서를 저장소에 올립니다.
- 미확인
    - | 2 | 브라우저에서 깨짐 없음 | - | 미확인 |

### [#485](https://github.com/LLM-Academy/llm-02-p2-team05/pull/485) docs/리서치: Dalion 모델-안경원 매칭표와 수업용 가상 안경원 추가

- `so-jung0729` · `docs/research-dalion-shop-match` → `dev` · 18:48 병합 · 파일 4개 · +18808 −0
- 대화 기록: [20261217_dalion_shop_match.md](conversations/20261217_dalion_shop_match.md)
- 변경 내용

    **무엇을 바꿨나**
    안경원별 맞는 Dalion 모델 추정표 v1·v2와 수업용 가상 안경원 20곳 CSV를 추가합니다.

    **왜 바꿨나**
    작업 폴더에만 있던 자료를 저장소에 올립니다. 매칭표는 공공 인허가 업소 정보와 추정값이며 개인 연락처는 없습니다.
- 미확인
    - | 2 | 추정값 정확도 | - | 미확인 |

### [#487](https://github.com/LLM-Academy/llm-02-p2-team05/pull/487) feat/웹: 브랜드·제품 파일 올리기와 세부 정보 화면 정리

- `seongjihan-19` · `feat/web-login-menu` → `dev` · 18:55 병합 · 파일 4개 · +39 −15
- 대화 기록: [20261217_web_lineup_rename.md](conversations/20261217_web_lineup_rename.md)
- 변경 내용

    - 브랜드 정보: "1. 파일 올리기 / 2. 세부 정보" 탭. 파일 올리기 단계에서 "2. 세부 정보"는 누를 수 없고 "직접 입력"으로만 넘어감
    - 브랜드 정보 파일 올리기: 맨 아래 오른쪽 "직접 입력" 버튼 (제품 정보와 같은 스타일). "다음" 버튼은 없앰 (AI가 채우면 세부 정보로 자동 이동)
    - 제품 파일 올리기: 필수 표시 → "AI가 자동으로 채움" 태그, 안내 박스를 오른쪽으로 이동, "다음" 삭제, "직접 입력" 복구. 탭 위치를 브랜드 화면과 같게 맞춤 (단계 접기 단추는 흐름에서 뺌)
    - 안내 박스 문구 정리 (Google 무료 AI 문장 삭제)
    - 브랜드 정보 확인 칸을 스크롤 없이 펼침 (데스크톱). "저장하기"는 칸 바로 아래에 둠
    - 제품 정보 확인 칸: "등록하기"는 칸 아래 한 개만 남김 (맨 위 버튼 삭제)
    - 저장한 브랜드 정보가 있으면 브랜드 정보 화면을 세부 정보부터 열기
    - 카테고리 이름: 내 브랜드 · 제품 정보 · 라인업 제품 등록
    - 이전 PR #480(병합됨) 이후 변경분. dev 최신(병합 커밋)을 포함

### [#488](https://github.com/LLM-Academy/llm-02-p2-team05/pull/488) fix/서버: 추천 AI 검수 기준을 종류별로 나누고 코드 검사 보강

- `so-jung0729` · `fix/server-recommend-review-rules` → `dev` · 20:02 병합 · 파일 5개 · +263 −19
- 대화 기록: [20261217_recommend_review_rules.md](conversations/20261217_recommend_review_rules.md)
- 변경 내용

    **무엇을 바꿨나**
    추천(`/ai/recommend`)의 코드 검사와 검수 AI 기준을 강점·추천 대상·홍보 문구 종류별로 나눴습니다. 병합된 `feat/server-agent-planner`(#471) worktree에 남아 있던 미커밋 작업을 최신 dev 위로 옮긴 것이고 내용은 그대로입니다.

    **왜 바꿨나**
    검수 AI가 종류를 모른 채 한 줄 지시문으로만 봤고, 코드도 다른 제품의 숫자를 빌려 오거나 길이를 넘는 문장을 잘라 내는 등 빈틈이 있었습니다 (점검 문서 2절 12개 항목).
    - 숫자는 그 줄이 댄 근거의 값에 있는 것만 인정
    - 추가 금칙어(인기·판매량·튼튼·건강 등), 같은 말 중복 제거
    - 길이를 넘으면 자르지 않고 버림
    - 추천 대상: 빈 제품명 거름, 제품당 1건
    - 홍보 문구: 브랜드 칸 근거거나 제품 둘 이상에 걸칠 때만
    - 검수 AI: 줄마다 종류와 `이름 · 값` 근거, 매칭과 같은 연결표, smart 모델, 연락처를 가린 사실
- 미확인
    - | 3 | 실제 AI로 돌렸을 때 버려지는 줄이 지나치지 않음 | - | 미확인 |

### [#489](https://github.com/LLM-Academy/llm-02-p2-team05/pull/489) fix/시연데이터: Dalion 사진 연결 SQL v2 (바뀐 브랜드 id 폴더)

- `so-jung0729` · `fix/db-dalion-photos-v2` → `dev` · 20:02 병합 · 파일 3개 · +81 −1
- 대화 기록: [20261217_dalion_photos_v2.md](conversations/20261217_dalion_photos_v2.md)
- 변경 내용

    **무엇을 바꿨나**
    Dalion 제품 사진 10장을 `product_images`에 연결하는 SQL의 v2를 추가하고, 데이터 명세가 v2를 실행하라고 가리키게 했습니다. 병합된 `fix/owami-photos-ascii-path`(#305) worktree에 커밋되지 않고 남아 있던 파일을 최신 dev 위로 옮긴 것이고 내용은 그대로입니다.

    **왜 바꿨나**
    테스트 회원 연결(`db_data_v1_test_brand_accounts`) 뒤 Dalion 브랜드 id가 `2be5bc7f-…`에서 `9700cbd1-…`로 바뀌어, v1의 사진 경로로는 도매몰이 사진을 찾지 못합니다. v2는 새 id 폴더(`product-photos/9700cbd1-…/dalion/`)를 쓰고, 사진이 아직 없으면 실행 중 멈춥니다.
- 미확인
    - | 4 | SQL 실행 후 사진 행 10개가 생긴다 | - | 미확인 (실행 안 함) |

### [#490](https://github.com/LLM-Academy/llm-02-p2-team05/pull/490) feat/웹: 안경원 그룹·매칭 화면 정리 (예시 보기)

- `seongjihan-19` · `feat/web-login-menu` → `dev` · 20:02 병합 · 파일 5개 · +66 −20
- 대화 기록: [20261217_web_lineup_rename.md](conversations/20261217_web_lineup_rename.md)
- 변경 내용

    - 안경원 매칭 탭: "← 제품 정보", "다음 :" 문구, 제품 사진 삭제. "다른 안경 고르기"에 ▶ 추가
    - 다시 찾기 버튼을 작게 줄여 "안경원 목록" 줄 오른쪽에 배치, 찾은 시각은 버튼 아래
    - "전체 N곳" 글씨를 작게, "잘 맞는 순서입니다"·"제안 메일은 ~" 문구 삭제
    - "다음 단계 : 홍보물 만들기" 박스를 그룹 탭 카드 아래 (선택 줄 아래)로 옮김. "선택한 그룹으로 진행" 버튼은 박스 안 오른쪽. 카탈로그·상세페이지·홍보하기 버튼은 박스에서 삭제
    - 예시 보기에서 "선택한 그룹으로 진행" → 카탈로그 화면
    - 보낸 기록 탭을 그룹 화면에서 뺌 (내 작업실에서 봄)
    - 안경원 목록 5곳씩 쪽 나누기는 테스트용(`?mtv=page`), 기본은 스크롤 (어느 쪽으로 할지 확인 필요)
    - README 현재 상태, 대화 기록 갱신

### [#491](https://github.com/LLM-Academy/llm-02-p2-team05/pull/491) feat/웹: AI 매칭 소분류 (그룹·안경원 매칭), 안경원 목록 5곳씩

- `seongjihan-19` · `feat/web-login-menu` → `dev` · 20:14 병합 · 파일 6개 · +20 −12
- 대화 기록: [20261217_web_lineup_rename.md](conversations/20261217_web_lineup_rename.md)
- 변경 내용

    - 메뉴 AI 매칭 아래 소분류 "그룹"·"안경원 매칭" 추가 (`js/menu.js`)
    - 그룹 변경은 그룹 화면 안의 탭으로 이동. 안경원 매칭 화면에는 탭 없음 (`js/groups.js`, `js/match.js`)
    - 안경원 목록은 5곳씩 이전·다음만 (스크롤 없음, 쪽수 표시 없음). 테스트용 `?mtv=page` 제거
    - "안경원 목록" 제목 24px, "전체 35곳"과 간격 6px (`css/match.css`)
    - README 현재 상태, 대화 기록 갱신

### [#492](https://github.com/LLM-Academy/llm-02-p2-team05/pull/492) feat/웹: 라인업 등록 대분류 (브랜드관·제품), 홍보하기 단일 대분류

- `seongjihan-19` · `feat/web-login-menu` → `dev` · 20:37 병합 · 파일 5개 · +15 −9
- 대화 기록: [20261217_web_lineup_rename.md](conversations/20261217_web_lineup_rename.md)
- 변경 내용

    - 대분류 "홍보하기"를 소분류 없는 단일 대분류로 바꿈. 메뉴 키 `send`로 바꿔 클릭 시 홍보하기 화면이 열리고 선택 표시도 됨 (`js/menu.js`)
    - 새 대분류 "라인업 등록" 추가, 소분류 "브랜드관"·"제품" (`js/menu.js`)
    - 화면 제목: "안경원 브랜드관" → "라인업 브랜드관 등록", "안경원 상품 등록" → "라인업 제품 등록" (`js/mall_brand.js`, `js/mall_link.js`)
    - 라인업 제품 등록: "← 상세페이지 / 안경원 매칭 보기 / 보내기" 줄과 "EYEON 라인업 열기" 버튼 삭제
    - README 왼쪽 메뉴 설명 갱신, 대화 기록 갱신

### [#493](https://github.com/LLM-Academy/llm-02-p2-team05/pull/493) fix/웹: 로그인 뒤 내 작업실로 이동, 카탈로그 그룹별 목록과 새로 만들기

- `so-jung0729` · `fix/web-login-catalog-list` → `dev` · 20:45 병합 · 파일 8개 · +155 −17
- 대화 기록: [20261217_web_login_catalog_list.md](conversations/20261217_web_login_catalog_list.md)
- 변경 내용

    **무엇을 바꿨나**
    로그인하면 바로 내 작업실(브랜드 정보가 없으면 브랜드 정보)로 가게 했고, 카탈로그 메뉴에 상세페이지처럼 만든 카탈로그 목록(그룹마다 한 권)과 "+ 새로 만들기"를 더했습니다.

    **왜 바꿨나**
    - 로그인 화면에서 로그인하면 `afterLogin()`이 첫 소개 화면으로 보내서 로그인이 안 된 것처럼 보였습니다.
    - 카탈로그는 이미 안경원 그룹마다 따로 저장되는데(`DB.cat.vers`), 화면은 지금 열어 둔 한 권만 보여 줘서 여러 권을 보거나 새로 만들 길이 없었습니다.
    - 그 밖에: 내 작업실 만든 홍보물·첫 화면 칸도 그룹별 카탈로그를 보이고, "계정에 저장함" 날짜를 카탈로그마다 따로 두며, "그룹 없이" 새로 만들 때 나던 오류를 막고, "새로 만들기"·"제품 추가" 카드 내용을 가운데 정렬했습니다.
- 미확인
    - | 2 | 실제 Supabase 계정으로 로그인해도 같다 | 실제 계정 로그인 | 미확인 |

### [#494](https://github.com/LLM-Academy/llm-02-p2-team05/pull/494) feat/웹: 내 작업실 첫 화면 카드 4개로 정리

- `seongjihan-19` · `feat/web-workroom-home` → `dev` · 21:12 병합 · 파일 4개 · +65 −25
- 대화 기록: [20261217_web_workroom_home.md](conversations/20261217_web_workroom_home.md)
- 변경 내용

    - 아이웨어 내 작업실 첫 화면의 카드를 4개로 정리하고 2×2로 배치했습니다 (내 제품, 만든 홍보물, 브랜드 정보, 보낸 문의 기록).
    - 중복되던 블록·빈 칸·제작물 버튼을 뺐고, 보내기 진입점은 오른쪽 위 한 곳만 남겼습니다.
    - 맨 위에 "다음 할 일" 한 줄을 추가했습니다 (브랜드 정보가 비면 브랜드 정보 입력, 제품이 없으면 제품 등록).
    - 인사말의 이름 자리에 브랜드 정보의 담당자 이름을 씁니다 (비어 있으면 이름 없이 인사).
    - "보낸 기록과 문의"를 "보낸 문의 기록"으로 바꾸고, 만든 홍보물 아래 줄을 카탈로그 · 상세페이지 · 착용샷 순서로 바꿨습니다.
    - 브랜드 정보와 보낸 문의 기록의 위치를 바꿨고, 브랜드 정보 카드의 강조 표시를 없앴습니다.
    - 바꾼 파일: `apps/web/js/screens.js`, `apps/web/css/send_flow.css`, `README.md`(주요 기능 행 추가).
- 미확인
    - | 담당자 이름 표시 | 예시 데이터에 담당자 없음 | 미확인 |
    - | 모바일(820px 이하) 배치 | 확인하지 않음 | 미확인 |

### [#495](https://github.com/LLM-Academy/llm-02-p2-team05/pull/495) fix/웹: 카탈로그 생성에서 AI 응답의 out을 꺼내 글·디자인이 실패로 보이던 문제 수정

- `so-jung0729` · `fix/web-catalog-promo-out` → `dev` · 21:28 병합 · 파일 2개 · +42 −1
- 대화 기록: [20261217_catalog_promo_out_fix.md](conversations/20261217_catalog_promo_out_fix.md)
- 변경 내용

    **무엇을 바꿨나**
    카탈로그 생성(`catGenerate`)에서 `/ai/promo` 응답의 `.out`을 꺼내 글·디자인·착샷을 읽도록 한 줄을 고쳤습니다.

    **왜 바꿨나**
    서버는 `/ai/promo`를 `{out: {copy, design, wear, ...}, source}`로 답하는데(`apps/server/src/api/ai.py`의 `agent()`), 카탈로그 화면은 `out.copy`, `out.design`을 바로 읽었습니다. 서버가 글·디자인을 성공적으로 만들어도 화면에서는 비어 있어서 "글을 만들지 못했습니다", "디자인을 만들지 못했습니다"로 표시됐고, 기획 AI가 함께 만든 착샷도 쓰이지 않았습니다. API 키·서버·로그인 문제는 아니었습니다.
- 미확인
    - | 4 | 로그인한 화면에서 카탈로그 "생성하기"가 끝까지 된다 | 로그인·제품 데이터가 없어 실행하지 못함 | 미확인 |

### [#496](https://github.com/LLM-Academy/llm-02-p2-team05/pull/496) fix/웹: 라인업 목록이 AI 추천의 없는 브랜드 때문에 멈추는 오류 수정

- `so-jung0729` · `fix/optical-lineup-stale-picks` → `dev` · 21:28 병합 · 파일 2개 · +42 −3
- 대화 기록: [20261217_optical_lineup_stale_picks.md](conversations/20261217_optical_lineup_stale_picks.md)
- 변경 내용

    **무엇을 바꿨나**
    - `apps/optical/js/mall.js`의 `picks()`, `itemPicks()`, `setPicks()`에서 AI 추천에 든 항목이 지금 브랜드·제품 목록에 없으면 건너뜁니다.

    **왜 바꿨나**
    - 라인업 화면의 브랜드·제품 목록이 뜨지 않고 콘솔에 `Cannot read properties of undefined (reading 'id')` (`mall.js:307`)가 났습니다.
    - `products_db.js`가 DB에서 브랜드·제품을 불러오며 `BRANDS`/`ITEMS`를 통째로 바꾸는데, 그 전에 받아 둔 AI 추천(REC)에 옛 id가 남아 있으면 `brandOf()`가 undefined를 돌려줍니다. `listPage()`가 `x.b.id`를 읽다가 멈춥니다.
    - 원인은 코드 추적으로 찾았고, 로그인 화면에서 같은 순서를 재현해 확인하지는 못했습니다. `[확인 필요]`
- 미확인
    - | 2 | 라인업 화면에서 브랜드·제품 목록이 뜨고 콘솔 오류가 없다 | 로그인 후 브랜드·제품 화면 확인 | 미확인 |

### [#497](https://github.com/LLM-Academy/llm-02-p2-team05/pull/497) fix/웹: 그룹 화면 빈 상태에서 라인업에 올린 제품이 필요하다고 안내

- `so-jung0729` · `fix/web-group-empty-guide` → `dev` · 21:34 병합 · 파일 3개 · +55 −3
- 대화 기록: [20261217_group_empty_guide.md](conversations/20261217_group_empty_guide.md)
- 변경 내용

    **무엇을 바꿨나**
    - 안경원 그룹 화면: 라인업에 올린 제품이 0개이면 "라인업에 올린 제품이 아직 없습니다" 안내와 "라인업에 제품 올리기" 버튼(라인업 제품 등록 화면으로 이동)을 보여 줍니다. 그 밖의 빈 상태 문구는 "등록한 제품"을 "라인업에 올린 제품"으로 바꿨습니다.
    - 서버 `regroup`: 하나였던 400 오류 문구("묶을 안경원이나 제품이 없습니다.")를 제품이 없을 때와 안경원이 없을 때로 나눴습니다.

    **왜 바꿨나**
    그룹은 서버의 `brand_group_inputs`가 돌려주는 `products`(EYEON 라인업에 올린 제품)와 `candidates`(활성 "찾는 안경 카드"가 있는 안경원)로 묶습니다. 작업 자동 저장(`brand_work_items`)은 별개 경로라, 작업실에 제품이 있어도 라인업에 올리기 전에는 그룹에 쓰이지 않습니다. 그런데 화면은 이유를 알려 주지 않아 "그룹 동기화가 안 되는 것"처럼 보였습니다 (조회 시점 사용 계정: `products` 0건, `brand_work_items` 25건).
- 미확인
    - | 6 | 로그인한 실제 계정 화면에서 안내가 보인다 | 로그인 정보가 없어 못 함 | 미확인 |

### [#498](https://github.com/LLM-Academy/llm-02-p2-team05/pull/498) feat/웹: 내 작업실 할 일 박스, 홍보물 쪽 나누기, 버튼 정리

- `seongjihan-19` · `feat/web-workroom-home-2` → `dev` · 21:42 병합 · 파일 6개 · +61 −19
- 대화 기록: [20261217_web_workroom_home.md](conversations/20261217_web_workroom_home.md)
- 변경 내용

    - 내 작업실 첫 화면: 할 일이 있을 때만 회색 박스를 인사말 아래에 둡니다. 제품 보기, 카탈로그 이어 쓰기, 홍보물 보기, 문의 확인하기, 브랜드 정보 입력.
    - 카탈로그를 골라 두고 만들기·저장이 끝나지 않은 경우 "카탈로그 이어 쓰기" 박스를 보입니다.
    - 만든 홍보물 목록: 한 쪽에 앨범 2개 · 그리드 8개 · 자세히 5개. 쪽 번호 없이 이전·다음 버튼으로 넘깁니다. 보기나 정렬을 바꾸면 첫 쪽으로 돌아갑니다.
    - 카드 4개의 선택(강조) 표시를 없앴습니다.
    - 만든 홍보물 탭의 "만들기" 버튼을 없앴습니다.
    - 오른쪽 위 "보내기" 버튼을 "홍보하기"로 바꿨습니다.
    - 바꾼 파일: `apps/web/js/screens.js`, `apps/web/js/page_list.js`, `apps/web/css/page_list.css`, `apps/web/css/send_flow.css`, `README.md`(내 작업실 첫 화면 행 갱신).
- 미확인
    - | 그리드 8개, 자세히 5개 쪽 나누기 | 데이터 부족 | 미확인 |
    - | 멈춘 카탈로그 박스 | 카탈로그 제품을 화면에서 골라 둔 상태 | 미확인 (실제 멈춘 작업 아님) |
    - | 모바일 배치 | 확인 안 함 | 미확인 |

### [#500](https://github.com/LLM-Academy/llm-02-p2-team05/pull/500) docs/발표: 최종 덱 v34와 20261218 발표 자료 dev에도 추가

- `lovechoi527` · `docs/presentation-ppt-deck-v34-dev` → `dev` · 22:51 병합 · 파일 22개 · +978 −1
- 대화 기록: [20261217_ppt_deck_v34.md](conversations/20261217_ppt_deck_v34.md)
- 변경 내용

    **무엇을 바꿨나**
    `presentation` 브랜치 PR #499(최종 덱 v34)의 파일을 `dev`에도 넣습니다. `dev`에 아직 없던 PR #486(기술 파트 구조도·에이전트 도면, 덱 v7 PDF·수정본)의 `presentation/20261218/` 파일도 함께 넣어, 두 브랜치의 `presentation/20261218/`을 같게 맞췄습니다.

    **왜 바꿨나**
    규칙상 `presentation`에 올린 발표 파일은 `dev`에도 같은 파일을 둡니다 (`docs/git-convention.md`).

### [#501](https://github.com/LLM-Academy/llm-02-p2-team05/pull/501) docs/설계: 설계서 v2 (화면 재캡처, 사용자 흐름, AI 설계도 보강)

- `so-jung0729` · `docs/plan-design-docs-v2` → `dev` · 22:52 병합 · 파일 54개 · +4897 −0
- 대화 기록: [20261217_design_docs_v2.md](conversations/20261217_design_docs_v2.md)
- 변경 내용

    **무엇을 바꿨나**
    설계서 v2를 새 파일로 추가했습니다 (HTML + 목차·쪽 번호·책갈피가 있는 PDF 112쪽). dev 49e8182 기준으로 화면 50장을 다시 찍었고, 화면설계서의 가로 화면 흐름도를 없애고 "사용자 흐름" 장(UF-00 전체 + UF-01~16 기능별 세로)을 새로 넣었습니다. AI 설계도(AI-01)는 등록 에이전트 16개 · 등록 틀 밖 함수 22개 · Claude 11개 일 · 검사 · 저장 · 기록까지 전체에서 세부로 다시 그렸고, "tasks.py" 상자는 뺐습니다. 안경원·도매몰 → 라인업, 브랜드·제조사 → 아이웨어로 화면에 보이는 글을 바꿨습니다. 최종 결과물이라 `.github/site/results.txt`에 올렸습니다 (별도 커밋).

    **왜 바꿨나**
    v1 설계서는 화면이 옛 dev 기준이고, 흐름이 가로 한 장이라 기능별로 보기 어려웠으며 일부 글이 겹쳐 안 보였습니다. 팀 PPT "유저 플로우"와 지금 코드(Claude 사용, 메뉴 6묶음)에 맞췄습니다. 글은 폭을 재서 여러 줄로 나누고 상자 높이를 자동으로 늘려 겹침을 없앴습니다.
- 미확인
    - | 3 | PDF 모든 쪽을 눈으로 확인 | 표본 약 15쪽만 확인 | 미확인 |
    - | 4 | 팀원이 내용을 검토 | - | 미확인 |

## 2026-12-18

### [#502](https://github.com/LLM-Academy/llm-02-p2-team05/pull/502) perf/웹: 라인업 제품 목록과 로그인 직후 읽기 속도 개선

- `so-jung0729` · `perf/lineup-eyewear-load` → `dev` · 00:12 병합 · 파일 4개 · +88 −23
- 대화 기록: [20261217_optical_lineup_load_speed.md](conversations/20261217_optical_lineup_load_speed.md)
- 변경 내용

    **무엇을 바꿨나**
    - 안경원 웹(`apps/optical`) 라인업 제품 목록: 제품 조회에서 브랜드 조인을 빼고 브랜드를 한 번만 받아 합칩니다. 브랜드·문의 수·가입일은 제품과 동시에 받고, 한 쪽 크기를 300 → 1000으로 올려 제품 요청을 5번에서 2번으로 줄였습니다.
    - 브랜드 웹(`apps/web`): 로그인 직후 가입 정보(`members`)와 서버 작업(`brand_works`, `brand_work_items`)을 차례로 읽던 것을 동시에 읽습니다.

    **왜 바꿨나**
    - 라인업 웹과 브랜드 웹이 전체적으로 느리다는 제보로 Supabase 호출을 측정했습니다 (2026-12-17). Supabase 서버 상태는 정상이었고, 호출 방식이 원인이었습니다.
    - 안경원: 브랜드 소개 글(평균 약 1,060자)이 제품 1,377개 행마다 복사되어 300행이 800KB였습니다 (조인을 빼면 73KB). 거기에 300개씩 5번을 차례로 받고, 문의 수·가입일 요청이 그 뒤에 이어졌습니다.
    - 브랜드 웹: Supabase 요청 한 번이 중앙값 0.61초(DB가 `ap-south-1` 뭄바이)라서, 로그인 직후 3번을 차례로 읽으면 약 1.8초를 기다렸습니다.
- 미확인
    - | 4 | 브랜드 웹 실제 로그인에서 동작이 같다 | 로그인하지 않음 | 미확인 |
    - | 5 | 안경원 웹 화면(브라우저)에서 목록이 정상으로 보인다 | 미리보기 창이 브랜드 웹을 보여 줘서 확인 못 함 | 미확인 |
    - | 6 | 로그인 상태에서 제품별 문의 수(`inq`)가 맞다 | 비로그인으로만 실행 (두 코드 모두 0) | 미확인 |

### [#505](https://github.com/LLM-Academy/llm-02-p2-team05/pull/505) docs/발표: 시연 영상과 스토리보드 v29를 dev에도 추가

- `pmj1124` · `docs/presentation-demo-video-dev` → `dev` · 11:53 병합 · 파일 4개 · +43 −0
- 대화 기록: [20261218_demo_video.md](conversations/20261218_demo_video.md)
- 변경 내용

    **무엇을 바꿨나**
    `presentation` 브랜치 PR #504의 파일을 `dev`에도 넣습니다. 두 웹(EYEON 아이웨어, EYEON 라인업)의 시연 영상과 같은 시각의 스토리보드를 `presentation/20261218/`에 넣었습니다. 영상은 남자·여자 나레이션을 넣은 최종 영상의 속도를 구간별로 바꾼 것입니다(3분 24초). 처음 소개(로그인 전까지)와 끝 로고는 원래 속도, 첫 번째 브랜드 홍보는 1.15배, 제품 홍보·문의 확인은 1.2배입니다. 스토리보드의 장면 시각과 대본 표도 이 영상에 맞췄습니다.

    **왜 바꿨나**
    최종 발표에서 시연 영상과 스토리보드를 함께 씁니다. 규칙상 `presentation`에 올린 발표 파일은 `dev`에도 같은 파일을 둡니다 (`docs/git-convention.md`).
- 미확인
    - | 5 | 넣은 나레이션이 화면과 맞는다 | 따로 들어 보지 않음 | 미확인 |

### [#506](https://github.com/LLM-Academy/llm-02-p2-team05/pull/506) docs/README: 프로젝트 소개용 README로 다시 쓰기 (시연 영상, 에이전트 구조, 로컬 실행)

- `so-jung0729` · `docs/readme-intro` → `dev` · 11:54 병합 · 파일 27개 · +346 −142
- 대화 기록: [20261218_readme_intro.md](conversations/20261218_readme_intro.md)
- 변경 내용

    **무엇을 바꿨나**
    루트 README를 프로젝트 소개용으로 다시 썼습니다. 시연 영상 3분할, 실제 화면 캡처, 발표 자료 v40 그림(유저 플로우·서비스 구조·에이전트 4개), 무영 M-07 기준 이용 방법과 예시 자료 묶음, 로컬 실행 방법, 팀원 역할을 넣었습니다.

    **왜 바꿨나**
    기존 README는 기능 상태표와 긴 실행 설명 위주라 처음 보는 사람이 서비스와 AI 에이전트를 한눈에 알기 어려웠습니다. 발표 자료와 포트폴리오 README 가이드 구성에 맞추고, 웹 이름도 발표와 같게 "아이웨어 웹 / 라인업 웹"으로 통일했습니다.
- 미확인
    - | 6 | GitHub에서 README 첫 화면과 mp4 링크가 잘 열린다 | 이 PR의 Files changed에서 보기 | 미확인 |
    - | 7 | 배포본에서 실제 AI 생성이 된다 | 직접 돌리지 않음 (팀원 확인 "생성 다 돼") | 미확인 |

### [#508](https://github.com/LLM-Academy/llm-02-p2-team05/pull/508) docs/README: 맨 위 문제 정의와 폴더별 README를 같은 형식으로

- `so-jung0729` · `docs/readme-folders` → `dev` · 14:27 병합 · 파일 18개 · +767 −428
- 대화 기록: [20261218_readme_folders.md](conversations/20261218_readme_folders.md)
- 변경 내용

    **무엇을 바꿨나**
    루트 README 맨 위를 문제 정의("좋은 안경을 만들어도, 팔 곳을 찾기 어렵습니다") → EyeOn의 답 순서로 바꾸고, 그림·영상은 그 아래로 내렸습니다. 매칭 설명을 코드 기준으로 고쳤습니다(AI가 점수를 쓰고 코드가 상한·가중치 적용, PageRank는 보조 순서). `apps/`, `docs/`와 하위 7개, `presentation/`, `logs/`, `archive/` README를 같은 형식(가운데 머리 + 짧은 표)으로 맞췄습니다. 앱 README에는 로컬 실행 방법과 환경 변수를 모두 넣었고, `apps/web/README.md`와 `docs/` 하위 README 7개는 새로 만들었습니다.

    **왜 바꿨나**
    #506은 첫 커밋만 병합되어, 그 뒤 같은 브랜치에 올린 변경이 `dev`에 들어가지 않았습니다. 이 PR이 그 변경을 최신 `dev` 기준으로 옮깁니다. 팀원 의견(사진·영상은 스크롤 전에 잘 안 본다)에 따라 문제 정의를 맨 위에 두었습니다.
- 미확인
    - | 5 | 관리자 웹 테스트 | `pytest` | 미확인 |
    - | 6 | GitHub에서 화면 모양 | 올린 뒤 보기 | 미확인 |

### [#509](https://github.com/LLM-Academy/llm-02-p2-team05/pull/509) docs/README: 아이웨어 웹 첫 화면을 맨 위에서 화면 절로 옮기기

- `so-jung0729` · `docs/readme-hero-move` → `dev` · 14:35 병합 · 파일 2개 · +34 −9
- 대화 기록: [20261218_readme_hero_move.md](conversations/20261218_readme_hero_move.md)
- 변경 내용

    **무엇을 바꿨나**
    루트 README 맨 위(문제 정의·답 바로 아래)에 있던 아이웨어 웹 첫 화면 그림을 빼고, "주요 기능 → 화면"의 첫 화면 표로 옮겼습니다. 이제 그 표에 아이웨어 웹·라인업 웹·관리자 웹 첫 화면 3장이 한 줄로 나란히 있습니다.

    **왜 바꿨나**
    그림 속 문구가 바로 위 "EyeOn은 이렇게 풉니다"와 겹치고, 그림이 커서 시연 영상 GIF를 스크롤 아래로 밀었습니다. 빼면 문제 → 답 → 시연 영상이 첫 화면에 붙습니다. #508 병합 직후라 새 PR로 올립니다.
- 미확인
    - | 3 | GitHub에서 3칸 표가 잘 보인다 | 올린 뒤 보기 | 미확인 |

### [#510](https://github.com/LLM-Academy/llm-02-p2-team05/pull/510) docs/발표: presentation 브랜치의 발표 자료와 대화 기록을 dev에 맞추기

- `so-jung0729` · `docs/presentation-sync-dev` → `dev` · 15:51 병합 · 파일 28개 · +2152 −171
- 대화 기록: [20261218_presentation_sync_dev.md](conversations/20261218_presentation_sync_dev.md)
- 변경 내용

    **무엇을 바꿨나**
    `presentation` 브랜치에만 있던 발표 자료(최종 덱 v38, v35~v37, 12/15 기획 수정본과 로고)와 그 작업 대화 기록 12개를 dev에 넣었습니다. presentation 쪽에서 옮긴 파일(v34 → backup, 인포그래픽 v4 → 날짜 폴더)은 dev에서도 같은 위치로 맞췄습니다.

    **왜 바꿨나**
    두 브랜치의 `presentation/`이 서로 달랐습니다. 이제 dev가 presentation 브랜치의 발표 자료를 모두 갖습니다. dev에만 있던 기획 근거 backup 10개는 그대로 둡니다.
- 미확인
    - | 2 | 발표 html이 열린다 | 브라우저 확인 | 미확인 |

## 2026-12-21

### [#513](https://github.com/LLM-Academy/llm-02-p2-team05/pull/513) rename/문서: 발표 backup의 기획·에이전트 설계·조사 문서를 docs로 옮기기

- `so-jung0729` · `rename/docs-backup-docs-move` → `dev` · 11:31 병합 · 파일 37개 · +89 −43
- 대화 기록: [20261221_backup_docs_move.md](conversations/20261221_backup_docs_move.md)
- 변경 내용

    **무엇을 바꿨나**
    `presentation/*/backup/`에 섞여 있던 기획·에이전트 설계·조사 문서 27개를 `git mv`로 `docs/plan/`, `docs/agent/`, `docs/research/valuechain/`에 옮겼습니다. 옛 경로를 인용하던 14개 파일을 고쳤습니다. 이동 커밋과 인용 고침 커밋은 나눴습니다.

    **왜 바꿨나**
    발표 자료가 아닌 문서가 발표 backup에 있어서 찾기 어려웠습니다. CLAUDE.md "나누지 않기" 규칙에 맞추려고 옮겼습니다.

### [#514](https://github.com/LLM-Academy/llm-02-p2-team05/pull/514) docs/발표: 중간발표 v50과 v11 덱을 dev에도 넣기

- `so-jung0729` · `docs/presentation-dev-sync-v50` → `dev` · 11:36 병합 · 파일 6개 · +79 −2
- 대화 기록: [20261221_presentation_branch_sync.md](conversations/20261221_presentation_branch_sync.md)
- 변경 내용

    **무엇을 바꿨나**
    #512에서 `presentation` 브랜치에 넣은 파일을 `dev`에도 넣었습니다. 중간발표 최종본 `20261214_mid_presentation_v50` (pptx·pdf), 최종 발표 앞선 덱 `20261217_ppt_deck_v11.pptx`(backup), 발표 목록 표 두 줄, 그 대화 기록입니다.

    **왜 바꿨나**
    발표 자료는 `presentation`에 먼저 넣고 `dev`에도 같은 파일을 둔다는 규칙을 따르려는 것입니다.

### [#516](https://github.com/LLM-Academy/llm-02-p2-team05/pull/516) docs/조사: 안경 제조·유통 현장 설문 응답 PDF 추가

- `so-jung0729` · `docs/research-field-survey` → `dev` · 11:59 병합 · 파일 3개 · +32 −1
- 대화 기록: [20261221_field_survey.md](conversations/20261221_field_survey.md)
- 변경 내용

    **무엇을 바꿨나**
    안경 제조·유통 현장 설문(Google Forms)의 응답 1건을 화면 그대로 저장한 PDF(27쪽)를 `docs/research/voc/`에 추가하고, 조사 폴더 README에 링크했습니다.

    **왜 바꿨나**
    현장 설문 결과를 다른 VOC 자료와 같은 곳에 모아 두기 위해서입니다.
