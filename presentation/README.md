# presentation/

발표 자료를 발표일 단위로 둡니다.

**발표 자료는 `presentation` 브랜치에 먼저 올리고, `dev`에도 같은 파일을 둡니다.** 최신 `presentation`에서 작업 브랜치를 만들고 `presentation`으로 PR합니다. 병합되면 GitHub Pages 첫 화면의 "발표 자료" 탭에 바로 나옵니다 (`dev → main` 승격을 기다리지 않음). 병합한 뒤 같은 파일을 `dev`에도 PR로 넣습니다. `dev`에만 올리면 사이트에 나오지 않습니다. 자세한 규칙: [docs/git-convention.md "발표 자료"](../docs/git-convention.md#발표-자료-presentation-브랜치)

## 구조
```
presentation/
└── YYYYMMDD/                          발표일
    ├── YYYYMMDD_<주제>_v3.html         최종본만 (원본, 배포됨)
    ├── YYYYMMDD_<주제>_v3.pptx         최종본에서 내보낸 PPT (필요할 때만)
    ├── YYYYMMDD_<주제>_script_v3.md    최종 대본
    ├── assets/                         이 발표에만 쓰는 이미지
    └── backup/                         만드는 과정 전부 (배포 안 됨)
        ├── YYYYMMDD_<주제>_v1.html
        ├── YYYYMMDD_<주제>_v2.html
        └── YYYYMMDD_<주제>_script_v1.md
```

| 하위 폴더 | 넣는 것 | 배포 |
| --- | --- | --- |
| `YYYYMMDD/` 바로 아래 | 발표에 쓰는 최종본과 최종 대본만 | 됨 |
| `YYYYMMDD/assets/` | 이 발표에만 쓰는 이미지 | 최종본이 참조하는 것만 |
| `YYYYMMDD/backup/` | 초안, 이전 버전, 피드백 반영 전 자료 | 안 됨 |

## 형식: HTML로 만들고 PPT는 내보내기
- 발표 자료는 **HTML로 만듭니다.** PowerPoint로 직접 만들지 않습니다. 원본은 언제나 HTML 하나입니다.
- 슬라이드 규칙: 한 파일 안에서 슬라이드마다 `<section class="slide">`로 나누고, 크기는 16:9(1280×720)로 맞춥니다. `<title>`을 꼭 넣습니다 (배포 목차의 제목).
- PPT가 필요하면 **최종본에서만** 내보냅니다. 같은 폴더에 같은 이름의 `.pptx`가 생깁니다.
  ```
  python .github/scripts/html_to_pptx.py presentation/20261215/20261215_pitch_v3.html
  ```
- 내보낸 PPT는 슬라이드마다 화면을 이미지로 찍어 넣은 것이라 PPT에서 글자를 고칠 수 없습니다. 고칠 때는 HTML을 고치고 다시 내보냅니다.
- `backup/`의 과정 파일은 PPT로 내보내지 않습니다.
- 준비 (처음 1회): `pip install python-pptx playwright` → `playwright install chromium`

## 만드는 순서
1. **처음부터 `backup/`에서 만듭니다.** 초안, 수정본, 대본 모두 `backup/` 안에 `_v1`, `_v2`로 둡니다.
2. 발표할 버전이 정해지면 그 파일만 `git mv`로 날짜 폴더 바로 아래로 옮깁니다.
3. 다시 고쳐 새 최종본이 생기면, 앞에 있던 최종본은 `git mv`로 `backup/`에 내리고 새 버전을 올립니다. 날짜 폴더 바로 아래에는 언제나 최종본만 있습니다.
- 파일명에 `final`, `최종`을 쓰지 않습니다. 최종본은 이름이 아니라 위치(날짜 폴더 바로 아래)로 구분합니다.

## 최종본 올릴 때 이미지 경로
- `backup/` 안의 html은 이미지를 `../assets/그림.png`로 참조합니다. 앞으로 옮기면 `assets/그림.png`로 고칩니다.
- 이동 규칙의 예외: "최종본 올리기"는 이동과 경로 수정을 한 PR에 넣습니다. 커밋은 나눕니다 (`rename/발표: ...` 다음 `fix/발표: ... 경로 수정`).
- 최종본이 `backup/` 안의 파일을 참조하면 사이트에서 깨집니다. 배포 로그에 "배포에서 빼는 파일 참조" 경고가 나옵니다.

## 규칙
- 웹페이지 화면 캡처처럼 발표에만 쓰는 이미지는 `assets/`에 둡니다. 문서에 이미 있는 그림은 상대경로로 참조하고 복사하지 않습니다.
- 같은 내용의 다른 형식(html과 내보낸 pptx)은 같은 폴더에 둡니다.
- 배포: `presentation` 브랜치에 들어간 html은 GitHub Pages "발표 자료" 탭에 올라갑니다. `backup/`은 사이트에 나오지 않지만, 저장소가 공개라 GitHub에서는 누구나 볼 수 있습니다. 밖에 보이면 안 되는 자료는 올리지 않습니다.

## 발표 목록
| 날짜 | 주제 | 폴더 |
| --- | --- | --- |
| 2026-12-08 | 대구 안경 에이전트 발표 (PDF 최종본 v2, HTML 원본은 이 저장소에 없음 `[확인 필요]`) | `20261208/` |
| 2026-12-10 | 기획 4일차 멘토링 + 피드백 반영 (HTML 최종본 v7, 이전 v6은 `backup/`) | `20261210/` |
