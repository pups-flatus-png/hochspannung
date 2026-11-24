/* GM2 engine — AI-only simulations with invariant checks and a statistics report.
   node sim.mjs [games=200] [seed=1]  → prints a summary, writes ../tests/out/sim-report.json */
import { createEngine, ST } from './engine.js';
import { createAI } from './ai.js';
import { DE } from '../studio/data-de.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const E = createEngine({ ...DE, id: 'de' }); const AI = createAI(E);
const N = +(process.argv[2] || 200), SEED0 = +(process.argv[3] || 1);
const levels = ['easy', 'normal', 'hard'];
export function playGame(seed, n, lvls) {
  let S = E.newGame({ seed, players: Array.from({ length: n }, (_, i) => ({ name: 'AI' + i, ai: lvls[i % lvls.length] })) });
  let steps = 0, events = 0; const evCount = {};
  while (S.fsm !== ST.OVER) { if (++steps > 20000) throw new Error('stuck at ' + S.fsm + ' r' + S.round);
    const pid = E.actor(S); const a = AI.decide(S, pid); const v = E.validate(S, a); if (!v.ok) throw new Error(`AI illegal ${a.type} (${v.reason}) r${S.round} ${S.fsm}`);
    const r = E.apply(S, a); S = r.state; events += r.events.length; r.events.forEach(e => evCount[e.type] = (evCount[e.type] || 0) + 1); }
  return { S, steps, events, evCount };
}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const games = []; const t0 = Date.now(); let errors = 0;
  for (let g = 0; g < N; g++) { const n = 2 + (g % 5); const rot = g % 3; const lv = Array.from({ length: n }, (_, i) => levels[(i + rot) % 3]); const seed = SEED0 * 100003 + g;
    try { const { S, steps, events, evCount } = playGame(seed, n, lv); const w = S.ranking[0];
      games.push({ seed, n, rounds: S.round, steps, events, winnerLevel: S.players[w].ai, winnerSeat: S.order.indexOf(w), maxCities: Math.max(...S.players.map(p => p.cities.length)), winPowered: S.players[w].lastPowered, step3: S.step === 3, evCount }); }
    catch (e) { errors++; games.push({ seed, n, error: String(e.message) }); } }
  const ok = games.filter(g => !g.error); const by = (k) => ok.reduce((a, g) => (a[g[k]] = (a[g[k]] || 0) + 1, a), {});
  const lenBy = {}; ok.forEach(g => (lenBy[g.n] ??= []).push(g.rounds)); const avg = a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  const rep = { games: N, errors, ms: Date.now() - t0, winsByLevel: by('winnerLevel'), roundsByPlayers: Object.fromEntries(Object.entries(lenBy).map(([k, v]) => [k, { avg: avg(v), min: Math.min(...v), max: Math.max(...v) }])), reachedStep3: ok.filter(g => g.step3).length,
    avgWinnerPowered: avg(ok.map(g => g.winPowered)), errorsList: games.filter(g => g.error).slice(0, 10) };
  mkdirSync(new URL('../tests/out/', import.meta.url), { recursive: true }); writeFileSync(new URL('../tests/out/sim-report.json', import.meta.url), JSON.stringify({ ...rep, games: games }, null, 1));
  console.log(JSON.stringify(rep, null, 1));
}
