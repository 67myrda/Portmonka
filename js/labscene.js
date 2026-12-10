// Laboratoř – scéna: Míchací stůl (baňky → realita vs. scénář), Mlha budoucnosti (120 možných roků), Zpětný lektvar.
// Všechno se přepočítává tady na místě z laborator.js; do dat se nic nezapisuje. Uložené vzorky jdou přes háček save.
import { isCalm, buzz, ding } from './fx.js?v=8.32';
import * as L from './laborator.js?v=8.32';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kc = minor => Math.round((Number(minor) || 0) / 100).toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč';
const kk = minor => { const v = Math.round(minor / 100); return Math.abs(v) >= 1000 ? (Math.round(v / 100) / 10).toLocaleString('cs-CZ') + 'k' : String(v); };
const dec = v => String(v).replace('.', ',');
const SRCC = { 'Pro-Factor': 'var(--c-pf)', 'GOORN': 'var(--c-go)', 'Domoveo.cz': 'var(--c-dm)', 'Grafika': 'var(--c-gr)', 'Krypto': 'var(--c-kr)', 'Hravé dřevo': 'var(--c-hd)' };
const ELF = p => `img/elf/${p}.webp?v=8.32`;
const MONF = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
let hooks = { save: async () => {} };
export function setHooks(h) { hooks = { ...hooks, ...h }; }
const mem = { p: null, recipe: 'real', seed: 1, cut: 6, target: null, day: null };

export function labHtml(o) { return `<div class="lbx" data-lab='${esc(JSON.stringify(o))}'></div>`; }
export function mountAll(root = document) { root.querySelectorAll('.lbx[data-lab]').forEach(mount); }

