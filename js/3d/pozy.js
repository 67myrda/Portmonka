// 12 póz Skřítka: každá nastaví kostru v čase a má vlastní rekvizity (mince, žárovka, přesýpací hodiny…).
import { T, V, clamp, mix, smooth, sEll, sSph, smin, blob, Tube, wire, mat, goldMat, canvasTex, glow, sparkle, coinGeo, rng } from './kit.js?v=8.38';

const { sin, cos, PI } = Math, TAU = PI * 2;
const hand = (P, k, p, kind, palm, pole, dir = null) => Object.assign(P.hand[k], { p, kind, palm, dir }, pole ? { pole } : {});
const foot = (P, k, p, r, pole) => Object.assign(P.foot[k], { p, r }, pole ? { pole } : {});
const breathe = (P, t, k = 1) => { const b = sin(t * 2.1) * k; P.hips[1] += b * .006; P.chest[0] += b * .012; P.head[0] -= b * .018; };
// sezení na hromadě mincí: nohy dopředu, chodidla se pohupují
function sit(P, t, y = .36) {
  P.hips = [0, y, -.02]; P.chest = [.04, 0, 0];
  foot(P, 0, [-.15, y - .3 + sin(t * 1.7) * .008, .33], [-.55 + sin(t * 1.7) * .1, -.35, 0], [-.35, .9, .5]);
  foot(P, 1, [.17, y - .31, .34], [-.6 + sin(t * 1.7 + 1.4) * .1, .4, 0], [.35, .9, .5]);
}

