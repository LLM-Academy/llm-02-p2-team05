// 홈(완료 현황), 점검(10회 점검 표·UI 평가), 검토(기록·보정·승인), AI 실행 단계. admin.js의 도우미를 씁니다.
"use strict";

const SYM = { pass: "✓", fail: "✗", skip: "–", unimpl: "◌", hold: "?", none: "·" };
const SYM_TEXT = { pass: "통과", fail: "실패", skip: "건너뜀", unimpl: "미구현", hold: "검토 보류", none: "아직" };
const STATE_SYM = { met: "✓", ok: "✓", fail: "✗", pending: "·", unimpl: "◌" };
const STATE_TEXT = { met: "충족", ok: "지금까지 충족", fail: "미충족", pending: "아직", unimpl: "미구현" };
const symbol = (v) => el("span", { class: `sym sym-${v || "none"}`, title: SYM_TEXT[v || "none"], "aria-label": SYM_TEXT[v || "none"] }, SYM[v || "none"]);
const day = (v) => (v ? new Date(v).toLocaleDateString("ko-KR") : "-");
const short8 = (v) => (v ? String(v).slice(0, 8) : "-");
let TRACK_FILTER = "";

// 되돌릴 수 없는 단추: 첫 번째 누름은 안내만 보이고, 두 번째 누름(확인 단추)에서 실행합니다.
function twoStep(label, warn, doit, cls) {
  const box = el("span", { class: "row" });
  const first = () => el("button", { class: cls || "ghost", onclick: () => box.replaceChildren(el("span", { class: "hint" }, warn),
    el("button", { onclick: async () => { box.replaceChildren(el("span", { class: "hint" }, "처리 중...")); try { await doit(); } catch (e) { say(e.message); box.replaceChildren(first()); } } }, `${label} 확인`),
    el("button", { class: "ghost", onclick: () => box.replaceChildren(first()) }, "취소")) }, label);
  box.append(first());
  return box;
}

async function campaigns() { return (await api("/api/checks")).rows; }
function campaignSelect(rows, current, onPick) {
  return el("select", { onchange: (e) => onPick(e.target.value) }, rows.map((c) => el("option", { value: c.id, selected: c.id === current }, `${c.name} (${day(c.started_at)})`)));
}

// ── 점검 > 완료 현황 (예전 홈) ──
function trackCard(t, cid, small) {
  const c = el("div", { class: `track ${small ? "small" : ""}`.trim(), tabindex: 0, role: "button", onclick: () => { TRACK_FILTER = t.track; if (cid) go("checks", "matrix", cid); else go("checks", "list"); } },
    el("div", { class: "track-head" }, el("b", {}, `${t.track} ${t.name}`), t.must_total || t.unimpl ? chip(`must ${t.must_met}/${t.must_total}`, t.must_total && t.must_met === t.must_total ? true : "") : chip("아직 없음")),
    el("div", { class: "cellrow" }, t.cells.length ? t.cells.map((s) => el("span", { class: `st st-${s}`, title: STATE_TEXT[s] }, STATE_SYM[s])) : el("span", { class: "hint" }, "기준 목록만")),
    t.unmet.length ? el("ul", { class: "unmet" }, t.unmet.map((i) => el("li", { title: i.title }, `${i.id} ${i.title}`))) : null,
    t.unimpl ? el("p", { class: "hint" }, `◌ 미구현 ${t.unimpl}`) : null);
  c.addEventListener("keydown", (e) => { if (e.key === "Enter") c.click(); });
  return c;
}
// 완료 현황 맨 위: 지금 도는 AI 실행·접속 상황. /api/live를 5초마다 다시 읽습니다 (떠나면 멈춤).
let homeLiveLast = null; // 마지막으로 그린 실시간 칸 (홈을 다시 열 때 빈 칸 없이 바로 보이게)
function homeLiveBox() {
  const box = el("div", { class: "card live-home", id: "home-live" });
  if (homeLiveLast) box.append(...homeLiveLast.map((n) => n.cloneNode(true)));
  else box.append(el("h2", {}, "지금 움직이는 것"), el("p", { class: "hint" }, "·"));
  return box;
}
// /api/live는 오늘 기록을 많이 읽어 느릴 수 있습니다. LIVE_WAIT_SEC초 안에 못 받으면 알리고, 다음 주기에 다시 읽습니다.
const LIVE_WAIT_SEC = 10;
async function drawHomeLive() {
  const box = document.getElementById("home-live");
  if (!box || MENU !== "checks" || TAB !== "done") return;
  if (!document.hidden) {
    try {
      const s = await Promise.race([
        api("/api/live"),
        new Promise((_, no) => setTimeout(() => no(new Error(`${LIVE_WAIT_SEC}초 넘게 응답이 없습니다 (서버 /api/live 확인)`)), LIVE_WAIT_SEC * 1000)),
      ]);
      const running = s.agents.filter((a) => a.running);
      box.replaceChildren(el("h2", {}, "지금 움직이는 것"),
        el("div", { class: "row" },
          chip(`실행 중 ${s.running}건`, s.running > 0),
          chip(`실행 사용자 ${s.running_users}명`, s.running_users > 0),
          chip(`접속 ${s.active_users}명`),
          chip(`오늘 ${num(s.today)}건 · ${s.users_today}명`),
          s.errors_today ? chip(`오늘 오류 ${s.errors_today}`, "bad") : null,
          el("span", { class: "hint" }, `${LIVE_SEC}초마다 새로 봅니다 · ${time(s.now)}`)),
        el("p", { class: "hint" }, running.length
          ? `지금 도는 기능: ${running.map((a) => `${a.name} ${a.running}건`).join(" · ")}`
          : "지금 도는 기능은 없습니다."),
        el("a", { href: "#ai/dashboard" }, "AI 대시보드에서 자세히"));
      homeLiveLast = [...box.childNodes].map((n) => n.cloneNode(true));
    } catch (e) {
      box.replaceChildren(el("h2", {}, "지금 움직이는 것"), el("p", { class: "msg" }, `실시간 상태를 읽지 못했습니다: ${e.message}`));
    }
  }
  clearTimeout(tick);
  tick = setTimeout(drawHomeLive, LIVE_SEC * 1000);
}

