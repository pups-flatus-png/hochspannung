/* GM2 Motion Studio: seven hero reveals and twenty motion specimens. Each entry carries its reference, verdict, the
   gameplay job it is proposed for, build complexity and cost, and a run(stage) that plays it from a fresh DOM.
   Verdicts follow REF-017 / REF-018 (design-system/references): use, adapt, park, no. "no" items are shown in their
   Bauhaus translation, never in their web form. */
import { anim, draw, count, wait, stag, token, ease, T, I, D, S, h, $, $$ } from './core.js';
import { G, ME, CITY, DE, PAL, PIG, CO_BH, plant, mark, mapSVG, hops, route, payFor, fuel, plantQ, coName, key } from './data.js';

const put = (stage, html) => { stage.innerHTML = ''; const el = h(html); stage.appendChild(el); return el; };
/* a rect relative to the stage in logical px (the stage is scaled to fit the device frame) */
export const rel = (el, stage) => { const s = stage.getBoundingClientRect(), k = s.width / stage.offsetWidth, r = el.getBoundingClientRect();
  return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }; };
/* map coordinates to the stage: where a city sits in logical px */
const cityAt = (svg, id, stage) => { const g = svg.querySelector(`.ct[data-id="${id}"] .ct-p`); return rel(g, stage); };

/* 24 rays from the centre to a shape's edge: equal point counts so clip-path polygons morph cleanly (no morph library) */
const RAYS = 24;
export function poly(shape) { const pts = [];
  for (let i = 0; i < RAYS; i++) { const a = -Math.PI / 2 + i / RAYS * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let r;
    if (shape === 'circle') r = .5;
    else if (shape === 'square') r = .5 / Math.max(Math.abs(dx), Math.abs(dy));
    else if (shape === 'diamond') r = .5 / (Math.abs(dx) + Math.abs(dy));
    else { /* triangle, apex up: edges y=.5 (base) and the two sides */ const ts = [];
      const seg = (x1, y1, x2, y2) => { const ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) return; const t = (x1 * ey - y1 * ex) / den, u = (x1 * dy - y1 * dx) / den; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) ts.push(t); };
      seg(0, -.5, .5, .45); seg(.5, .45, -.5, .45); seg(-.5, .45, 0, -.5); r = Math.min(...ts); }
    pts.push(`${(50 + dx * r * 100).toFixed(2)}% ${(50 + dy * r * 100).toFixed(2)}%`); }
  return `polygon(${pts.join(',')})`; }

