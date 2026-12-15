/* The review studio: one stage, three films, transport controls. */
import { createFilm, span } from './film.js';
import { CONCEPTS } from './concepts.js';
import { NOTES, COMPARE, VERDICT } from './notes.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#c'), scrub = $('#scrub'), title = $('#title');
let film = null, cur = CONCEPTS[0], t = 0, playing = false, speed = 1, last = 0, release = null, frames = [];

function paint() {
  title.style.opacity = span(t, cur.end - 1.5, cur.end - .7);
  $('#time').textContent = `${t.toFixed(2)} s`;
  scrub.value = t / cur.end;
  film?.set(t);
}
function play(on) {
  playing = on; $('#play').textContent = on ? 'Pause' : 'Play';
  release?.(); release = null;
  if (on && film) { if (t >= cur.end) t = 0; release = film.R.hold(); last = performance.now(); frames = []; requestAnimationFrame(tick); }
}
function tick(now) {
  if (!playing) return;
  const d = now - last; last = now;
  if (d > 0 && d < 250) frames.push(d);
  t = Math.min(cur.end, t + Math.min(d, 50) / 1000 * speed); paint();
  if (t < cur.end) requestAnimationFrame(tick); else { play(false); report(); }
}
/* what was actually measured on this device, on the last complete run */
function report() {
  if (frames.length < 30) return;
  const s = [...frames].sort((a, b) => a - b), mean = s.reduce((a, b) => a + b, 0) / s.length, p95 = s[Math.floor(s.length * .95)], slow = s.filter(d => d > 25).length;
  $('#perf').textContent = `Measured on this device: ${(1000 / mean).toFixed(0)} frames a second, 95th percentile ${p95.toFixed(1)} ms, ${slow} of ${s.length} frames over 25 ms · canvas ${canvas.width}×${canvas.height}`;
}
function select(c) {
  play(false); cur = c; t = 0;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.id === c.id));
  const n = NOTES[c.id];
  $('#notes').innerHTML = `<h3>${c.name}</h3><p>${n.philosophy}</p><dl>${n.rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}<dt>Duration</dt><dd>${c.end.toFixed(1)} s, ignition at ${c.ignite.toFixed(1)} s</dd></dl>`;
  $('#perf').textContent = 'Play it through once to measure this device.';
  film?.show(c); paint();
}

$('#tabs').innerHTML = CONCEPTS.map(c => `<button role="tab" data-id="${c.id}">${c.name}</button>`).join('');
$('#tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { select(CONCEPTS.find(c => c.id === b.dataset.id)); play(true); } };
$('#speed').innerHTML = [.25, .5, 1, 1.5].map(v => `<button data-v="${v}" aria-pressed="${v === 1}">${v}×</button>`).join('');
$('#speed').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; speed = +b.dataset.v; document.querySelectorAll('#speed button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
$('#play').onclick = () => play(!playing);
$('#replay').onclick = () => { t = 0; paint(); play(true); };
scrub.oninput = () => { play(false); t = +scrub.value * cur.end; paint(); };
const present = (on) => { document.body.classList.toggle('present', on); if (on) { t = 0; paint(); play(true); } setTimeout(() => film?.R.resize(), 60); };
$('#present').onclick = () => present(true);
$('#frame').onclick = () => { if (document.body.classList.contains('present')) present(false); };
$('#full').onclick = () => { const el = $('#stage'); (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el); };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') present(false);
  else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); play(!playing); }
  else if (['1', '2', '3'].includes(e.key)) { select(CONCEPTS[+e.key - 1]); play(true); }
});
$('#compare').innerHTML = `<h3>Comparative assessment</h3><div class="wrap"><table><thead><tr><th>Out of 5</th>${CONCEPTS.map(c => `<th>${c.name}</th>`).join('')}</tr></thead><tbody>${COMPARE.map(([k, ...v]) => `<tr><th>${k}</th>${v.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${VERDICT}`;

select(cur);
createFilm(canvas).then(async (f) => {
  film = f;
  CONCEPTS.forEach(c => f.add(c));
  window.studio = { film: f, concepts: CONCEPTS, seek(id, time) { if (cur.id !== id) select(CONCEPTS.find(c => c.id === id)); play(false); t = time; paint(); } };
  f.show(cur); f.R.resize();
  /* draw each film once, so shaders and buffers are warm before the first play */
  for (const c of CONCEPTS) { f.show(c); f.set(c.ignite + 1.5); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
  f.show(cur); t = 0; paint(); $('#load').hidden = true; play(true);
}).catch((e) => { console.error(e); $('#load').textContent = `The stage could not be built: ${e.message}`; });
