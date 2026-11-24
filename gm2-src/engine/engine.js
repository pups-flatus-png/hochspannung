/* Grid Master 2 — rules engine.
   Pure ES module: no DOM, no timers, no globals. Deterministic (seeded RNG stored in the state),
   serialisable state (plain JSON), strict state machine, typed event stream.
   Base rules ported from Grid Master v293 (src/hochspannung.html "ENGINE" section, tests/rules.py):
   Power Grid with the Recharged discount rule, standard deck, 2–6 players. Map variants come later.

   Usage:
     const E = createEngine(MAP);
     let S = E.newGame({ seed: 42, players: [{ name, co, ai }] });
     const { ok, reason } = E.validate(S, action);
     const { state, events } = E.apply(S, action);   // throws IllegalAction if not valid
*/

export const RES = ['coal', 'oil', 'garbage', 'uranium'];
export const PAY = [10, 22, 33, 44, 54, 64, 73, 82, 90, 98, 105, 112, 118, 124, 129, 134, 138, 142, 145, 148, 150];
export const SLOT_COST = [10, 15, 20];
export const STEP3 = 99;
export const RULES_N = { 2: { s2: 10, end: 21, regions: 3, remove: 8 }, 3: { s2: 7, end: 17, regions: 3, remove: 8 }, 4: { s2: 7, end: 17, regions: 4, remove: 4 }, 5: { s2: 7, end: 15, regions: 5, remove: 0 }, 6: { s2: 6, end: 14, regions: 5, remove: 0 } };
export const RESUPPLY = { 2: { coal: [3, 4, 3], oil: [2, 2, 4], garbage: [1, 2, 3], uranium: [1, 1, 1] }, 3: { coal: [4, 5, 3], oil: [2, 3, 4], garbage: [1, 2, 3], uranium: [1, 1, 1] }, 4: { coal: [5, 6, 4], oil: [3, 4, 5], garbage: [2, 3, 4], uranium: [1, 2, 2] }, 5: { coal: [5, 7, 5], oil: [4, 5, 6], garbage: [3, 3, 5], uranium: [2, 3, 2] }, 6: { coal: [7, 9, 6], oil: [5, 6, 7], garbage: [3, 5, 6], uranium: [2, 3, 3] } };
export const MAX_PLANTS = 3; // 3–6 players
export const maxPlants = (S) => S.n === 2 ? 4 : MAX_PLANTS; // Recharged: 4 plants in a 2-player game (owner decision, Phase 3 gate)
export const ST = { SELECT: 'PHASE_2_SELECT_PLANT', BID: 'PHASE_2_BIDDING', DISCARD: 'PHASE_2_DISCARD', BUY: 'PHASE_3_BUY_RESOURCES', BUILD: 'PHASE_4_BUILD_CITIES', BUREAU: 'PHASE_5_BUREAUCRACY', OVER: 'GAME_OVER' };
const FSM_NEXT = {
  [ST.SELECT]: [ST.BID, ST.BUY, ST.SELECT],
  [ST.BID]: [ST.SELECT, ST.DISCARD, ST.BUY, ST.BID],
  [ST.DISCARD]: [ST.SELECT, ST.BUY],
  [ST.BUY]: [ST.BUY, ST.BUILD],
  [ST.BUILD]: [ST.BUILD, ST.BUREAU, ST.OVER],
  [ST.BUREAU]: [ST.BUREAU, ST.SELECT, ST.OVER],
  [ST.OVER]: [],
};
export class IllegalAction extends Error { constructor(reason, action) { super(reason); this.reason = reason; this.action = action; } }

