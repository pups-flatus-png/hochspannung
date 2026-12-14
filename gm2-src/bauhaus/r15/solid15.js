/* The intro's solids on the game's own board renderer (gl15.js): shared by the opening (intro15.js) and the Intro
   Studio. One solid (a bar
   that can bend) makes every module, rod and arc; each is a mesh in its own coordinates, so the game's ceramic grain
   and bevel highlights ride with it. */
import { M4 } from './gl.js';

const TAU = Math.PI * 2, N = 56, CAP = 2800;
export const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const rect = (w, h) => ({ L: w, T: h, a: 0, p: 0 });
export const arc = (r, w, a = TAU) => ({ L: a * r, T: w, a, p: 1 });
export const sector = (r, a = TAU) => ({ L: a * r / 2, T: r, a, p: 1 });

/* ---------- geometry ---------- */
/* s: {x, y, z, rz (degrees, counter-clockwise), L, T, a, p (0: x,y is the middle; 1: the centre of the curve), h, b (chamfer), c [r,g,b]} */
function solid(B, s) {
  const { L, T, a, p, h, c } = s;
  if (!(L > .05 && T > .05 && h > .05)) return;
  const curved = a > 1e-3, R = curved ? L / a : 0, sinc = curved ? Math.sin(a / 2) / (a / 2) : 1;
  const seg = curved ? Math.max(6, Math.ceil(N * a / TAU)) : 1;
  const rz = s.rz * Math.PI / 180, cz = Math.cos(rz), sz = Math.sin(rz);
  const off = curved ? p * R * sinc : 0;
  const ox = -sz * off, oy = cz * off; /* built around the piece's own origin, so its grain rides with it */
  const inner = curved ? R - T / 2 : 1e3;
  const b = Math.min(s.b ?? 1.8, T / 4, h / 2, L / 4), full = curved ? Math.min(1, Math.max(0, (a - 5.9) / .38)) : 0;
  const bi = b * Math.min(1, Math.max(0, inner / 8)), be = b * (1 - full);
  const z0 = 0, z1 = h, zb = z1 - b;
  /* point at u∈[0,1] along, side d (+1 outer, -1 inner), inset on that side; returns position and the outward normal */
  const at = (u, d, inset, z, L2 = L) => {
    let x, y, nx, ny;
    if (!curved) { x = (u - .5) * L2; y = d * (T / 2 - inset); nx = 0; ny = d; }
    else {
      const phi = (u - .5) * a * (L2 / L), rr = R + d * (T / 2 - inset);
      x = rr * Math.sin(phi); y = rr * Math.cos(phi) - R * sinc; nx = d * Math.sin(phi); ny = d * Math.cos(phi);
    }
    return { p: [ox + x * cz - y * sz, oy + x * sz + y * cz, z], n: [nx * cz - ny * sz, nx * sz + ny * cz] };
  };
  const quad = (p0, n0, p1, n1, p2, n2, p3, n3, k0 = 1, k1 = 1) => {
    B.tri(p0, n0, k0, p1, n1, k0, p2, n2, k1); B.tri(p0, n0, k0, p2, n2, k1, p3, n3, k1);
  };
  const up = [0, 0, 1], base = 1 - .2 * Math.min(1, h / 40); /* walls darken towards the ground */
  const Lt = L - 2 * be;
  for (let i = 0; i < seg; i++) {
    const u = i / seg, w = (i + 1) / seg;
    quad(at(u, -1, bi, z1, Lt).p, up, at(w, -1, bi, z1, Lt).p, up, at(w, 1, b, z1, Lt).p, up, at(u, 1, b, z1, Lt).p, up);
    for (const [d, ins] of [[1, b], [-1, bi]]) {
      const A = at(u, d, 0, zb), C = at(w, d, 0, zb), a0 = at(u, d, 0, z0), c0 = at(w, d, 0, z0), At = at(u, d, ins, z1, Lt), Ct = at(w, d, ins, z1, Lt);
      const nA = [A.n[0], A.n[1], 0], nC = [C.n[0], C.n[1], 0], mA = [A.n[0] * .7, A.n[1] * .7, .7], mC = [C.n[0] * .7, C.n[1] * .7, .7];
      quad(a0.p, nA, c0.p, nC, C.p, nC, A.p, nA, base, 1);
      quad(A.p, mA, C.p, mC, Ct.p, mC, At.p, mA);
    }
  }
  if (full < 1) for (const [u, dir] of [[0, -1], [1, 1]]) {
    const i0 = at(u, -1, 0, z0), o0 = at(u, 1, 0, z0), i1 = at(u, -1, 0, zb), o1 = at(u, 1, 0, zb), it = at(u, -1, bi, z1, Lt), ot = at(u, 1, b, z1, Lt);
    const phi = curved ? (u - .5) * a : 0, tx = dir * Math.cos(phi), ty = -dir * Math.sin(phi), e = [tx * cz - ty * sz, tx * sz + ty * cz, 0], m = [e[0] * .7, e[1] * .7, .7];
    quad(i0.p, e, o0.p, e, o1.p, e, i1.p, e, base, 1);
    quad(i1.p, m, o1.p, m, ot.p, m, it.p, m);
  }
}


