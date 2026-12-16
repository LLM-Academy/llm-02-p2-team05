# 문의 카드·대화방·홍보 받은함 구현 계획 (v1)

> **실행하는 쪽에게:** 이 계획은 `superpowers:subagent-driven-development` 또는 `superpowers:executing-plans`로 작업 단위(Task)마다 진행합니다. 단계는 체크박스(`- [ ]`)로 추적합니다.

**목표:** 안경원 문의를 카드로 받고, 브랜드와 안경원이 한 대화방에서 글·카드·홍보·첨부를 주고받으며, 읽음과 홍보 발송 결과(전체·홍보별·안경원별)를 브랜드가 대시보드로 보게 한다.

**구조:** 두 웹(`apps/web`, `apps/optical`)은 이미 브라우저에서 Supabase를 직접 부른다 (표 읽기 + `rpc` 함수, 권한은 RLS). 그래서 이번 기능은 **SQL(표·함수·저장소 규칙) + 두 웹의 화면**이 전부이고, `apps/server`(AI 서버)는 바꾸지 않는다. 쓰기는 모두 `security definer` 함수로만 하고(웹이 표에 직접 쓰지 못함), 기존 `proposals_v1.sql`·`promo_v1.sql`의 방식(RLS, `has_role`, 다시 실행 가능한 SQL)을 따른다. 기존 `inquiries`·`proposals`는 지우지 않는다.

**기술:** Supabase(Postgres, RLS, Storage), 순수 JS(두 웹, 프레임워크 없음), 시험은 SQL 확인 스크립트 + Playwright(`apps/optical/tests/local`, `apps/web/tests/e2e`).

**설계:** [20261216_inquiry_card_design_v1.md](20261216_inquiry_card_design_v1.md) (확정 2026-12-16)

## 전체 제약 (모든 Task에 해당)

- 파일 이름은 영문 소문자·숫자·`_`만, 새 문서·SQL은 `_v1`. 브랜치는 작업(PR)마다 최신 `dev`에서 `<타입>/<영역>-<설명>`으로 만든다. 커밋 제목은 `<타입>/<영역>: <내용>`. **커밋·푸시는 사용자가 요청할 때만** (그때 `.claude/skills/git-task-commit/SKILL.md` 순서). 아래 "커밋" 단계는 그 시점의 묶음 표시다.
- SQL은 다시 실행해도 되게 쓴다 (`if not exists`, `create or replace`, `drop policy if exists`). 쓰기는 함수로만, 표는 `revoke all ... from anon, authenticated` 후 `grant select`만. 함수는 `security definer set search_path = ''`, `revoke ... from public, anon`, `grant execute ... to authenticated`.
- 대화방 하나 = (브랜드, 안경원) 한 쌍 (`unique (maker_id, shop_id)`). 읽음은 **메시지별**, **받는 쪽만** 찍는다.
- 문의 카드 `payload`: `type`(sample/order/terms), `product_id`, `color`, `qty`(1~10000 정수), `want_date`(날짜 또는 null), `asap`(bool), `area`(≤60자), `delivery`(courier/visit/any 또는 null), `traits`(객체: ages, price, styles, 또는 null), `contact_method`(phone/sms/email), `contact`(1~80자), 문구는 `body`(≤240자).
- 첨부: 이미지·PDF·문서(`png jpg jpeg webp gif pdf doc docx xls xlsx ppt pptx hwp hwpx txt`)만, 파일당 10MB(10485760바이트) 이하, 메시지당 5개 이하. 비공개 저장소 `chat-files`, 받는 사람에게 잠깐 유효한 링크(60초)로만 내려받음.
- 홍보 HTML은 60000자 이하, 화면에서는 `<iframe sandbox="">`(스크립트 없음)로만 보여 준다. 남이 쓴 글은 화면에 넣기 전에 항상 `esc()`.
- 비밀 키는 브라우저 코드에 넣지 않는다 (publishable key만). 예시·시험 값은 모두 지어낸 값. 실제 사용자 대화는 저장소에 올리지 않는다.
- 두 앱은 따로 배포되고 공통 코드 폴더(`packages/`)가 없으므로, 카드 칸 검사 같은 작은 함수는 앱마다 한 벌씩 둔다 (같은 규칙은 SQL이 최종 판정).

