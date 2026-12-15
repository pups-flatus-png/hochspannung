/* The approval preview: the recreated film, then the game's own home screen. */
import { createDraw, mix, P, RW, CY, CX } from '../../bauhaus/r15/intro16/draw.js';
import { scene, cubeToSphere, MORPH, SKIP, toOrig, TAKEOVER, FPS } from '../../bauhaus/r15/intro16/film.js';
import { ending, makeNet, END } from '../../bauhaus/r15/intro16/ending.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#film'), scrub = $('#scrub'), video = $('#ref'), home = $('#home'), LEN = (END - SKIP) / FPS;
let d = null, net = null, H = null, t = 0, playing = false, speed = 1, last = 0, frames = [];

function paint() {
  const F = Math.min(END - SKIP, t * FPS), f = toOrig(F);
  $('#time').textContent = `${t.toFixed(2)} s`; scrub.value = t / LEN;
  if (!d) return;
  if (!video.hidden && !playing) video.currentTime = Math.min(23.8, f / FPS);
  d.begin();
  if (F >= MORPH[0] && F < MORPH[1]) cubeToSphere(d, F); else if (f < TAKEOVER) scene(d, f); else ending(d, f, net);
  d.end(null, true); /* see-through: the home screen lies underneath */
  H.drive(f);
}
function play(on) {
  playing = on; $('#play').textContent = on ? 'Pause' : 'Play';
  if (on && d) { if (t >= LEN) t = 0; last = performance.now(); frames = []; requestAnimationFrame(tick); }
  if (!video.hidden) { video.playbackRate = speed; video.currentTime = Math.min(23.8, toOrig(t * FPS) / FPS); on && t < 23.8 ? video.play() : video.pause(); }
}
function tick(now) {
  if (!playing) return;
  const dt = now - last; last = now;
  if (dt > 0 && dt < 250) frames.push(dt);
  t = Math.min(LEN, t + Math.min(dt, 50) / 1000 * speed); paint();
  if (t < LEN) requestAnimationFrame(tick); else { play(false); report(); }
}
function report() {
  if (frames.length < 30) return;
  const s = [...frames].sort((a, b) => a - b), mean = s.reduce((a, b) => a + b, 0) / s.length;
  $('#perf').textContent = `Measured on this device: ${(1000 / mean).toFixed(0)} frames a second, 95th percentile ${s[Math.floor(s.length * .95)].toFixed(1)} ms, ${s.filter(x => x > 25).length} of ${s.length} frames over 25 ms · canvas ${canvas.width}×${canvas.height}`;
}
function size() {
  const r = $('#frame').getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(r.width * k); canvas.height = Math.round(r.height * k); home.style.transform = `scale(${r.width / 1180})`; paint();
}

$('#play').onclick = () => play(!playing);
$('#replay').onclick = () => { t = 0; paint(); play(true); };
scrub.oninput = () => { play(false); t = +scrub.value * LEN; paint(); };
$('#speed').innerHTML = [.25, .5, 1].map(v => `<button data-v="${v}" aria-pressed="${v === 1}">${v}×</button>`).join('');
$('#speed').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; speed = +b.dataset.v; video.playbackRate = speed; document.querySelectorAll('#speed button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
$('#compare').onclick = () => { const on = video.hidden; video.hidden = !on; $('#compare').setAttribute('aria-pressed', on); if (on && !video.src) loadRef(); paint(); };
/* as a blob: the local server has no byte ranges, without which a video cannot be scrubbed */
async function loadRef() {
  const r = await fetch('../../design-system/references/_private/REF-036-upright.mp4');
  if (!r.ok) { $('#perf').textContent = 'The reference video is only on the Mac that made it (it is not in the repository).'; return; }
  video.src = URL.createObjectURL(await r.blob()); video.onloadeddata = paint;
}
$('#full').onclick = () => { const el = $('#stage'); if (document.fullscreenElement) document.exitFullscreen(); else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el); };
addEventListener('keydown', (e) => { if (e.key === ' ' && e.target === document.body) { e.preventDefault(); play(!playing); } });
addEventListener('resize', size);

const ready = new Promise((res, rej) => { const t0 = performance.now(), poll = () => home.contentWindow?.homeReady ? res(home.contentWindow) : performance.now() - t0 > 8000 ? rej(new Error('the home screen did not load')) : setTimeout(poll, 50); poll(); });
ready.then((w) => {
  H = w; d = createDraw(canvas);
  const k = 1180 / RW, pos = Object.fromEntries(Object.entries(H.cities()).map(([id, [x, y]]) => [id, [CX + (x - 590) / k, CY + (y - 410) / k]])); /* sheet px → film px */
  net = makeNet(pos, H.edges(), H.root());
  size(); window.replica = { seek(sec) { play(false); t = sec; paint(); }, net, LEN };
  t = 0; paint(); $('#load').hidden = true; play(true);
}).catch((e) => { console.error(e); $('#load').textContent = `The stage could not be built: ${e.message}`; });
