import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../js/krypto.js';
const k = {
  lots: [
    { id: 'a', coin: 'BTC', date: '2023-01-10', qty: 0.01, costMinor: 400000 },   // 4 000 Kč
    { id: 'b', coin: 'BTC', date: '2025-06-01', qty: 0.02, costMinor: 4000000 },  // 40 000 Kč
    { id: 'c', coin: 'ETH', date: '2026-03-01', qty: 1, costMinor: 6000000 }
  ],
  sales: [{ id: 's1', coin: 'BTC', date: '2026-12-01', qty: 0.015, proceedsMinor: 3000000 }] // 30 000 Kč
};
test('časový test: osvobozeno až den po 3. výročí, přestupný rok', () => {
  assert.equal(K.taxFreeFrom('2023-01-10'), '2026-01-11');
  assert.equal(K.isTaxFree('2023-01-10', '2026-01-10'), false);
  assert.equal(K.isTaxFree('2023-01-10', '2026-01-11'), true);
  assert.equal(K.taxFreeFrom('2024-02-29'), '2027-03-01');
});
test('FIFO: prodej bere nejdřív nejstarší dávku, zisk a osvobozená část', () => {
  const r = K.replay(k), s = r.sales[0];
  assert.deepEqual(s.parts.map(p => [p.lotId, +p.qty.toFixed(6), p.free]), [['a', 0.01, true], ['b', 0.005, false]]);
  assert.equal(s.costMinor, 400000 + 1000000);
  assert.equal(s.proceedsMinor - s.costMinor, s.profitMinor);
  assert.equal(s.freeProceedsMinor, 2000000);
  assert.ok(Math.abs(r.lots.find(l => l.id === 'b').left - 0.015) < 1e-12);
});
test('souhrn: hodnota, plus/mínus, limit a nejbližší dozrání', () => {
  const s = K.summary(k, '2026-12-06', { BTC: 2500000, ETH: 70000 });
  const btc = s.coins.find(c => c.coin === 'BTC');
  assert.equal(btc.costMinor, 3000000);            // zbylých 0,015 BTC z dávky b
  assert.equal(btc.valueMinor, 3750000);           // 0,015 × 2 500 000 Kč
  assert.equal(btc.plMinor, 750000);
  assert.equal(s.limit.usedMinor, 3000000); assert.equal(s.limit.over, false);
  assert.equal(s.nextRipe.id, 'b'); assert.equal(s.nextRipe.freeFrom, '2028-06-02');
  assert.equal(K.verdict(s.sales[0], s.limit).kind, 'limit');
});
test('bez kurzu se hodnota nepočítá a limit ignoruje stablecoiny i prodeje před 15. 2. 2025', () => {
  const s = K.summary(k, '2026-12-06', {});
  assert.equal(s.plMinor, null);
  const lim = K.yearLimit([{ coin: 'USDT', date: '2026-05-01', proceedsMinor: 9e7 }, { coin: 'BTC', date: '2025-02-01', proceedsMinor: 9e7 }, { coin: 'BTC', date: '2025-03-01', proceedsMinor: 2e6 }], 2025);
  assert.equal(lim.usedMinor, 2e6);
});
test('náhled prodeje nad limit a dostupné množství', () => {
  const p = K.previewSale(k, { coin: 'ETH', date: '2026-12-06', qty: 1, proceedsMinor: 8000000 }, '2026-12-06');
  assert.equal(p.limit.over, true); assert.equal(p.verdict.kind, 'tax');
  assert.ok(Math.abs(K.available(k, 'BTC', '2026-12-06') - 0.015) < 1e-12);
  assert.equal(K.available(k, 'ETH', '2026-02-01'), 0);
});
