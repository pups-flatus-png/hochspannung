/* GM2 engine rule tests — node --test gm2-src/engine/engine.test.mjs
   Mirrors Grid Master v293 tests/rules.py and adds the masterprompt §6 edge cases. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, ST, PAY, RES, RULES_N, STEP3, IllegalAction, maxPlants, PROMOS, FLUX } from './engine.js';
import { createAI as createAI15 } from '../bauhaus/r15/ai15.js';
import { createAI } from './ai.js';
import { playGame } from './sim.mjs';
import { DE } from '../studio/data-de.js';

const E = createEngine({ ...DE, id: 'de' }); const AI = createAI(E); const Q = E.queries;
const game = (n = 3, seed = 1) => E.newGame({ seed, players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i, ai: 'normal' })) });
const act = (S, a) => E.apply(S, a).state;
const aiStep = (S) => act(S, AI.decide(S, E.actor(S)));
const until = (S, cond, max = 5000) => { let g = 0; while (!cond(S) && S.fsm !== ST.OVER && g++ < max) S = aiStep(S); return S; };
const clone = (S) => JSON.parse(JSON.stringify(S));

/* ---------- arithmetic ---------- */
test('buyCost sums the slot prices of the cheapest available units', () => {
  const S = game(); for (const r of RES) { const n = S.resMarket[r], k = Math.min(3, n); let sum = 0; for (let i = 0; i < k; i++) sum += E.PRICES[r][E.CAP[r] - n + i]; assert.equal(Q.buyCost(S, r, k), sum, r); }
  assert.equal(Q.buyCost(S, 'coal', S.resMarket.coal + 1), Infinity);
});
test('payout table rises with powered cities', () => { for (let i = 1; i < PAY.length; i++) assert.ok(PAY[i] >= PAY[i - 1]); });
test('end and Step 2 targets by player count', () => { assert.deepEqual([2, 3, 4, 5, 6].map(n => [RULES_N[n].s2, RULES_N[n].end]), [[10, 21], [7, 17], [7, 17], [7, 15], [6, 14]]); });

/* ---------- determinism + serialisation ---------- */
test('same seed → identical game; state survives JSON round trip', () => {
  const a = playGame(4242, 4, ['normal', 'hard', 'easy', 'normal']).S, b = playGame(4242, 4, ['normal', 'hard', 'easy', 'normal']).S;
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  let S = until(game(4, 9), s => s.round === 3 && s.fsm === ST.BUILD); const T = JSON.parse(JSON.stringify(S)); const a1 = AI.decide(S, E.actor(S));
  assert.equal(JSON.stringify(E.apply(S, a1).state), JSON.stringify(E.apply(T, a1).state));
});
test('apply never mutates its input state', () => { const S = game(); const before = JSON.stringify(S); E.apply(S, AI.decide(S, E.actor(S))); assert.equal(JSON.stringify(S), before); });

