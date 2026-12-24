// Objevitel – scéna: Sonar stop, karta stopy s důkazy, Rytmus peněz, Hádanka dne, Album. Data spočítá objevitel.js,
// tady je jen zobrazení a hra. Zápis (zpětná vazba, hádanka) jde přes háček setHooks({ save }), nic jiného nemění.
import { isCalm, buzz, confetti, mid, ding } from './fx.js?v=8.39';
import * as O from './objevitel.js?v=8.39';
import { elfSrc, mountElves } from './tri.js?v=8.39';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kc = minor => Math.round((Number(minor) || 0) / 100).toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč';
const SRCC = { 'Pro-Factor': 'var(--c-pf)', 'GOORN': 'var(--c-go)', 'Domoveo.cz': 'var(--c-dm)', 'Grafika': 'var(--c-gr)', 'Krypto': 'var(--c-kr)', '*': 'var(--fg2)' };
const SRCN = { 'Pro-Factor': 'Pro-Factor', 'GOORN': 'GOORN', 'Domoveo.cz': 'Domoveo', 'Grafika': 'Grafika', 'Krypto': 'Krypto', '*': 'Všechny zdroje' };
const ELF = p => elfSrc(p);
let hooks = { save: async () => {} };
export function setHooks(h) { hooks = { ...hooks, ...h }; }
const mem = { sel: null, cat: null, why: false, src: null, card: null };

export function objHtml(o) { return `<div class="obx" data-obj='${esc(JSON.stringify(o))}'></div>`; }
export function mountAll(root = document) { root.querySelectorAll('.obx[data-obj]').forEach(mount); }

/* ---------- graf v kartě: sloupce s vyznačenými body ---------- */
function bars(ch, color) {
  const v = ch.v || [], n = v.length || 1, mx = Math.max(1, ...v.map(Math.abs)), W = 540, H = 118, bw = W / n, hi = new Set(ch.hi || []);
  const b = v.map((x, k) => { const h = Math.max(2, Math.abs(x) / mx * (H - 22)); return `<rect class="obbar" style="animation-delay:${k * 35}ms" x="${(k * bw + bw * .16).toFixed(1)}" y="${(H - 16 - h).toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${hi.has(k) ? color : 'var(--s3)'}"/>`
    + (ch.names ? `<text x="${(k * bw + bw / 2).toFixed(1)}" y="${H - 3}" text-anchor="middle" font-size="10" fill="var(--mu)" font-family="JetBrains Mono,monospace">${esc(String(ch.names[k]).slice(0, 8))}</text>` : ''); }).join('');
  return `<div class="obch"><span class="k">${esc(ch.label)}</span><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${b}</svg></div>`;
}

