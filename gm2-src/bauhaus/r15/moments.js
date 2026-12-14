/* GM2 Bauhaus round 4 — poster mode for big moments: round start, a win, and the Resources phase as a poster.
   Review 3: "Use it for a big moment (round start, a win). Envision how this could work for the resource phase.
   Missing: my plants, rival details, parts of the map." */
import { createController } from '../../studio/play.js';
import { createAI, personaOf, PERSONAS } from './ai15.js'; /* round 15: rival styles are felt, never shown (review q10, q11) */
import { createRenderer } from './gl.js';
import { attachCamera } from '../../studio/world.js';
import { D, wait, tween } from '../../studio/director.js';
import { createStage } from './stage.js';
import { MAP, PAL, RES, RES_BH, CO_BH, PLANT_BH, PHASES, shapeSVG, fuel, coMark } from './tokens.js';
import { poster } from './screen.js';
import { RULES_N } from '../../engine/engine.js';
import { DE } from '../../studio/state.js';

/* round 11: "a shareable poster of my final map". A print in the game's own language: the country in paper, every line of the
   network faint, the winner's grid in their colour, the count huge, the company and round underneath. Saved as a PNG. */
/* round 12: "the poster needs more design — the difficulty level etc." A layered print: a coloured band down the left with the
   company mark, the count huge over a yellow disc, the map on a raised paper plate (a dark offset copy as its wall), a stats
   row with rounds, powered cities and the level drawn as the same rising steps as in setup. */
