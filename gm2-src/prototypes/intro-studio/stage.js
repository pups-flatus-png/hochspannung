/* The intro's stage is the game board itself. Every region starts below a sheet of paper in the board's own ceramic and
   rises as one machined plate; the nine modules lock onto their cities and are replaced, at the moment of contact, by
   the board's own buildings in the same pigment. World units are the board's; the choreography is written in sheet
   pixels (origin at the sheet's centre, y down), K converts. */
import { createBoard } from '../../bauhaus/r15/board15.js';
import { M4, hex } from '../../bauhaus/r15/gl.js';
import { G } from '../../studio/geo.js';
import { DE } from '../../studio/data-de.js';
import { D } from '../../studio/director.js';
import { CO_BH } from '../../bauhaus/r15/tokens.js';
import { morphMesh } from '../../bauhaus/r15/solid15.js';
import { C, frame, setCities, lockAt, SRC, HUBS, span } from './scores.js';

const SHEET = -.075, SUNK = -.14, FY = .03, FOV = .32, CERAMIC = 4, PIECE = 6, CONTACT = 7;
const lerp = (a, b, p) => a + (b - a) * p;
const glide = (p) => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
/* a region seats itself like a plate: accelerating up, a stop, one small knock */
const seat = (p) => p < .78 ? (p / .78) ** 2.2 : 1 + .05 * Math.sin(Math.PI * (p - .78) / .22);

