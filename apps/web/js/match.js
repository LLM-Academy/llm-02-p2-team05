// AI 안경원 매칭: 안경 하나를 골라 매칭하고, 매칭된 곳에만 제안합니다. 설계: docs/agent/20261215_shop_match_v1.md
// 순위는 이 파일이 냅니다. 안경 ─ 조건 ─ 안경원을 그래프로 잇고 Personalized PageRank를 양방향으로 돌립니다.
// 조건은 안경원이 지금 들이는 안경(stock)과 더 필요한 안경(want)입니다. 항목별 비중을 손으로 정하지 않습니다. 샘플 문의가 쌓이면 연결선이 늘어 순위에 반영됩니다. 계산 과정은 화면에 보이지 않습니다.
// AI(서버 shops)는 글로 적은 것만 읽어 needs, see, 이유를 씁니다. needs·see는 안경과 안경원을 잇는 선 하나가 됩니다.
// DB.match[제품 번호] = { key, ai, said: { 안경원 번호: AI 답 } }. 순위는 저장하지 않고 그릴 때 냅니다. 안경원 이름은 AI에 보내지 않습니다.
let matchAt = null, matchOpen = "", matchNeed = "", matchBusy = false, matchErr = "";
const WANT_MATS = [["ti", "티타늄"], ["ac", "아세테이트"], ["metal", "금속"], ["tr", "TR90·울템"]]; // apps/optical/js/auth.js의 고르기 칸과 같은 값

// 안경원이 저장한 값은 다른 사람이 쓴 것이라, 정해진 값만 남깁니다 (모양이 틀리면 화면이 멈추고, 아무 글이나 AI 요청에 섞일 수 있음)
function shopAttrs(o) {
  const out = {}, ids = (list) => list.map((x) => x[0]);
  for (const [k, list] of [["type", TYPES], ["shape", SHAPES], ["rim", RIMS], ["material", WANT_MATS], ["color", COLORS]]) {
    const v = Array.isArray(o?.[k]) ? ids(list).filter((id) => o[k].includes(id)) : [];
    if (v.length) out[k] = v;
  }
  for (const [k, list] of [["weight", ["14", "18", "22"]], ["moq", ["30", "50", "100"]], ["lead", ["30", "60", "90"]], ["sample", ["free", "any"]]]) if (list.includes(o?.[k])) out[k] = o[k];
  return out;
}

// 안경원 웹에 매장 정보를 적은 곳. 없으면 지어낸 예시 안경 전문점
function matchPool() {
  const real = realShops();
  return real.length ? real : MALLS.filter((x) => x.kind === "optician");
}
const matsIn = (m) => ({ ti: ["ti"], tiall: ["ti"], ac: ["ac"], mix: ["ti", "ac"] })[m]
  || [[/티타늄/, "ti"], [/아세테이트|뿔/, "ac"], [/금속|메탈|스테인/, "metal"], [/TR|울템/i, "tr"]].filter(([re]) => re.test(m || "")).map(([, k]) => k);

