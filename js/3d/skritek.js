// Skřítek Portmonky ve 3D: postava vymodelovaná kódem, kostra, výraz obličeje a 12 póz.
// Jedna postava slouží všem místům v appce; každé místo má jen svůj stav (pružení čepice, přechod mezi pózami).
import { T, V, clamp, mix, smooth, sSph, sEll, sCap, sBox, smin, smax, blob, tint, Tube, wire, mat, goldMat } from './kit.js?v=8.39';
import { POSES, buildProps } from './pozy.js?v=8.39';

const UP = .2, FORE = .2, THIGH = .235, SHIN = .235;
const FACE = { blink: 0, happy: 0, lid: 0, lx: 0, ly: 0, smile: .6, open: 0, mw: 1, skew: 0, bh: 0, ba: 0, bs: 0, mouthX: 0, lupa: 0 };

/* ---------- hlava ---------- */
const EYE = { x: .134, y: .012, z: .2, r: .108 };
function headSdf(x, y, z) {
  const ax = Math.abs(x);
  let d = sEll(x, y, z, 0, .05, -.03, .365, .35, .345);
  d = smin(d, sEll(x, y, z, 0, -.13, .035, .275, .215, .255), .14);
  d = smin(d, sSph(ax, y, z, .165, -.115, .165, .115), .1);
  d = smin(d, sEll(x, y, z, 0, -.285, .165, .085, .055, .06), .09);
  d = smax(d, -sEll(ax, y, z, EYE.x, EYE.y, EYE.z + .035, EYE.r * 1.02, EYE.r * 1.14, EYE.r), .05);
  d = smin(d, sEll(x, y, z, 0, -.055, .335, .046, .04, .045), .045);
  return d;
}
// bod na povrchu obličeje pro dané x, y (na něj se kreslí pusa a obočí)
function facePt(x, y, out, lift = 0) {
  let z = .5; for (let i = 0; i < 14; i++) { const d = headSdf(x, y, z); if (d < .0004) break; z -= d * .9; } return out.set(x, y, z + lift);
}

/* ---------- ruce: prsty ve čtyřech tvarech ---------- */
const FX = [-.042, -.014, .014, .042];
function handGeo(kind) {
  const F = [];
  FX.forEach((x, i) => {
    const L = [.062, .074, .07, .054][i], b = [x, .1, 0];
    const curled = kind === 'pest' || (kind === 'ukaz' && i > 0);
    if (curled) F.push([[x, .098, .006], [x * .98, .118, .042], .0215, .021], [[x * .98, .118, .042], [x * .92, .078, .062], .021, .019]);
    else if (kind === 'drzi') F.push([b, [x, .142, .03], .02, .019], [[x, .142, .03], [x, .128, .075], .019, .017]);
    else if (kind === 'ukaz') F.push([b, [x * 1.05, .205, .006], .0215, .0175]);
    else F.push([b, [x * 1.75, .1 + L, .004], .02, .0165]);
  });
  const th = kind === 'pest' ? [[[-.045, .045, .02], [-.052, .082, .055], .024, .021], [[-.052, .082, .055], [-.012, .088, .078], .021, .018]]
    : kind === 'ukaz' ? [[[-.045, .045, .02], [-.045, .08, .055], .024, .021], [[-.045, .08, .055], [.0, .09, .077], .021, .018]]
      : kind === 'drzi' ? [[[-.045, .045, .015], [-.068, .075, .055], .024, .02], [[-.068, .075, .055], [-.045, .1, .085], .02, .017]]
        : [[[-.045, .04, .01], [-.092, .085, .02], .024, .018]];
  const f = (x, y, z) => {
    let d = sBox(x, y, z, 0, .062, 0, .056, .05, .03, .028); d = smin(d, sCap(x, y, z, [0, -.03, 0], [0, .03, 0], .036, .04), .03);
    let q = 9; for (const c of F) q = smin(q, sCap(x, y, z, c[0], c[1], c[2], c[3]), .007);
    d = smin(d, q, .014); let t = 9; for (const c of th) t = smin(t, sCap(x, y, z, c[0], c[1], c[2], c[3]), .02);
    return smin(d, t, .012);
  };
  const skin = new T.Color('#f2a97f'), tip = new T.Color('#ea8a6b');
  return blob(f, [-.13, -.075, -.05], [.1, .24, .115], 50, (x, y) => tmp.copy(skin).lerp(tip, smooth(.09, .2, y) * .55));
}
const tmp = new T.Color();

