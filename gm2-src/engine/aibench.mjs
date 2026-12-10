/* GM2 AI benchmark — new AI (bauhaus/r15/ai15.js) against a baseline copy, seeded and mirrored.
   node engine/aibench.mjs [games=200] [level=expert] [baseline=-] [maps=de,fr,...]
   Each seed is played twice with the seats swapped, so seat order and personas cancel out. Every AI action is validated
   first: one illegal move fails the run (exit 1). Baseline '-': today's ai15.js with the round-16 `plan` blocks taken out,
   so Hard and Expert play as they did before (DEC-055); or a path to an older copy with its engine import made absolute. */
import { createEngine, ST, RES } from './engine.js';
import { createAI } from '../bauhaus/r15/ai15.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';

const [N = 200, LV = 'expert', BASE, MAPS = 'de'] = process.argv.slice(2);
const unplanned = () => { const f = join(tmpdir(), 'gm2-ai-baseline.mjs'), src = readFileSync(new URL('../bauhaus/r15/ai15.js', import.meta.url), 'utf8');
  const out = src.replace(/, plan: \{[^}]*\}/g, '').replace("'../../engine/engine.js'", JSON.stringify(fileURLToPath(new URL('./engine.js', import.meta.url))));
  if (/plan: \{/.test(out)) throw new Error('baseline still has a plan block'); writeFileSync(f, out); return f; };
const old = await import(pathToFileURL(!BASE || BASE === '-' ? unplanned() : resolve(BASE)).href);
const maps = MAPS.split(','), ENG = {};
const eng = (id) => ENG[id] ??= (() => { const E = createEngine({ id, ...JSON.parse(readFileSync(new URL(`../bauhaus/r15/maps/${id}.json`, import.meta.url))) }); return { E, A: { new: createAI(E), old: old.createAI(E) } }; })();

function play(map, seed, n, who) { const { E, A } = eng(map);
  let S = E.newGame({ seed, players: who.map((w, i) => ({ name: w + i, ai: LV })) }); let g = 0; const paid = who.map(() => 0), face = who.map(() => 0);
  while (S.fsm !== ST.OVER) { if (++g > 30000) throw new Error(`stuck ${map} seed ${seed} at ${S.fsm} r${S.round}`);
    const pid = E.actor(S), a = A[who[pid]].decide(S, pid), v = E.validate(S, a);
    if (!v.ok) throw new Error(`illegal ${who[pid]} ${a?.type} (${v.reason}) ${map} seed ${seed} r${S.round} ${S.fsm}`);
    const r = E.apply(S, a); for (const e of r.events) if (e.type === 'PlantWon') { paid[e.pid] += e.price; face[e.pid] += e.plant; } S = r.state; }
  return { S, paid, face }; }

const st = { new: { seats: 0, wins: 0, cities: 0, powered: 0, money: 0, over: 0 }, old: { seats: 0, wins: 0, cities: 0, powered: 0, money: 0, over: 0 } }; let games = 0, rounds = 0;
for (let g = 0; g < +N; g++) { const n = 3 + (g >> 1) % 3, map = maps[(g >> 1) % maps.length], seed = 9001 + (g >> 1) * 7919;
  const who = Array.from({ length: n }, (_, i) => ((i + g) % 2 ? 'new' : 'old')); // the mirrored twin swaps every seat
  const { S, paid, face } = play(map, seed, n, who); games++; rounds += S.round; const w = S.ranking[0];
  S.players.forEach((p, i) => { const s = st[who[i]]; s.seats++; s.cities += p.cities.length; s.powered += p.lastPowered; s.money += p.money; s.over += paid[i] - face[i]; if (i === w) s.wins++; }); }
const f = (s) => ({ seats: s.seats, wins: s.wins, winRate: +(s.wins / games).toFixed(3), winShareVsSeats: +((s.wins / games) / (s.seats / (st.new.seats + st.old.seats))).toFixed(2),
  avgCities: +(s.cities / s.seats).toFixed(2), avgPowered: +(s.powered / s.seats).toFixed(2), avgMoney: +(s.money / s.seats).toFixed(1), overpayPerSeat: +(s.over / s.seats).toFixed(1) });
console.log(JSON.stringify({ level: LV, maps, games, avgRounds: +(rounds / games).toFixed(1), illegal: 0, new: f(st.new), old: f(st.old) }, null, 1));
