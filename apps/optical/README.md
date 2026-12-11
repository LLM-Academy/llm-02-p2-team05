# apps/optical/

안경원 사장님이 보는 웹페이지입니다. 브랜드용 웹(`apps/web/`)과 따로 배포합니다. 지금은 예시 값만 보여 주는 시안입니다.

| 주소 | 화면 |
| --- | --- |
| `#11` | 매장 정보 |
| `#12` | 받은 제안 |
| `#13` | 맞는 브랜드 |
| `#14` | 제품 보기와 샘플 문의 (보내기는 아직 연결 전) |

## 실행

저장소 루트에서 실행하고 <http://localhost:5174/>를 엽니다.

```
python .github/scripts/add_shared_to_optical.py
python -m http.server 5174 --directory apps/optical
```

첫 줄은 `apps/web`의 로고·파비콘과 예시 값을 복사합니다. 복사본(`assets/`, `data/`, `favicon.ico`)은 git에 올리지 않습니다.

## 배포

`.github/workflows/deploy-optical.yml`이 합니다. 처음 한 번은 사람이 준비합니다.

1. Vercel에 안경원용 프로젝트를 새로 만듭니다. Framework Preset은 Other, Root Directory는 비워 둡니다.
2. 그 프로젝트의 ID를 GitHub Secrets에 `VERCEL_OPTICAL_PROJECT_ID`로 넣습니다.

ID가 없으면 배포를 건너뛰고 경고만 남깁니다.
