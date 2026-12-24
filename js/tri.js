// 3D vrstva appky (lehká část, načte se vždy). Těžká část (js/3d + three.js) se stáhne až při prvním použití.
// Když 3D nejde nebo je vypnuté (nabídka → 3D, localStorage pm.3d), zůstává původní kresba.
import { isCalm, buzz, confetti } from './fx.js?v=8.39';

let pref = '1'; try { pref = localStorage.getItem('pm.3d') ?? '1'; } catch (_) {}
let ok = null, failed = false;
const supported = () => { if (ok === null) { try { const g = document.createElement('canvas').getContext('webgl2'); ok = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (_) { ok = false; } } return ok; };
export const is3d = () => pref !== '0' && !failed && supported();
export const can3d = () => !failed && supported();
export function set3d(v) { pref = v ? '1' : '0'; try { localStorage.setItem('pm.3d', pref); } catch (_) {} }
export const elfSrc = pose => `img/${is3d() ? 'elf3d' : 'elf'}/${pose}.webp?v=8.39`;

let J = null, wait = null;
const load = () => wait || (wait = import('./3d/jeviste.js?v=8.39').then(m => { m.boot().domElement.addEventListener('webglcontextlost', () => fail('ztracený kontext')); J = m; return m; }).catch(e => { fail(e); throw e; }));
function fail(e) { console.warn('3D vypnuto', e); failed = true; items.clear(); document.dispatchEvent(new Event('pm-3d-fail')); }

/* ---------- smyčka: kreslí jen to, co je vidět ---------- */
const items = new Map(); let running = false, last = 0, frame = 0, dpr = Math.min(2, devicePixelRatio || 1), slow = 0;
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { const i = items.get(e.target); if (i) { i.vis = e.isIntersecting; if (i.vis) kick(); } }), { rootMargin: '60px' }) : null;
function add(cv, item) { items.set(cv, Object.assign(item, { vis: !io, t0: performance.now() })); if (io) io.observe(cv); one(cv, item, 0); kick(); }
function one(cv, i, dt) {
  const w = Math.round((i.w || cv.clientWidth) * dpr), h = Math.round((i.h || cv.clientHeight) * dpr); if (!w || !h) return;
  try { i.draw(cv, performance.now() / 1000 % 3600, dt, w, h, isCalm() ? null : lookFor(cv, i)); } catch (e) { fail(e); }
}
const kick = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000), gap = now - last; last = now; frame++; let live = 0;
  for (const [cv, i] of items) {
    if (!cv.isConnected) { items.delete(cv); io?.unobserve(cv); continue; }
    if (!i.vis || document.hidden) continue; if (isCalm()) { if (!i.still) { i.still = true; one(cv, i, 0); } continue; } i.still = false; live++;
    i.acc = (i.acc || 0) + dt; if (i.small && (frame + i.n) % 2) continue; one(cv, i, i.acc); i.acc = 0; // malé obrázky stačí 30× za vteřinu
  }
  // pomalejší zařízení: když snímky dlouho nestíhají, zjemnění se sníží
  if (live && gap < 400) { slow = slow * .97 + (gap > 30 ? 1 : 0) * .03; if (slow > .75 && dpr > 1) { dpr = Math.max(1, dpr - .5); slow = 0; } }
  if (live) requestAnimationFrame(tick); else running = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

/* ---------- pohled za prstem ---------- */
let px = 0, py = 0, pAt = -1e9; const point = e => { px = e.clientX; py = e.clientY; pAt = performance.now(); };
addEventListener('pointermove', point, { passive: true }); addEventListener('pointerdown', point, { passive: true });
function lookFor(cv, i) { if (performance.now() - pAt > 3500) return { x: 0, y: 0 }; if (!i.box || frame % 12 === 0) i.box = cv.getBoundingClientRect(); const b = i.box, c = v => Math.max(-1, Math.min(1, v)); return { x: c((px - b.left - b.width / 2) / 260), y: c(-(py - b.top - b.height / 2) / 260) }; }