/* ---------- pomocníci kostry ---------- */
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), m1 = new T.Matrix4(), q1 = new T.Quaternion();
function elbow(a, b, l1, l2, pole, out) {
  v1.subVectors(b, a); let d = v1.length(); const max = (l1 + l2) * .998; if (d > max) { b.copy(a).addScaledVector(v1, max / d); d = max; } v1.normalize();
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  v2.copy(pole).addScaledVector(v1, -pole.dot(v1)); if (v2.lengthSq() < 1e-6) v2.set(0, 0, 1); v2.normalize();
  return out.copy(a).addScaledVector(v1, k).addScaledVector(v2, h);
}
// oblouk přes loket / koleno: kvadratická křivka, která kloubem prochází
const bend = (a, e, b) => (t, o) => { const cx = 2 * e.x - (a.x + b.x) / 2, cy = 2 * e.y - (a.y + b.y) / 2, cz = 2 * e.z - (a.z + b.z) / 2, u = 1 - t, w = .72; // w = jak moc se kloub zakulatí
  const s = t < .5 ? t * 2 : t * 2 - 1, lx = t < .5 ? mix(a.x, e.x, s) : mix(e.x, b.x, s), ly = t < .5 ? mix(a.y, e.y, s) : mix(e.y, b.y, s), lz = t < .5 ? mix(a.z, e.z, s) : mix(e.z, b.z, s);
  o.set(mix(lx, u * u * a.x + 2 * u * t * cx + t * t * b.x, w), mix(ly, u * u * a.y + 2 * u * t * cy + t * t * b.y, w), mix(lz, u * u * a.z + 2 * u * t * cz + t * t * b.z, w)); };

