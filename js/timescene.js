// Cesta časem: řeka času se splátkami jako hvězdami, skřítek jede po posuvníku. Data = nároky s datem z core.js, nic se nepočítá nově.
import { isCalm, buzz } from './fx.js?v=8.39';
import * as TRI from './tri.js?v=8.39';
const { elfSrc } = TRI;
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const resolve = c => { const m = /^var\((--[a-z0-9-]+)\)/.exec(c || ''); return m ? css(m[1]) : (c || '#888'); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kc = minor => Math.round(minor / 100).toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč';
const DAYS = 120;
export function timeHtml(o) { return `<div class="ts" data-time='${esc(JSON.stringify(o))}'></div>`; }
export function mountAll(root = document) { root.querySelectorAll('.ts[data-time]').forEach(mount); }
const remembered = { v: 0 };
const dayText = (base, v) => { const d = new Date(base); d.setDate(d.getDate() + v); return v === 0 ? 'dneška' : d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear(); };
function mount(el) {
  if (el.dataset.mounted) return; el.dataset.mounted = '1';
  const o = JSON.parse(el.dataset.time), P = o.points; // {d, a (minor), c (barva), n (název)}
  if (TRI.is3d()) { mount3d(el, P); return; }
  const total = P.reduce((s, p) => s + p.a, 0);
  el.innerHTML = `<div class="tsnum"><span class="k">Dozraje do <b class="tsdate">dneška</b></span><div class="tsbig mono">0 Kč</div></div>
    <div class="tsc" tabindex="-1"><canvas></canvas><img class="tsrider" src="${elfSrc('cas')}" alt="" width="84" height="84"></div>
    <label class="k" for="tsr">Posun v čase</label><input id="tsr" class="tsrng" type="range" min="0" max="${DAYS}" value="${remembered.v}" step="1" aria-label="Posun v čase ve dnech">`;
  const sc = el.querySelector('.tsc'), cv = el.querySelector('canvas'), rng = el.querySelector('.tsrng'), big = el.querySelector('.tsbig'), dateEl = el.querySelector('.tsdate');
  let tv = remembered.v, W = 0, H = 0, bursts = [], lastLit = 0, shown = 0, anim = false;
  const base = new Date(); const MONTHS = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
  const X = d => 26 + (W - 52) * d / DAYS, Y = d => H * .34 + Math.sin(d / DAYS * Math.PI * 2.3 + .6) * H * .11;
  const fit = () => { const r = sc.getBoundingClientRect(), dp = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dp); cv.height = Math.round(H * dp); cv.getContext('2d').setTransform(dp, 0, 0, dp, 0, 0); draw(); };
  const dark = () => document.documentElement.dataset.theme !== 'light';
  function draw() {
    const x = cv.getContext('2d'); x.clearRect(0, 0, W, H); const baseY = H - 30, top = H * .58, acc = css('--gold'), mu = css('--mu'), ln = css('--ln');
    x.font = '600 11px monospace'; x.textAlign = 'center';
    for (let m = 0; m < 5; m++) { const dt = new Date(base.getFullYear(), base.getMonth() + m, 1), d = m === 0 ? 0 : Math.round((dt - base) / 864e5); if (d > DAYS) break; const px = X(d); x.strokeStyle = ln; x.lineWidth = 1; x.setLineDash([2, 6]); x.beginPath(); x.moveTo(px, 18); x.lineTo(px, baseY); x.stroke(); x.setLineDash([]); x.fillStyle = mu; x.fillText(m === 0 ? 'dnes' : MONTHS[dt.getMonth()], Math.max(22, Math.min(W - 26, px)), H - 10); }
    const yv = v => baseY - (baseY - top) * (total ? v / total : 0);
    const stair = (to, close) => { x.beginPath(); x.moveTo(X(0), baseY); let cur = 0; for (const p of P) { if (p.d > to) break; x.lineTo(X(p.d), yv(cur)); cur += p.a; x.lineTo(X(p.d), yv(cur)); } x.lineTo(X(to), yv(cur)); if (close) { x.lineTo(X(to), baseY); x.closePath(); } };
    x.strokeStyle = mu; x.globalAlpha = .4; x.lineWidth = 1.5; x.setLineDash([3, 6]); stair(DAYS, false); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
    const g = x.createLinearGradient(0, top, 0, baseY); g.addColorStop(0, acc + 'aa'); g.addColorStop(1, acc + '11'); x.fillStyle = g; stair(tv, true); x.fill(); x.strokeStyle = acc; x.lineWidth = 2.5; stair(tv, false); x.stroke();
    const river = to => { x.beginPath(); for (let d = 0; d <= to; d++) { const px = X(d), py = Y(d); d ? x.lineTo(px, py) : x.moveTo(px, py); } };
    x.lineCap = 'round'; x.strokeStyle = mu; x.globalAlpha = .45; x.lineWidth = 3; x.setLineDash([2, 9]); river(DAYS); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
    if (tv > 0) { const rg = x.createLinearGradient(X(0), 0, X(tv), 0); rg.addColorStop(0, css('--vio')); rg.addColorStop(1, css('--mint')); x.strokeStyle = rg; x.lineWidth = 5; if (dark()) { x.shadowColor = css('--mint'); x.shadowBlur = 12; } river(tv); x.stroke(); x.shadowBlur = 0; }
    for (const p of P) {
      const px = X(p.d), py = Y(p.d), r = 6 + Math.sqrt(p.a / 100) / 13, col = resolve(p.c), lit = p.d <= tv;
      if (lit) { x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, 6.28); x.fill(); x.strokeStyle = dark() ? '#fff' : css('--s1'); x.lineWidth = 2; x.stroke(); x.strokeStyle = col; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; x.beginPath(); x.moveTo(px + Math.cos(a) * (r + 3), py + Math.sin(a) * (r + 3)); x.lineTo(px + Math.cos(a) * (r + 8), py + Math.sin(a) * (r + 8)); x.stroke(); } x.fillStyle = css('--fg'); x.font = '700 11px monospace'; x.fillText(String(Math.round(p.a / 10000) / 10).replace('.', ',') + 'k', px, py + r + 20); }
      else { x.strokeStyle = col; x.lineWidth = 2.5; x.setLineDash([3, 4]); x.fillStyle = css('--s2'); x.beginPath(); x.arc(px, py, r, 0, 6.28); x.fill(); x.stroke(); x.setLineDash([]); }
    }
    bursts = bursts.filter(b => b.l > 0); for (const b of bursts) { b.x += b.vx; b.y += b.vy; b.vy += .12; b.l -= .03; x.globalAlpha = Math.max(0, b.l); x.fillStyle = b.c; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 6.28); x.fill(); } x.globalAlpha = 1;
    const rider = el.querySelector('.tsrider'); rider.style.transform = `translate(${X(tv) - 42}px,${Y(tv) - 82}px)`;
    if (bursts.length && !anim) { anim = true; requestAnimationFrame(() => { anim = false; if (el.isConnected) draw(); }); }
  }
  function set(v) {
    tv = +v; remembered.v = tv; dateEl.textContent = dayText(base, tv);
    let sum = 0, lit = 0; P.forEach((p, i) => { if (p.d <= tv) { sum += p.a; lit++; if (i >= lastLit && !isCalm()) { const c = resolve(p.c); for (let k = 0; k < 14; k++) { const a = Math.random() * 6.28, s = 1.5 + Math.random() * 3.5; bursts.push({ x: X(p.d), y: Y(p.d), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, l: 1, r: 2 + Math.random() * 2.5, c }); } } } });
    if (lit > lastLit) buzz(8); lastLit = lit;
    const from = shown; shown = sum; const t0 = performance.now();
    if (isCalm()) big.textContent = kc(sum); else (function f(t) { if (!el.isConnected) return; const p = Math.min(1, (t - t0) / 350); big.textContent = kc(from + (sum - from) * p); if (p < 1) requestAnimationFrame(f); })(t0);
    draw();
  }
  rng.addEventListener('input', e => set(e.target.value));
  const drag = e => { const r = sc.getBoundingClientRect(), d = Math.round(Math.max(0, Math.min(DAYS, (e.clientX - r.left - 26) / (r.width - 52) * DAYS))); rng.value = d; set(d); };
  sc.addEventListener('pointerdown', e => { sc.setPointerCapture(e.pointerId); drag(e); });
  sc.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') drag(e); });
  new ResizeObserver(fit).observe(sc); fit(); set(tv);
}

