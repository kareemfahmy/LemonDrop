// The work ring: project cards standing on the outside of a slow-turning cylinder, seen from just in
// front, with a glowing rim along their base, their reflections in a dark floor, a ceiling grid and
// a little dust. Plain WebGL2, no library. The scene turns with the page scroll (passed in) and with
// a drag (with inertia); speed bends the cards. Hovering a card lights it in its project's colour.
// Only the scene lives here: the projects, images and links come from the reel's slides.

export type RingProject = {
  title: string;
  color: [number, number, number]; // 0..1
  focus: number; // horizontal focus of the image, 0..1
  source: HTMLImageElement | SVGSVGElement | null;
};

export type Ring = {
  setScroll: (slots: number) => void; // scroll position in card slots
  frame: (time: number) => void;
  resize: () => void;
  active: () => number; // project index at the front (or hovered)
  hovered: () => number; // project index under the pointer, -1 if none
  onClick: (fn: (project: number) => void) => void; // a click (not a drag) on a card
  destroy: () => void;
};

const LEMON: [number, number, number] = [1, 0.847, 0.161];
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------------------------
const CARD_VS = `#version 300 es
in vec2 aUv;
uniform mat4 uPV;
uniform float uAngle, uR, uW, uH, uM, uY0, uBend, uMirror, uFloor;
out vec2 vUv;
out float vY;
void main() {
  vec2 p = (aUv - 0.5) * (1.0 + 2.0 * uM);
  float theta = uAngle + p.x * uW;
  float r = uR + uBend * (1.0 - 4.0 * p.x * p.x) + uBend * 0.35 * sin(p.y * 3.14159);
  vec3 pos = vec3(r * sin(theta), uY0 + p.y * uH, r * cos(theta));
  if (uMirror > 0.5) pos.y = 2.0 * uFloor - pos.y;
  vUv = p + 0.5;
  vY = pos.y;
  gl_Position = uPV * vec4(pos, 1.0);
}`;

