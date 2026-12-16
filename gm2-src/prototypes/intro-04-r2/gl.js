/* Intro 04 round 2 renderer: instanced rounded boxes (a box whose fillet equals its half size is a sphere; two clip planes
   make it a bowl), a floor that carries the grid light, additive light streams, and a small HDR pass (bloom, vignette, grain).
   World: y up, x right, z down the sheet. */
const F = 25;
const COMMON = `
uniform sampler2DShadow uShadow; uniform mat4 uLight; uniform vec4 uPool; uniform vec3 uEye; uniform float uDay;
const vec3 L = normalize(vec3(.52, .78, -.44));
const vec3 GOLD = vec3(.95, .66, .10);
float shade(vec3 w){
  vec4 s = uLight * vec4(w, 1.); vec3 c = s.xyz / s.w * .5 + .5; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return 1.;
  c.z -= .0022; float t = 0.;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) t += texture(uShadow, c + vec3(vec2(i, j) * 1.4 / 2048., 0.));
  return t / 25.;
}
float grain(vec3 p){ return fract(sin(dot(floor(p * 420.), vec3(12.9898, 78.233, 37.719))) * 43758.5453) - .5; }`;
const BOX_VS = `#version 300 es
layout(location=0) in vec3 aC; layout(location=1) in vec3 aN;
layout(location=2) in vec3 iP; layout(location=3) in vec3 iH; layout(location=4) in vec4 iQ; layout(location=5) in vec3 iCol;
layout(location=6) in vec4 iE; layout(location=7) in vec4 iA; layout(location=8) in vec4 iB;
uniform mat4 uVP; out vec3 vN, vW, vL, vU, vH, vCol; out vec4 vE, vA, vB;
vec3 rot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  float r = min(iE.x, min(iH.x, min(iH.y, iH.z)));
  vec3 l = aC * (iH - r) + aN * r;
  vW = iP + rot(iQ, l); vN = rot(iQ, aN); vL = l; vU = l / iH; vH = iH; vCol = iCol; vE = iE; vA = iA; vB = iB;
  gl_Position = uVP * vec4(vW, 1.);
}`;
const CLIP = `if (dot(vU, vA.xyz) > vA.w || dot(vU, vB.xyz) > vB.w) discard;`;
const BOX_FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN, vW, vL, vU, vH, vCol; in vec4 vE, vA, vB; out vec4 o; ${COMMON}
void main(){ ${CLIP}
  vec3 V = normalize(uEye - vW), n = normalize(vN);
  float inside = gl_FrontFacing ? 0. : 1.; if (inside > 0.) n = -n;
  float d = max(dot(n, L), 0.), s = shade(vW + n * .012);
  vec3 sky = mix(mix(vec3(.030, .038, .055), vec3(.105, .115, .145), n.y * .5 + .5), mix(vec3(.46, .42, .39), vec3(.66, .64, .61), n.y * .5 + .5), uDay);
  vec3 c = vCol * (sky + d * s * mix(.95, .42, uDay) * vec3(1., .96, .9));
  c *= mix(1., .62, inside);
  float night = 1. - uDay, fr = pow(1. - max(dot(n, V), 0.), 3.);
  c += night * fr * (vec3(.24, .31, .45) + vCol * .7) * mix(1., .35, inside);          /* the rim that draws a body out of the black */
  c += vE.w * pow(max(dot(n, normalize(L + V)), 0.), 70.) * s * mix(1.3, .25, uDay);    /* glaze */
  vec3 q = uPool.xyz - vW; c += (vCol * .8 + .12) * GOLD * uPool.w * max(dot(n, normalize(q + 1e-4)), 0.) / (1. + dot(q, q) * 2.2);
  if (vE.z > 0.) { /* charge: the edges carry the light, and it climbs */
    vec3 e = vH - abs(vL); float second = e.x + e.y + e.z - min(e.x, min(e.y, e.z)) - max(e.x, max(e.y, e.z));
    float lvl = 1. - smoothstep(vE.z * 1.25 - .25, vE.z * 1.25, vU.y * .5 + .5);
    float line = exp(-second * 38.);
    c += GOLD * (line * 2.6 + .012 + .16 * exp(-second * 11.)) * lvl * min(vE.z * 2., 1.);
  }
  c = mix(c, GOLD * 2.3, clamp(vE.y, 0., 1.));
  o = vec4(c * (1. + grain(vW) * .03), 1.);
}`;
const S_FS = `#version 300 es
precision highp float; in vec3 vN, vW, vL, vU, vH, vCol; in vec4 vE, vA, vB; void main(){ ${CLIP} }`;
const G_VS = `#version 300 es
layout(location=0) in vec3 aC; uniform mat4 uVP; out vec3 vW;
void main(){ vW = vec3(aC.x * 60., 0., aC.z * 60.); gl_Position = uVP * vec4(vW, 1.); }`;
const G_FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vW; out vec4 o; ${COMMON}
uniform vec4 uG;    /* alpha, grid presence, ripple radius, ripple strength */
uniform vec4 uDock; /* intensity, closing 0..1, flash, - */
uniform vec4 uBeat; /* two heartbeat ring radii, their strengths */
uniform float uDawn; /* radius of the daylight front */
void main(){
  vec2 p = vW.xz; float L2 = length(p), s = shade(vW);
  vec3 dark = vec3(.0036, .0052, .008) * (1. + grain(vW) * .5) * mix(.5, 1., s);
  float far = 1. - smoothstep(6., 12.5, L2);
  vec2 g = abs(fract(p) - .5), fw = fwidth(p);
  vec2 ln = 1. - smoothstep(vec2(.012), vec2(.012) + fw * 1.3, g);
  float line = max(ln.x, ln.y), wide = exp(-min(g.x, g.y) * 14.);
  float d = mix(abs(p.x) + abs(p.y), L2, .35), r = uG.z;
  float behind = r > 0. ? 1. - smoothstep(r - .15, r + .08, d) : 0., head = behind * exp(-max(r - d, 0.) * .9);
  vec3 c = dark;
  c += (line * vec3(.010, .015, .022)) * uG.y * far;
  c += GOLD * (line * (1.25 + 3.2 * head) + wide * (.10 + .5 * head)) * behind * uG.w * far;
  for (int i = 0; i < 2; i++) { float R = i == 0 ? uBeat.x : uBeat.y, k = i == 0 ? uBeat.z : uBeat.w;
    c += GOLD * k * (exp(-abs(L2 - R) * 9.) * .9 + line * exp(-abs(L2 - R) * 2.2) * 1.6) * far; }
  vec3 q = uPool.xyz - vW; c += GOLD * uPool.w * max(uPool.y, 0.) / pow(1. + dot(q, q) * 2.6, 1.4) * (.10 + line * .9);
  if (uDock.x > 0.) {
    float b = max(abs(p.x), abs(p.y)), k = 0.;
    for (int i = 0; i < 3; i++) { float R = mix(.62 + float(i) * .34, .5, uDock.y); k += (1. - smoothstep(.008, .024, abs(b - R))) * (1. - float(i) * .27); }
    k = k * 2.6 + (1. - smoothstep(.0, .55, b)) * .5 + uDock.z * exp(-b * 1.5) * 3.;
    c += GOLD * k * uDock.x;
  }
  float day = 1. - smoothstep(uDawn - 2.2, uDawn, L2);
  vec3 paper = vec3(.969, .918, .882) * mix(.82, 1., s);
  c = mix(c, paper, day) + GOLD * .5 * day * (1. - day) * step(.01, uDawn);
  o = vec4(c * uG.x, uG.x);
}`;
const R_VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aU; uniform mat4 uVP; out vec4 vU;
void main(){ vU = aU; gl_Position = uVP * vec4(aP, 1.); }`;
const R_FS = `#version 300 es
precision highp float; in vec4 vU; out vec4 o; uniform float uT; /* vU: across -1..1, along 0..1, strength, phase */
void main(){
  float a = abs(vU.x), core = exp(-a * a * 38.), halo = exp(-a * 4.5) * .28;
  float packet = pow(.5 + .5 * sin((vU.y * 3.2 - uT * 2.4 + vU.w) * 6.2832), 6.);
  float ends = smoothstep(0., .06, vU.y) * smoothstep(0., .06, 1. - vU.y);
  vec3 c = vec3(.95, .66, .10) * (core * (1.6 + 5. * packet) + halo * (1. + 2. * packet)) * vU.z * ends;
  o = vec4(c, 0.);
}`;
const Q_VS = `#version 300 es
layout(location=0) in vec3 p; out vec2 v; void main(){ v = p.xz * .5 + .5; gl_Position = vec4(p.x, p.z, 0, 1); }`;
const DOWN = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 d; uniform float uCut;
void main(){ vec3 s = vec3(0);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec3 x = texture(t, v + d * vec2(i, j) * 1.5).rgb;
    x *= max(max(x.r, max(x.g, x.b)) - uCut, 0.) / max(max(x.r, max(x.g, x.b)), 1e-4);
    s += x * (i == 0 ? 2. : 1.) * (j == 0 ? 2. : 1.) / 16.; }
  o = vec4(s, 1.); }`;
