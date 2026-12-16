/* helpers for describing a concept frame as boxes. y up, units roughly metres of a table-top object. */
const lin = (h) => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
export const C = { red: lin('#D7301F'), blue: lin('#1E4D9F'), yellow: lin('#F1BE00'), black: lin('#1D1D1F'), ivory: lin('#E6E1D5'), paper: lin('#EEEDE8'), stone: lin('#B3AD9F'), slate: lin('#2A2B2D'), steel: lin('#9A9B9C'), night: lin('#141517') };
export const Q1 = [0, 0, 0, 1];
export const axis = (x, y, z, deg) => { const a = deg * Math.PI / 360, s = Math.sin(a); return [x * s, y * s, z * s, Math.cos(a)]; };
export const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const rot = (q, v) => { const [x, y, z, w] = q, c = [y * v[2] - z * v[1] + w * v[0], z * v[0] - x * v[2] + w * v[1], x * v[1] - y * v[0] + w * v[2]];
  return [v[0] + 2 * (y * c[2] - z * c[1]), v[1] + 2 * (z * c[0] - x * c[2]), v[2] + 2 * (x * c[1] - y * c[0])]; };
export const add = (a, b) => a.map((v, i) => v + b[i]);
export function builder() {
  const boxes = [];
  const box = (p, h, col, o = {}) => { boxes.push({ p, h, col, q: Q1, ...o }); };
  return { boxes, box,
    /* a floor of square slabs with hairline joints, one cell left out */
    floor(n, col, skip = () => false, t = .06, gap = .006) {
      box([0, -t - .5, 0], [40, .5, 40], col.map(v => v * .35), { bevel: 0 });
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (!skip(i, j)) box([i, -t / 2, j], [.5 - gap, t / 2, .5 - gap], col, { bevel: .01 });
    } };
}
