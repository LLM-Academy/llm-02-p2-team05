# 오케스트레이터 (에이전트 순서·사람 확인 지점)

- 자세한 설명: [에이전트 구조 설계 v1 · 5절 오케스트레이터 (LangGraph)](../spec/20261209_agent_architecture_v1.md#5-오케스트레이터-langgraph)
- 실습 1123의 `orchestrator.md` 자리입니다. 노드별 입력·출력·실패 처리는 위 링크의 5-1절 표를 따릅니다.

## 노드 목록 (순서대로)

| 순서 | 노드 | 종류 |
| --- | --- | --- |
| 1 | `intake` 입력 정리 | AI |
| 2 | `tag_photos` 사진 각도 분류 | AI |
| 3 | `confirm_card` 카드 확인 | 사람 |
| 4 | `tone` 톤 설정 | 코드 + AI |
| 5 | `copy_detail` 상세페이지 문구 | AI |
| 6 | `copy_brochure` 책자 문구 | AI |
| 7 | `copy_insta` 인스타 문구 | AI |
| 8 | `wearing_photo` 착용 사진 · 분위기 컷 | 코드 (B는 AI 포함) |
| 9 | `render_all` 렌더 | 코드 |
| 10 | `review` 검수 | 코드 + AI |
| 11 | `human_review` 판매자 확인 | 사람 |
| 12 | `revise` 수정 | AI |
| 13 | `publish` 내보내기 | 코드 |

## 사람이 확인하는 지점

- 3 `confirm_card`: 카드 내용 확정 또는 고칠 것 (고치면 1번으로 돌아감)
- 11 `human_review`: 미리보기 승인 또는 피드백 (피드백이 오면 12번으로)

## 되돌림

- 검수는 문제가 난 채널만 다시 만들고, 채널마다 2번까지 되돌립니다. 넘으면 "판매자 확인 필요"로 넘깁니다.
