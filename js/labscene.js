// Laboratoř – scéna: Míchací stůl (baňky → realita vs. scénář), Můj plán (cíl, volno a pauzy), Mlha budoucnosti, Zpětný lektvar.
// Všechno se přepočítává tady na místě z laborator.js; do dat se nic nezapisuje. Vzorky a plán jdou přes háček save (config/objevy).
import { elfSrc, setPose } from './tri.js?v=8.39';
import { isCalm, buzz, ding } from './fx.js?v=8.39';
import * as L from './laborator.js?v=8.39';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kc = minor => Math.round((Number(minor) || 0) / 100).toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč';
const kk = minor => { const v = Math.round(minor / 100); return Math.abs(v) >= 1000 ? (Math.round(v / 100) / 10).toLocaleString('cs-CZ') + 'k' : String(v); };
const dec = v => String(v).replace('.', ',');
const dmy = iso => iso ? +iso.slice(8, 10) + '. ' + +iso.slice(5, 7) + '. ' + iso.slice(0, 4) : '';
const SRCC = { 'Pro-Factor': 'var(--c-pf)', 'GOORN': 'var(--c-go)', 'Domoveo.cz': 'var(--c-dm)', 'Grafika': 'var(--c-gr)', 'Krypto': 'var(--c-kr)', 'Hravé dřevo': 'var(--c-hd)' };
const ELF = p => elfSrc(p);
const MONF = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const MONS = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
const MONL = ['lednu', 'únoru', 'březnu', 'dubnu', 'květnu', 'červnu', 'červenci', 'srpnu', 'září', 'říjnu', 'listopadu', 'prosinci'];
const CO = { vse: 'Vše (dovolená)', goorn: 'Jen GOORN', domoveo: 'Jen Domoveo' };
let hooks = { save: async () => {} };
export function setHooks(h) { hooks = { ...hooks, ...h }; }
const mem = { p: null, recipe: 'real', seed: 1, cut: null, day: null, pick: null };

export function labHtml(o) { return `<div class="lbx" data-lab='${esc(JSON.stringify(o))}'></div>`; }
export function mountAll(root = document) { root.querySelectorAll('.lbx[data-lab]').forEach(mount); }

