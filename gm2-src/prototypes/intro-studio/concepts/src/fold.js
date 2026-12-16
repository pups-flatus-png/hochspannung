/* Concept 01 · FALTWERK: one folded screen of hinged plates. */
import { builder, C, axis, mul, rot, add } from './kit.js';
const night = { sky: [[.010, .011, .014], [.004, .004, .005]], bg: [.0022, .0024, .003] };
export function sculpture() {
  const b = builder();
  b.floor(16, C.slate);
  /* a screen folded in deep bays that climbs to one blade: ivory outside, pigment on the faces that turn towards the light */
  const W = .66, T = .03, pig = [C.ivory, C.blue, C.ivory, C.ivory, C.ivory, C.red, C.ivory, C.black, C.ivory, C.yellow, C.ivory];
  const H = [.7, 1.02, 1.42, 1.88, 2.42, 2.95, 2.35, 1.8, 1.35, .98, .66];
  let x = -2.35, z = 0;
  pig.forEach((col, k) => {
    const a = k % 2 ? -57 : 57, q = axis(0, 1, 0, a), d = rot(q, [1, 0, 0]), n = rot(q, [0, 0, 1]);
    const h = H[k] / 2, p = [x + d[0] * W / 2, h, z + d[2] * W / 2];
    b.box(p, [W / 2 - .005, h, T / 2], C.ivory, { q, bevel: .006 });
    b.box(add(p, n.map(v => v * (T / 2 + .005))), [W / 2 - .018, h - .018, .005], col, { q, bevel: .002 });
    if (k) for (const yy of [.16, .5, .84]) b.box([x, Math.min(H[k], H[k - 1]) * yy, z], [.019, .05, .019], C.steel, { metal: 1, rough: .28, q, bevel: .009 });
    x += d[0] * W; z += d[2] * W;
  });
  return { boxes: b.boxes, ...night, sun: { dir: [-.9, .5, .66], col: [6.0, 5.3, 4.4], size: .02 }, exposure: 1.0,
    cam: { eye: [-3.3, .58, 4.55], at: [.05, 1.2, 0], fov: 41, aperture: .012 } };
}
export function docking() {
  const b = builder();
  b.floor(9, C.slate, (i, j) => !i && !j);
  b.box([0, -.075, 0], [.5, .015, .5], C.night);
  /* amber contour in the socket, and the four machined brackets of the City Building lock */
  for (const s of [-1, 1]) { b.box([s * .472, -.052, 0], [.008, .006, .48], C.night, { emit: 4.5, bevel: 0 }); b.box([0, -.052, s * .472], [.465, .006, .008], C.night, { emit: 4.5, bevel: 0 }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.box([sx * .60, .012, sz * .535], [.085, .012, .02], C.steel, { metal: 1, rough: .25, bevel: .006 }); b.box([sx * .665, .012, sz * .47], [.02, .012, .085], C.steel, { metal: 1, rough: .25, bevel: .006 }); }
  /* the screen has folded shut: seven laminated plates, red outermost, hinged at the back edge, 11° from closed */
  const q = axis(1, 0, 0, -11.5), hinge = [0, .004, -.485], lam = [C.red, C.red, C.red, C.red, C.red, C.red, C.red];
  lam.forEach((c, k) => b.box(add(hinge, rot(q, [0, .016 + k * .031, .478])), [.478, .0145, .478], c, { q, bevel: .006 }));
  for (const xx of [-.33, 0, .33]) b.box([xx, .022, -.515], [.1, .03, .03], C.steel, { metal: 1, rough: .25, bevel: .028 });
  return { boxes: b.boxes, ...night, sun: { dir: [-.78, .52, .5], col: [4.6, 4.1, 3.5], size: .035 }, exposure: 1.05,
    cam: { eye: [1.5, .62, 1.85], at: [0, .04, -.02], fov: 33, aperture: .02 } };
}
export function activation() {
  const b = builder();
  b.box([0, -.6, 0], [40, .5, 40], C.night, { bevel: 0 });
  const R = 4.3, N = 8;
  for (let i = -N - 3; i <= N + 3; i++) for (let j = -N - 3; j <= N + 3; j++) {
    if (!i && !j) continue;
    const d = Math.abs(i) * .72 + Math.abs(j) * .72 + Math.hypot(i, j) * .3, t = d / R;
    b.box([i, -.085, j], [.496, .012, .496], C.night, { bevel: 0 });
    let ang = 0, lit = 0;
    if (t < 1) { ang = 8 + 64 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 1.6; lit = 1.5 * (.3 + .7 * t); }
    if (t < .42) { ang = 0; lit = 0; }
    /* each slab hinges up on the edge nearest the impact: the wave is made of matter */
    const alongX = Math.abs(i) >= Math.abs(j), s = alongX ? Math.sign(i) : Math.sign(j);
    const q = alongX ? axis(0, 0, 1, s * ang) : axis(1, 0, 0, -s * ang);
    const hinge = alongX ? [i - s * .494, -.03, j] : [i, -.03, j - s * .494], off = alongX ? [s * .494, 0, 0] : [0, 0, s * .494];
    const paper = t < .42;
    b.box(add(hinge, rot(q, off)), [.494, .03, .494], paper ? C.paper : C.slate, { q, bevel: .009, top: paper ? C.paper : C.slate });
    if (lit) b.box([i, -.068, j], [.40, .004, .40], C.night, { emit: lit, bevel: 0 });
    if (paper) for (const e of [[.497, 0, .003, .497], [0, .497, .497, .003]]) b.box([i + e[0], -.001, j + e[1]], [e[2], .004, e[3]], C.night, { emit: .9, bevel: 0 });
  }
  b.box([0, .06, 0], [.47, .11, .47], C.red, { bevel: .014 });
  return { boxes: b.boxes, ...night, sun: { dir: [-.6, .72, .5], col: [2.7, 2.45, 2.1], size: .05 }, exposure: 1.05,
    cam: { eye: [5.3, 4.5, 7.0], at: [0, -.2, .1], fov: 35, aperture: .03 } };
}
