// Krypto mince ve 3D: zlatý vroubkovaný kroužek a na obou stranách znak coinu (img/coin). Používá je karta coinu i trezor.
import { T, mix, mat, goldMat, glow, canvasTex, flatCam } from './kit.js?v=8.39';
import { boot, lights, paint } from './jeviste.js?v=8.39';
const { sin, PI } = Math, faces = new Map(); let G = null, gold = null;
const face = sym => { if (faces.has(sym)) return faces.get(sym);
  const t = canvasTex(256, 256, x => { x.fillStyle = '#6d62b8'; x.fillRect(0, 0, 256, 256); }), im = new Image(); im.onload = () => { const x = t.image.getContext('2d'); x.clearRect(0, 0, 256, 256); x.drawImage(im, 0, 0, 256, 256); t.needsUpdate = true; }; im.src = `img/coin/${sym}.svg?v=8.39`;
  const m = mat({ map: t, roughness: .34, metalness: .12, rim: .35, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .22 }); faces.set(sym, m); return m; };
// mince o poloměru 1 otočená čelem k divákovi
export function coin(sym) {
  gold = gold || goldMat();
  if (!G) { const p = [[.84, .1], [.86, .145], [.95, .145], [1, .1], [1, -.1], [.95, -.145], [.86, -.145], [.84, -.1]].reverse().map(q => new T.Vector2(...q)), rim = new T.LatheGeometry(p, 72); rim.rotateX(PI / 2); G = { rim, disc: new T.CircleGeometry(.86, 48), tooth: new T.BoxGeometry(.045, .05, .19) }; }
  const g = new T.Group(); g.add(new T.Mesh(G.rim, gold)); const f = face(sym), a = new T.Mesh(G.disc, f), b = new T.Mesh(G.disc, f); a.position.z = .1; b.position.z = -.1; b.rotation.y = PI; g.add(a, b);
  const N = 44, im = new T.InstancedMesh(G.tooth, gold, N), O = new T.Object3D(); for (let i = 0; i < N; i++) { const q = i / N * PI * 2; O.position.set(Math.cos(q), sin(q), 0); O.rotation.z = q; O.updateMatrix(); im.setMatrixAt(i, O.matrix); } g.add(im); return g;
}
export function makeMince() {
  boot(); const scene = new T.Scene(); lights(scene); const cam = flatCam(100, 100, 24), gl = glow('#ffb52e', 120, .3), pool = new Map(); gl.position.z = -40; scene.add(gl);
  // st = stav jedné mince na stránce {n, spin, a}
  return { draw(cv, sym, st, t, dt, w, h, look) {
    let c = pool.get(sym); if (!c) { c = coin(sym); c.scale.setScalar(40); scene.add(c); pool.set(sym, c); } pool.forEach(q => { q.visible = q === c; });
    // pomalé pohupování, jednou za čas (a po ťuknutí) se mince protočí
    st.spin = Math.max(0, (st.spin || 0) - dt / 1.5); st.next = (st.next ?? 3 + st.n * 1.3) - dt; if (st.next < 0) { st.next = 9; st.spin = 1; } const e = 1 - st.spin, k = st.spin ? 1 - (1 - e) ** 3 : 0;
    st.yaw = mix(st.yaw || 0, look ? look.x * .5 : 0, .08); c.rotation.set(sin(t * .9 + st.n) * .12 - .06, sin(t * .7 + st.n * 1.7) * .42 + st.yaw + k * PI * 4, 0); c.position.y = sin(t * 1.4 + st.n) * 1.6 + (st.spin ? sin(e * PI) * 5 : 0); paint(scene, cam, cv, w, h);
  } };
}
