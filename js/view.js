// Draws the picture (film or orbit frame), extends its sky upwards on tall screens, and adds live grit in depth.
const QUAD = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
const PICTURE = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D a, b; uniform float mixAB, ground; uniform vec4 box; // box: x, y, w, h of the picture in screen units, y down
vec3 at(sampler2D t, vec2 u){
  vec3 c = texture(t, clamp(u, 0., 1.)).rgb;
  float up = smoothstep(.07, .0, u.y);
  if (ground > .5 && up > 0.) { vec3 sky = textureLod(t, vec2(.06, .02), 5.).rgb; sky *= 1. + min(u.y, 0.) * .32; c = mix(c, sky, up); }
  return c;
}
void main(){
  vec2 s = vec2(v.x, 1. - v.y), u = (s - box.xy) / box.zw;
  vec3 c = mix(at(a, u), at(b, u), mixAB);
  if (ground > .5) c = mix(c, vec3(.11, .051, .031), smoothstep(.86, 1., u.y));
  o = vec4(c, 1);
}`;
const GRIT_V = `#version 300 es
in vec4 seed; out float near; out float tone;
uniform float turn, clock, amount, px; uniform vec4 box; uniform vec2 lean;
void main(){
  vec3 q = (seed.xyz - .5) * vec3(5., 3.2, 4.4);
  float speed = .5 + seed.w;
  q.x = mod(q.x + 2.5 - clock * speed * 1.7, 5.) - 2.5;
  q.y = mod(q.y + 1.6 - clock * speed * .5, 3.2) - 1.6;
  float c = cos(turn), s = sin(turn);
  q = vec3(q.x * c - q.z * s, q.y, q.x * s + q.z * c);
  float d = 3.1 - q.z; near = smoothstep(1.7, .7, d); tone = seed.w;
  vec2 k = vec2(.62, .5) + vec2(q.x + lean.x * q.z, -q.y * 1.78 + lean.y * q.z) / d * .62;
  vec2 scr = box.xy + k * box.zw;
  float live = step(seed.w * .97, amount) * step(.55, d);
  gl_Position = vec4(scr.x * 2. - 1., 1. - scr.y * 2., 0, 1);
  gl_PointSize = live * px * (1.5 + seed.y * 5.5) / d * (1. + near * 1.5);
  if (live < .5) gl_Position = vec4(3);
}`;
const GRIT_F = `#version 300 es
precision mediump float; in float near, tone; out vec4 o;
void main(){
  vec2 k = gl_PointCoord - .5; float a = atan(k.y, k.x) + tone * 6.;
  float r = length(k) * (1. + .16 * sin(a * 3.) + .1 * sin(a * 5. + tone * 9.));
  float soft = mix(.06, .3, near), m = smoothstep(.42, .42 - soft, r);
  vec3 c = mix(vec3(.33, .12, .06), vec3(.78, .36, .2), clamp(.5 - k.y * .9 - k.x * .7 + tone * .25, 0., 1.));
  o = vec4(c, 1) * m * mix(.95, .55, near);
}`;

export class View {
  constructor(canvas, { zoom = 1, align = .62, top = .45, foot = 212, wide = 1.62 } = {}) {
    Object.assign(this, { zoom, align, top, foot, wide });
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas;
    this.picture = this.program(QUAD, PICTURE); this.grit = this.program(GRIT_V, GRIT_F);
    const buf = (prog, name, data, n) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(prog.p, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); return vao; };
    this.quad = buf(this.picture, 'p', new Float32Array([-1, -1, 3, -1, -1, 3]), 2);
    this.count = 520; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.dust = buf(this.grit, 'seed', Float32Array.from({ length: this.count * 4 }, rnd), 4);
    this.tex = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([23, 64, 143, 255])); gl.generateMipmap(gl.TEXTURE_2D); return t; });
    this.held = [null, null]; this.resize();
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  resize() {
    const c = this.canvas, W = c.clientWidth, H = c.clientHeight, d = Math.min(devicePixelRatio || 1, W > 1700 ? 1 : 1.75);
    c.width = Math.round(W * d); c.height = Math.round(H * d); this.d = d; this.tall = W < 821 || W < H;
    // wide: fill the screen, keep the bike in view. tall: fit the bike to the width, sky above, ground below
    if (this.tall) { const w = Math.min(W * this.wide, (H - 300) * 16 / 9), h = w * 9 / 16; this.box = { w, h, y: Math.max(200, H - h - this.foot) }; }
    else { const w = Math.max(W, H * 16 / 9) * this.zoom, h = w * 9 / 16; this.box = { w, h, y: (H - h) * this.top }; }
    this.W = W; this.H = H;
  }
  // focus: where the bike's middle is in the picture, 0..1
  place(focus) {
    const { w } = this.box, W = this.W;
    this.box.x = Math.min(0, Math.max(W - w, this.tall ? W * .5 - focus * w : (W - w) * this.align));
  }
  // keep the bike and its rider in the window: middle is their centre in the picture, k blends from the usual framing
  follow(middle, k) {
    if (this.tall) return; const { w, h } = this.box, { W, H } = this, mix = (a, b) => a + (b - a) * k;
    this.box.y = mix((H - h) * this.top, Math.min(0, Math.max(H - h, H * .52 - middle * h)));
    this.box.x = Math.min(0, Math.max(W - w, mix((W - w) * this.align, W * .54 - .485 * w)));
  }
  toScreen(x, y) { const b = this.box; return [b.x + x * b.w, b.y + y * b.h]; }
  put(slot, source, key) {
    if (this.held[slot] === key && key !== null) return;
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, this.tex[slot]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, this.tall ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (this.tall) gl.generateMipmap(gl.TEXTURE_2D);
    this.held[slot] = key;
  }
  draw({ mix, turn, clock, amount, lean }) {
    const gl = this.gl, b = this.box, W = this.W, H = this.H, box = [b.x / W, b.y / H, b.w / W, b.h / H];
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.BLEND);
    for (const i of [0, 1]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); }
    let { p, u } = this.picture; gl.useProgram(p); gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1); gl.uniform1f(u.mixAB, mix); gl.uniform1f(u.ground, this.tall ? 1 : 0); gl.uniform4fv(u.box, box); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (amount <= 0) return;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    ({ p, u } = this.grit); gl.useProgram(p); gl.uniform1f(u.turn, turn); gl.uniform1f(u.clock, clock); gl.uniform1f(u.amount, amount); gl.uniform1f(u.px, this.d * b.w / 480); gl.uniform4fv(u.box, box); gl.uniform2f(u.lean, lean[0], lean[1]); gl.bindVertexArray(this.dust); gl.drawArrays(gl.POINTS, 0, this.count);
  }
}