export function buildSkritek() {
  const root = new T.Group(), cloth = mat({ color: '#ffffff', vertexColors: true, roughness: .72, rim: 1.25, rimP: 2.6, side: T.DoubleSide });
  const C = { navy: new T.Color('#1b22b4'), deep: new T.Color('#0d0f63'), vio: new T.Color('#5a2fd6'), trim: new T.Color('#f08a24') };
  const skinM = mat({ color: '#ffffff', vertexColors: true, roughness: .52, rim: .75, rimP: 2.6, rimA: '#ff7a3a', rimB: '#ff9a6a', emissive: '#5a1a08', emissiveIntensity: .34 });
  const hairM = mat({ color: '#4a2412', roughness: .5, rim: .8, rimP: 2.4, rimA: '#ff9a3c', rimB: '#c06a2a' }), gold = goldMat(), trimM = mat({ color: '#f0861c', roughness: .4, metalness: .35, rim: .5, emissive: '#7a2f00', emissiveIntensity: .5 });
  const bootM = mat({ color: '#1b1530', roughness: .26, metalness: .12, rim: 1.1, rimP: 3 }), soleM = mat({ color: '#5a3216', roughness: .55, rim: .6 });
  const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = g.isObject3D ? g : new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };

  /* trup */
  const torso = new T.Group(); root.add(torso);
  const TOP = .43, prof = [[-.09, .25, .21], [-.045, .222, .187], [.03, .186, .155], [.1, .184, .155], [.18, .192, .158], [.27, .197, .155], [.34, .182, .14], [.39, .13, .11], [TOP, .075, .075]];
  const profAt = y => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][0]) { const a = prof[i], b = prof[i + 1], t = smooth(0, 1, (y - a[0]) / (b[0] - a[0])) * .5 + (y - a[0]) / (b[0] - a[0]) * .5; return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; } return [prof.at(-1)[1], prof.at(-1)[2]]; };
  const jacket = new Tube(40, 40, cloth, t => { const y = mix(prof[0][0], TOP, t), p = profAt(y), belt = 1 - .035 * Math.exp(-(((y - .055) / .012) ** 2)); return [p[0] * belt, p[1] * belt]; }, null);
  jacket.set((t, o) => o.set(0, mix(prof[0][0], TOP, t), 0));
  const cloth2 = (x, y, z, nx, ny) => tmp.copy(C.navy).lerp(C.deep, smooth(.1, -1, ny) * .6 + smooth(.36, .44, y) * .5);
  tint(jacket.g, cloth2); torso.add(jacket.mesh);
  const front = (x, y, l = .004) => { const p = profAt(y); return V(x, y, Math.sqrt(Math.max(0, 1 - (x / p[0]) ** 2)) * p[1] + l); };
  const piping = pts => torso.add(wire(pts, .0062, trimM));
  piping([.4, .34, .26, .16, .06, 0, -.05, -.086].map((y, i) => front(i > 5 ? .03 + (i - 5) * .02 : .028, y)));
  torso.add(wire(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 2 * Math.PI, p = profAt(-.088); return V(Math.cos(a) * p[0] * 1.005, -.088, Math.sin(a) * p[1] * 1.005); }), .0075, trimM, true));
  const btnG = new T.SphereGeometry(.0195, 16, 12); for (const y of [.295, .215, .135]) for (const x of [-.022, .078]) { const p = front(x, y, 0), b = add(torso, btnG, gold, p.x, p.y, p.z); b.scale.z = .55; b.rotation.y = Math.asin(clamp(x / .19, -1, 1)); }
  // límec
  for (const s of [-1, 1]) { const f = (x, y, z) => Math.max(sEll(x * s, y, z, .062, .402, .085, .078, .036, .06), -(x * s) + .004); const c = add(torso, blob(f, [s > 0 ? -.01 : -.16, .34, .0], [s > 0 ? .16 : .01, .46, .17], 28, cloth2), cloth); c.rotation.z = -s * .14; }
  const pelvis = add(torso, tint(new T.SphereGeometry(1, 24, 16), () => C.deep), cloth, 0, -.045, 0); pelvis.scale.set(.175, .1, .145);

  /* bílý plášť pro Laboratoř */
  const coatM = mat({ color: '#e9e4f7', roughness: .75, rim: .8, side: T.DoubleSide }), coat = new T.Group(); torso.add(coat);
  { const N = 30, S = 44, pos = [], idx = []; // vpředu rozevřený, dole do zvonu
    for (let i = 0; i <= N; i++) { const y = mix(-.27, .4, i / N), p = profAt(Math.max(y, -.03)), fl = y < 0 ? 1 - y * .6 : 1, gap = .3 + Math.max(0, .12 - y) * 1.1 + smooth(.25, .4, y) * .3;
      for (let j = 0; j <= S; j++) { const q = Math.PI / 2 + gap + (2 * Math.PI - 2 * gap) * j / S, k = i * (S + 1) + j; pos.push(Math.cos(q) * p[0] * 1.08 * fl, y, Math.sin(q) * p[1] * 1.12 * fl); if (i < N && j < S) idx.push(k, k + S + 1, k + 1, k + 1, k + S + 1, k + S + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); add(coat, g, coatM);
    const pk = add(coat, new T.BoxGeometry(.075, .07, .012), coatM, .125, .06, .135); pk.rotation.y = .75;
    ['#b493ff', '#ff7ad9', '#6ea8ff'].forEach((c, i) => { const p = add(coat, new T.CapsuleGeometry(.0085, .05, 4, 8), mat({ color: c, emissive: c, emissiveIntensity: .5, roughness: .3 }), .107 + i * .018, .1, .158 - i * .017); p.rotation.z = -.1 + i * .1; }); }

  /* hlava */
  const head = new T.Group(); head.scale.setScalar(.93); root.add(head);
  const skin = new T.Color('#f9bd98'), blush = new T.Color('#f0765c'), shade = new T.Color('#c9744f');
  add(head, blob(headSdf, [-.42, -.39, -.42], [.42, .44, .42], 62, (x, y, z) => { const ax = Math.abs(x);
    tmp.copy(skin).lerp(blush, .5 * Math.exp(-(((ax - .2) / .075) ** 2) - ((y + .115) / .06) ** 2) * (z > 0 ? 1 : 0) + .55 * Math.exp(-((x / .045) ** 2) - ((y + .055) / .04) ** 2) * smooth(.3, .36, z));
    return tmp.lerp(shade, .55 * smooth(.15, .24, y + z * .1) + .5 * smooth(-.2, -.34, y) * smooth(.2, 0, z)); }), skinM);
  // krk
  const neck = add(torso, tint(new T.CylinderGeometry(.075, .085, .16, 20), () => shade), skinM, 0, .45, 0);
  // uši
  const earF = (x, y, z) => { const Z = z * 2.1; let d = smin(sCap(x, y, Z, [.0, 0, 0], [.11, .02, 0], .085, .092), sCap(x, y, Z, [.11, .02, 0], [.335, .125, -.09], .088, .006), .05); return smax(d, -smin(sEll(x, y, Z, .105, .02, .125, .062, .058, .085), sCap(x, y, Z, [.12, .025, .1], [.25, .085, .045], .05, .012), .03), .025) * .55; };
  const inner = new T.Color('#d9674a'), earG = blob(earF, [-.1, -.12, -.12], [.36, .16, .09], 60, (x, y, z) => tmp.copy(skin).lerp(inner, .75 * smooth(.055, .0, Math.hypot((x - .13) * .55, y - .035 - (x - .1) * .32)) * smooth(-.005, .015, z)).lerp(blush, .45 * smooth(.2, .34, x)));
  const ears = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .315, -.03, -.02); add(e, earG, skinM); e.scale.x = s; e.rotation.set(0, s * -.12, s * .06); head.add(e); return e; });
  // vlasy
  const st = []; const lock = (x0, y0, x1, y1, r, bow = 0, back = 0) => { const a = facePt(x0, y0, V(), .006 - back), b = facePt((x0 + x1) / 2 + bow, (y0 + y1) / 2, V(), .016 - back), c = facePt(x1, y1, V(), .008 - back); st.push([a.toArray(), b.toArray(), r, r * .82], [b.toArray(), c.toArray(), r * .82, .003]); };
  lock(-.24, .27, -.3, .07, .045, -.02); lock(-.17, .31, -.255, .13, .05, -.02); lock(-.09, .33, -.185, .165, .052, -.02); lock(0, .34, -.095, .195, .054, -.02); lock(.07, .34, .0, .205, .05, -.015); lock(.09, .33, .11, .19, .05, .015); lock(.16, .31, .2, .155, .05, .015); lock(.24, .27, .285, .08, .045, .015);
  for (const s of [-1, 1]) { st.push([[s * .3, .2, .1], [s * .325, .02, .085], .05, .035], [[s * .325, .02, .085], [s * .29, -.12, .12], .035, .004]); st.push([[s * .25, .1, -.2], [s * .24, -.16, -.17], .1, .06], [[s * .24, -.16, -.17], [s * .3, -.27, -.12], .05, .004], [[s * .12, .1, -.25], [s * .1, -.22, -.2], .11, .07], [[s * .1, -.22, -.2], [s * .15, -.33, -.17], .055, .004]); }
  add(head, blob((x, y, z) => { let d = smax(smax(sEll(x, y, z, 0, .045, -.045, .372, .362, .36), z + .03 - y * .25, .03), -.2 - y + .02 * Math.sin(x * 46), .02); /* zátylek */ for (const c of st) d = smin(d, sCap(x, y, z, c[0], c[1], c[2], c[3]), .009); return d; }, [-.4, -.36, -.43], [.4, .43, .42], 66), hairM);

  /* oči */
  const irisT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fffdf8'; x.fillRect(0, 0, 256, 128);
    const cx = 64, cy = 64; const el = (r, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(cx, cy, r, r, 0, 0, 7); x.fill(); };
    const g = x.createRadialGradient(cx, cy + 6, 2, cx, cy, 27); g.addColorStop(0, '#c4742c'); g.addColorStop(.55, '#7a3c14'); g.addColorStop(1, '#2c1206'); el(28, '#1f0d05'); el(26, g); el(15.5, '#0b0503');
    x.fillStyle = 'rgba(255,190,110,.55)'; x.beginPath(); x.ellipse(cx, cy + 17, 12, 5, 0, 0, 7); x.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const eyeM = mat({ map: irisT, roughness: .12, rim: .28, rimP: 2.4, rimA: '#c07a6a', rimB: '#7a6ab0', emissive: '#ffffff', emissiveMap: irisT, emissiveIntensity: .16 }), lashM = new T.MeshStandardMaterial({ color: '#2a120a', roughness: .6 }), shineM = new T.MeshBasicMaterial({ color: '#ffffff' });
  const lidG = new T.SphereGeometry(EYE.r * 1.045, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), lashG = new T.TorusGeometry(EYE.r * 1.05, .0065, 8, 30, Math.PI * .84);
  tint(lidG, (x, y) => tmp.copy(skin).lerp(shade, .28 * smooth(.02, .1, y))); const eyeG = new T.SphereGeometry(EYE.r, 36, 28); eyeG.rotateY(0);
  const eyes = [-1, 1].map(s => {
    const g = new T.Group(); g.position.set(s * EYE.x, EYE.y, EYE.z); g.scale.set(1, 1.13, 1); g.rotation.set(-.02, s * .2, 0); head.add(g);
    const ball = add(g, eyeG, eyeM), upL = new T.Group(), loL = new T.Group(); g.add(upL, loL); add(upL, lidG, skinM); const lo = add(loL, lidG, skinM); lo.scale.y = -1; lo.material = skinM;
    const la = add(upL, lashG, lashM); la.rotation.set(Math.PI / 2, 0, Math.PI * .08); const lb = add(loL, lashG, lashM); lb.rotation.set(Math.PI / 2, 0, Math.PI * .08);
    const hi = add(g, new T.SphereGeometry(.0165, 12, 10), shineM, .03 , .042, EYE.r * .9), hi2 = add(g, new T.SphereGeometry(.007, 8, 8), shineM, -.03, -.034, EYE.r * .935);
    return { g, ball, upL, loL, la, lb, hi, hi2, s };
  });
  /* obočí a pusa: přepočítávají se na povrchu obličeje podle výrazu */
  const brows = [-1, 1].map(s => { const t = new Tube(12, 8, hairM, k => { const r = .0175 * Math.pow(Math.sin(Math.PI * clamp(k * .9 + .08)), .7); return [r, r * .8]; }); head.add(t.mesh); return t; });
  const MU = 36, MV = 14, mg = new T.BufferGeometry(), mp = new Float32Array((MU + 1) * (MV + 1) * 3), mc = new Float32Array(mp.length), mi = [];
  for (let i = 0; i < MU; i++) for (let j = 0; j < MV; j++) { const a = i * (MV + 1) + j; mi.push(a, a + 1, a + MV + 1, a + 1, a + MV + 2, a + MV + 1); }
  mg.setAttribute('position', new T.BufferAttribute(mp, 3)); mg.setAttribute('color', new T.BufferAttribute(mc, 3)); mg.setIndex(mi);
  const mouth = new T.Mesh(mg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); mouth.frustumCulled = false; head.add(mouth);
  const cIn = new T.Color('#5a0f14'), cTeeth = new T.Color('#fff6ea'), cTon = new T.Color('#e8604f'), cLip = new T.Color('#7a2a1c'), pp = V();
  let mouthKey = '';
  function face(F) {
    for (const e of eyes) {
      const u = clamp(F.blink) * (1 - F.happy), lidU = mix(-.8 + F.lid * .5, .42, u); e.upL.rotation.x = mix(lidU, -.12, F.happy); e.la.visible = F.happy < .5; e.loL.rotation.x = mix(mix(.86, .5, F.lid * .4), -.3, F.happy);
      e.lb.visible = F.happy > .5; e.ball.rotation.set(-F.ly * .42, -Math.PI * 0 + F.lx * .5, 0); const shut = u > .6 || F.happy > .4; e.hi.visible = e.hi2.visible = !shut;
      e.hi.position.set(.03 + F.lx * .025, .042 + F.ly * .02, Math.sqrt(Math.max(0, .0112 - (.03 + F.lx * .025) ** 2 - (.042 + F.ly * .02) ** 2)));
    }
    eyes[0].g.scale.set(1 + F.lupa * .22, 1.13 + F.lupa * .22, 1 + F.lupa * .22);
    const key = [F.smile, F.open, F.mw, F.skew, F.bh, F.ba, F.bs, F.mouthX].map(v => v.toFixed(2)).join(); if (key === mouthKey) return; mouthKey = key;
    brows.forEach((b, k) => { const s = k ? 1 : -1, hh = F.bh + (k ? F.bs : -F.bs * .35); b.set((t, o) => { const x = s * mix(.055, .225, t), y = .162 + hh * .04 + Math.sin(Math.PI * clamp(t * .85 + .12)) * .03 - (t - .5) * .02 + F.ba * (t - .5) * -.09; return facePt(x, y, o, .012); }); });
    const W = .118 * F.mw, y0 = -.158 + F.smile * .006, sm = F.smile;
    for (let i = 0; i <= MU; i++) {
      const u = i / MU * 2 - 1, x = u * W + F.mouthX, cur = u * u * sm * .052 - sm * .018 + u * F.skew * .022, tp = Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.4), .8), lip = .0052 * Math.pow(Math.max(0, 1 - u ** 4), .6) + .0006;
      const top = y0 + cur + lip + F.open * tp * .014, bot = y0 + cur - lip - F.open * tp * .096;
      for (let j = 0; j <= MV; j++) {
        const v = j / MV, y = mix(top, bot, v), n = (i * (MV + 1) + j) * 3; facePt(x, y, pp, .003); pp.toArray(mp, n);
        const dT = top - y, dB = y - bot, op = F.open * tp; tmp.copy(cLip);
        if (op > .12) { tmp.copy(cIn); if (dT > .004 && dT < .008 + op * .022) tmp.copy(cTeeth); else if (dB < op * .036 + .004 && Math.abs(u) < .62) tmp.copy(cTon); if (dT < .003 || dB < .003) tmp.copy(cLip); }
        tmp.toArray(mc, n);
      }
    }
    mg.attributes.position.needsUpdate = mg.attributes.color.needsUpdate = true;
  }

  /* čepice s rolničkou */
  const hr = [[0, .372], [.1, .374], [.22, .358], [.36, .306], [.5, .232], [.64, .16], [.78, .1], [.9, .06], [1, .036]];
  const hatR = t => { t = clamp(t); for (let i = 0; i < hr.length - 1; i++) if (t <= hr[i + 1][0]) return mix(hr[i][1], hr[i + 1][1], (t - hr[i][0]) / (hr[i + 1][0] - hr[i][0])); return .036; };
  const FOLD = [.17, .3, .43, .56, .69, .81]; const fold = t => { let r = 0; for (const f of FOLD) { const d = t - f; r += d < 0 ? .022 * Math.exp(-((d / .05) ** 2)) : -.022 * Math.exp(-((d / .022) ** 2)); } return 1 + r; };
  const hat = new Tube(72, 44, cloth, t => { const r = hatR(t) * fold(t); return [r, r * .985]; }, t => { let k = 0; for (const f of FOLD) k += Math.exp(-(((t - f - .012) / .011) ** 2)); return tmp.copy(C.navy).lerp(C.vio, smooth(.25, 1, t) * .55).lerp(C.deep, clamp(k) * .75); });
  head.add(hat.mesh); const brim = add(head, new T.TorusGeometry(.376, .0165, 12, 56), trimM); const bell = new T.Group(); head.add(bell);
  add(bell, new T.SphereGeometry(.072, 28, 20), gold); const band = add(bell, new T.TorusGeometry(.0725, .006, 8, 32), gold); band.rotation.x = Math.PI / 2; add(bell, new T.TorusGeometry(.03, .012, 8, 20), trimM, 0, .068, 0).rotation.x = Math.PI / 2;
  const H0 = V(0, .185, -.035), H1 = V(.03, .54, -.17), H2 = V(-.36, .72, -.16), HTIP = V(-.61, .17, -.02), hp = [H0, H1.clone(), H2.clone(), HTIP.clone()];
  const hatPath = (t, o) => { const u = 1 - t; return o.set(0, 0, 0).addScaledVector(hp[0], u * u * u).addScaledVector(hp[1], 3 * u * u * t).addScaledVector(hp[2], 3 * u * t * t).addScaledVector(hp[3], t * t * t); };
  brim.position.copy(H0); { const d = H1.clone().sub(H0).normalize(); brim.quaternion.setFromUnitVectors(V(0, 0, 1), d); }

  /* brýle pro Laboratoř */
  const gog = new T.Group(); head.add(gog); { const fr = mat({ color: '#2a1f4a', roughness: .3, metalness: .5 }), gl = mat({ color: '#a9c8ff', transparent: true, opacity: .16, roughness: .05, rim: 1.2, rimA: '#bcd4ff', rimB: '#d9b8ff', depthWrite: false });
    for (const s of [-1, 1]) { const r = add(gog, new T.TorusGeometry(.122, .0145, 12, 40), fr, s * .14, .035, .318); r.rotation.y = s * .24; const l = add(gog, new T.SphereGeometry(.121, 24, 12, 0, Math.PI * 2, 0, .8), gl, 0, 0, 0); l.position.set(s * .12, .035, .235); l.rotation.set(Math.PI / 2, 0, -s * .24); } gog.add(wire([[-.035, .05, .355], [0, .06, .372], [.035, .05, .355]], .01, fr)); }

  /* ruce a nohy */
  const sleeve = k => { const f = 1 + .022 * Math.sin(k * 34) * smooth(.3, .5, k) * smooth(.75, .6, k), r = (mix(.092, .068, smooth(0, .6, k)) + .006 * smooth(.8, .95, k)) * f; return [r, r]; };
  const armC = k => tmp.copy(C.navy).lerp(C.deep, .5 * smooth(.9, 1, k) + .25 * (1 - smooth(0, .15, k)));
  const HK = Object.fromEntries(['pest', 'ukaz', 'dlan', 'drzi'].map(k => [k, handGeo(k)])), ballG = new T.SphereGeometry(.093, 20, 16); tint(ballG, () => C.navy);
  const arms = [0, 1].map(k => { const t = new Tube(26, 18, cloth, sleeve, armC), h = new T.Group(), sh = new T.Mesh(ballG, cloth), cuff = new T.Mesh(new T.TorusGeometry(.069, .0058, 10, 28), trimM); const hm = new T.Mesh(HK.pest, skinM); hm.scale.x = k ? -1 : 1; h.add(hm); root.add(t.mesh, h, sh, cuff); return { t, h, hm, sh, cuff }; });
  const pant = k => { const f = 1 + .02 * Math.sin(k * 30) * smooth(.3, .5, k), r = (mix(.088, .092, k) + .014 * Math.sin(Math.PI * k)) * f; return [r, r]; };
  const legC = k => tmp.copy(C.navy).lerp(C.deep, .55 * (1 - smooth(0, .3, k)) + .4 * smooth(.92, 1, k));
  const bootF = (x, y, z) => { let d = sEll(x, y, z, 0, .066, .115, .088, .075, .105); d = smin(d, sEll(x, y, z, 0, .07, -.01, .072, .078, .08), .07); d = smin(d, sCap(x, y, z, [0, .08, -.012], [0, .185, -.012], .067, .07), .04); return smax(d, .022 - y, .012); };
  const soleF = (x, y, z) => { const q = Math.min(sEll(x, 0, z, 0, 0, .112, .097, 1, .115), 9), w = Math.min(sEll(x, 0, z, 0, 0, -.015, .08, 1, .088), 9); return smax(smin(q, w, .07), Math.abs(y - .014) - .015, .008); };
  const bootG = blob(bootF, [-.11, 0, -.11], [.11, .27, .24], 48), soleG = blob(soleF, [-.12, -.02, -.12], [.12, .045, .25], 48), cuffG = new T.TorusGeometry(.082, .026, 12, 30); tint(cuffG, () => C.navy);
  const legs = [0, 1].map(() => { const t = new Tube(26, 20, cloth, pant, legC), b = new T.Group(), cuff = new T.Mesh(cuffG, cloth); add(b, bootG, bootM); add(b, soleG, soleM); const l = add(b, new T.TorusGeometry(.071, .009, 8, 26), trimM, 0, .215, -.012); l.rotation.x = Math.PI / 2; root.add(t.mesh, b, cuff); return { t, b, cuff }; });
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); mouth.castShadow = false;

  /* ---------- nastavení postavy podle parametrů pózy ---------- */
  const a = V(), b = V(), e = V(), pole = V(), dir = V(), palm = V(), xax = V(), tip = V(), tipV = V(), im = new T.Matrix4();
  function pose(P, st, dt) {
    torso.position.set(...P.hips); torso.rotation.set(...P.chest); torso.updateMatrix(); torso.updateMatrixWorld();
    a.set(0, TOP + .015, .005).applyMatrix4(torso.matrix); head.position.copy(a); head.quaternion.setFromEuler(new T.Euler(P.head[0], P.head[1], P.head[2], 'YXZ')); v3.set(0, .285, .03).applyQuaternion(head.quaternion); head.position.add(v3); head.updateMatrix();
    arms.forEach((A, k) => {
      const s = k ? 1 : -1, H = P.hand[k]; a.set(s * .165, .325, 0).applyMatrix4(torso.matrix); A.sh.position.copy(a); b.set(...H.p); pole.set(...H.pole); elbow(a, b, UP, FORE, pole, e);
      A.t.set(bend(a, e, b)); dir.subVectors(b, e).normalize(); if (H.dir) dir.lerp(v4.set(...H.dir).normalize(), .8).normalize(); palm.set(...H.palm); palm.addScaledVector(dir, -palm.dot(dir)).normalize(); xax.crossVectors(dir, palm).normalize();
      m1.makeBasis(xax, dir, palm); A.h.quaternion.setFromRotationMatrix(m1); A.h.position.copy(b); if (A.hm.geometry !== HK[H.kind]) A.hm.geometry = HK[H.kind];
      v4.subVectors(b, e).normalize(); A.cuff.position.copy(b).addScaledVector(v4, -.004); A.cuff.quaternion.setFromUnitVectors(v5.set(0, 0, 1), v4); A.sh.material = A.t.mesh.material = P.coat ? coatM : cloth;
    });
    legs.forEach((L, k) => {
      const s = k ? 1 : -1, F = P.foot[k]; a.set(s * .092, -.055, 0).applyMatrix4(torso.matrix); L.b.position.set(...F.p); L.b.rotation.set(...F.r); L.b.updateMatrix(); b.set(0, .2, -.012).applyMatrix4(L.b.matrix); pole.set(...F.pole); const bb = v5.copy(b); elbow(a, bb, THIGH, SHIN, pole, e);
      if (bb.distanceTo(b) > .001) { L.b.position.add(v4.subVectors(bb, b)); b.copy(bb); }
      L.t.set(bend(a, e, b)); v4.subVectors(b, e).normalize(); L.cuff.position.copy(b).addScaledVector(v4, -.012); L.cuff.quaternion.setFromUnitVectors(v3.set(0, 0, 1), v4);
    });
    // špička čepice je na pružině v prostoru postavy
    tip.copy(HTIP).applyMatrix4(head.matrix); tip.y -= .02;
    if (!st.tip || dt <= 0) { st.tip = tip.clone(); st.tv = V(); } else { const n = Math.min(4, Math.ceil(dt / .016)), h = Math.min(dt, .064) / n; for (let i = 0; i < n; i++) { tipV.subVectors(tip, st.tip).multiplyScalar(110); st.tv.addScaledVector(tipV, h).multiplyScalar(Math.exp(-6.5 * h)); st.tip.addScaledVector(st.tv, h); } tipV.subVectors(st.tip, tip); if (tipV.length() > .22) st.tip.copy(tip).addScaledVector(tipV.normalize(), .22); }
    im.copy(head.matrix).invert(); hp[3].copy(st.tip).applyMatrix4(im); tipV.subVectors(hp[3], HTIP); hp[2].copy(H2).addScaledVector(tipV, .45); hp[1].copy(H1).addScaledVector(tipV, .08); hat.set(hatPath);
    hatPath(.97, v4); dir.subVectors(hp[3], v4).normalize(); bell.position.copy(hp[3]).addScaledVector(dir, .055); bell.quaternion.setFromUnitVectors(v5.set(0, -1, 0), dir);
    coat.visible = gog.visible = !!P.coat; ears.forEach((q, k) => { q.rotation.z = (k ? 1 : -1) * (.06 + (P.ear || 0)); }); face(P.face);
  }
  return { root, head, torso, arms, legs, pose, FACE };
}

