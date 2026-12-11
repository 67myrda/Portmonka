// Objevitel – deterministické detektory „stop“ nad skutečnými daty. Bez DOM, bez zápisu.
// Stopa = hypotéza / otázka s důkazy, nikdy fakt (07 MASTER §15, TECH §17). Každá ukáže, z čeho vznikla.
import { addDays, diffDays, isIso, startOfWeek, startOfMonth, endOfMonth, addMonths, status, expectedPayDate, expectedClaim, ST, SOURCES, fmtKc, fmtDate, fmtDateShort, monShort } from './core.js?v=8.37';
import { baseline, dmMonthMinor, realParams, provizeNaPodpis } from './laborator.js?v=8.37';

export const CATS = {
  prusecik: { name: 'Průsečík', color: 'var(--gold)', elf: 'prusecik' },
  vzorec: { name: 'Vzorec', color: 'var(--mint)', elf: 'vzorec' },
  nesedi: { name: 'Něco mi nesedí', color: 'var(--coral)', elf: 'nesedi' },
  cokdyby: { name: 'Co kdyby…', color: 'var(--vio)', elf: 'napad' },
  tajemstvi: { name: 'Malé tajemství', color: 'var(--pink)', elf: 'tajemstvi' },
  otazka: { name: 'Otázka', color: 'var(--blue)', elf: 'otazka' },
  experiment: { name: 'Myšlenkový experiment', color: 'var(--lime)', elf: 'laborator' }
};
export const CAT_ORDER = ['prusecik', 'vzorec', 'nesedi', 'cokdyby', 'tajemstvi', 'otazka', 'experiment'];
// výseč radaru podle zdroje (stupně po směru hodinových ručiček od „3 hodin“)
export const SECTOR = { 'GOORN': 320, 'Domoveo.cz': 40, 'Grafika': 105, 'Krypto': 150, 'Pro-Factor': 215, '*': 268 };
const K = fmtKc;
const sname = s => s === '*' ? 'Všechny zdroje' : (SOURCES[s] || { name: s }).name;
const MONL = ['lednu', 'únoru', 'březnu', 'dubnu', 'květnu', 'červnu', 'červenci', 'srpnu', 'září', 'říjnu', 'listopadu', 'prosinci'];
const DNL = ['pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota', 'neděle'];
const DNS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
const MONF = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const dow = d => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7;
const avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const sd = xs => { const m = avg(xs); return Math.sqrt(avg(xs.map(x => (x - m) ** 2))); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const plural = (n, a, b, c) => n === 1 ? a : n >= 2 && n <= 4 ? b : c;
const isHist = i => String(i.caseId || i.id || '').startsWith('hist_');
const paidIn = (items, from, to, src) => items.filter(i => isIso(i.paidAt) && !i.lostAt && i.paidAt > from && i.paidAt <= to && (!src || i.source === src));
const sum = xs => xs.reduce((a, i) => a + (Number(i.amountMinor) || 0), 0);
const WORK = ['GOORN', 'Domoveo.cz', 'Pro-Factor', 'Grafika'];

function weekly(items, T, src, weeks = 26) {
  const w0 = startOfWeek(T), v = [];
  for (let k = weeks - 1; k >= 0; k--) { const s = addDays(w0, -7 * k), e = addDays(s, 6); v.push(Math.round(sum(paidIn(items, addDays(s, -1), e, src)) / 100)); }
  return v;
}

/* ---------- jednotlivé detektory ---------- */
function prusecik(items, T) {
  const fut = [];
  for (const i of items) {
    const st = status(i, T); if (st === ST.PAID || st === ST.LOST) continue;
    let d = expectedPayDate(i, T), sure = true; if (!d) { const c = expectedClaim(i); if (c) { d = addDays(c, 5); sure = false; } }
    if (d && d > T && d <= addDays(T, 91)) fut.push({ ...i, d, sure });
  }
  const w0 = startOfWeek(addDays(T, 1)), weeks = [];
  for (let k = 0; k < 13; k++) { const s = addDays(w0, 7 * k), e = addDays(s, 6), xs = fut.filter(x => x.d >= s && x.d <= e); weeks.push({ s, e, xs, sum: sum(xs), srcs: [...new Set(xs.map(x => x.source))] }); }
  const nz = weeks.filter(w => w.sum > 0), mean = avg(nz.map(w => w.sum));
  const cand = weeks.map((w, k) => ({ ...w, k })).filter(w => w.srcs.length >= 2 && (w.sum >= mean * 1.3 || w.srcs.length >= 3)).sort((a, b) => b.srcs.length - a.srcs.length || b.sum - a.sum)[0];
  if (!cand) return null;
  let quiet = 0; for (let k = cand.k + 1; k < weeks.length && weeks[k].sum === 0; k++) quiet++;
  const sure = cand.xs.every(x => x.sure);
  return { id: 'prusecik-' + cand.s, cat: 'prusecik', src: '*', when: diffDays(T, cand.s), conf: clamp((sure ? 82 : 62) + (cand.srcs.length >= 3 ? 8 : 0), 0, 95),
    title: 'Týden ' + fmtDateShort(cand.s) + '–' + fmtDateShort(cand.e) + ': potkají se ' + cand.srcs.length + ' zdroje',
    text: cand.srcs.map(sname).join(', ') + ' – dohromady zhruba ' + K(cand.sum) + ' v jednom týdnu.' + (quiet >= 2 ? ' Pak ' + quiet + ' ' + plural(quiet, 'týden', 'týdny', 'týdnů') + ' skoro nic – dobré vědět dopředu.' : ''),
    chart: { label: 'OČEKÁVANÉ PLATBY PO TÝDNECH · DALŠÍCH 13 TÝDNŮ (Kč)', v: weeks.map(w => Math.round(w.sum / 100)), hi: [cand.k] },
    ev: [...cand.xs.slice(0, 4).map(x => (x.title || sname(x.source)) + ' · ' + K(x.amountMinor) + ' · ' + (x.sure ? 'platba ≈ ' : 'po servisu ≈ ') + fmtDateShort(x.d)),
      sure ? 'Datum = pravidlo Portmonky: faktura do 3 dnů od nároku, platba do 3 dnů.' : 'Část je jen očekávaný podklad po plánovaném servisu (≈, ne nárok).'] };
}

// rytmus plateb jednoho zdroje (sloučí platby téhož dne)
export function rhythmOf(items, T, src) {
  const days = [...new Set(paidIn(items, addDays(T, -365), T, src).filter(i => !isHist(i)).map(i => i.paidAt))].sort();
  const gaps = days.slice(1).map((d, k) => diffDays(days[k], d));
  const m = avg(gaps), cv = m ? sd(gaps) / m : 9;
  let silence = null; for (let k = 1; k < days.length; k++) { const g = diffDays(days[k - 1], days[k]); if (!silence || g > silence.days) silence = { from: days[k - 1], to: days[k], days: g }; }
  return { src, days, gaps, mean: Math.round(m), cv, n: days.length, last: days[days.length - 1] || null, silence };
}
function vzorec(items, T) {
  const out = [];
  for (const src of WORK) {
    const r = rhythmOf(items, T, src); if (r.gaps.length < 5 || r.cv > 0.45 || r.mean < 3) continue;
    const next = addDays(r.last, r.mean), late = next < T;
    const vals = weekly(items, T, src), hi = vals.map((v, k) => v > 0 ? k : -1).filter(k => k >= 0);
    out.push({ id: 'vzorec-' + SOURCES[src].key + '-' + r.mean, cat: 'vzorec', src, when: late ? -diffDays(next, T) : diffDays(T, next), conf: Math.round(clamp(95 - r.cv * 90 - Math.max(0, 8 - r.gaps.length) * 3, 40, 90)),
      title: sname(src) + ' platí zhruba každých ' + r.mean + ' dní',
      text: r.n + ' ' + plural(r.n, 'platba', 'platby', 'plateb') + ' za rok, rozestupy ' + Math.min(...r.gaps) + '–' + Math.max(...r.gaps) + ' dní. ' + (late ? 'Podle rytmu už měla přijít další (kolem ' + fmtDateShort(next) + ').' : 'Další by podle rytmu mohla přijít kolem ' + fmtDateShort(next)),
      chart: { label: 'PLATBY ' + sname(src).toUpperCase() + ' PO TÝDNECH · 26 TÝDNŮ (Kč)', v: vals, hi },
      ev: ['Rozestupy: ' + r.gaps.slice(-6).join(', ') + ' dní', 'Kolísání ±' + Math.round(sd(r.gaps)) + ' dní (' + Math.round(r.cv * 100) + ' % průměru)', 'Vzorek ' + r.n + ' plateb' + (r.n < 10 ? ' – zatím krátká řada' : '')] });
  }
  return out;
}
function koncentrace(items, T) {
  const xs = paidIn(items, addDays(T, -365), T).filter(i => i.source !== 'Krypto' && i.source !== 'Hravé dřevo'), tot = sum(xs); if (tot < 2000000) return null;
  const by = WORK.map(s => ({ s, v: sum(xs.filter(i => i.source === s)) })).sort((a, b) => b.v - a.v), top = by[0], pct = Math.round(top.v / tot * 100);
  if (pct < 50) return null;
  const last = (items.filter(i => i.source === top.s && isIso(i.claimDate) && i.claimDate <= T).map(i => i.claimDate).sort().pop()) || null;
  return { id: 'koncentrace-' + SOURCES[top.s].key + '-' + Math.round(pct / 5) * 5, cat: 'vzorec', src: top.s, when: -120, conf: 92,
    title: sname(top.s) + ' nesl ' + pct + ' % tvých příjmů za rok',
    text: 'Z ' + K(tot) + ' za posledních 12 měsíců přišlo ' + K(top.v) + ' od jednoho zdroje. Když takový zdroj zpomalí nebo skončí, je to znát na každém měsíci.',
    chart: { label: 'PODÍL ZDROJŮ ZA 12 MĚSÍCŮ (Kč)', v: by.map(b => Math.round(b.v / 100)), hi: [0], names: by.map(b => sname(b.s)) },
    ev: [...by.filter(b => b.v > 0).map(b => sname(b.s) + ': ' + K(b.v) + ' (' + Math.round(b.v / tot * 100) + ' %)'), last ? 'Poslední nárok ' + sname(top.s) + ': ' + fmtDate(last) : ''].filter(Boolean),
    lab: { tab: 'lektvar', target: Math.round(top.v / 12 / 100000) * 100000 } };
}
function fakturaCeka(items, T) {
  const xs = items.filter(i => status(i, T) === ST.INVOICED && isIso(i.invoicedAt)).map(i => ({ ...i, age: diffDays(i.invoicedAt, T) })).filter(i => i.age >= 10).sort((a, b) => b.age - a.age);
  if (!xs.length) return null; const i = xs[0];
  const typ = items.filter(x => x.source === i.source && isIso(x.invoicedAt) && isIso(x.paidAt)).map(x => diffDays(x.invoicedAt, x.paidAt)).filter(d => d >= 0 && d < 90);
  return { id: 'faktura-' + i.caseId + '-' + i.id, cat: 'nesedi', src: i.source, when: -i.age, conf: 90,
    title: (i.invoiceNo ? 'Faktura ' + i.invoiceNo : i.title) + ' čeká už ' + i.age + ' dní',
    text: 'Vyfakturováno ' + fmtDate(i.invoicedAt) + ', ' + K(i.amountMinor) + '. ' + (typ.length ? sname(i.source) + ' obvykle platí do ' + Math.round(avg(typ)) + ' dní.' : 'Pravidlo Portmonky počítá s platbou do 3 dnů.') + (xs.length > 1 ? ' Čekajících faktur přes 10 dní: ' + xs.length + '.' : ''),
    chart: { label: 'DNY OD FAKTURY · ČEKAJÍCÍ FAKTURY', v: xs.slice(0, 8).map(x => x.age), hi: [0] },
    ev: xs.slice(0, 3).map(x => (x.invoiceNo || x.title) + ' · ' + K(x.amountMinor) + ' · ' + x.age + ' dní'), act: { a: 'open', cid: i.caseId } };
}
function mesicPropad(items, T) {
  const m1 = addMonths(startOfMonth(T), -1), vals = [];
  for (let k = 6; k >= 0; k--) { const s = addMonths(m1, -k); vals.push({ s, v: sum(paidIn(items, addDays(s, -1), endOfMonth(s))) }); }
  const last = vals[6], prev = vals.slice(0, 6).filter(x => x.v > 0), mean = avg(prev.map(x => x.v));
  if (prev.length < 3 || !mean) return null;
  const chart = { label: 'PŘÍJEM PO MĚSÍCÍCH (Kč)', v: vals.map(x => Math.round(x.v / 100)), hi: [6], names: vals.map(x => monShort(x.s)) };
  const ev = ['Průměr předchozích ' + prev.length + ' měsíců: ' + K(mean), MONF[+m1.slice(5, 7) - 1] + ': ' + K(last.v)];
  if (last.v < mean * 0.5) return { id: 'propad-' + m1.slice(0, 7), cat: 'nesedi', src: '*', when: -diffDays(m1, T), conf: 78, title: MONF[+m1.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase()) + ': přišlo jen ' + Math.round(last.v / mean * 100) + ' % obvyklého', text: 'Za ' + MONF[+m1.slice(5, 7) - 1] + ' přišlo ' + K(last.v) + ', běžně to bývá kolem ' + K(mean) + '. Je to výpadek, nebo jen posun plateb do dalšího měsíce?', chart, ev };
  if (last.v > mean * 1.6) return { id: 'rekord-' + m1.slice(0, 7), cat: 'tajemstvi', src: '*', when: -diffDays(m1, T), conf: 85, title: MONF[+m1.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase()) + ' byl o ' + Math.round((last.v / mean - 1) * 100) + ' % silnější než obvykle', text: 'Přišlo ' + K(last.v) + ' proti obvyklým ' + K(mean) + '. Co se sešlo? Stojí za to si to zapamatovat.', chart, ev };
  return null;
}
function domoveoUspesnost(rok, T) {
  const ms = Object.values(rok || {}).filter(m => m && m.obdobi && !m.prubezne && m.obdobi < T.slice(0, 7) && Number(m.schuzky) > 0).sort((a, b) => a.obdobi.localeCompare(b.obdobi));
  if (ms.length < 3) return null;
  const last = ms[ms.length - 1], prev = ms.slice(-7, -1), mean = avg(prev.map(m => Number(m.uspesnostPct) || 0)), d = (Number(last.uspesnostPct) || 0) - mean;
  if (Math.abs(d) < 12) return null;
  const mon = MONF[+last.obdobi.slice(5, 7) - 1];
  const chart = { label: 'ÚSPĚŠNOST NABÍDEK DOMOVEO PO MĚSÍCÍCH (%)', v: ms.slice(-7).map(m => Number(m.uspesnostPct) || 0), hi: [Math.min(6, ms.length - 1)], names: ms.slice(-7).map(m => monShort(m.obdobi + '-01')) };
  const ev = ['Průměr ' + prev.length + ' předchozích měsíců: ' + Math.round(mean) + ' %', mon + ': ' + last.uspesnostPct + ' % z ' + last.schuzky + ' schůzek', 'Data: roční přehled Domovea (uzavřené měsíce)'];
  return d < 0 ? { id: 'dmusp-' + last.obdobi, cat: 'nesedi', src: 'Domoveo.cz', when: -diffDays(last.obdobi + '-01', T), conf: 75, title: 'Domoveo ' + mon + ': úspěšnost ' + last.uspesnostPct + ' % místo obvyklých ' + Math.round(mean) + ' %', text: 'Propad o ' + Math.round(-d) + ' procentních bodů. Byly to jiné typy klientů, jiná lokalita, nebo jen smůla?', chart, ev }
    : { id: 'dmusp-' + last.obdobi, cat: 'tajemstvi', src: 'Domoveo.cz', when: -diffDays(last.obdobi + '-01', T), conf: 75, title: 'Domoveo ' + mon + ': úspěšnost vyskočila na ' + last.uspesnostPct + ' %', text: 'O ' + Math.round(d) + ' bodů nad průměrem. Co bylo ten měsíc jinak? Tohle se vyplatí opakovat.', chart, ev };
}
function prodleva(items, T) {
  const xs = items.filter(i => (i.source === 'GOORN' || i.source === 'Pro-Factor') && isIso(i.claimDate) && isIso(i.invoicedAt) && i.claimDate > addDays(T, -365) && !isHist(i) && !i.blockingCondition)
    .map(i => ({ ...i, lag: diffDays(i.claimDate, i.invoicedAt) })).filter(i => i.lag >= 0 && i.lag < 120);
  if (xs.length < 4) return null;
  const lag = avg(xs.map(x => x.lag)); if (lag < 3) return null;
  const slow = xs.filter(x => x.lag >= 7).sort((a, b) => b.lag - a.lag), money = sum(xs);
  return { id: 'prodleva-' + Math.round(lag), cat: 'cokdyby', src: xs.filter(x => x.source === 'GOORN').length >= xs.length / 2 ? 'GOORN' : 'Pro-Factor', when: -30, conf: 70,
    title: 'Faktura v den nároku = peníze o ' + Math.round(lag) + ' ' + plural(Math.round(lag), 'den', 'dny', 'dní') + ' dřív',
    text: 'Za poslední rok jsi fakturoval v průměru ' + Math.round(lag) + ' dní po vzniku nároku. Peníze se tím nezvětší – jen by ' + K(money) + ' přišlo dřív. Stačí fakturovat hned po montáži.',
    chart: { label: 'DNY OD NÁROKU DO FAKTURY (posledních ' + Math.min(12, xs.length) + ')', v: xs.slice(-12).map(x => x.lag), hi: xs.slice(-12).map((x, k) => x.lag >= 7 ? k : -1).filter(k => k >= 0) },
    ev: [xs.length + ' faktur GOORN a Pro-Factor za rok, průměr ' + Math.round(lag) + ' dní', ...slow.slice(0, 2).map(x => x.title + ': ' + x.lag + ' dní'), 'Splatnost: faktura → platba ≈ 3 dny'] };
}
function dnyTydne(cases, T) {
  const out = [];
  for (const [src, what] of [['GOORN', 'montážní'], ['Domoveo.cz', 'podpisový']]) {
    const ds = cases.filter(c => c.source === src && c.kind !== 'bonus' && !String(c.id).startsWith('hist_') && isIso(c.triggerDate) && c.triggerDate > addDays(T, -365) && c.triggerDate <= T).map(c => dow(c.triggerDate));
    if (ds.length < 8) continue;
    const cnt = [0, 0, 0, 0, 0, 0, 0]; ds.forEach(d => cnt[d]++);
    const top = cnt.indexOf(Math.max(...cnt)); if (cnt[top] < Math.max(3, ds.length * 0.33)) continue;
    out.push({ id: 'den-' + SOURCES[src].key + '-' + top, cat: 'tajemstvi', src, when: -60, conf: Math.round(clamp(25 + ds.length * 2.5, 30, 85)),
      title: DNL[top].replace(/^./, c => c.toUpperCase()) + ' je tvůj ' + what + ' den',
      text: cnt[top] + ' z ' + ds.length + ' ' + (src === 'GOORN' ? 'montáží' : 'podpisů') + ' za rok padlo na ' + DNL[top] + '. Může to být náhoda, nebo rytmus týdne – a ten se dá využít při plánování.',
      chart: { label: (src === 'GOORN' ? 'MONTÁŽE' : 'PODPISY') + ' PODLE DNE V TÝDNU', v: cnt, hi: [top], names: DNS },
      ev: [DNS.map((d, k) => d + ' ' + cnt[k]).join(' · '), 'Vzorek ' + ds.length + (ds.length < 15 ? ' – nízká jistota, sleduju dál' : '')] });
  }
  return out;
}
function kryptoZraje(krOpen, T) {
  return (krOpen || []).filter(l => !l.ripe && l.daysLeft <= 90).sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 2).map(l => ({
    id: 'krypto-' + l.id, cat: 'otazka', src: 'Krypto', when: l.daysLeft, conf: 100,
    title: 'Dávka ' + l.coin + ' z ' + (+l.date.slice(5, 7)) + '/' + l.date.slice(0, 4) + ' bude bez daně za ' + l.daysLeft + ' ' + plural(l.daysLeft, 'den', 'dny', 'dní'),
    text: 'Od ' + fmtDate(l.freeFrom) + ' ji můžeš prodat bez daně z příjmu (časový test 3 roky). Máš už rozmyšlenou cenu, za kterou bys prodal?',
    chart: { label: 'DRŽBA DÁVKY · % ZE 3 LET', v: [0, 25, 50, 75, l.progress], hi: [4] },
    ev: ['Nákup ' + fmtDate(l.date) + (l.where ? ' · ' + l.where : ''), 'Zbývá ' + l.left.toLocaleString('cs-CZ', { maximumFractionDigits: 8 }) + ' ' + l.coin, 'Appka je pomocník, ne daňové poradenství'], act: { a: 'tab', t: 'krypto' } }));
}
function goornDruhe(items, cases, T) {
  const byId = new Map(cases.map(c => [c.id, c]));
  const xs = items.filter(i => i.source === 'GOORN' && !i.lostAt && !i.paidAt && i.blockingCondition && !i.conditionSatisfiedDate)
    .map(i => { const c = byId.get(i.caseId); return { ...i, age: c && isIso(c.triggerDate) ? diffDays(c.triggerDate, T) : 0 }; }).filter(i => i.age >= 300).sort((a, b) => b.age - a.age);
  if (!xs.length) return null;
  const mo = Math.floor(xs[0].age / 30.4);
  return { id: 'goorn2-' + xs.length + '-' + xs[0].caseId, cat: 'otazka', src: 'GOORN', when: -xs[0].age, conf: 80,
    title: xs.length === 1 ? '2. část u ' + xs[0].title + ' čeká už ' + mo + ' měsíců' : xs.length + ' druhé části GOORN čekají přes 10 měsíců',
    text: 'Dohromady ' + K(sum(xs)) + '. Obvykle se podmínka splní zhruba do 10 měsíců – nestojí za to se u GOORN připomenout?',
    chart: { label: 'MĚSÍCE OD MONTÁŽE · ČEKAJÍCÍ 2. ČÁSTI', v: xs.slice(0, 8).map(x => Math.floor(x.age / 30.4)), hi: [0] },
    ev: xs.slice(0, 4).map(x => x.title + ' · ' + Math.floor(x.age / 30.4) + ' měs. · ' + K(x.amountMinor)), act: { a: 'open', cid: xs[0].caseId } };
}
function nejlepsiMesic(items, T) {
  const m0 = startOfMonth(T), vals = [];
  for (let k = 12; k >= 1; k--) { const s = addMonths(m0, -k); vals.push({ s, v: sum(paidIn(items, addDays(s, -1), endOfMonth(s))) }); }
  const nz = vals.filter(x => x.v > 0); if (nz.length < 4) return null;
  const best = vals.reduce((a, b) => b.v > a.v ? b : a), mean = avg(vals.map(x => x.v)); if (best.v < mean * 1.3) return null;
  const top = paidIn(items, addDays(best.s, -1), endOfMonth(best.s)).sort((a, b) => b.amountMinor - a.amountMinor).slice(0, 3);
  const mon = MONF[+best.s.slice(5, 7) - 1];
  return { id: 'best-' + best.s.slice(0, 7), cat: 'experiment', src: '*', when: -diffDays(best.s, T), conf: 35,
    title: 'Kdyby každý měsíc byl jako ' + mon + ' ' + best.s.slice(0, 4) + '…',
    text: '…rok by dal ' + K(best.v * 12) + ' místo ' + K(mean * 12) + '. Co by muselo platit, aby se to opakovalo? Jen hra – nic se tím nepredikuje.',
    chart: { label: 'POSLEDNÍCH 12 MĚSÍCŮ (Kč)', v: vals.map(x => Math.round(x.v / 100)), hi: [vals.indexOf(best)], names: vals.map(x => monShort(x.s)) },
    ev: [mon + ': ' + K(best.v) + ' · průměr ' + K(mean), ...top.map(i => (i.title || sname(i.source)) + ' · ' + K(i.amountMinor))] };
}
function domoveoCil(b) {
  if (!b.hasDm || b.dmU >= 60) return null;
  const R = realParams(b), now = dmMonthMinor(b, R), tgt = dmMonthMinor(b, { ...R, dmU: 60 }), extra = tgt - now; if (extra < 100000) return null;
  return { id: 'dmcil-' + b.dmU, cat: 'cokdyby', src: 'Domoveo.cz', when: 30, conf: 60,
    title: 'Kdyby úspěšnost Domovea byla 60 %…', text: '…při dnešním tempu ' + String(b.dmS).replace('.', ',') + ' schůzek týdně by to bylo zhruba o ' + K(extra) + ' měsíčně víc (dnes ' + b.dmU + ' %).',
    chart: { label: 'MARŽE DOMOVEO ZA MĚSÍC · DNES vs. 60 % (Kč)', v: [Math.round(now / 100), Math.round(tgt / 100)], hi: [1], names: ['dnes', '60 %'] },
    ev: ['Průměrná marže na podpis ≈ ' + K(provizeNaPodpis(b, R)) + ' (tržba ' + K(b.trzba) + ' s DPH)', 'Odměna za schůzku ' + K(b.sazba), ...b.notes.filter(n => /^(Domoveo|úspěšnost)/.test(n))], lab: { tab: 'stul', p: { dmU: 60 } } };
}

