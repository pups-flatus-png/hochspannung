#!/usr/bin/env node
/* Map-data verification sheet (GM-62): everything a map file claims, laid out for a side-by-side check against the physical board.
   node tools/map-sheet.mjs de        one map           node tools/map-sheet.mjs all      every map
   Writes gm2-src/tests/out/map-sheets/<id>.html (printable, tick boxes) and runs structural sanity checks (unknown cities, duplicate or
   one-way links, isolated cities, disconnected graph, regions without cities). The sanity checks find typing slips; they cannot know the
   official values. A map becomes "rulebook-verified" in RULES-MATRIX.md only when you have ticked the sheet against your board. */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../gm2-src'), MAPS = join(SRC, 'bauhaus/r15/maps'), OUT = join(SRC, 'tests/out/map-sheets');
const ids = process.argv[2] === 'all' || !process.argv[2] ? readdirSync(MAPS).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort() : [process.argv[2]];
const e = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
mkdirSync(OUT, { recursive: true });
let problems = 0;
for (const id of ids) {
  const m = JSON.parse(readFileSync(join(MAPS, id + '.json'), 'utf8')), name = (c) => m.cities.find((x) => x.id === c)?.name || '??' + c;
  const issues = [], seen = new Map(), adj = new Map(m.cities.map((c) => [c.id, []]));
  for (const [a, b, w] of m.edges) { const k = [a, b].sort().join('|');
    if (!adj.has(a) || !adj.has(b)) issues.push(`link ${a}-${b} names an unknown city`); else { adj.get(a).push([b, w]); adj.get(b).push([a, w]); }
    if (seen.has(k)) issues.push(`link ${a}-${b} appears twice (${seen.get(k)} and ${w})`); seen.set(k, w); if (!(w >= 0)) issues.push(`link ${a}-${b} has cost ${w}`); }
  for (const [c, l] of adj) if (!l.length) issues.push(`city ${c} has no link`);
  const reach = new Set(), st = [m.cities[0].id]; while (st.length) { const c = st.pop(); if (reach.has(c)) continue; reach.add(c); (adj.get(c) || []).forEach(([n]) => st.push(n)); }
  if (reach.size !== m.cities.length) issues.push(`graph is split: ${m.cities.length - reach.size} cities unreachable from ${m.cities[0].id}`);
  for (const r of Object.keys(m.regions || {})) if (!m.cities.some((c) => c.reg === r)) issues.push(`region ${r} has no city`);
  for (const c of m.cities) if (m.regions && !m.regions[c.reg]) issues.push(`city ${c.id} is in unknown region ${c.reg}`);
  problems += issues.length;
  const rows = [...adj].sort((a, b) => name(a[0]).localeCompare(name(b[0]))).map(([c, l]) => `<tr><td>☐ <b>${e(name(c))}</b> <small>${e(m.regions?.[m.cities.find((x) => x.id === c).reg]?.name || '')}</small></td><td>${l.sort((x, y) => name(x[0]).localeCompare(name(y[0]))).map(([n, w]) => `${e(name(n))}&nbsp;<b>${w}</b>`).join(' · ')}</td></tr>`).join('');
  const html = `<!doctype html><meta charset=utf-8><title>${e(m.name)} map sheet</title><style>body{font:13px/1.4 Helvetica,Arial,sans-serif;margin:20px;max-width:1000px}td,th{border-bottom:1px solid #ccc;padding:3px 6px;vertical-align:top;text-align:left}table{border-collapse:collapse;width:100%}h1,h2{font-family:'Arial Narrow',Arial;text-transform:uppercase}small{color:#777}.bad{color:#b00}</style>
<h1>${e(m.name)} (${id}): check against your board</h1><p>${m.cities.length} cities, ${m.edges.length} links, ${Object.keys(m.regions || {}).length} regions. Tick each box when the name, region and every link cost match the board. Generated ${new Date().toISOString().slice(0, 10)} from <code>bauhaus/r15/maps/${id}.json</code>.</p>
<h2>Sanity checks ${issues.length ? `<span class=bad>${issues.length} problem(s)</span>` : '(none found)'}</h2>${issues.length ? `<ul class=bad>${issues.map((i) => `<li>${e(i)}</li>`).join('')}</ul>` : ''}
<h2>Regions</h2><table>${Object.entries(m.regions || {}).map(([r, v]) => `<tr><td>☐ <b>${e(v.name)}</b> (${r})</td><td>${m.cities.filter((c) => c.reg === r).map((c) => e(c.name)).join(', ')}</td></tr>`).join('')}</table>
<h2>Cities and links (cost in €, each link listed from both ends)</h2><table>${rows}</table>
<h2>Power plants (number: type, fuel needed, cities powered)</h2><p>${Object.entries(m.plants).map(([n, v]) => `☐ <b>${n}</b>: ${v.join(', ')}`).join(' &nbsp; ')}</p>
<h2>Resource market (price per slot, first to last) and start supply</h2><table>${Object.entries(m.market?.prices || {}).map(([r, p]) => `<tr><td>☐ <b>${r}</b></td><td>${p.join(' ')}</td></tr>`).join('')}</table><p>Start supply: ${e(JSON.stringify(m.start))} · Total: ${e(JSON.stringify(m.market?.total || {}))}</p>
<h2>Income table (cities powered 0 to ${m.pay.length - 1})</h2><p>☐ ${m.pay.join(', ')}</p><h2>Special rules recorded in the file</h2><pre>${e(JSON.stringify(m.special ?? null, null, 1))}</pre>`;
  writeFileSync(join(OUT, id + '.html'), html);
  console.log(`${id}: ${m.cities.length} cities, ${m.edges.length} links, ${issues.length ? issues.length + ' structural problem(s): ' + issues.slice(0, 3).join('; ') : 'structure ok'}`);
}
console.log(`sheets in ${OUT}`); process.exit(problems ? 1 : 0);
