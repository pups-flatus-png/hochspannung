/* GM2 studio — auction spotlight + bidding arena.
   The auctioned plant leaves the map: it is shown on its own turntable next to a spec sheet,
   and the bid plays out in an arena (seats, pot, ticker, heat bar). Presentation only; game.js owns the rules. */
import { createRenderer, M4, hex } from './gl.js';
import * as K from './geo.js';
import { plant, COMPANIES, unitPrice, stored } from './state.js';
import { el, emblem, resIcon, plantIO, fuelList, PT_BAND, plantIcon, LAMP } from './hud.js';
import { tween, D, SPRING, wait, cue, lerp } from './director.js';

const TYPE_NAME = { coal: 'Coal plant', oil: 'Oil plant', garbage: 'Waste incinerator', uranium: 'Nuclear plant', hybrid: 'Hybrid coal / oil', eco: 'Wind & solar', fusion: 'Fusion reactor' };

export function createAuctionView(env, G) {
  const host = env.slots.spot; let V = null;
  const center = (e) => { const b = env.root.getBoundingClientRect(), r = e.getBoundingClientRect(), sc = b.width / env.root.offsetWidth; return [(r.left - b.left + r.width / 2) / sc, (r.top - b.top + r.height / 2) / sc]; };

  /* ---------- turntable: the plant on its own little stage ---------- */
  function turntable(canvas, type) {
    const look = env.lookDef; const c = Object.fromEntries(Object.entries(look.c).map(([k, v]) => [k, hex(v)])); c.tint = hex('#F26A1B');
    const R = createRenderer(canvas, { shadowSize: 1024, maxDpr: 2 });
    const card = getComputedStyle(env.root).getPropertyValue('--card-2').trim() || '#F2EBDC';
    R.look = { ...look, bg: hex(card).slice(0, 3), fog: hex(card).slice(0, 3), fogD: 60, shadowSpan: 3, terr: null };
    const plinth = R.mesh(K.lathe([[1.05, -.12], [1.05, .05], [.98, .09], [0, .09]], 48, [...hex(look.c.plinth).slice(0, 3), 0]).out());
    const ring = R.mesh(K.lathe([[1.08, -.02], [1.08, .02], [0, .02]], 48, [1, 1, 1, 1]).out());
    const model = R.mesh(K.plantModel(type, c).out());
    R.add(plinth, M4.trs(0, 0, 0)); R.add(ring, M4.trs(0, 0, 0), hex('#F26A1B'), [0, 1, 0, 0]);
    const it = R.add(model, M4.trs(0, .09, 0, -.6, .02, .02, .02), hex('#F26A1B'), [0, 1, 0, 0]);
    Object.assign(R.cam, { tx: 0, ty: .62, tz: 0, dist: 5.4, pitch: .38, yaw: .5, fov: .55 }); R.resize();
    let yaw = -.6, s = .02, stop = null, t0 = performance.now();
    R.onFrame = () => { if (!D.reduced) yaw = -.6 + (performance.now() - t0) / 1000 * .35; it.m = M4.trs(0, .09, 0, yaw, 1.25 * s); };
    return {
      async grow() { stop = R.hold(); await tween(D.reduced ? 0 : 900, k => { s = Math.max(.02, k); }, { spring: SPRING.light }); if (D.reduced) { stop(); stop = null; R.invalidate(); } },
      async away() { await tween(D.reduced ? 0 : 360, k => { s = 1 - k; }, { ease: 'anticip' }); },
      destroy() { stop && stop(); R.destroy(); },
    };
  }

  /* ---------- spec sheet: what the plant means for *you* ---------- */
  function spec(n) {
    const p = plant(n), me = G.S.players[0], rl = fuelList(p);
    const mine = me.plants.map(q => plant(q.n)); const capNow = Math.min(me.cities.length, mine.reduce((a, q) => a + q.cities, 0));
    const full = me.plants.length >= 3; const weakest = full ? mine.reduce((a, q) => q.cities < a.cities ? q : a) : null;
    const capAfter = mine.reduce((a, q) => a + q.cities, 0) - (weakest ? weakest.cities : 0) + p.cities;
    const fuelNow = p.need === 0 ? 0 : rl.reduce((best, r) => { let t = 0; for (let k = 0; k < p.need; k++) { const u = unitPrice(G.S, r, k); if (u == null) return best; t += u; } return Math.min(best, t); }, Infinity);
    const left = rl.reduce((a, r) => a + G.S.avail[r], 0);
    const eff = p.need ? (p.cities / p.need) : Infinity; const mkt = G.S.plantMarket.current.map(plant); const bestEff = Math.max(...mkt.map(q => q.need ? q.cities / q.need : 99));
    const rows = [];
    rows.push(['Burns', p.need ? `<span class="sp-figs">${Array.from({ length: p.need }, () => `<span class="sp-fig">${rl.length > 1 ? resIcon('coal') : resIcon(rl[0])}</span>`).join('')}</span><span>${p.need} ${rl.join(' or ')} per round</span>` : `<span class="sp-free">No fuel needed</span>`]);
    rows.push(['Powers', `<span class="sp-lamps">${Array.from({ length: p.cities }, () => `<i class="lamp">${LAMP}</i>`).join('')}</span><b class="num">${p.cities} cities</b>`]);
    if (p.need) rows.push(['Stores', `<span class="sp-pips">${Array.from({ length: p.need * 2 }, () => '<i></i>').join('')}</span><span>up to ${p.need * 2}</span>`]);
    rows.push(['Fuel now', p.need ? (fuelNow === Infinity ? `<span class="bad">not enough in market</span>` : `<b class="num">${fuelNow} €</b><span>per round · ${left} ${rl.join('/')} left</span>`) : `<b class="num">0 €</b><span>forever</span>`]);
    rows.push(['For you', full ? `<b class="num">${capAfter > mine.reduce((a, q) => a + q.cities, 0) ? '+' : ''}${capAfter - mine.reduce((a, q) => a + q.cities, 0)}</b><span>cities vs scrapping plant ${me.plants[mine.indexOf(weakest)].n}</span>` : `<b class="num">+${p.cities}</b><span>cities of capacity</span>`]);
    const tags = []; if (p.need && eff >= bestEff - 1e-9) tags.push('Most efficient here'); if (p.need === 0) tags.push('Free to run'); if (p.need && left < p.need * 2) tags.push('Fuel is scarce');
    return { p, rows, tags, fuelNow: fuelNow === Infinity ? 0 : fuelNow };
  }

  /* ---------- open / update / beats ---------- */
  async function open(n) {
    close(true);
    const s = spec(n); const p = s.p; const me = G.S.players[0];
    const box = el('div', 'card spot'); box.style.setProperty('--band', PT_BAND[p.type]);
    box.innerHTML = `<div class="sp-show"><canvas class="tt"></canvas><div class="sp-no"><span class="num">${n}</span></div><div class="sp-type">${plantIcon(p.type)}<span>${TYPE_NAME[p.type]}</span></div></div>
      <div class="sp-spec">${s.rows.map(([k, v]) => `<div class="sp-row"><span class="lbl">${k}</span><span class="sp-v">${v}</span></div>`).join('')}<div class="sp-tags">${s.tags.map(t => `<span>${t}</span>`).join('')}</div></div>
      <div class="sp-arena"><div class="seats"></div>
        <div class="pot"><div class="pot-chips"></div><div class="ticker"><span class="tv num">${n} €</span><span class="ts">opening bid</span><span class="gone"><i></i><i></i><i></i></span></div></div>
        <div class="heat" aria-hidden="true"><div class="heat-fill"></div><span class="mk keep"></span><span class="mk cash"></span><span class="heat-l lbl"></span></div></div>`;
    host.replaceChildren(box); env.root.classList.add('spotlit');
    V = { n, box, seats: {}, pot: box.querySelector('.pot-chips'), tick: box.querySelector('.tv'), sub: box.querySelector('.ts'), heat: box.querySelector('.heat'), chips: 0, keep: Math.max(0, me.money - s.fuelNow - 10), tt: null };
    G.auc.bidders.forEach(id => { const q = G.S.players[id]; const st = el('div', 'seat' + (q.human ? ' me' : ''), `${emblem(q.co)}<span class="sn ell">${q.human ? 'You' : q.name}</span><span class="sb num"></span><span class="think"></span>`); st.dataset.pid = id; box.querySelector('.seats').appendChild(st); V.seats[id] = st; });
    heat(n);
    // entrance: card from market lifts into the spotlight, flips into the spec sheet
    const card = env.slots.decision.querySelector(`.plant[data-n="${n}"]`);
    box.style.opacity = 0;
    if (card && !D.reduced) {
      const a = card.getBoundingClientRect(), b = env.root.getBoundingClientRect(), sc = b.width / env.root.offsetWidth; const cl = card.cloneNode(true); cl.classList.add('flying');
      Object.assign(cl.style, { position: 'absolute', left: (a.left - b.left) / sc + 'px', top: (a.top - b.top) / sc + 'px', margin: 0, zIndex: 60 }); env.fx.appendChild(cl);
      const tgt = box.querySelector('.sp-no').getBoundingClientRect(); const tx = (tgt.left - a.left) / sc, ty = (tgt.top - a.top) / sc;
      await tween(140, k => { cl.style.transform = `translateY(${-12 * k}px) rotate(${-2 * k}deg)`; cl.style.boxShadow = 'var(--sh-lift)'; });
      tween(220, k => { box.style.opacity = k; }, { delay: 260 });
      await tween(460, k => { cl.style.transform = `translate(${tx * k}px,${ty * k - 12 - Math.sin(Math.PI * k) * 50}px) rotateY(${180 * k}deg) scale(${1 + .3 * Math.sin(Math.PI * k)})`; cl.style.opacity = k > .55 ? 1 - (k - .55) / .45 : 1; }, { ease: 'inout' });
      cl.remove();
    } else box.style.opacity = 1;
    V.tt = turntable(box.querySelector('.tt'), p.type); V.tt.grow();
    // spec reveal: rows stagger in, fuel figures drop, lamps light one by one
    const rows = [...box.querySelectorAll('.sp-row, .sp-tags')]; rows.forEach(r => r.style.opacity = 0);
    for (const [i, r] of rows.entries()) tween(D.reduced ? 0 : 220, k => { r.style.opacity = k; r.style.transform = `translateX(${(1 - k) * 14}px)`; }, { delay: i * 70 });
    box.querySelectorAll('.sp-fig').forEach((f, i) => tween(D.reduced ? 0 : 320, k => { f.style.transform = `translateY(${(1 - k) * -18}px)`; f.style.opacity = Math.min(1, k * 2); }, { delay: 140 + i * 90, spring: SPRING.heavy }));
    box.querySelectorAll('.sp-lamps .lamp').forEach((l, i) => setTimeout(() => l.classList.add('on'), D.reduced ? 0 : (320 + i * 80) / Math.max(.25, D.speed || 1)));
    cue('auction.open', n);
  }
  function heat(bid) {
    if (!V) return; const me = G.S.players[0]; const lo = V.n, hi = Math.max(me.money + 6, lo + 12);
    const f = (v) => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100));
    V.heat.querySelector('.heat-fill').style.width = f(bid) + '%';
    V.heat.querySelector('.cash').style.left = f(me.money) + '%'; V.heat.querySelector('.keep').style.left = f(V.keep) + '%';
    V.heat.classList.toggle('warm', bid > V.keep); V.heat.classList.toggle('over', bid > me.money);
    V.heat.querySelector('.heat-l').textContent = bid > me.money ? 'beyond your cash' : bid > V.keep ? `leaves < ${me.money - V.keep} € for fuel & cities` : `+${bid - V.n} € over face value`;
  }
  function setLeader(pid) { if (!V) return; Object.entries(V.seats).forEach(([id, s]) => s.classList.toggle('lead', +id === pid)); }
  function punch(v) { if (!V) return; V.tick.textContent = v + ' €'; tween(D.reduced ? 0 : 380, k => { V.tick.style.transform = `scale(${1 + .35 * (1 - k) * (k < .15 ? k / .15 : 1)})`; }, { spring: SPRING.light });
    const pot = V.pot.parentElement; pot.classList.remove('flash'); void pot.offsetWidth; pot.classList.add('flash'); heat(v); }
  async function chipFlight(pid, count) {
    if (!V) return; const seat = V.seats[pid]; const co = COMPANIES[G.S.players[pid].co]; const [sx, sy] = center(seat); const [tx, ty] = center(V.pot);
    const fl = []; for (let i = 0; i < count; i++) { const c = el('div', 'fly-chip'); c.style.setProperty('--c', co.col); env.fx.appendChild(c); fl.push(c);
      tween(D.reduced ? 0 : 420, k => { c.style.transform = `translate(${lerp(sx, tx, k)}px,${lerp(sy, ty, k) - Math.sin(Math.PI * k) * 46}px) rotate(${k * 200}deg)`; }, { delay: i * 70, ease: 'inout' }).then(() => { c.remove(); addPotChip(co.col); }); }
    await wait(D.reduced ? 0 : 420 + (count - 1) * 70);
  }
  function addPotChip(col) { if (!V) return; V.chips++; if (V.chips > 14) return; const c = el('i', 'pc'); c.style.setProperty('--c', col); c.style.left = (8 + (V.chips * 37 % 40)) + 'px'; c.style.bottom = (Math.floor(V.chips / 3) * 5) + 'px'; V.pot.appendChild(c); tween(D.reduced ? 0 : 200, k => { c.style.transform = `translateY(${(1 - k) * -8}px)`; }, { spring: SPRING.heavy }); }

  async function raise(pid, v, prev) {
    if (!V) return; const seat = V.seats[pid]; seat.querySelector('.sb').textContent = v + ' €'; seat.classList.remove('thinking'); cue('auction.raise', { pid, v });
    await chipFlight(pid, Math.max(1, Math.min(4, v - (prev || V.n) + (prev ? 0 : 1)))); punch(v); setLeader(pid); V.sub.textContent = (G.S.players[pid].human ? 'you lead' : G.S.players[pid].name + ' leads');
  }
  async function thinking(pid, ms) { if (!V) return; const s = V.seats[pid]; s.classList.add('thinking'); s.style.setProperty('--think', (ms / Math.max(.25, D.speed || 1)) + 'ms'); await wait(ms); s.classList.remove('thinking'); }
  function fold(pid) { if (!V) return; const s = V.seats[pid]; s.classList.add('out'); s.classList.remove('thinking', 'lead'); s.querySelector('.sb').textContent = 'pass'; stamp(s, 'PASS', 'pass'); cue('auction.fold', pid); }
  function outbid() { if (!V) return; const s = V.seats[0]; if (!s) return; stamp(s, 'OUTBID', 'outbid'); V.box.classList.remove('shake'); void V.box.offsetWidth; V.box.classList.add('shake'); cue('auction.outbid'); }
  function stamp(on, text, cls) { const st = el('div', 'stamp ' + cls, text); on.appendChild(st); tween(D.reduced ? 0 : 320, k => { st.style.transform = `translate(-50%,-50%) rotate(-12deg) scale(${lerp(1.8, 1, k)})`; st.style.opacity = Math.min(1, k * 3); }, { spring: SPRING.heavy }).then(() => setTimeout(() => st.remove(), cls === 'outbid' ? 1100 : 700)); }
  async function sold(pid, price) {
    if (!V) return; const g = V.box.querySelector('.gone'); const words = ['Going once', 'Going twice'];
    for (let i = 0; i < 2; i++) { V.sub.textContent = words[i] + '…'; g.children[i].classList.add('on'); cue('auction.going', i + 1); await wait(D.reduced ? 120 : 520); }
    g.children[2].classList.add('on'); V.sub.textContent = (G.S.players[pid].human ? 'Yours' : G.S.players[pid].name); setLeader(pid);
    const big = el('div', 'stamp sold', `SOLD · ${price} €`); V.box.appendChild(big); cue('auction.sold', { pid, price });
    await tween(D.reduced ? 0 : 420, k => { big.style.transform = `translate(-50%,-50%) rotate(-8deg) scale(${lerp(2.2, 1, k)})`; big.style.opacity = Math.min(1, k * 3); }, { spring: SPRING.heavy });
    await wait(D.reduced ? 200 : 650);
    if (V.tt) await V.tt.away();
  }
  function close(instant) {
    if (!V) { env.root.classList.remove('spotlit'); return; } const v = V; V = null; env.root.classList.remove('spotlit');
    if (instant || D.reduced) { v.tt && v.tt.destroy(); host.replaceChildren(); return; }
    tween(220, k => { v.box.style.opacity = 1 - k; v.box.style.transform = `scale(${1 - .03 * k})`; }).then(() => { v.tt && v.tt.destroy(); if (host.firstChild === v.box) host.replaceChildren(); });
  }
  return { open, raise, thinking, fold, outbid, sold, close, heat, get open_() { return !!V; } };
}
