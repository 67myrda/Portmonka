// Krypto – evidence nákupů (dávek), prodejů a daňových testů. Čisté funkce, žádný zápis.
// Částky v haléřích (Kč × 100), množství coinu jako číslo (float), data jako 'RRRR-MM-DD'.
// Daň (ZDP § 4, novela účinná 15. 2. 2025): časový test = držba DELŠÍ než 3 roky;
// hodnotový test = úhrn příjmů z převodu kryptoaktiv za rok do 100 000 Kč (stablecoiny/e-peněžní tokeny vyňaty).
// Appka je pomocník, ne daňové poradenství.

export const LIMIT_MINOR = 100000 * 100;
export const LIMIT_FROM = '2025-02-15';
export const STABLE = ['USDT', 'USDC', 'EURC', 'EURT', 'DAI', 'FDUSD', 'PYUSD', 'TUSD', 'USDE', 'EURI'];
const EPS = 1e-12;

export function addYears(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y + n, m - 1, d));
  if (t.getUTCMonth() !== m - 1) t.setUTCDate(0); // 29. 2. → 28. 2.
  return t.toISOString().slice(0, 10);
}
export function addDays(iso, n) { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
export const diffDays = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
// první den, kdy je prodej osvobozen časovým testem (držba přesahuje 3 roky)
export const taxFreeFrom = buyDate => addDays(addYears(buyDate, 3), 1);
export const isTaxFree = (buyDate, sellDate) => sellDate >= taxFreeFrom(buyDate);
export const isStable = sym => STABLE.includes(String(sym || '').toUpperCase());

// Projde prodeje v pořadí podle data a rozdělí je na dávky metodou FIFO (nejstarší nákup první).
// Vrací zbytky dávek a rozpad každého prodeje.
export function replay(k) {
  const lots = (k.lots || []).map(l => ({ ...l, left: l.qty })).sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  const sales = [...(k.sales || [])].sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  const out = [];
  for (const s of sales) {
    let need = s.qty; const parts = [];
    for (const l of lots) {
      if (need <= EPS) break;
      if (l.coin !== s.coin || (s.owner && l.owner && l.owner !== s.owner) || l.date > s.date || l.left <= EPS) continue;
      const q = Math.min(l.left, need); l.left -= q; need -= q;
      parts.push({ lotId: l.id, qty: q, costMinor: Math.round(l.costMinor * q / l.qty), buyDate: l.date, free: isTaxFree(l.date, s.date) });
    }
    const cost = parts.reduce((a, p) => a + p.costMinor, 0), sold = s.qty - Math.max(0, need);
    // příjem se rozdělí na části podle množství
    const pr = parts.map(p => ({ ...p, proceedsMinor: Math.round(s.proceedsMinor * p.qty / s.qty) }));
    out.push({ ...s, parts: pr, costMinor: cost, profitMinor: Math.round(s.proceedsMinor * sold / s.qty) - cost, missingQty: need > 1e-9 ? need : 0,
      freeProceedsMinor: pr.filter(p => p.free).reduce((a, p) => a + p.proceedsMinor, 0) });
  }
  return { lots, sales: out };
}

// Hodnotový test za rok: počítá všechny příjmy z prodejů (konzervativně i ty osvobozené časovým testem),
// jen prodeje od 15. 2. 2025 a bez stablecoinů. Směna coin za coin je také převod (proceeds = hodnota v Kč).
export function yearLimit(sales, year, owner) {
  const ys = sales.filter(s => s.date.slice(0, 4) === String(year) && s.date >= LIMIT_FROM && !isStable(s.coin) && (!owner || !s.owner || s.owner === owner));
  const used = ys.reduce((a, s) => a + s.proceedsMinor, 0);
  const notFree = ys.reduce((a, s) => a + s.proceedsMinor - (s.freeProceedsMinor || 0), 0);
  return { usedMinor: used, notFreeMinor: notFree, limitMinor: LIMIT_MINOR, over: used > LIMIT_MINOR, pct: Math.min(100, Math.round(used / LIMIT_MINOR * 100)) };
}

// Posouzení prodeje: co je bez daně a proč. Vrací 'time' | 'limit' | 'tax' | 'mixed'.
export function verdict(sale, limit) {
  if (sale.freeProceedsMinor >= sale.proceedsMinor - 1) return { kind: 'time', text: 'bez daně · časový test (držba přes 3 roky)' };
  if (isStable(sale.coin)) return { kind: 'tax', text: 'stablecoin · do limitu 100 000 Kč se nepočítá, ověř s účetní' };
  if (!limit.over) return { kind: 'limit', text: 'bez daně · letos do limitu 100 000 Kč' };
  if (sale.freeProceedsMinor > 0) return { kind: 'mixed', text: 'část bez daně (časový test), zbytek nejspíš k danění' };
  return { kind: 'tax', text: 'pozor · nejspíš k danění (limit 100 000 Kč překročen)' };
}

// Souhrn: dávky se zbytkem, přehled po coinech, hodnota podle kurzů (prices: {COIN: Kč za 1 ks}).
export function summary(k, today, prices = {}) {
  const r = replay(k), year = today.slice(0, 4);
  const open = r.lots.filter(l => l.left > EPS).map(l => {
    const costLeft = Math.round(l.costMinor * l.left / l.qty), p = prices[l.coin];
    const value = Number.isFinite(p) ? Math.round(l.left * p * 100) : null;
    const free = taxFreeFrom(l.date), held = diffDays(l.date, today), total = diffDays(l.date, free);
    return { ...l, costLeftMinor: costLeft, valueMinor: value, plMinor: value == null ? null : value - costLeft,
      freeFrom: free, ripe: today >= free, daysLeft: Math.max(0, diffDays(today, free)), progress: Math.min(100, Math.max(0, Math.round(held / total * 100))) };
  });
  const coins = {};
  for (const l of open) {
    const c = coins[l.coin] || (coins[l.coin] = { coin: l.coin, name: l.name || l.coin, qty: 0, costMinor: 0, valueMinor: 0, priced: true, lots: [], ripeQty: 0 });
    c.qty += l.left; c.costMinor += l.costLeftMinor; c.lots.push(l); if (l.ripe) c.ripeQty += l.left;
    if (l.valueMinor == null) c.priced = false; else c.valueMinor += l.valueMinor;
  }
  const list = Object.values(coins).map(c => ({ ...c, plMinor: c.priced ? c.valueMinor - c.costMinor : null, plPct: c.priced && c.costMinor ? Math.round((c.valueMinor - c.costMinor) / c.costMinor * 1000) / 10 : null }))
    .sort((a, b) => (b.valueMinor || b.costMinor) - (a.valueMinor || a.costMinor));
  const cost = open.reduce((a, l) => a + l.costLeftMinor, 0), allPriced = list.every(c => c.priced);
  const value = list.reduce((a, c) => a + (c.priced ? c.valueMinor : c.costMinor), 0);
  const realized = r.sales.filter(s => s.date.slice(0, 4) === year).reduce((a, s) => a + s.profitMinor, 0);
  const next = open.filter(l => !l.ripe).sort((a, b) => a.freeFrom.localeCompare(b.freeFrom))[0] || null;
  return { open, coins: list, sales: r.sales.slice().reverse(), costMinor: cost, valueMinor: value, allPriced, plMinor: allPriced ? value - cost : null,
    realizedYearMinor: realized, limit: yearLimit(r.sales, year), nextRipe: next };
}

// Množství k prodeji: kolik je k datu k dispozici (všechny dávky coinu nakoupené do data minus prodeje).
export function available(k, coin, date, owner) {
  const r = replay({ lots: k.lots, sales: (k.sales || []).filter(s => s.date <= date) });
  return r.lots.filter(l => l.coin === coin && l.date <= date && (!owner || !l.owner || l.owner === owner)).reduce((a, l) => a + l.left, 0);
}

// Náhled prodeje před uložením (FIFO rozpad + verdikt).
export function previewSale(k, sale, today) {
  const id = '__preview__', r = replay({ lots: k.lots, sales: [...(k.sales || []), { ...sale, id }] });
  const s = r.sales.find(x => x.id === id), lim = yearLimit(r.sales, sale.date.slice(0, 4));
  return { sale: s, limit: lim, verdict: verdict(s, lim) };
}

export const fmtQty = q => { const a = Math.abs(q); const d = a >= 100 ? 2 : a >= 1 ? 4 : 8; return q.toLocaleString('cs-CZ', { maximumFractionDigits: d }).replace(/ /g, ' '); };

// Běžné coiny → id v CoinGecko (kurzy). Ostatní se dohledají při přidání nákupu.
export const CG = { BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', ADA: 'cardano', XRP: 'ripple', DOT: 'polkadot', DOGE: 'dogecoin', LTC: 'litecoin', LINK: 'chainlink',
  AVAX: 'avalanche-2', MATIC: 'matic-network', POL: 'polygon-ecosystem-token', ATOM: 'cosmos', NEAR: 'near', TRX: 'tron', BNB: 'binancecoin', TON: 'the-open-network',
  XLM: 'stellar', SHIB: 'shiba-inu', UNI: 'uniswap', ARB: 'arbitrum', OP: 'optimism', SUI: 'sui', APT: 'aptos', INJ: 'injective-protocol', FET: 'fetch-ai', RNDR: 'render-token',
  RENDER: 'render-token', PEPE: 'pepe', KAS: 'kaspa', HBAR: 'hedera-hashgraph', ALGO: 'algorand', XMR: 'monero', ETC: 'ethereum-classic', USDT: 'tether', USDC: 'usd-coin' };