/* ---------- přechody mezi pózami ---------- */
const base = () => ({ hips: [0, .6, 0], chest: [0, 0, 0], head: [0, 0, 0], ear: 0, coat: false, root: [0, 0, 0], rot: [0, 0, 0],
  hand: [-1, 1].map(s => ({ p: [s * .3, .62, .06], pole: [s * .5, -.2, -1], palm: [-s, 0, .2], kind: 'dlan', dir: null })), foot: [-1, 1].map(s => ({ p: [s * .11, 0, 0], r: [0, s * .3, 0], pole: [s * .25, 0, 1] })), face: { ...FACE } });
const lerpA = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
function blend(A, B, t) {
  const o = { ...B, hips: lerpA(A.hips, B.hips, t), chest: lerpA(A.chest, B.chest, t), head: lerpA(A.head, B.head, t), root: lerpA(A.root, B.root, t), rot: lerpA(A.rot, B.rot, t), ear: mix(A.ear, B.ear, t), face: {} };
  o.hand = B.hand.map((h, k) => ({ ...h, p: lerpA(A.hand[k].p, h.p, t), pole: lerpA(A.hand[k].pole, h.pole, t), palm: lerpA(A.hand[k].palm, h.palm, t) })); o.foot = B.foot.map((h, k) => ({ p: lerpA(A.foot[k].p, h.p, t), r: lerpA(A.foot[k].r, h.r, t), pole: lerpA(A.foot[k].pole, h.pole, t) }));
  for (const k in B.face) o.face[k] = mix(A.face[k], B.face[k], t); return o;
}

