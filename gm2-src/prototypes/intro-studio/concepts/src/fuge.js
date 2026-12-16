/* Concept 03 · FUGE: joinery. Beams slide along their axes and lock, after Hartwig's Bauhaus chess set and timber burr joints. */
import { builder, C, axis, mul, rot, add } from './kit.js';
import { GERMANY as DE } from '/@/bauhaus/r15/mapdata.js';
const room = { sky: [[.012, .012, .013], [.005, .005, .005]], bg: [.0026, .0027, .003] };
export function sculpture() {
  const b = builder(); b.floor(16, C.slate);
  const q = mul(axis(0, 1, 0, 18), mul(axis(0, 0, 1, 35.26), axis(1, 0, 0, -45))), c = [0, 1.62, 0], s = .2;
  const beam = (ax, u, v, slide, L, col) => {
    const p = [0, 0, 0], h = [s * .985, s * .985, s * .985], o = [0, 1, 2].filter(i => i !== ax);
    p[ax] = slide; p[o[0]] = u * s; p[o[1]] = v * s; h[ax] = L;
    b.box(add(c, rot(q, p)), h, col, { q, bevel: .012 });
  };
  /* six beams on three axes, stood on a corner, each drawn out by a different amount: caught a second before it closes */
  beam(1, -1, -1, .30, .82, C.ivory); beam(1, 1, 1, -.24, .82, C.ivory);
  beam(0, -1, 1, -.34, .82, C.black); beam(0, 1, -1, .40, .82, C.blue);
  beam(2, -1, 1, .34, .82, C.yellow); beam(2, 1, -1, -.38, .82, C.ivory);
  b.box(c, [s, s, s], C.red, { q, bevel: .01 });
  b.box([0, .66, 0], [.045, .66, .045], C.steel, { metal: 1, rough: .25, bevel: .02 });
  b.box([0, .04, 0], [.5, .04, .5], C.black, { bevel: .01 });
  return { boxes: b.boxes, ...room, sun: { dir: [-.8, .72, .42], col: [6.3, 5.6, 4.7], size: .02 }, exposure: 1.0,
    cam: { eye: [2.35, 1.0, 3.5], at: [0, 1.42, 0], fov: 41, aperture: .012 } };
}
export function docking() {
  const b = builder(); b.floor(10, C.slate, (i, j) => !i && !j);
  b.box([0, -.075, 0], [.5, .015, .5], C.night);
  for (const s of [-1, 1]) { b.box([s * .474, -.052, 0], [.009, .006, .48], C.night, { emit: 5, bevel: 0 }); b.box([0, -.052, s * .474], [.466, .006, .009], C.night, { emit: 5, bevel: 0 }); }
  /* the joint has closed into one red square of interlocking bars; it is going over its front edge into the socket */
  const q = axis(1, 0, 0, 15), edge = [0, .002, .476], T = .13, S = .952;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) {
    const d = (i + k) % 2 ? .62 : .38, len = S * (k ? 1 - [.38, .62, .38][i] : [.38, .62, .38][i]);
    const z0 = k ? -S * [.38, .62, .38][i] : 0;
    b.box(add(edge, rot(q, [(i - 1) * S / 3, T / 2, z0 - len / 2])), [S / 6 - .003, T / 2, len / 2 - .003], C.red, { q, bevel: .009 });
  }
  return { boxes: b.boxes, ...room, sun: { dir: [-.35, .72, -.8], col: [5.6, 4.9, 4.1], size: .022 }, exposure: 1.08,
    cam: { eye: [-1.95, .82, -1.25], at: [0, .08, 0], fov: 34, aperture: .018 } };
}
export function activation() {
  const b = builder();
  b.box([0, -.55, 0], [40, .5, 40], C.paper.map(v => v * .8), { bevel: 0 });
  const xs = DE.cities.map(c => c.x), ys = DE.cities.map(c => c.y), x0 = (Math.min(...xs) + Math.max(...xs)) / 2, y0 = (Math.min(...ys) + Math.max(...ys)) / 2;
  const k = 7.6 / (Math.max(...ys) - Math.min(...ys)), at = Object.fromEntries(DE.cities.map(c => [c.id, [(c.x - x0) * k, (c.y - y0) * k]]));
  const src = (DE.cities.find(c => c.name === 'Essen') || DE.cities[0]).id, dist = { [src]: 0 }, open = new Set(Object.keys(at));
  const len = (a, c) => Math.hypot(at[a][0] - at[c][0], at[a][1] - at[c][1]);
  while (open.size) { const u = [...open].reduce((m, i) => (dist[i] ?? 1e9) <= (dist[m] ?? 1e9) ? i : m); open.delete(u);
    for (const [a, c] of DE.edges) { const v = String(a) === String(u) ? c : String(c) === String(u) ? a : null; if (v != null && open.has(String(v))) dist[v] = Math.min(dist[v] ?? 1e9, dist[u] + len(u, v)); } }
  const front = 4.7;
  for (const poly of DE.land) { if (poly.length < 8) continue;
    const pts = poly.map(([x, y]) => [(x - x0) * k, (y - y0) * k]); let a = pts[pts.length - 1];
    for (const c of pts) { const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < .07) continue;
      b.box([(a[0] + c[0]) / 2, .004, (a[1] + c[1]) / 2], [L / 2 + .008, .006, .011], C.slate, { q: axis(0, 1, 0, -Math.atan2(c[1] - a[1], c[0] - a[0]) * 180 / Math.PI), bevel: 0 }); a = c; } }
  b.box([0, -.03, 0], [6.4, .03, 6], C.paper, { bevel: .02 });
  for (const [e0, e1] of DE.edges) {
    const [a, c] = dist[e0] <= dist[e1] ? [e0, e1] : [e1, e0], A = at[a], B = at[c], L = len(a, c), ang = -Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI, q = axis(0, 1, 0, ang);
    const p = Math.max(0, Math.min(1, (front - dist[a]) / L)), mid = (t0, t1) => [A[0] + (B[0] - A[0]) * (t0 + t1) / 2, A[1] + (B[1] - A[1]) * (t0 + t1) / 2];
    if (p > 0) { const [mx, mz] = mid(0, p); b.box([mx, .008, mz], [L * p / 2, .011, .024], C.night, { q, emit: .55 + 1.7 * Math.exp(-(front - dist[a] - L * p) * 1.1), bevel: 0 }); }
    if (p < 1) { const [mx, mz] = mid(p, 1); b.box([mx, .006, mz], [L * (1 - p) / 2, .008, .019], C.slate, { q, bevel: .004 }); }
  }
  for (const id in at) {
    if (String(id) === String(src)) continue;
    const on = dist[id] < front, up = on ? .1 + .34 * Math.min(1, (front - dist[id]) / 2.2) : .045, [x, z] = at[id];
    b.box([x, up / 2, z], [.105, up / 2, .105], on ? C.ivory : C.stone, { bevel: .012 });
    if (on) b.box([x, .012, z], [.135, .012, .135], C.night, { emit: 1.1, bevel: 0 });
  }
  b.box([at[src][0], .36, at[src][1]], [.21, .36, .21], C.red, { bevel: .016 });
  return { boxes: b.boxes, sky: [[.20, .19, .18], [.11, .105, .10]], bg: [.55, .53, .5], sun: { dir: [.72, .6, -.34], col: [2.1, 1.9, 1.65], size: .03 }, exposure: .82,
    cam: { eye: [1.2, 10.4, 7.6], at: [-2.3, 0, .2], fov: 46, aperture: .02 } };
}
