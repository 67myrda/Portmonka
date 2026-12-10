// Ukázková data (demo režim): soudržnost a věrohodnost smyšlené sady (10. 12. 2026)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const fix = s => s.replace(/\.\/([a-z]+)\.js\?v=[\d.]+/g, './_d_$1.mjs');
for (const f of ['core', 'laborator', 'objevitel', 'demo']) fs.writeFileSync(new URL('./_d_' + f + '.mjs', import.meta.url), fix(fs.readFileSync(new URL('../js/' + f + '.js', import.meta.url), 'utf8')));
const C = await import('./_d_core.mjs'), L = await import('./_d_laborator.mjs'), D = await import('./_d_demo.mjs'), O = await import('./_d_objevitel.mjs');

const DAYS = ['2026-12-10', '2026-12-11', '2027-01-05', '2026-08-20', '2027-03-11', '2027-06-30'];

test('deterministické: stejný den = stejná data', () => {
  assert.deepEqual(D.demoData('2026-12-10'), D.demoData('2026-12-10'));
});

test('pravidlo podkladu Domovea (pozdější z návštěvy a servisu)', () => {
  assert.equal(D.dmClaim('2026-11-02', '2026-11-06'), '2026-12-11');
  assert.equal(D.dmClaim('2026-10-22', '2026-11-04'), '2026-11-11');
  assert.equal(D.dmClaim('2026-10-19', '2026-12-03'), '2026-12-11');
  assert.equal(D.dmClaim('2026-10-19', '2026-12-12'), '2027-01-11');
});

for (const T of DAYS) test('soudržnost k ' + T, () => {
  const d = D.demoData(T), items = C.withStatus(C.flatten(d.cases), T);
  // nic z budoucnosti v minulých krocích
  for (const i of items) {
    if (i.invoicedAt) assert.ok(i.invoicedAt <= T, 'faktura v budoucnu ' + i.title);
    if (i.paidAt) assert.ok(i.paidAt <= T && i.invoicedAt && i.paidAt >= i.invoicedAt, 'platba ' + i.title);
    if (i.conditionSatisfiedDate) assert.ok(i.conditionSatisfiedDate <= T, 'servis v budoucnu ' + i.title);
  }
  // Domoveo: provize = cena bez DPH × sazba, nárok podle pravidla podkladu
  for (const c of d.cases.filter(c => c.source === 'Domoveo.cz' && c.kind !== 'bonus')) {
    const i = c.installments[0];
    assert.ok([17, 25].includes(c.rate));
    assert.equal(i.amountMinor, Math.round(c.priceNetMinor * c.rate / 100));
    if (i.conditionSatisfiedDate) assert.equal(i.claimDate, D.dmClaim(c.triggerDate, i.conditionSatisfiedDate));
  }
  // roční přehled: marže uzavřeného měsíce = odservisované provize s podkladem 11. dalšího měsíce + 150 Kč za schůzku
  for (const r of Object.values(d.rok).filter(x => !x.prubezne)) {
    const pod = C.addMonths(r.obdobi + '-01', 1).slice(0, 7) + '-11';
    const prov = d.cases.filter(c => c.source === 'Domoveo.cz' && c.kind !== 'bonus' && c.installments[0].claimDate === pod && !c.installments[0].lostAt).reduce((a, c) => a + c.installments[0].amountMinor, 0);
    const held = Object.entries(d.schuzky.dny).filter(([k]) => k.startsWith(r.obdobi)).reduce((a, [, x]) => a + x.h, 0);
    assert.equal(r.schuzky, held); assert.equal(r.marzeMinor, prov + held * 15000, 'marže ' + r.obdobi);
  }
  // přehled měsíce se sčítá
  const m = d.mesic;
  assert.equal(m.pravdepodobneMinor, m.odservisovanoMinor + m.planMinor + m.schuzkyMinor);
  assert.equal(m.vseMinor, m.pravdepodobneMinor + m.bezTerminuMinor);
  // podklad = součet nefakturovaných položek s tímto nárokem
  for (const p of Object.values(d.podklady)) {
    const claim = C.addMonths(p.mesic + '-01', 1).slice(0, 7) + '-11';
    assert.equal(p.castkaMinor, items.filter(i => i.source === 'Domoveo.cz' && i.claimDate === claim && !i.invoicedAt && !i.lostAt).reduce((a, i) => a + i.amountMinor, 0));
  }
  // Úroda: inzeráty Pro-Factoru dají dohromady provizi města
  for (const c of d.cases.filter(c => c.source === 'Pro-Factor')) {
    const s = d.uroda.seeds.filter(x => x.k === c.id && !x.l).reduce((a, x) => a + x.c, 0);
    assert.equal(s, c.totalAmountMinor, 'inzeráty ' + c.title);
  }
});

test('věrohodné výchozí hodnoty Laboratoře a žádné „Ukázka“ v názvech', () => {
  const T = '2026-12-10', d = D.demoData(T), items = C.withStatus(C.flatten(d.cases), T);
  const b = L.baseline({ items, cases: d.cases, rok: d.rok, mesic: d.mesic, schuzky: d.schuzky, today: T });
  assert.ok(b.dmS >= 6 && b.dmS <= 16, 'schůzky ' + b.dmS);
  assert.ok(b.dmU >= 40 && b.dmU <= 75, 'úspěšnost ' + b.dmU);
  assert.ok(b.trzba >= 800000 && b.trzba <= 1600000, 'tržba ' + b.trzba);
  assert.ok(b.goW >= 0.3 && b.goW <= 1, 'montáže ' + b.goW);
  assert.ok(d.cases.every(c => !/Ukázka/.test(c.title)));
  assert.ok(items.some(i => i.st === 'READY'), 'v Teď je co fakturovat');
  const st = O.discover({ items, cases: d.cases, rok: d.rok, mesic: d.mesic, schuzky: d.schuzky, krOpen: [], today: T });
  assert.ok(st.length >= 5, 'Objevitel má co ukázat: ' + st.length);
});
