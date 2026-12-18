<div align="center">

# 📝 logs

**한 번 쓰면 덧붙이기만 하는 작업 기록: 개발 로그와 대화 기록**

[개발 로그](dev_log.md) · [PR별 개발 로그](dev_log_detail.md) · [대화 기록](conversations/README.md)

</div>

## 들어 있는 것

| 위치 | 내용 | 누가 쓰나 |
| --- | --- | --- |
| [dev_log.md](dev_log.md) | 날짜별 개발 로그 | 🤖 자동: PR이 `dev`에 병합되면 `.github/workflows/dev-log.yml` |
| [dev_log_detail.md](dev_log_detail.md) | PR별 변경 내용 | 🤖 자동: 같은 워크플로 |
| [conversations/](conversations/README.md) | 작업별 대화 기록 (`YYYYMMDD_<주제>.md`) | ✍️ 작업한 사람: 커밋 전에 Claude가 요약해 작업 PR에 함께 넣음 |

## 규칙

- 개발 로그는 손으로 고치지 않고 작업 PR에도 넣지 않습니다. 잘못 기록됐으면 따로 `fix/로그-...` PR로 고칩니다.
- 자동 기록은 PR 본문의 `## 변경 내용`, `## 대화 기록`, `## 수용 기준 검증` 절을 읽습니다.
- 대화 기록에는 키·토큰·개인정보·개인 PC 경로를 적지 않습니다. 형식은 [conversations/README.md](conversations/README.md).
- 서버·브라우저가 실행 중에 남기는 로그(`*.log`, 에이전트 호출 기록)는 여기 두지 않고 git에 올리지 않습니다. 사용자 대화가 섞일 수 있습니다.
- 계속 고쳐 최신으로 두는 문서는 `docs/`에 둡니다.