// cam: kam se dívat a jak velký výřez (výška scény v jednotkách)
export const POSES = {
  klid: { cam: { at: [.0, .66, 0], h: 1.94, yaw: .5, pitch: .2 }, noLook: true, set(P, t) {
    P.root = [-.1, 0, 0]; P.hips = [.06, .34, 0]; P.chest = [-.95, .1, .1]; P.head = [-.38 + sin(t * 1.4) * .02, .22, .06]; const b = sin(t * 1.4); P.hips[1] += b * .008; P.chest[0] += b * .018;
    hand(P, 0, [-.2, .92, -.5], 'dlan', [.4, .2, 1], [-1, .1, .2], [.9, .1, -.1]); hand(P, 1, [.3, .93, -.46], 'dlan', [-.4, .2, 1], [1, .1, .2], [-.9, .1, -.1]);
    foot(P, 0, [-.02, .16, .5], [-1.1, -.12, 0], [-.3, 1, .3]); foot(P, 1, [.04, .3, .5], [-1.0 + sin(t * 2.8) * .1, .3 + sin(t * 2.8) * .12, 0], [.35, 1, .2]);
    Object.assign(P.face, { happy: 1, smile: .85, mw: .95, bh: .35 }); } },

  hura: { cam: { at: [0, 1.08, 0], h: 2.5, yaw: 0, pitch: .04 }, set(P, t) {
    const c = (t * 1.05) % 1, air = clamp((c - .16) / .72), up = c > .16 && c < .88 ? 4 * air * (1 - air) : 0, sq = c < .16 ? sin(c / .16 * PI) : c > .88 ? sin((c - .88) / .12 * PI) * .8 : 0;
    P.root = [0, up * .34, 0]; P.rot = [0, sin(t * .9) * .28, 0]; P.hips = [0, .6 - sq * .13, 0]; P.chest = [-.1 + sq * .22, 0, sin(t * 3.3) * .07 * (up > 0)]; P.head = [-.12 + sq * .15, 0, .1 * sin(t * 2.2)];
    hand(P, 0, [-.38, mix(1.0, 1.32, up) - sq * .15, .1], 'pest', [.2, 0, 1], [-1, -.5, -.3]); hand(P, 1, [.4, mix(.98, 1.38, up) - sq * .15, .12], 'pest', [-.2, 0, 1], [1, -.5, -.3]);
    foot(P, 0, [-.17, .02 + up * .27, -.22 * up], [.95 * up, -.3, 0], [-.4, 0, 1]); foot(P, 1, [.2, .02 + up * .06, .1 * up], [-.25 * up, .35, 0], [.5, 0, 1]);
    Object.assign(P.face, { open: .85, smile: 1, mw: 1.1, bh: .8 + up * .4 }); P.ear = up * .12 - sq * .1; } },

  laborator: { cam: { at: [.04, 1.06, 0], h: 2.24, yaw: 0, pitch: .06 }, set(P, t) {
    P.coat = true; breathe(P, t); const s = sin(t * 2.4); P.rot = [0, .1, 0]; P.head = [.1, .28 + s * .04, -.05]; P.chest = [.03, .14, 0];
    hand(P, 0, [.05, .72, .3], 'drzi', [.3, 1, .1], [-1, -.4, .1], [1, .05, .2]); hand(P, 1, [.36 + s * .018, .97 + cos(t * 2.4) * .012, .24], 'drzi', [-.6, 0, .6], [1, -.7, -.2], [-.2, .9, .2]);
    foot(P, 0, [-.16, 0, .02], [0, -.45, 0]); foot(P, 1, [.17, 0, .05], [0, .45, 0]); Object.assign(P.face, { lx: .55, ly: -.1, open: .42 + .1 * s, smile: .9, bh: .6 }); } },

  napad: { cam: { at: [.05, 1.06, 0], h: 2.3, yaw: 0, pitch: .05 }, set(P, t) {
    const s = sin(t * 4.2), h = Math.abs(sin(t * 2.1)); P.root = [0, h * .05, 0]; P.rot = [0, 0, -.05 + s * .025]; P.chest = [-.08, .08, .05]; P.head = [-.1 - h * .05, .02, .1 + s * .03];
    hand(P, 0, [.12, .7, .27], 'drzi', [.1, .5, 1], [-1, -.6, .4], [1, .1, .15]); hand(P, 1, [.42, 1.3 + h * .05, .05], 'ukaz', [-.2, 0, 1], [1, -.8, -.2], [.12, 1, 0]);
    foot(P, 0, [-.26, .2 + h * .05, .12], [-.55, -.7, .2], [-.8, .4, 1]); foot(P, 1, [.12, 0, .02], [0, .35, 0]); Object.assign(P.face, { happy: 1, open: .75, smile: 1, bh: .8, mw: 1.05 }); } },

  nesedi: { cam: { at: [.08, 1.03, 0], h: 2.2, yaw: 0, pitch: .06 }, noLook: true, set(P, t) {
    const s = sin(t * 1.1); breathe(P, t); P.chest = [.2, .3, 0]; P.hips = [-.04, .57, -.03]; P.head = [.13, .36 + s * .07, -.1 + s * .02];
    hand(P, 0, [-.02 + s * .02, .93, .47], 'pest', [.8, .2, -.2], [-.6, -1, .1], [.05, 1, .1]); hand(P, 1, [.36, .9, .28], 'drzi', [-.8, 0, .2], [1, -.9, -.2], [.3, .6, .5]);
    foot(P, 0, [-.18, 0, .06], [0, -.35, 0]); foot(P, 1, [.12, 0, -.05], [0, .5, 0]); Object.assign(P.face, { lx: .55 + s * .2, ly: -.25, smile: -.35, open: .06, mw: .55, bh: .1, bs: .9, ba: -.5, lid: .15, mouthX: .02, lupa: 1 }); } },

  otazka: { cam: { at: [.06, .9, 0], h: 2.02, yaw: 0, pitch: .1 }, set(P, t) {
    sit(P, t); breathe(P, t); P.chest = [.12, 0, -.02]; P.head = [-.12, .12 + sin(t * .7) * .05, -.12 + sin(t * .9) * .03];
    hand(P, 1, [.055, .765, .33], 'pest', [-.3, .4, -.8], [.9, -.9, .4], [-.25, .9, -.1]); hand(P, 0, [.05, .42, .27], 'dlan', [0, -1, .1], [-1, -.3, .3], [1, .05, .2]);
    Object.assign(P.face, { lx: .75 + sin(t * .7) * .1, ly: .7, smile: -.25, mw: .5, bh: .5, bs: .7, ba: .35, lid: .12, mouthX: -.02 }); } },

  pracuje: { cam: { at: [.06, .8, 0], h: 1.86, yaw: 0, pitch: .14 }, set(P, t) {
    sit(P, t, .22); foot(P, 0, [-.32, .05, .3], [-.9, -.6, 0], [-.6, .8, .3]); foot(P, 1, [.12, .01, .42], [-.7, .35, 0], [.6, .9, .2]); const c = t % 2.4 / 2.4, up = c < .5 ? smooth(0, .5, c) : 1 - smooth(.5, .62, c);
    P.chest = [.14, .22, -.03]; P.head = [.12 + up * .06, .3, -.05]; const y = mix(.76, .58, smooth(.5, .62, c)) + (c > .62 ? smooth(.62, 1, c) * .18 : 0);
    hand(P, 1, [.4 + up * .03, .5 + up * .22 * (c < .5 ? 1 : 1), .25], 'drzi', [-.1, -1, .1], [.8, .3, -.4], [.3, -.6, .3]); hand(P, 0, [-.18, .46 + sin(t * 2.6) * .015, .33], 'drzi', [.2, 1, 0], [-1, -.5, 0], [.5, .1, .9]);
    Object.assign(P.face, { lx: .5, ly: -.5 + up * .3, smile: .95, open: .28 + up * .25, bh: .5 }); } },

  prusecik: { cam: { at: [0, 1.04, 0], h: 2.2, yaw: 0, pitch: .05 }, set(P, t) {
    breathe(P, t); const s = sin(t * 1.8); P.root = [0, 0, 0]; P.hips = [0, .56, 0]; P.head = [.1, s * .16, -s * .05]; P.chest = [.06, s * .1, 0];
    hand(P, 0, [-.24, .82 + s * .05, .27], 'pest', [.6, 0, .6], [-1, -.5, 0], [.2, .7, .4]); hand(P, 1, [.26, .84 - s * .05, .27], 'pest', [-.6, 0, .6], [1, -.5, 0], [-.2, .7, .4]);
    foot(P, 0, [-.21, 0, .03], [0, -.55, 0], [-.7, 0, 1]); foot(P, 1, [.21, 0, .03], [0, .55, 0], [.7, 0, 1]); Object.assign(P.face, { ly: -.35, lx: s * .2, smile: 1, open: .4, bh: .7 }); } },

  smutny: { cam: { at: [.02, .88, 0], h: 2.02, yaw: 0, pitch: .1 }, set(P, t) {
    sit(P, t); const b = sin(t * 1.2); P.chest = [.2 + b * .015, .05, .05]; P.head = [.16 + b * .02, .1, .16];
    hand(P, 0, [-.225, .745, .27], 'pest', [.7, .5, -.3], [-1, -.8, .3], [.1, 1, -.05]); hand(P, 1, [.4, .74 + b * .01, .24], 'drzi', [-.2, 0, 1], [1, -.9, -.1], [.2, .9, .2]);
    Object.assign(P.face, { smile: -1, mw: .6, bh: .5, ba: 1.1, lid: .45, lx: .35, ly: -.5 }); P.ear = -.3; } },

  tajemstvi: { cam: { at: [-.03, 1.06, 0], h: 2.24, yaw: 0, pitch: .04 }, set(P, t) {
    breathe(P, t); const s = sin(t * 1.3); P.root = [0, 0, 0]; P.rot = [0, -.12, 0]; P.hips = [.03 + s * .012, .59, 0]; P.chest = [.05, .16, .04]; P.head = [.06, .12, -.13 + s * .03];
    hand(P, 1, [.085, .965, .43], 'ukaz', [0, 0, -1], [1, -.8, .3], [-.06, 1, -.04]); hand(P, 0, [-.27, .68, -.18], 'drzi', [-.2, .3, -1], [-1, 0, -.1], [-.3, -.35, -.5]);
    foot(P, 0, [-.12, 0, .02], [0, -.35, 0]); foot(P, 1, [.13, 0, .03], [0, .45, 0]); Object.assign(P.face, { lx: .8, ly: .25, smile: .85, skew: .6, mw: .95, bh: .3, bs: 1, lid: .1 }); } },

  vzorec: { cam: { at: [.2, .9, 0], h: 2.1, yaw: 0, pitch: .1 }, set(P, t) {
    sit(P, t); breathe(P, t); const s = sin(t * 2); P.chest = [.02, .16, 0]; P.head = [-.02, .2 + sin(t * .8) * .06, -.06];
    hand(P, 0, [.12, .72 + s * .025, .37], 'ukaz', [.2, -.3, -1], [-1, -.7, .2], [1, .35, -.1]); hand(P, 1, [.39, .99, .1], 'drzi', [.1, -.2, 1], [1, -.6, -.4], [.2, .9, .1]);
    Object.assign(P.face, { lx: .55, smile: 1, open: .5, bh: .6 }); } },

  cas: { cam: { at: [.03, 1.13, 0], h: 2.62, yaw: 0, pitch: .06 }, set(P, t) {
    const s = sin(t * 2.2); P.root = [0, .3 + s * .05, 0]; P.rot = [0, 0, .06 + sin(t * 1.1) * .06]; P.hips = [-.12, .66, 0]; P.chest = [.02, .2, .22]; P.head = [-.05, .06, .02];
    hand(P, 0, [-.52, 1.24 + s * .03, .08], 'dlan', [.1, 0, 1], [-1, -.6, -.2], [-.35 + sin(t * 7) * .22, 1, 0]); hand(P, 1, [.2, 1.02, .2], 'drzi', [.1, -1, .2], [1, .1, .4], [.8, -.1, .3]);
    foot(P, 0, [-.32, .24, .2], [-.6, -.6, 0], [-.6, .7, .8]); foot(P, 1, [.02, .26, .25], [.25, .4, 0], [.3, .7, 1]); Object.assign(P.face, { open: .7, smile: 1, bh: .8, lx: .15 }); P.ear = .05 + s * .04; } }
};

