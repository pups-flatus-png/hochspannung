import test from 'node:test'; import assert from 'node:assert/strict';
import { createEngine } from '../../engine/engine.js'; import { DE } from '../../studio/state.js';
import { place, added, burnPlan, burnsOf, roomOf, sum, RS, transfer, movable } from './stores15.js';
const E = createEngine({ id: 'de', ...DE }), PL = E.PLANTS, Q = E.queries, tot = (o) => Object.fromEntries(RS.map(r => [r, Object.values(o).reduce((a, s) => a + s[r], 0)]));
const z = { coal: 0, oil: 0, garbage: 0, uranium: 0 }, P = (plants, pool, store) => ({ plants, pool: { ...z, ...pool }, store, cities: [], money: 999 });
test('a coal plant is fuelled before the hybrid beside it', () => { const o = place(PL, P([5, 10]), { coal: 2, oil: 2 }); assert.equal(o[10].coal, 2); assert.equal(o[5].oil, 2); });
test('a unit without a slot moves another one aside', () => { const o = place(PL, P([5, 10]), { coal: 4, oil: 2 }, [{ 5: { coal: 4 } }]); assert.deepEqual(tot(o), { ...z, coal: 4, oil: 2 }); assert.equal(o[5].oil, 2); });
test('random companies: nothing lost, nothing on the wrong plant, the engine accepts every burn plan', () => { let s = 7; const rnd = (n) => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n, all = Object.keys(PL).map(Number);
  for (let i = 0; i < 20000; i++) { const p = P([...new Set([all[rnd(all.length)], all[rnd(all.length)], all[rnd(all.length)]])], {}, rnd(3) ? 0 : 3), held0 = {};
    for (let k = 0; k < 14; k++) { const q = { ...p.pool }; q[RS[rnd(4)]]++; if (Q.canHold(p, q)) p.pool = q; }
    p.plants.forEach(n => { held0[n] = { coal: rnd(5), oil: rnd(5), garbage: rnd(5), uranium: rnd(3) }; });
    const o = place(PL, p, p.pool, [held0], !!rnd(2)); assert.deepEqual(tot(o), p.pool);
    for (const n in o) { assert.ok(sum(o[n]) <= roomOf(PL, p, n === 'w' ? n : +n)); RS.forEach(r => assert.ok(!o[n][r] || burnsOf(PL, n).includes(r))); }
    const cart = {}; RS.forEach(r => { cart[r] = rnd(p.pool[r] + 1); }); const before = {}; RS.forEach(r => { before[r] = p.pool[r] - cart[r]; }); assert.deepEqual(tot(added(place(PL, p, before), place(PL, p, p.pool, [place(PL, p, before)]), cart)), { ...z, ...cart });
    const nums = p.plants.filter(() => rnd(2)), e = nums.length && Q.powerOptions({}, p, nums); if (!e) continue;
    const b = burnPlan(PL, p, o, nums, e.use, false), e2 = Q.powerOptions({}, p, nums, b.use); assert.ok(e2); assert.deepEqual(e2.use, b.use); RS.forEach(r => assert.ok(b.use[r] <= p.pool[r])); } });

test('transfer: only compatible fuel, only into free slots, nothing lost', () => { const p = P([4, 5, 13], { coal: 4, oil: 1 }), h = place(PL, p, p.pool, [{ 4: { coal: 4 }, 5: { oil: 1 } }]);
  assert.equal(movable(PL, p, h, 4, 5, 'coal'), 3); const n = transfer(PL, p, h, 4, 5, 'coal', 3); assert.deepEqual(tot(n), tot(h)); assert.equal(sum(n[5]), 4); assert.equal(h[4].coal, 4, 'source untouched');
  assert.equal(transfer(PL, p, h, 4, 5, 'coal', 4), null); assert.equal(transfer(PL, p, h, 5, 13, 'oil', 1), null); assert.equal(transfer(PL, p, h, 4, 99, 'coal', 1), null); assert.equal(transfer(PL, p, h, 4, 4, 'coal', 1), null);
  assert.deepEqual(place(PL, p, p.pool, [n]), n, 'the next view keeps the move'); });