/* ---------- všechny stopy ---------- */
// ctx: { items (se stavem), cases, rok, mesic, krOpen (KR.summary().open), today }
export function discover(ctx) {
  const T = ctx.today, items = ctx.items || [], cases = ctx.cases || [], b = baseline(ctx);
  const all = [prusecik(items, T), ...vzorec(items, T), koncentrace(items, T), fakturaCeka(items, T), mesicPropad(items, T), domoveoUspesnost(ctx.rok, T), prodleva(items, T), ...dnyTydne(cases, T), ...kryptoZraje(ctx.krOpen, T), goornDruhe(items, cases, T), nejlepsiMesic(items, T), domoveoCil(b)].filter(Boolean);
  return all.map(o => ({ ...o, ring: ringOf(o.when), future: o.when > 0 }));
}
export function ringOf(days) { const a = Math.abs(days); return a <= 7 ? 1 : a <= 31 ? 2 : a <= 92 ? 3 : 4; }
// pořadí: zpětná vazba (ztišené kategorie dolů), jistota, blízkost v čase
export function rank(list, fb = {}) {
  // fb[id] = 'ok|kategorie' nebo 'no|kategorie'
  const catNo = {}; for (const v of Object.values(fb)) { const [k, c] = String(v).split('|'); if (k === 'no' && c) catNo[c] = (catNo[c] || 0) + 1; }
  return list.filter(o => !String(fb[o.id] || '').startsWith('no')).map(o => ({ ...o, score: o.conf - (catNo[o.cat] || 0) * 12 - Math.min(40, Math.abs(o.when) / 6) + (String(fb[o.id] || '').startsWith('ok') ? 5 : 0) }))
    .sort((a, b) => b.score - a.score);
}
// pozice na radaru (0–100 % plochy), výseč podle zdroje, kruh podle vzdálenosti v čase
export function place(list) {
  const used = {};
  return list.map(o => {
    const base = SECTOR[o.src] ?? SECTOR['*'], k = used[o.src + o.ring] = (used[o.src + o.ring] || 0) + 1;
    const ang = base + ((k % 2 ? 1 : -1) * Math.ceil((k - 1) / 2)) * 16, r = [0, 0.2, 0.42, 0.63, 0.82][o.ring] * 50 - (k > 2 ? 3 : 0);
    const a = ang * Math.PI / 180;
    return { ...o, ang: ((ang % 360) + 360) % 360, x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) };
  });
}