export function makeActor() {
  const el = buildSkritek(), scene = new T.Group(), body = new T.Group(); scene.add(body); body.add(el.root);
  const props = {}; const getProps = name => { if (!props[name]) { const g = props[name] = buildProps(name); scene.add(g.group); } return props[name]; };
  // st = stav místa {pose, t, hop, look:{x,y}}
  function update(st, dt) {
    const name = POSES[st.pose] ? st.pose : 'klid'; st.t = (st.t || 0) + dt; if (st.name !== name) { st.from = st.last; st.name = name; st.since = 0; } st.since += dt;
    let up = 0, spin = 0; const P = base(), D = POSES[name]; D.set(P, st.t, st); // póza doplní P
    const bl = st.t % 4.3; if (!P.face.happy && bl > 4.1) P.face.blink = Math.max(P.face.blink, Math.sin((bl - 4.1) / .2 * Math.PI));
    if (st.look && !D.noLook) { st.lk = st.lk || { x: 0, y: 0 }; const k = 1 - Math.exp(-dt * 6); st.lk.x += (st.look.x - st.lk.x) * k; st.lk.y += (st.look.y - st.lk.y) * k; P.head[1] += st.lk.x * .3; P.head[0] -= st.lk.y * .16; P.face.lx = clamp(P.face.lx + st.lk.x * .7, -1, 1); P.face.ly = clamp(P.face.ly + st.lk.y * .7, -1, 1); }
    if (st.hop > 0) { st.hop = Math.max(0, st.hop - dt); const p = 1 - st.hop / .9, j = Math.sin(Math.PI * clamp(p * 1.15)) * .2; up = j; spin = p < 1 ? smooth(0, .9, p) * Math.PI * 2 : 0; P.face.happy = 0; P.face.open = Math.max(P.face.open, .8 * Math.sin(Math.PI * p)); P.face.smile = 1; }
    const Q = st.from && st.since < .45 ? blend(st.from, P, smooth(0, .45, st.since)) : P; st.last = Q;
    scene.position.y = up; scene.rotation.y = spin; body.position.set(...Q.root); body.rotation.set(...Q.rot); el.pose(Q, st, st.since < dt * 1.5 ? 0 : dt);
    for (const k in props) props[k].group.visible = false; const pr = getProps(name); pr.group.visible = true; if (pr.update) pr.update(st.t, st, Q, el);
    return D;
  }
  return { scene, update, el, poses: Object.keys(POSES) };
}
