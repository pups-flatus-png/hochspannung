/* GM2 Bauhaus round 4 — concept page: the play screen (phase, map style, bid control) with its moments, poster mode, cards. */
import { mountScreen, poster } from './screen.js';
import { mountPoster } from './poster.js';
import { mountStart } from './start.js';
import { mountMoment } from './moments.js';
import { ENGINE } from '../../studio/play.js';
import { D } from '../../studio/director.js';
import { RES, RES_BH, CO_BH, fuel, coMark } from './tokens.js';

const Q = new URLSearchParams(location.search); const $ = (s) => document.querySelector(s);
if (Q.get('reduced') === '1') D.reduced = true;
const st = { phase: Q.get('phase') || 'build', style: Q.get('style') || 'relief', bid: Q.get('bid') || 'buttons' };
let scr = null, pst = null; const frame = $('#frame');
const scaleTo = (el, wrap, W, H) => { const s = Math.min(1, wrap.parentElement.clientWidth / W); el.style.transform = `scale(${s})`; el.style.transformOrigin = '0 0'; wrap.style.height = H * s + 'px'; wrap.style.width = W * s + 'px'; };
let stw = null;
function fit() { if (scr) { scaleTo(scr.root, frame, 1180, 820); scr.R.resize(); } if (pst) { scaleTo(pst.root, $('#poster'), 1180, 820); } if (stw) { scaleTo(stw.root, $('#startw'), 1180, 820); stw.R.resize(); } }
const ACTS = {
  auction: [['A rival buys a plant', (t) => t.sold(2)], ['Rival raises', (t) => t.rivalBid(1 + Math.floor(Math.random() * 3), [1, 2, 5][Math.floor(Math.random() * 3)])], ['Gate again', (t) => t.gate()]],
  resources: [['Buy fuel', (t) => t.snapAll()], ['Gate again', (t) => t.gate()]],
  build: [['Preview a route', (t) => { const b = t.root.querySelector('.op:not(.no):not(.on)'); b && b.click(); }], ['Pick 2 cities', (t) => { [...t.root.querySelectorAll('.op:not(.no):not(.on)')].slice(0, 2).forEach(x => x.click()); }], ['Build them', (t) => t.buildAll()], ['Gate again', (t) => t.gate()]],
  power: [['Power up', (t) => t.powerSeq()], ['Gate again', (t) => t.gate()]],
};
function show() {
  if (scr) scr.destroy(); frame.replaceChildren();
  scr = mountScreen(frame, { phase: st.phase, style: st.style, bid: st.bid, preserve: Q.has('shot'), gate: !Q.has('nogate') }); fit();
  document.querySelectorAll('#ctl .seg[data-k]').forEach(g => g.querySelectorAll('button').forEach(b => { const on = st[g.dataset.k] === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  $('#bidseg').hidden = st.phase !== 'auction';
  const acts = $('#acts'); acts.querySelectorAll('button').forEach(b => b.remove());
  for (const [n, fn] of ACTS[st.phase]) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => fn(scr); acts.appendChild(b); }
  window.scr = scr;
}
document.querySelectorAll('#ctl .seg[data-k] button').forEach(b => b.onclick = () => { st[b.parentElement.dataset.k] = b.dataset.v; show(); });
addEventListener('resize', fit);

function showMoment(k) { pst?.destroy(); $('#poster').replaceChildren(); pst = k === 'auction' ? mountPoster($('#poster')) : mountMoment($('#poster'), k); fit(); window.pst = pst;
  document.querySelectorAll('#mseg button').forEach(b => { b.classList.toggle('on', b.dataset.v === k); b.setAttribute('aria-pressed', b.dataset.v === k); }); }
document.querySelectorAll('#mseg button').forEach(b => b.onclick = () => showMoment(b.dataset.v));
function showStart(k, still) { stw?.destroy(); $('#startw').replaceChildren(); stw = mountStart($('#startw'), { preserve: Q.has('shot'), still: still ?? Q.has('still') }); fit(); if (k === 'picker') stw.openPicker(); if (k === 'setup') stw.openSetup(); window.stw = stw;
  document.querySelectorAll('#stseg button').forEach(b => { b.classList.toggle('on', b.dataset.v === k); b.setAttribute('aria-pressed', b.dataset.v === k); }); }
document.querySelectorAll('#stseg button').forEach(b => b.onclick = () => showStart(b.dataset.v));
showStart('start'); showMoment('round');
window.showMoment = showMoment; window.showStart = showStart;
$('#pos').innerHTML = [4, 5, 6, 10, 11, 13, 22, 29].map(n => poster(ENGINE, n, { store: n === 10 ? { coal: 2 } : n === 11 ? { uranium: 1 } : {} })).join('');
$('#res').innerHTML = RES.map(r => `<div class="tk-i">${fuel(r, 48)}<b>${RES_BH[r].name}</b><small>one ${RES_BH[r].obj.replace(/s$/, '')} = one unit</small></div>`).join('');
$('#cos').innerHTML = Object.entries(CO_BH).map(([k, c]) => `<div class="tk-i">${coMark(k, 52)}<b>${c.name}</b><small>${c.ability}</small></div>`).join('');

show();
window.bh = { st, show, ready: true };
