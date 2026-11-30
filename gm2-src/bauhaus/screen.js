/* GM2 Bauhaus — first play-screen composition on a real seeded engine game.
   Asymmetric grid: the world takes the large field, one decision panel on the right, your company along the
   bottom, rivals as a compact row at the top. Large type, few elements, one decision at a time. */
import { createController } from '../studio/play.js';
import { createAI } from '../engine/ai.js';
import { createRenderer } from '../studio/gl.js';
import { attachCamera } from '../studio/world.js';
import { DE } from '../studio/state.js';
import { createBHWorld } from './world.js';
import { PAL, RES, RES_BH, PLANT_BH, CO_BH, PHASES, shapeSVG, resGlyph, coMark } from './tokens.js';

const TARGET = {
  auction: s => s.round >= 5 && s.fsm === 'PHASE_2_SELECT_PLANT' && s.auc.chooser === 0,
  resources: s => s.round >= 4 && s.fsm === 'PHASE_3_BUY_RESOURCES' && s.seq[s.seqIdx] === 0,
  build: s => s.round >= 4 && s.fsm === 'PHASE_4_BUILD_CITIES' && s.seq[s.seqIdx] === 0,
};
function ffwd(C, cond) { const AI = createAI(C.E); let g = 0; while (!cond(C.ES) && C.ES.fsm !== 'GAME_OVER' && g++ < 6000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state; }
const CITY = Object.fromEntries(DE.cities.map(c => [c.id, c]));
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const eur = (v) => `<span class="eur">€</span>${v}`;

/* a plant card: colour band with the number, fuel in, cities out, storage slots */
export function plantCard(E, n, o = {}) {
  const q = E.PLANTS[n]; const t = PLANT_BH[q.type]; const fuel = q.type === 'hybrid' ? ['coal', 'oil'] : RES.includes(q.type) ? [q.type] : [];
  const store = o.store || {}; const filled = []; for (const r of RES) for (let i = 0; i < (store[r] || 0); i++) filled.push(r);
  const slots = q.need ? Array.from({ length: q.need * 2 }, (_, i) => `<i class="slot${filled[i] ? ' on' : ''}">${filled[i] ? resGlyph(filled[i], 18) : ''}</i>`).join('') : '';
  return `<div class="pc ${o.size || 'md'}${o.sel ? ' sel' : ''}${o.dim ? ' dim' : ''}" data-n="${n}" style="--band:${t.col};--bk:${t.ink}">
    <div class="pc-band"><b class="pc-n num">${n}</b><span class="pc-t">${t.label}</span></div>
    <div class="pc-body"><div class="pc-io"><span class="pc-in">${q.need ? `<b class="num">${q.need}</b>${fuel.map(r => resGlyph(r, 20)).join('<i class="or">/</i>')}` : '<span class="free">no fuel</span>'}</span>
      <span class="pc-arrow" aria-hidden="true"></span><span class="pc-out"><b class="num">${q.cities}</b><small>${q.cities === 1 ? 'city' : 'cities'}</small></span></div>
      ${o.slots !== false && q.need ? `<div class="pc-slots">${slots}</div>` : ''}</div></div>`;
}

export function mountScreen(host, o = {}) {
  const land = o.orient !== 'portrait'; const w = land ? 1180 : 820, hh = land ? 820 : 1180; const phase = o.phase || 'resources';
  const root = h('div', `bh screen ${land ? 'land' : 'port'} ph-${phase}`); root.dataset.type = o.type || 'dessau';
  Object.assign(root.style, { width: w + 'px', height: hh + 'px' }); host.appendChild(root);
  const C = createController({ players: o.players || 4, humans: [0], seed: o.seed || 2027 }); ffwd(C, TARGET[phase]);
  const E = C.E, Q = C.Q, S = C.ES, V = C.view(); const me = V.players[0]; const rivals = V.players.slice(1);

  /* ---------- top: round, phase rail, rivals ---------- */
  const top = h('header', 'top');
  const ph = PHASES.findIndex(p => p.id === phase);
  top.innerHTML = `<div class="round"><span class="lbl">Round</span><b class="num">${String(V.round).padStart(2, '0')}</b></div>
    <ol class="rail" aria-label="Phases">${PHASES.map((p, i) => `<li class="${i < ph ? 'done' : i === ph ? 'now' : ''}"${i === ph ? ' aria-current="step"' : ''}>${shapeSVG(p.shape, 'currentColor', 18)}<span>${p.name}</span></li>`).join('')}</ol>
    <div class="step"><span class="lbl">Step</span><b class="num">${['I', 'II', 'III'][V.step - 1]}</b></div>
    <ul class="rivals" aria-label="Rivals">${rivals.map(p => `<li class="rv${V.done.includes(p.id) ? ' done' : ''}">${coMark(p.co, 36)}<div class="rv-t"><span class="rv-n">${CO_BH[p.co].name}</span><span class="rv-s"><b class="num">${eur(p.money)}</b><b class="num rv-c">${shapeSVG('ring', 'currentColor', 14)}${p.cities.length}</b></span><span class="rv-p">${p.plants.map(pl => `<i style="--band:${PLANT_BH[E.PLANTS[pl.n].type].col};--bk:${PLANT_BH[E.PLANTS[pl.n].type].ink}">${pl.n}</i>`).join('')}</span></div></li>`).join('')}</ul>`;

  /* ---------- world ---------- */
  const field = h('div', 'field'); const cv = h('canvas'); field.appendChild(cv); const pins = h('div', 'pins'); field.appendChild(pins);
  /* ---------- decision panel ---------- */
  const panel = h('section', 'panel'); panel.setAttribute('aria-label', 'Your decision');
  /* ---------- your company ---------- */
  const seat = h('section', 'seat'); seat.setAttribute('aria-label', 'Your company');
  root.append(top, field, panel, seat);

  const R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: !!o.preserve });
  const Wd = createBHWorld(R, V, { variant: o.map || 'geo' }); const f0 = Wd.frame(field.clientWidth / Math.max(1, field.clientHeight)); const cam = attachCamera(R, cv, { onMove: () => placePins(), lim: { dist: [f0.dist * .3, f0.dist * 1.25] } });
  cam.set(f0, true); R.resize();

  const cap = Q.capacity(S.players[0]);
  seat.innerHTML = `<div class="who">${coMark(me.co, 48)}<div><div class="lbl">You</div><div class="co-n">${CO_BH[me.co].name}</div></div><div class="co-a">${CO_BH[me.co].ability}</div></div>
    <div class="stats"><div class="stat"><span class="lbl">Cash</span><b class="num big">${eur(me.money)}</b></div>
    <div class="stat"><span class="lbl">Cities · power</span><b class="num big">${me.cities.length}<small> / ${cap}</small></b></div></div>
    <div class="mine">${me.plants.map(pl => plantCard(E, pl.n, { store: pl.store, size: 'md' })).join('')}</div>`;

  /* ---------- the decision per phase ---------- */
  const T = { root, C, R, Wd, cam, basket: {}, plan: [] };
  if (phase === 'auction') {
    const cur = V.plantMarket.current, fut = V.plantMarket.future; let sel = cur.find(n => Q.minBid(S, n) <= me.money) ?? cur[0]; let bid = Q.minBid(S, sel);
    const draw = () => { const q = E.PLANTS[sel];
      panel.innerHTML = `<div class="p-h"><span class="lbl">Auction</span><h2>Choose a plant to auction</h2></div>
        <div class="mkt"><div class="mkt-r" role="listbox" aria-label="Available now">${cur.map(n => `<button class="mini${n === sel ? ' on' : ''}" data-n="${n}" role="option" aria-selected="${n === sel}" style="--band:${PLANT_BH[E.PLANTS[n].type].col};--bk:${PLANT_BH[E.PLANTS[n].type].ink}"><b class="num">${n}</b><span class="mi-io">${E.PLANTS[n].need ? `<span>${E.PLANTS[n].need}${resGlyph(E.PLANTS[n].type === 'hybrid' ? 'coal' : E.PLANTS[n].type, 13)}</span>` : '<span>free</span>'}<span>▸ ${E.PLANTS[n].cities}</span></span></button>`).join('')}</div>
          <div class="mkt-f"><span class="lbl">Next</span>${fut.map(n => `<i class="num">${n}</i>`).join('')}</div></div>
        <div class="lot">${plantCard(E, sel, { size: 'lg', slots: false })}</div>
        <div class="bid"><span class="lbl">Your opening bid</span><div class="bid-row"><button class="b-step" data-d="-1" aria-label="Lower bid">−</button><b class="num bid-v">${eur(bid)}</b><button class="b-step" data-d="1" aria-label="Raise bid">+</button></div>
          <span class="hint">Minimum ${eur(Q.minBid(S, sel))} · you have ${eur(me.money)}</span></div>
        <div class="commit"><button class="btn ghost">Pass</button><button class="btn go">Open at ${eur(bid)}</button></div>`;
      panel.querySelectorAll('.mini').forEach(b => b.onclick = () => { sel = +b.dataset.n; bid = Q.minBid(S, sel); draw(); });
      panel.querySelectorAll('.b-step').forEach(b => b.onclick = () => { bid = Math.max(Q.minBid(S, sel), Math.min(me.money, bid + +b.dataset.d)); draw(); }); };
    draw();
  }
  if (phase === 'resources') {
    const p = S.players[0]; const need = { coal: 0, oil: 0, garbage: 0, uranium: 0 }; let hy = 0;
    p.plants.forEach(n => { const q = E.PLANTS[n]; if (q.type === 'hybrid') hy += q.need; else if (need[q.type] != null) need[q.type] += q.need; });
    const pool = { ...p.pool }; for (const r of RES) T.basket[r] = Math.max(0, need[r] - pool[r]); const hyLeft = Math.max(0, hy - Math.max(0, pool.coal - need.coal) - Math.max(0, pool.oil - need.oil));
    if (hyLeft) { const c = Q.nextPrice(S, 'coal', T.basket.coal) ?? 99, oi = Q.nextPrice(S, 'oil', T.basket.oil) ?? 99; T.basket[c <= oi ? 'coal' : 'oil'] += hyLeft; }
    const caps = Q.caps(p); const used = RES.filter(r => caps[r] || ((r === 'coal' || r === 'oil') && caps.hybrid));
    const cost = () => RES.reduce((s, r) => s + (T.basket[r] ? Q.buyCost(S, r, T.basket[r]) : 0), 0);
    const draw = () => { const tot = cost(); const n = RES.reduce((s, r) => s + T.basket[r], 0);
      panel.innerHTML = `<div class="p-h"><span class="lbl">Resources</span><h2>Fuel for the next power phase</h2></div>
        <div class="rails">${RES.map(r => { const d = RES_BH[r]; const left = S.resMarket[r]; const k = T.basket[r]; const np = Q.nextPrice(S, r, k); const mine = used.includes(r);
          return `<div class="rr${mine ? '' : ' off'}" data-r="${r}"><span class="rr-g">${resGlyph(r, 36)}</span><div class="rr-t"><span class="rr-n">${d.name}</span><span class="rr-s"><b class="num">${left}</b> left · next ${np == null ? '—' : eur(np)}</span>
            <span class="rr-bar" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => `<i class="${i < Math.ceil(left / (E.CAP[r] / 8)) ? 'on' : ''}"></i>`).join('')}</span></div>
            ${mine ? `<div class="qty"><button data-r="${r}" data-d="-1" aria-label="One ${d.name} less">−</button><b class="num">${k}</b><button data-r="${r}" data-d="1" aria-label="One ${d.name} more">+</button></div>` : '<span class="rr-x">not used</span>'}</div>`; }).join('')}</div>
        <div class="sum"><span class="lbl">Suggested: exactly enough to power every plant</span><span class="sum-v"><b class="num">${n}</b> units <b class="num">${eur(tot)}</b></span></div>
        <div class="commit"><button class="btn ghost">Skip</button><button class="btn go"${tot > me.money ? ' disabled' : ''}>Buy for ${eur(tot)}</button></div>`;
      panel.querySelectorAll('.qty button').forEach(b => b.onclick = () => { const r = b.dataset.r; const nx = Math.max(0, T.basket[r] + +b.dataset.d); const pool2 = { ...p.pool }; RES.forEach(x => pool2[x] += x === r ? nx : T.basket[x]);
        if (nx <= S.resMarket[r] && Q.canHold(p, pool2)) { T.basket[r] = nx; draw(); } }); };
    draw();
  }
  if (phase === 'build') {
    const p = S.players[0]; const opts = Q.buildOptions(S, p).slice(0, 7);
    const draw = () => { const tot = T.plan.reduce((s, c) => s + c.cost, 0);
      panel.innerHTML = `<div class="p-h"><span class="lbl">Build</span><h2>Tap cities on the map to grow your grid</h2></div>
        <ol class="plan">${T.plan.length ? T.plan.map((c, i) => `<li><b class="num">${i + 1}</b><span>${CITY[c.city].name}</span><small>line ${eur(c.conn)} + slot ${eur(c.slot)}</small><b class="num">${eur(c.cost)}</b></li>`).join('') : '<li class="empty">No city chosen yet. The cheapest are marked on the map.</li>'}</ol>
        <div class="sum"><span class="lbl">Cities after this turn</span><span class="sum-v"><b class="num">${me.cities.length + T.plan.length}</b> cities <b class="num">${eur(tot)}</b></span></div>
        <div class="commit"><button class="btn ghost"${T.plan.length ? '' : ' disabled'}>Undo</button><button class="btn go"${T.plan.length && tot <= me.money ? '' : ' disabled'}>${T.plan.length ? `Build ${T.plan.length} for ${eur(tot)}` : 'Choose a city'}</button></div>`;
      panel.querySelector('.btn.ghost').onclick = () => { T.plan.pop(); draw(); drawPins(); };
      panel.querySelector('.btn.go').onclick = async () => { const list = T.plan.slice(); T.plan = []; draw(); drawPins(true);
        for (const c of list) { const from = nearestOwned(c.city); await Wd.build(me.co, from, c.city); } };
    };
    const nearestOwned = (id) => { const own = me.cities.concat(); const L = Wd.links.filter(l => (l.a === id && own.includes(l.b)) || (l.b === id && own.includes(l.a)));
      return L.length ? (L[0].a === id ? L[0].b : L[0].a) : (own[0] || id); };
    T.opts = opts; T.draw = draw;
    const drawPins = (clear) => { pins.replaceChildren(); if (clear) return; for (const o2 of opts) { const on = T.plan.some(c => c.city === o2.city);
      const b = h('button', `pin${on ? ' on' : ''}`, `<b class="num">${on ? '✓' : o2.cost}</b>`); b.dataset.c = o2.city; b.setAttribute('aria-label', `${CITY[o2.city].name}, ${o2.cost} euros`);
      b.onclick = () => { const i = T.plan.findIndex(c => c.city === o2.city); if (i >= 0) T.plan.splice(i, 1); else T.plan.push(o2); draw(); drawPins(); }; pins.appendChild(b); } placePins(); };
    T.drawPins = drawPins; draw(); drawPins();
    cam.set(Wd.frameIds([...me.cities, ...opts.map(x => x.city)], field.clientWidth / Math.max(1, field.clientHeight)), true);
  }
  function placePins() { pins.querySelectorAll('.pin').forEach(b => { const p = Wd.projectCity(b.dataset.c); b.style.transform = `translate(${p.x}px, ${p.y}px)`; }); }
  R.onFrame = () => placePins();
  T.destroy = () => { R.destroy(); root.remove(); };
  return T;
}
