/* GM2 map special rules — node --test gm2-src/engine/maps.test.mjs
   One assert-based check per map rule (engine/maprules.js), then AI-only games on every map and player count. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEngine, ST, STEP3, UMK_P, MAP_RULES } from './engine.js';
import { createAI } from '../bauhaus/r15/ai15.js';

const IDS = ['de', 'fr', 'it', 'na', 'eu', 'bx', 'ce', 'cn', 'kr', 'br', 'es', 'ru', 'jp', 'ne', 'uk', 'qc', 'bw', 'au', 'ind'];
const MAP = (id) => JSON.parse(readFileSync(new URL(`../bauhaus/r15/maps/${id}.json`, import.meta.url)));
const ENG = Object.fromEntries(IDS.map(id => [id, createEngine({ id, ...MAP(id) })]));
const game = (id, n = 4, seed = 7, regions) => ENG[id].newGame({ seed, regions, players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i, ai: 'normal' })) });
const clone = (S) => JSON.parse(JSON.stringify(S));
/* jump a state into a phase with a given player to act */
const at = (S, fsm, pid, extra = {}) => Object.assign(S, { fsm, phase: { [ST.BUY]: 'resources', [ST.BUILD]: 'build', [ST.BUREAU]: 'bureau' }[fsm] || 'auction', seq: [pid, ...S.players.map(p => p.id).filter(x => x !== pid)], seqIdx: 0, powered: [] }, extra);

test('every map with special rules has a rule set, and every map game starts', () => {
  for (const id of IDS) { if (id !== 'de') assert.ok(MAP_RULES[id], 'rules for ' + id); const S = game(id); assert.equal(S.fsm, ST.SELECT, id); }
});

test('Australia: uranium plants are mines, 17 is out, flat 20 € connection, uranium sale, CO₂ +2 € in Step 3', () => {
  const E = ENG.au, Q = E.queries; let S = game('au');
  assert.ok([11, 23, 28, 34, 39].every(n => E.PLANTS[n].mine && E.PLANTS[n].need === 0));
  assert.ok(!S.market.includes(17) && !S.deck.includes(17));
  const p = S.players[0]; p.plants = [11, 4, 5, 6]; assert.equal(Q.held(p), 3); assert.equal(Q.capacity(p), 3, 'a mine powers no city');
  p.cities = ['hobart']; S.owners.hobart = [0]; const far = Q.buildOptions(S, p).find(o => o.city === 'perth'); assert.equal(far.conn, 20);
  S = clone(S); S.umk = [0, 2, 2, 2, 2, 2]; S.players.forEach(q => q.plants = []); S.players[0].plants = [23]; const before = S.players[0].money;
  at(S, ST.BUREAU, 0); S.order = S.players.map(q => q.id); S.seq = S.order.slice(); S.powered = [1, 2, 3];
  assert.equal(E.validate(S, { type: 'POWER', pid: 0, plants: [] }).ok, false, 'the owner must choose sell or hold');
  assert.deepEqual(Q.mineOffer(S, S.players[0]), { mines: 1, cities: 3, price: UMK_P[0], income: UMK_P[0] * 3, low: UMK_P[0], lowIncome: UMK_P[0] * 3 });
  { const W = clone(S); W.umk = [1, 2, 2, 2, 2, 2]; W.players[3].plants = [11]; const o = Q.mineOffer(W, W.players[0]); assert.equal(o.price, UMK_P[0]); assert.equal(o.low, 0, 'a later player sells first and can fill the last space'); }
  const held = E.apply(S, { type: 'POWER', pid: 0, plants: [], sell: false }); assert.ok(held.events.some(e => e.type === 'UraniumHeld')); assert.equal(held.state.players[0].money, before + 10, 'holding earns nothing');
  const r = E.apply(S, { type: 'POWER', pid: 0, plants: [], sell: true }); const sold = r.events.find(e => e.type === 'UraniumSold');
  assert.equal(sold.price, UMK_P[0]); assert.equal(sold.income, UMK_P[0] * 3);
  assert.equal(r.state.players[0].money, before + 10 + UMK_P[0] * 3);
  const T = game('au'); const c0 = Q.buyCost(T, 'coal', 1); T.co2 = true; assert.equal(Q.buyCost(T, 'coal', 1), c0 + 2);
});

