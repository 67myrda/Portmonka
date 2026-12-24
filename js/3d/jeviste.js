// 3D jeviště: jeden vykreslovač (WebGL) pro celou appku. Každé místo na stránce je obyčejné plátno, do kterého se hotový obrázek přenese.
// Kreslí se jen to, co je právě vidět; klidný režim = jeden stojící snímek.
import { T, V, makeEnv } from './kit.js?v=8.38';
import { makeActor } from './skritek.js?v=8.38';

let R = null, env = null, actor = null, stage = null;
export function boot() {
  if (R) return R;
  R = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setPixelRatio(1); R.setClearColor(0, 0);
  env = makeEnv(R); return R;
}
export const environment = () => env;
export function lights(scene, o = {}) {
  const key = new T.DirectionalLight('#fff0de', 2.5); key.position.set(1.6, 3.6, 3.2); if (o.shadow) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const c = key.shadow.camera; c.left = c.bottom = -1.25; c.right = c.top = 1.25; c.near = .5; c.far = 9; key.shadow.bias = -.0006; key.shadow.normalBias = .028; key.shadow.radius = 3; key.target.position.set(0, .9, 0); scene.add(key.target); }
  const wr = new T.DirectionalLight('#ff8a3a', 2.6), vi = new T.DirectionalLight('#7d5cff', 2.4); wr.position.set(-3.2, .4, -1.6); vi.position.set(3, 2.6, -2.4); scene.add(key, wr, vi, new T.HemisphereLight('#c9c4ff', '#7a3a2a', .75));
  scene.environment = env; scene.environmentIntensity = .75; return key;
}
// vykreslí scénu v dané velikosti a přenese ji do 2D plátna
export function paint(scene, cam, cv, w, h, over = false) {
  const s = R.domElement; if (s.width < w || s.height < h) R.setSize(Math.max(s.width, w), Math.max(s.height, h), false);
  const H = s.height; R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.clear(); R.render(scene, cam);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'); if (!over) x.clearRect(0, 0, w, h); x.drawImage(s, 0, H - h, w, h, 0, 0, w, h);
}

/* ---------- Skřítek ---------- */
const cam = new T.PerspectiveCamera(20, 1, .1, 30);
export function elf() { if (!actor) { boot(); actor = makeActor(); stage = new T.Scene(); stage.add(actor.scene); lights(stage, { shadow: true }); } return actor; }
export function drawElf(cv, st, dt, w, h) {
  elf(); const D = actor.update(st, dt), c = D.cam, d = c.h / 2 / Math.tan(cam.fov * Math.PI / 360) * (st.zoom || 1), y = c.yaw + (st.yaw || 0), p = c.pitch; cam.aspect = w / h; cam.position.set(c.at[0] + Math.sin(y) * Math.cos(p) * d, c.at[1] + Math.sin(p) * d, c.at[2] + Math.cos(y) * Math.cos(p) * d); cam.lookAt(...c.at); cam.updateProjectionMatrix();
  paint(stage, cam, cv, w, h);
}
export { T, V };
