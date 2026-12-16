/* Intro 04 renderer: rounded boxes (instanced), one key light with a shadow map, a ground plane that carries the
   channel light and the docking contours. World: y up, x right, z down the sheet. */
const FLOATS = 24;
const COMMON = `
uniform sampler2DShadow uShadow; uniform mat4 uLight; uniform vec4 uPool; uniform float uDim;
const vec3 L = normalize(vec3(.52, .78, -.44));
const vec3 GOLD = vec3(.945, .745, 0.);
float shade(vec3 w){
  vec4 s = uLight * vec4(w, 1.); vec3 c = s.xyz / s.w * .5 + .5; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return 1.;
  c.z -= .0018; float t = 0.;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) t += texture(uShadow, c + vec3(vec2(i, j) * 1.3 / 2048., 0.));
  return t / 25.;
}
float grain(vec3 p){ return fract(sin(dot(floor(p * 420.), vec3(12.9898, 78.233, 37.719))) * 43758.5453) - .5; }
vec3 lit(vec3 alb, vec3 n, vec3 w){
  float d = max(dot(n, L), 0.), s = shade(w + n * .006);
  vec3 sky = mix(vec3(.50, .46, .43), vec3(.66, .64, .61), n.y * .5 + .5);
  vec3 c = alb * (sky * uDim + d * s * .42 * mix(.55, 1., uDim));
  vec3 q = uPool.xyz - w; float r2 = dot(q, q);
  c += (alb * .8 + .2) * GOLD * uPool.w * max(dot(n, normalize(q)), 0.) / (1. + r2 * 2.2);
  return c * (1. + grain(w) * .035);
}`;
const BOX_VS = `#version 300 es
layout(location=0) in vec3 aC; layout(location=1) in vec3 aN;
layout(location=2) in vec3 iP; layout(location=3) in vec3 iH; layout(location=4) in vec4 iQ;
layout(location=5) in vec3 iTop; layout(location=6) in vec3 iBot; layout(location=7) in vec3 iSide; layout(location=8) in vec4 iE;
uniform mat4 uVP; out vec3 vN, vW, vL, vLN, vTop, vBot, vSide, vH; out vec4 vE;
vec3 rot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  float r = min(iE.x, min(iH.x, min(iH.y, iH.z)));
  vec3 l = aC * (iH - r) + aN * r;
  vW = iP + rot(iQ, l); vN = rot(iQ, aN); vL = l; vLN = aN; vH = iH; vTop = iTop; vBot = iBot; vSide = iSide; vE = iE;
  gl_Position = uVP * vec4(vW, 1.);
}`;
const BOX_FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN, vW, vL, vLN, vTop, vBot, vSide, vH; in vec4 vE; out vec4 o; ${COMMON}
void main(){
  vec3 n = normalize(vN); float up = normalize(vLN).y;
  float h = vL.y / vH.y * .5 + .5;
  /* vE.w: how far the red has risen through the flanks */
  vec3 flank = mix(vSide, vBot, 1. - smoothstep(vE.w * 1.1 - .06, vE.w * 1.1, h));
  vec3 alb = up > .6 ? vTop : up < -.6 ? vBot : flank;
  vec3 c = lit(alb, n, vW);
  c *= mix(.78, 1., smoothstep(0., .22, vW.y + max(n.y, 0.)));   /* contact */
  if (vE.z > 0. && up > .6) { vec2 e = vH.xz - abs(vL.xz); float m = min(e.x, e.y);
    float inlay = smoothstep(.05, .062, m) * (1. - smoothstep(.1, .115, m)); c = mix(c, GOLD * 1.04, inlay * vE.z); }
  c = mix(c, GOLD * 1.06, clamp(vE.y, 0., 1.));
  o = vec4(c, 1.);
}`;
const G_VS = `#version 300 es
layout(location=0) in vec3 aC; uniform mat4 uVP; out vec3 vW;
void main(){ vW = vec3(aC.x * 60., 0., aC.z * 60.); gl_Position = uVP * vec4(vW, 1.); }`;
const G_FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vW; out vec4 o; ${COMMON}
uniform vec4 uG; /* alpha, grid presence, pulse radius, pulse strength */
uniform vec4 uDock; /* intensity, closing 0..1, flash, - */
void main(){
  vec3 paper = vec3(.969, .918, .882);
  float s = shade(vW);
  vec3 c = paper * mix(.79, 1., s) * mix(.62, 1., uDim) * (1. + grain(vW) * .025);
  vec3 q = uPool.xyz - vW; c += GOLD * uPool.w * max(uPool.y, 0.) / pow(1. + dot(q, q) * 2.6, 1.3) * .75;
  vec2 p = vW.xz; float inField = (1. - smoothstep(7.5, 10.5, length(p))) * uG.y;
  c = mix(c, c * vec3(.70, .66, .63), inField);
  float d = mix(abs(p.x) + abs(p.y), length(p), .35), r = uG.z;
  if (r > 0.) {
    float behind = 1. - smoothstep(r - .12, r + .06, d), head = behind * exp(-(r - d) * .85);
    c = mix(c, GOLD * (.82 + .3 * head), behind * uG.w * (.5 + .5 * head) * inField);
  }
  if (uDock.x > 0.) {
    float b = max(abs(p.x), abs(p.y)), k = 0.;
    for (int i = 0; i < 3; i++) { float R = mix(.62 + float(i) * .34, .5, uDock.y); k += (1. - smoothstep(.012, .03, abs(b - R))) * (1. - float(i) * .25); }
    k += (1. - smoothstep(.0, .5, b)) * .55 + uDock.z * exp(-b * 1.6);
    c = mix(c, GOLD * 1.08, clamp(k * uDock.x, 0., 1.));
  }
  o = vec4(c * uG.x, uG.x);
}`;
const S_VS = BOX_VS;
const S_FS = `#version 300 es
precision mediump float; void main(){}`;