const COMP = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D t, b1, b2, b3; uniform vec4 uP; /* bloom, night, time, fade */
void main(){ vec4 s = texture(t, v);
  vec3 b = (texture(b1, v).rgb * .5 + texture(b2, v).rgb * .35 + texture(b3, v).rgb * .3) * uP.x;
  vec3 x = s.rgb + b;
  x = mix(x, (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), uP.y);
  x = mix(x, pow(max(x, 0.), vec3(1. / 2.2)), uP.y);
  vec2 q = v - .5; x *= 1. - uP.y * .75 * dot(q, q);
  x += (fract(sin(dot(v + fract(uP.z), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .022 * uP.y;
  x *= uP.w;
  float a = max(s.a, clamp(max(b.r, max(b.g, b.b)), 0., 1.));
  o = vec4(min(x, vec3(a)), a); }`;

function roundBox(n) {
  const v = [], idx = [];
  for (let axis = 0; axis < 3; axis++) for (const sg of [-1, 1]) {
    const u = (axis + 1) % 3, w = (axis + 2) % 3, steps = [];
    for (let i = 0; i <= n; i++) steps.push([-1, Math.tan((1 - i / n) * Math.PI / 4)]);
    for (let i = 0; i <= n; i++) steps.push([1, Math.tan(i / n * Math.PI / 4)]);
    const base = v.length / 6, m = steps.length;
    for (const [cu, tu] of steps) for (const [cw, tw] of steps) {
      const c = [0, 0, 0], d = [0, 0, 0]; c[axis] = sg; c[u] = cu; c[w] = cw; d[axis] = sg; d[u] = cu * tu; d[w] = cw * tw;
      const l = Math.hypot(...d); v.push(...c, d[0] / l, d[1] / l, d[2] / l);
    }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      if (sg > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  return { v: new Float32Array(v), i: new Uint16Array(idx) };
}

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) throw new Error('This browser has no 3D (WebGL2).');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('This browser cannot draw the light in this film (no float buffers).');
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; return { p, u: (n) => u[n] ??= gl.getUniformLocation(p, n) };
  };
  const box = prog(BOX_VS, BOX_FS), depth = prog(BOX_VS, S_FS), ground = prog(G_VS, G_FS), ray = prog(R_VS, R_FS), down = prog(Q_VS, DOWN), comp = prog(Q_VS, COMP);
  /* two meshes: fine for the few large round bodies, coarse for bars and nodes */
  const mk = (n, max) => {
    const m = roundBox(n), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    [0, 1].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
    const buf = gl.createBuffer(), data = new Float32Array(max * F);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    let off = 0; [3, 3, 4, 3, 4, 4, 4].forEach((k, j) => { gl.enableVertexAttribArray(j + 2); gl.vertexAttribPointer(j + 2, k, gl.FLOAT, false, F * 4, off); gl.vertexAttribDivisor(j + 2, 1); off += k * 4; });
    gl.bindVertexArray(null);
    return { vao, buf, data, max, len: m.i.length, n: 0 };
  };
  const meshes = [mk(3, 1600), mk(20, 12)];
  const qvao = gl.createVertexArray(); gl.bindVertexArray(qvao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const rvao = gl.createVertexArray(), rbuf = gl.createBuffer(), rdata = new Float32Array(16 * 42);
  gl.bindVertexArray(rvao); gl.bindBuffer(gl.ARRAY_BUFFER, rbuf); gl.bufferData(gl.ARRAY_BUFFER, rdata.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
  gl.bindVertexArray(null);
  let rays = [];
  const stex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, stex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const sfb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sfb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, stex, 0);
  let W = 0, H = 0, ms, res, mips;
  const target = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, fb, w, h };
  };
  const size = () => {
    for (const x of [res, ...(mips || [])]) if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.fb); }
    if (ms) { gl.deleteFramebuffer(ms.fb); ms.rb.forEach(r => gl.deleteRenderbuffer(r)); }
    W = canvas.width; H = canvas.height;
    const fb = gl.createFramebuffer(), rb = [gl.createRenderbuffer(), gl.createRenderbuffer()], n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb[0]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, W, H);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb[1]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb[0]); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb[1]);
    ms = { fb, rb }; res = target(W, H); mips = [2, 4, 8].map(k => target(Math.max(1, W / k | 0), Math.max(1, H / k | 0)));
  };
  const lightMat = (T, e) => {
    const l = [.52, .78, -.44], ll = Math.hypot(...l), f = l.map(x => -x / ll);
    let r = [-f[2], 0, f[0]]; const rl = Math.hypot(...r); r = r.map(x => x / rl);
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const dot = (a) => a[0] * T[0] + a[1] * T[1] + a[2] * T[2], D = 14;
    return new Float32Array([r[0] / e, u[0] / e, f[0] / D, 0, r[1] / e, u[1] / e, f[1] / D, 0, r[2] / e, u[2] / e, f[2] / D, 0, -dot(r) / e, -dot(u) / e, -dot(f) / D, 1]);
  };
  const NO = [0, 0, 0, 9];
  return {
    clear() { meshes.forEach(m => { m.n = 0; }); rays = []; },
    /* p centre, h half size, q quaternion, colour (linear), e = [fillet, emissive, charge, gloss], a b = clip planes, fine = round body */
    box(p, h, q, col, e, a = NO, b = NO, fine = false) { const m = meshes[+fine]; if (m.n >= m.max) return; const o = m.n++ * F;
      m.data.set(p, o); m.data.set(h, o + 3); m.data.set(q, o + 6); m.data.set(col, o + 10); m.data.set(e, o + 13); m.data.set(a, o + 17); m.data.set(b, o + 21); },
    ray(A, B, w, k, phase) { if (k > .002) rays.push([A, B, w, k, phase]); },
    draw(cam, s) {
      if (W !== canvas.width || H !== canvas.height) size();
      const LM = lightMat(s.shadowAt, s.shadowSize);
      for (const m of meshes) { gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); if (m.n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.data, 0, m.n * F); }
      const bodies = () => { for (const m of meshes) if (m.n) { gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.len, gl.UNSIGNED_SHORT, 0, m.n); } };
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sfb); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u('uVP'), false, LM); bodies();
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms.fb); gl.viewport(0, 0, W, H);
      gl.clearColor(.0036 * s.night, .0052 * s.night, .008 * s.night, s.night); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, stex);
      const set = (P) => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u('uVP'), false, cam.M); gl.uniformMatrix4fv(P.u('uLight'), false, LM); gl.uniform4fv(P.u('uPool'), s.pool); gl.uniform3fv(P.u('uEye'), cam.eye); gl.uniform1f(P.u('uDay'), s.day); };
      if (s.ground[0] > 0) { set(ground); gl.uniform4fv(ground.u('uG'), s.ground); gl.uniform4fv(ground.u('uDock'), s.dock); gl.uniform4fv(ground.u('uBeat'), s.beat); gl.uniform1f(ground.u('uDawn'), s.dawn); gl.bindVertexArray(qvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      set(box); bodies();
      if (rays.length) {
        let k = 0;
        for (const [A, B, w, str, ph] of rays.slice(0, 16)) {
          const d = B.map((v, i) => v - A[i]), e = cam.eye.map((v, i) => v - A[i]);
          let x = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; const xl = Math.hypot(...x) || 1; x = x.map(v => v / xl * w);
          for (const [a, t] of [[-1, 0], [1, 0], [-1, 1], [-1, 1], [1, 0], [1, 1]]) { rdata.set([0, 1, 2].map(i => A[i] + d[i] * t + x[i] * a), k); rdata.set([a, t, str, ph], k + 3); k += 7; }
        }
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
        gl.useProgram(ray.p); gl.uniformMatrix4fv(ray.u('uVP'), false, cam.M); gl.uniform1f(ray.u('uT'), s.t);
        gl.bindVertexArray(rvao); gl.bindBuffer(gl.ARRAY_BUFFER, rbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, rdata, 0, k); gl.drawArrays(gl.TRIANGLES, 0, k / 7);
        gl.depthMask(true); gl.disable(gl.BLEND);
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, res.fb);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(qvao);
      gl.useProgram(down.p); gl.uniform1i(down.u('t'), 0);
      let src = res;
      for (const [i, m] of mips.entries()) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.fb); gl.viewport(0, 0, m.w, m.h); gl.bindTexture(gl.TEXTURE_2D, src.t);
        gl.uniform2f(down.u('d'), 1 / src.w, 1 / src.h); gl.uniform1f(down.u('uCut'), i ? 0 : mix(1.2, .9, s.night)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); src = m;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      gl.useProgram(comp.p);
      [res, ...mips].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(comp.u(['t', 'b1', 'b2', 'b3'][i]), i); });
      gl.uniform4f(comp.u('uP'), s.bloom, s.night, s.t, s.fade); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      [3, 2, 1, 0].forEach(i => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); });
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
const mix = (a, b, p) => a + (b - a) * p;
