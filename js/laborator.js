// Laboratoř „Co kdyby…“ – scénáře nad skutečnými daty. Čisté funkce, žádný DOM ani zápis.
// Pravidlo (07 MASTER §16, TECH §16): scénář NIKDY nepíše do reality. Realita = tytéž výpočty s výchozími parametry.
// Částky v haléřích, data 'RRRR-MM-DD'. Pro-Factor skončil (11/2026): do budoucnosti jen jeho už známé splátky.
// v8.33 (Myrdova zpětná vazba 10. 12.): Domoveo z posledních týdnů (plný úvazek), tržba na zakázku a podíl vlastních
// klientů jako páky, pauzy (dovolená, zimní pauza GOORN) a cíl v plánu (config/objevy.plan).
import { addDays, diffDays, isIso, startOfMonth, addMonths, endOfMonth, status, expectedPayDate, expectedClaim, ST, GOORN_PART1_MINOR, monShort } from './core.js?v=8.33';

export const WEEKS_PER_MONTH = 4.33;
export const KAPACITA_SCHUZEK = 23;      // pracovní okno M&M: zhruba 23 schůzek týdně (Myrda 10. 12. 2026)
export const DPH = 1.12;                 // tržba s DPH = cena bez DPH × 1,12 (jako v ročním přehledu Domovea)
const DM = 'Domoveo.cz', GO = 'GOORN';
const avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const dow = d => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7;
export const daysTo = (T, iso) => diffDays(T, iso);
export const DEFAULT_PLAN = { pauzy: [], cil: { kc: 85000, do: '2027-06' } };
export function normPlan(p) {
  const x = p || {}, c = x.cil || {};
  return { pauzy: Array.isArray(x.pauzy) ? x.pauzy.filter(q => q && isIso(q.od) && isIso(q.do) && q.od <= q.do && ['vse', 'goorn', 'domoveo'].includes(q.co)) : [],
    cil: { kc: Number(c.kc) > 0 ? Number(c.kc) : DEFAULT_PLAN.cil.kc, do: /^\d{4}-\d{2}$/.test(c.do || '') ? c.do : DEFAULT_PLAN.cil.do } };
}

/* ---------- pauzy: dovolená (vše), zimní pauza GOORN apod. ---------- */
const hits = (q, src) => q.co === 'vse' || (q.co === 'goorn' && src === GO) || (q.co === 'domoveo' && src === DM);
export function paused(plan, src, iso) { return (plan.pauzy || []).some(q => hits(q, src) && iso >= q.od && iso <= q.do); }
// kolik z pracovních dnů (po–pá) celého měsíce se ještě (od zítřka) a mimo pauzy odpracuje: 0–1
export function monthWork(plan, src, ms, T) {
  const to = endOfMonth(ms); let all = 0, on = 0;
  for (let d = ms; d <= to; d = addDays(d, 1)) { if (dow(d) > 4) continue; all++; if (d > T && !paused(plan, src, d)) on++; }
  return all ? on / all : 0;
}

