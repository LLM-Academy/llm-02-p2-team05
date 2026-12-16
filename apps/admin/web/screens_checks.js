// 홈(완료 현황), 점검(10회 점검 표). admin.js의 도우미를 씁니다.
"use strict";

const SYM = { pass: "✓", fail: "✗", skip: "–", unimpl: "◌", hold: "?", none: "·" };
const SYM_TEXT = { pass: "통과", fail: "실패", skip: "건너뜀", unimpl: "미구현", hold: "검토 보류", none: "아직" };
const STATE_SYM = { met: "✓", ok: "✓", fail: "✗", pending: "·", unimpl: "◌" };
const STATE_TEXT = { met: "충족", ok: "지금까지 충족", fail: "미충족", pending: "아직", unimpl: "미구현" };
const symbol = (v) => el("span", { class: `sym sym-${v || "none"}`, title: SYM_TEXT[v || "none"], "aria-label": SYM_TEXT[v || "none"] }, SYM[v || "none"]);
const day = (v) => (v ? new Date(v).toLocaleDateString("ko-KR") : "-");
const short8 = (v) => (v ? String(v).slice(0, 8) : "-");
let TRACK_FILTER = "";

async function campaigns() { return (await api("/api/checks")).rows; }
function campaignSelect(rows, current, onPick) {
  return el("select", { onchange: (e) => onPick(e.target.value) }, rows.map((c) => el("option", { value: c.id, selected: c.id === current }, `${c.name} (${day(c.started_at)})`)));
}

// ── 홈 ──
function trackCard(t, cid, small) {
  const c = el("div", { class: `track ${small ? "small" : ""}`.trim(), tabindex: 0, role: "button", onclick: () => { TRACK_FILTER = t.track; if (cid) go("checks", "matrix", cid); else go("checks", "list"); } },
    el("div", { class: "track-head" }, el("b", {}, `${t.track} ${t.name}`), t.must_total || t.unimpl ? chip(`must ${t.must_met}/${t.must_total}`, t.must_total && t.must_met === t.must_total ? true : "") : chip("아직 없음")),
    el("div", { class: "cellrow" }, t.cells.length ? t.cells.map((s) => el("span", { class: `st st-${s}`, title: STATE_TEXT[s] }, STATE_SYM[s])) : el("span", { class: "hint" }, "기준 목록만")),
    t.unmet.length ? el("ul", { class: "unmet" }, t.unmet.map((i) => el("li", { title: i.title }, `${i.id} ${i.title}`))) : null,
    t.unimpl ? el("p", { class: "hint" }, `◌ 미구현 ${t.unimpl}`) : null);
  c.addEventListener("keydown", (e) => { if (e.key === "Enter") c.click(); });
  return c;
}
SCREENS["home/overview"] = async () => {
  const h = await api("/api/home");
  const c = h.campaign;
  const now = !c ? card("지금 점검", el("p", { class: "hint" }, "아직 점검이 없습니다."), can(WRITE) ? el("button", { onclick: () => go("checks", "list", { new: "1" }) }, "10회 점검 시작") : null)
    : card("지금 점검", el("div", { class: "row" }, el("b", {}, c.name), pill(c.status === "running" ? "running" : c.status === "done" ? "passed" : "skipped"),
      c.verdict ? chip(c.approved_at ? "확정됨" : c.verdict === "complete" ? "확정 대기" : "미완료", c.approved_at) : null),
    el("div", { class: "bar big" }, el("i", { style: `width:${(c.rounds_done / c.rounds_planned) * 100}%` })),
    el("p", { class: "hint" }, `${c.rounds_done}/${c.rounds_planned} 라운드 · ${c.commit_sha ? c.commit_sha.slice(0, 7) : "커밋 모름"} · 시작 ${c.started_by} · ${day(c.started_at)}`),
    el("button", { onclick: () => go("checks", "matrix", c.id) }, "점검 열기"));
  const todo = h.role === "viewer" ? null : card("내가 할 일", h.todo.length ? el("ul", { class: "todo" }, h.todo.map((t) => el("li", {}, el("a", { href: t.go }, t.text)))) : el("p", { class: "hint" }, "남은 일이 없습니다."));
  const main = h.tracks.filter((t) => t.main), rest = h.tracks.filter((t) => !t.main);
  return el("div", {}, el("div", { class: "grid2" }, now, todo),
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
    } }, "점검 중지") : null);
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