/* 항목 비교. ok: true 맞음, false 다름, null 어느 한쪽이 안 적음(점수에서 뺌). nodes: 안경원이 고른 값, hits: 그중 안경이 맞춘 값 */
function matchCrits(p, x) {
  const a = p.a, w = x.want || {}, ages = withProduct(p, wants).ages;
  const names = (list, ids) => ids.map((v) => label(list, v)).filter(Boolean).join(", ");
  const pick = (key, name, list, have, want) => {
    const h = [have].flat().filter((v) => list.some((y) => y[0] === v)), n = [want || []].flat().filter(Boolean);
    const hits = n.filter((v) => h.includes(v));
    return { key, name, have: names(list, h), want: names(list, n), ok: h.length && n.length ? hits.length > 0 : null, nodes: n, hits };
  };
  const limit = (key, name, have, want, unit) => {
    const h = Number(have) || 0, n = Number(want) || 0;
    const ok = h && n ? h <= n : null;
    return { key, name, have: h ? `${h}${unit}` : "", want: n ? `${n}${unit} 이하` : "", ok, nodes: n ? [String(n)] : [], hits: ok ? [String(n)] : [] };
  };
  const sample = { free: "무료", paid: "유료" }[a.sample] || "", sampleOk = sample && w.sample ? w.sample === "any" || a.sample === "free" : null;
  return [
    pick("type", "종류", TYPES, a.type, w.type),
    pick("shape", "테 모양", SHAPES, a.shape, w.shape),
    pick("rim", "림 형태", RIMS, a.rim, w.rim),
    pick("material", "소재", WANT_MATS, matsIn(a.material), w.material),
    limit("weight", "무게", a.weight, w.weight, "g"),
    pick("color", "색상", COLORS, a.colors || [], w.color),
    pick("price", "가격대", PRICES, a.price, x.price),
    limit("moq", "최소 주문", a.moq, w.moq, "장"),
    limit("lead", "납기", a.lead, w.lead, "일"),
    { key: "sample", name: "샘플", have: sample, want: w.sample === "free" ? "무료" : w.sample === "any" ? "유료도 괜찮음" : "", ok: sampleOk, nodes: w.sample ? [w.sample] : [], hits: sampleOk ? [w.sample] : [] },
    pick("age", "손님 나이대", TARGETS, ages, x.ages),
  ];
}
/* 그래프: 안경 ─ 조건 ─ 안경원, 그리고 안경 ─ 안경원(샘플 문의, AI가 읽은 글) */
function matchGraph(p, pool, said, ai) {
  const g = new Map(), near = (n) => g.get(n) || g.set(n, new Map()).get(n);
  const link = (a, b, w = 1) => { near(a).set(b, Math.max(w, near(a).get(b) || 0)); near(b).set(a, near(a).get(b)); };
  const mine = new Map(goodsList().map(([q]) => [mlId(q), q])).set(mlId(p), p); // 문의를 받은 다른 안경도 이어짐
  for (const [id, q] of mine) for (const x of pool) for (const c of [...matchCrits(q, x), ...matchStock(q, x)]) {
    for (const v of c.nodes) link(`s:${x.id}`, `${c.key}:${v}`);
    for (const v of c.hits) link(`p:${id}`, `${c.key}:${v}`);
  }
  for (const q of MK.asks) if (q.item_key && pool.some((x) => x.id === q.shop_id)) link(`p:${q.item_key}`, `s:${q.shop_id}`);
  if (ai) for (const x of pool) {
    const w = ((said?.[x.id]?.needs || 0) + (said?.[x.id]?.see || 0)) / 200;
    if (w) link(`p:${mlId(p)}`, `s:${x.id}`, w);
  }
  return g;
}
const matchDegree = (g, n) => [...(g.get(n)?.values() || [])].reduce((a, b) => a + b, 0);
// Personalized PageRank. 0.15(처음으로 돌아갈 확률)는 이 알고리즘에서 흔히 쓰는 값입니다
function matchWalk(g, start) {
  let rank = new Map([[start, 1]]);
  for (let i = 0; i < 30; i++) {
    const next = new Map([[start, 0.15]]);
    for (const [n, v] of rank) {
      const all = matchDegree(g, n);
      if (!all) next.set(start, next.get(start) + 0.85 * v);
      else for (const [m, w] of g.get(n)) next.set(m, (next.get(m) || 0) + (0.85 * v * w) / all);
    }
    rank = next;
  }
  return rank;
}
// 지금 들이는 안경과 이 안경이 겹치는 것
function matchStock(p, x) {
  const a = p.a, s = x.stock || {};
  return [["type", "종류", TYPES, a.type], ["shape", "테 모양", SHAPES, a.shape], ["rim", "림 형태", RIMS, a.rim], ["material", "소재", WANT_MATS, matsIn(a.material)], ["color", "색상", COLORS, a.colors || []]]
    .map(([key, name, list, have]) => {
      const hits = [have].flat().filter((v) => (s[key] || []).includes(v));
      return { key, name, have: hits.map((v) => label(list, v)).join(", "), nodes: s[key] || [], hits };
    });
}
const stockWords = (s = {}) => [["종류", TYPES, s.type], ["테 모양", SHAPES, s.shape], ["림", RIMS, s.rim], ["소재", WANT_MATS, s.material], ["색", COLORS, s.color]]
  .filter(([, , v]) => v?.length).map(([t, list, v]) => `${t} ${v.map((k) => label(list, k)).join("·")}`).join(", ");

