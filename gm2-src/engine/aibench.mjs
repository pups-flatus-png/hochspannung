/* GM2 AI benchmark: a challenger AI against a baseline AI in mixed tables, seeded, mirrored and parallel.
   node engine/aibench.mjs [games=200] [level=expert | new:old, e.g. expert:hard] [baseline=-] [maps=de,fr,... | all] [players=2,3,4,5,6]
   Each seed is played twice with the seats' owners swapped, so seat order, personas and odd tables cancel out. Every AI action is
   validated first: one illegal move fails the run (exit 1). Win rate 0.50 = equally strong; ± is the 95 % interval over the pairs.
   Baseline: a path to an ai15.js copy (e.g. from `git show <commit>:…/ai15.js`), '=' today's file, or '-' today's heuristics without
   the search. Env: AI_NEW=<path> challenger file (default today's ai15.js), JOBS=<threads>, SEED=<offset>.
   A file that exports createSearch(E) plays through search.decide, as the game's worker does. */
import { createEngine, ST } from './engine.js';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { tmpdir, cpus } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const ALL = ['au', 'br', 'bw', 'bx', 'ce', 'cn', 'de', 'es', 'eu', 'fr', 'ind', 'it', 'jp', 'kr', 'na', 'ne', 'qc', 'ru', 'uk'];
if (isMainThread) {
  const [N = 200, LV = 'expert', BASE = '-', MAPS = 'de', PL = '3,4,5'] = process.argv.slice(2);
  const [lvNew, lvOld = lvNew] = LV.split(':'), maps = MAPS === 'all' ? ALL : MAPS.split(','), counts = PL.split(',').map(Number);
  const dir = mkdtempSync(join(tmpdir(), 'gm2-aibench-')), r15 = new URL('../bauhaus/r15/', import.meta.url);
  const copy = (path, name, tf = (s) => s) => { const f = join(dir, name);
    writeFileSync(f, tf(readFileSync(path, 'utf8')).replace(/'\.\.\/\.\.\/engine\/engine\.js'/g, JSON.stringify(fileURLToPath(new URL('./engine.js', import.meta.url))))); return f; };
  const today = fileURLToPath(new URL('ai15.js', r15));
  const files = { new: copy(resolve(process.env.AI_NEW || today), 'new.mjs'),
    old: copy(BASE === '-' || BASE === '=' ? today : resolve(BASE), 'old.mjs', BASE === '-' ? (s) => s.replace('export function createSearch', 'function createSearch') : undefined) };
  const jobs = Array.from({ length: +N }, (_, g) => { const pair = g >> 1;
    return { g, pair, n: counts[pair % counts.length], map: maps[Math.floor(pair / counts.length) % maps.length], seed: 9001 + (+process.env.SEED || 0) + pair * 7919 }; });
  const out = [], t0 = Date.now(); let next = 0;
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || cpus().length, +N) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { files, lv: { new: lvNew, old: lvOld } } });
    const feed = () => { if (next < jobs.length) w.postMessage(jobs[next++]); else { w.terminate(); ok(); } };
    w.on('message', (m) => { if (m.error) { console.error(m.error); process.exit(1); } out.push(m); feed(); }); w.on('error', no); feed();
  })));
  out.sort((a, b) => a.g - b.g);
  const st = { new: {}, old: {} }, pairs = {}, by = { n: {}, map: {} };
  for (const k of ['new', 'old']) st[k] = { seats: 0, wins: 0, cities: 0, powered: 0, money: 0, over: 0, ms: 0, moves: 0, worst: 0 };
  for (const m of out) { const won = m.who[m.win] === 'new' ? 1 : 0; (pairs[m.pair] ??= []).push(won);
    for (const [d, key] of [['n', m.n], ['map', m.map]]) { const b = by[d][key] ??= [0, 0]; b[0] += won; b[1]++; }
    m.seats.forEach((p, i) => { const s = st[m.who[i]]; s.seats++; for (const k in p) s[k] += p[k]; if (i === m.win) s.wins++; });
    for (const k of ['new', 'old']) { const s = st[k]; s.ms += m.t[k].ms; s.moves += m.t[k].moves; s.worst = Math.max(s.worst, m.t[k].worst); } }
  const pm = Object.values(pairs).map((a) => a.reduce((x, y) => x + y, 0) / a.length), mean = pm.reduce((a, b) => a + b, 0) / pm.length;
  const ci = 1.96 * Math.sqrt(pm.reduce((a, x) => a + (x - mean) ** 2, 0) / Math.max(1, pm.length - 1) / pm.length);
  const f = (s) => ({ wins: s.wins, cities: +(s.cities / s.seats).toFixed(2), powered: +(s.powered / s.seats).toFixed(2), money: +(s.money / s.seats).toFixed(1),
    overpay: +(s.over / s.seats).toFixed(1), msPerMove: +(s.ms / Math.max(1, s.moves)).toFixed(1), worstMs: Math.round(s.worst) });
  const rate = (o) => Object.fromEntries(Object.entries(o).map(([k, [w, t]]) => [k, `${(w / t).toFixed(2)} (${t})`]));
  console.log(JSON.stringify({ level: LV, games: out.length, winRate: +mean.toFixed(3), ci95: +ci.toFixed(3), avgRounds: +(out.reduce((a, m) => a + m.rounds, 0) / out.length).toFixed(1),
    illegal: 0, seconds: Math.round((Date.now() - t0) / 1000), new: f(st.new), old: f(st.old), byPlayers: rate(by.n), ...(maps.length > 1 ? { byMap: rate(by.map) } : {}) }, null, 1));
} else {
  const { files, lv } = workerData, mod = {}, ENG = {};
  for (const k of ['new', 'old']) mod[k] = await import(pathToFileURL(files[k]).href);
  const eng = (id) => ENG[id] ??= (() => { const E = createEngine({ id, ...JSON.parse(readFileSync(new URL(`../bauhaus/r15/maps/${id}.json`, import.meta.url))) });
    return { E, A: Object.fromEntries(['new', 'old'].map((k) => [k, mod[k].createSearch ? mod[k].createSearch(E) : mod[k].createAI(E)])) }; })();
  parentPort.on('message', ({ g, pair, n, map, seed }) => {
    const { E, A } = eng(map), who = Array.from({ length: n }, (_, i) => ((i + g) % 2 ? 'new' : 'old'));
    let S = E.newGame({ seed, players: who.map((w, i) => ({ name: w + i, ai: lv[w] })) }); let guard = 0;
    const seats = who.map(() => ({ cities: 0, powered: 0, money: 0, over: 0 })), t = { new: { ms: 0, moves: 0, worst: 0 }, old: { ms: 0, moves: 0, worst: 0 } };
    try {
      while (S.fsm !== ST.OVER) { if (++guard > 30000) throw new Error(`stuck at ${S.fsm} r${S.round}`);
        const pid = E.actor(S), k = who[pid], t0 = performance.now(), a = A[k].decide(S, pid), dt = performance.now() - t0, v = E.validate(S, a);
        t[k].ms += dt; t[k].moves++; t[k].worst = Math.max(t[k].worst, dt);
        if (!v.ok) throw new Error(`illegal ${k} ${JSON.stringify(a)} (${v.reason}) r${S.round} ${S.fsm}`);
        const r = E.apply(S, a); for (const e of r.events) if (e.type === 'PlantWon') seats[e.pid].over += e.price - Math.floor(e.plant); S = r.state; }
    } catch (e) { return parentPort.postMessage({ error: `${map} ${n}p seed ${seed}: ${e.stack}` }); }
    S.players.forEach((p, i) => Object.assign(seats[i], { cities: p.cities.length, powered: p.lastPowered, money: p.money }));
    parentPort.postMessage({ g, pair, n, map, who, seats, t, win: S.ranking[0], rounds: S.round });
  });
}