/* ---------- Rytmus peněz: rok jako hodiny ---------- */
export const RING_SRC = ['Domoveo.cz', 'GOORN', 'Krypto', 'Pro-Factor', 'Grafika'];
// krLots: nákupy krypta (config/krypto.lots) – vklad se v hodinách bere jako platba (Myrda 10. 12. 2026)
export function rhythmClock(items, T, krLots = []) {
  const from = addDays(T, -365), xs = paidIn(items, from, T).filter(i => RING_SRC.includes(i.source))
    .concat((krLots || []).filter(l => isIso(l.date) && l.date > from && l.date <= T && Number(l.costMinor) > 0).map(l => ({ source: 'Krypto', paidAt: l.date, amountMinor: Number(l.costMinor), vklad: true })));
  const doy = d => (Date.parse(d + 'T00:00:00Z') - Date.parse(d.slice(0, 4) + '-01-01T00:00:00Z')) / 864e5;
  const yLen = y => (y % 4 === 0 ? 366 : 365);
  const byDay = {}; for (const i of xs) { const k = i.source + '|' + i.paidAt + (i.vklad ? '|v' : ''); (byDay[k] = byDay[k] || { src: i.source, d: i.paidAt, a: 0, n: 0, vklad: !!i.vklad }); byDay[k].a += i.amountMinor; byDay[k].n++; }
  const dots = Object.values(byDay).map(p => ({ ...p, f: doy(p.d) / yLen(+p.d.slice(0, 4)), old: p.d.slice(0, 4) < T.slice(0, 4) }));
  const srcs = RING_SRC.filter(s => dots.some(d => d.src === s)).map(s => {
    const r = rhythmOf(items, T, s), ds = dots.filter(d => d.src === s), mon = {}, vk = ds.filter(d => d.vklad);
    for (const d of ds) { const m = d.d.slice(0, 7); mon[m] = (mon[m] || 0) + d.a; }
    const best = Object.entries(mon).sort((a, b) => b[1] - a[1])[0];
    return { src: s, total: ds.reduce((a, d) => a + d.a, 0), count: ds.reduce((a, d) => a + d.n, 0), mean: r.mean, cv: r.cv, silence: r.silence, best: best ? { m: best[0], v: best[1] } : null, vklady: { n: vk.length, a: vk.reduce((x, d) => x + d.a, 0) } };
  });
  return { today: T, hand: doy(T) / yLen(+T.slice(0, 4)), dots, srcs, total: dots.reduce((a, d) => a + d.a, 0) };
}
export function rhythmNote(s) {
  if (!s) return '';
  const parts = [sname(s.src) + ': ' + s.count + ' ' + plural(s.count, 'platba', 'platby', 'plateb') + ' za 12 měsíců, ' + K(s.total) + '.' + (s.vklady && s.vklady.n ? ' Z toho ' + s.vklady.n + ' ' + plural(s.vklady.n, 'vklad', 'vklady', 'vkladů') + ' do krypta (' + K(s.vklady.a) + ').' : '')];
  if (s.mean) parts.push(s.cv <= 0.45 ? 'Tiká pravidelně – zhruba každých ' + s.mean + ' dní.' : 'Rytmus je nepravidelný (průměrně po ' + s.mean + ' dnech, ale hodně kolísá).');
  if (s.silence && s.silence.days >= 20) parts.push('Nejdelší ticho: ' + s.silence.days + ' dní (' + fmtDateShort(s.silence.from) + ' – ' + fmtDateShort(s.silence.to) + ').');
  if (s.best) parts.push('Nejsilnější měsíc: ' + MONF[+s.best.m.slice(5, 7) - 1] + ' ' + s.best.m.slice(0, 4) + ' (' + K(s.best.v) + ').');
  return parts.join(' ');
}