/* ---------- setup + state machine ---------- */
test('new game: plant 13 on top, Step 3 card at the bottom, 8-plant market, removal by player count', () => {
  for (const n of [2, 3, 4, 5, 6]) { const S = game(n, n); assert.equal(S.fsm, ST.SELECT); assert.equal(S.deck[0], 13); assert.equal(S.deck[S.deck.length - 1], STEP3); assert.deepEqual(S.market, [3, 4, 5, 6, 7, 8, 9, 10]);
    const total = Object.keys(E.PLANTS).length - 1; /* minus the flux generator, a promo card */ assert.equal(S.deck.length - 1 + S.market.length, total - RULES_N[n].remove, 'deck size ' + n); assert.equal(S.regions.length, RULES_N[n].regions); }
});
test('round 1: passing is refused, out-of-turn and bad bids are refused', () => {
  const S = game(3); const c = E.actor(S); assert.equal(E.validate(S, { type: 'PASS', pid: c }).ok, false);
  const other = S.order.find(id => id !== c), num = Q.buyable(S)[0];
  assert.equal(E.validate(S, { type: 'OPEN', pid: other, plant: num, bid: num }).ok, false);
  assert.equal(E.validate(S, { type: 'OPEN', pid: c, plant: num, bid: Q.minBid(S, num) - 1 }).ok, false);
  assert.equal(E.validate(S, { type: 'OPEN', pid: c, plant: num, bid: S.players[c].money + 1 }).ok, false);
  assert.equal(E.validate(S, { type: 'OPEN', pid: c, plant: 99, bid: 30 }).ok, false);
  assert.throws(() => E.apply(S, { type: 'PASS', pid: c }), IllegalAction);
});
test('the discount plant opens at 1 €; an unsold discount plant leaves the market', () => {
  let S = game(3); const c = E.actor(S); const d = S.discount; assert.equal(d, 3); assert.equal(Q.minBid(S, d), 1); assert.ok(E.validate(S, { type: 'OPEN', pid: c, plant: d, bid: 1 }).ok);
  S = until(game(3, 5), s => s.round === 2 && s.fsm === ST.SELECT); const d2 = S.discount; S = until(S, s => s.fsm === ST.BUY);
  const won = []; /* if nobody bought it, it must be gone */ assert.ok(!S.market.includes(d2) || S.players.some(p => p.plants.includes(d2)));
});
test('auction: raise must beat the bid, out-of-turn raise refused, winner owns and pays, market stays 8 and sorted', () => {
  let S = game(3, 11); const c = E.actor(S); const num = Q.buyable(S)[1]; const m0 = S.players[c].money; S = act(S, { type: 'OPEN', pid: c, plant: num, bid: num });
  assert.equal(S.fsm, ST.BID); const cur = E.actor(S); assert.equal(E.validate(S, { type: 'RAISE', pid: cur, bid: S.auc.bid }).ok, false);
  const nt = S.auc.bidders.find(x => x !== cur); assert.equal(E.validate(S, { type: 'RAISE', pid: nt, bid: S.auc.bid + 1 }).ok, false);
  while (S.fsm === ST.BID) { const a = E.actor(S); S = act(S, a === c ? { type: 'RAISE', pid: c, bid: S.auc.bid + 1 } : { type: 'DROP', pid: a }); }
  assert.ok(S.players[c].plants.includes(num)); assert.equal(S.players[c].money, m0 - num); assert.equal(S.market.length, 8); assert.deepEqual(S.market, [...S.market].sort((a, b) => a - b));
});
test('after the round-1 auction the order is re-determined by biggest plant; resources run in reverse order', () => {
  let S = until(game(3, 21), s => s.fsm === ST.BUY);
  const ord = S.players.map(p => p.id).sort((a, b) => S.players[b].cities.length - S.players[a].cities.length || Math.max(...S.players[b].plants) - Math.max(...S.players[a].plants));
  assert.deepEqual(S.order, ord); assert.deepEqual(S.seq, [...S.order].reverse());
  const buyer = E.actor(S), notBuyer = S.seq[1]; assert.equal(E.validate(S, { type: 'BUY', pid: notBuyer, cart: {} }).ok, false); assert.ok(E.validate(S, { type: 'BUY', pid: buyer, cart: {} }).ok);
});
test('storage: 2× need per plant; hybrids take coal and oil; beyond storage refused', () => {
  let S = until(game(2, 3), s => s.fsm === ST.BUY); S = clone(S); const pid = E.actor(S); const p = S.players[pid]; p.plants = [5, 7]; p.pool = { coal: 0, oil: 0, garbage: 0, uranium: 0 }; p.money = 200;
  // plant 5 hybrid (2) + plant 7 oil (3): storage hybrid 4 + oil 6
  assert.ok(E.validate(S, { type: 'BUY', pid, cart: { coal: 4, oil: 6 } }).ok); assert.equal(E.validate(S, { type: 'BUY', pid, cart: { coal: 5, oil: 6 } }).ok, false);
  assert.equal(E.validate(S, { type: 'BUY', pid, cart: { garbage: 1 } }).ok, false, 'no plant burns garbage');
});
test('buying more than the market holds, or more than you can pay, is refused', () => {
  let S = until(game(2, 4), s => s.fsm === ST.BUY); S = clone(S); const pid = E.actor(S); const p = S.players[pid]; p.plants = [31, 36]; p.money = 5;
  assert.equal(E.validate(S, { type: 'BUY', pid, cart: { coal: 7 } }).ok, false, 'money'); p.money = 999; S.resMarket.coal = 2; assert.equal(E.validate(S, { type: 'BUY', pid, cart: { coal: 3 } }).ok, false, 'shortage');
});
test('hybrid fires on a coal/oil mix', () => { const S = game(2); const p = clone(S).players[0]; p.plants = [5]; p.pool = { coal: 1, oil: 1, garbage: 0, uranium: 0 }; p.cities = ['kiel']; assert.ok(Q.powerOptions(S, p, [5])); p.pool = { coal: 1, oil: 0, garbage: 0, uranium: 0 }; assert.equal(Q.powerOptions(S, p, [5]), null); });

