/* GM2 studio — game controller: phase interactions on top of the canonical state.
   Prototype logic only (Phase 3 replaces it with the pure rules engine); rule maths uses state.js helpers. */
import { RES, plant, accepts, stored, capacity, unitPrice, buyCost, connectCost, slotCost, owners, CITY, DE, COMPANIES, income, networkLinks, rng, ADJ } from './state.js';
import { el, plantCard, room, marketLedger, exchangeBoard, rivalRail, rivalsBar, rivalsBoard, shortfall, capacityOf, readyCities, phasePlate, turnPlate, moneyPlate, emblem, resIcon, ICONS, LAMP } from './hud.js';
import { tween, D, ease, SPRING, cue, lerp, wait, rollNumber, deltaChip, skipAll } from './director.js';
import { M4, hex } from './gl.js';
import { createAuctionView } from './auction.js';

export function createGame(env) {
  /* env: {root, fx, labels, R, W, cam, slots:{phase,turn,rivals,mat,decision,commit,since}, opts:{compactRivals, matLayout, largeMarket}, onLayout} */
  const G = { S: env.S, phase: env.S.phase, env, listeners: [] };
  const ENG = env.engine || null; G.eng = ENG;
  const myId = () => ENG ? ENG.me() : 0;
  const me = () => G.S.players[myId()];
  const $ = (sel) => env.root.querySelector(sel);
  const fx = env.fx;
  const rel = (r) => { const b = env.root.getBoundingClientRect(); const sc = b.width / env.root.offsetWidth; return { x: (r.left - b.left) / sc, y: (r.top - b.top) / sc, w: r.width / sc, h: r.height / sc, sc }; };
  const center = (e) => { const q = rel(e.getBoundingClientRect()); return [q.x + q.w / 2, q.y + q.h / 2]; };
  const clientToLocal = (cx, cy) => { const b = env.root.getBoundingClientRect(); const sc = b.width / env.root.offsetWidth; return [(cx - b.left) / sc, (cy - b.top) / sc]; };

  /* ================= RESOURCES ================= */
  const RS = G.res = { basket: [], held: null };
  const taken = () => { const t = {}; RS.basket.forEach(b => t[b.r] = (t[b.r] || 0) + 1); return t; };
  const basketCost = () => { let c = 0; const t = {}; for (const b of RS.basket) { c += unitPrice(G.S, b.r, t[b.r] || 0); t[b.r] = (t[b.r] || 0) + 1; } return c; };
  const pendingOn = (i) => RS.basket.filter(b => b.pi === i).length;
  const freeRoom = (r) => me().plants.reduce((a, pl, i) => a + Math.max(0, room(pl, r, pendingOn(i))), 0);
  function bestPlant(r) { // plant that needs it most: largest unmet need first, then most room
    let best = -1, score = -1; me().plants.forEach((pl, i) => { const rm = room(pl, r, pendingOn(i)); if (rm <= 0) return; const p = plant(pl.n); const have = stored(pl) + pendingOn(i); const s = (have < p.need ? 100 : 0) + rm - (p.type === 'hybrid' ? 5 : 0); if (s > score) { score = s; best = i; } }); return best;
  }
  const canSt = (st) => st === 'can' || st === 'next can';
  const status = (r, k) => {
    const t = taken(); const price = unitPrice(G.S, r, (t[r] || 0)); if (price == null) return null;
    let cost = basketCost(); for (let j = 0; j <= k; j++) { const p = unitPrice(G.S, r, (t[r] || 0) + j); if (p == null) return 'cant-money'; cost += p; }
    if (k >= freeRoom(r)) return 'cant-store'; if (cost > me().money) return 'cant-money'; return k === 0 ? 'next can' : 'can';
  };
  const why = (r) => {
    const anyAccept = me().plants.some(pl => accepts(plant(pl.n), r)); if (!anyAccept) return { text: 'not used', long: `None of your plants burn ${r}`, bad: false };
    const fr = freeRoom(r); if (fr === 0) return { text: 'storage full', long: `No storage left for ${r}`, bad: true };
    let n = 0; while (canSt(status(r, n))) n++;
    if (n === 0) return { text: 'too dear', long: `Not enough money for ${r}`, bad: true };
    return { text: `room ${fr} · buy ${n}` };
  };
  function renderResources() {
    const S = G.S, P = me(); const cost = basketCost(); const t = taken();
    const demand = (r) => G.S.players.filter(p => !p.human && !G.S.done.includes(p.id)).map(p => { const sf = shortfall(p); return [p, sf[r] + ((r === 'coal' || r === 'oil') ? sf.hybrid : 0)]; }).filter(([, v]) => v > 0);
    const ctx = { taken: t, status, why, demand };
    const mk = exchangeBoard(S, ctx); if (env.opts.largeMarket) mk.classList.add('large'); env.slots.decision.replaceChildren(mk);
    renderMat(); renderCommitRes(cost);
    mk.querySelectorAll('.track').forEach(tr => bindTrack(tr));
  }
  function renderMat(o = {}) {
    const P = me(); const wrap = el('div', 'mat'); const mp = moneyPlate(P, o.after ?? (G.phase === 'resources' ? P.money - basketCost() : null));
    const cap = capacityOf(P), rc = readyCities(P);
    const ins = el('div', 'instr'); ins.appendChild(mp);
    ins.insertAdjacentHTML('beforeend', `<div class="gauges"><span class="gg" title="Cities your plants can power"><span class="lbl">Cap</span><b class="num">${cap}</b></span><span class="gg" title="Cities you own"><span class="lbl">Cities</span><b class="num">${P.cities.length}</b></span><span class="gg${rc < Math.min(cap, P.cities.length) ? ' warn' : ''}" title="Cities you can power with fuel in storage"><span class="lbl">Ready</span><b class="num">${rc}</b></span></div>`);
    wrap.appendChild(ins);
    const row = el('div', 'plants');
    P.plants.forEach((pl, i) => { const c = plantCard(pl.n, pl, { basket: G.phase === 'resources' ? RS.basket.filter(b => b.pi === i).map(b => b.r) : [], small: o.small });
      c.dataset.pi = i; if (G.phase === 'power' && G.pow.fire.has(i)) c.classList.add('fire'); row.appendChild(c); });
    wrap.appendChild(row); env.slots.mat.replaceChildren(wrap);
    if (G.phase === 'resources') row.querySelectorAll('.slot[data-pending]').forEach(s => { s.setAttribute('role', 'button'); s.setAttribute('aria-label', 'Return this unit'); s.addEventListener('pointerup', (e) => { e.stopPropagation(); const pi = +s.closest('.plant').dataset.pi; const r = s.dataset.r; const k = RS.basket.findLastIndex(b => b.pi === pi && b.r === r); if (k >= 0) undoRes(k, s); }); });
    if (G.phase === 'power') row.querySelectorAll('.plant').forEach(c => c.addEventListener('click', () => togglePower(+c.dataset.pi)));
  }
  function renderCommitRes(cost) {
    const P = me(); const box = el('div', 'commit');
    const sum = el('div', 'sum', `<span class="lbl">Basket</span><b class="num">${cost} €</b><span>${RS.basket.length ? RS.basket.length + (RS.basket.length === 1 ? ' unit' : ' units') : 'drag or tap to add'}</span>`);
    const undo = el('button', 'btn ghost', ICONS.undo); undo.setAttribute('aria-label', 'Undo last'); undo.disabled = !RS.basket.length; undo.onclick = () => RS.basket.length && undoRes(RS.basket.length - 1);
    const buy = el('button', 'btn act', RS.basket.length ? `Buy · ${cost} €` : 'Done'); buy.onclick = () => commitRes();
    box.append(sum, undo, buy); if (env.slots.needs) { env.slots.needs.replaceChildren(needsCard()); env.slots.commit.replaceChildren(box); } else env.slots.commit.replaceChildren(needsCard(), box);
  }
  /* "in command": what you still need to power every city you own, counting the basket */
  function needsCard() {
    const P = me(); const short = {}; let any = false;
    P.plants.forEach((pl, i) => { const p = plant(pl.n); if (!p.need) return; const have = stored(pl) + pendingOn(i); if (have < p.need) { const k = p.type === 'hybrid' ? 'coal/oil' : p.type; short[k] = (short[k] || 0) + p.need - have; any = true; } });
    const cap = P.plants.reduce((a, pl) => a + plant(pl.n).cities, 0); const n = Math.min(cap, P.cities.length);
    const c = el('div', 'card needs');
    c.innerHTML = `<span class="lbl">To power ${n} of ${P.cities.length} cities</span>` + (any ? Object.entries(short).map(([k, v]) => `<span class="nr">${v}× ${k.split('/').map(r => resIcon(r)).join('/')} <span>${k}</span></span>`).join('') : `<span class="nr ok">${ICONS.check.replace('<svg', '<svg width="18" height="18"')} fuel complete</span>`);
    return c;
  }
  function firstCell(r) { const tr = env.slots.decision.querySelector(`.track[data-r="${r}"]`); return tr && tr.querySelector('.cell.next, .cell.can, .cell.cant-money, .cell.cant-store'); }
  function bindTrack(tr) {
    const r = tr.dataset.r;
    tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapAdd(r); } if (e.key === 'Backspace' && RS.basket.length) undoRes(RS.basket.length - 1); });
    tr.addEventListener('pointerdown', e => {
      e.preventDefault(); const st = status(r, 0);
      const cell = firstCell(r); if (!cell) return;
      if (!canSt(st)) { const [x, y] = center(cell); const w = why(r); reason(x, y - 14, w.long || w.text || 'not available'); nudge(cell); return; }
      startDrag(e, r, cell);
    });
  }
  function nudge(n) { const s = n.style; tween(D.reduced ? 0 : 260, k => { s.transform = `translateX(${Math.sin(k * Math.PI * 4) * 4 * (1 - k)}px)`; }, { ease: 'linear' }).then(() => s.transform = ''); }
  function reason(x, y, text) { const c = el('div', 'reason', text); c.style.left = x + 'px'; c.style.top = y + 'px'; fx.appendChild(c); tween(D.reduced ? 900 : 1400, k => { c.style.opacity = k > .75 ? 1 - (k - .75) * 4 : 1; }).then(() => c.remove()); }
  function ghost(r) { const g = el('div', 'ghost-fig', `<div class="shadow"></div>${resIcon(r)}`); fx.appendChild(g); return g; }
  function markTargets(r, on) {
    env.slots.mat.querySelectorAll('.plant').forEach(c => { c.classList.remove('drop-ok', 'drop-no', 'hot'); delete c.dataset.why; if (!on) return; const i = +c.dataset.pi; const pl = me().plants[i]; const rm = room(pl, r, pendingOn(i));
      if (rm > 0) { c.classList.add('drop-ok'); const s = c.querySelector('.slot:not(.full)'); s && s.classList.add('ok'); } else { c.classList.add('drop-no'); c.dataset.why = accepts(plant(pl.n), r) ? 'Full' : (plant(pl.n).type === 'hybrid' ? 'Coal / oil only' : plant(pl.n).type === 'eco' ? 'Needs no fuel' : 'Burns ' + plant(pl.n).type); } });
  }
  function plantAt(cx, cy) { const n = document.elementsFromPoint(cx, cy).find(q => q.classList && q.classList.contains('plant') && env.slots.mat.contains(q)); return n || null; }
  function startDrag(e, r, cell) {
    const pid = e.pointerId; const start = clientToLocal(e.clientX, e.clientY); const [cx, cy] = center(cell);
    const g = ghost(r); const st = { x: cx, y: cy, vx: 0, vy: 0, tx: cx, ty: cy, lift: 0, live: true, moved: false };
    cell.style.visibility = 'hidden'; markTargets(r, true); cue('res.pick', r);
    // immediate (same frame) acknowledgement
    const paint = () => { const tilt = Math.max(-18, Math.min(18, st.vx * .9)); g.style.transform = `translate(${st.x}px,${st.y}px) scale(${1 + .18 * st.lift}) rotate(${tilt}deg)`; g.firstChild.style.transform = `translate(${4 + 8 * st.lift}px,${4 + 10 * st.lift}px) scale(${1 + .4 * st.lift})`; g.firstChild.style.opacity = .35 + .25 * st.lift; };
    paint();
    let holdTimer = setTimeout(() => { if (!st.moved) { st.live = false; g.remove(); cell.style.visibility = ''; markTargets(r, false); scoop(r, pid); } }, 380);
    const lt0 = performance.now();
    const loop = () => { if (!st.live) return; const k = 520, d = 2 * Math.sqrt(k) * .78, dt = 1 / 60; // spring follow: slight inertia, no float
      const ax = (st.tx - st.x) * k - st.vx * d, ay = (st.ty - st.y) * k - st.vy * d; st.vx += ax * dt; st.vy += ay * dt; st.x += st.vx * dt; st.y += st.vy * dt;
      st.lift = Math.min(1, (performance.now() - lt0) / 140); paint(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    let hot = null;
    const move = (ev) => { if (ev.pointerId !== pid) return; const [x, y] = clientToLocal(ev.clientX, ev.clientY); if (Math.hypot(x - start[0], y - start[1]) > 6) { st.moved = true; clearTimeout(holdTimer); }
      st.tx = x; st.ty = y - 22; const pc = plantAt(ev.clientX, ev.clientY); if (pc !== hot) { hot && hot.classList.remove('hot'); hot = pc && pc.classList.contains('drop-ok') ? pc : null; hot && hot.classList.add('hot'); } };
    const up = (ev) => { if (ev.pointerId !== pid) return; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); clearTimeout(holdTimer);
      if (!st.live) return; st.live = false; const pc = plantAt(ev.clientX, ev.clientY);
      if (!st.moved) { g.remove(); cell.style.visibility = ''; markTargets(r, false); tapAdd(r); return; }
      if (pc && pc.classList.contains('drop-ok')) { const pi = +pc.dataset.pi; dropInto(g, st, r, pi, pc); }
      else { if (pc) { const [x, y] = center(pc); reason(x, y - 40, pc.dataset.why || 'Can’t store it'); }
        const [hx, hy] = center(cell); flyBack(g, st, hx, hy).then(() => { cell.style.visibility = ''; }); markTargets(r, false); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  function landSlot(pc) { const s = pc.querySelector('.slot:not(.full)'); return s ? center(s) : center(pc); }
  async function dropInto(g, st, r, pi, pc) {
    const [tx, ty] = landSlot(pc); const x0 = st.x, y0 = st.y; cue('res.drop', r);
    await tween(D.reduced ? 0 : 220, (k) => { const x = lerp(x0, tx, k), y = lerp(y0, ty, k); g.style.transform = `translate(${x}px,${y}px) scale(${1.18 - .18 * k}) rotate(0deg)`; g.firstChild.style.opacity = .6 * (1 - k); }, { spring: SPRING.heavy });
    g.remove(); RS.basket.push({ r, pi }); markTargets(r, false); afterBasket(pi, true);
  }
  function flyBack(g, st, hx, hy) { const x0 = st.x, y0 = st.y; return tween(D.reduced ? 0 : 280, k => { g.style.transform = `translate(${lerp(x0, hx, k)}px,${lerp(y0, hy, k) - Math.sin(k * Math.PI) * 30}px) scale(${1.18 - .18 * k})`; }, { ease: 'out' }).then(() => g.remove()); }
  async function tapAdd(r, fast) {
    const st = status(r, 0); const cell = firstCell(r); if (!cell) return false;
    if (!canSt(st)) { const [x, y] = center(cell); const w = why(r); reason(x, y - 14, w.long || w.text); nudge(cell); return false; }
    const pi = bestPlant(r); if (pi < 0) return false; const pc = env.slots.mat.querySelector(`.plant[data-pi="${pi}"]`);
    const [sx, sy] = center(cell); const [tx, ty] = landSlot(pc); const g = ghost(r); cell.style.visibility = 'hidden'; cue('res.pick', r);
    await tween(D.reduced ? 0 : (fast ? 260 : 380), (k) => { const p = [lerp(sx, tx, k), lerp(sy, ty, k) - Math.sin(Math.PI * k) * 60]; g.style.transform = `translate(${p[0]}px,${p[1]}px) scale(${1 + Math.sin(Math.PI * k) * .2}) rotate(${(1 - k) * 12}deg)`; }, { ease: 'inout' });
    g.remove(); RS.basket.push({ r, pi }); cue('res.drop', r); afterBasket(pi, true); return true;
  }
  async function scoop(r, pid) { // tap-hold: keep adding while held
    let holding = true; const stop = (e) => { if (e.pointerId === pid) holding = false; }; addEventListener('pointerup', stop, { once: true }); addEventListener('pointercancel', stop, { once: true });
    while (holding) { const ok = await tapAdd(r, true); if (!ok) break; await wait(70); }
  }
  function afterBasket(pi, bounce) {
    const before = me().money - basketCost() + (RS.basket.length ? unitPrice(G.S, RS.basket[RS.basket.length - 1].r, taken()[RS.basket[RS.basket.length - 1].r] - 1) : 0);
    renderResources();
    const pc = env.slots.mat.querySelector(`.plant[data-pi="${pi}"]`);
    if (pc && bounce) { const s = [...pc.querySelectorAll('.slot.pending')].pop(); if (s) tween(D.reduced ? 0 : 240, k => { s.style.transform = `scale(${k})`; }, { spring: SPRING.heavy }); }
    const av = env.slots.mat.querySelector('[data-after]'); if (av) { const [x, y] = center(av); const last = RS.basket[RS.basket.length - 1]; if (last) deltaChip(fx, x, y - 8, '−' + unitPrice(G.S, last.r, taken()[last.r] - 1) + ' €', 'neg'); }
  }
  function undoRes(k, slotEl) {
    const b = RS.basket[k]; RS.basket.splice(k, 1); cue('res.undo', b.r);
    const from = slotEl ? center(slotEl) : null; renderResources();
    if (from) { const cell = firstCell(b.r); if (cell) { const g = ghost(b.r); const [tx, ty] = center(cell); cell.style.visibility = 'hidden';
      tween(D.reduced ? 0 : 300, kk => { g.style.transform = `translate(${lerp(from[0], tx, kk)}px,${lerp(from[1], ty, kk) - Math.sin(Math.PI * kk) * 40}px)`; }, { ease: 'out' }).then(() => { g.remove(); cell.style.visibility = ''; }); } }
  }
  async function commitRes() {
    if (ENG) return commitResEngine();
    if (G.busy) return; G.busy = true;
    // re-price at commit time: if the market moved, drop units from the end until it is affordable
    while (RS.basket.length && basketCost() > me().money) RS.basket.pop();
    const cost = basketCost(); const P = me(); const mpEl = env.slots.mat.querySelector('[data-money]');
    if (RS.basket.length) {
      const [mx, my] = center(mpEl); const tgt = center(env.slots.decision); cue('res.buy', cost);
      const n = Math.min(8, Math.ceil(cost / 3)); const coins = [];
      for (let i = 0; i < n; i++) { const c = el('div', 'coin'); fx.appendChild(c); coins.push(c); tween(D.reduced ? 0 : 520, k => { c.style.transform = `translate(${lerp(mx, tgt[0], k)}px,${lerp(my, tgt[1], k) - Math.sin(Math.PI * k) * 80}px)`; c.style.opacity = k > .85 ? (1 - k) * 6 : 1; }, { delay: i * 50, ease: 'inout' }).then(() => c.remove()); }
      const t = taken(); for (const r in t) G.S.avail[r] -= t[r]; G.S.lastSeen = { ...G.S.avail };
      RS.basket.forEach(b => { const pl = P.plants[b.pi]; pl.store[b.r] = (pl.store[b.r] || 0) + 1; });
      const from = P.money; P.money -= cost; RS.basket = []; rollNumber(mpEl, from, P.money, 420);
      await wait(D.reduced ? 0 : 520 + n * 50);
    }
    if (!G.S.done.includes(0)) G.S.done.push(0); renderAll(); await rivalTurns('resources'); G.busy = false; renderAll();
  }
  async function commitResEngine() {
    if (G.busy || !ENG.isHumanTurn()) return; G.busy = true;
    while (RS.basket.length && basketCost() > me().money) RS.basket.pop();
    const cart = taken(); const cost = basketCost(); const mpEl = env.slots.mat.querySelector('[data-money]');
    const v = ENG.validate({ type: 'BUY', cart }); if (!v.ok) { const [x, y] = center(env.slots.commit); reason(x, y - 20, v.reason); G.busy = false; return; }
    if (RS.basket.length && mpEl) { const [mx, my] = center(mpEl); const tgt = center(env.slots.decision); cue('res.buy', cost); const n = Math.min(8, Math.ceil(cost / 3));
      for (let i = 0; i < n; i++) { const c = el('div', 'coin'); fx.appendChild(c); tween(D.reduced ? 0 : 520, k => { c.style.transform = `translate(${lerp(mx, tgt[0], k)}px,${lerp(my, tgt[1], k) - Math.sin(Math.PI * k) * 80}px)`; c.style.opacity = k > .85 ? (1 - k) * 6 : 1; }, { delay: i * 50, ease: 'inout' }).then(() => c.remove()); }
      await wait(D.reduced ? 0 : 520 + n * 50); }
    RS.basket = []; G.busy = false; await ENG.human({ type: 'BUY', cart });
  }
  /* rivals buy at a readable pace; the chip pulses and the market changes visibly */
  async function rivalTurns(phase) {
    const order = G.S.buyOrder.filter(id => !G.S.done.includes(id));
    for (const id of order) {
      G.S.active = id; G.S.acting = id; renderAll(); cue('rival.turn', id); await wait(D.reduced ? 200 : 600);
      const p = G.S.players[id]; const buys = [];
      for (const pl of p.plants) { const q = plant(pl.n); if (!q.need) continue; const r = q.type === 'hybrid' ? (unitPrice(G.S, 'coal', 0) ?? 99) <= (unitPrice(G.S, 'oil', 0) ?? 99) ? 'coal' : 'oil' : q.type;
        const want = q.need - stored(pl);
        for (let k = 0; k < want; k++) { const pr = unitPrice(G.S, r, 0); if (pr == null || pr > p.money) break;
          // the figure leaves the rack and lands in this rival's plant slot
          const cell = firstCell(r); const mat = env.slots.rivals.querySelector(`.rmat[data-pid="${id}"] .rmp[data-n="${pl.n}"] .rs:not(.f)`) || env.slots.rivals.querySelector(`[data-pid="${id}"]`);
          if (cell && mat && !D.reduced && D.speed !== 0) { const [sx, sy] = center(cell); const [tx, ty] = center(mat); const g = ghost(r); cell.style.visibility = 'hidden';
            await tween(480, kk => { g.style.transform = `translate(${lerp(sx, tx, kk)}px,${lerp(sy, ty, kk) - Math.sin(Math.PI * kk) * 90}px) scale(${1 + .25 * Math.sin(Math.PI * kk) - .35 * kk})`; }, { ease: 'inout' }); g.remove(); }
          p.money -= pr; G.S.avail[r]--; pl.store[r] = (pl.store[r] || 0) + 1; buys.push([r, pr]); cue('rival.buy', { id, r, pr });
          renderAll(); const cm = env.slots.rivals.querySelector(`.rmat[data-pid="${id}"] .rm-cash`); if (cm) { const [x, y] = center(cm); deltaChip(fx, x, y + 18, '−' + pr + ' €', 'neg'); }
          await wait(D.reduced ? 60 : 140); }
      }
      G.S.done.push(id); const total = buys.reduce((a, b) => a + b[1], 0);
      const kinds = [...new Set(buys.map(b => b[0]))].map(r => `${buys.filter(b => b[0] === r).length} ${r}`).join(', ');
      G.S.since.push({ pid: id, text: buys.length ? `bought ${kinds} · ${total} €` : 'bought nothing' });
      G.S.acting = null; renderAll(); await wait(D.reduced ? 150 : 450);
    }
    G.S.active = 0; renderAll();
  }

  /* ================= AUCTION ================= */
  const AU = G.auc = { sel: null, bid: 0, myBid: 0, high: null, bidders: [], say: {}, state: 'choose' };
  const AV = createAuctionView(env, G);
  function renderAuction() {
    const S = G.S; const box = el('div', 'auction'); const row = el('div', 'plants'); row.setAttribute('role', 'listbox'); row.setAttribute('aria-label', 'Plant market');
    S.plantMarket.current.forEach(n => { const c = plantCard(n, null); c.tabIndex = 0; c.setAttribute('role', 'option'); if (AU.sel === n) c.classList.add('sel');
      const maxB = me().money; const can = maxB >= n; c.insertAdjacentHTML('beforeend', `<div class="pst ${can ? 'ok' : 'short'}">${can ? 'you can bid up to ' + maxB + ' €' : 'too dear for you'}</div>`);
      c.onclick = () => AU.state === 'choose' && selectPlant(n); c.onkeydown = e => (e.key === 'Enter' || e.key === ' ') && AU.state === 'choose' && selectPlant(n); row.appendChild(c); });
    const fut = el('div', 'plants future'); S.plantMarket.future.forEach(n => { const c = plantCard(n, null, { small: true }); c.style.opacity = .6; fut.appendChild(c); });
    const lab = el('div', 'lbl', 'Future market'); box.append(row, lab, fut); env.slots.decision.replaceChildren(box);
    renderMat({ small: !env.opts.desk, after: AU.sel ? me().money - AU.myBid : null }); renderBid();
  }
  function renderBid() {
    const box = el('div', 'card bid'); const S = G.S;
    if (!AU.sel) { const P = me(); const fuel = P.plants.reduce((a, pl) => { const q = plant(pl.n); if (!q.need) return a; const r = q.type === 'hybrid' ? 'coal' : q.type; let t = 0; for (let k = 0; k < q.need; k++) t += unitPrice(G.S, r, k) || 0; return a + t; }, 0);
      const keep = Math.min(P.money, fuel + 10); const safe = Math.max(0, P.money - keep); const weak = P.plants.length >= 3 ? P.plants.reduce((a, pl) => plant(pl.n).cities < plant(a.n).cities ? pl : a) : null;
      box.classList.add('idle'); box.innerHTML = `<div class="lim"><div class="lim-row"><span class="lbl">Cash</span><b class="num">${P.money} €</b></div><div class="lim-row"><span class="lbl">Keep for fuel &amp; 1 city</span><b class="num">${keep} €</b></div>
        <div class="lim-bar"><i style="width:${P.money ? safe / P.money * 100 : 0}%"></i></div><div class="lim-row big"><span class="lbl">Safe max bid</span><b class="num">${safe} €</b></div>
        ${weak ? `<div class="lim-note">Winning means scrapping plant <b>${weak.n}</b> (${plant(weak.n).cities} cities)</div>` : ''}</div><div class="lim-hint">Tap a plant to put it up for auction</div>`;
      const pass = el('button', 'btn', 'Pass this round'); pass.onclick = () => { if (ENG) return passBidEngine(); AU.state = 'done'; renderAuction(); }; pass.disabled = !!ENG && !ENG.isHumanTurn(); box.appendChild(pass); env.slots.commit.replaceChildren(box); return; }
    const mine = AU.state === 'mine'; const min = AU.high == null ? AU.sel : AU.bid + 1; const canAfford = me().money >= min;
    box.innerHTML = `<div class="cur"><span class="lbl">${mine ? (canAfford ? 'Your bid' : 'Too rich for you') : 'Waiting…'}</span><span class="v num" data-bid>${AU.myBid} €</span></div>
      <div class="stack" data-stack aria-label="Drag up to raise your bid" role="slider" aria-valuenow="${AU.myBid}" tabindex="0"><div class="chips"></div><span class="hint">Push chips up</span></div><div class="quick"></div>`;
    const q = box.querySelector('.quick'); [1, 2, 5].forEach(d => { const b = el('button', 'btn', '+' + d); b.disabled = !mine || AU.myBid + d > me().money; b.onclick = () => setMyBid(Math.max(AU.myBid, min) + d - (AU.myBid >= min && AU.myBid > min - 1 && AU.myBid !== min ? 0 : 0)); q.appendChild(b); });
    const act = el('div', 'commit'); const pass = el('button', 'btn', 'Pass'); pass.disabled = !mine || AU.high === 0;
    const go = el('button', 'btn act', `Bid ${AU.myBid} €`); go.disabled = !mine || AU.myBid < min || AU.myBid > me().money;
    pass.onclick = () => passBid(); go.onclick = () => placeBid(); act.append(pass, go); box.appendChild(act);
    env.slots.commit.replaceChildren(box); drawChips(); bindStack(box.querySelector('[data-stack]'));
  }
  function drawChips() { const ch = env.slots.commit.querySelector('.chips'); if (!ch) return; const n = Math.min(8, Math.max(1, Math.round((AU.myBid - (AU.sel || 0)) / 2) + 1)); ch.innerHTML = Array.from({ length: n }, (_, i) => `<div class="chip" style="bottom:${i * 5}px"></div>`).join(''); }
  function bindStack(st) {
    if (!st) return; let y0 = null, b0 = 0; const step = 18;
    st.addEventListener('keydown', e => { if (e.key === 'ArrowUp') { setMyBid(AU.myBid + 1); e.preventDefault(); } if (e.key === 'ArrowDown') { setMyBid(AU.myBid - 1); e.preventDefault(); } if (e.key === 'Enter') placeBid(); });
    st.addEventListener('pointerdown', e => { if (AU.state !== 'mine') return; y0 = e.clientY; b0 = AU.myBid; st.setPointerCapture(e.pointerId); st.querySelector('.chips').style.transform = 'translateY(-4px)'; });
    st.addEventListener('pointermove', e => { if (y0 == null) return; const d = Math.round((y0 - e.clientY) / step); setMyBid(b0 + d); st.querySelector('.chips').style.transform = `translate(${Math.max(-6, Math.min(40, (y0 - e.clientY) * .3))}px,${-Math.max(0, Math.min(18, (y0 - e.clientY) * .15))}px)`; });
    const up = () => { if (y0 == null) return; y0 = null; tween(D.reduced ? 0 : 220, k => { st.querySelector('.chips').style.transform = `translateY(${-4 * (1 - k)}px)`; }, { spring: SPRING.light }); };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  }
  function setMyBid(v) { const min = AU.high == null ? AU.sel : AU.bid + 1; v = Math.max(min, Math.min(me().money, v)); if (v === AU.myBid) return; AU.myBid = v; const b = env.slots.commit.querySelector('[data-bid]'); if (b) { b.textContent = v + ' €'; tween(D.reduced ? 0 : 140, k => { b.style.transform = `scale(${1 + .12 * Math.sin(Math.PI * k)})`; }); }
    const go = env.slots.commit.querySelector('.btn.act'); if (go) { go.textContent = `Bid ${v} €`; go.disabled = v > me().money || v < min; } env.slots.commit.querySelectorAll('.quick .btn').forEach((qb, i) => qb.disabled = AU.state !== 'mine' || v + [1, 2, 5][i] > me().money); drawChips(); cue('auction.tick', v);
    AV.heat(v); const mpa = env.slots.mat.querySelector('[data-after]'); if (mpa) mpa.innerHTML = `→ <b class="num">${me().money - v} €</b>`; }
  async function selectPlant(n) {
    if (G.busy) return; if (me().money < n) { const c = env.slots.decision.querySelector(`.plant[data-n="${n}"]`); if (c) { const [x, y] = center(c); reason(x, y - 70, `You need ${n} € to open it`); } return; }
    AU.sel = n; AU.bid = 0; AU.myBid = n; AU.high = null; AU.out = []; AU.say = {}; AU.state = 'mine';
    AU.bidders = G.S.order.filter(id => (G.S.players[id].money >= n && !G.S.done.includes(id)) || id === myId());
    renderAuction(); await AV.open(n); AV.heat(n);
  }
  async function placeBid() {
    if (ENG) return placeBidEngine();
    if (AU.state !== 'mine' || G.busy) return; const min = AU.high == null ? AU.sel : AU.bid + 1; if (AU.myBid < min || AU.myBid > me().money) return;
    G.busy = true; const prev = AU.high == null ? null : AU.bid; AU.bid = AU.myBid; AU.high = 0; AU.state = 'rivals'; cue('auction.bid', AU.bid); renderBid();
    await AV.raise(0, AU.bid, prev); G.busy = false; await rivalsRespond();
  }
  async function passBid() { if (ENG) return passBidEngine(); if (AU.state !== 'mine' || G.busy || AU.high === 0) return; AU.out.push(0); AU.state = 'rivals'; AV.fold(0); renderBid(); await rivalsRespond(); }
  async function placeBidEngine() {
    if (AU.state !== 'mine' || G.busy || !ENG.isHumanTurn()) return; const min = AU.high == null ? ENG.minBid(AU.sel) : AU.bid + 1; if (AU.myBid < min || AU.myBid > me().money) return;
    const opening = ENG.ES.fsm === 'PHASE_2_SELECT_PLANT'; const a = opening ? { type: 'OPEN', plant: AU.sel, bid: AU.myBid } : { type: 'RAISE', bid: AU.myBid };
    const v = ENG.validate(a); if (!v.ok) { const [x, y] = center(env.slots.commit); reason(x, y - 20, v.reason); return; }
    G.busy = true; const prev = AU.high == null ? null : AU.bid; AU.bid = AU.myBid; AU.high = myId(); AU.state = 'rivals'; cue('auction.bid', AU.bid); renderBid();
    await AV.raise(myId(), AU.bid, prev); G.busy = false; await ENG.human(a);
  }
  async function passBidEngine() {
    if (G.busy || !ENG.isHumanTurn()) return;
    if (ENG.ES.fsm === 'PHASE_2_SELECT_PLANT') { if (AU.sel != null) { AV.close(); AU.sel = null; AU.state = 'choose'; renderAll(); return; } // cancel a selection that was never opened
      const v = ENG.validate({ type: 'PASS' }); if (!v.ok) { const [x, y] = center(env.slots.commit); reason(x, y - 20, v.reason); return; } await ENG.human({ type: 'PASS' }); return; }
    if (ENG.ES.fsm === 'PHASE_2_BIDDING') { AU.out.push(myId()); AU.state = 'rivals'; AV.fold(myId()); renderBid(); await ENG.human({ type: 'DROP' }); }
  }
  async function rivalsRespond() {
    G.busy = true; const R1 = rng(AU.sel * 31 + AU.bid * 7);
    for (const id of AU.bidders) { if (id === 0 || AU.out.includes(id) || AU.high === id) continue;
      const p = G.S.players[id]; await AV.thinking(id, D.reduced ? 150 : 500 + Math.floor(R1() * 700));
      const value = AU.sel + 4 + Math.floor(R1() * 9); const nb = AU.bid + 1 + (R1() < .25 ? 1 + Math.floor(R1() * 2) : 0);
      if (nb <= Math.min(value, p.money - 6)) { const prev = AU.bid; const wasMe = AU.high === 0; AU.bid = nb; AU.high = id; await AV.raise(id, nb, prev); if (wasMe) AV.outbid(); }
      else { AU.out.push(id); AV.fold(id); await wait(D.reduced ? 80 : 260); }
    }
    G.busy = false;
    const live = AU.bidders.filter(id => !AU.out.includes(id));
    if (live.length <= 1) { const win = live.length ? live[0] : AU.high; if (win == null) { AV.close(); AU.sel = null; AU.state = 'choose'; renderAll(); return; } if (AU.high == null) { AU.high = win; AU.bid = AU.sel; } await award(win); }
    else { AU.state = 'mine'; AU.myBid = Math.min(me().money, AU.bid + 1); if (me().money <= AU.bid) { AU.out.push(0); AV.fold(0); renderBid(); return rivalsRespond(); } renderBid(); AV.heat(AU.myBid); }
  }
  async function award(pid) {
    G.busy = true; AU.state = 'won'; const p = G.S.players[pid]; const n = AU.sel; const price = Math.min(AU.bid, p.money); cue('auction.win', { pid, n, price });
    renderBid(); await AV.sold(pid, price);
    const card = env.slots.decision.querySelector(`.plant[data-n="${n}"]`); const tgt = pid === myId() ? env.slots.mat : env.slots.rivals.querySelector(`[data-pid="${pid}"]`);
    if (card && tgt) { const a = rel(card.getBoundingClientRect()); const [tx, ty] = center(tgt); const cl = card.cloneNode(true); cl.style.position = 'absolute'; cl.style.left = a.x + 'px'; cl.style.top = a.y + 'px'; cl.style.margin = 0; cl.style.zIndex = 60; fx.appendChild(cl); card.style.visibility = 'hidden';
      await tween(D.reduced ? 0 : 160, k => { cl.style.transform = `translateY(${-10 * k}px) rotate(${-3 * k}deg)`; cl.style.boxShadow = 'var(--sh-lift)'; }, { ease: 'out' });
      await tween(D.reduced ? 0 : 560, k => { cl.style.transform = `translate(${(tx - a.x - a.w / 2) * k}px,${(ty - a.y - a.h / 2) * k - 10 - Math.sin(Math.PI * k) * 70}px) rotate(${-3 + 3 * k}deg) scale(${1 - .45 * k})`; }, { ease: 'inout' }); cl.remove(); }
    AV.close();
    const from = p.money; p.money -= price; p.plants.push({ n, store: {} }); p.plants.sort((x, y) => x.n - y.n);
    G.S.plantMarket.current = G.S.plantMarket.current.filter(q => q !== n); const nx = G.S.plantMarket.future.shift(); const all = [...G.S.plantMarket.current, nx].sort((a, b) => a - b); G.S.plantMarket.current = all.slice(0, 4); G.S.plantMarket.future = [...all.slice(4), ...G.S.plantMarket.future, 37].sort((a, b) => a - b).slice(0, 4);
    AU.sel = null; G.busy = false; renderAll(); const mp = pid === 0 ? env.slots.mat.querySelector('[data-money]') : null; if (mp) rollNumber(mp, from, p.money, 420);
    AU.state = 'choose'; if (pid === 0 && p.plants.length > 3) scrapPrompt();
  }
  function scrapPrompt() {
    const P = me(); const lim = ENG ? (ENG.ES.n === 2 ? 4 : 3) : 3; if (P.plants.length <= lim) return;
    env.slots.mat.querySelectorAll('.plant').forEach(c => { c.classList.add('drop-ok'); c.onclick = async (e) => { e.stopPropagation(); const i = +c.dataset.pi; if (ENG) { cue('auction.scrap', P.plants[i].n); await ENG.human({ type: 'DISCARD', plant: P.plants[i].n }); return; } const pl = P.plants.splice(i, 1)[0]; cue('auction.scrap', pl.n); renderAll(); }; });
    env.slots.commit.querySelectorAll('.btn').forEach(b => b.disabled = true);
    const [x, y] = center(env.slots.mat); reason(x, y - 70, `Max. ${lim} plants: tap one to scrap`);
  }

  /* ================= BUILD ================= */
  const BU = G.bld = { plan: [], ghosts: [], tags: [], tracing: null, showAll: false, preview: null, hover: null, framed: false };
  const planNet = () => [...me().cities, ...BU.plan.map(p => p.city)];
  function cityQuote(id) {
    if (ENG) { const S = G.S; if (!S.regions.includes(CITY[id].reg) || planNet().includes(id)) return null; const q = ENG.quote(id, BU.plan.map(b => b.city)); if (!q) return null;
      const spent = BU.plan.reduce((a, b) => a + b.total, 0); return { ...q, ok: q.total <= me().money - spent }; }
    const S = G.S; if (!S.regions.includes(CITY[id].reg)) return null; if (planNet().includes(id)) return null;
    const sc = slotCost(S, id); const P = { ...me(), cities: planNet() }; const tmp = { ...S, players: [P, ...S.players.slice(1)] };
    const cc = connectCost(tmp, 0, id); if (!cc) return null; const spent = BU.plan.reduce((a, b) => a + b.total, 0);
    return { city: id, link: cc.cost, slot: sc, total: sc == null ? null : cc.cost + sc, path: cc.path, ok: sc != null && cc.cost + sc <= me().money - spent };
  }
  /* ---- strategic analysis of every legal build option ---- */
  function buildOptions() {
    const S = G.S, P = me(); const owned = planNet().length; const cap = P.plants.reduce((a, q) => a + plant(q.n).cities, 0);
    const out = [];
    for (const q of DE.cities) { const Q = cityQuote(q.id); if (!Q || Q.total == null) continue;
      const k = BU.plan.length; const n = owned; const pays = n < cap; const gain = pays ? income(n + 1) - income(n) : 0;
      const riv = S.players.filter(p => !p.human).map(p => { if (p.cities.includes(q.id)) return null; const c = connectCost(S, p.id, q.id); return c && c.cost <= 10 ? { p, cost: c.cost } : null; }).filter(Boolean).sort((a, b) => a.cost - b.cost);
      const slotsLeft = S.step - owners(S, q.id).length;
      const net = [...planNet(), q.id]; const nb = (ADJ[q.id] || []).filter(([c, cost]) => !net.includes(c) && S.regions.includes(CITY[c].reg) && slotCost(S, c) != null && cost <= 10).length;
      const tags = [];
      if (riv.length && slotsLeft === 1) tags.push({ t: `Last slot · ${riv[0].p.name} ${riv[0].cost} € away`, cls: 'hot' });
      else if (riv.length) tags.push({ t: `${riv[0].p.name} is ${riv[0].cost} € away`, cls: 'warn' });
      if (nb >= 2) tags.push({ t: `Gateway · ${nb} cheap neighbours`, cls: 'good' });
      if (!pays) tags.push({ t: 'Beyond your power capacity', cls: 'muted' });
      const score = Q.total - nb * 3 - (riv.length ? 4 : 0) - (riv.length && slotsLeft === 1 ? 4 : 0) + (pays ? 0 : 12) + (Q.ok ? 0 : 100);
      out.push({ ...Q, gain, pays, riv, nb, tags, score });
    }
    out.sort((a, b) => a.score - b.score); out.forEach((o, i) => o.rank = i + 1);
    const cheapest = Math.min(...out.map(o => o.total)); out.forEach(o => { if (o.total === cheapest) o.tags.unshift({ t: 'Cheapest', cls: 'good' }); });
    return { list: out, cap, owned };
  }
  function renderBuild() {
    const spent = BU.plan.reduce((a, b) => a + b.total, 0); const P = me(); const A = buildOptions(); BU.opts = A;
    const top = A.list.filter(o => o.ok).slice(0, BU.showAll ? 12 : (env.opts.desk ? 3 : 4));
    const box = el('div', 'card buildopts');
    const lamps = Array.from({ length: Math.max(A.cap, A.owned) }, (_, i) => `<i class="lamp${i < A.owned ? ' on' : ''}${i >= A.cap ? ' over' : ''}">${LAMP}</i>`).join('');
    const free = Math.max(0, A.cap - A.owned);
    box.innerHTML = `<div class="bo-cap"><span class="lbl">Power capacity</span><span class="bo-lamps">${lamps}</span><span class="bo-capt">${free ? `<b>${free}</b> more ${free === 1 ? 'city pays' : 'cities pay'} income` : '<b>Full</b> — new cities won\'t pay until you add plants'}</span></div>
      <div class="bo-h"><span class="lbl">Your best moves</span><button class="bo-all lbl">${BU.showAll ? 'show fewer' : `all ${A.list.length} options`}</button></div>
      <div class="bo-list">${top.map(o => { const planned = BU.plan.some(b => b.city === o.city); return `<button class="bo-row${planned ? ' planned' : ''}" data-city="${o.city}">
        <span class="bo-rank num">${o.rank}</span><span class="bo-main"><span class="bo-city ell">${CITY[o.city].name}</span><span class="bo-tags">${o.tags.slice(0, 2).map(t => `<i class="${t.cls}">${t.t}</i>`).join('')}</span></span>
        <span class="bo-cost"><b class="num">${o.total} €</b><small class="num">${o.link} line + ${o.slot} slot</small></span><span class="bo-gain num ${o.pays ? '' : 'muted'}">${o.pays ? '+' + o.gain + ' €' : '±0'}<small>per round</small></span></button>`; }).join('') || '<div class="bl-empty">No affordable city left this round.</div>'}</div>`;
    env.slots.decision.replaceChildren(box);
    box.querySelector('.bo-all').onclick = () => { BU.showAll = !BU.showAll; renderBuild(); };
    box.querySelectorAll('.bo-row').forEach(b => { b.onclick = () => { const o = A.list.find(x => x.city === b.dataset.city); if (BU.plan.some(x => x.city === o.city)) return; if (BU.preview === o.city) { BU.preview = null; addPlan(o); } else { BU.preview = o.city; focusCity(o); drawGhosts(); box.querySelectorAll('.bo-row').forEach(x => x.classList.toggle('pv', x === b)); BU.tags.forEach(t => t.classList.toggle('sel', t.dataset.city === o.city)); } };
      b.onpointerenter = () => { BU.hover = b.dataset.city; drawGhosts(); }; b.onpointerleave = () => { BU.hover = null; drawGhosts(); }; });
    renderMat({ small: !env.opts.desk, after: P.money - spent });
    const c = el('div', 'commit'); const undo = el('button', 'btn ghost', ICONS.undo); undo.setAttribute('aria-label', 'Remove last city'); undo.disabled = !BU.plan.length; undo.onclick = () => { BU.plan.pop(); refreshBuild(); };
    const list = BU.plan.map(b => CITY[b.city].name).join(', ');
    const go = el('button', 'btn act', BU.plan.length ? `Build ${BU.plan.length} · ${spent} €` : 'Done'); go.onclick = () => commitBuild();
    c.append(el('div', 'sum', `<span class="lbl">Plan</span><b class="num">${spent} €</b><span class="ell sum-x">${list || 'tap a move twice'}</span>`), undo, go);
    if (env.opts.desk) { const pl = el('div', 'card baylist'); pl.innerHTML = `<div class="bl-h"><span class="lbl">Cash after</span><b class="num">${P.money - spent} €</b></div>` + (BU.plan.length ? BU.plan.map(b => `<div class="bl-i"><span class="ell">${CITY[b.city].name}</span><b class="num">${b.total} €</b></div>`).join('') : `<div class="bl-i muted">No city planned yet</div>`) + `<div class="bl-h"><span class="lbl">Cities after</span><b class="num">${P.cities.length + BU.plan.length}</b></div>`; env.slots.commit.replaceChildren(pl, c); }
    else env.slots.commit.replaceChildren(c);
    drawTags(); drawGhosts();
    if (!BU.framed && env.cam && env.W) { BU.framed = true; frameBuild(top); }
  }
  /* camera: frame your network + the frontier, close enough to read */
  function frameBuild(top) {
    const pts = [...planNet(), ...top.map(o => o.city)].map(c => env.W.cityPos(c)); if (!pts.length) return;
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[2]); const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const ext = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...zs) - Math.min(...zs)) * 1.2);
    env.cam.resetTouched(); env.cam.fly({ tx: cx, tz: cz + .6, dist: Math.max(7, Math.min(15, ext * 1.25 + 4)), pitch: .86, yaw: 0 }, 1100);
  }
  function focusCity(o) { if (!env.cam || !env.W) return; const a = env.W.cityPos(o.city); env.cam.resetTouched(); env.cam.fly({ tx: a[0], tz: a[2] + .5, dist: Math.max(6.5, Math.min(10, env.R.cam.dist)), pitch: .82, yaw: env.R.cam.yaw }, 700); }
  function refreshBuild() { renderBuild(); }
  function drawTags() {
    BU.tags.forEach(t => t.remove()); BU.tags = []; if (!env.W || G.phase !== 'build') return; const A = BU.opts || buildOptions();
    const shown = new Set(A.list.filter(o => o.ok).slice(0, BU.showAll ? 99 : 6).map(o => o.city));
    for (const o of A.list) { if (!shown.has(o.city)) continue; const t = el('button', 'ctag ok' + (o.rank <= 3 ? ' top' : ''), `<span class="b"><span class="rk num">${o.rank}</span>${o.total} €<small>${CITY[o.city].name}</small></span>`); t.dataset.city = o.city; t.dataset.cost = o.total;
      t.setAttribute('aria-label', `${CITY[o.city].name}: ${o.total} euro (${o.link} line + ${o.slot} slot), rank ${o.rank}`);
      t.onclick = (e) => { e.stopPropagation(); if (BU.preview === o.city) { BU.preview = null; addPlan(o); } else { BU.preview = o.city; drawGhosts(); BU.tags.forEach(x => x.classList.toggle('sel', x === t)); } };
      env.labels.appendChild(t); BU.tags.push(t); }
    placeLabels();
  }
  function drawGhosts() { BU.ghosts.forEach(i => env.R.remove(i)); BU.ghosts = []; if (!env.W) return;
    const pr = { co: 'kohle' }; for (const b of BU.plan) for (let i = 0; i < b.path.length - 1; i++) { const g = env.W.linkGeom(b.path[i], b.path[i + 1], 0, 1); BU.ghosts.push(...env.W.addLink({ co: 'kohle' }, g, { alpha: .55 })); }
    for (const c of [BU.preview, BU.hover]) { if (!c || !BU.opts) continue; const o = BU.opts.list.find(x => x.city === c); if (!o) continue; for (let i = 0; i < o.path.length - 1; i++) BU.ghosts.push(...env.W.addLink({ co: 'kohle' }, env.W.linkGeom(o.path[i], o.path[i + 1], 0, 1), { alpha: c === BU.preview ? .6 : .35 })); BU.ghosts.push(env.W.glowCity(c, '#F26A1B', .45, 1)); }
    if (BU.tracing && BU.tracing.q) { const q = BU.tracing.q; for (let i = 0; i < q.path.length - 1; i++) BU.ghosts.push(...env.W.addLink({ co: 'kohle' }, env.W.linkGeom(q.path[i], q.path[i + 1], 0, 1), { alpha: .4 })); }
    env.R.invalidate(); }
  function addPlan(Q) { BU.plan.push(Q); BU.preview = null; cue('build.plan', Q.city); refreshBuild(); }
  async function commitBuild() {
    if (G.busy || (ENG && !ENG.isHumanTurn())) return; G.busy = true;
    while (BU.plan.length && BU.plan.reduce((a, b) => a + b.total, 0) > me().money) BU.plan.pop();
    const P = me(); const W = env.W; const mp = env.slots.mat.querySelector('[data-money]'); const from = P.money;
    BU.tags.forEach(t => t.remove()); BU.tags = [];
    const skip = () => skipAll(); env.root.addEventListener('pointerdown', skip);
    for (const b of BU.plan) {
      cue('build.commit', b.city); BU.ghosts.forEach(i => env.R.remove(i)); BU.ghosts = [];
      if (W && env.cam) { const pts = b.path.map(c => W.cityPos(c)); const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[2], 0) / pts.length; const ext = Math.max(...pts.map(p => Math.hypot(p[0] - cx, p[2] - cz)));
        env.cam.resetTouched(); await env.cam.fly({ tx: cx, tz: cz - .35, dist: Math.max(4.8, ext * 2.4 + 3), pitch: .7, yaw: env.R.cam.yaw * .5 + .25 }, 900); }
      // the line is erected segment by segment
      const newLinks = [];
      if (W) for (let i = 0; i < b.path.length - 1; i++) { if (P.links.some(([x, y]) => (x === b.path[i] && y === b.path[i + 1]) || (y === b.path[i] && x === b.path[i + 1]))) continue; newLinks.push(await W.erectLink(P, b.path[i], b.path[i + 1])); }
      P.cities.push(b.city); P.money -= b.total; P.links = networkLinks(P.cities);
      if (W) { const cp = W.cityPos(b.city); if (env.cam) { env.cam.resetTouched(); await env.cam.fly({ tx: cp[0], tz: cp[2] - .45, dist: 3.8, pitch: .62, yaw: env.R.cam.yaw + .2 }, 700); }
        newLinks.flat().forEach(i => env.R.remove(i)); W.rebuild(G.S); await W.raiseCity(b.city);
        const pp = env.R.project(cp); deltaChip(fx, pp.x, pp.y - 40, '−' + b.total + ' €  ·  +1 city', 'neg'); await wait(D.reduced ? 0 : 450); }
      else if (mp) { const [x, y] = center(mp); deltaChip(fx, x, y - 10, '−' + b.total + ' €', 'neg'); }
    }
    env.root.removeEventListener('pointerdown', skip);
    BU.framed = false;
    const cities = BU.plan.map(b => b.city); BU.plan = []; cue('build.done'); G.busy = false;
    if (ENG) { await ENG.human({ type: 'BUILD', cities }); return; }
    if (mp) rollNumber(mp, from, P.money, 420); renderAll();
  }
  /* finger/pencil trace on the map: start on your network, release on a city */
  G.claimWorld = (e) => {
    if (G.phase !== 'build' || !env.W) return false; const hit = env.R.groundHit(e.clientX, e.clientY); if (!hit) return false;
    const near = nearestCity(hit, .38); if (!near || !planNet().includes(near)) return false;
    BU.tracing = { from: near, q: null, pid: e.pointerId }; env.R.canvas.setPointerCapture(e.pointerId); cue('build.trace');
    const move = (ev) => { if (ev.pointerId !== BU.tracing?.pid) return; const h = env.R.groundHit(ev.clientX, ev.clientY); const c = h && nearestCity(h, .45); const q = c ? cityQuote(c) : null;
      if ((q && q.city) !== (BU.tracing.q && BU.tracing.q.city)) { BU.tracing.q = q; drawGhosts(); BU.tags.forEach(t => t.classList.toggle('sel', !!q && t.dataset.city === q.city)); } };
    const up = (ev) => { if (ev.pointerId !== BU.tracing?.pid) return; env.R.canvas.removeEventListener('pointermove', move); env.R.canvas.removeEventListener('pointerup', up); const q = BU.tracing.q; BU.tracing = null;
      if (q && q.ok) addPlan(q); else { drawGhosts(); if (q) { const p = env.R.project(env.W.cityPos(q.city)); reason(p.x, p.y - 30, q.total == null ? 'No free slot' : 'Not enough money'); } } };
    env.R.canvas.addEventListener('pointermove', move); env.R.canvas.addEventListener('pointerup', up); return true;
  };
  function nearestCity(h, maxD) { let best = null, bd = maxD; for (const q of DE.cities) { const p = env.W.cityPos(q.id); const d = Math.hypot(p[0] - h[0], p[2] - h[2]); if (d < bd) { bd = d; best = q.id; } } return best; }

  /* ================= POWER (bureaucracy) ================= */
  const PW = G.pow = { fire: new Set() };
  function powerPlan() { if (ENG) { const P = me(); const nums = [...PW.fire].map(i => P.plants[i].n); const o = ENG.powerPlan(nums); return { ...o, use: [...PW.fire].map(i => [i, plant(P.plants[i].n)]) }; }
    return powerPlanLocal(); }
  function powerPlanLocal() { const P = me(); let cities = 0; const use = []; for (const i of PW.fire) { const pl = P.plants[i]; const p = plant(pl.n); cities += p.cities; use.push([i, p]); } const n = Math.min(cities, P.cities.length); return { n, inc: income(n), use }; }
  function canFire(pl) { if (ENG) return ENG.canPower([...[...PW.fire].map(i => me().plants[i].n).filter(n => n !== pl.n), pl.n]); const p = plant(pl.n); return p.need === 0 || stored(pl) >= p.need; }
  function togglePower(i) { const pl = me().plants[i]; if (!canFire(pl)) { const c = env.slots.mat.querySelector(`.plant[data-pi="${i}"]`); const [x, y] = center(c); reason(x, y - 40, 'Not enough fuel'); return; } PW.fire.has(i) ? PW.fire.delete(i) : PW.fire.add(i); cue('power.toggle', i); renderPower(); }
  function renderPower() {
    const P = me();
    if (PW.done) { const box = el('div', 'card powerbox'); box.style.padding = '8px 10px'; box.innerHTML = `<div class="lbl">Payday done</div><div class="pw-row"><span>Cities supplied</span><b class="num">${PW.done.n} / ${P.cities.length}</b></div><div class="pw-row"><span>Income received</span><b class="num">+${PW.done.inc} €</b></div><div class="pw-note">Next: the market refills and the plant market updates (Phase 3 engine).</div>`;
      env.slots.decision.replaceChildren(box); renderMat({ after: null }); const c = el('div', 'commit'); const b = el('button', 'btn act', 'Next round'); b.disabled = true; c.append(b); env.slots.commit.replaceChildren(c); return; }
    if (!PW.init) { PW.init = true; if (ENG) { const best = ENG.Q.bestPower(ENG.ES, ENG.ES.players[myId()]); P.plants.forEach((pl, i) => best.includes(pl.n) && PW.fire.add(i)); } else P.plants.forEach((pl, i) => canFire(pl) && PW.fire.add(i)); }
    const { n, inc } = powerPlan();
    const box = el('div', 'card powerbox'); box.style.padding = '8px 10px';
    const top = Math.max(P.cities.length, capacityOf(P)) + 1; const xs = Array.from({ length: top + 1 }, (_, i) => i); const maxI = income(top);
    const bars = xs.map(i => `<span class="ic${i === n ? ' cur' : ''}${i > P.cities.length ? ' beyond' : ''}${i <= n ? ' lit' : ''}" style="height:${12 + income(i) / maxI * 88}%"><em class="num">${income(i)}</em><small class="num">${i}</small></span>`).join('');
    box.innerHTML = `<div class="pw-top"><div><span class="lbl">Cities powered</span><b class="num pw-big">${n} <small>/ ${P.cities.length}</small></b></div><div><span class="lbl">Income</span><b class="num pw-big">${inc} €</b></div><div class="pw-delta"><span class="lbl">One city more</span><b class="num">${n < P.cities.length ? '+' + (income(n + 1) - inc) + ' €' : '—'}</b></div></div>
      <div class="icurve" aria-label="Income by cities powered">${bars}</div><div class="pw-note">Tap plants on the left to fire or rest them.</div>`;
    env.slots.decision.replaceChildren(box); renderMat({ after: P.money + inc });
    const c = el('div', 'commit'); const go = el('button', 'btn act', `Power ${n} · +${inc} €`); go.onclick = () => commitPower(); c.append(el('div', 'sum', `<span class="lbl">Payday</span><b class="num">+${inc} €</b><span>${PW.fire.size} plants fire</span>`), go);
    if (env.opts.desk) { const fl = el('div', 'card baylist'); fl.innerHTML = `<div class="bl-h"><span class="lbl">Fuel burned</span></div>` + P.plants.map((pl, i) => { const q = plant(pl.n); const on = PW.fire.has(i); const rl = q.type === 'hybrid' ? 'coal' : q.type;
      return `<div class="bl-i${on ? '' : ' muted'}"><span><b>${pl.n}</b> ${on ? (q.need ? Array.from({ length: q.need }, () => `<span class="bi">${resIcon(rl)}</span>`).join('') : 'free') : (canFire(pl) ? 'resting' : 'no fuel')}</span><b class="num">${on ? q.cities : 0}</b></div>`; }).join(''); env.slots.commit.replaceChildren(fl, c); }
    else env.slots.commit.replaceChildren(c);
  }
  async function commitPower() {
    if (G.busy || PW.done || (ENG && !ENG.isHumanTurn())) return; G.busy = true; const firedNums = [...PW.fire].map(i => me().plants[i].n);
    const P = me(); const { n, inc, use } = powerPlan(); const W = env.W; cue('power.start', n);
    // 1. plants burn their fuel
    for (const [i, p] of use) { const pl = P.plants[i]; let need = p.need; for (const r of ['coal', 'oil', 'garbage', 'uranium']) { const take = Math.min(need, pl.store[r] || 0); pl.store[r] = (pl.store[r] || 0) - take; need -= take; }
      const c = env.slots.mat.querySelector(`.plant[data-pi="${i}"]`); if (c) { c.querySelectorAll('.slot.full').forEach((sl, j) => { if (j < p.need) tween(D.reduced ? 0 : 300, k => { sl.style.opacity = 1 - k; sl.style.transform = `translateY(${-8 * k}px) scale(${1 - .3 * k})`; }, { delay: j * 80 }); });
        tween(D.reduced ? 0 : 420, k => { c.style.boxShadow = `var(--sh), 0 0 0 ${3 + 8 * Math.sin(Math.PI * k)}px var(--act-soft)`; }).then(() => { c.style.boxShadow = ''; }); } }
    await wait(D.reduced ? 0 : 450);
    // skip: any tap on the world fast-forwards the cinematic
    const skip = () => { D._skipPower = true; skipAll(); }; env.root.addEventListener('pointerdown', skip, { once: true });
    D._skipPower = false; const counter = el('div', 'card title-card power-count', `<div class="t num">0 / ${n}</div><div class="s">cities powered</div>`);
    if (W) {
      const R = env.R; const day = { ...R.look }; const dl = env.duskLook || null; const dusk = dl ? { ...dl, key: dl.key.map(v => v * .62), amb: dl.amb * .72, bg: dl.bg.map(v => v * .8), fog: dl.fog.map(v => v * .8) } : null; const stop = R.hold();
      // 2. blue hour falls; camera dives to the first city
      const order = []; const seen = new Set([P.cities[0]]); const q = [P.cities[0]]; const parent = {};
      while (q.length) { const c = q.shift(); order.push(c); for (const [a, b] of P.links) { const o = a === c ? b : b === c ? a : null; if (o && !seen.has(o)) { seen.add(o); parent[o] = c; q.push(o); } } }
      const lit = order.slice(0, n); const tour = !D.reduced && D.speed !== 0;
      const C0 = { ...R.cam }; const first = W.cityPos(lit[0] || P.cities[0]);
      if (env.cam) env.cam.resetTouched();
      const toDusk = dusk ? tween(D.reduced ? 0 : 1100, k => { for (const key of ['bg', 'fog', 'key', 'sky', 'ground', 'rim']) R.look[key] = day[key].map((v, j) => lerp(v, dusk[key][j], k)); R.look.amb = lerp(day.amb, dusk.amb, k); }, { ease: 'inout' }) : Promise.resolve();
      if (tour && env.cam) await Promise.all([toDusk, env.cam.fly({ tx: first[0], tz: first[2] + .9, dist: 5.2, pitch: .62, yaw: C0.yaw + .25 }, 1100)]); else await toDusk;
      env.world.appendChild(counter); const cv = counter.querySelector('.t'); tween(D.reduced ? 0 : 220, k => { counter.style.opacity = k; });
      // 3. current runs city by city along your cables; each city bursts on
      const col = COMPANIES[P.co].col; let count = 0;
      for (let i = 0; i < lit.length; i++) {
        const id = lit[i]; const from = parent[id];
        if (from && !D._skipPower) {
          const A = W.cityPos(from), B = W.cityPos(id); const its = (W.linkItems[W.linkKey(from, id)] || {})[P.id] || [];
          const orb = R.add(W.meshes.orb, M4.trs(A[0], .38, A[2], 0, 1), hex(col), [2.2, 1, 0, 0]);
          if (tour && env.cam) env.cam.fly({ tx: B[0], tz: B[2] + .9, dist: 5.4, pitch: .62, yaw: R.cam.yaw + .18 }, 520 + 0);
          await tween(D.reduced ? 0 : 520, k => { orb.m = M4.trs(lerp(A[0], B[0], k), .38 - Math.sin(Math.PI * k) * .06, lerp(A[2], B[2], k), 0, 1 + .3 * Math.sin(k * Math.PI * 6));
            its.forEach((it, j) => { const t = j / Math.max(1, its.length - 1); if (k >= t) it.ex = [Math.max(it.ex[0], 1.3), it.ex[1], 0, 0]; }); }, { ease: 'inout' });
          R.remove(orb);
        }
        cue('city.lightup', id); W.burst(id, col).then(() => W.litPool(id)); count++; cv.textContent = `${count} / ${n}`;
        tween(D.reduced ? 0 : 260, k => { cv.style.transform = `scale(${1 + .25 * Math.sin(Math.PI * k)})`; });
        await wait(D._skipPower ? 0 : (tour ? 260 : 120));
      }
      if (D._skipPower) lit.forEach(id => { const it = W.items.city[id]; if (it) it.ex = [2, it.ex[1], 0, 0]; });
      // 4. pull back over the whole grid; a glow wave runs through every cable you own
      const pts = P.cities.map(c => W.cityPos(c)); const xs = pts.map(p => p[0]), zs = pts.map(p => p[2]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2; const ext = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
      if (env.cam) { env.cam.resetTouched(); env.cam.fly({ tx: cx, tz: cz + 1, dist: Math.max(7, ext * 1.4 + 4), pitch: .9, yaw: 0 }, D._skipPower ? 0 : 1300); }
      const mine = Object.values(W.linkItems).map(o => o[P.id]).filter(Boolean).flat();
      await tween(D._skipPower || D.reduced ? 0 : 1300, k => { mine.forEach((it, j) => { const ph = (j / Math.max(1, mine.length)); it.ex = [1 + 1.2 * Math.max(0, Math.sin((k * 2 - ph) * Math.PI)), it.ex[1], 0, 0]; }); }, { ease: 'linear' });
      mine.forEach(it => it.ex = [1.1, it.ex[1], 0, 0]);
      counter.querySelector('.s').textContent = `cities powered · +${inc} €`; cue('power.finale', n);
      stop();
    }
    env.root.removeEventListener('pointerdown', skip);
    // 5. income lands as counted coins
    const mp = env.slots.mat.querySelector('[data-money]'); const from = P.money; P.money += inc; cue('income.land', inc);
    if (mp) { const [x, y] = center(mp); const src = counter.isConnected ? center(counter) : center(env.slots.decision);
      for (let i = 0; i < Math.min(12, Math.ceil(inc / 6)); i++) { const c = el('div', 'coin'); fx.appendChild(c); tween(D.reduced ? 0 : 640, k => { c.style.transform = `translate(${lerp(src[0], x, k)}px,${lerp(src[1], y, k) - Math.sin(Math.PI * k) * 90}px)`; }, { delay: i * 55, ease: 'inout' }).then(() => c.remove()); }
      await wait(D.reduced ? 0 : 700); rollNumber(mp, from, P.money, 600); deltaChip(fx, x, y - 10, '+' + inc + ' €', 'pos'); }
    setTimeout(() => { tween(D.reduced ? 0 : 300, k => { counter.style.opacity = 1 - k; }).then(() => counter.remove()); }, D.reduced ? 800 : 2200);
    PW.fire.clear(); PW.init = false; PW.done = { n, inc }; G.busy = false;
    if (ENG) { await ENG.human({ type: 'POWER', plants: firedNums }); return; }
    renderAll();
  }

  /* ================= shared ================= */
  function renderSince() { if (!env.slots.since) return; if (env.opts.desk) { env.slots.since.replaceChildren(); return; } const S = G.S; if (!S.since.length || G.phase !== 'resources') { env.slots.since.replaceChildren(); return; }
    const box = el('div', 'card since'); box.innerHTML = `<span class="lbl">Since your last move</span>` + S.since.slice(-3).map(s => `<span class="it">${emblem(S.players[s.pid].co, 's')}<span class="ell">${S.players[s.pid].name} ${s.text}</span></span>`).join(''); env.slots.since.replaceChildren(box); }
  const TURN_TXT = { auction: 'Choose a plant or pass', resources: 'Buy fuel for your plants', build: 'Connect new cities', power: 'Fire plants and get paid' };
  function renderAll() {
    const S = G.S; S.phase = G.phase;
    env.slots.phase.replaceChildren(phasePlate(S, { short: env.opts.shortPhase }));
    env.slots.turn && env.slots.turn.replaceChildren(turnPlate(S, S.players[S.active] && S.players[S.active].human ? TURN_TXT[G.phase] : 'is deciding…'));
    env.slots.rivals.replaceChildren(env.opts.desk ? rivalRail(S) : rivalsBar(S, { compact: env.opts.compactRivals || S.players.length > 4 }));
    env.slots.rivals.querySelectorAll('.rival, .rmat').forEach(c => c.onclick = () => showRival(+c.dataset.pid, c));
    BU.tags.forEach(t => t.remove()); BU.tags = [];
    if (G.phase === 'resources') renderResources(); else if (G.phase === 'auction') renderAuction(); else if (G.phase === 'build') renderBuild(); else if (G.phase === 'power') renderPower();
    if (env.slots.needs && G.phase !== 'resources') env.slots.needs.replaceChildren();
    const LB = { auction: ['Your plants · cash', 'Plant market', 'Bid'], resources: ['Your plants · storage', 'Resource exchange', 'Buy'], build: ['Your plants · cash', 'Build options', 'Build'], power: ['Fire plants', 'Payday', 'Power'] }[G.phase] || ['Your plants', 'Final result', 'Game over'];
    [env.slots.mat, env.slots.decision, env.slots.commit].forEach((sl, i) => sl.dataset.label = LB[i]);
    renderSince(); env.onLayout && env.onLayout(G.phase); if (!ENG && me().plants.length > 3 && !G.busy) scrapPrompt();
    if (ENG) { const wait_ = !ENG.isHumanTurn() || ENG.running; env.root.classList.toggle('ai-turn', wait_); if (wait_) env.slots.commit.querySelectorAll('.btn.act').forEach(b => b.disabled = true); }
  }
  function showRival(pid, chip) { // all rivals side by side, networks lit on the map, without leaving the board
    const old = fx.querySelector('.rboard'); if (old) { old.remove(); G.boardGlow && G.boardGlow.forEach(i => env.R.remove(i)); G.boardGlow = null; env.R && env.R.invalidate(); return; }
    const pop = rivalsBoard(G.S); const bar = rel(env.slots.rivals.getBoundingClientRect());
    pop.style.top = (bar.y + bar.h + 8) + 'px'; pop.style.right = '12px'; fx.appendChild(pop); cue('rivals.board');
    const row = pop.querySelector(`.rb-row[data-pid="${pid}"]`); if (row) row.classList.add('focus');
    tween(D.reduced ? 0 : 200, k => { pop.style.opacity = k; pop.style.transform = `translateY(${-8 * (1 - k)}px)`; });
    if (env.W) { G.boardGlow = []; G.S.players.filter(p => !p.human).forEach(p => p.cities.forEach(c => G.boardGlow.push(env.W.glowCity(c, COMPANIES[p.co].col, p.id === pid ? .55 : .3, p.id === pid ? 1 : .8)))); env.R.invalidate(); }
    const close = (e) => { if (!pop.contains(e.target) && !env.slots.rivals.contains(e.target)) { pop.remove(); G.boardGlow && G.boardGlow.forEach(i => env.R.remove(i)); G.boardGlow = null; env.R && env.R.invalidate(); removeEventListener('pointerdown', close, true); } }; setTimeout(() => addEventListener('pointerdown', close, true), 0);
  }
  function placeLabels() {
    if (!env.W) return; const R = env.R;
    // place, then declutter: cheaper / selectable tags win; tags under HUD regions hide
    const hud = [...env.root.querySelectorAll('.rg > *, .rail, .grab-tab')].map(e => rel(e.getBoundingClientRect())).filter(r => r.w > 1); hud.push({ x: 0, y: -100, w: env.root.offsetWidth, h: 124 });
    const placed = [];
    const order = [...BU.tags].sort((a, b) => (b.classList.contains('ok') - a.classList.contains('ok')) || ((+a.dataset.cost || 999) - (+b.dataset.cost || 999)));
    for (const t of order) { const p = R.project(env.W.cityPos(t.dataset.city)); t.style.left = p.x + 'px'; t.style.top = (p.y - 18) + 'px';
      const w = t.offsetWidth || 70, h = t.offsetHeight || 40; const r = { x: p.x - w / 2, y: p.y - 18 - h, w, h };
      const hit = (q) => r.x < q.x + q.w && q.x < r.x + r.w && r.y < q.y + q.h && q.y < r.y + r.h;
      const hide = p.z > 1 || hud.some(hit) || placed.some(hit); t.style.visibility = hide ? 'hidden' : ''; if (!hide) placed.push(r); }
    if (env.cityLabels) for (const [id, l] of env.cityLabels) { const p = R.project(env.W.cityPos(id)); l.style.left = p.x + 'px'; l.style.top = p.y + 'px'; }
  }
  G.placeLabels = placeLabels;
  G.setPhase = (ph) => { AV.close(true); if (env.W) env.W.clearLit(); PW.done = null; G.phase = ph; G.S.phase = ph; G.S.active = 0; if (ph === 'resources') { G.S.done = G.S.done.filter(id => id !== 0); } AU.sel = null; AU.state = 'choose'; BU.plan = []; BU.framed = false; BU.preview = null; renderAll(); };
  G.renderAll = renderAll;

  /* ================= engine mode: sync, AI playback, banners ================= */
  function banner(t, sub, ms = 1100) {
    if (!env.world || D.speed === 0) return Promise.resolve(); const c = el('div', 'card title-card phase-banner', `<div class="t">${t}</div>${sub ? `<div class="s">${sub}</div>` : ''}`); env.world.appendChild(c);
    return tween(D.reduced ? 300 : ms, k => { c.style.opacity = k < .2 ? k * 5 : k > .8 ? (1 - k) * 5 : 1; c.style.transform = `translate(-50%,-50%) translateY(${(1 - Math.min(1, k * 4)) * 10}px)`; }, { ease: 'linear' }).then(() => c.remove());
  }
  const PH_TITLE = { auction: ['Auction', 'Buy power plants'], resources: ['Resources', 'Buy fuel, cheapest first'], build: ['Build', 'Connect new cities'], bureau: ['Power', 'Fire plants and get paid'] };
  G.sync = () => {
    if (!ENG) return; const prevPhase = G.phase; G.S = ENG.view(); const ph = G.S.phase;
    if (ph !== prevPhase) { RS.basket = []; BU.plan = []; BU.framed = false; BU.preview = null; PW.done = null; PW.init = false; PW.fire.clear(); if (env.W) env.W.clearLit(); if (ph !== 'auction') { AV.close(true); AU.sel = null; AU.state = 'choose'; } }
    const seat = ENG.isHumanTurn() ? ENG.me() : G.lastSeat; if (seat !== G.lastSeat) { RS.basket = []; BU.plan = []; BU.framed = false; BU.preview = null; PW.done = null; PW.init = false; PW.fire.clear(); } G.lastSeat = seat; // pass-and-play: each seat starts clean
    G.phase = ph; if (env.W) env.W.rebuild(G.S);
    const ES = ENG.ES;
    if (ES.fsm === 'PHASE_2_BIDDING') { AU.sel = ES.auc.plant; AU.bid = ES.auc.bid; AU.high = ES.auc.high; AU.bidders = ES.auc.bidders.slice(); AU.state = ENG.isHumanTurn() ? 'mine' : 'rivals'; if (AU.state === 'mine') AU.myBid = Math.min(me().money, AU.bid + 1); }
    else if (ES.fsm === 'PHASE_2_SELECT_PLANT') { if (AU.state !== 'mine' || !ENG.isHumanTurn()) { AU.state = 'choose'; } }
    renderAll();
    if (ES.fsm === 'PHASE_2_DISCARD' && ENG.isHumanTurn()) scrapPrompt();
    if (ES.fsm === 'GAME_OVER') showOver();
  };
  /* the engine announced something from a human action (phase changes, step changes…) */
  G.onEvents = async (r) => { await announce(r.events); G.sync(); };
  async function announce(events) {
    for (const e of events) {
      if (e.type === 'PhaseChanged' && PH_TITLE[e.phase]) await banner(...PH_TITLE[e.phase]);
      if (e.type === 'StepChanged') await banner('Step ' + e.step, e.step === 2 ? 'Two companies per city' : 'All plants buyable · three per city', 1500);
      if (e.type === 'RoundStarted') await banner('Round ' + e.round, '', 800);
      if (e.type === 'EndTriggered') await banner('Final round', 'A network reached the end', 1500);
    }
  }
  /* animate one AI action from its events, then show the new state */
  G.onAI = async (a, r) => {
    const ev = r.events; const pid = a.pid; const ES0 = r.before;
    try {
      if (a.type === 'OPEN' || a.type === 'RAISE' || a.type === 'DROP') {
        if (a.type === 'OPEN') { G.S = ENG.view(); AU.sel = a.plant; AU.bid = a.bid; AU.high = pid; AU.out = []; AU.bidders = (r.after.auc && r.after.auc.bidders) ? r.after.auc.bidders.slice() : [pid]; AU.state = 'rivals'; AU.myBid = a.bid + 1;
          if (G.phase !== 'auction') G.phase = 'auction'; renderAuction(); await AV.open(a.plant); await AV.raise(pid, a.bid, null); }
        else if (a.type === 'RAISE') { await AV.thinking(pid, D.reduced ? 120 : 420 + (a.bid * 37 % 500)); const wasMe = AU.high === myId(); const prev = AU.bid; AU.bid = a.bid; AU.high = pid; await AV.raise(pid, a.bid, prev); if (wasMe) AV.outbid(); }
        else { await AV.thinking(pid, D.reduced ? 100 : 320); AU.out.push(pid); AV.fold(pid); await wait(D.reduced ? 60 : 220); }
      }
      if (a.type === 'PASS') { const chip = env.slots.rivals.querySelector(`[data-pid="${pid}"]`); if (chip) { const [x, y] = center(chip); deltaChip(fx, x, y + 30, 'passes'); } await wait(D.reduced ? 60 : 300); }
      const won = ev.find(e => e.type === 'PlantWon'); if (won) await awardEngine(won);
      if (a.type === 'BUY') await playRivalBuy(pid, ev.find(e => e.type === 'ResourcesBought'));
      if (a.type === 'BUILD') await playRivalBuild(pid, ev.filter(e => e.type === 'CityConnected'), r.after);
      if (a.type === 'POWER') { const ip = ev.find(e => e.type === 'IncomePaid'); G.S = ENG.view(); renderAll(); const cm = env.slots.rivals.querySelector(`.rmat[data-pid="${pid}"] .rm-cash`); if (cm && ip) { const [x, y] = center(cm); deltaChip(fx, x, y + 18, '+' + ip.income + ' €', 'pos'); } await wait(D.reduced ? 60 : 260); }
      await announce(ev);
    } catch (err) { console.warn('animation', err); }
    G.sync();
  };
  async function awardEngine(won) {
    const n = won.plant, pid = won.pid; AU.sel = n; AU.state = 'won'; renderBid(); await AV.sold(pid, won.price);
    const card = env.slots.decision.querySelector(`.plant[data-n="${n}"]`); const tgt = pid === myId() ? env.slots.mat : env.slots.rivals.querySelector(`[data-pid="${pid}"]`);
    if (card && tgt && D.speed !== 0 && !D.reduced) { const a2 = rel(card.getBoundingClientRect()); const [tx, ty] = center(tgt); const cl = card.cloneNode(true); Object.assign(cl.style, { position: 'absolute', left: a2.x + 'px', top: a2.y + 'px', margin: 0, zIndex: 60 }); fx.appendChild(cl); card.style.visibility = 'hidden';
      await tween(520, k => { cl.style.transform = `translate(${(tx - a2.x - a2.w / 2) * k}px,${(ty - a2.y - a2.h / 2) * k - Math.sin(Math.PI * k) * 70}px) scale(${1 - .45 * k})`; }, { ease: 'inout' }); cl.remove(); }
    AV.close(); AU.sel = null; AU.state = 'choose'; AU.high = null;
  }
  async function playRivalBuy(pid, e) {
    if (!e) return; G.S.acting = pid; renderAll(); await wait(D.reduced ? 80 : 350);
    for (const [r, k] of Object.entries(e.got)) for (let i = 0; i < k; i++) {
      const cell = firstCell(r); const mat = env.slots.rivals.querySelector(`.rmat[data-pid="${pid}"] .rs:not(.f)`) || env.slots.rivals.querySelector(`[data-pid="${pid}"]`);
      if (cell && mat && !D.reduced && D.speed !== 0) { const [sx, sy] = center(cell); const [tx, ty] = center(mat); const g = ghost(r); cell.style.visibility = 'hidden';
        await tween(420, kk => { g.style.transform = `translate(${lerp(sx, tx, kk)}px,${lerp(sy, ty, kk) - Math.sin(Math.PI * kk) * 80}px) scale(${1 - .3 * kk})`; }, { ease: 'inout' }); g.remove(); }
      G.S.avail[r]--; if (G.phase === 'resources') renderResources(); }
    const cm = env.slots.rivals.querySelector(`.rmat[data-pid="${pid}"] .rm-cash`); if (cm && e.cost) { const [x, y] = center(cm); deltaChip(fx, x, y + 18, '−' + e.cost + ' €', 'neg'); }
    G.S.acting = null; await wait(D.reduced ? 60 : 260);
  }
  async function playRivalBuild(pid, cs, after) {
    if (!cs.length || !env.W) return; const W = env.W; const P = G.S.players[pid];
    for (const c of cs) { const path = c.path.length ? [c.path[0][0], ...c.path.map(x => x[1])] : [c.city]; const links = [];
      for (let i = 0; i < path.length - 1; i++) links.push(await W.erectLink(P, path[i], path[i + 1]));
      P.cities.push(c.city); P.links.push(...c.path); links.flat().forEach(it => env.R.remove(it)); W.rebuild(G.S); await W.raiseCity(c.city); }
  }
  function showOver() {
    if (env.root.querySelector('.over-card')) return; const ES = ENG.ES; const rk = ES.ranking.map(id => ES.players[id]);
    const box = el('div', 'card over-card'); box.innerHTML = `<div class="lbl">Game over · round ${ES.round}</div><div class="ov-win">${emblem(rk[0].co, 'l')}<div><div class="ov-n">${rk[0].name}</div><div class="ov-s">wins with ${rk[0].lastPowered} powered cities</div></div></div>`
      + rk.map((p, i) => `<div class="ov-row"><span class="num">${i + 1}.</span>${emblem(p.co, 's')}<span class="ell">${p.name}${humans().includes(p.id) ? ' (you)' : ''}</span><b class="num">${p.lastPowered}</b><span class="num">${p.money} €</span><span class="num">${p.cities.length}</span></div>`).join('')
      + `<div class="ov-k"><span></span><span></span><span>powered</span><span>cash</span><span>cities</span></div>`;
    env.root.appendChild(box); cue('game.end');
  }
  const humans = () => ENG ? [...ENG.humans] : [0];
  /* autoplay for end-to-end tests: the human seat is played by the AI, through the same HUD paths */
  G.autoHuman = async (a) => {
    if (!ENG || !ENG.isHumanTurn()) return false;
    switch (a.type) {
      case 'OPEN': AU.sel = a.plant; AU.bid = 0; AU.high = null; AU.out = []; AU.myBid = a.bid; AU.state = 'mine'; AU.bidders = G.S.order.slice(); renderAuction(); await AV.open(a.plant); await placeBidEngine(); return true;
      case 'RAISE': AU.myBid = a.bid; AU.state = 'mine'; await placeBidEngine(); return true;
      case 'DROP': AU.state = 'mine'; await passBidEngine(); return true;
      case 'PASS': AU.sel = null; await passBidEngine(); return true;
      case 'DISCARD': await ENG.human({ type: 'DISCARD', plant: a.plant }); return true;
      case 'BUY': { RS.basket = []; for (const [r, k] of Object.entries(a.cart || {})) for (let i = 0; i < k; i++) { const pi = bestPlant(r); RS.basket.push({ r, pi: pi < 0 ? 0 : pi }); } await commitResEngine(); return true; }
      case 'BUILD': { BU.plan = []; for (const c of a.cities) { const q = cityQuote(c); if (q) BU.plan.push(q); } await commitBuild(); return true; }
      case 'POWER': { const P = me(); PW.fire = new Set(a.plants.map(n => P.plants.findIndex(pl => pl.n === n)).filter(i => i >= 0)); PW.init = true; await commitPower(); return true; }
    }
    return false;
  };
  /* scripted replays for the studio */
  G.demo = {
    addRes: (r) => tapAdd(r), buy: () => commitRes(), pick: (n) => selectPlant(n), bid: () => placeBid(), raise: (v) => setMyBid(v),
    plan: (city) => { const q = cityQuote(city); if (q && q.ok) addPlan(q); return !!(q && q.ok); }, build: () => commitBuild(), power: () => commitPower(),
    quote: cityQuote,
  };
  return G;
}
