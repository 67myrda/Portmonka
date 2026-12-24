// Krypto trezor ve 3D: kulatá dveře, každá dávka = světelný prstenec, který se plní ke 3 letům. Ťuk trezor otevře a uvnitř odpočívá Skřítek na mincích.
import { T, clamp, mix, smooth, mat, goldMat, glow, flatCam, sway } from './kit.js?v=8.38';
import { boot, lights, paint, drawElf } from './jeviste.js?v=8.38';
const { sin, cos, PI } = Math, TAU = PI * 2, S = 400;
export function makeTrezor() {
  boot(); const cam = flatCam(S, S, 24), inside = new T.Scene(), door = new T.Scene(); lights(inside); lights(door);
  const L = (p, n = 72) => { const g = new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n); g.rotateX(PI / 2); return g; }, steel = mat({ color: '#6d62b8', metalness: .75, roughness: .34, rim: .7 }), dark = mat({ color: '#1c1640', metalness: .5, roughness: .5, rim: .4, side: T.DoubleSide }), gold = goldMat(), M = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  // rám a vnitřek
  M(inside, L([[186, -30], [197, -24], [199, 0], [194, 8], [184, 10], [178, 6], [176, -26]]), steel); M(inside, L([[176, 4], [170, -150], [0, -156]]), dark); const lg = glow('#ffb52e', 420, 0); lg.position.set(0, -30, -120); inside.add(lg);
  // dveře na pantu vlevo
  const hinge = new T.Group(), D = new T.Group(); hinge.position.set(-186, 0, -34); D.position.set(186, 0, 34); hinge.add(D); door.add(hinge); const hg = M(door, new T.CylinderGeometry(6, 6, 74, 20), gold, -189, 0, 8); void hg;
  M(D, L([[0, 0], [170, 0], [182, -4], [183, -24], [170, -34], [0, -34]].reverse()), dark); M(D, L([[166, 0], [170, 7], [180, 7], [184, 0], [182, -10]].reverse()), steel); const bolt = new T.InstancedMesh(new T.SphereGeometry(3.4, 12, 8), gold, 24), O = new T.Object3D(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; O.position.set(cos(a) * 175, sin(a) * 175, 7); O.scale.set(1, 1, .6); O.updateMatrix(); bolt.setMatrixAt(i, O.matrix); } D.add(bolt);
  const ringsG = new T.Group(); D.add(ringsG); const hub = new T.Group(); D.add(hub); const hubB = M(hub, L([[0, 12], [.94, 12], [1, 8], [1, -2]].reverse()), mat({ color: '#120d2a', metalness: .35, roughness: .35, rim: .5 })), hubR = M(hub, new T.TorusGeometry(1, .035, 12, 72), gold, 0, 0, 10); const spokes = new T.Group(); D.add(spokes);
  let rings = [], key = '', hubRad = 60, k = 0, open = 0, want = 0, wheel = 0, ripe = false;
  function set(d) { // d = {rings:[{r,w,p,c,ripe}], hub}
    const q = JSON.stringify(d); if (q === key) return; key = q; ringsG.clear(); spokes.clear(); k = 0; hubRad = d.hub; ripe = d.rings.some(x => x.ripe); hubB.scale.set(d.hub, d.hub, 1); hubR.scale.set(d.hub, d.hub, d.hub);
    rings = d.rings.map((x, i) => { const g = new T.Group(); ringsG.add(g); const tr = M(g, new T.TorusGeometry(x.r, x.w * .5, 10, 96), mat({ color: '#241c4e', metalness: .6, roughness: .4, rim: .35 }), 0, 0, 1); tr.scale.z = .5; const c = x.ripe ? '#ffc53d' : x.c, m = mat({ color: c, emissive: c, emissiveIntensity: x.ripe ? .75 : .5, roughness: .28, metalness: .25, rim: .6, rimA: '#ffffff', rimB: '#ffffff' }), geo = new T.TorusGeometry(x.r, x.w * .46, 14, 128), arc = M(g, geo, m, 0, 0, 4); arc.rotation.z = PI / 2; arc.scale.y = -1; const cap = new T.SphereGeometry(x.w * .46, 14, 10), a = M(g, cap, m, 0, x.r, 4), b = M(g, cap, m, 0, 0, 4), h = glow(c, x.w * 7, .8); g.add(h); void a; return { ...x, arc, b, h, n: geo.index.count, i, m }; });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, s = M(spokes, new T.CapsuleGeometry(3.4, 15, 6, 14), gold, cos(a) * (d.hub + 8), sin(a) * (d.hub + 8), 17); s.rotation.z = a - PI / 2; M(spokes, new T.SphereGeometry(6, 18, 12), gold, cos(a) * (d.hub + 20), sin(a) * (d.hub + 20), 17); }
  }
  const est = { pose: 'klid' }, tmp = document.createElement('canvas');
  let yaw = 0, pitch = 0;
  function draw(cv, t, dt, w, h, look) {
    k = dt <= 0 ? 1 : Math.min(1, k + dt / 1.7); open = dt <= 0 ? want : mix(open, want, 1 - Math.exp(-dt * 3.2)); if (Math.abs(open - want) < .002) open = want; wheel = mix(wheel, want ? 1 : 0, 1 - Math.exp(-dt * 6)); const e = 1 - (1 - k) ** 3;
    rings.forEach(r => { const p = clamp(r.p * e, .004, 1), seg = 128, n = Math.max(1, Math.round(seg * p)); /* oblouk = jen část trojúhelníků prstence */ if (r.last !== n) { r.last = n; cut(r.arc.geometry, 14, seg, n); } const a = PI / 2 - TAU * n / seg; r.b.position.set(cos(a) * r.r, sin(a) * r.r, 4); r.h.position.set(cos(a) * r.r, sin(a) * r.r, 9); r.h.material.opacity = .55 + .25 * sin(t * 2.2 + r.i); if (r.ripe) r.m.emissiveIntensity = .7 + .25 * sin(t * 1.8); });
    const oe = smooth(0, 1, open); hinge.rotation.y = -oe * 1.72; spokes.rotation.z = -wheel * 2.6 + sin(t * .4) * .06; hub.rotation.z = 0; yaw = mix(yaw, (look ? look.x * .13 : 0) + sin(t * .4) * .05, .07); pitch = mix(pitch, (look ? look.y * .1 : 0) + sin(t * .31) * .03, .07); sway(cam, yaw, pitch); lg.material.opacity = oe * .8;
    if (open < .01) { paint(inside, cam, cv, w, h, false); paint(door, cam, cv, w, h, true); return; }
    paint(inside, cam, cv, w, h); const x = cv.getContext('2d'), u = w / S; x.save(); x.beginPath(); x.arc(w / 2, h / 2, 172 * u, 0, 7); x.clip(); drawElf(tmp, est, dt, Math.round(w * .82), Math.round(w * .82)); x.globalAlpha = smooth(.1, .5, oe); x.drawImage(tmp, w * .09, h * .13); x.restore(); if (oe < .98) paint(door, cam, cv, w, h, true); // úplně otevřené dveře jsou mimo obraz
  }
  return { set, draw, toggle() { want = want ? 0 : 1; return !!want; }, get open() { return want === 1; } };
}
// TorusGeometry má trojúhelníky po řadách průřezu; na oblouk jich necháme jen prvních n dílků po obvodu
function cut(g, rad, seg, n) { const id = []; for (let j = 1; j <= rad; j++) for (let i = 1; i <= n; i++) { const a = (seg + 1) * j + i - 1, b = (seg + 1) * (j - 1) + i - 1, c = (seg + 1) * (j - 1) + i, d = (seg + 1) * j + i; id.push(a, b, d, b, c, d); } g.setIndex(id); }