/* a reusable mesh whose vertices are rewritten when its shape changes. Sheet units (x right, y up, z height) become
   board units (x, height, -y): a turn, not a mirror, so faces stay outward. Walls darken towards their foot, in the
   board's own baked-occlusion channel (negative emit) */
export function morphMesh(R, k) {
  const gl = R.gl, g = { pos: new Float32Array(CAP * 3), nrm: new Float32Array(CAP * 3), col: new Float32Array(CAP * 4), emit: new Float32Array(CAP) };
  for (let i = 0; i < CAP; i++) g.col.set([1, 1, 1, 1], i * 4); /* all tint: the instance gives the pigment */
  const mesh = R.mesh(g);
  gl.bindVertexArray(mesh.vao);
  const buffers = [0, 1, 3].map(i => gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING));
  gl.bindVertexArray(null); mesh.n = 0;
  let n = 0, height = 1, last = '';
  const vert = (p, nn, ao) => {
    g.pos[n * 3] = p[0] * k; g.pos[n * 3 + 1] = p[2] * k; g.pos[n * 3 + 2] = -p[1] * k;
    g.nrm[n * 3] = nn[0]; g.nrm[n * 3 + 1] = nn[2]; g.nrm[n * 3 + 2] = -nn[1];
    g.emit[n] = -ao; n++;
  };
  const B = { tri(a, na, ka, b, nb, kb, c, nc, kc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const out = (uy * vz - uz * vy) * (na[0] + nb[0] + nc[0]) + (uz * vx - ux * vz) * (na[1] + nb[1] + nc[1]) + (ux * vy - uy * vx) * (na[2] + nb[2] + nc[2]);
    const ao = (v) => v >= 1 ? 1 : .55 + (v - .8) * 1.6;
    vert(a, na, ao(ka)); if (out >= 0) { vert(b, nb, ao(kb)); vert(c, nc, ao(kc)); } else { vert(c, nc, ao(kc)); vert(b, nb, ao(kb)); }
  } };
  return {
    mesh,
    shape(s) {
      const key = `${s.L.toFixed(2)},${s.T.toFixed(2)},${s.a.toFixed(4)},${s.p.toFixed(3)},${s.h.toFixed(2)},${(s.b ?? 1.8).toFixed(2)},${s.rz.toFixed(2)}`;
      if (key === last) return false;
      last = key; n = 0; solid(B, { ...s, rz: 0 });
      mesh.n = n;
      [g.pos, g.nrm, g.emit].forEach((a, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a, 0, n * (i === 2 ? 1 : 3)); });
      return true;
    },
    /* a turned piece: only the matrix changes */
    matrix: (x, y, z, rzDeg) => M4.trs(x, y, z, rzDeg * Math.PI / 180),
  };
}