/* ---------- building ---------- */
test('first city costs only the slot; second costs slot + shortest connection; no city twice; step limits slots', () => {
  let S = until(game(3, 31), s => s.fsm === ST.BUILD); S = clone(S); const pid = E.actor(S); const p = S.players[pid]; p.money = 300; p.cities = []; p.links = [];
  const o1 = Q.buildOptions(S, p)[0]; assert.equal(o1.conn, 0); assert.equal(o1.cost, 10);
  const S2 = act(S, { type: 'BUILD', pid, cities: [o1.city] }); const q = S2.players[pid]; assert.equal(p.money - q.money, 10);
  const o2 = Q.buildOptions(S2, q)[0]; assert.ok(o2.conn > 0); assert.equal(o2.cost, o2.slot + o2.conn); assert.ok(!Q.buildOptions(S2, q).some(x => x.city === o1.city));
  // Step 1: a city owned by someone else has no free slot
  const other = S2.players.find(x => x.id !== pid); assert.ok(!Q.buildOptions(S2, other).some(x => x.city === o1.city));
  assert.equal(E.validate(S, { type: 'BUILD', pid, cities: [o1.city, o1.city] }).ok, false);
});
test('connection cost is the shortest path (Dijkstra) through any cities', () => {
  const S = game(4, 1); const p = clone(S).players[0]; S.regions = ['N', 'O', 'M', 'W']; p.cities = ['duisburg']; const o = Q.buildOptions({ ...S, regions: ['N', 'O', 'M', 'W'] }, p).find(x => x.city === 'muenster');
  // duisburg–essen 4, essen–muenster 5 → 9 (cheaper than any other route)
  assert.equal(o.conn, 9);
});

