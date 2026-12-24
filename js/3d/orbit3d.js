// Orbit ve 3D: planety = náklady měsíce, raketa doletí na ty, které jsou zaplacené. Čísla a pravidla má orbit.js, tady se jen kreslí.
import { T, V, clamp, mix, smooth, mat, goldMat, glow, blob, sEll, sSph, sCap, smin, Tube, wire, planetTex, flatCam, sway, rng } from './kit.js?v=8.38';
import { boot, lights, paint, environment } from './jeviste.js?v=8.38';

const KIND = ['more', 'plyn', 'lava', 'pisek', 'plyn', 'more', 'pisek', 'plyn'];
const { sin, cos, PI } = Math, TAU = PI * 2;

export function rocket() {
  const g = new T.Group(), tilt = new T.Group(); g.add(tilt); const add = (geo, m, y = 0) => { const o = new T.Mesh(geo, m); o.position.y = y; tilt.add(o); return o; }, L = p => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 32);
  const white = mat({ color: '#f6f3ff', roughness: .3, rim: 1, rimP: 2.4 }), coral = mat({ color: '#ff5f52', roughness: .32, rim: .8, rimP: 2.4 }), vio = mat({ color: '#8d62ff', roughness: .35, rim: .9 }), gold = goldMat();
  add(L([[0, -20], [8, -20], [10.5, -14], [12, -4], [11.6, 6], [9.6, 15], [9.2, 16.5]]), white); add(L([[9.2, 16.5], [7.2, 22], [4, 28.5], [1.4, 32], [0, 32.8]]), coral); const rg = add(new T.TorusGeometry(9.4, .9, 10, 36), gold, 16.3); rg.rotation.x = PI / 2;
  add(L([[0, -25.5], [7, -25.5], [5.4, -20], [0, -20]]), mat({ color: '#3a2f63', metalness: .7, roughness: .35 }));
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + PI / 6, f = add(blob((x, y, z) => { let d = smin(sCap(x, y, z * 2.6, [9, -6, 0], [18, -20, 0], 5, 3.4), sCap(x, y, z * 2.6, [8, -16, 0], [18, -23, 0], 4, 2.6), 5); return d * .5; }, [2, -30, -4], [24, 2, 4], 30), vio); f.rotation.y = a; }
  const win = add(new T.TorusGeometry(4.6, 1.15, 12, 32), gold, 4); win.position.z = 11.2; const gl = add(new T.SphereGeometry(4.5, 24, 14), mat({ color: '#4f9bff', emissive: '#2f6cff', emissiveIntensity: .6, roughness: .08, rim: 1.2, rimA: '#bfe0ff', rimB: '#ffffff' }), 4); gl.position.z = 10.4; gl.scale.z = .45;
  const fl = new T.Group(); tilt.add(fl); fl.position.y = -25; const cone = (r, h, c, o) => { const m = new T.Mesh(L([[r * .55, 0], [r, -h * .22], [r * .72, -h * .55], [0, -h]]), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); fl.add(m); return m; }; cone(7, 38, '#ff6a2a', .75); cone(5, 27, '#ffb52e', .85); cone(3, 17, '#fff6d0', 1); const fg = glow('#ff9a3c', 60, .75); fg.position.y = -10; fl.add(fg);
  return { g, tilt, set(p, t, burn, roll) { g.position.copy(p); tilt.rotation.y = roll; fl.visible = burn > .02; fl.scale.set(burn * (1 + .12 * sin(t * 47)), burn * (1 + .22 * sin(t * 61) + .1 * sin(t * 97)), burn); fg.material.opacity = .7 * burn; } };
}
// zlaté prasátko, které hlídá domovskou planetu
function piggy() {
  const f = (x, y, z) => { let d = sEll(x, y, z, 0, 0, 0, 8.6, 7.2, 7); d = smin(d, sEll(x, y, z, 8, .6, 0, 3, 2.7, 2.9), 2); const Z = Math.abs(z); for (const lx of [-4.6, 4.4]) d = smin(d, sCap(x, y, Z, [lx, -4, 3.4], [lx, -8.6, 3.6], 2, 1.8), 1); d = smin(d, sCap(x, y, Z, [4.2, 5.4, 3.4], [5.2, 9.2, 4.6], 2, .5), .8); return d; };
  const g = new T.Group(), gold = goldMat({ color: '#ffb0b8', metalness: .45, roughness: .28, emissive: '#7a2a3a', emissiveIntensity: .35 }), dk = new T.MeshStandardMaterial({ color: '#3a1424', roughness: .3 }); g.add(new T.Mesh(blob(f, [-11, -12, -9], [13, 12, 9], 44), gold)); for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.95, 10, 8), dk); e.position.set(6.3, 2.6, s * 3.6); g.add(e); const n = new T.Mesh(new T.SphereGeometry(.6, 8, 6), dk); n.position.set(10.8, .7, s * 1.1); g.add(n); }
  g.add(wire([[-8.2, 1, 0], [-10.2, 2.6, .8], [-10.8, .8, -.6], [-12.2, 2.4, .4]], .6, gold)); const slot = new T.Mesh(new T.BoxGeometry(5, .7, 1), dk); slot.position.y = 7; g.add(slot); return g;
}

