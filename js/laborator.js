// Laboratoř „Co kdyby…“ – scénáře nad skutečnými daty. Čisté funkce, žádný DOM ani zápis.
// Pravidlo (07 MASTER §16, TECH §16): scénář NIKDY nepíše do reality. Realita = tytéž výpočty s výchozími parametry.
// Částky v haléřích, data 'RRRR-MM-DD'. Pro-Factor skončil (11/2026): do budoucnosti jen jeho už známé splátky.
import { addDays, diffDays, isIso, startOfMonth, addMonths, endOfMonth, status, expectedPayDate, expectedClaim, ST, GOORN_PART1_MINOR, monShort } from './core.js?v=8.32';

export const WEEKS_PER_MONTH = 4.33;
const DM = 'Domoveo.cz', GO = 'GOORN';
const avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;

/* ---------- výchozí sazby ze skutečných dat ---------- */
// ctx: { cases, items (se stavem), rok (users.domoveoMesice), mesic (users.domoveoMesic), today }
export function baseline(ctx) {
  const T = ctx.today, cases = ctx.cases || [], items = ctx.items || [], notes = [];
  // GOORN: montáže = 1. části s datem nároku (instalace); historické importy k 31. 12. se nepočítají
  const goFirst = items.filter(i => i.source === GO && /1\. část/.test(i.label || '') && isIso(i.claimDate) && !String(i.caseId).startsWith('hist_'));
  const in26 = goFirst.filter(i => i.claimDate > addDays(T, -182) && i.claimDate <= T);
  let goW = in26.length / 26, goMax = 0;
  for (let k = 0; k < 52; k++) { const e = addDays(T, -7 * k), s = addDays(e, -27); const n = goFirst.filter(i => i.claimDate >= s && i.claimDate <= e).length; goMax = Math.max(goMax, n / 4); }
  if (!(goW > 0)) { goW = 0.5; notes.push('GOORN: málo dat, tempo 0,5 montáže týdně je předpoklad'); } else notes.push('GOORN: ' + in26.length + ' montáží za posledních 26 týdnů');
  const delays = goFirst.filter(i => isIso(i.invoicedAt) && i.claimDate > addDays(T, -365)).map(i => diffDays(i.claimDate, i.invoicedAt)).filter(d => d >= 0 && d < 120);
  const delay = delays.length ? Math.round(avg(delays)) : 3;
  const pays = items.filter(i => isIso(i.invoicedAt) && isIso(i.paidAt) && i.paidAt > addDays(T, -365)).map(i => diffDays(i.invoicedAt, i.paidAt)).filter(d => d >= 0 && d < 90);
  const payDelay = pays.length ? Math.max(1, Math.round(avg(pays))) : 3;
  // Domoveo: uzavřené měsíce z ročního přehledu (schůzky, úspěšnost, marže)
  const sazba = Math.round(((ctx.mesic && ctx.mesic.schuzkySazba) || 150) * 100);
  const months = Object.values(ctx.rok || {}).filter(m => m && m.obdobi && !m.prubezne && m.obdobi < T.slice(0, 7)).sort((a, b) => a.obdobi.localeCompare(b.obdobi)).slice(-6);
  let dmS, dmU, dmV, hasDm = false, dmSMax = 0, dmUMax = 0;
  const use = months.filter(m => Number(m.schuzky) > 0);
  if (use.length) {
    hasDm = true;
    const last = use.slice(-3), sch = last.reduce((a, m) => a + Number(m.schuzky), 0), M = last.reduce((a, m) => a + (Number(m.marzeMinor) || 0), 0);
    const won = last.reduce((a, m) => a + Number(m.schuzky) * (Number(m.uspesnostPct) || 0) / 100, 0);
    dmS = sch / last.length / WEEKS_PER_MONTH; dmU = sch ? won / sch * 100 : 35;
    dmV = won > 0 ? Math.max(50000, (M - sch * sazba) / won) : 400000;
    dmSMax = Math.max(...use.map(m => Number(m.schuzky) / WEEKS_PER_MONTH)); dmUMax = Math.max(...use.map(m => Number(m.uspesnostPct) || 0));
    notes.push('Domoveo: průměr ' + last.length + ' uzavřených ' + (last.length === 1 ? 'měsíce' : 'měsíců') + ' (schůzky, úspěšnost, marže)');
  } else {
    const dmCases = cases.filter(c => c.source === DM && c.kind !== 'bonus' && c.triggerDate > addDays(T, -60) && c.triggerDate <= T);
    const amt = dmCases.map(c => (c.installments || []).reduce((a, i) => a + (Number(i.amountMinor) || 0), 0));
    dmU = 35; dmV = amt.length ? avg(amt) : 400000; dmS = Math.max(1, dmCases.length / 2 / (dmU / 100) / WEEKS_PER_MONTH);
    dmSMax = dmS; dmUMax = dmU; hasDm = dmCases.length > 0;
    notes.push('Domoveo: zatím bez uzavřených měsíců – úspěšnost 35 % je předpoklad');
  }
  return { today: T, goW: r1(goW), goMax: r1(Math.max(goMax, goW)), delay, payDelay, dmS: r1(dmS), dmU: Math.round(dmU), dmV: Math.round(dmV), sazba, dmSMax: r1(Math.max(dmSMax, dmS)), dmUMax: Math.round(Math.max(dmUMax, dmU)), hasDm, notes };
}