## 검토 초점 (설계가 암시하지만 평소 시험에 없는 것)

1. 안경원이 **다른 브랜드의 대화방**이나 첨부를 읽으려 함 → 거부 (Task 1·3에 시험).
2. **보낸 사람이 자기 메시지를 읽음 처리** 하려 함 → 무시되고 읽음이 안 찍힘 (Task 2).
3. 첨부가 **실행 파일·HTML·10MB 초과·경로가 섞인 이름**(`../x.pdf`) → 거부 (Task 3).
4. 홍보 HTML 안의 `<script>`·`onerror` → 안경원 화면에서 실행되지 않음 (Task 11).
5. 홍보가 **0건이거나 같은 안경원에 두 번** 보냄 → 대시보드가 0/0을 비율로 나누지 않고, "곳 수"는 중복 없이 셈 (Task 4·8).

---

## PR 1 — DB (브랜치 `feat/db-chat`)

### Task 0: 브랜치

- [ ] **Step 1:** `git fetch origin && git switch -c feat/db-chat origin/dev`. 현재 작업 폴더의 미커밋 파일(설계·계획 문서 포함)은 그대로 따라오는지 `git status`로 확인하고, 이 작업과 상관없는 파일(`.claude/ids.txt`, `presentation/`, 샘플 CSV 등)은 이 PR에 넣지 않는다.
- [ ] **Step 2:** `git branch -r`로 같은 폴더(`apps/server/sql`, `apps/web/js`, `apps/optical/js`)를 바꾸는 다른 브랜치가 있는지 확인하고 사용자에게 알린다.

### Task 1: 표와 권한 + 카드 검사

**Files:** Create `apps/server/sql/chat_v1.sql`, `apps/server/tests/sql/chat_v1_check.sql`

**Interfaces — Produces:**
- 표 `conversations(id, maker_id, shop_id, last_message_at, created_at)`, `unique (maker_id, shop_id)`
- 표 `messages(id, conversation_id, sender_role text check in ('shop','maker'), kind text check in ('text','inquiry_card','promo','attachment'), body text ≤8000, payload jsonb, campaign_id uuid null, legacy_inquiry_id uuid null unique, created_at)`
- 표 `message_reads(message_id, reader_id, read_at, primary key (message_id, reader_id))`
- 표 `message_files(id, message_id, name, path, mime, size_bytes)`
- 표 `promo_campaigns(id, maker_id, promo_doc_id null, title ≤120, created_at)`
- `chat_card_ok(p jsonb) returns boolean` (immutable): 위 "전체 제약"의 카드 칸 규칙을 검사
- 읽기 정책: 대화방 양쪽(`(select auth.uid()) in (maker_id, shop_id)`)만. 직접 insert/update 권한 없음.

시험 파일은 `begin; ... rollback;` 안에서 `set local role authenticated; set local request.jwt.claims = '{"sub": "<지어낸 uuid>"}'`로 사용자를 바꿔 가며 확인하고, 실패해야 할 것은 `do $$ begin ... exception when others then ... end $$`로 잡아 `raise exception 'FAIL: ...'`로 표시한다. 통과하면 마지막에 `select 'ok'`.

- [ ] **Step 1:** 시험 먼저 — `chat_card_ok` 시험: 정상 카드 true / `qty` 0, -1, 1.5, 10001 false / `type`이 `'x'` false / `want_date`가 형식 아님 false / `contact_method` 없음 false / `area` 61자 false. 권한 시험: 안경원 A가 브랜드 M과 안경원 B의 방(`conversations`)을 select하면 0줄, 직접 `insert into messages` 하면 권한 오류.
- [ ] **Step 2:** Supabase 시험 브랜치(`create_branch`)에 선행 SQL(`proposals_v1`, `members_v1`, `shops_guard_v1`, `products_v1`, `promo_v1`)을 적용한 뒤 시험을 돌려 **실패**(함수·표 없음)를 확인한다.
- [ ] **Step 3:** `chat_v1.sql`의 1절(표·인덱스·RLS·grant)과 `chat_card_ok`를 작성한다. 인덱스: `messages (conversation_id, created_at)`, `messages (campaign_id)`, `conversations (shop_id)`, `conversations (maker_id, last_message_at desc)`.
- [ ] **Step 4:** 시험이 `ok`로 끝나는지 확인. 같은 SQL을 두 번 실행해도 오류가 없는지 확인.
- [ ] **Step 5:** 커밋 묶음: `feat/DB: 대화방·메시지 표와 문의 카드 검사`.