/* ---------- Hádanka dne (odpověď = fakt z dat, ne odhad) ---------- */
export function riddle(items, T) {
  const m1 = addMonths(startOfMonth(T), -1), Q = [];
  const prevM = sum(paidIn(items, addDays(m1, -1), endOfMonth(m1)));
  if (prevM > 0) Q.push({ k: 'prevm', q: 'Kolik ti přišlo za ' + MONF[+m1.slice(5, 7) - 1] + ' ' + m1.slice(0, 4) + ' ze všech zdrojů dohromady?', a: prevM, how: 'součet skutečných plateb s datem platby v ' + MONL[+m1.slice(5, 7) - 1] });
  const ytd = sum(paidIn(items, addDays(T.slice(0, 4) + '-01-01', -1), T));
  if (ytd > 0 && T.slice(5, 7) !== '01') Q.push({ k: 'ytd', q: 'Kolik ti letos od 1. ledna přišlo celkem?', a: ytd, how: 'součet všech plateb od 1. 1. ' + T.slice(0, 4) });
  const go90 = sum(paidIn(items, addDays(T, -90), T, 'GOORN'));
  if (go90 > 0) Q.push({ k: 'go90', q: 'Kolik ti poslal GOORN za posledních 90 dní?', a: go90, how: 'platby GOORN za posledních 90 dní do dneška' });
  const vals = []; for (let k = 12; k >= 1; k--) { const s = addMonths(startOfMonth(T), -k); vals.push(sum(paidIn(items, addDays(s, -1), endOfMonth(s)))); }
  const best = Math.max(...vals); if (best > 0) Q.push({ k: 'best', q: 'Kolik dal tvůj nejlepší měsíc za posledních 12 měsíců?', a: best, how: 'nejvyšší měsíční součet plateb za 12 uzavřených měsíců' });
  const way = sum(items.filter(i => { const s = status(i, T); return s === ST.READY || s === ST.INVOICED; }));
  if (way > 0) Q.push({ k: 'way', q: 'Kolik teď leží „lze fakturovat“ a „na cestě“ dohromady?', a: way, how: 'splátky ve stavu Lze fakturovat + Vyfakturováno k dnešku' });
  if (!Q.length) return null;
  const day = Math.floor(Date.parse(T + 'T00:00:00Z') / 864e5), q = Q[day % Q.length];
  const nice = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];
  const maxKc = nice.find(n => n >= q.a / 100 * 2.2) || Math.ceil(q.a / 100 * 2.2 / 100000) * 100000;
  return { id: T + '|' + q.k, q: q.q, answerMinor: q.a, how: q.how, maxKc, stepKc: maxKc >= 100000 ? 1000 : maxKc >= 20000 ? 500 : 100 };
}
export function judge(guessMinor, answerMinor) { const d = answerMinor ? Math.abs(guessMinor - answerMinor) / answerMinor : 1; return { diffPct: Math.round(d * 100), hit: d <= 0.1, close: d <= 0.25 }; }

