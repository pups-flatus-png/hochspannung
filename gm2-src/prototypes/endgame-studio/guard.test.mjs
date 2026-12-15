/* node --test prototypes/endgame-studio/guard.test.mjs : the warning must agree with the engine in every build action of whole games */
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createEngine, ST } from '../../engine/engine.js'; import { createAI } from '../../bauhaus/r15/ai15.js'; import { endgameCheck } from './guard.js';
const dir = new URL('../../bauhaus/r15/maps/', import.meta.url);
test('warns exactly when the action ends the game, on every map, and leaves the state alone', () => {
  let warned = 0, games = 0;
  for (const f of readdirSync(dir)) for (const n of [2, 4, 6]) { const E = createEngine({ id: f.replace('.json', ''), ...JSON.parse(readFileSync(new URL(f, dir))) }), AI = createAI(E);
    let S = E.newGame({ seed: 77 + n, players: Array.from({ length: n }, (_, i) => ({ name: 'p' + i, ai: 'hard' })) }), hit = null, g = 0;
    while (S.fsm !== ST.OVER && g++ < 30000) { const a = AI.decide(S, E.actor(S)), was = JSON.stringify(S), w = endgameCheck(E, S, a); assert.equal(JSON.stringify(S), was, 'state untouched');
      if (w) { assert.equal(hit, null, 'one warning per game'); hit = w; } const r = E.apply(S, a); const ended = r.events.some(e => e.type === 'EndTriggered');
      if (ended) assert.ok(hit, `${f} ${n}p ended without a warning`); else if (hit) assert.notEqual(r.state.phase, 'bureau', `${f} ${n}p warned, but the game went on`); S = r.state; }
    games++; if (hit) warned++; assert.equal(S.fsm, ST.OVER); }
  assert.equal(warned, games); });