### Task 2: 대화 함수

**Files:** Modify `apps/server/sql/chat_v1.sql`, `apps/server/tests/sql/chat_v1_check.sql`

**Interfaces — Produces** (모두 `authenticated`, 호출자가 방의 한쪽이어야 함):
- `chat_open(p_other uuid) returns uuid` — 호출자가 안경원(`has_role('shop')`)이면 `p_other`는 브랜드, 브랜드(`has_role('maker')`)면 안경원. 있으면 기존 방 id, 없으면 새로 만들어 돌려줌.
- `chat_send(p_conv uuid, p_kind text, p_body text, p_payload jsonb default '{}', p_files jsonb default '[]') returns uuid` — `inquiry_card`는 안경원만(`chat_card_ok` 통과, `body` ≤240자), `promo`는 `promo_send`로만(여기서는 거부), `text`·`attachment`는 양쪽. `conversations.last_message_at` 갱신.
- `chat_list() returns jsonb` — `[{conversation_id, other_id, other_name, last_kind, last_body, last_at, unread}]` 최신순. `other_name`은 안경원 이름/브랜드 이름(이미 양쪽이 서로 볼 수 있는 값만).
- `chat_messages(p_conv uuid, p_before timestamptz default null, p_limit int default 50) returns jsonb` — `[{id, sender_role, kind, body, payload, campaign_id, created_at, read_at, files:[{id,name,mime,size_bytes}]}]` 오래된 것부터. `read_at`은 **상대가 읽은 시각**(내가 보낸 메시지) 또는 내가 읽은 시각(받은 메시지).
- `chat_mark_read(p_ids uuid[]) returns int` — 내가 **받은** 메시지만 찍고 찍은 수를 돌려줌. 내가 보낸 메시지·남의 방 메시지는 건드리지 않음.

- [ ] **Step 1:** 시험 먼저: 안경원이 카드를 보내면 브랜드의 `chat_list().unread`가 1, `chat_messages`로 읽어도 `read_at`이 null / 브랜드가 `chat_mark_read([id])` → 1을 돌려주고 안경원 쪽 `chat_messages`의 그 메시지 `read_at`이 채워짐 / **보낸 안경원이 같은 id로 `chat_mark_read`하면 0** (검토 초점 2) / 같은 안경원이 같은 제품 카드를 두 번 보내도 방은 1개, 카드는 2개 / 브랜드가 `inquiry_card` 보내기 → 거부 / 안경원 C가 남의 방 id로 `chat_send`·`chat_messages` → `forbidden` 또는 빈 결과 (검토 초점 1) / `qty` 0 카드 → 거부.
- [ ] **Step 2:** 실패 확인 → **Step 3:** 구현 → **Step 4:** 통과 확인 (Task 1과 같은 방식).
- [ ] **Step 5:** 커밋 묶음: `feat/DB: 대화방 열기·보내기·목록·읽음 함수`.

### Task 3: 첨부 (저장소 + 검사)

**Files:** Modify `apps/server/sql/chat_v1.sql`, `apps/server/tests/sql/chat_v1_check.sql`

