/* Sample outcomes for the studio: whole games played by the engine and its own AI, so every figure on screen is real.
   node prototypes/endgame-studio/fixtures.mjs scan            → lists candidate games
   node prototypes/endgame-studio/fixtures.mjs write [stateDir] → data.js, and the raw states for the board captures */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createEngine, ST } from '../../engine/engine.js'; import { createAI } from '../../bauhaus/r15/ai15.js'; import { endgameCheck } from './guard.js';
const here = new URL('./', import.meta.url), ENG = {};
const eng = (id) => ENG[id] ??= (() => { const d = JSON.parse(readFileSync(new URL(`../../bauhaus/r15/maps/${id}.json`, here))); const E = createEngine({ id, ...d }); return { d, E, AI: createAI(E) }; })();
const COS = ['netz', 'petro', 'eco', 'atom', 'recy', 'kohle'];
/* pushy: the player in seat 0 builds to the end count whenever the money allows, whether or not that wins */
export function play({ map, seed, n, cos = COS, pushy, lv = 'expert' }) { const { E, AI, d } = eng(map);
  let S = E.newGame({ seed, players: Array.from({ length: n }, (_, i) => ({ name: cos[i], co: cos[i], ai: i ? lv : 'normal' })) }), g = 0, trig = null, before = null, after = null, last = null;
  const rec = S.players.map(() => ({ hist: [], pow: [], at: {}, inc: 0, spend: 0, won: 0, fuel: 0 }));
  while (S.fsm !== ST.OVER && g++ < 30000) { const pid = E.actor(S); let a = AI.decide(S, pid);
    if (pushy && pid === 0 && a.type === 'BUILD') { const lim = E.queries.rules(S).end; let c = a.cities.slice(); while (S.players[0].cities.length + c.length < lim) { let T; try { T = E.apply(S, { ...a, cities: c }); } catch { break; } /* cheapest next city */
        const sim = JSON.parse(JSON.stringify(S)); const q = sim.players[0]; for (const x of c) { q.money -= E.queries.buildOptions(sim, q).find(o => o.city === x).cost; q.cities.push(x); (sim.owners[x] ??= []).push(0); }
        const o = E.queries.buildOptions(sim, q).sort((x, y) => x.cost - y.cost)[0]; if (!o || o.cost > q.money) break; c.push(o.city); }
      if (S.players[0].cities.length + c.length >= lim) a = { ...a, cities: c }; }
    const w = endgameCheck(E, S, a); if (w) { trig = { ...w, round: S.round, cities: (a.cities || []).slice() }; before = JSON.parse(JSON.stringify(S)); after = E.apply(S, a).state; }
    if (S.fsm === ST.BUILD && S.seqIdx === S.seq.length - 1) last = { S: JSON.parse(JSON.stringify(S)), a };
    const r0 = S.round, r = E.apply(S, a);
    for (const e of r.events) { const q = rec[e.pid]; if (e.type === 'CityConnected') q.at[e.city] = r0; if (e.type === 'IncomePaid') { q.inc += e.income; q.pow[r0 - 1] = e.powered; } if (e.type === 'PlantWon') { q.spend += e.price; q.won++; } if (e.type === 'ResourcesBought') q.fuel += Object.values(e.got).reduce((x, y) => x + y, 0); }
    if (r.state.round !== r0 || r.state.fsm === ST.OVER) r.state.players.forEach((p, i) => rec[i].hist[r0 - 1] = Object.values(rec[i].at).length);
    S = r.state; }
  S.players.forEach((p, i) => rec[i].pow[S.round - 1] = p.lastPowered);
  return { map, seed, n, d, E, S, rec, trig, before, after, last }; }

const PICK = JSON.parse(readFileSync(new URL('./picks.json', here)));
const cmd = process.argv[2];
if (cmd === 'scan') { const out = []; for (const map of ['de', 'fr', 'uk', 'it', 'es', 'jp']) for (const n of [2, 3, 4, 5, 6]) for (const pushy of [0, 1]) for (let seed = 1; seed <= 12; seed++) { const g = play({ map, seed, n, pushy }), P = g.S.players, rk = g.S.ranking, [a, b] = [P[rk[0]], P[rk[1]]];
    out.push([map, n, pushy, seed, 'trig', g.trig?.kind, g.trig?.pid, 'after', g.trig?.after.length, 'win', rk[0], 'rank0', rk.indexOf(0) + 1, 'pow', rk.map(i => `${P[i].lastPowered}/${P[i].cities.length}€${P[i].money}`).join(' '), a.lastPowered === b.lastPowered ? (a.money === b.money ? 'TIE2' : 'TIE') : 'by' + (a.lastPowered - b.lastPowered), 'r' + g.S.round].join(' ')); }
  console.log(out.join('\n')); }
if (cmd === 'write') { const dir = process.argv[3]; if (dir) mkdirSync(dir, { recursive: true }); const OUT = {};
  for (const k of PICK) { const g = play(k), { S, rec, trig, d } = g, shown = new Set(S.regions); if (dir) writeFileSync(`${dir}/${k.id}.json`, JSON.stringify({ map: k.map, before: g.before, after: g.after, trig, final: S }));
    const inPlay = new Set(d.cities.filter(c => S.regions.includes(c.reg)).map(c => c.id));
    OUT[k.id] = { id: k.id, title: k.title, note: k.note, map: k.map, mapName: k.mapName, mode: k.mode || 'classic', seed: k.seed, rounds: S.round, end: g.E.queries.rules(S).end, trigger: trig, ranking: S.ranking, seq: g.last.S.seq,
      players: S.players.map((p, i) => ({ co: p.co, human: i === 0, powered: p.lastPowered, money: p.money, cities: p.cities.map(c => [c, rec[i].at[c]]), links: p.links, plants: p.plants.map(n => [n, g.E.PLANTS[n].type, g.E.PLANTS[n].cities]), hist: rec[i].hist, pow: Array.from({ length: S.round }, (_, r) => rec[i].pow[r] ?? 0), earned: rec[i].inc, spent: rec[i].spend, fuel: rec[i].fuel })),
      board: { cities: d.cities.map(c => [c.id, c.name, +c.x.toFixed(1), +c.y.toFixed(1), c.reg, inPlay.has(c.id) ? 1 : 0]), edges: d.edges, land: d.land.map(p => p.map(([x, y]) => [Math.round(x), Math.round(y)])) } };
    /* the fixture must obey the rules it illustrates */
    const P = OUT[k.id].players, R = S.ranking; for (let i = 1; i < R.length; i++) { const a = P[R[i - 1]], b = P[R[i]]; console.assert(a.powered > b.powered || (a.powered === b.powered && (a.money > b.money || (a.money === b.money && a.cities.length >= b.cities.length))), 'ranking', k.id); }
    console.log(k.id, trig.kind, 'by', P[trig.pid].co, trig.city, '| after', trig.after.map(i => P[i].co).join(), '|', R.map(i => `${P[i].co} ${P[i].powered}/${P[i].cities.length} €${P[i].money}`).join(' · '), '| r' + S.round); }
  writeFileSync(new URL('./data.js', here), `/* Generated by fixtures.mjs from real engine games. Don't edit. */\nexport const OUTCOMES = ${JSON.stringify(OUT)};\n`); }