const CARD_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in float vY;
uniform sampler2D uTex;
uniform vec2 uCard;
uniform float uImgAspect, uFocus, uLit, uGlowAmt, uMirror, uFloor, uFade, uReady;
uniform vec3 uGlow;
out vec4 o;
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 q = (vUv - 0.5) * uCard;
  float d = sdBox(q, uCard * 0.5, uCard.x * 0.055);
  float aa = fwidth(d) * 1.2;
  float inA = 1.0 - smoothstep(-aa, aa, d);
  // object-fit: cover, with a horizontal focus point
  float ca = uCard.x / uCard.y;
  vec2 uv = clamp(vUv, 0.0, 1.0);
  if (uImgAspect > ca) { float s = ca / uImgAspect; uv.x = (1.0 - s) * uFocus + uv.x * s; }
  else { float s = uImgAspect / ca; uv.y = (1.0 - s) * 0.5 + uv.y * s; }
  vec3 img = mix(vec3(0.07), texture(uTex, uv).rgb, uReady);
  float stripe = 0.95 + 0.05 * sin(vUv.x * uCard.x * 160.0);
  vec3 col = img * uLit * stripe;
  float edge = 1.0 - smoothstep(0.0, uCard.x * 0.045, -d);
  col = mix(col, uGlow, edge * 0.6 * uGlowAmt);
  float halo = exp(-max(d, 0.0) / (uCard.x * 0.06)) * (1.0 - inA) * 0.55 * uGlowAmt;
  vec3 rgb = col * inA + uGlow * halo;
  float a = inA;
  if (uMirror > 0.5) {
    float f = clamp(1.0 - (uFloor - vY) / (uCard.y * 0.85), 0.0, 1.0);
    f = f * f * 0.3;
    rgb *= f; a *= f;
  }
  o = vec4(rgb * uFade, a * uFade);
}`;

// Floor: a disc in polar coordinates. A bright rim exactly under the cards, a soft glow spilling out
// towards the camera, all additive.
const FLOOR_VS = `#version 300 es
in vec2 aUv; // x: angle 0..1, y: radius factor
uniform mat4 uPV;
uniform float uR, uFloor;
out float vRad;
out float vTheta;
void main() {
  float th = aUv.x * 6.28318;
  float r = aUv.y * uR;
  vRad = r; vTheta = th;
  gl_Position = uPV * vec4(r * sin(th), uFloor, r * cos(th), 1.0);
}`;
const FLOOR_FS = `#version 300 es
precision highp float;
in float vRad;
in float vTheta;
uniform float uR, uLine;
uniform vec3 uGlow;
out vec4 o;
void main() {
  float front = smoothstep(-0.1, 0.9, cos(vTheta));
  float line = exp(-abs(vRad - uR) / uLine);
  float spill = vRad > uR ? exp(-(vRad - uR) / (uR * 0.22)) * 0.22 : exp(-(uR - vRad) / (uR * 0.05)) * 0.12;
  float i = (line * 1.25 + spill) * front;
  o = vec4(uGlow * i, 0.0);
}`;

const LINE_VS = `#version 300 es
in vec3 aPos;
uniform mat4 uPV;
uniform vec3 uEye;
out float vFade;
void main() {
  float dist = length(aPos.xz - uEye.xz);
  vFade = clamp(1.0 - dist / 30.0, 0.0, 1.0);
  gl_Position = uPV * vec4(aPos, 1.0);
}`;
const LINE_FS = `#version 300 es
precision highp float;
in float vFade;
uniform vec4 uColor;
out vec4 o;
void main() { o = vec4(uColor.rgb * uColor.a * vFade, 0.0); }`;

const DUST_VS = `#version 300 es
in vec4 aSeed; // xyz position, w phase
uniform mat4 uPV;
uniform float uTime, uSize;
out float vA;
void main() {
  vec3 p = aSeed.xyz + vec3(sin(uTime * 0.13 + aSeed.w) * 0.3, sin(uTime * 0.21 + aSeed.w * 2.0) * 0.25, cos(uTime * 0.11 + aSeed.w) * 0.3);
  vec4 c = uPV * vec4(p, 1.0);
  gl_Position = c;
  gl_PointSize = uSize * (0.6 + fract(aSeed.w) * 0.8) * 12.0 / max(c.w, 1.0);
  vA = 0.25 + 0.35 * fract(aSeed.w * 7.0);
}`;
const DUST_FS = `#version 300 es
precision highp float;
in float vA;
uniform vec3 uColor;
out vec4 o;
void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA; o = vec4(uColor * a, 0.0); }`;

// ---------------------------------------------------------------------------------------------
// Small matrix helpers (column-major, as GL expects)
// ---------------------------------------------------------------------------------------------
function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function lookAt(eye: number[], target: number[]) {
  const [ex, ey, ez] = eye;
  let zx = ex - target[0], zy = ey - target[1], zz = ez - target[2];
  let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = zz, xy = 0, xz = -zx; // up (0,1,0) x z
  l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * ex + xy * ey + xz * ez), -(yx * ex + yy * ey + yz * ez), -(zx * ex + zy * ey + zz * ez), 1]);
}
function mul(a: Float32Array, b: Float32Array) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
function invert(m: Float32Array) {
  const inv = new Float32Array(16);
  inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
  inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
  inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
  inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
  inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
  inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
  inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
  inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
  inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
  inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
  inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
  inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
  inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
  inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
  inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
  inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
  const det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
  for (let i = 0; i < 16; i++) inv[i] /= det || 1;
  return inv;
}
const wrap = (a: number) => a - TAU * Math.floor((a + Math.PI) / TAU);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------------------------------------
export function createRing(canvas: HTMLCanvasElement, projects: RingProject[]): Ring | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl || !projects.length) return null;

  const compile = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    const u: Record<string, WebGLUniformLocation | null> = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i)!.name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  let card, floor, line, dust;
  try {
    card = compile(CARD_VS, CARD_FS);
    floor = compile(FLOOR_VS, FLOOR_FS);
    line = compile(LINE_VS, LINE_FS);
    dust = compile(DUST_VS, DUST_FS);
  } catch { return null; }

  const vao = (prog: WebGLProgram, attr: string, data: Float32Array, size: number) => {
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, attr);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return v;
  };
  // A strip grid: cols x rows quads as triangles.
  const grid = (cols: number, rows: number, y0 = 0, y1 = 1) => {
    const out: number[] = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = i / cols, b = (i + 1) / cols, c = y0 + (y1 - y0) * (j / rows), d = y0 + (y1 - y0) * ((j + 1) / rows);
      out.push(a, c, b, c, b, d, a, c, b, d, a, d);
    }
    return new Float32Array(out);
  };
  const cardGeo = grid(24, 6);
  const cardVao = vao(card.p, 'aUv', cardGeo, 2);
  const floorGeo = grid(192, 16, 0.82, 1.5); // only the band around the rim: the rest is black
  const floorVao = vao(floor.p, 'aUv', floorGeo, 2);

  // ---- Scene layout
  const SLOTS = projects.length * Math.max(3, Math.round(36 / projects.length)); // ~36 cards around
  const SLOT = TAU / SLOTS;
  const R = 6;
  const W = SLOT * 0.84; // card angular width
  const CW = R * W; // card world width (along the arc, close enough)
  const CH = CW * 1.32;
  const Y0 = 0;
  const FLOOR = -CH / 2 - 0.12;
  const MARGIN = 0.16;

  // Ceiling grid
  const CEIL = CH * 1.45;
  const lines: number[] = [];
  // Short segments, so the distance fade (worked out per vertex) can vary along each line.
  for (let a = -40; a <= 40; a += 2.4) {
    for (let b = -40; b < 40; b += 1) {
      lines.push(a, CEIL, b, a, CEIL, b + 1);
      lines.push(b, CEIL, a, b + 1, CEIL, a);
    }
  }
  const lineGeo = new Float32Array(lines);
  const lineVao = vao(line.p, 'aPos', lineGeo, 3);

  // Dust
  const seeds: number[] = [];
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * TAU, r = R * (0.3 + Math.random() * 2.2);
    seeds.push(Math.sin(a) * r, FLOOR + Math.random() * (CEIL - FLOOR), Math.cos(a) * r, Math.random() * 10);
  }
  const dustVao = vao(dust.p, 'aSeed', new Float32Array(seeds), 4);

  // ---- Textures
  const textures = projects.map(() => ({ tex: gl.createTexture()!, aspect: 1.6, ready: 0 }));
  textures.forEach((t, i) => {
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([18, 18, 17, 255]));
    const upload = (src: TexImageSource, w: number, h: number) => {
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      t.aspect = w / h;
      t.ready = 1;
    };
    const s = projects[i].source;
    if (!s) return;
    const img = new Image();
    img.decoding = 'async';
    if (s instanceof HTMLImageElement) img.src = s.currentSrc || s.src;
    else {
      const svg = s.cloneNode(true) as SVGSVGElement;
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      svg.setAttribute('width', '1600');
      svg.setAttribute('height', '1200');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    }
    img.onload = () => {
      // Draw through a canvas, capped in size, so huge sources do not cost GPU memory.
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth || 1600, 1));
      const w = Math.round((img.naturalWidth || 1600) * scale), h = Math.round((img.naturalHeight || 1200) * scale);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d')!.drawImage(img, 0, 0, w, h);
      upload(c, w, h);
    };
  });

  // ---- State
  let scroll = 0; // in slots, from the page
  let drag = 0; // in slots, from the pointer
  let dragVel = 0;
  let rot = 0; // eased, in slots
  let prevRot = 0;
  let bend = 0;
  let pv = new Float32Array(16);
  let eye = [0, 0, 0];
  let dpr = 1;
  let hover = -1; // slot index
  let pointer: { x: number; y: number } | null = null;
  let dragging: { x: number; t: number; moved: number } | null = null;
  const glow = projects.map(() => ({ c: [...LEMON] as number[], amt: 0.35, lit: 0.45 }));
  let last = 0;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    const aspect = w / Math.max(h, 1);
    const fovy = (30 * Math.PI) / 180;
    // On a desk the ring's edges reach the screen sides (D = 1.32 R puts them there at 30deg and
    // 16:10); on a phone, close enough that about three cards show at a readable size.
    const half = Math.tan(fovy / 2) * aspect;
    const D = Math.max(R * 1.32, (R * 0.17) / half);
    eye = [0, Y0 + CH * 0.06, R + D];
    const view = lookAt(eye, [0, Y0 - CH * 0.32, 0]);
    pv = mul(perspective(fovy, aspect, 0.1, 80), view);
  };
  resize();

  // Ray from the camera through the pointer, hit the cylinder; returns the slot under it.
  const pick = (cx: number, cy: number) => {
    const r = canvas.getBoundingClientRect();
    const nx = ((cx - r.left) / r.width) * 2 - 1, ny = 1 - ((cy - r.top) / r.height) * 2;
    const inv = invert(pv);
    const un = (x: number, y: number, z: number) => {
      const v = [x, y, z, 1];
      const o = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) o[i] = inv[i] * v[0] + inv[4 + i] * v[1] + inv[8 + i] * v[2] + inv[12 + i] * v[3];
      return [o[0] / o[3], o[1] / o[3], o[2] / o[3]];
    };
    const a = un(nx, ny, -1), b = un(nx, ny, 1);
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const A = d[0] * d[0] + d[2] * d[2], B = 2 * (a[0] * d[0] + a[2] * d[2]), C = a[0] * a[0] + a[2] * a[2] - R * R;
    const disc = B * B - 4 * A * C;
    if (disc < 0) return -1;
    const t = (-B - Math.sqrt(disc)) / (2 * A);
    const p = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
    if (Math.abs(p[1] - Y0) > CH / 2) return -1;
    const theta = Math.atan2(p[0], p[2]);
    const k = Math.round((theta + rot * SLOT) / SLOT);
    const off = wrap(theta - (k * SLOT - rot * SLOT));
    if (Math.abs(off) > W / 2) return -1;
    return ((k % SLOTS) + SLOTS) % SLOTS;
  };
  const proj = (slot: number) => ((slot % projects.length) + projects.length) % projects.length;

  // ---- Pointer
  const onMove = (e: PointerEvent) => {
    pointer = { x: e.clientX, y: e.clientY };
    if (dragging) {
      const dx = e.clientX - dragging.x;
      dragging.moved += Math.abs(dx);
      const k = 1 / Math.max(canvas.clientWidth * 0.16, 120); // pixels to slots
      drag -= dx * k;
      dragVel = lerp(dragVel, -dx * k, 0.5);
      dragging.x = e.clientX;
    }
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    dragging = { x: e.clientX, t: performance.now(), moved: 0 };
    dragVel = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-dragging');
  };
  let onClick: ((project: number) => void) | null = null;
  const onUp = (e: PointerEvent) => {
    if (!dragging) return;
    const moved = dragging.moved;
    dragging = null;
    canvas.classList.remove('is-dragging');
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    if (moved < 6) {
      const s = pick(e.clientX, e.clientY);
      if (s >= 0) onClick?.(proj(s));
    }
  };
  const onLeave = () => { pointer = null; hover = -1; };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);

  // ---- Frame
  const frame = (time: number) => {
    const dt = Math.min(0.05, last ? time - last : 1 / 60);
    last = time;
    if (!dragging) {
      drag += dragVel;
      dragVel *= Math.pow(0.0025, dt); // inertia
      if (Math.abs(dragVel) < 1e-5) dragVel = 0;
    }
    const target = scroll + drag;
    rot = lerp(rot, target, 1 - Math.pow(0.0008, dt));
    const vel = (rot - prevRot) / Math.max(dt, 1e-3);
    prevRot = rot;
    bend = lerp(bend, Math.max(-1, Math.min(1, vel * 0.08)) * 0.55, 1 - Math.pow(0.002, dt));

    hover = pointer && !dragging ? pick(pointer.x, pointer.y) : dragging ? hover : -1;
    const front = ((Math.round(rot) % SLOTS) + SLOTS) % SLOTS;
    const lit = hover >= 0 ? hover : front;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);

    const litColor = hover >= 0 ? projects[proj(hover)].color : LEMON;

    // Ceiling
    gl.useProgram(line.p);
    gl.uniformMatrix4fv(line.u.uPV, false, pv);
    gl.uniform3fv(line.u.uEye, eye);
    gl.uniform4f(line.u.uColor, 0.94, 0.94, 0.92, 0.15);
    gl.bindVertexArray(lineVao);
    gl.drawArrays(gl.LINES, 0, lineGeo.length / 3);

    // Dust
    gl.useProgram(dust.p);
    gl.uniformMatrix4fv(dust.u.uPV, false, pv);
    gl.uniform1f(dust.u.uTime, time);
    gl.uniform1f(dust.u.uSize, dpr * 2.2);
    gl.uniform3f(dust.u.uColor, 0.94, 0.94, 0.92);
    gl.bindVertexArray(dustVao);
    gl.drawArrays(gl.POINTS, 0, seeds.length / 4);

    // Cards, back to front; reflections first.
    const order: { slot: number; angle: number }[] = [];
    for (let s = 0; s < SLOTS; s++) {
      const angle = wrap(s * SLOT - rot * SLOT);
      if (Math.abs(angle) < 1.75) order.push({ slot: s, angle });
    }
    order.sort((a, b) => Math.abs(b.angle) - Math.abs(a.angle));

    gl.useProgram(card.p);
    gl.uniformMatrix4fv(card.u.uPV, false, pv);
    gl.uniform1f(card.u.uR, R);
    gl.uniform1f(card.u.uW, W);
    gl.uniform1f(card.u.uH, CH);
    gl.uniform1f(card.u.uM, MARGIN);
    gl.uniform1f(card.u.uY0, Y0);
    gl.uniform1f(card.u.uFloor, FLOOR);
    gl.uniform2f(card.u.uCard, CW, CH);
    gl.uniform1i(card.u.uTex, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(cardVao);

    // per-project glow easing
    projects.forEach((p, i) => {
      const g = glow[i];
      const on = proj(lit) === i;
      const want = on ? litColor : LEMON;
      const k = 1 - Math.pow(0.004, dt);
      g.c = g.c.map((v, j) => lerp(v, want[j], k));
    });

    const drawCards = (mirror: number) => {
      gl.uniform1f(card.u.uMirror, mirror);
      for (const { slot, angle } of order) {
        const i = proj(slot);
        const isLit = slot === lit;
        const g = glow[i];
        const fade = Math.max(0, Math.min(1, (1.75 - Math.abs(angle)) / 0.55));
        const t = textures[i];
        gl.bindTexture(gl.TEXTURE_2D, t.tex);
        gl.uniform1f(card.u.uAngle, angle);
        gl.uniform1f(card.u.uBend, bend * (0.6 + 0.4 * Math.cos(angle * 2)));
        gl.uniform1f(card.u.uImgAspect, t.aspect);
        gl.uniform1f(card.u.uFocus, projects[i].focus);
        gl.uniform1f(card.u.uReady, t.ready);
        gl.uniform1f(card.u.uLit, isLit ? 1 : 0.5);
        gl.uniform1f(card.u.uGlowAmt, isLit ? 1 : 0.32);
        gl.uniform3fv(card.u.uGlow, isLit ? g.c : LEMON);
        gl.uniform1f(card.u.uFade, fade);
        gl.drawArrays(gl.TRIANGLES, 0, cardGeo.length / 2);
      }
    };
    drawCards(1);

    // Floor glow and rim
    gl.useProgram(floor.p);
    gl.uniformMatrix4fv(floor.u.uPV, false, pv);
    gl.uniform1f(floor.u.uR, R + 0.02);
    gl.uniform1f(floor.u.uFloor, FLOOR);
    gl.uniform1f(floor.u.uLine, 0.035);
    gl.uniform3fv(floor.u.uGlow, glow[proj(lit)].c);
    gl.bindVertexArray(floorVao);
    gl.drawArrays(gl.TRIANGLES, 0, floorGeo.length / 2);

    gl.useProgram(card.p);
    gl.bindVertexArray(cardVao);
    drawCards(0);
    gl.bindVertexArray(null);
  };

  return {
    setScroll: (s) => { scroll = s; },
    frame,
    resize,
    active: () => proj(hover >= 0 ? hover : Math.round(rot)),
    hovered: () => (hover >= 0 ? proj(hover) : -1),
    onClick: (fn) => { onClick = fn; },
    destroy: () => {
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
      textures.forEach((t) => gl.deleteTexture(t.tex));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