SCREENS["checks/done"] = async () => {
  // 완료 현황은 읽기에 실패해도 기본 화면(칸과 안내)은 항상 보입니다. 못 읽은 부분만 알립니다.
  let h = { campaign: null, tracks: [], todo: [], recent: [], role: "viewer", warnings: [] }, down = "";
  try { h = { ...h, ...(await api("/api/home")) }; } catch (e) { down = e.message || "서버에 연결하지 못했습니다."; }
  const c = h.campaign;
  const warn = down ? card("읽지 못한 것", el("p", { class: "hint" }, `홈 정보를 읽지 못했습니다: ${down}`), el("button", { onclick: () => go("checks", "done") }, "다시 읽기"))
    : h.warnings?.length ? card("읽지 못한 것", el("p", { class: "hint" }, `${h.warnings.join(", ")}을(를) 읽지 못했습니다. 나머지는 그대로 보입니다. 서버 로그를 확인해 주세요.`)) : null;
  const now = !c ? card("지금 점검", el("p", { class: "hint" }, "아직 점검이 없습니다."), can(WRITE) ? el("button", { onclick: () => go("checks", "list", { new: "1" }) }, "10회 점검 시작") : null)
    : card("지금 점검", el("div", { class: "row" }, el("b", {}, c.name), pill(c.status === "running" ? "running" : c.status === "done" ? "passed" : "skipped"),
      c.verdict ? chip(c.approved_at ? "확정됨" : c.verdict === "complete" ? "확정 대기" : "미완료", c.approved_at) : null),
    el("div", { class: "bar big" }, el("i", { style: `width:${(c.rounds_done / c.rounds_planned) * 100}%` })),
    el("p", { class: "hint" }, `${c.rounds_done}/${c.rounds_planned} 라운드 · ${c.commit_sha ? c.commit_sha.slice(0, 7) : "커밋 모름"} · 시작 ${c.started_by} · ${day(c.started_at)}`),
    el("button", { onclick: () => go("checks", "matrix", c.id) }, "점검 열기"));
  const todo = h.role === "viewer" ? null : card("내가 할 일", h.todo.length ? el("ul", { class: "todo" }, h.todo.map((t) => el("li", {}, el("a", { href: t.go }, t.text)))) : el("p", { class: "hint" }, "남은 일이 없습니다."));
  const main = h.tracks.filter((t) => t.main), rest = h.tracks.filter((t) => !t.main);
  setTimeout(drawHomeLive, 0); // 칸이 화면에 붙은 뒤에 첫 값을 읽음
  return el("div", {}, homeLiveBox(), warn, el("div", { class: "grid2" }, now, todo),
    card("메인 기능", el("div", { class: "tracks" }, main.map((t) => trackCard(t, c?.id)))),
    card("부가 기능", el("div", { class: "tracks" }, rest.map((t) => trackCard(t, c?.id, true)))),
    card("최근 일", table([{ label: "시각", get: (r) => time(r.at) }, { label: "실행자", get: (r) => (r.actor_kind === "person" ? r.admin_email : `${r.admin_email} (${r.actor_kind})`) },
      { label: "일", key: "action", mono: true }, { label: "대상", key: "target" }], h.recent), el("a", { href: "#data/actions" }, "작업 기록 모두")));
};

// ── 점검: 목록과 시작 ──
SCREENS["checks/list"] = async (arg) => {
  if (typeof arg === "string") return SCREENS["checks/matrix"](arg);
  const rows = await campaigns();
  const verdictText = (r) => (r.approved_at ? "확정됨" : r.status === "running" ? "진행 중" : r.verdict === "complete" ? "확정 대기" : r.verdict === "incomplete" ? "미완료" : "-");
  const form = el("form", { class: "card", onsubmit: async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try { const r = await api("/api/checks", { name: f.name, web: f.web, optical: f.optical, ai: f.ai, rounds: +f.rounds }); say("점검을 시작했습니다.", true); go("checks", "matrix", r.id); }
    catch (err) { say(err.message); }
  } },
    el("h2", {}, "10회 점검 시작"),
    el("div", { class: "form" },
      el("label", {}, "이름 ", el("input", { name: "name", value: `점검 ${new Date().toISOString().slice(0, 10)}`, required: true, maxlength: 80 })),
      el("label", {}, "브랜드 웹 주소 ", el("input", { name: "web", size: 40, value: "https://4sight-eyewear.vercel.app", placeholder: "https://...vercel.app" })),
      el("label", {}, "안경원 웹 주소 ", el("input", { name: "optical", size: 40, placeholder: "https://...vercel.app (비우면 안 돌림)" })),
      el("label", {}, "AI 서버 주소 ", el("input", { name: "ai", size: 40, value: "https://4sight-eyewear.vercel.app" })),
      el("label", {}, "기준 버전 ", el("b", { class: "mono" }, "check_items_v1")),
      el("label", {}, "라운드 수 ", el("input", { name: "rounds", type: "number", min: 1, max: 20, value: 10, size: 3 })),
      el("button", {}, "시작")),
    el("p", { class: "hint" }, "n8n이 연결돼 있으면 라운드를 자동으로 돌립니다. 연결되지 않았으면 점검 표에서 [한 라운드 실행]으로 하나씩 돌립니다. 주소는 서버가 다시 확인합니다."));
  form.hidden = typeof arg !== "object" || !arg?.new;
  return el("div", {},
    can(WRITE) ? el("div", { class: "row" }, el("button", { onclick: () => { form.hidden = !form.hidden; } }, "10회 점검 시작")) : null, form,
    card("점검", rows.length ? null : el("p", { class: "hint" }, "아직 점검이 없습니다. [10회 점검 시작]으로 시작합니다."), table([
      { label: "이름", key: "name" }, { label: "상태", get: (r) => pill(r.status === "running" ? "running" : r.status === "done" ? "passed" : "skipped") },
      { label: "진행", get: (r) => `${r.rounds_done}/${r.rounds_planned}`, num: true }, { label: "결론", get: verdictText },
      { label: "커밋", get: (r) => (r.commit_sha || "-").slice(0, 7), mono: true }, { label: "시작", key: "started_by" }, { label: "시각", get: (r) => time(r.started_at) },
    ], rows, (r) => go("checks", "matrix", r.id))));
};

