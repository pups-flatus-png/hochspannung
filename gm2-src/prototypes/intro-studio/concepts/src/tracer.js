/* Offline path tracer for the Intro 04 concept stills: oriented boxes with a bevelled shading normal, one sun disc,
   a sky, emissive inlays. Runs in headless Chrome through render.mjs; nothing here ships in the game. */
const TEX = 512, G = 12; /* texels per row; boxes per bounding group */
const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uB, uG, uAcc; uniform int uNG, uFrame; uniform vec2 uRes;
uniform vec3 uEye, uFwd, uRight, uUp; uniform vec4 uLens; /* tan half fov, aperture, focus, - */
uniform vec3 uSunDir, uSunCol, uSkyTop, uSkyLow, uBg; uniform float uSunR;
out vec4 o;
uint S;
float rnd(){ S = S * 747796405u + 2891336453u; uint w = ((S >> ((S >> 28u) + 4u)) ^ S) * 277803737u; return float((w >> 22u) ^ w) / 4294967295.; }
vec4 T(sampler2D s, int i){ return texelFetch(s, ivec2(i % ${TEX}, i / ${TEX}), 0); }
vec3 qrot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
struct Hit { float t; int id; };
Hit trace(vec3 ro, vec3 rd, bool any_){
  Hit h = Hit(1e9, -1); vec3 inv = 1. / rd;
  for (int g = 0; g < uNG; g++) {
    vec3 a = (T(uG, g * 2).xyz - ro) * inv, b = (T(uG, g * 2 + 1).xyz - ro) * inv;
    vec3 mn = min(a, b), mx = max(a, b);
    float n = max(max(mn.x, mn.y), mn.z), f = min(min(mx.x, mx.y), mx.z);
    if (f < max(n, 0.) || n > h.t) continue;
    for (int k = 0; k < ${G}; k++) {
      int id = g * ${G} + k; vec4 c = T(uB, id * 6), e = T(uB, id * 6 + 1);
      if (e.x <= 0.) continue;
      vec4 q = T(uB, id * 6 + 2); vec4 qi = vec4(-q.xyz, q.w);
      vec3 lo = qrot(qi, ro - c.xyz), ld = qrot(qi, rd), li = 1. / ld;
      vec3 p = (-e.xyz - lo) * li, r = (e.xyz - lo) * li, m0 = min(p, r), m1 = max(p, r);
      float t0 = max(max(m0.x, m0.y), m0.z), t1 = min(min(m1.x, m1.y), m1.z);
      if (t1 < t0 || t0 < 1e-4 || t0 >= h.t) continue;
      h = Hit(t0, id); if (any_) return h;
    }
  }
  return h;
}
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  float n = dot(i, vec3(1., 57., 113.));
  #define H(k) fract(sin(n + k) * 43758.5453)
  return mix(mix(mix(H(0.), H(1.), f.x), mix(H(57.), H(58.), f.x), f.y), mix(mix(H(113.), H(114.), f.x), mix(H(170.), H(171.), f.x), f.y), f.z); }
