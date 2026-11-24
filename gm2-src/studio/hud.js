/* GM2 HUD components: procedural SVG icons + DOM builders. No images. */
import { COMPANIES, plant, RES, RES_LABEL, prices, stored, capacity, accepts, unitPrice } from './state.js';

export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
let uid = 0;

/* ---------- company emblems: colour + pattern band + glyph (readable without colour) ---------- */
const GLYPH = {
  hammer: '<path d="M8 7h7l2 2-2 2h-2v7h-3v-7H8z" fill="#fff"/>',
  leaf: '<path d="M7 16c0-6 4-9 10-9 0 6-3 10-9 10l-1 1-1-1 1-1z" fill="#fff"/><path d="M8 16l6-6" stroke="currentColor" stroke-width="1.2"/>',
  atom: '<g fill="none" stroke="#fff" stroke-width="1.6"><ellipse cx="12" cy="12" rx="6" ry="2.6"/><ellipse cx="12" cy="12" rx="6" ry="2.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="6" ry="2.6" transform="rotate(120 12 12)"/></g><circle cx="12" cy="12" r="1.6" fill="#fff"/>',
  drop: '<path d="M12 5c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9z" fill="#fff"/>',
  pylon: '<path d="M12 5l-4 14h2l2-6 2 6h2zM7.5 9h9M8.5 12.5h7" stroke="#fff" stroke-width="1.6" fill="none" stroke-linejoin="round"/>',
  cycle: '<g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M7 12a5 5 0 0 1 8.6-3.5"/><path d="M17 12a5 5 0 0 1-8.6 3.5"/></g><path d="M16.8 5.8v3.6h-3.6zM7.2 18.2v-3.6h3.6z" fill="#fff"/>',
};
const PATTERN = {
  hatch: (id) => `<pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.3" height="3" fill="#fff"/></pattern>`,
  dots: (id) => `<pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".8" fill="#fff"/></pattern>`,
  rings: (id) => `<pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="none" stroke="#fff" stroke-width=".6"/></pattern>`,
  stripes: (id) => `<pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1.2" fill="#fff"/></pattern>`,
  chevron: (id) => `<pattern id="${id}" width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 2.5L2 .5 4 2.5" fill="none" stroke="#fff" stroke-width=".8"/></pattern>`,
  solid: (id) => `<pattern id="${id}" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#fff" opacity=".0"/></pattern>`,
};
export function emblem(co, cls = '') {
  const C = COMPANIES[co]; const id = 'p' + (++uid);
  return `<svg class="emb ${cls}" viewBox="0 0 24 24" role="img" aria-label="${C.name}"><defs>${PATTERN[C.pat](id)}</defs>
    <circle cx="12" cy="12" r="11.5" fill="${C.col}"/><circle cx="12" cy="12" r="11.5" fill="url(#${id})" opacity=".42"/>
    <circle cx="12" cy="12" r="8" fill="${C.col}"/><g color="${C.col}">${GLYPH[C.emblem]}</g>
    <circle cx="12" cy="12" r="11.5" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1"/></svg>`;
}

