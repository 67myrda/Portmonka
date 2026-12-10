// Objevitel + Laboratoř: deterministické detektory a scénáře (10. 12. 2026)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const fix = s => s.replace(/\.\/([a-z]+)\.js\?v=[\d.]+/g, './_h_$1.mjs');
for (const f of ['core', 'laborator', 'objevitel']) fs.writeFileSync(new URL('./_h_' + f + '.mjs', import.meta.url), fix(fs.readFileSync(new URL('../js/' + f + '.js', import.meta.url), 'utf8')));
const C = await import('./_h_core.mjs'), L = await import('./_h_laborator.mjs'), O = await import('./_h_objevitel.mjs');

const T = '2026-12-10';
const inst = (o) => ({ label: '1. část', kind: 'commission', blockingCondition: null, conditionSatisfiedDate: null, invoicedAt: null, paidAt: null, lostAt: null, ...o });
// GOORN: montáž každých 21 dní, faktura +2, platba +3 → pravidelný rytmus
const cases = [];
for (let k = 0; k < 12; k++) { const d = C.addDays(T, -340 + k * 21); cases.push({ id: 'go' + k, source: 'GOORN', title: 'Montáž ' + k, triggerDate: d, installments: [inst({ id: 'a', amountMinor: 319000, claimDate: d, invoicedAt: C.addDays(d, 2), paidAt: C.addDays(d, 5) }), inst({ id: 'b', label: '2. část', amountMinor: 253000, blockingCondition: 'x' })] }); }
// budoucí průsečík: Pro-Factor doplatek a GOORN „lze fakturovat“ ve stejném týdnu
cases.push({ id: 'pf1', source: 'Pro-Factor', title: 'Město', triggerDate: '2026-08-20', installments: [inst({ id: 'a', label: '25 % – 2. část', amountMinor: 2400000, claimDate: '2026-12-12' })] });
cases.push({ id: 'go99', source: 'GOORN', title: 'Nová', triggerDate: '2026-12-09', installments: [inst({ id: 'a', amountMinor: 319000, claimDate: '2026-12-09' })] });
// faktura čeká 15 dní
cases.push({ id: 'gr1', source: 'Grafika', title: 'Plakát', triggerDate: '2026-11-20', installments: [inst({ id: 'a', label: 'Zakázka', amountMinor: 500000, claimDate: '2026-11-20', invoicedAt: '2026-11-25', invoiceNo: '9/26' })] });
const items = C.withStatus(C.flatten(cases), T);
const rok = { '2026-09': { obdobi: '2026-09', schuzky: 20, uspesnostPct: 40, marzeMinor: 1500000 }, '2026-10': { obdobi: '2026-10', schuzky: 24, uspesnostPct: 35, marzeMinor: 1400000 }, '2026-11': { obdobi: '2026-11', schuzky: 22, uspesnostPct: 10, marzeMinor: 700000 }, '2026-12': { obdobi: '2026-12', schuzky: 5, uspesnostPct: 0, marzeMinor: 0, prubezne: true } };
const dny = {}; for (let k = 0; k < 28; k++) { const d = C.addDays(T, -k); if ((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7 < 5) dny[d] = { h: 2, z: 0, p: 0 }; }
const ctx = { items, cases, rok, mesic: { schuzkySazba: 150, sazbaFiremni: 17, sazbaVlastni: 25 }, schuzky: { dny }, krOpen: [], today: T };

test('baseline: GOORN z 26 týdnů, Domoveo z posledních 28 dní a dvou posledních měsíců', () => {
  const b = L.baseline(ctx);
  assert.equal(b.goW, 0.2, 'goW: 5 montáží za 26 týdnů');
  assert.equal(b.delay, 2); assert.equal(b.payDelay, 3);
  assert.equal(b.hasDm, true);
  assert.equal(b.dmS, 10, '20 pracovních dnů × 2 schůzky / 4 týdny');
  assert.equal(b.dmU, Math.round((22 * 10 + 5 * 0) / 27), 'listopad + běžící prosinec, váženo schůzkami');
  assert.equal(b.kapacita, 23); assert.equal(b.trzba, 1100000, 'bez zakázek předpoklad 11 000 Kč');
  // marže z podpisu: 11 000 / 1,12 × 17 % ≈ 1 670 Kč
  assert.equal(L.provizeNaPodpis(b, { trzba: 1120000, vl: 0 }), 170000);
  assert.equal(L.provizeNaPodpis(b, { trzba: 1120000, vl: 100 }), 250000);
});

test('pauzy ubírají pracovní dny Domovea i montáže GOORN', () => {
  const b = { ...L.baseline(ctx), dmS: 10, dmU: 60, goW: 1 }, kn = [], p = L.realParams(b);
  const free = L.sim(p, b, kn, T, {}), plan = { pauzy: [{ od: '2026-12-16', do: '2027-01-05', co: 'vse' }, { od: '2026-12-16', do: '2027-01-15', co: 'goorn' }] };
  const off = L.sim(p, b, kn, T, plan);
  assert.ok(off.tot < free.tot);
  assert.ok(!off.ev.some(e => e.src === 'GOORN' && e.gen && e.d < C.diffDays(T, '2027-01-20')), 'žádná nová montáž v zimní pauze');
  assert.equal(L.monthWork(L.normPlan(plan), 'Domoveo.cz', '2026-12-01', T), 3 / 23, 'v prosinci zbývají 3 pracovní dny (11., 14., 15.)');
  assert.deepEqual(L.normPlan({}).cil, { kc: 85000, do: '2027-06' });
});

test('known: jen nezaplacené a nepropadlé, očekávané datum podle pravidla', () => {
  const kn = L.known(items, T);
  assert.ok(kn.every(k => k.d >= 0));
  assert.ok(kn.some(k => k.src === 'Pro-Factor' && k.a === 2400000));
  assert.ok(!kn.some(k => k.a === 319000 && k.d > 300), 'zaplacené 1. části se nepočítají');
});

test('scénář nikdy nemění realitu a realita = výchozí parametry', () => {
  const before = JSON.stringify(items), b = L.baseline(ctx), kn = L.known(items, T);
  const real = L.sim(L.realParams(b), b, kn, T), more = L.sim({ ...L.realParams(b), goW: b.goW + 2 }, b, kn, T), none = L.sim({ ...L.realParams(b), goW: 0, dmS: 0 }, b, kn, T);
  assert.equal(JSON.stringify(items), before);
  assert.ok(more.tot > real.tot);
  assert.equal(none.tot, kn.filter(k => k.d <= none.horizon).reduce((a, k) => a + k.a, 0));
  assert.equal(real.months.length, 6); assert.equal(real.months[0].start, '2026-12-01');
  assert.equal(JSON.stringify(L.sim(L.realParams(b), b, kn, T)), JSON.stringify(real), 'deterministické');
});

test('mlha: stejné semínko = stejné cesty, cesty nikdy neklesají', () => {
  const b = L.baseline(ctx), kn = L.known(items, T);
  const a = L.fog(b, kn, T, 3), c = L.fog(b, kn, T, 3), d = L.fog(b, kn, T, 4);
  assert.equal(a.paths.length, 120); assert.equal(a.paths[0].length, 13); assert.equal(a.monthly[0].length, 12);
  assert.ok(a.monthly.every((r, i) => r.every((v, m) => Math.abs(a.paths[i][m + 1] - a.paths[i][m] - v) < 1)));
  const lo = L.pathAt(a, .1), hi = L.pathAt(a, .9); assert.ok(a.paths[lo][12] <= a.paths[hi][12]);
  assert.deepEqual(a.paths, c.paths); assert.notDeepEqual(a.paths, d.paths);
  assert.ok(a.paths.every(r => r.every((v, i) => i === 0 || v >= r[i - 1])));
  assert.ok(L.quantile(a.paths, 12, .1) <= L.quantile(a.paths, 12, .9));
  assert.equal(L.probAtLeast(a.paths, 12, 0), 100);
});

test('zpětný lektvar: GOORN = cíl / (4,33 × 3 190 Kč), Domoveo proti kapacitě', () => {
  const b = L.baseline(ctx), r = L.reverse(5000000, b);
  assert.equal(r.recipes.find(x => x.id === 'go').goW, Math.round(5000000 / (4.33 * 319000) * 10) / 10);
  const dm = r.recipes.find(x => x.id === 'dm'); assert.equal(dm.ratio, Math.round(dm.dmS / 23 * 100) / 100);
  assert.equal(r.recipes.length, 3);
  assert.ok(['ok', 'edge', 'scifi'].includes(r.recipes[1].verdict));
});

test('detektory: průsečík, rytmus, čekající faktura, propad úspěšnosti Domovea', () => {
  const ob = O.discover(ctx), cat = c => ob.filter(o => o.cat === c);
  const p = cat('prusecik')[0]; assert.ok(p, 'průsečík'); assert.match(p.title, /potkají se 2 zdroje/); assert.ok(p.ev.length >= 2);
  const v = ob.find(o => o.id.startsWith('vzorec-go')); assert.ok(v, 'rytmus GOORN'); assert.match(v.title, /každých 21 dní/);
  const f = ob.find(o => o.id.startsWith('faktura-gr1')); assert.ok(f); assert.match(f.title, /9\/26 čeká už 15 dní/);
  const d = ob.find(o => o.id === 'dmusp-2026-11'); assert.ok(d, 'propad Domovea'); assert.equal(d.cat, 'nesedi');
  assert.ok(ob.every(o => o.conf >= 0 && o.conf <= 100 && Array.isArray(o.ev) && o.chart && o.ring >= 1 && o.ring <= 4));
  const placed = O.place(O.rank(ob)); assert.ok(placed.every(o => o.x > 0 && o.x < 100 && o.y > 0 && o.y < 100));
});

test('nepravidelné platby rytmus nehlásí', () => {
  const irr = [3, 40, 9, 70, 15, 33, 5].reduce((acc, g, k) => { const d = C.addDays(acc.d, g); acc.list.push({ id: 'i' + k, source: 'GOORN', title: 'x', triggerDate: d, installments: [inst({ id: 'a', amountMinor: 319000, claimDate: d, invoicedAt: d, paidAt: d })] }); acc.d = d; return acc; }, { d: '2026-03-01', list: [] }).list;
  const ob = O.discover({ ...ctx, items: C.withStatus(C.flatten(irr), T), cases: irr, rok: null });
  assert.ok(!ob.some(o => o.id.startsWith('vzorec-go')));
});

test('zpětná vazba „nesedí“ stopu schová a ztiší kategorii', () => {
  const ob = O.discover(ctx), x = ob[0];
  const r = O.rank(ob, { [x.id]: 'no|' + x.cat });
  assert.ok(!r.some(o => o.id === x.id));
});

test('návštěva: první viděné stopy, kategorie, karty alba; druhá návštěva téhož dne nic nemění', () => {
  const ob = O.discover(ctx), s1 = O.visit({}, ob, T);
  assert.ok(s1 && s1.visits === 1 && s1.cats.prusecik === T && s1.album['c-prusecik'] === T);
  assert.equal(O.visit(s1, ob, T), null);
  const s2 = O.visit(s1, ob, '2026-12-11'); assert.equal(s2.visits, 2);
});

test('hádanka: odpověď = skutečný součet, trefa ±10 %, série po sobě jdoucích dnů', () => {
  const r = O.riddle(items, T); assert.ok(r && r.answerMinor > 0 && r.maxKc * 100 >= r.answerMinor);
  assert.deepEqual(O.judge(110000, 100000), { diffPct: 10, hit: true, close: true });
  assert.equal(O.judge(130000, 100000).hit, false);
  let s = O.answerRiddle({}, { id: 'a', answerMinor: 100000 }, 105000, '2026-12-08');
  s = O.answerRiddle(s, { id: 'b', answerMinor: 100000 }, 95000, '2026-12-09');
  s = O.answerRiddle(s, { id: 'c', answerMinor: 100000 }, 100000, '2026-12-10');
  assert.equal(s.streak.n, 3); assert.ok(s.album.hadanka3);
  s = O.answerRiddle(s, { id: 'd', answerMinor: 100000 }, 300000, '2026-12-11'); assert.equal(s.streak.n, 0);
});

test('rytmus hodin: tečky jen za 12 měsíců, ručička = dnešní den roku', () => {
  const r = O.rhythmClock(items, T);
  assert.ok(r.dots.every(d => d.d > C.addDays(T, -365) && d.d <= T && d.f >= 0 && d.f < 1));
  assert.ok(Math.abs(r.hand - 343 / 365) < 0.01);
  assert.ok(O.rhythmNote(r.srcs[0]).length > 10);
});