vec3 sky(vec3 d){ return mix(uSkyLow, uSkyTop, smoothstep(-.1, .8, d.y)); }
vec3 cosDir(vec3 n){ float a = rnd() * 6.2831853, z = rnd() * 2. - 1.; return normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z)); }
void main(){
  ivec2 px = ivec2(gl_FragCoord.xy);
  S = uint(px.x) * 1973u + uint(px.y) * 9277u + uint(uFrame) * 26699u + 1u;
  vec2 uv = (gl_FragCoord.xy + vec2(rnd(), rnd()) - .5 * uRes - .5) / (.5 * uRes.y);
  vec3 rd = normalize(uFwd + (uRight * uv.x + uUp * uv.y) * uLens.x), ro = uEye;
  if (uLens.y > 0.) { vec3 fp = ro + rd * (uLens.z / dot(rd, uFwd)); float a = rnd() * 6.2831853, r = sqrt(rnd()) * uLens.y;
    ro += (uRight * cos(a) + uUp * sin(a)) * r; rd = normalize(fp - ro); }
  vec3 L = vec3(0), thr = vec3(1);
  for (int bounce = 0; bounce < 5; bounce++) {
    Hit h = trace(ro, rd, false);
    if (h.id < 0) { L += thr * (bounce == 0 ? uBg : sky(rd)); break; }
    int id = h.id; vec4 c = T(uB, id * 6), e = T(uB, id * 6 + 1), q = T(uB, id * 6 + 2), A = T(uB, id * 6 + 3), B = T(uB, id * 6 + 4);
    vec3 P = ro + rd * h.t, l = qrot(vec4(-q.xyz, q.w), P - c.xyz);
    vec3 face = abs(l) / e.xyz; vec3 fn = step(face.yzx, face) * step(face.zxy, face) * sign(l);
    vec3 ng = qrot(q, fn);
    float bev = min(e.w, min(e.x, min(e.y, e.z)));
    vec3 ln = bev > 0. ? normalize(l - clamp(l, -(e.xyz - bev), e.xyz - bev)) : fn;
    vec3 n = qrot(q, ln); if (dot(n, -rd) < .02) n = ng;
    float kind = floor(c.w), rough = fract(c.w);
    vec3 alb = fn.y > .5 ? B.rgb : fn.y < -.5 ? T(uB, id * 6 + 5).rgb : A.rgb;
    if (A.w > 0.) { L += thr * vec3(1., .39, .022) * A.w; if (B.w < .5) break; }
    alb *= .90 + .2 * vn(P * 38.) * (.6 + .8 * vn(P * 7.));
    vec3 org = P + ng * 2e-4;
    if (kind > .5) { /* brushed steel */
      vec3 r = reflect(rd, n); r = normalize(mix(r, cosDir(n), rough)); if (dot(r, ng) < 0.) r = reflect(r, ng);
      thr *= alb; ro = org; rd = r; continue; }
    vec3 t1 = normalize(cross(uSunDir, vec3(.3, .9, .4))), t2 = cross(uSunDir, t1);
    float a = rnd() * 6.2831853, rr = sqrt(rnd()) * uSunR;
    vec3 sd = normalize(uSunDir + (t1 * cos(a) + t2 * sin(a)) * rr);
    float nd = dot(n, sd);
    if (nd > 0. && dot(ng, sd) > 0. && trace(org, sd, true).id < 0) L += thr * alb * uSunCol * nd;
    thr *= alb; ro = org; rd = cosDir(n); if (dot(rd, ng) < 0.) rd = reflect(rd, ng);
  }
  if (any(isnan(L))) L = vec3(0);
  o = texelFetch(uAcc, px, 0) + vec4(min(L, vec3(14)), 1);
}`;
const POST = `#version 300 es
precision highp float; uniform sampler2D uAcc; uniform vec2 uRes; uniform float uExp; out vec4 o;
vec3 at(vec2 p){ vec4 s = texture(uAcc, p / uRes); return s.rgb / s.a; }
void main(){
  vec2 p = gl_FragCoord.xy; vec3 x = at(p);
  /* a tight halation round the inlays only: light on film, not bloom */
  vec3 b = vec3(0); for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + .5) * uRes.y / 520.;
    b += max(at(p + vec2(cos(a), sin(a)) * r) - 1.6, 0.); }
  x += b / 24. * .10;
  x *= uExp; x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14);
  vec2 q = p / uRes - .5; x *= 1. - .38 * dot(q, q);
  x = pow(clamp(x, 0., 1.), vec3(1. / 2.2));
  x += (fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .018;
  o = vec4(x, 1);
}`;
/* One tracer per canvas. frame(sceneAt, spp, slices): sceneAt(u) is called with u in 0..1 across the shutter, so moving bodies blur. */
export function createTracer(canvas, W, H) {
  canvas.width = W; canvas.height = H;
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  const prog = (fs) => { const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const main = prog(FS), post = prog(POST), u = (n) => gl.getUniformLocation(main, n);
  const mk = (unit) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
  const texB = mk(0), texG = mk(1);
  const fill = (t, unit, data) => { const rows = Math.max(1, Math.ceil(data.length / 4 / TEX)), full = new Float32Array(rows * TEX * 4); full.set(data);
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TEX, rows, 0, gl.RGBA, gl.FLOAT, full); };
  const acc = [0, 1].map(() => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; });
  const norm = (v) => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const load = (scene) => {
    /* group boxes spatially so each bounding box stays tight; big ones (floors) on their own */
    const big = scene.boxes.filter(b => Math.max(...b.h) > 8), small = scene.boxes.filter(b => Math.max(...b.h) <= 8);
    const split = (list) => { if (list.length <= G) return [list];
      const ext = [0, 1, 2].map(i => Math.max(...list.map(b => b.p[i])) - Math.min(...list.map(b => b.p[i]))), ax = ext.indexOf(Math.max(...ext));
      list.sort((a, b) => a.p[ax] - b.p[ax]); const m = Math.ceil(list.length / 2 / G) * G; return [...split(list.slice(0, m)), ...split(list.slice(m))]; };
    const groups = [...big.map(b => [b]), ...(small.length ? split(small) : [])];
    const B = new Float32Array(groups.length * G * 24), GB = new Float32Array(groups.length * 8);
    groups.forEach((g, gi) => {
      const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      g.forEach((b, k) => {
        B.set([...b.p, (b.metal ? 1 : 0) + Math.min(.99, b.rough ?? 0), ...b.h, b.bevel ?? .012, ...b.q, ...b.col, b.emit ?? 0, ...(b.top ?? b.col), 0, ...(b.bot ?? b.col), 0], (gi * G + k) * 24);
        for (let s = 0; s < 8; s++) { const v = [s & 1 ? 1 : -1, s & 2 ? 1 : -1, s & 4 ? 1 : -1].map((x, i) => x * b.h[i]);
          const [x, y, z, w] = b.q, c = [y * v[2] - z * v[1] + w * v[0], z * v[0] - x * v[2] + w * v[1], x * v[1] - y * v[0] + w * v[2]];
          const r = [v[0] + 2 * (y * c[2] - z * c[1]), v[1] + 2 * (z * c[0] - x * c[2]), v[2] + 2 * (x * c[1] - y * c[0])];
          for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], b.p[i] + r[i] - 1e-3); mx[i] = Math.max(mx[i], b.p[i] + r[i] + 1e-3); } }
      });
      GB.set([...mn, 0, ...mx, 0], gi * 8);
    });
    fill(texB, 0, B); fill(texG, 1, GB);
    const c = scene.cam, fwd = norm(c.at.map((v, i) => v - c.eye[i])), right = norm(cross(fwd, c.up ?? [0, 1, 0])), up = cross(right, fwd);
    gl.uniform1i(u('uNG'), groups.length);
    gl.uniform3fv(u('uEye'), c.eye); gl.uniform3fv(u('uFwd'), fwd); gl.uniform3fv(u('uRight'), right); gl.uniform3fv(u('uUp'), up);
    gl.uniform4f(u('uLens'), Math.tan(c.fov * Math.PI / 360), c.aperture ?? 0, c.focus ?? Math.hypot(...c.at.map((v, i) => v - c.eye[i])), 0);
    gl.uniform3fv(u('uSunDir'), norm(scene.sun.dir)); gl.uniform3fv(u('uSunCol'), scene.sun.col); gl.uniform1f(u('uSunR'), scene.sun.size);
    gl.uniform3fv(u('uSkyTop'), scene.sky[0]); gl.uniform3fv(u('uSkyLow'), scene.sky[1]); gl.uniform3fv(u('uBg'), scene.bg);
    return scene;
  };
  return { async frame(sceneAt, spp, slices = 1) {
    gl.useProgram(main);
    gl.uniform1i(u('uB'), 0); gl.uniform1i(u('uG'), 1); gl.uniform1i(u('uAcc'), 2); gl.uniform2f(u('uRes'), W, H);
    gl.viewport(0, 0, W, H);
    for (const a of acc) { gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); }
    gl.enable(gl.SCISSOR_TEST);
    const T = 480; let cur = 0, scene, per = Math.ceil(spp / slices);
    for (let s = 0; s < per * slices; s++) {
      if (s % per === 0) scene = load(sceneAt((s / per + .5) / slices));
      gl.uniform1i(u('uFrame'), s);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, acc[cur].t);
      gl.bindFramebuffer(gl.FRAMEBUFFER, acc[1 - cur].f);
      for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) { gl.scissor(x, y, T, T); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }
      cur = 1 - cur;
      if (s % 16 === 15) await new Promise(r => setTimeout(r));
    }
    gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(post);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, acc[cur].t);
    gl.uniform1i(gl.getUniformLocation(post, 'uAcc'), 2); gl.uniform2f(gl.getUniformLocation(post, 'uRes'), W, H); gl.uniform1f(gl.getUniformLocation(post, 'uExp'), scene.exposure ?? 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  } };
}
export async function render(canvas, scene, W, H, spp) { await createTracer(canvas, W, H).frame(() => scene, spp); }