/* ---------- Skřítek na stránce ---------- */
const states = new Map(); let cnt = 0;
const poseOf = src => (/elf(?:3d)?\/([a-z]+)\.webp/.exec(src || '') || [])[1];
function swap(img, key) {
  const pose = poseOf(img.getAttribute('src')); if (!pose) return; const size = img.clientWidth || +img.getAttribute('width') || 96; if (size < 60) return; // malé kartičky v Albu zůstávají obrázkem
  const cv = document.createElement('canvas'); cv.className = img.className + ' elf3'; cv.dataset.pose = pose; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', img.alt || 'Skřítek Portmonky'); cv.style.cssText = img.style.cssText;
  const s = states.get(key) || { t: cnt * 1.7 }; states.set(key, s); img.replaceWith(cv); const cs = getComputedStyle(cv), w = parseFloat(cs.width) || size, h = parseFloat(cs.height) || size;
  add(cv, { n: cnt++, small: w < 150, w, h, st: s, draw(c, t, dt, W, H, look) { s.pose = c.dataset.pose; s.look = look; J.drawElf(c, s, dt, W, H); } });
}
export function mountElves(root, scope) {
  if (!is3d()) return; const go = () => { if (is3d() && root.isConnected) root.querySelectorAll('img.elfimg,img.ob-elf,img.tsrider,img.elfguide').forEach((im, i) => swap(im, scope + '|' + im.className + i)); };
  if (J) go(); else load().then(go).catch(() => {});
}
export function setPose(el, pose) { if (el.tagName === 'CANVAS') { if (el.dataset.pose !== pose) { el.dataset.pose = pose; const i = items.get(el); if (i) { i.still = false; kick(); } } } else if (poseOf(el.getAttribute('src')) !== pose) el.src = elfSrc(pose); }
document.addEventListener('pm-hop', () => { for (const [cv, i] of items) if (i.st && cv.isConnected && !(i.st.hop > 0)) i.st.hop = .9; });

/* ---------- tažení prstem do stran = natočení scény ---------- */
function dragger(el, onDrag, onTap) {
  let x0 = null, y0 = 0, v = 0, moved = false; el.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; moved = false; });
  const mv = e => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 8) moved = true; v = d / 260; onDrag(v); }, up = e => { if (x0 === null) return; const tap = e.type === 'pointerup' && !moved && Math.abs(e.clientY - y0) < 8; x0 = null; onDrag(null); if (tap && onTap) onTap(e); };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
}

