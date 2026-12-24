// Stav vesmíru ve 3D: planeta s prstencem z úlomků. Podíl barev v prstenci = podíl stavů, měsíce = zdroje. Souřadnice sedí na původní kresbu (600 × 450).
import { T, V, clamp, mix, mat, glow, planetTex, flatCam, sway, rng } from './kit.js?v=8.39';
import { boot, lights, paint } from './jeviste.js?v=8.39';
const { sin, cos, PI } = Math, TAU = PI * 2, W = 600, H = 450, X = x => x - W / 2, Y = y => H / 2 - (y + 20);
export function makePlaneta() {
  boot(); const scene = new T.Scene(); lights(scene); const cam = flatCam(W, H, 24), r = rng(4), C = V(X(300), Y(178), 0), core = new T.Group(); core.position.copy(C); scene.add(core); const tilt = new T.Group(); tilt.rotation.set(.27, 0, .21, 'ZXY'); core.add(tilt);
  const pm = mat({ map: planetTex('plyn', '#7f6cf0', 3), roughness: .62, rim: 1.5, rimP: 2.3, rimA: '#ff8f5a', rimB: '#a48bff' }), ball = new T.Mesh(new T.SphereGeometry(84, 64, 44), pm); tilt.add(ball); const gl = glow('#8a6cff', 430, .42); gl.position.z = -90; core.add(gl);
  const N = 1500, im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat({ color: '#ffffff', roughness: .35, metalness: .1, rim: .5 }), N), O = new T.Object3D(), col = new T.Color(); im.frustumCulled = false; tilt.add(im);
  const bits = Array.from({ length: N }, (_, i) => ({ u: (i + .5) / N, R: 124 + Math.pow(r(), .85) * 78, y: (r() - .5) * 5, s: 1.5 + r() * r() * 4.6, a: r() * 6, w: .5 + r() * 1.5, c: new T.Color('#8b7cf6'), k: .8 + r() * .35 }));
  const haze = new T.Mesh(new T.RingGeometry(122, 204, 96, 1), new T.MeshBasicMaterial({ color: '#b7a5ff', transparent: true, opacity: .1, side: T.DoubleSide, depthWrite: false })); haze.rotation.x = PI / 2; tilt.add(haze);
  const N2 = 240, sp = new Float32Array(N2 * 3); for (let i = 0; i < N2; i++) sp.set([(r() - .5) * 1100, (r() - .5) * 800, -200 - r() * 600], i * 3); const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); scene.add(new T.Points(sg, new T.PointsMaterial({ size: 4, color: '#dcd6ff', transparent: true, opacity: .55, map: gl.material.map, blending: T.AdditiveBlending, depthWrite: false })));
  let moons = [], segs = [], sel = null, yaw = 0, pitch = 0, first = true, tint = '#7f6cf0';
  function set(d) { // d = {segs:[{c,p}], moons:[{x,y,r,c,s}], sel, tint}
    segs = d.segs; sel = d.sel; if (d.tint !== tint) { tint = d.tint; pm.map = planetTex('plyn', tint, 3); }
    d.moons.forEach((m, i) => { let q = moons[i]; if (!q || q.c !== m.c || q.r !== m.r) { if (q) scene.remove(q.g); const g = new T.Group(), mm = mat({ map: planetTex(['pisek', 'more', 'plyn', 'lava'][i % 4], m.c, i + 11), roughness: .6, rim: 1.4, rimP: 2.3, rimA: m.c, rimB: '#ffffff' }), b = new T.Mesh(new T.SphereGeometry(m.r, 36, 26), mm), h = glow(m.c, m.r * 5, .35); h.position.z = -m.r; g.add(b, h); scene.add(g); q = moons[i] = { g, b, h, m: mm, c: m.c, r: m.r, k: 1 }; } Object.assign(q, { x: m.x, y: m.y, s: m.s }); }); while (moons.length > d.moons.length) scene.remove(moons.pop().g);
  }
  function draw(cv, t, dt, w, h, look, drag) {
    ball.rotation.y += dt * .14; const f = first ? 1 : 1 - Math.exp(-dt * 4); first = false; let acc = 0, j = 0; const B = segs.map(s => acc += s.p);
    for (let i = 0; i < N; i++) { const b = bits[i]; while (j < B.length - 1 && b.u * acc > B[j]) j++; if (segs[j]) b.c.lerp(col.set(segs[j].c), f); const a = b.u * TAU - t * .07; O.position.set(cos(a) * b.R, b.y, sin(a) * b.R); O.rotation.set(b.a + t * b.w, b.a, 0); O.scale.setScalar(b.s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, col.copy(b.c).multiplyScalar(b.k)); } im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    moons.forEach((m, i) => { const on = sel === m.s; m.k = mix(m.k, on ? 1.2 : 1, .12); const [dx, dy] = moonShift(i, t); m.g.position.set(X(m.x) + dx, Y(m.y) - dy, 0); m.g.scale.setScalar(m.k); m.b.rotation.y += dt * .35; m.m.userData.u.uSat.value = mix(m.m.userData.u.uSat.value, sel && !on ? .25 : 1, .12); m.h.material.opacity = on ? .7 : sel ? .1 : .32; });
    gl.material.opacity = .38 + .08 * sin(t * 1.3); yaw = mix(yaw, clamp(drag || 0, -.7, .7) + (look ? look.x * .06 : 0) + sin(t * .25) * .04, .08); pitch = mix(pitch, (look ? look.y * .05 : 0), .06); core.rotation.set(-pitch, yaw * 1.2, 0); sway(cam, 0, 0); paint(scene, cam, cv, w, h);
  }
  return { set, draw };
}
export const moonShift = (i, t) => [Math.sin(t * .5 + i * 1.7) * 9, Math.sin(t * .8 + i * 2.1) * 6];
