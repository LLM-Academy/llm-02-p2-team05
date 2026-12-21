<div align="center">

# 🎤 presentation

**발표일별 발표 자료: HTML 원본, 내보낸 PPT·PDF, 발표용 그림**

[작업물 모음 사이트 → 발표 자료](https://llm-academy.github.io/llm-02-p2-team05/)

<img src="20261218/assets/p18_four_features.png" alt="최종 발표 덱: EyeOn의 AI 에이전트 기능 4개" width="720">

</div>

## 발표 목록

| 날짜 | 발표 | 최종본 | 폴더 |
| --- | --- | --- | --- |
| 2026-12-18 | 🏁 최종 발표 | 덱 `20261217_ppt_deck_v38` (pptx·pdf), 시연 영상과 스토리보드 v29. 앞선 덱 `20261217_ppt_deck_v11`은 `backup/` | [20261218/](20261218/) |
| 2026-12-15 | 기획 파트 인포그래픽 | `20261215_planning_infographic_v4.html` (일부 수치 `[확인 필요]`) | [20261215/](20261215/) |
| 2026-12-14 | 중간 발표 (실제 발표는 12/15) | `20261214_mid_presentation_v50` (pptx·pdf, 44장). 이전 판 v42~v49와 구조도 초안은 `backup/` | [20261214/](20261214/) |
| 2026-12-10 | 기획 멘토링 | [`20261210_mentoring_v7.html`](20261210/20261210_mentoring_v7.html) | [20261210/](20261210/) |
| 2026-12-08 | 주제 발표 | [`20261208_daegu_eyewear_agent_v2.pdf`](20261208/20261208_daegu_eyewear_agent_v2.pdf) (HTML 원본 없음) | [20261208/](20261208/) |

발표 자료는 `presentation` 브랜치에 먼저 올라가고 `dev`에 같은 파일이 따라 들어옵니다. `dev`에 아직 없는 최종본은 `presentation` 브랜치에서 봅니다.

## 폴더 구조

```text
presentation/YYYYMMDD/
├── YYYYMMDD_<주제>_v3.html     최종본만 (배포됨)
├── YYYYMMDD_<주제>_v3.pptx     최종본에서 내보낸 PPT
├── assets/                     이 발표에만 쓰는 그림
└── backup/                     초안·이전 판 전부 (배포 안 됨)
```

## 만드는 방법

1. **HTML로 만듭니다.** 슬라이드마다 `<section class="slide">`, 16:9(1280×720), `<title>` 필수
2. **`backup/`에서 시작합니다.** 초안과 수정본은 `_v1`, `_v2`로
3. **최종본만 `git mv`로 날짜 폴더 바로 아래로 올립니다.** 이전 최종본은 `backup/`으로 내림
4. **이미지 경로를 고칩니다.** `../assets/그림.png` → `assets/그림.png` (이동과 경로 수정은 한 PR, 커밋은 나눔)
5. **PPT가 필요하면 최종본에서만 내보냅니다.**

   ```powershell
   python .github/scripts/html_to_pptx.py presentation/20261218/<파일>.html
   ```

   처음 한 번 `pip install python-pptx playwright`, `playwright install chromium`. 내보낸 PPT는 화면 그림이라 글자를 못 고치므로 HTML을 고쳐 다시 내보냅니다.

## 규칙

- 파일명에 `final`, `최종`을 쓰지 않습니다. 최종본은 위치(날짜 폴더 바로 아래)로 구분합니다.
- 발표에만 쓰는 그림은 `assets/`, 문서에 이미 있는 그림은 복사하지 않고 상대 경로로 씁니다.
- `backup/`은 사이트에 안 나오지만 저장소가 공개라 GitHub에서는 보입니다. 밖에 보이면 안 되는 자료는 올리지 않습니다.
- 발표를 넣으면 같은 PR에서 위 목록에 한 줄 더합니다.
