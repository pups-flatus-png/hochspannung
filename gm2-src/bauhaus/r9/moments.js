/* GM2 Bauhaus round 4 — poster mode for big moments: round start, a win, and the Resources phase as a poster.
   Review 3: "Use it for a big moment (round start, a win). Envision how this could work for the resource phase.
   Missing: my plants, rival details, parts of the map." */
import { createController } from '../../studio/play.js';
import { createAI } from '../../engine/ai.js';
import { createRenderer } from '../../studio/gl.js';
import { attachCamera } from '../../studio/world.js';
import { D, wait } from '../../studio/director.js';
import { createStage } from './stage.js';
import { PAL, RES, RES_BH, CO_BH, PLANT_BH, PHASES, shapeSVG, fuel, coMark } from './tokens.js';
import { poster } from './screen.js';
import { RULES_N } from '../../engine/engine.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const eur = (v) => `<span class="eur">€</span>${v}`;
const MECH = 'cubic-bezier(.7,0,.2,1)';
const A = (el, kf, ms, o = {}) => el.animate(kf, { duration: D.reduced ? 1 : ms, easing: MECH, fill: 'both', ...o, delay: D.reduced ? 0 : (o.delay || 0) }).finished;
function game(cond, seed = 2027) { const C = createController({ players: 4, humans: [0], seed }); const AI = createAI(C.E); let g = 0;
  while (!cond(C.ES) && C.ES.fsm !== 'GAME_OVER' && g++ < 9000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state; return C; }

export function mountMoment(host, kind = 'round', o = {}) {
  const root = h('div', `bh3 bh4 bh5 moment m-${kind}`); const T = {}; Object.assign(root.style, { width: '1180px', height: '820px' }); host.appendChild(root); let R = null;

  if (kind === 'round') { const C = o.C || game(s => s.round >= 6 && s.fsm === 'PHASE_2_SELECT_PLANT'); const V = C.view(); const S = C.ES;
    const max = Math.max(...V.players.map(p => p.cities.length), 1);
    const st = S.step || 1; const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
    const STAGE = { 1: 'One company per city', 2: 'Two companies per city', 3: 'Three companies per city' };
    root.innerHTML = `<div class="mr-circle"></div><div class="mr10-in"><span class="mr10-k">Round</span><div class="mr-n num">${V.round}</div></div>
      <div class="mr10-st"><span class="lbl">Game stage</span><div class="mr10-sb">${[1, 2, 3].map(k => `<i class="${k <= st ? 'on' : ''}"></i>`).join('')}</div><b>Stage ${st} of 3</b><small>${STAGE[st]}</small></div>
      <div class="mr-o mr10-o"><span class="lbl">Turn order this round</span>${S.order.map((pid, i) => { const p = V.players[pid]; return `<div class="mr-bar mr10-bar${pid === 0 ? ' me' : ''}" style="--c:${CO_BH[p.co].col};--k:${CO_BH[p.co].ink}"><b class="mr10-pos">${ORD[i]}</b>${coMark(p.co, 48)}<span class="mr-nm">${pid === 0 ? 'You' : CO_BH[p.co].name}</span><span class="mr-st num">${p.cities.length}<i class="city-ic"></i> ${eur(p.money)}</span></div>`; }).join('')}
        <small class="mr10-why">The leader opens the auction; fuel and building go the other way, last place first.</small></div>
      <ol class="mr10-ph" aria-label="This round">${PHASES.map((p, i) => `<li class="${i ? '' : 'now'}">${shapeSVG(p.shape, i ? PAL.ink : PAL.red, 26)}<b>${p.name}</b>${i ? '' : '<span class="lbl">First</span>'}</li>`).join('')}</ol>
      ${o.onDone ? `<button class="mr-go">${o.auto ? '<i class="g-tm"></i>' : ''}<span>Start ${PHASES[0].name}</span><svg viewBox="0 0 40 16" width="40" height="16" aria-hidden="true"><path d="M0 8 H32" stroke="currentColor" stroke-width="4"/><path d="M28 1 L38 8 L28 15 Z" fill="currentColor"/></svg></button>` : ''}`;
    /* round 7: the poster comes down like a curtain and goes back up the same way */
    if (o.onDone) A(root, [{ transform: 'translateY(-100%)' }, { transform: 'none' }], 760);
    A(root.querySelector('.mr-circle'), [{ transform: 'translate(-40%, 40%) scale(.6)' }, { transform: 'none' }], 900);
    A(root.querySelector('.mr10-in'), [{ transform: 'translateY(40%)', clipPath: 'inset(0 0 100% 0)' }, { transform: 'none', clipPath: 'inset(0)' }], 700, { delay: 300 });
    root.querySelectorAll('.mr-bar').forEach((b, i) => A(b, [{ transform: 'translateX(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, { delay: 700 + i * 140 }));
    root.querySelectorAll('.mr10-ph li').forEach((b, i) => A(b, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 500, { delay: 1200 + i * 110 }));
    const go = root.querySelector('.mr-go'); if (go) { A(go, [{ opacity: 0 }, { opacity: 1 }], 400, { delay: 1300 }); go.querySelector('.g-tm')?.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 3200, easing: 'linear', fill: 'both' }); setTimeout(() => go.focus({ preventScroll: true }), 60); }
    /* in a game the poster waits for Continue (or lifts by itself when the player chose automatic) */
    if (o.onDone) { let gone = false; const done = () => { if (gone || !root.isConnected) return; gone = true; clearTimeout(tm); A(root, [{ transform: 'none' }, { transform: 'translateY(-100%)' }], 820).then(() => o.onDone()); };
      const tm = o.auto ? setTimeout(done, 3200) : null; go.onclick = done; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', `Round ${V.round}`); T.done = done; } }

  /* round 7: the win, with drama. The screen starts dark; the winner's mark rises out of a single point in the middle and
     their name is set under it; then the mark moves aside into its column, and on the dark map the winner's first city
     pulses and their network lights out from it, slowly and then faster. Everyone else stays dark. More stats. */
  if (kind === 'win') { const C = o.C || game(s => s.fsm === 'GAME_OVER'); const V = C.view(); const E = C.E; const S = C.ES;
    const ids0 = S.ranking || C.Q.rankPlayers(S); const rank = ids0.map(i => ({ p: V.players[i], i, pw: S.players[i].lastPowered })); const w = rank[0], co = w.p.co;
    /* the game's record: income, fuel and plants per company */
    const rec = {}; V.players.forEach((_, i) => rec[i] = { inc: 0, fuel: 0, spend: 0, plants: 0 }); let logged = false;
    for (const L of C.log || []) for (const e of L.ev || []) { const r = rec[e.pid]; if (!r) continue; logged = true;
      if (e.type === 'IncomePaid') r.inc += e.income; if (e.type === 'ResourcesBought') r.fuel += RES.reduce((a, x) => a + (e.got?.[x] || 0), 0); if (e.type === 'PlantWon') { r.spend += e.price; r.plants++; } }
    const wr = rec[w.i]; const best = Math.max(0, ...w.p.plants.map(pl => pl.n)); const dash = '—';
    root.style.setProperty('--c', CO_BH[co].col); root.style.setProperty('--k', CO_BH[co].ink);
    const name = w.i === 0 ? 'You<br>win' : CO_BH[co].name.replace(' & ', ' &amp;<br>') + '<br>wins';
    root.innerHTML = `<div class="w5-map w7-map"><canvas></canvas></div>
      <div class="w5-col w6-col w7-col"><span class="lbl">Game over · Round ${V.round}</span><div class="w5-mark">${coMark(co, 112)}</div>
        <h1 class="w5-h">${name}</h1>
        <dl class="w6-st w7-st"><div><dt class="lbl">Powered</dt><dd class="num" data-n>0</dd></div><div><dt class="lbl">Cities</dt><dd class="num">${w.p.cities.length}</dd></div><div><dt class="lbl">Cash</dt><dd class="num">${eur(w.p.money)}</dd></div>
          <div><dt class="lbl">Earned</dt><dd class="num">${logged ? eur(wr.inc) : dash}</dd></div><div><dt class="lbl">Fuel units</dt><dd class="num">${logged ? wr.fuel : dash}</dd></div><div><dt class="lbl">Best plant</dt><dd class="num">${best || dash}</dd></div></dl>
        <ol class="w6-r w7-r">${rank.slice(1).map((r, k) => `<li style="--c:${CO_BH[r.p.co].col}"><b class="num">${k + 2}</b>${coMark(r.p.co, 30)}<span>${r.i === 0 ? 'You' : CO_BH[r.p.co].name}</span><span class="num" title="Powered">${r.pw}<i class="bolt" aria-hidden="true"></i></span><span class="num" title="Cities">${r.p.cities.length}<i class="city-ic" aria-hidden="true"></i></span><span class="num">${eur(r.p.money)}</span></li>`).join('')}</ol></div>
      <div class="w7-intro" aria-hidden="true"><div class="w7-dot"></div><div class="w7-mk">${coMark(co, 220)}</div><h2 class="w7-nm">${name.replace(/<br>/g, ' ')}</h2></div>
      <div class="w5-btn"><button class="btn ghost w6-map">See the final map</button><button class="btn go w6-again">Play again</button></div>`;
    { const hd = root.querySelector('.w5-h'); const longest = Math.max(...hd.innerHTML.replace(/&amp;/g, '&').split(/<br>|\s+/).map(x => x.length)); hd.style.fontSize = Math.min(72, Math.floor(300 / (longest * .7))) + 'px'; }
    root.querySelector('.w6-again').onclick = () => o.onAgain?.(); root.querySelector('.w6-map').onclick = () => { root.classList.toggle('w6-full'); R.resize(); R.invalidate(); };
    const cv = root.querySelector('canvas'); R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: true });
    const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type, style: 'calm', me: co }); const cam = attachCamera(R, cv, { onMove: () => {}, lim: { dist: [4, 90], x: [-14, 14], z: [-14, 14], pitch: [.3, 1.4] } });
    R.resize(); const asp = () => cv.clientWidth / Math.max(1, cv.clientHeight); const ids = w.p.cities.length ? w.p.cities : V.players.flatMap(p => p.cities); const f = W.frameIds(ids.length ? ids : Object.keys(W.cities).slice(0, 4), asp()); cam.set({ ...f, dist: f.dist * .9, pitch: .82 }, true);
    W.only(co); W.hideNet(co); R.invalidate();
    const adj = {}; w.p.links.forEach(([a, b]) => { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); }); const first = w.p.cities[0];
    const seen = new Set(first ? [first] : []); let ring = first ? [first] : []; const rings = [];
    while (ring.length) { const nx = [], edges = []; for (const x of ring) for (const y of adj[x] || []) if (!seen.has(y)) { seen.add(y); nx.push(y); edges.push([x, y]); } if (edges.length) rings.push(edges); ring = nx; }
    const rest = w.p.cities.filter(x => !seen.has(x));
    const cnt = root.querySelector('[data-n]'); let lit = 0; const bump = (n) => { lit += n; cnt.textContent = Math.min(lit, w.pw); A(cnt, [{ transform: 'scale(1.25)' }, { transform: 'none' }], 220); };
    const col = root.querySelector('.w7-col'), intro = root.querySelector('.w7-intro'), map = root.querySelector('.w7-map');
    /* ===== round 10: the switch-on. "Cities and grid light up as the grid expands, in order of purchase — brave, designer
       inspired, rewarding, the progression to victory." The whole screen goes dark. The winner's network is rebuilt city by
       city in the order it was bought: each line is strung, the footprint lands, the block rises, a square ripple runs out.
       It starts close on the first city, slow, and pulls back as it accelerates; a counter and a round ruler keep score.
       At the last city the country switches on, and a colour plate opens out of that city and becomes the winner's column. */
    const order = w.p.cities.slice(); const paths = {}; { let li = 0; const LK = w.p.links || []; for (const c of order.slice(1)) { const pp = []; while (li < LK.length) { const e = LK[li++]; pp.push(e); if (e[0] === c || e[1] === c) break; } paths[c] = pp; } }
    const rOf = {}; for (const L of C.log || []) for (const e of L.ev || []) if (e.type === 'CityConnected' && e.pid === w.i && L.round) rOf[e.city] = L.round;
    const endN = (RULES_N[V.players.length] || RULES_N[4]).end; const NR = V.round;
    const hud = document.createElement('div'); hud.className = 'w10-hud'; hud.setAttribute('aria-hidden', 'true');
    hud.innerHTML = `<div class="w10-n"><b class="num" data-c>0</b><span><em>cities</em><em>switched on</em></span></div>
      <div class="w10-goal"><i></i><span class="num">0</span><span>of ${endN} to end the game</span></div>
      <div class="w10-tl"><span class="lbl">Round</span><div>${Array.from({ length: NR }, (_, i) => `<i data-r="${i + 1}"><b class="num">${i + 1}</b></i>`).join('')}</div></div>
      <button class="w10-skip">Skip</button>`;
    const plate = document.createElement('div'); plate.className = 'w10-plate'; plate.innerHTML = `<div class="w10-pm">${coMark(co, 200)}</div><h2 class="w10-pn">${name.replace(/<br>/g, ' ')}</h2><p class="w10-ps"><b class="num">${order.length}</b> cities · <b class="num">${w.pw}</b> powered · round <b class="num">${NR}</b></p>`;
    const show = () => { col.style.visibility = ''; root.querySelector('.w5-btn').style.visibility = ''; map.style.filter = 'none'; };
    T.light = async () => { intro.remove(); if (!order.length) { show(); return; }
      if (D.reduced) { order.forEach(c => W.raiseCity(c, co, 0)); W.lines.forEach(L => { if (L.co === co && L.masts) { L.masts.forEach(m => m.k = 1); L.cables.forEach(c => c.k = 1); } }); W.glowAll(order, co, 0); W.netLit = co; W.layout(); cnt.textContent = w.pw; T.lit = true; show(); return; }
      root.classList.add('w6-full', 'w10'); col.style.visibility = 'hidden'; root.querySelector('.w5-btn').style.visibility = 'hidden'; root.append(hud, plate); R.resize();
      map.style.filter = 'brightness(.5) saturate(.75)';
      let skip = false; hud.querySelector('.w10-skip').onclick = () => { skip = true; };
      const fC = W.frameIds([order[0]], asp()), fA = W.frameAll(asp()), fN = W.frameIds(order, asp()); let prog = 0, pv = 0, spin = true; const t0 = performance.now(); const stop = R.hold();
      const lerp2 = (a, b, k) => a + (b - a) * k; const sm = (x) => x * x * (3 - 2 * x);
      const cam9 = () => { if (!spin || !root.isConnected) { stop(); return; } pv += (prog - pv) * .06; const k = sm(Math.min(1, pv)); const t = (performance.now() - t0) / 1000;
        cam.set({ tx: lerp2(fC.tx, fN.tx, k), tz: lerp2(fC.tz, fN.tz, k), ty: 0, fov: fN.fov, pitch: lerp2(1.05, .86, k), yaw: -.06 + t * .03, dist: lerp2(fC.dist * .42, Math.max(fN.dist, fA.dist * .8), k) }, true); R.invalidate(); requestAnimationFrame(cam9); };
      cam9(); T.stopSpin = () => { spin = false; };
      const big = hud.querySelector('[data-c]'), gl = hud.querySelector('.w10-goal'), gn = gl.querySelector('.num'), gbar = gl.querySelector('i');
      const setR = (r) => { if (!r) return; hud.querySelectorAll('.w10-tl i').forEach(e => { const n = +e.dataset.r; e.classList.toggle('past', n < r); e.classList.toggle('now', n === r); }); };
      A(hud, [{ opacity: 0 }, { opacity: 1 }], 600); await wait(500);
      for (let i = 0; i < order.length; i++) { if (!root.isConnected) return; const c = order[i]; const ms = skip ? 0 : Math.max(150, 950 * Math.pow(.84, i)); setR(rOf[c] || Math.max(1, Math.round(1 + (NR - 1) * i / Math.max(1, order.length - 1))));
        for (const [a, b] of paths[c] || []) await W.growLine(co, a, b, ms * .9);
        await W.raiseCity(c, co, ms * .7); W.glowAll([c], co, ms * .6); W.cities[c].beamK = 0; tween0(c);
        big.textContent = i + 1; bump(1); gn.textContent = i + 1; gbar.style.transform = `scaleX(${Math.min(1, (i + 1) / endN)})`;
        if (!skip) A(big, [{ transform: 'translateY(-14%)', opacity: .4 }, { transform: 'none', opacity: 1 }], Math.min(300, ms)); prog = (i + 1) / order.length; }
      setR(NR); cnt.textContent = w.pw; T.lit = true;
      /* the switch: the whole country comes on, the network glows, the counter turns into a stamp */
      W.netLit = co; W.layout(); hud.classList.add('on');
      map.animate([{ filter: 'brightness(.5) saturate(.75)' }, { filter: 'brightness(1.25) saturate(1.1)', offset: .25 }, { filter: 'none' }], { duration: skip ? 300 : 1500, easing: MECH, fill: 'forwards' }); map.style.filter = '';
      await wait(skip ? 300 : 1500); if (!root.isConnected) return;
      /* the plate opens out of the last city, then folds into the column */
      const pt = W.project(order[order.length - 1]); const rr = root.getBoundingClientRect(), sc = rr.width / root.offsetWidth; const cvr = cv.getBoundingClientRect();
      const px = (cvr.left - rr.left) / sc + pt.x, py = (cvr.top - rr.top) / sc + pt.y; plate.style.setProperty('--px', px + 'px'); plate.style.setProperty('--py', py + 'px');
      plate.style.visibility = 'visible'; await A(plate, [{ clipPath: `circle(0px at ${px}px ${py}px)` }, { clipPath: `circle(150% at ${px}px ${py}px)` }], skip ? 300 : 1000, { easing: 'cubic-bezier(.7,0,.2,1)' });
      A(plate.querySelector('.w10-pm'), [{ transform: 'scale(.2) rotate(-30deg)' }, { transform: 'none' }], 700, { easing: 'cubic-bezier(.2,1.4,.4,1)' });
      A(plate.querySelector('.w10-pn'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 700, { delay: 250 });
      await A(plate.querySelector('.w10-ps'), [{ opacity: 0 }, { opacity: 1 }], 500, { delay: 700 });
      await wait(skip ? 200 : 1300); if (!root.isConnected) return;
      hud.remove(); root.classList.remove('w6-full'); const wc = col.getBoundingClientRect(); col.style.visibility = ''; R.resize();
      const cw = wc.width / sc; await A(plate, [{ clipPath: `inset(0 0 0 0)` }, { clipPath: `inset(0 calc(100% - ${cw}px) 0 0)` }], 800, { easing: 'cubic-bezier(.7,0,.2,1)' });
      plate.remove(); root.classList.remove('w10');
      root.querySelectorAll('.w7-st > div, .w7-r li').forEach((e, i) => A(e, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 500, { delay: 100 + i * 80 }));
      const bt = root.querySelector('.w5-btn'); bt.style.visibility = ''; A(bt, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 500, { delay: 300 }); };
    /* each city's square ripple, run here so it never turns into a column of light */
    const tween0 = (c) => { const Cc = W.cities[c]; const t1 = performance.now(); const go = (now) => { const k = Math.min(1, (now - t1) / 900); Cc.beamK = Math.max(.001, k); W.layout(); R.invalidate(); if (k < 1 && root.isConnected) requestAnimationFrame(go); }; requestAnimationFrame(go); };
    T.light(); }

  if (kind === 'resources') { const C = game(s => s.round >= 4 && s.fsm === 'PHASE_3_BUY_RESOURCES' && s.seq[s.seqIdx] === 0); const E = C.E, S = C.ES, V = C.view(), me = V.players[0], P0 = S.players[0];
    const basket = { coal: 0, oil: 0, garbage: 0, uranium: 0 }; P0.plants.forEach(n => { const q = E.PLANTS[n]; if (basket[q.type] != null) basket[q.type] += q.need; else if (q.type === 'hybrid') basket.coal += q.need; });
    RES.forEach(r => { basket[r] = Math.max(0, Math.min(S.resMarket[r], basket[r] - P0.pool[r])); });
    const cost = () => RES.reduce((a, r) => a + (basket[r] ? C.Q.buyCost(S, r, basket[r]) : 0), 0);
    const col = (r) => { const cap = E.CAP[r], left = S.resMarket[r], first = cap - left; const per = r === 'uranium' ? 1 : 3; const n = cap / per;
      return `<div class="mp-col" data-r="${r}" style="--c:${RES_BH[r].col}"><div class="mp-h">${fuel(r, 40)}<b>${RES_BH[r].name}</b></div>
        <div class="mp-next"><span class="lbl">Next unit</span><b class="num">${left ? eur(E.PRICES[r][first]) : '—'}</b></div>
        <div class="mp-lad">${Array.from({ length: n }, (_, ci) => { const filled = Array.from({ length: per }, (_, j) => { const i = ci * per + j; return i >= first ? (i < first + basket[r] ? 'b' : 'a') : 's'; });
          return `<div class="mp-step" style="--n:${filled.filter(x => x !== 's').length / per}"><span class="num">${E.PRICES[r][ci * per]}</span><i>${filled.map(f => `<em class="${f}"></em>`).join('')}</i></div>`; }).reverse().join('')}</div>
        <div class="mp-q"><button data-d="-1" aria-label="One ${RES_BH[r].name} less">−</button><b class="num">${basket[r]}</b><button data-d="1" aria-label="One ${RES_BH[r].name} more">+</button></div></div>`; };
    const draw = () => { root.querySelector('.mp-cols').innerHTML = RES.map(col).join(''); root.querySelector('.mp-tot b').innerHTML = eur(cost());
      root.querySelectorAll('.mp-q button').forEach(b => b.onclick = () => { const r = b.closest('.mp-col').dataset.r; basket[r] = Math.max(0, Math.min(S.resMarket[r], basket[r] + +b.dataset.d)); draw(); }); };
    root.innerHTML = `<div class="mp-head"><span class="lbl">Round ${V.round} · Resources</span><h1>Fuel</h1></div><div class="mp-cols"></div>
      <div class="mp-mine"><span class="lbl">Your plants</span><div class="mp-pl">${me.plants.map(pl => poster(E, pl.n, { store: pl.store, size: 'sm' })).join('')}</div></div>
      <div class="mp-map"><canvas></canvas><span class="lbl">Your network</span></div>
      <ol class="mp-rv">${S.seq.map(pid => { const p = V.players[pid]; return `<li style="--c:${CO_BH[p.co].col}">${coMark(p.co, 34)}<span class="num">${eur(p.money)}</span><span class="mp-ps">${p.plants.map(pl => `<i style="--bg:${PLANT_BH[E.PLANTS[pl.n].type].bg};--k:${PLANT_BH[E.PLANTS[pl.n].type].ink}">${pl.n}</i>`).join('')}</span></li>`; }).join('')}</ol>
      <div class="mp-tot"><span class="lbl">Total</span><b class="num"></b><span class="mp-cash">of ${eur(me.money)}</span><button class="btn go">Buy</button></div>`;
    draw();
    const cv = root.querySelector('canvas'); R = createRenderer(cv, { shadowSize: 1024, post: true, preserve: true });
    const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type, style: 'calm', me: me.co }); const cam = attachCamera(R, cv, { onMove: () => {}, lim: { dist: [4, 90], x: [-14, 14], z: [-14, 14], pitch: [.3, 1.4] } });
    R.resize(); const ids = me.cities.length ? me.cities : V.players[1].cities; const f = W.frameIds(ids, cv.clientWidth / Math.max(1, cv.clientHeight)); cam.set({ ...f, dist: f.dist * .8 }, true); R.invalidate();
    root.querySelectorAll('.mp-col').forEach((c, i) => A(c, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, { delay: i * 110 })); }

  return Object.assign(T, { root, destroy: () => { T.stopSpin?.(); R?.destroy(); root.remove(); } });
}