/* ---------- výchozí sazby ze skutečných dat ---------- */
// ctx: { cases, items (se stavem), rok (users.domoveoMesice), mesic (users.domoveoMesic), schuzky ({dny}), today }
export function baseline(ctx) {
  const T = ctx.today, cases = ctx.cases || [], items = ctx.items || [], notes = [];
  // GOORN: montáže = 1. části s datem nároku; historické importy k 31. 12. se nepočítají
  const goFirst = items.filter(i => i.source === GO && /1\. část/.test(i.label || '') && isIso(i.claimDate) && !String(i.caseId).startsWith('hist_'));
  const in26 = goFirst.filter(i => i.claimDate > addDays(T, -182) && i.claimDate <= T);
  let goW = in26.length / 26, goMax = 0;
  for (let k = 0; k < 52; k++) { const e = addDays(T, -7 * k), s = addDays(e, -27); const n = goFirst.filter(i => i.claimDate >= s && i.claimDate <= e).length; goMax = Math.max(goMax, n / 4); }
  if (!(goW > 0)) { goW = 0.5; notes.push('GOORN: málo dat, 0,5 montáže týdně je předpoklad'); } else notes.push('GOORN: ' + in26.length + ' montáží za 26 týdnů');
  const delays = goFirst.filter(i => isIso(i.invoicedAt) && i.claimDate > addDays(T, -365)).map(i => diffDays(i.claimDate, i.invoicedAt)).filter(d => d >= 0 && d < 120);
  const delay = delays.length ? Math.round(avg(delays)) : 3;
  const pays = items.filter(i => isIso(i.invoicedAt) && isIso(i.paidAt) && i.paidAt > addDays(T, -365)).map(i => diffDays(i.invoicedAt, i.paidAt)).filter(d => d >= 0 && d < 90);
  const payDelay = pays.length ? Math.max(1, Math.round(avg(pays))) : 3;
  // Domoveo – schůzky týdně: provedené schůzky za posledních 28 dní (hlídání schůzek), jinak přehled měsíce
  const m = ctx.mesic || null, sazba = Math.round(((m && m.schuzkySazba) || 150) * 100);
  const sazF = (m && m.sazbaFiremni) || 17, sazV = (m && m.sazbaVlastni) || 25;
  const dny = (ctx.schuzky && ctx.schuzky.dny) || {};
  let held28 = 0; for (let d = addDays(T, -27); d <= T; d = addDays(d, 1)) held28 += (dny[d] && dny[d].h) || 0;
  const wd = (a, b) => { let n = 0; for (let d = a; d <= b; d = addDays(d, 1)) if (dow(d) < 5) n++; return n; };
  let dmS = null;
  if (held28 >= 8) { dmS = held28 / 4; notes.push('Domoveo: ' + held28 + ' schůzek za 28 dní'); }
  else if (m && (m.schuzkyPocet || (m.predchozi && m.predchozi.schuzkyPocet))) {
    const prevS = (m.predchozi && m.predchozi.schuzkyPocet) || 0, ms = startOfMonth(T), pm = addMonths(ms, -1);
    dmS = (prevS + (m.schuzkyPocet || 0)) / Math.max(1, (prevS ? wd(pm, endOfMonth(pm)) : 0) + wd(ms, T)) * 5;
    notes.push('Domoveo: schůzky z přehledu posledních dvou měsíců');
  }
  // úspěšnost nabídek: poslední dva měsíce včetně běžícího, váženo počtem schůzek
  const months = Object.values(ctx.rok || {}).filter(x => x && x.obdobi && Number(x.schuzky) > 0).sort((a, b) => a.obdobi.localeCompare(b.obdobi));
  const last2 = months.slice(-2);
  let dmU = null;
  if (last2.length) { const sch = last2.reduce((a, x) => a + Number(x.schuzky), 0); dmU = last2.reduce((a, x) => a + Number(x.schuzky) * (Number(x.uspesnostPct) || 0), 0) / sch; notes.push('úspěšnost: ' + last2.map(x => monShort(x.obdobi + '-01')).join(' + ')); }
  else if (m && m.uspesnost && m.uspesnost.pct != null) dmU = m.uspesnost.pct;
  if (dmS == null && last2.length) dmS = Number(last2[last2.length - 1].schuzky) / WEEKS_PER_MONTH;
  // tržba na zakázku (s DPH) a podíl vlastních klientů: podepsané zakázky Domovea za posledních 90 dní
  const dmCases = cases.filter(c => c.source === DM && c.kind !== 'bonus' && !String(c.id).startsWith('hist_') && isIso(c.triggerDate) && c.triggerDate > addDays(T, -90) && c.triggerDate <= T
    && !(c.installments || []).every(i => i.lostAt));
  const net = dmCases.map(c => Number(c.priceNetMinor) || Math.round((c.installments || []).filter(i => i.kind !== 'bonus').reduce((a, i) => a + (Number(i.amountMinor) || 0), 0) * 100 / (Number(c.rate) || sazF))).filter(v => v > 0);
  const own = dmCases.filter(c => Number(c.rate) === sazV).length;
  const trzba = net.length ? Math.round(avg(net) * DPH / 50000) * 50000 : 1100000;
  notes.push(net.length ? 'tržba: průměr ' + net.length + ' zakázek za 90 dní' : 'tržba 11 000 Kč je předpoklad');
  const hasDm = dmS != null || dmCases.length > 0;
  return { today: T, goW: r1(goW), goMax: r1(Math.max(goMax, goW)), delay, payDelay,
    dmS: r1(clamp(dmS ?? 3, 0, KAPACITA_SCHUZEK)), dmU: Math.round(dmU ?? 35), trzba, vl: dmCases.length ? Math.round(own / dmCases.length * 100) : 10,
    sazba, sazF, sazV, kapacita: KAPACITA_SCHUZEK, hasDm, notes };
}
// marže M&M z jedné podepsané zakázky (provize ze základu bez DPH, mix firemní / vlastní klient)
export function provizeNaPodpis(b, p) { return Math.round(p.trzba / DPH * ((1 - p.vl / 100) * b.sazF + p.vl / 100 * b.sazV) / 100); }
// marže Domoveo za plný měsíc práce
export function dmMonthMinor(b, p) { return Math.round(p.dmS * WEEKS_PER_MONTH * (b.sazba + p.dmU / 100 * provizeNaPodpis(b, p))); }