**Interfaces — Produces:**
- 저장소 `chat-files` (public=false, 파일 크기 한도 10485760). 경로는 `<conversation_id>/<uuid>-<안전한 이름>`. 저장소 정책: 그 대화방의 양쪽만 읽기(select), 올리기(insert)는 경로의 첫 칸이 자기가 속한 대화방일 때만. 삭제·수정 없음.
- `chat_files_ok(p_files jsonb, p_conv uuid) returns boolean` — 배열 ≤5개, 각 `{name, path, mime, size_bytes}`: 확장자가 허용 목록 안, `size_bytes` 1~10485760, `path`가 `p_conv/`로 시작하고 `..`·`\`·앞 `/` 없음, `name`에 `/`·`\`·`..` 없음, 길이 ≤120.
- `chat_send`가 `p_files`를 `chat_files_ok`로 검사하고 `message_files`에 저장.

- [ ] **Step 1:** 시험 먼저 (`chat_files_ok` 단위): `a.pdf` 통과 / `a.exe`, `a.html`, `a.js`, `a.svg` 거부 / 10485761바이트 거부 / 6개 거부 / `name = '../x.pdf'` 거부 / `path`가 다른 방 id로 시작하면 거부 (검토 초점 3). 저장소 정책은 `storage.objects`에 안경원 B 신분으로 A의 방 경로를 insert하면 거부되는지 확인.
- [ ] **Step 2~4:** 실패 확인 → 구현 → 통과 확인. 허용 목록에 SVG가 없음을 주석으로 남긴다(스크립트가 들어갈 수 있음).
- [ ] **Step 5:** 커밋 묶음: `feat/DB: 첨부 저장소와 파일 검사`.

### Task 4: 홍보 보내기와 대시보드 함수

**Files:** Modify `apps/server/sql/chat_v1.sql`, `apps/server/tests/sql/chat_v1_check.sql`

**Interfaces — Produces** (브랜드만, `has_role('maker')`):
- `promo_send(p_doc uuid, p_title text, p_body_html text, p_links jsonb, p_shop_ids uuid[], p_files jsonb default '[]') returns uuid` — `promo_campaigns` 한 줄을 만들고, 안경원마다 `chat_open` → `kind='promo'` 메시지(`campaign_id` 채움, `payload = {title, html, catalog_link, pdf_link, image_paths[]}`)를 넣는다. `p_shop_ids` ≤200, `p_body_html` ≤60000자, 링크는 `^https?://`. `promo_doc_id`가 있으면 내 것인지 확인. 돌려주는 값은 campaign id.
- `promo_dashboard(p_since timestamptz default null) returns jsonb` — `{total: {shops, read, replied}, campaigns: [{id, title, sent_at, shops, read, replied}]}`. `total`은 안경원을 **중복 없이** 센다. "읽음" = 그 홍보 메시지에 `message_reads`가 있는 곳, "답함" = 홍보 `created_at` 뒤에 그 방에서 `sender_role='shop'` 메시지가 있는 곳.
- `promo_campaign_detail(p_campaign uuid) returns jsonb` — `[{shop_id, shop_name, status: 'unread'|'read'|'replied', read_at, replied_at}]`.
- `promo_shop_detail(p_shop uuid) returns jsonb` — 그 안경원에 보낸 모든 홍보 `[{campaign_id, title, sent_at, status, read_at, replied_at}]`.
- 내 방이 아닌 안경원·남의 홍보 id는 `forbidden` 또는 빈 결과.

- [ ] **Step 1:** 시험 먼저: 안경원 3곳에 홍보 → `shops=3`, 한 곳이 읽음 → `read=1`, 읽은 곳이 방에 글을 보냄 → `replied=1`(`replied ≤ read`일 필요는 없음: 안 읽고 답한 경우도 `replied`로 셈) / 같은 안경원에 홍보 두 번 → `total.shops`는 3 그대로, `campaigns`는 2줄 / 홍보가 0건 → `{total:{shops:0,read:0,replied:0},campaigns:[]}` (검토 초점 5) / 브랜드 N이 브랜드 M의 campaign id로 `promo_campaign_detail` → 빈 결과 / 안경원 역할이 `promo_send` → `forbidden` / HTML 60001자 → 거부 / `p_links`에 `javascript:` → 거부.
- [ ] **Step 2~4:** 실패 확인 → 구현 → 통과 확인.
- [ ] **Step 5:** 커밋 묶음: `feat/DB: 홍보 보내기와 대시보드 함수`.

### Task 5: 옛 문의 이전과 적용 안내

**Files:** Modify `apps/server/sql/chat_v1.sql`, `apps/server/tests/sql/chat_v1_check.sql`, `apps/README.md`(SQL 적용 순서가 적힌 곳이 있으면), 이 계획 문서 아래 "적용" 절

