// 홈 = 서비스 현황 대시보드. 서버 /api/overview 하나로 그립니다. admin.js의 도우미를 씁니다.
"use strict";

const HOME_SEC = 15; // 홈을 보고 있는 동안 다시 읽는 간격
// 화면 이름 → 사람이 읽는 이름. 모르는 이름은 코드 그대로 보입니다 (코드는 항상 같이 보임).
const SCREEN_LABEL = {
  web: { home: "첫 화면", form: "파일 올리기", info: "세부 정보", page: "홍보물 확인·수정", detail: "상세페이지", list: "내 작업실", cata: "카탈로그",
    match: "판매처 찾기", mall: "도매몰 연결", send: "보내기", sent: "보낸 기록", signup: "가입", about: "소개", brand: "브랜드 정보", goods: "제품", pages: "페이지 목록" },
  optical: { home: "첫 화면", items: "안경 목록", item: "안경 상세", brands: "브랜드 목록", brand: "브랜드관", ask: "문의 쓰기", proposals: "받은 제안",
    my: "내 매장", picks: "담아 둔 안경", inbox: "받은 문의", login: "로그인" },
};
const APP_LABEL = { web: "브랜드", optical: "안경원" };
const screenName = (app, key) => SCREEN_LABEL[app]?.[key] || key;
const sec = (ms) => (ms == null ? "-" : ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}초`);

function kpi(value, label, kind) {
  return el("div", { class: `kpi ${kind || ""}`.trim() }, el("b", {}, value), el("span", {}, label));
}

function homeAgain() {
  if (MENU !== "home" || TAB !== "overview") return;
  clearTimeout(tick);
  tick = setTimeout(async () => {
    if (MENU !== "home" || TAB !== "overview") return;
    if (document.hidden) { homeAgain(); return; }
    try {
      const out = await build("#home/overview", "home", "overview");
      if (MENU === "home" && TAB === "overview") view.replaceChildren(out);
    } catch { /* 다음 주기에 다시 */ }
    homeAgain();
  }, HOME_SEC * 1000);
}

function featCard(a) {
  const rate = a.today ? Math.round((a.ok / a.today) * 100) : null;
  const c = el("div", { class: ["feat", a.running ? "live" : "", a.today ? "" : "idle"].join(" ").trim(), tabindex: 0, role: "button",
    title: `${a.route} · 줄을 누르면 오늘 호출 기록` },
  el("div", { class: "feat-head" }, el("i", { class: "dot", "aria-hidden": "true" }), el("b", {}, a.name)),
  el("div", { class: "feat-num" }, num(a.today), el("small", {}, " 건")),
  el("div", { class: "feat-meta" },
    a.today ? chip(`성공 ${rate}%`, rate >= 90 ? "on" : rate >= 70 ? "warn" : "bad") : chip("오늘 0건"),
    a.running ? chip(`실행 ${a.running}`, true) : null,
    a.errors ? chip(`오류 ${a.errors}`, "bad") : null,
    a.lost ? chip(`끊김 ${a.lost}`, "warn") : null),
  el("p", { class: "hint" }, a.today ? `평균 ${sec(a.avg_ms)} · 느린 10% ${sec(a.p95_ms)}` : "오늘 쓴 사람 없음"));
  const open = () => go("ai", "calls", { route: a.route });
  c.addEventListener("click", open);
  c.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
  return c;
}

function rankRow(r, max) {
  return el("tr", {},
    el("td", {}, el("span", { class: "chip" }, APP_LABEL[r.app] || r.app), " ", el("b", {}, screenName(r.app, r.screen)), " ", el("span", { class: "mono hint" }, r.screen)),
    el("td", { class: "num" }, num(r.views)),
    el("td", { class: "num" }, num(r.visitors)),
    el("td", { class: "num" }, num(r.today)),
    el("td", { class: "rankbar" }, el("div", { class: "bar" }, el("i", { style: `width:${max ? Math.round((r.views / max) * 100) : 0}%` })), el("span", { class: "hint" }, pct(r.share))));
}

SCREENS["home/overview"] = async () => {
  const o = await api("/api/overview");
  const L = o.live, V = o.views, U = o.usage;
  const warn = o.warnings.length ? card("읽지 못한 것", el("p", { class: "hint" }, `${o.warnings.join(", ")}을(를) 읽지 못했습니다. 나머지는 그대로 보입니다. 서버 로그를 확인해 주세요.`)) : null;

  const hero = el("section", { class: "hero" },
    el("div", { class: "hero-top" },
      el("div", {}, el("p", { class: "hero-eyebrow" }, "오늘의 EyeOn"), el("h1", { class: "hero-title" }, "서비스 현황")),
      el("div", { class: "hero-side" },
        o.server ? chip(o.server.up ? "AI 서버 켜짐" : "AI 서버 응답 없음", o.server.up ? "on" : "bad") : null,
        el("span", { class: "hint" }, `${HOME_SEC}초마다 새로 봅니다 · ${time(o.now)}`))),
    el("div", { class: "kpis" },
      kpi(L ? num(L.running) : "-", "지금 실행 중", L?.running ? "live" : ""),
      kpi(L ? num(L.today) : "-", "오늘 AI 요청"),
      kpi(V ? num(V.today.views) : "-", "오늘 화면 방문"),
      kpi(V ? num(V.today.visitors) : "-", "오늘 방문한 탭"),
      kpi(L ? num(L.errors_today) : "-", "오늘 오류", L?.errors_today ? "bad" : "")));

  const attention = card("주의할 것", o.attention.length
    ? el("ul", { class: "attn" }, o.attention.map((a) => el("li", { class: a.level }, el("i", { "aria-hidden": "true" }), el("a", { href: a.go }, a.text))))
    : el("p", { class: "hint" }, "지금 눈에 띄는 문제는 없습니다."));

  const feats = L ? [...L.agents].sort((a, b) => b.running - a.running || b.today - a.today) : [];
  const featCardEl = card("기능별 오늘 현황",
    el("p", { class: "hint" }, "건 = 화면 요청 하나. 성공 = 오류 없이 끝난 비율. 카드를 누르면 그 기능의 오늘 호출 기록을 봅니다."),
    L ? el("div", { class: "feats" }, feats.map(featCard)) : el("p", { class: "msg" }, "AI 실행을 읽지 못했습니다."));

  let usageBox;
  if (!V) usageBox = card("어디에 사람이 많이 가나", el("p", { class: "msg" }, "화면 방문 기록을 읽지 못했습니다. apps/server/sql/page_views_v1.sql을 Supabase에서 실행했는지 확인해 주세요."));
  else if (!V.week.views) usageBox = card("어디에 사람이 많이 가나", el("p", { class: "hint" }, "아직 방문 기록이 없습니다. 브랜드 웹·안경원 웹을 배포하면 화면을 열 때마다 쌓입니다 (내 컴퓨터와 자동 시험에서는 남기지 않음)."));
  else {
    const max = V.top[0]?.views || 0;
    usageBox = card("어디에 사람이 많이 가나",
      el("p", { class: "hint" }, `최근 7일 방문 ${num(V.week.views)}건 · 탭 ${num(V.week.visitors)}개. 오늘: ${Object.entries(V.apps).map(([a, v]) => `${APP_LABEL[a] || a} ${num(v.views)}건`).join(" · ") || "없음"}. 탭 수는 사람 수가 아니라 브라우저 탭 수입니다. 로그인 정보는 모으지 않습니다.`),
      el("div", { class: "scroll" }, el("table", {}, el("thead", {}, el("tr", {}, el("th", {}, "화면"), el("th", { class: "num" }, "7일 방문"), el("th", { class: "num" }, "탭 수"), el("th", { class: "num" }, "오늘"), el("th", {}, "비중"))),
        el("tbody", {}, V.top.map((r) => rankRow(r, max))))));
  }

  const dayCols = (rows, key, cls) => {
    const m = Math.max(1, ...rows.map((r) => r[key]));
    return el("div", { class: `cols ${cls || ""}`.trim() }, rows.map((r) => el("div", { style: `height:${(r[key] / m) * 100}%`, title: `${r.day}: ${num(r[key])}` }, el("span", {}, r.day.slice(5)))));
  };
  const trend = card("최근 7일",
    V ? [el("p", { class: "hint" }, "화면 방문(건)"), dayCols(V.days, "views")] : null,
    U ? [el("p", { class: "hint trend-gap" }, "AI 요청(건, 날짜별 사용 횟수)"), dayCols(U.days.length ? U.days : [], "calls", "alt")] : null,
    !V && !U ? el("p", { class: "msg" }, "읽지 못했습니다.") : null);

  const recent = card("최근 AI 실행", L ? table([
    { label: "시작", get: (r) => time(r.started_at) }, { label: "기능", key: "name" },
    { label: "걸린 시간", get: (r) => (r.ms_total == null ? (r.status === "running" ? "실행 중" : "-") : sec(r.ms_total)), num: true },
    { label: "결과", get: (r) => pill(r.status) }], L.recent, (r) => go("ai", "calls", { request_id: r.request_id, days: "30" })) : el("p", { class: "msg" }, "읽지 못했습니다."));

  const c = o.campaign;
  const quality = card("품질 점검", c
    ? el("div", {}, el("div", { class: "row" }, el("b", {}, c.name), pill(c.status === "running" ? "running" : c.status === "done" ? "passed" : "skipped"),
      c.verdict ? chip(c.approved_at ? "확정됨" : c.verdict === "complete" ? "확정 대기" : "미완료", c.approved_at) : null),
    el("div", { class: "bar big" }, el("i", { style: `width:${c.rounds_planned ? (c.rounds_done / c.rounds_planned) * 100 : 0}%` })),
    el("p", { class: "hint" }, `${c.rounds_done}/${c.rounds_planned} 라운드`),
    el("button", { class: "ghost", onclick: () => go("checks", "done") }, "완료 현황 보기"))
    : el("p", { class: "hint" }, "아직 점검이 없습니다."),
  o.todo.length ? el("ul", { class: "todo" }, o.todo.map((t) => el("li", {}, el("a", { href: t.go }, t.text)))) : null);

  homeAgain();
  return el("div", {}, hero, warn, attention, featCardEl, el("div", { class: "grid2" }, usageBox, trend), el("div", { class: "grid2 even" }, recent, quality));
};
