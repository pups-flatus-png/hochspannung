/* GM2 Bauhaus round 4 — play screen. The diagram is the map for the whole game (three map studies: transit, relief, night).
   Round 3 notes:
   Desk (paper, left) reads top to bottom: phase → decision → you (mat + plants) → act. It is wider in Auction and Resources,
   where the map steps back. The order of play lives on the stage as a strip; the active player is enlarged, finished players marked.
   Build stays in the diagram until the next phase gate. Power lights the network and steps through the cities-to-cash table. */
import { createController } from '../../studio/play.js';
import { createAI } from '../../engine/ai.js';
import { createRenderer } from '../../studio/gl.js';
import { attachCamera } from '../../studio/world.js';
import { DE } from '../../studio/state.js';
import { tween, D } from '../../studio/director.js';
import { createStage, STYLES } from './stage.js';
import { RESUPPLY } from '../../engine/engine.js';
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
  const style = o.style || 'relief'; const root = h('div', `bh3 bh4 bh5 screen ph-${phase} sty-${style}`); Object.assign(root.style, { width: w + 'px', height: hh + 'px' }); root.style.setProperty('--desk', DESK[phase] + 'px'); host.appendChild(root);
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
      <div class="mat5"><button class="mat-mk" aria-expanded="false" aria-label="${CO_BH[me.co].name}: abilities and strategy">${coMark(me.co, 60)}<i class="mk-i" aria-hidden="true">i</i></button>
        <div class="mat-id"><b>${CO_BH[me.co].name}</b><small>You</small></div>
        <div class="mat-cash"><span class="lbl">Cash</span><b class="num" data-cash>${eur(me.money)}</b></div>
        <dl class="mat-sub"><div><dt class="lbl">Income</dt><dd class="num" data-inc>${eur(income())}</dd></div><div><dt class="lbl">Cities</dt><dd class="num" data-cities>${me.cities.length}</dd></div><div><dt class="lbl">Power for</dt><dd class="num">${cap}</dd></div></dl></div>
      <div class="mine-r">${me.plants.map(pl => poster(E, pl.n, { store: pl.store, size: phase === 'auction' ? 'sm' : 'md' })).join('')}${Array.from({ length: Math.max(0, 3 - me.plants.length) }, () => '<div class="po empty"><span>Empty slot</span></div>').join('')}</div>
    </section>
    <div class="commit"></div>`;
  const dec = desk.querySelector('.dec'), commit = desk.querySelector('.commit');
  /* tap your company mark: abilities and strategy open in a card above the mat */
  const coCard = (co, cls = '') => `<div class="co-card ${cls}" style="--c:${CO_BH[co].col};--k:${CO_BH[co].ink}"><div class="cc-h">${coMark(co, 72)}<div><span class="lbl">Company</span><b>${CO_BH[co].name}</b></div></div>
      <div class="cc-r"><span class="lbl">Ability</span><p>${CO_BH[co].ability}</p></div><div class="cc-r"><span class="lbl">Strategy</span><p>${CO_BH[co].strategy || ''}</p></div></div>`;
  { const mb = desk.querySelector('.mat-mk'); mb.onclick = () => { const was = desk.querySelector('.co-pop'); was?.remove(); mb.setAttribute('aria-expanded', !was);
      if (was) return; const pop = h('div', 'co-pop', coCard(me.co)); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', CO_BH[me.co].name); desk.appendChild(pop); A(pop, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280); }; }

  /* ---------- stage: order of play + world ---------- */
  const active = 0;
  stage.innerHTML = `<ol class="order" aria-label="Order of play">${order.map((pid, i) => { const p = V.players[pid]; const fin = done.includes(pid);
      return `<li class="${pid === active ? 'act' : ''}${fin ? ' fin' : ''}${pid === 0 ? ' me' : ''}" style="--c:${CO_BH[p.co].col}"><button class="pl" data-pid="${pid}" aria-expanded="false" aria-label="${i + 1}. ${CO_BH[p.co].name}${fin ? ', finished' : ''}"><span class="pl-k num">${i + 1}</span>${coMark(p.co, pid === active ? 50 : 42)}
        <span class="pl-t">${pid === active ? `<span class="pl-n">${pid === 0 ? 'Your turn' : CO_BH[p.co].name}</span>` : ''}<span class="pl-s"><b class="num pl-cash">${eur(p.money)}</b><b class="num" title="Cities">${p.cities.length}<i class="city-ic"></i></b><b class="num pl-cap" title="Can power">${Q.capacity(S.players[pid])}<i class="bolt" aria-hidden="true"></i></b></span>
        ${pid === active ? `<span class="pl-p">${p.plants.map(pl => `<i style="--bg:${PLANT_BH[E.PLANTS[pl.n].type].bg};--k:${PLANT_BH[E.PLANTS[pl.n].type].ink}">${pl.n}</i>`).join('')}</span>` : ''}</span>
        ${fin ? '<span class="pl-f" aria-label="finished">✓</span>' : ''}</button></li>`; }).join('')}</ol>
    <div class="world"><canvas></canvas><div class="regs"></div><div class="tags"></div><div class="pins"></div>
