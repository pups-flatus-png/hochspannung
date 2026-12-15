/* The three concepts. Each is build(film) → parts, and frame(t, parts, film) → camera, a pure function of t (seconds).
   After `ignite` the shared finale runs (film.js). x right, y down, z towards the viewer, in sheet px from the symbol. */
import { C, U, TAU, E, go, span, lerp, mix, clamp, rect, sector, arc, symbol, lit, cell, LOGO, ROUTE } from './film.js';

const PI = Math.PI;
/* a camera path: keys [time, value], eased from key to key */
const path = (t, keys, ease = E.io) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], ease(span(t, keys[i - 1][0], keys[i][0])));
  return keys[keys.length - 1][1];
};
const HERO = 5.4 * U;

/* ───────────── A · Fold Line ───────────── */
const WALL = 1.55 * U, THICK = LOGO.bar;
const SEG = Array.from({ length: 8 }, (_, k) => {
  const [ax, ay] = cell(k), [bx, by] = cell(k + 1), mx = (ax + bx) / 2, my = (ay + by) / 2;
  let nx = ax === bx ? Math.sign(mx) : 0, ny = ay === by ? Math.sign(my) : 0;
  if (!nx && !ny) ny = 1; /* the last stroke runs into the middle: it opens downwards */
  return { a: [ax, ay], b: [bx, by], mx, my, len: Math.hypot(bx - ax, by - ay) + THICK, out: Math.atan2(nx, ny), col: [C.red, C.yellow, C.blue, C.ivory, C.red, C.blue, C.yellow, C.ivory][k] };
});

export const foldLine = {
  id: 'fold', name: 'Fold Line', ignite: 6.1, end: 11, pull: [.55, 2.8], wave: 'graph',
  build(f) {
    return {
      walls: SEG.map(() => ({ body: f.solid(), face: f.solid() })), lines: SEG.map(() => f.ribbon(C.ink)), lead: f.ribbon(C.ink),
      box: Array.from({ length: 5 }, () => f.solid()), wheel: f.solid(), sym: symbol(f),
    };
  },
  frame(t, p, f) {
    const M = f.M;
    /* a drawn line arrives first: it says where to look */
    f.line(p.lead, [cell(0)[0] + 3.6 * U, cell(0)[1]], cell(0), span(t, .42, .8), E.out(span(t, 0, .4)), 1.6);
    SEG.forEach((s, k) => {
      const a = .34 + k * .2, up = 2.5 + k * .17;
      f.line(p.lines[k], s.a, s.b, 0, t < up ? go(t, a, .2) : 0, 1.6);
      const open = go(t, a + .14, .42, E.out), fold = go(t, up, .46, E.snap), sink = go(t, 4.7 + k * .03, .5);
      if (open <= 0 || t > 5.5) return;
      const H = lerp(lerp(2, WALL, open), 10, sink), th = (fold < .5 ? lerp(3, THICK, fold * 2) : THICK) + k * .45; /* never coplanar with a neighbour */
      const base = M.chain(M.at(s.mx, s.my), M.spin(s.out), M.nod(fold * PI / 2), M.move(0, H / 2, -th / 2));
      const wide = s.len - (THICK + 1) * (1 - fold); /* butted while flat; they only lap at the corners once folded into strokes */
      p.walls[k].body.set({ ...rect(wide, H), h: th, b: 1.4 }, base, C.ink);
      if (sink < .7) p.walls[k].face.set({ ...rect(wide - 3, H - 3), h: 1.6, b: .5 }, M.chain(base, M.move(0, 0, th)), mix(s.col, C.ink, sink));
    });
    /* the plant folds itself up from a flat net: base and four flaps */
    if (t > 4.45 && t < 5.55) {
      const s = LOGO.plant, grow = go(t, 4.45, .25, E.out);
      p.box[4].set({ ...rect(s * grow, s * grow), h: 2.5 }, M.at(0, 0), C.red);
      for (let i = 0; i < 4; i++) {
        const fold = go(t, 4.75 + i * .09, .32, E.snap);
        p.box[i].set({ ...rect(s * grow, (i < 2 ? 30 : 30) * grow), h: 2.5 }, M.chain(M.at(0, 0), M.spin(i * PI / 2), M.move(0, s / 2), M.nod(fold * PI / 2), M.move(0, 15 * grow)), C.red);
      }
    }
    /* the sun is drawn as a turning arc that closes into a disc */
    const sweep = go(t, 4.95, .55);
    if (sweep > 0 && t < 5.55) p.wheel.set({ ...arc(LOGO.sun / 2, LOGO.sun, lerp(.15, TAU, sweep)), h: 14 }, M.chain(M.at(...cell(0)), M.spin(t * 9)), C.yellow);
    p.sym.draw((kind, k) => {
      if (kind === 'bar') return t > 5.5 ? lit(t, this.ignite, k, C.ink) : null;
      if (kind === 'node') { const g = go(t, 4.7 + k * .075, .28, E.snap); return g > 0 ? { h: 17 * g, ...lit(t, this.ignite, k, C.ink) } : null; }
      if (kind === 'plant') return t > 5.55 ? { ...lit(t, this.ignite, 8, C.red), s: 1 + .08 * Math.sin(PI * span(t, 5.55, 5.8)) } : null;
      return t > 5.55 ? { z: 26 * (1 - go(t, 5.55, .35, E.snap)) } : null;
    });
    /* camera: flat and close on the drawing, then down among the walls, then up to read them */
    const i = clamp((t - .34) / .2 / 7) * 7, j = clamp((t - 2.5) / .17 / 7) * 7;
    const along = (u) => { const a = SEG[Math.floor(u)], b = SEG[Math.min(7, Math.floor(u) + 1)], q = u % 1; return [lerp(a.mx, b.mx, q), lerp(a.my, b.my, q)]; };
    const d = along(i), w = along(j), dive = go(t, 2.0, .7), rise = go(t, 3.85, 1.25);
    return {
      x: lerp(lerp(d[0] * .6, w[0] * .8, dive), 0, rise), y: lerp(lerp(d[1] * .6, w[1] * .8, dive), 0, rise),
      h: path(t, [[0, 2.6 * U], [1.9, 5.6 * U], [2.7, 3.1 * U], [3.85, 3.6 * U], [5.1, HERO], [6.6, HERO * .9]]),
      pitch: path(t, [[0, 1.52], [2.0, 1.45], [2.75, .6], [3.85, .66], [5.1, 1.42]]),
      yaw: path(t, [[0, 0], [2.0, 0], [2.75, .5], [3.85, -.42], [5.1, 0]]),
    };
  },
};

