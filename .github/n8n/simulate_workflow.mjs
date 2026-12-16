// n8n 워크플로 JSON을 n8n 없이 흉내 내서 돌리는 시험 도구 (Node 18+).
// n8n 자체를 설치·실행하지 않고, 이 워크플로가 쓰는 노드(수동 시작·Set·Code·HTTP·IF·Wait·SplitInBatches·NoOp)만 같은 규칙으로 실행합니다.
// 진짜 n8n에서의 동작을 증명하지는 않습니다. 연결·식·분기·반복 논리를 가짜 관리자 API(fake_admin_api.py)로 확인하는 용도입니다.
//
// 사용: FAKE_ROBOT_TOKEN=... node simulate_workflow.mjs <workflow.json> [--wait-seconds=1] [--set key=value ...]
//   --set: 웹훅 본문처럼 넣는 값 (워크플로가 받는 것만: name, commit_sha, rounds)
//   --default: 설정 노드에 고정된 주소(admin_url, web, optical, ai)를 시험용 값으로 바꿈. 웹훅 본문으로는 주소를 못 바꾸게 막았기 때문
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const waitSec = Number((args.find((a) => a.startsWith('--wait-seconds=')) || '=1').split('=')[1]);
const body = Object.fromEntries(args.filter((a) => a.startsWith('--set=')).map((a) => a.slice(6).split(/=(.*)/s).slice(0, 2)));
if ('rounds' in body) body.rounds = Number(body.rounds);
const defaults = Object.fromEntries(args.filter((a) => a.startsWith('--default=')).map((a) => a.slice(10).split(/=(.*)/s).slice(0, 2)));
const TOKEN = process.env.FAKE_ROBOT_TOKEN || 'fake-test-token';
const wf = JSON.parse(readFileSync(file, 'utf8'));
for (const n of wf.nodes) if (n.name === '설정') for (const a of n.parameters.assignments.assignments) if (a.name in defaults) a.value = defaults[a.name];
const byName = Object.fromEntries(wf.nodes.map((n) => [n.name, n]));
const runs = {};           // 노드 이름 → [{branches: [[items]...]}...]
const statics = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (json) => ({ json });

const nodeApi = (name) => {
  const rs = runs[name];
  if (!rs || !rs.length) throw new Error(`노드 '${name}'가 아직 실행되지 않았습니다`);
  const items = rs[rs.length - 1].branches.find((b) => b && b.length) || [];
  return { first: () => items[0], last: () => items[items.length - 1], all: () => items, isExecuted: true };
};
const now = { toFormat: () => '2026-12-16 00:00', toISO: () => new Date().toISOString() };

function evalExpr(v, ctx) {
  if (typeof v !== 'string' || !v.startsWith('=')) return v;
  const s = v.slice(1);
  const whole = s.match(/^\s*\{\{([\s\S]*)\}\}\s*$/);
  const run = (code) => new Function('$json', '$input', '$', '$now', '$getWorkflowStaticData', `return (${code});`)(ctx.json, ctx.input, nodeApi, now, () => statics);
  if (whole && !/\}\}[\s\S]*\{\{/.test(s)) return run(whole[1]);
  return s.replace(/\{\{([\s\S]*?)\}\}/g, (_, c) => String(run(c)));
}
const evalParams = (p, ctx) => (p && typeof p === 'object' ? (Array.isArray(p) ? p.map((x) => evalParams(x, ctx)) : Object.fromEntries(Object.entries(p).map(([k, x]) => [k, evalParams(x, ctx)]))) : evalExpr(p, ctx));

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const log = [];
let httpCount = 0;

async function execNode(node, items) {
  const t = node.type.split('.').pop();
  const input = { first: () => items[0], last: () => items[items.length - 1], all: () => items };
  if (t === 'manualTrigger') return [[J({})]];
  if (t === 'webhook') return [[J({ body })]];
  if (t === 'noOp') return [items];
  if (t === 'code') {
    const out = await new AsyncFunction('$input', '$', '$getWorkflowStaticData', '$now', node.parameters.jsCode)(input, nodeApi, () => statics, now);
    return [out];
  }
  if (t === 'wait') { await sleep(waitSec * 1000); return [items]; }
  if (t === 'set') {
    return [items.map((it) => {
      const c = { json: it.json, input };
      const o = {};
      for (const a of node.parameters.assignments.assignments) o[a.name] = evalExpr(a.value, c);
      return J(o);
    })];
  }
  if (t === 'if') {
    const T = [], F = [];
    for (const it of items) {
      const c = { json: it.json, input };
      const cond = node.parameters.conditions.conditions[0];
      (evalExpr(cond.leftValue, c) ? T : F).push(it);
    }
    return [T, F];
  }
  if (t === 'httpRequest') {
    const out = [];
    for (const it of items) {
      const c = { json: it.json, input };
      const p = evalParams(node.parameters, c);
      httpCount++;
      try {
        const res = await fetch(p.url, { method: p.method, headers: { 'X-Robot-Token': TOKEN, 'Content-Type': 'application/json' }, body: p.sendBody ? p.jsonBody : undefined });
        const txt = await res.text();
        let j; try { j = JSON.parse(txt); } catch { j = { raw: txt }; }
        if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { detail: j });
        out.push(J(j));
      } catch (e) {
        if (node.onError === 'continueRegularOutput') out.push(J({ error: { message: e.message, detail: e.detail } }));
        else throw new Error(`${node.name}: ${e.message}`);
      }
    }
    return [out];
  }
  throw new Error('이 시뮬레이터가 모르는 노드 종류: ' + node.type);
}

const sb = {}; // SplitInBatches 상태
async function main() {
  const starts = process.env.USE_WEBHOOK ? ['웹훅 시작 (선택)'] : ['수동 시작'];
  const queue = starts.map((n) => ({ name: n, items: [J({})] }));
  let steps = 0;
  while (queue.length) {
    if (++steps > 20000) throw new Error('단계가 너무 많습니다 (무한 반복?)');
    const { name, items } = queue.shift();
    const node = byName[name];
    let branches;
    if (node.type.endsWith('splitInBatches')) {
      const st = (sb[name] ||= { rest: null, done: [] });
      if (st.rest === null) { st.rest = [...items]; }
      else st.done.push(...items);
      if (st.rest.length) branches = [[], [st.rest.shift()]];
      else { branches = [st.done, []]; sb[name] = { rest: null, done: [] }; }
    } else {
      branches = await execNode(node, items);
    }
    (runs[name] ||= []).push({ branches });
    log.push(name);
    (wf.connections[name]?.main || []).forEach((targets, bi) => {
      const out = branches[bi] || [];
      if (!out.length) return;
      for (const tg of targets) queue.push({ name: tg.node, items: out });
    });
  }
  const sum = runs['요약']?.at(-1)?.branches[0][0]?.json || runs['중지 요약']?.at(-1)?.branches[0][0]?.json;
  console.log(JSON.stringify({ steps, httpCalls: httpCount, summary: sum }, null, 1));
}
main().catch((e) => { console.error('시뮬레이션 실패:', e.message); process.exit(1); });