/* ---------- Orbit ---------- */
let orb = null;
// c = {o, pos(šířka), HOME, PAD, sizeOf, colors, seen(), setSeen(k), k}
export async function orbit(el, c) {
  const [, M] = await Promise.all([load(), import('./3d/orbit3d.js?v=8.39')]); if (!el.isConnected) return;
  el.classList.add('d3'); const cv = el.querySelector('canvas'), pls = [...el.querySelectorAll('.ospl:not(.oshome)')], home = el.querySelector('.oshome'), pad = el.querySelector('.ospad'); let W = 0, H = 0, me = null, stop = null, again = false;
  const build = () => { const W2 = el.clientWidth, H2 = el.clientHeight; if (!W2 || (W2 === W && H2 === H && me)) return false; W = W2; H = H2; const key = [JSON.stringify(c.o), W, H].join('|'); if (orb && orb.key === key && !orb.busy) me = orb.s; else { if (orb && !orb.busy) orb.s.dispose(); me = M.makeOrbit(c.o, W, H, c.colors, c.HOME, c.PAD, c.pos(W), c.sizeOf); me.S.at = Math.min(c.seen(), c.k); orb = { key, s: me, busy: false }; } return true; };
  const place = (e, [x, y]) => { e.style.transform = `translate(-50%,0) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  const marks = () => pls.forEach((e, i) => e.classList.toggle('on', i < Math.min(me.S.at, c.k)));
  build(); marks();
  add(cv, { draw(q, t, dt, w, h, look) { me.draw(q, t, dt, w, h, look); pls.forEach((e, i) => place(e, me.label(i))); place(home, me.homeLabel()); place(pad, me.padLabel()); } });
  new ResizeObserver(() => { if (el.isConnected && build()) { marks(); if (me.S.at === c.k && c.k === c.o.planets.length && c.k) me.S.orbiting = true; const i = items.get(cv); if (i) { i.still = false; kick(); } } }).observe(el);
  dragger(el, v => { me.S.drag = v ?? undefined; });
  async function go() {
    const s = me.S, n = c.o.planets.length; if (isCalm()) { s.at = c.k; c.setSeen(c.k); s.orbiting = c.k === n && n > 0; marks(); const i = items.get(cv); if (i) { i.still = false; kick(); } return; }
    if (orb.busy || s.orbiting) return; const mine = orb; mine.busy = true;
    try {
      while (s.at < c.k && el.isConnected && mine.s === me) { await Promise.race([me.fly(s.at, 1150), gone(el)]); if (!el.isConnected) break; s.at++; const p = me.planets[s.at - 1]; p.bt = 0; marks(); buzz(20); const [x, y] = me.label(s.at - 1), r = el.getBoundingClientRect(); confetti(r.left + x, r.top + y - p.R, [p.col, '#ffffff'], 18); await new Promise(q => setTimeout(q, 260)); }
      if (el.isConnected) c.setSeen(c.k);
      if (c.k === n && n && el.isConnected && !s.orbiting) { await Promise.race([me.fly(n, 1500), gone(el)]); if (el.isConnected) { s.orbiting = true; s.a = 0; } }
    } finally { mine.busy = false; if (!el.isConnected) me.S.fly = null; else if (again) { again = false; tour(); } }
  }
  // ťuknutí na Start: raketa se vrátí na rampu, proletí celou soustavu a pak přistane tam, kde doopravdy je
  async function tour() {
    const s = me.S, n = c.o.planets.length, mine = orb; if (isCalm() || !n) return; if (mine.busy) { again = !el.classList.contains('tour'); return; } mine.busy = true; // ťuk během příletu počká, až raketa doletí
    const live = () => el.isConnected && mine.s === me, step = p => Promise.race([p, gone(el)]), rest = ms => new Promise(q => setTimeout(q, ms)); el.classList.add('tour'); buzz([15, 40, 15]);
    try {
      s.orbiting = false; await step(me.jump(0, 1500)); if (!live()) return; s.at = 0; marks();
      for (const q of ['3', '2', '1', 'START!']) { if (!live()) return; say(q); s.shake = q === 'START!' ? 0 : 1; buzz(12); await rest(q === 'START!' ? 260 : 620); }
      while (s.at < n && live()) { await step(me.fly(s.at, 1000)); if (!live()) return; s.at++; const p = me.planets[s.at - 1]; p.bt = 0; marks(); buzz(15); const [x, y] = me.label(s.at - 1), r = el.getBoundingClientRect(); confetti(r.left + x, r.top + y - p.R, [p.col, '#ffffff'], 16); await rest(130); }
      if (!live()) return; await step(me.fly(n, 1400)); if (!live()) return; s.orbiting = true; s.a = 0; await rest(c.k === n ? 200 : 6200); if (!live() || c.k === n) return;
      s.orbiting = false; await step(me.jump(c.k, 1900)); if (!live()) return; s.at = c.k; marks(); const p = me.planets[c.k - 1]; if (p) p.bt = 0; buzz(25);
    } finally { mine.busy = false; el.classList.remove('tour'); s.shake = 0; if (!live()) { s.fly = s.free = null; s.orbiting = c.k === n; s.at = c.k; } }
  }
  const say = q => { const b = document.createElement('div'); b.className = 'oscount'; b.textContent = q; el.append(b); setTimeout(() => b.remove(), 800); };
  pad.addEventListener('click', () => tour());
  if (io) { stop = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { stop.disconnect(); go(); } }, { threshold: .3 }); stop.observe(el); } else go();
}
const gone = el => new Promise(r => { const f = () => el.isConnected ? setTimeout(f, 250) : r(); f(); });

/* ---------- Souhrn: planeta ---------- */
let pla = null;
export async function planeta(svg, data) {
  const [, M] = await Promise.all([load(), import('./3d/planeta3d.js?v=8.39')]); if (!svg.isConnected) return; pla = pla || M.makePlaneta(); pla.set(data);
  const box = svg.parentElement, cv = document.createElement('canvas'); cv.className = 'd3bg'; box.prepend(cv); box.classList.add('d3on'); const ms = [...svg.querySelectorAll('.smoon')]; let drag = 0;
  dragger(box, v => { drag = v ?? 0; }); add(cv, { draw(c, t, dt, w, h, look) { pla.draw(c, t, dt, w, h, look, drag); ms.forEach((m, i) => { const [x, y] = M.moonShift(i, t); m.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); }); } });
}
/* ---------- Krypto: trezor ---------- */
let tre = null;
export async function trezor(svg, data) {
  const [, M] = await Promise.all([load(), import('./3d/trezor3d.js?v=8.39')]); if (!svg.isConnected) return; tre = tre || M.makeTrezor(); tre.set(data);
  const box = svg.parentElement, cv = document.createElement('canvas'); cv.className = 'd3bg'; box.prepend(cv); box.classList.add('d3on'); box.classList.toggle('open', tre.open); add(cv, { draw: (c, t, dt, w, h, look) => tre.draw(c, t, dt, w, h, look) });
  const tog = () => { box.classList.toggle('open', tre.toggle()); buzz([12, 40, 18]); box.setAttribute('aria-pressed', tre.open); const i = items.get(cv); if (i) { i.still = false; kick(); } }; box.setAttribute('role', 'button'); box.tabIndex = 0; box.setAttribute('aria-label', 'Otevřít nebo zavřít trezor'); box.setAttribute('aria-pressed', tre.open);
  box.addEventListener('click', tog); box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
}
/* ---------- Cesta časem ---------- */
export const poke = cv => { const i = items.get(cv); if (i) { i.still = false; kick(); } };
let ces = null;
export async function cesta(cv, c) {
  const [, M] = await Promise.all([load(), import('./3d/cesta3d.js?v=8.39')]); try { await document.fonts?.load('800 92px Unbounded'); } catch (_) {} if (!cv.isConnected) return;
  const key = JSON.stringify([c.P, c.months]); if (!ces || ces.key !== key) { ces?.s.dispose(); ces = { key, s: M.makeCesta(c.P, c.months, c.DAYS) }; } const s = ces.s;
  add(cv, { draw(q, t, dt, w, h, look) { s.draw(q, t, dt, w, h, c.at(), look); c.after(s); } });
}
/* ---------- Krypto: mince ---------- */
let min = null; const minS = new Map();
async function mince(root) {
  const fs = [...root.querySelectorAll('[data-coin3]')].filter(f => !f.dataset.on); if (!fs.length) return; fs.forEach(f => { f.dataset.on = '1'; }); const [, M] = await Promise.all([load(), import('./3d/mince3d.js?v=8.39')]); min = min || M.makeMince();
  fs.forEach((f, n) => { if (!f.isConnected) return; const sym = f.dataset.coin3, cv = document.createElement('canvas'), st = minS.get(sym) || { n }; minS.set(sym, st); cv.className = 'coin3'; f.append(cv); f.classList.add('d3on'); f.addEventListener('click', () => { st.spin = 1; buzz(10); poke(cv); }); add(cv, { n, small: true, draw: (c, t, dt, w, h, look) => min.draw(c, sym, st, t, dt, w, h, look) }); });
}
/* ---------- Laboratoř: baňky ---------- */
let ban = null; const banS = new Map();
async function banky(root) {
  const fs = [...root.querySelectorAll('.lbflask')].filter(f => !f.dataset.on); if (!fs.length) return; fs.forEach(f => { f.dataset.on = '1'; }); const [, M] = await Promise.all([load(), import('./3d/banka3d.js?v=8.39')]); ban = ban || M.makeBanka();
  fs.forEach((f, n) => { if (!f.isConnected) return; const lq = f.querySelector('.lbliq'), cv = document.createElement('canvas'), k = lq.dataset.k, st = banS.get(k) || { n: n * 1.3, s: n % 2 ? 1 : -1 }; banS.set(k, st); st.c = getComputedStyle(lq).backgroundColor; cv.className = 'd3bg'; f.append(cv); f.classList.add('d3on');
    const lvl = () => { st.level = (parseFloat(lq.style.height) || 10) / 100; }; new MutationObserver(() => { lvl(); const i = items.get(cv); if (i) { i.still = false; kick(); } }).observe(lq, { attributes: true, attributeFilter: ['style'] }); lvl();
    add(cv, { n, small: true, draw: (c, t, dt, w, h, look) => ban.draw(c, st, t, dt, w, h, look) }); });
}
/* ---------- společné připojení po každém překreslení ---------- */
export function mountAll(root, scope) {
  if (!is3d()) return; mountElves(root, scope); banky(root).catch(() => {}); mince(root).catch(() => {});
  root.querySelectorAll('[data-d3]').forEach(b => { if (b.dataset.on) return; b.dataset.on = '1'; const d = JSON.parse(b.dataset.d3), s = b.querySelector('svg'); (b.dataset.kind === 'trezor' ? trezor : planeta)(s, d).catch(() => {}); });
}
/* ---------- Skřítek zblízka (Vysvětlivky): velké jeviště, točí se prstem ---------- */
export const POSE_NAMES = { klid: 'Klid', hura: 'Hurá', napad: 'Nápad', pracuje: 'Počítá', vzorec: 'Vzorec', nesedi: 'Nesedí', otazka: 'Otázka', prusecik: 'Průsečík', tajemstvi: 'Tajemství', laborator: 'Laboratoř', cas: 'Čas', smutny: 'Smutný' };
let closeS = { pose: 'hura', yaw: 0, vy: 0 };
export async function closeup(box) {
  if (!is3d() || !box || box.dataset.on) return; box.dataset.on = '1'; await load().catch(() => {}); if (!J || !box.isConnected) return;
  const cv = box.querySelector('canvas'); let x = null, base = 0, at = 0, moved = false; closeS.t = closeS.t || 0;
  add(cv, { st: closeS, draw(c, t, dt, w, h, look) { if (x === null) { closeS.yaw += closeS.vy * dt; closeS.vy *= Math.exp(-dt * 2.2); if (performance.now() - at > 2500) { closeS.yaw = ((closeS.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; closeS.yaw *= Math.exp(-dt * 1.6); } } closeS.look = x === null ? look : null; J.drawElf(c, closeS, dt, w, h); } });
  cv.addEventListener('pointerdown', e => { x = e.clientX; base = closeS.yaw; moved = false; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (x === null) return; const n = base - (e.clientX - x) / 110; closeS.vy = (n - closeS.yaw) * 20; closeS.yaw = n; if (Math.abs(e.clientX - x) > 6) moved = true; });
  const up = e => { if (x === null) return; x = null; at = performance.now(); closeS.vy = Math.max(-6, Math.min(6, closeS.vy)); if (!moved && e.type === 'pointerup' && !isCalm()) { closeS.hop = .9; buzz(10); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const mark = () => box.querySelectorAll('[data-pose]').forEach(b => b.classList.toggle('on', b.dataset.pose === closeS.pose)); mark();
  box.addEventListener('click', e => { const b = e.target.closest('button[data-pose]'); if (!b) return; closeS.pose = b.dataset.pose; mark(); buzz(8); const i = items.get(cv); if (i) { i.still = false; kick(); } });
}