// ── 점검 표 (기준 × 라운드) ──
SCREENS["checks/matrix"] = async (cid) => {
  if (!cid) return SCREENS["checks/list"]();
  const m = await api(`/api/checks/${cid}/matrix`);
  const c = m.campaign, N = m.rounds_planned;
  const st = { fail: false, flaky: false, hideUnimpl: false, open: new Set(), all: false, track: TRACK_FILTER };
  const body = el("div", {});
  const metaRow = el("div", { class: "row" }, el("b", {}, c.name), pill(c.status === "running" ? "running" : c.status === "done" ? "passed" : "skipped"),
    el("span", { class: "hint" }, `진행 ${m.rounds_done}/${N} · ${(c.commit_sha || "커밋 모름").slice(0, 7)} · 시작 ${c.started_by}`),
    can(WRITE) && c.status === "running" ? el("button", { onclick: async () => {
      try { const r = await api(`/api/checks/${cid}/round`, {}); const bad = r.runs.filter((x) => x.error); say(`라운드 ${r.round_no}을 요청했습니다.${bad.length ? ` 실패: ${bad.map((x) => `${x.kind} ${x.error}`).join(", ")}` : ""}`, !bad.length); }
      catch (e) { say(e.message); }
    } }, "한 라운드 실행") : null,
    can(WRITE) && c.status === "running" ? el("button", { class: "ghost", onclick: async () => {
      if (!confirm(`"${c.name}" 점검을 중지합니다. ${ME.shown} 이름으로 남습니다.`)) return;
      try { await api(`/api/checks/${cid}/stop`, {}); go("checks", "matrix", cid); } catch (e) { say(e.message); }
    } }, "점검 중지") : null,
    can(WRITE) && c.status === "running" ? twoStep("점검 끝내기",
      `${m.rounds_done}/${N} 라운드가 끝났습니다. 끝내면 더 돌릴 수 없고 ${ME.shown} 이름으로 남습니다. 결론은 종합 검토와 승인에서 정합니다.`,
      async () => { await api(`/api/checks/${cid}/finish`, {}); say("점검을 끝냈습니다. 종합 검토와 승인으로 넘어가세요.", true); go("checks", "matrix", cid); }) : null);
  const trackSel = el("select", { onchange: (e) => { st.track = TRACK_FILTER = e.target.value; draw(); } },
    el("option", { value: "" }, "트랙 모두"), m.tracks.map((t) => el("option", { value: t.track, selected: t.track === st.track }, `${t.track} ${t.name}`)));
  const flag = (key, label) => el("label", { class: "chk" }, el("input", { type: "checkbox", onchange: (e) => { st[key] = e.target.checked; draw(); } }), ` ${label}`);
  const filters = el("div", { class: "row" }, trackSel, flag("fail", "실패만"), flag("flaky", "흔들림만"), flag("hideUnimpl", "미구현 숨기기"), flag("all", "모두 펼치기"));
  function cellBtn(it, n) {
    const v = it.cells[n], b = el("button", { class: `cell sym-${v || "none"}`, title: `라운드 ${n}: ${SYM_TEXT[v || "none"]}${it.dissent[n] ? " (검토·시험이 다르게 봄)" : ""}`,
      "aria-label": `${it.id} 라운드 ${n} ${SYM_TEXT[v || "none"]}`, onclick: () => cellPanel(c, it, n) }, SYM[v || "none"], it.dissent[n] ? el("i", { class: "dissent" }) : null);
    return el("td", { class: "c" }, b);
  }
  function draw() {
    const rows = [];
    for (const t of m.tracks) {
      if (st.track && t.track !== st.track) continue;
      let items = t.items.filter((i) => !(st.fail && i.state !== "fail") && !(st.flaky && !i.flaky) && !(st.hideUnimpl && i.state === "unimpl"));
      if ((st.fail || st.flaky) && !items.length) continue;
      const open = st.all || st.track === t.track || st.open.has(t.track) || t.items.some((i) => i.state === "fail");
      rows.push(el("tr", { class: "grouphead click", onclick: () => { st.open.has(t.track) ? st.open.delete(t.track) : st.open.add(t.track); draw(); } },
        el("td", { colspan: N + 4 }, `${open ? "▼" : "▶"} ${t.track} ${t.name}  `, chip(`must ${t.must_met}/${t.must_total}`, t.must_total && t.must_met === t.must_total ? true : ""),
          t.unimpl ? el("span", { class: "hint" }, `  ◌ 미구현 ${t.unimpl}`) : null)));
      if (!open) continue;
      for (const i of items) {
        rows.push(el("tr", {}, el("td", { title: i.title }, el("span", { class: "mono" }, i.id), " ", i.title.length > 46 ? `${i.title.slice(0, 46)}…` : i.title, i.importance === "should" ? el("span", { class: "hint" }, " (권장)") : null),
          Array.from({ length: N }, (_, k) => cellBtn(i, k + 1)),
          el("td", { class: "num" }, i.state === "unimpl" ? "미구현" : i.decided ? `${i.passes}/${i.decided}` : "-"), el("td", { class: "mono" }, i.rule),
          el("td", {}, el("span", { class: `st st-${i.state}`, title: STATE_TEXT[i.state] }, STATE_SYM[i.state]), ` ${STATE_TEXT[i.state]}`, i.flaky ? el("span", { class: "warnmark" }, " ⚠흔들림") : null)));
      }
    }
    body.replaceChildren(el("div", { class: "scroll" }, el("table", { class: "matrix" },
      el("thead", {}, el("tr", {}, el("th", {}, "기준"), Array.from({ length: N }, (_, k) => el("th", { class: "c" }, k + 1)), el("th", { class: "num" }, "결과"), el("th", {}, "규칙"), el("th", {}, "충족"))),
      el("tbody", {}, rows.length ? rows : el("tr", {}, el("td", { colspan: N + 4 }, "조건에 맞는 기준이 없습니다."))))));
  }
  draw();
  return el("div", {}, el("div", { class: "row" }, el("button", { class: "ghost", onclick: () => go("checks", "list") }, "목록으로")), card("", metaRow,
    el("p", { class: "hint" }, "기호: ✓ 통과 · ✗ 실패 · – 건너뜀 · ◌ 미구현 · ? 검토 보류 · · 아직. 시험·검토·수동 결과가 다르면 나쁜 쪽을 보이고 칸에 작은 점이 붙습니다. 칸을 누르면 자세히 봅니다."), filters), card("기준 × 라운드", body));
};