/* ---------------- rekvizity ---------------- */
const G = {}; const gold = () => G.gold || (G.gold = goldMat({ emissive: '#8a5200', emissiveIntensity: .35 }));
const glass = (c = '#cfe0ff', o = .15) => mat({ color: c, transparent: true, opacity: o, roughness: .04, metalness: 0, rim: 1.5, rimP: 2.2, rimA: '#ffd9a0', rimB: '#d5c8ff', depthWrite: false, side: T.DoubleSide });
const M = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !m.transparent; g.add(o); return o; };
const lathe = (pts, seg = 40) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg);

// hromada mincí: sloupky a rozházené mince; spots = [x, z, počet]
function pile(g, spots, loose, seed = 7, s = 1.05) {
  const r = rng(seed), items = [], o = new T.Object3D();
  for (const [x, z, n] of spots) for (let i = 0; i < n; i++) items.push([x + (r() - .5) * .02, .02 + i * .0385 * s, z + (r() - .5) * .02, (r() - .5) * .05, r() * 6, (r() - .5) * .05]);
  for (const [x, y, z, rx, rz] of loose) items.push([x, y, z, rx, r() * 6, rz]);
  const m = new T.InstancedMesh(coinGeo(), gold(), items.length); items.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[3], q[4], q[5], 'XZY'); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m;
}
const throne = g => pile(g, [[0, -.02, 7], [-.17, -.04, 7], [.17, -.04, 7], [-.09, -.19, 8], [.1, -.19, 8], [0, .13, 5], [-.33, -.05, 10], [.35, -.03, 6], [-.27, -.24, 7], [.3, -.22, 9], [.46, -.14, 4], [-.48, -.02, 4]],
  [[-.44, .1, .16, 1.0, .25], [.4, .05, .2, .25, -.1], [-.2, .03, .34, .12, 0], [.5, .02, .1, 0, 0], [.02, .025, .36, .05, .1], [-.56, .02, .13, 0, .05], [.24, .025, .42, 0, .08], [-.36, .025, .36, .02, 0]]);
