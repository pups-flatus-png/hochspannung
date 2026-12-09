/* GM2 Motion Studio: eight screen-layout proposals with the game's real data. Each plays its entrance in the selected
   motion direction and stays interactive afterwards (keys press, cards lift, cities can be chosen). Layout rules kept
   from the game: the map is never reduced to a column; the commit key sits bottom right; names, costs and prices are
   never animated while you need to read them (they arrive, then hold still). */
import { anim, draw, count, wait, stag, token, T, I, D, S, h, $, $$ } from './core.js';
import { G, ME, CITY, DE, CO_BH, RES, PIG, MAPS, LANDS, plant, mark, mapSVG, hops, route, payFor, fuel, plantQ, coName, key, price } from './data.js';
import { poly, rel, HEROES, SPECIMENS } from './motion.js';

const put = (st, html) => { st.innerHTML = ''; const el = h(html); st.appendChild(el); return el; };
const PH = [['circle', 'Auction'], ['square', 'Resources'], ['triangle', 'Build'], ['diamond', 'Power']];
/* the in-game frame: phase track and turn order on top, map left, phase panel right, commit bottom right */
function chrome(ph, panel, o = {}) {
  const order = o.order || [3, 2, 0, 1];
  return `<div class="gs ph-${ph}${o.cls ? ' ' + o.cls : ''}">
    <header class="gs-top"><span class="gs-round"><i>Round</i><b>${G.round}</b></span>
      <ol class="gs-track">${PH.map(([s, n], i) => `<li class="${i === ph ? 'on' : i < ph ? 'done' : ''}"><i class="gs-sh" style="clip-path:${poly(s)}"></i><span>${n}</span></li>`).join('')}</ol>
      <ol class="gs-order">${order.map(i => { const p = G.players[i]; return `<li class="${p.me ? 'me' : ''}${i === o.active ? ' act' : ''}">${mark(p.co, 26)}<span><b>${p.cities.length}</b><small>${p.cash} €</small></span></li>`; }).join('')}</ol></header>
    <div class="gs-map">${mapSVG({ costs: !!o.costs, names: o.names !== false })}</div>
    <aside class="gs-panel">${panel}</aside>
    <footer class="gs-desk"><span class="gs-me">${mark('kohle', 34)}<span><b>${coName('kohle')}</b><small>${S.edition === 'classic' ? 'You' : CO_BH.kohle.ability}</small></span></span><span class="gs-cash"><b class="cv">${ME.cash}</b> €</span>${o.commit || ''}</footer></div>`; }
/* the shared entrance for in-game screens: panel edge first, then its content, map stays still (calm board) */
async function enter(r, k) {
  anim($('.gs-top', r), [{ transform: 'translateY(-100%)' }, { transform: 'none' }], T(.9));
  anim($('.gs-panel', r), [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)' }], T(1.1), { delay: T(.2) });
  anim($('.gs-desk', r), [{ transform: 'translateY(100%)' }, { transform: 'none' }], T(.9), { delay: T(.3) });
  $$('.gs-track li', r).forEach((l, i) => anim(l, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], T(.6), { delay: T(.4) + stag(i) }));
  await wait(T(1.2)); return k === token(); }
/* physical keys and cards: press closes the gap within one frame, release settles (wired once per screen) */
function physical(r) { r.addEventListener('pointerdown', (e) => { const c = e.target.closest('.pc.tap'); if (!c) return;
  anim(c, [{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }], T(.35), { role: 'land', fill: 'forwards' }); $$('.pc.tap.up', r).forEach(x => { if (x !== c) { x.classList.remove('up'); anim(x, [{ transform: 'translateY(-14px)' }, { transform: 'none' }], T(.3), { fill: 'forwards' }); } }); c.classList.add('up'); r.dispatchEvent(new CustomEvent('pick', { detail: c.dataset.n })); }); }