async function cellPanel(c, it, n) {
  const v = it.cells[n];
  const [bundle, revs] = await Promise.all([api(`/api/checks/${c.id}/round/${n}`).catch((e) => ({ error: e.message })), api(`/api/reviews?campaign=${c.id}`).catch(() => ({ rows: [] }))]);
  const kids = [el("div", {}, symbol(v), ` ${it.title}`), el("p", { class: "hint" }, `규칙 ${it.rule} · 방법 ${it.methods.join(", ") || "-"}`)];
  kids.push(el("h3", {}, "시험 결과"));
  if (bundle.error) kids.push(el("p", { class: "msg" }, bundle.error));
  else {
    const mine = bundle.cases.filter((x) => it.case_names.includes(x.name));
    kids.push(mine.length ? table([{ label: "시험", key: "name", mono: true }, { label: "결과", get: (r) => pill(r.status === "unimpl" ? "미구현" : r.status) }, { label: "ms", get: (r) => num(r.ms), num: true }, { label: "이유", key: "message" }], mine)
      : el("p", { class: "hint" }, it.ready ? "이 라운드에 이 기준을 채점한 시험 결과가 없습니다." : "아직 만들지 않은 기능이라 시험이 없습니다 (미구현)."));
    const shots = mine.flatMap((x) => x.detail?.shots || []);
    kids.push(el("h3", {}, "단계 화면"), shots.length ? el("ul", {}, shots.map((x) => el("li", { class: "mono" }, x))) : el("p", { class: "hint" }, "없음. 그림은 GitHub Actions artifact에 있습니다."));
    const ghr = bundle.runs.find((r) => r.gh_run_id);
    if (ghr) kids.push(el("a", { href: `https://github.com/${(await api("/api/tests/runs?limit=1").catch(() => ({ repo: "" }))).repo || ""}/actions/runs/${ghr.gh_run_id}`, target: "_blank", rel: "noopener noreferrer" }, "GitHub Actions에서 보기"));
  }
  kids.push(el("h3", {}, "검토"));
  const roundRevs = revs.rows.filter((r) => r.round_no === n);
  let sheetRows = [];
  for (const r of roundRevs) sheetRows = sheetRows.concat((await api(`/api/reviews/${r.id}/sheet`)).rows.filter((x) => x.item_id === it.id));
  kids.push(sheetRows.length ? table([{ label: "시험", key: "case_name", mono: true }, { label: "답", get: (r) => (r.answer === "yes" ? (r.no_evidence ? el("span", { class: "no" }, "예 · 근거 없음") : "예") : r.answer === "no" ? "아니오" : "보류") },
    { label: "입력 인용", key: "quote_input" }, { label: "답 인용", key: "quote_output" }, { label: "심각도", key: "severity" }, { label: "메모", key: "note" }], sheetRows) : el("p", { class: "hint" }, "이 칸의 검토표가 없습니다."));
  if (it.methods.includes("M") && can(WRITE)) {
    const sel = el("select", {}, [["pass", "통과"], ["fail", "실패"], ["skip", "건너뜀"]].map(([k, t]) => el("option", { value: k }, t)));
    const note = el("input", { size: 30, maxlength: 300, placeholder: "메모 (300자)" });
    kids.push(el("h3", {}, "수동 결과"), el("div", { class: "row" }, sel, note, el("button", { onclick: async () => {
      if (!confirm(`${it.id} 라운드 ${n}을 "${sel.selectedOptions[0].text}"으로 남깁니다. ${ME.shown} 이름으로 기록됩니다.`)) return;
      try { await api(`/api/checks/${c.id}/manual`, { round_no: n, item_id: it.id, result: sel.value, note: note.value }); say("저장했습니다.", true); go("checks", "matrix", c.id); } catch (e) { say(e.message); }
    } }, "저장")));
  }
  openPanel(`${it.id} · 라운드 ${n} · ${SYM_TEXT[v || "none"]}`, ...kids);
}

