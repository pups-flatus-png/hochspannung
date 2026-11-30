/* GM2 Bauhaus round 3 — play screen.
   Desk (paper, left) reads top to bottom: phase → decision → you (mat + plants) → act. It is wider in Auction and Resources,
   where the map steps back. The order of play lives on the stage as a strip; the active player is enlarged, finished players marked.
   Build stays in the diagram until the next phase gate. Power lights the network and steps through the cities-to-cash table. */
import { createController } from '../../studio/play.js';
import { createAI } from '../../engine/ai.js';
import { createRenderer } from '../../studio/gl.js';
import { attachCamera } from '../../studio/world.js';
import { DE } from '../../studio/state.js';
import { tween, D } from '../../studio/director.js';
import { createStage, TONES } from './stage.js';
import { PAL, RES, RES_BH, PLANT_BH, CO_BH, PHASES, shapeSVG, fuel, coMark, motif } from './tokens.js';

const TARGET = {
  auction: s => s.round >= 5 && s.fsm === 'PHASE_2_SELECT_PLANT' && s.auc.chooser === 0,
  resources: s => s.round >= 4 && s.fsm === 'PHASE_3_BUY_RESOURCES' && s.seq[s.seqIdx] === 0,
  build: s => s.round >= 4 && s.fsm === 'PHASE_4_BUILD_CITIES' && s.seq[s.seqIdx] === 0,
  power: s => s.round >= 5 && s.fsm === 'PHASE_5_BUREAUCRACY' && s.seq.find(i => !s.powered.includes(i)) === 0,
};
function ffwd(C, cond) { const AI = createAI(C.E); let g = 0; while (!cond(C.ES) && C.ES.fsm !== 'GAME_OVER' && g++ < 8000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state; }
const CITY = Object.fromEntries(DE.cities.map(c => [c.id, c]));
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const eur = (v) => `<span class="eur">€</span>${v}`;
export const PAY = [10, 22, 33, 44, 54, 64, 73, 82, 90, 98, 105, 112, 118, 124, 129, 134, 138, 142, 145, 148, 150];
const MECH = 'cubic-bezier(.7,0,.2,1)';
const A = (el, kf, ms, o = {}) => el.animate(kf, { duration: D.reduced ? 1 : ms / Math.max(.25, D.speed || 1), easing: MECH, fill: 'both', ...o, delay: D.reduced ? 0 : (o.delay || 0) }).finished;
const DESK = { auction: 620, resources: 620, build: 480, power: 520 };

/* plant poster: colour ground with the plant drawn in, huge number; white foot: fuel in → cities out; storage slots */
export function poster(E, n, o = {}) {
  const q = E.PLANTS[n]; const t = PLANT_BH[q.type]; const fl = q.type === 'hybrid' ? ['coal', 'oil'] : RES.includes(q.type) ? [q.type] : [];
  const st = []; for (const r of RES) for (let i = 0; i < (o.store?.[r] || 0); i++) st.push(r);
  const slots = q.need && o.slots !== false ? `<div class="po-sl">${Array.from({ length: q.need * 2 }, (_, i) => `<i class="${st[i] ? 'on' : ''}">${st[i] ? fuel(st[i], 18) : ''}</i>`).join('')}</div>` : '';
  const fz = o.size === 'sm' ? 20 : 26;
  return `<div class="po ${o.size || 'md'}${o.sel ? ' sel' : ''}" data-n="${n}" style="--bg:${t.bg};--k:${t.ink}">
    <div class="po-top">${motif(q.type)}<b class="po-n num">${n}</b><span class="po-t">${t.label}</span></div>
    <div class="po-foot"><span class="po-in" aria-label="burns ${q.need} ${t.label}">${q.need ? `<b class="num">${q.need}</b>${fl.map(r => fuel(r, fz)).join('<i>or</i>')}` : '<em>free</em>'}</span><span class="po-ar" aria-hidden="true"></span><span class="po-out" aria-label="powers ${q.cities} cities"><b class="num">${q.cities}</b><i class="city-ic" aria-hidden="true"></i></span></div>${slots}</div>`;
}

export function mountScreen(host, o = {}) {
  const w = 1180, hh = 820; const phase = o.phase || 'resources'; const ph = PHASES.findIndex(p => p.id === phase);
  const root = h('div', `bh3 screen ph-${phase} tone-${o.tone || 'concrete'}`); Object.assign(root.style, { width: w + 'px', height: hh + 'px' }); root.style.setProperty('--desk', DESK[phase] + 'px'); host.appendChild(root);
  const C = createController({ players: o.players || 4, humans: [0], seed: o.seed || 2027 }); ffwd(C, TARGET[phase]);
  const E = C.E, Q = C.Q, S = C.ES, V = C.view(); const me = V.players[0], P0 = S.players[0];
  const order = (phase === 'resources' || phase === 'build' || phase === 'power') ? [...S.order].reverse() : S.order.slice();
  const done = phase === 'auction' ? V.done : phase === 'power' ? S.powered.slice() : S.seq.slice(0, S.seqIdx);
  const cap = Q.capacity(P0), income = () => PAY[Math.min(me.cities.length, cap, 20)];

  /* ---------- desk ---------- */
  const desk = h('section', 'desk'); const stage = h('section', 'stage'); root.append(desk, stage);
  desk.innerHTML = `<header class="d-head"><div class="round"><span class="lbl">Round</span><b class="num">${String(V.round).padStart(2, '0')}</b></div>
    <ol class="rail" aria-label="Phases">${PHASES.map((p, i) => `<li class="${i < ph ? 'done' : i === ph ? 'now' : ''}"${i === ph ? ' aria-current="step"' : ''}>${shapeSVG(p.shape, 'currentColor', 16)}<span>${p.name}</span></li>`).join('')}</ol></header>
    <div class="dec"></div>
    <section class="you" aria-label="Your company">
      <div class="mat">${coMark(me.co, 52)}<div class="mat-t"><span class="mat-n">${CO_BH[me.co].name}<small>You</small></span><span class="mat-a">${CO_BH[me.co].ability}</span></div>
        <div class="mat-s"><span class="lbl">Cash</span><b class="num" data-cash>${eur(me.money)}</b></div>
        <div class="mat-s"><span class="lbl">Cities</span><b class="num" data-cities>${me.cities.length}</b></div>
        <div class="mat-s"><span class="lbl">Power for</span><b class="num">${cap}</b></div>
        <div class="mat-s inc"><span class="lbl">Income</span><b class="num" data-inc>${eur(income())}</b></div></div>
      <div class="mine-r">${me.plants.map(pl => poster(E, pl.n, { store: pl.store, size: phase === 'auction' ? 'sm' : 'md' })).join('')}${Array.from({ length: Math.max(0, 3 - me.plants.length) }, () => '<div class="po empty"><span>Empty slot</span></div>').join('')}</div>
    </section>
    <div class="commit"></div>`;
  const dec = desk.querySelector('.dec'), commit = desk.querySelector('.commit');

  /* ---------- stage: order of play + world ---------- */
  const active = 0;
  stage.innerHTML = `<ol class="order" aria-label="Order of play">${order.map((pid, i) => { const p = V.players[pid]; const fin = done.includes(pid);
      return `<li class="${pid === active ? 'act' : ''}${fin ? ' fin' : ''}${pid === 0 ? ' me' : ''}"><button class="pl" data-pid="${pid}" aria-expanded="false"><span class="pl-k num">${i + 1}</span>${coMark(p.co, pid === active ? 50 : 40)}
        <span class="pl-t">${pid === active ? `<span class="pl-n">${pid === 0 ? 'Your turn' : CO_BH[p.co].name}</span>` : ''}<span class="pl-s"><b class="num">${eur(p.money)}</b><b class="num">${p.cities.length}<i class="city-ic"></i></b></span>
        ${pid === active ? `<span class="pl-p">${p.plants.map(pl => `<i style="--bg:${PLANT_BH[E.PLANTS[pl.n].type].bg};--k:${PLANT_BH[E.PLANTS[pl.n].type].ink}">${pl.n}</i>`).join('')}</span>` : ''}</span>
        ${fin ? '<span class="pl-f" aria-label="finished">✓</span>' : ''}</button></li>`; }).join('')}</ol>
    <div class="world"><canvas></canvas><div class="regs"></div><div class="tags"></div><div class="pins"></div></div>`;
  const world = stage.querySelector('.world'), cv = world.querySelector('canvas'), tags = world.querySelector('.tags'), pins = world.querySelector('.pins'), regs = world.querySelector('.regs');
  stage.querySelectorAll('.pl').forEach(b => b.onclick = () => togglePlayer(+b.dataset.pid, b));
  function togglePlayer(pid, b) { const open = stage.querySelector('.rv-pop'); const was = open && +open.dataset.pid === pid; open?.remove(); stage.querySelectorAll('.pl').forEach(x => x.setAttribute('aria-expanded', 'false')); W.setSpot(null);
    if (was) return; const p = V.players[pid]; const pop = h('div', 'rv-pop'); pop.dataset.pid = pid; b.setAttribute('aria-expanded', 'true'); W.setSpot(p.co);
    pop.innerHTML = `<div class="rp-h">${coMark(p.co, 40)}<div><b>${CO_BH[p.co].name}</b><span>${CO_BH[p.co].ability}</span></div><span class="rp-net"><i style="background:${PAL.yellow}"></i>Network lit on the map</span></div><div class="rp-r">${p.plants.map(pl => poster(E, pl.n, { store: pl.store, size: 'sm' })).join('')}</div>
      <div class="rp-f"><span class="lbl">Fuel</span>${RES.map(r => p.pool[r] ? `<span>${fuel(r, 18)}<b class="num">${p.pool[r]}</b></span>` : '').join('') || '<span class="none">none</span>'}<span class="lbl">Power for</span><b class="num">${Q.capacity(S.players[pid])}</b></div>`;
    stage.appendChild(pop); }

  const R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: !!o.preserve });
  const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type, tone: o.tone, me: me.co }); const asp = () => world.clientWidth / Math.max(1, world.clientHeight);
  const cam = attachCamera(R, cv, { onMove: () => place(), lim: { dist: [8, 90], x: [-12, 12], z: [-12, 12], pitch: [.4, 1.35] } });
  cam.set(W.frameAll(asp()), true); R.resize(); R.onFrame = () => place();
  regs.innerHTML = W.regionLabels.map((r, i) => `<span class="reg${r.on ? '' : ' off'}" data-i="${i}">${r.name}</span>`).join('');
  const T = { root, C, R, W, cam, basket: {}, plan: [] };

  const setCommit = (ghost, go, onGo, dis) => { commit.innerHTML = `<button class="btn ghost">${ghost}</button><button class="btn go"${dis ? ' disabled' : ''}>${go}</button>`; if (onGo) commit.querySelector('.go').onclick = onGo; return commit; };
  const head = (title, sub) => `<div class="d-h"><span class="lbl">${PHASES[ph].name}</span><h2>${title}</h2>${sub ? `<p class="d-p">${sub}</p>` : ''}</div>`;

  /* ================= AUCTION ================= */
  if (phase === 'auction') {
    const cur = V.plantMarket.current, fut = V.plantMarket.future; let sel = cur.find(n => Q.minBid(S, n) <= me.money) ?? cur[0]; let bid = Q.minBid(S, sel); const kind = o.bid || 'buttons';
    const ctl = () => { const mn = Q.minBid(S, sel), mx = me.money;
      if (kind === 'slider') return `<div class="bid-r sl"><b class="num bid-v"><span>${eur(bid)}</span></b><input type="range" min="${mn}" max="${mx}" value="${bid}" aria-label="Bid"><span class="sl-l num"><span>${mn}</span><span>${mx}</span></span></div>`;
      if (kind === 'dial') { const a = -135 + 270 * ((bid - mn) / Math.max(1, mx - mn)); return `<div class="bid-r dl"><div class="dial" role="slider" tabindex="0" aria-label="Bid" aria-valuemin="${mn}" aria-valuemax="${mx}" aria-valuenow="${bid}"><svg viewBox="0 0 100 100">${Array.from({ length: 28 }, (_, i) => { const t = (-135 + i * 10) * Math.PI / 180; return `<line x1="${50 + Math.sin(t) * 44}" y1="${50 - Math.cos(t) * 44}" x2="${50 + Math.sin(t) * (i % 5 ? 40 : 36)}" y2="${50 - Math.cos(t) * (i % 5 ? 40 : 36)}" stroke="${PAL.ink}" stroke-width="${i % 5 ? 1 : 2}"/>`; }).join('')}<g style="transform:rotate(${a}deg);transform-origin:50px 50px"><circle cx="50" cy="50" r="30" fill="${PAL.ink}"/><rect x="47" y="22" width="6" height="16" fill="${PAL.yellow}"/></g></svg></div><b class="num bid-v"><span>${eur(bid)}</span></b></div>`; }
      return `<div class="bid-r"><button class="b-st" data-d="-1" aria-label="Lower bid">−</button><b class="num bid-v"><span>${eur(bid)}</span></b><button class="b-st" data-d="1" aria-label="Raise bid">+</button><button class="b-st five" data-d="5" aria-label="Raise by five">+5</button></div>`; };
    const draw = () => {
      dec.innerHTML = `${head('Choose a plant to auction')}
        <div class="mk-now" role="listbox" aria-label="On sale now">${cur.map(n => `<button class="mk${n === sel ? ' sel' : ''}" role="option" aria-selected="${n === sel}" data-n="${n}">${poster(E, n, { slots: false })}</button>`).join('')}</div>
        <div class="mk-fut"><div class="mk-l"><b>Coming later</b><span>Enters the market when these are sold. Not for sale yet.</span></div><div class="mk-fr">${fut.map(n => poster(E, n, { size: 'xs', slots: false })).join('')}</div></div>
        <div class="bid"><div class="bid-l"><span class="lbl">Opening bid · plant ${sel}</span><span class="hint">Minimum ${eur(Q.minBid(S, sel))} · powers ${E.PLANTS[sel].cities} more ${E.PLANTS[sel].cities === 1 ? 'city' : 'cities'}</span></div>${ctl()}</div>`;
      dec.querySelectorAll('.mk').forEach(b => b.onclick = () => { sel = +b.dataset.n; bid = Q.minBid(S, sel); draw(); });
      dec.querySelectorAll('.b-st').forEach(b => b.onclick = () => { bid = Math.max(Q.minBid(S, sel), Math.min(me.money, bid + +b.dataset.d)); draw(); });
      const rng = dec.querySelector('input[type=range]'); if (rng) rng.oninput = () => { bid = +rng.value; dec.querySelector('.bid-v').innerHTML = `<span>${eur(bid)}</span>`; commit.querySelector('.go').innerHTML = `Open at ${eur(bid)}`; };
      const dl = dec.querySelector('.dial'); if (dl) { const mn = Q.minBid(S, sel), mx = me.money; const setA = (e) => { const r = dl.getBoundingClientRect(); const a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI;
          bid = Math.round(mn + (Math.max(-135, Math.min(135, a)) + 135) / 270 * (mx - mn)); draw(); };
        dl.onpointerdown = (e) => { dl.setPointerCapture(e.pointerId); setA(e); dl.onpointermove = setA; dl.onpointerup = () => dl.onpointermove = null; };
        dl.onkeydown = (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { bid = Math.min(mx, bid + 1); draw(); } if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { bid = Math.max(mn, bid - 1); draw(); } }; }
      setCommit('Pass', `Open at ${eur(bid)}`, null, bid > me.money); };
    draw(); T.redraw = draw;
    T.rivalBid = async (pid = 1, by = 3) => { bid += by; const v = dec.querySelector('.bid-v'); const old = v.querySelector(':scope > span'); const nw = h('span', 'in', eur(bid)); v.appendChild(nw);
      dec.querySelector('.bid-by')?.remove(); const m = h('span', 'bid-by', `${coMark(V.players[pid].co, 48)}<span>${CO_BH[V.players[pid].co].name}<br>bids ${eur(bid)}</span>`); dec.querySelector('.bid').appendChild(m);
      commit.querySelector('.go').innerHTML = `Raise to ${eur(bid + 1)}`;
      A(m, [{ transform: 'translateX(-110%)' }, { transform: 'none' }], 420);
      await Promise.all([A(old, [{ transform: 'none' }, { transform: 'translateY(-110%)' }], 360), A(nw, [{ transform: 'translateY(110%)' }, { transform: 'none' }], 360)]); old.remove(); nw.classList.remove('in');
      await A(v, [{ transform: 'scale(1)', background: 'transparent' }, { transform: 'scale(1.22)', background: PAL.yellow, offset: .35 }, { transform: 'scale(1)', background: 'transparent' }], 620); };
  }

  /* ================= RESOURCES ================= */
  if (phase === 'resources') {
    const need = { coal: 0, oil: 0, garbage: 0, uranium: 0 }; let hy = 0;
    P0.plants.forEach(n => { const q = E.PLANTS[n]; if (q.type === 'hybrid') hy += q.need; else if (need[q.type] != null) need[q.type] += q.need; });
    for (const r of RES) T.basket[r] = Math.max(0, need[r] - P0.pool[r]); const hyLeft = Math.max(0, hy - Math.max(0, P0.pool.coal - need.coal) - Math.max(0, P0.pool.oil - need.oil));
    if (hyLeft) { const c = Q.nextPrice(S, 'coal', T.basket.coal) ?? 99, oi = Q.nextPrice(S, 'oil', T.basket.oil) ?? 99; T.basket[c <= oi ? 'coal' : 'oil'] += hyLeft; }
    const caps = Q.caps(P0); const used = RES.filter(r => caps[r] || ((r === 'coal' || r === 'oil') && caps.hybrid));
    const cost = () => RES.reduce((s, r) => s + (T.basket[r] ? Q.buyCost(S, r, T.basket[r]) : 0), 0);
    const draw = () => { const tot = cost();
      dec.innerHTML = `${head('Fuel for the next power phase', 'Pre-filled with exactly enough to power every plant. Yellow is what you buy.')}<div class="lad">${RES.map(r => { const capR = E.CAP[r], left = S.resMarket[r], k = T.basket[r], first = capR - left; const mine = used.includes(r);
        const per = r === 'uranium' ? 1 : 3; const cols = capR / per;
        return `<div class="lr${mine ? '' : ' off'}" data-r="${r}"><div class="lr-h">${fuel(r, 24)}<b class="lr-n">${RES_BH[r].name}</b><span class="lr-s"><b class="num">${left}</b> left</span>
          ${mine ? `<span class="qty"><button data-r="${r}" data-d="-1" aria-label="One ${RES_BH[r].name} less">−</button><b class="num">${k}</b><button data-r="${r}" data-d="1" aria-label="One ${RES_BH[r].name} more">+</button></span><b class="num lr-c">${k ? eur(Q.buyCost(S, r, k)) : ''}</b>` : '<span class="lr-x">Your plants don’t burn this</span>'}</div>
          <div class="lr-l" style="--cols:${cols}">${Array.from({ length: cols }, (_, ci) => `<div class="lc"><span class="num">${E.PRICES[r][ci * per]}</span><div>${Array.from({ length: per }, (_, j) => { const i = ci * per + j; const sold = i < first, inB = !sold && i < first + k; return `<i class="${sold ? 'sold' : inB ? 'buy' : 'av'}">${fuel(r, 14, sold ? 'empty' : 'on')}</i>`; }).join('')}</div></div>`).join('')}</div></div>`; }).join('')}</div>`;
      dec.querySelectorAll('.qty button').forEach(b => b.onclick = () => { const r = b.dataset.r; const nx = Math.max(0, T.basket[r] + +b.dataset.d); const pool2 = { ...P0.pool }; RES.forEach(x => pool2[x] += x === r ? nx : T.basket[x]);
        if (nx <= S.resMarket[r] && Q.canHold(P0, pool2)) { T.basket[r] = nx; draw(); } });
      setCommit('Skip', `Buy for ${eur(tot)}`, () => snapAll(), tot > me.money); };
    draw();
    async function snapAll() { const rootR = root.getBoundingClientRect(), s = rootR.width / root.offsetWidth; const loc = (e) => { const r = e.getBoundingClientRect(); return [(r.left - rootR.left) / s, (r.top - rootR.top) / s, r.width / s]; };
      const fx = h('div', 'fx'); root.appendChild(fx); const tot = cost(); const cash = desk.querySelector('[data-cash]'); let paid = 0;
      for (const r of RES) { const srcs = [...dec.querySelectorAll(`.lr[data-r="${r}"] i.buy`)]; for (const src of srcs) {
        const slot = [...desk.querySelectorAll('.mine-r .po')].flatMap(p => { const q = E.PLANTS[+p.dataset.n]; return q && (q.type === r || (q.type === 'hybrid' && (r === 'coal' || r === 'oil'))) ? [...p.querySelectorAll('.po-sl i:not(.on)')] : []; })[0];
        if (!slot) break; const [x0, y0, w0] = loc(src), [x1, y1, w1] = loc(slot); const tok = h('i', 'fly', fuel(r, 14)); Object.assign(tok.style, { left: x0 + 'px', top: y0 + 'px', width: w0 + 'px', height: w0 + 'px' }); fx.appendChild(tok); src.className = 'sold'; src.innerHTML = fuel(r, 14, 'empty');
        await A(tok, [{ transform: 'none' }, { transform: `translate(${x1 - x0}px, 0) rotate(90deg)`, offset: .55 }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) rotate(180deg) scale(${w1 / w0})` }], 520);
        tok.remove(); slot.classList.add('on'); slot.innerHTML = fuel(r, 18); A(slot, [{ transform: 'scale(1.5)', background: PAL.yellow }, { transform: 'none', background: PAL.paper }], 260);
        paid = Math.min(tot, paid + Math.ceil(tot / Math.max(1, RES.reduce((a, x) => a + T.basket[x], 0)))); cash.innerHTML = eur(me.money - paid); } }
      cash.innerHTML = eur(me.money - tot); fx.remove(); }
    T.snapAll = snapAll;
  }

  /* ================= BUILD ================= */
  if (phase === 'build') {
    let opts = Q.buildOptions(S, P0).slice(0, 8);
    const routes = Object.fromEntries(opts.map(x => [x.city, Q.linkPath(S, P0, x.city)]));
    const fromOf = (id) => routes[id]?.[0]?.[0] || me.cities[0];
    const lineSet = new Set(); opts.forEach(x => routes[x.city].forEach(([a, b]) => lineSet.add(a + '|' + b)));
    let focus = null; const left = () => me.money - T.plan.reduce((s, c) => s + c.cost, 0);
    const draw = () => { const l = left(); const reach = opts.filter(x => T.plan.some(c => c.city === x.city) || x.cost <= l).length;
      dec.innerHTML = `${head('Grow your grid')}<div class="budget"><span class="lbl">Budget</span><b class="num">${eur(l)}</b><span>${reach} of ${opts.length} cities within reach</span></div>
        <ol class="opts">${opts.map(x => { const i = T.plan.findIndex(c => c.city === x.city); const can = i >= 0 || x.cost <= l; return `<li><button class="op${i >= 0 ? ' on' : ''}${can ? '' : ' no'}${focus === x.city ? ' foc' : ''}" data-c="${x.city}"${can ? '' : ' aria-disabled="true"'}><b class="op-i num">${i >= 0 ? i + 1 : ''}</b><span class="op-n">${CITY[x.city].name}</span><span class="op-d">from ${CITY[fromOf(x.city)].name} · line ${x.conn} + city ${x.slot}</span><b class="num op-c">${x.cost}</b></button></li>`; }).join('')}</ol>`;
      dec.querySelectorAll('.op').forEach(b => b.onclick = () => pick(b.dataset.c));
      setCommit(T.plan.length ? 'Undo' : 'Pass', T.plan.length ? `Build ${T.plan.length} for ${eur(me.money - l)}` : 'Choose a city', () => buildAll(), !T.plan.length);
      commit.querySelector('.ghost').onclick = () => { T.plan.pop(); focus = null; W.clearPreview(); draw(); };
      drawPins(); };
    const pick = (id) => { const i = T.plan.findIndex(c => c.city === id); const x = opts.find(c => c.city === id);
      if (i >= 0) { T.plan.splice(i, 1); focus = null; W.clearPreview(); } else if (x.cost <= left()) { T.plan.push(x); focus = id; W.preview(routes[id]); } else { focus = id; W.preview(routes[id]); }
      draw(); };
    function drawPins() { pins.replaceChildren(); tags.replaceChildren(); const l = left();
      W.lines.filter(L => L.on && !L.co).forEach(L => { const k = L.a + '|' + L.b, k2 = L.b + '|' + L.a; if (!lineSet.has(k) && !lineSet.has(k2)) return;
        const onRoute = focus && routes[focus].some(([a, b]) => (a === L.a && b === L.b) || (a === L.b && b === L.a)); const t = h('span', `tag${onRoute ? ' route' : ''}`, `<span class="num">${L.cost}</span>`); t._l = L; tags.appendChild(t); });
      if (focus) { const f = fromOf(focus); const b = h('span', 'pin from', `<b>From</b><span>${CITY[f].name}</span>`); b.dataset.c = f; pins.appendChild(b); }
      opts.forEach(x => { const i = T.plan.findIndex(c => c.city === x.city); const can = i >= 0 || x.cost <= l;
        const b = h('button', `pin${i >= 0 ? ' on' : ''}${can ? '' : ' no'}`, `<b class="num">${i >= 0 ? '✓ ' + x.cost : x.cost}</b>${can ? `<span>${CITY[x.city].name}</span>` : ''}`); b.dataset.c = x.city;
        b.setAttribute('aria-label', `${CITY[x.city].name}, ${x.cost}${can ? '' : ', over budget'}`); b.onclick = () => pick(x.city); pins.appendChild(b); });
      place(); }
    async function buildAll() { const list = T.plan.slice(); T.plan = []; focus = null; pins.replaceChildren(); tags.replaceChildren(); W.clearPreview();
      for (const c of list) { const path = routes[c.city]; const ids = [...new Set(path.flat())]; await cam.fly(W.frameIds(ids.length ? ids : [c.city], asp()), 900);
        for (const [a, b] of path) if (!W.lines.find(l => l.co === me.co && ((l.a === a && l.b === b) || (l.a === b && l.b === a)))) { await W.build(me.co, a, b); shake(); } }
      const spent = list.reduce((a, c) => a + c.cost, 0), m0 = me.money; me.money -= spent; list.forEach(c => me.cities.push(c.city)); opts = opts.filter(x => !me.cities.includes(x.city));
      const cash = desk.querySelector('[data-cash]'), cty = desk.querySelector('[data-cities]'), inc = desk.querySelector('[data-inc]');
      cty.textContent = me.cities.length; inc.innerHTML = eur(income()); [cty, inc].forEach(e => A(e, [{ background: PAL.yellow }, { background: 'transparent' }], 700));
      /* stay in the diagram: the map returns to geography behind the next phase gate */
      await Promise.all([cam.fly(W.frameAll(asp(), 'diagram'), 1100), tween(D.reduced ? 0 : 900, k => { cash.innerHTML = eur(Math.round(m0 - spent * k)); }, { ease: 'out' })]); draw(); }
    T.enter = async () => { await Promise.all([W.morph(1, 1300), cam.fly(W.frameIds([...me.cities, ...opts.map(x => x.city)], asp()), 1300)]); draw(); };
    T.pick = pick; T.buildAll = buildAll; T.draw = draw;
    dec.innerHTML = head('Grow your grid'); setCommit('Pass', 'Choose a city', null, true);
  }

  /* ================= POWER ================= */
  if (phase === 'power') {
    const best = Q.bestPower(S, P0); const o2 = Q.powerOptions(S, P0, best) || { use: {}, powered: 0 }; const pay = PAY[Math.min(o2.powered, 20)];
    dec.innerHTML = `${head('Power your cities', 'Your plants rise beside your cities on the map. Every city you power moves you one step along the income table.')}<div class="pw">${P0.plants.map(n => { const on = best.includes(n); const q = E.PLANTS[n]; return `<div class="pw-r${on ? ' on' : ''}"><span class="pw-k">${on ? '✓' : ''}</span>${poster(E, n, { size: 'sm', slots: false })}<span class="pw-u">${on ? (q.need ? `burns ${q.need} ${q.type === 'hybrid' ? 'coal or oil' : RES_BH[q.type]?.name.toLowerCase() || ''}` : 'free') : 'idle'}</span><b class="num">${on ? q.cities : 0}<i class="city-ic"></i></b></div>`; }).join('')}</div>
      <div class="pay" aria-label="Income table">${PAY.slice(0, Math.max(8, me.cities.length + 3)).map((v, i) => `<span class="pc${i === o2.powered ? ' tgt' : ''}" data-i="${i}"><small class="num">${i}</small><b class="num">${v}</b></span>`).join('')}</div>`;
    setCommit('Change', `Power ${o2.powered} for ${eur(pay)}`, () => powerSeq());
    T.enter = () => W.showPlants(true, 900);
    async function powerSeq() { const ids = me.cities.slice(0, o2.powered); W.unlight(); const cells = [...dec.querySelectorAll('.pc')];
      const tl = h('div', 'tally', `<span class="lbl">Income</span><b class="num">${eur(PAY[0])}</b><span class="t-s"><b class="num">0</b> <i>cities</i> powered</span>`); root.appendChild(tl); const tb = tl.querySelector(':scope > b'), tc = tl.querySelector('.t-s b'); const tw = tl.querySelector('.t-s i'); new MutationObserver(() => { tw.textContent = tc.textContent.trim() === '1' ? 'city' : 'cities'; }).observe(tc, { childList: true, characterData: true, subtree: true });
      const step = (i) => { cells.forEach((c, j) => c.classList.toggle('cur', j === i)); if (cells[i]) A(cells[i], [{ transform: 'translateY(-8px)' }, { transform: 'none' }], 260); tb.innerHTML = eur(PAY[i]); tc.textContent = i; A(tb, [{ transform: 'scale(1.15)' }, { transform: 'none' }], 260); };
      step(0);
      if (ids.length) { const f = W.frameIds(ids, asp(), 'geo'); await cam.fly({ ...f, yaw: -.9, pitch: .5, dist: f.dist * .75 }, 1400); await W.light(ids, me.co, (i) => step(i + 1)); await cam.fly({ ...f, yaw: .5, pitch: .68, dist: f.dist * .9 }, 1800); }
      await tween(D.reduced ? 0 : 500, () => {});
      const cash = desk.querySelector('[data-cash]'); await tween(D.reduced ? 0 : 700, k => { cash.innerHTML = eur(Math.round(me.money + pay * k)); }, { ease: 'out' });
      A(tl, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-30px)' }], 400).then(() => tl.remove()); cam.fly(W.frameAll(asp()), 1200); }
    T.powerSeq = powerSeq;
  }

  /* ---------- DOM overlays over the world ---------- */
  const shake = () => A(world, [{ transform: 'translate(0,0)' }, { transform: 'translate(-4px,2px)' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-2px,1px)' }, { transform: 'none' }], 260, { easing: 'linear' });
  function place() {
    regs.querySelectorAll('.reg').forEach(e => { const r = W.regionLabels[+e.dataset.i]; const p = W.projectRegion(r); e.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`; e.style.opacity = Math.max(0, 1 - W.t * 3); });
    tags.querySelectorAll('.tag').forEach(t => { const p = W.projectLine(t._l); const vis = p.x > 10 && p.y > 10 && p.x < world.clientWidth - 10 && p.y < world.clientHeight - 10; t.style.transform = `translate(${p.x}px, ${p.y}px)`; t.hidden = !vis; });
    /* flags: place each above its city, then nudge apart so none overlap (affordable first) */
    const boxes = []; const items = [...pins.querySelectorAll('.pin')].sort((a, b) => (a.classList.contains('no') - b.classList.contains('no')));
    for (const b of items) { const p = W.project(b.dataset.c); const bw = b.offsetWidth || 80, bh = b.offsetHeight || 40; let y = p.y - bh - 8, x = p.x - 10, n = 0;
      const hit = () => boxes.some(q => x < q.x + q.w + 2 && x + bw + 2 > q.x && y < q.y + q.h + 2 && y + bh + 2 > q.y);
      while (hit() && n++ < 12) y -= bh * .55 + 2; boxes.push({ x, y, w: bw, h: bh }); b.style.transform = `translate(${x}px, ${y}px)`; b.style.setProperty('--stem', (p.y - y - bh) + 'px'); } }

  /* ---------- full-screen phase gate: waits for Continue; the map changes behind it ---------- */
  T.gate = () => new Promise(res => { const p = PHASES[ph]; const g = h('div', `gate g-${p.id}`); g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', `${p.name} phase`);
    g.innerHTML = `<div class="g-shape">${shapeSVG(p.shape, 'currentColor', 520)}</div><div class="g-echo">${shapeSVG(p.shape, 'none', 520).replace('fill="none"', 'fill="none" stroke="currentColor" stroke-width=".35"')}</div><div class="g-bar"></div>
      <div class="g-t"><span class="lbl">Round ${V.round} · Phase ${ph + 1} of 4</span><h1>${p.name}</h1><p>${p.rule}</p>
      <div class="g-o"><span class="lbl">Order</span>${order.map((pid, i) => `<span class="g-p">${coMark(S.players[pid].co, 40)}<small>${i + 1}</small></span>`).join('')}</div>
      <button class="btn go g-go">Continue</button></div>`;
    root.appendChild(g); const sh = g.querySelector('.g-shape'), ec = g.querySelector('.g-echo');
    if (W.t > 0 && phase !== 'build') W.morph(0, 10); else if (W.t > 0) W.morph(0, 900).then(() => cam.set(W.frameAll(asp()), true));
    A(sh, [{ transform: 'translateX(-130%) rotate(-180deg)' }, { transform: 'translateX(6%) rotate(8deg)', offset: .8 }, { transform: 'none' }], 1000)
      .then(() => A(sh, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: .3 }, { transform: 'scale(1)' }], 380));
    A(ec, [{ transform: 'translateX(-130%) rotate(-90deg)', opacity: 0 }, { transform: 'translate(40px, -30px) rotate(12deg)', opacity: 1 }], 1200, { delay: 200 })
      .then(() => { if (!D.reduced && g.isConnected) ec.animate([{ transform: 'translate(40px,-30px) rotate(12deg)' }, { transform: 'translate(40px,-30px) rotate(57deg)', offset: .15 }, { transform: 'translate(40px,-30px) rotate(57deg)', offset: .5 }, { transform: 'translate(40px,-30px) rotate(102deg)', offset: .65 }, { transform: 'translate(40px,-30px) rotate(102deg)' }], { duration: 4000, iterations: Infinity, easing: MECH }); });
    A(g.querySelector('.g-bar'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], 600, { delay: 450 });
    A(g.querySelector('.g-t'), [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], 600, { delay: 650 });
    const go = g.querySelector('.g-go'); setTimeout(() => go.focus({ preventScroll: true }), 50);
    go.onclick = async () => { await Promise.all([A(sh, [{ transform: 'none' }, { transform: 'translateX(140%) rotate(180deg)' }], 600), A(g, [{ transform: 'none' }, { transform: 'translateY(-100%)' }], 650, { delay: 250 })]); g.remove(); res(); if (T.enter) T.enter(); }; });
  T.destroy = () => { R.destroy(); root.remove(); };
  if (o.gate !== false) T.gate(); else if (T.enter) T.enter();
  return T;
}
