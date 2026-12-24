// Baňky Míchacího stolu ve 3D: hladina jde za posuvníkem, při pohybu se tekutina rozhoupe. Jedna baňka se kreslí postupně pro všechna místa.
import { T, clamp, mix, mat, goldMat, glow, flatCam, sway, smooth } from './kit.js?v=8.38';
import { boot, lights, paint } from './jeviste.js?v=8.38';
const { sin, cos, PI, sqrt } = Math, TAU = PI * 2, W = 100, H = 124, R = 43, CY = -14, RI = 39.5, S = 40, N = 14, D = 8;
export function makeBanka() {
  boot(); const scene = new T.Scene(), cam = flatCam(W, H, 24), g = new T.Group(); lights(scene); scene.add(g); g.position.y = CY;
  const pr = [[0, -R]]; for (let i = 1; i <= 26; i++) { const a = -PI / 2 + i / 26 * (PI / 2 + 1.23); pr.push([cos(a) * R, sin(a) * R]); } pr.push([13.2, 44], [12.6, 50], [12.4, 62], [14.5, 65], [16, 67]);
  const glass = new T.Mesh(new T.LatheGeometry(pr.map(p => new T.Vector2(...p)), 48), mat({ color: '#d6dcff', transparent: true, opacity: .13, roughness: .04, rim: 1.35, rimP: 2.3, rimA: '#ffc9a0', rimB: '#cfc6ff', depthWrite: false, side: T.DoubleSide })); glass.renderOrder = 5; g.add(glass);
  const lip = new T.Mesh(new T.TorusGeometry(15.4, 1.5, 10, 40), goldMat()); lip.rotation.x = PI / 2; lip.position.y = 67; g.add(lip); const ring = new T.Mesh(new T.TorusGeometry(13.4, 1.3, 10, 40), lip.material); ring.rotation.x = PI / 2; ring.position.y = 45; g.add(ring);
  // tekutina: stěna koule po hladinu a zvlněná hladina
  const n = (N + 1 + D) * (S + 1), pos = new Float32Array(n * 3), geo = new T.BufferGeometry(), id = [], lm = mat({ color: '#ffffff', roughness: .22, rim: .22, rimP: 2, rimA: '#ffffff', rimB: '#ffffff', emissiveIntensity: .22, envMapIntensity: .5, side: T.DoubleSide });
  for (let i = 0; i < N + D; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j; id.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2); } geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(id); const liq = new T.Mesh(geo, lm); liq.frustumCulled = false; g.add(liq);
  const B = 9, bub = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 }), B), O = new T.Object3D(); bub.frustumCulled = false; bub.renderOrder = 3; g.add(bub); const gl = glow('#fff', 150, .3); gl.position.z = -40; g.add(gl);
  // st = {level 0–1, l, v, tilt, tv}
  return { draw(cv, st, t, dt, w, h, look) {
    if (st.l === undefined || dt <= 0) { st.l = st.level; st.v = 0; st.tilt = 0; st.tv = 0; } const acc = (st.level - st.l) * 60 - st.v * 8; st.v += acc * dt; st.l += st.v * dt; st.tv += (-st.tilt * 70 - st.tv * 2.6 + st.v * 26 * (st.s || 1)) * dt; st.tilt = clamp(st.tilt + st.tv * dt, -.4, .4);
    const y0 = mix(-RI * .93, RI * .86, clamp(st.l)), tl = st.tilt + sin(t * 1.4 + st.n) * .035, wave = (x, z) => y0 + x * tl + sin(x * .11 + t * 3 + st.n) * .8 * (1 + Math.abs(st.tv) * 1.6) + sin(z * .13 + t * 2.3) * .6; let k = 0;
    const edge = a => { let y = y0, r = 0; for (let i = 0; i < 3; i++) { r = sqrt(Math.max(1, RI * RI - y * y)); y = clamp(wave(cos(a) * r, sin(a) * r), -RI + .5, RI - .5); } return y; }, E = Array.from({ length: S + 1 }, (_, j) => edge(j / S * TAU));
    for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { const a = j / S * TAU, p0 = -PI / 2, p1 = Math.asin(E[j] / RI), p = mix(p0, p1, i / N), r = cos(p) * RI; pos[k++] = cos(a) * r; pos[k++] = sin(p) * RI; pos[k++] = sin(a) * r; }
    for (let i = 1; i <= D; i++) for (let j = 0; j <= S; j++) { const a = j / S * TAU, q = 1 - i / D, r = sqrt(Math.max(0, RI * RI - E[j] * E[j])) * q, x = cos(a) * r, z = sin(a) * r; pos[k++] = x; pos[k++] = mix(wave(x, z), E[j], q * q * q); pos[k++] = z; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); lm.color.set(st.c).multiplyScalar(.62); lm.emissive.set(st.c); gl.material.color.set(st.c); gl.material.opacity = .16 + .2 * clamp(st.l);
    for (let i = 0; i < B; i++) { const q = (t * (.22 + (i % 3) * .07) + i * .31 + st.n) % 1, y = mix(-RI * .8, y0, q), r = sqrt(Math.max(0, RI * RI - y * y)) * .8, a = i * 2.4 + st.n; O.position.set(cos(a) * r * .8, y, Math.abs(sin(a)) * r * .7 + r * .35); O.scale.setScalar((1.1 + (i % 3) * .6) * smooth(0, .15, q) * smooth(1, .85, q)); O.updateMatrix(); bub.setMatrixAt(i, O.matrix); } bub.instanceMatrix.needsUpdate = true;
    sway(cam, (look ? look.x * .12 : 0), .2); paint(scene, cam, cv, w, h);
  } };
}