test('Italy: buying plant 39 stops the uranium refill', () => {
  const E = ENG.it, Q = E.queries; const S = game('it'); assert.ok(Q.resupply(S, 'uranium') > 0); S.noUranium = true; assert.equal(Q.resupply(S, 'uranium'), 0);
});

test('nuclear-free regions: CE, ES, NE, UK refuse a uranium plant without a city elsewhere', () => {
  for (const [id, bad, good] of [['ce', 'warszawa', 'praha'], ['es', 'faro', 'madrid'], ['ne', 'oslo', 'stockholm'], ['uk', 'dublin', 'london1']]) {
    const E = ENG[id], Q = E.queries, S = game(id), p = S.players[0], U = Object.values(E.PLANTS).find(q => q.type === 'uranium').n;
    assert.equal(Q.canOwn(S, p, U), false, id + ' no cities'); assert.ok(E.CITY[bad] && E.CITY[good], id + ' city ids');
    p.cities = [bad]; assert.equal(Q.canOwn(S, p, U), false, id + ' only nuclear-free'); p.cities = [bad, good]; assert.equal(Q.canOwn(S, p, U), true, id + ' one city elsewhere');
  }
});

test('Central Europe: a city in Wien makes garbage 1 € cheaper, never below 1 €', () => {
  const Q = ENG.ce.queries, S = game('ce'), p = S.players[0]; const full = Q.buyCost(S, 'garbage', 3, p); p.cities = ['wien']; assert.equal(Q.buyCost(S, 'garbage', 3, p), Math.max(3, full - 3));
});

test('Korea: two markets, North has no uranium, one side per purchase, North refilled', () => {
  const E = ENG.kr, Q = E.queries; let S = game('kr'); assert.ok(S.resNorth); assert.equal(S.resNorth.uranium, 0);
  at(S, ST.BUY, 0); assert.equal(E.validate(S, { type: 'BUY', pid: 0, side: 'north', cart: { uranium: 1 } }).ok, false);
  S.players[0].plants = [4]; const r = E.apply(S, { type: 'BUY', pid: 0, side: 'north', cart: { coal: 2 } }).state; assert.equal(r.resNorth.coal, S.resNorth.coal - 2); assert.equal(r.resMarket.coal, S.resMarket.coal);
  assert.equal(Q.sideFor(S, { coal: 1 }, S.players[0]), Q.buyCost(S, 'coal', 1, null, 'north') < Q.buyCost(S, 'coal', 1) ? 'north' : 'south');
});

test('India: price cap per step, garbage plants burn one more with the same storage, plant 11 out, outage', () => {
  const E = ENG.ind, Q = E.queries; const S = game('ind'); assert.ok(!S.market.includes(11) && !S.deck.includes(11));
  const g = E.PLANTS[6]; assert.equal(g.need, 2); assert.equal(g.store, 2);
  S.resMarket.coal = 24 - 12; assert.equal(Q.nextPrice(S, 'coal'), null, 'slot over 3 € closed in Step 1'); S.step = 3; assert.ok(Q.nextPrice(S, 'coal') > 3);
  const T = game('ind'); T.outage = true; at(T, ST.BUREAU, 0); T.order = T.players.map(q => q.id); T.seq = T.order.slice(); T.players[0].cities = ['madurai', 'chennai'].filter(c => E.CITY[c]);
  const m = T.players[0].money; assert.equal(E.apply(T, { type: 'POWER', pid: 0, plants: [] }).state.players[0].money, m + Math.max(0, 10 - 3 * T.players[0].cities.length));
});