function mount(el) {
  if (el.dataset.mounted) return; el.dataset.mounted = '1';
  const D = JSON.parse(el.dataset.lab), T = D.today, b = D.base, kn = D.known, REAL = L.realParams(b), REC = L.recipes(b);
  let plan = L.normPlan(D.plan);
  if (mem.day !== T) { mem.p = null; mem.day = T; }
  if (!mem.p) mem.p = { ...REAL };
  if (D.preset) { if (D.preset.recipe) { const r = REC.find(x => x.id === D.preset.recipe); if (r) { mem.p = { ...r.p }; mem.recipe = r.id; } } if (D.preset.p) { mem.p = { ...REAL, ...D.preset.p }; mem.recipe = null; } if (D.preset.target) plan = { ...plan, cil: { ...plan.cil, kc: Math.round(D.preset.target / 100) } }; }
  let vz = (D.state && D.state.vzorky) || [], saved = (D.state && D.state.labSaved) || 0;
  let real = L.sim(REAL, b, kn, T, plan);
  const F = [
    { k: 'dmS', name: 'Domoveo schůzky za týden', min: 0, max: b.kapacita, step: 0.5, c: 'var(--c-dm)', t: v => dec(v), sub: 'kapacita ' + b.kapacita },
    { k: 'dmU', name: 'Úspěšnost nabídek Domoveo', min: 0, max: 100, step: 1, c: 'var(--pink)', t: v => v + ' %' },
    { k: 'trzba', name: 'Průměrná tržba na zakázku', min: 300000, max: 4000000, step: 50000, c: 'var(--gold)', t: v => kc(v), sub: 's DPH' },
    { k: 'vl', name: 'Vlastní klienti (provize ' + b.sazV + ' %)', min: 0, max: 100, step: 5, c: 'var(--mint)', t: v => v + ' %' },
    { k: 'goW', name: 'GOORN montáže za týden', min: 0, max: Math.max(4, Math.ceil(b.goMax * 2)), step: 0.1, c: 'var(--c-go)', t: v => dec(v) }
  ];
  const mlabels = real.months.map(m => MONF[+m.start.slice(5, 7) - 1]);
  const monthOpts = L.monthStarts(T, 12).map(s => s.slice(0, 7));

  el.innerHTML = `
  <section class="card lbtable">
    <div class="obhead"><div><div class="k" style="color:var(--vio)">Scénář nikdy nepíše do reality</div><h2 class="obh" style="color:var(--vio)">Laboratoř</h2></div>
      <div class="lbrec">${REC.map(r => `<button type="button" class="obchip" data-lb="rec" data-r="${r.id}" style="--c:var(--vio)">${esc(r.name)}</button>`).join('')}<button type="button" class="obhelp" data-a="tab" data-t="help" aria-label="Vysvětlivky">?</button></div></div>
    <div class="lbtop">
      <div class="lbflasks">${F.map(f => `<div class="lbf" style="--c:${f.c}">
        <div class="lbflask" aria-hidden="true"><span class="lbneck"></span><span class="lbbulb"><span class="lbliq" data-k="${f.k}"><span class="lbwave"></span><span class="lbbub"></span><span class="lbbub b2"></span><span class="lbbub b3"></span></span></span></div>
        <label for="lb-${f.k}" class="lbfl">${esc(f.name)}</label><b class="mono lbfv" data-k="${f.k}"></b>
        <input id="lb-${f.k}" type="range" min="${f.min}" max="${f.max}" step="${f.step}" data-lb="p" data-k="${f.k}" data-noswipe>
        <span class="meta">realita ${f.t(REAL[f.k])}${f.sub ? ' · ' + f.sub : ''}</span></div>`).join('')}</div>
      <div class="lbres">
        <div class="lbrtop"><img class="ob-elf lbelf" src="${ELF('laborator')}" alt="" width="80" height="80"><div><span class="meta">Scénář vs. realita · ${L.MONTHS} měsíců</span><b class="lbdelta"></b></div></div>
        <span class="lbs1"></span><span class="lbs2 meta"></span>
        <div class="btns lbrack"></div>
      </div>
    </div>
    <div class="lbtl">
      <div class="lbrow"><span class="k">Realita</span><div class="lbtrack lbreal"></div></div>
      <div class="lbrow"><span class="k" style="color:var(--vio)">Scénář</span><div class="lbtrack lbscen"></div></div>
      <div class="lbrow"><span></span><div class="lbaxis"></div></div>
    </div>
    <div class="lbbars">${real.months.map((m, i) => `<div class="lbm"><span class="mono lbmd" data-i="${i}"></span><div class="lbmb"><i class="r" data-i="${i}"></i><i class="s" data-i="${i}"></i></div><span class="mono lbmv" data-i="${i}"></span><span class="meta">${MONS[+m.start.slice(5, 7) - 1]}</span></div>`).join('')}</div>
    <div class="meta lbnote">Odkud čísla: ${esc(b.notes.join(' · '))}. Provize ze zakázky = tržba bez DPH × ${b.sazF} % (vlastní klient ${b.sazV} %), k tomu ${kc(b.sazba)} za schůzku. GOORN počítá jen 1. část (3 190 Kč). Pro-Factor jen už známé splátky.</div>
  </section>
  <section class="card lbplan">
    <div class="obhead"><div><div class="k">Platí pro realitu i Mlhu</div><h3 class="obh3">Můj plán</h3></div></div>
    <div class="lbpgrid">
      <div class="lbpcil"><span class="meta">Cíl</span><b class="lbpc"></b>
        <div class="lbprow"><label for="lb-cildo" class="meta">do</label><select id="lb-cildo" data-lb="cildo">${monthOpts.map(m => `<option value="${m}">${MONF[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}</option>`).join('')}</select></div>
        <span class="meta">Částku cíle nastavíš v Zpětném lektvaru.</span></div>
      <div class="lbppz"><span class="meta">Volno a pauzy (ubírají pracovní dny)</span><div class="lbpz"></div>
        <div class="lbpadd"><label class="meta">od <input type="date" id="lb-pod" min="${T}"></label><label class="meta">do <input type="date" id="lb-pdo" min="${T}"></label>
          <select id="lb-pco">${Object.entries(CO).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button type="button" class="btn ghost" data-lb="padd">Přidat</button></div></div>
    </div>
  </section>
  <div class="obgrid">
    <section class="card lbfog">
      <div class="obhead"><div><div class="k">120 možných roků · příjem po měsících</div><h3 class="obh3">Mlha budoucnosti</h3></div><button type="button" class="btn ghost" data-lb="reroll">Zamíchat osud</button></div>
      <div class="lbprob"><b class="lbpv"></b><span class="lbpt"></span></div>
      <div class="lbfogw"><div class="lbsvg"></div><div class="lbhist"></div></div>
      <div class="lbpick"><span class="meta">Ukaž jeden rok:</span>${[['lo', 'Smolný'], ['mid', 'Typický'], ['hi', 'Šťastný'], ['rnd', 'Náhodný']].map(([k, n]) => `<button type="button" class="obchip" data-lb="pick" data-q="${k}" style="--c:var(--gold)">${n}</button>`).join('')}</div>
      <div class="lbone meta"></div>
      <div class="lbcut"><label for="lb-cut" class="meta">Podívat se do</label><input id="lb-cut" type="range" min="1" max="12" step="1" data-lb="cut" data-noswipe><b class="lbcutv"></b></div>
      <div class="meta">ODHAD · NE GARANCE. Každá z 120 čar je jeden možný rok: schůzky, úspěšnost a montáže se v ní náhodně chvějí kolem tvých dnešních čísel. Známé splátky jsou ve všech stejné, pauzy z plánu platí.</div>
    </section>
    <section class="card lbpot">
      <div class="lbrtop"><img class="ob-elf" src="${ELF('napad')}" alt="" width="76" height="76"><div><h3 class="obh3">Zpětný lektvar</h3><span class="meta">Řekni, kolik chceš měsíčně. Skřítek namíchá, co je potřeba.</span></div></div>
      <div class="lbtg"><label for="lb-target" class="meta">Chci měsíčně</label><b class="lbtv"></b></div>
      <input id="lb-target" type="range" min="10000" max="200000" step="5000" data-lb="target" data-noswipe style="accent-color:var(--gold)">
      <div class="lbnow meta"></div>
      <div class="lbrecipes"></div>
      <div class="meta">Měřítko: Domoveo proti kapacitě ${b.kapacita} schůzek týdně, GOORN proti tvému maximu ${dec(b.goMax)} montáže týdně. Počítá s dnešní úspěšností ${b.dmU} % a tržbou ${kc(b.trzba)}.</div>
    </section>
  </div>`;

  const $ = s => el.querySelector(s), $$ = s => el.querySelectorAll(s);
  const trackReal = $('.lbreal'), trackScen = $('.lbscen');
  const dsz = a => Math.round((9 + Math.sqrt(a / 100) / 9) * Math.max(.5, Math.min(1, (trackReal.clientWidth || 900) / 900)));
  function drawAxis() {
    $('.lbaxis').innerHTML = `<span style="left:0;color:var(--mint)">dnes</span>` + real.months.slice(1).map((m, i) => `<span style="left:${(L.daysTo(T, m.start) / real.horizon * 100).toFixed(1)}%"><b class="lbml">${mlabels[i + 1]}</b><b class="lbms">${MONS[+m.start.slice(5, 7) - 1]}</b></span>`).join('')
      + plan.pauzy.filter(q => q.do >= T).map(q => { const a = Math.max(0, L.daysTo(T, q.od)), z = Math.min(real.horizon, L.daysTo(T, q.do)); return z < 0 || a > real.horizon ? '' : `<i class="lbpause" style="left:${(a / real.horizon * 100).toFixed(1)}%;width:${(Math.max(1, z - a) / real.horizon * 100).toFixed(1)}%" title="${esc(CO[q.co] + ' ' + dmy(q.od) + ' – ' + dmy(q.do))}"></i>`; }).join('');
    trackReal.innerHTML = real.ev.map(e => { const w = dsz(e.a); return `<i class="lbdot${e.ghost ? ' gh' : ''}" style="left:${(e.d / real.horizon * 100).toFixed(2)}%;width:${w}px;height:${w}px;margin:-${w / 2}px 0 0 -${w / 2}px;--c:${SRCC[e.src] || 'var(--mu)'}"></i>`; }).join('');
  }
  /* ---- Míchací stůl ---- */
  function drawTable() {
    const p = mem.p;
    F.forEach(f => { const inp = $(`#lb-${f.k}`); if (+inp.value !== p[f.k]) inp.value = p[f.k]; $(`.lbfv[data-k="${f.k}"]`).textContent = f.t(p[f.k]); $(`.lbliq[data-k="${f.k}"]`).style.height = (10 + 82 * (p[f.k] - f.min) / (f.max - f.min)) + '%'; });
    $$('[data-lb="rec"]').forEach(x => x.classList.toggle('on', x.dataset.r === mem.recipe));
    const s = L.sim(p, b, kn, T, plan), delta = s.tot - real.tot;
    const nodes = trackScen.children;
    while (nodes.length < s.ev.length) trackScen.insertAdjacentHTML('beforeend', '<i class="lbdot sc"></i>');
    for (let k = 0; k < nodes.length; k++) { const n = nodes[k], e = s.ev[k]; if (!e) { n.style.opacity = 0; continue; } const w = dsz(e.a); n.style.opacity = 1; n.style.left = (e.d / s.horizon * 100).toFixed(2) + '%'; n.style.width = n.style.height = w + 'px'; n.style.margin = `-${w / 2}px 0 0 -${w / 2}px`; n.style.setProperty('--c', SRCC[e.src] || 'var(--mu)'); n.classList.toggle('gh', !!e.ghost); }
    const mx = Math.max(1, ...real.months.map(m => m.sum), ...s.months.map(m => m.sum));
    s.months.forEach((m, i) => { const r = real.months[i].sum, d = m.sum - r; $(`.lbmb .r[data-i="${i}"]`).style.height = (r / mx * 100) + '%'; $(`.lbmb .s[data-i="${i}"]`).style.height = (m.sum / mx * 100) + '%'; $(`.lbmv[data-i="${i}"]`).textContent = kk(m.sum); const md = $(`.lbmd[data-i="${i}"]`); md.textContent = Math.abs(d) < 100 ? '·' : (d > 0 ? '+' : '−') + kk(Math.abs(d)); md.style.color = d > 0 ? 'var(--lime)' : d < 0 ? 'var(--coral2)' : 'var(--mu)'; });
    const dEl = $('.lbdelta'); dEl.textContent = (delta >= 0 ? '+' : '−') + kc(Math.abs(delta)); dEl.style.color = delta > 0 ? 'var(--lime)' : delta < 0 ? 'var(--coral2)' : 'var(--fg)';
    const pose = delta > real.tot * 0.02 ? 'hura' : delta < -real.tot * 0.02 ? 'cas' : 'laborator', img = $('.lbelf'); setPose(img, pose);
    $('.lbs1').textContent = 'Realita ' + kc(real.tot) + ' · scénář ' + kc(s.tot);
    const pod = L.provizeNaPodpis(b, p), mo = L.dmMonthMinor(b, p);
    $('.lbs2').textContent = 'Marže na jeden podpis ≈ ' + kc(pod) + ' · Domoveo za plný měsíc ≈ ' + kc(mo) + '. Nejslabší měsíc: ' + kc(Math.min(...s.months.map(m => m.sum))) + '.';
    drawRack();
  }
  function drawRack() {
    $('.lbrack').innerHTML = `<button type="button" class="btn solid" data-lb="save" style="background:var(--vio);border-color:var(--vio)">Uložit vzorek</button>` + vz.map((v, i) => `<button type="button" class="lbtube" data-lb="load" data-i="${i}" style="--c:${['var(--vio)', 'var(--mint)', 'var(--gold)'][i % 3]}" aria-label="Vzorek ${esc(v.name)}">${esc(v.name)}<small>${v.delta >= 0 ? '+' : '−'}${kk(Math.abs(v.delta))}</small></button>`).join('');
  }
  /* ---- Můj plán ---- */
  function drawPlan() {
    $('.lbpc').textContent = kc(plan.cil.kc * 100) + ' měsíčně';
    const sel = $('#lb-cildo'); if (![...sel.options].some(o => o.value === plan.cil.do)) sel.insertAdjacentHTML('beforeend', `<option value="${plan.cil.do}">${MONF[+plan.cil.do.slice(5, 7) - 1]} ${plan.cil.do.slice(0, 4)}</option>`); sel.value = plan.cil.do;
    $('.lbpz').innerHTML = plan.pauzy.length ? plan.pauzy.map((q, i) => `<span class="lbpchip${q.do < T ? ' old' : ''}">${esc(CO[q.co])} · ${dmy(q.od)} – ${dmy(q.do)}<button type="button" data-lb="pdel" data-i="${i}" aria-label="Smazat pauzu">×</button></span>`).join('') : '<span class="meta">Zatím žádné. Přidej dovolenou nebo zimní pauzu GOORN – realita i Mlha s nimi počítají.</span>';
  }
  async function savePlan() { try { await hooks.save({ plan }); } catch (err) { console.warn('laboratoř plán', err); } }
  function replan() { real = L.sim(REAL, b, kn, T, plan); fg = L.fog(b, kn, T, mem.seed, plan); drawAxis(); drawTable(); drawPlan(); drawFog(false, false); drawPot(); }

  /* ---- Mlha budoucnosti (po měsících) ---- */
  const W = 620, H = 380, X0 = 62, X1 = 608, Y0 = 350, Y1 = 14;
  let fg = L.fog(b, kn, T, mem.seed, plan);
  const dlIdx = () => { const i = fg.starts.findIndex(s => s.slice(0, 7) === plan.cil.do); return i < 0 ? fg.starts.length - 1 : i; };
  if (mem.cut == null) mem.cut = dlIdx() + 1;
  function drawFog(roll, veil) {
    if (roll) fg = L.fog(b, kn, T, mem.seed, plan);
    const M = fg.monthly, n = fg.starts.length, tgt = plan.cil.kc * 100, q = (m, p) => { const v = M.map(r => r[m]).sort((a, c) => a - c); return v[Math.min(v.length - 1, Math.floor(p * v.length))]; };
    const top = Math.max(q(0, .97), ...fg.starts.map((_, m) => q(m, .97)), tgt) * 1.1 || 1, X = m => X0 + (X1 - X0) * (m + .5) / n, Y = v => Y0 - (Y0 - Y1) * v / top;
    const line = r => 'M' + r.map((v, m) => X(m).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L');
    const band = (lo, hi) => { const u = [], d = []; for (let m = 0; m < n; m++) { u.push(X(m).toFixed(1) + ' ' + Y(q(m, hi)).toFixed(1)); d.push(X(m).toFixed(1) + ' ' + Y(q(m, lo)).toFixed(1)); } return 'M' + u.join('L') + 'L' + d.reverse().join('L') + 'Z'; };
    const med = fg.starts.map((_, m) => q(m, .5));
    const grid = [0, .25, .5, .75, 1].map(f => `<line x1="${X0}" x2="${X1}" y1="${Y(top * f).toFixed(1)}" y2="${Y(top * f).toFixed(1)}" class="lbgl"/><text x="${X0 - 6}" y="${(Y(top * f) + 4).toFixed(1)}" class="lbgt" text-anchor="end">${kk(top * f)}</text>`).join('');
    const ml = fg.starts.map((s, m) => `<text x="${X(m).toFixed(1)}" y="${H - 8}" class="lbgt" text-anchor="middle">${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][+s.slice(5, 7) - 1]}</text>`).join('');
    const c = Math.min(n, mem.cut) - 1, dl = dlIdx(), one = mem.pick != null ? M[mem.pick] : null;
    $('.lbsvg').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Vějíř možných měsíčních příjmů na 12 měsíců">${grid}${ml}
      <rect x="${(X(dl) - (X1 - X0) / n / 2).toFixed(1)}" y="${Y1}" width="${((X1 - X0) / n).toFixed(1)}" height="${Y0 - Y1}" class="lbdl"/>
      <path d="${band(.05, .95)}" class="lbb90"/><path d="${band(.25, .75)}" class="lbb50"/>
      <path d="${M.slice(0, 40).map(line).join('')}" class="lbfan" style="stroke:var(--vio2)"/><path d="${M.slice(40, 80).map(line).join('')}" class="lbfan" style="stroke:var(--blue)"/><path d="${M.slice(80).map(line).join('')}" class="lbfan" style="stroke:var(--mint)"/>
      <path d="${line(med)}" class="lbmed"/><line x1="${X0}" x2="${X1}" y1="${Y(tgt).toFixed(1)}" y2="${Y(tgt).toFixed(1)}" class="lbtgt"/>
      <text x="${X1}" y="${(Y(tgt) - 6).toFixed(1)}" class="lbgt" text-anchor="end" style="fill:var(--gold)">cíl ${kk(tgt)}</text>
      ${one ? `<path d="${line(one)}" class="lbone1"/>${one.map((v, m) => `<circle cx="${X(m).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="5" class="lbone2"/>`).join('')}` : ''}
      <line x1="${X(c)}" x2="${X(c)}" y1="${Y1}" y2="${Y0}" class="lbcur"/></svg>${veil && !isCalm() ? '<div class="lbveil"></div>' : ''}`;
    const vals = M.map(r => r[c]), lo = Math.min(...vals), hi = Math.max(...vals), bins = new Array(10).fill(0);
    vals.forEach(v => bins[Math.min(9, Math.floor((v - lo) / (hi - lo + 1) * 10))]++);
    const bm = Math.max(...bins);
    $('.lbhist').innerHTML = `<span class="k" style="color:var(--mint)">Řez: ${MONF[+fg.starts[c].slice(5, 7) - 1]}</span>` + bins.slice().reverse().map((x, k) => `<div class="lbh"><i style="width:${Math.max(3, x / bm * 100)}%;background:${k < 3 ? 'var(--lime)' : k > 6 ? 'var(--coral2)' : 'var(--vio)'}"></i></div>`).join('') + `<span class="meta">${kk(hi)} nahoře · ${kk(lo)} dole</span>`;
    const pDl = Math.round(M.filter(r => r[dl] >= tgt).length / M.length * 100), pv = $('.lbpv');
    pv.textContent = pDl + ' %'; pv.style.color = pDl >= 60 ? 'var(--lime)' : pDl >= 30 ? 'var(--gold)' : 'var(--coral2)';
    $('.lbpt').innerHTML = `šance, že v ${MONL[+fg.starts[dl].slice(5, 7) - 1]} ${fg.starts[dl].slice(0, 4)} přijde aspoň <b>${kc(tgt)}</b> (tvůj cíl)`;
    const pc = Math.round(vals.filter(v => v >= tgt).length / vals.length * 100);
    $('#lb-cut').value = c + 1; $('.lbcutv').textContent = MONF[+fg.starts[c].slice(5, 7) - 1] + ' · ' + kk(q(c, .1)) + '–' + kk(q(c, .9)) + ' · cíl ' + pc + ' %';
    $$('[data-lb="pick"]').forEach(x => x.classList.toggle('on', x.dataset.q === mem.pickQ && mem.pick != null));
    $('.lbone').innerHTML = one ? `<b>${esc({ lo: 'Smolný rok', mid: 'Typický rok', hi: 'Šťastný rok', rnd: 'Náhodný rok' }[mem.pickQ] || 'Jeden rok')}</b> (čára č. ${mem.pick + 1} ze 120): ` + one.map((v, m) => `${MONS[+fg.starts[m].slice(5, 7) - 1]} <b class="mono" style="color:${v >= tgt ? 'var(--lime)' : 'var(--fg)'}">${kk(v)}</b>`).join(' · ') : 'Mlha je 120 čar najednou. Ťukni na Smolný / Typický / Šťastný / Náhodný a jedna z nich se rozsvítí i s čísly po měsících.';
  }
  /* ---- Zpětný lektvar ---- */
  function drawPot() {
    const t = plan.cil.kc * 100, r = L.reverse(t, b);
    $('#lb-target').value = plan.cil.kc; $('.lbtv').textContent = kc(t);
    $('.lbnow').textContent = 'Dnešní tempo ≈ ' + kc(r.now) + ' měsíčně (' + r.pctNow + ' % cíle) · jedna schůzka Domoveo dnes vynese ≈ ' + kc(r.perMeeting) + '.';
    const V = { ok: ['zvládnutelné', 'var(--lime)'], edge: ['na hraně', 'var(--gold)'], scifi: ['sci-fi', 'var(--coral2)'] };
    $('.lbrecipes').innerHTML = r.recipes.map(x => { const v = V[x.verdict], parts = []; if (x.dmS > 0) parts.push(dec(x.dmS) + ' schůzek Domoveo týdně (≈ ' + dec(x.podpisy) + ' podpisů měsíčně)'); if (x.goW > 0) parts.push(dec(x.goW) + ' montáže GOORN týdně');
      return `<div class="lbrc" style="--c:${v[1]}"><div class="lbmeter"><i style="height:${Math.min(100, x.ratio * 80)}%"></i></div><div class="lbrcb"><span class="meta"><b>${esc(x.name)}</b></span><span class="lbneed">${esc(parts.join(' + '))}</span><span class="meta">${Math.round(x.ratio * 100)} % ${x.id === 'go' ? 'tvého maxima' : 'kapacity'}</span></div><span class="lbverd">${v[0]}</span></div>`; }).join('');
  }
  drawAxis(); drawTable(); drawPlan(); drawFog(false, true); drawPot();

  /* ---- ovládání ---- */
  let raf = 0;
  el.addEventListener('input', e => {
    const t = e.target.closest('[data-lb]'); if (!t) return;
    if (t.dataset.lb === 'p') { mem.p = { ...mem.p, [t.dataset.k]: +t.value }; mem.recipe = null; cancelAnimationFrame(raf); raf = requestAnimationFrame(drawTable); }
    else if (t.dataset.lb === 'cut') { mem.cut = +t.value; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => drawFog(false, false)); }
    else if (t.dataset.lb === 'target') { plan = { ...plan, cil: { ...plan.cil, kc: +t.value } }; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { drawPot(); drawPlan(); drawFog(false, false); }); }
  });
  el.addEventListener('change', e => {
    const t = e.target.closest('[data-lb]'); if (!t) return;
    if (t.dataset.lb === 'target') savePlan();
    else if (t.dataset.lb === 'cildo') { plan = { ...plan, cil: { ...plan.cil, do: t.value } }; mem.cut = dlIdx() + 1; savePlan(); drawPlan(); drawFog(false, false); }
  });
  el.addEventListener('click', async e => {
    const t = e.target.closest('[data-lb]'); if (!t) return;
    const a = t.dataset.lb;
    if (a === 'rec') { const r = REC.find(x => x.id === t.dataset.r); if (!r) return; mem.p = { ...r.p }; mem.recipe = r.id; buzz(10); drawTable(); }
    else if (a === 'reroll') { mem.seed++; mem.pick = null; buzz(12); drawFog(true, true); }
    else if (a === 'pick') { const qk = t.dataset.q; mem.pickQ = qk; mem.pick = qk === 'rnd' ? Math.floor(Math.random() * fg.paths.length) : L.pathAt(fg, { lo: .1, mid: .5, hi: .9 }[qk]); buzz(8); drawFog(false, false); }
    else if (a === 'save') { const s = L.sim(mem.p, b, kn, T, plan), name = 'ABC'[saved % 3]; vz = [...vz.filter(v => v.name !== name), { name, p: { ...mem.p }, delta: s.tot - real.tot, at: T }].slice(-3); saved++; ding([660, 880]); buzz(15); drawRack(); try { await hooks.save({ vzorky: vz, labSaved: saved }); } catch (err) { console.warn('laboratoř uložení', err); } }
    else if (a === 'load') { const v = vz[+t.dataset.i]; if (v) { mem.p = { ...REAL, ...v.p }; mem.recipe = null; drawTable(); } }
    else if (a === 'padd') { const od = $('#lb-pod').value, dO = $('#lb-pdo').value, co = $('#lb-pco').value; if (!od || !dO || dO < od) { $('#lb-pdo').focus(); return; } plan = { ...plan, pauzy: [...plan.pauzy, { od, do: dO, co }].sort((x, y) => x.od.localeCompare(y.od)) }; buzz(10); await savePlan(); replan(); }
    else if (a === 'pdel') { plan = { ...plan, pauzy: plan.pauzy.filter((_, i) => i !== +t.dataset.i) }; await savePlan(); replan(); }
  });
}
