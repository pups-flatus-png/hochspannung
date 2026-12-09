/* GM2 Motion Studio: one representative game state and the drawing helpers every specimen and screen shares.
   Map, plants, prices and payouts are the game's real data (bauhaus/r15/maps/de.json, read-only); companies, palette
   and fuel objects come from the game's own tokens.js. */
import { PAL, RES, RES_BH, PLANT_BH, CO_BH, fuel, motif, shapeSVG } from '../../bauhaus/r15/tokens.js';
import { MAPS, LANDS } from '../../bauhaus/r15/maps.js';
import { S } from './core.js';
export { PAL, RES, RES_BH, PLANT_BH, CO_BH, fuel, motif, shapeSVG, MAPS, LANDS };

export const DE = await fetch('../../bauhaus/r15/maps/de.json').then(r => r.json());
export const CITY = Object.fromEntries(DE.cities.map(c => [c.id, c]));
/* Chromatic edition pigments (DEC-021): ochre, oxide red, sage, slate blue, umber, mauve */
export const PIG = { N: '#5F7A96', O: '#A8553F', W: '#7C6C8E', M: '#7E9372', SW: '#B88F3E', SO: '#8A6A55' };

/* round 6, step 2, four companies; you are Kohle & Stahl */
export const G = {
  round: 6, step: 2,
  players: [
    { co: 'kohle', cash: 47, cities: ['hannover', 'braunschweig', 'goettingen', 'kassel', 'magdeburg', 'halle', 'leipzig'], plants: [{ n: 15, store: { coal: 4 } }, { n: 20, store: { coal: 5 } }, { n: 13, store: {} }], me: true },
    { co: 'atom', cash: 61, cities: ['muenchen', 'augsburg', 'ulm', 'stuttgart', 'nuernberg', 'regensburg'], plants: [{ n: 11, store: { uranium: 1 } }, { n: 17, store: { uranium: 2 } }, { n: 21, store: { coal: 2, oil: 1 } }] },
    { co: 'eco', cash: 39, cities: ['hamburg', 'bremen', 'kiel', 'luebeck', 'cuxhaven', 'schwerin'], plants: [{ n: 13, store: {} }, { n: 18, store: {} }, { n: 22, store: {} }] },
    { co: 'petro', cash: 55, cities: ['koeln', 'duesseldorf', 'essen', 'dortmund', 'duisburg'], plants: [{ n: 16, store: { oil: 4 } }, { n: 7, store: { oil: 6 } }] },
  ],
  market: [19, 23, 24, 25], future: [26, 27, 28, 30],
  supply: { coal: 14, oil: 11, garbage: 9, uranium: 5 },
  target: 'berlin', /* the city you are about to build in this round */
};
export const ME = G.players[0];
export const plantQ = (n) => { const p = DE.plants[n]; return p ? { type: p[0], need: p[1], cities: p[2] } : { type: 'coal', need: 2, cities: 4 }; };
export const coName = (co) => S.edition === 'classic' ? { kohle: 'Brown', eco: 'Green', petro: 'Blue', atom: 'Yellow', netz: 'Red', recy: 'Orange' }[co] : CO_BH[co].name;

/* company mark. Founders: the company's shape with initials; Classic: the colour alone, as in the box game */
export function mark(co, size = 36) { const d = CO_BH[co];
  if (S.edition === 'classic') return `<span class="mk mk-c" style="--c:${d.col};width:${size}px;height:${size}px" role="img" aria-label="${coName(co)}"></span>`;
  return `<span class="mk" style="--c:${d.col};--k:${d.ink};width:${size}px;height:${size}px;font-size:${size * .36}px" role="img" aria-label="${d.name}">${shapeSVG(d.mark, d.col, size)}<b>${d.ini}</b></span>`; }

/* a plant card, drawn like the game's posters: ground colour, motif, number, fuel in, cities out */
export function plant(n, o = {}) { const q = plantQ(n), t = PLANT_BH[q.type]; const fl = q.type === 'hybrid' ? ['coal', 'oil'] : RES.includes(q.type) ? [q.type] : [];
  const st = RES.flatMap(r => Array(o.store?.[r] || 0).fill(r));
  const slots = q.need && o.slots ? `<div class="pc-sl">${Array.from({ length: q.need * 2 }, (_, i) => `<i class="${st[i] ? 'on' : ''}">${st[i] ? fuel(st[i], 14) : ''}</i>`).join('')}</div>` : '';
  return `<div class="pc ${o.cls || ''}" data-n="${n}" style="--bg:${t.bg};--k:${t.ink}">
    <div class="pc-face"><svg class="pc-art" viewBox="0 0 100 100" aria-hidden="true">${motif(q.type)}</svg><b class="pc-n">${n}</b>
    <div class="pc-ft"><span class="pc-in">${q.need ? `<b>${q.need}</b>${fl.map(r => fuel(r, 18)).join('<i>/</i>')}` : '<em>free</em>'}</span><span class="pc-out"><b>${q.cities}</b><i class="cty" aria-label="cities"></i></span></div>${slots}</div>
    ${o.back ? `<div class="pc-back"><b>${n}</b><span>${t.label}</span><dl><dt>Burns</dt><dd>${q.need || 0} per round</dd><dt>Stores</dt><dd>${q.need * 2} units</dd><dt>Powers</dt><dd>${q.cities} ${q.cities === 1 ? 'city' : 'cities'}</dd></dl></div>` : ''}</div>`; }