/* ───────────── B · Generator ───────────── */
export const generator = {
  id: 'generator', name: 'Generator', ignite: 6.9, end: 11.8, pull: [.45, 2.7], wave: 'radial',
  build(f) {
    return {
      shell: [f.solid(), f.solid()], ring: f.solid(), inner: f.solid(), hub: f.solid(), cap: f.solid(), blades: [0, 1, 2].map(() => f.solid()),
      spokes: Array.from({ length: 8 }, () => f.solid()), cube: f.solid(), faces: Array.from({ length: 5 }, () => f.solid()), waves: [0, 1, 2].map(() => f.solid()), sym: symbol(f),
    };
  },
  frame(t, p, f) {
    const M = f.M, R = 2.7 * U;
    /* a monumental disc rolls into a frame too small for it */
    const roll = go(t, 0, 1.05, E.out), open = go(t, 1.0, .85);
    if (t < 2.3) {
      for (let i = 0; i < 2; i++) {
        const side = i ? -1 : 1;
        p.shell[i].set({ ...arc(R / 2, R, PI), h: .75 * U }, M.chain(M.at((1 - roll) * 6 * U + side * open * 1.8 * U, 0, open * 1.3 * U), M.spin(side * open * .5 - (1 - roll) * 1.6 + PI / 2 * side), M.nod(side * open * .9)), C.yellow);
      }
    }
    /* behind it: a black housing, a blue drum, three blades */
    const built = go(t, .9, .5, E.out), undo = go(t, 3.55, .7);
    if (built > 0 && undo < 1) {
      p.ring.set({ ...arc(R * 1.02, .34 * U, TAU * (1 - undo) + .001), h: .62 * U * (1 - undo * .8) }, M.chain(M.at(0, 0), M.spin(t * .6)), C.ink);
      p.inner.set({ ...sector(R * .86 * built * (1 - undo)), h: .2 * U }, M.at(0, 0), C.blue);
    }
    const spin = t < 1.6 ? 0 : 1.15 * (t - 1.6) ** 2, fan = go(t, 1.5, .55, E.out) * (1 - go(t, 3.5, .55)), pitch = .5 * go(t, 2.0, .7);
    if (fan > 0) {
      p.hub.set({ ...sector(.55 * U), h: (.5 + 1.5 * go(t, 1.7, .8)) * U * fan }, M.at(0, 0), C.ink);
      p.cap.set({ ...sector(.3 * U), h: .35 * U }, M.at(0, 0, (.5 + 1.5 * go(t, 1.7, .8)) * U * fan), C.red);
      p.blades.forEach((b, i) => {
        const a = spin + i * TAU / 3;
        b.set({ ...arc(1.35 * U, 1.7 * U * fan, 1.25), h: .16 * U }, M.chain(M.at(0, 0, (.45 + 1.0 * go(t, 1.9, .8)) * U), M.spin(a), M.nod(pitch)), [C.ivory, C.ink, C.red][i]);
      });
    }
    /* the turning ring breaks into eight curved bars that straighten and march into the symbol's strokes */
    p.spokes.forEach((s, k) => {
      const born = go(t, 3.45, .4), m = go(t, 4.0 + k * .07, .75);
      if (born <= 0 || t > 5.95) return;
      const a0 = k / 8 * TAU + (t - 3.45) * 1.6, [ax, ay] = cell(k), [bx, by] = cell(k + 1), len = Math.hypot(bx - ax, by - ay) + LOGO.bar;
      const curve = lerp(TAU / 8 * .86, 0, E.io(m)), radius = 2.4 * U, L = lerp(radius * TAU / 8 * .86, len, m);
      const x = lerp(Math.sin(a0) * -radius, (ax + bx) / 2, m), y = lerp(Math.cos(a0) * -radius, (ay + by) / 2, m);
      const turn = lerp(a0, ax === bx ? PI / 2 : 0, m);
      s.set({ L, T: lerp(.32 * U, LOGO.bar, m) * born, a: curve, p: 0, h: lerp(.4 * U, 10, m) }, M.chain(M.at(x, y, (1 - m) * .9 * U + Math.sin(PI * m) * U), M.spin(turn)), mix(C.ink, C.ink, m));
    });
    /* a black cube comes at the lens, takes the whole frame, and opens into the symbol's inside */
    const come = go(t, 4.45, .75, E.io), side = lerp(1.2, 5.6, come) * U;
    if (t > 4.45 && t < 5.45) p.cube.set({ ...rect(side, side), h: lerp(side, 6, go(t, 5.15, .3)), b: 3 },
      M.chain(M.at(lerp(2 * U, 0, come), lerp(7 * U, 0, come), lerp(0, .5 * U, come)), M.spin((1 - come) * 1.3), M.nod((1 - come) * .7)), C.ink);
    if (t >= 5.45 && t < 6.45) p.faces.forEach((face, i) => {
      const s = 1.87 * U, away = go(t, 5.55 + i * .05, .6), lift = i < 4 ? go(t, 5.45, .4, E.out) : 0;
      if (i === 4) { const k = 1 - go(t, 5.45, .55); if (k > 0) face.set({ ...rect(s * k, s * k), h: 6 }, M.at(0, 0), C.ink); return; }
      face.set({ ...rect(s * (1 - away), s * (1 - away)), h: 6 }, M.chain(M.at(0, 0, 8), M.spin(i * PI / 2), M.move(0, s / 2 + away * 1.3 * U), M.nod(Math.sin(PI * lift) * .9)), mix(C.ink, C.blue, away));
    });
    /* contact: the sun comes down with its whole weight */
    const fall = go(t, 6.25, .65, E.in);
    p.sym.draw((kind, k) => {
      if (kind === 'bar') return t > 5.95 ? lit(t, this.ignite, k, C.ink) : null;
      if (kind === 'node') { const g = go(t, 5.75 + k * .06, .3, E.snap); return g > 0 ? { z: (1 - g) * U, h: 17, ...lit(t, this.ignite, k, C.ink) } : null; }
      if (kind === 'plant') { const g = go(t, 5.4, .45, E.snap); return g > 0 ? { h: 30 * g, ...lit(t, this.ignite, 8, C.red) } : null; }
      return t > 6.25 ? { z: (1 - fall) * 4.5 * U, s: 1 + .1 * Math.sin(PI * span(t, 6.9, 7.15)) } : null;
    });
    /* the energy is a change of the floor itself: round plates step up as the wave passes */
    p.waves.forEach((w, i) => {
      const q = span(t, this.ignite + i * .2, this.ignite + i * .2 + 1.8);
      if (q <= 0 || q >= 1) return;
      w.set({ ...arc(1.6 * U + E.io(q) * (5 + i) * U, .45 * U, TAU - .001), h: Math.max(.2, .9 * U * Math.sin(PI * q) * (1 - q)) }, M.at(0, 0), mix(C.ivory, C.paper, q));
    });
    return {
      x: path(t, [[0, 2.6 * U], [1.1, .9 * U], [2.0, 0]]), y: path(t, [[0, -.5 * U], [1.1, 0], [2.0, 0]]),
      h: path(t, [[0, 4.4 * U], [1.0, 4.9 * U], [2.1, 6.2 * U], [3.0, 5.0 * U], [3.6, 6.4 * U], [4.6, 6.6 * U], [5.4, 5.2 * U], [6.9, HERO]]),
      pitch: path(t, [[0, 1.12], [1.0, 1.25], [2.3, .82], [3.4, .95], [4.3, 1.45], [6.3, 1.45], [6.9, 1.2]]),
      yaw: path(t, [[0, -.25], [1.6, 0], [2.6, -.34], [3.6, .28], [4.4, 0]]),
    };
  },
};