/* ---------- seeded RNG (mulberry32), state lives in S.rng ---------- */
function nextRand(S) { let a = (S.rng = (S.rng + 0x6D2B79F5) | 0); let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function rnd(S, n) { return Math.floor(nextRand(S) * n); }
function shuffle(S, a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(S, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function createEngine(MAP) {
  /* ---------- static map tables ---------- */
  const PLANTS = Object.fromEntries(Object.entries(MAP.plants).map(([k, v]) => [Number(k), { n: Number(k), type: v[0], need: v[1], cities: v[2] }]));
  const PRICES = MAP.market.prices, CAP = Object.fromEntries(RES.map(r => [r, PRICES[r].length])), TOT = MAP.market.total || CAP;
  const CITY = Object.fromEntries(MAP.cities.map(c => [c.id, c]));
  const ADJ = {}; MAP.edges.forEach(([a, b, c]) => { (ADJ[a] ??= []).push([b, c]); (ADJ[b] ??= []).push([a, c]); });
  const RADJ = {}; MAP.edges.forEach(([a, b]) => { const ra = CITY[a].reg, rb = CITY[b].reg; if (ra !== rb) { (RADJ[ra] ??= new Set()).add(rb); (RADJ[rb] ??= new Set()).add(ra); } });
  const FREE = (t) => t === 'eco' || t === 'fusion';
  const HYB = { hybrid: ['coal', 'oil'] };

  /* ---------- queries (pure, read-only) ---------- */
  const P = (S, id) => S.players[id];
  const plant = (n) => PLANTS[n];
  const rules = (S) => RULES_N[S.n] || RULES_N[4];
  const activeIds = (S) => MAP.cities.filter(c => S.regions.includes(c.reg)).map(c => c.id);
  const capacity = (p) => p.plants.reduce((s, n) => s + PLANTS[n].cities, 0);
  const cityCount = (p) => p.cities.length;
  const maxCities = (S) => Math.max(0, ...S.players.map(cityCount));
  const buyN = (S) => S.step === 3 ? S.market.length : 4;
  const buyable = (S) => S.market.slice(0, buyN(S));
  const minBid = (S, n) => S.phase === 'auction' && S.discount === n ? 1 : n;
  const slotPrice = (r, i) => PRICES[r][i];
  const nextPrice = (S, r, skip = 0) => { const n = S.resMarket[r] - skip; return n > 0 ? slotPrice(r, CAP[r] - n) : null; };
  function buyCost(S, r, k) { let n = S.resMarket[r], c = 0; for (let i = 0; i < k; i++) { if (n <= 0) return Infinity; c += slotPrice(r, CAP[r] - n); n--; } return c; }
  const supply = (S, r) => TOT[r] - S.resMarket[r] - S.players.reduce((s, p) => s + p.pool[r], 0);
  function caps(p) { const c = { coal: 0, oil: 0, garbage: 0, uranium: 0, hybrid: 0 }; p.plants.forEach(n => { const q = PLANTS[n]; if (FREE(q.type)) return; c[q.type] += q.need * 2; }); return c; }
  function canHold(p, pool) { const c = caps(p); let ec = Math.max(0, pool.coal - c.coal), eo = Math.max(0, pool.oil - c.oil); const eg = Math.max(0, pool.garbage - c.garbage), eu = Math.max(0, pool.uranium - c.uranium);
    let hy = c.hybrid; const x = Math.min(ec, hy); ec -= x; hy -= x; const y = Math.min(eo, hy); eo -= y; return ec + eo + eg + eu === 0; }
  function clampPool(p) { let g = 0; const dropped = {}; while (!canHold(p, p.pool) && g++ < 300) { const c = caps(p), q = p.pool; const ov = r => q[r] - c[r]; const r = RES.filter(r => q[r] > 0).sort((a, b) => ov(b) - ov(a))[0]; if (!r) break; q[r]--; dropped[r] = (dropped[r] || 0) + 1; } return dropped; }
  /* shortest connection cost from p's network to every active city (Dijkstra) */
  function netPaths(S, p) {
    if (!p.cities.length) return null; const act = new Set(activeIds(S)), d = {}, pv = {}, done = new Set();
    act.forEach(c => d[c] = Infinity); p.cities.forEach(c => d[c] = 0);
    for (;;) { let u = null, b = Infinity; for (const c of act) if (!done.has(c) && d[c] < b) { b = d[c]; u = c; } if (u === null) break; done.add(u);
      for (const [to, cost] of ADJ[u] || []) if (act.has(to) && d[u] + cost < d[to]) { d[to] = d[u] + cost; pv[to] = u; } }
    return { d, pv };
  }
  function linkPath(S, p, target) { const r = netPaths(S, p); if (!r) return []; const out = []; let c = target, g = 0; while (r.pv[c] != null && g++ < 200) { out.push([r.pv[c], c]); c = r.pv[c]; } return out.reverse(); }
  function buildOptions(S, p) {
    const r = netPaths(S, p), out = [];
    for (const c of activeIds(S)) { const occ = S.owners[c] || []; if (occ.includes(p.id) || occ.length >= S.step || occ.length >= SLOT_COST.length) continue;
      const slot = SLOT_COST[occ.length], conn = r ? r.d[c] : 0; if (conn === Infinity) continue; out.push({ city: c, slot, conn, cost: slot + conn }); }
    return out.sort((a, b) => a.cost - b.cost || (a.city < b.city ? -1 : 1));
  }
  function powerOptions(S, p, nums, pool = p.pool) {
    const need = { coal: 0, oil: 0, garbage: 0, uranium: 0 }; let h1 = 0, cities = 0;
    for (const n of nums) { if (!p.plants.includes(n)) return null; const q = PLANTS[n]; cities += q.cities; if (FREE(q.type)) continue; if (q.type === 'hybrid') h1 += q.need; else need[q.type] += q.need; }
    if (RES.some(r => need[r] > pool[r])) return null;
    const lc = pool.coal - need.coal, lo = pool.oil - need.oil; const uc = Math.min(h1, lc), uo = h1 - uc; if (uo > lo) return null;
    const use = { ...need }; use.coal += uc; use.oil += uo; return { use, cities, powered: Math.min(cities, cityCount(p)) };
  }
  function bestPower(S, p) { let best = { nums: [], powered: 0, used: 0 }; const pl = p.plants;
    for (let m = 1; m < (1 << pl.length); m++) { const nums = pl.filter((_, i) => m & (1 << i)); const o = powerOptions(S, p, nums); if (!o) continue; const used = RES.reduce((s, r) => s + o.use[r], 0);
      if (o.powered > best.powered || (o.powered === best.powered && used < best.used)) best = { nums, powered: o.powered, used }; }
    return best.nums; }
  const rankPlayers = (S) => S.players.map(p => p.id).sort((a, b) => P(S, b).lastPowered - P(S, a).lastPowered || P(S, b).money - P(S, a).money || cityCount(P(S, b)) - cityCount(P(S, a)));
  /* whose input the game is waiting for */
  function actor(S) {
    switch (S.fsm) {
      case ST.SELECT: return S.auc.chooser;
      case ST.BID: return S.auc.bidders[S.auc.turn];
      case ST.DISCARD: return S.auc.pid;
      case ST.BUY: case ST.BUILD: return S.seq[S.seqIdx];
      case ST.BUREAU: return S.seq.find(id => !S.powered.includes(id));
      default: return null;
    }
  }
  function mustBuyR1(S, pid) { const p = P(S, pid); return S.round === 1 && !p.plants.length && buyable(S).some(n => minBid(S, n) <= p.money); }

  /* ---------- validation: the only gate into the rules ---------- */
  function validate(S, a) {
    if (!a || typeof a.type !== 'string') return no('malformed action');
    if (S.fsm === ST.OVER) return no('game over');
    const pid = a.pid; if (!S.players[pid]) return no('unknown player');
    if (actor(S) !== pid) return no('not your turn');
    const p = P(S, pid);
    switch (a.type) {
      case 'PASS': if (S.fsm !== ST.SELECT) return no('cannot pass now'); if (mustBuyR1(S, pid)) return no('round 1: you must buy a plant'); return yes();
      case 'OPEN': { if (S.fsm !== ST.SELECT) return no('cannot open now'); if (!buyable(S).includes(a.plant)) return no('plant not buyable');
        if (!Number.isInteger(a.bid) || a.bid < minBid(S, a.plant)) return no('bid below minimum'); if (a.bid > p.money) return no('bid above cash'); return yes(); }
      case 'RAISE': if (S.fsm !== ST.BID) return no('no auction running'); if (!Number.isInteger(a.bid) || a.bid <= S.auc.bid) return no('raise must beat the bid'); if (a.bid > p.money) return no('raise above cash'); return yes();
      case 'DROP': if (S.fsm !== ST.BID) return no('no auction running'); return yes();
      case 'DISCARD': if (S.fsm !== ST.DISCARD) return no('nothing to discard'); if (!p.plants.includes(a.plant)) return no('you do not own that plant'); return yes();
      case 'BUY': { if (S.fsm !== ST.BUY) return no('not the resource phase'); const cart = a.cart || {}; const pool = { ...p.pool }; let cost = 0;
        for (const r of RES) { const k = cart[r] || 0; if (!k) continue; if (!Number.isInteger(k) || k < 0) return no('bad amount'); if (k > S.resMarket[r]) return no('not enough ' + r + ' in market');
          cost += buyCost(S, r, k); pool[r] += k; }
        if (cost > p.money) return no('not enough money'); if (!canHold(p, pool)) return no('not enough storage'); return yes({ cost }); }
      case 'BUILD': { if (S.fsm !== ST.BUILD) return no('not the build phase'); const list = a.cities || []; if (!Array.isArray(list)) return no('bad city list');
        const T = sim(S); const q = P(T, pid); let cost = 0;
        for (const c of list) { const o = buildOptions(T, q).find(x => x.city === c); if (!o) return no('cannot build in ' + c); if (cost + o.cost > p.money) return no('not enough money for ' + c);
          cost += o.cost; q.cities.push(c); (T.owners[c] ??= []).push(pid); }
        return yes({ cost }); }
      case 'POWER': { if (S.fsm !== ST.BUREAU) return no('not the bureaucracy'); const nums = a.plants || []; if (new Set(nums).size !== nums.length) return no('plant listed twice');
        if (nums.length && !powerOptions(S, p, nums)) return no('not enough fuel for that selection'); return yes(); }
      default: return no('unknown action ' + a.type);
    }
  }
  const yes = (x = {}) => ({ ok: true, ...x }), no = (reason) => ({ ok: false, reason });
  const sim = (S) => JSON.parse(JSON.stringify(S));

  /* ---------- transitions ---------- */
  function go(S, to) { const fr = S.fsm; if (fr && fr !== to && !FSM_NEXT[fr].includes(to)) throw new Error('illegal transition ' + fr + ' → ' + to); S.fsm = to; }
  function apply(S0, a) {
    const v = validate(S0, a); if (!v.ok) throw new IllegalAction(v.reason, a);
    const S = sim(S0); const ev = []; const E = (type, data = {}) => ev.push({ type, round: S.round, step: S.step, ...data });
    const p = P(S, a.pid);
    switch (a.type) {
      case 'PASS': p.done = true; E('PlantPassed', { pid: p.id }); nextChooser(S, E); break;
      case 'OPEN': { go(S, ST.BID); const bidders = clockwise(S, p.id).filter(id => id === p.id || !P(S, id).done);
        S.auc = { mode: 'bid', chooser: p.id, plant: a.plant, bid: a.bid, high: p.id, bidders, turn: 0 }; E('PlantAuctioned', { pid: p.id, plant: a.plant, bid: a.bid, bidders: bidders.slice() });
        if (bidders.length === 1) award(S, p.id, E); else advanceBid(S); break; }
      case 'RAISE': { const au = S.auc; au.bid = a.bid; au.high = p.id; E('BidPlaced', { pid: p.id, plant: au.plant, bid: a.bid }); advanceBid(S); break; }
      case 'DROP': { const au = S.auc; au.bidders.splice(au.bidders.indexOf(p.id), 1); E('BidDropped', { pid: p.id, plant: au.plant });
        if (au.bidders.length === 1) { award(S, au.bidders[0], E); break; } if (au.turn >= au.bidders.length) au.turn = 0; if (au.bidders[au.turn] === au.high) au.turn = (au.turn + 1) % au.bidders.length; break; }
      case 'DISCARD': { p.plants = p.plants.filter(x => x !== a.plant); const dropped = clampPool(p); E('PlantDiscarded', { pid: p.id, plant: a.plant, dropped }); go(S, ST.SELECT); nextChooser(S, E); break; }
      case 'BUY': { const cart = a.cart || {}; let total = 0; const got = {};
        for (const r of RES) { const k = cart[r] || 0; if (!k) continue; const c = buyCost(S, r, k); total += c; S.resMarket[r] -= k; p.pool[r] += k; got[r] = k; }
        p.money -= total; E('ResourcesBought', { pid: p.id, got, cost: total }); nextSeq(S, E); break; }
      case 'BUILD': { for (const c of a.cities || []) { const o = buildOptions(S, p).find(x => x.city === c); const path = linkPath(S, p, c);
          p.money -= o.cost; p.cities.push(c); (S.owners[c] ??= []).push(p.id); p.links.push(...path); S.builtRound++;
          E('CityConnected', { pid: p.id, city: c, cost: o.cost, slot: o.slot, conn: o.conn, path }); }
        nextSeq(S, E); break; }
      case 'POWER': { const nums = a.plants || []; const o = nums.length ? powerOptions(S, p, nums) : { use: { coal: 0, oil: 0, garbage: 0, uranium: 0 }, powered: 0 };
        RES.forEach(r => p.pool[r] -= o.use[r]); const inc = PAY[Math.min(o.powered, 20)]; p.money += inc; p.lastPowered = o.powered; S.powered.push(p.id);
        if (nums.length) E('PlantFired', { pid: p.id, plants: nums.slice(), used: o.use, powered: o.powered }); E('IncomePaid', { pid: p.id, powered: o.powered, income: inc });
        if (S.powered.length === S.n) finishBureau(S, E); break; }
    }
    if (S.fsm !== ST.OVER) checkInvariants(S);
    return { state: S, events: ev };
  }

  /* ---------- phase machinery ---------- */
  function clockwise(S, from) { const st = S.seats, i = st.indexOf(from), o = []; for (let k = 0; k < st.length; k++) o.push(st[(i + k) % st.length]); return o; }
  function advanceBid(S) { const au = S.auc; au.turn = (au.turn + 1) % au.bidders.length; if (au.bidders[au.turn] === au.high) au.turn = (au.turn + 1) % au.bidders.length; }
  function determineOrder(S, E) { S.order = S.players.map(p => p.id).sort((a, b) => cityCount(P(S, b)) - cityCount(P(S, a)) || Math.max(0, ...P(S, b).plants) - Math.max(0, ...P(S, a).plants)); E && E('OrderDetermined', { order: S.order.slice() }); }
  function drawToMarket(S, E) {
    if (!S.deck.length) return; const c = S.deck.shift();
    if (c === STEP3) { if (S.phase === 'auction') { S.step3Pending = true; S.deck = shuffle(S, S.deck.filter(x => x !== STEP3)); E('Step3Drawn', { pending: true }); } else startStep3(S, E); return; }
    S.market.push(c); S.market.sort((a, b) => a - b); E('PlantDrawn', { plant: c });
  }
  function startStep3(S, E) { S.step = 3; S.step3Pending = false; S.deck = shuffle(S, S.deck.filter(x => x !== STEP3)); const low = S.market.shift(); const removed = low != null ? [low] : [];
    while (S.market.length > 6) removed.push(S.market.shift()); E('StepChanged', { step: 3, removed }); let g = 0; while (S.market.length < 6 && S.deck.length && g++ < 10) drawToMarket(S, E); }
  function removeLowCities(S, E) { let g = 0; while (S.market.length && S.market[0] <= maxCities(S) && g++ < 40) { const x = S.market.shift(); if (x === S.discount) S.discount = null; E('PlantRemoved', { plant: x, why: 'obsolete' }); drawToMarket(S, E); } }
  function startAuction(S, E) { S.phase = 'auction'; go(S, ST.SELECT); S.players.forEach(p => p.done = false); S.boughtAny = false; S.discount = S.market[0] ?? null; S.discGone = false;
    E('PhaseChanged', { phase: 'auction', discount: S.discount }); nextChooser(S, E); }
  function nextChooser(S, E) {
    const next = S.order.find(id => !P(S, id).done); if (next === undefined) return endAuction(S, E);
    if (!buyable(S).length && S.round > 1) { S.players.forEach(p => p.done = true); return endAuction(S, E); }
    S.auc = { mode: 'choose', chooser: next }; go(S, ST.SELECT);
  }
  function award(S, pid, E) {
    const au = S.auc, p = P(S, pid); p.money -= au.bid; p.plants.push(au.plant); p.plants.sort((x, y) => x - y); S.market = S.market.filter(x => x !== au.plant); p.done = true; S.boughtAny = true;
    const disc = au.plant === S.discount; if (disc) S.discount = null; E('PlantWon', { pid, plant: au.plant, price: au.bid, discount: disc });
    drawToMarket(S, E); removeLowCities(S, E);
    if (p.plants.length > maxPlants(S)) { go(S, ST.DISCARD); S.auc = { mode: 'discard', pid, newPlant: au.plant }; return; }
    go(S, ST.SELECT); nextChooser(S, E);
  }
  function endAuction(S, E) {
    if (S.discount != null && S.market.includes(S.discount)) { const x = S.discount; S.discGone = true; S.market = S.market.filter(y => y !== x); E('PlantRemoved', { plant: x, why: 'discount unsold' }); drawToMarket(S, E); removeLowCities(S, E); }
    S.discount = null;
    if (!S.boughtAny && S.round > 1 && !S.discGone && S.market.length) { const x = S.market.shift(); E('PlantRemoved', { plant: x, why: 'nobody bought' }); drawToMarket(S, E); removeLowCities(S, E); }
    if (S.step3Pending) startStep3(S, E);
    if (S.round === 1) determineOrder(S, E);
    S.phase = 'resources'; go(S, ST.BUY); S.seq = [...S.order].reverse(); S.seqIdx = 0; S.auc = null; E('PhaseChanged', { phase: 'resources', seq: S.seq.slice() });
  }
  function nextSeq(S, E) {
    S.seqIdx++; if (S.seqIdx < S.seq.length) return;
    if (S.phase === 'resources') { S.phase = 'build'; go(S, ST.BUILD); S.seq = [...S.order].reverse(); S.seqIdx = 0; S.builtRound = 0; E('PhaseChanged', { phase: 'build', seq: S.seq.slice() }); }
    else endBuild(S, E);
  }
  function endBuild(S, E) {
    const m = maxCities(S);
    if (S.step === 1 && m >= rules(S).s2) { S.step = 2; const x = S.market.shift(); E('StepChanged', { step: 2, removed: x != null ? [x] : [] }); drawToMarket(S, E); }
    removeLowCities(S, E);
    if (m >= rules(S).end && !S.endTriggered) { S.endTriggered = true; E('EndTriggered', { cities: m }); }
    const tot = S.players.reduce((x, p) => x + p.cities.length, 0); S.idle = tot === S.lastTot ? S.idle + 1 : 0; S.lastTot = tot;
    if (!S.endTriggered && S.idle >= 3 && S.round >= 12) { S.endTriggered = true; E('EndTriggered', { idle: true }); }
    if (S.endTriggered) { finalCount(S, E); return endGame(S, E); }
    S.phase = 'bureau'; go(S, ST.BUREAU); S.seq = [...S.order]; S.powered = []; E('PhaseChanged', { phase: 'bureau' });
  }
  function finishBureau(S, E) {
    const add = {}; RES.forEach(r => { const k = Math.min(RESUPPLY[S.n][r][S.step - 1], supply(S, r), CAP[r] - S.resMarket[r]); if (k > 0) { S.resMarket[r] += k; add[r] = k; } });
    E('ResupplyDelivered', { add });
    if (S.step === 3) { const x = S.market.shift(); if (x != null) E('PlantRemoved', { plant: x, why: 'step 3 rotation' }); drawToMarket(S, E); }
    else { const hi = S.market[S.market.length - 1]; if (hi != null) { S.market = S.market.filter(x => x !== hi); S.deck.push(hi); E('PlantReturned', { plant: hi }); drawToMarket(S, E); } }
    removeLowCities(S, E);
    S.round++; determineOrder(S, E); E('RoundStarted', { round: S.round }); startAuction(S, E);
  }
  function finalCount(S, E) { S.players.forEach(p => { const o = powerOptions(S, p, bestPower(S, p)); p.lastPowered = o ? o.powered : 0; }); E('FinalCount', { powered: S.players.map(p => p.lastPowered) }); }
  function endGame(S, E) { S.phase = 'end'; go(S, ST.OVER); S.ranking = rankPlayers(S); E('GameEnded', { ranking: S.ranking.slice(), powered: S.players.map(p => p.lastPowered), money: S.players.map(p => p.money) }); }

  /* ---------- setup ---------- */
  function pickRegions(S, k) {
    const keys = Object.keys(MAP.regions);
    for (let t = 0; t < 200; t++) { const set = [keys[rnd(S, keys.length)]];
      while (set.length < k) { const fr = [...new Set(set.flatMap(r => [...(RADJ[r] || [])]))].filter(r => !set.includes(r)).sort(); if (!fr.length) break; set.push(fr[rnd(S, fr.length)]); }
      if (set.length === k) return set; }
    return keys.slice(0, k);
  }
  function newGame(cfg) {
    const n = cfg.players.length; if (n < 2 || n > 6) throw new Error('2–6 players');
    const S = { v: 1, seed: cfg.seed >>> 0, rng: cfg.seed >>> 0, n, map: MAP.id || 'de', round: 1, step: 1, phase: null, fsm: null,
      players: cfg.players.map((q, i) => ({ id: i, name: q.name || 'Player ' + (i + 1), co: q.co || null, ai: q.ai || null, money: 50, plants: [], pool: { coal: 0, oil: 0, garbage: 0, uranium: 0 }, cities: [], links: [], done: false, lastPowered: 0 })),
      deck: [], market: [], discount: null, discGone: false, boughtAny: false, step3Pending: false, resMarket: { ...MAP.start }, owners: {}, regions: [],
      order: [], seats: [], auc: null, seq: [], seqIdx: 0, powered: [], endTriggered: false, idle: 0, lastTot: 0, builtRound: 0, ranking: null };
    const R = rules(S); const all = Object.keys(PLANTS).map(Number).sort((a, b) => a - b);
    S.market = all.slice(0, 8); const rest = shuffle(S, all.slice(8).filter(k => k !== 13)); rest.splice(0, R.remove); S.deck = [13, ...rest, STEP3];
    S.regions = cfg.regions && cfg.regions.length === R.regions ? cfg.regions.slice() : pickRegions(S, R.regions);
    S.order = shuffle(S, S.players.map(p => p.id)); S.seats = shuffle(S, S.players.map(p => p.id));
    const ev = [{ type: 'GameStarted', round: 1, step: 1, regions: S.regions.slice(), order: S.order.slice(), market: S.market.slice() }];
    startAuction(S, (type, data = {}) => ev.push({ type, round: S.round, step: S.step, ...data }));
    S.startEvents = ev; return S;
  }
  /* invariants: thrown as errors so tests and simulations catch rule bugs immediately */
  function checkInvariants(S) {
    for (const p of S.players) { if (p.money < 0) throw new Error('negative money ' + p.name); if (new Set(p.cities).size !== p.cities.length) throw new Error('duplicate city ' + p.name);
      if (RES.some(r => p.pool[r] < 0)) throw new Error('negative pool ' + p.name); if (!canHold(p, p.pool)) throw new Error('over storage ' + p.name); if (p.plants.length > maxPlants(S) + (S.fsm === ST.DISCARD && S.auc.pid === p.id ? 1 : 0)) throw new Error('too many plants ' + p.name); }
    for (const c in S.owners) if (S.owners[c].length > S.step) throw new Error('city over step limit ' + c);
    for (const r of RES) { if (S.resMarket[r] < 0 || S.resMarket[r] > CAP[r]) throw new Error('market out of range ' + r); if (supply(S, r) < 0) throw new Error('supply negative ' + r); }
    if (S.step < 3 && S.market.length > 8) throw new Error('market too large'); for (let i = 1; i < S.market.length; i++) if (S.market[i - 1] > S.market[i]) throw new Error('market unsorted');
  }

  return { PLANTS, CAP, PRICES, CITY, ADJ, newGame, validate, apply, actor, queries: { buyable, buyN, minBid, buyCost, nextPrice, caps, canHold, supply, buildOptions, powerOptions, bestPower, capacity, cityCount, maxCities, activeIds, rankPlayers, linkPath, mustBuyR1, rules } };
}