**Interfaces — Produces:** `chat_migrate_inquiries() returns int` — 관리자(서비스 역할 또는 SQL Editor)에서만 부르는 함수. `inquiries` 한 줄 → 해당 방(없으면 만듦)에 `kind='inquiry_card'`, `sender_role='shop'`, `legacy_inquiry_id = inquiries.id`, `created_at` 유지, `payload = {type:'sample', product_id: item_key, color, contact, contact_method:'phone', qty: null...}`(새 칸은 비움; 이 옛 카드는 `chat_card_ok`를 건너뛰고 `legacy`로 표시), `body = message`. `inquiries.seen_at`이 있으면 `message_reads`에 브랜드가 읽은 것으로 복사. 옮긴 수를 돌려줌. 다시 실행하면 0 (`legacy_inquiry_id` 중복 건너뜀). 일반 사용자는 실행 불가(`revoke`).

- [ ] **Step 1:** 시험 먼저: 지어낸 `inquiries` 3줄(하나는 `seen_at` 있음)로 → 3을 돌려주고 방 수가 (브랜드, 안경원) 쌍 수와 같고, `seen_at` 있던 줄은 브랜드 읽음, 두 번째 실행은 0, 일반 사용자 호출은 거부.
- [ ] **Step 2~4:** 실패 → 구현 → 통과.
- [ ] **Step 5:** 문서: 적용 순서(선행 SQL들 → `chat_v1.sql` → `chat_migrate_inquiries()` 한 번)와 `chat-files` 저장소 확인 방법을 `chat_v1.sql` 머리 주석과 `apps/README.md`에 적고, 같은 PR에서 README "현재 상태"와 `logs/conversations/20261216_inquiry_chat_db.md`(요청·결정·바꾼 파일·검증·남은 일)를 쓴다.
- [ ] **Step 6:** 커밋 묶음: `feat/DB: 옛 문의를 대화방으로 이전`, `docs/계획: 문의 카드 설계·계획`. 이 PR을 사람이 병합하고 **운영 DB에 SQL을 적용(사용자 확인 후)** 한 뒤 PR 2·3을 시작한다.

---

## PR 2 — 브랜드 웹 (브랜치 `feat/web-chat`, 최신 `dev`에서 새로 땀)

공통: 브랜드 웹의 새 화면은 `apps/web/js/chat.js`(데이터·대화방), `apps/web/js/promo_dash.js`(대시보드)로 두고, `apps/web/index.html`의 스크립트 목록(`market.js` 다음)에 추가한다. 예시 화면(`?screen=...`)에서는 지어낸 값으로 같은 코드 길을 탄다 (`market.js`의 `demo` 방식).

### Task 6: 받은 문의 카드 목록 + 대화방

**Files:** Create `apps/web/js/chat.js`, `apps/web/css/chat.css`; Modify `apps/web/js/market.js`(받은 문의 읽기를 새 함수로 교체), `apps/web/js/screens.js`(안경원 소통 화면의 "받은 문의" 탭), `apps/web/index.html`; Test `apps/web/tests/e2e/cases/t11_chat.py`

**Interfaces — Produces:**
- `async function chatLoad(): Promise<{state, convs: Conv[]}>` (`rpc chat_list`)
- `async function chatMessages(convId): Promise<Msg[]>`, `async function chatSend(convId, kind, body, payload, files): Promise<string>`, `async function chatRead(ids): Promise<void>` (`rpc`로 위 SQL 함수 호출)
- `function cardHTML(msg): string` — 카드 한 장: 제목 `[샘플 문의|본 주문|가격·조건 확인] 제품 · 색`, 줄 `수량 | 받고 싶은 날짜(빠를수록 좋음) | 주소 | 배송방식 | 업체 특성 | 문구`. 값이 없는 줄은 그리지 않음. 모든 값은 `esc()`.
- `function threadHTML(conv, msgs): string` — 메시지(글·카드·홍보·첨부)를 시간순으로, 보낸 쪽 메시지에 `읽음 오후 3:12` 또는 `안읽음`.
- 대화방을 열면 받은 안 읽은 메시지만 모아 `chatRead` 호출.