// ── UI 평가 ──
SCREENS["checks/ui"] = async (arg) => {
  const f = { campaign: "", web: "web", a: "0", b: "5", ...(typeof arg === "object" ? arg : {}) };
  const rows = await campaigns();
  if (!rows.length) return card("UI 평가", el("p", { class: "hint" }, "UI 평가는 0·5·10라운드에 합니다. 아직 없습니다."));
  f.campaign ||= rows[0].id;
  const { rows: ui } = await api(`/api/ui-reviews?campaign=${f.campaign}&web=${f.web}`);
  const apply = () => go("checks", "ui", f);
  const picker = el("div", { class: "row" }, "점검", campaignSelect(rows, f.campaign, (v) => { f.campaign = v; apply(); }),
    "웹", el("select", { onchange: (e) => { f.web = e.target.value; apply(); } }, [["web", "브랜드"], ["optical", "안경원"]].map(([k, t]) => el("option", { value: k, selected: k === f.web }, t))),
    "라운드", ...["a", "b"].flatMap((k, i) => [i ? "와" : null, el("select", { onchange: (e) => { f[k] = e.target.value; apply(); } }, ["0", "5", "10"].map((r) => el("option", { value: r, selected: r === f[k] }, r)))]));
  const form = can(WRITE) ? uiForm(f, apply) : null;
  if (!ui.length) return el("div", {}, picker, card("UI 평가", el("p", { class: "hint" }, "UI 평가는 0·5·10라운드에 합니다. 아직 없습니다.")), form);
  const screens = [...new Set(ui.map((r) => r.screen))];
  const cell = (round, screen, vp) => {
    const rs = ui.filter((r) => String(r.round_no) === String(round) && r.screen === screen && r.viewport === vp && r.role === "designer");
    if (!rs.length) return null;
    const vals = rs.flatMap((r) => Object.values(r.scores));
    const avg = vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : null;
    return { avg, low: new Set(rs.flatMap((r) => r.low_items)).size, rs };
  };
  const task = (round, screen) => ui.filter((r) => String(r.round_no) === String(round) && r.screen === screen && r.role === "user").map((r) => r.task_result).find(Boolean);
  const TASK = { pass: "✓", helped: "✓ 도움 받음", fail: "✗", na: "-" };
  const grid = (round) => el("div", { class: "scroll" }, el("table", {}, el("thead", {}, el("tr", {}, el("th", {}, `라운드 ${round}`), [1280, 768, 375].map((v) => el("th", { class: "num" }, v)), el("th", {}, "사용자 과업"))),
    el("tbody", {}, screens.map((s) => el("tr", {}, el("td", {}, s), [1280, 768, 375].map((v) => {
      const c = cell(round, s, v);
      return el("td", { class: `num ${c && c.avg < 3.5 ? "bad" : ""}`.trim(), onclick: c ? () => uiPanel(s, v, f, c) : null, style: c ? "cursor:pointer" : "" },
        c ? [c.avg == null ? "-" : c.avg.toFixed(1), c.low ? el("span", { class: "warnmark" }, ` ⚠${c.low}`) : null] : "-");
    }), el("td", {}, TASK[task(round, s)] || "-"))))));
  return el("div", {}, picker, card("UI 평가", el("p", { class: "hint" }, "칸: 디자이너 9항목 평균(1~5), ⚠n은 1~2점 항목 수, 3.5 미만은 빨강. 칸을 누르면 항목별 점수를 봅니다."), grid(f.a), grid(f.b)), form);
};

