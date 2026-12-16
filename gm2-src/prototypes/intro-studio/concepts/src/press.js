/* Concept 02 · GERÜST: a red mass held in a steel frame between four guide columns, built like a drop hammer. */
import { builder, C, axis, add } from './kit.js';
const hall = { sky: [[.012, .012, .014], [.005, .005, .005]], bg: [.0028, .0028, .0032] };
const ink = C.black;
function frame(b, H, y) { /* four columns, two portal beams, the carriage */
  for (const x of [-.66, .66]) for (const z of [-.66, .66]) {
    b.box([x, H / 2, z], [.055, H / 2, .055], ink, { bevel: .008 });
    b.box([x * .895, H / 2, z], [.012, H / 2, .022], C.steel, { metal: 1, rough: .22, bevel: .005 });
    b.box([x, .035, z], [.13, .035, .13], ink, { bevel: .008 });
  }
  for (const z of [-.66, .66]) { b.box([0, H - .09, z], [.72, .09, .065], ink, { bevel: .008 }); b.box([0, H * .5, z], [.66, .028, .028], ink, { bevel: .006 }); }
  for (const x of [-.66, .66]) b.box([x, H - .27, 0], [.055, .06, .66], ink, { bevel: .008 });
  b.box([0, y + .27, 0], [.6, .045, .075], C.steel, { metal: 1, rough: .3, bevel: .008 });
  b.box([0, (y + .27 + H) / 2, 0], [.075, (H - y - .27) / 2, .075], C.steel, { metal: 1, rough: .25, bevel: .03 });
}
export function sculpture() {
  const b = builder(); b.floor(16, C.slate);
  const H = 4.6; frame(b, H, 2.55);
  /* the red square is still folded into architecture: interlocking L-shaped masses stacked in the carriage */
  const y0 = 1.62;
  b.box([0, y0 + .78, 0], [.47, .11, .47], C.red);
  b.box([-.25, y0 + .34, 0], [.22, .33, .47], C.ivory); b.box([.24, y0 + .12, 0], [.23, .11, .47], C.ivory);
  b.box([.3, y0 + .47, -.2], [.17, .2, .27], C.blue); b.box([.3, y0 + .47, .27], [.17, .2, .2], C.yellow);
  b.box([.0, y0 - .12, 0], [.47, .11, .47], C.red);
  b.box([0, y0 - .46, .24], [.47, .23, .23], ink); b.box([0, y0 - .58, -.25], [.47, .35, .22], C.ivory);
  return { boxes: b.boxes, ...hall, sun: { dir: [-.55, .78, .48], col: [6.8, 6.1, 5.1], size: .014 }, exposure: 1.0,
    cam: { eye: [2.75, .34, 4.3], at: [0, 2.12, 0], fov: 47, aperture: .009 } };
}
export function docking() {
  const b = builder(); b.floor(10, C.slate, (i, j) => !i && !j);
  b.box([0, -.075, 0], [.5, .015, .5], C.night);
  for (const s of [-1, 1]) { b.box([s * .474, -.052, 0], [.009, .006, .48], C.night, { emit: 4.5, bevel: 0 }); b.box([0, -.052, s * .474], [.466, .006, .009], C.night, { emit: 4.5, bevel: 0 }); }
  const y = .075;
  frame(b, 4.6, y);
  b.box([0, y + .11, 0], [.47, .115, .47], C.red, { bevel: .012 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box([sx * .505, y + .15, sz * .36], [.04, .09, .055], C.steel, { metal: 1, rough: .2, bevel: .012 });
  return { boxes: b.boxes, ...hall, sun: { dir: [-.7, .66, .62], col: [6.2, 5.5, 4.6], size: .018 }, exposure: 1.05,
    cam: { eye: [1.75, .86, 2.55], at: [0, .2, 0], fov: 38, aperture: .016 } };
}
export function activation() {
  const b = builder();
  b.box([0, -.6, 0], [40, .5, 40], C.night, { bevel: 0 });
  frame(b, 4.6, .12);
  b.box([0, .2, 0], [.47, .2, .47], C.red, { bevel: .012 });
  /* one gesture: the floor rises in steps away from the impact, a square amphitheatre; the wave stands at ring six */
  const rise = [0, .22, .52, .92, 1.42, 2.02, 1.05];
  for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
    if (!i && !j) continue;
    const d = Math.max(Math.abs(i), Math.abs(j)), h = (rise[d] ?? 0) + .06, on = d < rise.length;
    b.box([i, h / 2 - .06, j], [.488, h / 2, .488], !on ? C.slate : C.ivory.map(v => v * .72), { bevel: .012 });
    if (on) { b.box([i, -.052, j], [.5, .005, .5], C.night, { emit: .25 + .2 * d, bevel: 0 }); }
  }
  for (let d = 1; d < rise.length; d++) { const r = d - .5, y = (rise[d - 1] ?? 0) + .012;
    for (const s of [-1, 1]) { b.box([s * (r - .006), y, 0], [.006, .012, r], C.night, { emit: .7 + .25 * d, bevel: 0 }); b.box([0, y, s * (r - .006)], [r, .012, .006], C.night, { emit: .7 + .25 * d, bevel: 0 }); } }
  return { boxes: b.boxes, ...hall, sun: { dir: [-.95, .52, .1], col: [3.6, 3.25, 2.75], size: .022 }, exposure: .95,
    cam: { eye: [8.6, 10.6, 13.4], at: [0, .9, .2], fov: 39, aperture: .028 } };
}