export function posterSVG(V, w, co, lv) { const W0 = 1200, H0 = 1600; const c = CO_BH[co]; const xs = DE.land.flat().map(p => p[0]), ys = DE.land.flat().map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const s = Math.min(760 / (x1 - x0), 880 / (y1 - y0)); const ox = 330 + (760 - (x1 - x0) * s) / 2, oy = 380;
  const X = (x) => (ox + (x - x0) * s).toFixed(1), Y = (y) => (oy + (y - y0) * s).toFixed(1); const pos = Object.fromEntries(DE.cities.map(q => [q.id, [X(q.x), Y(q.y)]]));
  const land = DE.land.map(P => 'M' + P.map(p => X(p[0]) + ' ' + Y(p[1])).join('L') + 'Z').join('');
  const mine = new Set(w.p.cities); const links = (w.p.links || []).filter(([a, b]) => pos[a] && pos[b]);
  const F = "Futura, Jost, 'Century Gothic', sans-serif", M = "'IBM Plex Mono', monospace"; const LV = { normal: ['Normal', 1, PAL.blue], hard: ['Hard', 2, PAL.yellow], expert: ['Expert', 3, PAL.red] }[lv] || null;
  const steps = (x, y) => [0, 1, 2].map(i => `<rect x="${x + i * 40}" y="${y - 30 * (i + 1)}" width="34" height="${30 * (i + 1)}" fill="${LV && i < LV[1] ? LV[2] : '#DCD6C9'}"/>`).join('');
  const stat = (x, n, l) => `<text x="${x}" y="1418" font-family="${F}" font-weight="700" font-size="92" fill="#161616" letter-spacing="-3">${n}</text><text x="${x + 2}" y="1456" font-family="${M}" font-weight="600" font-size="20" letter-spacing="4" fill="#161616">${l}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W0} ${H0}" width="${W0}" height="${H0}"><rect width="${W0}" height="${H0}" fill="#EEEDE8"/>
    <rect x="0" y="0" width="250" height="${H0}" fill="${c.col}"/><circle cx="250" cy="250" r="190" fill="${PAL.yellow}"/>
    <rect x="70" y="900" width="110" height="110" fill="#EEEDE8"/><rect x="95" y="925" width="60" height="60" fill="${c.col}"/>
    <text x="70" y="${H0 - 70}" transform="rotate(-90 70 ${H0 - 70})" font-family="${F}" font-weight="700" font-size="44" letter-spacing="14" fill="#EEEDE8">GRID MASTER</text>
    <text x="300" y="300" font-family="${F}" font-weight="700" font-size="260" fill="#161616" letter-spacing="-10" text-anchor="middle">${w.p.cities.length}</text>
    <text x="500" y="200" font-family="${F}" font-weight="700" font-size="40" letter-spacing="6" fill="#161616">CITIES</text><text x="500" y="250" font-family="${F}" font-weight="700" font-size="40" letter-spacing="6" fill="#161616">SWITCHED ON</text>
    <rect x="500" y="276" width="140" height="10" fill="${PAL.red}"/>
    <path d="${land}" transform="translate(0 16)" fill="#4A463F"/><path d="${land}" fill="#FFFFFF" stroke="#161616" stroke-width="4" stroke-linejoin="round"/>
    ${DE.edges.map(([a, b]) => `<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" stroke="#161616" stroke-opacity=".12" stroke-width="3"/>`).join('')}
    ${links.map(([a, b]) => `<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" stroke="${c.col}" stroke-width="14" stroke-linecap="square"/>`).join('')}
    ${DE.cities.map(q => mine.has(q.id) ? `<rect x="${(+pos[q.id][0] - 15).toFixed(1)}" y="${(+pos[q.id][1] - 15).toFixed(1)}" width="30" height="30" fill="${PAL.yellow}" stroke="#161616" stroke-width="5"/>` : `<circle cx="${pos[q.id][0]}" cy="${pos[q.id][1]}" r="7" fill="#2E2D2B" stroke="#DCD6C9" stroke-width="4"/>`).join('')}
    <rect x="300" y="1310" width="${W0 - 380}" height="6" fill="#161616"/>
    ${stat(300, V.round, 'ROUNDS')}${stat(520, w.pw, 'POWERED')}
    ${LV ? `${steps(760, 1420)}<text x="890" y="1418" font-family="${F}" font-weight="700" font-size="56" fill="#161616">${LV[0]}</text><text x="762" y="1456" font-family="${M}" font-weight="600" font-size="20" letter-spacing="4" fill="#161616">DIFFICULTY</text>` : ''}
    <text x="300" y="1530" font-family="${F}" font-weight="700" font-size="54" fill="#161616">${c.name.replace(/&/g, "&amp;")}</text>
    <text x="300" y="1566" font-family="${M}" font-weight="600" font-size="22" letter-spacing="2" fill="#161616">GERMANY · ${V.players.length} COMPANIES</text><text x="${W0 - 80}" y="1566" font-family="${M}" font-weight="600" font-size="22" letter-spacing="2" fill="#161616" text-anchor="end">${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()}</text></svg>`; }
async function savePoster(btn, V, w, co, lv) { const t0 = btn.textContent; btn.disabled = true; btn.textContent = 'Printing…';
  try { const svg = posterSVG(V, w, co, lv); const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 1600; cv.getContext('2d').drawImage(img, 0, 0);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png')); const name = `grid-master-${V.round}-rounds.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'Grid Master' }).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    btn.textContent = 'Poster saved'; } catch { btn.textContent = 'Could not save'; }
  setTimeout(() => { btn.textContent = t0; btn.disabled = false; }, 2200); }