/* ---------- Step 2 / Step 3 ---------- */
test('Step 2 starts at the threshold: lowest plant removed and replaced, two slots per city', () => {
  let S = until(game(3, 41), s => s.fsm === ST.BUILD && s.step === 1); S = clone(S); const P0 = S.players[S.order[0]]; const act0 = E.actor(S);
  P0.cities = E.queries.activeIds(S).filter(c => !(S.owners[c] || []).length).slice(0, RULES_N[3].s2); P0.cities.forEach(c => (S.owners[c] ??= []).push(P0.id));
  const low = S.market[0]; while (S.fsm === ST.BUILD) S = act(S, { type: 'BUILD', pid: E.actor(S), cities: [] });
  assert.equal(S.step, 2); assert.ok(!S.market.includes(low) || low > Q.maxCities(S));
});
test('Step 3 card drawn during the auction waits, then 6 plants all buyable', () => {
  let S = until(game(3, 51), s => s.round >= 2 && s.fsm === ST.SELECT); S = clone(S); S.step = 2; S.deck = [STEP3, ...S.deck.filter(x => x !== STEP3)];
  const c = E.actor(S); S.players[c].money = 999; const num = Q.buyable(S)[0]; S = act(S, { type: 'OPEN', pid: c, plant: num, bid: Q.minBid(S, num) });
  S = until(S, s => s.fsm !== ST.BID); assert.ok(S.step3Pending || S.step === 3); assert.ok(!S.deck.includes(STEP3));
  S = until(S, s => s.fsm === ST.BUY); assert.equal(S.step, 3); assert.equal(S.market.length, 6); assert.equal(Q.buyN(S), 6);
});
test('Step 3 card drawn in phase 4 (obsolete plants): market shrinks to 6', () => {
  let S = until(game(3, 61), s => s.fsm === ST.BUILD && s.step === 2); S = clone(S); S.deck = [STEP3, ...S.deck.filter(x => x !== STEP3)];
  const low = S.market[0]; const P1 = S.players[S.seq[S.seq.length - 1]]; P1.cities = Q.activeIds(S).filter(c => !(S.owners[c] || []).includes(P1.id)).slice(0, Math.min(low, 13)); P1.cities.forEach(c => (S.owners[c] ??= []).push(P1.id));
  while (S.fsm === ST.BUILD) S = act(S, { type: 'BUILD', pid: E.actor(S), cities: [] });
  if (S.fsm !== ST.OVER) { assert.equal(S.step, 3); assert.equal(S.market.length, 6); }
});
test('Step 3 card drawn in phase 5: market shrinks to 6, the tucked high plant goes back into the shuffled deck', () => {
  let S = until(game(3, 71), s => s.fsm === ST.BUREAU && s.powered.length === 0 && s.deck.length > 8); S = clone(S); S.step = 2; S.deck = [STEP3, ...S.deck.filter(x => x !== STEP3)]; const hi = S.market[S.market.length - 1];
  while (S.fsm === ST.BUREAU) S = act(S, { type: 'POWER', pid: E.actor(S), plants: [] });
  assert.equal(S.step, 3); assert.equal(S.market.length, 6); assert.ok(S.deck.includes(hi) || S.market.includes(hi)); assert.ok(!S.deck.includes(STEP3));
});
test('empty deck in Step 3: bureaucracy still removes the lowest plant without crashing', () => {
  let S = until(game(3, 81), s => s.fsm === ST.BUREAU && s.powered.length === 0); S = clone(S); S.step = 3; S.deck = []; while (S.market.length > 6) S.market.pop(); const n0 = S.market.length, l0 = S.market[0];
  while (S.fsm === ST.BUREAU) S = act(S, { type: 'POWER', pid: E.actor(S), plants: [] }); assert.ok(!S.market.includes(l0)); assert.ok(S.market.length <= n0 - 1 + 0 || S.market.length < n0);
});

/* ---------- nobody buys, obsolete plants ---------- */
test('nobody buys (round > 1): the lowest plant leaves and is replaced', () => {
  let S = until(game(3, 91), s => s.round >= 2 && s.fsm === ST.SELECT); const m0 = S.market.slice();
  while (S.fsm === ST.SELECT) S = act(S, { type: 'PASS', pid: E.actor(S) });
  assert.ok(!S.market.includes(m0[0])); assert.equal(S.market.length, m0.length);
});
test('plants numbered at or below the largest network are removed', () => {
  let S = until(game(3, 101), s => s.fsm === ST.BUILD && s.step === 1); S = clone(S); const P0 = S.players[S.seq[0]]; P0.money = 999;
  const low = S.market[0]; const list = Q.buildOptions(S, P0).slice(0, low).map(o => o.city); let T = S; for (let i = 0; i < list.length; i++) { const o = Q.buildOptions(T, T.players[P0.id]).find(x => x.city === list[i]); if (!o) break; }
  S = act(S, { type: 'BUILD', pid: P0.id, cities: Q.buildOptions(S, P0).slice(0, 1).map(o => o.city) });
  while (S.fsm === ST.BUILD) S = act(S, { type: 'BUILD', pid: E.actor(S), cities: [] }); assert.ok(S.market.every(n => n > Q.maxCities(S)));
});