</div>`;
  const world = stage.querySelector('.world'), cv = world.querySelector('canvas'), tags = world.querySelector('.tags'), pins = world.querySelector('.pins'), regs = world.querySelector('.regs');
  stage.querySelectorAll('.pl').forEach(b => b.onclick = () => togglePlayer(+b.dataset.pid, b));
  /* menu (round 5): rival turns and the rest live here, out of the map */
  { const ob = stage.querySelector('.order'); const li = h('li', 'menu-li', `<button class="menu-b" aria-expanded="false" aria-label="Menu"><i></i><i></i><i></i></button>`); ob.appendChild(li);
    const mb = li.querySelector('button'); mb.onclick = () => { const was = stage.querySelector('.menu'); was?.remove(); mb.setAttribute('aria-expanded', !was); if (was) return;
      const m = h('div', 'menu', `<div class="mn-g" role="group" aria-label="Rival turns"><span class="lbl">Rival turns</span><div class="mn-seg"><button aria-pressed="${T.rivals !== 'fast'}" data-v="watch">Watch</button><button aria-pressed="${T.rivals === 'fast'}" data-v="fast">Fast</button></div></div>
        <button class="mn-i">Rules</button><button class="mn-i">Settings</button><button class="mn-i">Save and leave</button>`); stage.appendChild(m); A(m, [{ transform: 'translateY(-10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240);
      m.querySelectorAll('.mn-seg button').forEach(b => b.onclick = () => { T.rivals = b.dataset.v; m.querySelectorAll('.mn-seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); }); }; stage._menu = () => mb.click(); }
  function togglePlayer(pid, b) { const open = stage.querySelector('.rv-pop'); const was = open && +open.dataset.pid === pid; open?.remove(); stage.querySelectorAll('.pl').forEach(x => x.setAttribute('aria-expanded', 'false')); W.setSpot(null);
    if (was) return; const p = V.players[pid]; const pop = h('div', 'rv-pop'); pop.dataset.pid = pid; b.setAttribute('aria-expanded', 'true'); W.setSpot(p.co);
    pop.style.setProperty('--c', CO_BH[p.co].col); pop.innerHTML = `<div class="rp-h">${coMark(p.co, 40)}<div><b>${CO_BH[p.co].name}</b><span>${CO_BH[p.co].ability}</span></div><span class="rp-net"><i style="background:${PAL.yellow}"></i>Network lit on the map</span></div><div class="rp-r">${p.plants.map(pl => poster(E, pl.n, { store: pl.store, size: 'sm' })).join('')}</div>
      <div class="rp-f"><span class="lbl">Fuel</span>${RES.map(r => p.pool[r] ? `<span>${fuel(r, 18)}<b class="num">${p.pool[r]}</b></span>` : '').join('') || '<span class="none">none</span>'}<span class="lbl">Power for</span><b class="num">${Q.capacity(S.players[pid])}</b></div>`;
    stage.appendChild(pop); const sr = stage.getBoundingClientRect(), sc = sr.width / stage.offsetWidth, br = b.getBoundingClientRect();
    const cx = (br.left - sr.left + br.width / 2) / sc; const pw = pop.offsetWidth; const left = Math.max(12, Math.min(stage.offsetWidth - pw - 12, cx - pw / 2));
    pop.style.left = left + 'px'; pop.style.top = ((br.bottom - sr.top) / sc + 12) + 'px'; pop.style.setProperty('--nx', (cx - left) + 'px'); }

  const R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: !!o.preserve });
  const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type, style, me: me.co }); const asp = () => world.clientWidth / Math.max(1, world.clientHeight);
  const cam = attachCamera(R, cv, { onMove: () => place(), lim: { dist: [8, 90], x: [-12, 12], z: [-12, 12], pitch: [.4, 1.35] } });
  cam.set(W.frameAll(asp()), true); R.resize(); R.onFrame = () => place();
  regs.innerHTML = W.regionLabels.map((r, i) => r.on ? `<span class="reg" data-i="${i}">${r.name}</span>` : '').join('');
  const T = { root, C, R, W, cam, basket: {}, plan: [], menu: () => stage._menu() };

  const setCommit = (ghost, go, onGo, dis) => { commit.innerHTML = `<button class="btn ghost">${ghost}</button><button class="btn go"${dis ? ' disabled' : ''}>${go}</button>`; if (onGo) commit.querySelector('.go').onclick = onGo; return commit; };
  const head = (title, sub) => `<div class="d-h"><span class="lbl">${PHASES[ph].name}</span><h2>${title}</h2>${sub ? `<p class="d-p">${sub}</p>` : ''}</div>`;

  /* ================= AUCTION ================= */
  if (phase === 'auction') {
    const cur = V.plantMarket.current, fut = V.plantMarket.future; let sel = cur.find(n => Q.minBid(S, n) <= me.money) ?? cur[0]; let bid = Q.minBid(S, sel); const kind = o.bid || 'buttons';
    const cols = () => cur.map(n => n === sel ? '1.5fr' : '1fr').join(' ');
    const ctl = () => { const mn = Q.minBid(S, sel), mx = me.money;
      if (kind === 'slider') return `<div class="bid-r sl"><b class="num bid-v"><span>${eur(bid)}</span></b><input type="range" min="${mn}" max="${mx}" value="${bid}" aria-label="Bid"><span class="sl-l num"><span>${mn}</span><span>${mx}</span></span></div>`;
      if (kind === 'dial') { const a = -135 + 270 * ((bid - mn) / Math.max(1, mx - mn)); return `<div class="bid-r dl"><div class="dial" role="slider" tabindex="0" aria-label="Bid" aria-valuemin="${mn}" aria-valuemax="${mx}" aria-valuenow="${bid}"><svg viewBox="0 0 100 100">${Array.from({ length: 28 }, (_, i) => { const t = (-135 + i * 10) * Math.PI / 180; return `<line x1="${50 + Math.sin(t) * 44}" y1="${50 - Math.cos(t) * 44}" x2="${50 + Math.sin(t) * (i % 5 ? 40 : 36)}" y2="${50 - Math.cos(t) * (i % 5 ? 40 : 36)}" stroke="${PAL.ink}" stroke-width="${i % 5 ? 1 : 2}"/>`; }).join('')}<g style="transform:rotate(${a}deg);transform-origin:50px 50px"><circle cx="50" cy="50" r="30" fill="${PAL.ink}"/><rect x="47" y="22" width="6" height="16" fill="${PAL.yellow}"/></g></svg></div><b class="num bid-v"><span>${eur(bid)}</span></b></div>`; }
      /* Braun-style: round keys either side of a display window */
      return `<div class="bid-r br"><button class="b-st" data-d="-1" aria-label="Lower bid">−</button><div class="bid-win"><b class="num bid-v" aria-live="polite"><span>${eur(bid)}</span></b></div><button class="b-st" data-d="1" aria-label="Raise bid">+</button><button class="b-st five" data-d="5" aria-label="Raise by five">+5</button></div>`; };
    const hint = () => `<span class="lbl">${T.raised ? 'Your answer' : 'Your opening bid'}</span><b class="bid-t">Plant ${sel}</b><span class="hint">Min ${eur(T.raised ? T.raised + 1 : Q.minBid(S, sel))} · ${E.PLANTS[sel].cities} ${E.PLANTS[sel].cities === 1 ? 'city' : 'cities'}</span>`;
    const goLabel = () => { const g = commit.querySelector('.go'); if (g) { g.innerHTML = `${T.raised ? 'Raise to' : 'Open at'} ${eur(bid)}`; g.disabled = bid > me.money; } };
    function setBid(v, dir) { const mn = Q.minBid(S, sel); const nb = Math.max(T.raised ? T.raised + 1 : mn, Math.min(me.money, v)); const vv = dec.querySelector('.bid-v');
      if (nb === bid) { if (vv) A(vv, [{ transform: 'translateX(0)' }, { transform: `translateX(${dir > 0 ? 6 : -6}px)` }, { transform: 'none' }], 200); return; }
      bid = nb; goLabel(); if (!vv || kind !== 'buttons') { draw(); return; }
      const old = vv.querySelector(':scope > span:last-child'); const nw = h('span', 'in', eur(bid)); vv.appendChild(nw); const up = dir > 0 ? -1 : 1;
      A(old, [{ transform: 'none' }, { transform: `translateY(${up * 105}%)` }], 260).then(() => old.remove()); A(nw, [{ transform: `translateY(${-up * 105}%)` }, { transform: 'none' }], 260).then(() => nw.classList.remove('in')); }
    function choose(n) { if (n === sel || T.raised) return; sel = n; bid = Q.minBid(S, sel); const g = dec.querySelector('.mk-now'); g.style.gridTemplateColumns = cols();
      g.querySelectorAll('.mk').forEach(b => { const on = +b.dataset.n === sel; b.classList.toggle('sel', on); b.setAttribute('aria-selected', on); });
      dec.querySelector('.bid-l').innerHTML = hint(); const vv = dec.querySelector('.bid-v'); if (vv && kind === 'buttons') vv.innerHTML = `<span>${eur(bid)}</span>`; else draw(); goLabel(); }
    const draw = () => {
      dec.innerHTML = `${head('Choose a plant to auction')}
        <div class="mk-now" role="listbox" aria-label="On sale now" style="grid-template-columns:${cols()}">${cur.map(n => `<button class="mk${n === sel ? ' sel' : ''}" role="option" aria-selected="${n === sel}" data-n="${n}">${poster(E, n, { slots: false })}</button>`).join('')}</div>
        <div class="mk-fut"><div class="mk-l"><b>Future market</b><span>Moves up when a plant is sold.</span></div><div class="mk-fr">${fut.map(n => poster(E, n, { size: 'xs', slots: false })).join('')}</div></div>
        <div class="bid"><div class="bid-l">${hint()}</div>${ctl()}</div>`;
      dec.querySelectorAll('.mk').forEach(b => b.onclick = () => choose(+b.dataset.n));
      dec.querySelectorAll('.b-st').forEach(b => b.onclick = () => { A(b, [{ transform: 'scale(.9)' }, { transform: 'none' }], 160); setBid(bid + +b.dataset.d, +b.dataset.d); });
      const rng = dec.querySelector('input[type=range]'); if (rng) rng.oninput = () => { bid = +rng.value; dec.querySelector('.bid-v').innerHTML = `<span>${eur(bid)}</span>`; goLabel(); };
      const dl = dec.querySelector('.dial'); if (dl) { const mn = Q.minBid(S, sel), mx = me.money; const setA = (e) => { const r = dl.getBoundingClientRect(); const a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI;
          bid = Math.round(mn + (Math.max(-135, Math.min(135, a)) + 135) / 270 * (mx - mn)); draw(); };
        dl.onpointerdown = (e) => { dl.setPointerCapture(e.pointerId); setA(e); dl.onpointermove = setA; dl.onpointerup = () => dl.onpointermove = null; };
        dl.onkeydown = (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { bid = Math.min(mx, bid + 1); draw(); } if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { bid = Math.max(mn, bid - 1); draw(); } }; }
      setCommit('Pass', `${T.raised ? 'Raise to' : 'Open at'} ${eur(bid)}`, null, bid > me.money); };
    draw(); T.redraw = draw;
    /* a plant is sold (round 5): it flies to the buyer's chip, the row closes up, the first future plant rises into the market
       and a new plant slides into the future market from the deck */
    T.sold = async (pid = 2) => { const g = dec.querySelector('.mk-now'), fr = dec.querySelector('.mk-fr'); const rr = root.getBoundingClientRect(), sc = rr.width / root.offsetWidth;
      const loc = (e) => { const r = e.getBoundingClientRect(); return [(r.left - rr.left) / sc, (r.top - rr.top) / sc, r.width / sc, r.height / sc]; };
      const cards = [...g.querySelectorAll('.mk')], gone = cards.find(c => +c.dataset.n !== sel) || cards[0]; const n = +gone.dataset.n; const co = V.players[pid].co;
      const chip = stage.querySelector(`.pl[data-pid="${pid}"]`); const [x0, y0, w0, h0] = loc(gone), [x1, y1, w1, h1] = loc(chip);
      const fly = h('div', 'sold-fly', poster(E, n, { slots: false })); Object.assign(fly.style, { left: x0 + 'px', top: y0 + 'px', width: w0 + 'px', height: h0 + 'px' }); fly.firstElementChild.style.height = '100%'; root.appendChild(fly);
      const tag = h('div', 'sold-tag', `${coMark(co, 28)}<span>${CO_BH[co].name} buys ${n}</span>`); Object.assign(tag.style, { left: x0 + 'px', top: (y0 - 40) + 'px' }); root.appendChild(tag);
      gone.style.visibility = 'hidden'; A(tag, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 300);
      await A(fly, [{ transform: 'none' }, { transform: 'translateY(-24px) rotate(-3deg)', offset: .25 }, { transform: `translate(${x1 + w1 / 2 - x0 - w0 / 2}px, ${y1 + h1 / 2 - y0 - h0 / 2}px) scale(${Math.min(.4, h1 / h0)})`, opacity: .9 }], 900);
      fly.remove(); A(tag, [{ opacity: 1 }, { opacity: 0 }], 300).then(() => tag.remove()); A(chip, [{ transform: 'scale(1.08)', background: PAL.yellow }, { transform: 'none' }], 500);
      const fc = fr.firstElementChild; const [fx, fy, fw, fh] = loc(fc); const keep = cards.filter(c => c !== gone);
      const before = keep.map(c => loc(c)); gone.remove(); const nm = h('button', 'mk', poster(E, +fc.dataset.n, { slots: false })); nm.dataset.n = fc.dataset.n; nm.setAttribute('role', 'option'); g.appendChild(nm);
      g.style.gridTemplateColumns = [...g.querySelectorAll('.mk')].map(c => +c.dataset.n === sel ? '1.5fr' : '1fr').join(' ');
      keep.forEach((c, i) => { const [ax, ay] = before[i], [bx, by] = loc(c); A(c, [{ transform: `translate(${ax - bx}px, ${ay - by}px)` }, { transform: 'none' }], 520); });
      const [nx, ny, nw, nh] = loc(nm); fc.style.visibility = 'hidden'; await A(nm, [{ transform: `translate(${fx - nx}px, ${fy - ny}px) scale(${fw / nw}, ${fh / nh})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], 620, { delay: 200 });
      const rest = [...fr.children].filter(c => c !== fc).map(c => [c, loc(c)]); fc.remove(); rest.forEach(([c, [ax]]) => { const [bx] = loc(c); A(c, [{ transform: `translateX(${ax - bx}px)` }, { transform: 'none' }], 480); });
      const hi = Math.max(...[...fr.children].map(c => +c.dataset.n), 0); const deckN = Object.keys(E.PLANTS).map(Number).filter(k => k > hi).sort((a, b) => a - b)[0] ?? hi; const nf = h('div', '', poster(E, deckN, { size: 'xs', slots: false })).firstElementChild; fr.appendChild(nf);
      await A(nf, [{ transform: 'translateX(120%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520, { delay: 120 });
      nm.onclick = () => choose(+nm.dataset.n); };
    /* a rival raises: their badge drops out of the order strip, slides left into the bid window and pushes the old price out */
    T.rivalBid = async (pid = 1, by = 3) => { const nb = Math.max(bid, T.raised || 0) + by; const co = V.players[pid].co;
      const rr = root.getBoundingClientRect(), sc = rr.width / root.offsetWidth; const loc = (e) => { const r = e.getBoundingClientRect(); return [(r.left - rr.left) / sc, (r.top - rr.top) / sc, r.width / sc, r.height / sc]; };
      const chip = stage.querySelector(`.pl[data-pid="${pid}"]`), win = dec.querySelector('.bid-win') || dec.querySelector('.bid-v');
      const [cx, cy] = loc(chip), [wx, wy, ww, wh] = loc(win); dec.querySelector('.bid-by')?.remove();
      const fly = h('div', 'bid-fly', `${coMark(co, 44)}<b class="num">${eur(nb)}</b>`); Object.assign(fly.style, { left: cx + 'px', top: cy + 'px' }); root.appendChild(fly);
      A(chip, [{ transform: 'none' }, { transform: 'translateY(6px)' }, { transform: 'none' }], 300);
      const fw = fly.offsetWidth, fh = fly.offsetHeight; const ty = wy + (wh - fh) / 2 - cy, tx = wx + ww - fw - cx;
      await A(fly, [{ transform: 'translate(0,-30px)', opacity: 0 }, { transform: 'translate(0,0)', opacity: 1, offset: .15 }, { transform: `translate(0, ${ty}px)`, offset: .55 }, { transform: `translate(${tx}px, ${ty}px)` }], 1000);
      const v = dec.querySelector('.bid-v'); const old = v.querySelector(':scope > span:last-child'); const nw = h('span', 'in', eur(nb)); v.appendChild(nw);
      A(fly, [{ transform: `translate(${tx}px, ${ty}px)`, opacity: 1 }, { transform: `translate(${tx - ww * .35}px, ${ty}px)`, opacity: 0 }], 380).then(() => fly.remove());
      await Promise.all([A(old, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-140%)', opacity: 0 }], 380), A(nw, [{ transform: 'translateX(80%)' }, { transform: 'none' }], 380)]); old.remove(); nw.classList.remove('in');
      T.raised = nb; bid = nb;
      const by2 = h('span', 'bid-by', `${coMark(co, 40)}<span><b>${CO_BH[co].name}</b> bids ${eur(nb)}</span>`); dec.querySelector('.bid').appendChild(by2); A(by2, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 360);
      await A(win, [{ background: 'var(--white)' }, { background: PAL.yellow, offset: .3 }, { background: 'var(--white)' }], 620); setBid(nb + 1, 1); };
  }

  /* ================= RESOURCES ================= */
  if (phase === 'resources') {
    const need = { coal: 0, oil: 0, garbage: 0, uranium: 0 }; let hy = 0;
    P0.plants.forEach(n => { const q = E.PLANTS[n]; if (q.type === 'hybrid') hy += q.need; else if (need[q.type] != null) need[q.type] += q.need; });
    for (const r of RES) T.basket[r] = Math.max(0, need[r] - P0.pool[r]); const hyLeft = Math.max(0, hy - Math.max(0, P0.pool.coal - need.coal) - Math.max(0, P0.pool.oil - need.oil));
    if (hyLeft) { const c = Q.nextPrice(S, 'coal', T.basket.coal) ?? 99, oi = Q.nextPrice(S, 'oil', T.basket.oil) ?? 99; T.basket[c <= oi ? 'coal' : 'oil'] += hyLeft; }
    const caps = Q.caps(P0); const used = RES.filter(r => caps[r] || ((r === 'coal' || r === 'oil') && caps.hybrid));
    const cost = () => RES.reduce((s, r) => s + (T.basket[r] ? Q.buyCost(S, r, T.basket[r]) : 0), 0);
    /* round 5: the competition is on the ladders. Rivals who buy after you claim the units after your basket, in their colour. */
    const needOf = (pid) => { const P = S.players[pid]; const n = { coal: 0, oil: 0, garbage: 0, uranium: 0 }; P.plants.forEach(k => { const q = E.PLANTS[k]; if (q.type === 'hybrid') n.coal += q.need; else if (n[q.type] != null) n[q.type] += q.need; });
      RES.forEach(r => n[r] = Math.max(0, n[r] - P.pool[r])); return n; };
    const meAt = S.seq.indexOf(0); const after = S.seq.slice(meAt + 1), before = S.seq.slice(0, meAt); const rvNeed = Object.fromEntries(after.map(pid => [pid, needOf(pid)]));
    { const strip = h('div', 'rv-strip'); strip.innerHTML = `<div class="rs-h"><span class="lbl">Buying for the next power phase</span></div>${S.seq.filter(pid => pid !== 0).map(pid => { const p = V.players[pid], n = after.includes(pid) ? rvNeed[pid] : null;
        return `<div class="rs-r${n ? '' : ' done'}" style="--c:${CO_BH[p.co].col}">${coMark(p.co, 40)}<div class="rs-t"><b>${CO_BH[p.co].name}</b><span>${n ? 'Buys after you' : 'Bought before you'}</span></div>
          <div class="rs-p">${p.plants.map(pl => { const q = E.PLANTS[pl.n], t = PLANT_BH[q.type]; const fl = q.type === 'hybrid' ? ['coal', 'oil'] : RES.includes(q.type) ? [q.type] : [];
            return `<span class="rs-pl" style="--bg:${t.bg};--k:${t.ink}"><b class="num">${pl.n}</b><span class="rs-io">${q.need ? `<b class="num">${q.need}</b>${fl.map(r => fuel(r, 14)).join('/')}` : 'free'}<i>→</i><b class="num">${q.cities}</b><i class="city-ic"></i></span></span>`; }).join('')}</div>
          <div class="rs-n">${n ? (RES.filter(r => n[r]).map(r => `<span>${fuel(r, 18)}<b class="num">${n[r]}</b></span>`).join('') || '<em>needs nothing</em>') : '<em>done</em>'}</div></div>`; }).join('')}`; world.appendChild(strip); }
    const draw = () => { const tot = cost();
      dec.innerHTML = `${head('Fuel for the next power phase', 'Pre-filled to power every plant. Yellow is what you buy.')}<div class="lad">${RES.map(r => { const capR = E.CAP[r], left = S.resMarket[r], k = T.basket[r], first = capR - left; const mine = used.includes(r);
        const per = r === 'uranium' ? 1 : 3; const cols = capR / per;
        const claims = []; after.forEach(pid => { for (let q = 0; q < rvNeed[pid][r]; q++) claims.push(V.players[pid].co); });
        return `<div class="lr${mine ? '' : ' off'}" data-r="${r}"><div class="lr-h">${fuel(r, 24)}<b class="lr-n">${RES_BH[r].name}</b>
          ${mine ? `<span class="qty"><button data-r="${r}" data-d="-1" aria-label="One ${RES_BH[r].name} less">−</button><b class="num">${k}</b><button data-r="${r}" data-d="1" aria-label="One ${RES_BH[r].name} more">+</button></span><b class="num lr-c">${k ? eur(Q.buyCost(S, r, k)) : '—'}</b>` : '<span class="lr-x">Not burned by your plants</span>'}
          <span class="lr-left"><b class="num">${left}</b> left</span><span class="lr-rs"><b class="num">+${(RESUPPLY[S.n] || RESUPPLY[4])[r][(S.step || 1) - 1]}</b> per round</span></div>
          <div class="lr-l" style="--cols:${cols}">${Array.from({ length: cols }, (_, ci) => `<div class="lc"><span class="num">${E.PRICES[r][ci * per]}</span><div>${Array.from({ length: per }, (_, j) => { const i = ci * per + j; const sold = i < first, inB = !sold && i < first + k; const cl = !sold && !inB ? claims[i - first - k] : null; return `<i class="${sold ? 'sold' : inB ? 'buy' : 'av'}${cl ? ' cl' : ''}"${cl ? ` style="--c:${CO_BH[cl].col}"` : ''}>${fuel(r, 14, sold ? 'empty' : 'on')}</i>`; }).join('')}</div></div>`).join('')}</div></div>`; }).join('')}</div>`;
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
        const named = i >= 0 || focus === x.city; const b = h('button', `pin${i >= 0 ? ' on' : ''}${can ? '' : ' no'}${named ? ' named' : ''}`, `<b class="num">${i >= 0 ? '✓ ' + x.cost : x.cost}</b>${named ? `<span>${CITY[x.city].name}</span>` : ''}`); b.dataset.c = x.city;
        b.setAttribute('aria-label', `${CITY[x.city].name}, ${x.cost}${can ? '' : ', over budget'}`); b.onclick = () => pick(x.city); pins.appendChild(b); });
      place(); }
    async function buildAll() { const list = T.plan.slice(); T.plan = []; focus = null; pins.replaceChildren(); tags.replaceChildren(); W.clearPreview();
      for (const c of list) { const path = routes[c.city]; const ids = [...new Set(path.flat())]; await cam.fly(W.frameIds(ids.length ? ids : [c.city], asp()), 900);
        for (const [a, b] of path) if (!W.lines.find(l => l.co === me.co && ((l.a === a && l.b === b) || (l.a === b && l.b === a)))) { await W.build(me.co, a, b); shake(); } }
      const spent = list.reduce((a, c) => a + c.cost, 0), m0 = me.money; me.money -= spent; list.forEach(c => me.cities.push(c.city)); opts = opts.filter(x => !me.cities.includes(x.city));
      const cash = desk.querySelector('[data-cash]'), cty = desk.querySelector('[data-cities]'), inc = desk.querySelector('[data-inc]');
      cty.textContent = me.cities.length; inc.innerHTML = eur(income()); [cty, inc].forEach(e => A(e, [{ background: PAL.yellow }, { background: 'transparent' }], 700));
      await Promise.all([cam.fly(W.frameIds([...me.cities, ...opts.map(x => x.city)], asp()), 1100), tween(D.reduced ? 0 : 900, k => { cash.innerHTML = eur(Math.round(m0 - spent * k)); }, { ease: 'out' })]); draw(); }
    T.enter = async () => { await cam.fly(W.frameIds([...me.cities, ...opts.map(x => x.city)], asp()), 1100); draw(); };
    T.pick = pick; T.buildAll = buildAll; T.draw = draw;
    dec.innerHTML = head('Grow your grid'); setCommit('Pass', 'Choose a city', null, true);
  }

  /* ================= POWER ================= */
  if (phase === 'power') {
    const best = Q.bestPower(S, P0); let use = new Set(best); let o2, pay;
    const calc = () => { const list = P0.plants.filter(n => use.has(n)); o2 = (list.length && Q.powerOptions(S, P0, list)) || { use: {}, powered: Math.min(me.cities.length, list.reduce((a, n) => a + E.PLANTS[n].cities, 0)) }; pay = PAY[Math.min(o2.powered, 20)]; };
    const draw = () => { calc();
      dec.innerHTML = `${head('Power your cities', 'Tap a plant to switch it on or off. Every city you power moves you one step along the income table.')}<div class="pw" role="group" aria-label="Your plants">${P0.plants.map(n => { const on = use.has(n); const q = E.PLANTS[n]; return `<button class="pw-r${on ? ' on' : ''}" aria-pressed="${on}" data-n="${n}">${poster(E, n, { size: 'sm', slots: false })}<span class="pw-u"><b>${on ? 'Powering' : 'Idle'}</b><span>${on ? (q.need ? `burns ${q.need} ${q.type === 'hybrid' ? 'coal or oil' : RES_BH[q.type]?.name.toLowerCase() || ''}` : 'free') : 'tap to switch on'}</span></span><b class="num pw-c">${on ? q.cities : 0}<i class="city-ic"></i></b></button>`; }).join('')}</div>
        <div class="pay" aria-label="Income table">${PAY.slice(0, Math.max(8, me.cities.length + 3)).map((v, i) => `<span class="pc${i === o2.powered ? ' tgt' : ''}" data-i="${i}"><small class="num">${i}</small><b class="num">${v}</b></span>`).join('')}</div>`;
      dec.querySelectorAll('.pw-r').forEach(b => b.onclick = () => { const n = +b.dataset.n; use.has(n) ? use.delete(n) : use.add(n); draw(); W.focusPlant(n); clearTimeout(T._fp); T._fp = setTimeout(() => W.focusPlant(null), 1400);
        const r2 = dec.querySelector(`.pw-r[data-n="${n}"]`); A(r2, [{ transform: 'scale(.98)' }, { transform: 'none' }], 200); });
      setCommit('Change', `Power ${o2.powered} for ${eur(pay)}`, () => powerSeq()); };
    draw();
    T.enter = () => W.showPlants(true, 900);
    async function powerSeq() { calc(); const ids = me.cities.slice(0, o2.powered); W.unlight(); const cells = [...dec.querySelectorAll('.pc')];
      const tl = h('div', 'tally', `<span class="lbl">Income</span><b class="num">${eur(PAY[0])}</b><span class="t-s"><b class="num">0</b> <i>cities</i> powered</span>`); root.appendChild(tl); const tb = tl.querySelector(':scope > b'), tc = tl.querySelector('.t-s b'); const tw = tl.querySelector('.t-s i'); new MutationObserver(() => { tw.textContent = tc.textContent.trim() === '1' ? 'city' : 'cities'; }).observe(tc, { childList: true, characterData: true, subtree: true });
      const step = (i) => { cells.forEach((c, j) => c.classList.toggle('cur', j === i)); if (cells[i]) A(cells[i], [{ transform: 'translateY(-8px)' }, { transform: 'none' }], 260); tb.innerHTML = eur(PAY[i]); tc.textContent = i; A(tb, [{ transform: 'scale(1.15)' }, { transform: 'none' }], 260); };
      step(0);
      if (ids.length) { const f = W.frameIds(ids, asp()); await cam.fly({ ...f, yaw: -.9, pitch: .5, dist: f.dist * .75 }, 1400); await W.light(ids, me.co, (i) => step(i + 1)); await cam.fly({ ...f, yaw: .5, pitch: .68, dist: f.dist * .9 }, 1800); }
      await tween(D.reduced ? 0 : 500, () => {});
      const cash = desk.querySelector('[data-cash]'); await tween(D.reduced ? 0 : 700, k => { cash.innerHTML = eur(Math.round(me.money + pay * k)); }, { ease: 'out' });
      A(tl, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-30px)' }], 400).then(() => tl.remove()); cam.fly(W.frameAll(asp()), 1200); }
    T.powerSeq = powerSeq;
  }

  /* ---------- DOM overlays over the world ---------- */
  const shake = () => A(world, [{ transform: 'translate(0,0)' }, { transform: 'translate(-4px,2px)' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-2px,1px)' }, { transform: 'none' }], 260, { easing: 'linear' });
  function place() {
    regs.querySelectorAll('.reg').forEach(e => { const r = W.regionLabels[+e.dataset.i]; const p = W.projectRegion(r); e.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`; });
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
      <div class="g-o"><span class="lbl">Order of play</span><ol>${order.map((pid, i) => `<li class="g-p${pid === 0 ? ' me' : ''}" style="--c:${CO_BH[S.players[pid].co].col}">${pid === 0 ? '<span class="g-you">You</span>' : ''}<b class="num">${i + 1}</b>${coMark(S.players[pid].co, 64)}<small>${pid === 0 ? CO_BH[S.players[pid].co].name : CO_BH[S.players[pid].co].name}</small></li>`).join('')}</ol>
        <p class="g-yt">You play <b>${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][order.indexOf(0)]}</b>${order.indexOf(0) === 0 ? '' : `, after ${order.slice(0, order.indexOf(0)).map(pid => CO_BH[S.players[pid].co].name).join(', ')}`}.</p></div>
      <button class="btn go g-go">Continue</button></div>`;
    root.appendChild(g); const sh = g.querySelector('.g-shape'), ec = g.querySelector('.g-echo');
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