function roundBox(n = 3) {
  const v = [], idx = [];
  for (let axis = 0; axis < 3; axis++) for (const sg of [-1, 1]) {
    /* one cube face, each half subdivided towards its corners so the fillet has segments */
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

export function createGL(canvas, max = 1200) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) throw new Error('This browser has no 3D (WebGL2).');
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; return { p, u: (n) => u[n] ??= gl.getUniformLocation(p, n) };
  };
  const box = prog(BOX_VS, BOX_FS), ground = prog(G_VS, G_FS), depth = prog(S_VS, S_FS);
  const m = roundBox(), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
  [0, 1].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
  const inst = gl.createBuffer(), data = new Float32Array(max * FLOATS);
  gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  let off = 0; [3, 3, 4, 3, 3, 3, 4].forEach((n, k) => { gl.enableVertexAttribArray(k + 2); gl.vertexAttribPointer(k + 2, n, gl.FLOAT, false, FLOATS * 4, off); gl.vertexAttribDivisor(k + 2, 1); off += n * 4; });
  const qvao = gl.createVertexArray(); gl.bindVertexArray(qvao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
  let n = 0;
  const lightMat = (T, e) => {
    const l = [.52, .78, -.44], ll = Math.hypot(...l), f = l.map(x => -x / ll);
    let r = [-f[2], 0, f[0]]; const rl = Math.hypot(...r); r = r.map(x => x / rl);
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const dot = (a) => a[0] * T[0] + a[1] * T[1] + a[2] * T[2], D = 14;
    return new Float32Array([r[0] / e, u[0] / e, f[0] / D, 0, r[1] / e, u[1] / e, f[1] / D, 0, r[2] / e, u[2] / e, f[2] / D, 0, -dot(r) / e, -dot(u) / e, -dot(f) / D, 1]);
  };
  return {
    gl,
    clear() { n = 0; },
    /* p centre, h half size, q quaternion, top/bottom/side colour, e = [fillet, emissive, inlay, red rise] */
    box(p, h, q, top, bot, side, e) { if (n >= max) return; data.set(p, n * FLOATS); data.set(h, n * FLOATS + 3); data.set(q, n * FLOATS + 6); data.set(top, n * FLOATS + 10); data.set(bot, n * FLOATS + 13); data.set(side, n * FLOATS + 16); data.set(e, n * FLOATS + 19); n++; },
    draw(vp, s) {
      const LM = lightMat(s.shadowAt, s.shadowSize);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * FLOATS);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u('uVP'), false, LM);
      gl.bindVertexArray(vao); if (n) gl.drawElementsInstanced(gl.TRIANGLES, m.i.length, gl.UNSIGNED_SHORT, 0, n);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const set = (P) => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u('uVP'), false, vp); gl.uniformMatrix4fv(P.u('uLight'), false, LM); gl.uniform4fv(P.u('uPool'), s.pool); gl.uniform1f(P.u('uDim'), s.dim); };
      if (s.ground[0] > 0) { set(ground); gl.uniform4fv(ground.u('uG'), s.ground); gl.uniform4fv(ground.u('uDock'), s.dock); gl.bindVertexArray(qvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      set(box); gl.bindVertexArray(vao); if (n) gl.drawElementsInstanced(gl.TRIANGLES, m.i.length, gl.UNSIGNED_SHORT, 0, n);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
