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
    root.innerHTML = `<div class="mr-circle"></div><div class="mr-n num">${String(V.round).padStart(2, '0')}</div><div class="mr-l">Round</div>
      <div class="mr-step"><span class="lbl">Step</span><b class="num">${S.step || 1}</b></div>
      <div class="mr-o"><span class="lbl">Order of play</span>${S.order.map((pid, i) => { const p = V.players[pid]; return `<div class="mr-bar" style="--c:${CO_BH[p.co].col};--k:${CO_BH[p.co].ink};--w:${30 + 70 * p.cities.length / max}%"><b class="num">${i + 1}</b>${coMark(p.co, 56)}<span class="mr-nm">${pid === 0 ? 'You' : CO_BH[p.co].name}</span><span class="mr-st num">${p.cities.length}<i class="city-ic"></i> ${eur(p.money)}</span></div>`; }).join('')}</div>
      <div class="mr-next"><span class="lbl">First</span>${shapeSVG(PHASES[0].shape, PAL.blue, 44)}<b>${PHASES[0].name}</b></div>`;
    A(root.querySelector('.mr-circle'), [{ transform: 'translate(-40%, 40%) scale(.6)' }, { transform: 'none' }], 900);
    A(root.querySelector('.mr-n'), [{ transform: 'translateY(40%)', clipPath: 'inset(0 0 100% 0)' }, { transform: 'none', clipPath: 'inset(0)' }], 700, { delay: 300 });
    root.querySelectorAll('.mr-bar').forEach((b, i) => A(b, [{ transform: 'translateX(110%)' }, { transform: 'none' }], 620, { delay: 600 + i * 140 }));
    /* in a game the poster lifts by itself after a moment, or on a tap */
    if (o.onDone) { let gone = false; const done = () => { if (gone || !root.isConnected) return; gone = true; clearTimeout(tm); A(root, [{ transform: 'none' }, { transform: 'translateY(-100%)' }], 520).then(() => o.onDone()); };
      const tm = setTimeout(done, 2600 + V.players.length * 140); root.onclick = done; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', `Round ${V.round}`); T.done = done; } }

  /* round 6: the win. Only the winner's network is lit: it builds out from the first city they ever built, slowly, then
     faster; every other company stays dark. Under the winner's mark: what won it, then the final ranking. */
  if (kind === 'win') { const C = o.C || game(s => s.fsm === 'GAME_OVER'); const V = C.view(); const E = C.E; const S = C.ES;
    const ids0 = S.ranking || C.Q.rankPlayers(S); const rank = ids0.map(i => ({ p: V.players[i], i, pw: S.players[i].lastPowered })); const w = rank[0], co = w.p.co;
    root.style.setProperty('--c', CO_BH[co].col); root.style.setProperty('--k', CO_BH[co].ink);
    root.innerHTML = `<div class="w5-map"><canvas></canvas></div>
      <div class="w5-col w6-col"><span class="lbl">Game over · Round ${V.round}</span><div class="w5-mark">${coMark(co, 168)}</div>
        <h1 class="w5-h">${w.i === 0 ? 'You<br>win' : CO_BH[co].name.replace(' & ', ' &amp;<br>') + '<br>wins'}</h1>
        <dl class="w6-st"><div><dt class="lbl">Powered</dt><dd class="num" data-n>0</dd></div><div><dt class="lbl">Cities</dt><dd class="num">${w.p.cities.length}</dd></div><div><dt class="lbl">Cash</dt><dd class="num">${eur(w.p.money)}</dd></div></dl>
        <ol class="w6-r">${rank.slice(1).map((r, k) => `<li style="--c:${CO_BH[r.p.co].col}"><b class="num">${k + 2}</b>${coMark(r.p.co, 30)}<span>${r.i === 0 ? 'You' : CO_BH[r.p.co].name}</span><span class="num">${r.pw}<i class="bolt" aria-hidden="true"></i></span><span class="num">${eur(r.p.money)}</span></li>`).join('')}</ol></div>
      <div class="w5-btn"><button class="btn ghost w6-map">See the final map</button><button class="btn go w6-again">Play again</button></div>`;
    { const hd = root.querySelector('.w5-h'); const longest = Math.max(...hd.innerHTML.replace(/&amp;/g, '&').split(/<br>|\s+/).map(x => x.length)); hd.style.fontSize = Math.min(80, Math.floor(320 / (longest * .7))) + 'px'; }
    root.querySelector('.w6-again').onclick = () => o.onAgain?.(); root.querySelector('.w6-map').onclick = () => { root.classList.toggle('w6-full'); R.resize(); R.invalidate(); };
    const cv = root.querySelector('canvas'); R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: true });
    const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type, style: 'relief', me: co }); const cam = attachCamera(R, cv, { onMove: () => {}, lim: { dist: [4, 90], x: [-14, 14], z: [-14, 14], pitch: [.3, 1.4] } });
    R.resize(); const asp = () => cv.clientWidth / Math.max(1, cv.clientHeight); const ids = w.p.cities.length ? w.p.cities : V.players.flatMap(p => p.cities); const f = W.frameIds(ids.length ? ids : Object.keys(W.cities).slice(0, 4), asp()); cam.set({ ...f, dist: f.dist * .9, pitch: .82 }, true);
    W.only(co); W.hideNet(co); R.invalidate();
    /* breadth-first along the winner's own lines from their first city; each ring of the network grows together, quicker each time */
    const adj = {}; w.p.links.forEach(([a, b]) => { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); }); const first = w.p.cities[0];
    const seen = new Set(first ? [first] : []); let ring = first ? [first] : []; const rings = [];
    while (ring.length) { const nx = [], edges = []; for (const x of ring) for (const y of adj[x] || []) if (!seen.has(y)) { seen.add(y); nx.push(y); edges.push([x, y]); } if (edges.length) rings.push(edges); ring = nx; }
    const rest = w.p.cities.filter(x => !seen.has(x));
    const cnt = root.querySelector('[data-n]'); let lit = 0; const bump = (n) => { lit += n; cnt.textContent = Math.min(lit, w.pw); A(cnt, [{ transform: 'scale(1.25)' }, { transform: 'none' }], 220); };
    A(root.querySelector('.w5-col'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 700);
    A(root.querySelector('.w5-mark'), [{ transform: 'translateY(-160%) rotate(-20deg)' }, { transform: 'translateY(5%) rotate(2deg)', offset: .78 }, { transform: 'none' }], 900, { delay: 400 });
    A(root.querySelector('.w5-h'), [{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(30px)' }, { clipPath: 'inset(0)', transform: 'none' }], 700, { delay: 700 });
    root.querySelectorAll('.w6-st > div, .w6-r li').forEach((e, i) => A(e, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 500, { delay: 1000 + i * 110 }));
    T.light = async () => { const stop = R.hold(); const t0 = performance.now(); let spin = true; T.stopSpin = () => { spin = false; stop(); };
      const orbit = () => { if (!spin) return; const t = D.reduced ? 0 : (performance.now() - t0) / 1000; cam.set({ ...f, dist: f.dist * .9, pitch: .82, yaw: f.yaw + t * .04 }, true); R.invalidate(); requestAnimationFrame(orbit); }; orbit();
      await wait(1100); if (!first) return;
      /* the pulse: the first city rises and lights alone */
      await W.raiseCity(first, co, 700); await W.glowAll([first], co, 600); bump(1);
      let ms = 900; for (const edges of rings) { await Promise.all(edges.map(([a, b]) => W.growLine(co, a, b, ms).then(() => W.raiseCity(b, co, ms * .5)).then(() => W.glowAll([b], co, ms * .5)).then(() => bump(1)))); ms = Math.max(160, ms * .72); }
      for (const x of rest) { await W.raiseCity(x, co, 200); await W.glowAll([x], co, 200); bump(1); }
      cnt.textContent = w.pw; T.lit = true; };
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
    const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type, style: 'relief', me: me.co }); const cam = attachCamera(R, cv, { onMove: () => {}, lim: { dist: [4, 90], x: [-14, 14], z: [-14, 14], pitch: [.3, 1.4] } });
    R.resize(); const ids = me.cities.length ? me.cities : V.players[1].cities; const f = W.frameIds(ids, cv.clientWidth / Math.max(1, cv.clientHeight)); cam.set({ ...f, dist: f.dist * .8 }, true); R.invalidate();
    root.querySelectorAll('.mp-col').forEach((c, i) => A(c, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, { delay: i * 110 })); }

  return Object.assign(T, { root, destroy: () => { T.stopSpin?.(); R?.destroy(); root.remove(); } });
}