/* ---------- resource figures (shaded miniatures, silhouette first) ---------- */
/* flat, geometric resource glyphs (Teenage-Engineering-like): one strong colour each, crisp white detail lines, no fake depth */
export const RES_COL = { coal: '#2E2C2A', oil: '#24415E', garbage: '#D49B16', uranium: '#8CC43E' };
export function resIcon(r, extra = '') {
  const c = RES_COL[r];
  if (r === 'coal') return `<svg viewBox="0 0 24 24" ${extra} class="rg-${r}"><polygon points="4.5,14 7.5,6.5 14,4.5 19.5,8.5 20.5,15 16,20 8.5,20.5" fill="${c}"/><path d="M7.5 6.5L12 12L19.5 8.5M12 12L8.5 20.5" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
  if (r === 'oil') return `<svg viewBox="0 0 24 24" ${extra} class="rg-${r}"><rect x="6" y="3.5" width="12" height="17" rx="2.6" fill="${c}"/><rect x="6" y="8.6" width="12" height="1.5" fill="#fff" fill-opacity=".75"/><rect x="6" y="14" width="12" height="1.5" fill="#fff" fill-opacity=".75"/></svg>`;
  if (r === 'garbage') return `<svg viewBox="0 0 24 24" ${extra} class="rg-${r}"><circle cx="12" cy="14.2" r="6.6" fill="${c}"/><polygon points="9,5 15,5 12,8.6" fill="${c}"/><path d="M9.6 8.4h4.8" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></svg>`;
  if (r === 'uranium') return `<svg viewBox="0 0 24 24" ${extra} class="rg-${r}"><rect x="7.2" y="3.5" width="9.6" height="17" rx="4.8" fill="${c}"/><rect x="7.2" y="10.4" width="9.6" height="3.2" fill="#23262B"/></svg>`;
  return '';
}

/* ---------- plant type silhouettes (Becher typology) ---------- */
export const PT_BAND = { coal: '#3A3634', oil: '#46525F', garbage: '#8C7B52', uranium: '#C49A1E', hybrid: 'linear-gradient(90deg,#3A3634 50%,#46525F 50%)', eco: '#3E8E5A', fusion: '#6B5AA8' };
export function plantIcon(type) {
  const s = 'fill="currentColor"';
  const P = {
    coal: `<path ${s} d="M4 30V18l8 4v-4l8 4v-4l8 4V8h4v22zM34 30V4h3v26z"/>`,
    oil: `<g ${s}><rect x="3" y="18" width="10" height="12" rx="1.5"/><rect x="15" y="14" width="12" height="16" rx="1.5"/><path d="M32 30l3-24h2l3 24h-2l-1-6h-2l-1 6z"/></g>`,
    garbage: `<g ${s}><path d="M4 30V16h22v14z"/><rect x="28" y="6" width="5" height="24"/><path d="M8 16l5-5 5 5z"/></g>`,
    uranium: `<g ${s}><path d="M6 30c3-6 3-14 0-24h16c-3 10-3 18 0 24z"/><path d="M26 30v-8a6 6 0 0 1 12 0v8z"/></g>`,
    hybrid: `<g ${s}><path d="M4 30V18l7 4v-4l7 4V8h3v22z"/><rect x="24" y="16" width="14" height="14" rx="2"/></g>`,
    eco: `<g ${s}><rect x="13" y="10" width="2" height="20"/><path d="M14 10l-1-9h2zM14 10l8 5-1 1.5zM14 10l-8 5 1 1.5z"/><path d="M24 30l4-8h10l-4 8z"/></g>`,
    fusion: `<g ${s}><path d="M5 30a15 15 0 0 1 30 0z"/><rect x="2" y="28" width="36" height="2"/></g>`,
  };
  return `<svg class="ico" viewBox="0 0 40 32" aria-hidden="true">${P[type] || P.coal}</svg>`;
}
const cityIcon = '<svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 13V7l3-2v-3h3v4l3-2v9z" fill="currentColor"/></svg>';
export const ICONS = {
  undo: '<svg viewBox="0 0 20 20"><path d="M8 4L3 9l5 5M3.5 9H12a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg viewBox="0 0 20 20"><path d="M4 10l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  city: cityIcon,
};

/* ---------- plant card ---------- */
export function plantCard(n, pl, o = {}) {
  const p = plant(n); const c = el('div', 'card plant typeband' + (o.small ? ' small' : '')); c.dataset.n = n; c.style.setProperty('--band', PT_BAND[p.type]);
  c.innerHTML = `<div class="hd"><span class="no num">${n}</span><span class="tkey" style="--band:${PT_BAND[p.type]}">${plantIcon(p.type)}</span></div>${plantIO(p)}`;
  c.setAttribute('role', 'group'); c.setAttribute('aria-label', `Plant ${n}: ${p.type}, needs ${p.need}, powers ${p.cities} cities`);
  if (!o.small && pl) {
    const cap = capacity(pl); const slots = el('div', 'slots' + (cap === 2 ? ' n2' : cap >= 8 ? ' n4' : ''));
    const fill = []; for (const r of RES) for (let i = 0; i < (pl.store[r] || 0); i++) fill.push([r, false]);
    for (const b of (o.basket || [])) fill.push([b, true]);
    for (let i = 0; i < Math.max(cap, 1) && p.need > 0; i++) { const f = fill[i]; const s = el('div', 'slot' + (f ? (f[1] ? ' pending full' : ' full') : ''), f ? resIcon(f[0]) : ''); if (f) s.dataset.r = f[0]; if (f && f[1]) s.dataset.pending = '1'; slots.appendChild(s); }
    if (p.need === 0) slots.innerHTML = '<span class="lbl" style="grid-column:1/-1;text-align:center">no fuel</span>';
    c.appendChild(slots);
    const have = p.type === 'hybrid' ? (pl.store.coal || 0) + (pl.store.oil || 0) : (pl.store[p.type] || 0); const pend = (o.basket || []).length; const miss = Math.max(0, p.need - have - pend);
    const rl = fuelList(p); const st = el('div', 'pst ' + (miss ? 'short' : 'ok'), miss ? `needs ${miss} ${rl.join('/')}` : `✓ ready · powers ${p.cities}`); c.appendChild(st);
  }
  return c;
}
/* fuel in -> cities out, as countable pieces (one figure per unit burned, one lamp per city) */
export const LAMP = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M1 11V5l4-3.5L9 5v6z"/><rect class="win" x="3.6" y="6.2" width="2.8" height="2.8" rx=".4"/></svg>';
export function fuelList(p) { return p.type === 'hybrid' ? ['coal', 'oil'] : RES.includes(p.type) ? [p.type] : []; }
export function plantIO(p) {
  const rl = fuelList(p);
  const inn = p.need === 0 ? `<span class="free">${p.type === 'fusion' ? 'fusion' : 'sun + wind'}</span>`
    : Array.from({ length: p.need }, () => `<span class="fu${rl.length > 1 ? ' hy' : ''}">${rl.length > 1 ? resIcon('coal') + resIcon('oil') : resIcon(rl[0])}</span>`).join('');
  const out = Array.from({ length: p.cities }, () => `<i class="lamp">${LAMP}</i>`).join('');
  return `<div class="io" aria-hidden="true"><div class="in">${inn}</div><div class="out"><span class="lamps">${out}</span><b class="num">${p.cities}</b></div></div>`;
}
/* how many more of r this plant can take, counting pending basket units */
export function room(pl, r, pending = 0) { const p = plant(pl.n); if (!accepts(p, r)) return 0; return capacity(pl) - stored(pl) - pending; }

/* ---------- rivals ---------- */
/* what a player still has to buy to fire every plant once (hybrid shortfall reported as coal/oil) */
export function shortfall(p) {
  const out = { coal: 0, oil: 0, garbage: 0, uranium: 0, hybrid: 0 };
  for (const pl of p.plants) { const q = plant(pl.n); if (!q.need) continue; const have = q.type === 'hybrid' ? (pl.store.coal || 0) + (pl.store.oil || 0) : (pl.store[q.type] || 0); const miss = Math.max(0, q.need - have); out[q.type === 'hybrid' ? 'hybrid' : q.type] += miss; }
  return out;
}
export function capacityOf(p) { return p.plants.reduce((a, q) => a + plant(q.n).cities, 0); }
export function readyCities(p) { return Math.min(p.cities.length, p.plants.reduce((a, pl) => { const q = plant(pl.n); const have = q.type === 'hybrid' ? (pl.store.coal || 0) + (pl.store.oil || 0) : (pl.store[q.type] || 0); return a + (q.need === 0 || have >= q.need ? q.cities : 0); }, 0)); }
/* mini plant tile: number, fuel, readiness dots (filled = fuel already stored for this round) */
export function miniPlant(pl) {
  const q = plant(pl.n); const rl = fuelList(q); const have = q.type === 'hybrid' ? (pl.store.coal || 0) + (pl.store.oil || 0) : (pl.store[q.type] || 0);
  const dots = q.need ? Array.from({ length: q.need }, (_, i) => `<i class="${i < have ? 'f' : ''}"></i>`).join('') : '<i class="eco"></i>';
  return `<span class="mp${q.need && have < q.need ? ' short' : ''}" style="--band:${PT_BAND[q.type]}" title="Plant ${pl.n}"><b class="num">${pl.n}</b><span class="mf">${rl.length ? resIcon(rl[0]) : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="#3E8E5A"/></svg>'}</span><span class="md">${dots}</span></span>`;
}
export function rivalChip(S, p, o = {}) {
  const c = el('button', 'card rival' + (S.done.includes(p.id) ? ' done' : '') + (S.players[S.active] === p ? ' active' : '')); c.dataset.pid = p.id;
  const rc = readyCities(p);
  c.setAttribute('aria-label', `${p.name}: ${p.money} euro, ${p.cities.length} cities, fuel ready for ${rc}, plants ${p.plants.map(q => q.n).join(', ')}. Tap for the rivals board.`);
  c.innerHTML = `${emblem(p.co)}<span class="nm ell">${p.name}</span><span class="money num">${p.money} €</span><span class="mps">${p.plants.map(miniPlant).join('')}</span><span class="meta"><span title="cities: fuel-ready / owned">${ICONS.city}<b class="num">${rc}</b>/${p.cities.length}</span></span>`;
  return c;
}
export function rivalsBoard(S) {
  const box = el('div', 'card rboard'); const rv = S.order.map(id => S.players[id]).filter(p => !p.human);
  box.innerHTML = `<div class="rb-h"><span class="lbl">Rivals</span><span class="lbl">tap the map to close</span></div>` + rv.map(p => {
    const sf = shortfall(p); const need = Object.entries(sf).filter(([, v]) => v).map(([r, v]) => `<span class="rb-need">${v}× ${r === 'hybrid' ? resIcon('coal') + resIcon('oil') : resIcon(r)}</span>`).join('') || '<span class="rb-ok">fuel complete</span>';
    const last = [...S.since].reverse().find(x => x.pid === p.id);
    return `<div class="rb-row" data-pid="${p.id}"><div class="rb-who">${emblem(p.co, 'l')}<div><div class="rb-nm ell">${p.name}</div><div class="rb-sub">${S.order.indexOf(p.id) + 1}. in turn order${S.done.includes(p.id) ? ' · done' : ''}</div></div></div>
      <div class="rb-k"><span class="lbl">Cash</span><b class="num">${p.money} €</b><span class="rb-s">max bid</span></div>
      <div class="rb-k"><span class="lbl">Cities</span><b class="num">${p.cities.length}</b><span class="rb-s">powers ${readyCities(p)} now · cap ${capacityOf(p)}</span></div>
      <div class="rb-plants">${p.plants.map(miniPlant).join('')}</div>
      <div class="rb-k rb-wide"><span class="lbl">Still needs</span><span class="rb-needs">${need}</span><span class="rb-s ell">${last ? 'last: ' + last.text : ''}</span></div></div>`; }).join('');
  return box;
}
export function rivalsBar(S, o = {}) {
  const bar = el('div', 'rivals' + (o.compact ? ' compact' : '')); S.order.map(id => S.players[id]).filter(p => !p.human).forEach(p => bar.appendChild(rivalChip(S, p, o))); return bar;
}

/* ---------- phase + turn ---------- */
const PHASES = [['auction', 'Auction'], ['resources', 'Resources'], ['build', 'Build'], ['power', 'Power']];
export function phasePlate(S, o = {}) {
  const c = el('div', 'card phase');
  c.innerHTML = `<span class="round num" title="Round">${S.round}</span><span class="steps">${PHASES.map(([k, l]) => `<i class="${S.phase === k ? 'on' : ''}">${o.short && S.phase !== k ? l[0] : l}</i>`).join('')}</span><span class="stepn">Step ${S.step}</span>`;
  return c;
}
export function turnPlate(S, txt) {
  const p = S.players[S.active]; const c = el('div', 'card turn');
  c.innerHTML = `${emblem(p.co)}<span><span class="who ell" style="display:block">${p.human ? 'Your turn' : p.name}</span><span class="what ell" style="display:block">${txt}</span></span>`;
  return c;
}
export function moneyPlate(p, after) {
  const c = el('div', 'money-plate'); c.innerHTML = `<span class="v num" data-money>${p.money} €</span><span class="after${after < 0 ? ' neg' : ''}" data-after>${after != null && after !== p.money ? `→ <b class="num">${after} €</b>` : ''}</span>`; return c;
}

/* ---------- resource exchange ledger ---------- */
export function marketLedger(S, ctx) {
  const box = el('div', 'card market'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Resource market');
  for (const r of RES) {
    const P = prices(r); const N = P.length; const avail = S.avail[r] - (ctx.taken[r] || 0);
    const h = el('div', 'row-h', `${resIcon(r)}<span class="lbl">${RES_LABEL[r]}</span>`);
    const track = el('div', 'track'); track.dataset.r = r; track.tabIndex = 0; track.setAttribute('role', 'button');
    // group consecutive equal prices
    const groups = []; P.forEach((v, i) => { const g = groups[groups.length - 1]; if (g && g.p === v) g.idx.push(i); else groups.push({ p: v, idx: [i] }); });
    const firstAvail = N - avail; const firstOrig = N - S.avail[r];
    let k = 0; // unit counter from cheapest available
    for (const g of groups) {
      const gr = el('div', 'grp'); gr.style.setProperty('--n', g.idx.length); const cells = el('div', 'cells');
      if (g.idx.includes(firstAvail)) gr.classList.add('next');
      for (const i of g.idx) {
        const cell = el('div', 'cell'); cell.dataset.i = i;
        if (i < firstOrig) cell.classList.add('empty');
        else if (i < firstAvail) { cell.classList.add('taken'); cell.innerHTML = resIcon(r); }
        else { cell.innerHTML = resIcon(r); const st = ctx.status(r, k++); if (st) cell.classList.add(...st.split(' ')); }
        cells.appendChild(cell);
      }
      gr.appendChild(cells); gr.appendChild(el('div', 'p num', g.p)); track.appendChild(gr);
    }
    const inf = el('div', 'info'); const nx = avail > 0 ? P[N - avail] : null; const why = ctx.why(r);
    const dm = ctx.demand ? ctx.demand(r) : []; const dmn = dm.reduce((a, [, v]) => a + v, 0);
    const demHtml = dm.length ? `<span class="dem" title="Rivals still to buy this round">rivals ${dmn} ${dm.map(([p]) => emblem(p.co)).join('')}</span>` : '';
    inf.innerHTML = (nx == null ? '<b>—</b><span class="why bad">sold out</span>' : `<b class="num">${nx} €</b> next<span class="why${why.bad ? ' bad' : ''}">${why.text}</span>`) + demHtml;
    track.setAttribute('aria-label', `${RES_LABEL[r]}: ${avail} left, next ${nx ?? 'none'} euro. ${why.text}. Rivals still need ${dmn}.`);
    box.append(h, track, inf);
  }
  return box;
}

/* ---------- the exchange board: ticker rows + physical racks of 3D figures ---------- */
export function exchangeBoard(S, ctx) {
  const box = el('div', 'card xboard'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Resource exchange');
  for (const r of RES) {
    const P = prices(r); const N = P.length; const avail = S.avail[r] - (ctx.taken[r] || 0); const firstAvail = N - avail, firstOrig = N - S.avail[r];
    const nx = avail > 0 ? P[firstAvail] : null; const why = ctx.why(r);
    const seen = S.lastSeen && S.lastSeen[r] != null ? S.lastSeen[r] : S.avail[r]; const was = seen > 0 ? P[N - seen] : null; const now0 = S.avail[r] > 0 ? P[firstOrig] : null;
    const d = (now0 != null && was != null) ? now0 - was : 0;
    const dm = ctx.demand ? ctx.demand(r) : []; const dmn = dm.reduce((a, [, v]) => a + v, 0);
    const row = el('div', 'xrow'); row.dataset.r = r;
    row.innerHTML = `<div class="xtk"><span class="xtok">${resIcon(r)}</span><span class="xnm">${RES_LABEL[r]}</span><span class="xd ${d > 0 ? 'up' : d < 0 ? 'dn' : 'eq'}" title="Change since your last move">${d > 0 ? '▲ ' + d : d < 0 ? '▼ ' + -d : '—'}</span></div>`;
    const track = el('div', 'track xrack'); track.dataset.r = r; track.tabIndex = 0; track.setAttribute('role', 'button');
    const groups = []; P.forEach((v, i) => { const g = groups[groups.length - 1]; if (g && g.p === v) g.idx.push(i); else groups.push({ p: v, idx: [i] }); });
    let k = 0;
    for (const g of groups) {
      const bin = el('div', 'xbin'); const pile = el('div', 'xpile'); pile.style.setProperty('--n', g.idx.length);
      if (g.idx.includes(firstAvail) && avail > 0) bin.classList.add('next');
      if (g.idx.every(i => i < firstOrig)) bin.classList.add('void');
      g.idx.forEach((i, j) => {
        if (i < firstOrig) return; const cell = el('div', 'cell xfig'); cell.dataset.i = i; cell.style.setProperty('--j', j); cell.innerHTML = resIcon(r);
        if (i < firstAvail) cell.classList.add('taken'); else { const st = ctx.status(r, k++); if (st) cell.classList.add(...st.split(' ')); }
        pile.appendChild(cell);
      });
      bin.appendChild(pile); bin.appendChild(el('div', 'xplate num', g.p)); track.appendChild(bin);
    }
    const px = el('div', 'xpx'); px.innerHTML = `<b class="num">${nx == null ? '—' : nx + ' €'}</b><span class="why${why.bad ? ' bad' : ''}">${nx == null ? 'sold out' : why.text}</span>${dm.length ? `<span class="dem">rivals ${dmn} ${dm.map(([p]) => emblem(p.co)).join('')}</span>` : `<span class="dem">${avail} in supply</span>`}`;
    track.setAttribute('aria-label', `${RES_LABEL[r]}: ${avail} in supply, next ${nx ?? 'none'} euro${d ? (d > 0 ? ', up ' : ', down ') + Math.abs(d) + ' since your last move' : ''}. ${why.text}. Rivals still need ${dmn}.`);
    row.append(track, px); box.appendChild(row);
  }
  return box;
}

/* ---------- opponent rail: one mat per rival, across the top like players opposite you ---------- */
export function rivalMat(S, p, o = {}) {
  const m = el('button', 'card rmat' + (S.acting === p.id ? ' acting' : '') + (S.done.includes(p.id) ? ' done' : '')); m.dataset.pid = p.id;
  const rc = readyCities(p); const last = [...S.since].reverse().find(x => x.pid === p.id);
  const plants = p.plants.map(pl => { const q = plant(pl.n); const cap = q.need * 2; const fig = []; for (const r of RES) for (let i = 0; i < (pl.store[r] || 0); i++) fig.push(r);
    const slots = q.need ? Array.from({ length: cap }, (_, i) => `<i class="rs${fig[i] ? ' f' : ''}${i < q.need && !fig[i] ? ' need' : ''}">${fig[i] ? resIcon(fig[i]) : ''}</i>`).join('') : '<i class="rs eco">free</i>';
    return `<span class="rmp" data-n="${pl.n}" style="--band:${PT_BAND[q.type]}"><span class="rmp-h"><b class="num">${pl.n}</b><span class="rmp-c num">${q.cities}${ICONS.city}</span></span><span class="rmp-s c${Math.min(cap, 6)}">${slots}</span></span>`; }).join('');
  m.innerHTML = `<span class="rm-h">${emblem(p.co, 's')}<span class="rm-n ell">${p.name}</span><b class="rm-cash num">${p.money} €</b><span class="rm-ct num" title="cities fuel-ready / owned">${ICONS.city}${rc}/${p.cities.length}</span></span>
    <span class="rm-p">${plants}</span><span class="rm-last ell">${S.acting === p.id ? '<b>buying…</b>' : last ? last.text : S.done.includes(p.id) ? 'done' : 'waiting'}</span>`;
  m.setAttribute('aria-label', `${p.name}: ${p.money} euro, ${rc} of ${p.cities.length} cities fuel-ready. ${last ? 'Last: ' + last.text : ''}. Tap for the rivals board.`);
  return m;
}
export function rivalRail(S) { const bar = el('div', 'rail-r'); S.order.map(id => S.players[id]).filter(p => !p.human).forEach(p => bar.appendChild(rivalMat(S, p))); if (S.players.length > 4) bar.classList.add('dense'); return bar; }