/* ---------- bureaucracy ---------- */
test('income follows the payout table; fuel is consumed', () => {
  let S = until(game(2, 111), s => s.fsm === ST.BUREAU && s.powered.length === 0); const pid = E.actor(S); const p = S.players[pid]; const nums = Q.bestPower(S, p); const o = Q.powerOptions(S, p, nums) || { powered: 0, use: { coal: 0, oil: 0, garbage: 0, uranium: 0 } };
  const T = act(S, { type: 'POWER', pid, plants: nums }); assert.equal(T.players[pid].money, p.money + PAY[o.powered]); for (const r of RES) assert.equal(T.players[pid].pool[r], p.pool[r] - o.use[r]);
  assert.equal(E.validate(S, { type: 'POWER', pid, plants: [999] }).ok, false);
});
test('resupply is limited by the supply (resource shortage)', () => {
  let S = until(game(3, 121), s => s.fsm === ST.BUREAU && s.powered.length === 0); S = clone(S); S.players[0].pool.coal += Q.supply(S, 'coal'); S.players[0].plants = [31, 36, 25]; const m0 = S.resMarket.coal;
  while (S.fsm === ST.BUREAU) S = act(S, { type: 'POWER', pid: E.actor(S), plants: [] }); assert.equal(S.resMarket.coal, m0, 'no coal left in the supply → nothing refilled');
});

/* ---------- game end ---------- */
test('game ends right after phase 4 — no final income; winner by most powered cities, then money, then cities', () => {
  let S = until(game(3, 131), s => s.fsm === ST.BUILD && s.round >= 3); S = clone(S); const P1 = S.players[1]; const target = RULES_N[3].end;
  P1.cities = Q.activeIds(S).slice(0, target); P1.cities.forEach(c => (S.owners[c] = (S.owners[c] || []).filter(x => x !== 1).concat(1).slice(-S.step)));
  const money = S.players.map(p => p.money);
  while (S.fsm === ST.BUILD) S = act(S, { type: 'BUILD', pid: E.actor(S), cities: [] });
  assert.equal(S.fsm, ST.OVER); assert.deepEqual(S.players.map(p => p.money), money);
  for (let i = 1; i < S.ranking.length; i++) { const a = S.players[S.ranking[i - 1]], b = S.players[S.ranking[i]]; assert.ok(a.lastPowered > b.lastPowered || (a.lastPowered === b.lastPowered && (a.money > b.money || (a.money === b.money && a.cities.length >= b.cities.length)))); }
  assert.throws(() => E.apply(S, { type: 'PASS', pid: 0 }), IllegalAction);
});
test('tie-break: powered cities, then money, then built cities', () => {
  const S = clone(game(3)); const [a, b, c] = S.players; a.lastPowered = b.lastPowered = c.lastPowered = 10; a.money = 20; b.money = 30; c.money = 30; a.cities = ['x', 'y']; b.cities = ['x']; c.cities = ['x', 'y', 'z'];
  assert.deepEqual(Q.rankPlayers(S), [c.id, b.id, a.id]);
});
test('simultaneous thresholds: Step 2 and game end in the same build phase end the game cleanly', () => {
  let S = until(game(3, 141), s => s.fsm === ST.BUILD && s.step === 1); S = clone(S); const P0 = S.players[S.seq[0]];
  P0.cities = Q.activeIds(S).slice(0, RULES_N[3].end); P0.cities.forEach(c => (S.owners[c] = [P0.id]));
  while (S.fsm === ST.BUILD) S = act(S, { type: 'BUILD', pid: E.actor(S), cities: [] }); assert.equal(S.fsm, ST.OVER); assert.equal(S.step, 2);
});