function mount(el) {
  if (el.dataset.mounted) return; el.dataset.mounted = '1';
  const D = JSON.parse(el.dataset.lab), T = D.today, b = D.base, kn = D.known, REAL = L.realParams(b), REC = L.recipes(b);
  if (mem.day !== T) { mem.p = null; mem.day = T; }
  if (!mem.p) mem.p = { ...REAL };
  if (D.preset) { if (D.preset.recipe) { const r = REC.find(x => x.id === D.preset.recipe); if (r) { mem.p = { ...r.p }; mem.recipe = r.id; } } if (D.preset.p) { mem.p = { ...REAL, ...D.preset.p }; mem.recipe = null; } if (D.preset.target) mem.target = D.preset.target; }
  let vz = (D.state && D.state.vzorky) || [], saved = (D.state && D.state.labSaved) || 0;
  const real = L.sim(REAL, b, kn, T);
    const F = [
    { k: 'shift', name: 'Všechny platby posunout', min: -30, max: 30, step: 1, c: 'var(--mint)', t: v => (v > 0 ? '+' : '') + v + ' dní' },
    { k: 'goW', name: 'GOORN montáže za týden', min: 0, max: Math.max(4, Math.ceil(b.goMax * 2)), step: 0.1, c: 'var(--c-go)', t: v => dec(v) },
    { k: 'delay', name: 'Montáž → faktura', min: 0, max: 30, step: 1, c: 'var(--gold)', t: v => v + ' dní' },
    { k: 'dmS', name: 'Domoveo schůzky za týden', min: 0, max: Math.max(12, Math.ceil(b.dmSMax * 2)), step: 0.5, c: 'var(--c-dm)', t: v => dec(v) },
    { k: 'dmU', name: 'Úspěšnost nabídek Domoveo', min: 0, max: 100, step: 1, c: 'var(--pink)', t: v => v + ' %' }
  ];
  const mlabels = real.months.map(m => MONF[+m.start.slice(5, 7) - 1]);

  el.innerHTML = `
  <section class="card lbtable">
    <div class="obhead"><div><div class="k" style="color:var(--vio)">Scénář nikdy nepíše do reality</div><h2 class="obh" style="color:var(--vio)">Laboratoř</h2></div>
      <div class="lbrec">${REC.map(r => `<button type="button" class="obchip" data-lb="rec" data-r="${r.id}" style="--c:var(--vio)">${esc(r.name)}</button>`).join('')}</div></div>
    <div class="lbtop">
      <div class="lbflasks">${F.map(f => `<div class="lbf" style="--c:${f.c}">
        <div class="lbflask" aria-hidden="true"><span class="lbneck"></span><span class="lbbulb"><span class="lbliq" data-k="${f.k}"><span class="lbwave"></span><span class="lbbub"></span><span class="lbbub b2"></span><span class="lbbub b3"></span></span></span></div>
        <label for="lb-${f.k}" class="lbfl">${f.name}</label><b class="mono lbfv" data-k="${f.k}"></b>
        <input id="lb-${f.k}" type="range" min="${f.min}" max="${f.max}" step="${f.step}" data-lb="p" data-k="${f.k}" data-noswipe>
        <span class="meta">realita ${f.t(REAL[f.k])}</span></div>`).join('')}</div>
      <div class="lbres">
        <div class="lbrtop"><img class="ob-elf lbelf" src="${ELF('laborator')}" alt="" width="80" height="80"><div><span class="meta">Scénář vs. realita · ${L.MONTHS} měsíců</span><b class="lbdelta"></b></div></div>
        <span class="lbs1"></span><span class="lbs2 meta"></span>
        <div class="btns lbrack"></div>
      </div>
    </div>
    <div class="lbtl">
      <div class="lbrow"><span class="k">Realita</span><div class="lbtrack lbreal"></div></div>
      <div class="lbrow"><span class="k" style="color:var(--vio)">Scénář</span><div class="lbtrack lbscen"></div></div>
      <div class="lbrow"><span></span><div class="lbaxis"><span style="left:0;color:var(--mint)">dnes</span>${real.months.slice(1).map((m, i) => `<span style="left:${(L.daysTo(T, m.start) / real.horizon * 100).toFixed(1)}%"><b class="lbml">${mlabels[i + 1]}</b><b class="lbms">${mlabels[i + 1].slice(0, 3)}</b></span>`).join('')}</div></div>
    </div>
    <div class="lbbars">${real.months.map((m, i) => `<div class="lbm"><span class="mono lbmd" data-i="${i}"></span><div class="lbmb"><i class="r" data-i="${i}"></i><i class="s" data-i="${i}"></i></div><span class="mono lbmv" data-i="${i}"></span><span class="meta">${mlabels[i].slice(0, 3)}</span></div>`).join('')}</div>
    <div class="meta lbnote">Odkud čísla: ${esc(b.notes.join(' · '))} · faktura → platba ≈ ${b.payDelay} dní. GOORN počítá jen 1. část (3 190 Kč), 2. část přijde až za ~10 měsíců. Pro-Factor jen už známé splátky.</div>
  </section>
  <div class="obgrid">
    <section class="card lbfog">
      <div class="obhead"><div><div class="k">120 možných roků · každá čára jedna verze osudu</div><h3 class="obh3">Mlha budoucnosti</h3></div><button type="button" class="btn ghost" data-lb="reroll">Zamíchat osud</button></div>
      <div class="lbprob"><b class="lbpv"></b><span class="lbpt"></span></div>
      <div class="lbfogw"><div class="lbsvg"></div><div class="lbhist"></div></div>
      <div class="lbcut"><label for="lb-cut" class="meta">Podívat se do</label><input id="lb-cut" type="range" min="1" max="12" step="1" data-lb="cut" data-noswipe><b class="lbcutv"></b></div>
      <div class="meta">ODHAD · NE GARANCE. Tempo, úspěšnost a počty montáží se v každé čáře náhodně chvějí kolem tvých skutečných průměrů; známé splátky jsou ve všech stejné.</div>
    </section>
    <section class="card lbpot">
      <div class="lbrtop"><img class="ob-elf" src="${ELF('napad')}" alt="" width="76" height="76"><div><h3 class="obh3">Zpětný lektvar</h3><span class="meta">Řekni, kolik chceš měsíčně. Skřítek namíchá, co je potřeba.</span></div></div>
      <div class="lbtg"><label for="lb-target" class="meta">Chci měsíčně</label><b class="lbtv"></b></div>
      <input id="lb-target" type="range" min="10000" max="150000" step="5000" data-lb="target" data-noswipe style="accent-color:var(--gold)">
      <div class="lbnow meta"></div>
      <div class="lbrecipes"></div>
      <div class="meta">Měřítko „zvládnutelné / na hraně / sci-fi“ = poměr k tvému dosavadnímu maximu (GOORN ${dec(b.goMax)} montáže týdně, Domoveo ${dec(b.dmSMax)} schůzky týdně).</div>
    </section>
  </div>`;

  /* ---- Míchací stůl ---- */
  const $ = s => el.querySelector(s), $$ = s => el.querySelectorAll(s);
  const trackReal = $('.lbreal'), trackScen = $('.lbscen');
  const dsz = a => Math.round((9 + Math.sqrt(a / 100) / 9) * Math.max(.5, Math.min(1, (trackReal.clientWidth || 900) / 900)));
  const dotHtml = (e, H) => { const w = dsz(e.a); return `<i class="lbdot${e.ghost ? ' gh' : ''}" style="left:${(e.d / H * 100).toFixed(2)}%;width:${w}px;height:${w}px;margin:-${w / 2}px 0 0 -${w / 2}px;--c:${SRCC[e.src] || 'var(--mu)'}"></i>`; };
  trackReal.innerHTML = real.ev.map(e => dotHtml(e, real.horizon)).join('');
  function drawTable(anim) {
    const p = mem.p;
    F.forEach(f => { const inp = $(`#lb-${f.k}`); if (+inp.value !== p[f.k]) inp.value = p[f.k]; $(`.lbfv[data-k="${f.k}"]`).textContent = f.t(p[f.k]); $(`.lbliq[data-k="${f.k}"]`).style.height = (10 + 82 * (p[f.k] - f.min) / (f.max - f.min)) + '%'; });
    $$('[data-lb="rec"]').forEach(x => x.classList.toggle('on', x.dataset.r === mem.recipe));
    const s = L.sim(p, b, kn, T), delta = s.tot - real.tot;
    // tečky scénáře: stejné uzly se jen posouvají (animace přes CSS přechod)
    const nodes = trackScen.children;
    while (nodes.length < s.ev.length) trackScen.insertAdjacentHTML('beforeend', '<i class="lbdot sc"></i>');
    for (let k = 0; k < nodes.length; k++) { const n = nodes[k], e = s.ev[k]; if (!e) { n.style.opacity = 0; continue; } const w = dsz(e.a); n.style.opacity = 1; n.style.left = (e.d / s.horizon * 100).toFixed(2) + '%'; n.style.width = n.style.height = w + 'px'; n.style.margin = `-${w / 2}px 0 0 -${w / 2}px`; n.style.setProperty('--c', SRCC[e.src] || 'var(--mu)'); n.classList.toggle('gh', !!e.ghost); }
    const mx = Math.max(1, ...real.months.map(m => m.sum), ...s.months.map(m => m.sum));
    s.months.forEach((m, i) => { const r = real.months[i].sum, d = m.sum - r; $(`.lbmb .r[data-i="${i}"]`).style.height = (r / mx * 100) + '%'; $(`.lbmb .s[data-i="${i}"]`).style.height = (m.sum / mx * 100) + '%'; $(`.lbmv[data-i="${i}"]`).textContent = kk(m.sum); const md = $(`.lbmd[data-i="${i}"]`); md.textContent = Math.abs(d) < 100 ? '·' : (d > 0 ? '+' : '−') + kk(Math.abs(d)); md.style.color = d > 0 ? 'var(--lime)' : d < 0 ? 'var(--coral2)' : 'var(--mu)'; });
    const dEl = $('.lbdelta'); dEl.textContent = (delta >= 0 ? '+' : '−') + kc(Math.abs(delta)); dEl.style.color = delta > 0 ? 'var(--lime)' : delta < 0 ? 'var(--coral2)' : 'var(--fg)';
    const pose = delta > real.tot * 0.02 ? 'hura' : delta < -real.tot * 0.02 ? 'cas' : 'laborator', img = $('.lbelf'); if (!img.src.includes(pose)) img.src = ELF(pose);
    $('.lbs1').textContent = 'Realita ' + kc(real.tot) + ' · scénář ' + kc(s.tot);
    const worstR = Math.min(...real.months.map(m => m.sum)), worstS = Math.min(...s.months.map(m => m.sum));
    const wd = x => { const t = x.ev.reduce((q, e) => q + e.a, 0); return t ? x.ev.reduce((q, e) => q + e.a * e.d, 0) / t : 0; }, dd = Math.round(wd(s) - wd(real));
    const c30 = x => x.ev.filter(e => e.d <= 30).reduce((q, e) => q + e.a, 0), r30 = c30(real), s30 = c30(s);
    $('.lbs2').textContent = (Math.abs(delta) < real.tot * 0.08 && Math.abs(dd) >= 1 ? 'Vydělaná částka skoro stejná – peníze ale přijdou v průměru o ' + Math.abs(dd) + ' ' + (Math.abs(dd) === 1 ? 'den' : Math.abs(dd) < 5 ? 'dny' : 'dní') + (dd < 0 ? ' dřív' : ' později') + '. ' : 'Nejslabší měsíc: ' + kc(worstR) + ' → ' + kc(worstS) + '. ') + 'Do 30 dní: ' + kc(r30) + (s30 !== r30 ? ' → ' + kc(s30) : '') + '.';
    drawRack();
  }
  function drawRack() {
    $('.lbrack').innerHTML = `<button type="button" class="btn solid" data-lb="save" style="background:var(--vio);border-color:var(--vio)">Uložit vzorek</button>` + vz.map((v, i) => `<button type="button" class="lbtube" data-lb="load" data-i="${i}" style="--c:${['var(--vio)', 'var(--mint)', 'var(--gold)'][i % 3]}" aria-label="Vzorek ${esc(v.name)}">${esc(v.name)}<small>${v.delta >= 0 ? '+' : '−'}${kk(Math.abs(v.delta))}</small></button>`).join('');
  }
  drawTable(false);

  /* ---- Mlha budoucnosti ---- */
  const W = 620, H = 380, X0 = 62, X1 = 608, Y0 = 350, Y1 = 14;
  let fg = L.fog(b, kn, T, mem.seed);
  // výchozí cíl = typické tempo podle mlhy (medián za 12 měsíců), zaokrouhleno na 5 000 Kč
  if (mem.target == null) mem.target = Math.max(1000000, Math.round(L.quantile(fg.paths, fg.starts.length, .5) / fg.starts.length / 500000) * 500000);
  function drawFog(roll, veil) {
    if (!fg || roll) fg = L.fog(b, kn, T, mem.seed);
    const P = fg.paths, n = fg.starts.length, tgt = mem.target * n;
    const top = Math.max(L.quantile(P, n, 0.97), tgt) * 1.05 || 1, X = m => X0 + (X1 - X0) * m / n, Y = v => Y0 - (Y0 - Y1) * v / top;
    const line = r => 'M' + r.map((v, m) => X(m).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L');
    const band = (lo, hi) => { const u = [], d = []; for (let m = 0; m <= n; m++) { u.push(X(m).toFixed(1) + ' ' + Y(L.quantile(P, m, hi)).toFixed(1)); d.push(X(m).toFixed(1) + ' ' + Y(L.quantile(P, m, lo)).toFixed(1)); } return 'M' + u.join('L') + 'L' + d.reverse().join('L') + 'Z'; };
    const med = []; for (let m = 0; m <= n; m++) med.push(L.quantile(P, m, 0.5));
    const grid = [0, .25, .5, .75, 1].map(f => `<line x1="${X0}" x2="${X1}" y1="${Y(top * f / 1.05).toFixed(1)}" y2="${Y(top * f / 1.05).toFixed(1)}" class="lbgl"/><text x="${X0 - 6}" y="${(Y(top * f / 1.05) + 4).toFixed(1)}" class="lbgt" text-anchor="end">${kk(top * f / 1.05)}</text>`).join('');
    const ml = fg.starts.map((s, m) => `<text x="${((X(m) + X(m + 1)) / 2).toFixed(1)}" y="${H - 8}" class="lbgt" text-anchor="middle">${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][+s.slice(5, 7) - 1]}</text>`).join('');
    const c = Math.min(n, mem.cut);
    $('.lbsvg').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Vějíř možných průběhů příjmu na 12 měsíců">${grid}${ml}
      <path d="${band(.05, .95)}" class="lbb90"/><path d="${band(.25, .75)}" class="lbb50"/>
      <path d="${P.slice(0, 40).map(line).join('')}" class="lbfan" style="stroke:var(--vio2)"/><path d="${P.slice(40, 80).map(line).join('')}" class="lbfan" style="stroke:var(--blue)"/><path d="${P.slice(80).map(line).join('')}" class="lbfan" style="stroke:var(--mint)"/>
      <path d="${line(med)}" class="lbmed"/><path d="M${X(0)} ${Y(0)}L${X(n)} ${Y(tgt).toFixed(1)}" class="lbtgt"/>
      <line x1="${X(c)}" x2="${X(c)}" y1="${Y1}" y2="${Y0}" class="lbcur"/></svg>${veil && !isCalm() ? '<div class="lbveil"></div>' : ''}`;
    const vals = P.map(r => r[c]), lo = Math.min(...vals), hi = Math.max(...vals), bins = new Array(10).fill(0);
    vals.forEach(v => bins[Math.min(9, Math.floor((v - lo) / (hi - lo + 1) * 10))]++);
    const bm = Math.max(...bins);
    $('.lbhist').innerHTML = `<span class="k" style="color:var(--mint)">Řez: ${MONF[+fg.starts[c - 1].slice(5, 7) - 1]}</span>` + bins.slice().reverse().map((x, k) => `<div class="lbh"><i style="width:${Math.max(3, x / bm * 100)}%;background:${k < 3 ? 'var(--lime)' : k > 6 ? 'var(--coral2)' : 'var(--vio)'}"></i></div>`).join('') + `<span class="meta">${kk(hi)} nahoře · ${kk(lo)} dole</span>`;
    const pr = L.probAtLeast(P, n, tgt), pv = $('.lbpv');
    pv.textContent = pr + ' %'; pv.style.color = pr >= 60 ? 'var(--lime)' : pr >= 30 ? 'var(--gold)' : 'var(--coral2)';
    $('.lbpt').innerHTML = `šance, že za ${n} měsíců přijde aspoň <b>${kc(tgt)}</b> (cíl ${kc(mem.target)} měsíčně)`;
    $('#lb-cut').value = c; $('.lbcutv').textContent = MONF[+fg.starts[c - 1].slice(5, 7) - 1] + ' · ' + kk(L.quantile(P, c, .1)) + '–' + kk(L.quantile(P, c, .9));
  }
  drawFog(false, true);

  /* ---- Zpětný lektvar ---- */
  function drawPot() {
    const r = L.reverse(mem.target, b);
    $('#lb-target').value = Math.round(mem.target / 100); $('.lbtv').textContent = kc(mem.target);
    $('.lbnow').textContent = 'Dnešní tempo ≈ ' + kc(r.now) + ' měsíčně (' + r.pctNow + ' % cíle) – GOORN 1. části + marže Domoveo.';
    const V = { ok: ['zvládnutelné', 'var(--lime)'], edge: ['na hraně', 'var(--gold)'], scifi: ['sci-fi', 'var(--coral2)'] };
    $('.lbrecipes').innerHTML = r.recipes.map(x => { const v = V[x.verdict], parts = []; if (x.goW > 0) parts.push(dec(x.goW) + ' montáže GOORN týdně'); if (x.dmS > 0) parts.push(dec(x.dmS) + ' schůzky Domoveo týdně (≈ ' + dec(x.podpisy) + ' podpisů měsíčně)');
      return `<div class="lbrc" style="--c:${v[1]}"><div class="lbmeter"><i style="height:${Math.min(100, x.ratio * 80)}%"></i></div><div class="lbrcb"><span class="meta"><b>${esc(x.name)}</b></span><span class="lbneed">${esc(parts.join(' + '))}</span><span class="meta">${Math.round(x.ratio * 100)} % tvého maxima</span></div><span class="lbverd">${v[0]}</span></div>`; }).join('');
  }
  drawPot();

  /* ---- ovládání ---- */
  let raf = 0;
  el.addEventListener('input', e => {
    const t = e.target.closest('[data-lb]'); if (!t) return;
    if (t.dataset.lb === 'p') { mem.p = { ...mem.p, [t.dataset.k]: +t.value }; mem.recipe = null; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => drawTable(true)); }
    else if (t.dataset.lb === 'cut') { mem.cut = +t.value; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => drawFog(false)); }
    else if (t.dataset.lb === 'target') { mem.target = +t.value * 100; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { drawPot(); drawFog(false); }); }
  });
  el.addEventListener('click', async e => {
    const t = e.target.closest('[data-lb]'); if (!t) return;
    const a = t.dataset.lb;
    if (a === 'rec') { const r = REC.find(x => x.id === t.dataset.r); if (!r) return; mem.p = { ...r.p }; mem.recipe = r.id; buzz(10); drawTable(true); }
    else if (a === 'reroll') { mem.seed++; buzz(12); drawFog(true, true); }
    else if (a === 'save') { const s = L.sim(mem.p, b, kn, T), name = 'ABC'[saved % 3]; vz = [...vz.filter(v => v.name !== name), { name, p: { ...mem.p }, delta: s.tot - real.tot, at: T }].slice(-3); saved++; ding([660, 880]); buzz(15); drawRack(); try { await hooks.save({ vzorky: vz, labSaved: saved }); } catch (err) { console.warn('laboratoř uložení', err); } }
    else if (a === 'load') { const v = vz[+t.dataset.i]; if (v) { mem.p = { ...REAL, ...v.p }; mem.recipe = null; drawTable(true); } }
  });
}