test('India: the resource phase goes round one unit at a time; an empty cart passes for the rest of the phase', () => {
  const E = ENG.ind; let S = game('ind', 3); S.players.forEach(p => { p.plants = [4]; p.money = 50; }); at(S, ST.BUY, 0, { rpass: [] }); const [a, b, c] = S.seq;
  assert.equal(E.validate(S, { type: 'BUY', pid: a, cart: { coal: 2 } }).ok, false, 'two units in one turn');
  S = E.apply(S, { type: 'BUY', pid: a, cart: { coal: 1 } }).state; assert.equal(E.actor(S), b);
  S = E.apply(S, { type: 'BUY', pid: b, cart: {} }).state; assert.equal(E.actor(S), c);
  S = E.apply(S, { type: 'BUY', pid: c, cart: { coal: 1 } }).state; assert.equal(E.actor(S), a, 'round again, skipping who passed');
  S = E.apply(S, { type: 'BUY', pid: a, cart: { coal: 1 } }).state; assert.equal(E.actor(S), c);
  S = E.apply(S, { type: 'BUY', pid: c, cart: {} }).state; assert.equal(E.actor(S), a); assert.equal(S.phase, 'resources');
  S = E.apply(S, { type: 'BUY', pid: a, cart: {} }).state; assert.equal(S.phase, 'build'); assert.equal(S.players[a].pool.coal, 2); assert.equal(S.players[c].pool.coal, 1);
});

test('Japan: first house in a start city, one free jump, small cities', () => {
  const E = ENG.jp, Q = E.queries; const S = game('jp', 4, 3, ['brown', 'green', 'purple', 'red']); const p = S.players[0];
  assert.ok(Q.buildOptions(S, p).every(o => MAP_RULES.jp.startCities.includes(o.city)));
  p.cities = ['tokyo']; S.owners.tokyo = [0]; const j = Q.buildOptions(S, p); assert.ok(j.every(o => o.jump && o.conn === 0), 'round 1: only the jump');
  S.round = 2; const k = Q.buildOptions(S, p).find(o => o.city === 'sapporo'); assert.ok(k.jump && k.conn === 0); p.jumpUsed = true; assert.ok(Q.buildOptions(S, p).find(o => o.city === 'sapporo').conn > 0);
  assert.equal(Q.openSlots(S, 'morioka'), 0); assert.equal(Q.openSlots(S, 'tokyo'), 2); S.step = 3; assert.equal(Q.openSlots(S, 'koriyama'), 2);
});

test('Baden-Württemberg: cross-border cities from Step 2 at 15/20 €, Step 2 at 6 cities, no discount, two plants go when nobody buys', () => {
  const E = ENG.bw, Q = E.queries; const S = game('bw'); assert.equal(S.discount, null); assert.equal(Q.rules(S).s2, 6); assert.equal(Q.openSlots(S, 'basel'), 0);
  S.step = 2; assert.equal(Q.openSlots(S, 'basel'), 1); assert.equal(MAP_RULES.bw.cityx.basel.slots[0], 15);
  assert.equal(Q.rules(game('bw', 6)).s2, 5);
});

test('UK: islands need a surcharge to a free city, Step 3 card third from the bottom', () => {
  const E = ENG.uk, Q = E.queries; const S = game('uk', 5); assert.equal(S.deck[S.deck.length - 3], STEP3);
  S.regions = Object.keys(MAP('uk').regions); const p = S.players[0]; p.cities = ['london1']; S.owners.london1 = [0];
  const d = Q.buildOptions(S, p).find(o => o.city === 'dublin'); assert.equal(d.conn, 20); S.owners.dublin = [1]; assert.ok(!Q.buildOptions(S, p).find(o => o.city === 'dublin'));
});

