/* GM2 Bauhaus round 2 — concept page: the play screen per phase with its motion moments, plant posters, fuel and marks. */
import { mountScreen, poster } from './screen.js';
import { ENGINE } from '../../studio/play.js';
import { D } from '../../studio/director.js';
import { RES, RES_BH, CO_BH, fuel, coMark } from './tokens.js';

const Q = new URLSearchParams(location.search); const $ = (s) => document.querySelector(s);
if (Q.get('reduced') === '1') D.reduced = true;
const st = { phase: Q.get('phase') || 'build' };
let scr = null; const frame = $('#frame');
function fit() { if (!scr) return; const r = scr.root; const W = r.offsetWidth, H = r.offsetHeight; const s = Math.min(1, frame.parentElement.clientWidth / W);
  r.style.transform = `scale(${s})`; r.style.transformOrigin = '0 0'; frame.style.height = H * s + 'px'; frame.style.width = W * s + 'px'; scr.R.resize(); }
const ACTS = {
  auction: [['Rival raises', (t) => t.rivalBid(1 + Math.floor(Math.random() * 3), [1, 2, 5][Math.floor(Math.random() * 3)])], ['Gate again', (t) => t.gate()]],
  resources: [['Buy fuel', (t) => t.snapAll()], ['Gate again', (t) => t.gate()]],
  build: [['Pick 2 cities', (t) => { const b = [...t.root.querySelectorAll('.op:not(.no)')].slice(0, 2); b.forEach(x => x.click()); }], ['Build them', (t) => t.buildAll()], ['Gate again', (t) => t.gate()]],
  power: [['Power up', (t) => t.powerSeq()], ['Gate again', (t) => t.gate()]],
};
function show() {
  if (scr) scr.destroy(); frame.replaceChildren();
  scr = mountScreen(frame, { phase: st.phase, preserve: Q.has('shot'), gate: !Q.has('nogate') }); fit();
  document.querySelectorAll('#ctl .seg[data-k] button').forEach(b => { const on = st.phase === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const acts = $('#acts'); acts.querySelectorAll('button').forEach(b => b.remove());
  for (const [n, fn] of ACTS[st.phase]) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => fn(scr); acts.appendChild(b); }
  window.scr = scr;
}
document.querySelectorAll('#ctl .seg[data-k] button').forEach(b => b.onclick = () => { st.phase = b.dataset.v; show(); });
addEventListener('resize', fit);

$('#pos').innerHTML = [4, 5, 6, 10, 11, 13, 22, 29].map(n => poster(ENGINE, n, { store: n === 10 ? { coal: 2 } : n === 11 ? { uranium: 1 } : {} })).join('');
$('#res').innerHTML = RES.map(r => `<div class="tk-i">${fuel(r, 48)}<b>${RES_BH[r].name}</b><small>${RES_BH[r].obj}</small></div>`).join('');
$('#cos').innerHTML = Object.entries(CO_BH).map(([k, c]) => `<div class="tk-i">${coMark(k, 52)}<b>${c.name}</b><small>${c.ability}</small></div>`).join('');

show();
window.bh = { st, show, ready: true };
