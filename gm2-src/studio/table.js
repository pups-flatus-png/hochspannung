/* GM2 — play-screen concepts after review round (Phase 5): readability first, one shared exchange in the centre
   with every company's plants around it, a central phase gate that waits for you, map-first building, slow rival turns.
   Variant 'round' = Round table (seats around a central piece). Variant 'focus' = Focus card (one big decision card). */
import { createRenderer } from './gl.js';
import { LOOKS } from './looks.js';
import { createWorld, attachCamera } from './world.js';
import { createController } from './play.js';
import { el, emblem, resIcon, plantIcon, PT_BAND, LAMP, fuelList } from './hud.js';
import { COMPANIES, CITY, RES_LABEL } from './state.js';
import { DEVICES } from './concepts.js';
import { tween, D, wait, lerp, SPRING, cue } from './director.js';
import { createAI } from '../engine/ai.js';

const PHASES = [['auction', 'Auction', 'Bid for a power plant. Each company buys at most one per round.'], ['resources', 'Resources', 'Buy fuel. The company with the fewest cities buys first.'], ['build', 'Build', 'Connect cities. Tap a price on the map, tap again to add.'], ['bureau', 'Power', 'Fire your plants and get paid for every city you supply.']];

/* fast-forward a seeded real game to `cond`, playing every seat with the AI */
function ffwd(C, cond) { const AI = createAI(C.E); let g = 0; while (!cond(C.ES) && C.ES.fsm !== 'GAME_OVER' && g++ < 6000) { C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state; } }
const TARGET = { gate: s => s.round === 4 && s.fsm === 'PHASE_3_BUY_RESOURCES' && s.seqIdx === 0, resources: s => s.round >= 4 && s.fsm === 'PHASE_3_BUY_RESOURCES' && s.seq[s.seqIdx] === 0,
  auction: s => s.round >= 5 && s.fsm === 'PHASE_2_SELECT_PLANT' && s.auc.chooser === 0, build: s => s.round >= 4 && s.fsm === 'PHASE_4_BUILD_CITIES' && s.seq[s.seqIdx] === 0, power: s => s.round >= 4 && s.fsm === 'PHASE_5_BUREAUCRACY' && s.seq.find(i => !s.powered.includes(i)) === 0 };