export function createStage(canvas) {
  D.reduced = true; /* the board places its own pieces at once; all motion here is the intro's timeline */
  const cos = Object.keys(CO_BH), regions = Object.keys(DE.regions);
  const cities = [SRC, ...HUBS];
  const owners = Object.fromEntries(cities.map((id, i) => [id, i ? [i % Math.min(6, cos.length)] : [0, 1, 2]]));
  const view = { players: cos.slice(0, 6).map(co => ({ co, cities: [], links: [] })), regions, round: 4, step: 1 };
  const board = createBoard(canvas, view, { owners, me: 0, preserve: true, names: () => 'all' });
  const R = board.R;
  if (R.none) return null;
  const LOOK = R.look; LOOK.vig = 0; /* the sheet around the board is one even tone, like the home screen's paper */
  LOOK.bloom = 0; /* nothing is supplied in the intro: without this a window's glint passing the camera flares */
  const { P } = board.geom();
  const own = R.items.slice();

  /* sheet pixels to board units: the country fills the right of the sheet, as on the home screen */
  const xs = DE.cities.map(c => P[c.id][0]), zs = DE.cities.map(c => P[c.id][1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const K = Math.max((x1 - x0) / 470, (z1 - z0) / 560);
  const tx = (x0 + x1) / 2 - 242 * K, tz = (z0 + z1) / 2 + 2 * K, DIST = 820 * K / (2 * Math.tan(FOV / 2));
  setCities(Object.fromEntries(DE.cities.map(c => [c.id, [(P[c.id][0] - tx) / K, (P[c.id][1] - tz) / K]])));

  /* the region under a point, as the renderer decides it: the nearest city's */
  const regionOf = (x, z) => { let best = 1e9, r = 0; for (const c of DE.cities) { const d = (P[c.id][0] - x) ** 2 + (P[c.id][1] - z) ** 2; if (d < best) { best = d; r = regions.indexOf(c.reg); } } return r; };
  /* regions come up outwards from the plant's */
  const order = regions.map((reg, i) => [i, Math.min(...DE.cities.filter(c => c.reg === reg).map(c => Math.hypot(P[c.id][0] - P[SRC][0], P[c.id][1] - P[SRC][1])))]).sort((a, b) => a[1] - b[1]).map(([i]) => i);
  const rank = []; order.forEach((r, n) => rank[r] = n);
  const liftAt = (r, t) => SUNK * (1 - seat(span(t, 4.15 + rank[r] * .085, 4.75 + rank[r] * .085)));

  /* a quad (the board's contact shadow) and the sheet itself */
  const quad = new G().quad([-.5, 0, -.5], [-.5, 0, .5], [.5, 0, .5], [.5, 0, -.5], [1, 1, 1, 1]);
  const flat = R.mesh(quad.out());
  const PAPER = [...hex(LOOK.introPaper || '#E4E1D9').slice(0, 3), 1];
  const sheet = R.add(flat, M4.id(), PAPER, [0, 1, 0, CERAMIC]);

  const pool = () => { const m = morphMesh(R, K); return { m, it: R.add(m.mesh, M4.id(), [1, 1, 1, 1], [0, 1, 0, PIECE]) }; };
  const modules = Array.from({ length: 9 }, () => ({ ...pool(), blob: R.add(flat, M4.id(), [1, 1, 1, 0], [.02, 0, 0, CONTACT]) }));
  const lines = [];

  /* the board's buildings, one per city that has an owner, found where the board put them */
  const near = (it, id) => Math.hypot(it.m[12] - P[id][0], it.m[14] - P[id][1]) < .2;
  const buildings = cities.flatMap((id, i) => {
    const blobs = own.filter(it => it.ex[3] === CONTACT && near(it, id) && it.ex[1] > .2 && it.m[13] > FY * .9);
    return own.filter(it => it.ex[3] === PIECE && near(it, id)).map((it, n) => ({ it, blob: blobs[n], m: it.m.slice(), lock: lockAt(i === 0 ? 8 : i - 1) + n * .09, module: i === 0 ? 8 : i - 1, pigment: null }));
  });
  const lit = own.filter(it => it.ex[3] === 8); /* warm light pools: an intro has no affordable cities */
  lit.forEach(it => it.visible = false);

  /* every region starts under the sheet */
  let T = 0, key = 'C', wide = 1180, tall = 820, nudge = 0;
  const place = (s, o, i) => {
    /* sheet pixels -> board; a solid stands on the sheet, or on the country once that has risen past it */
    const x = tx + s.x * K, z = tz + s.y * K, y = SHEET + (s.z || 0) * K;
    const changed = o.m.shape(s);
    o.it.visible = s.L > .05 && s.T > .05 && s.h > .05;
    o.it.tint = [...s.c.map((v, j) => v < C.ink[j] + .01 ? [.17, .165, .16][j] : v), 1]; /* ink is the board's dark ceramic */
    const r = regionOf(x, z), lift = R.lift[r];
    o.it.m = o.m.matrix(x, y - lift, z, s.rz);
    if (changed) o.it.m[13] += (nudge ^= 1) * 1e-6; /* a new shape needs a new shadow map */
    return { x, z, y, lift };
  };

  const apply = () => {
    const rise = glide(span(T, 4.15, 5.2));
    for (let r = 0; r < regions.length; r++) { const l = liftAt(r, T); R.lift[r] = Math.abs(l - SHEET) < .004 ? SHEET + .004 : l; } /* a plate passes the sheet in one step: flush, they would flicker */
    /* how high the country stands above the sheet, in sheet pixels, for whatever rests on it */
    const ground = (-SHEET / K) * rise;
    const F = frame(key, T, ground);
    Object.assign(R.cam, { tx, tz, ty: 0, yaw: 0, pitch: F.view.pitch, dist: DIST / F.view.zoom, fov: 2 * Math.atan(Math.tan(FOV / 2) * tall / 820) });
    sheet.m = M4.trs(tx, SHEET - R.lift[regionOf(tx, tz)], tz, 0, 400 * K * 10, 1, 400 * K * 8);
    F.solids.forEach((s, i) => {
      const o = modules[i], b = buildings.find(q => q.module === i), done = b && T >= b.lock;
      const up = rise * (FY - SHEET) / K; /* lifted with its plinth */
      const at = place({ ...s, z: (s.z || 0) + up }, o, i);
      if (done) o.it.visible = false;
      const h = Math.max(0, (s.z || 0)) * K, size = Math.max(s.a > 1 ? s.T * 2 : s.L, 1) * K, wideness = s.a > 3 ? s.T * 2 * K : Math.max(s.T, 1) * K;
      o.blob.visible = o.it.visible && s.h > .5 && s.a < .5 && s.T > 10;
      o.blob.m = M4.trs(at.x, at.y - at.lift + .001 - h, at.z, s.rz * Math.PI / 180, size + .05, 1, wideness + .05);
      o.blob.ex = [.03, .3 * (.04 / (.04 + h)), 0, CONTACT];
      buildings.forEach(q => { if (q.module === i) q.pigment = o.it.tint; });
    });
    F.lines.forEach((s, i) => { lines[i] ||= pool(); const o = lines[i]; place({ ...s, z: s.z || 0 }, o, i); });
    for (let i = F.lines.length; i < lines.length; i++) lines[i].it.visible = false;
    for (const b of buildings) {
      const after = T - b.lock, on = after >= 0;
      b.it.visible = on; if (b.blob) b.blob.visible = on;
      if (!on) continue;
      /* contact, a small give and a knock back: the magnetic lock */
      const give = after < .26 ? Math.sin(after / .26 * Math.PI * 2) * (1 - after / .26) * .014 : 0;
      const m = b.m.slice(); m[13] = FY - give * .4; b.it.m = m; b.it.tint = b.pigment || b.it.tint;
      for (const j of [4, 5, 6]) m[j] *= 1 - give * 4;
    }
  };
  board.onFrame = apply;
  canvas.addEventListener('pointerdown', (e) => e.stopImmediatePropagation(), true);

  return {
    board, R, K, sheet, paper: PAPER,
    size(w, h) { wide = w; tall = h; R.resize(); },
    set(k, t) { key = k; T = t; R.invalidate(); },
    hold: () => R.hold(),
  };
}
