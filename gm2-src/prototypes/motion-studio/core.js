/* GM2 Motion & Layout Studio: the motion core. Isolated from the game; nothing here is imported by production code.
   Everything is WAAPI + SVG + CSS: no animation dependency (house rule; anime.js was weighed in REF-019 and is not needed,
   see the studio's "Sources" panel). Every animation is registered so a replay interrupts it, and under reduced motion
   every animation collapses to its end state in one frame. */

/* the three motion directions: each is a complete token set, not a speed setting */
export const DIRS = {
  mech: { name: 'Mechanical Bauhaus', base: 400, ease: 'cubic-bezier(.7,0,.2,1)', exit: 'cubic-bezier(.7,0,1,.5)', over: .035, stagger: 100, hold: 140, shake: 3, order: 'grid',
    idea: 'Move, hold, move on a 400 ms beat. Parts travel like levers and slides: a firm start, a hard stop, a small knock on contact. Rotation in quarter turns only.' },
  arch: { name: 'Architectural Precision', base: 600, ease: 'cubic-bezier(.16,1,.3,1)', exit: 'cubic-bezier(.5,0,.9,.4)', over: 0, stagger: 45, hold: 0, shake: 0, order: 'line',
    idea: 'Line before solid. Every object is drafted first (outline), then built (fill). Long decelerations, no overshoot, nothing shakes: measured and calm.' },
  elec: { name: 'Electric Modernism', base: 320, ease: 'cubic-bezier(.05,.7,.1,1)', exit: 'cubic-bezier(.3,0,1,1)', over: .09, stagger: 70, hold: 40, shake: 1.5, order: 'network',
    idea: 'Current leads, matter answers. Fast attack, long decay; delays follow the network outward from the source; one light sweep marks a payoff.' },
};
export const EASES = { auto: null, mech: 'cubic-bezier(.7,0,.2,1)', out: 'cubic-bezier(.16,1,.3,1)', expo: 'cubic-bezier(.05,.7,.1,1)', spring: 'spring', linear: 'linear' };

export const S = { dir: 'mech', speed: 1, ease: 'auto', intensity: 1, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, edition: 'founders' };
export const D = () => DIRS[S.dir];
/* duration: k beats of the direction, scaled by the speed control */
export const T = (k = 1) => Math.round(D().base * k / S.speed);
export const I = (v) => v * S.intensity;

/* a damped spring sampled into CSS linear(): what anime.js's spring() does, in 20 lines (Safari 17.2+, Chrome 113+) */
const springCache = {};
export function spring(over = D().over) {
  const z = Math.max(.25, Math.min(1, 1 - over * 4.2)); const key = z.toFixed(3); if (springCache[key]) return springCache[key];
  const w = 12, pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * 1.0, x = t * 3.2;
    const y = z < 1 ? 1 - Math.exp(-z * w * t) * (Math.cos(w * Math.sqrt(1 - z * z) * t) + z / Math.sqrt(1 - z * z) * Math.sin(w * Math.sqrt(1 - z * z) * t)) : 1 - Math.exp(-w * t) * (1 + w * t);
    pts.push((i === 40 ? 1 : y).toFixed(4)); void x; }
  return (springCache[key] = `linear(${pts.join(',')})`);
}
export const ease = (role = 'move') => {
  const o = S.ease === 'auto' ? null : EASES[S.ease];
  if (o === 'spring') return spring(Math.max(D().over, .06));
  if (o) return o;
  if (role === 'exit') return D().exit;
  if (role === 'land') return D().over > 0 ? spring(I(D().over)) : D().ease;
  return D().ease;
};

/* registry: everything started for the current specimen, so replay and switching can interrupt cleanly */
const live = new Set();
export function anim(el, kf, ms, o = {}) {
  if (!el) return null;
  const a = el.animate(kf, { duration: S.reduced ? 0 : ms, easing: o.easing || ease(o.role), delay: S.reduced ? 0 : (o.delay || 0), fill: o.fill || 'both', iterations: S.reduced ? 1 : (o.iterations || 1), direction: o.direction || 'normal' });
  live.add(a); a.finished.then(() => live.delete(a), () => live.delete(a)); return a;
}
export const wait = (ms) => new Promise(r => { const id = setTimeout(r, S.reduced ? 0 : ms / 1); timers.add(id); });
const timers = new Set();
export function stopAll() { for (const a of live) a.cancel(); live.clear(); for (const t of timers) clearTimeout(t); timers.clear(); gen++; }
let gen = 0; export const token = () => gen; /* sequences check this to stop after an interrupt */

/* line draw on an SVG stroke: stroke-dashoffset, the classic and cheapest way */
export function draw(path, ms, o = {}) { const L = path.getTotalLength(); path.style.strokeDasharray = `${L} ${L}`;
  return anim(path, [{ strokeDashoffset: o.reverse ? 0 : L }, { strokeDashoffset: o.reverse ? L : 0 }], ms, o); }
/* count-up: the size of the change sets the time; tabular figures so the width never jumps */
export function count(el, from, to, ms, fmt = (v) => v) { const t0 = performance.now(), g = gen; if (S.reduced) { el.textContent = fmt(to); return; }
  const tick = (t) => { if (g !== gen || !el.isConnected) return; const f = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - f, 3);
    el.textContent = fmt(Math.round(from + (to - from) * e)); if (f < 1) requestAnimationFrame(tick); };
  el.textContent = fmt(from); requestAnimationFrame(tick); }
/* stagger order by the direction: grid (row by row), line (left to right) or network (graph distance from a source) */
export const stag = (i, dist) => (D().order === 'network' && dist != null ? dist : i) * D().stagger / S.speed;

/* performance meter: frame times while anything animates. Measures this browser on this machine, nothing else. */
export const PERF = { last: null, history: [] };
export function measure(label, ms = 0) {
  const t0 = performance.now(), deltas = []; let prev = t0, longT = 0, lt;
  try { lt = new PerformanceObserver((l) => { for (const e of l.getEntries()) longT += e.duration; }); lt.observe({ type: 'longtask', buffered: false }); } catch { lt = null; }
  return new Promise(res => {
    const step = (t) => { deltas.push(t - prev); prev = t;
      const busy = live.size > 0 || t - t0 < ms;
      if (busy && t - t0 < 15000) requestAnimationFrame(step);
      else { lt?.disconnect(); const d = deltas.slice(1).sort((a, b) => a - b); const n = d.length || 1, sum = d.reduce((s, v) => s + v, 0);
        const r = { label, frames: S.reduced ? 0 : d.length, ms: Math.round(t - t0), fps: Math.round(1000 / (sum / n)), p95: +(d[Math.floor(n * .95)] || 0).toFixed(1), worst: +(d[n - 1] || 0).toFixed(1), drops: d.filter(v => v > 20).length, long: Math.round(longT) };
        PERF.last = r; PERF.history.push(r); res(r); } };
    requestAnimationFrame((t) => { prev = t; requestAnimationFrame(step); });
  });
}

/* tiny DOM helpers */
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