test('China, Russia, Brazil, Québec, Spain, France, Benelux, Europe, North America: their own decks and markets', () => {
  const cn = game('cn', 4); assert.equal(cn.market.length, 4); assert.equal(ENG.cn.queries.buyN(cn), 4); assert.equal(cn.discount, null); assert.deepEqual(cn.market, [5, 6, 7, 8]);
  const ru = game('ru', 4); assert.equal(ru.market.length, 6); assert.equal(ENG.ru.queries.buyN(ru), 3); assert.ok(![6, 14].some(k => ru.market.includes(k) || ru.deck.includes(k))); assert.equal(ru.deck[0], 13);
  { const E = ENG.ru; let S = game('ru', 4); S.round = 2; const c = E.actor(S); const low = S.market[0]; S = E.apply(S, { type: 'PASS', pid: c }).state; assert.ok(!S.market.includes(low), 'first pass removes the smallest'); }
  const br = game('br', 4); assert.deepEqual(br.deck.slice(0, 2), [13, 14]); const gb = Object.values(ENG.br.PLANTS).filter(q => q.type === 'garbage').map(q => q.n); assert.ok(gb.every(k => br.market.includes(k) || br.deck.includes(k)), 'garbage plants all stay');
  const qc = game('qc', 4); assert.deepEqual(qc.deck.slice(0, 3), [13, 18, 22]); const eco = Object.values(ENG.qc.PLANTS).filter(q => q.type === 'eco').map(q => q.n); assert.ok(eco.every(k => qc.market.includes(k) || qc.deck.includes(k)));
  const es = game('es', 4); assert.ok(![18, 22, 27].some(k => es.deck.includes(k)));
  const fr = game('fr', 4); assert.ok(fr.market.includes(11) && !fr.deck.includes(13) && fr.regions.includes('Z'));
  const eu = game('eu', 4); assert.equal(eu.market.length, 9); assert.equal(eu.discount, null); const na = game('na', 4); assert.equal(na.market.length, 8);
  const bx = game('bx'); bx.market = [3, 4, 5, 6, 13, 20, 21, 22]; assert.equal(ENG.bx.queries.buyN(bx), 5, 'eco plant arrives early');
});

test('Northern Europe: regional plants replace the base plant for the regions in play', () => {
  const E = ENG.ne; const S = game('ne', 4, 1, ['red', 'orange', 'purple', 'brown']); E.actor(S); assert.equal(E.PLANTS[7].type, 'eco'); assert.equal(E.PLANTS[18].type, 'eco', 'pink not in play');
});

test('AI-only games end cleanly on every map and player count', () => {
  for (const id of IDS) for (const n of [2, 3, 4, 5, 6]) { const E = ENG[id], AI = createAI(E); let S = E.newGame({ seed: 11 + n, players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i, ai: ['normal', 'hard', 'expert'][i % 3] })) }); let g = 0;
    while (S.fsm !== ST.OVER && g++ < 6000) S = E.apply(S, AI.decide(S, E.actor(S))).state;
    assert.equal(S.fsm, ST.OVER, `${id} ${n}p did not end (round ${S.round})`); assert.ok(S.round >= 5 && S.round < 40, `${id} ${n}p rounds ${S.round}`); }
});

test('a rival with the Flux generator can move on the nuclear-free maps', () => {
  for (const [id, seed] of [['ce', 1016], ['es', 1016], ['ne', 1016], ['uk', 1051]]) {
    const E = ENG[id], AI = createAI(E);
    let S = E.newGame({ seed, promos: ['flux', 'sub', 'park', 'contract', 'store', 'tax', 'short', 'surplus', 'spy'], players: ['hard', 'expert'].map(ai => ({ name: ai, ai: seed === 1016 ? ai : ai === 'hard' ? 'expert' : 'easy' })) });
    for (let k = 0; S.fsm !== ST.OVER; k++) { assert.ok(k < 30000, id); S = E.apply(S, AI.decide(S, E.actor(S))).state; }
  }
});