// lehké padající věci s vlastním pohybem
function swarm(g, n, geo, m, place) { const im = new T.InstancedMesh(geo, m, n), o = new T.Object3D(); im.frustumCulled = false; g.add(im); return t => { for (let i = 0; i < n; i++) { o.scale.setScalar(1); place(o, i, t); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; }; }
function stars(g, list) { const ss = list.map(([x, y, z, s, c = '#ffe3a0']) => { const q = sparkle(c, s); q.position.set(x, y, z); g.add(q); return [q, s]; }); return t => ss.forEach(([q, s], i) => { const k = Math.max(0, sin(t * 1.9 + i * 2.3)); q.scale.setScalar(s * (.25 + .85 * k)); q.material.rotation = t * .3 + i; }); }
function chartTex(w, h, frame) { return canvasTex(w, h, (x) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#16105a'); g.addColorStop(1, '#2a1178'); if (frame) { x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(130,150,255,.25)'; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, h * i / 6); x.lineTo(w, h * i / 6); x.moveTo(w * i / 6, 0); x.lineTo(w * i / 6, h); x.stroke(); } } }); }
// rostoucí graf ze sloupců se šipkou
function bars(g, w, h, d, seed = 0) {
  const cs = ['#59c8ff', '#7d8bff', '#c07bff', '#ff9a4d'], hs = [.32, .48, .7, .95], bs = cs.map((c, i) => { const b = M(g, new T.BoxGeometry(w * .17, 1, d), mat({ color: c, emissive: c, emissiveIntensity: .75, roughness: .35, rim: .3 }), (i - 1.5) * w * .235, 0, 0); return b; });
  const arrow = wire([[-w * .46, h * .3, d], [-w * .15, h * .52, d], [w * .1, h * .66, d], [w * .4, h * 1.02, d]], w * .03, mat({ color: '#ffd25a', emissive: '#ffb52e', emissiveIntensity: .8 })); g.add(arrow); const tip = M(g, new T.ConeGeometry(w * .085, w * .17, 16), arrow.material, w * .43, h * 1.07, d); tip.rotation.z = -.68;
  return t => bs.forEach((b, i) => { const q = h * hs[i] * (.92 + .08 * sin(t * 2 + i * 1.3 + seed)); b.scale.y = q; b.position.y = q / 2; });
}
const shadowDisc = (() => { let t; return (g, r, y = .002) => { t = t || canvasTex(128, 128, x => { const q = x.createRadialGradient(64, 64, 4, 64, 64, 63); q.addColorStop(0, 'rgba(4,2,20,.62)'); q.addColorStop(.6, 'rgba(4,2,20,.28)'); q.addColorStop(1, 'rgba(4,2,20,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }); const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = y; m.scale.set(r * 2, r * 1.4, 1); m.renderOrder = -1; g.add(m); return m; }; })();
const flat = (() => { const g = new T.BoxGeometry(.05, .1, .003); return g; })();

const BUILD = {
  klid(g) {
    const spots = [[0, 0, 7], [-.18, 0, 8], [.18, .02, 6], [0, -.19, 11], [-.2, -.19, 12], [.2, -.18, 10], [-.05, -.36, 15], [.17, -.37, 14], [-.25, -.37, 13], [-.4, -.12, 7], [-.42, -.31, 9], [.4, -.1, 5], [.39, -.29, 8], [-.57, -.18, 3], [.58, -.16, 3], [.02, .19, 4], [-.19, .19, 4], [.22, .2, 3], [.42, .1, 2], [-.4, .1, 3], [.05, .37, 2], [.0, -.5, 16], [.2, -.52, 14], [-.22, -.52, 13]];
    pile(g, spots, [[-.6, .07, .06, 1.1, .3], [.62, .05, .05, .3, -.4], [-.32, .04, .32, .3, .15], [.3, .05, .36, .2, -.1], [-.72, .02, -.02, 0, 0], [.74, .02, -.08, 0, 0], [-.1, .1, .3, .3, .1], [.5, .13, -.2, .2, -.6], [-.5, .2, -.22, .2, .5], [.5, .02, .3, 0, .06], [-.5, .02, .28, 0, 0]], 11, 1.12); shadowDisc(g, .95);
    const s = stars(g, [[-.5, .5, .1, .16], [.55, .42, .1, .13], [.3, .2, .45, .12], [-.3, .16, .45, .1]]); return s;
  },
  hura(g) {
    const r = rng(5), C = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU + r() * .3; return { x: cos(a) * (.68 + r() * .28), z: -.28 + r() * .45, v: .42 + r() * .25, o: r(), s: .9 + r() * .75, sp: 2 + r() * 3 }; });
    const coins = swarm(g, C.length, coinGeo(), gold(), (o, i, t) => { const c = C[i], y = 2.2 - ((c.o * 2.4 + t * c.v) % 2.4); o.position.set(c.x + sin(t + i) * .03, y, c.z); o.rotation.set(1.2 + sin(t * c.sp * .5 + i), t * c.sp * .6 + i, i); o.scale.setScalar(c.s * smooth(-.2, .15, y) * smooth(2.2, 1.95, y)); });
    const F = Array.from({ length: 26 }, () => ({ x: (r() - .5) * 2.1, z: (r() - .5) * .8, v: .3 + r() * .4, o: r(), a: r() * 6 })), conf = swarm(g, F.length, flat, mat({ color: '#ffc24a', metalness: .6, roughness: .3, emissive: '#a34a00', emissiveIntensity: .5, side: T.DoubleSide }), (o, i, t) => { const c = F[i], y = 2.2 - ((c.o * 2.4 + t * c.v) % 2.4); o.position.set(c.x + sin(t * 2 + c.a) * .06, y, c.z); o.rotation.set(t * 3 + c.a, t * 2 + c.a, c.a); o.scale.setScalar(smooth(-.2, .1, y) * smooth(2.2, 2, y)); });
    const sh = shadowDisc(g, .42), s = stars(g, [[-.75, 1.6, .2, .2], [.8, 1.2, .2, .22], [.6, 1.9, .1, .16], [-.6, .5, .2, .17], [.75, .4, .2, .15]]); return (t, st, P) => { coins(t); conf(t); s(t); sh.scale.setScalar(.84 - P.root[1] * 1.1); sh.scale.y *= .7; };
  },
  laborator(g) {
    const f = new T.Group(); g.add(f); f.position.set(.24, .78, .33); f.rotation.z = -.14; const prof = [[0, -.13], [.07, -.128], [.12, -.1], [.143, -.045], [.14, .015], [.11, .068], [.06, .108], [.042, .14], [.04, .22], [.052, .232]];
    const liq = [[0, -.122], [.066, -.12], [.113, -.095], [.134, -.045], [.131, .012], [.124, .03], [0, .03]]; M(f, lathe(liq), mat({ color: '#8a1fd8', emissive: '#8a12d8', emissiveIntensity: .7, roughness: .25, rim: .7, rimA: '#ff4ac8', rimB: '#ff8ae6' })); M(f, lathe(prof), glass('#e6d0ff', .16)).renderOrder = 3;
    const gl = glow('#b030ff', .62, .3); gl.position.y = -.04; f.add(gl); const bub = swarm(f, 9, new T.SphereGeometry(.013, 10, 8), mat({ color: '#ffb8f5', emissive: '#ff7ae6', emissiveIntensity: 1 }), (o, i, t) => { const k = (t * .5 + i * .37) % 1; o.position.set(sin(i * 2.4) * .07 * (1 - k * .4), mix(-.1, .03, k), cos(i * 2.4) * .07 + .03); o.scale.setScalar(sin(k * PI)); });
    const steam = Array.from({ length: 9 }, (_, i) => { const s = glow(i % 2 ? '#c55bff' : '#ff8ae0', .2, .5); f.add(s); return s; }), cs = swarm(f, 4, coinGeo(), gold(), (o, i, t) => { const k = (t * .22 + i / 4) % 1; o.position.set(.12 + k * .2 + sin(k * 7 + i) * .05, .3 + k * .62, 0); o.rotation.set(1.3 + sin(t + i) * .5, t * 2 + i, 0); o.scale.setScalar(.75 * sin(k * PI)); }), sh = shadowDisc(g, .42);
    return t => { bub(t); cs(t); steam.forEach((s, i) => { const k = (t * .3 + i / 9) % 1; s.position.set(sin(k * 6 + i) * .05 + k * .3, .26 + k * .6, 0); s.scale.setScalar(.1 + k * .26); s.material.opacity = .55 * sin(k * PI); }); };
  },
  napad(g) {
    const b = new T.Group(); g.add(b); b.position.set(.2, .86, .34); b.rotation.z = -.16; const pr = [[.075, -.27], [.082, -.22], [.11, -.16], [.18, -.06], [.222, .05], [.225, .13], [.195, .215], [.13, .28], [.06, .308], [0, .314]]; const gls = M(b, lathe(pr, 48), glass('#ffe2a0', .17)); gls.renderOrder = 4;
    for (let i = 0; i < 4; i++) { const r = M(b, new T.TorusGeometry(.076 - i * .003, .014, 10, 30), gold(), 0, -.285 - i * .026, 0); r.rotation.x = PI / 2; } M(b, new T.SphereGeometry(.04, 16, 10), mat({ color: '#3a2a52', metalness: .5, roughness: .3 }), 0, -.385, 0).scale.y = .6; M(b, new T.CylinderGeometry(.07, .066, .1, 24), gold(), 0, -.32, 0);
    const c = new T.Group(); b.add(c); c.position.set(0, -.12, .02); c.scale.setScalar(.92); const up = bars(c, .3, .24, .03), gl = glow('#ffb52e', 1.05, .6); b.add(gl); const s = stars(g, [[.62, 1.42, .1, .2], [.6, .75, .3, .18], [-.6, 1.3, .1, .15], [.5, 1.62, 0, .12]]), sh = shadowDisc(g, .36);
    return (t, st, P) => { up(t); s(t); gl.material.opacity = .5 + .16 * sin(t * 4.2); b.position.y = .86 + P.root[1]; b.rotation.z = -.16 + sin(t * 4.2) * .03; };
  },
  nesedi(g) {
    const l = new T.Group(); g.add(l); const r = M(l, new T.TorusGeometry(.142, .017, 14, 48), gold()), gl = M(l, new T.SphereGeometry(.14, 28, 10, 0, TAU, 0, .7), glass('#bcd8ff', .2)); gl.rotation.x = PI / 2; gl.position.z = -.105; const h = M(l, new T.CapsuleGeometry(.021, .2, 6, 14), mat({ color: '#4a2412', roughness: .35 }), 0, -.29, 0); M(l, new T.CylinderGeometry(.024, .024, .04, 16), gold(), 0, -.165, 0);
    const tx = canvasTex(256, 640, (x, w, q) => { const k = x.createLinearGradient(0, 0, w, q); k.addColorStop(0, '#dfe4ff'); k.addColorStop(1, '#b9b4ff'); x.fillStyle = k; x.fillRect(0, 0, w, q); const cs = ['#4b57d8', '#8b5cf6', '#f59e3b', '#5eead4']; for (let i = 0; i < 17; i++) { const y = 56 + i * 33; x.fillStyle = '#5560d6'; x.globalAlpha = .8; x.fillRect(24, y, 60 + (i * 37 % 70), 9); x.globalAlpha = 1; x.fillStyle = cs[i * 7 % 4]; x.fillRect(182, y - 2, 48, 13); } });
    const sheet = new T.Group(); g.add(sheet); sheet.position.set(.42, .02, .28); sheet.rotation.set(0, -.3, -.09); const N = 40, pg = new T.PlaneGeometry(.3, 1, 1, N), pp = pg.attributes.position; const curve = k => k < .14 ? [.055 - .055 * cos((1 - k / .14) * 4.6 - .3) , .1 - .055 * sin((1 - k / .14) * 4.6 - .3)] : k > .88 ? [-.02 - (k - .88) / .12 * .05 - .035 * sin((k - .88) / .12 * 4), .96 + .03 * sin((k - .88) / .12 * 3)] : [mix(.03, -.02, (k - .14) / .74) + sin((k - .14) / .74 * PI) * -.05, mix(.13, .96, (k - .14) / .74)];
    const paper = M(sheet, pg, mat({ map: tx, side: T.DoubleSide, roughness: .7, rim: .9, emissive: '#7d85ff', emissiveIntensity: .22 })), shp = t => { for (let i = 0; i <= N; i++) { const k = 1 - i / N, c = curve(k); for (let j = 0; j < 2; j++) { const q = i * 2 + j; pp.setY(q, c[1]); pp.setZ(q, c[0] + sin(k * 5 - t * 1.6) * .012 * k); } } pp.needsUpdate = true; pg.computeVertexNormals(); }; shp(0); for (const [y, z] of [[.075, .055], [.97, -.045]]) { const c = M(sheet, new T.CylinderGeometry(.034, .034, .31, 20), paper.material, 0, y, z); c.rotation.z = PI / 2; for (const s of [-1, 1]) { const k = M(sheet, new T.SphereGeometry(.024, 14, 10), gold(), s * .165, y, z); } } shadowDisc(g, .5);
    return (t, st, P, el) => { shp(t); const H = el.arms[0].h.position, E = V(-.135, .02, .42).applyMatrix4(el.head.matrix); l.position.copy(E); l.rotation.set(0, .3, Math.atan2(H.x - E.x, E.y - H.y)); };
  },
  otazka(g) {
    throne(g); shadowDisc(g, .72); const q = new T.Group(); g.add(q); q.position.set(.62, 1.32, .05); const m = goldMat({ emissive: '#c06a00', emissiveIntensity: .55 }); q.add(wire([[-.105, .11, 0], [-.075, .185, 0], [0, .215, 0], [.085, .18, 0], [.1, .1, 0], [.045, .03, 0], [.005, -.02, 0], [0, -.075, 0]], .036, m, false, 16)); M(q, new T.SphereGeometry(.036, 16, 12), m, -.105, .11, 0); M(q, new T.SphereGeometry(.036, 16, 12), m, 0, -.075, 0); M(q, new T.SphereGeometry(.044, 20, 14), m, 0, -.175, 0); const gl = glow('#ffb52e', .8, .45); q.add(gl); const s = stars(g, [[.34, 1.45, .1, .13], [.78, 1.1, .1, .15], [-.45, .5, .2, .12]]);
    return t => { s(t); q.position.y = 1.28 + sin(t * 1.8) * .035; q.rotation.y = sin(t * 1.1) * .55; q.rotation.z = -.1 + sin(t * .9) * .06; };
  },
  pracuje(g) {
    pile(g, [[0, -.05, 4], [-.17, -.05, 4], [.17, -.08, 4], [.0, -.22, 5], [.24, -.2, 7], [-.24, -.2, 5], [.43, .23, 8], [.63, .1, 5], [.62, .3, 3], [.25, .32, 3], [.55, -.1, 9], [-.42, -.05, 3], [.76, .22, 2]], [[-.16, .03, .42, .1, 0], [.05, .03, .34, .2, .05], [.42, .035, .45, .5, .1], [-.5, .025, .2, 0, 0], [-.36, .025, .1, 0, .1], [.78, .02, .02, 0, 0], [.12, .02, .56, 0, 0]], 3); shadowDisc(g, .85);
    const c = M(g, coinGeo(), gold()), L = M(g, coinGeo(), gold()), L2 = M(g, coinGeo(), gold()), gl = glow('#ffd27a', .45, .5); g.add(gl); const s = stars(g, [[.6, .85, .3, .16], [.3, .72, .4, .12], [.72, .55, .3, .13]]);
    return (t, st, P, el) => { s(t); const H = el.arms[1].h, k = t % 2.4 / 2.4; if (k < .62) c.position.copy(H.position).add(V(.035, -.115, .03)); else c.position.set(.43, .335, .23); c.rotation.set(k < .5 ? .25 * (1 - k * 2) : 0, 0, 0); gl.position.set(.43, .38, .3); gl.material.opacity = .7 * Math.max(0, 1 - Math.abs(k - .62) * 7); const h = el.arms[0].h.position; L.position.set(h.x + .06, h.y + .05, h.z + .1); L2.position.set(h.x + .065, h.y + .09, h.z + .1); L.rotation.z = L2.rotation.z = .1; };
  },
  prusecik(g) {
    const N = 120, mk = (r, o, add) => { const t = new Tube(N, 10, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: o, depthWrite: !add, blending: add ? T.AdditiveBlending : T.NormalBlending }), () => [r, r], k => { const x = sin(k * TAU); return new T.Color('#ffb52e').lerp(new T.Color('#5b7bff'), smooth(-.55, .55, x)).lerp(new T.Color('#fff'), .75 * Math.exp(-((x / .16) ** 2)) + .12); }); g.add(t.mesh); return t; }, core = mk(.02, 1), halo = mk(.042, .3, true), h2 = mk(.075, .13, true);
    const gl = glow('#fff0d0', .5, .95); g.add(gl); const P1 = swarm(g, 16, new T.SphereGeometry(.012, 8, 6), new T.MeshBasicMaterial({ color: '#fff3c9' }), (o, i, t) => { at(((t * .14 + i / 16) % 1), t, o.position); o.position.x += sin(i * 9) * .03; o.position.y += cos(i * 7 + t) * .04; o.scale.setScalar(.5 + .5 * sin(t * 5 + i)); }), s = stars(g, [[-.7, 1.0, .3, .16], [.72, .9, .3, .18, '#b9c8ff'], [0, .82, .52, .3, '#ffffff']]), sh = shadowDisc(g, .42);
    let a = 0; function at(k, t, o) { const x = sin(k * TAU), y = sin(k * TAU * 2); return o.set(x * .68, .83 + y * .17 + x * -a * .06, .34 + cos(k * TAU) * .05); }
    return t => { a = sin(t * 1.8); for (const q of [core, halo, h2]) q.set((k, o) => at(k, t, o)); P1(t); s(t); gl.position.set(0, .83, .42); gl.scale.setScalar(.42 + .1 * sin(t * 5)); };
  },
  smutny(g) {
    throne(g); shadowDisc(g, .72); const cl = new T.Group(); g.add(cl); cl.position.set(.42, 1.52, .05); M(cl, blob((x, y, z) => { let d = sEll(x, y, z, 0, -.02, 0, .2, .075, .1); for (const [a, b, r] of [[-.13, .02, .085], [-.02, .07, .11], [.11, .035, .09], [.19, -.01, .06], [-.2, -.01, .06]]) d = smin(d, sSph(x, y, z, a, b, 0, r), .03); return d; }, [-.3, -.13, -.15], [.3, .21, .15], 44), mat({ color: '#77728f', roughness: .9, rim: .9, rimA: '#ffb27a', rimB: '#b9aef5' }));
    const drops = swarm(g, 9, new T.SphereGeometry(.0135, 10, 8), mat({ color: '#9cc4ff', emissive: '#4a7cff', emissiveIntensity: .5, roughness: .15 }), (o, i, t) => { const k = (t * .8 + i * .37) % 1; o.position.set(.42 + sin(i * 5) * .17, 1.4 - k * .42, .05 + cos(i * 3) * .05); o.scale.set(.8, 1.9, .8).multiplyScalar(smooth(0, .1, k) * smooth(1, .8, k)); });
    const cn = new T.Group(); g.add(cn); const sh = (flip) => { const s = new T.Shape(), z = [[0, .115], [.018, .06], [-.016, .025], [.014, -.02], [-.012, -.065], [0, -.115]]; s.moveTo(0, .115); s.absarc(0, 0, .115, PI / 2, PI * 1.5, false); for (const p of z.slice(1, -1).reverse()) s.lineTo(p[0], p[1]); const e = new T.ExtrudeGeometry(s, { depth: .022, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 24 }); return e; }; const sR = (() => { const s = new T.Shape(), z = [[.018, .06], [-.016, .025], [.014, -.02], [-.012, -.065]]; s.moveTo(0, -.115); s.absarc(0, 0, .115, -PI / 2, PI / 2, false); for (const p of z) s.lineTo(p[0], p[1]); return new T.ExtrudeGeometry(s, { depth: .022, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 24 }); })();
    const m = goldMat({ color: '#d99a3a', roughness: .4 }), a = M(cn, sh(), m, -.012, 0, 0), b = M(cn, sR, m, .012, 0, 0);
    return (t, st, P, el) => { drops(t); cl.position.x = .42 + sin(t * .6) * .03; const h = el.arms[1].h.position; cn.position.set(h.x + .02, h.y + .2, h.z + .04); const k = .5 + .5 * sin(t * 1.2); a.rotation.z = .06 + k * .07; b.rotation.z = -.05 - k * .08; };
  },
  tajemstvi(g) { const c = M(g, coinGeo(), gold()); c.scale.setScalar(1.35); const gl = glow('#ffc24a', .5, .55); g.add(gl); shadowDisc(g, .36); const s = stars(g, [[-.42, .86, .1, .17], [-.55, .7, .1, .1]]); return (t, st, P, el) => { const h = V().copy(el.arms[0].h.position).applyEuler(new T.Euler(...P.rot)); c.position.set(h.x - .1, h.y + .02, h.z - .02); c.rotation.set(1.35, 0, t * .8); gl.position.copy(c.position); gl.material.opacity = .4 + .2 * sin(t * 2.4); s(t); }; },
  vzorec(g) {
    throne(g); shadowDisc(g, .72); const p = new T.Group(); g.add(p); p.position.set(.56, .8, .3); p.rotation.set(-.08, -.32, -.1); M(p, new T.BoxGeometry(.56, .46, .02), mat({ map: chartTex(256, 210, true), emissive: '#2c1aa0', emissiveIntensity: .7, roughness: .25, rim: .4 })); const e = mat({ color: '#7ab8ff', emissive: '#5a8cff', emissiveIntensity: 1.2, roughness: .3 }); for (const [w, h, x, y] of [[.58, .014, 0, .235], [.58, .014, 0, -.235], [.014, .48, .285, 0], [.014, .48, -.285, 0]]) M(p, new T.BoxGeometry(w, h, .028), e, x, y, 0);
    const c = new T.Group(); p.add(c); c.position.set(0, -.2, .03); const up = bars(c, .46, .36, .03), gl = glow('#7a5cff', 1.0, .4); gl.position.z = -.08; p.add(gl); const s = stars(g, [[.82, 1.15, .3, .18, '#ffe3a0'], [.2, 1.12, .3, .1, '#bcd0ff']]); return t => { up(t); s(t); p.rotation.z = -.1 + sin(t * 1.3) * .02; };
  },
  cas(g) {
    const w = new T.Group(); g.add(w); const h = new T.Group(); w.add(h); h.position.set(.26, .72, .18); h.rotation.set(.1, 0, -.42); const pl = [[0, -.03], [.2, -.03], [.225, -.018], [.225, .006], [.2, .018], [.17, .03], [0, .03]]; M(h, lathe(pl), gold(), 0, .43, 0); M(h, lathe(pl), gold(), 0, -.43, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; M(h, new T.CylinderGeometry(.015, .015, .82, 12), gold(), cos(a) * .19, 0, sin(a) * .19); for (const y of [-.2, 0, .2]) M(h, new T.SphereGeometry(.024, 12, 10), gold(), cos(a) * .19, y, sin(a) * .19); }
    const gp = [[.1, -.4], [.145, -.36], [.158, -.27], [.14, -.17], [.08, -.08], [.022, -.02], [.018, 0], [.022, .02], [.08, .08], [.14, .17], [.158, .27], [.145, .36], [.1, .4]]; const sandM = mat({ color: '#ffb52e', emissive: '#e08a00', emissiveIntensity: .75, roughness: .6 }); const up = M(h, lathe([[0, .02], [.02, .03], [.072, .085], [.128, .17], [.143, .25], [.0, .232]]), sandM), dn = M(h, lathe([[0, -.395], [.095, -.395], [.138, -.36], [.148, -.3], [.09, -.22], [0, -.15]]), sandM); M(h, lathe(gp, 40), glass('#fff0cf', .14)).renderOrder = 4; const fall = M(h, new T.CylinderGeometry(.006, .006, .2, 8), sandM, 0, -.08, 0); void up; void dn; void fall;
    const rb = [0, 1].map(k => { const t = new Tube(70, 6, new T.MeshBasicMaterial({ color: k ? '#ffd25a' : '#ffb52e', transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false }), q => { const r = .03 * Math.pow(sin(PI * clamp(q)), .8) + .001; return [r, r * .5]; }); w.add(t.mesh); return t; }), dust = swarm(w, 26, new T.SphereGeometry(.011, 6, 5), new T.MeshBasicMaterial({ color: '#ffe29a' }), (o, i, t) => { const a = t * 1.5 + i * .61, r = .74 + sin(i * 3) * .12; o.position.set(cos(a) * r, .3 + sin(i * 5 + t) * .1 + sin(a) * -.1, sin(a) * r * .55); o.scale.setScalar(.4 + .8 * Math.abs(sin(t * 3 + i))); }), gl = glow('#ffb52e', 1.3, .4), s = stars(g, [[.7, 1.5, .1, .2], [-.72, .8, .2, .18], [.75, .6, .2, .15], [-.35, 1.85, 0, .12]]); gl.position.set(.2, .6, 0); w.add(gl);
    return (t, st, P) => { w.position.y = P.root[1] - .3; w.rotation.z = P.rot[2] - .06; rb.forEach((q, k) => q.set((u, o) => { const a = -t * 2.2 + k * PI + u * 3.6, r = .78 - k * .1; o.set(cos(a) * r, .28 + k * .07 - sin(a) * .1, sin(a) * r * .55); })); dust(t); s(t); };
  }
};
export function buildProps(name) { const group = new T.Group(), up = BUILD[name] ? BUILD[name](group) : null; return { group, update: up }; }