/* ---------- 3D: let řekou času (js/3d/cesta3d.js). Když se nenačte, naběhne původní kresba. ---------- */
const MONTH = ['LEDEN', 'ÚNOR', 'BŘEZEN', 'DUBEN', 'KVĚTEN', 'ČERVEN', 'ČERVENEC', 'SRPEN', 'ZÁŘÍ', 'ŘÍJEN', 'LISTOPAD', 'PROSINEC'];
function mount3d(el, P) {
  const base = new Date(), hex = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = resolve(c); return x.fillStyle; };
  // nároky ze stejného dne a zdroje = jedna planeta (jen pro oko, součty počítá set() z původních bodů)
  const G = new Map(); P.forEach(p => { const k = p.d + '|' + p.c, g = G.get(k); if (g) { g.a += p.a; g.k++; } else G.set(k, { d: p.d, a: p.a, c: hex(p.c), n: p.n, k: 1 }); }); const L = [...G.values()].map(g => ({ ...g, r: Math.min(46, 15 + Math.sqrt(g.a / 100) / 4.6) }));
  const months = []; for (let m = 1; m < 6; m++) { const dt = new Date(base.getFullYear(), base.getMonth() + m, 1), d = Math.round((dt - new Date(base.getFullYear(), base.getMonth(), base.getDate())) / 864e5); if (d <= DAYS + 20) months.push({ d, n: MONTH[dt.getMonth()], s: MONTH[dt.getMonth()].slice(0, 3).toLowerCase() }); }
  el.classList.add('d3');
  el.innerHTML = `<div class="tsnum"><span class="k">Dozraje do <b class="tsdate">dneška</b></span><div class="tsbig mono">0 Kč</div></div>
    <div class="tsc" tabindex="-1"><canvas></canvas>${L.map(p => `<div class="tslab" style="--c:${p.c}"><b>${kc(p.a)}</b><span>${esc(p.n)}${p.k > 1 ? ' a další ' + (p.k - 1) : ''}</span></div>`).join('')}<button type="button" class="tsplay"></button></div>
    <label class="k" for="tsr">Posun v čase</label><div class="tstrack"><div class="tsmarks" aria-hidden="true">${L.map(p => `<i style="left:${p.d / DAYS * 100}%;--c:${p.c};--z:${Math.round(5 + p.r / 6)}px"></i>`).join('')}${months.filter(m => m.d <= DAYS).map(m => `<em style="left:${m.d / DAYS * 100}%">${m.s}</em>`).join('')}</div><input id="tsr" class="tsrng" type="range" min="0" max="${DAYS}" value="${remembered.v}" step="1" aria-label="Posun v čase ve dnech"></div>`;
  const sc = el.querySelector('.tsc'), rng = el.querySelector('.tsrng'), big = el.querySelector('.tsbig'), dateEl = el.querySelector('.tsdate'), play = el.querySelector('.tsplay'), labs = [...el.querySelectorAll('.tslab')], marks = [...el.querySelectorAll('.tsmarks i')];
  let tv = remembered.v, shown = 0, lit = -1, fly = 0, box = [];
  function set(v) {
    tv = v; const day = Math.floor(v + .001); remembered.v = day; dateEl.textContent = dayText(base, day); let sum = 0, n = 0; P.forEach(p => { if (p.d <= day) { sum += p.a; n++; } }); L.forEach((p, i) => marks[i].classList.toggle('on', p.d <= day));
    if (n !== lit) { if (n > lit && lit >= 0) buzz(8); lit = n; const from = shown, t0 = performance.now(); shown = sum; if (isCalm()) big.textContent = kc(sum); else (function f(t) { if (!el.isConnected || shown !== sum) return; const p = Math.max(0, Math.min(1, (t - t0) / 380)); big.textContent = kc(from + (sum - from) * p); if (p < 1) requestAnimationFrame(f); })(t0); }
    TRI.poke(sc.querySelector('canvas'));
  }
  const btn = () => { play.textContent = fly ? '❚❚ Zastavit' : tv >= DAYS ? '↺ Proletět znovu' : '▶ Proletět cestu'; }, stop = () => { fly = 0; btn(); };
  play.addEventListener('pointerdown', e => e.stopPropagation());
  play.addEventListener('click', () => { if (fly) return stop(); if (isCalm()) { rng.value = DAYS; set(DAYS); btn(); return; } if (tv >= DAYS) set(0); fly = performance.now(); btn(); let last = fly; const id = fly; (function f(t) { if (fly !== id || !el.isConnected) return; const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; set(Math.min(DAYS, tv + dt * DAYS / 14)); rng.value = Math.floor(tv); if (tv >= DAYS) stop(); else requestAnimationFrame(f); })(fly); });
  rng.addEventListener('input', () => { stop(); set(+rng.value); });
  let x0 = null, v0 = 0; sc.addEventListener('pointerdown', e => { stop(); x0 = e.clientX; v0 = tv; }); sc.addEventListener('pointermove', e => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) < 5) return; if (!sc.hasPointerCapture(e.pointerId)) sc.setPointerCapture(e.pointerId); set(Math.max(0, Math.min(DAYS, v0 + d / sc.clientWidth * DAYS * .8))); rng.value = Math.round(tv); btn(); });
  const up = () => { x0 = null; }; sc.addEventListener('pointerup', up); sc.addEventListener('pointercancel', up);
  set(tv); btn(); const size = new ResizeObserver(() => { box = labs.map(l => [l.offsetWidth, l.offsetHeight]); }); size.observe(sc);
  TRI.cesta(sc.querySelector('canvas'), { P: L, months, DAYS, at: () => tv, after(S) { // popisky u planet: bližší má přednost, překryté se schovají
    const W = sc.clientWidth, H = sc.clientHeight, used = [[S.S.elf[0] * W - S.S.elf[2] * H * .3, S.S.elf[1] * H - S.S.elf[2] * H * .85, S.S.elf[2] * H * .6, S.S.elf[2] * H * .8], [W - 170, H - 58, 170, 58]]; L.map((p, i) => [i, S.label(i)]).sort((a, b) => a[1][3] - b[1][3]).forEach(([i, [x, y, a]]) => { const [w, h] = box[i] || [90, 34], X = Math.max(6, Math.min(W - w - 6, x * W - w / 2)), Y = y * H; const ok = a > .02 && x > -.05 && x < 1.05 && Y > 0 && Y < H - h && !used.some(u => X < u[0] + u[2] && X + w > u[0] && Y < u[1] + u[3] && Y + h > u[1]); if (ok) used.push([X, Y, w, h]); labs[i].style.opacity = ok ? a : 0; labs[i].style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; });
  } }).catch(() => { if (el.isConnected) { el.classList.remove('d3'); delete el.dataset.mounted; mount(el); } });
}
