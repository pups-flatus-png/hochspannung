/* GM2 Bauhaus round 4 — poster mode for big moments: round start, a win, and the Resources phase as a poster.
   Review 3: "Use it for a big moment (round start, a win). Envision how this could work for the resource phase.
   Missing: my plants, rival details, parts of the map." */
import { createController } from '../../studio/play.js';
import { createAI } from '../../engine/ai.js';
import { createRenderer } from '../../studio/gl.js';
import { attachCamera } from '../../studio/world.js';
import { D } from '../../studio/director.js';
import { createStage } from './stage.js';
import { PAL, RES, RES_BH, CO_BH, PLANT_BH, PHASES, shapeSVG, fuel, coMark } from './tokens.js';
import { poster } from './screen.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const eur = (v) => `<span class="eur">€</span>${v}`;
const MECH = 'cubic-bezier(.7,0,.2,1)';
const A = (el, kf, ms, o = {}) => el.animate(kf, { duration: D.reduced ? 1 : ms, easing: MECH, fill: 'both', ...o, delay: D.reduced ? 0 : (o.delay || 0) }).finished;
function game(cond, seed = 2027) { const C = createController({ players: 4, humans: [0], seed }); const AI = createAI(C.E); let g = 0;
  while (!cond(C.ES) && C.ES.fsm !== 'GAME_OVER' && g++ < 9000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state; return C; }

export function mountMoment(host, kind = 'round') {
  const root = h('div', `bh3 bh4 moment m-${kind}`); Object.assign(root.style, { width: '1180px', height: '820px' }); host.appendChild(root); let R = null;

  if (kind === 'round') { const C = game(s => s.round >= 6 && s.fsm === 'PHASE_2_SELECT_PLANT'); const V = C.view(); const S = C.ES;
    const max = Math.max(...V.players.map(p => p.cities.length), 1);
    root.innerHTML = `<div class="mr-circle"></div><div class="mr-n num">${String(V.round).padStart(2, '0')}</div><div class="mr-l">Round</div>
      <div class="mr-step"><span class="lbl">Step</span><b class="num">${S.step || 1}</b></div>
      <div class="mr-o"><span class="lbl">Order of play</span>${S.order.map((pid, i) => { const p = V.players[pid]; return `<div class="mr-bar" style="--c:${CO_BH[p.co].col};--k:${CO_BH[p.co].ink};--w:${30 + 70 * p.cities.length / max}%"><b class="num">${i + 1}</b>${coMark(p.co, 56)}<span class="mr-nm">${pid === 0 ? 'You' : CO_BH[p.co].name}</span><span class="mr-st num">${p.cities.length}<i class="city-ic"></i> ${eur(p.money)}</span></div>`; }).join('')}</div>
      <div class="mr-next"><span class="lbl">First</span>${shapeSVG(PHASES[0].shape, PAL.blue, 44)}<b>${PHASES[0].name}</b></div>`;
    A(root.querySelector('.mr-circle'), [{ transform: 'translate(-40%, 40%) scale(.6)' }, { transform: 'none' }], 900);
    A(root.querySelector('.mr-n'), [{ transform: 'translateY(40%)', clipPath: 'inset(0 0 100% 0)' }, { transform: 'none', clipPath: 'inset(0)' }], 700, { delay: 300 });
    root.querySelectorAll('.mr-bar').forEach((b, i) => A(b, [{ transform: 'translateX(110%)' }, { transform: 'none' }], 620, { delay: 600 + i * 140 })); }

  if (kind === 'win') { const C = game(s => s.round >= 9); const V = C.view();
    const rank = V.players.map((p, i) => ({ p, i, n: p.cities.length })).sort((a, b) => b.n - a.n || b.p.money - a.p.money); const w = rank[0];
    root.style.setProperty('--c', CO_BH[w.p.co].col); root.style.setProperty('--k', CO_BH[w.p.co].ink);
    root.innerHTML = `<div class="mw-sq"></div><div class="mw-mark">${coMark(w.p.co, 260)}</div>
      <div class="mw-t"><span class="lbl">Game over · Round ${V.round}</span><h1>${w.i === 0 ? 'You win' : CO_BH[w.p.co].name + ' wins'}</h1><p><b class="num">${w.n}</b> cities powered</p></div>
      <ol class="mw-r">${rank.map((r, i) => `<li style="--c:${CO_BH[r.p.co].col}"><b class="num">${i + 1}</b>${coMark(r.p.co, 40)}<span>${r.i === 0 ? 'You' : CO_BH[r.p.co].name}</span><span class="num">${r.n}<i class="city-ic"></i></span><span class="num">${eur(r.p.money)}</span></li>`).join('')}</ol>
      <div class="mw-sh" aria-hidden="true"><i class="c"></i><i class="s"></i><i class="t"></i></div>
      <div class="mw-btn"><button class="btn ghost">See the map</button><button class="btn go">Play again</button></div>`;
    A(root.querySelector('.mw-sq'), [{ transform: 'scale(0)' }, { transform: 'none' }], 800);
    A(root.querySelector('.mw-mark'), [{ transform: 'translateY(-120%) rotate(-12deg)' }, { transform: 'translateY(4%)', offset: .8 }, { transform: 'none' }], 900, { delay: 300 });
    root.querySelectorAll('.mw-sh i').forEach((e, i) => A(e, [{ transform: 'translateY(-700px) rotate(-180deg)' }, { transform: 'none' }], 700 + i * 120, { delay: 700 + i * 160 }));
    root.querySelectorAll('.mw-r li').forEach((e, i) => A(e, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 500, { delay: 1100 + i * 120 })); }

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
    const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type, style: 'transit', me: me.co }); const cam = attachCamera(R, cv, { onMove: () => {}, lim: { dist: [4, 90], x: [-14, 14], z: [-14, 14], pitch: [.3, 1.4] } });
    R.resize(); const ids = me.cities.length ? me.cities : V.players[1].cities; const f = W.frameIds(ids, cv.clientWidth / Math.max(1, cv.clientHeight)); cam.set({ ...f, dist: f.dist * .8 }, true); R.invalidate();
    root.querySelectorAll('.mp-col').forEach((c, i) => A(c, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, { delay: i * 110 })); }

  return { root, destroy: () => { R?.destroy(); root.remove(); } };
}