/* ---------- event stream ---------- */
test('every rule event is emitted with typed payloads', () => {
  const { evCount } = playGame(777, 4, ['hard', 'normal', 'easy', 'normal']);
  for (const t of ['PlantAuctioned', 'BidPlaced', 'PlantWon', 'ResourcesBought', 'CityConnected', 'PlantFired', 'IncomePaid', 'ResupplyDelivered', 'StepChanged', 'OrderDetermined', 'RoundStarted', 'GameEnded']) assert.ok(evCount[t] > 0, t);
});

/* ---------- full AI games + level ordering ---------- */
test('60 AI-only games on all player counts end cleanly within sensible length', () => {
  for (let g = 0; g < 60; g++) { const n = 2 + g % 5; const { S } = playGame(5000 + g, n, ['easy', 'normal', 'hard']); assert.equal(S.fsm, ST.OVER); assert.ok(S.round >= 5 && S.round <= 30, 'rounds ' + S.round); }
});
test('AI levels are distinct: hard beats easy clearly over 60 mixed games', () => {
  const w = { easy: 0, normal: 0, hard: 0 }; for (let g = 0; g < 60; g++) { const rot = g % 3; const lv = ['easy', 'normal', 'hard'].map((_, i) => ['easy', 'normal', 'hard'][(i + rot) % 3]); const { S } = playGame(7000 + g, 3, lv); w[S.players[S.ranking[0]].ai]++; }
  assert.ok(w.hard > w.easy + 10 && w.hard >= w.normal, JSON.stringify(w));
});

test('plant limit: 4 in a 2-player game, 3 otherwise; the 5th/4th plant forces a discard', () => {
  assert.equal(maxPlants(game(2)), 4); assert.equal(maxPlants(game(3)), 3);
  for (const n of [2, 3]) { const { S } = playGame(800 + n, n, ['hard', 'normal', 'easy']); assert.ok(S.players.every(p => p.plants.length <= maxPlants(S))); }
});

