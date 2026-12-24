// 3D stavebnice: modelování kódem (hladké tvary ze vzorců, ohebné trubky) a společné materiály. Žádná data appky.
import * as T from '../lib/three.min.js?v=8.38';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- vzorce tvarů (vzdálenost od povrchu; záporná = uvnitř) ---------- */
export const sSph = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const sEll = (x, y, z, cx, cy, cz, a, b, c) => {
  const px = x - cx, py = y - cy, pz = z - cz, k0 = Math.hypot(px / a, py / b, pz / c), k1 = Math.hypot(px / (a * a), py / (b * b), pz / (c * c));
  return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
};
export const sCap = (x, y, z, a, b, r1, r2 = r1) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h);
};
export const sBox = (x, y, z, cx, cy, cz, a, b, c, r) => {
  const qx = Math.abs(x - cx) - a + r, qy = Math.abs(y - cy) - b + r, qz = Math.abs(z - cz) - c + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
};
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);

/* ---------- vzorec → síť (surface nets), normály z gradientu ---------- */
export function blob(f, lo, hi, n = 40, colorAt = null) {
  const h = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / n;
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const vert = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = []; let neg = 0;
    for (let q = 0; q < 8; q++) { const v = val[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; c.push(v); if (v < 0) neg++; }
    if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); sx += mix(a & 1, b & 1, t); sy += mix(a >> 1 & 1, b >> 1 & 1, t); sz += mix(a >> 2, b >> 2, t); m++; }
    vert[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / m) * h, lo[1] + (j + sy / m) * h, lo[2] + (k + sz / m) * h);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = val[id(i, j, k)] < 0;
    if (v !== val[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !v);
    if (v !== val[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !v);
    if (v !== val[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !v);
  }
  const N = new Float32Array(pos.length), e = h * .6;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
    N[i] = gx / l; N[i + 1] = gy / l; N[i + 2] = gz / l;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setIndex(idx);
  if (colorAt) tint(g, colorAt);
  return g;
}
const tmpC = new T.Color();
export function tint(g, colorAt) {
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const r = colorAt(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); (r.isColor ? tmpC.copy(r) : tmpC.set(r)).toArray(c, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
}

/* ---------- ohebná trubka: rukáv, nohavice, čepice, stuha ---------- */
const up = V(0, 0, 1), tA = V(), tB = V(), tN = V(), tT = V(), tP = V();
export class Tube {
  // rad(t, kruh úhel) → [poloměr do strany, poloměr dopředu]; color(t) → barva
  constructor(rings, seg, mat, rad, color = null, closeEnd = true) {
    this.R = rings; this.S = seg; this.rad = rad; this.closeEnd = closeEnd;
    const n = (rings + 1) * (seg + 1), g = this.g = new T.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); const uv = new Float32Array(n * 2), idx = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; uv[k * 2] = j / seg; uv[k * 2 + 1] = i / rings; if (i < rings && j < seg) idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); }
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(this.nor, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    if (color) { const c = new Float32Array(n * 3); for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { tmpC.set(color(i / rings, j / seg)); tmpC.toArray(c, (i * (seg + 1) + j) * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); }
    this.cs = Array.from({ length: seg + 1 }, (_, j) => [Math.cos(j / seg * 2 * Math.PI), Math.sin(j / seg * 2 * Math.PI)]);
    this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; this.pts = Array.from({ length: rings + 1 }, () => V());
  }
  // path(t, cíl) zapíše bod osy; ref = kam má mířit „předek“ průřezu
  set(path, ref = up) {
    const { R, S, pts, pos, nor, cs } = this;
    for (let i = 0; i <= R; i++) path(i / R, pts[i]);
    tN.copy(ref);
    let pr = this.rad(0, 0);
    for (let i = 0; i <= R; i++) {
      tT.subVectors(pts[Math.min(R, i + 1)], pts[Math.max(0, i - 1)]); const ds = tT.length() || 1e-6; tT.divideScalar(ds);
      tN.addScaledVector(tT, -tN.dot(tT)); if (tN.lengthSq() < 1e-8) tN.set(1, 0, 0).addScaledVector(tT, -tT.x); tN.normalize(); tB.crossVectors(tN, tT);
      const r0 = this.rad(Math.max(0, i - 1) / R), r1 = this.rad(Math.min(R, i + 1) / R), r = this.rad(i / R), sl = ((r1[0] + r1[1]) - (r0[0] + r0[1])) / 2 / ds;
      for (let j = 0; j <= S; j++) {
        const k = (i * (S + 1) + j) * 3, c = cs[j][0], s = cs[j][1];
        tA.set(0, 0, 0).addScaledVector(tB, c * r[0]).addScaledVector(tN, s * r[1]); tP.copy(pts[i]).add(tA);
        pos[k] = tP.x; pos[k + 1] = tP.y; pos[k + 2] = tP.z;
        tA.set(0, 0, 0).addScaledVector(tB, c * r[1]).addScaledVector(tN, s * r[0]).normalize().addScaledVector(tT, -clamp(sl, -3, 3)).normalize();
        nor[k] = tA.x; nor[k + 1] = tA.y; nor[k + 2] = tA.z;
      }
      pr = r;
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.normal.needsUpdate = true;
  }
}
// pevná trubka podél křivky z bodů
export function wire(points, r, mat, closed = false, seg = 8, taper = null) {
  const c = new T.CatmullRomCurve3(points.map(p => p.isVector3 ? p : V(...p)), closed);
  if (!taper) return new T.Mesh(new T.TubeGeometry(c, points.length * 6, r, seg, closed), mat);
  const t = new Tube(points.length * 6, seg, mat, k => { const q = r * taper(k); return [q, q]; }); t.set((k, o) => c.getPointAt(clamp(k), o)); return t.mesh;
}

/* ---------- materiály: lesk z prostředí a barevná obrysová záře (oranžová zdola zleva, fialová shora) ---------- */
export function mat(o) {
  const { rim = .9, rimP = 3, rimA = '#ff8a2a', rimB = '#8a5cff', sat = null, ...rest } = o; // sat = sytost barvy (0 šedá, 1 plná), jde měnit za běhu
  const m = new T.MeshStandardMaterial({ roughness: .6, metalness: 0, ...rest });
  if (rim) {
    const u = { uRim: { value: rim }, uRimP: { value: rimP }, uRA: { value: new T.Color(rimA) }, uRB: { value: new T.Color(rimB) }, uSat: { value: sat ?? 1 } }; m.userData.u = u;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRim,uRimP;uniform vec3 uRA,uRB;uniform float uSat;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15)))*.55,diffuseColor.rgb,uSat);')
        .replace('#include <opaque_fragment>', `float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),uRimP);
          outgoingLight+=mix(uRA,uRB,smoothstep(-.35,.75,normal.x*.45+normal.y*.8))*fr*uRim*mix(.35,1.,uSat);\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'rim';
  }
  return m;
}
export function goldMat(o = {}) { return mat({ color: '#ffc53d', metalness: .88, roughness: .27, envMapIntensity: 1.7, rim: .5, rimA: '#ff7a1a', rimB: '#ffd27a', ...o }); }

/* ---------- prostředí pro odlesky ---------- */
export function makeEnv(renderer) {
  const s = new T.Scene(), g = new T.SphereGeometry(10, 24, 16);
  s.add(new T.Mesh(tint(g, (x, y) => new T.Color('#2a1c5c').lerp(new T.Color(y > 0 ? '#5d6bd8' : '#3a1a2c'), Math.abs(y) / 10)), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })));
  const panel = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel('#fff3df', 9, 3, 7, 5, 4, 3); panel('#ff9a45', 6, -8, -1, -1, 3, 6); panel('#8d74ff', 6, 8, 2, -3, 3, 6); panel('#ffffff', 3, -4, 4, 7, 2, 4); panel('#ffc47a', 2.5, 2, -7, 3, 6, 3);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

/* ---------- drobnosti ---------- */
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
let glowT;
export function glow(color, size, opacity = .8) {
  glowT = glowT || canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowT, color, opacity, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); return s;
}
let sparkT;
export function sparkle(color, size) {
  sparkT = sparkT || canvasTex(128, 128, (x) => { x.translate(64, 64); const g = x.createRadialGradient(0, 0, 0, 0, 0, 62); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 9 : 62; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.fill(); });
  const s = new T.Sprite(new T.SpriteMaterial({ map: sparkT, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); return s;
}
let coinG;
export function coinGeo() {
  if (coinG) return coinG;
  const p = [[0, .012], [.066, .012], [.07, .018], [.088, .018], [.094, .014], [.096, .008], [.096, -.008], [.094, -.014], [.088, -.018], [.07, -.018], [.066, -.012], [0, -.012]].reverse().map(a => new T.Vector2(...a));
  const pts = []; for (let i = 0; i < p.length; i++) { pts.push(p[i]); }
  return coinG = new T.LatheGeometry(pts, 24);
}
export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
/* ---------- povrchy planet: šum na kouli převedený na obrázek ---------- */
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const q = (u, v, w) => h3(i + u, j + v, k + w); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), a), mix(q(0, 1, 0), q(1, 1, 0), a), b), mix(mix(q(0, 0, 1), q(1, 0, 1), a), mix(q(0, 1, 1), q(1, 1, 1), a), b), c);
}
export const fbm = (x, y, z, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); x = x * 2.03 + 5; y = y * 2.03 + 9; z = z * 2.03 + 3; a *= .5; } return s; };
const texC = new Map();
export function planetTex(kind, color, seed = 1) {
  const key = kind + color + seed; if (texC.has(key)) return texC.get(key);
  const W = 224, H = 112, base = new T.Color(color), hsl = {}; base.getHSL(hsl); const lite = new T.Color().setHSL((hsl.h + .06) % 1, Math.min(1, hsl.s * .9), .86), dark = new T.Color().setHSL((hsl.h + .94) % 1, Math.min(1, hsl.s * 1.05), .24), c = new T.Color(), hi = new T.Color('#ffffff');
  const t = canvasTex(W, H, x => { const im = x.createImageData(W, H), d = im.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const la = (j + .5) / H * Math.PI, lo = i / W * 2 * Math.PI, X = Math.sin(la) * Math.cos(lo) + seed * 7, Y = Math.cos(la), Z = Math.sin(la) * Math.sin(lo); let n;
      if (kind === 'plyn') { n = fbm(X * 1.2, Y * 5 + fbm(X * 2.5, Y * 2.5, Z * 2.5, 3) * 1.8, Z * 1.2, 4); n = .5 + .5 * Math.sin(n * 15 + Y * 6); c.copy(base).lerp(n > .5 ? lite : dark, Math.abs(n - .5) * 1.15); }
      else if (kind === 'more') { n = fbm(X * 2.1, Y * 2.1, Z * 2.1, 5); if (n > .5) c.copy(lite).lerp(base, smooth(.62, .5, n) * .5); else c.copy(base).lerp(dark, smooth(.5, .3, n) * .75); if (Math.abs(Y) > .84 + n * .1) c.lerp(hi, .85); }
      else if (kind === 'lava') { n = Math.abs(fbm(X * 2.4, Y * 2.4, Z * 2.4, 4) - .47) * 9; c.copy(dark).lerp(base, smooth(0, 1.3, n) * .75); c.lerp(lite, smooth(.42, 0, n)); }
      else { n = fbm(X * 3, Y * 3, Z * 3, 4); c.copy(base).lerp(dark, smooth(.35, .62, n) * .7).lerp(lite, smooth(.42, .28, n) * .7); const v = noise(X * 5, Y * 5, Z * 5); if (v > .76) c.lerp(dark, .5); else if (v > .7) c.lerp(lite, .4); }
      const k = (j * W + i) * 4; const o = c.clone().convertLinearToSRGB(); d[k] = o.r * 255; d[k + 1] = o.g * 255; d[k + 2] = o.b * 255; d[k + 3] = 255;
    } x.putImageData(im, 0, 0); }); t.wrapS = T.RepeatWrapping; texC.set(key, t); return t;
}
// plátno → kamera, ve které 1 jednotka = 1 bod návrhu a rovina z=0 přesně sedí na obdélník w×h
export function flatCam(w, h, fov = 26) { const c = new T.PerspectiveCamera(fov, w / h, 10, 6000); c.userData.d = h / 2 / Math.tan(fov * Math.PI / 360); c.position.z = c.userData.d; return c; }
export function sway(c, x, y) { const d = c.userData.d; c.position.set(Math.sin(x) * d, Math.sin(y) * d, Math.cos(x) * Math.cos(y) * d); c.lookAt(0, 0, 0); c.updateMatrixWorld(); }
export { T };
