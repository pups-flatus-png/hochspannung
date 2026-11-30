/* GM2 Bauhaus round 2 — play screen. Paper control desk on the left (phase rail with who has finished, your mat,
   the decision, your plants as posters, the commit), the dark stage on the right (rivals strip, the world).
   Every phase opens with a full-screen gate that waits for Continue. Runs on a real seeded engine game. */
import { createController } from '../../studio/play.js';
import { createAI } from '../../engine/ai.js';
import { createRenderer } from '../../studio/gl.js';
import { attachCamera } from '../../studio/world.js';
import { DE } from '../../studio/state.js';
import { tween, D, lerp } from '../../studio/director.js';
import { createStage } from './world.js';
import { PAL, RES, RES_BH, PLANT_BH, CO_BH, PHASES, shapeSVG, fuel, coMark, motif } from './tokens.js';

const TARGET = {
  auction: s => s.round >= 5 && s.fsm === 'PHASE_2_SELECT_PLANT' && s.auc.chooser === 0,
  resources: s => s.round >= 4 && s.fsm === 'PHASE_3_BUY_RESOURCES' && s.seq[s.seqIdx] === 0,
  build: s => s.round >= 4 && s.fsm === 'PHASE_4_BUILD_CITIES' && s.seq[s.seqIdx] === 0,
  power: s => s.round >= 5 && s.fsm === 'PHASE_5_BUREAUCRACY' && s.seq.find(i => !s.powered.includes(i)) === 0,
};
export function ffwd(C, cond) { const AI = createAI(C.E); let g = 0; while (!cond(C.ES) && C.ES.fsm !== 'GAME_OVER' && g++ < 8000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state; }
const CITY = Object.fromEntries(DE.cities.map(c => [c.id, c]));
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const eur = (v) => `<span class="eur">€</span>${v}`;
const PAY = [10, 22, 33, 44, 54, 64, 73, 82, 90, 98, 105, 112, 118, 124, 129, 134, 138, 142, 145, 148, 150];
const wait = (ms) => tween(D.reduced ? 0 : ms, () => {});

/* plant poster: colour ground, motif, huge number; white foot with fuel in → cities out; storage slots */
export function poster(E, n, o = {}) {
  const q = E.PLANTS[n]; const t = PLANT_BH[q.type]; const fl = q.type === 'hybrid' ? ['coal', 'oil'] : RES.includes(q.type) ? [q.type] : [];
  const st = []; for (const r of RES) for (let i = 0; i < (o.store?.[r] || 0); i++) st.push(r);
  const slots = q.need && o.slots !== false ? `<div class="po-sl">${Array.from({ length: q.need * 2 }, (_, i) => `<i class="${st[i] ? 'on' : ''}">${st[i] ? fuel(st[i], 15) : ''}</i>`).join('')}</div>` : '';
  return `<div class="po ${o.size || 'md'}${o.sel ? ' sel' : ''}" data-n="${n}" style="--bg:${t.bg};--k:${t.ink}">
    <div class="po-top">${motif(q.type)}<b class="po-n num">${n}</b><span class="po-t">${t.label}</span></div>
    <div class="po-foot"><span class="po-in">${q.need ? `<b class="num">${q.need}</b>${fl.map(r => fuel(r, o.size === 'sm' ? 16 : 22)).join('<i>/</i>')}` : '<em>free</em>'}</span><span class="po-ar" aria-hidden="true"></span><span class="po-out"><b class="num">${q.cities}</b>${shapeSVG('circle', 'currentColor', 12)}</span></div>${slots}</div>`;
}

export function mountScreen(host, o = {}) {
  const w = 1180, hh = 820; const phase = o.phase || 'resources'; const ph = PHASES.findIndex(p => p.id === phase);
  const root = h('div', `bh2 screen ph-${phase}`); Object.assign(root.style, { width: w + 'px', height: hh + 'px' }); host.appendChild(root);
  const C = createController({ players: o.players || 4, humans: [0], seed: o.seed || 2027 }); ffwd(C, TARGET[phase]);
  const E = C.E, Q = C.Q, S = C.ES, V = C.view(); const me = V.players[0], P0 = S.players[0]; const rivals = V.players.slice(1);
  const order = (phase === 'resources' || phase === 'build' || phase === 'power') ? [...S.order].reverse() : S.order.slice();
  const done = phase === 'auction' ? V.done : phase === 'power' ? S.powered.slice() : S.seq.slice(0, S.seqIdx);

  /* ---------- left: the control desk ---------- */
  const desk = h('section', 'desk'); const stage = h('section', 'stage'); root.append(desk, stage);
  desk.innerHTML = `<header class="d-head"><div class="round"><span class="lbl">Round</span><b class="num">${String(V.round).padStart(2, '0')}</b></div>
    <ol class="rail" aria-label="Phases">${PHASES.map((p, i) => `<li class="${i < ph ? 'done' : i === ph ? 'now' : ''}"${i === ph ? ' aria-current="step"' : ''}>${shapeSVG(p.shape, 'currentColor', 16)}<span>${p.name}</span>${i === ph ? `<em class="who" aria-label="Order of play">${order.map(pid => `<i class="${done.includes(pid) ? 'f' : ''}${pid === 0 ? ' me' : ''}" style="--c:${CO_BH[S.players[pid].co].col}" title="${CO_BH[S.players[pid].co].name}${done.includes(pid) ? ' (finished)' : ''}"></i>`).join('')}</em>` : ''}</li>`).join('')}</ol></header>
    <div class="mat">${coMark(me.co, 56)}<div class="mat-t"><span class="mat-n">${CO_BH[me.co].name}<small>You</small></span><span class="mat-a">${CO_BH[me.co].ability}</span></div>
      <div class="mat-s"><span class="lbl">Cash</span><b class="num" data-cash>${eur(me.money)}</b></div><div class="mat-s"><span class="lbl">Cities</span><b class="num" data-cities>${me.cities.length}<small>/${Q.capacity(P0)}</small></b></div></div>
    <div class="dec"></div>
    <div class="mine"><div class="mine-h"><span class="lbl">Your plants</span><span class="lbl">Power for ${Q.capacity(P0)} cities</span></div><div class="mine-r">${me.plants.map(pl => poster(E, pl.n, { store: pl.store })).join('')}${Array.from({ length: Math.max(0, 3 - me.plants.length) }, () => '<div class="po empty"><span>Empty slot</span></div>').join('')}</div></div>
    <div class="commit"></div>`;
  const dec = desk.querySelector('.dec'), commit = desk.querySelector('.commit');

  /* ---------- right: rivals strip + the world ---------- */
  stage.innerHTML = `<ul class="rivals" aria-label="Rivals">${rivals.map(p => `<li><button class="rv${done.includes(p.id) ? ' fin' : ''}" data-pid="${p.id}" aria-expanded="false">${coMark(p.co, 44)}<span class="rv-t"><span class="rv-n">${CO_BH[p.co].name}</span><span class="rv-s"><b class="num">${eur(p.money)}</b><b class="num">${p.cities.length}${shapeSVG('circle', 'currentColor', 10)}</b><span class="rv-p">${p.plants.map(pl => `<i style="--bg:${PLANT_BH[E.PLANTS[pl.n].type].bg};--k:${PLANT_BH[E.PLANTS[pl.n].type].ink}">${pl.n}</i>`).join('')}</span></span></span></button></li>`).join('')}</ul>
    <div class="world"><canvas></canvas><div class="tags"></div><div class="pins"></div></div>`;
  const world = stage.querySelector('.world'), cv = world.querySelector('canvas'), tags = world.querySelector('.tags'), pins = world.querySelector('.pins');
  stage.querySelectorAll('.rv').forEach(b => b.onclick = () => toggleRival(+b.dataset.pid, b));
  function toggleRival(pid, b) { const open = stage.querySelector('.rv-pop'); const was = open && +open.dataset.pid === pid; open?.remove(); stage.querySelectorAll('.rv').forEach(x => x.setAttribute('aria-expanded', 'false')); if (was) return;
    const p = V.players[pid]; const pop = h('div', 'rv-pop'); pop.dataset.pid = pid; b.setAttribute('aria-expanded', 'true');
    pop.innerHTML = `<div class="rp-h">${coMark(p.co, 40)}<div><b>${CO_BH[p.co].name}</b><span>${CO_BH[p.co].ability}</span></div></div><div class="rp-r">${p.plants.map(pl => poster(E, pl.n, { store: pl.store, size: 'sm' })).join('')}</div>
      <div class="rp-f"><span class="lbl">Fuel</span>${RES.map(r => p.pool[r] ? `<span>${fuel(r, 18)}<b class="num">${p.pool[r]}</b></span>` : '').join('') || '<span class="none">none</span>'}<span class="lbl">Power for</span><b class="num">${Q.capacity(S.players[pid])}</b></div>`;
    stage.appendChild(pop); const r = b.getBoundingClientRect(), sr = stage.getBoundingClientRect(), s = sr.width / stage.offsetWidth; pop.style.left = Math.min((r.left - sr.left) / s, stage.offsetWidth - 380) + 'px'; }

  const R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: !!o.preserve });
  const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type }); const asp = () => world.clientWidth / Math.max(1, world.clientHeight);
  const cam = attachCamera(R, cv, { onMove: () => place(), lim: { dist: [8, 90], x: [-12, 12], z: [-12, 12], pitch: [.4, 1.35] } });
  cam.set(W.frameAll(asp()), true); R.resize(); R.onFrame = () => place();
  const T = { root, C, R, W, cam, basket: {}, plan: [] };

  /* ---------- the decision per phase ---------- */
  const setCommit = (ghost, go, onGo, dis) => { commit.innerHTML = `<button class="btn ghost">${ghost}</button><button class="btn go"${dis ? ' disabled' : ''}>${go}</button>`; if (onGo) commit.querySelector('.go').onclick = onGo; return commit; };
  const head = (title) => `<div class="d-h"><span class="lbl">${PHASES[ph].name}</span><h2>${title}</h2></div>`;

  if (phase === 'auction') {
    const cur = V.plantMarket.current, fut = V.plantMarket.future; let sel = cur.find(n => Q.minBid(S, n) <= me.money) ?? cur[0]; let bid = Q.minBid(S, sel);
    const draw = () => {
      dec.innerHTML = `${head('Choose a plant to auction')}
        <div class="mk-now" role="listbox" aria-label="On sale now">${cur.map(n => `<button class="mk${n === sel ? ' sel' : ''}" role="option" aria-selected="${n === sel}" data-n="${n}">${poster(E, n, { size: 'sm', slots: false })}</button>`).join('')}</div>
        <div class="mk-fut"><span class="mk-l"><b>Coming later</b><span>Not for sale this round</span></span>${fut.map(n => { const q = E.PLANTS[n]; return `<span class="fu" style="--bg:${PLANT_BH[q.type].bg}"><b class="num">${n}</b><i></i></span>`; }).join('')}</div>
        <div class="bid"><div class="bid-l"><span class="lbl">Opening bid · plant ${sel}</span><span class="hint">Minimum ${eur(Q.minBid(S, sel))} · ${E.PLANTS[sel].cities} more ${E.PLANTS[sel].cities === 1 ? 'city' : 'cities'} of power</span></div>
          <div class="bid-r"><button class="b-st" data-d="-1" aria-label="Lower bid">−</button><b class="num bid-v"><span>${eur(bid)}</span></b><button class="b-st" data-d="1" aria-label="Raise bid">+</button><button class="b-st five" data-d="5" aria-label="Raise by five">+5</button></div></div>`;
      dec.querySelectorAll('.mk').forEach(b => b.onclick = () => { sel = +b.dataset.n; bid = Q.minBid(S, sel); draw(); });
      dec.querySelectorAll('.b-st').forEach(b => b.onclick = () => { bid = Math.max(Q.minBid(S, sel), Math.min(me.money, bid + +b.dataset.d)); draw(); });
      setCommit('Pass', `Open at ${eur(bid)}`, null, bid > me.money); };
    draw(); T.redraw = draw;
    /* drama: a rival raises; the number swells, flashes, the rival's mark slams in */
    T.rivalBid = async (pid = 1, by = 3) => { bid += by; const v = dec.querySelector('.bid-v'); const old = v.querySelector(':scope > span'); const nw = h('span', 'in', eur(bid)); v.appendChild(nw);
      dec.querySelector('.bid-by')?.remove(); const m = h('span', 'bid-by', `${coMark(V.players[pid].co, 48)}<span>${CO_BH[V.players[pid].co].name}<br>bids ${eur(bid)}</span>`); commit.querySelector('.go').innerHTML = `Raise to ${eur(bid + 1)}`; dec.querySelector('.bid').appendChild(m);
      const A = (el, kf, ms) => el.animate(kf, { duration: D.reduced ? 1 : ms / Math.max(.25, D.speed || 1), easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' }).finished;
      A(m, [{ transform: 'translateX(140%) rotate(90deg)' }, { transform: 'none' }], 420);
      await Promise.all([A(old, [{ transform: 'none' }, { transform: 'translateY(-110%)' }], 360), A(nw, [{ transform: 'translateY(110%)' }, { transform: 'none' }], 360)]); old.remove(); nw.classList.remove('in');
      await A(v, [{ transform: 'scale(1)', background: 'transparent' }, { transform: 'scale(1.22)', background: PAL.yellow, offset: .35 }, { transform: 'scale(1)', background: 'transparent' }], 620); };
  }

  if (phase === 'resources') {
    const need = { coal: 0, oil: 0, garbage: 0, uranium: 0 }; let hy = 0;
    P0.plants.forEach(n => { const q = E.PLANTS[n]; if (q.type === 'hybrid') hy += q.need; else if (need[q.type] != null) need[q.type] += q.need; });
    for (const r of RES) T.basket[r] = Math.max(0, need[r] - P0.pool[r]); const hyLeft = Math.max(0, hy - Math.max(0, P0.pool.coal - need.coal) - Math.max(0, P0.pool.oil - need.oil));
    if (hyLeft) { const c = Q.nextPrice(S, 'coal', T.basket.coal) ?? 99, oi = Q.nextPrice(S, 'oil', T.basket.oil) ?? 99; T.basket[c <= oi ? 'coal' : 'oil'] += hyLeft; }
    const caps = Q.caps(P0); const used = RES.filter(r => caps[r] || ((r === 'coal' || r === 'oil') && caps.hybrid));
    const price = (r, i) => E.PRICES[r][i];
    const cost = () => RES.reduce((s, r) => s + (T.basket[r] ? Q.buyCost(S, r, T.basket[r]) : 0), 0);
    const draw = () => { const tot = cost(), n = RES.reduce((s, r) => s + T.basket[r], 0);
      dec.innerHTML = `${head('Fuel for the next power phase')}<div class="lad">${RES.map(r => { const cap = E.CAP[r], left = S.resMarket[r], k = T.basket[r], first = cap - left; const mine = used.includes(r);
        const per = r === 'uranium' ? 1 : 3; const cols = cap / per;
        return `<div class="lr${mine ? '' : ' off'}" data-r="${r}"><div class="lr-h">${fuel(r, 26)}<b class="lr-n">${RES_BH[r].name}</b><span class="lr-s"><b class="num">${left}</b> left</span>
          ${mine ? `<span class="qty"><button data-r="${r}" data-d="-1" aria-label="One ${RES_BH[r].name} less">−</button><b class="num">${k}</b><button data-r="${r}" data-d="1" aria-label="One ${RES_BH[r].name} more">+</button></span><b class="num lr-c">${k ? eur(Q.buyCost(S, r, k)) : ''}</b>` : '<span class="lr-x">Your plants don’t burn this</span>'}</div>
          ${mine ? `<div class="lr-l" style="--cols:${cols}">${Array.from({ length: cols }, (_, ci) => `<div class="lc"><span class="num">${price(r, ci * per)}</span><div>${Array.from({ length: per }, (_, j) => { const i = ci * per + j; const sold = i < first, inB = !sold && i < first + k; return `<i class="${sold ? 'sold' : inB ? 'buy' : 'av'}">${fuel(r, 14, sold ? 'empty' : 'on')}</i>`; }).join('')}</div></div>`).join('')}</div>` : ''}</div>`; }).join('')}</div>
        <div class="sum"><span class="lbl">Pre-filled: exactly enough to power every plant</span><span><b class="num">${n}</b> units</span></div>`;
      dec.querySelectorAll('.qty button').forEach(b => b.onclick = () => { const r = b.dataset.r; const nx = Math.max(0, T.basket[r] + +b.dataset.d); const pool2 = { ...P0.pool }; RES.forEach(x => pool2[x] += x === r ? nx : T.basket[x]);
        if (nx <= S.resMarket[r] && Q.canHold(P0, pool2)) { T.basket[r] = nx; draw(); } });
      setCommit('Skip', `Buy for ${eur(tot)}`, () => snapAll(), tot > me.money); };
    draw();
    /* fuel flies from the ladder into the plant's storage, one unit at a time; each landing stamps the slot */
    async function snapAll() { const rootR = root.getBoundingClientRect(), s = rootR.width / root.offsetWidth; const loc = (e) => { const r = e.getBoundingClientRect(); return [(r.left - rootR.left) / s, (r.top - rootR.top) / s, r.width / s]; };
      const fx = h('div', 'fx'); root.appendChild(fx);
      for (const r of RES) { const srcs = [...dec.querySelectorAll(`.lr[data-r="${r}"] i.buy`)]; for (const src of srcs) {
        const slot = [...desk.querySelectorAll('.mine .po')].flatMap(p => { const q = E.PLANTS[+p.dataset.n]; return q && (q.type === r || (q.type === 'hybrid' && (r === 'coal' || r === 'oil'))) ? [...p.querySelectorAll('.po-sl i:not(.on)')] : []; })[0];
        if (!slot) break; const [x0, y0, w0] = loc(src), [x1, y1, w1] = loc(slot); const tok = h('i', 'fly', fuel(r, 14)); Object.assign(tok.style, { left: x0 + 'px', top: y0 + 'px', width: w0 + 'px', height: w0 + 'px' }); fx.appendChild(tok); src.className = 'sold'; src.innerHTML = fuel(r, 14, 'empty');
        await tok.animate([{ transform: 'none' }, { transform: `translate(${x1 - x0}px, 0) rotate(90deg)`, offset: .55 }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) rotate(180deg) scale(${w1 / w0})` }], { duration: D.reduced ? 1 : 560 / Math.max(.25, D.speed || 1), easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' }).finished;
        tok.remove(); slot.classList.add('on'); slot.innerHTML = fuel(r, 15); slot.animate([{ transform: 'scale(1.5)', background: PAL.red }, { transform: 'none', background: PAL.paper }], { duration: D.reduced ? 1 : 260, easing: 'cubic-bezier(.7,0,.2,1)' }); } }
      fx.remove(); }
    T.snapAll = snapAll;
  }

  if (phase === 'build') {
    let opts = Q.buildOptions(S, P0).slice(0, 7);
    const routes = Object.fromEntries(opts.map(x => [x.city, Q.linkPath(S, P0, x.city)]));
    const lineSet = new Set(); opts.forEach(x => routes[x.city].forEach(([a, b]) => lineSet.add(a + '|' + b)));
    const draw = () => { const tot = T.plan.reduce((s, c) => s + c.cost, 0); const left = me.money - tot;
      dec.innerHTML = `${head('Grow your grid')}<p class="d-p">The map switched to the grid diagram. Each city shows what it costs to connect; tap one to see its route.</p>
        <ol class="opts">${opts.map(x => { const i = T.plan.findIndex(c => c.city === x.city); const can = i >= 0 || x.cost <= left; return `<li><button class="op${i >= 0 ? ' on' : ''}${can ? '' : ' no'}" data-c="${x.city}"${can ? '' : ' aria-disabled="true"'}><b class="op-i num">${i >= 0 ? i + 1 : ''}</b><span class="op-n">${CITY[x.city].name}</span><span class="op-d">line ${eur(x.conn)} + city ${eur(x.slot)}</span><b class="num op-c">${eur(x.cost)}</b></button></li>`; }).join('')}</ol>
        <div class="sum"><span class="lbl">After this turn</span><span><b class="num">${me.cities.length + T.plan.length}</b> ${me.cities.length + T.plan.length === 1 ? 'city' : 'cities'} · ${eur(left)} left</span></div>`;
      dec.querySelectorAll('.op').forEach(b => b.onclick = () => pick(b.dataset.c));
      setCommit(T.plan.length ? 'Undo' : 'Pass', T.plan.length ? `Build ${T.plan.length} for ${eur(tot)}` : 'Choose a city', () => buildAll(), !T.plan.length);
      commit.querySelector('.ghost').onclick = () => { T.plan.pop(); draw(); drawPins(); W.highlight([]); };
      drawPins(); };
    const pick = (id) => { const i = T.plan.findIndex(c => c.city === id); const x = opts.find(c => c.city === id); const left = me.money - T.plan.reduce((s, c) => s + c.cost, 0);
      if (i >= 0) T.plan.splice(i, 1); else if (x.cost <= left) T.plan.push(x); W.highlight(routes[id]); draw(); };
    function drawPins() { pins.replaceChildren(); tags.replaceChildren(); const left = me.money - T.plan.reduce((s, c) => s + c.cost, 0);
      W.lines.filter(l => l.on && !l.co).forEach(l => { const k = l.a + '|' + l.b, k2 = l.b + '|' + l.a; const t = h('span', `tag${lineSet.has(k) || lineSet.has(k2) ? ' route' : ''}`, `<span class="num">${l.cost}</span>`); t._l = l; tags.appendChild(t); });
      opts.forEach(x => { const i = T.plan.findIndex(c => c.city === x.city); const can = i >= 0 || x.cost <= left;
        const b = h('button', `pin${i >= 0 ? ' on' : ''}${can ? '' : ' no'}`, `<b class="num">${i >= 0 ? '✓' : eur(x.cost)}</b><span>${CITY[x.city].name}</span>`); b.dataset.c = x.city; b.setAttribute('aria-label', `${CITY[x.city].name}, ${x.cost} euros`); b.onclick = () => pick(x.city); pins.appendChild(b); });
      place(); }
    async function buildAll() { const list = T.plan.slice(); T.plan = []; pins.replaceChildren(); tags.replaceChildren(); W.highlight([]);
      for (const c of list) { const path = routes[c.city]; const ids = [...new Set(path.flat())]; await cam.fly(W.frameIds(ids.length ? ids : [c.city], asp()), 900);
        for (const [a, b] of path) if (!W.lines.find(l => l.co === me.co && ((l.a === a && l.b === b) || (l.a === b && l.b === a)))) await W.build(me.co, a, b); if (!path.length) await W.build(me.co, c.city, c.city); }
      /* settle into the desk: cash counts down, the city count steps up */
      const spent = list.reduce((a, c) => a + c.cost, 0), m0 = me.money; me.money -= spent; list.forEach(c => me.cities.push(c.city)); opts = opts.filter(x => !me.cities.includes(x.city));
      const cash = desk.querySelector('[data-cash]'), cty = desk.querySelector('[data-cities]');
      cty.innerHTML = `${me.cities.length}<small>/${Q.capacity(P0)}</small>`; cty.animate([{ background: PAL.yellow }, { background: 'transparent' }], { duration: D.reduced ? 1 : 700 });
      await Promise.all([W.morph(0, 1300), cam.fly(W.frameAll(asp()), 1300), tween(D.reduced ? 0 : 900, k => { cash.innerHTML = eur(Math.round(m0 - spent * k)); }, { ease: 'out' })]); draw(); pins.replaceChildren(); tags.replaceChildren(); }
    T.enter = async () => { await Promise.all([W.morph(1, 1300), cam.fly(W.frameIds([...me.cities, ...opts.map(x => x.city)], asp()), 1300)]); draw(); };
    T.pick = pick; T.buildAll = buildAll; T.draw = draw;
    dec.innerHTML = head('Grow your grid'); setCommit('Pass', 'Choose a city', null, true);
  }

  if (phase === 'power') {
    const best = Q.bestPower(S, P0); const o2 = Q.powerOptions(S, P0, best) || { use: {}, powered: 0 }; const pay = PAY[Math.min(o2.powered, 20)];
    dec.innerHTML = `${head('Power your cities')}<div class="pw">${P0.plants.map(n => { const on = best.includes(n); const q = E.PLANTS[n]; return `<div class="pw-r${on ? ' on' : ''}"><span class="pw-k">${on ? '✓' : ''}</span>${poster(E, n, { size: 'sm', slots: false })}<span class="pw-u">${on ? (q.need ? `burns ${q.need} ${q.type === 'hybrid' ? 'coal or oil' : RES_BH[q.type]?.name.toLowerCase() || ''}` : 'free') : 'idle'}</span><b class="num">${on ? q.cities : 0}${shapeSVG('circle', 'currentColor', 12)}</b></div>`; }).join('')}</div>
      <div class="pw-sum"><div><span class="lbl">Cities powered</span><b class="num big">${o2.powered}<small>/${me.cities.length}</small></b></div><div><span class="lbl">Income</span><b class="num big" data-pay>${eur(pay)}</b></div></div>`;
    setCommit('Change', `Power ${o2.powered} for ${eur(pay)}`, () => powerSeq());
    async function powerSeq() { const ids = me.cities.slice(0, o2.powered); W.unlight();
      /* fly low to your network, light the towers one by one, then swing round them */
      if (ids.length) { const f = W.frameIds(ids, asp(), 'geo'); await cam.fly({ ...f, yaw: -.9, pitch: .5, dist: f.dist * .75 }, 1400); await W.light(ids, me.co); await cam.fly({ ...f, yaw: .5, pitch: .68, dist: f.dist * .85 }, 1800); }
      const tl = h('div', 'tally', `<span class="lbl">Income</span><b class="num">${eur(0)}</b><span class="t-s">${o2.powered} ${o2.powered === 1 ? 'city' : 'cities'} powered</span>`); root.appendChild(tl); const b = tl.querySelector('b');
      await tween(D.reduced ? 0 : 1200, k => { b.innerHTML = eur(Math.round(pay * k)); }, { ease: 'out' }); await wait(900);
      const cash = desk.querySelector('[data-cash]'); await tween(D.reduced ? 0 : 600, k => { cash.innerHTML = eur(Math.round(me.money + pay * k)); }, { ease: 'out' });
      tl.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-30px)' }], { duration: 400, fill: 'both' }).finished.then(() => tl.remove()); cam.fly(W.frameAll(asp()), 1200); }
    T.powerSeq = powerSeq;
  }

  /* ---------- DOM overlays over the world ---------- */
  function place() { pins.querySelectorAll('.pin').forEach(b => { const p = W.project(b.dataset.c); b.style.transform = `translate(${p.x}px, ${p.y}px)`; });
    tags.querySelectorAll('.tag').forEach(t => { const p = W.projectLine(t._l); const vis = p.x > 10 && p.y > 10 && p.x < world.clientWidth - 10 && p.y < world.clientHeight - 10; t.style.transform = `translate(${p.x}px, ${p.y}px)`; t.hidden = !vis; }); }

  /* ---------- full-screen phase gate: waits for Continue ---------- */
  T.gate = () => new Promise(res => { const p = PHASES[ph]; const g = h('div', `gate g-${p.id}`); g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', `${p.name} phase`);
    g.innerHTML = `<div class="g-shape">${shapeSVG(p.shape, 'currentColor', 520)}</div><div class="g-bar"></div>
      <div class="g-t"><span class="lbl">Round ${V.round} · Phase ${ph + 1} of 4</span><h1>${p.name}</h1><p>${p.rule}</p>
      <div class="g-o"><span class="lbl">Order</span>${order.map((pid, i) => `<span class="g-p">${coMark(S.players[pid].co, 40)}<small>${i + 1}</small></span>`).join('')}</div>
      <button class="btn go g-go">Continue</button></div>`;
    root.appendChild(g); const A = (el, kf, ms, delay = 0) => el.animate(kf, { duration: D.reduced ? 1 : ms, delay: D.reduced ? 0 : delay, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' }).finished;
    A(g.querySelector('.g-shape'), [{ transform: 'translateX(-120%) rotate(-90deg)' }, { transform: 'none' }], 900);
    A(g.querySelector('.g-bar'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], 600, 350);
    A(g.querySelector('.g-t'), [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], 600, 550);
    const go = g.querySelector('.g-go'); setTimeout(() => go.focus({ preventScroll: true }), 50);
    go.onclick = async () => { await A(g, [{ transform: 'none' }, { transform: 'translateY(-100%)' }], 650); g.remove(); res(); if (T.enter) T.enter(); }; });
  T.destroy = () => { R.destroy(); root.remove(); };
  if (o.gate !== false) T.gate(); else if (T.enter) T.enter();
  return T;
}