/* ---------- Album objevů ---------- */
// karty se odemykají trvale (datum v config/objevy.album); podmínky deterministické
export const ALBUM = [
  { id: 'c-prusecik', name: 'Průsečík', elf: 'prusecik', rarity: 'vzácná', cond: 'Objevitel najde týden, kdy se potkají aspoň dva zdroje.', test: s => !!s.cats.prusecik },
  { id: 'c-vzorec', name: 'Vzorec', elf: 'vzorec', rarity: 'běžná', cond: 'První rytmus nebo vzorec v tvých platbách.', test: s => !!s.cats.vzorec },
  { id: 'c-nesedi', name: 'Nesedí', elf: 'nesedi', rarity: 'běžná', cond: 'První věc, která nesedí.', test: s => !!s.cats.nesedi },
  { id: 'c-cokdyby', name: 'Co kdyby', elf: 'napad', rarity: 'běžná', cond: 'První nápad „co kdyby“.', test: s => !!s.cats.cokdyby },
  { id: 'c-tajemstvi', name: 'Tajemství', elf: 'tajemstvi', rarity: 'vzácná', cond: 'První malé tajemství (den v týdnu, rekordní měsíc…).', test: s => !!s.cats.tajemstvi },
  { id: 'c-otazka', name: 'Otázka', elf: 'otazka', rarity: 'běžná', cond: 'První otázka od Skřítka.', test: s => !!s.cats.otazka },
  { id: 'c-experiment', name: 'Experiment', elf: 'laborator', rarity: 'běžná', cond: 'První myšlenkový experiment.', test: s => !!s.cats.experiment },
  { id: 'sedi5', name: 'Stopař', elf: 'hura', rarity: 'vzácná', cond: 'Potvrď „Sedí“ u pěti stop.', test: s => Object.values(s.fb).filter(v => String(v).startsWith('ok')).length >= 5 },
  { id: 'hadanka3', name: 'Hádankář', elf: 'cas', rarity: 'legendární', cond: 'Tři trefy v Hádance dne za sebou (±10 %).', test: s => (s.streak.n || 0) >= 3 },
  { id: 'lab3', name: 'Laborant', elf: 'pracuje', rarity: 'vzácná', cond: 'Ulož v Laboratoři tři vzorky.', test: s => (s.labSaved || 0) >= 3 },
  { id: 'prusecik3', name: 'Trojitý průsečík', elf: 'prusecik', rarity: 'legendární', cond: 'Týden, kdy se potkají tři zdroje najednou.', test: s => !!s.triple },
  { id: 'tajna', name: 'Tajná karta', elf: 'klid', rarity: 'legendární', cond: 'Tajemství. Skřítek podmínku neprozradí.', secret: true, test: s => (s.visits || 0) >= 30 }
];
// nový stav po návštěvě: zapíše první viděné stopy a kategorie, návštěvy, odemčené karty. Vrací null, když se nic nezměnilo.
export function visit(state, objevy, T) {
  const s = normState(state), next = JSON.parse(JSON.stringify(s)); let ch = false;
  for (const o of objevy) { if (!next.seen[o.id]) { next.seen[o.id] = T; ch = true; } if (!next.cats[o.cat]) { next.cats[o.cat] = T; ch = true; } if (o.cat === 'prusecik' && /potkají se 3|potkají se [4-9]/.test(o.title) && !next.triple) { next.triple = T; ch = true; } }
  if (next.lastVisit !== T) { next.lastVisit = T; next.visits = (next.visits || 0) + 1; ch = true; }
  for (const c of ALBUM) if (!next.album[c.id] && c.test(next)) { next.album[c.id] = T; ch = true; }
  // „viděno“ drží jen posledních 200 stop
  const ids = Object.keys(next.seen); if (ids.length > 200) { ids.sort((a, b) => next.seen[a].localeCompare(next.seen[b])).slice(0, ids.length - 200).forEach(k => delete next.seen[k]); ch = true; }
  return ch ? next : null;
}
export function normState(x) {
  const s = x || {};
  return { fb: s.fb || {}, seen: s.seen || {}, cats: s.cats || {}, album: s.album || {}, streak: s.streak || { n: 0, last: null }, hadanka: s.hadanka || null, labSaved: s.labSaved || 0, vzorky: s.vzorky || [], visits: s.visits || 0, lastVisit: s.lastVisit || null, triple: s.triple || null, hits: s.hits || 0, plan: s.plan || null };
}
export function unlockAlbum(state, T) { const s = normState(state); let ch = false; for (const c of ALBUM) if (!s.album[c.id] && c.test(s)) { s.album[c.id] = T; ch = true; } return { state: s, changed: ch }; }
// zápis hádanky: série = po sobě jdoucí dny s trefou
export function answerRiddle(state, r, guessMinor, T) {
  const s = normState(state), j = judge(guessMinor, r.answerMinor);
  const yesterday = addDays(T, -1), cont = s.streak && s.streak.last === yesterday;
  const streak = j.hit ? { n: cont ? (s.streak.n || 0) + 1 : 1, last: T } : { n: 0, last: T };
  const next = { ...s, hadanka: { id: r.id, date: T, guessMinor, answerMinor: r.answerMinor, hit: j.hit, diffPct: j.diffPct }, streak, hits: (s.hits || 0) + (j.hit ? 1 : 0) };
  return unlockAlbum(next, T).state;
}
