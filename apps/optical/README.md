# apps/optical/

안경원 사장님이 보는 웹페이지입니다. 브랜드용 웹(`apps/web/`)과 따로 배포합니다. 로그인과 내 페이지는 실제로 동작하고, 나머지 화면은 예시 값만 보여 주는 시안입니다.

| 주소 | 화면 |
| --- | --- |
| `#login` | 로그인, 회원가입, 비밀번호 찾기 |
| `#11` | 내 페이지 (매장 정보, 로그인 방법). 로그인해야 보임 |
| `#12` | 받은 제안. 로그인해야 보임 |
| `#13` | 맞는 브랜드. 로그인해야 보임 |
| `#14` | 제품 보기와 샘플 문의 (보내기는 아직 연결 전) |

## 실행

저장소 루트에서 실행하고 <http://localhost:5174/>를 엽니다.

```
python .github/scripts/add_shared_to_optical.py
python -m http.server 5174 --directory apps/optical
```

첫 줄은 `apps/web`의 로고·파비콘, 로그인 설정, 예시 값을 복사합니다. 복사본(`assets/`, `data/`, `favicon.ico`, `js/auth_config.js`)은 git에 올리지 않습니다.

## 로그인

브랜드 웹과 같은 Supabase를 써서 계정이 같습니다. 주소가 달라 로그인은 따로 합니다. 코드는 `js/auth.js`, 설명은 [로그인 v1](../../docs/spec/20261211_login_v1.md)입니다.

- 공개 키가 없으면(내 컴퓨터의 기본 상태) 로그인 없이 예시 화면만 나옵니다. 키를 넣어 보려면 위의 복사 명령보다 먼저 `python .github/scripts/set_login_key.py apps/server/.env`를 실행합니다. 이때 바뀐 `apps/web/js/auth_config.js`는 커밋하지 않습니다.
- 안경원으로 가입한 계정만 씁니다. 브랜드 계정이면 브랜드 웹으로 안내합니다.
- 내 페이지의 이름·담당자·연락처·지역은 `user_metadata.biz`(브랜드 웹과 같은 칸), 나이대·가격대·스타일·소개는 `user_metadata.shop`에 저장합니다. 본인이 바꿀 수 있는 값이라 권한 판단에는 쓰지 않습니다.
- 카카오·Google을 쓰려면 Supabase → Authentication → URL Configuration → Redirect URLs에 `https://4sight-optical.vercel.app/`와 `http://localhost:5174/`를 넣습니다. 넣지 않으면 로그인한 뒤 브랜드 웹으로 갑니다.

## 배포

`.github/workflows/deploy-optical.yml`이 합니다. 처음 한 번은 사람이 준비합니다.

1. Vercel에 안경원용 프로젝트를 새로 만듭니다. Framework Preset은 Other, Root Directory는 비워 둡니다.
2. 그 프로젝트의 ID를 GitHub Secrets에 `VERCEL_OPTICAL_PROJECT_ID`로 넣습니다.

ID가 없으면 배포를 건너뛰고 경고만 남깁니다.