export function makeOrbit(o, W, H, pal, home, pad, pos, sizeOf) {
  boot(); const scene = new T.Scene(); lights(scene); scene.environment = environment(); const cam = flatCam(W, H), P = o.planets, at = (x, y, z = 0) => V((x / 100 - .5) * W, (.5 - y / 100) * H, z), r = rng(9), k = clamp(W / 520, .82, 1.25);
  // hvězdy ve třech hloubkách
  const N = Math.round(W * H / 1100), sp = new Float32Array(N * 3), sc = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const z = -120 - r() * 900, q = 1 - z / cam.userData.d; sp.set([(r() - .5) * W * 1.25 * q, (r() - .5) * H * 1.25 * q, z], i * 3); const c = new T.Color(['#ffffff', '#cfd6ff', '#ffe2b8', '#e4c9ff'][i % 4]).multiplyScalar(.35 + r() * .65); c.toArray(sc, i * 3); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('color', new T.BufferAttribute(sc, 3));
  const star = new T.Points(sg, new T.PointsMaterial({ size: 3.6, vertexColors: true, transparent: true, opacity: .9, map: glow('#fff', 1).material.map, blending: T.AdditiveBlending, depthWrite: false })); scene.add(star);
  for (const [x, y, s, c, a] of [[82, 12, 420, '#7a4dff', .28], [12, 78, 380, '#2f6cff', .22], [55, 55, 340, '#ff5fa8', .09]]) { const n = glow(c, s, a); n.position.copy(at(x, y, -260)); scene.add(n); }
  // planety
  const planets = P.map((p, i) => {
    const R = sizeOf(p.amountMinor) / 2 * 1.12 * k, col = pal[i % pal.length], g = new T.Group(); g.position.copy(at(pos[i].x, pos[i].y, (i % 2 ? 26 : -16))); scene.add(g);
    const m = mat({ map: planetTex(KIND[i % 8], col, i + 1), roughness: .72, rim: 1.35, rimP: 2.4, rimA: col, rimB: col, sat: 0 }), ball = new T.Mesh(new T.SphereGeometry(R, 40, 28), m); ball.rotation.z = .25 + i * .1; g.add(ball);
    const gl = glow(col, R * 5, 0); gl.position.z = -R; g.add(gl); let ring = null;
    if (i % 8 === 1 || i % 8 === 4) { ring = new T.Mesh(new T.RingGeometry(R * 1.35, R * 1.95, 64, 1), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .4, side: T.DoubleSide, depthWrite: false })); ring.rotation.set(1.22, .28, 0); g.add(ring); }
    // obruč pokrytí: jak velká část nákladu je už zaplacená
    const tr = new T.Mesh(new T.TorusGeometry(R * 1.32, 1, 8, 64), new T.MeshBasicMaterial({ color: '#8f89b8', transparent: true, opacity: .28 })), arc = p.pct > 0 && p.pct < 100 ? new T.Mesh(new T.TorusGeometry(R * 1.32, 2, 10, 64, TAU * p.pct / 100), new T.MeshBasicMaterial({ color: col })) : null; if (arc) { arc.rotation.z = PI / 2; arc.scale.y = -1; } if (!ring || p.state !== 'done') g.add(tr); if (arc) g.add(arc);
    const boom = new T.Mesh(new T.TorusGeometry(R * 1.2, 1.6, 8, 64), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); g.add(boom);
    const sat = p.state === 'done' ? 0 : p.state === 'invoiced' ? .45 : p.state === 'forecast' ? .28 : 0;
    return { g, R, m, ball, gl, ring, tr, arc, boom, sat, on: 0, onT: 0, bt: 9, col };
  });
  const hg = new T.Group(), HR = 33 * k; hg.position.copy(at(home.x, home.y, 0)); scene.add(hg); const hb = new T.Mesh(new T.SphereGeometry(HR, 48, 32), mat({ map: planetTex('more', '#2fb9c9', 21), roughness: .5, rim: 1.6, rimP: 2.2, rimA: '#5eead4', rimB: '#a9b8ff' })); hb.rotation.z = .35; hg.add(hb); const hgl = glow('#5eead4', HR * 5.2, .42); hgl.position.z = -HR; hg.add(hgl); const pig = piggy(); pig.scale.setScalar(.8 * k); hg.add(pig);
  // rampa
  const pd = new T.Group(); pd.position.copy(at(pad.x, pad.y)); scene.add(pd); const base = new T.Mesh(new T.CylinderGeometry(24, 28, 7, 32), mat({ color: '#6a5fa8', metalness: .5, roughness: .4 })); base.position.y = -4; pd.add(base); const pr = new T.Mesh(new T.TorusGeometry(24, 1.4, 8, 40), new T.MeshBasicMaterial({ color: '#5eead4' })); pr.rotation.x = PI / 2; pd.add(pr);
  // cesta: zastávky a oblouky mezi nimi
  const RS = .92 * k, stop = i => i === 0 ? at(pad.x, pad.y).add(V(0, 26 * RS, 0)) : planets[i - 1].g.position.clone().add(V(0, planets[i - 1].R + 27 * RS, 8)), OR = { x: HR * 2.3, y: HR * .62, z: HR * 1.7 }, orb = (a, out) => out.set(hg.position.x + cos(a) * OR.x, hg.position.y + sin(a) * -OR.y * .55 + 2, sin(a) * OR.z);
  const leg = i => { const A = stop(i), last = i === P.length, B = last ? orb(0, V()) : stop(i + 1), d = B.clone().sub(A), L = d.length() || 1, n = V(-d.y / L, d.x / L, 0), b = last ? -48 : (i % 2 ? -34 : 34); const c = A.clone().add(B).multiplyScalar(.5).addScaledVector(n, b).add(V(0, last ? 0 : 14, last ? 60 : 44)); return { A, B, c, p: (t, q) => { const u = 1 - t; return q.set(0, 0, 0).addScaledVector(A, u * u).addScaledVector(c, 2 * u * t).addScaledVector(B, t * t); }, d: (t, q) => q.set(0, 0, 0).addScaledVector(A, -2 * (1 - t)).addScaledVector(c, 2 - 4 * t).addScaledVector(B, 2 * t) }; };
  const legs = P.length ? Array.from({ length: P.length + 1 }, (_, i) => leg(i)) : [], dm = new T.MeshBasicMaterial({ color: '#a59fc9', transparent: true, opacity: .55 }), dot = new T.SphereGeometry(1.25, 8, 6), tm = legs.map(L => { const n = 22, im = new T.InstancedMesh(dot, dm, n), O = new T.Object3D(); for (let i = 0; i < n; i++) { L.p((i + .5) / n, O.position); O.updateMatrix(); im.setMatrixAt(i, O.matrix); } im.frustumCulled = false; scene.add(im); return im; });
  const trailM = new T.MeshBasicMaterial({ color: '#5eead4', transparent: true, opacity: .95 }), trailG = new T.MeshBasicMaterial({ color: '#5eead4', transparent: true, opacity: .22, blending: T.AdditiveBlending, depthWrite: false }), done = legs.map(L => { const a = new Tube(40, 8, trailM, () => [1.5, 1.5]), b = new Tube(40, 8, trailG, () => [5, 5]); a.mesh.visible = b.mesh.visible = false; scene.add(a.mesh, b.mesh); return { a, b, to: -1, set(k) { if (Math.abs(k - this.to) < .002) return; this.to = k; const v = k > .01; a.mesh.visible = b.mesh.visible = v; if (v) { a.set((t, q) => L.p(t * k, q)); b.set((t, q) => L.p(t * k, q)); } } }; });
  // kouř za raketou
  const SN = 70, sP = new Float32Array(SN * 3).fill(9999), sC = new Float32Array(SN * 3), smk = Array.from({ length: SN }, () => ({ l: 0, p: V(), v: V() })), smG = new T.BufferGeometry(); smG.setAttribute('position', new T.BufferAttribute(sP, 3)); smG.setAttribute('color', new T.BufferAttribute(sC, 3)); const smoke = new T.Points(smG, new T.PointsMaterial({ size: 17 * k, vertexColors: true, transparent: true, map: star.material.map, blending: T.AdditiveBlending, depthWrite: false })); smoke.frustumCulled = false; scene.add(smoke); let si = 0, sa = 0;
  const rk = rocket(); rk.g.scale.setScalar(RS); scene.add(rk.g);
  // stav letu: at = kolik planet už raketa navštívila
  const S = { at: 0, fly: null, orbiting: false, a: 0, yaw: 0, pitch: 0, vy: 0, burn: 0, hold: 0 }, pos3 = V(), tan = V(0, 1, 0), upv = V(0, 1, 0), quat = new T.Quaternion(), cA = new T.Color('#ffd98a'), cB = new T.Color('#ff5a3c'), cc = new T.Color();
  function draw(cv, t, dt, w, h, look) {
    if (S.fly) { S.fly.t += dt / S.fly.ms; const e = clamp(S.fly.t), u = e < .5 ? 2 * e * e : 1 - (2 - 2 * e) ** 2 / 2, L = legs[S.fly.i]; L.p(u, pos3); L.d(clamp(u, .02, .98), tan); tan.normalize(); const land = S.fly.i < P.length ? smooth(.82, 1, e) : 0; tan.lerp(upv, Math.max(land, smooth(.12, 0, e))).normalize(); done[S.fly.i].set(u); S.burn = mix(S.burn, 1, .2); if (S.fly.t >= 1) { const f = S.fly; S.fly = null; f.res(); } }
    else if (S.orbiting) { S.a += dt * 1.15; orb(S.a, pos3); orb(S.a + .06, tan).sub(pos3).normalize(); S.burn = mix(S.burn, .55, .1); }
    else if (legs.length) { pos3.copy(stop(S.at)); pos3.y += sin(t * 2) * 1.6; tan.lerp(upv, .15).normalize(); S.burn = mix(S.burn, 0, .12); }
    legs.forEach((_, i) => { const d = i < S.at || (i === P.length && S.orbiting); if (!(S.fly && S.fly.i === i)) done[i].set(d ? 1 : 0); tm[i].visible = !d; });
    rk.g.visible = !!legs.length; rk.g.quaternion.slerp(quat.setFromUnitVectors(upv, tan), dt <= 0 ? 1 : clamp(dt * 14)); rk.set(pos3, t, S.burn, sin(t * .8) * .5);
    sa += dt * S.burn * 46; while (sa > 1) { sa--; const q = smk[si = (si + 1) % SN]; q.l = 1; q.p.copy(pos3).addScaledVector(V(0, 1, 0).applyQuaternion(rk.g.quaternion), -40 * RS); q.v.set((Math.random() - .5) * 16, (Math.random() - .5) * 16, (Math.random() - .5) * 16); }
    smk.forEach((q, i) => { q.l -= dt * 1.25; if (q.l <= 0) { sP[i * 3 + 2] = 99999; sC.fill(0, i * 3, i * 3 + 3); return; } q.p.addScaledVector(q.v, dt); q.p.toArray(sP, i * 3); cc.copy(cB).lerp(cA, q.l).multiplyScalar(q.l * q.l * .7).toArray(sC, i * 3); }); smG.attributes.position.needsUpdate = smG.attributes.color.needsUpdate = true;
    planets.forEach((p, i) => { p.onT = i < S.at ? 1 : 0; p.on = dt <= 0 ? p.onT : mix(p.on, p.onT, 1 - Math.exp(-dt * 5)); p.bt += dt; p.m.userData.u.uSat.value = Math.max(p.sat, p.on); p.ball.rotation.y += dt * (.18 + p.on * .3); p.gl.material.opacity = p.on * .42; p.g.scale.setScalar(1 + p.on * .1 + (p.bt < .5 ? sin(p.bt / .5 * PI) * .25 : 0)); if (p.ring) p.ring.material.opacity = .14 + p.on * .42; p.tr.visible = p.on < .5; if (p.arc) p.arc.visible = p.on < .5; const b = clamp(p.bt / .95); p.boom.material.opacity = (1 - b) * .9; p.boom.scale.setScalar(1 + b * 2); });
    hb.rotation.y += dt * .16; const pa = t * .45; pig.position.set(sin(pa) * HR * .22, HR + 6.5 * k + Math.abs(sin(t * 2.4)) * 2.5, 4); pig.rotation.y = sin(pa) * .7; pig.rotation.z = sin(t * 4.8) * .05;
    star.rotation.z = sin(t * .05) * .03; star.material.opacity = .75 + .2 * sin(t * 1.3); hgl.material.opacity = .36 + .08 * sin(t * 1.7);
    S.yaw = mix(S.yaw, clamp(S.drag ?? (look ? look.x * .1 : 0), -.6, .6) + sin(t * .3) * .05, .07); S.pitch = mix(S.pitch, (look ? look.y * .05 : 0) + sin(t * .23) * .02, .06); sway(cam, S.yaw, S.pitch); paint(scene, cam, cv, w, h);
  }
  const q = V(); const proj = (v, dy = 0) => { q.copy(v); q.y -= dy; q.project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  return { S, planets, draw, fly: (i, ms) => new Promise(res => { S.fly = { i, ms: ms / 1000, t: 0, res }; }), label: i => proj(planets[i].g.position, planets[i].R * 1.32 + 5), homeLabel: () => proj(hg.position, HR + 5), padLabel: () => proj(pd.position, 9), dispose() { scene.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } };
}