// UI 평가 입력: 한 번에 한 줄(웹·화면·크기·역할). 점수는 1~5, 안 본 항목은 비움. 1~2점에는 지적이 있어야 함 (.github/review/ui_review.md)
const UI_ITEMS = ["위계", "정렬·간격", "글자", "색·대비", "일관성", "상태", "반응형", "이미지", "접근성"];
function uiForm(f, after) {
  const sel = (opts, val) => el("select", {}, opts.map(([v, t]) => el("option", { value: v, selected: String(v) === String(val) }, t)));
  const round = el("input", { type: "number", min: 0, max: 20, value: f.a, size: 3 });
  const web = sel([["web", "브랜드"], ["optical", "안경원"]], f.web), vp = sel([[1280, "1280"], [768, "768"], [375, "375"]], 1280);
  const role = sel([["designer", "디자이너 (화면 9항목)"], ["user", "사용자 (과업)"]], "designer");
  const screen = el("input", { maxlength: 40, size: 20, placeholder: "화면 이름 (예: 첫 화면)" });
  const scoreSel = UI_ITEMS.map((k) => [k, sel([["", "-"], ...[1, 2, 3, 4, 5].map((n) => [n, String(n)])], "")]);
  const task = sel([["pass", "성공"], ["helped", "도움 받아 성공"], ["fail", "실패"], ["na", "해당 없음"]], "pass");
  const finds = el("div", {});
  const addFind = () => {
    const sev = sel([["critical", "심각"], ["warn", "주의"], ["note", "참고"]], "warn");
    const where = el("input", { maxlength: 80, size: 18, placeholder: "위치 (캡처 위)" }), what = el("input", { maxlength: 200, size: 40, placeholder: "무엇이 문제인지" });
    const row = el("div", { class: "row", "data-find": "" }, sev, where, what, el("button", { class: "ghost", onclick: () => row.remove() }, "빼기"));
    row.get = () => ({ severity: sev.value, where: where.value.trim(), what: what.value.trim() });
    finds.append(row);
  };
  const shot = el("input", { maxlength: 300, size: 40, placeholder: "캡처 이름 (선택)" });
  const designerBox = el("div", {}, el("div", { class: "row" }, scoreSel.map(([k, s2]) => el("label", {}, `${k} `, s2))), el("p", { class: "hint" }, "1 쓰기 어려움 · 2 고쳐야 함 · 3 눈에 띄는 흠 · 4 사소한 흠 · 5 흠 없음. 캡처로 알 수 없는 항목은 비워 둡니다. 1~2점에는 아래 지적이 꼭 있어야 합니다."),
    finds, el("button", { class: "ghost", onclick: addFind }, "지적 추가"));
  const userBox = el("div", { class: "row" }, "과업 결과", task);
  const sync = () => { designerBox.hidden = role.value !== "designer"; userBox.hidden = role.value !== "user"; };
  role.addEventListener("change", sync); sync();
  const submit = async () => {
    const scores = {};
    for (const [k, s2] of scoreSel) if (role.value === "designer" && s2.value) scores[k] = Number(s2.value);
    const findings = role.value === "designer" ? [...finds.children].map((r) => r.get()).filter((x) => x.what) : [];
    if (!screen.value.trim()) return say("화면 이름을 적어 주세요.");
    if (role.value === "designer" && !Object.keys(scores).length) return say("점수를 한 항목 이상 넣어 주세요.");
    if (Object.values(scores).some((v) => v <= 2) && !findings.length) return say("1~2점 항목에는 지적(무엇이 문제인지)을 적어 주세요.");
    const body = { campaign_id: f.campaign, round_no: Number(round.value), web: web.value, screen: screen.value.trim(), viewport: Number(vp.value), role: role.value,
      scores, findings, task_result: role.value === "user" ? task.value : null, shot_ref: shot.value.trim() || null };
    try { const r = await api("/api/ui-reviews", [body]); say(`${r.added}줄을 넣었습니다.`, true); after(); } catch (e) { say(e.message); }
  };
  return card("UI 평가 입력", el("p", { class: "hint" }, `위 "점검"에서 고른 점검에 한 줄씩 넣습니다. ${ME.shown} 이름으로 남습니다.`),
    el("div", { class: "row" }, "라운드", round, "웹", web, "화면", screen, "크기", vp, "역할", role), designerBox, userBox, el("div", { class: "row" }, shot),
    el("div", { class: "row" }, el("button", { onclick: submit }, "넣기")));
}
function uiPanel(screen, vp, f, c) {
  const first = c.rs[0];
  openPanel(`${screen} · ${vp} · 라운드 ${first.round_no}`,
    table([{ label: "항목", key: 0 }, { label: "점수", key: 1, num: true }], Object.entries(first.scores)),
    first.findings?.length ? el("ul", {}, first.findings.map((x) => el("li", {}, `[${x.severity || "-"}] ${x.where || ""} ${x.what || ""}`))) : null,
    first.shot_ref ? el("p", { class: "mono" }, `캡처 ${first.shot_ref} (GitHub Actions artifact)`) : el("p", { class: "hint" }, "캡처 이름 없음"));
}

// ── 검토: 기록 ──
SCREENS["review/records"] = async (arg) => {
  const rows = await campaigns();
  if (!rows.length) return card("검토 기록", el("p", { class: "hint" }, "아직 점검이 없습니다."));
  const cid = typeof arg === "string" ? arg : rows[0].id;
  const { rows: revs } = await api(`/api/reviews?campaign=${cid}`);
  const picker = el("div", { class: "row" }, "점검", campaignSelect(rows, cid, (v) => go("review", "records", v)));
  const final = revs.find((r) => r.scope === "final");
  const gaps = revs.flatMap((r) => (r.findings || []).filter((x) => x.grader || /채점|잘못 통과/.test(x.what || "")).map((x) => ({ ...x, round: r.round_no })));
  const sheetBtn = (r) => el("button", { class: "ghost", onclick: () => openSheet(r) }, `검토표 ${r.counts.sheets}줄`);
  const revCard = (r) => card(`${r.scope === "final" ? "종합 검토" : r.scope === "ui" ? "UI 검토" : r.scope === "recheck" ? `라운드 ${r.round_no} 재검토` : `라운드 ${r.round_no} 검토`}`,
    el("div", { class: "row" }, chip(r.reviewer), pill(r.verdict === "pass" ? "passed" : r.verdict === "fail" ? "failed" : "skipped"), el("span", { class: "hint" }, time(r.created_at)),
      chip(`심각 ${r.counts.critical}`, r.counts.critical ? "bad" : ""), chip(`주의 ${r.counts.warn}`), chip(`참고 ${r.counts.note}`), chip(`보류 ${r.counts.hold}`),
      r.counts.no_evidence ? chip(`근거 없음 ${r.counts.no_evidence}`, "bad") : null),
    el("p", {}, r.summary || "(요약 없음)"), r.counts.sheets ? sheetBtn(r) : null);
  return el("div", {}, picker, final ? revCard(final) : null, revs.filter((r) => r !== final).map(revCard),
    !revs.length ? card("검토 기록", el("p", { class: "hint" }, "아직 검토가 없습니다. 검토는 GitHub Actions의 Claude 검토 작업이 등록합니다.")) : null,
    gaps.length ? card("채점 코드 구멍", el("p", { class: "hint" }, "검토가 \"시험이 잘못 통과시킴\"이라 적은 것입니다."), table([{ label: "라운드", key: "round", num: true }, { label: "기준", key: "item_id", mono: true }, { label: "내용", key: "what" }], gaps)) : null);
};
async function openSheet(r) {
  const { rows } = await api(`/api/reviews/${r.id}/sheet`);
  const f = { no: false, hold: false, critical: false };
  const holder = el("div", {});
  const draw = () => {
    const list = rows.filter((x) => (!f.no || x.answer === "no") && (!f.hold || x.answer === "hold") && (!f.critical || x.severity === "critical"));
    holder.replaceChildren(table([{ label: "시험", key: "case_name", mono: true }, { label: "기준", key: "item_id", mono: true },
      { label: "답", get: (x) => (x.answer === "yes" ? (x.no_evidence ? el("span", { class: "no" }, "예 · 근거 없음") : "예") : x.answer === "no" ? "아니오" : "보류") },
      { label: "입력 인용", key: "quote_input" }, { label: "답 인용", key: "quote_output" }, { label: "심각도", key: "severity" }, { label: "메모", key: "note" },
      { label: "", get: (x) => (x.recheck ? "재검토" : "") }], list));
  };
  const flag = (k, t) => el("label", { class: "chk" }, el("input", { type: "checkbox", onchange: (e) => { f[k] = e.target.checked; draw(); } }), ` ${t}`);
  draw();
  openPanel(`검토표 · ${r.reviewer}`, el("div", { class: "row" }, flag("no", "아니오만"), flag("hold", "보류만"), flag("critical", "심각만")), holder);
}