function mount(el) {
  if (el.dataset.mounted) return; el.dataset.mounted = '1';
  const D = JSON.parse(el.dataset.obj), T = D.today;
  let st = O.normState(D.state);
  const list = D.objevy; // už seřazené a umístěné
  if (mem.sel == null || !list.some(o => o.id === mem.sel)) mem.sel = list[0] ? list[0].id : null;
  const catCount = {}; list.forEach(o => catCount[o.cat] = (catCount[o.cat] || 0) + 1);
  const isNew = o => !D.seenBefore[o.id];
  const tick = [`Skřítek prošel ${D.stats.paid} plateb · ${D.stats.cases} případů · 12 měsíců`, ...list.slice(0, 4).map(o => o.title), list.filter(isNew).length ? list.filter(isNew).length + ' ' + (list.filter(isNew).length === 1 ? 'nová stopa' : 'nové stopy') + ' od minula' : 'Žádná nová stopa od minula'];
  const sectors = Object.entries(O.SECTOR).filter(([s]) => s !== '*').map(([s, a]) => { const r = 47.5, x = 50 + r * Math.cos(a * Math.PI / 180), y = 50 + r * Math.sin(a * Math.PI / 180); return `<span class="obsec" style="left:${x}%;top:${y}%;color:${SRCC[s]}">${SRCN[s]}</span>`; }).join('');

  el.innerHTML = `
  <section class="card obsonar">
    <div class="obhead"><div><div class="k" style="color:var(--mint)">Stopy · ne fakta</div><h2 class="obh">Objevitel</h2></div>
      <div class="btns"><button type="button" class="btn ghost" data-ob="scan">Skenovat znovu</button><button type="button" class="obhelp" data-a="tab" data-t="help" aria-label="Vysvětlivky">?</button></div></div>
    <div class="obtick" aria-hidden="true"><div>${[...tick, ...tick].map((t, k) => `<span${k % tick.length === tick.length - 1 ? ' style="color:var(--gold)"' : ''}>${esc(t)}</span>`).join('')}</div></div>
    ${list.length ? `<div class="obmain">
      <div class="obleft">
        <div class="obradar">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" class="obr0"/>${[11, 22, 33, 44].map(r => `<circle cx="50" cy="50" r="${r}" class="obr1"/>`).join('')}
            <line x1="1" y1="50" x2="99" y2="50" class="obr2"/><line x1="50" y1="1" x2="50" y2="99" class="obr2"/>
            ${[['týden', 11], ['měsíc', 22], ['čtvrtletí', 33], ['rok', 44]].map(([t, r]) => `<text x="51.5" y="${50 - r + 2.6}" class="obrt">${t}</text>`).join('')}</svg>
          ${sectors}
          <div class="obsweep"></div><div class="obcore"></div>
          ${list.map(o => `<button type="button" class="obblip" data-ob="pick" data-id="${esc(o.id)}" style="left:${o.x}%;top:${o.y}%;--c:${O.CATS[o.cat].color};animation-delay:${(o.ang / 360 * 6).toFixed(2)}s" aria-label="${esc(O.CATS[o.cat].name + ': ' + o.title)}"><i></i>${isNew(o) ? '<b class="obnew"></b>' : ''}</button>`).join('')}
        </div>
        <div class="obchips">${O.CAT_ORDER.filter(c => catCount[c]).map(c => `<button type="button" class="obchip" data-ob="cat" data-c="${c}" style="--c:${O.CATS[c].color}">${O.CATS[c].name} ${catCount[c]}</button>`).join('')}</div>
        <div class="meta">Vzdálenost od středu = jak daleko v čase (dovnitř blíž k dnešku). Výseč = zdroj. Paprsek oběhne jednou za 6 s a rozsvítí, co míjí.</div>
      </div>
      <div class="obcard" aria-live="polite"></div>
    </div>` : `<div class="obempty"><img class="ob-elf" src="${ELF('klid')}" alt="" width="120" height="120"><div><b>Zatím žádná stopa.</b><div class="meta">Objevitel potřebuje pár měsíců plateb. Nic nevymýšlí – když data mlčí, mlčí i on.</div></div></div>`}
  </section>
  <div class="obgrid">
    <section class="card obrhythm"><div class="obhead"><div><div class="k">Rok jako hodiny · tečka = platba</div><h3 class="obh3">Rytmus peněz</h3></div></div>
      <div class="obclock"></div><div class="obchips obsrc"></div><p class="obnote meta"></p></section>
    <div class="obcol">
      <section class="card obriddle"></section>
      <section class="card obalbum"></section>
    </div>
  </div>`;

  /* ---- karta stopy ---- */
  const card = el.querySelector('.obcard');
  function showCard(anim) {
    if (!card) return;
    const o = list.find(x => x.id === mem.sel); if (!o) { card.innerHTML = ''; return; }
    const C = O.CATS[o.cat], fb = String(st.fb[o.id] || '');
    el.querySelectorAll('.obblip').forEach(b => { b.classList.toggle('on', b.dataset.id === o.id); b.classList.toggle('dim', !!mem.cat && list.find(x => x.id === b.dataset.id)?.cat !== mem.cat); });
    el.querySelectorAll('.obchip[data-ob="cat"]').forEach(b => b.classList.toggle('on', b.dataset.c === mem.cat));
    const when = o.when === 0 ? 'dnes' : o.when > 0 ? 'za ' + o.when + ' dní' : 'před ' + (-o.when) + ' dny';
    card.innerHTML = `<div class="obc${anim ? ' pop' : ''}" style="--c:${C.color}">
      <div class="obctop"><img class="ob-elf" src="${ELF(C.elf)}" alt="" width="96" height="96">
        <div class="obcmeta"><div class="obtags"><span class="obcat">${esc(C.name)}</span><span style="color:${SRCC[o.src] || 'var(--fg2)'};font-weight:700">${esc(SRCN[o.src] || o.src)}</span>${isNew(o) ? '<span class="obnewt">NOVÉ</span>' : ''}<span class="meta">${when}</span></div>
          <h3 class="obtitle">${esc(o.title)}</h3></div></div>
      <p class="obtext">${esc(o.text)}</p>
      <div class="obconf"><span class="meta">Jistota stopy</span><div class="obcbar"><i style="width:${o.conf}%"></i></div><b class="mono">${o.conf} %</b></div>
      ${mem.why ? `<div class="obwhy"><span class="k" style="color:var(--mint)">Proč to vidím · výpočet z dat, ne AI</span>${o.ev.map(e => `<span>· ${esc(e)}</span>`).join('')}</div>` : bars(o.chart, C.color)}
      ${fb ? `<div class="obfb">${fb.startsWith('ok') ? 'Zapsáno: sedí. Podobné stopy budu ukazovat častěji.' : 'Zapsáno: nesedí. Tuhle stopu schovám a podobné ztiším.'}</div>` : ''}
      <div class="btns">
        <button type="button" class="btn ghost" data-ob="why">${mem.why ? 'Ukázat graf' : 'Proč to vidím?'}</button>
        <button type="button" class="btn ghost obok${fb.startsWith('ok') ? ' on' : ''}" data-ob="fb" data-v="ok">Sedí</button>
        <button type="button" class="btn ghost obno" data-ob="fb" data-v="no">Nesedí</button>
        ${o.lab ? `<button type="button" class="btn solid oblab" data-a="lab-go" data-p='${esc(JSON.stringify(o.lab))}'>Vyzkoušet v Laboratoři</button>` : o.act ? `<button type="button" class="btn solid" data-a="${esc(o.act.a)}"${o.act.cid ? ` data-c="${esc(o.act.cid)}"` : ''}${o.act.t ? ` data-t="${esc(o.act.t)}"` : ''}>${o.act.a === 'open' ? 'Otevřít případ' : 'Otevřít'}</button>` : ''}
      </div></div>`;
    if (anim || el.isConnected) mountElves(card, 'obj-karta');
  }
  showCard(false);

  /* ---- Rytmus peněz ---- */
  const R = D.rhythm, clock = el.querySelector('.obclock'), srcBox = el.querySelector('.obsrc'), note = el.querySelector('.obnote');
  const rings = R.srcs.map(s => s.src), rad = i => rings.length === 1 ? 160 : 196 - i * (120 / (rings.length - 1));
  const MN = ['LED', 'ÚNO', 'BŘE', 'DUB', 'KVĚ', 'ČVN', 'ČVC', 'SRP', 'ZÁŘ', 'ŘÍJ', 'LIS', 'PRO'];
  function drawClock() {
    if (!rings.length) { clock.innerHTML = `<div class="meta">Za posledních 12 měsíců tu nejsou žádné platby.</div>`; return; }
    const dot = p => { const i = rings.indexOf(p.src), a = p.f * 2 * Math.PI - Math.PI / 2, r = rad(i), x = 240 + r * Math.cos(a), y = 240 + r * Math.sin(a), s = Math.min(13, 3.5 + Math.sqrt(p.a / 100) / 16);
      const on = !mem.src || mem.src === p.src; return `<circle class="obdot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="${SRCC[p.src]}" fill-opacity="${on ? (p.old ? .5 : .95) : .08}" style="animation-delay:${(.2 + p.f * 1.6).toFixed(2)}s"><title>${esc(SRCN[p.src] + (p.vklad ? ' · vklad' : '') + ' · ' + kc(p.a) + ' · ' + p.d.split('-').reverse().join('. '))}</title></circle>`; };
    const cur = R.srcs.find(s => s.src === mem.src);
    clock.innerHTML = `<svg viewBox="0 0 480 480" role="img" aria-label="Roční hodiny plateb podle zdrojů">
      <circle cx="240" cy="240" r="226" class="obc0"/>
      ${rings.map((s, i) => `<circle cx="240" cy="240" r="${rad(i)}" class="obc1" style="stroke:${SRCC[s]}"/>`).join('')}
      ${MN.map((m, i) => { const a = (i + .5) / 12 * 2 * Math.PI - Math.PI / 2, a2 = i / 12 * 2 * Math.PI - Math.PI / 2; return `<line x1="${(240 + 52 * Math.cos(a2)).toFixed(0)}" y1="${(240 + 52 * Math.sin(a2)).toFixed(0)}" x2="${(240 + 212 * Math.cos(a2)).toFixed(0)}" y2="${(240 + 212 * Math.sin(a2)).toFixed(0)}" class="obc2"/><text x="${(240 + 220 * Math.cos(a)).toFixed(0)}" y="${(244 + 220 * Math.sin(a)).toFixed(0)}" class="obct">${m}</text>`; }).join('')}
      ${R.dots.map(dot).join('')}
      <g class="obhand" style="--hand:${(R.hand * 360).toFixed(1)}deg"><line x1="240" y1="240" x2="240" y2="26" /><circle cx="240" cy="26" r="6"/></g>
      <circle cx="240" cy="240" r="48" class="obc3"/>
      <text x="240" y="238" class="obcv">${esc(kc(cur ? cur.total : R.total).replace(' Kč', ''))}</text><text x="240" y="258" class="obcl">${esc(cur ? SRCN[cur.src] + ' · Kč za rok' : 'Kč za 12 měsíců')}</text></svg>`;
    srcBox.innerHTML = R.srcs.map(s => `<button type="button" class="obchip${mem.src === s.src ? ' on' : ''}" data-ob="src" data-s="${esc(s.src)}" style="--c:${SRCC[s.src]}">${SRCN[s.src]}</button>`).join('');
    note.textContent = cur ? O.rhythmNote(cur) : 'Ťukni na zdroj a hodiny ukážou jen jeho rytmus. Ručička při otevření doběhne na dnešek; tečky za ní jsou loňské (slabší).';
  }
  drawClock();

  /* ---- Hádanka dne ---- */
  const rid = el.querySelector('.obriddle'), Q = D.riddle;
  function drawRiddle(anim) {
    if (!Q) { rid.innerHTML = `<div class="obhead"><h3 class="obh3">Hádanka dne</h3></div><div class="meta">Až budou v Portmonce platby, Skřítek začne hádat s tebou.</div>`; return; }
    const done = st.hadanka && st.hadanka.id === Q.id, g = done ? st.hadanka.guessMinor : (mem.guess ?? Math.round(Q.maxKc / 2 / Q.stepKc) * Q.stepKc * 100), j = done ? O.judge(g, Q.answerMinor) : null;
    const pos = m => Math.min(100, m / (Q.maxKc * 100) * 100);
    rid.innerHTML = `<div class="obrq"><img class="ob-elf" src="${ELF('otazka')}" alt="" width="88" height="88"><div class="obrb">
      <div class="obhead"><h3 class="obh3">Hádanka dne</h3><span class="obstreak">${st.streak.n ? 'série ' + st.streak.n : 'bez série'} · trefy ${st.hits || 0}</span></div>
      <p class="obq">${esc(Q.q)}</p>
      ${done ? '' : `<div class="obgrow"><label class="mono obgv" for="ob-guess">${kc(g)}</label><input id="ob-guess" type="range" min="0" max="${Q.maxKc}" step="${Q.stepKc}" value="${Math.round(g / 100)}" data-noswipe></div>`}
      <div class="obscale"><i class="g" style="left:${pos(g)}%"></i>${done ? `<i class="a${anim ? ' slide' : ''}" style="left:${pos(Q.answerMinor)}%"></i>` : ''}</div>
      ${done ? `<div class="obres"><b class="mono obans" data-to="${Q.answerMinor}">${anim ? '0 Kč' : kc(Q.answerMinor)}</b><span>${j.hit ? 'Trefa! ±' + j.diffPct + ' %' : j.close ? 'Blízko – vedle o ' + j.diffPct + ' %.' : 'Vedle o ' + j.diffPct + ' %.'} Tvůj tip ${kc(g)}.</span></div><div class="meta">Výpočet: ${esc(Q.how)}. Zítra nová hádanka.</div>`
        : `<div class="btns"><button type="button" class="btn solid obgo" data-ob="reveal">Odhalit</button><span class="meta">Trefa = do ±10 %. Jeden tip denně.</span></div>`}
    </div></div>`;
    if (done && anim) { const b = rid.querySelector('.obans'), t0 = performance.now(), to = Q.answerMinor; if (isCalm()) b.textContent = kc(to); else (function f(t) { const p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); b.textContent = kc(to * e); if (p < 1 && b.isConnected) requestAnimationFrame(f); })(t0); }
    mountElves(rid, 'obj-hadanka');
  }
  drawRiddle(false);
  rid.addEventListener('input', e => { if (e.target.id !== 'ob-guess') return; mem.guess = +e.target.value * 100; rid.querySelector('.obgv').textContent = kc(mem.guess); rid.querySelector('.obscale .g').style.left = Math.min(100, +e.target.value / Q.maxKc * 100) + '%'; });

  /* ---- Album ---- */
  const alb = el.querySelector('.obalbum');
  function drawAlbum() {
    const have = O.ALBUM.filter(c => st.album[c.id]).length;
    if (mem.card == null) mem.card = O.ALBUM.findIndex(c => st.album[c.id]); if (mem.card < 0) mem.card = 0;
    const c = O.ALBUM[mem.card], open = !!st.album[c.id];
    alb.innerHTML = `<div class="obhead"><h3 class="obh3">Album objevů</h3><span class="meta">${have} z ${O.ALBUM.length} karet</span><div class="obprog"><i style="width:${have / O.ALBUM.length * 100}%"></i></div></div>
      <div class="obcards">${O.ALBUM.map((x, k) => { const u = !!st.album[x.id]; return `<button type="button" class="obcardx${u ? ' u' : ''}${u && x.rarity === 'legendární' ? ' leg' : ''}${k === mem.card ? ' on' : ''}" data-ob="card" data-k="${k}" aria-label="${esc(u ? x.name : 'Zamčená karta')}">${u && x.rarity === 'legendární' ? '<span class="obleg"></span>' : ''}<span class="obin">${u ? `<img src="img/elf/${x.elf}.webp?v=8.39" alt="" width="52" height="52" loading="lazy"><b>${esc(x.name)}</b><small>${x.rarity}</small>` : '<b class="obq2">?</b><small>zamčeno</small>'}</span></button>`; }).join('')}</div>
      <p class="meta obcardt">${open ? '<b>' + esc(c.name) + '</b> · ' + esc(c.rarity) + ' · získáno ' + st.album[c.id].split('-').reverse().join('. ') + '. ' + esc(c.cond) : c.secret ? 'Zamčeno. ' + esc(c.cond) : 'Zamčeno: ' + esc(c.cond)}</p>`;
  }
  drawAlbum();

  /* ---- ovládání ---- */
  async function persist(next, msg) { st = next; try { await hooks.save(next); } catch (e) { console.warn('objevitel uložení', e); } if (msg) drawAlbum(); }
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-ob]'); if (!b) return;
    const a = b.dataset.ob;
    if (a === 'pick') { mem.sel = b.dataset.id; mem.why = false; buzz(8); showCard(true); if (!matchMedia('(min-width:900px)').matches) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    else if (a === 'cat') { mem.cat = mem.cat === b.dataset.c ? null : b.dataset.c; if (mem.cat) { const f = list.find(o => o.cat === mem.cat); if (f) mem.sel = f.id; } mem.why = false; showCard(true); }
    else if (a === 'why') { mem.why = !mem.why; showCard(false); }
    else if (a === 'fb') { const o = list.find(x => x.id === mem.sel); if (!o) return; const v = b.dataset.v + '|' + o.cat; const next = O.unlockAlbum({ ...st, fb: { ...st.fb, [o.id]: v } }, T).state; buzz(10); if (b.dataset.v === 'ok') ding([660, 990]); await persist(next, true); showCard(false); }
    else if (a === 'scan') { const s = el.querySelector('.obsweep'); s.classList.remove('rs'); void s.offsetWidth; s.classList.add('rs'); el.querySelectorAll('.obblip').forEach(x => { x.style.animation = 'none'; void x.offsetWidth; x.style.animation = ''; }); buzz(15); }
    else if (a === 'src') { mem.src = mem.src === b.dataset.s ? null : b.dataset.s; drawClock(); }
    else if (a === 'card') { mem.card = +b.dataset.k; drawAlbum(); }
    else if (a === 'reveal') { const g = mem.guess ?? Math.round(Q.maxKc / 2 / Q.stepKc) * Q.stepKc * 100; const next = O.answerRiddle(st, Q, g, T); await persist(next, true); drawRiddle(true); const j = O.judge(g, Q.answerMinor);
      if (j.hit && !isCalm()) { const p = mid(rid.querySelector('.obres') || rid); confetti(p.x, p.y); ding([784, 1175, 1568]); } buzz(j.hit ? [20, 40, 30] : 12); }
  });
}
