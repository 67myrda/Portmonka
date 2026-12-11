// Portmonka – ukázková data (demo režim ?demo=1). VŠE SMYŠLENÉ: jména, obce, částky, schůzky, krypto.
// Myrda 10. 12. 2026: „smyšlená data, ať můžu appku ukazovat známým“. Žádné skutečné číslo se sem nepřenáší.
// Jedna soudržná „firma“: zakázky, schůzky, roční přehled, přehled měsíce i podklady se počítají ze stejných událostí,
// takže Kolo roku, Laboratoř, Objevitel, Úroda i Příjem spolu sedí. Deterministické (pevné semínko), relativní k dnešku.
// Bez DOM a bez zápisu – čistá funkce demoData(T).
import { buildInstallments, addDays, addMonths, diffDays, startOfMonth, endOfMonth } from './core.js?v=8.37';

export const DEMO_SEED = 20261210;
const DM = 'Domoveo.cz', GO = 'GOORN', PF = 'Pro-Factor', GR = 'Grafika';
const FEE = 15000; // odměna za schůzku 150 Kč (v haléřích)

/* ---------- náhoda se semínkem ---------- */
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function poisson(lam, r) { if (lam <= 0) return 0; const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
function normal(r) { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / 0.7071; }
const dow = d => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7; // 0 = pondělí
const isWork = d => dow(d) < 5;
const nextWork = d => { while (!isWork(d)) d = addDays(d, 1); return d; };
const ym = d => d.slice(0, 7);
const eleventh = m => m + '-11';                 // podklad 11. dne měsíce m ('RRRR-MM')
const nextYm = m => addMonths(m + '-01', 1).slice(0, 7);
// Domoveo: podklad = pozdější z (11. po měsíci návštěvy; nejbližší 11. po servisu s uzávěrkou 10.)
export function dmClaim(signed, servis) {
  const a = eleventh(nextYm(ym(signed)));
  const b = +servis.slice(8, 10) <= 10 ? eleventh(ym(servis)) : eleventh(nextYm(ym(servis)));
  return a > b ? a : b;
}

/* ---------- smyšlená jména a obce ---------- */
const MUZ = ['Novák', 'Svoboda', 'Dvořák', 'Černý', 'Procházka', 'Kučera', 'Veselý', 'Horák', 'Němec', 'Pokorný', 'Marek', 'Pospíšil', 'Hájek', 'Jelínek', 'Král', 'Růžička', 'Beneš', 'Fiala', 'Sedláček', 'Doležal', 'Zeman', 'Kolář', 'Navrátil', 'Čermák', 'Vaněk', 'Urban', 'Blažek', 'Kříž', 'Kovář', 'Bartoš', 'Vlček', 'Polák', 'Musil', 'Kopecký', 'Šimek', 'Holub', 'Štěpánek', 'Říha', 'Vacek', 'Hruška'];
const ZEN = ['Nováková', 'Svobodová', 'Dvořáková', 'Černá', 'Procházková', 'Kučerová', 'Veselá', 'Horáková', 'Němcová', 'Pokorná', 'Marková', 'Pospíšilová', 'Hájková', 'Jelínková', 'Králová', 'Růžičková', 'Benešová', 'Fialová', 'Sedláčková', 'Doležalová', 'Zemanová', 'Kolářová', 'Navrátilová', 'Čermáková', 'Vaňková', 'Urbanová', 'Blažková', 'Křížová', 'Kovářová', 'Bartošová', 'Vlčková', 'Poláková', 'Musilová', 'Kopecká', 'Šimková', 'Holubová', 'Štěpánková', 'Říhová', 'Vacková', 'Hrušková'];
const OBCE = ['Lipová', 'Březí', 'Studánka', 'Dolní Brod', 'Horní Újezd', 'Zelená Lhota', 'Javorník', 'Kamenná', 'Podhradí', 'Bukovina', 'Olšany', 'Habrová', 'Ostrovec', 'Jedlová', 'Lhotka', 'Vysoká Mez', 'Křemenná', 'Topolany'];
const MESTA = ['Lipová', 'Březí', 'Zelená Lhota', 'Horní Újezd', 'Dolní Brod', 'Javorník', 'Podhradí', 'Kamenná', 'Olšany', 'Bukovina', 'Ostrovec', 'Jedlová'];
const FIRMY = ['Pekařství', 'Autoservis', 'Lékárna', 'Kavárna', 'Stavebniny', 'Fitness', 'Optika', 'Zahradnictví', 'Květiny', 'Pneuservis', 'Kadeřnictví', 'Truhlářství', 'Elektro', 'Řeznictví', 'Penzion', 'Pizzerie'];
const GRAFIKA = ['Plakát Jarní jarmark', 'Logo pekárny', 'Vizitky pro kavárnu', 'Leták Dny obce', 'Menu pizzerie', 'Pozvánka na ples', 'Banner autoservisu', 'Katalog zahradnictví', 'Plakát Vánoční trh'];

export function demoData(T) {
  const r = mulberry(DEMO_SEED);
  const pick = xs => xs[Math.floor(r() * xs.length)];
  const between = (a, b) => a + Math.floor(r() * (b - a + 1));
  const name = () => r() < 0.5 ? pick(MUZ) : pick(ZEN);
  let nid = 0; const id = p => p + '_' + (++nid).toString(36);
  const cases = [];
  const add = (source, title, trig, input, tweak, extra) => {
    const b = buildInstallments({ source, triggerDate: trig, ...input });
    const c = { id: id(source === DM ? 'dm' : source === GO ? 'go' : source === PF ? 'pf' : 'gr'), source, title, triggerDate: trig, kind: input.domoveo?.kind === 'bonus' ? 'bonus' : 'case',
      totalAmountMinor: b.totalAmountMinor, createdAt: trig, ...(extra || {}), installments: b.installments.map((i, k) => ({ ...i, id: 'i' + k })) };
    if (tweak) tweak(c.installments, c);
    cases.push(c); return c;
  };
  // fakturace a platba jen v minulosti; nárok dnes nebo včera = „lze fakturovat“ (ať je v Teď co dělat)
  const settle = (i, claim, invGap, payGap) => {
    if (claim > addDays(T, -2)) return;
    const inv = addDays(claim, invGap); if (inv > T) return; i.invoicedAt = inv;
    const pay = addDays(inv, payGap); if (pay <= T) i.paidAt = pay;
  };

  /* ===== Pro-Factor: uzavřená města zhruba po 6 týdnech, spolupráce skončila před ~2 měsíci ===== */
  const urSeeds = [];
  let pfDay = addDays(T, -720), mi = 0;
  while (pfDay < addDays(T, -50)) {
    const city = MESTA[mi++ % MESTA.length], total = between(140, 320) * 10000;
    const c = add(PF, city, pfDay, { totalMinor: total }, i => { settle(i[0], i[0].claimDate, between(1, 3), between(12, 20)); settle(i[1], i[1].claimDate, between(1, 2), between(13, 18)); });
    // Úroda: prodané inzeráty za ~6 týdnů před uzavřením; provize inzerátů dají dohromady provizi města
    const n = between(7, 12), w = Array.from({ length: n }, () => 0.5 + r()), sw = w.reduce((a, b) => a + b, 0);
    let rest = total; w.forEach((x, j) => { const part = j === n - 1 ? rest : Math.round(total * x / sw / 10000) * 10000; rest -= part;
      urSeeds.push({ id: c.id + '_r' + j, s: 'pf', d: addDays(pfDay, -between(2, 42)), c: part, t: pick(FIRMY) + ' ' + pick(MUZ), n: city, k: c.id }); });
    if (r() < 0.4) urSeeds.push({ id: c.id + '_x', s: 'pf', d: addDays(pfDay, -between(5, 30)), c: between(12, 30) * 10000, t: pick(FIRMY) + ' ' + pick(MUZ), n: city, k: c.id, l: addDays(pfDay, -2) });
    pfDay = addDays(pfDay, between(34, 50));
  }

  /* ===== GOORN: montáže po 1–2,5 týdnech, většinou ve čtvrtek; zimní pauza přes svátky ===== */
  let goDay = addDays(T, -700);
  while (goDay <= addDays(T, -1)) {
    let d = goDay; if (r() < 0.55) d = addDays(d, 3 - dow(d)); // přitáhnout ke čtvrtku
    d = nextWork(d);
    const md = d.slice(5), winter = md >= '12-19' || md <= '01-12';
    if (!winter && d <= T) {
      const age = diffDays(d, T);
      add(GO, name() + ', ' + pick(OBCE), d, {}, i => {
        settle(i[0], d, between(1, 3), between(3, 7));
        if (age >= 300 && r() < 0.85) { const cs = addDays(d, between(295, 345)); if (cs <= T) { i[1].conditionSatisfiedDate = cs; i[1].claimDate = cs; settle(i[1], cs, between(1, 3), between(3, 6)); } }
      });
    }
    goDay = addDays(goDay, between(7, 17));
  }
  // prohlídky, které ještě čekají na montáž, a jedna zrušená
  urSeeds.push({ id: 'go_p1', s: 'go', d: addDays(T, -6), c: 572000, t: name() + ', ' + pick(OBCE), n: 'celá provize · 1. část po instalaci, 2. část za ~10 měsíců' });
  urSeeds.push({ id: 'go_p2', s: 'go', d: addDays(T, -2), c: 572000, t: name() + ', ' + pick(OBCE), n: 'celá provize · 1. část po instalaci, 2. část za ~10 měsíců' });
  urSeeds.push({ id: 'go_p3', s: 'go', d: addDays(T, -27), c: 572000, t: name() + ', ' + pick(OBCE), n: 'zákazník odstoupil', l: addDays(T, -19) });

  /* ===== Domoveo: schůzky po dnech → podpisy → servis → podklad 11. → platba ===== */
  const dmStart = addDays(startOfMonth(addMonths(T, -12)), 14);
  const monthF = {}; const mF = m => monthF[m] ?? (monthF[m] = 0.9 + r() * 0.2);
  const dny = {}, orders = []; let carry = 0.5; // podpisy rozložené rovnoměrně (méně náhodných propadů)
  const summerOff = (() => { const y = +T.slice(0, 4) - (T.slice(5, 7) < '08' ? 1 : 0); const s = addDays(y + '-08-01', 7 - dow(y + '-08-01') + 7); return [s, addDays(s, 6)]; })();
  for (let d = dmStart; d <= addDays(T, 12); d = addDays(d, 1)) {
    if (!isWork(d)) continue;
    const md = d.slice(5);
    if (md >= '12-23' || md <= '01-02' || (d >= summerOff[0] && d <= summerOff[1])) continue; // dovolená
    if (d > T) { dny[d] = { h: 0, z: 0, p: diffDays(T, d) <= 7 ? between(1, 3) : between(0, 2) }; continue; }
    const age = diffDays(dmStart, d), mon = +d.slice(5, 7);
    const ramp = age < 30 ? 0.45 : age < 60 ? 0.75 : 1;
    const season = mon === 7 || mon === 8 ? 0.8 : mon === 12 || mon === 1 ? 0.85 : 1;
    const weekly = 10 * ramp * season * mF(ym(d));
    const h = Math.min(5, poisson(weekly / 5, r)), z = r() < 0.08 ? 1 : 0;
    dny[d] = { h, z, p: 0 };
    const ps = Math.min(0.75, (ramp < 1 ? 0.42 : 0.5) + age / 365 * 0.08 + (mF(ym(d)) - 1) * 0.4);
    for (let k = 0; k < h; k++) { carry += ps * (0.75 + r() * 0.5); if (carry >= 1) { carry -= 1; orders.push(d); } }
  }
  const ordersByYm = {};
  for (const sd of orders) {
    const net = Math.max(250000, Math.min(4800000, Math.round(900000 * Math.exp(normal(r) * 0.55) / 1000) * 1000));
    const rate = r() < 0.14 ? 25 : 17;
    let servis = nextWork(addDays(sd, between(3, 9) + poisson(5, r))), lost = r() < 0.03, farAway = false;
    if (!lost && diffDays(sd, T) > 40 && r() < 0.01) farAway = true; // „servis až v létě“
    const title = name() + ', ' + pick(OBCE);
    const c = add(DM, title, sd, { domoveo: { kind: 'order', priceNetMinor: net, rate } }, i => {
      const x = i[0];
      if (lost) { const ld = servis <= T ? servis : null; if (ld) { x.lostAt = ld; x.lostReason = 'Klient nepustil technika'; } else x.expectedServiceDate = servis; return; }
      if (farAway) { x.expectedServiceDate = addMonths(T, 6); x.expectedClaimDate = dmClaim(sd, x.expectedServiceDate); return; }
      if (servis <= T) { x.conditionSatisfiedDate = servis; x.claimDate = dmClaim(sd, servis); settle(x, x.claimDate, 0, between(2, 5)); return; }
      if (r() < 0.75) { x.expectedServiceDate = servis; x.expectedClaimDate = dmClaim(sd, servis); }
    }, { priceNetMinor: net, rate });
    (ordersByYm[ym(sd)] = ordersByYm[ym(sd)] || []).push(c);
  }
  const prov = c => c.installments[0].amountMinor;
  const inst = c => c.installments[0];
  const heldIn = m => Object.entries(dny).filter(([d, x]) => ym(d) === m).reduce((a, [, x]) => a + x.h, 0);
  // bonus za dva nejsilnější uzavřené měsíce
  const closed = Object.keys(ordersByYm).filter(m => eleventh(nextYm(m)) < addDays(T, -2)).sort((a, b) => ordersByYm[b].length - ordersByYm[a].length).slice(0, 2);
  closed.forEach((m, k) => { const cl = eleventh(nextYm(m));
    add(DM, 'Bonus za ' + ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'][+m.slice(5) - 1], cl, { domoveo: { kind: 'bonus', bonusMinor: k ? 800000 : 1200000 } }, i => settle(i[0], cl, 0, 4)); });

  /* ----- roční přehled (users.domoveoMesice) ----- */
  const rok = {}, Tm = ym(T), day = +T.slice(8, 10);
  for (let o = -11; o <= 0; o++) {
    const m = addMonths(Tm + '-01', o).slice(0, 7), os = ordersByYm[m] || [], held = heldIn(m);
    const form = Math.max(os.length, Math.round(held * 0.9));
    const pod = eleventh(nextYm(m));
    const serv = cases.filter(c => c.source === DM && c.kind !== 'bonus' && inst(c).claimDate === pod && !inst(c).lostAt && inst(c).conditionSatisfiedDate <= T);
    const prub = o === 0 || (o === -1 && day <= 10);
    rok[m] = { obdobi: m, schuzky: held, uspesnostPct: form ? Math.round(os.length / form * 100) : 0, kontakty: Math.round(held * (1.3 + r() * 0.7)),
      marzeMinor: serv.reduce((a, c) => a + prov(c), 0) + held * FEE, prubezne: prub };
  }

  /* ----- přehled běžícího měsíce (users.domoveoMesic) ----- */
  const waitingDm = cases.filter(c => c.source === DM && c.kind !== 'bonus' && !inst(c).lostAt && !inst(c).conditionSatisfiedDate);
  const period = (m, uz) => {
    const pod = eleventh(nextYm(m)), os = ordersByYm[m] || [];
    const odserv = cases.filter(c => c.source === DM && c.kind !== 'bonus' && inst(c).claimDate === pod && inst(c).conditionSatisfiedDate && !inst(c).lostAt);
    const plan = waitingDm.filter(c => inst(c).expectedServiceDate && inst(c).expectedServiceDate <= uz && dmClaim(c.triggerDate, inst(c).expectedServiceDate) === pod);
    const bez = os.filter(c => !inst(c).lostAt && !inst(c).conditionSatisfiedDate && !plan.includes(c));
    const held = heldIn(m), s = xs => xs.reduce((a, c) => a + prov(c), 0);
    const o = { obdobi: m, uzaverka: nextYm(m) + '-10', podklad: pod, odservisovanoMinor: s(odserv), planMinor: s(plan), planPocet: plan.length, schuzkyMinor: held * FEE, schuzkyPocet: held,
      bezTerminuMinor: s(bez), bezTerminuPocet: bez.length };
    o.pravdepodobneMinor = o.odservisovanoMinor + o.planMinor + o.schuzkyMinor;
    return o;
  };
  const cur = period(Tm, nextYm(Tm) + '-10'), pm = addMonths(Tm + '-01', -1).slice(0, 7), prv = day <= 11 ? period(pm, Tm + '-10') : null;
  const curOs = ordersByYm[Tm] || [], curForm = Math.max(curOs.length, Math.round(cur.schuzkyPocet * 0.9));
  const pct = curForm ? Math.round(curOs.length / curForm * 100) : 0, prevPct = rok[pm] ? rok[pm].uspesnostPct : null;
  const kcS = xs => Math.round(xs.reduce((a, c) => a + c.priceNetMinor, 0) * 1.12 / 100);
  const kon = rok[Tm].kontakty, konPrev = rok[pm] ? rok[pm].kontakty : null;
  const mesic = { ...cur, technici: 1, sazbaFiremni: 17, sazbaVlastni: 25, schuzkySazba: 150, updatedAt: T + 'T09:00:00Z',
    vseMinor: cur.pravdepodobneMinor + cur.bezTerminuMinor, cekaMinor: waitingDm.reduce((a, c) => a + prov(c), 0), predchozi: prv,
    uspesnost: { pct, objednavky: curOs.length, formulare: curForm, obratPct: Math.max(0, pct + between(-5, 4)), minulyPct: prevPct },
    objednavky: { n: curOs.length, kc: kcS(curOs) }, nabidky: { n: curForm - curOs.length, kc: Math.round((curForm - curOs.length) * 11500 * (0.8 + r() * 0.4)) }, poTerminu: { n: between(1, 3), kc: between(18, 42) * 1000 },
    doporuceni: { zadano: kon, prumer: curOs.length ? Math.round(kon / curOs.length * 10) / 10 : null, zakazek: curOs.length, minuleZadano: konPrev,
      minulyPrumer: konPrev && (ordersByYm[pm] || []).length ? Math.round(konPrev / ordersByYm[pm].length * 10) / 10 : null, vyrizeno: Math.round(kon * 0.6), schuzka: Math.max(1, Math.round(kon * 0.07)), ceka: Math.round(kon * 0.35), konverzePct: 11 } };

  /* ----- nabídky bez podpisu (Chiméra) ----- */
  const polozky = Array.from({ length: 4 }, (_, k) => { const zaklad = between(60, 380) * 100; return { klient: name(), obec: pick(OBCE), castkaSDphKc: Math.round(zaklad * 1.12), zakladKc: zaklad, provizeMinor: Math.round(zaklad * 17), schuzka: addDays(T, -between(1, 9)) }; });
  const celk = polozky.reduce((a, p) => a + p.provizeMinor, 0);
  const offers = { updatedAt: T, dphPct: 12, sazbaPct: 17, uspesnostPct: pct || 55, celkemMinor: celk, realneMinor: Math.round(celk * (pct || 55) / 100), polozky };

  /* ----- podklad k fakturaci: jen ten, který dorazil a ještě se nefakturoval ----- */
  const podklady = {};
  const lastPod = eleventh(Tm) <= T ? eleventh(Tm) : eleventh(pm);
  const podMonth = addMonths(lastPod.slice(0, 7) + '-01', -1).slice(0, 7);
  const podItems = cases.filter(c => c.source === DM && inst(c).claimDate === lastPod && !inst(c).invoicedAt && !inst(c).lostAt);
  if (podItems.length) podklady[podMonth] = { mesic: podMonth, castkaMinor: podItems.reduce((a, c) => a + prov(c), 0), prijato: lastPod, predmet: 'Podklad k fakturaci (ukázka)' };

  /* ===== Grafika: občasné zakázky ===== */
  GRAFIKA.forEach((t, k) => {
    const d = k === GRAFIKA.length - 1 ? addDays(T, -1) : k === GRAFIKA.length - 2 ? addDays(T, -12) : addDays(T, -410 + k * 52 + between(-10, 10));
    const amt = between(24, 120) * 10000;
    add(GR, t, d, { totalMinor: amt }, i => { if (k === GRAFIKA.length - 2) i[0].invoicedAt = addDays(d, 2); else settle(i[0], d, between(0, 3), between(7, 20)); });
  });

  /* ===== Krypto: drobné nákupy, jeden prodej ===== */
  const krypto = { coins: { BTC: { name: 'Bitcoin', cg: 'bitcoin' }, ETH: { name: 'Ethereum', cg: 'ethereum' }, SOL: { name: 'Solana', cg: 'solana' } },
    lots: [{ id: 'k1', coin: 'BTC', date: addMonths(T, -40), qty: 0.004, costMinor: 250000, where: 'Revolut' }, { id: 'k2', coin: 'ETH', date: addMonths(T, -30), qty: 0.15, costMinor: 800000, where: 'burza' },
      { id: 'k3', coin: 'BTC', date: addMonths(T, -14), qty: 0.006, costMinor: 1100000, where: 'Revolut' }, { id: 'k4', coin: 'SOL', date: addMonths(T, -7), qty: 1.5, costMinor: 450000, where: 'Revolut' },
      { id: 'k5', coin: 'BTC', date: addMonths(T, -3), qty: 0.002, costMinor: 420000, where: 'Revolut' }, { id: 'k6', coin: 'SOL', date: addMonths(T, -1), qty: 1, costMinor: 320000, where: 'burza' }],
    sales: [{ id: 'ks1', coin: 'BTC', date: addMonths(T, -2), qty: 0.002, proceedsMinor: 430000, where: 'Revolut' }] };

  /* ===== fakturační nastavení (smyšlené firmy) ===== */
  const yy = +T.slice(2, 4);
  const invoiceCfg = { suppliers: { O: { name: 'Jana Ukázková', street: 'Ukázková 1', city: '111 11 Ukázkov', ico: '12345678', account: '123456789/0800', phone: '777 000 111', email: 'ukazka@example.cz' }, Y: { name: 'Petr Ukázkový', street: 'Ukázková 1', city: '111 11 Ukázkov', ico: '87654321', account: '987654321/0800' } }, enabledY: false,
    customers: { dm: { name: 'Okna Ukázka s.r.o.', street: 'Vzorová 1', city: '100 00 Praha', ico: '00000000', dic: 'CZ00000000', email: 'ukazka@example.cz' }, go: { name: 'Suché zdi Ukázka s.r.o.', street: 'Vzorová 2', city: '111 11 Ukázkov', ico: '00000001', dic: 'CZ00000001' }, pf: { name: 'Plakáty Ukázka s.r.o.', street: 'Vzorová 3', city: '111 11 Ukázkov', ico: '00000002', dic: 'CZ00000002' } },
    series: { DMO: { yy, next: 1 }, GOO: { yy, next: 1 }, OSO: { yy, next: 1 }, DMY: { yy, next: 1 }, GOY: { yy, next: 1 }, OSY: { yy, next: 1 } }, dueDays: 7 };

  /* ===== vystavené faktury letos: Domoveo měsíčně (DMO), GOORN (GOO), Grafika (OSO) – čísla se propíšou do splátek ===== */
  const MONF = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
  const invoices = [], seq = { DMO: 0, GOO: 0, OSO: 0 }, groups = new Map(), yr = T.slice(0, 4), p2 = n => String(n).padStart(2, '0');
  for (const c of cases) for (const i of c.installments) {
    if (!i.invoicedAt || i.invoicedAt.slice(0, 4) !== yr) continue;
    const cust = c.source === DM ? 'dm' : c.source === GO ? 'go' : c.source === GR ? 'os' : null; if (!cust) continue;
    const key = cust + '|' + i.invoicedAt + (cust === 'os' ? '|' + c.id : '');
    if (!groups.has(key)) groups.set(key, { cust, at: i.invoicedAt, xs: [] });
    groups.get(key).xs.push({ c, i });
  }
  [...groups.values()].sort((a, b) => a.at.localeCompare(b.at)).forEach(g => {
    const sk = { dm: 'DMO', go: 'GOO', os: 'OSO' }[g.cust], n = ++seq[sk], number = sk + p2(n) + '/' + p2(yy), id = 'inv_' + sk + n;
    const period = g.cust === 'dm' ? addMonths(g.at.slice(0, 7) + '-01', -1).slice(0, 7) : null;
    let lines;
    if (g.cust === 'dm') { const pr = g.xs.filter(x => x.c.kind !== 'bonus'), bo = g.xs.filter(x => x.c.kind === 'bonus');
      lines = [{ text: 'Provize za ' + MONF[+period.slice(5) - 1] + ' ' + period.slice(0, 4), amountMinor: pr.reduce((a, x) => a + x.i.amountMinor, 0) }, ...bo.map(x => ({ text: x.c.title, amountMinor: x.i.amountMinor }))]; }
    else lines = g.xs.map(({ c, i }) => ({ text: g.cust === 'go' ? 'Provize – ' + c.title + ' (' + i.label + ')' : c.title, amountMinor: i.amountMinor }));
    g.xs.forEach(({ i }) => { i.invoiceId = id; i.invoiceNo = number; });
    invoices.push({ id, number, seriesKey: sk, seq: n, yy, vs: p2(yy) + { dm: 1, go: 2, os: 4 }[g.cust] + p2(n), cust: g.cust, who: 'O', issued: g.at, due: addDays(g.at, 7), lines,
      amountMinor: lines.reduce((a, l) => a + l.amountMinor, 0), qrMsg: 'Faktura ' + number, supplier: invoiceCfg.suppliers.O,
      customer: g.cust === 'os' ? { name: 'Ukázkový klient s.r.o.', street: 'Vzorová 9', city: '111 11 Ukázkov', ico: '00000009' } : invoiceCfg.customers[g.cust], attachment: null, period });
  });
  invoiceCfg.series.DMO.next = seq.DMO + 1; invoiceCfg.series.GOO.next = seq.GOO + 1; invoiceCfg.series.OSO.next = seq.OSO + 1;
  invoices.sort((a, b) => b.issued.localeCompare(a.issued) || b.seq - a.seq);
  const invRecent = invoices.filter(v => v.issued > addDays(T, -120));

  /* ===== můj plán: cíl a dovolená přes svátky ===== */
  const xmasY = T.slice(5) > '12-27' ? +T.slice(0, 4) + 1 : +T.slice(0, 4);
  const plan = { cil: { kc: 70000, do: addMonths(Tm + '-01', 6).slice(0, 7) }, pauzy: [{ od: xmasY + '-12-23', do: (xmasY + 1) + '-01-02', co: 'vse' }] };

  /* ===== Orbit: smyšlená domácnost, sny a odměny (žádné skutečné náklady) ===== */
  const kc = n => n * 100;
  const orbitCfg = { start: addMonths(Tm + '-01', -3).slice(0, 7), cushionMonths: 1,
    costs: [
      { id: 'zalohy', name: 'Zálohy ZP + SP', emoji: '🏥', amountMinor: kc(12000), day: 8 },
      { id: 'energie', name: 'Energie', emoji: '💡', amountMinor: kc(3900), day: 12 },
      { id: 'hypo', name: 'Hypotéka', emoji: '🏠', amountMinor: kc(14500), day: 15 },
      { id: 'auto', name: 'Leasing auta', emoji: '🚗', amountMinor: kc(6200), day: 20 },
      { id: 'net', name: 'Telefony + internet', emoji: '📶', amountMinor: kc(1200), day: 25 },
      { id: 'palivo', name: 'Palivo', emoji: '⛽', amountMinor: kc(7000), running: true },
      { id: 'jidlo', name: 'Jídlo a drogerie', emoji: '🛒', amountMinor: kc(11000), running: true }
    ],
    dreams: [
      { id: 'kola', name: 'Elektrokola pro dva', emoji: '🚲', priceMinor: kc(30000) },
      { id: 'more', name: 'Prodloužený víkend u moře', emoji: '🏖️', priceMinor: kc(24000) }
    ],
    rewards: [
      { over: kc(1000), pool: [['🥐', 'Snídaně venku ve všední den, bez spěchu.'], ['🎲', 'Nová desková hra. Kdo prohraje, vaří zítra.'], ['🎬', 'Kino dopoledne, kdy je sál jen váš.'], ['🍕', 'Pizza z té nejlepší pizzerie ve městě.']] },
      { over: kc(5000), pool: [['♨️', 'Wellness odpoledne a žádná řeč o práci.'], ['🛶', 'Půjčit si kánoi na celý den.'], ['🍷', 'Degustační večeře – hlavně pomalu.']] },
      { over: kc(10000), pool: [['🏔️', 'Noc na horské boudě, výstup pěšky.'], ['🎭', 'Divadlo ve velkém městě a noc v hotelu.']] },
      { over: kc(15000), pool: [['🧳', 'Prodloužený víkend v cizím městě.'], ['🎈', 'Let balonem – na náklady se z výšky dívá jinak.']] }
    ] };

  cases.sort((a, b) => b.triggerDate.localeCompare(a.triggerDate));
  return { orbitCfg, cases, rok, mesic, schuzky: { updatedAt: T, dny }, offers, podklady, uroda: { asOf: T, seeds: urSeeds }, krypto, invoiceCfg, invoices: invRecent, goornAdresy: {}, objevy: { plan }, nabidkyDny: null, orbitSaved: null };
}