// ── 검토: 보정 ──
const VERDICTS = [["pass", "통과"], ["fail", "실패"], ["critical", "심각"]];
SCREENS["review/calibration"] = async (arg) => {
  const rows = await campaigns();
  if (!rows.length) return card("보정", el("p", { class: "hint" }, "아직 점검이 없습니다."));
  const cid = typeof arg === "string" ? arg : rows[0].id;
  const d = await api(`/api/calibration/${cid}`);
  const picker = el("div", { class: "row" }, "점검", campaignSelect(rows, cid, (v) => go("review", "calibration", v)));
  if (!d.total) return el("div", {}, picker, card("보정", el("p", { class: "hint" }, "1라운드 시험 결과가 있어야 판정할 시험 20개를 고릅니다. 아직 없습니다.")));
  const redo = () => go("review", "calibration", cid);
  const save = async (name, verdict, note) => {
    try { await api(`/api/calibration/${cid}`, { case_name: name, verdict, note }); redo(); } catch (e) { say(e.message); }
  };
  const next = d.rows.find((r) => !r.mine);
  const head = el("p", { class: "hint" }, `${d.campaign.name} · 시험 ${d.total}개 중 ${d.done}개 판정함. ${d.complete ? "" : "일치율은 20개를 다 넣으면 보입니다."}`);
  let main;
  if (next) {
    const note = el("input", { size: 40, maxlength: 300, placeholder: "메모 (300자)" });
    main = card(`시험 ${d.done + 1}/${d.total}: ${next.case_name}`, el("p", { class: "hint" }, `기준: ${next.items.join(", ")} (${next.track})`),
      el("h3", {}, "입력 (지어낸 시험 데이터, 200자)"), el("pre", {}, next.input || "(없음)"),
      el("h3", {}, "답 (200자)"), el("pre", {}, next.output || next.message || "(없음)"),
      el("div", { class: "row" }, "판정", VERDICTS.map(([k, t]) => el("button", { class: k === "critical" ? "danger" : k === "pass" ? "" : "ghost", onclick: () => {
        if (confirm(`"${next.case_name}"을 ${t}으로 판정합니다. ${ME.shown} 이름으로 남습니다.`)) save(next.case_name, k, note.value);
      } }, t)), note, el("span", { class: "hint" }, "(Claude 판정은 20개를 다 넣은 뒤에 보입니다)")));
  } else {
    const diff = d.rows.filter((r) => r.claude !== r.mine);
    main = card(`일치율 ${d.agree}/${d.total} ${d.passed ? "✓" : "✗"}`, el("p", { class: "hint" }, `목표 ${d.need}/20 이상. 어긋난 시험은 아래에 나란히 봅니다.`),
      table([{ label: "시험", key: "case_name", mono: true }, { label: "나", get: (r) => VERDICT_TEXT[r.mine] }, { label: "Claude", get: (r) => VERDICT_TEXT[r.claude] || r.claude }, { label: "내 메모", key: "note" }], diff.length ? diff : []),
      diff.length ? null : el("p", { class: "hint" }, "어긋난 시험이 없습니다."));
  }
  return el("div", {}, picker, card("", head), main);
};
const VERDICT_TEXT = { pass: "통과", fail: "실패", critical: "심각", hold: "보류" };