const wantWords = (w = {}) => [["종류", TYPES, w.type], ["테 모양", SHAPES, w.shape], ["림", RIMS, w.rim], ["소재", WANT_MATS, w.material], ["색", COLORS, w.color]]
  .filter(([, , v]) => v?.length).map(([t, list, v]) => `${t} ${v.map((k) => label(list, k)).join("·")}`)
  .concat([w.weight && `무게 ${w.weight}g 이하`, w.moq && `최소 주문 ${w.moq}장 이하`, w.lead && `납기 ${w.lead}일 이하`, w.sample === "free" && "샘플 무료"].filter(Boolean)).join(", ");
const shopRow = (x) => ({ id: x.id, 설명: x.what, 가격대: labels(PRICES, x.price) || "모름", 나이대: labels(TARGETS, x.ages) || "모름", 중요하게보는것: x.first || "모름", ...(wantWords(x.want) ? { 더필요한것: wantWords(x.want) } : {}), ...(stockWords(x.stock) ? { 지금들이는것: stockWords(x.stock) } : {}), ...(x.intro ? { 소개: x.intro } : {}) });
const matchInput = (p) => withProduct(p, () => {
  const w = wants();
  return { facts: aiFacts(), wants: { 유형: "안경 전문", 가격대: label(PRICES, w.price), 나이대: labels(TARGETS, w.ages), 스타일: labels(STYLES, myStyle()) } };
});
// 매칭에 꼭 필요한 것. 안경(가격대)과 브랜드(주 고객) 둘 다 있어야 합니다
const matchMissing = (p) => [!PRICES.some((x) => x[0] === p.a.price) && "안경 가격대", !(Array.isArray(DB.brand.target) && DB.brand.target.length) && "브랜드의 주 고객"].filter(Boolean);
// 키에는 안경원 목록(번호와 적은 값)도 들어갑니다: 안경원이 늘거나 줄거나 매장 정보를 고치면 "다시 매칭" 안내가 뜹니다 (T1-07)
const matchKey = (p) => sfHash(JSON.stringify([matchInput(p), matchPool().map(shopRow)]));
const matchOf = (p) => (p.id && DB.match?.[p.id]) || null;
const matchKeep = (p, said, ai, srv = {}) => { (DB.match ||= {})[mlId(p)] = { key: matchKey(p), ai, said, srv }; };
// 서버 /ai/match(C1) 결과: 카드별 맞음을 합친 final 점수. 등록한 안경원(번호가 uuid)만, 한 번에 10곳. 안경원 웹도 같은 값(match_results.final)을 읽습니다
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function matchServer(p, pool) {
  const out = {}, ids = pool.map((x) => x.id).filter((i) => UUID.test(i));
  if (!ids.length || demo || !sb) return out;
  for (let i = 0; i < ids.length; i += 10) {
    for (const r of (await callAI("match", { product_id: mlId(p), shop_ids: ids.slice(i, i + 10) })).shops) if (r.judged) out[r.id] = { final: r.final, base: r.fit_base, interest: r.interest, best: r.best_want_id, why: r.reason };
  }
  return out;
}
// 맞는 조건이나 문의가 있는 곳이 앞. 그 안에서는 안경→안경원, 안경원→안경 두 값의 조화평균 순
function matchRows(p) {
  const got = matchOf(p);
  if (!got) return [];
  const pool = matchPool(), g = matchGraph(p, pool, got.said, got.ai), me = `p:${mlId(p)}`, rank = matchWalk(g, me);
  return pool.map((x) => {
    const crits = matchCrits(p, x), asked = MK.asks.some((q) => q.shop_id === x.id), said = got.said?.[x.id];
    const to = rank.get(`s:${x.id}`) || 0, back = to ? (to * matchDegree(g, me)) / matchDegree(g, `s:${x.id}`) : 0; // 방향 없는 그래프에서는 반대쪽 값을 이렇게 구함
    const same = matchStock(p, x).filter((c) => c.hits.length), matched = asked || same.length > 0 || crits.some((c) => c.ok);
    const srv = got.srv?.[x.id];
    return { id: x.id, x, crits, same, asked, matched, srv, score: to ? (2 * to * back) / (to + back) : 0, fit: matched ? "맞음" : "조건 다름", reason: srv?.why || said?.reason || "", unknown: said?.unknown || "" };
  }).sort((a, b) => b.matched - a.matched || (b.srv?.final ?? -1) - (a.srv?.final ?? -1) || b.score - a.score);
}