/* ---------- známé budoucí platby (co už je v datech) ---------- */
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
// p: { goW (montáže/týden), dmS (schůzky/týden), dmU (%), trzba (s DPH, haléře), vl (% vlastních klientů) }
export const MONTHS = 6;
export function monthStarts(T, n = MONTHS) { const m0 = startOfMonth(T); return Array.from({ length: n }, (_, k) => addMonths(m0, k)); }
function genEvents(p, b, T, plan, starts, horizon) {
  const ev = [];
  // nové montáže GOORN od příštího týdne, mimo pauzy; 2. část (2 530 Kč) až za ~10 měsíců
  if (p.goW > 0) { const step = 7 / p.goW; for (let t = 7; t <= horizon; t += step) { if (paused(plan, GO, addDays(T, Math.round(t)))) continue; const d = Math.round(t + b.delay + b.payDelay); if (d <= horizon) ev.push({ d, a: GOORN_PART1_MINOR, src: GO, gen: true }); } }
  // Domoveo: marže práce v měsíci m se platí kolem 16. v měsíci m+1 (podklad 11.); pauzy a uplynulé dny ubírají
  const full = dmMonthMinor(b, p);
  starts.forEach(ms => { const a = Math.round(full * monthWork(plan, DM, ms, T)), d = diffDays(T, addDays(addMonths(ms, 1), 15)); if (a > 0 && d >= 0 && d <= horizon) ev.push({ d, a, src: DM, gen: true }); });
  return ev;
}
export function sim(p, b, kn, T, planIn, n = MONTHS) {
  const plan = normPlan(planIn), starts = monthStarts(T, n), end = addDays(addMonths(starts[0], n), -1), horizon = diffDays(T, end);
  const ev = kn.filter(k => k.d <= horizon).map(k => ({ d: k.d, a: k.a, src: k.src, gen: false, ghost: k.ghost })).concat(genEvents(p, b, T, plan, starts, horizon));
  ev.sort((x, y) => x.d - y.d);
  const months = starts.map(s => ({ start: s, label: monShort(s), sum: 0 }));
  for (const e of ev) { const iso = addDays(T, e.d); const k = months.findIndex((m, j) => iso >= m.start && (j === n - 1 || iso < months[j + 1].start)); if (k >= 0) months[k].sum += e.a; }
  return { ev, months, tot: months.reduce((a, m) => a + m.sum, 0), horizon };
}
export function realParams(b) { return { goW: b.goW, dmS: b.dmS, dmU: b.dmU, trzba: b.trzba, vl: b.vl }; }
export function recipes(b) {
  const R = realParams(b);
  return [
    { id: 'real', name: 'Realita', p: R },
    { id: 'bad', name: 'Zlý měsíc', p: { ...R, dmU: Math.round(b.dmU / 2), dmS: r1(b.dmS * 0.6), goW: r1(b.goW / 2) } },
    { id: 'full', name: 'Plný kalendář', p: { ...R, dmS: b.kapacita } },
    { id: 'own', name: 'Víc doporučení', p: { ...R, vl: Math.max(50, b.vl) } },
    { id: 'turbo', name: 'Turbo GOORN', p: { ...R, goW: r1(Math.max(b.goW * 2, b.goMax)) } },
    { id: 'chimera', name: 'Chiméra – všichni podepíší', p: { ...R, dmU: 100 } }
  ];
}