/* ---------- heroes (REF-017) ---------- */
export const HEROES = [
  { id: 'h-expand', n: 1, t: 'Expanding hero reveal', where: 'Opening → table', ref: 'REF-017 #1 · P-M06', verdict: 'use',
    app: 'The red logo square is the seed of the board: it holds, then opens out into the ivory plate, and the cities settle onto it. One object carries you from brand to play.', cx: 'M', perf: 'clip-path inset on one layer + 42 small transforms. Compositor-friendly; clip-path repaints the plate layer only.',
    async run(st) { const k = token();
      const r = put(st, `<div class="hx"><div class="hx-plate">${mapSVG({ network: false })}</div><div class="hx-seed"></div><div class="hx-word"><b>Grid Master</b></div></div>`);
      const plate = $('.hx-plate', r), seed = $('.hx-seed', r), word = $('.hx-word b', r), cts = $$('.ct', r);
      cts.forEach(c => c.style.opacity = 0); plate.style.clipPath = 'inset(46% 47% 46% 47%)'; plate.style.opacity = 0;
      anim(seed, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], T(1), { role: 'land' });
      anim(word, [{ transform: 'translateY(110%)' }, { transform: 'none' }], T(1), { delay: T(.5) });
      await wait(T(2.2)); if (k !== token()) return;
      anim(word, [{ transform: 'none' }, { transform: 'translateY(-110%)' }], T(.6), { role: 'exit' });
      anim(seed, [{ opacity: 1 }, { opacity: 0 }], T(.8), { delay: T(.4) });
      plate.style.opacity = 1;
      anim(plate, [{ clipPath: 'inset(46% 47% 46% 47%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }], T(2.2), { delay: T(.3) });
      anim(seed, [{ transform: 'scale(1)' }, { transform: `scale(${I(9)})` }], T(1.8), { delay: T(.3) });
      await wait(T(2.2));
      cts.forEach((c, i) => anim(c, [{ opacity: 0, transform: c.getAttribute('transform') + ' scale(.2)' }, { opacity: 1, transform: c.getAttribute('transform') + ' scale(1)' }], T(.7), { role: 'land', delay: (c.getAttribute('data-reg').charCodeAt(0) % 6) * D().stagger / S.speed + i * 6 / S.speed }));
    } },
  { id: 'h-shrink', n: 2, t: 'Shrinking hero', where: 'Round poster → desk slot', ref: 'REF-017 #2 · P-M16 · DEC-007', verdict: 'adapt',
    app: 'The round poster does not slide away; it shrinks into the round slot on the desk, so the round number you just read is exactly where you will look for it later.', cx: 'M', perf: 'One FLIP transform (translate + scale) on a composited layer. Cheapest possible hand-off.',
    async run(st) { const k = token();
      const r = put(st, `<div class="hs"><div class="hs-table">${mapSVG({})}<div class="hud-top"><span class="hs-slot" aria-label="Round 6"><i>Round</i><b>6</b></span><span class="hud-cash">${mark('kohle', 28)}<b>47 €</b></span></div></div>
        <div class="hs-poster"><div class="hs-in"><i>Round</i><b>${G.round}</b><p>Step ${G.step}. Plants 19 to 30 in play. Atomix leads with 6 cities.</p></div></div></div>`);
      const p = $('.hs-poster', r), slot = $('.hs-slot', r);
      anim(p, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], T(1.1));
      await wait(T(3.2)); if (k !== token()) return;
      const a = rel(p, st), b = rel(slot, st); slot.style.visibility = 'hidden';
      const sx = b.w / a.w, sy = b.h / a.h;
      anim($('.hs-in p', r), [{ opacity: 1 }, { opacity: 0 }], T(.3), { role: 'exit' });
      await anim(p, [{ transform: 'none', borderRadius: '0' }, { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(${sx}, ${sy})`, borderRadius: '6px' }], T(1.6), { delay: T(.2) }).finished.catch(() => {});
      if (k !== token()) return; slot.style.visibility = ''; p.remove();
      anim(slot, [{ transform: 'scale(1.06)' }, { transform: 'none' }], T(.6), { role: 'land' });
    } },
  { id: 'h-min', n: 3, t: 'Minimal hero reveal', where: 'New game, each setup step', ref: 'REF-017 #3 · P-M17', verdict: 'use',
    app: 'A single dot draws out into the ruler the setup steps stand on; the step\'s choices rise above it behind the ruler\'s edge. The same move for every step, so it never competes with the choice itself.', cx: 'S', perf: 'scaleX on a 2 px rule, translateY inside an overflow mask. Trivial.',
    async run(st) {
      const cos = ['kohle', 'eco', 'petro', 'atom', 'netz', 'recy'];
      const r = put(st, `<div class="hm"><h2 class="hm-q"><span>Choose your company</span></h2><div class="hm-row">${cos.map(c => `<div class="hm-c"><div class="hm-ci">${mark(c, 64)}<b>${coName(c)}</b><small>${S.edition === 'classic' ? 'Colour only, no ability' : CO_BH[c].ability}</small></div></div>`).join('')}</div><div class="hm-rule"><i></i></div></div>`);
      const dot = $('.hm-rule i', r);
      anim(dot, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], T(.6), { role: 'land' });
      await wait(T(.9));
      anim(dot, [{ width: '10px' }, { width: '100%' }], T(1.4));
      anim($('.hm-q span', r), [{ transform: 'translateY(105%)' }, { transform: 'none' }], T(1), { delay: T(.8) });
      $$('.hm-ci', r).forEach((c, i) => anim(c, [{ transform: 'translateY(102%)' }, { transform: 'none' }], T(1.1), { delay: T(1) + stag(i) }));
    } },
  { id: 'h-type', n: 4, t: 'Bold typography reveal', where: 'Phase introduction', ref: 'REF-017 #4 · REF-201 · P-M17', verdict: 'adapt',
    app: 'The phase name crosses the screen at poster scale, then stops as the phase heading. The giant word is the transition; the small word that remains is the label you need.', cx: 'M', perf: 'One translate on a text layer (pre-rendered glyphs). Text stays crisp because the final state is untransformed.',
    async run(st) { const k = token();
      const r = put(st, `<div class="ht"><div class="ht-band"><b class="ht-word">Build</b></div><div class="ht-glyph"></div><div class="ht-sub"><p>Connect new cities to your network. Last place builds first.</p></div></div>`);
      const w = $('.ht-word', r), g = $('.ht-glyph', r);
      g.style.clipPath = poly('triangle');
      anim(w, [{ transform: 'translateX(105%)' }, { transform: 'translateX(-8%)' }], T(2.4), { easing: 'cubic-bezier(.2,.6,.35,1)' });
      anim(g, [{ transform: 'translateY(-140%) rotate(-90deg)' }, { transform: 'none' }], T(1.2), { delay: T(1), role: 'land' });
      await wait(T(2.8)); if (k !== token()) return;
      anim($('.ht-band', r), [{ transform: 'none' }, { transform: 'scale(.24)' }], T(1.3), { fill: 'forwards' });
      anim(g, [{ transform: 'none' }, { transform: 'scale(0) rotate(90deg)' }], T(1), { fill: 'forwards', role: 'exit' });
      anim($('.ht-sub p', r), [{ transform: 'translateY(105%)' }, { transform: 'none' }], T(1), { delay: T(.9) });
    } },
  { id: 'h-video', n: 5, t: 'Abstract video hero', where: 'Home screen ground', ref: 'REF-017 #5', verdict: 'no → translated',
    app: 'Rejected as decorative video (principles 1 and 5). Translated: the home screen\'s hero is the real board at rest, and current runs one company network once, slowly. It is the game, not footage of it.', cx: 'S', perf: 'stroke-dashoffset on ~10 links; no video decode, no GPU memory for frames. Runs three passes and stops (calm board).',
    async run(st) {
      const r = put(st, `<div class="hv">${mapSVG({ names: false })}<div class="hv-menu"><b class="wm">Grid Master</b>${key('Continue round 6', { cls: 'go' })}${key('New game')}${key('Rules')}</div></div>`);
      const svg = $('svg', r), fx = $('.fx', svg); const dist = hops('hannover', ME.cities);
      for (const g of $$('.ed.own', svg)) { const a = g.dataset.a, b = g.dataset.b; if (!ME.cities.includes(a)) continue;
        const [s, e] = (dist[a] ?? 0) <= (dist[b] ?? 0) ? [a, b] : [b, a]; const A = CITY[s], B = CITY[e];
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${A.x} ${A.y}L${B.x} ${B.y}`); p.setAttribute('class', 'cur'); fx.appendChild(p);
        const L = p.getTotalLength(); p.style.strokeDasharray = `18 ${L + 18}`;
        anim(p, [{ strokeDashoffset: 18 }, { strokeDashoffset: -L }], T(2.2), { delay: (dist[s] || 0) * T(1.4), iterations: 3, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'none' }); }
      anim($('.hv-menu', r), [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], T(1));
    } },
  { id: 'h-logo', n: 6, t: 'Animated logo reveal', where: 'Opening wordmark → home', ref: 'REF-017 #6 · P-M17', verdict: 'use',
    app: 'Each letter of the wordmark rises into its line behind a mask; then the whole block lifts like a shutter and the home screen is underneath. Brand first, then straight to the choices.', cx: 'S', perf: '11 translates inside overflow masks, then one clip-path. No layout work.',
    async run(st) { const k = token(); const W = 'GRID MASTER';
      const r = put(st, `<div class="hl"><div class="hl-home"><div class="hl-menu">${key('Continue round 6', { cls: 'go' })}${key('New game')}${key('Rules')}${key('Settings')}</div><div class="hl-mini">${mapSVG({})}</div></div>
        <div class="hl-shut"><div class="hl-w">${[...W].map(c => `<span><i>${c === ' ' ? '&nbsp;' : c}</i></span>`).join('')}</div><div class="hl-sq"><i></i><i></i><i></i></div></div></div>`);
      $$('.hl-w i', r).forEach((c, i) => anim(c, [{ transform: 'translateY(105%)' }, { transform: 'none' }], T(.9), { delay: i * 45 / S.speed + T(.2) }));
      $$('.hl-sq i', r).forEach((c, i) => anim(c, [{ transform: 'scale(0)' }, { transform: 'none' }], T(.6), { role: 'land', delay: T(1.2) + i * T(.25) }));
      await wait(T(3.4)); if (k !== token()) return;
      anim($('.hl-shut', r), [{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], T(1.2), { role: 'exit', fill: 'forwards' });
      $$('.hl-menu .key', r).forEach((b, i) => anim(b, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], T(.8), { delay: T(.6) + stag(i) }));
    } },
  { id: 'h-circle', n: 7, t: 'Circular hero reveal', where: 'Endgame winner', ref: 'REF-017 #7 (title only) · DEC-010', verdict: 'use',
    app: 'The table starts dark. An iris opens from the winner\'s first city and the lit network spreads ring by ring (DEC-010), then the winner\'s name rises. The circle is the current\'s reach. Note: the recording ends on this item\'s title, so this is designed from the name, not the footage.', cx: 'M', perf: 'clip-path circle on one layer (repaint of that layer per frame) + opacity. Measure on iPad; fallback is a scale on a pre-masked disc.',
    async run(st) { const k = token(); const W = G.players[1];
      const r = put(st, `<div class="hc"><div class="hc-dark">${mapSVG({})}</div><div class="hc-lit">${mapSVG({})}</div><div class="hc-name"><span><i>${coName(W.co)}</i></span><span><em>wins with ${W.cities.length + 9} cities powered</em></span></div></div>`);
      const lit = $('.hc-lit', r); const c = cityAt($('svg', lit), W.cities[0], st); const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
      $$('.hc-lit .ct', r).forEach(g => { if (!W.cities.includes(g.dataset.id)) g.classList.add('off'); else g.classList.add('lit'); });
      lit.style.clipPath = `circle(0px at ${cx}px ${cy}px)`;
      await wait(T(1)); if (k !== token()) return;
      await anim(lit, [{ clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${Math.hypot(st.offsetWidth, st.offsetHeight)}px at ${cx}px ${cy}px)` }], T(4), { easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
      $$('.hc-name i, .hc-name em', r).forEach((e, i) => anim(e, [{ transform: 'translateY(105%)' }, { transform: 'none' }], T(1), { delay: i * T(.4) }));
    } },
];

/* ---------- twenty motion specimens (REF-018) ---------- */
const bench = (st, html, cls = '') => put(st, `<div class="bench ${cls}">${html}</div>`);
export const SPECIMENS = [
  { id: 'zoom', n: 1, t: 'Zoom through', ref: 'REF-018 #1 · REF-008 · P-M11', verdict: 'adapt', app: 'Home → table: the camera passes through the menu sheet and the region layer onto the board, so starting a game feels like stepping into it.', cx: 'M', perf: 'Three layers scaling (transform + opacity). Keep each layer a single composited element.',
    async run(st) { const r = bench(st, `<div class="zt"><div class="zt-l zt-3">${mapSVG({})}</div><div class="zt-l zt-2"><div class="zt-regs">${Object.keys(PIG).map(k => `<i style="background:${PIG[k]}"></i>`).join('')}</div></div><div class="zt-l zt-1"><div class="zt-card"><b class="wm">Grid Master</b>${key('Continue round 6', { cls: 'go' })}</div></div></div>`, 'full');
      anim($('.zt-1', r), [{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${1 + I(3)})`, opacity: 0 }], T(1.6), { easing: 'cubic-bezier(.6,0,.4,1)', delay: T(.6) });
      anim($('.zt-2', r), [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.2)', opacity: .85, offset: .5 }, { transform: `scale(${1 + I(2.4)})`, opacity: 0 }], T(2.2), { easing: 'cubic-bezier(.6,0,.4,1)', delay: T(.9) });
      anim($('.zt-3', r), [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], T(2), { delay: T(1.6) }); } },
  { id: 'pop', n: 2, t: 'Pop in', ref: 'REF-018 #2 · P-M22', verdict: 'use', app: 'Plant cards dealt into the market: each lands on its slot with a small settle, current market first, future market second.', cx: 'S', perf: 'Transform + opacity on 8 cards. Negligible.',
    async run(st) { const r = bench(st, `<div class="mk8"><div class="mk8-row">${G.market.map(n => plant(n)).join('')}</div><div class="mk8-row fut">${G.future.map(n => plant(n)).join('')}</div></div>`);
      $$('.pc', r).forEach((c, i) => anim(c, [{ transform: `translate(${I(240)}px, ${I(-40)}px) rotate(${I(8)}deg) scale(.9)`, opacity: 0 }, { transform: 'none', opacity: 1 }], T(1), { role: 'land', delay: stag(i) + (i > 3 ? T(.5) : 0) })); } },
  { id: 'liquid', n: 3, t: 'Liquid transition → quantised fill', ref: 'REF-018 #3', verdict: 'no → translated', app: 'Liquid morphs break geometric reduction. Translated: resupply fills the fuel ladder one unit at a time, each unit dropping into its own price slot. The "flow" is counted.', cx: 'S', perf: 'Transform on up to 24 small SVG units.',
    async run(st) { const r = bench(st, `<div class="lad">${DE.market.prices.coal.map((p, i) => `<div class="lad-s${i % 3 === 2 ? ' br' : ''}"><i>${i < 10 ? fuel('coal', 26) : ''}</i>${i % 3 === 0 ? `<b>${p}</b>` : ''}</div>`).join('')}</div><p class="cap">Coal market, resupply of 7 in step 2</p>`);
      const slots = $$('.lad-s', r); [...slots].slice(3, 10).reverse().forEach((s, i) => anim($('i', s), [{ transform: 'translateY(-70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], T(.6), { role: 'land', delay: T(.4) + i * T(.3) })); } },
  { id: 'count', n: 4, t: 'Count-up', ref: 'REF-018 #4 · P-M18', verdict: 'use', app: 'Income in Bureaucracy: the payout rolls digit by digit like an odometer, ones fastest, then the cash plate adds it. Size of the change sets the time.', cx: 'S', perf: 'translateY on 2–3 digit columns. Text never re-lays out; tabular figures.',
    async run(st) { const n = 7, pay = payFor(n);
      const r = bench(st, `<div class="inc"><p class="inc-l">Powered <b>${n}</b> cities</p><div class="odo" aria-label="${pay} euros">${String(pay).split('').map(d => `<span class="odo-c" data-d="${d}"><i>${[...'0123456789'].map(x => `<em>${x}</em>`).join('')}</i></span>`).join('')}<span class="odo-u">€</span></div><div class="cashp">${mark('kohle', 30)}<b class="cv">47</b><span>€</span></div></div>`);
      $$('.odo-c', r).forEach((c, i, a) => { const d = +c.dataset.d; anim($('i', c), [{ transform: 'translateY(0)' }, { transform: `translateY(${-d * 10}%)` }], T(1.2 + (a.length - i) * .35), { easing: 'cubic-bezier(.2,.7,.2,1)' }); });
      await wait(T(2.6)); count($('.cv', r), 47, 47 + pay, T(1.4)); anim($('.cashp', r), [{ transform: 'scale(1.05)' }, { transform: 'none' }], T(.8), { role: 'land' }); } },
  { id: 'particles', n: 5, t: 'Particles → current quanta', ref: 'REF-018 #5 · REF-012 · P-M09', verdict: 'park → translated', app: 'No decorative particles. Translated: one square quantum per powered city leaves the plant and travels the network to its city; you can count them.', cx: 'M', perf: 'One small rect per city moving along keyframed points (≤ 20 at once).',
    async run(st) { const r = bench(st, `<div class="mapw">${mapSVG({ names: true })}</div>`, 'full'); const svg = $('svg', r), fx = $('.fx', svg);
      const d = hops('hannover', ME.cities); const prev = {};
      for (const c of ME.cities) for (const [a, b] of DE.edges) { const o = a === c ? b : b === c ? a : null; if (o && d[o] === d[c] - 1) prev[c] = o; }
      for (const c of ME.cities) { const path = [c]; while (prev[path[0]]) path.unshift(prev[path[0]]); if (path.length < 2) continue;
        const q = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); q.setAttribute('class', 'qt'); q.setAttribute('width', 8); q.setAttribute('height', 8); q.setAttribute('x', -4); q.setAttribute('y', -4); fx.appendChild(q);
        anim(q, path.map(id => ({ transform: `translate(${CITY[id].x}px, ${CITY[id].y}px)` })), T(.9 * path.length), { easing: 'cubic-bezier(.3,0,.3,1)', delay: T(.3) });
        anim(svg.querySelector(`.ct[data-id="${c}"]`), [{ filter: 'none' }, { filter: 'drop-shadow(0 0 6px #F1BE00)' }], T(.5), { delay: T(.3) + T(.9 * path.length), fill: 'forwards' }); } } },
  { id: 'mask', n: 6, t: 'Mask transition', ref: 'REF-018 #6 · P-M17', verdict: 'use', app: 'Phase change Auction → Resources: the next phase is uncovered by a quarter circle swung from the commit corner, where your hand already is.', cx: 'S', perf: 'clip-path circle on one layer.',
    async run(st) { const r = bench(st, `<div class="ph2"><div class="ph-a"><b>Auction</b><div class="mk8-row sm">${G.market.map(n => plant(n)).join('')}</div></div><div class="ph-b"><b>Resources</b><p>Buy fuel for your plants. Last place buys first.</p><div class="fuels">${['coal', 'oil', 'garbage', 'uranium'].map(x => fuel(x, 52)).join('')}</div></div></div>`, 'full');
      await wait(T(1)); anim($('.ph-b', r), [{ clipPath: 'circle(0% at 100% 100%)' }, { clipPath: 'circle(142% at 100% 100%)' }], T(1.6)); } },
  { id: 'kinetic', n: 7, t: 'Kinetic typography', ref: 'REF-018 #7', verdict: 'adapt', app: 'Posters only: the letters of "Power" drop onto the baseline with weight, one after another, and the baseline answers each landing. Never on gameplay text.', cx: 'S', perf: 'Transform on 5 letters + scaleY on one rule.',
    async run(st) { const r = bench(st, `<div class="kt"><div class="kt-w">${[...'Power'].map(c => `<span>${c}</span>`).join('')}</div><i class="kt-base"></i><p>Burn fuel, power your cities, collect your income.</p></div>`);
      $$('.kt-w span', r).forEach((s, i) => anim(s, [{ transform: 'translateY(-220%)', opacity: 0 }, { transform: 'none', opacity: 1 }], T(.8), { role: 'land', delay: i * T(.3) }));
      $$('.kt-w span', r).forEach((s, i) => anim($('.kt-base', r), [{ transform: 'scaleY(1)' }, { transform: `scaleY(${1 + I(1.5)})` }, { transform: 'scaleY(1)' }], T(.35), { delay: i * T(.3) + T(.7), fill: 'none' }));
      anim($('.kt p', r), [{ opacity: 0 }, { opacity: 1 }], T(.8), { delay: T(2.4) }); } },
  { id: 'morph', n: 8, t: 'Shape morph', ref: 'REF-018 #8 · REF-014 · P-M07', verdict: 'use', app: 'The phase glyph morphs through the round: circle (Auction) → square (Resources) → triangle (Build) → diamond (Power). One object tracks where you are.', cx: 'S', perf: 'clip-path polygon with 24 matched points; no morph library, no path re-parsing.',
    async run(st) { const P = [['circle', 'Auction'], ['square', 'Resources'], ['triangle', 'Build'], ['diamond', 'Power']];
      const r = bench(st, `<div class="mo"><div class="mo-g"></div><div class="mo-l">${P.map(([, n]) => `<span>${n}</span>`).join('')}</div></div>`); const g = $('.mo-g', r), ls = $$('.mo-l span', r);
      g.style.clipPath = poly('circle'); ls[0].classList.add('on');
      for (let i = 1; i < P.length; i++) { const k = token(); await wait(T(1.6)); if (k !== token()) return;
        anim(g, [{ clipPath: poly(P[i - 1][0]), transform: 'rotate(0)' }, { clipPath: poly(P[i][0]), transform: `rotate(${D().order === 'grid' ? 90 : 0}deg)` }], T(1.2), { fill: 'forwards' });
        ls.forEach((l, j) => l.classList.toggle('on', j === i)); } } },
  { id: 'parallax', n: 9, t: 'Parallax → plate tilt', ref: 'REF-018 #9', verdict: 'park', app: 'The board is real 3D in the game, so fake parallax is parked. Shown here only for the 2D poster screens: two depths (plate, cities) under a slight tilt. Drag on the plate to try it.', cx: 'S', perf: 'Two 3D-transformed layers; pointer-driven, no animation loop.',
    async run(st) { const r = bench(st, `<div class="tilt"><div class="tilt-p">${mapSVG({ network: false })}</div></div>`); const p = $('.tilt-p', r);
      const set = (x, y) => p.style.transform = `rotateX(${-y * I(8)}deg) rotateY(${x * I(10)}deg)`;
      r.onpointermove = (e) => { const b = r.getBoundingClientRect(); set((e.clientX - b.left) / b.width - .5, (e.clientY - b.top) / b.height - .5); };
      anim(p, [{ transform: 'rotateX(0) rotateY(0)' }, { transform: `rotateX(${I(5)}deg) rotateY(${I(-8)}deg)` }, { transform: `rotateX(${I(-4)}deg) rotateY(${I(7)}deg)` }, { transform: 'none' }], T(5), { easing: 'ease-in-out', fill: 'none' }); } },
  { id: 'glitch', n: 10, t: 'Glitch → fault blink', ref: 'REF-018 #10', verdict: 'no → translated', app: 'No RGB glitch. Translated: when you cannot afford a link, the route blinks twice in red in hard steps and the cost terminal nudges. A fault signal with a reason, not an effect.', cx: 'S', perf: 'steps() opacity on one path.',
    async run(st) { const r = bench(st, `<div class="mapw">${mapSVG({ costs: true })}</div><p class="cap fault"></p>`, 'full'); const svg = $('svg', r);
      const rt = route(ME.cities, 'stuttgart'); $('.fault', r).textContent = `Stuttgart costs 10 + ${rt.cost} = ${10 + rt.cost} €. After this round's builds you have 21 €.`; const pts = rt.path.map(id => `${CITY[id].x} ${CITY[id].y}`).join('L'); const fx = $('.fx', svg);
      fx.innerHTML = `<path class="rt bad" d="M${pts}"/>`; const p = $('.rt', fx); draw(p, T(1.2));
      await wait(T(1.6)); anim(p, [{ opacity: 1 }, { opacity: .15 }, { opacity: 1 }, { opacity: .15 }, { opacity: 1 }], T(1), { easing: 'steps(1, end)' });
      anim($('.fault', r), [{ transform: 'translateX(0)' }, { transform: `translateX(${I(-6)}px)` }, { transform: `translateX(${I(5)}px)` }, { transform: 'none' }], 300 / S.speed, { easing: 'ease-in-out', delay: T(.2) }); } },
  { id: 'burst', n: 11, t: 'Burst', ref: 'REF-018 #11 · REF-010 · P-M08', verdict: 'adapt', app: 'A plant fires in Bureaucracy: dot → square turns a quarter → four chevrons push out once → rest. The burst marks the plant that is producing, nothing else.', cx: 'S', perf: 'Transforms on 6 elements, once.',
    async run(st) { const r = bench(st, `<div class="bu">${plant(20, { slots: true, store: { coal: 3 } })}<div class="bu-fx"><i class="bu-d"></i>${[0, 1, 2, 3].map(i => `<i class="bu-c" style="--r:${i * 90}deg"></i>`).join('')}</div></div>`);
      await wait(T(.6)); const d = $('.bu-d', r);
      anim(d, [{ transform: 'scale(0) rotate(0)' }, { transform: 'scale(1) rotate(0)', offset: .4 }, { transform: 'scale(1) rotate(45deg)', offset: .7 }, { transform: 'scale(0) rotate(45deg)' }], T(1.6));
      $$('.bu-c', r).forEach(c => anim(c, [{ transform: `rotate(var(--r)) translateY(0) scale(.4)`, opacity: 0 }, { transform: `rotate(var(--r)) translateY(${I(-90)}px) scale(1)`, opacity: 1, offset: .6 }, { transform: `rotate(var(--r)) translateY(${I(-120)}px) scale(1)`, opacity: 0 }], T(1.3), { delay: T(.9) }));
      $$('.pc-sl i.on', r).slice(0, 3).forEach((s, i) => anim(s, [{ opacity: 1 }, { opacity: .15 }], T(.4), { delay: T(1.2) + i * T(.15), fill: 'forwards' })); } },
  { id: 'tiles', n: 12, t: 'Shape transition', ref: 'REF-018 #12 · MOTION-TILES §5 · P-M07', verdict: 'use', app: 'Between phases a field of tiles turns over corner to corner and leaves the next phase\'s shape behind. It covers the 3D scene rebuild without a spinner.', cx: 'M', perf: '48 tiles, transform only. Cover is ~70 % opaque at peak, so it can hide a 200–400 ms rebuild.',
    async run(st) { const C = 8, R = 6; const r = bench(st, `<div class="tw"><div class="tw-under"><b>Build</b></div><div class="tw-g" style="--c:${C};--r:${R}">${Array.from({ length: C * R }, (_, i) => `<i class="t${(i * 7) % 4}"></i>`).join('')}</div></div>`, 'full');
      $$('.tw-g i', r).forEach((t, i) => { const x = i % C, y = Math.floor(i / C), d = (x + y) * D().stagger * .6 / S.speed;
        anim(t, [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.02) rotate(0)', offset: .35 }, { transform: 'scale(1.02) rotate(0)', offset: .55 }, { transform: 'scale(0) rotate(90deg)' }], T(2.6), { delay: d, easing: D().ease, fill: 'both' }); }); } },
  { id: 'type', n: 13, t: 'Typewriter → ticker', ref: 'REF-018 #13', verdict: 'park → translated', app: 'Parked for headings. Translated: the rivals\' moves arrive in the event strip as a stepped line reveal, one event at a time, so Watch mode reads like a wire.', cx: 'S', perf: 'steps() clip-path per line.',
    async run(st) { const L = [`${coName('atom')} bought plant 23 for 26 €`, `${coName('eco')} passed`, `${coName('petro')} bought 3 oil for 9 €`, `${coName('atom')} built in Frankfurt for 18 €`];
      const r = bench(st, `<ol class="tick">${L.map(l => `<li><span>${l}</span></li>`).join('')}</ol>`);
      $$('.tick span', r).forEach((s, i) => anim(s, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], T(.9 + s.textContent.length * .03), { easing: `steps(${s.textContent.length}, end)`, delay: i * T(1.8) })); } },
  { id: 'trail', n: 14, t: 'Motion trail', ref: 'REF-018 #14 · P-M07 hop', verdict: 'adapt', app: 'Fuel you buy hops from the market ladder into your plant\'s store along an arc, with at most two echoes, so the eye follows where it went.', cx: 'S', perf: '3 copies × transform keyframes.',
    async run(st) { const r = bench(st, `<div class="tr"><div class="tr-m">${[...Array(6)].map((_, i) => `<span>${i < 4 ? fuel('coal', 30) : ''}</span>`).join('')}</div><div class="tr-p">${plant(15, { slots: true, store: { coal: 1 } })}</div><div class="tr-fly"></div></div>`); const fly = $('.tr-fly', r);
      const srcs = $$('.tr-m span', r).slice(0, 3), dst = $$('.pc-sl i', r).slice(1, 4);
      for (let u = 0; u < 3; u++) { const a = rel(srcs[u], st), b = rel(dst[u], st), f0 = rel(fly, st); const kf = [0, .25, .5, .75, 1].map(t => ({ transform: `translate(${a.x - f0.x + (b.x - a.x) * t}px, ${a.y - f0.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * I(90)}px)` }));
        for (let e = 2; e >= 0; e--) { const el = h(`<span class="tr-u" style="opacity:${e ? .35 / e : 1}">${fuel('coal', 30)}</span>`); fly.appendChild(el);
          anim(el, kf, T(1.4), { delay: u * T(.7) + e * 45 / S.speed, easing: 'cubic-bezier(.4,0,.2,1)', fill: e ? 'none' : 'both' }); }
        anim(srcs[u], [{ opacity: 1 }, { opacity: 0 }], 10, { delay: u * T(.7) }); } } },
  { id: 'flip', n: 15, t: 'Flip', ref: 'REF-018 #15 · kokonut Flick Card', verdict: 'use', app: 'Hold a plant card to turn it over: the back lists what it burns, stores and powers. The card lifts as it turns (thickness, not a flat swap) and lands back on the table.', cx: 'S', perf: 'One 3D transform, backface-visibility hidden. Tap the card to flip it yourself.',
    async run(st) { const r = bench(st, `<div class="fl">${plant(24, { back: true, cls: 'flip', slots: true })}</div>`); const c = $('.pc', r); let on = false;
      const go = () => { on = !on; anim(c, [{ transform: `rotateY(${on ? 0 : 180}deg) translateZ(0)` }, { transform: `rotateY(${on ? 90 : 90}deg) translateZ(${I(60)}px)`, offset: .5 }, { transform: `rotateY(${on ? 180 : 0}deg) translateZ(0)` }], T(1.4), { fill: 'forwards' }); };
      c.onclick = go; await wait(T(.8)); go(); } },
  { id: 'detent', n: 16, t: 'Liquid motion → detent dial', ref: 'REF-018 #16 · REF-025 · P-I05 · kokonut Detent Dial', verdict: 'no → translated', app: 'No wobble. Translated: the bid dial turns in hard detents of 1 €, each with a small knock, and refuses past your cash. Drag the dial to bid.', cx: 'M', perf: 'One rotate per detent; pointer-driven.',
    async run(st) { const r = bench(st, `<div class="dl"><div class="dl-k"><i class="dl-m"></i>${[...Array(24)].map((_, i) => `<b style="--a:${i * 15}deg"></b>`).join('')}</div><div class="dl-v"><span class="dl-n">26</span><small>€ for plant 23</small></div></div>`); const k = $('.dl-k', r), n = $('.dl-n', r); let v = 26, ang = 0;
      const step = (d) => { const nv = v + d; if (nv > 47 || nv < 26) { anim(k, [{ transform: `rotate(${ang}deg)` }, { transform: `rotate(${ang + d * 4}deg)` }, { transform: `rotate(${ang}deg)` }], 220, { easing: 'ease-out', fill: 'forwards' }); return; }
        v = nv; const a0 = ang; ang += d * 15; n.textContent = v; anim(k, [{ transform: `rotate(${a0}deg)` }, { transform: `rotate(${ang + d * I(2)}deg)`, offset: .8 }, { transform: `rotate(${ang}deg)` }], T(.45), { easing: D().ease, fill: 'forwards' }); anim(n, [{ transform: `translateY(${d > 0 ? 30 : -30}%)`, opacity: .2 }, { transform: 'none', opacity: 1 }], T(.4)); };
      let last = null; k.onpointerdown = (e) => { k.setPointerCapture(e.pointerId); last = Math.atan2(e.offsetY - 90, e.offsetX - 90); };
      k.onpointermove = (e) => { if (last == null) return; const b = k.getBoundingClientRect(); const a = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); let d = (a - last) * 180 / Math.PI; if (d > 180) d -= 360; if (d < -180) d += 360; if (Math.abs(d) >= 15) { step(Math.sign(d)); last = a; } };
      k.onpointerup = () => last = null;
      for (let i = 0; i < 4; i++) { const t = token(); await wait(T(.9)); if (t !== token()) return; step(1); } } },
  { id: 'line', n: 17, t: 'Line draw', ref: 'REF-018 #17 · REF-004 · P-M01 · P-M02', verdict: 'use', app: 'Build preview: tap Berlin and the cheapest route draws out of your network to it, then the cost terminal reads the total. Draw first, number second.', cx: 'S', perf: 'stroke-dashoffset on one path; the count is text in a fixed-width box.',
    async run(st) { const r = bench(st, `<div class="mapw">${mapSVG({ costs: true, names: true })}<div class="cost"><span>Berlin</span><b><em class="cv">0</em> €</b><small>10 city + <em class="cg">0</em> links</small></div></div>`, 'full'); const svg = $('svg', r), fx = $('.fx', svg);
      const rt = route(ME.cities, G.target); fx.innerHTML = `<path class="rt" d="M${rt.path.map(id => `${CITY[id].x} ${CITY[id].y}`).join('L')}"/>`;
      const tg = svg.querySelector(`.ct[data-id="${G.target}"]`); tg.classList.add('sel');
      await draw($('.rt', fx), T(1.2 + rt.path.length * .3)).finished.catch(() => {});
      count($('.cg', r), 0, rt.cost, T(1)); count($('.cv', r), 0, rt.cost + 10, T(1.2)); anim($('.cost', r), [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], T(.6)); } },
  { id: 'over', n: 18, t: 'Overshoot', ref: 'REF-018 #18 · REF-005 · DEC-013 · P-M03 · P-M04 · P-M13', verdict: 'use', app: 'The Magnetic Lock: your city plateau hangs over its socket, drops, overshoots by a few percent and seats; the shadow tightens as it lands and one ring leaves the contact.', cx: 'S', perf: 'Transform + shadow opacity on 3 elements. The ring is a scaled border, not a blur.',
    async run(st) { const r = bench(st, `<div class="ov"><div class="ov-sock"></div><i class="ov-ring"></i><div class="ov-sh"></div><div class="ov-cube" style="--c:${CO_BH.kohle.col}"><i></i></div><p class="cap">Berlin, your 8th city</p></div>`);
      const cube = $('.ov-cube', r), sh = $('.ov-sh', r);
      anim(cube, [{ transform: 'translateY(-160px)' }, { transform: 'translateY(-150px)' }], T(1), { easing: 'ease-in-out', direction: 'alternate', iterations: 2 });
      anim(sh, [{ transform: 'scale(1.6)', opacity: .15 }, { transform: 'scale(1.5)', opacity: .18 }], T(1), { direction: 'alternate', iterations: 2 });
      await wait(T(2)); anim(cube, [{ transform: 'translateY(-160px)' }, { transform: 'none' }], T(1.1), { role: 'land' }); anim(sh, [{ transform: 'scale(1.6)', opacity: .15 }, { transform: 'scale(1)', opacity: .5 }], T(1.1), { role: 'land' });
      await wait(T(.55)); anim($('.ov-ring', r), [{ transform: 'scale(1)', opacity: .7 }, { transform: `scale(${1 + I(.8)})`, opacity: 0 }], T(1.2), { easing: 'cubic-bezier(.16,1,.3,1)' }); } },
  { id: 'sweep', n: 19, t: 'Light sweep', ref: 'REF-018 #19', verdict: 'adapt', app: 'Once, when you win a plant: a matte band of light crosses the card like a lamp passing over enamel. Never on a loop, never on cards you did not win.', cx: 'S', perf: 'One translated gradient band clipped by the card. Avoid blend modes on iPad (measured cost).',
    async run(st) { const r = bench(st, `<div class="sw">${plant(25, { cls: 'won' })}<p class="cap">You won plant 25 for 31 €</p></div>`); const c = $('.pc', r); c.insertAdjacentHTML('beforeend', '<i class="sweep"></i>');
      anim(c, [{ transform: 'translateY(30px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], T(1), { role: 'land' });
      anim($('.sweep', c), [{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(330%) skewX(-18deg)' }], T(2.2), { delay: T(1.1), easing: 'cubic-bezier(.4,0,.2,1)' }); } },
  { id: 'shake', n: 20, t: 'Impact shake', ref: 'REF-018 #20 · DEC-009', verdict: 'use', app: 'The Sold stamp lands on the card with its turn and a two-frame knock (DEC-009). The stamp says who and how much; the knock says it is final.', cx: 'S', perf: 'Transform only; the knock is ≤ 3 px and skipped under reduced motion.',
    async run(st) { const r = bench(st, `<div class="sk">${plant(23)}<div class="stamp"><b>Sold</b><span>${coName('atom')}, 26 €</span></div></div>`); const s = $('.stamp', r), c = $('.pc', r);
      await wait(T(.6)); await anim(s, [{ transform: 'scale(1.7) rotate(-2deg)', opacity: 0 }, { transform: 'scale(1) rotate(-9deg)', opacity: 1 }], T(.5), { easing: 'cubic-bezier(.6,0,1,.6)' }).finished.catch(() => {});
      const a = I(D().shake || 2); anim(c, [{ transform: 'none' }, { transform: `translate(${a}px, ${a}px)` }, { transform: `translate(${-a * .6}px, ${-a * .3}px)` }, { transform: 'none' }], 120, { easing: 'linear' }); } },
];