- [ ] **Step 1:** 시험 먼저 (`t11_chat.py`, 예시 화면): 받은 문의 목록이 카드로 나오고 첫 카드 제목이 `[샘플 문의] 무영 M-07 · 검정`, `수량 2장`, `받고 싶은 날짜 12/24`, `대구 수성구`가 보임 / 문구에 `<img src=x onerror=...>`가 들어 있어도 글자 그대로 보이고 실행되지 않음 / 카드를 열면 `안읽음` 배지가 사라지고 목록 숫자가 줄어듦 / 브랜드 답글을 보내면 입력창이 비고 메시지가 아래에 추가됨 / 같은 안경원의 카드 2개가 한 대화방에 같이 보임.
- [ ] **Step 2:** 실패 확인 → **Step 3:** 구현(기존 `markAsk`/`replied_at` 수동 단추는 읽음·답장 표시로 대체) → **Step 4:** 통과 확인. 옛 `MK.asks`를 쓰는 곳(`screens.js` 배지, `send_flow.js` "문의 보기")은 새 목록의 안 읽은 수로 바꾼다.
- [ ] **Step 5:** 커밋 묶음: `feat/웹: 받은 문의 카드와 대화방`.

### Task 7: 홍보 보내기에 이미지·HTML·첨부

**Files:** Modify `apps/web/js/send_flow.js`(안경원에 보내는 단계), `apps/web/js/catalog_mail.js`(메일 HTML 만든 뒤 `promo_send` 호출); Create `apps/web/js/chat_files.js`; Test `apps/web/tests/e2e/cases/t11_chat.py`

**Interfaces — Produces:** `async function uploadChatFiles(convId, files: File[]): Promise<{name,path,mime,size_bytes}[]>` — 허용 확장자·크기를 먼저 화면에서 검사(SQL과 같은 규칙, 어긋나면 어떤 파일이 왜 안 되는지 표시), `chat-files`에 `<convId>/<uuid>-<안전한 이름>`으로 올림. `async function sendPromo({docId, title, html, links, shopIds, files}): Promise<string>` (`rpc promo_send`). 방이 아직 없는 안경원은 `promo_send`가 만들기 때문에, 파일은 방 id를 얻은 뒤(`chat_open`)에 올린다.

- [ ] **Step 1:** 시험 먼저: 보내기 단계에 "파일 첨부" 칸이 있고, `.exe`를 고르면 "허용되지 않는 파일입니다" 표시와 함께 목록에 안 들어감 / 11MB 파일은 "10MB 이하만" 표시 / 허용 파일 2개를 고르고 보내면 `promo_send`가 안경원 수만큼 호출됨(가짜 `sb.rpc`로 확인).
- [ ] **Step 2~4:** 실패 → 구현 → 통과.
- [ ] **Step 5:** 커밋 묶음: `feat/웹: 홍보에 첨부와 이미지 보내기`.

### Task 8: 홍보 발송 대시보드

**Files:** Create `apps/web/js/promo_dash.js`; Modify `apps/web/js/screens.js`(안경원 소통에 "홍보 결과" 탭 추가), `apps/web/js/menu.js`; Test `apps/web/tests/e2e/cases/t11_chat.py`

**Interfaces — Consumes:** `promo_dashboard`, `promo_campaign_detail`, `promo_shop_detail`(Task 4). **Produces:** `function ratio(n: number, d: number): string` — `d`가 0이면 `"-"`, 아니면 `Math.round(n/d*100) + "%"`. `function dashHTML(data, range): string` — 위에서부터 ① 전체 요약(보낸 곳·읽음·답함과 비율, 기간 7일/30일/전체 단추), ② 홍보별 표, 줄을 누르면 ③ 안경원별 상태(안 읽음/읽음 시각/답함 시각, "안 읽은 곳만" 단추). 안경원 이름을 누르면 `promo_shop_detail`로 그 곳에 보낸 모든 홍보.

- [ ] **Step 1:** 시험 먼저: `ratio(0,0) == "-"`, `ratio(1,3) == "33%"` / 예시 화면에서 전체 요약이 `보낸 곳 3 · 읽음 1 · 답함 1`로 나오고 기간 단추를 누르면 `promo_dashboard`가 해당 `p_since`로 다시 불림 / 홍보 줄을 누르면 안경원 3줄이 열리고 "안 읽은 곳만"을 누르면 2줄 / 홍보 0건이면 `아직 보낸 홍보가 없습니다`와 `-`가 나오고 오류 없음 (검토 초점 5) / 안경원 이름 클릭 → 그 곳 홍보 목록.
- [ ] **Step 2~4:** 실패 → 구현 → 통과.
- [ ] **Step 5:** 문서: `apps/web/README.md`(없으면 `apps/README.md`) 화면 표와 README "현재 상태"를 같은 PR에서 고치고, `logs/conversations/20261216_inquiry_chat_web.md`를 쓴다. 커밋 묶음: `feat/웹: 홍보 발송 대시보드`, `docs/웹: 화면 표 갱신`.