async function matchRun(p) {
  if (matchBusy || matchMissing(p).length) return;
  matchBusy = true; matchErr = matchOpen = matchNeed = "";
  render();
  const base = matchInput(p), pool = matchPool(), said = {};
  let ai = false;
  if (AI.text && !demo) {
    try {
      for (let i = 0; i < pool.length; i += 50) for (const r of (await callAI("shops", { ...base, shops: pool.slice(i, i + 50).map(shopRow) })).picks) if (r.judged !== false) said[r.id] = { needs: r.needs, see: r.see, reason: r.reason, unknown: r.unknown }; // 서버는 한 번에 50곳. AI가 판단하지 못한 곳(judged:false)은 점수도 선도 만들지 않음
      ai = true;
    } catch (e) { matchErr = e.message; }
  }
  let srv = {};
  if (AI.text && !demo) { try { srv = await matchServer(p, pool); } catch (e) { matchErr = matchErr || e.message; } } // 실패해도 기존 매칭 결과는 그대로 보여 줌
  matchKeep(p, said, ai, srv);
  matchBusy = false;
  save();
  if (view === "match") render();
}

// 매칭된 곳만, 점수 순으로. 보내기의 판매처 고르기(send_flow.js)가 씁니다
const matchPicks = (p) => matchRows(p).filter((r) => r.fit !== "조건 다름")
  .map((r) => ({ ...r.x, fit: r.fit, why: r.reason || `${[...new Set([...r.same, ...r.crits.filter((c) => c.ok)].map((c) => c.name))].join(", ")} 맞음`, unknown: r.unknown }));

function matchSend(p, id) {
  if (!kvOk(p, "optician")) { matchNeed = id; return render(); }
  DB.send = { ...sfNew([p], 3), shops: { [id]: [mlId(p)] } };
  look("send");
}

// ⓘ: 맞는 것과 다른 것만. 한쪽이 안 적은 항목은 보이지 않습니다
function matchWhyHTML(r) {
  const hit = r.crits.filter((c) => c.ok), miss = r.crits.filter((c) => c.ok === false), x = r.x;
  return `<div class="mt-why">${r.reason ? `<p>${esc(r.reason)}</p>` : ""}
    ${r.same.length ? `<h3>지금 들이는 것과 같아요</h3><ul class="mt-hit">${r.same.map((c) => `<li><b>${c.name}</b> ${esc(c.have)}</li>`).join("")}</ul>` : ""}
    ${hit.length ? `<h3>필요한 것과 맞아요</h3><ul class="mt-hit">${hit.map((c) => `<li><b>${c.name}</b> ${esc(c.have)}</li>`).join("")}</ul>` : ""}
    ${miss.length ? `<h3>달라요</h3><ul class="mt-miss">${miss.map((c) => `<li><b>${c.name}</b> 안경원은 ${esc(c.want)}, 우리는 ${esc(c.have)}</li>`).join("")}</ul>` : ""}
    ${x.intro ? `<p class="mt-unknown">안경원이 적은 것: "${esc(x.intro)}"</p>` : ""}
    ${r.asked ? `<p>우리에게 샘플을 문의한 적이 있는 곳입니다.</p>` : ""}${r.unknown ? `<p class="mt-unknown">아직 모름: ${esc(r.unknown)}</p>` : ""}</div>`;
}
function matchRowHTML(p, r, at) {
  const x = r.x, id = esc(r.id), open = matchOpen === r.id, sent = sfGot(x, p), i = DB.items.indexOf(p);
  const act = !r.matched ? `<span class="mt-no">맞는 조건 없음</span>`
    : sent ? `<span class="mt-no">보냄</span>`
    : `<button type="button" class="main" data-mt="send" data-v="${id}">제안하기</button>`;
  return `<li class="mt-row${r.matched ? "" : " off"}"><div class="mt-top"><span class="mt-rank">${r.matched ? at + 1 : ""}</span><span class="mt-name"><strong>${esc(x.name)}</strong><small>${esc(x.what)}</small>${r.srv ? `<small class="mt-final" title="카드별 맞음과 문의 이력을 합친 점수">점수 ${Number(r.srv.final)}${r.srv.interest ? ` (문의 +${Number(r.srv.interest)})` : ""}</small>` : ""}</span>
      <button type="button" class="mt-i" data-mt="why" data-v="${id}" aria-expanded="${open}" aria-label="${esc(x.name)} 매칭 이유">i</button>${act}</div>
    ${open ? matchWhyHTML(r) : ""}
    ${matchNeed === r.id ? `<div class="mt-need" role="alert"><p>제안하려면 안경 전문용 상세페이지를 먼저 승인해 주세요.</p><button type="button" class="sub" data-kv="${i}:optician">${kvHas(p, "optician") ? "보고 승인하기" : "만들기"}</button></div>` : ""}</li>`;
}