// ── 검토: 승인 ──
SCREENS["review/approval"] = async (arg) => {
  const rows = await campaigns();
  if (!rows.length) return card("승인", el("p", { class: "hint" }, "아직 점검이 없습니다."));
  const cid = typeof arg === "string" ? arg : rows[0].id;
  const a = await api(`/api/checks/${cid}/approval`);
  const picker = el("div", { class: "row" }, "점검", campaignSelect(rows, cid, (v) => go("review", "approval", v)));
  const cond = Object.values(a.conditions);
  const decided = !!a.campaign.approved_at;
  const btns = !a.can_decide ? null : decided ? el("p", { class: "hint" }, `확정했습니다 (${time(a.campaign.approved_at)}). 되돌리기는 없고 새 점검으로 다시 합니다.`) : el("div", { class: "row" },
    el("button", { disabled: !a.ready, onclick: async () => {
      if (!confirm(`"${a.campaign.name}"을 완료로 확정합니다. ${ME.shown} 이름으로 남습니다. 되돌릴 수 없습니다.`)) return;
      try { await api(`/api/checks/${cid}/approve`, { action: "confirm" }); say("완료로 확정했습니다.", true); go("review", "approval", cid); } catch (e) { say(e.message); }
    } }, "완료 확정"),
    el("button", { class: "ghost", onclick: async () => {
      const reason = prompt("다시 점검하는 사유를 적어 주세요 (필수)");
      if (!reason) return;
      try { await api(`/api/checks/${cid}/approve`, { action: "redo", reason }); say("다시 점검으로 표시했습니다.", true); go("review", "approval", cid); } catch (e) { say(e.message); }
    } }, "다시 점검"));
  // 종합 검토(scope=final): 점검 전체를 Claude가 한 번 보는 작업. 끝나면 "종합 검토 있음"이 ✓가 됨
  const fr = a.final || decided ? [] : (await api(`/api/tests/runs?kind=review&campaign=${cid}&limit=30`)).rows.filter((r) => r.target === `campaign:${cid}`);
  const live = fr.find((r) => ["queued", "running"].includes(r.status)), lastFail = fr.find((r) => ["error", "failed"].includes(r.status));
  const finalCard = a.final || decided ? null : card("종합 검토 시작",
    el("p", { class: "hint" }, "10라운드가 끝난 뒤 점검 전체를 Claude가 한 번에 검토합니다 (GitHub Actions, 몇 분 걸림). 끝나면 이 화면의 \"종합 검토 있음\"이 ✓가 됩니다."),
    live ? el("p", {}, pill(live.status), ` ${time(live.started_at)}에 요청함. 끝날 때까지 기다린 뒤 새로 고침합니다.`) : null,
    lastFail && !live ? el("p", { class: "hint" }, `지난 요청 ${lastFail.status}: ${lastFail.note || "이유 없음"}`) : null,
    !can(WRITE) ? el("p", { class: "hint" }, "검토자·관리자만 시작할 수 있습니다.") : live ? null : twoStep("종합 검토 시작",
      `"${a.campaign.name}" 전체를 검토하는 작업을 GitHub Actions에서 시작합니다. ${ME.shown} 이름으로 남습니다.`,
      async () => { await api("/api/tests/run", { kind: "review", scope: "final", campaign_id: cid, note: `${a.campaign.name} 종합 검토` }); say("종합 검토를 요청했습니다.", true); go("review", "approval", cid); }, ""));
  return el("div", {}, picker,
    card(`승인 · ${a.campaign.name}`, el("ul", { class: "conds" }, cond.map((c) => el("li", {}, el("span", { class: c.ok ? "yes" : "no" }, c.ok ? "✓" : "✗"), ` ${c.text}`))),
      !a.ready && !decided ? el("p", { class: "hint" }, "조건이 모두 ✓여야 [완료 확정]이 켜집니다.") : null, btns,
      a.campaign.approved_at && a.campaign.verdict ? chip(`결론 ${a.campaign.verdict === "complete" ? "완료" : "미완료"}`, a.campaign.verdict === "complete") : null),
    finalCard,
    card("트랙별 must", table([{ label: "트랙", get: (t) => `${t.track} ${t.name}` }, { label: "충족", get: (t) => `${t.must_met}/${t.must_total}`, num: true }], a.tracks)),
    card("못 채운 기준", a.unmet.length ? table([{ label: "기준", key: "id", mono: true }, { label: "내용", key: "title" }], a.unmet) : el("p", { class: "hint" }, "없음")),
    card("미구현", a.unimpl.length ? table([{ label: "기준", key: "id", mono: true }, { label: "내용", key: "title" }], a.unimpl) : el("p", { class: "hint" }, "없음")),
    a.final ? card("종합 검토 요약", el("p", {}, a.final.summary || "(요약 없음)"), el("p", { class: "hint" }, `판정 ${a.final.verdict}`)) : null);
};

// ── AI: 실행 단계 ──
SCREENS["ai/steps"] = async () => {
  const d = await api("/api/agent/runs");
  if (d.missing) return card("실행 단계", el("p", { class: "hint" }, "에이전트 실행 기록 표가 아직 없습니다 (v7 9절 agent_runs·agent_steps)."));
  return card("에이전트 실행", el("p", { class: "hint" }, "줄을 누르면 단계(도구, 요약, 걸린 시간)를 봅니다. 원문은 기록하지 않고 요약만 남깁니다."), table([
    { label: "시작", get: (r) => time(r.started_at) }, { label: "에이전트", key: "agent" }, { label: "그래프", key: "graph" }, { label: "대상", key: "subject", mono: true },
    { label: "상태", get: (r) => pill(r.status) }, { label: "기다림", key: "waiting_for" }, { label: "사용자", key: "user", mono: true }], d.rows, async (r) => {
    const s = await api(`/api/agent/runs/${r.id}/steps`);
    openPanel(`${r.agent || "-"} · ${short8(r.id)}`, table([{ label: "#", key: "n", num: true }, { label: "종류", key: "kind" }, { label: "도구", key: "tool", mono: true },
      { label: "입력 요약", key: "input_summary" }, { label: "결과 요약", key: "output_summary" }, { label: "ok", get: (x) => (x.ok == null ? "-" : x.ok ? "○" : "×") },
      { label: "사람", key: "human_action" }, { label: "ms", get: (x) => num(x.ms), num: true }, { label: "모델", key: "model", mono: true }, { label: "오류", key: "error" }], s.rows));
  }));
};