/* ---------- Mlha budoucnosti: 120 možných roků ---------- */
export function rng(seed) { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function gauss(r) { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / 0.7071; }
function poisson(lam, r) { if (lam <= 0) return 0; if (lam > 30) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss(r))); const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
// Pro každou z n cest: příjem po měsících (monthly) a kumulativně (paths, index 0 = 0). Známé platby jsou ve všech cestách stejné.
export function fog(b, kn, T, seed = 1, planIn, n = 120, months = 12) {
  const plan = normPlan(planIn), starts = monthStarts(T, months), r = rng(seed * 7919 + 13), base = new Array(months).fill(0);
  for (const k of kn) { const iso = addDays(T, k.d); const m = starts.findIndex((s, j) => iso >= s && (j === months - 1 || iso < starts[j + 1])); if (m >= 0) base[m] += k.a; }
  const fr = starts.map(s => ({ go: monthWork(plan, GO, s, T), dm: monthWork(plan, DM, s, T) }));
  const pod = provizeNaPodpis(b, realParams(b)), paths = [], monthly = [];
  for (let p = 0; p < n; p++) {
    const skill = gauss(r) * 0.1, add = base.slice();
    for (let m = 0; m < months; m++) {
      const go = poisson(Math.max(0, b.goW * (1 + skill * 2)) * WEEKS_PER_MONTH * fr[m].go, r) * GOORN_PART1_MINOR;
      const sch = Math.max(0, b.dmS * WEEKS_PER_MONTH * fr[m].dm * (1 + gauss(r) * 0.18 + skill));
      const u = clamp(b.dmU + gauss(r) * 8 + skill * 40, 0, 98);
      const dm = b.hasDm ? Math.round(sch * (b.sazba + u / 100 * pod * (1 + gauss(r) * 0.12))) : 0;
      add[m] += go; if (m + 1 < months) add[m + 1] += dm;
    }
    const row = [0]; for (let m = 0; m < months; m++) row.push(row[m] + add[m]);
    paths.push(row); monthly.push(add);
  }
  return { starts, paths, monthly };
}
export function quantile(paths, m, q) { const v = paths.map(r => r[m]).sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.max(0, Math.floor(q * v.length)))]; }
export function probAtLeast(paths, m, minor) { return Math.round(paths.filter(r => r[m] >= minor).length / paths.length * 100); }
// index cesty, jejíž součet za celé období leží na daném kvantilu (smolný / typický / šťastný rok)
export function pathAt(f, q) { const idx = f.paths.map((r, i) => [r[r.length - 1], i]).sort((a, b) => a[0] - b[0]); return idx[Math.min(idx.length - 1, Math.max(0, Math.floor(q * idx.length)))][1]; }

/* ---------- Zpětný lektvar: co je potřeba na měsíční cíl ---------- */
export function reverse(target, b) {
  const R = realParams(b), G = WEEKS_PER_MONTH * GOORN_PART1_MINOR, D = WEEKS_PER_MONTH * (b.sazba + b.dmU / 100 * provizeNaPodpis(b, R));
  const now = b.goW * G + (b.hasDm ? b.dmS * D : 0);
  const mk = (id, name, goW, dmS) => {
    const ratio = Math.max(goW > 0 ? goW / Math.max(b.goMax, 0.1) : 0, dmS > 0 ? dmS / b.kapacita : 0);
    return { id, name, goW: r1(goW), dmS: r1(dmS), podpisy: r1(dmS * WEEKS_PER_MONTH * b.dmU / 100), ratio: Math.round(ratio * 100) / 100, verdict: ratio <= 0.8 ? 'ok' : ratio <= 1 ? 'edge' : 'scifi' };
  };
  const out = [];
  if (b.hasDm) { out.push(mk('dm', 'Jen Domoveo', 0, target / D)); const goPart = Math.min(b.goW * G, target * 0.5); out.push(mk('mix', 'Domoveo + GOORN v dnešním tempu', goPart / G, (target - goPart) / D)); }
  out.push(mk('go', 'Jen GOORN', target / G, 0));
  return { target, now: Math.round(now), pctNow: target ? Math.round(now / target * 100) : 0, recipes: out, perMeeting: Math.round(D / WEEKS_PER_MONTH) };
}