function matchHTML() {
  const head = `<div class="head"><h1>AI 안경원 매칭</h1></div>`, list = goodsList().map(([p]) => p);
  if (!list.length) return `<div class="wide mt">${head}<div class="empty"><h2>매칭할 안경이 없습니다</h2><p>안경을 먼저 등록해 주세요.</p><p class="acts"><button type="button" class="main" data-do="new">새 제품 등록</button></p></div></div>`;
  const p = list.find((x) => x.id && x.id === matchAt) || (list.includes(S) ? S : list[0]);
  matchAt = mlId(p);
  const missing = matchMissing(p), got = matchOf(p), fake = demo || !realShops().length;
  const bar = `<div class="mt-bar"><label>매칭할 안경<select data-mt-pick>${list.map((x) => `<option value="${mlId(x)}"${x === p ? " selected" : ""}>${esc(nameOf(x))}</option>`).join("")}</select></label>
    <button type="button" class="main" data-mt="run"${missing.length || matchBusy || marketWaiting() ? " disabled" : ""}>✦ ${got ? "다시 매칭하기" : "AI 매칭하기"}</button></div>`;
  const need = missing.length ? `<div class="mt-need"><p>${missing.join(", ")}을 적으면 매칭할 수 있습니다.</p>${missing.includes("안경 가격대") ? `<button type="button" class="sub" data-mt="goods" data-v="${DB.items.indexOf(p)}">안경 정보 적기</button>` : ""}${missing.includes("브랜드의 주 고객") ? `<button type="button" class="sub" data-do="brand">브랜드 정보 적기</button>` : ""}</div>` : "";
  let body = "";
  if (matchBusy) body = busyHTML("맞는 안경원을 찾고 있습니다.");
  else if (marketWaiting()) body = busyHTML("안경원 목록을 불러오고 있습니다.");
  else if (got) {
    const rows = matchRows(p);
    body = `${matchErr ? `<p class="bf-err" role="alert">${esc(matchErr)}</p>` : ""}${got.ai ? "" : `<p class="bf-hint">AI 없이 찾은 결과입니다. 안경원이 글로 적은 것은 반영하지 않았습니다.</p>`}
      ${got.key === matchKey(p) ? "" : `<p class="bf-hint">안경이나 브랜드 정보가 바뀌었습니다. 다시 매칭해 주세요.</p>`}
      <p class="mt-sum">전체 ${rows.length}곳 <span>잘 맞는 순서입니다</span></p>
      <ul class="mt-list">${rows.map((r, at) => matchRowHTML(p, r, at)).join("")}</ul>`;
  }
  return `<div class="wide mt">${head}<p class="tip">안경을 고르면 맞는 안경원을 찾아 드립니다. 매칭된 곳에만 제안할 수 있습니다.${fake ? " 지금 나오는 안경원은 예시이며 실제 업체가 아닙니다." : ""}</p>
    ${bar}${need}${["none", "fail"].includes(MK.state) ? `<p class="bf-hint">등록한 안경원을 보여 드리지 못했습니다. ${marketNote()}</p>${retryHTML()}` : ""}${body}</div>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-mt]");
  if (!b || b.disabled) return;
  const { mt, v } = b.dataset, p = DB.items.find((x) => x.id === matchAt);
  if (mt === "go") { matchAt = v || null; matchOpen = matchNeed = matchErr = ""; return look("match"); }
  if (mt === "goods") { DB.at = Number(v); S = DB.items[DB.at]; return go("form"); }
  if (!p) return;
  if (mt === "run") return matchRun(p);
  if (mt === "send") return matchSend(p, v);
  if (mt === "why") { matchOpen = matchOpen === v ? "" : v; render(); document.querySelector(`[data-mt="why"][data-v="${CSS.escape(v)}"]`)?.focus(); }
});
document.addEventListener("change", (e) => {
  if (e.target.dataset?.mtPick === undefined) return;
  matchAt = e.target.value; matchOpen = matchNeed = matchErr = "";
  render(); document.querySelector("[data-mt-pick]")?.focus();
});