/* a physical key: a real top face over a side face; pressing closes the gap (see .key in studio.css) */
export const key = (label, o = {}) => `<button class="key ${o.cls || ''}" type="button" ${o.attrs || ''}><span class="key-top">${label}</span></button>`;

/* the map: land plate, links with their cost terminals, city plateaus. Coordinates are de.json's own. */
const VB = [0, 0, 732, 944];
export function mapSVG(o = {}) {
  const own = {}; for (const p of G.players) for (const c of p.cities) (own[c] ||= []).push(p.co);
  const land = DE.land.map(poly => `<path d="M${poly.map(p => p.join(' ')).join('L')}Z"/>`).join('');
  const edges = DE.edges.map(([a, b, c]) => { const A = CITY[a], B = CITY[b]; if (!A || !B) return '';
    const mine = o.network !== false && G.players.some(p => p.cities.includes(a) && p.cities.includes(b)) ? G.players.find(p => p.cities.includes(a) && p.cities.includes(b)).co : null;
    return `<g class="ed${mine ? ' own' : ''}" data-a="${a}" data-b="${b}" data-c="${c}"><line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" ${mine ? `style="--o:${CO_BH[mine].col}"` : ''}/>${o.costs ? `<g class="tm" transform="translate(${(A.x + B.x) / 2} ${(A.y + B.y) / 2})"><circle r="11"/><text dy="4">${c}</text></g>` : ''}</g>`; }).join('');
  const cities = DE.cities.map(c => { const os = o.network === false ? [] : (own[c.id] || []);
    return `<g class="ct" data-id="${c.id}" data-reg="${c.reg}" transform="translate(${c.x} ${c.y})" style="--rg:${PIG[c.reg]}">
      <rect class="ct-p" x="-11" y="-11" width="22" height="22" rx="2.5"/>${os.map((co, i) => `<rect class="ct-o" x="${-7 + i * 5}" y="${-7 + i * 5}" width="9" height="9" style="fill:${CO_BH[co].col}"/>`).join('')}
      ${o.names ? `<text class="ct-n" y="27">${c.name}</text>` : ''}</g>`; }).join('');
  return `<svg class="map" viewBox="${VB.join(' ')}" role="img" aria-label="Germany, ${DE.cities.length} cities">
    <defs><filter id="plateSh" x="-10%" y="-10%" width="130%" height="130%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#3b3226" flood-opacity=".28"/></filter></defs>
    <g class="land" filter="url(#plateSh)">${land}</g><g class="eds">${edges}</g><g class="cts">${cities}</g><g class="fx"></g></svg>`;
}
/* graph distance from a source city over a company's own links (for network-ordered staggers) */
export function hops(src, cities) { const set = new Set(cities), dist = { [src]: 0 }, q = [src];
  while (q.length) { const a = q.shift(); for (const [x, y] of DE.edges) { const b = x === a ? y : y === a ? x : null; if (b && set.has(b) && dist[b] == null) { dist[b] = dist[a] + 1; q.push(b); } } }
  return dist; }
/* shortest path by cost from a network to a target (Dijkstra over all links) */
export function route(from, to) { const dist = {}, prev = {}, Q = new Set(DE.cities.map(c => c.id)); for (const c of Q) dist[c] = Infinity; for (const f of from) dist[f] = 0;
  while (Q.size) { let u = null; for (const c of Q) if (u == null || dist[c] < dist[u]) u = c; Q.delete(u); if (u === to) break;
    for (const [a, b, c] of DE.edges) { const v = a === u ? b : b === u ? a : null; if (v && Q.has(v) && dist[u] + c < dist[v]) { dist[v] = dist[u] + c; prev[v] = u; } } }
  const path = [to]; while (prev[path[0]]) path.unshift(prev[path[0]]); return { path, cost: dist[to] }; }
export const payFor = (n) => DE.pay[Math.min(n, DE.pay.length - 1)];
export const price = (r, left) => { const p = DE.market.prices[r]; return p[p.length - left] ?? p[p.length - 1]; };