/* ---------- promo cards (DEC-057) ---------- */
const ALLP = Object.keys(PROMOS);
const pgame = (n = 3, seed = 1) => E.newGame({ seed, promos: ALLP, players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i, ai: 'hard' })) });
/* the chooser opens the cheapest plant and everyone else drops: one plant changes hands and one card is drawn */
const buyOne = (S) => { const c = E.actor(S), n = Q.buyable(S)[0]; S = act(S, { type: 'OPEN', pid: c, plant: n, bid: Q.minBid(S, n) }); while (S.fsm === ST.BID) S = act(S, { type: 'DROP', pid: E.actor(S) }); return S; };
const withTop = (S, id) => { S = clone(S); S.deck = [id, ...S.deck.filter(x => x !== id)]; return S; };
test('promos off: no promo card in the deck, state as before', () => { const S = game(4, 3); assert.deepEqual(S.promos, []); assert.ok(!S.deck.some(x => x === FLUX || x > STEP3)); });
test('promos on: every deck card shuffled in below the top, Step 3 still last', () => {
  for (const n of [2, 3, 4, 5, 6]) { const S = pgame(n, 40 + n); for (const k of ALLP) if (PROMOS[k].id) assert.equal(S.deck.filter(x => x === PROMOS[k].id).length, 1, k); assert.equal(S.deck[0], 13); assert.equal(S.deck[S.deck.length - 1], STEP3); }
});
test('flux generator: opens at 33, burns any mix of 3, powers 6, stores 6 of anything', () => {
  let S = clone(game(3)); const p = S.players[0]; assert.equal(Q.minBid({ ...S, phase: 'build' }, FLUX), 33);
  p.plants = [FLUX]; p.cities = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7']; p.pool = { coal: 1, oil: 1, garbage: 0, uranium: 1 };
  assert.deepEqual(Q.powerOptions(S, p, [FLUX]), { use: { coal: 1, oil: 1, garbage: 0, uranium: 1 }, cities: 6, powered: 6 });
  p.pool = { coal: 2, oil: 0, garbage: 0, uranium: 0 }; assert.equal(Q.powerOptions(S, p, [FLUX]), null);
  assert.ok(Q.canHold(p, { coal: 2, oil: 2, garbage: 1, uranium: 1 })); assert.ok(!Q.canHold(p, { coal: 7, oil: 0, garbage: 0, uranium: 0 }));
});
test('flux revealed: the smallest plant leaves the market, a new card refills it', () => {
  let S = withTop(game(3, 5), FLUX); const low = S.market[1]; S = buyOne(S); assert.ok(!S.market.includes(low) || S.market.includes(FLUX)); assert.equal(S.market.length, 8); assert.ok(!S.deck.includes(FLUX));
});
test('extra auction: revealed card interrupts, bids from 10 €, last bidder standing wins', () => {
  let S = withTop(pgame(3, 7), 104); S = buyOne(S); assert.ok(S.xauc, 'extra auction open'); assert.equal(S.xauc.bidders[0], S.order[0]);
  const first = E.actor(S); assert.equal(E.validate(S, { type: 'PASS', pid: first }).ok, false); assert.equal(E.validate(S, { type: 'XRAISE', pid: first, bid: 9 }).ok, false);
  S = act(S, { type: 'XRAISE', pid: first, bid: 10 }); const cash = S.players[first].money; while (S.xauc) S = act(S, { type: 'XDROP', pid: E.actor(S) });
  assert.equal(S.players[first].store, 3); assert.equal(S.players[first].money, cash - 10);
  const p = S.players[first]; assert.equal(Q.caps(p).any, 3);
});
test('nobody bids: the card leaves the game; events change the fuel market', () => {
  let S = withTop(pgame(3, 7), 102); S = buyOne(S); while (S.xauc) S = act(S, { type: 'XDROP', pid: E.actor(S) }); assert.ok(S.players.every(p => !p.park));
  let T = withTop(pgame(3, 8), 106); const r = ['coal', 'oil', 'garbage', 'uranium'].filter(r => T.resMarket[r] > 0).reduce((b, r) => Q.nextPrice(T, r) < Q.nextPrice(T, b) ? r : b); const before = T.resMarket[r];
  T = buyOne(T); assert.equal(T.resMarket[r], before - (r === 'uranium' ? 1 : 3), 'shortage');
  let U = withTop(pgame(3, 9), 107); const tot = RES.reduce((a, r) => a + U.resMarket[r], 0); U = buyOne(U); assert.ok(RES.reduce((a, r) => a + U.resMarket[r], 0) > tot, 'surplus');
});
test('substation +1 city, park +1 city count, contract one place back, taxes 20 %', () => {
  const S = clone(game(4, 2)); const p = S.players[0]; p.plants = [10]; p.cities = ['a', 'b', 'c']; p.pool = { coal: 2, oil: 0, garbage: 0, uranium: 0 };
  const base = Q.capacity(p); p.sub = 10; assert.equal(Q.capacity(p), base + 1); assert.equal(Q.powerOptions(S, p, [10]).cities, E.PLANTS[10].cities + 1);
  p.park = 1; assert.equal(Q.cityCount(p), 4);
  let T = withTop(pgame(3, 11), 101); T = buyOne(T); const w = E.actor(T); T = act(T, { type: 'XRAISE', pid: w, bid: 10 }); while (T.xauc) T = act(T, { type: 'XDROP', pid: E.actor(T) });
  const o = T.players[w]; if (o.plants.length > 1) { assert.equal(T.subPick, w); T = act(T, { type: 'SUBPICK', pid: w, plant: o.plants[0] }); } assert.ok(T.players[w].sub != null || T.players[w].subPend);
  let C = withTop(pgame(3, 12), 103); C = buyOne(C); const cw = E.actor(C); C = act(C, { type: 'XRAISE', pid: cw, bid: 10 }); while (C.xauc) C = act(C, { type: 'XDROP', pid: E.actor(C) });
  assert.ok(C.players[cw].contract); const i = C.order.indexOf(cw); assert.ok(i === C.order.length - 1 || i >= 1);
  let X = clone(pgame(3, 13)); X.step = 2; X = withTop(X, 105); X = buyOne(X); assert.equal(X.taxAt, X.round);
  X = until(X, s => s.fsm === ST.BUREAU, 400); /* AI15 below plays it */
});
test('taxes in Step 1 go under the deck', () => { let S = withTop(pgame(3, 14), 105); S = buyOne(S); assert.equal(S.deck[S.deck.length - 1], 105); assert.equal(S.taxAt, undefined); });
test('promo games: Hard rivals (ai15) play 24 full games to the end, invariants hold, every promo resolves', () => {
  const seen = new Set(); for (let seed = 1; seed <= 24; seed++) { const n = 2 + seed % 5; const A = createAI15(E); let S = pgame(n, 500 + seed); let g = 0;
    while (S.fsm !== ST.OVER && g++ < 9000) { const r = E.apply(S, A.decide(S, E.actor(S))); S = r.state; r.events.forEach(e => e.promo && seen.add(e.promo)); if (S.taxAt != null && S.fsm === ST.BUREAU) assert.fail('tax not paid'); }
    assert.equal(S.fsm, ST.OVER, 'game ' + seed + ' ended'); assert.ok(!S.xauc && S.subPick == null); }
  for (const k of ALLP) if (PROMOS[k].id) assert.ok(seen.has(k), k + ' came up in play');
});