---

## PR 3 — 안경원 웹 (브랜치 `feat/optical-chat`, 최신 `dev`에서 새로 땀)

공통: 새 코드는 `apps/optical/js/chat.js`, `apps/optical/js/ask_card.js`, 스타일은 `apps/optical/css/chat.css`로 두고 `apps/optical/index.html`의 스크립트 목록(`inquiry_ai.js` 다음, `mall.js` 앞)에 추가한다. 시험은 `apps/optical/tests/local/test_chat.py`(예시 안경원 `?demo`, 지어낸 값).

### Task 9: 문의 카드 입력

**Files:** Create `apps/optical/js/ask_card.js`; Modify `apps/optical/js/mall.js`(`#ask/번호` 화면의 `ask-form`과 `sendAsk`), `apps/optical/js/inquiry_ai.js`(AI 초안이 `body`로 들어가게); Test `apps/optical/tests/local/test_chat.py`

**Interfaces — Produces:** `function validateCard(c): {ok: boolean, errors: Record<string,string>}` — SQL `chat_card_ok`와 같은 규칙 + `body ≤240`. `function cardFromForm(form): Card`. `function areaDefault(): string` (매장 정보 `shops.area`). `async function sendCard(card): Promise<void>` (`chat_open` → `chat_send('inquiry_card', ...)`).

폼 칸: 문의 종류(라디오 3개, 기본 sample), 제품·색(자동, 색 선택), 수량(숫자, 기본 1), 받고 싶은 날짜(날짜 + `빠를수록 좋음` 체크, 체크하면 날짜 비활성), 주소(자동 채움·수정 가능), 받는 방법(택배/방문 수령/상관없음), 업체 특성(`함께 보내기` 체크, 기본 켜짐, 칩으로 연령대·가격대·스타일 표시), 연락 방법(전화/문자/이메일), 연락처(기본 `meta().biz.phone`), 문구.

- [ ] **Step 1:** 시험 먼저: `validateCard`는 qty 0/소수/10001, 과거 날짜, 문구 241자, 연락처 비어 있음을 각각 거부 / 폼: 처음 열면 종류=샘플, 수량=1, 주소가 매장 지역으로 채워짐 / `빠를수록 좋음`을 체크하면 날짜 칸이 비활성 / 수량이 제품 최소 주문(MOQ)보다 작으면 안내 문구가 보이지만 보내기는 가능 / `업체 특성 함께 보내기`를 끄면 보내는 `payload.traits`가 null / 보내면 `이미 문의한 안경입니다` 대신 **같은 대화방으로** 가는 링크가 보임(같은 제품 재문의 허용) / AI 초안 단추가 문구 칸만 채움(칸 값은 덮어쓰지 않음).
- [ ] **Step 2~4:** 실패 → 구현 → 통과.
- [ ] **Step 5:** 커밋 묶음: `feat/안경원: 샘플 문의 카드 입력`.

### Task 10: 대화 / 홍보 탭과 읽음

**Files:** Create `apps/optical/js/chat.js`; Modify `apps/optical/js/mall.js`(`inbox` 화면, `#my`의 받은 제안·보낸 문의 칸, 배지); Test `apps/optical/tests/local/test_chat.py`

**Interfaces — Consumes:** `chat_list`, `chat_messages`, `chat_send`, `chat_mark_read`. **Produces:** `#inbox?tab=talk|promo` — **대화** 탭: 브랜드별 대화방 목록(안 읽은 수 배지), 방 안에서 글·내 카드·받은 답을 시간순, 내가 보낸 메시지 옆 `읽음 시각`/`안읽음`. **홍보** 탭: `kind='promo'` 메시지만 모아 최신순, 안 읽은 것은 `새 홍보`. 열면 `chat_mark_read`.