/* ---------- známé budoucí platby (co už je v datech) ---------- */
// Jisté: očekávané datum platby podle pravidla Portmonky. Domoveo „duch“: plánovaný servis → podklad → +5 dní.
export function known(items, T, horizonDays = 400) {
  const out = [];
  for (const i of items) {
    const st = status(i, T); if (st === ST.PAID || st === ST.LOST) continue;
    let d = expectedPayDate(i, T), ghost = false;
    if (!d) { const c = expectedClaim(i); if (c) { d = addDays(c, 5); ghost = true; } }
    if (!d) continue;
    const dd = diffDays(T, d); if (dd < 0 || dd > horizonDays) continue;
    out.push({ d: dd, a: Number(i.amountMinor) || 0, src: i.source, t: i.title || '', ghost });
  }
  return out.sort((a, b) => a.d - b.d);
}

/* ---------- jeden scénář: 6 kalendářních měsíců od tohoto ---------- */
// p: { shift (dny, posun všech plateb), goW (montáže/týden), delay (montáž → faktura, dny), dmS (schůzky/týden), dmU (%) }
export const MONTHS = 6;
export function monthStarts(T, n = MONTHS) { const m0 = startOfMonth(T); return Array.from({ length: n }, (_, k) => addMonths(m0, k)); }
export function dmMonthMinor(b, dmS, dmU) { return Math.round(dmS * WEEKS_PER_MONTH * (b.sazba + dmU / 100 * b.dmV)); }
export function sim(p, b, kn, T, n = MONTHS) {
  const starts = monthStarts(T, n), end = addDays(addMonths(starts[0], n), -1), horizon = diffDays(T, end), ev = [];
  for (const k of kn) { const d = k.d + p.shift; if (d >= 0 && d <= horizon) ev.push({ d, a: k.a, src: k.src, gen: false, ghost: k.ghost }); }
  // nové montáže GOORN od příštího týdne; 2. část (2 530 Kč) přijde až za ~10 měsíců, mimo okno
  if (p.goW > 0) { const step = 7 / p.goW; for (let t = 7; t <= horizon; t += step) { const d = Math.round(t + p.delay + b.payDelay + p.shift); if (d >= 0 && d <= horizon) ev.push({ d, a: GOORN_PART1_MINOR, src: GO, gen: true }); } }
  // Domoveo: marže měsíce m se platí kolem 16. dne měsíce m+1 (podklad 11.); běžný měsíc jen zbývající část
  const dmFull = dmMonthMinor(b, p.dmS, p.dmU);
  for (let m = 0; m < n; m++) {
    const ms = starts[m], frac = m === 0 ? (diffDays(T, endOfMonth(ms)) + 1) / (diffDays(ms, endOfMonth(ms)) + 1) : 1;
    const a = Math.round(dmFull * frac), d = diffDays(T, addDays(addMonths(ms, 1), 15)) + p.shift;
    if (a > 0 && d >= 0 && d <= horizon) ev.push({ d, a, src: DM, gen: true });
  }
  ev.sort((x, y) => x.d - y.d);
  const months = starts.map(s => ({ start: s, label: monShort(s), sum: 0 }));
  for (const e of ev) { const iso = addDays(T, e.d); const k = months.findIndex((m, j) => iso >= m.start && (j === n - 1 || iso < months[j + 1].start)); if (k >= 0) months[k].sum += e.a; }
  return { ev, months, tot: months.reduce((a, m) => a + m.sum, 0), horizon };
}
export const daysTo = (T, iso) => diffDays(T, iso);
export function realParams(b) { return { shift: 0, goW: b.goW, delay: b.delay, dmS: b.dmS, dmU: b.dmU }; }
export function recipes(b) {
  const R = realParams(b);
  return [
    { id: 'real', name: 'Realita', p: R },
    { id: 'bad', name: 'Zlý měsíc', p: { ...R, dmU: Math.max(0, Math.round(b.dmU / 2)), goW: r1(b.goW / 2), shift: 7 } },
    { id: 'turbo', name: 'Turbo GOORN', p: { ...R, goW: r1(Math.max(b.goW * 2, b.goMax)) } },
    { id: 'fast', name: 'Rychlá faktura', p: { ...R, delay: 0 } },
    { id: 'chimera', name: 'Chiméra – všichni podepíší', p: { ...R, dmU: 100 } }
  ];
}