/* ───────────── C · Interlock ───────────── */
const TILE = U / 2, NX = 12, NY = 8;
/* the composition: a few large masses of one colour and height each [i, j, wide, deep, colour, height in U]; the rest stays paper */
const BLOCKS = [[-9, 0, 5, 4, C.red, 1.5], [-4, 1, 2, 3, C.ink, .8], [-1, 5, 6, 2, C.yellow, .55], [1, 0, 4, 3, C.blue, 2.1], [7, 0, 2, 5, C.ivory, 1.1],
  [7, -7, 5, 3, C.red, .9], [1, -7, 3, 2, C.ink, 1.4], [3, -3, 2, 2, C.yellow, .7], [-9, -7, 4, 4, C.blue, .9], [-2, -3, 2, 2, C.ivory, .45], [10, 2, 3, 3, C.ink, .6], [-12, 2, 2, 5, C.yellow, 1.0]];
const FIELD = []; for (let j = -NY; j <= NY; j++) for (let i = -NX; i <= NX; i++) {
  const b = BLOCKS.find(([x, y, w, d]) => i >= x && i < x + w && j >= y && j < y + d);
  FIELD.push({ i, j, x: i * TILE, y: j * TILE, col: b ? b[4] : C.paper, tall: b ? b[5] * U * .72 : 1.5 });
}
/* the guide disc's way through the field: in from the left, up, and back along the top */
const WAY = [[-7, 3], [6, 3], [6, -4], [-4, -4]].map(([i, j]) => [i * TILE, j * TILE]);
const WLEN = WAY.slice(1).map((p, i) => Math.hypot(p[0] - WAY[i][0], p[1] - WAY[i][1])), WTOT = WLEN.reduce((a, b) => a + b, 0);
const onWay = (s) => { let d = s * WTOT; for (let i = 0; i < WLEN.length; i++) { if (d <= WLEN[i] || i === WLEN.length - 1) { const q = Math.min(1, d / WLEN[i]); return [lerp(WAY[i][0], WAY[i + 1][0], q), lerp(WAY[i][1], WAY[i + 1][1], q)]; } d -= WLEN[i]; } };
/* how far along the way the disc is when it passes closest to a tile */
FIELD.forEach(q => { let best = 1e9, at = 0; for (let s = 0; s <= 1; s += .004) { const [x, y] = onWay(s), d = Math.hypot(x - q.x, y - q.y); if (d < best) { best = d; at = s; } } q.near = best; q.pass = at; });
const DISC = (t) => span(t, 0, 2.7);
const passTime = (s) => .1 + s * 2.6;