const LVN = { normal: 'Normal', hard: 'Hard', expert: 'Expert' };
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const eur = (v) => `<span class="eur">€</span>${v}`;
const MECH = 'cubic-bezier(.7,0,.2,1)';
const A = (el, kf, ms, o = {}) => el.animate(kf, { duration: D.reduced ? 1 : ms, easing: MECH, fill: 'both', ...o, delay: D.reduced ? 0 : (o.delay || 0) }).finished;
function game(cond, seed = 2027) { const C = createController({ players: 4, humans: [0], seed }); const AI = createAI(C.E); let g = 0;
  while (!cond(C.ES) && C.ES.fsm !== 'GAME_OVER' && g++ < 9000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state; return C; }

/* split-flap names for the round-1 order draw (DEC-117, DEC-123). Each letter is its own flap; it turns from the moment the poster flies in (an endless
   transform, so it keeps turning while the table is built) and, once the disc has landed, stops on its own, left to right, row after row; the bar keeps a neutral ink until its name stands, then flips into colour */
function flap(root, landed) { const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; const bars = [...root.querySelectorAll('.mr10-bar')];
  return Promise.all(bars.map((b, row) => new Promise(res => { const nm = b.querySelector('.mr-nm'), mk = b.querySelector('.mr-nm')?.previousElementSibling, txt = nm.textContent;
    const c0 = b.style.getPropertyValue('--c'), k0 = b.style.getPropertyValue('--k'); b.style.setProperty('--c', '#2B2A28'); b.style.setProperty('--k', '#F3EFE6'); b.classList.add('fl15'); if (mk) mk.style.opacity = '0';
    nm.innerHTML = [...txt].map(ch => `<i class="fl15c">${ch === ' ' ? '&nbsp;' : AZ[Math.random() * 26 | 0]}</i>`).join('');
    const cells = [...nm.children]; let left = cells.length;
    cells.forEach((c, i) => { const ch = txt[i], stop = row * 130 + i * 25; if (ch === ' ') { if (!--left) land(); return; }
      const turn = [{ transform: 'rotateX(80deg)' }, { transform: 'none' }], spin = c.animate(turn, { duration: 80 + Math.random() * 30, iterations: Infinity });
      let t0 = Infinity; const tk = () => { const done = performance.now() - t0 >= stop; c.textContent = done ? ch : AZ[Math.random() * 26 | 0];
        if (done) { spin.cancel(); c.animate(turn, { duration: 70, easing: 'cubic-bezier(.3,0,.6,1)' }); if (!--left) land(); } else if (c.isConnected) setTimeout(tk, 75 + Math.random() * 30); };
      tk(); landed.then(() => { t0 = performance.now(); }); });
    function land() { b.style.setProperty('--c', c0); b.style.setProperty('--k', k0); b.classList.remove('fl15'); nm.textContent = txt; if (mk) mk.style.opacity = '';
      b.animate([{ transform: 'perspective(600px) rotateX(-70deg)', filter: 'brightness(.7)' }, { transform: 'none', filter: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); res(); } }))); }

export function mountMoment(host, kind = 'round', o = {}) {
  const root = h('div', `bh3 bh4 bh5 moment m-${kind}`); const T = {}; Object.assign(root.style, { width: '1180px', height: '820px' }); host.appendChild(root); let R = null;

  if (kind === 'round') { const C = o.C || game(s => s.round >= 6 && s.fsm === 'PHASE_2_SELECT_PLANT'); const V = C.view(); const S = C.ES;
    const max = Math.max(...V.players.map(p => p.cities.length), 1); const at = Math.max(0, PHASES.findIndex(p => p.id === o.at)); /* a resumed game opens on the phase it was left in */
    const st = S.step || 1; const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
    const STAGE = { 1: 'One company per city', 2: 'Two companies per city', 3: 'Three companies per city' };
    /* round 11: the round is the one headline. The game stage is a quiet fact under it; the right column reads top to bottom:
       who goes first, the four phases, and the button that starts the first phase, all one width. */
    root.innerHTML = `<div class="mr14" style="--k:${V.round % 6}" aria-hidden="true"><i class="mr-circle"></i><i class="c-y"></i><i class="c-b"></i><i class="c-l"></i><i class="c-r"></i><i class="c-d"></i></div><div class="mr10-in"><span class="mr10-k">Round</span><div class="mr-n num">${V.round}</div>
        <div class="mr11-st"><span class="mr10-sb" aria-hidden="true">${[1, 2, 3].map(k => `<i class="${k <= st ? 'on' : ''}"></i>`).join('')}</span><span><b>Stage ${st} of 3</b><small>${STAGE[st]}</small></span></div></div>
      <div class="mr-o mr10-o"><span class="lbl">Turn order this round</span>${S.order.map((pid, i) => { const p = V.players[pid]; return `<div class="mr-bar mr10-bar${pid === 0 ? ' me' : ''}" style="--c:${CO_BH[p.co].col};--k:${CO_BH[p.co].ink}"><b class="mr10-pos">${ORD[i]}</b>${coMark(p.co, 48)}<span class="mr-nm">${pid === 0 ? 'You' : CO_BH[p.co].name}</span><span class="mr-st num">${p.cities.length}<i class="city-ic"></i> ${eur(p.money)}</span></div>`; }).join('')}
        <small class="mr10-why">${V.round === 1 ? 'Round 1: the order is drawn by lot. ' : ''}The leader opens the auction; fuel and building go the other way, last place first.</small></div>
      <ol class="mr10-ph" aria-label="This round">${PHASES.map((p, i) => `<li class="${i === at ? 'now' : i < at ? 'fin' : ''}">${shapeSVG(p.shape, PAL.ink, 26)}<b>${p.name}</b>${i === at ? `<span class="lbl">${at ? 'Now' : 'First'}</span>` : ''}</li>`).join('')}</ol>
      ${o.onDone ? `<button class="mr-go">${o.auto ? '<i class="g-tm"></i>' : ''}<span>${at ? 'Continue' : 'Start'} ${PHASES[at].name}</span><svg viewBox="0 0 40 16" width="40" height="16" aria-hidden="true"><path d="M0 8 H32" stroke="currentColor" stroke-width="4"/><path d="M28 1 L38 8 L28 15 Z" fill="currentColor"/></svg></button>` : ''}`;
    /* round 7: the poster comes down like a curtain and goes back up the same way */
    const disc = A(root.querySelector('.mr-circle'), [{ transform: 'translate(-40%, 40%) scale(.6)' }, { transform: 'none' }], 900);
    root.querySelectorAll('.mr14 i:not(.mr-circle)').forEach((e, i) => A(e, [{ opacity: 0, translate: '0 60px' }, { opacity: 1, translate: '0 0' }], 600, { delay: 250 + i * 90 }));
    A(root.querySelector('.mr10-in'), [{ transform: 'translateY(40%)', clipPath: 'inset(0 0 100% 0)' }, { transform: 'none', clipPath: 'inset(0)' }], 700, { delay: 300 });
    const R1 = V.round === 1 && !D.reduced && !o.at; /* round 1: the order flies in with the disc, already turning */
    root.querySelectorAll('.mr-bar').forEach((b, i) => A(b, [{ transform: 'translateX(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, { delay: R1 ? 150 + i * 70 : 700 + i * 140 }));
    /* round 1: the order is drawn by lot (rules; the engine shuffles it). Shown like a departures board: every name flaps
       through letters on a neutral bar, then, top to bottom, settles into the company in its drawn place and takes its colour */
    const drawn = T.drawn = R1 ? flap(root, disc) : null; /* resolves as the last name lands */
    root.querySelectorAll('.mr10-ph li').forEach((b, i) => A(b, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 500, { delay: (R1 ? 600 : 1200) + i * 110 }));
    /* the why line comes last, once the order (and the round-1 draw) has settled */
    const why = root.querySelector('.mr10-why'); why.style.visibility = 'hidden'; Promise.resolve(drawn).then(() => { why.style.visibility = ''; A(why, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 400, { delay: R1 ? 0 : 1700 }); });
    const go = root.querySelector('.mr-go'); const t0 = performance.now();
    /* Start shows once the next screen is built (o.ready), never earlier than its place in the sequence */
    if (go) { go.style.visibility = 'hidden'; Promise.all([o.ready, drawn]).then(() => { go.style.visibility = ''; A(go, [{ opacity: 0 }, { opacity: 1 }], R1 ? 200 : 400, { delay: R1 ? 0 : Math.max(0, 1900 - (performance.now() - t0)) }); go.querySelector('.g-tm')?.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 3200, easing: 'linear', fill: 'both' }); go.focus({ preventScroll: true }); if (o.auto) tm = setTimeout(done, 3200); }); }
    /* in a game the poster waits for Continue (or lifts by itself when the player chose automatic) */
    let tm = null; if (o.onDone) { let gone = false; var done = () => { if (gone || !root.isConnected) return; gone = true; clearTimeout(tm); o.onDone(); }; go.onclick = done; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', `Round ${V.round}`); T.done = done; } }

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
    const name = w.i === 0 && S.players.filter(p => !p.ai).length < 2 ? 'You<br>win' : /* hot-seat (DEC-086): the winner by name */ CO_BH[co].name.replace(' & ', ' &amp;<br>') + '<br>wins';
    root.innerHTML = `<div class="w5-map w7-map"><canvas></canvas></div>
      <div class="w5-col w6-col w7-col"><span class="lbl">Game over · Round ${V.round}${LVN[o.level] ? ` · ${LVN[o.level]}` : ''}</span><div class="w5-mark">${coMark(co, 112)}</div>
        <h1 class="w5-h">${name}</h1>
        ${o.scen ? `<p class="w18-sc${o.scen.ok ? ' ok' : ''}"><span class="lbl">Scenario · ${o.scen.name}</span><b>${o.scen.ok ? 'Achieved' : `Missed: ${o.scen.why}`}</b></p>` : ''}
        <dl class="w6-st w7-st"><div><dt class="lbl">Powered</dt><dd class="num" data-n>0</dd></div><div><dt class="lbl">Cities</dt><dd class="num">${w.p.cities.length}</dd></div><div><dt class="lbl">Cash</dt><dd class="num">${eur(w.p.money)}</dd></div>
          <div><dt class="lbl">Earned</dt><dd class="num">${logged ? eur(wr.inc) : dash}</dd></div><div><dt class="lbl">Fuel units</dt><dd class="num">${logged ? wr.fuel : dash}</dd></div><div><dt class="lbl">Best plant</dt><dd class="num">${best || dash}</dd></div></dl>
        <ol class="w6-r w7-r">${rank.slice(1).map((r, k) => `<li style="--c:${CO_BH[r.p.co].col}"><b class="num">${k + 2}</b>${coMark(r.p.co, 30)}<span>${r.i === 0 ? 'You' : CO_BH[r.p.co].name}</span><span class="num" title="Powered">${r.pw}<i class="bolt" aria-hidden="true"></i></span><span class="num" title="Cities">${r.p.cities.length}<i class="city-ic" aria-hidden="true"></i></span><span class="num">${eur(r.p.money)}</span></li>`).join('')}</ol>
        ${(() => { /* round 18 (q28–q29, DEC-080): each rival's style stays hidden during play and is told only here, after the game */
          const why = V.players.map((p, i) => [p, i, S.players[i].ai ? personaOf(S, i) : null]).filter(x => x[2]);
          return why.length ? `<div class="w18-why"><span class="lbl">How the rivals played</span><ul>${why.map(([p, i, k]) => `<li style="--c:${CO_BH[p.co].col}">${coMark(p.co, 18)}<b>${CO_BH[p.co].name}</b><span>${PERSONAS[k].en}: ${PERSONAS[k].note.toLowerCase()}${logged ? ` · ${rec[i].plants} plants for ${eur(rec[i].spend)}` : ''}</span></li>`).join('')}</ul></div>` : ''; })()}</div>
      <div class="w7-intro" aria-hidden="true"><div class="w7-dot"></div><div class="w7-mk">${coMark(co, 220)}</div><h2 class="w7-nm">${name.replace(/<br>/g, ' ')}</h2></div>
      <div class="w5-btn"><button class="btn ghost w6-map">See the final map</button><button class="btn ghost w11-save">Save poster</button><button class="btn go w6-again">Play again</button></div>`;
    { const hd = root.querySelector('.w5-h'); const longest = Math.max(...hd.innerHTML.replace(/&amp;/g, '&').split(/<br>|\s+/).map(x => x.length)); hd.style.fontSize = Math.min(72, Math.floor(300 / (longest * .7))) + 'px'; }
    root.querySelector('.w6-again').onclick = () => o.onAgain?.(); root.querySelector('.w11-save').onclick = () => { /* round 14: the poster is shown first; it feeds out of a slot like a print, then you save or close */
      root.querySelector('.pv14')?.remove(); const pv = h('div', 'pv14', `<div class="pv14-slot"></div><div class="pv14-sheet">${posterSVG(V, w, co, o.level)}</div><div class="pv14-b"><button class="btn ghost pv14-x">Close</button><button class="btn go pv14-s">Save poster</button></div>`); pv.setAttribute('role', 'dialog'); pv.setAttribute('aria-label', 'Your poster'); root.appendChild(pv);
      A(pv, [{ background: 'rgba(17,17,17,0)' }, { background: 'rgba(17,17,17,.82)' }], 300); A(pv.querySelector('.pv14-slot'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], 260);
      A(pv.querySelector('.pv14-sheet'), [{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(-40px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], 1400, { delay: 220, easing: 'cubic-bezier(.5,0,.15,1)' });
      A(pv.querySelector('.pv14-b'), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], 300, { delay: 1500 });
      const shut = () => { if (pv.dataset.out) return; pv.dataset.out = 1; A(pv, [{ opacity: 1 }, { opacity: 0 }], 220).then(() => pv.remove()); };
      pv.onclick = (e) => { if (!e.target.closest('.pv14-s')) shut(); }; /* round 15 (user): a click anywhere but Save closes it */ pv.onkeydown = (e) => { if (e.key === 'Escape') shut(); };
      pv.querySelector('.pv14-s').onclick = (e) => savePoster(e.currentTarget, V, w, co, o.level); pv.querySelector('.pv14-s').focus(); }; root.querySelector('.w6-map').onclick = () => { root.classList.toggle('w6-full'); R.resize(); R.invalidate(); };
    const cv = root.querySelector('canvas'); R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: true });
    const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type, style: MAP.style, me: co }); const cam = attachCamera(R, cv, { onMove: () => {}, lim: { dist: [4, 90], x: [-14, 14], z: [-14, 14], pitch: [.3, 1.4] } });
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
      <button class="w10-skip">Skip</button>`;
    const plate = document.createElement('div'); plate.className = 'w10-plate'; plate.innerHTML = `<div class="w10-pm">${coMark(co, 200)}</div><h2 class="w10-pn">${name.replace(/<br>/g, ' ')}</h2><p class="w10-ps"><b class="num">${order.length}</b> cities · <b class="num">${w.pw}</b> powered · round <b class="num">${NR}</b>${LVN[o.level] ? ` · ${LVN[o.level]}` : ''}</p>`;
    const show = () => { col.style.visibility = ''; root.querySelector('.w5-btn').style.visibility = ''; map.style.filter = 'none'; };
    /* round 12, particle stats (the user's video 18): a stream of small squares in the winner's colour flies from the map into
       each figure, and the figure counts up as they land */
    const particles = (from) => { root.querySelectorAll('.w7-st dd').forEach((dd, j) => { const txt = dd.innerHTML; const m = dd.textContent.match(/\d+/); if (!m) return; const to = +m[0];
        const r0 = root.getBoundingClientRect(), sc = r0.width / root.offsetWidth, rd = dd.getBoundingClientRect(); const tx = (rd.left - r0.left) / sc + 20, ty = (rd.top - r0.top) / sc + rd.height / sc / 2;
        for (let i = 0; i < 14; i++) { const q = document.createElement('i'); q.className = 'w12-pt'; q.style.left = from[0] + 'px'; q.style.top = from[1] + 'px'; root.appendChild(q); const mx = (from[0] + tx) / 2 + (Math.random() - .5) * 260, my = Math.min(from[1], ty) - 80 - Math.random() * 160;
          A(q, [{ transform: 'translate(0,0) scale(.4)', opacity: 0 }, { transform: `translate(${mx - from[0]}px, ${my - from[1]}px) scale(1.2) rotate(90deg)`, opacity: 1, offset: .45 }, { transform: `translate(${tx - from[0]}px, ${ty - from[1]}px) scale(.5) rotate(180deg)`, opacity: .9 }], 900, { delay: j * 120 + i * 28, easing: 'cubic-bezier(.4,0,.2,1)' }).then(() => q.remove()); }
        const t1 = performance.now() + j * 120 + 450; const run = (now) => { const k = Math.max(0, Math.min(1, (now - t1) / 700)); dd.innerHTML = txt.replace(/\d+/, Math.round(to * k)); if (k < 1 && root.isConnected) requestAnimationFrame(run); else dd.innerHTML = txt; }; requestAnimationFrame(run); }); };
    /* round 13, from the user's reference: the end position. The winner's grid stays lit and framed; every other city and
       the rest of the country step back; a caption names the grid. */
    const endPos = (ms) => { T.stopSpin?.(); W.netLit = co; W.reach(new Set(order), ms); W.layout(); R.resize(); cam.fly(W.frameIds(order, asp()), ms);
      if (map.querySelector('.w13-cap')) return; const first = DE.cities.find(c => c.id === order[0])?.name || '';
      const cp = document.createElement('div'); cp.className = 'w13-cap'; cp.style.setProperty('--c', CO_BH[co].col);
      cp.innerHTML = `<span class="lbl">The winning grid</span><b>${w.i === 0 ? 'Your company' : CO_BH[co].name}</b><span>${order.length} cities${first ? ` · first city: ${first}` : ''}</span>`; map.appendChild(cp);
      A(cp, [{ transform: 'translate(-50%, 16px)', opacity: 0 }, { transform: 'translate(-50%, 0)', opacity: 1 }], ms ? 500 : 1, { delay: ms ? 300 : 0 }); };
    T.light = async () => { intro.remove(); if (!order.length) { show(); return; }
      if (D.reduced) { order.forEach(c => W.raiseCity(c, co, 0)); W.lines.forEach(L => { if (L.co === co && L.masts) { L.masts.forEach(m => m.k = 1); L.cables.forEach(c => c.k = 1); } }); W.glowAll(order, co, 0); W.netLit = co; W.layout(); cnt.textContent = w.pw; T.lit = true; show(); endPos(0); return; }
      root.classList.add('w6-full', 'w10'); col.style.visibility = 'hidden'; root.querySelector('.w5-btn').style.visibility = 'hidden'; root.append(hud, plate); R.resize();
      /* round 11: "each city should light up more dramatically against an otherwise empty board". Rivals leave the board
         (they come back when the country switches on), the map goes darker, and every city fires a flash. */
      const rivals = V.players.map(p => p.co).filter(x => x !== co); rivals.forEach(x => W.hideNet(x));
      const locate = (c) => { const pt = W.project(c); const rr = root.getBoundingClientRect(), sc = rr.width / root.offsetWidth; const cvr = cv.getBoundingClientRect(); return [(cvr.left - rr.left) / sc + pt.x, (cvr.top - rr.top) / sc + pt.y]; };
      const flash = (c, big) => { const [x, y] = locate(c); const f = document.createElement('div'); f.className = 'w11-fl' + (big ? ' big' : ''); f.style.left = x + 'px'; f.style.top = y + 'px'; f.innerHTML = '<i></i><i></i><i></i>'; hud.appendChild(f);
        const [a, b, d] = f.children; const k = big ? 1.6 : 1;
        A(a, [{ transform: 'translate(-50%, -50%) scale(.1)', opacity: 1 }, { transform: `translate(-50%, -50%) scale(${2.4 * k})`, opacity: 0 }], 900);
        A(b, [{ transform: 'translate(-50%, -50%) scale(.2) rotate(45deg)', opacity: 1 }, { transform: `translate(-50%, -50%) scale(${1.5 * k}) rotate(45deg)`, opacity: 0 }], 700, { delay: 80 });
        A(d, [{ transform: 'translate(-50%, -50%) scale(1.6)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 }], 520).then(() => f.remove()); };
      /* round 12: no veil — the light-up plays on the bright paper map (q39) */
      let skip = false; hud.querySelector('.w10-skip').onclick = () => { skip = true; }; root.addEventListener('click', () => { skip = true; }); /* round 15 (user): a click anywhere skips to the result */
      const fC = W.frameIds([order[0]], asp()), fA = W.frameAll(asp()), fN = W.frameIds(order, asp()); let prog = 0, pv = 0, spin = true; const t0 = performance.now(); const stop = R.hold();
      const lerp2 = (a, b, k) => a + (b - a) * k; const sm = (x) => x * x * (3 - 2 * x);
      const cam9 = () => { if (!spin || !root.isConnected) { stop(); return; } pv += (prog - pv) * .06; const k = sm(Math.min(1, pv)); const t = (performance.now() - t0) / 1000;
        cam.set({ tx: lerp2(fC.tx, fN.tx, k), tz: lerp2(fC.tz, fN.tz, k), ty: 0, fov: fN.fov, pitch: lerp2(.4, .84, k), yaw: lerp2(-.8, -.06, k) + t * .02, dist: lerp2(fC.dist * .42, Math.max(fN.dist, fA.dist * .8), k) }, true); R.invalidate(); requestAnimationFrame(cam9); };
      cam9(); T.stopSpin = () => { spin = false; };
      const big = hud.querySelector('[data-c]'), gl = hud.querySelector('.w10-goal'), gn = gl.querySelector('.num'), gbar = gl.querySelector('i');
      const setR = () => {};
      /* round 18 (q14, DEC-070, P-M30): the table goes dark and a circle opens from the winner's first city; it follows that city
         while the camera pulls back and opens over 1.6 s (in-out) until the whole board is in light */
      { const iris = document.createElement('div'); iris.className = 'w18-iris'; root.appendChild(iris); const t1 = performance.now() + 250, rr0 = root.getBoundingClientRect(), far = Math.hypot(rr0.width, rr0.height) / (rr0.width / root.offsetWidth);
        const io = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        const run = (now) => { if (!root.isConnected) return; const k = skip ? 1 : Math.max(0, Math.min(1, (now - t1) / 1600)), [x, y] = locate(order[0]), r = 14 + io(k) * far;
          iris.style.setProperty('--x', x + 'px'); iris.style.setProperty('--y', y + 'px'); iris.style.setProperty('--r', r + 'px'); if (k < 1) requestAnimationFrame(run); else A(iris, [{ opacity: 1 }, { opacity: 0 }], 200).then(() => iris.remove()); };
        requestAnimationFrame(run); }
      A(hud, [{ opacity: 0 }, { opacity: 1 }], 600); await wait(500);
      for (let i = 0; i < order.length; i++) { if (!root.isConnected) return; const c = order[i]; const ms = skip ? 0 : Math.max(150, 950 * Math.pow(.84, i)); setR(rOf[c] || Math.max(1, Math.round(1 + (NR - 1) * i / Math.max(1, order.length - 1))));
        for (const [a, b] of paths[c] || []) await W.growLine(co, a, b, ms * .9);
        await W.raiseCity(c, co, ms * .7); W.glowAll([c], co, ms * .6); W.cities[c].beamK = 0; tween0(c); if (!skip) flash(c, i === order.length - 1 || i === 0);
        big.textContent = i + 1; bump(1); gn.textContent = i + 1; gbar.style.transform = `scaleX(${Math.min(1, (i + 1) / endN)})`;
        if (!skip) A(big, [{ transform: 'translateY(-14%)', opacity: .4 }, { transform: 'none', opacity: 1 }], Math.min(300, ms)); prog = (i + 1) / order.length; }
      setR(NR); cnt.textContent = w.pw; T.lit = true;
      /* the switch: the whole country comes on, the network glows, the counter turns into a stamp */
      W.netLit = co; W.layout(); hud.classList.add('on');
      /* round 12: rivals stay hidden (q40) */
      map.animate([{ filter: 'none' }, { filter: 'brightness(1.18) saturate(1.15)', offset: .25 }, { filter: 'none' }], { duration: skip ? 300 : 1500, easing: MECH, fill: 'forwards' }); /* round 13: finish tape removed (q33/q34, no race) */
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
      root.querySelectorAll('.w7-st > div, .w7-r li').forEach((e, i) => A(e, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 500, { delay: 100 + i * 80 })); particles([px, py]);
      endPos(1200);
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
    const W = createStage(R, V, { plantType: (n) => E.PLANTS[n].type, style: MAP.style, me: me.co }); const cam = attachCamera(R, cv, { onMove: () => {}, lim: { dist: [4, 90], x: [-14, 14], z: [-14, 14], pitch: [.3, 1.4] } });
    R.resize(); const ids = me.cities.length ? me.cities : V.players[1].cities; const f = W.frameIds(ids, cv.clientWidth / Math.max(1, cv.clientHeight)); cam.set({ ...f, dist: f.dist * .8 }, true); R.invalidate();
    root.querySelectorAll('.mp-col').forEach((c, i) => A(c, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, { delay: i * 110 })); }

  return Object.assign(T, { root, destroy: () => { T.stopSpin?.(); R?.destroy(); root.remove(); } });
}