/* ---------- Mlha budoucnosti: 120 možných roků ---------- */
export function rng(seed) { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function poisson(lam, r) { if (lam <= 0) return 0; if (lam > 30) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss(r))); const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
function gauss(r) { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / 0.7071; }
// Vrací kumulativní příjem po měsících (index 0 = začátek běžného měsíce) pro n cest. Známé platby jsou ve všech cestách stejné.
export function fog(b, kn, T, seed = 1, n = 120, months = 12) {
  const starts = monthStarts(T, months), r = rng(seed * 7919 + 13), base = new Array(months).fill(0);
  for (const k of kn) { const iso = addDays(T, k.d); const m = starts.findIndex((s, j) => iso >= s && (j === months - 1 || iso < starts[j + 1])); if (m >= 0) base[m] += k.a; }
  const paths = [];
  for (let p = 0; p < n; p++) {
    const skill = gauss(r) * 0.12, row = [0], add = base.slice();
    for (let m = 0; m < months; m++) {
      const frac = m === 0 ? (diffDays(T, endOfMonth(starts[0])) + 1) / (diffDays(starts[0], endOfMonth(starts[0])) + 1) : 1;
      const go = poisson(Math.max(0, b.goW * (1 + skill * 2)) * WEEKS_PER_MONTH * frac, r) * GOORN_PART1_MINOR;
      const sch = Math.max(0, b.dmS * WEEKS_PER_MONTH * frac * (1 + gauss(r) * 0.2 + skill));
      const u = clamp(b.dmU + gauss(r) * 8 + skill * 40, 0, 95);
      const dm = b.hasDm ? Math.round(sch * (b.sazba + u / 100 * b.dmV)) : 0;
      add[m] += go; if (m + 1 < months) add[m + 1] += dm;
      row.push(row[m] + add[m]);
    }
    paths.push(row);
  }
  return { starts, paths };
}
export function quantile(paths, m, q) { const v = paths.map(r => r[m]).sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.max(0, Math.floor(q * v.length)))]; }
export function probAtLeast(paths, m, minor) { return Math.round(paths.filter(r => r[m] >= minor).length / paths.length * 100); }

/* ---------- Zpětný lektvar: co je potřeba na měsíční cíl ---------- */
export function reverse(target, b) {
  const G = WEEKS_PER_MONTH * GOORN_PART1_MINOR;          // 1 montáž týdně = tolik měsíčně (jen 1. část)
  const D = WEEKS_PER_MONTH * (b.sazba + b.dmU / 100 * b.dmV); // 1 schůzka týdně při dnešní úspěšnosti
  const now = b.goW * G + (b.hasDm ? b.dmS * D : 0);
  const mk = (id, name, goW, dmS) => {
    const ratio = Math.max(goW > 0 ? goW / Math.max(b.goMax, 0.1) : 0, dmS > 0 ? dmS / Math.max(b.dmSMax, 0.1) : 0);
    const verdict = ratio <= 0.8 ? 'ok' : ratio <= 1.1 ? 'edge' : 'scifi';
    return { id, name, goW: r1(goW), dmS: r1(dmS), podpisy: r1(dmS * WEEKS_PER_MONTH * b.dmU / 100), ratio: Math.round(ratio * 100) / 100, verdict };
  };
  const out = [mk('go', 'Jen GOORN', target / G, 0)];
  if (b.hasDm) out.push(mk('dm', 'Jen Domoveo', 0, target / D), mk('mix', 'Půl na půl', target / 2 / G, target / 2 / D));
  return { target, now: Math.round(now), pctNow: target ? Math.round(now / target * 100) : 0, recipes: out };
}