export const interlock = {
  id: 'interlock', name: 'Interlock', ignite: 6.0, end: 10.9, pull: [.45, 2.7], wave: 'radial', dof: 0,
  build(f) {
    return {
      tiles: f.many(FIELD.length, { ...rect(TILE - 1.2, TILE - 1.2), h: 1, b: .08 }),
      quads: Array.from({ length: 8 }, () => f.solid()), disc: f.solid(), stripe: f.solid(), sym: symbol(f),
    };
  },
  frame(t, p, f) {
    const M = f.M;
    FIELD.forEach((q, n) => {
      const due = passTime(q.pass) + q.near / (14 * U), rise = go(t, due, .38, E.snap), flipIn = go(t, due - .08, .3), d = Math.hypot(q.x, q.y);
      /* first wave: the city sinks back and every tile turns over to its black side */
      const [ex, ey] = WAY[WAY.length - 1], a = 2.85 + Math.hypot(q.x - ex, q.y - ey) / (13 * U), sink = go(t, a - .25, .3), turn = go(t, a, .42);
      /* second wave, from the middle: the tiles turn back, to paper, and lie down */
      const b = 3.85 + d / (9 * U), back = go(t, b, .42), gone = go(t, b + .35, .45);
      /* the ignition runs out as a ring of tiles standing up for an instant */
      const r = (t - this.ignite - .05) * 420, pulse = t > this.ignite ? Math.max(0, 1 - Math.abs(d - r) / (1.1 * U)) * Math.max(0, 1 - (t - this.ignite) / 1.3) : 0;
      let h = Math.max(1, lerp(1, q.tall, rise) * (1 - sink) + sink), col = turn > .5 ? C.ink : flipIn > .5 ? q.col : C.paper;
      let size = 1 - gone, flip = (q.col === C.paper ? 0 : flipIn * PI) + turn * PI + back * PI;
      if (back > .5) col = C.paper;
      if (pulse > 0) { size = Math.max(size, pulse); h = 1 + pulse * .6 * U; col = mix(C.paper, C.yellow, pulse * pulse); flip = 0; }
      if (size <= .01) return;
      p.tiles[n].set(M.chain(M.at(q.x, q.y, Math.abs(Math.sin(flip)) * TILE * .55), M.nod(flip % PI), M.size(size, h, size)), col);
    });
    /* quarter circles lie in the poster as counterweight, and lift away with it */
    p.quads.forEach((s, i) => {
      const q = [[-6, -2, 0], [3, 6, 1], [-3, 6, 2], [9, -2, 3], [-9, 5, 1], [0, -5, 2], [10, 6, 0], [-1, 1, 3]][i], k = go(t, .55 + i * .14, .35, E.out) * (1 - go(t, 2.6 + i * .05, .4));
      if (k > 0) s.set({ ...arc(TILE, TILE * 2 * k, PI / 2), h: 3 + go(t, passTime(.4) + i * .12, .4, E.snap) * .5 * U }, M.chain(M.at(q[0] * TILE, q[1] * TILE, 2), M.spin(q[2] * PI / 2 + t * (i % 2 ? .35 : -.35))), [C.blue, C.red, C.ink, C.yellow][i % 4]);
    });
    /* the disc that drives it all is the symbol's sun: it crosses the field, waits, and at the end seats into its corner */
    const home = go(t, 5.15, .85, E.io), drop = go(t, 5.55, .45, E.in), [wx, wy] = onWay(E.io(DISC(t)) * .35 + DISC(t) * .65), [sx, sy] = cell(0);
    if (t < 6.0) {
      const x = lerp(wx, sx, home), y = lerp(wy, sy, home), r = lerp(.62 * U, LOGO.ring, home);
      const z = lerp((2.2 * U) * go(t, 0, .3), 1.1 * U, go(t, 2.7, .5)) * (1 - drop) + drop * 1.5;
      p.disc.set({ ...sector(r), h: 14 }, M.at(x, y, z), C.yellow);
      p.stripe.set({ ...rect(r * 1.5, 3), h: 2 }, M.chain(M.at(x, y, z + 14), M.spin(-DISC(t) * 34 * (1 - home))), C.ink);
    }
    p.sym.draw((kind, k) => {
      if (kind === 'bar') { const g = go(t, 4.35 + k * .09, .3, E.out); return g > 0 ? { grow: g, ...lit(t, this.ignite, k, C.ink) } : null; }
      if (kind === 'node') { const g = go(t, 4.45 + k * .09, .3, E.snap); return g > 0 ? { h: 17 * g, ...lit(t, this.ignite, k, C.ink) } : null; }
      if (kind === 'plant') { const g = go(t, 5.05, .45, E.snap); return g > 0 ? { h: 30 * g, ...lit(t, this.ignite, 8, C.red) } : null; }
      return t >= 6.0 ? { s: 1 + .14 * Math.sin(PI * span(t, 6.0, 6.3)) } : null;
    });
    const lead = onWay(clamp(DISC(t) + .03)), follow = go(t, .5, .8) * (1 - go(t, 2.6, .9));
    return {
      x: lead[0] * .55 * follow, y: lead[1] * .55 * follow,
      h: path(t, [[0, 5.4 * U], [.6, 5.4 * U], [1.5, 3.7 * U], [2.5, 4.4 * U], [3.4, 6.2 * U], [4.3, 6.2 * U], [5.4, HERO], [6.5, HERO * .92]]),
      pitch: path(t, [[0, 1.52], [.55, 1.52], [1.35, .72], [2.45, .8], [3.3, 1.5], [5.3, 1.5], [6.0, 1.18]]),
      yaw: path(t, [[0, 0], [.6, 0], [1.4, -.3], [2.4, .3], [3.3, 0]]),
    };
  },
};

export const CONCEPTS = [foldLine, generator, interlock];