export const SCREENS = [
  { id: 's-open', n: 1, t: 'Opening', current: '../../game15.html', refs: 'REF-017 #6 + #5 · P-M17 · P-M06', heroes: 'Animated logo reveal → living plate',
    app: 'The wordmark rises letter by letter, the shutter lifts, and the home screen is the board itself at rest with Continue as the first key. No separate title card: the brand and the table are one surface.', cx: 'M', perf: 'Masks + 11 transforms, then a three-pass dash loop on ~10 links.',
    async run(st) { await HEROES.find(x => x.id === 'h-logo').run(st); const r = st.firstElementChild; const k = token(); await wait(T(4.4)); if (k !== token()) return;
      const svg = $('.hl-mini svg', r); const fx = $('.fx', svg); const dist = hops('hannover', ME.cities);
      for (const g of $$('.ed.own', svg)) { if (!ME.cities.includes(g.dataset.a)) continue; const A = CITY[g.dataset.a], B = CITY[g.dataset.b];
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${A.x} ${A.y}L${B.x} ${B.y}`); p.setAttribute('class', 'cur'); fx.appendChild(p);
        const L = p.getTotalLength(); p.style.strokeDasharray = `16 ${L + 16}`; anim(p, [{ strokeDashoffset: 16 }, { strokeDashoffset: -L }], T(2.4), { delay: (dist[g.dataset.a] || 0) * T(1.2), iterations: 3, fill: 'none' }); } } },
  { id: 's-mode', n: 2, t: 'Mode selection', current: '../../game15.html', refs: 'REF-017 #3 · P-M16 · P-M06', heroes: 'Minimal hero reveal',
    app: 'Two plinths, two games. Classic is the box game: six colours, no names, no abilities. Founders Era is ours: six companies, each with its mark, ability and handicap. Choosing one makes that plinth the stage and the other steps back; nothing is hidden, so you can still change your mind.', cx: 'M', perf: 'Width and transform on two blocks; content masks. Uses flex-grow change once per tap (layout, 2 elements): acceptable, measured below.',
    async run(st) { const cos = ['kohle', 'eco', 'petro', 'atom', 'netz', 'recy'];
      const r = put(st, `<div class="mode"><div class="sm-rule"><i></i></div><h2 class="sm-q"><span>Which game?</span></h2>
        <div class="sm-row"><button class="sm-b" data-m="classic"><b>Classic</b><p>The board game as printed. Companies are colours; everyone plays by the same rules.</p><div class="sm-cs">${cos.map(c => `<span class="mk mk-c" style="--c:${CO_BH[c].col};width:40px;height:40px"></span>`).join('')}</div></button>
        <button class="sm-b on" data-m="founders"><b>Founders Era</b><p>Six companies, each with an ability and a handicap. Same map, same rules, asymmetric starts.</p><div class="sm-cs">${cos.map(c => `<span class="mk" style="--c:${CO_BH[c].col};--k:${CO_BH[c].ink};width:40px;height:40px;font-size:14px">${''}<b>${CO_BH[c].ini}</b></span>`).join('')}</div><ul class="sm-ab">${cos.slice(0, 3).map(c => `<li>${CO_BH[c].name}: ${CO_BH[c].ability}</li>`).join('')}</ul></button></div>
        <div class="sm-go">${key('Continue', { cls: 'go' })}</div></div>`);
      const dot = $('.sm-rule i', r); anim(dot, [{ width: '8px' }, { width: '100%' }], T(1.3));
      anim($('.sm-q span', r), [{ transform: 'translateY(105%)' }, { transform: 'none' }], T(1), { delay: T(.6) });
      $$('.sm-b', r).forEach((b, i) => anim(b, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)' }], T(1.1), { delay: T(.9) + stag(i) * 2 }));
      anim($('.sm-go', r), [{ opacity: 0 }, { opacity: 1 }], T(.6), { delay: T(1.8) });
      r.onclick = (e) => { const b = e.target.closest('.sm-b'); if (!b || b.classList.contains('on')) return; const bs = $$('.sm-b', r); const first = bs.map(x => rel(x, st));
        bs.forEach(x => x.classList.toggle('on', x === b)); S.edition = b.dataset.m; const last = bs.map(x => rel(x, st));
        bs.forEach((x, i) => anim(x, [{ transform: `translate(${first[i].x - last[i].x}px, 0) scale(${first[i].w / last[i].w}, 1)` }, { transform: 'none' }], T(.9), { role: 'land' })); }; } },
  { id: 's-map', n: 3, t: 'Map selection', current: '../../game15.html', refs: 'REF-001 · P-M21 · REF-017 #2', heroes: 'Shrinking hero (side maps)',
    app: 'The map in hand stands on the ruler at full height; its neighbours shrink to plates on the same line. Its name, city count and rules sit below, still. Arrows slide the row (FLIP), and the regions in play can be pressed in and out.', cx: 'M', perf: 'FLIP translate + scale on 5 SVG plates; region toggles are fills.',
    async run(st) { let i0 = 0; const maps = MAPS.filter(m => LANDS[m.id]).slice(0, 7);
      const sil = (m) => { const L = LANDS[m.id]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of L) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const k = Math.cos((y0 + y1) / 2 * Math.PI / 180); const W = (x1 - x0) * k, H = y1 - y0, s = 100 / Math.max(W, H);
        const d = L.map(p => 'M' + p.map(([x, y]) => `${((x - x0) * k * s).toFixed(1)} ${((y1 - y) * s).toFixed(1)}`).join('L') + 'Z').join('');
        const cs = (m.c || []).map(([la, lo, rg]) => `<rect x="${((lo - x0) * k * s - 1.6).toFixed(1)}" y="${((y1 - la) * s - 1.6).toFixed(1)}" width="3.2" height="3.2" style="fill:${PIG[rg] || '#888'}"/>`).join('');
        return `<svg viewBox="-4 -4 ${W * s + 8} ${H * s + 8}"><path d="${d}" class="sil"/>${cs}</svg>`; };
      const r = put(st, `<div class="ms"><div class="ms-row">${maps.map((m, i) => `<button class="ms-m" data-i="${i}" aria-label="${m.name}">${sil(m)}</button>`).join('')}</div><i class="ms-ruler"></i>
        <div class="ms-info"><button class="ms-ar" data-d="-1" aria-label="Previous map">‹</button><div class="ms-t"><b class="ms-n"></b><span class="ms-c"></span><ul class="ms-rl"></ul></div><button class="ms-ar" data-d="1" aria-label="Next map">›</button>${key('Play this map', { cls: 'go' })}</div></div>`);
      const ms = $$('.ms-m', r);
      const lay = (animate) => { const first = ms.map(m => rel(m, st)); ms.forEach((m, i) => { const n = maps.length; let d = ((i - i0) % n + n) % n; if (d > n / 2) d -= n; m.style.order = d; m.hidden = Math.abs(d) > 2; m.classList.toggle('on', d === 0); m.style.setProperty('--d', Math.abs(d)); });
        const m = maps[i0]; $('.ms-n', r).textContent = m.name; $('.ms-c', r).textContent = `${(m.c || []).length} cities, ${Object.keys(m.regs || {}).length} regions`;
        $('.ms-rl', r).innerHTML = (m.rules || []).slice(0, 3).map(x => `<li>${x.t}</li>`).join('') || '<li>Standard rules</li>';
        if (!animate) return; const last = ms.map(m => rel(m, st)); ms.forEach((m, i) => anim(m, [{ transform: `translate(${first[i].x - last[i].x}px, ${first[i].y - last[i].y}px) scale(${first[i].h / last[i].h})` }, { transform: 'none' }], T(.9), { role: 'land' }));
        anim($('.ms-t', r), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], T(.5), { delay: T(.4) }); };
      lay(false); ms.forEach((m, i) => anim(m, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], T(1), { role: 'land', delay: stag(Math.abs(i - i0)) }));
      anim($('.ms-ruler', r), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], T(1.2));
      r.onclick = (e) => { const a = e.target.closest('.ms-ar'), m = e.target.closest('.ms-m'); if (a) i0 = (i0 + +a.dataset.d + maps.length) % maps.length; else if (m) i0 = +m.dataset.i; else return; lay(true); }; } },
  { id: 's-auction', n: 4, t: 'Auction', current: '../../game15.html?auto=founders&seed=4242', refs: 'REF-018 #2 #15 #19 #20 · P-M22 · P-I05', heroes: 'Bold typography (phase intro)',
    app: 'The market is a row of real cards on the desk, current over future. Tap a card and it lifts; turn it over to read its store. The bid dial steps in euros and stops at your cash. When a plant sells, the stamp lands and the card slides to its buyer.', cx: 'L', perf: '8 cards dealt (transform), one lifted (transform), dial rotate. All compositor work.',
    async run(st) { const k = token();
      const panel = `<h3 class="pn-h">Power plant market</h3><div class="mk8-row">${G.market.map(n => plant(n, { cls: 'tap' })).join('')}</div><p class="pn-sub">Future market</p><div class="mk8-row fut sm">${G.future.map(n => plant(n)).join('')}</div>
        <div class="bid"><span class="bid-l">Plant <b class="bid-p">19</b>, highest bid <b>${coName('atom')}</b></span><div class="bid-ctl"><button class="stp" data-d="-1" aria-label="Lower bid">−</button><b class="bid-v">20</b><span>€</span><button class="stp" data-d="1" aria-label="Raise bid">+</button></div></div>`;
      const r = put(st, chrome(0, panel, { commit: key('Pass') + key('Bid 20 €', { cls: 'go bid-go' }), active: 0 })); physical(r);
      if (!await enter(r, k)) return;
      $$('.gs-panel .pc', r).forEach((c, i) => anim(c, [{ transform: `translate(${I(180)}px, ${I(-30)}px) rotate(${I(6)}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], T(.9), { role: 'land', delay: stag(i) + (i > 3 ? T(.4) : 0) }));
      let v = 20; const upd = (d, quiet) => { const nv = Math.max(+$('.bid-p', r).textContent, Math.min(ME.cash, v + d)); if (nv === v) { if (quiet) return; anim($('.bid-ctl', r), [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 260, { easing: 'ease-in-out' }); return; } v = nv; $('.bid-v', r).textContent = v; $('.bid-go .key-top', r).textContent = `Bid ${v} €`; anim($('.bid-v', r), [{ transform: `translateY(${d > 0 ? 40 : -40}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], T(.35)); };
      r.addEventListener('click', (e) => { const s = e.target.closest('.stp'); if (s) upd(+s.dataset.d); });
      r.addEventListener('pick', (e) => { $('.bid-p', r).textContent = e.detail; upd(0, true); }); } },
  { id: 's-res', n: 5, t: 'Resource market', current: '../../game15.html?auto=founders&seed=4242', refs: 'REF-018 #3 #4 #14 · P-M07 hop · P-M18', heroes: 'Mask transition (from Auction)',
    app: 'Four ladders with their real prices; the cheapest unit is always the next one. Tap a ladder to buy one unit: it hops along an arc into the first free slot of the plant that burns it, and the total counts. Prices never move while you read them.', cx: 'M', perf: 'Per buy: 1 unit + 2 echoes on transform, one text count. Ladders are static DOM.',
    async run(st) { const k = token(); const left = { ...G.supply };
      const lad = (rs) => { const p = DE.market.prices[rs], N = p.length, gr = []; p.forEach((pr, i) => { if (!gr.length || gr.at(-1).pr !== pr) gr.push({ pr, ix: [] }); gr.at(-1).ix.push(i); });
        return `<button class="lrow" data-r="${rs}" aria-label="Buy one ${rs}, ${left[rs]} left"><span class="lr-ic">${fuel(rs, 22)}</span>${gr.map(g => `<span class="lr-g">${g.ix.map(i => `<span class="lad-s" data-i="${i}"><i>${i >= N - left[rs] ? fuel(rs, 11) : ''}</i></span>`).join('')}<b>${g.pr}</b></span>`).join('')}</button>`; };
      const panel = `<h3 class="pn-h">Fuel market</h3><div class="lads">${RES.map(lad).join('')}</div><div class="mine">${ME.plants.map(p => plant(p.n, { slots: true, store: p.store, cls: 'sm' })).join('')}</div><p class="tot">Total <b><em class="tv">0</em> €</b></p>`;
      const r = put(st, chrome(1, panel, { commit: key('Done') + key('Buy', { cls: 'go' }), active: 0, names: false })); if (!await enter(r, k)) return;
      $$('.lrow', r).forEach((l, i) => anim(l, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], T(.9), { delay: stag(i) }));
      let tot = 0; r.addEventListener('click', (e) => { const l = e.target.closest('.lrow'); if (!l) return; const rs = l.dataset.r; if (!left[rs]) return;
        const p = DE.market.prices[rs], N = p.length, idx = N - left[rs], pr = p[idx]; const src = l.querySelector(`.lad-s[data-i="${idx}"] i`);
        const tgtPlant = $$('.mine .pc', r).find(c => { const q = plantQ(c.dataset.n); return q.type === rs || (q.type === 'hybrid' && (rs === 'coal' || rs === 'oil')); });
        const slot = tgtPlant && $$('.pc-sl i:not(.on)', tgtPlant)[0]; if (!slot) { anim(l, [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 260, { easing: 'ease-in-out' }); return; }
        left[rs]--; slot.classList.add('on'); const a = rel(src, st), b = rel(slot, st); src.innerHTML = '';
        for (let e2 = 2; e2 >= 0; e2--) { const u = h(`<span class="fly" style="left:${a.x}px;top:${a.y}px;opacity:${e2 ? .3 / e2 : 1}">${fuel(rs, 16)}</span>`); st.appendChild(u);
          anim(u, [0, .5, 1].map(t => ({ transform: `translate(${(b.x - a.x) * t}px, ${(b.y - a.y) * t - Math.sin(t * Math.PI) * I(70)}px)` })), T(1.1), { delay: e2 * 40 / S.speed, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'none' }).finished.then(() => { u.remove(); if (!e2) slot.innerHTML = fuel(rs, 14); }, () => u.remove()); }
        count($('.tv', r), tot, tot + pr, T(.7)); tot += pr; }); } },
  { id: 's-build', n: 6, t: 'Construction', current: '../../game15.html?auto=founders&seed=4242', refs: 'REF-018 #17 #18 · P-M01 · P-M03 · P-M04 · DEC-013 · DEC-017', heroes: 'Bold typography (phase intro)',
    app: 'The map is the screen. Tap a city: the cheapest route draws out of your network, the cost card reads city + links, and Build drops your plateau with the Magnetic Lock. Costs sit on round terminals at link midpoints (DEC-017) and never move.', cx: 'L', perf: 'One drawn path, one count, one landing. The map itself never animates while you choose.',
    async run(st) { const k = token();
      const panel = `<h3 class="pn-h">Build</h3><p class="pn-sub">Tap a city to see its route and cost.</p><div class="bc"><b class="bc-n">Berlin</b><dl><dt>City</dt><dd><em class="bc-c">10</em> €</dd><dt>Links</dt><dd><em class="bc-l">0</em> €</dd><dt>Total</dt><dd class="t"><em class="bc-t">0</em> €</dd></dl></div><p class="pn-note">After this build you have <b class="bc-left">47</b> €.</p>`;
      const r = put(st, chrome(2, panel, { costs: true, commit: key('Done') + key('Build', { cls: 'go bld' }), active: 0 })); if (!await enter(r, k)) return; const svg = $('.gs-map svg', r), fx = $('.fx', svg); let sel = null, cost = 0;
      const pick = async (id) => { if (ME.cities.includes(id)) return; $$('.ct.sel', svg).forEach(c => c.classList.remove('sel')); svg.querySelector(`.ct[data-id="${id}"]`).classList.add('sel'); sel = id;
        const rt = route(ME.cities, id); cost = rt.cost; fx.innerHTML = `<path class="rt" d="M${rt.path.map(c => `${CITY[c].x} ${CITY[c].y}`).join('L')}"/>`; $('.bc-n', r).textContent = CITY[id].name;
        const t = token(); await draw($('.rt', fx), T(.8 + rt.path.length * .2)).finished.catch(() => {}); if (t !== token()) return;
        count($('.bc-l', r), 0, rt.cost, T(.7)); count($('.bc-t', r), 10, rt.cost + 10, T(.8)); count($('.bc-left', r), ME.cash, ME.cash - rt.cost - 10, T(.8)); };
      svg.addEventListener('click', (e) => { const c = e.target.closest('.ct'); if (c) pick(c.dataset.id); });
      r.addEventListener('click', (e) => { if (!e.target.closest('.bld') || !sel) return; const g = svg.querySelector(`.ct[data-id="${sel}"]`);
        const o = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); Object.entries({ class: 'ct-o drop', x: -7, y: -7, width: 9, height: 9 }).forEach(([a, b]) => o.setAttribute(a, b)); o.style.fill = CO_BH.kohle.col; g.insertBefore(o, g.querySelector('.ct-n'));
        anim(o, [{ transform: 'translateY(-60px) scale(1.4)' }, { transform: 'none' }], T(1), { role: 'land' });
        const ring = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); Object.entries({ class: 'ring', x: -13, y: -13, width: 26, height: 26 }).forEach(([a, b]) => ring.setAttribute(a, b)); g.appendChild(ring);
        anim(ring, [{ transform: 'scale(1)', opacity: .8 }, { transform: `scale(${1 + I(1)})`, opacity: 0 }], T(1.1), { delay: T(.55), fill: 'forwards' }); $('.rt', fx)?.classList.add('own'); });
      await wait(T(.6)); pick(G.target); } },
  { id: 's-bureau', n: 7, t: 'Bureaucracy', current: '../../game15.html?auto=founders&seed=4242', refs: 'REF-018 #4 #5 #11 · P-M01 · P-M08 · P-M18 · DEC-010', heroes: 'Circular reveal (lights come on)',
    app: 'Your plants fire one by one (burst, fuel leaves its slots); current runs from your first city outward along your own links and each city lights as it arrives; the count of powered cities becomes income on the odometer; then the market resupplies. Order follows cause and effect.', cx: 'L', perf: 'Per city one filter-free fill change + one dash; bursts are transforms. No glow blur on iPad: the lit state is a colour, not a shadow.',
    async run(st) { const k = token(); const n = ME.cities.length, pay = payFor(n);
      const panel = `<h3 class="pn-h">Power</h3><div class="mine">${ME.plants.map(p => plant(p.n, { slots: true, store: p.store, cls: 'sm' })).join('')}</div><p class="pw">Cities powered <b class="pw-n">0</b> of ${n}</p>
        <div class="odo big" aria-label="${pay} euros">${String(pay).split('').map(d => `<span class="odo-c" data-d="${d}"><i>${[...'0123456789'].map(x => `<em>${x}</em>`).join('')}</i></span>`).join('')}<span class="odo-u">€</span></div><p class="pn-note">Income from the payout table: ${n} cities pay ${pay} €.</p>`;
      const r = put(st, chrome(3, panel, { commit: key('Continue', { cls: 'go' }), active: 0, cls: 'dusk' })); if (!await enter(r, k)) return;
      for (const [i, c] of $$('.mine .pc', r).entries()) { if (k !== token()) return; anim(c, [{ transform: 'none' }, { transform: 'translateY(-10px)' }, { transform: 'none' }], T(.8), { role: 'land' }); $$('.pc-sl i.on', c).slice(0, plantQ(c.dataset.n).need).forEach((s, j) => anim(s, [{ opacity: 1 }, { opacity: .12 }], T(.4), { delay: T(.2) + j * T(.1), fill: 'forwards' })); await wait(T(.7)); void i; }
      const svg = $('.gs-map svg', r), fx = $('.fx', svg), d = hops(ME.cities[0], ME.cities); let lit = 0;
      for (const g of $$('.ed.own', svg)) { const a = g.dataset.a, b = g.dataset.b; if (!ME.cities.includes(a)) continue; const [s, e] = d[a] <= d[b] ? [a, b] : [b, a];
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${CITY[s].x} ${CITY[s].y}L${CITY[e].x} ${CITY[e].y}`); p.setAttribute('class', 'cur lit'); fx.appendChild(p); draw(p, T(.9), { delay: d[s] * T(.9) }); }
      ME.cities.forEach(c => { const g = svg.querySelector(`.ct[data-id="${c}"]`); setTimeout(() => { if (k !== token()) return; g.classList.add('lit'); $('.pw-n', r).textContent = ++lit; }, S.reduced ? 0 : (d[c] * T(.9) + T(.9)));});
      await wait((Math.max(...Object.values(d)) + 1) * T(.9) + T(.4)); if (k !== token()) return;
      $$('.odo-c', r).forEach((c, i, a) => anim($('i', c), [{ transform: 'translateY(0)' }, { transform: `translateY(${-c.dataset.d * 10}%)` }], T(1.2 + (a.length - i) * .35), { easing: 'cubic-bezier(.2,.7,.2,1)' }));
      await wait(T(2.4)); if (k !== token()) return; count($('.gs-cash .cv', r), ME.cash, ME.cash + pay, T(1.2)); } },
  { id: 's-end', n: 8, t: 'Endgame', current: '../../endgame15.html?mode=founders', refs: 'REF-017 #7 · DEC-010 · P-M21 · P-M09 · P-M18', heroes: 'Circular hero reveal',
    app: 'Dark table; the iris opens from the winner\'s first city; their name rises. Then the standings reorder from turn order into final order (FLIP), and each company\'s powered-city bar draws to length with its figure. Ties are broken by cash, shown.', cx: 'M', perf: 'One clip-path circle (measure on iPad), then FLIP transforms on 4 rows and scaleX bars.',
    async run(st) { await HEROES.find(x => x.id === 'h-circle').run(st); const k = token(); if (k !== token()) return; const r = st.firstElementChild;
      const fin = [[1, 15, 52], [0, 14, 71], [3, 13, 40], [2, 11, 66]];
      r.insertAdjacentHTML('beforeend', `<ol class="rank">${[0, 1, 2, 3].map(i => { const f = fin.find(x => x[0] === i); const p = G.players[i]; return `<li data-p="${i}">${mark(p.co, 30)}<b>${coName(p.co)}</b><span class="bar"><i style="--w:${f[1] / 15};--c:${CO_BH[p.co].col}"></i></span><em class="pw">0</em><small>${f[2]} €</small></li>`; }).join('')}</ol>`);
      const ol = $('.rank', r), lis = $$('li', ol); anim(ol, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], T(.8));
      await wait(T(1.4)); if (k !== token()) return; const first = lis.map(l => rel(l, st));
      fin.forEach(([i], j) => { ol.appendChild(lis[i]); lis[i].style.order = j; }); const last = lis.map(l => rel(l, st));
      lis.forEach((l, i) => anim(l, [{ transform: `translateY(${first[i].y - last[i].y}px)` }, { transform: 'none' }], T(1.1), { role: 'land', delay: stag(i) }));
      await wait(T(1.2)); fin.forEach(([i, c], j) => { anim($('.bar i', lis[i]), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], T(1.2), { delay: stag(j) }); count($('.pw', lis[i]), 0, c, T(1.2)); }); } },
];
export { HEROES, SPECIMENS };