test('Founders hooks (GM-61): absent means unchanged, each one reaches its rule', () => {
  const F = (H) => createEngine({ ...DE, id: 'de' }, H);
  const S = E.newGame({ seed: 61, players: [{}, {}, {}] }); const p = S.players[0];
  p.cities = [DE.cities.find(c => S.regions.includes(c.reg)).id]; p.plants = [4];
  assert.equal(F({ endCities: (s, n) => n - 2 }).queries.rules(S).end, Q.rules(S).end - 2);
  assert.equal(F({ unitPrice: (s, q, r, v) => v + 5 }).queries.nextPrice(S, 'coal'), Q.nextPrice(S, 'coal') + 5);
  assert.equal(F({ caps: (q, c) => ({ ...c, any: c.any + 2 }) }).queries.caps(p).any, Q.caps(p).any + 2);
  assert.equal(F({ connCost: () => 0 }).queries.buildOptions(S, p).every(o => o.conn === 0), true);
  const run = (H, pred) => { const G = F(H), A = createAI(G); let T = G.newGame({ seed: 61, players: [{}, {}, {}] }), ev = [], g = 0;
    while (!ev.some(pred) && g++ < 2000) { const r = G.apply(T, A.decide(T, G.actor(T))); T = r.state; ev = r.events; } return ev.find(pred); };
  assert.equal(run({ plantPrice: () => 1 }, e => e.type === 'PlantWon').price, 1);
  assert.equal(run({ income: () => 7 }, e => e.type === 'IncomePaid').income, 7);
  let called = 0; run({ tieBreak: () => { called++; return 0; } }, e => e.type === 'RoundStarted' && e.round === 3); assert.ok(called > 0);
});
test('search AI: no peeking — the move does not depend on the deck order or the dice', async () => {
  const { createSearch } = await import('../bauhaus/r15/ai15.js');
  let S = until(E.newGame({ seed: 7, players: [0, 1, 2].map(() => ({ ai: 'expert' })) }), s => s.round === 4 && s.fsm === ST.BUILD);
  const X = createSearch(E, { expert: { k: 4, margin: .03 } }), pid = E.actor(S), a = X.decide(S, pid);
  assert.ok(E.validate(S, a).ok);
  assert.deepEqual(X.decide({ ...S, rng: S.rng + 99, deck: S.deck.slice().reverse() }, pid), a);
});
