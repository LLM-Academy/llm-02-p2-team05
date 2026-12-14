# 안경원 웹 로그인과 내 페이지

- 날짜: 2026-12-11
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/optical-login`

## 요청
- 안경원 웹의 로그인과 다른 기능이 어디까지 되어 있는지 찾는다
- 로그인과 내 페이지부터 구현한다

## 결정
- 브랜드 웹과 같은 Supabase를 써서 계정을 같이 씀. 주소가 달라 로그인은 따로 함
- 매장 정보·받은 제안·맞는 브랜드(11~13번)는 로그인해야 보이고, 제품 보기(14번)는 로그인 없이 보임
- 안경원으로 가입한 계정만 씀. 브랜드 계정이면 브랜드 웹으로 안내
- 매장 정보는 DB가 생기기 전까지 계정 정보(`user_metadata`)에 저장. 본인이 바꿀 수 있는 값이라 권한 판단에는 쓰지 않음
- 로그인 설정 파일은 복사해 두지 않고, 배포할 때 브랜드 웹의 것을 가져다 씀

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/optical/js/auth.js` | 로그인, 가입, 비밀번호 찾기, 내 페이지 |
| 수정 | `apps/optical/index.html`, `css/optical.css`, `js/optical.js` | 로그인 화면과 메뉴 연결 |
| 수정 | `.github/workflows/deploy-optical.yml`, `.github/scripts/add_shared_to_optical.py`, `.gitignore` | 배포할 때 로그인 설정 넣기 |
| 수정 | `README.md`, `apps/README.md`, `apps/optical/README.md`, `docs/spec/20261211_login_v1.md` | 설명 갱신 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 가입, 로그인, 비밀번호 찾기, 저장, 로그아웃 | 가짜 Supabase로 브라우저에서 | 통과 |
| 브랜드 계정이면 브랜드 웹으로 안내 | 가짜 Supabase | 통과 |
| 공개 키가 없으면 예시 화면이 나옴 | 브라우저 | 통과 |
| 휴대폰 폭(375px) | 브라우저 (로그인, 내 페이지) | 통과 |
| 배포 스크립트(키 넣기, 복사) | 내 컴퓨터에서 실행 | 통과 |
| 실제 Supabase 가입과 인증 메일, 카카오·Google | - | 미확인 |
| GitHub 자동 배포 | - | 미확인 |

## 남은 일
- Supabase Redirect URLs에 `https://4sight-optical.vercel.app/`, `http://localhost:5174/` 추가
- 매장 정보를 DB로 옮기고, DB 쪽에서 권한을 다시 확인

## 출처
- `apps/web/js/auth.js`, `docs/spec/20261211_login_v1.md`