- [ ] **Step 1:** 시험 먼저: 탭이 둘이고 각각 개수가 맞음 / 대화 탭에는 홍보가 안 나오고 홍보 탭에는 글·카드가 안 나옴 / 방을 열면 배지 숫자가 줄어듦 / 내가 보낸 카드 옆에 브랜드가 읽기 전엔 `안읽음`, 읽은 뒤(예시 데이터)에는 `읽음` 표시 / 글을 보내면 입력창이 비고 아래에 붙음 / 옛 주소 `#proposals`, `#inbox?tab=new|sent`가 깨지지 않고 새 탭으로 이어짐.
- [ ] **Step 2~4:** 실패 → 구현(옛 `proposals` 제안은 "홍보" 탭에 `옛 제안`으로 함께 보여 줌) → 통과.
- [ ] **Step 5:** 커밋 묶음: `feat/안경원: 대화·홍보 탭과 읽음 표시`.

### Task 11: 홍보 보기 (이미지·HTML·첨부)

**Files:** Modify `apps/optical/js/chat.js`; Test `apps/optical/tests/local/test_chat.py`

**Interfaces — Produces:** `function promoHTML(msg): string` — 제목, `<iframe sandbox="" referrerpolicy="no-referrer" srcdoc="${esc(html)}">`, 카탈로그·PDF 링크(`https:`/`http:`만), 이미지 첨부는 `<img>`(서명된 링크), 그 밖 첨부는 `받기` 단추. `async function fileUrl(path): Promise<string>` — `storage.from('chat-files').createSignedUrl(path, 60)`; 단추를 누를 때마다 새로 만든다.

- [ ] **Step 1:** 시험 먼저: 홍보 HTML에 `<script>window.__x=1</script><img src=x onerror="window.__x=1">`이 있어도 `window.__x`가 정의되지 않음, iframe의 `sandbox` 속성이 빈 문자열 (검토 초점 4) / 링크가 `javascript:`이면 링크가 그려지지 않음 / 이미지 첨부는 `<img>`로 보이고 PDF는 `받기` 단추 / `받기`를 누르면 `createSignedUrl(path, 60)`가 호출됨(가짜 클라이언트) / 파일 이름 `<b>x</b>.pdf`가 글자 그대로 보임.
- [ ] **Step 2~4:** 실패 → 구현 → 통과.
- [ ] **Step 5:** 문서: `apps/optical/README.md` 주소 표(`#inbox`, `#ask/번호`)와 README "현재 상태" 갱신, `logs/conversations/20261216_inquiry_chat_optical.md` 작성. 커밋 묶음: `feat/안경원: 홍보 보기`, `docs/안경원: 화면 표 갱신`.

---

## 마무리 확인 (PR 3 병합 뒤)

- [ ] 운영에서 시험 계정 2개(브랜드·안경원, 관리자 앱 "시험 데이터"로 만든 것)로 한 번 돌아본다: 카드 보내기 → 브랜드 읽음 → 답 → 홍보 보내기(첨부 포함) → 안경원 읽음 → 대시보드 숫자 확인. 결과는 PR 설명의 `## 수용 기준 검증`에 적는다.
- [ ] `.github/` 배포 설정이 `apps/server/tests/sql/`을 건드리지 않는지 확인.

## 자체 검토 메모

- 설계 6절(화면)·5절(데이터)·7절(안전)·9절(결정)이 Task 1~11에 모두 대응된다. 홍보 대시보드 세 층은 Task 4(함수)·8(화면), 옛 문의 이전은 Task 5, 읽음은 Task 2·6·10, 첨부는 Task 3·7·11.
- "답함" 기본값(홍보 뒤 그 안경원의 아무 메시지)은 Task 4에 그대로 넣었다. 바꾸려면 `promo_dashboard`의 한 조건과 시험 하나만 고치면 된다.
- 옛 `inquiries` 쓰기 경로(`mall.js`의 `sendAsk`)는 Task 9에서 새 카드로 바뀐다. 이전과 새 카드가 함께 있는 동안(PR 1 병합~PR 3 병합 사이) 옛 문의는 계속 옛 화면으로 들어오므로, **PR 3 병합 직후 `chat_migrate_inquiries()`를 한 번 더** 실행한다.