export function mountTable(host, o) {
  const dev = DEVICES[o.device || 'pro11']; const land = o.orient !== 'portrait'; const w = land ? dev.w : dev.h, h = land ? dev.h : dev.w;
  const root = el('div', `gm2 stage tbl v-${o.variant} ${land ? 'land' : 'port'} ph-${o.phase}`); Object.assign(root.style, { width: w + 'px', height: h + 'px' }); root.dataset.theme = 'day';
  const world = el('div', 'world'); const cv = el('canvas'); world.appendChild(cv); const dim = el('div', 'dim'); const ui = el('div', 'tui'); const fx = el('div', 'fx'); root.append(world, dim, ui, fx); host.appendChild(root);
  const C = createController({ players: o.players || 4, humans: [0], seed: 2027 }); ffwd(C, TARGET[o.phase] || TARGET.resources);
  const R = createRenderer(cv, { shadowSize: 2048, post: true }); const W = createWorld(R, LOOKS['A-day'], C.view(), { tier: 'high' });
  const cam = attachCamera(R, cv, {}); cam.set(o.phase === 'build' ? { tx: 0, tz: 0, dist: land ? 16 : 22, pitch: 1.05, yaw: 0 } : { tx: 0, tz: -.4, dist: land ? 17 : 24, pitch: 1.0, yaw: 0 }, true); R.resize();
  const T = { root, ui, fx, C, R, W, cam, w, h, land, variant: o.variant, basket: [], plan: [] };
  const center = (e) => { const b = root.getBoundingClientRect(), r = e.getBoundingClientRect(), s = b.width / root.offsetWidth; return [(r.left - b.left + r.width / 2) / s, (r.top - b.top + r.height / 2) / s]; };

  /* ---------- pieces ---------- */
  const V = () => C.view();
  function fig(r) { return `<span class="t-fig">${resIcon(r)}</span>`; }
  function plantCard(pl, size) { // size: 'lg' (you) | 'md' (rival seats)
    const q = C.E.PLANTS[pl.n]; const cap = q.need * 2; const store = []; for (const r of ['coal', 'oil', 'garbage', 'uranium']) for (let i = 0; i < (pl.store[r] || 0); i++) store.push(r);
    const pend = T.basket.filter(b => b.n === pl.n).map(b => b.r);
    const slots = q.need ? Array.from({ length: cap }, (_, i) => { const r = store[i] || pend[i - store.length]; const p = i >= store.length && pend[i - store.length]; return `<i class="t-slot${r ? ' f' : ''}${p ? ' pend' : ''}">${r ? resIcon(r) : ''}</i>`; }).join('') : `<i class="t-free">no fuel</i>`;
    const fl = fuelList(q);
    return `<div class="t-plant ${size}" data-n="${pl.n}" style="--band:${PT_BAND[q.type]}"><div class="tp-h"><b class="num">${pl.n}</b><span class="tp-k">${plantIcon(q.type)}</span></div>
      <div class="tp-io">${q.need ? `<span class="tp-in">${q.need}×${fl.map(r => resIcon(r)).join('')}</span>` : '<span class="tp-in free">free</span>'}<span class="tp-out"><b class="num">${q.cities}</b> ${q.cities === 1 ? 'city' : 'cities'}</span></div><div class="tp-s c${Math.min(cap, 6)}">${slots}</div></div>`;
  }
  function seat(p, you) {
    const s = el('div', `t-seat${you ? ' you' : ''}`); s.dataset.pid = p.id; s.style.setProperty('--co', COMPANIES[p.co].col);
    s.innerHTML = `<div class="ts-h">${emblem(p.co, you ? 'l' : '')}<div class="ts-n"><b class="ell">${you ? 'You · ' : ''}${p.name}</b><span>${p.cities.length} ${p.cities.length === 1 ? 'city' : 'cities'}</span></div><b class="ts-cash num">${p.money} €</b></div>
      <div class="ts-p">${p.plants.map(pl => plantCard(pl, you ? 'lg' : 'md')).join('')}</div><div class="ts-say"></div>`;
    return s;
  }
  function exchange() {
    const S = V(); const box = el('div', 't-ex');
    for (const r of ['coal', 'oil', 'garbage', 'uranium']) {
      const P = C.E.PRICES[r], N = P.length; const taken = T.basket.filter(b => b.r === r).length; const avail = S.avail[r] - taken; const first = N - avail;
      const groups = []; P.forEach((v, i) => { const g = groups[groups.length - 1]; if (g && g.p === v) g.idx.push(i); else groups.push({ p: v, idx: [i] }); });
      const row = el('button', 'tx-row'); row.dataset.r = r;
      row.innerHTML = `<span class="tx-tok">${resIcon(r)}</span><span class="tx-n">${RES_LABEL[r]}</span><span class="tx-rack">${groups.map(g => `<span class="tx-bin${g.idx.includes(first) ? ' next' : ''}">${g.idx.map(i => `<i class="${i < N - S.avail[r] ? 'gone' : i < first ? 'taken' : i === first ? 'nx' : ''}">${i >= N - S.avail[r] ? resIcon(r) : ''}</i>`).join('')}<b class="num">${g.p}</b></span>`).join('')}</span>
        <span class="tx-p"><b class="num">${avail ? P[first] + ' €' : '—'}</b><small>${avail} left</small></span>`;
      row.onclick = () => addUnit(r, row); box.appendChild(row);
    }
    return box;
  }
  function commitBar(label, sub, onGo, undo) {
    const b = el('div', 't-commit'); b.innerHTML = `<div class="tc-sum"><b class="num">${sub}</b></div>${undo ? '<button class="t-btn ghost" data-undo>Undo</button>' : ''}<button class="t-btn act">${label}</button>`;
    b.querySelector('.act').onclick = onGo; if (undo) b.querySelector('[data-undo]').onclick = undo; return b;
  }
  /* ---------- phase gate: central progression, waits for Continue ---------- */
  function gate(kind) {
    const S = C.ES; const ph = S.phase; const g = el('div', 't-gate'); const order = kind === 'resources' || kind === 'build' ? [...S.order].reverse() : S.order;
    const step = PHASES.findIndex(p => p[0] === ph);
    g.innerHTML = `<div class="tg-card"><div class="tg-r">Round ${S.round}${S.step > 1 ? ` · Step ${S.step}` : ''}</div>
      <div class="tg-steps">${PHASES.map(([k, l], i) => `<div class="tg-s${i < step ? ' done' : i === step ? ' on' : ''}"><i>${i < step ? '✓' : i + 1}</i><span>${l}</span></div>`).join('<span class="tg-line"></span>')}</div>
      <div class="tg-t">${PHASES[step][1]}</div><div class="tg-d">${PHASES[step][2]}</div>
      <div class="tg-o"><span class="lbl">Order</span>${order.map(id => { const p = S.players[id]; return `<span class="tg-p">${emblem(p.co, 's')}<span>${id === 0 ? 'You' : p.name}</span></span>`; }).join('<span class="tg-arr">→</span>')}</div>
      <button class="t-btn act tg-go">Continue</button></div>`;
    ui.appendChild(g); g.querySelector('.tg-go').onclick = () => { tween(D.reduced ? 0 : 260, k => { g.style.opacity = 1 - k; }).then(() => g.remove()); };
    tween(D.reduced ? 0 : 320, k => { g.style.opacity = k; g.firstChild.style.transform = `translateY(${(1 - k) * 16}px)`; });
  }
  /* ---------- resources: one market in the middle, everyone's plants around it ---------- */
  function renderResources() {
    ui.replaceChildren(); const S = V(); const me = S.players[0];
    const seats = el('div', 't-seats'); S.players.filter(p => p.id !== 0).forEach(p => seats.appendChild(seat(p, false)));
    const mid = el('div', 't-mid'); const head = el('div', 't-head', `<b>Resources</b><span>Tap a fuel row to buy the cheapest unit for your plants.</span>`); mid.append(head, exchange());
    const you = seat(me, true); const cost = basketCost();
    const bar = commitBar(T.basket.length ? `Buy · ${cost} €` : 'Done', T.basket.length ? `${T.basket.length} ${T.basket.length === 1 ? 'unit' : 'units'} · ${me.money - cost} € left` : 'nothing selected', () => buyNow(), T.basket.length ? () => { T.basket.pop(); renderResources(); } : null);
    if (T.variant === 'focus') { const card = el('div', 't-card'); const body = el('div', 't-cbody'); body.append(mid, you); card.append(body, bar); ui.append(seats, card); }
    else { const bottom = el('div', 't-bottom'); bottom.append(you, bar); ui.append(seats, mid, bottom); }
  }
  function basketCost() { let c = 0; const t = {}; for (const b of T.basket) { const n = V().avail[b.r] - (t[b.r] || 0); c += C.E.PRICES[b.r][C.E.PRICES[b.r].length - n]; t[b.r] = (t[b.r] || 0) + 1; } return c; }
  function cart() { const c = {}; T.basket.forEach(b => c[b.r] = (c[b.r] || 0) + 1); return c; }
  async function addUnit(r, row) {
    const c2 = cart(); c2[r] = (c2[r] || 0) + 1; const v = C.validate({ type: 'BUY', cart: c2 }); const me = V().players[0];
    if (!v.ok) { const say = el('div', 't-reason', v.reason === 'not enough storage' ? `No plant of yours can store more ${r}` : v.reason); fx.appendChild(say); const [x, y] = center(row); say.style.left = x + 'px'; say.style.top = (y - 34) + 'px'; setTimeout(() => say.remove(), 1600); return; }
    const pl = me.plants.find(pl => { const q = C.E.PLANTS[pl.n]; const ok = q.type === r || (q.type === 'hybrid' && (r === 'coal' || r === 'oil')); const used = Object.values(pl.store).reduce((a, b) => a + b, 0) + T.basket.filter(b => b.n === pl.n).length; return ok && used < q.need * 2; });
    const src = row.querySelector('.tx-rack i.nx') || row; const [sx, sy] = center(src);
    T.basket.push({ r, n: pl ? pl.n : me.plants[0].n }); renderResources();
    const dst = ui.querySelector(`.t-seat.you .t-plant[data-n="${pl ? pl.n : ''}"] .t-slot.pend:last-of-type`) || ui.querySelector('.t-seat.you'); const [tx, ty] = center(dst);
    await flyFig(r, sx, sy, tx, ty, 480);
  }
  async function flyFig(r, sx, sy, tx, ty, ms) { const g = el('div', 't-fly', resIcon(r)); fx.appendChild(g); await tween(D.reduced ? 0 : ms, k => { g.style.transform = `translate(${lerp(sx, tx, k)}px,${lerp(sy, ty, k) - Math.sin(Math.PI * k) * 90}px) scale(${1 + .3 * Math.sin(Math.PI * k)})`; }, { ease: 'inout' }); g.remove(); }
  async function buyNow() {
    const r = await C.human({ type: 'BUY', cart: cart() }).catch(e => ({ ok: false, reason: e.message })); T.basket = []; renderResources();
  }
  /* rivals buy slowly from the same exchange: each unit flies from the centre to that company's plant, then a pause */
  T.rivalsBuy = async () => {
    const AI = createAI(C.E); C.hud = null;
    for (let g = 0; g < 6 && C.ES.fsm === 'PHASE_3_BUY_RESOURCES'; g++) {
      const pid = C.E.actor(C.ES); const a = AI.decide(C.ES, pid); const seatEl = ui.querySelector(`.t-seat[data-pid="${pid}"]`); seatEl && seatEl.classList.add('acting');
      const say = seatEl && seatEl.querySelector('.ts-say'); if (say) say.textContent = 'buying…'; await wait(D.reduced ? 200 : 900);
      for (const [r, k] of Object.entries(a.cart || {})) for (let i = 0; i < k; i++) {
        const row = ui.querySelector(`.tx-row[data-r="${r}"]`); const src = row.querySelector('.tx-rack i.nx') || row; const [sx, sy] = center(src);
        const q = C.ES.players[pid].plants.map(n => C.E.PLANTS[n]).find(q => q.type === r || (q.type === 'hybrid' && (r === 'coal' || r === 'oil')));
        const dst = (q && seatEl && seatEl.querySelector(`.t-plant[data-n="${q.n}"] .t-slot:not(.f)`)) || seatEl; const [tx, ty] = center(dst);
        src.style.visibility = 'hidden'; await flyFig(r, sx, sy, tx, ty, 700); await wait(D.reduced ? 80 : 350); }
      C.ES = C.E.apply(C.ES, a).state; const ev = C.ES; renderResources();
      const s2 = ui.querySelector(`.t-seat[data-pid="${pid}"]`); const got = Object.entries(a.cart || {}).filter(([, k]) => k); if (s2) { s2.classList.add('acting'); s2.querySelector('.ts-say').textContent = got.length ? 'bought ' + got.map(([r, k]) => `${k} ${r}`).join(', ') : 'buys nothing'; }
      await wait(D.reduced ? 300 : 1400); s2 && s2.classList.remove('acting');
      if (C.ES.seq[C.ES.seqIdx] === 0) break;
    }
  };
  /* ---------- auction: the plant in the middle, seats show bids ---------- */
  function renderAuction() {
    ui.replaceChildren(); const S = V(); const me = S.players[0]; const seats = el('div', 't-seats'); S.players.filter(p => p.id !== 0).forEach(p => seats.appendChild(seat(p, false)));
    const mid = el('div', 't-mid'); mid.appendChild(el('div', 't-head', `<b>Auction</b><span>Pick a plant to put it up for auction.</span>`));
    const row = el('div', 't-market'); S.plantMarket.current.forEach(n => { const d = el('button', 't-mk'); d.innerHTML = plantCard({ n, store: {} }, 'lg') + `<span class="t-min">from <b class="num">${C.minBid(n)} €</b></span>`; d.onclick = () => openBid(n); row.appendChild(d); });
    const fut = el('div', 't-future', `<span class="lbl">Coming next</span>${S.plantMarket.future.map(n => `<span class="t-fu num">${n}</span>`).join('')}`); mid.append(row, fut);
    const you = seat(me, true); const bar = commitBar('Pass this round', `${me.money} € to spend`, () => {});
    if (T.variant === 'focus') { const card = el('div', 't-card'); const body = el('div', 't-cbody'); body.append(mid, you); card.append(body, bar); ui.append(seats, card); }
    else { const bottom = el('div', 't-bottom'); bottom.append(you, bar); ui.append(seats, mid, bottom); }
  }
  function openBid(n) {
    const me = V().players[0]; let bid = C.minBid(n); const mid = ui.querySelector('.t-mid'); const q = C.E.PLANTS[n];
    mid.innerHTML = `<div class="t-head"><b>Plant ${n}</b><span>${q.need ? q.need + ' ' + fuelList(q).join('/') : 'no fuel'} → ${q.cities} cities</span></div><div class="t-bid">${plantCard({ n, store: {} }, 'xl')}
      <div class="tb-c"><span class="lbl">Your bid</span><b class="tb-v num">${bid} €</b><div class="tb-b"><button class="t-btn" data-d="-1">−1</button><button class="t-btn" data-d="1">+1</button><button class="t-btn" data-d="5">+5</button></div><small>You keep <b class="num tb-k">${me.money - bid} €</b></small></div></div>`;
    const upd = () => { mid.querySelector('.tb-v').textContent = bid + ' €'; mid.querySelector('.tb-k').textContent = (me.money - bid) + ' €'; };
    mid.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { bid = Math.max(C.minBid(n), Math.min(me.money, bid + +b.dataset.d)); upd(); });
    const bar = ui.querySelector('.t-commit'); bar.replaceWith(commitBar(`Bid ${bid} €`, 'rivals answer one by one', () => {}));
  }
  /* ---------- build: map-first — large price pins on the map ---------- */
  function renderBuild() {
    ui.replaceChildren(); const S = V(); const me = S.players[0]; dim.style.opacity = 0;
    const seats = el('div', 't-seats slim'); S.players.filter(p => p.id !== 0).forEach(p => { const s = el('div', 't-chip'); s.innerHTML = `${emblem(p.co)}<b class="ell">${p.name}</b><span class="num">${p.cities.length} cities · ${p.money} €</span>`; seats.appendChild(s); });
    const pins = el('div', 't-pins'); const opts = [];
    for (const c of Object.keys(CITY)) { const q = C.quote(c, T.plan.map(p => p.city)); if (q && !T.plan.some(p => p.city === c) && S.regions.includes(CITY[c].reg)) opts.push(q); }
    opts.sort((a, b) => a.total - b.total); const spent = T.plan.reduce((a, b) => a + b.total, 0);
    opts.slice(0, 7).forEach((q, i) => { const pin = el('button', 't-pin' + (q.total + spent > me.money ? ' no' : '') + (T.preview === q.city ? ' pv' : '')); pin.dataset.city = q.city; pin.innerHTML = `<b class="num">${q.total} €</b><span>${CITY[q.city].name}</span>`;
      pin.onclick = () => { if (T.preview === q.city && q.total + spent <= me.money) { T.plan.push(q); T.preview = null; } else T.preview = q.city; renderBuild(); }; pins.appendChild(pin); });
    const bar = commitBar(T.plan.length ? `Build ${T.plan.length} · ${spent} €` : 'Done', T.plan.length ? T.plan.map(p => CITY[p.city].name).join(' + ') : 'tap a price on the map', () => {}, T.plan.length ? () => { T.plan.pop(); renderBuild(); } : null);
    const you = el('div', 't-youslim', `${emblem(me.co, 'l')}<div><b>You · ${me.cities.length} ${me.cities.length === 1 ? 'city' : 'cities'}</b><span class="num">${me.money - spent} € left</span></div>`);
    const bottom = el('div', 't-bottom slim'); bottom.append(you, bar); ui.append(seats, pins, bottom);
    // ghosts for planned + previewed routes
    (T.ghosts || []).forEach(i => R.remove(i)); T.ghosts = []; const P = S.players[0];
    for (const q of [...T.plan, ...(T.preview ? [opts.find(x => x.city === T.preview)] : [])]) { if (!q) continue; for (let i = 0; i < q.path.length - 1; i++) T.ghosts.push(...W.addLink(P, W.linkGeom(q.path[i], q.path[i + 1], 0, 1), { alpha: T.plan.includes(q) ? .7 : .45 })); T.ghosts.push(W.glowCity(q.city, '#F26A1B', .5, 1.1)); }
    R.invalidate(); placePins();
  }
  function placePins() { ui.querySelectorAll('.t-pin').forEach(p => { const q = R.project(W.cityPos(p.dataset.city)); p.style.left = q.x + 'px'; p.style.top = q.y + 'px'; }); }
  R.onFrame = () => { if (o.phase === 'build') placePins(); };
  /* ---------- power: payday in the middle ---------- */
  function renderPower() {
    ui.replaceChildren(); const S = V(); const me = S.players[0]; const seats = el('div', 't-seats'); S.players.filter(p => p.id !== 0).forEach(p => seats.appendChild(seat(p, false)));
    T.fire ??= new Set(C.Q.bestPower(C.ES, C.ES.players[0])); const pp = C.powerPlan([...T.fire]);
    const mid = el('div', 't-mid'); mid.innerHTML = `<div class="t-head"><b>Payday</b><span>Tap a plant to fire or rest it.</span></div><div class="t-pay"><div class="tpay-n"><span class="lbl">Cities supplied</span><b class="num">${pp.n} <small>of ${me.cities.length}</small></b></div><div class="tpay-i"><span class="lbl">Income</span><b class="num">${pp.inc} €</b></div></div>`;
    const you = seat(me, true); you.querySelectorAll('.t-plant').forEach(c => { c.classList.toggle('fire', T.fire.has(+c.dataset.n)); c.onclick = () => { const n = +c.dataset.n; T.fire.has(n) ? T.fire.delete(n) : T.fire.add(n); if (!C.canPower([...T.fire])) T.fire.delete(n); renderPower(); }; });
    const bar = commitBar(`Power · +${pp.inc} €`, `${pp.n} ${pp.n === 1 ? 'city' : 'cities'} supplied`, () => {});
    if (T.variant === 'focus') { const card = el('div', 't-card'); const body = el('div', 't-cbody'); body.append(mid, you); card.append(body, bar); ui.append(seats, card); }
    else { const bottom = el('div', 't-bottom'); bottom.append(you, bar); ui.append(seats, mid, bottom); }
  }
  T.render = () => { dim.style.opacity = o.phase === 'build' ? 0 : 1; if (o.phase === 'auction') renderAuction(); else if (o.phase === 'build') renderBuild(); else if (o.phase === 'power') renderPower(); else renderResources(); if (o.phase === 'gate') gate('resources'); };
  T.gate = gate; T.render();
  T.destroy = () => { R.destroy(); root.remove(); };
  return T;
}
