// Portmonka 08 – UI nad deterministickým jádrem (core.js) a datovou vrstvou (store.js).
import * as C from './core.js?v=8.39';
import { createFirestoreStore, createMemoryStore } from './store.js?v=8.39';
import * as O from './orbit.js?v=8.39';
import * as U from './uroda.js?v=8.39';
import * as DM from './domoveo.js?v=8.39';
import * as INV from './invoice.js?v=8.39';
import * as KR from './krypto.js?v=8.39';
import * as FX from './fx.js?v=8.39';
import * as OS from './orbitscene.js?v=8.39';
import * as TS from './timescene.js?v=8.39';
import { startSky } from './sky.js?v=8.39';
import * as OB from './objevitel.js?v=8.39';
import * as LB from './laborator.js?v=8.39';
import * as OBS from './objscene.js?v=8.39';
import * as LBS from './labscene.js?v=8.39';
import * as TRI from './tri.js?v=8.39';

FX.setGuideElf({ src: TRI.elfSrc, mount: el => TRI.mountElves(el, 'pruvodce'), pose: TRI.setPose });

const DEMO = new URLSearchParams(location.search).has('demo');
const S = { podklady: {}, goornAdresy: {}, invoiceCfg: null, invoices: [], showInvCfg: false, tab: 'ted', user: null, cases: [], offers: null, uroda: null, schuzky: null, mesic: null, nabidkyDny: null, orbitSaved: null, dmView: 'week', dmAnchor: null, urView: 'week', urAnchor: null, urSpan: 6, grp: 'month', collapsed: new Set(), opened: new Set(), loaded: false, filter: 'all', q: '', open: null, incMode: 'month', sel: new Set(), misOpen: new Set(), showWhy: false, busy: false, err: null };
let store = null;

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const today = () => C.localToday();
const K = C.fmtKc;
const SRC = s => C.SOURCES[s] || { name: s, color: 'var(--mu)', key: 'x' };
const plural = (n, a, b, c) => n === 1 ? a : n >= 2 && n <= 4 ? b : c;

const ICON = {
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  reload: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>'
};
const MARK = '<svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="11" width="34" height="24" rx="8" fill="none" stroke="#5eead4" stroke-width="3"></rect><path d="M11 11 C11 4 29 4 29 11" fill="none" stroke="#b493ff" stroke-width="3" stroke-linecap="round"></path><circle cx="20" cy="23" r="4" fill="#5eead4"></circle><circle cx="31" cy="6" r="2" fill="#f5b84a"></circle></svg>';
const ELF = (pose = 'klid', size = 96) => `<img class="elfimg" src="${TRI.elfSrc(pose)}" alt="Skřítek Portmonky" width="${size}" height="${size}" loading="lazy">`;
const SI = (s, sz = 22) => SRC(s).icon ? `<img class="si" src="img/src/${SRC(s).icon}.webp?v=8.39" alt="" width="${sz}" height="${sz}" loading="lazy">` : SRC(s).emoji ? `<span class="si si-e" style="font-size:${Math.round(sz * .8)}px" aria-hidden="true">${SRC(s).emoji}</span>` : '';

function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); }

/* ---------------- data ---------------- */
function items() { return C.withStatus(C.flatten(S.cases), today()); }
function caseById(id) { return S.cases.find(c => c.id === id); }
function instById(cid, iid) { return caseById(cid)?.installments.find(i => i.id === iid); }
// Souhrn Orbitu do users/{uid}/config/orbit, aby ho viděl Ranní přehled. Zapisuje jen při změně.
async function orbitPublish() {
  try {
    if (!S.loaded || !store.saveOrbitSummary) return;
    const o = O.orbit(items(), today(), S.orbitCfg || undefined), x = { ym: o.ym, pct: o.pct, pctSure: o.pctSure, pctLikely: o.pctLikely, totalMinor: o.total, sureMinor: o.layers.sure, allMinor: o.layers.all };
    const p = S.orbitSaved;
    if (p && ['ym', 'pct', 'pctSure', 'pctLikely', 'totalMinor', 'sureMinor', 'allMinor'].every(k => p[k] === x[k])) return;
    x.at = new Date().toISOString(); await store.saveOrbitSummary(x); S.orbitSaved = x;
  } catch (e) { console.warn('orbit souhrn', e); }
}
async function reload() {
  try { const r = await store.load(); S.cases = r.cases; S.krypto = r.krypto || null; S.rok = r.rok || null; S.offers = r.offers || null; S.uroda = r.uroda || null; S.schuzky = DM.normSchuzky(r.schuzky || null); S.mesic = r.mesic || null; S.nabidkyDny = r.nabidkyDny || null; S.orbitSaved = r.orbitSaved || null; S.orbitCfg = r.orbitCfg || null; S.podklady = r.podklady || {}; S.goornAdresy = r.goornAdresy || {}; S.invoiceCfg = r.invoiceCfg || null; S.invoices = r.invoices || []; S.objevy = r.objevy || null; S.loaded = true; S.err = null; }
  catch (e) { console.error(e); S.err = 'Data se nepodařilo načíst: ' + (e.code || e.message); }
  render();
  orbitPublish();
  const bad = S.cases.filter(c => !C.integrity(c));
  if (bad.length) toast('Pozor: ' + bad.length + ' ' + plural(bad.length, 'případ má', 'případy mají', 'případů má') + ' nesedící součet splátek.');
}
async function run(fn, okMsg) {
  if (S.busy) return; S.busy = true;
  try { await fn(); await reload(); if (okMsg) toast(okMsg); return true; }
  catch (e) { console.error(e); toast('Nepovedlo se: ' + (e.code === 'permission-denied' ? 'Firestore zápis odmítl (pravidla).' : (e.message || e))); return false; }
  finally { S.busy = false; }
}

/* ---------------- KRYPTO: nákupy, prodeje, 3 roky, plus/mínus ---------------- */
const KR_PRICE_KEY = 'pm.kprices';
function krData() { const k = S.krypto || {}; return { coins: k.coins || {}, lots: k.lots || [], sales: k.sales || [] }; }
function krCg(sym, k) { return (k.coins[sym] && k.coins[sym].cg) || KR.CG[sym] || null; }
function krPricesCached() { try { const x = JSON.parse(localStorage.getItem(KR_PRICE_KEY) || 'null'); return x && x.p ? x : null; } catch (_) { return null; } }
async function krFetchPrices(force) {
  const k = krData(), syms = [...new Set(k.lots.map(l => l.coin))], ids = {};
  for (const s of syms) { const id = krCg(s, k); if (id) ids[s] = id; }
  const cached = krPricesCached();
  if (!force && cached && Date.now() - cached.at < 10 * 60e3 && syms.every(s => !ids[s] || cached.p[s] != null) && cached.img && cached.nm) { S.kprices = cached; return; }
  if (!Object.keys(ids).length) return;
  try {
    // coins/markets vrací kurz v Kč i logo coinu jedním dotazem
    const r = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=czk&ids=' + [...new Set(Object.values(ids))].join(','));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(), byId = {}, p = {}, img = {}, nm = {};
    for (const x of j || []) byId[x.id] = x;
    for (const [s, id] of Object.entries(ids)) { const x = byId[id]; if (!x) continue; if (Number.isFinite(x.current_price)) p[s] = x.current_price; if (typeof x.image === 'string' && /^https:\/\//.test(x.image)) img[s] = x.image; if (x.name) nm[s] = String(x.name).slice(0, 40); }
    S.kprices = { p, img, nm, at: Date.now() }; try { localStorage.setItem(KR_PRICE_KEY, JSON.stringify(S.kprices)); } catch (_) {}
    S.kpriceErr = null;
  } catch (e) { S.kpriceErr = 'Kurzy se nepodařilo načíst (' + (e.message || e) + ').'; if (cached) S.kprices = cached; }
  if (S.tab === 'krypto') render();
}
async function krLookup(sym) {
  try { const r = await fetch('https://api.coingecko.com/api/v3/search?query=' + encodeURIComponent(sym)); const j = await r.json();
    const c = (j.coins || []).find(x => String(x.symbol).toUpperCase() === sym) || null; return c ? { cg: c.id, name: c.name } : null; } catch (_) { return null; }
}
const krPl = (v, pct) => v == null ? '<span class="meta">kurz chybí</span>' : `<b style="color:${v >= 0 ? 'var(--green)' : 'var(--coral)'}">${v >= 0 ? '+' : '−'}${K(Math.abs(v))}${pct != null ? ` · ${pct >= 0 ? '+' : '−'}${Math.abs(pct).toLocaleString('cs-CZ')} %` : ''}</b>`;
function krRing(l) {
  return `<span class="kring${l.ripe ? ' ripe' : ''}" style="--p:${l.progress}" title="${l.ripe ? 'bez daně' : 'zbývá ' + l.daysLeft + ' dní'}"><i>${l.ripe ? '✓' : Math.round(l.progress) + '%'}</i></span>`;
}
function krLogo(sym) {
  if (KR.CG[sym]) return `<span class="kcoin3" data-coin3="${esc(sym)}"><img class="klogo" src="img/coin/${esc(sym)}.svg?v=8.39" alt="" width="38" height="38"></span>`;
  const u = S.kprices && S.kprices.img && S.kprices.img[sym];
  if (u) return `<img class="klogo" src="${esc(u)}" alt="" width="38" height="38" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'klogo kfb',textContent:'${esc(sym).slice(0, 4)}'}))">`;
  return `<span class="klogo kfb">${esc(sym).slice(0, 4)}</span>`;
}
// KRYPTO-1 Trezor (Myrda 11. 12. 2026): číselník trezoru, každá dávka = prstenec, který se plní ke 3 letům; dozrálá zazáří zlatě.
const KR_COL = { BTC: '#f7931a', ETH: '#8ea4ff', SOL: '#5eead4', NEAR: '#9be37a', ADA: '#6ea8ff', XRP: '#c3bde6', DOT: '#ff9ecf', USDT: '#4ade9b' };
const krCol = c => KR_COL[c] || ['#f0abfc', '#fbbf24', '#93a5ff', '#86efac', '#fda4af'][[...c].reduce((a, x) => a + x.charCodeAt(0), 0) % 5];
function krVault(sm, ageMin) {
  const all = sm.open.slice().sort((a, b) => a.date.localeCompare(b.date)), MAX = 8;
  const lots = all.length > MAX ? all.slice().sort((a, b) => (a.ripe - b.ripe) || a.daysLeft - b.daysLeft).slice(0, MAX).sort((a, b) => a.date.localeCompare(b.date)) : all;
  const cx = 200, cy = 200, R0 = 156, step = Math.max(10, Math.min(15, 88 / Math.max(1, lots.length)));
  const ticks = Array.from({ length: 60 }, (_, k) => { const a = k / 60 * 2 * Math.PI, r2 = k % 5 ? 178 : 170; return `<path d="M${(cx + 186 * Math.cos(a)).toFixed(1)} ${(cy + 186 * Math.sin(a)).toFixed(1)} L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(cy + r2 * Math.sin(a)).toFixed(1)}"/>`; }).join('');
  const rings = lots.map((l, k) => { const r = R0 - k * step, c = krCol(l.coin), p = Math.min(0.9999, Math.max(0.004, l.progress / 100)), a1 = -Math.PI / 2 + 2 * Math.PI * p;
    const tip = `${l.coin} · nákup ${C.fmtDate(l.date)} · ${l.ripe ? 'bez daně' : Math.round(l.progress) + ' %, zbývá ' + l.daysLeft + ' ' + plural(l.daysLeft, 'den', 'dny', 'dní')}`;
    return `<g class="kvr${l.ripe ? ' ripe' : ''}" style="--c:${c};animation-delay:${(k * 0.12).toFixed(2)}s"><title>${esc(tip)}</title><circle cx="${cx}" cy="${cy}" r="${r}" class="kvt" stroke-width="${step - 5}"/>
      <path d="M${cx} ${cy - r} A${r} ${r} 0 ${p > 0.5 ? 1 : 0} 1 ${(cx + r * Math.cos(a1)).toFixed(1)} ${(cy + r * Math.sin(a1)).toFixed(1)}" class="kva" stroke-width="${step - 5}" pathLength="1" style="--p:${p.toFixed(4)}"/></g>`; }).join('');
  const inner = Math.max(44, R0 - lots.length * step - 4), ripe = all.filter(l => l.ripe).length;
  const legend = lots.slice().reverse().map(l => `<div class="kvl" style="--c:${krCol(l.coin)}">${KR.CG[l.coin] ? `<img src="img/coin/${esc(l.coin)}.svg?v=8.39" alt="" width="20" height="20">` : '<i></i>'}<b>${esc(l.coin)} ${l.date.slice(0, 4)}</b><span>${l.ripe ? 'bez daně ✓' : Math.round(l.progress) + ' % · ' + C.fmtDateShort(l.freeFrom) + ' ' + l.freeFrom.slice(2, 4)}</span></div>`).join('');
  return `<div class="k" style="color:var(--c-kr)">Trezor · co držíš</div>
    <div class="kvwrap"><div class="d3box kvbox" data-kind="trezor" data-d3='${esc(JSON.stringify({ hub: inner, rings: lots.map((l, k) => ({ r: R0 - k * step, w: step - 5, p: Math.min(1, l.progress / 100), c: krCol(l.coin), ripe: !!l.ripe, s: KR.CG[l.coin] ? l.coin : null })) }))}'><svg class="kvsvg${ripe ? ' hasripe' : ''}" viewBox="0 0 400 400" role="img" aria-label="Trezor: ${lots.length} ${plural(lots.length, 'dávka', 'dávky', 'dávek')}, ${ripe} bez daně">
      <circle cx="${cx}" cy="${cy}" r="194" class="kvdoor"/><g class="kvticks">${ticks}</g>${rings}
      <circle cx="${cx}" cy="${cy}" r="${inner}" class="kvhub"/>
      <text x="${cx}" y="${cy - 12}" class="kvl1">V TREZORU</text>
      <text x="${cx}" y="${cy + 14}" class="kvl2" data-roll="kr-val" data-v="${Math.round(sm.valueMinor / 100)}">${esc(K(sm.valueMinor))}</text>
      <text x="${cx}" y="${cy + 34}" class="kvl3">vloženo ${esc(K(sm.costMinor))}</text></svg></div>
      <div class="kvside"><div class="kvpl">${sm.plMinor == null ? '<span class="meta">u některých coinů chybí kurz</span>' : `<span class="meta">teď</span> ${krPl(sm.plMinor, null)}`}</div>${legend}${all.length > MAX ? `<div class="meta">+ ${all.length - MAX} dalších dávek níž</div>` : ''}
        <div class="meta">${ageMin == null ? 'kurzy se načítají…' : 'kurzy CoinGecko před ' + ageMin + ' min'}${S.kpriceErr ? ' · ' + esc(S.kpriceErr) : ''} · <a href="#" data-a="kr-refresh">obnovit</a></div></div></div>
    <div class="btns"><button type="button" class="btn solid" data-a="kr-buy">+ Zapsat nákup</button>${sm.coins.length ? '<button type="button" class="btn ghost" data-a="kr-sell">Prodáno…</button>' : ''}</div>
    <div class="meta" style="margin-top:6px">Každý prstenec = jedna dávka, plný = 3 roky držby (bez daně).${TRI.is3d() ? ' Ťukni na trezor a otevře se.' : ''}</div>`;
}
function viewKrypto() {
  const k = krData(), T = today();
  if (!S.kprices) S.kprices = krPricesCached();
  if (!S.kfetched) { S.kfetched = true; setTimeout(() => krFetchPrices(false), 0); }
  const sm = KR.summary(k, T, (S.kprices && S.kprices.p) || {});
  const ageMin = S.kprices ? Math.round((Date.now() - S.kprices.at) / 60e3) : null;
  const lim = sm.limit, yr = T.slice(0, 4);
  const coinCard = c => `<section class="card kcoin"><div class="kch">${krLogo(c.coin)}<div class="l"><b>${esc(c.coin)}</b><span>${esc((S.kprices && S.kprices.nm && S.kprices.nm[c.coin]) || ((k.coins[c.coin] || {}).name !== c.coin && (k.coins[c.coin] || {}).name) || '')} · ${KR.fmtQty(c.qty)} ks</span></div>
      <div class="kr"><div class="mono">${c.priced ? K(c.valueMinor) : '–'}</div><div>${krPl(c.plMinor, c.plPct)}</div></div></div>
      <div class="meta">vloženo ${K(c.costMinor)}${c.ripeQty > 0 ? ` · <b style="color:var(--gold)">${KR.fmtQty(c.ripeQty)} ks už bez daně</b>` : ''}</div>
      ${c.lots.map(l => `<div class="row klot"><div class="kl">${krRing(l)}</div><div class="l"><b>${C.fmtDateShort(l.date)} ${l.date.slice(0, 4)} · ${KR.fmtQty(l.left)}${l.left < l.qty - 1e-12 ? ' z ' + KR.fmtQty(l.qty) : ''} ks</b>
        <span>${l.ripe ? 'bez daně od ' + C.fmtDateShort(l.freeFrom) + ' ' + l.freeFrom.slice(0, 4) : 'bez daně od ' + C.fmtDateShort(l.freeFrom) + ' ' + l.freeFrom.slice(0, 4) + ' · zbývá ' + l.daysLeft + ' ' + plural(l.daysLeft, 'den', 'dny', 'dní')}${l.where ? ' · ' + esc(l.where) : ''}${l.owner ? ' · ' + esc(l.owner) : ''}</span></div>
        <div class="kr"><div class="mono">${K(l.costLeftMinor)}</div><div>${krPl(l.plMinor, null)}</div></div>
        <button type="button" class="ibtn" data-a="kr-edit" data-id="${esc(l.id)}" aria-label="Upravit nákup">✎</button></div>`).join('')}
      <div class="btns"><button type="button" class="btn solid" data-a="kr-sell" data-coin="${esc(c.coin)}">Prodáno…</button><button type="button" class="btn ghost" data-a="kr-buy" data-coin="${esc(c.coin)}">+ Nákup ${esc(c.coin)}</button></div></section>`;
  const sales = sm.sales.slice(0, 30).map(s => { const v = KR.verdict(s, KR.yearLimit(sm.sales, s.date.slice(0, 4))); return `<div class="row"><div class="l"><b>${C.fmtDateShort(s.date)} ${s.date.slice(0, 4)} · ${KR.fmtQty(s.qty)} ${esc(s.coin)}${s.swap ? ' · směna' : ''}</b><span class="kv ${v.kind}">${esc(v.text)}</span></div>
    <div class="kr"><div class="mono">${K(s.proceedsMinor)}</div><div>${krPl(s.profitMinor, null)}</div></div><button type="button" class="ibtn" data-a="kr-unsell" data-id="${esc(s.id)}" aria-label="Smazat prodej">🗑</button></div>`; }).join('');
  return `<div class="grid">
  <div class="hero">
    <section class="card kvault">${krVault(sm, ageMin)}</section>
    <section class="card"><div class="k">Daně ${yr} · limit 100 000 Kč (příjmy z prodejů)</div>
      <div class="obar sm" style="margin-top:10px"><i class="${lim.over ? 'l' : 's'}" style="width:${lim.pct}%"></i></div>
      <div class="meta">letos prodáno za ${K(lim.usedMinor)} z 100 000 Kč${lim.over ? ' · <b style="color:var(--coral)">limit překročen – co není přes 3 roky, je nejspíš k danění</b>' : ''}. Realizovaný výsledek letos ${krPl(sm.realizedYearMinor, null)}.</div>
      ${sm.nextRipe ? `<div class="meta" style="margin-top:8px">⏳ Nejbližší bez daně: <b>${KR.fmtQty(sm.nextRipe.left)} ${esc(sm.nextRipe.coin)}</b> od ${C.fmtDateShort(sm.nextRipe.freeFrom)} ${sm.nextRipe.freeFrom.slice(0, 4)} (za ${sm.nextRipe.daysLeft} ${plural(sm.nextRipe.daysLeft, 'den', 'dny', 'dní')}).</div>` : ''}
      <div class="meta" style="margin-top:8px;font-size:11.5px">Časový test: bez daně, když držba přesáhne 3 roky (prodej nejdřív den po 3. výročí). Prodej bere nejstarší nákupy první. Pomocník, ne daňové poradenství.</div>
    </section>
  </div>
  ${sm.coins.length ? sm.coins.map(coinCard).join('') : `<section class="card"><div class="meta">Zatím žádný nákup. Ťukni na „Zapsat nákup“ – stačí datum, coin, kolik Kč a kolik kusů.</div></section>`}
  ${sales ? `<section class="card"><div class="k">Prodeje a směny</div>${sales}</section>` : ''}
  </div>`;
}
const krOwnerSel = v => `<label class="f">Čí nákup<select name="owner"><option value="Myrda"${v === 'Myrda' ? ' selected' : ''}>Myrda</option><option value="Monča"${v === 'Monča' ? ' selected' : ''}>Monča</option></select></label>`;
function krNum(s) { const n = Number(String(s).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; }
async function krSave(next, why, msg) { return run(() => store.saveKrypto(next, why), msg); }
function openKrBuy(coin, lot) {
  const k = krData(), T = today(), syms = [...new Set([...Object.keys(KR.CG), ...Object.keys(k.coins)])].sort();
  modal(lot ? 'Upravit nákup' : 'Zapsat nákup', 'Krypto', `
    <datalist id="krsyms">${syms.map(s => `<option value="${s}">`).join('')}</datalist>
    <label class="f">Coin (zkratka)<input name="coin" list="krsyms" required autocapitalize="characters" value="${esc(lot ? lot.coin : coin || '')}" placeholder="BTC, ETH, SOL…"></label>
    <label class="f">Datum nákupu<input name="date" type="date" required value="${lot ? lot.date : T}" max="${T}"></label>
    <label class="f">Zaplaceno v Kč (včetně poplatku)<input name="cost" inputmode="decimal" required value="${lot ? lot.costMinor / 100 : ''}" placeholder="např. 2 500"></label>
    <label class="f">Kolik kusů jsi dostal<input name="qty" inputmode="decimal" required value="${lot ? String(lot.qty).replace('.', ',') : ''}" placeholder="např. 0,00123"></label>
    <label class="f">Kde<input name="where" value="${esc(lot ? lot.where || '' : 'Revolut')}" placeholder="Revolut, burza, Tangem…"></label>
    ${krOwnerSel(lot ? lot.owner : 'Myrda')}
    ${lot ? '<label class="f chkl"><input type="checkbox" name="del"> Smazat tento nákup</label>' : ''}
    <div class="help">Do 3 let se počítá od data nákupu. Kurz se dohledá podle zkratky (CoinGecko).</div>`, async f => {
      const sym = val(f, 'coin').toUpperCase().replace(/[^A-Z0-9]/g, ''), date = val(f, 'date'), cost = krNum(val(f, 'cost')), qty = krNum(val(f, 'qty'));
      const next = { coins: { ...k.coins }, lots: [...k.lots], sales: [...k.sales] };
      if (lot && f.querySelector('[name=del]')?.checked) {
        if (next.sales.some(s => s.coin === lot.coin)) throw new Error('Nákup má navázané prodeje téhož coinu – nejdřív smaž prodeje, ať sedí výpočet.');
        next.lots = next.lots.filter(l => l.id !== lot.id); await krSave(next, 'KRYPTO_LOT_DELETED', 'Nákup smazán.'); return;
      }
      if (!sym) throw new Error('Zadej zkratku coinu');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > T) throw new Error('Datum nákupu nesmí být v budoucnu');
      if (!(cost > 0)) throw new Error('Zadej, kolik Kč jsi zaplatil');
      if (!(qty > 0)) throw new Error('Zadej množství coinu');
      if (!next.coins[sym]) { const found = KR.CG[sym] ? { cg: KR.CG[sym], name: sym } : await krLookup(sym); next.coins[sym] = found || { cg: null, name: sym }; }
      const row = { id: lot ? lot.id : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), coin: sym, date, qty, costMinor: Math.round(cost * 100), where: val(f, 'where') || null, owner: val(f, 'owner') || null };
      next.lots = lot ? next.lots.map(l => l.id === lot.id ? row : l) : [...next.lots, row];
      S.kfetched = false; await krSave(next, lot ? 'KRYPTO_LOT_UPDATED' : 'KRYPTO_LOT_CREATED', lot ? 'Nákup upraven.' : 'Nákup uložen. Odpočet 3 let běží.');
      if (!lot) { FX.ding([660, 990]); FX.hopElf(); }
    }, lot ? 'Uložit' : 'Zapsat nákup');
}
function openKrSell(coin) {
  const k = krData(), T = today(), coins = [...new Set(k.lots.map(l => l.coin))].filter(c => KR.available(k, c, T) > 1e-12);
  if (!coins.length) { toast('Není co prodat.'); return; }
  const c0 = coins.includes(coin) ? coin : coins[0];
  const f = modal('Prodej nebo směna', 'Krypto', `
    <label class="f">Coin<select name="coin">${coins.map(c => `<option${c === c0 ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="f">Datum prodeje<input name="date" type="date" required value="${T}" max="${T}"></label>
    <label class="f">Kolik kusů<span style="display:flex;gap:8px"><input name="qty" inputmode="decimal" required style="flex:1"><button type="button" class="btn ghost" data-kr-all>vše</button></span></label>
    <label class="f">Kolik Kč přišlo (po poplatku)<input name="kc" inputmode="decimal" required placeholder="např. 3 200"></label>
    <label class="f chkl"><input type="checkbox" name="swap"> Směna za jiný coin (Kč nepřišly – hodnotu výše zadej v Kč)</label>
    ${krOwnerSel('Myrda')}
    <div class="help" data-krp></div>`, async form => {
      const sym = val(form, 'coin'), date = val(form, 'date'), qty = krNum(val(form, 'qty')), kc = krNum(val(form, 'kc')), swap = form.querySelector('[name=swap]').checked;
      if (!(qty > 0)) throw new Error('Zadej množství');
      if (!(kc >= 0)) throw new Error('Zadej částku v Kč');
      if (date > T) throw new Error('Datum nesmí být v budoucnu');
      const av = KR.available(k, sym, date);
      if (qty > av + 1e-12) throw new Error('K datu prodeje máš jen ' + KR.fmtQty(av) + ' ' + sym + '.');
      const sale = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), coin: sym, date, qty, proceedsMinor: Math.round(kc * 100), swap: swap || null, owner: val(form, 'owner') || null, caseId: null };
      const ok = await run(async () => {
        if (!swap && sale.proceedsMinor > 0) {
          const r = C.buildInstallments({ source: 'Krypto', triggerDate: date, totalMinor: sale.proceedsMinor });
          sale.caseId = await store.createCase({ source: 'Krypto', title: 'Prodej ' + KR.fmtQty(qty) + ' ' + sym, triggerDate: date, triggerType: SRC('Krypto').trigger, kind: 'case', totalAmountMinor: r.totalAmountMinor, note: 'Zapsáno z krypto evidence' }, r.installments);
        }
        await store.saveKrypto({ ...k, sales: [...k.sales, sale] }, 'KRYPTO_SOLD');
      }, swap ? 'Směna zapsána.' : 'Prodej zapsán a propsán do příjmu.');
      if (ok && !swap) FX.celebratePaid();
    }, 'Zapsat prodej');
  const prev = () => {
    const el = f.querySelector('[data-krp]'), sym = val(f, 'coin'), date = val(f, 'date') || T, qty = krNum(val(f, 'qty')), kc = krNum(val(f, 'kc'));
    const av = KR.available(k, sym, date);
    if (!(qty > 0) || !(kc >= 0)) { el.innerHTML = 'K dispozici ' + KR.fmtQty(av) + ' ' + esc(sym) + '.'; return; }
    if (qty > av + 1e-12) { el.innerHTML = '<b style="color:var(--coral)">Máš jen ' + KR.fmtQty(av) + ' ' + esc(sym) + '.</b>'; return; }
    const p = KR.previewSale(k, { coin: sym, date, qty, proceedsMinor: Math.round(kc * 100) }, T), s = p.sale;
    el.innerHTML = `<b class="kv ${p.verdict.kind}">${esc(p.verdict.text)}</b><br>Bere se z nákupů: ${s.parts.map(x => C.fmtDateShort(x.buyDate) + ' ' + x.buyDate.slice(0, 4) + ' (' + KR.fmtQty(x.qty) + (x.free ? ', přes 3 roky' : '') + ')').join(', ')}<br>Výsledek: ${krPl(s.profitMinor, null)} · letos s tímhle ${K(p.limit.usedMinor)} z 100 000 Kč`;
  };
  f.addEventListener('input', prev); f.addEventListener('change', prev);
  f.querySelector('[data-kr-all]').addEventListener('click', () => { f.querySelector('[name=qty]').value = String(KR.available(k, val(f, 'coin'), val(f, 'date') || T)).replace('.', ','); prev(); });
  prev();
}
function openKrUnsell(id) {
  const k = krData(), s = k.sales.find(x => x.id === id); if (!s) return;
  modal('Smazat prodej?', 'Krypto', `<div class="help">Prodej ${KR.fmtQty(s.qty)} ${esc(s.coin)} z ${C.fmtDateShort(s.date)} se odebere z evidence a coiny se vrátí do nákupů.${s.caseId ? ' Příjem v záložce Případy (zdroj Krypto) zůstane – smaž ho tam, pokud byl zápis chybný.' : ''}</div>`,
    async () => { await krSave({ ...k, sales: k.sales.filter(x => x.id !== id) }, 'KRYPTO_SALE_DELETED', 'Prodej smazán.'); }, 'Smazat');
}

/* ---------------- kostra ---------------- */
// Pohledy: velký barevný název uprostřed, okolní názvy v jedné řadě se zmenšují a překrývají; tečky, šipky, tažení prstem (7. 12. 2026)
const PV = [['ted', 'Teď', '#5eead4'], ['orbit', 'Orbit', '#93a5ff'], ['uroda', 'Úroda', '#86efac'], ['domoveo', 'Domoveo', '#6ea8ff'], ['prijem', 'Příjem', '#f5b84a'], ['pripady', 'Případy', '#f0abfc'],
  ['souhrn', 'Souhrn', '#c084fc'], ['faktury', 'Faktury', '#fb923c'], ['krypto', 'Krypto', '#fbbf24'], ['obj', 'Objevitel', '#7dd3fc'], ['lab', 'Laboratoř', '#bef264'], ['help', 'Vysvětlivky', '#f0abfc']];
function pvGo(d) { const i = PV.findIndex(t => t[0] === S.tab), n = Math.max(0, Math.min(PV.length - 1, (i < 0 ? 0 : i) + d)); if (PV[n][0] === S.tab) return; pvSet(PV[n][0]); }
function pvSet(t) { const a = PV.findIndex(x => x[0] === S.tab), b = PV.findIndex(x => x[0] === t); S.pvDir = b > a ? 'r' : 'l'; S.tab = t; S.menu = false; document.documentElement.classList.remove('navhid'); render(); scrollTo(0, 0); }
function header() {
  const ci = Math.max(0, PV.findIndex(t => t[0] === S.tab)), cur = PV[ci], light = document.documentElement.dataset.theme === 'light';
  // pozice: názvy se řadí podle své šířky; čím dál od aktuálního, tím menší a víc se překrývají
  const scl = ad => ad === 0 ? 1 : Math.max(.38, .5 - (ad - 1) * .06), wid = (t, ad) => (t[1].length * 24 + 12) * scl(ad), pos = { 0: 0 };
  for (const sg of [1, -1]) for (let ad = 1; ad <= 3; ad++) { const k = ci + sg * ad; if (k < 0 || k >= PV.length) break; const prev = pos[sg * (ad - 1)];
    pos[sg * ad] = prev + sg * (wid(PV[k - sg], ad - 1) / 2 + wid(PV[k], ad) / 2) * (ad === 1 ? 1.06 : Math.max(.8, 1 - (ad - 1) * .08)); }
  const names = PV.map((t, k) => { const d = k - ci, ad = Math.abs(d); if (pos[d] == null) return '';
    const x = Math.round(pos[d]), sc = scl(ad), op = d === 0 ? 1 : Math.max(.2, .8 - ad * .15);
    return `<button type="button" class="pvn${d === 0 ? ' on' : ''}${t[3] ? ' soon' : ''}" data-a="tab" data-t="${t[0]}" style="--x:${x}px;--s:${sc};--o:${op};--c:${t[2]};z-index:${10 - ad}"${d === 0 ? ' aria-current="page"' : ''} tabindex="${ad > 2 ? -1 : 0}">${t[1]}</button>`; }).join('');
  const dots = PV.map((t, k) => `<button type="button" class="pvd${k === ci ? ' on' : ''}${t[3] ? ' soon' : ''}" data-a="tab" data-t="${t[0]}" style="--c:${t[2]}" aria-label="${t[1]}${t[3] ? ' (připravuju)' : ''}"></button>`).join('');
  const RO = !!(S.user && S.user.readOnly);
  const tools = [...(RO ? [] : [['add', ICON.plus + 'Přidat záznam']]), ['theme', (light ? '🌙 Tmavé' : '☀️ Světlé') + ' téma'], ['sound', (FX.isSound() ? '🔔 Zvuk zapnutý' : '🔕 Zvuk vypnutý')], ['calm', FX.isCalm() ? '🌙 Klidný režim zapnutý' : '✨ Animace zapnuté'], ...(TRI.can3d() ? [['tri', TRI.is3d() ? '🧊 3D zapnuté' : '🎨 Kreslené bez 3D']] : []), ['help-go', '❓ Vysvětlivky'], ['reload', ICON.reload + 'Obnovit data'], ...(DEMO || RO ? [] : [['share', '👀 Sdílení']]), ['logout', ICON.out + (DEMO ? 'Ukončit ukázku' : 'Odhlásit')]];
  return `<header class="top pvtop"><div class="top-in">
    <div class="brand"><img class="logo" src="img/logo-96.webp?v=8.39" alt="" width="40" height="40"><b class="wm pvwm">Portmonka</b>${DEMO ? '<span class="demo">UKÁZKA</span>' : ''}${RO ? '<span class="demo ro-b" title="Data vlastníka, bez možnosti změn">JEN PROHLÍŽENÍ</span>' : ''}</div>
    <button type="button" class="ibtn pvmore${S.menu ? ' on' : ''}" data-a="menu" aria-expanded="${!!S.menu}" aria-label="Nabídka: přidat, téma, zvuk, klidný režim, obnovit, odhlásit"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg></button></div>
    ${S.menu ? `<div class="pvmenu">${tools.map(([k, l]) => `<button type="button" class="${k === 'add' ? 'btn solid' : 'btn ghost'}" data-a="${k}">${l}</button>`).join('')}</div>` : ''}
    <nav class="pv" aria-label="Pohledy" style="--c:${cur[2]}">
      <div class="pvrow"><button type="button" class="pva" data-a="pv-prev" aria-label="Předchozí pohled" ${ci === 0 ? 'disabled' : ''}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="pvstrip${S.pvDir ? ' from-' + S.pvDir : ''}">${names}</div>
        <button type="button" class="pva" data-a="pv-next" aria-label="Další pohled" ${ci === PV.length - 1 ? 'disabled' : ''}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
      <div class="pvdots">${dots}</div></nav>
  </header>`;
}
let lastTab = null;
function render() {
  document.documentElement.classList.toggle('ro', !!(S.user && S.user.readOnly));
  const app = $('#app');
  if (!S.user) {
    app.innerHTML = `<div class="wrap"><section class="login card"><img class="logo big" src="img/logo-96.webp?v=8.39" alt="Logo Portmonky" width="96" height="96">
      <h1 class="wm">Portmonka</h1><p>Zvědavý účetní skřítek. Přihlas se přes Google, data se ukládají do tvého zabezpečeného prostoru ve Firestore.</p>
      <div class="btns" style="justify-content:center;margin-top:18px"><button type="button" class="btn solid" data-a="login">Přihlásit přes Google</button>
      <a class="btn ghost" href="?demo=1" style="text-decoration:none;display:inline-flex;align-items:center">Prohlédnout s ukázkovými daty</a></div></section></div>`;
    return;
  }
  const I = items();
  let body = '';
  if (!S.loaded) body = `<div class="empty">${ELF('pracuje', 120)}<div>Načítám…</div></div>`;
  else if (S.tab === 'ted') body = viewTed(I);
  else if (S.tab === 'prijem') body = viewPrijem(I);
  else if (S.tab === 'pripady') body = viewPripady(I);
  else if (S.tab === 'souhrn') body = viewSouhrn(I);
  else if (S.tab === 'orbit') body = viewOrbit(I);
  else if (S.tab === 'uroda') body = viewUroda();
  else if (S.tab === 'domoveo') body = viewDomoveo();
  else if (S.tab === 'krypto') body = viewKrypto();
  else if (S.tab === 'faktury') body = viewFaktury(I);
  else if (S.tab === 'obj') body = viewObj(I);
  else if (S.tab === 'lab') body = viewLab(I);
  else if (S.tab === 'help') body = viewHelp();
  else body = viewSoon(S.tab);
  app.innerHTML = `<div class="wrap">${header()}${S.err ? `<div class="warnbox" style="margin-bottom:14px">${esc(S.err)}</div>` : ''}${body}
    <div class="foot">Portmonka 08 · ${DEMO ? 'ukázková data, nic se neukládá' : esc(S.user.email) + (S.user.readOnly ? ' · jen prohlížení dat ' + esc(S.user.ownerEmail || 'vlastníka') : '')} · Matematika = aplikace, interpretace = Skřítek.</div></div>`;
  const entering = lastTab !== S.tab; lastTab = S.tab; if (entering) app.classList.add('enter'); else app.classList.remove('enter');
  FX.autoRoll(app, S.tab); FX.rollAll(app); OS.mountAll(app); TS.mountAll(app); OBS.mountAll(app); LBS.mountAll(app); TRI.mountAll(app, S.tab); TRI.closeup($('#zblizka')); startSky();
}

// Mise: zdroj se 3+ položkami se sbalí do jednoho řádku (den podkladu Domovea = hodně zakázek). Ťuk rozbalí.
function misItem(i, sub) {
  return `<div class="act${sub ? ' sub' : ''}"><input class="chk" type="checkbox" data-a="sel" data-c="${i.caseId}" data-i="${i.id}" aria-label="Vybrat ${esc(i.title)}" ${S.sel.has(i.caseId + '|' + i.id) ? 'checked' : ''}>
        ${SI(i.source, sub ? 24 : 32)}
        <div class="l" data-a="open" data-c="${i.caseId}"><b>${sub ? '' : esc(SRC(i.source).name) + ' · '}${esc(i.title)}</b><span>${esc(i.label)} · nárok od ${C.fmtDateShort(i.claimDate)}</span></div>
        <span class="amt">${K(i.amountMinor)}</span></div>`;
}
function misList(ready) {
  const by = new Map(); for (const i of ready) { if (!by.has(i.source)) by.set(i.source, []); by.get(i.source).push(i); }
  let out = '';
  for (const [src, xs] of by) {
    if (xs.length < 3) { out += xs.map(i => misItem(i)).join(''); continue; }
    const open = S.misOpen.has(src), nSel = xs.filter(i => S.sel.has(i.caseId + '|' + i.id)).length;
    out += `<div class="act grp${open ? ' open' : ''}"><input class="chk" type="checkbox" data-a="selsrc" data-s="${esc(src)}" aria-label="Vybrat vše: ${esc(SRC(src).name)}" ${nSel === xs.length ? 'checked' : ''}${nSel && nSel < xs.length ? ' data-part="1"' : ''}>
        ${SI(src, 32)}
        <div class="l" data-a="mis-tog" data-s="${esc(src)}" role="button" tabindex="0"><b>${esc(SRC(src).name)}</b><span>${xs.length} ${plural(xs.length, 'položka', 'položky', 'položek')}${nSel && nSel < xs.length ? ' · vybráno ' + nSel : ''} · nárok od ${C.fmtDateShort(xs[0].claimDate)} · ${open ? 'sbalit ▴' : 'rozbalit ▾'}</span></div>
        <span class="amt">${K(C.sumMinor(xs))}</span></div>`;
    if (open) out += `<div class="misub">${xs.map(i => misItem(i, true)).join('')}</div>`;
  }
  return out;
}
/* ---------------- TEĎ ---------------- */
function viewTed(I) {
  const T = today();
  const ready = I.filter(i => i.st === 'READY').sort((a, b) => a.claimDate.localeCompare(b.claimDate));
  const readySum = C.sumMinor(ready);
  const selItems = ready.filter(i => S.sel.has(i.caseId + '|' + i.id));
  const inv = I.filter(i => i.st === 'INVOICED');
  const wait = I.filter(i => i.st === 'WAITING');
  const tot = C.totals(I, T);
  const inc = C.income(I, 'month', T);
  const elf = C.skritek(I, T, S.offers);
  // na cestě – seskupit podle faktury
  const groups = {}; for (const i of inv) { const k = i.invoiceId || ('solo:' + i.caseId + i.id); (groups[k] = groups[k] || []).push(i); }
  const gl = Object.entries(groups).map(([k, xs]) => ({ k, xs, no: xs[0].invoiceNo, at: xs[0].invoicedAt, sum: C.sumMinor(xs) })).sort((a, b) => a.at.localeCompare(b.at));
  const metrics = [
    { k: 'Na cestě', fx: 'way', v: K(tot.INVOICED), n: Math.round(tot.INVOICED / 100), sub: inv.length + ' ' + plural(inv.length, 'splátka vyfakturována', 'splátky vyfakturovány', 'splátek vyfakturováno') + ', nezaplaceno', c: 'var(--gold)' },
    { k: 'Přišlo · ' + C.monShort(T), fx: 'paid', v: K(inc.cur.total), n: Math.round(inc.cur.total / 100), sub: 'skutečné platby tento měsíc', c: 'var(--fg)' },
    { k: 'Celkem čeká', v: K(tot.WAITING + tot.READY), n: Math.round((tot.WAITING + tot.READY) / 100), sub: 'lze fakturovat + budoucí nároky', c: 'var(--mint)' },
    urodaTile(),
    domoveoTile(I),
    offersTile(S.offers)
  ].filter(Boolean);
  return `<div class="grid">${invRemindTile(I)}
  <div class="hero">
    <section class="mission"><div class="stars" aria-hidden="true"><i style="left:8%;top:18%"></i><i style="left:72%;top:12%;animation-delay:1s"></i><i style="left:88%;top:62%;animation-delay:2s"></i><i style="left:40%;top:80%;animation-delay:.5s"></i><i style="left:58%;top:30%;animation-delay:1.6s"></i></div>
      <div class="k" style="color:var(--mint)">Dnešní mise</div>
      <div class="big" data-roll="mise" data-v="${Math.round(readySum / 100)}">${K(readySum)}</div>
      <p>můžeš vyfakturovat hned teď · ${ready.length} ${plural(ready.length, 'položka čeká', 'položky čekají', 'položek čeká')} na tvůj krok</p>
      ${misList(ready)}
      ${ready.length ? `<div class="bulk"><button type="button" class="btn solid" data-a="inv-sel" ${selItems.length ? '' : 'disabled'}>Vyfakturovat vybrané${selItems.length ? ' · ' + selItems.length + ' · ' + K(C.sumMinor(selItems)) : ''}</button>
        <button type="button" class="btn ghost" data-a="sel-all">${selItems.length === ready.length ? 'Zrušit výběr' : 'Vybrat vše'}</button></div>`
        : `<p style="margin-top:12px">Všechno vyfakturováno. Skřítek je spokojený.</p>`}
    </section>
    <section class="card"><div class="k">Portmonka si všimla</div>
      <div class="elf" style="margin-top:12px">${ELF(elf ? elf.pose : 'klid', 104)}<div class="bubble">
        ${elf ? `<span class="tagc">${esc(elf.cat)}</span><div class="hl">Hele… ${esc(elf.title)}</div><div class="meta">${esc(elf.short)}</div>
          <div class="btns"><button type="button" class="btn ghost" data-a="why">${S.showWhy ? 'Schovat důkazy' : 'Proč si to myslím?'}</button></div>
          ${S.showWhy ? `<ul class="ev">${elf.evidence.map(e => `<li>${esc(e)}</li>`).join('')}</ul><div class="meta" style="margin-top:6px">Fakt = spočítáno z dat · Hypotéza = stopa, ne jistota</div>` : ''}`
        : `<span class="tagc">Klid</span><div class="hl">Zatím nic zvláštního.</div><div class="meta">Dívám se na čísla. Až mi něco nebude sedět, ozvu se.</div>`}
        <div class="btns"><button type="button" class="btn ghost" data-a="guide">Skřítku, ukaž, co je důležité</button></div>
      </div></div></section>
  </div>
  ${runway(I, T)}
  <div class="grid g4 m6">${metrics.map(m => `<div class="card metric${m.a ? ' click' : ''}"${m.fx ? ` data-fx="${m.fx}"` : ''}${m.a ? ` data-a="tab" data-t="${m.a}" role="button" tabindex="0"` : ''}><div class="k">${m.k}</div><div class="v" style="color:${m.c}"${m.n != null ? ` data-roll="m-${esc(m.k)}" data-v="${m.n}"` : ''}>${m.v}</div><span>${m.sub}</span></div>`).join('')}</div>
  ${gl.length ? `<section class="card"><div class="k">Na cestě · vyfakturováno, čeká na platbu</div>
    ${gl.map(g => `<div class="row"><div class="l"><b>${g.no ? 'Faktura ' + esc(g.no) : esc(SRC(g.xs[0].source).name + ' · ' + g.xs[0].title)}</b><span>${g.xs.length > 1 || g.no ? g.xs.map(x => esc(x.title)).join(', ') + ' · ' : esc(g.xs[0].label) + ' · '}vyfakturováno ${C.fmtDateShort(g.at)} (${C.diffDays(g.at, T)} dní${C.diffDays(g.at, T) > C.FORECAST_RULE.payAfterInvoice ? ' · <b style="color:var(--coral);display:inline">po termínu platby</b>' : ''})</span></div>
      <span class="mono">${K(g.sum)}</span><button type="button" class="btn" data-a="pay-group" data-k="${esc(g.k)}">Přišlo na účet</button></div>`).join('')}</section>` : ''}
  ${(() => { const pts = I.filter(i => i.st === 'WAITING' && !C.isBlocked(i) && i.claimDate).map(i => ({ d: C.diffDays(T, i.claimDate), a: i.amountMinor, c: SRC(i.source).color, n: i.title })).filter(p => p.d > 0 && p.d <= 120).sort((x, y) => x.d - y.d); return pts.length ? `<section class="card"><div class="k">Cesta časem · co dozraje (jen nároky s datem)</div><div class="meta" style="margin:4px 0 10px">Táhni prstem po scéně nebo jezdcem. Podmíněné a odhadované peníze tu nejsou.</div>${TS.timeHtml({ points: pts })}</section>` : ''; })()}
  ${viewOffers(S.offers)}
  <section class="card"><div class="k">Výhled nároků · další měsíce</div>
    <div class="outl">${C.outlook(I, T).map(o => `<div><span class="meta">${o.label}</span><b>${K(o.total)}</b><span class="meta">${o.count} ${plural(o.count, 'splátka', 'splátky', 'splátek')}</span>${o.expect ? `<span class="meta" style="color:var(--vio2)">+ 👻 ${K(o.expect)} · ${o.expectCount} ${plural(o.expectCount, 'servis', 'servisy', 'servisů')} v plánu</span>` : ''}</div>`).join('')}</div>
    ${wait.some(i => C.isBlocked(i) && !C.expectedClaim(i)) ? `<div class="meta" style="margin-top:10px">👻 = Domoveo zakázky s naplánovaným servisem (přijdou, jen když servis proběhne). K tomu čeká na podmínku bez termínu ${K(C.sumMinor(wait.filter(i => C.isBlocked(i) && !C.expectedClaim(i))))} (2. části GOORN, servisy bez termínu). Datum zatím neznáme, proto nejsou ve výhledu.</div>` : ''}
  </section></div>`;
}
// Domoveo: podepsané zakázky, které čekají na servis (Myrda 26. 10. 2026). Tržba s DPH = základ × 1,12 (odhad DPH 12 %).
function domoveoTile(I) {
  const xs = I.filter(i => i.source === 'Domoveo.cz' && i.st === 'WAITING' && C.isBlocked(i) && i.caseKind !== 'bonus');
  const ids = [...new Set(xs.map(i => i.caseId))];
  const net = ids.reduce((a, id) => { const c = caseById(id) || {}; const amt = C.sumMinor(xs.filter(i => i.caseId === id)); return a + (Number(c.priceNetMinor) || Math.round(amt / ((Number(c.rate) || 17) / 100))); }, 0);
  const gross = Math.round(net * 1.12 / 100) * 100;
  return { k: 'Domoveo · čeká na servis', v: K(C.sumMinor(xs)), sub: ids.length + ' ' + plural(ids.length, 'zakázka', 'zakázky', 'zakázek') + ' · tržba ≈ ' + K(gross) + ' s DPH', c: 'var(--blue)' };
}
function offersTile(o) {
  const n = o && Array.isArray(o.polozky) ? o.polozky.length : 0;
  if (!n) return { k: 'Co kdyby · nabídky', v: K(0), sub: 'žádná nabídka nečeká na odsouhlasení', c: 'var(--vio2)' };
  return { k: 'Co kdyby · nabídky', v: K(o.realneMinor ?? o.celkemMinor), sub: (o.uspesnostPct != null ? 'reálně při ' + o.uspesnostPct + ' % · ' : '') + n + ' ' + plural(n, 'nabídka', 'nabídky', 'nabídek') + ' · kdyby všichni ' + K(o.celkemMinor), c: 'var(--vio2)' };
}
function viewOffers(o) {
  const ps = o && Array.isArray(o.polozky) ? o.polozky : [];
  if (!ps.length) return '';
  return `<section class="card chim"><div class="k">Co kdyby… · rozpracované nabídky Domovea</div>
    <div class="outl"><div><span class="meta">kdyby přijali všichni</span><b>${K(o.celkemMinor)}</b><span class="meta">${ps.length} ${plural(ps.length, 'nabídka', 'nabídky', 'nabídek')} · ${o.sazbaPct || 17} %</span></div>
      ${o.realneMinor != null ? `<div><span class="meta">reálně (úspěšnost ${o.uspesnostPct} %)</span><b>${K(o.realneMinor)}</b><span class="meta">odhad, ne nárok</span></div>` : ''}</div>
    ${ps.map(p => `<div class="row"><div class="l"><b>${SI('Domoveo.cz', 20)}${esc(p.klient)}${p.obec ? ', ' + esc(p.obec) : ''}</b><span>nabídka ${K(p.zakladKc * 100)} bez DPH${p.schuzka ? ' · schůzka ' + C.fmtDateShort(p.schuzka) : ''} · čeká na odsouhlasení</span></div><span class="mono">${K(p.provizeMinor)}</span></div>`).join('')}
    <div class="meta" style="margin-top:10px">Chiméra: ${o.sazbaPct || 17} % ze základu bez DPH (DPH ${o.dphPct || 12} % je odhad). Nepočítá se do nároků ani součtů. Aktualizace každý večer z Domovea.</div></section>`;
}
// TEĎ-2 Ranní dráha (Myrda 11. 12. 2026): každý zdroj má kolej, peníze jedou k bráně DNES. Měřítko 0–7–30–90 dní.
const RW_X = d => d <= 0 ? 0 : d <= 7 ? d / 7 * 30 : d <= 30 ? 30 + (d - 7) / 23 * 30 : Math.min(100, 60 + (d - 30) / 60 * 40);
function runway(I, T) {
  const lanes = [];
  for (const s of C.SOURCE_ORDER) {
    const chips = [];
    for (const i of I.filter(x => x.source === s)) {
      let d = null, kind = '';
      if (i.st === 'READY') { d = 0; kind = 'ready'; }
      else if (i.st === 'INVOICED') { const p = C.expectedPayDate(i, T); d = Math.max(0, C.diffDays(T, p || T)); kind = 'way'; }
      else if (i.st === 'WAITING' && !C.isBlocked(i) && i.claimDate) { d = C.diffDays(T, i.claimDate); kind = 'wait'; }
      else if (i.st === 'WAITING' && C.expectedClaim(i)) { d = C.diffDays(T, C.expectedClaim(i)); kind = 'est'; }
      if (d == null || d > 90) continue;
      chips.push({ d: Math.max(0, d), kind, a: i.amountMinor, n: 1, i });
    }
    if (!chips.length) continue;
    // sloučit drobné splátky téhož dne a druhu (Domoveo podklad = mnoho zakázek jednoho dne)
    const m = new Map(); for (const c of chips) { const k = c.d + c.kind; const o = m.get(k); if (o) { o.a += c.a; o.n++; } else m.set(k, { ...c }); }
    const xs = [...m.values()].sort((a, b) => a.d - b.d || b.a - a.a);
    const rows = []; const W = c => Math.min(15, 7 + Math.sqrt(c.a / 100) / 18); // šířka v % kolejí
    for (const c of xs) { c.x = c.kind === 'ready' ? 0 : RW_X(c.d); c.w = W(c); let r = rows.findIndex(end => end <= c.x); if (r < 0) { r = rows.length; rows.push(0); } rows[r] = c.x + c.w + 1; c.r = r; }
    lanes.push({ s, xs, rows: Math.min(3, rows.length) });
  }
  const readyI = I.filter(i => i.st === 'READY'), readySum = C.sumMinor(readyI);
  if (!lanes.length) return `<section class="card"><div class="k">Ranní dráha</div><div class="empty">${ELF('klid', 96)}<div>Na dráze teď nic nejede. Dalších 90 dní je klid.</div></div></section>`;
  const chip = (c, li, k) => { const i = c.i, lbl = c.n > 1 ? `${c.n} ${plural(c.n, 'splátka', 'splátky', 'splátek')}` : i.title;
    const tip = `${SRC(i.source).name} · ${lbl} · ${K(c.a)} · ${c.kind === 'ready' ? 'lze fakturovat' : c.kind === 'way' ? 'na cestě, platba ≈ ' + C.fmtDateShort(C.addDays(T, c.d)) : c.kind === 'est' ? 'odhad: servis v plánu, nárok ≈ ' + C.fmtDateShort(C.addDays(T, c.d)) : 'nárok ' + C.fmtDateShort(C.addDays(T, c.d))}`;
    return `<button type="button" class="rwc ${c.kind}" style="left:calc(var(--g) + (100% - var(--g)) * ${(c.x / 100).toFixed(4)});width:max(54px,calc((100% - var(--g)) * ${(c.w / 100).toFixed(4)}));top:${8 + Math.min(c.r, 2) * 34}px;--c:${SRC(i.source).color};animation-delay:${(li * 0.12 + k * 0.05).toFixed(2)}s" data-a="open" data-c="${i.caseId}" title="${esc(tip)}" aria-label="${esc(tip)}">${c.kind === 'est' ? '≈ ' : ''}${Math.round(c.a / 100).toLocaleString('cs-CZ')}${c.n > 1 ? ` <small>×${c.n}</small>` : ''}</button>`; };
  return `<section class="card rway">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><div><div class="k">Ranní dráha</div><div style="font-weight:700;margin-top:2px">Peníze jedou k bráně DNES · dalších 90 dní</div></div>
      <div class="legend"><span><i style="background:var(--mint)"></i>lze fakturovat</span><span><i style="box-shadow:inset 0 0 0 3px var(--gold)"></i>na cestě</span><span><i style="background:var(--mu)"></i>nárok s datem</span><span><i style="border-style:dashed"></i>≈ odhad</span></div></div>
    <div class="rwwrap"><div class="rwy">
      <div class="rwz"><span style="left:0">DNES</span><span style="left:calc(var(--g) + (100% - var(--g)) * .30)">7 DNÍ</span><span style="left:calc(var(--g) + (100% - var(--g)) * .60)">30 DNÍ</span><span style="left:calc(100% - 46px)">90 DNÍ</span></div>
      <div class="rwgate"><b>${K(readySum)}</b><span>${readyI.length ? 'ťukni na dílek' : 'brána je prázdná'}</span></div>
      ${lanes.map((L, li) => `<div class="rwl" style="height:${18 + L.rows * 34}px;--c:${SRC(L.s).color}"><span class="rwn">${SI(L.s, 16)}<span>${esc(SRC(L.s).name)}</span></span>${L.xs.map((c, k) => chip(c, li, k)).join('')}</div>`).join('')}
    </div></div>
    <div style="margin-top:14px"><span class="flag">ODHAD · NE GARANCE</span> <span class="meta">Kolik by mělo přijít na účet (pravidlo: fakturace do 3 dnů od nároku, platba do 3 dnů po faktuře)</span></div>
    <div class="pred">${[7, 30, 90].map(n => `<div><span>do ${n} dní</span><b>${K(C.forecast(I, T, n))}</b></div>`).join('')}</div>
  </section>`;
}

/* ---------------- ORBIT (fáze 4a) ---------------- */
function viewOrbit(I) {
  const T = today(), o = O.orbit(I, T, S.orbitCfg || undefined), L = o.layers, led = o.ledger;
  const pc = v => Math.min(100, o.total ? v / o.total * 100 : 0);
  const stateTxt = c => c.state === 'done' ? '<span class="ob ok">✅ na účtu</span>'
    : c.state === 'invoiced' ? '<span class="ob mid">🟡 až dorazí faktury</span>'
    : c.state === 'forecast' ? '<span class="ob lo">◌ z odhadu</span>'
    : `<span class="ob no">chybí ${K(c.amountMinor - c.all)}</span>`;
  const ready = I.filter(i => i.st === 'READY').sort((a, b) => b.amountMinor - a.amountMinor);
  const inv = I.filter(i => i.st === 'INVOICED');
  let pose = 'klid', hl, meta;
  if (!o.nextOpen) { pose = 'hura'; hl = 'Orbit! Všechny náklady za ' + C.monShort(T) + ' jsou pokryté.'; meta = o.surplusAll > 0 ? 'Nad náklady je ' + K(o.surplusAll) + '. Mrkni dolů na odměnu měsíce 😉' : 'Těsně, ale jo.'; }
  else {
    const c = o.nextOpen, miss = c.amountMinor - c.likely, days = C.diffDays(T, c.due);
    pose = days <= 5 ? 'nesedi' : 'cas';
    hl = c.emoji + ' ' + c.name + (c.running ? ' (průběžně)' : ' je splatné ' + C.fmtDateShort(c.due) + (days >= 0 ? ' – za ' + days + ' ' + plural(days, 'den', 'dny', 'dní') : '')) + ' a jistě chybí ' + K(miss) + '.';
    meta = ready.length ? 'Nejrychlejší pomoc: vyfakturuj ' + ready[0].title + ' (' + K(ready[0].amountMinor) + ')' + (ready.length > 1 ? ' a další ' + (ready.length - 1) + '.' : '.')
      : inv.length ? 'Na cestě jsou ' + inv.length + ' ' + plural(inv.length, 'faktura', 'faktury', 'faktur') + ' za ' + K(C.sumMinor(inv)) + '.'
      : 'Teď pomůže každá nová zakázka – makej, ať si můžeš dopřát 😉';
  }
  const rw = o.rewards.map(r => `<div class="rw${r.unlocked ? ' on' : ''}"><span class="re">${r.unlocked ? r.emoji : '🔒'}</span><div class="l"><b>+${K(r.overMinor)} nad náklady</b><span>${esc(r.text)}</span></div></div>`).join('');
  const cushPct = led.cushionTarget ? Math.min(100, Math.round(led.cushion / led.cushionTarget * 100)) : 0;
  return `<div class="grid">
  <div class="hero">
    <section class="mission ormis"><div class="k" style="color:var(--mint)">Orbit · ${C.monShort(T)} ${T.slice(0, 4)}</div>
      <div class="big">${o.pct} %</div>
      <p>nákladů měsíce (${K(o.total)}) pokrývají příjmy · jistě ${o.pctSure} %, s fakturami ${o.pctLikely} %</p>
      <div class="obar" role="img" aria-label="Pokrytí nákladů ${o.pct} procent"><i class="s" style="width:${pc(L.sure)}%"></i><i class="l" style="width:${pc(L.likely) - pc(L.sure)}%"></i><i class="f" style="width:${pc(L.all) - pc(L.likely)}%"></i><i class="e" style="width:${Math.max(0, pc(L.all + L.expect) - pc(L.all))}%"></i></div>
      <div class="olg"><span><i class="s"></i>na účtu ${K(L.paid)}</span><span><i class="l"></i>na cestě + lze fakturovat ${K(L.onway + L.ready)}</span><span><i class="f"></i>odhad ${K(L.forecast)}</span>${L.expect ? `<span><i class="e"></i>duch · plánované servisy Domovea ${K(L.expect)} (nepočítá se)</span>` : ''}</div>
    </section>
    <section class="card"><div class="k">Skřítek hlídá orbit</div>
      <div class="elf" style="margin-top:12px">${ELF(pose, 104)}<div class="bubble"><div class="hl">${esc(hl)}</div><div class="meta">${esc(meta)}</div></div></div></section>
  </div>
  <section class="card"><div class="k">Soustava · každý náklad je planeta</div>
    <div class="meta" style="margin:4px 0 10px">Raketa doletí na planetu, až je náklad zaplacený ze skutečných příjmů. „S fakturami“ a odhad planetu jen zbarví, nic neodemyká.</div>
    ${OS.sceneHtml({ planets: o.costs.map(c => ({ name: c.label, emoji: c.emoji, amountMinor: c.amountMinor, pct: c.amountMinor ? Math.round(c.sure / c.amountMinor * 100) : 0, state: c.state })) })}</section>
  <section class="card"><div class="k">Stupně rakety · náklady podle splatnosti</div>
    ${o.costs.map(c => `<div class="row"><div class="l"><b>${c.emoji} ${esc(c.label)}</b><span>${c.running ? 'průběžně celý měsíc' : 'splatné ' + C.fmtDateShort(c.due)}${c.note ? ' · ' + esc(c.note) : ''}${c.assumed ? ' · <i>' + esc(c.assumed) + '</i>' : ''}</span></div><span class="mono">${K(c.amountMinor)}</span>${stateTxt(c)}</div>`).join('')}
  </section>
  <div class="grid g2">
    <section class="card"><div class="k">Odměny měsíce · signál „už si to můžeš dovolit“</div>
      <div class="meta" style="margin:4px 0 8px">Každý měsíc nové. Odemykají se přebytkem nad náklady (i s odhadem); nic se neodečítá.</div>${rw}</section>
    <section class="card"><div class="k">🛟 Polštář · rezerva 1 měsíc nákladů</div>
      <div class="obar sm"><i class="s" style="width:${cushPct}%"></i></div>
      <div class="meta">${K(led.cushion)} z ${K(led.cushionTarget)}${o.started ? '' : ' · plní se od ' + C.monShort(o.startsAt + '-01') + ' ' + o.startsAt.slice(0, 4) + ' (začínáme od nuly)'}${led.hole ? ' · díra z dřívějška ' + K(led.hole) : ''}</div>
      <div class="k" style="margin-top:18px">🐖 Prasátko · nevyčerpané peníze</div>
      <div class="big2">${K(o.piggyEnd)}</div>
      <div class="meta">${K(led.piggy)} naspořeno${o.overCushion ? ' + ' + K(o.overCushion) + ' čeká na konec měsíce' : ''}. Plní se až po naplnění polštáře.</div>
      ${o.dreams.map(d => `<div class="dream${d.ready ? ' on' : ''}"><span class="re">${d.emoji}</span><div class="l"><b>${esc(d.name)}</b><div class="obar sm"><i class="s" style="width:${Math.round(d.have / d.priceMinor * 100)}%"></i></div><span>${K(d.have)} z ${K(d.priceMinor)}${d.ready ? ' · můžeš! 🎉' : ''}</span></div></div>`).join('')}
    </section>
  </div>
  <div class="meta">Orbit počítá jen skutečné příjmy v Portmonce (chiméra nabídek se nezapočítává). ${DEMO ? 'Náklady, sny i odměny jsou v ukázce smyšlené;' : 'Náklady: společná domácnost M&M podle Myrdy 24. 10. 2026;'} úpravy nákladů a odškrtnutí splněných snů přijdou ve fázi 4b.</div>
  </div>`;
}

/* ---------------- PŘÍJEM ---------------- */
function viewPrijem(I) {
  const T = today(), inc = C.income(I, S.incMode, T), sel = S.incSel != null && inc.periods[S.incSel] ? S.incSel : inc.periods.length - 1, cur = inc.periods[sel];
  const pmax = Math.max(1, ...inc.periods.map(p => p.total));
  const bars = inc.periods.map((p, bi) => `<div class="bar${bi === sel ? ' cur' : ''}" data-a="inc-pick" data-i="${bi}" role="button" tabindex="0" aria-pressed="${bi === sel}" style="cursor:pointer" title="Ukázat, odkud to přišlo"><div class="vl">${p.total ? Math.round(p.total / 100000) + ' tis.' : '–'}</div><div class="stack">${C.SOURCE_ORDER.map(s => p.bySrc[s] ? `<div class="seg" style="height:${p.bySrc[s] / pmax * 100}%;background:${SRC(s).color};animation-delay:${bi * .08}s"></div>` : '').join('')}</div><div class="lb">${p.label}</div></div>`).join('');
  const recent = (cur.cur ? I.filter(i => i.paidAt && !i.lostAt) : cur.items).sort((a, b) => b.paidAt.localeCompare(a.paidAt)).slice(0, 8);
  const per = cur.cur ? (S.incMode === 'week' ? 'tento týden' : S.incMode === 'year' ? 'za rok ' + T.slice(0, 4) : 'za ' + C.monShort(T) + ' ' + T.slice(0, 4)) : (S.incMode === 'week' ? 'týden od ' + cur.label : S.incMode === 'year' ? 'za rok ' + cur.label : 'za ' + cur.label + ' ' + cur.start.slice(0, 4));
  return `<div class="grid g2">
  <section class="card">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div><div class="k">Skutečně přišlo · ${per}</div><div class="disp" style="font-weight:800;font-size:clamp(32px,5vw,50px);color:var(--mint);margin-top:6px">${K(cur.total)}</div><div class="meta">podle skutečného data platby · z toho bonus ${K(cur.bonus)}</div></div>
      <div class="seg2"><button type="button" class="${S.incMode === 'month' ? 'on' : ''}" data-a="inc" data-m="month">Měsíc</button><button type="button" class="${S.incMode === 'week' ? 'on' : ''}" data-a="inc" data-m="week">Týden</button><button type="button" class="${S.incMode === 'year' ? 'on' : ''}" data-a="inc" data-m="year">Rok</button></div>
    </div>
    <div class="bars">${bars}</div>
    <div class="meta" style="margin-top:8px">Ťukni na sloupec a vpravo uvidíš, odkud to přišlo. Tempo: průměr ${K(inc.avg)} za ${S.incMode === 'week' ? 'týden' : S.incMode === 'year' ? 'rok' : 'měsíc'} (posledních ${S.incMode === 'year' ? 3 : 6} období)</div>
  </section>
  <section class="card"><div class="k">Odkud to přišlo · ${per}</div>
    <div class="share">${C.SOURCE_ORDER.map(s => `<i style="width:${cur.total ? cur.bySrc[s] / cur.total * 100 : 0}%;background:${SRC(s).color}"></i>`).join('')}</div>
    ${C.SOURCE_ORDER.filter((s, k) => k < 4 || cur.bySrc[s]).map(s => `<div class="row"><div class="l"><b style="color:${SRC(s).color}">${SI(s, 22)}${SRC(s).name}</b><span>${cur.total ? Math.round(cur.bySrc[s] / cur.total * 100) : 0} %</span></div><span class="mono">${K(cur.bySrc[s])}</span></div>`).join('')}
    <div class="k" style="margin-top:18px">${cur.cur ? 'Poslední platby' : 'Platby · ' + per}</div>
    ${recent.length ? recent.map(i => `<div class="row" data-a="open" data-c="${i.caseId}" style="cursor:pointer"><div class="l"><b>${esc(SRC(i.source).name + ' · ' + i.title)}</b><span>${esc(i.label)}${i.kind === 'bonus' ? ' · bonus' : ''} · ${C.fmtDateShort(i.paidAt)}</span></div><span class="mono" style="color:${SRC(i.source).color}">+ ${K(i.amountMinor)}</span></div>`).join('') : '<div class="empty">Zatím žádná proplacená splátka.</div>'}
  </section></div>
  ${viewStats(I, T)}`;
}
function viewStats(I, T) {
  const st = C.stats(I, T);
  if (!st.years.length) return '';
  const y = T.slice(0, 4), up = st.yoyPct != null && st.yoyPct >= 0;
  const srcs = C.SOURCE_ORDER.filter(s => st.years.some(r => r.bySrc[s]));
  return `<section class="card" style="margin-top:14px"><div class="k">Statistiky · skutečné platby</div>
    <div class="outl" style="margin-top:10px">
      <div><span class="meta">${y} do dneška</span><b>${K(st.ytd)}</b><span class="meta">${st.yoyPct == null ? 'loni ve stejném období nic' : `<b style="color:${up ? 'var(--green)' : 'var(--coral2)'}">${up ? '+' : ''}${st.yoyPct} %</b> proti ${K(st.lastYtd)} loni`}</span></div>
      <div><span class="meta">celý rok ${Number(y) - 1}</span><b>${K(st.lastYear)}</b><span class="meta">průměr ${K((st.years.find(r => r.year === String(Number(y) - 1)) || {}).avgMonth || 0)} / měsíc</span></div>
      ${st.best ? `<div><span class="meta">nejlepší měsíc</span><b>${K(st.best.total)}</b><span class="meta">${C.monShort(st.best.month + '-01')} ${st.best.month.slice(0, 4)}</span></div>` : ''}
    </div>
    <div class="tblwrap"><table class="stt"><thead><tr><th>Rok</th>${srcs.map(s => `<th style="color:${SRC(s).color}">${SI(s, 16)}${SRC(s).name}</th>`).join('')}<th>Celkem</th></tr></thead>
      <tbody>${st.years.map(r => `<tr><td>${r.year}</td>${srcs.map(s => `<td class="mono">${r.bySrc[s] ? K(r.bySrc[s]) : '–'}</td>`).join('')}<td class="mono"><b>${K(r.total)}</b></td></tr>`).join('')}</tbody></table></div>
    ${DEMO ? '' : '<div class="meta" style="margin-top:8px">Historie před rokem 2026: Pro-Factor z archivu Taháku, GOORN z appky (doplatky odhadem +3 měsíce, rok 2024 jako roční součet), Hravé dřevo a krypto z tabulky 2025.</div>'}</section>`;
}

/* ---------------- PŘÍPADY ---------------- */
function caseLead(sts) {
  if (sts.includes('READY')) return 'Lze fakturovat';
  if (sts.includes('INVOICED')) return 'Na cestě';
  if (sts.length && sts.every(s => s === 'PAID')) return 'Hotovo';
  if (sts.length && sts.every(s => s === 'LOST' || s === 'PAID')) return 'Propadlo';
  return 'Čeká';
}
const MONF_ = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
function caseNext(c, xs, T) {
  const r = xs.find(i => i.st === 'READY'); if (r) return 'lze fakturovat ' + K(r.amountMinor);
  const v = xs.find(i => i.st === 'INVOICED'); if (v) return 'na cestě od ' + C.fmtDateShort(v.invoicedAt);
  const w = xs.filter(i => i.st === 'WAITING').sort((a, b) => String(a.claimDate || '9').localeCompare(String(b.claimDate || '9')))[0];
  if (w) return C.isBlocked(w) ? (c.source === 'Domoveo.cz' ? 'čeká na servis' : 'čeká na podmínku') : 'nárok ' + C.fmtDateShort(w.claimDate);
  const pd = xs.filter(i => i.paidAt).map(i => i.paidAt).sort().pop(); return pd ? 'proplaceno ' + C.fmtDateShort(pd) : '';
}
function seedCard(x) {
  const col = SRC(x.source).color;
  return `<button type="button" class="case seedc" style="--sc:${col}" data-a="ur-day" data-tab="uroda" data-d="${x.date}" title="Otevřít Semínka toho dne">
    <span class="src" style="color:${col}">${SI(x.source, 16)}<span>${x.source === 'Pro-Factor' ? 'Inzerát' : 'GOORN · prohlídka'}</span><span class="cd">${x.approx ? '≈ ' : ''}${C.fmtDateShort(x.date)}</span></span>
    <span class="t">${esc(x.title)}</span>
    <span class="sbar seed"><i></i></span>
    <span class="cfoot"><span class="lead" style="color:var(--lime)">🌱 klíčí</span><span class="mono">${K(x.amountMinor)}</span></span>
    <span class="nx">${esc(x.source === 'Pro-Factor' ? (x.note ? x.note + ' · ' : '') + 'čeká na uzavření města' : 'čeká na instalaci')}</span></button>`;
}
// PŘÍPADY-1 (Myrda 11. 12. 2026): cesta o čtyřech zastávkách; svítí ta, kde zakázka (její rozpracovaná část) je.
const PATH_FIRST = { 'Domoveo.cz': 'podpis', GOORN: 'montáž', 'Pro-Factor': 'město', Grafika: 'zakázka' };
function casePath(c, xs, T) {
  const act = xs.find(i => i.st !== 'PAID' && i.st !== 'LOST') || null, lost = !act && xs.some(i => i.st === 'LOST') && !xs.some(i => i.st === 'PAID');
  const i = act || xs[xs.length - 1] || {};
  const stage = !act ? (lost ? 1 : 4) : i.st === 'INVOICED' ? 3 : i.st === 'READY' ? 2 : c.source === 'Domoveo.cz' && !C.isBlocked(i) ? 2 : 1;
  const names = [PATH_FIRST[c.source] || 'vznik', c.source === 'Domoveo.cz' && c.kind !== 'bonus' ? 'servis' : 'nárok', 'faktura', 'platba'];
  const part = xs.length > 1 && act ? `<span class="cpart">${esc(act.label)} · ${xs.indexOf(act) + 1}/${xs.length}</span>` : '';
  return `<span class="cpath${lost ? ' lost' : ''}${stage === 4 ? ' done' : ''}" aria-label="Cesta: ${names.map((n, k) => n + (k < stage ? ' hotovo' : k === stage ? ' teď' : '')).join(', ')}">${part}
    ${names.map((n, k) => `<span class="cst${k < stage ? ' ok' : ''}${k === stage ? ' now' : ''}${lost && k === 1 ? ' x' : ''}"><i></i><em>${n}</em></span>`).join('')}</span>`;
}
function caseCard(c, T) {
  const xs = (c.installments || []).map(i => ({ ...i, st: C.status(i, T) })), sts = xs.map(i => i.st), tot = C.sumMinor(xs) || 1, col = SRC(c.source).color;
  return `<button type="button" class="case${S.open === c.id ? ' on' : ''}${C.integrity(c) ? '' : ' bad'}" style="--sc:${col}" data-a="pick" data-c="${c.id}">
    <span class="src" style="color:${col}">${SI(c.source, 16)}<span>${SRC(c.source).name}${c.kind === 'bonus' ? ' · bonus' : ''}</span><span class="cd">${C.fmtDateShort(c.triggerDate)}</span></span>
    <span class="t">${esc(c.title)}</span>
    ${casePath(c, xs, T)}
    <span class="cfoot"><span class="lead" style="color:${C.ST_COLOR[sts.includes('READY') ? 'READY' : sts.includes('INVOICED') ? 'INVOICED' : sts.length && sts.every(x => x === 'PAID') ? 'PAID' : sts.length && sts.every(x => x === 'LOST' || x === 'PAID') ? 'LOST' : 'WAITING']}">${caseLead(sts)}</span><span class="mono">${K(C.sumMinor(xs))}</span></span>
    <span class="nx">${esc(caseNext(c, xs, T))}</span></button>`;
}
function viewPripady(I) {
  const T = today(), q = S.q.trim().toLowerCase();
  const sd = urSeeds().filter(x => !x.caseId && (x.source === 'Pro-Factor' || x.source === 'GOORN') && x.st !== 'lost')
    .map(x => ({ id: 'seed:' + x.id, seed: x, source: x.source, title: x.title, triggerDate: x.date, note: x.note, installments: [] }));
  const list = [...S.cases, ...sd].filter(c => (S.filter === 'all' || c.source === S.filter) && (!q || `${c.title} ${c.source} ${c.note || ''} ${c.externalId || ''}`.toLowerCase().includes(q)))
    .slice().sort((a, b) => String(b.triggerDate || '').localeCompare(String(a.triggerDate || '')));
  if (S.open && !caseById(S.open)) S.open = null;
  if (!S.open && list.find(c => !c.seed) && matchMedia('(min-width:1101px)').matches) S.open = list.find(c => !c.seed).id;
  const filters = [['all', 'Vše'], ...C.SOURCE_ORDER.map(s => [s, SRC(s).name])];
  // skupiny podle data vzniku případu (uzavření města, instalace, podpis objednávky…)
  const wk = S.grp === 'week';
  const groups = [];
  for (const c of list) {
    const d = C.isIso(c.triggerDate) ? c.triggerDate : T;
    const key = wk ? C.startOfWeek(d) : d.slice(0, 7);
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) { g = { key, cases: [] }; groups.push(g); }
    g.cases.push(c);
  }
  const curKey = wk ? C.startOfWeek(T) : T.slice(0, 7);
  const label = k => wk ? (k === curKey ? 'Tento týden · ' : '') + C.fmtDateShort(k) + ' – ' + C.fmtDate(C.addDays(k, 6)) : (MONF_[Number(k.slice(5, 7)) - 1] + ' ' + k.slice(0, 4)).replace(/^./, m => m.toUpperCase());
  const body = groups.map((g, gi) => {
    const xs = g.cases.flatMap(c => (c.installments || []).map(i => ({ ...i, st: C.status(i, T) })));
    const seedSum = g.cases.filter(c => c.seed).reduce((a, c) => a + c.seed.amountMinor, 0), nCase = g.cases.filter(c => !c.seed).length, nSeed = g.cases.length - nCase;
    const by = st => C.sumMinor(xs.filter(i => i.st === st)), tot = C.sumMinor(xs) || 1;
    const shut = q ? false : S.collapsed.has(g.key) ? true : S.opened.has(g.key) ? false : gi >= (wk ? 4 : 3);
    const chips = [['READY', 'lze fakturovat'], ['INVOICED', 'na cestě'], ['WAITING', 'čeká'], ['PAID', 'proplaceno']].filter(([st]) => by(st)).map(([st, l]) => `<span style="color:${C.ST_COLOR[st]}">● ${l} ${K(by(st))}</span>`).join('');
    return `<section class="cgrp${shut ? ' shut' : ''}"><button type="button" class="cgh" data-a="grp-toggle" data-k="${g.key}" aria-expanded="${!shut}">
      <span class="cgt"><b>${label(g.key)}</b><span class="meta">${nCase ? nCase + ' ' + plural(nCase, 'případ', 'případy', 'případů') : ''}${nCase && nSeed ? ' · ' : ''}${nSeed ? '🌱 ' + nSeed + ' ' + plural(nSeed, 'prodej', 'prodeje', 'prodejů') : ''}</span><span class="mono">${K(C.sumMinor(xs))}</span><span class="chev" aria-hidden="true">${shut ? '▸' : '▾'}</span></span>
      <span class="gbar">${['PAID', 'INVOICED', 'READY', 'WAITING', 'LOST'].map(st => by(st) ? `<i style="width:${by(st) / tot * 100}%;background:${C.ST_COLOR[st]}"></i>` : '').join('')}</span>
      <span class="gchips">${chips}${seedSum ? `<span style="color:var(--lime)">🌱 zaseto ${K(seedSum)}</span>` : ''}</span></button>
      ${shut ? '' : `<div class="cases">${g.cases.map(c => c.seed ? seedCard(c.seed) : caseCard(c, T)).join('')}</div>`}</section>`;
  }).join('');
  return `<div class="grid">
    <div class="tools">${filters.map(f => `<button type="button" class="tab${S.filter === f[0] ? ' on' : ''}" data-a="filter" data-f="${esc(f[0])}">${f[1]}</button>`).join('')}
      <input class="search" type="search" placeholder="Hledat město, zákazníka, poznámku…" value="${esc(S.q)}" data-a="q" aria-label="Hledat">
      <div class="seg2"><button type="button" class="${wk ? '' : 'on'}" data-a="grp" data-g="month">Po měsících</button><button type="button" class="${wk ? 'on' : ''}" data-a="grp" data-g="week">Po týdnech</button></div></div>
    <div class="split2 pr"><div class="cgroups">${body || '<div class="empty">Žádný případ neodpovídá filtru.</div>'}</div>
      <section class="card sticky" id="detail">${S.open ? detail(caseById(S.open), T) : '<div class="meta">Ťukni na případ a uvidíš detail.</div>'}</section></div></div>`;
}
function detail(c, T) {
  const xs = (c.installments || []).map(i => ({ ...i, st: C.status(i, T) }));
  const ok = C.integrity(c);
  return `<span class="src" style="color:${SRC(c.source).color}">${SI(c.source, 18)}${SRC(c.source).name}${c.kind === 'bonus' ? ' · bonus' : ''}</span>
    <h2 class="disp" style="margin:4px 0 2px;font-size:21px;font-weight:600">${esc(c.title)}</h2>
    <div class="meta">${SRC(c.source).trigger ? esc(SRC(c.source).trigger) + ' ' : ''}${C.fmtDate(c.triggerDate)} · celkem <span class="mono">${K(C.sumMinor(xs))}</span>${c.externalId ? ' · ID ' + esc(c.externalId) : ''}</div>
    ${c.note ? `<div class="help">${esc(c.note)}</div>` : ''}
    ${ok ? '' : `<div class="warnbox">Součet splátek (${K(C.sumMinor(xs))}) nesedí s evidovanou částkou případu (${K(c.totalAmountMinor)}). Portmonka to tiše neopravuje: otevři Upravit a ulož.</div>`}
    ${xs.map(i => {
      const order = ['WAITING', 'READY', 'INVOICED', 'PAID'], idx = order.indexOf(i.st);
      const steps = ['Čeká', 'Lze fakturovat', 'Vyfakturováno', 'Proplaceno'].map((lb, si) => `<div class="${i.st === 'LOST' ? '' : si < idx ? 'done' : si === idx ? 'cur' : ''}">${lb}</div>`).join('');
      const dates = [C.isBlocked(i) ? 'čeká na: ' + i.blockingCondition : i.claimDate ? 'nárok ' + C.fmtDate(i.claimDate) : null,
        i.invoicedAt ? 'faktura ' + (i.invoiceNo ? esc(i.invoiceNo) + ' · ' : '') + C.fmtDate(i.invoicedAt) : null,
        i.paidAt ? 'platba ' + C.fmtDate(i.paidAt) : null,
        i.lostAt ? 'propadlo ' + C.fmtDate(i.lostAt) + (i.lostReason ? ' · ' + esc(i.lostReason) : '') : null].filter(Boolean).join(' · ');
      const a = `data-c="${c.id}" data-i="${i.id}"`;
      const condLabel = c.source === 'Domoveo.cz' ? 'Servis proveden' : 'Podmínka splněna';
      return `<div class="inst"><div class="h"><span><span class="k">${esc(i.label)}${i.kind === 'bonus' ? ' · bonus' : ''}</span><br><b>${K(i.amountMinor)}</b></span><span class="chip" style="background:${C.ST_COLOR[i.st]}22;color:${C.ST_COLOR[i.st]}">${C.ST_LABEL[i.st]}</span></div>
        <div class="steps${i.st === 'LOST' ? ' lost' : ''}">${steps}</div><div class="meta">${dates || '—'}</div>
        <div class="btns">
          ${i.st === 'WAITING' && C.isBlocked(i) ? `<button type="button" class="btn" data-a="cond" ${a}>${condLabel}</button>` : ''}
          ${i.st === 'READY' ? `<button type="button" class="btn" data-a="inv-one" ${a}>Vyfakturovat</button>` : ''}
          ${i.st === 'INVOICED' ? `<button type="button" class="btn solid" data-a="pay-one" ${a}>Přišlo na účet</button>` : ''}
          ${i.st === 'READY' ? `<button type="button" class="btn ghost" data-a="pay-one" ${a}>Přišlo bez faktury</button>` : ''}
          ${i.st === 'WAITING' ? `<button type="button" class="btn warn" data-a="lose" ${a}>Propadlo</button>` : ''}
          ${i.st === 'LOST' ? `<button type="button" class="btn ghost" data-a="restore" ${a}>Obnovit</button>` : ''}
          ${i.st === 'INVOICED' || i.st === 'PAID' ? `<button type="button" class="btn ghost" data-a="undo" ${a}>Vrátit krok</button>` : ''}
        </div></div>`;
    }).join('')}
    <div class="btns" style="margin-top:14px"><button type="button" class="btn ghost" data-a="edit" data-c="${c.id}">Upravit případ</button></div>`;
}

/* ---------------- SOUHRN ---------------- */
// SOUHRN-1 (Myrda 11. 12. 2026): planeta = vše evidované, Saturnův prstenec = stavy, měsíce = zdroje. Ťuk na měsíc přepne prstenec na ten zdroj.
const SR_COL = { PAID: '#8b7cf6', WAITING: '#e0d9ff', READY: '#5eead4', INVOICED: '#f5b84a', LOST: '#ff7a6b' }, SRC_HEX = { 'Pro-Factor': '#f5b84a', 'GOORN': '#4ade9b', 'Domoveo.cz': '#6ea8ff', 'Grafika': '#c49bff', 'Krypto': '#f7931a' }; // barvy pro 3D
function souhrnPlanet(I, T, src, t) {
  const sel = S.souhrnSrc && src.some(x => x.source === S.souhrnSrc) ? S.souhrnSrc : null;
  const tt = sel ? src.find(x => x.source === sel) : t, tot = Math.max(1, tt.total);
  const cx = 300, cy = 178, RX = 172, RY = 44, ROT = -12, ST = ['PAID', 'INVOICED', 'READY', 'WAITING', 'LOST'];
  const segs = []; let a0 = -0.55; for (const k of ST) { const v = tt[k] || 0; if (!v) continue; const a1 = a0 + 2 * Math.PI * Math.max(v / tot, 0.022); segs.push([k, a0, a1]); a0 = a1; }
  const sc = 2 * Math.PI / Math.max(a0 + 0.55, 2 * Math.PI); // přeškálovat, když minimální šířky přetečou kruh
  const ring = front => segs.map(([k, s0, s1]) => { s0 = -0.55 + (s0 + 0.55) * sc; s1 = -0.55 + (s1 + 0.55) * sc; let d = '', out = '';
    for (let j = 0; j <= 40; j++) { const a = s0 + (s1 - s0) * j / 40, on = (Math.sin(a) > 0) === front, pt = (cx + RX * Math.cos(a)).toFixed(1) + ' ' + (cy + RY * Math.sin(a)).toFixed(1);
      if (on) d += (d ? ' L' : 'M') + pt; else if (d) { out += `<path class="sring-${k}" d="${d}"/>`; d = ''; } }
    return out + (d ? `<path class="sring-${k}" d="${d}"/>` : ''); }).join('');
  const moonPos = [], n = src.length, moons = src.map((x, k) => {
    const top = k % 2 === 0, j = Math.floor(k / 2), m = Math.ceil(n / 2), fr = m > 1 ? j / (m - 1) : 0.5, ang = top ? -Math.PI * (0.78 - fr * 0.56) : Math.PI * (0.22 + fr * 0.56), ox = cx + 258 * Math.cos(ang), oy = cy + (top ? 128 : 112) * Math.sin(ang) + (top ? 0 : 24);
    const r = Math.max(11, Math.min(34, 9 + Math.sqrt(x.total / 100) / 30)), col = SRC(x.source).color, on = sel === x.source;
    moonPos.push({ x: Math.round(ox), y: Math.round(oy), r: Math.round(r), c: SRC_HEX[x.source] || '#c3bde6', s: x.source });
    return `<g class="smoon${on ? ' on' : ''}${sel && !on ? ' dim' : ''}" style="--c:${col};animation-delay:${(-k * 0.9).toFixed(1)}s" data-a="souhrn-src" data-s="${esc(x.source)}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(SRC(x.source).name + ' ' + K(x.total))}">
      <circle cx="${ox.toFixed(0)}" cy="${oy.toFixed(0)}" r="${r + 14}" fill="transparent"/><circle class="mb" cx="${ox.toFixed(0)}" cy="${oy.toFixed(0)}" r="${r.toFixed(0)}" fill="${col}"/>
      <text x="${ox.toFixed(0)}" y="${(top ? oy - r - 22 : oy + r + 15).toFixed(0)}" class="ml">${esc(SRC(x.source).name.toUpperCase())}</text><text x="${ox.toFixed(0)}" y="${(top ? oy - r - 8 : oy + r + 29).toFixed(0)}" class="mv">${esc(K(x.total))}</text></g>`; }).join('');
  const d3 = { segs: segs.map(([k, s0, s1]) => ({ c: SR_COL[k], p: s1 - s0 })), moons: moonPos, sel, tint: sel ? SRC_HEX[sel] || '#7f6cf0' : '#7f6cf0' };
  return `<div class="d3box" data-kind="planeta" data-d3='${esc(JSON.stringify(d3))}'><svg class="splanet" viewBox="0 -20 600 450" role="img" aria-label="Planeta se stavy ${sel ? 'zdroje ' + esc(SRC(sel).name) : 'všech zdrojů'}">
    <defs><radialGradient id="spg" cx="35%" cy="30%"><stop offset="0" stop-color="#c7d0ff"/><stop offset=".5" stop-color="${sel ? SRC(sel).color : '#6d5bd0'}"/><stop offset="1" stop-color="#1d1650"/></radialGradient></defs>
    <ellipse class="sorb" cx="${cx}" cy="${cy}" rx="262" ry="96" transform="rotate(${ROT} ${cx} ${cy})"/>
    <g class="sprg" transform="rotate(${ROT} ${cx} ${cy})">${ring(false)}</g>
    <circle class="sglobe" cx="${cx}" cy="${cy}" r="88" fill="url(#spg)"/>
    <g class="sprg" transform="rotate(${ROT} ${cx} ${cy})">${ring(true)}</g>
    ${moons}
    <text x="${cx}" y="350" class="slab">${sel ? esc(SRC(sel).name.toUpperCase()) + ' · CELKEM' : 'CELKEM EVIDOVÁNO'}</text>
    <text x="${cx}" y="384" class="stot">${esc(K(tt.total))}</text>
    <text x="${cx}" y="408" class="ssub">${sel ? 'ťukni znovu na měsíc a uvidíš všechno' : S.cases.length + ' ' + plural(S.cases.length, 'případ', 'případy', 'případů') + ' · ' + I.length + ' ' + plural(I.length, 'splátka', 'splátky', 'splátek') + ' · ťukni na měsíc'}</text>
  </svg></div>
  <div class="slegend">${ST.filter(k => tt[k]).map(k => `<span><i class="sring-${k}"></i>${C.ST_LABEL[k]}</span>`).join('')}</div>`;
}
function viewSouhrn(I) {
  const T = today(), t = C.totals(I, T), all = Math.max(1, t.total);
  const parts = [['PAID', 'Proplaceno', 'skutečně na účtu'], ['INVOICED', 'Na cestě', 'vyfakturováno, čeká na platbu'], ['READY', 'K akci', 'lze fakturovat hned'], ['WAITING', 'Čeká', 'budoucí nároky a podmínky'], ['LOST', 'Propadlo', 'nepočítá se do „zbývá“']];
  let acc = 0; const stops = parts.map(p => { const a = acc; acc += t[p[0]] / all * 360; return `${C.ST_COLOR[p[0]]} ${a}deg ${acc}deg`; }).join(',');
  const src = C.bySource(I, T).filter((s, k) => k < 4 || s.total > 0);
  return `<div class="grid g2" style="align-items:center">
  <section class="card supl"><div class="k">Stav vesmíru</div>${souhrnPlanet(I, T, src, t)}</section>
  <section class="card"><div class="k">Z čeho se vesmír skládá</div>
    ${parts.map(p => `<div class="row"><div class="l"><b><span class="chip" style="padding:0;color:var(--sr-${({ PAID: 'p', WAITING: 'w', READY: 'r', INVOICED: 'i', LOST: 'l' })[p[0]]})">●</span> ${p[1]}</b><span>${p[2]}</span></div><span class="mono">${K(t[p[0]])}</span></div>`).join('')}
    <div class="row"><div class="l"><b>Zbývá</b><span>celkem − proplaceno − propadlo</span></div><span class="mono" style="color:var(--mint)">${K(t.remaining)}</span></div>
    <div class="k" style="margin-top:18px">Podle zdroje</div>
    <div class="share">${src.map(s => `<i style="width:${s.total / all * 100}%;background:${SRC(s.source).color}"></i>`).join('')}</div>
    ${src.map(s => `<div class="row"><div class="l"><b style="color:${SRC(s.source).color}">${SI(s.source, 22)}${SRC(s.source).name}</b><span>proplaceno ${K(s.PAID)} · zbývá ${K(s.remaining)}${s.LOST ? ' · propadlo ' + K(s.LOST) : ''}</span></div><span class="mono">${K(s.total)}</span></div>`).join('')}
  </section></div>`;
}
/* ---------------- OBJEVITEL a LABORATOŘ (10. 12. 2026) ---------------- */
// Stopy i scénáře počítají čisté moduly objevitel.js a laborator.js; tady jen data a uložení hravého stavu (config/objevy).
function hravyCtx(I) { const T = today(); let krOpen = []; try { krOpen = KR.summary(krData(), T, {}).open; } catch (_) {} return { items: I, cases: S.cases, rok: S.rok, mesic: S.mesic, schuzky: S.schuzky, krOpen, today: T }; }
async function saveObjevy(next) { S.objevy = next; if (store.saveObjevy) await store.saveObjevy(next); }
OBS.setHooks({ save: saveObjevy });
LBS.setHooks({ save: patch => saveObjevy(OB.unlockAlbum({ ...OB.normState(S.objevy), ...patch }, today()).state) });
function viewObj(I) {
  const T = today(), ctx = hravyCtx(I), prev = OB.normState(S.objevy);
  const found = OB.discover(ctx), list = OB.place(OB.rank(found, prev.fb)).slice(0, 14);
  const next = OB.visit(prev, found, T); if (next) saveObjevy(next).catch(e => console.warn('objevitel', e));
  const st = next || prev;
  return OBS.objHtml({ today: T, objevy: list, state: st, seenBefore: Object.fromEntries(Object.entries(prev.seen).filter(([, d]) => d < T)),
    rhythm: OB.rhythmClock(I, T, (krData() || {}).lots || []), riddle: OB.riddle(I, T), stats: { paid: I.filter(i => i.paidAt).length, cases: S.cases.length } });
}
function viewLab(I) {
  const T = today(), ctx = hravyCtx(I), preset = S.labPreset || null; S.labPreset = null;
  const st = OB.normState(S.objevy);
  return LBS.labHtml({ today: T, base: LB.baseline(ctx), known: LB.known(I, T), preset, plan: st.plan, state: { vzorky: st.vzorky, labSaved: st.labSaved } });
}
/* ---------------- VYSVĚTLIVKY (v8.33) ---------------- */
function viewHelp() {
  const sec = (id, title, color, items) => `<section class="card hlp" id="hlp-${id}"><h2 class="obh3" style="color:${color}">${title}</h2>${items.map(([h, t]) => `<details class="hlpi"><summary>${h}</summary><p>${t}</p></details>`).join('')}</section>`;
  return `<section class="card hlp"><div class="k">Vysvětlivky</div><h2 class="obh" style="color:#f0abfc">Jak to funguje</h2>
    <p class="meta">Ťukni na otázku a rozbalí se odpověď. Obecně platí: <b>čísla</b> počítá appka ze skutečných dat, <b>Skřítek</b> je jen vykládá. Co je označené ≈ nebo „ODHAD · NE GARANCE“, je odhad, ne nárok.</p>
    <div class="btns"><a class="btn ghost" href="#hlp-obj">Objevitel</a><a class="btn ghost" href="#hlp-lab">Laboratoř</a><a class="btn ghost" href="#hlp-mlha">Mlha a Lektvar</a></div></section>
  ${TRI.is3d() ? `<section class="card zbl" id="zblizka"><div class="k">Skřítek zblízka</div><div class="meta" style="margin:4px 0 10px">Otoč ho prstem do stran, ťukni a vyskočí. Dole mu vybereš náladu.</div><canvas data-noswipe role="img" aria-label="Skřítek ve 3D"></canvas><div class="obchips">${Object.entries(TRI.POSE_NAMES).map(([k, n]) => `<button type="button" class="obchip" data-pose="${k}" style="--c:#f0abfc">${n}</button>`).join('')}</div></section>` : ''}
  ${sec('obj', 'Objevitel', 'var(--mint)', [
    ['Co je stopa?', 'Něco, čeho si appka všimla ve tvých platbách a případech: týden, kdy se sejde víc plateb, pravidelný rytmus, faktura, která čeká moc dlouho, propad úspěšnosti… Stopa je <b>hypotéza nebo otázka, ne fakt</b>. Každou najde pevný výpočet (žádná AI), takže stejná data dají vždy stejné stopy.'],
    ['Jak číst Sonar (radar)?', 'Každá tečka je jedna stopa. <b>Barva</b> = kategorie (Průsečík, Vzorec, Něco mi nesedí, Co kdyby…, Malé tajemství, Otázka, Myšlenkový experiment). <b>Výseč</b> = zdroj (GOORN, Domoveo, Pro-Factor, Krypto, Grafika; nahoře „všechny zdroje“). <b>Vzdálenost od středu</b> = jak daleko v čase je (týden, měsíc, čtvrtletí, rok). Paprsek oběhne za 6 s a rozsvítí, co míjí. Zlatý bod = nová stopa od minula.'],
    ['Co znamená „Jistota stopy“?', 'Jak moc data stopu podporují: víc případů a pravidelnější čísla = vyšší jistota. Stopy z krátké řady (třeba Domoveo, kde máš zatím pár měsíců) mají jistotu nižší.'],
    ['Proč to vidím?', 'Tlačítko ukáže důkazy: z jakých plateb, dat a výpočtu stopa vznikla. Druhým ťuknutím se vrátí graf.'],
    ['Sedí / Nesedí', 'Tvoje zpětná vazba se ukládá. „Sedí“ – podobné stopy se budou ukazovat výš. „Nesedí“ – stopa zmizí a celá kategorie se trochu ztiší.'],
    ['Rytmus peněz', 'Rok jako hodiny: nahoře leden, po směru ručiček měsíce. Každý prstenec je jeden zdroj (zvenku Domoveo, GOORN, Krypto, Pro-Factor, Grafika), každá tečka jedna platba – čím větší, tím víc peněz. Ručička ukazuje dnešek; tečky za ní jsou z loňska (slabší). U Krypta se počítají i vklady (nákupy). Ťukni na zdroj a uvidíš jeho rytmus, nejdelší ticho a nejsilnější měsíc.'],
    ['Hádanka dne', 'Jednou denně: tipni si posuvníkem a dej Odhalit. Odpověď je vždy <b>fakt z dat</b> (např. kolik letos přišlo). Trefa = do ±10 %. Trefy za sebou tvoří sérii.'],
    ['Album objevů', '12 karet: za každou kategorii stopy, za pět „Sedí“, za tři trefy v hádance, za tři vzorky v Laboratoři, za trojitý průsečík… a jedna tajná. Získané karty zůstávají natrvalo.']
  ])}
  ${sec('lab', 'Laboratoř – Míchací stůl', 'var(--vio)', [
    ['K čemu to je?', 'Zkoušíš „co kdyby“: pohneš baňkou a hned vidíš, jak by vypadalo příštích 6 měsíců. <b>Scénář nikdy nic nezapíše</b> – skutečná data zůstanou, jak jsou.'],
    ['Odkud jsou čísla „realita“?', 'Ze tvých dat: schůzky Domovea = provedené schůzky za posledních 28 dní (÷ 4), úspěšnost = poslední dva měsíce z ročního přehledu Domovea (včetně běžícího), tržba a podíl vlastních klientů = podepsané zakázky za 90 dní, GOORN = montáže za 26 týdnů. Odkud přesně, je napsané pod grafem.'],
    ['Baňky', '<b>Schůzky za týden</b> (do kapacity 23) · <b>úspěšnost nabídek</b> (kolik schůzek skončí podpisem) · <b>průměrná tržba na zakázku</b> s DPH · <b>vlastní klienti</b> (z nich je provize 25 % místo 17 %) · <b>GOORN montáže za týden</b>. Marže z podpisu = tržba bez DPH × provize; k tomu odměna za každou schůzku.'],
    ['Realita a Scénář (tečky)', 'Horní čára = co přijde podle dnešních čísel, dolní = s tvými baňkami. Každá tečka je platba v den, kdy přibližně přijde (barva = zdroj, čárkovaná = jen očekávaná po plánovaném servisu). Sloupce dole porovnávají měsíce.'],
    ['Recepty a vzorky', 'Recepty jsou hotové směsi (Zlý měsíc, Plný kalendář, Víc doporučení, Turbo GOORN, Chiméra – všichni podepíší). „Uložit vzorek“ si zapamatuje tvou směs jako A, B nebo C; ťuknutím na zkumavku se vrátí.'],
    ['Můj plán – cíl, volno a pauzy', 'Cíl (např. 85 000 Kč měsíčně do června 2027) a období, kdy se nepracuje: dovolená (vše), zimní pauza GOORN, pauza Domovea. Pauzy ubírají pracovní dny v realitě, ve scénářích i v Mlze. Plán se ukládá.']
  ])}
  ${sec('mlha', 'Mlha budoucnosti a Zpětný lektvar', 'var(--gold)', [
    ['Co je 120 možných roků?', 'Budoucnost není jedna čára. Appka 120× „přehraje“ příštích 12 měsíců: v každé verzi se počet schůzek, úspěšnost a montáže trochu náhodně liší kolem tvých dnešních čísel. Každá čára = jeden možný průběh měsíčních příjmů. Kde je čar hodně, je to pravděpodobné.'],
    ['Jak číst graf', 'Bílá čára = typický (prostřední) průběh. Tmavší pás = polovina všech verzí, světlejší pás = 90 % verzí. Zlatá čárkovaná = tvůj cíl. Zvýrazněný sloupec = měsíc, do kterého cíl chceš.'],
    ['Šance na cíl', 'Kolik ze 120 verzí v měsíci cíle dosáhne aspoň cílové částky. 40 % = ve 48 verzích ze 120.'],
    ['Ukaž jeden rok', 'Smolný (horších 10 %), Typický (prostřední), Šťastný (lepších 10 %) nebo Náhodný: rozsvítí jednu konkrétní čáru a vypíše její čísla po měsících. Zamíchat osud = nových 120 verzí.'],
    ['Podívat se do', 'Posuvník vybere měsíc; vpravo uvidíš, jak se verze v tom měsíci rozdělily (nahoře víc, dole míň), a šanci na cíl právě v něm.'],
    ['Zpětný lektvar', 'Nastavíš, kolik chceš měsíčně, a Skřítek spočítá, kolik schůzek Domoveo (při dnešní úspěšnosti a tržbě) nebo montáží GOORN by to chtělo. Zvládnutelné = do 80 % kapacity, na hraně = do 100 %, sci-fi = nad kapacitu. Cíl se propíše i do Mlhy.']
  ])}`;
}
function viewSoon(tab) {
  const pose = { cas: 'cas', obj: 'vzorec', lab: 'laborator' }[tab];
  const info = { cas: ['Časový stroj', 'Cestování penězi v čase nad tvými skutečnými daty (−2 týdny až +12 měsíců, scénáře ±30 dní).', 'fáze 4'],
    obj: ['Objevitel', 'Vzorce, anomálie a průsečíky z tvých dat. Každý objev ukáže, z čeho vznikl.', 'fáze 5'],
    lab: ['Laboratoř „Co kdyby…“', 'Realita vs. scénář: posuň platby, přidej instalace a sleduj, jak se mění časový prostor peněz.', 'fáze 6'] }[tab];
  return `<section class="card"><div class="elf">${ELF(pose, 140)}<div class="bubble"><span class="tagc">Připravuju · ${info[2]}</span><div class="hl">${info[0]}</div><div class="meta">${info[1]} Návrh vzhledu už máš schválený, teď nejdřív musí pevně stát finanční základ.</div></div></div></section>`;
}


/* ---------------- ÚRODA ---------------- */
const UR_VIEWS = [['day', 'Semínka', 'den'], ['week', 'Zaseto', 'týden'], ['month', 'Úroda', 'měsíc'], ['harvest', 'Sklizeň', 'zpětně']];
const DNL = ['pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota', 'neděle'], DNS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
const dow = d => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7;
const ST_UR = { done: ['🌾', 'sklizeno', 'fakturováno'], cond: ['🌱', 'klíčí', ''], lost: ['🍂', 'uschlo', 'storno'] };
const kShort = m => { const v = m / 100; return v >= 1000 ? (Math.round(v / 100) / 10).toLocaleString('cs-CZ') + 'k' : String(Math.round(v)); };
function urSeeds() { return U.seeds(S.cases, S.uroda, today()); }
function urodaTile() {
  const T = today(), r = U.range('week', T), sm = U.summarize(U.inRange(urSeeds(), r));
  return { k: 'Zaseto · tento týden', v: K(sm.live), sub: sm.count + ' ' + plural(sm.count, 'obchod', 'obchody', 'obchodů') + ' · 🌾 ' + K(sm.done) + ' už sklizeno', c: 'var(--lime)', a: 'uroda' };
}
function urLabel(v, r) {
  if (v === 'day') return DNL[dow(r.from)] + ' ' + C.fmtDate(r.from);
  if (v === 'week') return C.fmtDateShort(r.from) + ' – ' + C.fmtDate(r.to);
  return C.monShort(r.from) + ' ' + r.from.slice(0, 4);
}
function urChart(cols, view) {
  const W = 720, H = 250, L = 46, R = 10, Tp = 24, B = 30;
  const max = Math.max(1000 * 100, ...cols.map(c => c.sum.all));
  const step0 = max / 4 / 100, mag = Math.pow(10, Math.floor(Math.log10(step0))), step = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= step0) * 100, top = Math.ceil(max / step) * step;
  const y = v => Tp + (H - Tp - B) * (1 - v / top), bw = (W - L - R) / cols.length, gap = cols.length > 20 ? 2 : bw * .28;
  const srcs = U.UR_SOURCES;
  let h = '<defs>' + srcs.map((s, k) => `<pattern id="ur-h${k}" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="${SRC(s).color}" fill-opacity=".16"/><ellipse cx="2.5" cy="2.5" rx="1.6" ry="2.2" fill="${SRC(s).color}" transform="rotate(-25 2.5 2.5)"/><ellipse cx="7" cy="7" rx="1.6" ry="2.2" fill="${SRC(s).color}" transform="rotate(20 7 7)"/></pattern><pattern id="ur-g${k}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${SRC(s).color}"/><path d="M4 0v8M4 2l-2-1.5M4 2l2-1.5M4 5l-2-1.5M4 5l2-1.5" stroke="var(--bg)" stroke-opacity=".22" stroke-width="1" fill="none"/></pattern>`).join('') + '</defs>';
  for (let v = 0; v <= top; v += step) h += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--s3)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" fill="var(--mu)" font-size="11" font-family="JetBrains Mono,monospace">${kShort(v)}</text>`;
  cols.forEach((c, i) => {
    const x = L + i * bw + gap / 2, w = bw - gap; let acc = 0;
    const lab = view === 'day' ? c.label : c.day ? (view === 'week' ? DNS[i] + ' ' + Number(c.day.slice(8)) : String(Number(c.day.slice(8)))) : c.month ? C.monShort(c.label) : c.label;
    const click = c.day && !c.future ? `data-a="ur-day" data-d="${c.day}"` : c.month ? `data-a="ur-month" data-d="${c.from}"` : '';
    h += `<g class="urbar${click ? ' click' : ''}" ${click} ${click ? 'tabindex="0" role="button"' : ''}><title>${esc(lab)}: ${K(c.sum.live)}</title>`;
    srcs.forEach((s, k) => ['done', 'cond'].forEach(st => { const v = c.xs.filter(z => z.source === s && z.st === st).reduce((a, z) => a + z.amountMinor, 0); if (!v) return; const y1 = y(acc + v), y0 = y(acc); h += `<rect x="${x}" y="${y1}" width="${w}" height="${Math.max(0, y0 - y1 - 1)}" rx="${cols.length > 20 ? 1.5 : 4}" fill="url(#ur-${st === 'done' ? 'g' : 'h'}${k})"/>`; acc += v; }));
    if (c.sum.lost) { const y1 = y(acc + c.sum.lost), y0 = y(acc); h += `<rect x="${x + 1}" y="${y1}" width="${w - 2}" height="${Math.max(0, y0 - y1 - 2)}" rx="3" fill="#8a6a4a" fill-opacity=".15" stroke="#b08860" stroke-dasharray="2 3" stroke-width="1.5"/>`; if (cols.length <= 14 && y0 - y1 > 16) h += `<text x="${x + w / 2}" y="${(y1 + y0) / 2 + 5}" text-anchor="middle" font-size="13">🍂</text>`; acc += c.sum.lost; }
    if (c.sum.live && cols.length <= 14) h += `<text x="${x + w / 2}" y="${y(acc) - 6}" text-anchor="middle" fill="var(--fg)" font-size="12.5" font-weight="800" font-family="Manrope,sans-serif">${kShort(c.sum.live)}</text>`;
    if (cols.length <= 14 || Number(lab) % 5 === 1) h += `<text x="${x + w / 2}" y="${H - B + 16}" text-anchor="middle" fill="${c.future ? '#4a4373' : c.day && dow(c.day) >= 5 ? '#6b6494' : 'var(--fg2)'}" font-size="11.5" font-family="JetBrains Mono,monospace">${esc(lab)}</text>`;
    if (c.day === today() || c.cur) h += `<circle cx="${x + w / 2}" cy="${H - B + 23}" r="2.5" fill="var(--mint)"/>`;
    h += '</g>';
  });
  return `<svg class="urchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graf úrody">${h}</svg>`;
}
function urRow(x) {
  const [ic, lb] = ST_UR[x.st], s = SRC(x.source);
  return `<div class="urrow${x.st === 'lost' ? ' lost' : ''}"${x.caseId ? ` data-a="open" data-c="${x.caseId}" style="cursor:pointer"` : ''}><span class="ust" style="background:${s.color}"></span><div style="min-width:0"><b>${esc(x.title || s.name)}</b><span class="meta">${SI(x.source, 16)}${esc(s.name)}${x.note ? ' · ' + esc(x.note) : ''}</span>
    <span class="upill ${x.st}">${ic} ${lb}${x.st === 'cond' ? ' – ' + (U.WAIT_TXT[x.source] || 'čeká') : x.st === 'done' ? ' – fakturováno' : ' – storno'}</span>${x.approx ? '<span class="upill ap" title="Přesný den obchodu neznáme – podle uzavření města, instalace nebo prvního načtení">≈ den odhadem</span>' : ''}</div><span class="mono">${K(x.amountMinor)}</span></div>`;
}
// ÚRODA-1 Záhony + ÚRODA-2 Sklenice dnů (Myrda 11. 12. 2026). Rostlinka/semínko = jeden obchod; výška/velikost podle provize.
function urBeds(xs) {
  const srcs = U.UR_SOURCES.filter(s => xs.some(x => x.source === s) || ['Pro-Factor', 'GOORN', 'Domoveo.cz'].includes(s));
  const W = 720, BH = 78, L = 128, max = Math.max(100000, ...xs.map(x => x.amountMinor));
  let h = '';
  srcs.forEach((s, bi) => {
    const y = 30 + bi * BH + 52, col = SRC(s).color, ps = xs.filter(x => x.source === s).sort((a, b) => a.date.localeCompare(b.date)), sum = ps.filter(x => x.st !== 'lost').reduce((a, x) => a + x.amountMinor, 0);
    h += `<text x="0" y="${y - 22}" class="ubn" fill="${col}">${esc(SRC(s).name.toUpperCase())}</text><text x="0" y="${y - 6}" class="ubv">${esc(K(sum))}</text>`;
    h += `<path d="M${L} ${y + 6} H${W - 6}" class="ubsoil"/><path d="M${L} ${y + 2} H${W - 6}" class="ubfur"/>`;
    if (!ps.length) { h += `<path d="M${L + 22} ${y} q5 -14 -6 -18" class="ubdry"/><text x="${L + 40}" y="${y - 4}" class="ubnone">zatím nic</text>`; return; }
    const n = ps.length, sp = Math.min(54, (W - L - 30) / n), shown = ps;
    shown.forEach((x, k) => {
      const px = L + 20 + k * sp, hh = 12 + Math.sqrt(x.amountMinor / max) * 34, top = y - 4 - hh, click = x.caseId ? `data-a="open" data-c="${x.caseId}"` : `data-a="ur-day" data-d="${x.date}"`;
      const tip = `${x.title || SRC(s).name} · ${K(x.amountMinor)} · ${x.st === 'done' ? 'sklizeno' : x.st === 'lost' ? 'uschlo' : 'klíčí'}`;
      h += `<g class="upl ${x.st}" style="--c:${col};animation-delay:${(bi * 0.15 + k * 0.04).toFixed(2)}s;transform-origin:${px.toFixed(0)}px ${y}px" ${click} role="button" tabindex="0" aria-label="${esc(tip)}"><title>${esc(tip)}</title><rect x="${(px - 10).toFixed(0)}" y="${(top - 12).toFixed(0)}" width="20" height="${(hh + 18).toFixed(0)}" fill="transparent"/>`;
      if (x.st === 'lost') h += `<path d="M${px.toFixed(0)} ${y} q4 ${(-hh * .5).toFixed(0)} -8 ${(-hh * .55).toFixed(0)}" class="ubdry"/><circle cx="${(px - 8).toFixed(0)}" cy="${(y - hh * .55).toFixed(0)}" r="3" fill="#8a6d4f"/>`;
      else {
        h += `<path d="M${px.toFixed(0)} ${y} V${top.toFixed(0)}" class="ustem"/><path d="M${px.toFixed(0)} ${(y - hh * .4).toFixed(0)} q-11 -5 -13 -14 q11 2 13 14" class="ulf1"/><path d="M${px.toFixed(0)} ${(y - hh * .6).toFixed(0)} q11 -7 13 -16 q-12 3 -13 16" class="ulf2"/>`;
        h += x.st === 'done' ? `<circle cx="${px.toFixed(0)}" cy="${(top - 3).toFixed(0)}" r="8" class="ufl"/><circle cx="${px.toFixed(0)}" cy="${(top - 3).toFixed(0)}" r="3.5" class="ufc"/>` : `<circle cx="${px.toFixed(0)}" cy="${(top - 2).toFixed(0)}" r="4.5" fill="${col}"/>`;
      }
      h += '</g>';
    });
  });
  const H = 30 + srcs.length * BH + 10;
  return `<section class="card ubeds"><div class="k">Záhony · každá rostlinka je jeden obchod</div>
    <svg class="ubsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Záhony zdrojů s obchody">${h}</svg>
    <div class="ukey"><span><i class="ukb"></i><b>klíčí</b></span><span><i class="ukf"></i><b>sklizeno</b> – fakturováno</span><span><i class="ukd"></i><b>uschlo</b> – storno, propadlo</span></div></section>`;
}
function urJars(cols, view) {
  const n = cols.length, W = 720, H = 210, gap = n > 14 ? 4 : 18, jw = (W - gap * (n - 1)) / n, jh = 140, y0 = 30;
  const max = Math.max(1, ...cols.map(c => c.xs.length ? c.xs.reduce((a, x) => a + x.amountMinor, 0) : 0));
  let h = '';
  cols.forEach((c, i) => {
    const x0 = i * (jw + gap), lab = c.day ? (view === 'week' ? DNS[i] : String(Number(c.day.slice(8)))) : c.label;
    const click = c.day && !c.future ? `data-a="ur-day" data-d="${c.day}" role="button" tabindex="0"` : '';
    h += `<g class="ujar${c.future ? ' fut' : ''}${click ? ' click' : ''}" ${click}><title>${esc(c.day ? C.fmtDate(c.day) : lab)}: ${esc(K(c.sum.live))}</title>`;
    h += `<path d="M${x0.toFixed(1)} ${y0} v${jh - 12} q0 12 12 12 h${(jw - 24).toFixed(1)} q12 0 12 -12 v-${jh - 12}" class="ujb"/><rect x="${(x0 - 2).toFixed(1)}" y="${y0 - 8}" width="${(jw + 4).toFixed(1)}" height="8" rx="4" class="ujl"/>`;
    // semínka od dna, po řádcích
    const seeds = c.xs.slice().sort((a, b) => b.amountMinor - a.amountMinor);
    let rad = sd => Math.max(2.2, Math.min(jw / 2 - 3, (n > 14 ? 2 : 4) + Math.sqrt(sd.amountMinor / 100) / (n > 14 ? 9 : 4.5)));
    const place = sc => { const out = []; let cx = x0 + 4, cy = y0 + jh - 4, rowH = 0; for (const sd of seeds) { const r = rad(sd) * sc; if (cx + 2 * r > x0 + jw - 3) { cx = x0 + 4; cy -= rowH + 1; rowH = 0; } out.push([cx + r, cy - r, r, sd]); cx += 2 * r + 1; rowH = Math.max(rowH, 2 * r); } return { out, top: cy - rowH }; };
    let sc = 1, pl = place(sc); while (pl.top < y0 + 6 && sc > 0.3) { sc *= 0.85; pl = place(sc); }
    pl.out.forEach(([cx, cy, r, sd], k) => { h += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" class="usd ${sd.st}" style="--c:${SRC(sd.source).color};animation-delay:${(i * 0.06 + k * 0.03).toFixed(2)}s"/>`; });
    if (c.sum.live && n <= 14) h += `<text x="${(x0 + jw / 2).toFixed(1)}" y="${y0 - 14}" class="ujv">${esc(kShort(c.sum.live))}</text>`;
    if (n <= 14 || Number(lab) % 5 === 1) h += `<text x="${(x0 + jw / 2).toFixed(1)}" y="${y0 + jh + 20}" class="ujd${c.day === today() ? ' now' : ''}">${esc(lab)}</text>`;
    h += '</g>';
  });
  return `<svg class="urchart ujars" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sklenice dnů se semínky obchodů">${h}</svg>`;
}
function viewUroda() {
  const T = today(), all = urSeeds(), v = S.urView;
  if (!S.urAnchor) S.urAnchor = T;
  const seg = `<div class="useg" role="group" aria-label="Pohled úrody">${UR_VIEWS.map(([k, a, b]) => `<button type="button" class="${v === k ? 'on' : ''}" aria-pressed="${v === k}" data-a="ur-view" data-v="${k}">${a}<small>${b}</small></button>`).join('')}</div>`;
  const legend = `<div class="ukey"><span>🌱 <b>klíčí</b> – čeká na servis, uzavření města, instalaci</span><span>🌾 <b>sklizeno</b> – fakturováno</span><span>🍂 <b>uschlo</b> – storno, propadlo</span></div>`;
  const srcCards = (sm) => `<div class="usrcs">${U.UR_SOURCES.filter(s => sm.bySrc[s] || ['Pro-Factor', 'GOORN', 'Domoveo.cz'].includes(s)).map(s => { const b = sm.bySrc[s] || { live: 0, done: 0, count: 0, lost: 0 }; return `<div class="usrc"><b style="color:${SRC(s).color}">${SI(s, 20)}${esc(SRC(s).name)}</b><span class="v">${K(b.live)}</span><span class="meta">${b.count} ${plural(b.count, 'obchod', 'obchody', 'obchodů')} · 🌾 ${K(b.done)}${b.lost ? ' · 🍂 ' + K(b.lost) : ''}</span><i class="ubar"><i style="width:${b.live ? b.done / b.live * 100 : 0}%;background:${SRC(s).color}"></i></i></div>`; }).join('')}</div>`;
  const strip = sm => { const a = sm.all || 1; return `<div class="ustrip"><i style="width:${sm.done / a * 100}%" class="d"></i><i style="width:${sm.cond / a * 100}%" class="c"></i><i style="width:${sm.lost / a * 100}%" class="l"></i></div>
    <div class="ulegend"><span>🌾 sklizeno <b>${K(sm.done)}</b></span><span>🌱 klíčí <b>${K(sm.cond)}</b></span><span>🍂 uschlo <b>${K(sm.lost)}</b>${sm.lost ? ' (' + Math.round(sm.lost / a * 100) + ' %)' : ''}</span></div>`; };
  if (v === 'harvest') {
    const span = S.urSpan, cols = U.columns('harvest', null, all, T, span);
    const xs = cols.flatMap(c => c.xs), sm = U.summarize(xs), succ = U.success(xs);
    const best = cols.slice().sort((a, b) => b.sum.live - a.sum.live)[0];
    return `<div class="grid"><section class="card urhead"><div class="urtop"><div><div class="k">Úroda · co nám práce přinese</div><h2 class="disp urh">Sklizeň</h2></div>${seg}</div>
      <div class="seg2" style="margin-top:4px">${[[6, '6 měsíců'], [12, 'rok'], ['all', 'vše od 2025']].map(([k, l]) => `<button type="button" class="${span === k ? 'on' : ''}" data-a="ur-span" data-s="${k}">${l}</button>`).join('')}</div>
      <div class="ubig"><span class="disp">${K(sm.live)}</span><span class="meta">zaseto za období · ${sm.count} ${plural(sm.count, 'obchod', 'obchody', 'obchodů')}</span></div>${strip(sm)}</section>
      <section class="card">${legend}${urChart(cols, 'harvest')}<div class="meta">Ťukni na měsíc a otevře se jeho Úroda.</div></section>
      <section class="card"><div class="k">Jak se semínka ujala · podle zdroje</div><div class="meta" style="margin:4px 0 10px">Úspěšnost = sklizeno ÷ (sklizeno + uschlo). Co ještě klíčí, se nepočítá.</div>
        ${succ.map(r => `<div class="row"><div class="l"><b style="color:${SRC(r.source).color}">${SI(r.source, 20)}${esc(SRC(r.source).name)}</b><span>🌾 ${K(r.done)} · 🌱 ${K(r.cond)} · 🍂 ${K(r.lost)}</span></div><span class="mono usucc">${r.pct == null ? '–' : r.pct + ' %'}</span></div>`).join('') || '<div class="empty">Zatím žádné obchody.</div>'}
        <div class="elfline">${ELF('napad', 72)}<div>${best && best.sum.live ? `Nejbohatší úroda: <b>${best.month ? C.monShort(best.label) + ' ' + best.label.slice(0, 4) : esc(best.label)}</b> – ${K(best.sum.live)}.` : 'Tady se bude ukazovat, jak se semínka ujímají.'} Dny označené ≈ jsou odhad (starší obchody bez přesného data).</div></div></section></div>`;
  }
  const r = U.range(v, S.urAnchor), xs = U.inRange(all, r), sm = U.summarize(xs);
  const pr = U.prevRange(v, r, T), pv = U.summarize(U.inRange(all, pr)).live;
  const d = pv ? Math.round((sm.live - pv) / pv * 100) : null;
  const cmpTxt = v === 'day' ? 'minulý ' + DNL[dow(r.from)] : v === 'week' ? 'minulý týden' : 'stejné dny minulého měsíce';
  const cols = U.columns(v, r, xs, T);
  const byDay = {}; xs.forEach(x => (byDay[x.date] = byDay[x.date] || []).push(x));
  const days = Object.keys(byDay).sort().reverse(), lim = v === 'month' ? 7 : 99;
  const top = U.UR_SOURCES.slice().sort((a, b) => ((sm.bySrc[b] || {}).live || 0) - ((sm.bySrc[a] || {}).live || 0))[0];
  const elf = !sm.live ? (v === 'day' ? 'Tenhle den bez nového semínka. I odpočinek se počítá. 🙂' : 'V tomhle období zatím nic zaseto.')
    : v === 'month' && sm.lost ? `Ze zasetého je sklizeno <b>${Math.round(sm.done / (sm.all || 1) * 100)} %</b>, uschlo ${Math.round(sm.lost / (sm.all || 1) * 100)} %. Zbytek klíčí.`
    : `${v === 'week' ? 'Tenhle týden' : v === 'day' ? 'Dnes v tomhle dni' : 'Tento měsíc'} jste zaseli <b>${K(sm.live)}</b>, nejvíc táhne <b>${esc(SRC(top).name)}</b>.${sm.cond ? ' Klíčí ' + K(sm.cond) + ' – čeká na servis, uzavření města nebo instalaci.' : ''}`;
  const nextDis = r.to >= T, prevDis = r.from <= U.FROM;
  return `<div class="grid"><section class="card urhead"><div class="urtop"><div><div class="k">Úroda · co nám práce přinese podle dne obchodu</div><h2 class="disp urh">${UR_VIEWS.find(x => x[0] === v)[1]}</h2></div>${seg}</div>
    <div class="unav"><button type="button" class="ibtn" data-a="ur-shift" data-d="-1" aria-label="Předchozí" ${prevDis ? 'disabled' : ''}>‹</button><span class="mono">${urLabel(v, r)}</span><button type="button" class="ibtn" data-a="ur-shift" data-d="1" aria-label="Další" ${nextDis ? 'disabled' : ''}>›</button></div>
    <div class="ubig"><span class="disp">${K(sm.live)}</span><span class="meta">zaseto · ${sm.count} ${plural(sm.count, 'obchod', 'obchody', 'obchodů')}</span>${d != null ? `<span class="ucmp${d < 0 ? ' down' : ''}">${d >= 0 ? '+' : ''}${d} % proti: ${cmpTxt}</span>` : ''}</div>${strip(sm)}</section>
    ${urBeds(xs)}
    <section class="card">${v === 'day' ? legend + urChart(cols, v) : `<div class="k">Sklenice dnů · každé semínko je jeden obchod</div>${urJars(cols, v)}<div class="meta">Ťukni na sklenici a otevřou se Semínka toho dne. Zlatě = sklizeno, barevně = klíčí, hnědě = uschlo.</div>`}</section>
    ${srcCards(sm)}
    <section class="card"><div class="elfline">${ELF(sm.live ? 'hura' : 'klid', 72)}<div>${elf}</div></div></section>
    <section class="card"><div class="k">Deník obchodů</div><div class="ufeed">${days.length ? days.slice(0, lim).map(dd => `<div class="uday"><div class="udh"><span>${DNL[dow(dd)]} ${C.fmtDateShort(dd)}</span><b class="mono">${K(byDay[dd].filter(x => x.st !== 'lost').reduce((a, x) => a + x.amountMinor, 0))}</b></div>${byDay[dd].map(urRow).join('')}</div>`).join('') + (days.length > lim ? `<div class="meta" style="text-align:center">… a další ${days.length - lim} ${plural(days.length - lim, 'den', 'dny', 'dní')} – ťukni na sloupec v grafu</div>` : '') : '<div class="empty">Žádné obchody v tomto období.</div>'}</div></section>
    ${(() => { const dv = v === 'week' || v === 'day' || v === 'month' ? v : 'month', o = DM.overview(S.cases, S.schuzky, dv, S.urAnchor, T, S.nabidkyDny); return `<section class="card"><div class="k">Domoveo · podepsáno · ${o.podepsano.count}</div>${dmRows(o.podepsano.items, DM_COL.signed)}</section>
    <section class="card"><div class="k">Domoveo · odservisováno · ${o.odservisovano.count}</div>${dmRows(o.odservisovano.items, DM_COL.serviced)}</section>`; })()}</div>`;
}



/* ---------------- DOMOVEO: rok na jeden pohled (7. 12. 2026) ---------------- */
const MCOL = ['#7dd3fc', '#93a5ff', '#86efac', '#5eead4', '#f0abfc', '#fde047', '#fb923c', '#f87171', '#bef264', '#d6a36a', '#c084fc', '#e2e8f0'];
const MSH = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
function dmHead(v, r) {
  const m = +r.from.slice(5, 7) - 1, name = MON_N[m].charAt(0).toUpperCase() + MON_N[m].slice(1);
  const sub = v === 'month' ? r.from.slice(0, 4) : v === 'week' ? C.fmtDateShort(r.from) + ' – ' + C.fmtDate(r.to) : DNL[dow(r.from)] + ' ' + C.fmtDate(r.from);
  return `<div class="mhead"><span class="mname">${v === 'month' ? name : v === 'week' ? 'Týden' : DNS[dow(r.from)]}</span><span class="msub mono">${sub}</span></div>`;
}
// 12 měsíců: záznamy z backendu (domoveoMesice) + tržba z podepsaných zakázek (cena bez DPH × 1,12, storna pryč) + schůzky z dnů
function dmYearData(T) {
  const out = [], rok = S.rok || {}, dny = (S.schuzky && S.schuzky.dny) || {};
  for (let o = -11; o <= 0; o++) {
    const ym = C.addMonths(T.slice(0, 7) + '-01', o).slice(0, 7), z = rok[ym] || {}, m = +ym.slice(5, 7) - 1;
    const signed = S.cases.filter(c => c.source === 'Domoveo.cz' && c.kind !== 'bonus' && (c.triggerDate || '').slice(0, 7) === ym && !(c.installments || []).every(i => i.lostAt));
    const trz = signed.reduce((s, c) => s + (c.priceNetMinor || Math.round((c.totalAmountMinor || 0) * 100 / (c.rate || 17))), 0);
    let sch = z.schuzky; if (sch == null) { let n = 0, any = false; for (const [d, x] of Object.entries(dny)) if (d.slice(0, 7) === ym) { n += x.h || 0; any = true; } sch = any ? n : null; }
    const has = z.marzeMinor != null || sch != null || signed.length;
    out.push({ ym, m, name: MON_N[m].charAt(0).toUpperCase() + MON_N[m].slice(1), col: MCOL[m], has, prubezne: !!z.prubezne || o === 0,
      schuzky: sch, usp: z.uspesnostPct ?? null, trz: signed.length ? Math.round(trz * 1.12 / 100) * 100 : (has ? 0 : null), kon: z.kontakty ?? null,
      avg: z.kontakty != null && sch ? Math.round(z.kontakty / sch * 10) / 10 : null, mar: z.marzeMinor ?? null });
  }
  return out;
}
const DMY_K = [['mar', 'Marže', x => K(x)], ['trz', 'Tržba s DPH', x => K(x)], ['schuzky', 'Schůzky', x => String(x)], ['usp', 'Úspěšnost', x => x + ' %'], ['kon', 'Kontakty', x => String(x)], ['avg', '∅ kontaktů / schůzku', x => String(x).replace('.', ',')]];
function dmYear(T) {
  const ys = dmYearData(T), ki = S.dmyK || 0, [key, label, fmt] = DMY_K[ki];
  const mi = S.dmyM == null ? 11 : S.dmyM, sel = ys[mi], vals = ys.map(y => y[key]), mx = Math.max(1, ...vals.filter(v => v != null));
  const sum = k => ys.reduce((s, y) => s + (y[k] || 0), 0), schS = sum('schuzky'), konS = sum('kon'), usps = ys.filter(y => y.usp != null);
  const tot = [['Schůzky', String(schS)], ['Úspěšnost', usps.length ? Math.round(usps.reduce((s, y) => s + y.usp, 0) / usps.length) + ' %' : '–'], ['Tržba s DPH', K(sum('trz'))], ['Kontakty', String(konS)], ['∅ kont./sch.', schS && konS ? String(Math.round(konS / schS * 10) / 10).replace('.', ',') : '–'], ['Naše marže', K(sum('mar'))]];
  const P = (r, a) => (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1);
  const segs = ys.map((y, i) => { const v = y[key], a0 = i / 12 * 2 * Math.PI - Math.PI / 2 + .025, a1 = (i + 1) / 12 * 2 * Math.PI - Math.PI / 2 - .025, r0 = 78, r1 = r0 + (v == null ? 4 : 8 + v / mx * 112), am = (a0 + a1) / 2;
    return `<g class="dmseg${i === mi ? ' on' : ''}" data-a="dmy-m" data-m="${i}" role="button" tabindex="0" aria-label="${y.name}: ${v == null ? 'bez dat' : fmt(v)}"><path d="M${P(r0, a0)} L${P(r1, a0)} A${r1} ${r1} 0 0 1 ${P(r1, a1)} L${P(r0, a1)} A${r0} ${r0} 0 0 0 ${P(r0, a0)}Z" fill="${y.col}" fill-opacity="${v == null ? .18 : i === mi ? 1 : .62}" ${y.prubezne ? 'stroke-dasharray="4 3" stroke="' + y.col + '"' : ''}/><text x="${(206 * Math.cos(am)).toFixed(1)}" y="${(206 * Math.sin(am)).toFixed(1)}" fill="${y.col}" font-size="12.5" font-weight="800" text-anchor="middle" dominant-baseline="middle">${MSH[y.m]}</text></g>`; }).join('');
  const sv = sel[key];
  const det = [['Schůzky', sel.schuzky], ['Úspěšnost', sel.usp == null ? null : sel.usp + ' %'], ['Tržba s DPH', sel.trz == null ? null : K(sel.trz)], ['Kontakty', sel.kon], ['∅ kontaktů na schůzku', sel.avg == null ? null : String(sel.avg).replace('.', ',')], ['Naše marže', sel.mar == null ? null : K(sel.mar)]];
  const tile = y => `<button type="button" class="dmyt${ys.indexOf(y) === mi ? ' on' : ''}" data-a="dmy-m" data-m="${ys.indexOf(y)}" style="--mc:${y.col}"><span class="dmyh"><b>${y.name}</b>${y.prubezne && y.has ? '<i>průběžně</i>' : ''}</span>
    ${y.has ? `<span class="dmym"><small>naše marže</small><b>${y.mar == null ? '–' : K(y.mar)}</b></span><span class="dmyg"><span>schůzky <b>${y.schuzky ?? '–'}</b></span><span>úsp. <b>${y.usp == null ? '–' : y.usp + ' %'}</b></span><span>kontakty <b>${y.kon ?? '–'}</b></span><span>∅/sch. <b>${y.avg == null ? '–' : String(y.avg).replace('.', ',')}</b></span></span><span class="dmyr">tržba s DPH <b>${y.trz == null ? '–' : K(y.trz)}</b></span>` : '<span class="meta">bez dat</span>'}</button>`;
  return `<section class="card"><div class="k">Domoveo · posledních 12 měsíců</div>
    <div class="dmytot">${tot.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    <div class="seg2 dmypills" style="margin-top:12px">${DMY_K.map(([, l], i) => `<button type="button" class="${i === ki ? 'on' : ''}" aria-pressed="${i === ki}" data-a="dmy-k" data-k="${i}">${l}</button>`).join('')}</div>
    <div class="dmwheel"><svg viewBox="-225 -225 450 450" role="img" aria-label="Kolo roku: ${label}">${segs}
      <circle r="72" fill="var(--s1)" stroke="var(--ln)"/><text y="-26" text-anchor="middle" fill="var(--mu)" font-size="11.5" font-weight="700">${label.toUpperCase()}</text>
      <text y="4" text-anchor="middle" fill="${sel.col}" font-size="${sv != null && fmt(sv).length > 9 ? 15 : 19}" font-weight="800">${sv == null ? '–' : fmt(sv)}</text>
      <text y="28" text-anchor="middle" fill="${sel.col}" font-size="12.5" font-weight="700">${sel.name} ${sel.ym.slice(0, 4)}</text></svg>
      <div class="dmdet" style="--mc:${sel.col}"><b class="disp">${sel.name} ${sel.ym.slice(0, 4)}</b>${det.map(([k, v]) => `<div class="row"><span>${k}</span><b>${v ?? '–'}</b></div>`).join('')}<div class="meta">${sel.prubezne ? 'průběžně – čísla se ještě mění' : sel.has ? 'uzavřený měsíc' : 'za tento měsíc nejsou data'}</div></div></div>
    <div class="dmygrid">${ys.map(tile).join('')}</div>
    <div class="meta" style="margin-top:8px">Marže podle měsíce nároku (odservisováno + odměna za schůzky). Tržba = podepsané zakázky bez storna × 1,12. Úspěšnost a kontakty z Domovea; starší měsíce mají jen to, co šlo zpětně dohledat.</div></section>`;
}
/* ---------------- DOMOVEO PŘEHLED MARŽÍ (20. 11. 2026) ---------------- */
const DM_VIEWS = [['day', 'Den'], ['week', 'Týden'], ['month', 'Měsíc']];
const DM_COL = { signed: 'var(--mint)', serviced: 'var(--gold)' };
function dmLabel(v, r) { return v === 'day' ? DNL[dow(r.from)] + ' ' + C.fmtDate(r.from) : v === 'week' ? C.fmtDateShort(r.from) + ' – ' + C.fmtDate(r.to) : C.monShort(r.from) + ' ' + r.from.slice(0, 4); }
function dmChart(cols) {
  const W = 720, H = 230, L = 46, R = 10, Tp = 20, B = 44;
  const max = Math.max(1000 * 100, ...cols.map(c => Math.max(c.signed, c.serviced)));
  const step0 = max / 4 / 100, mag = Math.pow(10, Math.floor(Math.log10(step0))), step = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= step0) * 100, top = Math.ceil(max / step) * step;
  const y = v => Tp + (H - Tp - B) * (1 - v / top), bw = (W - L - R) / cols.length, many = cols.length > 14, g = many ? 1 : bw * .18, w = (bw - g * 2) / 2;
  let h = '';
  for (let v = 0; v <= top; v += step) h += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--s3)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" fill="var(--mu)" font-size="11" font-family="JetBrains Mono,monospace">${kShort(v)}</text>`;
  cols.forEach((c, i) => {
    const x = L + i * bw + g, lab = many ? String(Number(c.day.slice(8))) : DNS[dow(c.day)] + ' ' + Number(c.day.slice(8));
    const click = !c.future ? `data-a="dm-day" data-d="${c.day}"` : '';
    h += `<g class="urbar${click ? ' click' : ''}" ${click} ${click ? 'tabindex="0" role="button"' : ''}><title>${esc(lab)}: podepsáno ${K(c.signed)}, odservisováno ${K(c.serviced)}, schůzek ${c.h}</title>`;
    [['signed', 0], ['serviced', 1]].forEach(([k, j]) => { const v = c[k]; if (v) h += `<rect x="${x + j * w}" y="${y(v)}" width="${w - 1}" height="${Math.max(1, y(0) - y(v))}" rx="${many ? 1.5 : 4}" fill="${DM_COL[k]}" fill-opacity="${c.future ? .35 : .9}"/>`; });
    if (!many || Number(lab) % 5 === 1) h += `<text x="${x + w}" y="${H - B + 16}" text-anchor="middle" fill="${c.future ? '#4a4373' : dow(c.day) >= 5 ? '#6b6494' : 'var(--fg2)'}" font-size="11.5" font-family="JetBrains Mono,monospace">${esc(lab)}</text>`;
    if (!many && (c.h || c.p)) h += `<text x="${x + w}" y="${H - B + 32}" text-anchor="middle" fill="var(--mu)" font-size="11" font-family="JetBrains Mono,monospace">${c.p && !c.h ? '(' + c.p + ')' : c.h + '×'}</text>`;
    if (c.day === today()) h += `<circle cx="${x + w}" cy="${H - B + 40}" r="2.5" fill="var(--mint)"/>`;
    h += '</g>';
  });
  return `<svg class="urchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graf marží Domovea po dnech">${h}</svg>`;
}
function dmForecast(o, v) {
  const f = o.forecast; if (!f) return '';
  const end = v === 'week' ? 'týdne' : 'měsíce';
  if (!f.ok) return `<section class="card"><div class="elfline">${ELF('klid', 72)}<div>Predikci zatím nepočítám: ${esc(f.why)}.</div></div></section>`;
  const rng = f.high > f.low ? K(f.low) + ' – ' + K(f.high) : K(f.low);
  return `<section class="card chim"><div class="k">Skřítek tipuje · podepsáno do konce ${end}</div>
    <div class="elfline">${ELF('napad', 72)}<div><span class="disp" style="font-size:1.5rem">≈ ${rng}</span><div class="meta">ODHAD · NE GARANCE · do nároků nikdy nejde</div></div></div>
    <div class="meta" style="margin-top:8px">Základ: už podepsáno ${K(o.podepsano.minor)} + naplánováno <b>${f.planned}</b> ${plural(f.planned, 'schůzka', 'schůzky', 'schůzek')} × úspěšnost <b>${Math.round(f.rate * 100)} %</b> × Ø marže <b>${K(f.avg)}</b> (za posledních ${DM.REF_DAYS} dní).${f.high > f.low ? ` Horní mez přidává tempo schůzek na zbylých ${f.tailDays} dní.` : ''}</div>
    ${f.servisPlan ? `<div class="meta">Servisy s plánovaným termínem do konce ${end}: ${K(f.servisPlan)} (odservisováno, pokud proběhnou).</div>` : ''}</section>`;
}
function dmRows(xs, color) { return xs.length ? xs.slice().sort((a, b) => b.date.localeCompare(a.date)).map(x => `<div class="row" data-a="open" data-c="${x.id}" style="cursor:pointer"><div class="l"><b>${esc(x.title)}</b><span>${C.fmtDateShort(x.date)}</span></div><span class="mono" style="color:${color}">${K(x.amountMinor)}</span></div>`).join('') : '<div class="empty">Nic v tomto období.</div>'; }
const MON_N = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const MON_L = ['lednu', 'únoru', 'březnu', 'dubnu', 'květnu', 'červnu', 'červenci', 'srpnu', 'září', 'říjnu', 'listopadu', 'prosinci'];
const dmDm = iso => iso ? `${+iso.slice(8, 10)}. ${+iso.slice(5, 7)}.` : '';
// Úspěšnost jako celý kruh 0–100 %: rudá → růžová (do 50), fialová → zelená (51–70), oranžová → zlatá (od 71); bod = skóre.
function dmRing(pct, prev, label) {
  const r = Math.min(100, Math.max(0, pct));
  return `<div class="sring" role="img" aria-label="Úspěšnost nabídek ${pct} procent, ${label}" style="--p:${r}"><div class="sr-scale"></div><div class="sr-cap s"></div><div class="sr-cap e"></div><div class="sr-tick"></div>${prev != null ? `<div class="sr-prev" style="--q:${Math.min(100, Math.max(0, prev))}" title="minulý měsíc ${prev} %"></div>` : ''}<div class="sr-dot"></div><div class="sr-in"><b class="disp">${pct}<small>%</small></b><span>${label}</span></div></div>`;
}
function dmGauge(pct, prev) {
  const R = 86, cx = 110, cy = 104, ang = v => Math.PI * (1 - Math.min(100, Math.max(0, v)) / 100), pt = (v, r = R) => [cx + r * Math.cos(ang(v)), cy - r * Math.sin(ang(v))];
  const arc = (a, b, c) => { const [x1, y1] = pt(a), [x2, y2] = pt(b); return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" class="gz"/>`; };
  const [a1, b1] = pt(DM.TARGET_PCT, R - 16), [a2, b2] = pt(DM.TARGET_PCT, R + 12);
  const pm = prev != null ? (() => { const [x, y] = pt(prev, R + 13); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" class="gp"/>`; })() : '';
  return `<svg viewBox="0 0 220 122" class="dmg" aria-hidden="true">${arc(0, 49.6, 'var(--coral)')}${arc(50.4, 59.6, 'var(--gold)')}${arc(60.4, 69.6, 'var(--green)')}${arc(70.4, 100, 'var(--vio)')}
    <line x1="${a1.toFixed(1)}" y1="${b1.toFixed(1)}" x2="${a2.toFixed(1)}" y2="${b2.toFixed(1)}" class="gt"/><text x="${(a2 + 6).toFixed(1)}" y="${(b2 - 2).toFixed(1)}" class="gtl">cíl ${DM.TARGET_PCT}</text>${pm}
    <g class="gn" style="--rot:${(Math.min(100, Math.max(0, pct)) * 1.8 - 90).toFixed(1)}deg"><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R + 10}"/><circle cx="${cx}" cy="${cy}" r="7"/></g></svg>`;
}
// Přehled běžícího měsíce z Domovea (backend 1× za hodinu ve všední dny). Odpovídá tabulce, kterou chce Myrda vidět jako první.
// DOMOVEO-1 Kokpit měsíce (Myrda 11. 12. 2026): úspěšnost v dnešním barevném kruhu + podklad jako jeden pruh + rytmus schůzek.
function dmKokpit(m, T, mi, cur) {
  const u = m.uspesnost, pv = m.predchozi && cur && +T.slice(8, 10) <= 11 ? m.predchozi : null, pd = pv || m, pmi = +pd.obdobi.slice(5, 7) - 1;
  const d = +T.slice(8, 10), uzd = +pd.uzaverka.slice(8, 10), left = pv ? uzd - d : C.diffDays(T, pd.uzaverka);
  const badge = pv && d > uzd ? 'podklad dnes ráno' : left === 0 ? 'uzávěrka dnes' : left > 0 ? `uzávěrka za ${left} ${plural(left, 'den', 'dny', 'dní')}` : 'po uzávěrce';
  const parts = [['odservisováno', pd.odservisovanoMinor, 'var(--blue)'], ['servis v plánu', pd.planMinor, 'color-mix(in srgb,var(--blue) 55%,var(--s3))'], [`schůzky ${pd.schuzkyPocet} × ${m.schuzkySazba}`, pd.schuzkyMinor, 'var(--vio2)'], ['bez termínu', pd.bezTerminuMinor || 0, 'var(--s3)']];
  const tot = Math.max(1, parts.reduce((a, p) => a + p[1], 0));
  let ring = '';
  if (u) {
    const v = DM.verdict(u.pct), tt = DM.toTarget(u.objednavky, u.formulare), dl = u.minulyPct != null ? u.pct - u.minulyPct : null;
    ring = `<div class="dkring v-${v.k}">${dmRing(u.pct, u.minulyPct, v.t)}<div class="gi"><b class="disp">${u.objednavky} z ${u.formulare}</b><span>nabídek je objednávka</span>
      ${dl != null ? `<span class="dd ${dl > 0 ? 'up' : dl < 0 ? 'dn' : ''}">${dl > 0 ? '▲ +' : dl < 0 ? '▼ ' : '■ '}${dl} b. proti ${MON_L[(mi + 11) % 12]}</span>` : ''}
      <span class="meta">${tt.need ? `do ${DM.TARGET_PCT} % chybí ${tt.need} ${plural(tt.need, 'objednávka', 'objednávky', 'objednávek')} v řadě` : `rezerva ${tt.spare} ${plural(tt.spare, 'nabídka', 'nabídky', 'nabídek')} nad ${DM.TARGET_PCT} %`}</span></div></div>`;
  }
  const dny = (S.schuzky && S.schuzky.dny) || {}, days = []; for (let k = 27; k >= 0; k--) { const dd = C.addDays(T, -k); if (dow(dd) < 5) days.push([dd, (dny[dd] || {}).h || 0]); }
  const mx = Math.max(3, ...days.map(x => x[1]));
  return `<section class="card dkok"><div class="k">Domoveo · kokpit · ${MON_N[mi]}</div>
    <div class="dkgrid">${ring}
      <div class="dkpod"><div class="meta">PODKLAD ${dmDm(pd.podklad)} · ${MON_N[pmi].toUpperCase()} <span class="dmbadge">${badge}</span></div>
        <div class="dkv disp" data-roll="dk-pod" data-v="${Math.round(pd.pravdepodobneMinor / 100)}">${K(pd.pravdepodobneMinor)}</div>
        <div class="dkbar">${parts.filter(p => p[1]).map(p => `<i style="width:${(p[1] / tot * 100).toFixed(1)}%;background:${p[2]}" title="${esc(p[0] + ' ' + K(p[1]))}"></i>`).join('')}</div>
        <div class="dkleg">${parts.filter(p => p[1]).map(p => `<span><i style="background:${p[2]}"></i>${esc(p[0])} · ${K(p[1])}</span>`).join('')}</div>
        <div class="dkspark" aria-label="Schůzky po dnech, poslední 4 týdny">${days.map(([dd, h]) => `<i style="height:${Math.max(3, h / mx * 100)}%;${h ? '' : 'background:var(--s3)'}" title="${C.fmtDateShort(dd)}: ${h}"></i>`).join('')}</div>
        <div class="meta">schůzky po dnech · poslední 4 týdny</div></div></div></section>`;
}
// DOMOVEO-2 Trychtýř měsíce: doporučení → schůzky → nabídky → podpisy → servis → peníze.
function dmFunnel(m, T, mi) {
  const u = m.uspesnost || {}, r = m.doporuceni || {}, ym = m.obdobi;
  const signed = S.cases.filter(c => c.source === 'Domoveo.cz' && c.kind !== 'bonus' && String(c.triggerDate).startsWith(ym));
  const serv = signed.filter(c => (c.installments || []).some(i => i.conditionSatisfiedDate && !i.lostAt)).length;
  const st = [['DOPORUČENÍ', r.zadano, '#93a5ff'], ['SCHŮZKY', m.schuzkyPocet, '#6ea8ff'], ['NABÍDKY', u.formulare, '#5eead4'], ['PODPISY', u.objednavky ?? signed.length, '#4ade9b'], ['SERVIS', serv, '#86efac']].filter(x => x[1] != null);
  if (st.length < 3) return '';
  const mx = Math.max(...st.map(x => x[1]), 1);
  return `<section class="card dfun"><div class="k">Trychtýř · ${MON_N[mi]}</div>
    <div class="dfw">${st.map((x, k) => { const w = 46 + 54 * x[1] / mx, pc = k && st[k - 1][1] ? Math.round(x[1] / st[k - 1][1] * 100) : null;
      return `<div class="dfs" style="--w:${w.toFixed(1)}%;--c:${x[2]};animation-delay:${(k * 0.12).toFixed(2)}s"><b>${x[0]} · ${x[1]}${pc != null ? `<span> · ${pc} %</span>` : ''}</b></div>`; }).join('')}
      <div class="dfend"><span class="disp">${K(m.pravdepodobneMinor)}</span><small>pravděpodobně v podkladu ${dmDm(m.podklad)}</small></div>
      <div class="dfdrops" aria-hidden="true">${[0, 1, 2, 3, 4].map(k => `<i style="left:${38 + k * 6}%;animation-delay:${k * 0.5}s"></i>`).join('')}</div></div>
    <div class="meta">Procento = kolik z předchozího schodu prošlo dál. Doporučení zadávají klienti, schůzky a nabídky jsou z Domovea.</div></section>`;
}
function dmMesicCard(T) {
  const m = S.mesic;
  if (!m) return `<section class="card"><div class="k">Domoveo · tento měsíc</div><div class="meta">Přehled měsíce zatím nedorazil z backendu (čte Domoveo jednou za hodinu ve všední dny).</div></section>`;
  const mi = +m.obdobi.slice(5, 7) - 1, cur = m.obdobi === T.slice(0, 7), zak = n => n + ' ' + plural(n, 'zakázka', 'zakázky', 'zakázek');
  const row = (l, sub, v, cls = '') => `<div class="dmr ${cls}"><span>${l}${sub ? `<small>${sub}</small>` : ''}</span><b class="mono">${K(v)}</b></div>`;
  let h = dmKokpit(m, T, mi, cur) + dmFunnel(m, T, mi);
  const pv = m.predchozi;
  if (pv && cur) {
    const pmi = +pv.obdobi.slice(5, 7) - 1, d = +T.slice(8, 10), uzd = +pv.uzaverka.slice(8, 10), left = uzd - d;
    const badge = d > uzd ? 'podklad dnes ráno' : left === 0 ? 'uzávěrka dnes' : `uzávěrka ${dmDm(pv.uzaverka)} · zbývá ${left} ${plural(left, 'den', 'dny', 'dní')}`;
    h += `<section class="card dmm dmprev"><div class="k">Domoveo · marže · ${MON_N[pmi]} <span class="dmbadge">${badge}</span></div><div class="dmt">
    ${row('Odservisováno', 'do uzávěrky ' + dmDm(pv.uzaverka), pv.odservisovanoMinor)}
    ${row('+ servis naplánovaný do ' + dmDm(pv.uzaverka), zak(pv.planPocet) + ' z dřívějších měsíců', pv.planMinor)}
    ${row('+ schůzky ' + pv.schuzkyPocet + ' × ' + m.schuzkySazba + ' Kč', 'za ' + MON_N[pmi] + ', uzavřeno', pv.schuzkyMinor)}
    ${row('= pravděpodobně fakturujeme', 'podklad ' + dmDm(pv.podklad) + ' ráno', pv.pravdepodobneMinor, 's')}
    ${pv.bezTerminuPocet ? row('bez termínu do ' + dmDm(pv.uzaverka), zak(pv.bezTerminuPocet) + ' · po servisu se přesune do podkladu ' + dmDm(m.podklad), pv.bezTerminuMinor) : ''}</div></section>`;
  }
  h += `<section class="card dmm"><div class="k">Domoveo · marže · ${MON_N[mi]}${cur ? '' : ' (stará data)'}</div><div class="dmt">
    ${row('Odservisováno', 'jde k výplatě ' + dmDm(m.podklad), m.odservisovanoMinor)}
    ${row('+ servis naplánovaný do ' + dmDm(m.uzaverka), zak(m.planPocet), m.planMinor)}
    ${row('+ schůzky ' + m.schuzkyPocet + ' × ' + m.schuzkySazba + ' Kč', 'jen schůzky s objednávkou nebo podpisem „bez zájmu“', m.schuzkyMinor)}
    ${row('= pravděpodobně fakturujeme', 'podklad ' + dmDm(m.podklad) + ' ráno, Domoveo platí hned po doručení faktury', m.pravdepodobneMinor, 's')}
    ${row('+ zatím bez termínu servisu', zak(m.bezTerminuPocet), m.bezTerminuMinor)}
    ${row('= vše sepsané v ' + MON_L[mi], 'když proběhnou všechny servisy', m.vseMinor, 's2')}</div>
    <div class="meta">Provize ${m.sazbaFiremni} % (vlastní klient ${m.sazbaVlastni} %) z ceny bez DPH + ${m.schuzkySazba} Kč za schůzku zakončenou objednávkou (i později potvrzenou) nebo podpisem „bez zájmu“ (od 4. 11.). Servis po ${dmDm(m.uzaverka)} se posune do dalšího podkladu.${m.technici > 1 ? ' Součet za ' + m.technici + ' techniky.' : ''}</div></section>`;
  const r = m.doporuceni;
  if (r && r.zadano != null) {
    const pmi = (mi + 11) % 12, dd = (a, b, f) => a == null || b == null ? '' : `<span class="dd ${a > b ? 'up' : a < b ? 'dn' : ''}">${a > b ? '▲' : a < b ? '▼' : '■'} ${f(b)} v ${MON_L[pmi]}</span>`;
    const tile = (k, val, sub, extra = '', c = 'var(--blue)') => `<div class="usrc"><b style="color:${c}">${k}</b><span class="v">${val}</span><span class="meta">${sub}</span>${extra}</div>`;
    const f1 = x => String(x).replace('.', ',');
    h += `<section class="card"><div class="k">Doporučení · ${MON_N[mi]}</div><div class="usrcs dmtiles" style="margin-top:8px">
      ${tile('Zadáno', String(r.zadano), 'od 1. dne měsíce', dd(r.zadano, r.minuleZadano, String))}
      ${tile('Ø na zakázku', r.prumer == null ? '–' : f1(r.prumer), r.zakazek != null ? r.zadano + ' ÷ ' + zak(r.zakazek) : '', dd(r.prumer, r.minulyPrumer, x => 'Ø ' + f1(x)))}
      ${tile('Navoláno → schůzka', r.konverzePct == null ? '–' : r.konverzePct + ' %', r.vyrizeno != null ? r.schuzka + ' z ' + r.vyrizeno + ' vyřízených' : '', '', r.konverzePct != null && r.konverzePct >= 10 ? 'var(--green)' : 'var(--gold)')}
      ${tile('Čeká na volání', r.ceka == null ? '–' : String(r.ceka), 'nové a rozvolané kontakty')}</div>
      <div class="meta">Stav kontaktů nastavuje dispečink Domovea. ${m.updatedAt ? 'Aktualizováno ' + new Date(m.updatedAt).toLocaleString('cs-CZ', { timeZone: 'Europe/Prague', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + '.' : ''}</div></section>`;
  }
  return h;
}
function viewDomoveo() {
  const T = today(), v = S.dmView; if (!S.dmAnchor) S.dmAnchor = T;
  const o = DM.overview(S.cases, S.schuzky, v, S.dmAnchor, T, S.nabidkyDny), r = o.range, cols = DM.columns(S.cases, S.schuzky, v, S.dmAnchor, T);
  const seg = `<div class="useg" role="group" aria-label="Období">${DM_VIEWS.map(([k, a]) => `<button type="button" class="${v === k ? 'on' : ''}" aria-pressed="${v === k}" data-a="dm-view" data-v="${k}">${a}</button>`).join('')}</div>`;
  const nextDis = r.to >= T, prevDis = r.from <= '2026-01-01';
  const tile = (k, val, sub, c) => `<div class="usrc"><b style="color:${c}">${k}</b><span class="v">${val}</span><span class="meta">${sub}</span></div>`;
  const old = S.schuzky && S.schuzky.updatedAt;
  return `<div class="grid">${dmMesicCard(T)}<section class="card urhead"><div class="urtop"><div><div class="k">Domoveo · marže podle dne</div><h2 class="disp urh">${DM_VIEWS.find(x => x[0] === v)[1]}</h2></div>${seg}</div>
    <div class="unav dmnav" style="--mc:${MCOL[+r.from.slice(5, 7) - 1]}"><button type="button" class="mbtn" data-a="dm-shift" data-d="-1" aria-label="Předchozí" ${prevDis ? 'disabled' : ''}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>${dmHead(v, r)}<button type="button" class="mbtn" data-a="dm-shift" data-d="1" aria-label="Další" ${nextDis ? 'disabled' : ''}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
    <div class="usrcs dmtiles" style="margin-top:10px">
      ${tile('Podepsáno', K(o.podepsano.minor), o.podepsano.count + ' ' + plural(o.podepsano.count, 'objednávka', 'objednávky', 'objednávek') + ' · podle dne podpisu', DM_COL.signed)}
      ${tile('Odservisováno', K(o.odservisovano.minor), o.odservisovano.count + ' ' + plural(o.odservisovano.count, 'zakázka', 'zakázky', 'zakázek') + ' · podle dne servisu', DM_COL.serviced)}
      ${tile('Součet', K(o.soucet), 'podepsáno + odservisováno', 'var(--fg)')}</div>
    <div class="meta" style="margin-top:6px">Jedna zakázka se může objevit v obou sloupcích (den podpisu i den servisu), součet je prostý. Marže = provize v celých Kč, nárok z toho není.</div></section>
    <section class="card"><div class="k">Schůzky a úspěšnost</div>
      <div class="usrcs dmtiles" style="margin-top:8px">
        ${tile('Schůzky', String(o.schuzky.h), 'provedeno' + (o.schuzky.z ? ' · ' + o.schuzky.z + ' zrušeno' : '') + (o.schuzky.p ? ' · ' + o.schuzky.p + ' naplánováno' : ''), 'var(--fg2)')}
        ${tile('Uzavřeno', String(o.uzavrene), plural(o.uzavrene, 'objednávka', 'objednávky', 'objednávek') + (o.propadle.length ? ' · ' + o.propadle.length + ' storno' : ''), DM_COL.signed)}
        ${tile('Úspěšnost nabídek', o.uspesnostPct == null ? '–' : o.uspesnostPct + ' %', o.uspesnostPct == null ? 'za toto období chybí data o nabídkách' : o.uzavrene + ' z ' + (o.uzavrene + o.nabidek) + ' · objednávky ÷ (objednávky + nabídky bez podpisu)', 'var(--vio2)')}</div>
      ${S.schuzky ? '' : '<div class="warnbox" style="margin-top:10px">Schůzky po dnech zatím nedorazily z úlohy „Domoveo provize do Portmonky“. Počty schůzek a predikce se objeví po jejím dalším běhu.</div>'}</section>
    ${dmForecast(o, v)}
    <section class="card"><div class="ukey"><span style="color:${DM_COL.signed}">■ <b>podepsáno</b></span><span style="color:${DM_COL.serviced}">■ <b>odservisováno</b></span><span>pod dnem: <b>N×</b> provedené schůzky, <b>(N)</b> naplánované</span></div>${dmChart(cols)}${v !== 'day' ? '<div class="meta">Ťukni na sloupec a otevře se ten den.</div>' : ''}${old ? `<div class="meta">Schůzky naposledy aktualizovány ${C.fmtDate(old)}.</div>` : ''}</section>
    ${dmYear(T)}</div>`;
}


/* ---------------- FAKTURY (19. 11. 2026) ---------------- */
const TAHAK_URL = 'https://tahax67.eu';
const DM_FIRST_PERIOD = '2026-11'; // říjen 2026 = DMO01/26 vystavena ve Fakturoidu 11. 11.
const ymAdd = (ym, n) => C.addMonths(ym + '-01', n).slice(0, 7);
// Podklad za měsíc M → nároky s datem 11. dne M+1 (pravidlo Domovea).
function dmPodkladItems(I, ym) { const claim = ymAdd(ym, 1) + '-11'; return I.filter(i => i.source === 'Domoveo.cz' && i.claimDate === claim && !i.invoicedAt && !i.lostAt); }
function dmOpenPodklady(I) {
  const done = new Set(S.invoices.filter(v => v.cust === 'dm' && v.period).map(v => v.period));
  return Object.values(S.podklady || {}).filter(p => p && p.mesic && p.mesic >= DM_FIRST_PERIOD && !done.has(p.mesic)).sort((a, b) => a.mesic.localeCompare(b.mesic));
}
function goReady(I) { return I.filter(i => i.source === 'GOORN' && i.st === 'READY' && !i.invoicedAt); }
function invReminders(I) {
  const out = [];
  for (const p of dmOpenPodklady(I)) out.push({ cls: 'dm', t: 'Podklad Domovea za ' + INV.monthName(p.mesic) + ' přišel', s: 'K fakturaci ' + K(p.castkaMinor) + ' · vystav fakturu a pošli ji Domoveu' });
  const g = goReady(I); if (g.length) out.push({ cls: 'go', t: 'GOORN: lze fakturovat ' + g.length + ' ' + plural(g.length, 'položku', 'položky', 'položek'), s: K(C.sumMinor(g)) + ' · faktura s přílohou' });
  return out;
}
function invRemindTile(I) {
  const r = invReminders(I); if (!r.length) return '';
  return `<section class="card invrem">${r.map(x => `<div class="row"><div class="l"><b><span class="invdot iv-${x.cls}"></span>🧾 ${esc(x.t)}</b><span>${esc(x.s)}</span></div><button type="button" class="btn" data-a="tab" data-t="faktury">Faktury</button></div>`).join('')}</section>`;
}
function invSupplierPick(cfg) {
  return cfg.enabledY ? `<div class="f2"><label class="f">Dodavatel<select name="who"><option value="O">${esc(cfg.suppliers.O.name || 'Monika')}</option><option value="Y">${esc(cfg.suppliers.Y.name || 'Myrda')}</option></select></label></div>` : '';
}
function invBuildFn(f, base) {
  return cfg => {
    const who = (f && val(f, 'who')) || 'O', issued = (f && val(f, 'at')) || today();
    const sup = cfg.suppliers && cfg.suppliers[who];
    if (!INV.supplierComplete(sup)) throw new Error('Doplň fakturační údaje dodavatele (' + INV.WHO[who] + ') v Nastavení faktur.');
    const nn = INV.nextNumber(cfg, base.cust, who, issued);
    const customer = base.customer || (cfg.customers || {})[base.cust];
    if (!customer || !customer.name) throw new Error('Chybí údaje odběratele.');
    const lines = typeof base.lines === 'function' ? base.lines(nn) : base.lines;
    return { number: nn.number, seriesKey: nn.key, seq: nn.n, yy: nn.yy, vs: nn.vs, cust: base.cust, who, issued, due: INV.addDaysIso(issued, Number(cfg.dueDays) || 7),
      lines, amountMinor: lines.reduce((a, l) => a + l.amountMinor, 0), qrMsg: base.qrMsg || ('Faktura ' + nn.number), supplier: sup, customer, attachment: base.attachment || null, period: base.period || null };
  };
}
async function invIssue(f, base, items, okMsg) {
  if (!S.invoiceCfg) throw new Error('Chybí fakturační nastavení.');
  invBuildFn(f, base)(S.invoiceCfg); // kontrola předem
  let inv = null;
  const ok = await run(async () => { inv = await store.issueInvoice(invBuildFn(f, base), items.map(i => ({ caseId: i.caseId, id: i.id }))); }, okMsg);
  if (ok && inv) { FX.celebrateInvoice(); INV.openInvoiceWindow(inv); }
}
function invPreviewNo(cust, who = 'O') { return S.invoiceCfg ? INV.nextNumber(S.invoiceCfg, cust, who, today()).number : '—'; }
function openDmInvoice(ym) {
  const I = items(), p = (S.podklady || {})[ym]; if (!p) return;
  const xs = dmPodkladItems(I, ym), sum = C.sumMinor(xs), diff = p.castkaMinor - sum;
  modal('Faktura Domoveo', 'Podklad za ' + INV.monthName(ym), `
    <div class="row"><div class="l"><b>Provize za ${esc(INV.monthName(ym))}</b><span>podklad z e-mailu ${p.prijato ? C.fmtDate(p.prijato) : ''}</span></div><span class="calc">${K(p.castkaMinor)}</span></div>
    <div class="${diff === 0 ? 'okbox' : 'warnbox'}">${diff === 0 ? '✓ Sedí s Portmonkou (' + xs.length + ' ' + plural(xs.length, 'položka', 'položky', 'položek') + ').' : 'Portmonka má k ' + C.fmtDate(ymAdd(ym, 1) + '-11') + ' ' + K(sum) + ' (' + xs.length + ' položek), podklad ' + K(p.castkaMinor) + '. Rozdíl ' + K(Math.abs(diff)) + '. Fakturuje se částka z podkladu; položky Portmonky se označí jako vyfakturované.'}</div>
    ${invSupplierPick(S.invoiceCfg)}
    <div class="f2"><label class="f">Datum vystavení<input name="at" type="date" value="${today()}"></label><label class="f">Číslo faktury<input value="${esc(invPreviewNo('dm'))}" disabled></label></div>
    <div class="meta">Číslo se přidělí definitivně až po potvrzení. Splatnost 7 dní. Pak se otevře faktura k uložení do PDF.</div>`,
  f => invIssue(f, { cust: 'dm', lines: [{ text: 'Provize za ' + INV.monthName(ym), amountMinor: p.castkaMinor }], qrMsg: 'Provize ' + INV.monthName(ym), period: ym }, xs, 'Faktura vystavena.'), 'Vystavit fakturu');
}
function goAttachmentRows(xs) {
  return xs.map(i => { const c = caseById(i.caseId) || {}, a = (S.goornAdresy || {})[c.externalId] || {};
    const part = /2/.test(i.label || '') ? 2 : 1;
    return { part, jmeno: a.jmeno || String(c.title || '').split(',')[0], adresa: a.adresa || String(c.title || '').split(',').slice(1).join(',').trim(), zakladMinor: Math.round(i.amountMinor / 0.11 / 100) * 100, provizeMinor: i.amountMinor };
  }).sort((a, b) => a.part - b.part);
}
function openGoInvoice() {
  const xs = goReady(items()); if (!xs.length) return;
  modal('Faktura GOORN', 'Faktura + příloha s rozpisem zakázek', `
    ${xs.map(i => `<label class="row chkrow"><input type="checkbox" name="g_${esc(i.caseId)}_${esc(i.id)}" checked><div class="l"><b>${esc(i.title)}</b><span>${esc(i.label)}</span></div><span class="mono">${K(i.amountMinor)}</span></label>`).join('')}
    ${invSupplierPick(S.invoiceCfg)}
    <div class="f2"><label class="f">Datum vystavení<input name="at" type="date" value="${today()}"></label><label class="f">Číslo faktury<input value="${esc(invPreviewNo('go'))}" disabled></label></div>
    <div class="meta">Text: „Na základě obchodní spolupráce Vám fakturujeme dle přílohy č. …“. Příloha se vytvoří ze zaškrtnutých zakázek.</div>`,
  f => {
    const sel = xs.filter(i => chk(f, 'g_' + i.caseId + '_' + i.id)); if (!sel.length) throw new Error('Vyber aspoň jednu zakázku.');
    const att = goAttachmentRows(sel), tot = C.sumMinor(sel);
    return invIssue(f, { cust: 'go', lines: nn => [{ text: 'Na základě obchodní spolupráce Vám fakturujeme dle přílohy č. ' + nn.number, amountMinor: tot }], attachment: att }, sel, 'Faktura GOORN vystavena.');
  }, 'Vystavit fakturu');
}
function openOsInvoice() {
  modal('Faktura · ostatní', 'Volná faktura (řada OS)', `
    <label class="f">Odběratel – název<input name="cn" required></label>
    <div class="f2"><label class="f">Ulice<input name="cs"></label><label class="f">PSČ a město<input name="cc"></label></div>
    <div class="f2"><label class="f">IČO<input name="ci" inputmode="numeric"></label><label class="f">DIČ<input name="cd"></label></div>
    <label class="f">Předmět fakturace<input name="tx" placeholder="např. Grafické práce – návrh letáku"></label>
    <div class="f2"><label class="f">Částka (Kč)<input name="am" inputmode="decimal"></label><label class="f">Datum vystavení<input name="at" type="date" value="${today()}"></label></div>
    ${invSupplierPick(S.invoiceCfg)}<div class="meta">Číslo: ${esc(invPreviewNo('os'))} (přidělí se po potvrzení).</div>`,
  f => {
    const am = Math.round(Number(val(f, 'am').replace(/\s/g, '').replace(',', '.')) * 100);
    if (!val(f, 'cn')) throw new Error('Vyplň odběratele.'); if (!val(f, 'tx')) throw new Error('Vyplň předmět fakturace.'); if (!(am > 0)) throw new Error('Zadej částku.');
    return invIssue(f, { cust: 'os', customer: { name: val(f, 'cn'), street: val(f, 'cs'), city: val(f, 'cc'), ico: val(f, 'ci'), dic: val(f, 'cd') }, lines: [{ text: val(f, 'tx'), amountMinor: am }] }, [], 'Faktura vystavena.');
  }, 'Vystavit fakturu');
}
function invMailLink(v) {
  const to = (v.customer && v.customer.email) || '';
  const subj = 'Faktura ' + v.number + (v.period ? ' – provize za ' + INV.monthName(v.period) : '');
  const body = 'Dobrý den,\n\nv příloze posílám fakturu ' + v.number + ' na částku ' + (v.amountMinor / 100).toLocaleString('cs-CZ') + ' Kč se splatností ' + C.fmtDate(v.due) + '.\n\nDěkuji a přeji hezký den\n' + ((v.supplier && v.supplier.name) || '');
  return 'mailto:' + encodeURIComponent(to) + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
}
function invSettingsForm(cfg) {
  const c = cfg || { suppliers: { O: {}, Y: {} }, customers: {}, series: {} };
  const fld = (name, label, v, ph) => `<label class="f">${label}<input name="${name}" value="${esc(v || '')}" placeholder="${esc(ph || '')}"></label>`;
  const sup = (w, title) => { const x = (c.suppliers || {})[w] || {}; return `<div class="k" style="margin-top:12px">${title}</div>
    ${fld('s' + w + '_name', 'Jméno', x.name)}<div class="f2">${fld('s' + w + '_street', 'Ulice', x.street)}${fld('s' + w + '_city', 'PSČ a město', x.city)}</div>
    <div class="f2">${fld('s' + w + '_ico', 'IČO', x.ico)}${fld('s' + w + '_account', 'Číslo účtu', x.account, '2202540688/2010')}</div><div class="f2">${fld('s' + w + '_phone', 'Telefon', x.phone)}${fld('s' + w + '_email', 'E-mail', x.email)}</div>`; };
  const ser = Object.entries(INV.SERIES_PREFIX).filter(([k]) => k !== 'pf').flatMap(([k, pre]) => ['O', 'Y'].map(w => { const key = pre + w, s = (c.series || {})[key] || {}; return `<label class="f">${key} · další číslo (rok ${esc(s.yy || 26)})<input name="q_${key}" inputmode="numeric" value="${esc(s.next || 1)}"></label>`; })).join('');
  const cust = (k, t) => { const x = (c.customers || {})[k] || {}; return `<div class="k" style="margin-top:12px">${t}</div>${fld('c' + k + '_name', 'Název', x.name)}<div class="f2">${fld('c' + k + '_street', 'Ulice', x.street)}${fld('c' + k + '_city', 'PSČ a město', x.city)}</div><div class="f2">${fld('c' + k + '_ico', 'IČO', x.ico)}${fld('c' + k + '_dic', 'DIČ', x.dic)}</div>${fld('c' + k + '_email', 'E-mail pro faktury', x.email)}`; };
  return `${sup('O', '♀️ Monika')}${sup('Y', '♂️ Myrda')}
    <label class="row chkrow"><input type="checkbox" name="enabledY" ${c.enabledY ? 'checked' : ''}><div class="l"><b>Nabízet i Myrdovy řady (DMY, GOY, OSY)</b><span>Zapni, až bude mít Myrda vlastní smlouvu.</span></div></label>
    <div class="k" style="margin-top:12px">Číselné řady (Pro-Factor vede Tahák)</div><div class="f2 f3">${ser}</div>
    ${cust('dm', 'Odběratel Domoveo')}${cust('go', 'Odběratel GOORN')}`;
}
function openInvSettings() {
  modal('Fakturační údaje', 'Nastavení faktur', invSettingsForm(S.invoiceCfg), async f => {
    const c = JSON.parse(JSON.stringify(S.invoiceCfg || { suppliers: { O: {}, Y: {} }, customers: {}, series: {}, dueDays: 7 }));
    for (const w of ['O', 'Y']) { c.suppliers[w] = c.suppliers[w] || {}; for (const k of ['name', 'street', 'city', 'ico', 'account', 'phone', 'email']) c.suppliers[w][k] = val(f, 's' + w + '_' + k); }
    if (!INV.supplierComplete(c.suppliers.O)) throw new Error('Monika: vyplň jméno, ulici, město, IČO a platné číslo účtu.');
    c.enabledY = chk(f, 'enabledY');
    if (c.enabledY && !INV.supplierComplete(c.suppliers.Y)) throw new Error('Myrda: pro zapnutí řad vyplň jméno, ulici, město, IČO a číslo účtu.');
    for (const [k, pre] of Object.entries(INV.SERIES_PREFIX)) { if (k === 'pf') continue; for (const w of ['O', 'Y']) { const key = pre + w, n = parseInt(val(f, 'q_' + key), 10); if (!(n >= 1)) throw new Error('Řada ' + key + ': zadej další číslo (1 a víc).'); c.series[key] = { yy: (c.series[key] || {}).yy || Number(today().slice(2, 4)), next: n }; } }
    c.customers = c.customers || {};
    for (const k of ['dm', 'go']) { c.customers[k] = c.customers[k] || {}; for (const x of ['name', 'street', 'city', 'ico', 'dic', 'email']) c.customers[k][x] = val(f, 'c' + k + '_' + x); }
    await run(() => store.saveInvoiceConfig(c), 'Fakturační údaje uloženy.');
  }, 'Uložit');
}
// FAKTURY-1 a FAKTURY-2 (Myrda 11. 12. 2026): stoh papírů s razítky + pás splatností s tlačítkem Zaplaceno.
const INV_BAND = { dm: ['#1f3a5f', '#ffffff'], go: ['#cdebd2', '#16341f'], os: ['#ffd54a', '#2b2300'], pf: ['#f59a3c', '#2b1600'] };
function invState(v, I, T) {
  const xs = I.filter(i => i.invoiceId === v.id && i.st !== 'LOST');
  if (!xs.length) return { k: 'free', l: 'VYSTAVENO', xs };
  if (xs.every(i => i.st === 'PAID')) return { k: 'paid', l: 'ZAPLACENO', at: xs.map(i => i.paidAt).sort().pop(), xs };
  return v.due && v.due < T ? { k: 'late', l: 'PO SPLATNOSTI', xs } : { k: 'wait', l: 'ČEKÁ NA PLATBU', xs };
}
function invStack(I, T, pods, go, ok) {
  const vs = S.invoices.slice(0, 5).reverse();
  const next = pods.length ? { a: 'inv-dm', m: pods[0].mesic, cust: 'dm', amt: pods[0].castkaMinor, who: 'Provize za ' + INV.monthName(pods[0].mesic) } : go.length ? { a: 'inv-go', cust: 'go', amt: C.sumMinor(go), who: go.length + ' ' + plural(go.length, 'položka', 'položky', 'položek') + ' GOORN' } : null;
  const n = vs.length + (next ? 1 : 0);
  const paper = (k, rot, dx, inner, band, attrs) => `<div class="ivp" style="--r:${rot}deg;--x:${(dx / 100).toFixed(3)};--b:${band[0]};--bt:${band[1]};animation-delay:${(k * 0.08).toFixed(2)}s" ${attrs}>${inner}</div>`;
  const papers = vs.map((v, k) => { const st = invState(v, I, T), band = INV_BAND[v.cust] || INV_BAND.os, rot = (k - (n - 1) / 2) * 6, dx = n > 1 ? k / (n - 1) * 100 : 50;
    return paper(k, rot, dx, `<div class="ivb">${esc(v.number)}</div><div class="ivw"><span>Odběratel</span><b>${esc((v.customer || {}).name || '')}</b><i></i><i></i><i></i></div><div class="iva">${K(v.amountMinor)}</div><div class="ivs ${st.k}">${st.l}</div>`, band,
      `role="button" tabindex="0" data-a="inv-open" data-i="${esc(v.id)}" aria-label="${esc(v.number + ', ' + K(v.amountMinor) + ', ' + st.l.toLowerCase())}"`); });
  if (next) { const band = INV_BAND[next.cust], no = invPreviewNo(next.cust);
    papers.push(paper(n - 1, (n - 1 - (n - 1) / 2) * 6, 100, `<div class="ivb">${esc(no)}</div><div class="ivw"><span>Na řadě</span><b>${esc(next.who)}</b><i></i><i></i><i></i></div><div class="iva">${K(next.amt)}</div><div class="ivs new">PŘIPRAVENO</div>`, band, 'aria-hidden="true"')); }
  return `<section class="card ivstack"><div class="k">Stoh faktur</div>
    ${n ? `<div class="ivpile">${papers.join('')}</div>` : `<div class="empty">${ELF('klid', 96)}<div>Zatím žádná faktura. První se sem „vytiskne“.</div></div>`}
    <div class="ivfoot">${next ? `<button type="button" class="btn solid" data-a="${next.a}"${next.m ? ` data-m="${next.m}"` : ''} ${ok ? '' : 'disabled'}>Vystavit ${esc(invPreviewNo(next.cust))} · ${K(next.amt)}</button>` : '<span class="meta">Nic nečeká na vystavení. Ťukni na papír a otevře se PDF.</span>'}</div></section>`;
}
function invBelt(I, T) {
  const t0 = C.addDays(T, -30), t1 = C.addDays(T, 30), span = C.diffDays(t0, t1), pos = d => Math.max(2, Math.min(98, C.diffDays(t0, d) / span * 100));
  const tix = [];
  // nezaplacené: všechno „na cestě“, seskupené podle faktury (i Pro-Factor z Taháku)
  const groups = {}; for (const i of I.filter(i => i.st === 'INVOICED')) { const k = i.invoiceId || ('solo:' + i.caseId + i.id); (groups[k] = groups[k] || []).push(i); }
  for (const [k, xs] of Object.entries(groups)) { const v = S.invoices.find(x => x.id === k), due = v ? v.due : C.addDays(xs[0].invoicedAt, 7);
    tix.push({ up: false, d: due < t0 ? t0 : due, late: due < T, c: SRC(xs[0].source).color, no: v ? v.number : xs[0].invoiceNo || SRC(xs[0].source).name, amt: C.sumMinor(xs), sub: due < T ? C.diffDays(due, T) + ' dní po splatnosti' : 'splatnost ' + C.fmtDateShort(due), k }); }
  // zaplacené faktury za posledních 30 dní
  for (const v of S.invoices) { const st = invState(v, I, T); if (st.k === 'paid' && st.at >= t0) tix.push({ up: true, d: st.at, c: SRC(st.xs[0].source).color, no: v.number, amt: v.amountMinor, sub: 'zaplaceno ' + C.fmtDateShort(st.at) }); }
  // očekávaný podklad Domovea (11. dalšího měsíce)
  const nxt = T.slice(8) <= '11' ? T.slice(0, 8) + '11' : C.addMonths(T.slice(0, 8) + '01', 1).slice(0, 8) + '11';
  const est = C.sumMinor(I.filter(i => i.source === 'Domoveo.cz' && i.claimDate === nxt && !i.invoicedAt && !i.lostAt));
  if (est && nxt > T) tix.push({ up: false, ghost: true, d: nxt, c: SRC('Domoveo.cz').color, no: 'podklad ' + C.fmtDateShort(nxt), amt: est, sub: 'odhad, ještě nevystaveno' });
  const pz = (((OB.normState(S.objevy) || {}).plan || {}).pauzy || []).filter(p => p.do >= t0 && p.od <= t1);
  tix.sort((a, b) => a.d.localeCompare(b.d));
  const lane = { true: [], false: [] }; // jednoduché řady, ať se lístky nepřekrývají
  for (const t of tix) { const x = pos(t.d), L = lane[t.up]; let r = L.findIndex(e => e < x - 38); if (r < 0) { r = L.length; L.push(0); } L[r] = x; t.r = r; t.x = x; }
  const ticket = t => `<div class="ivt ${t.up ? 'up' : 'dn'}${t.late ? ' late' : ''}${t.ghost ? ' ghost' : ''}" style="left:clamp(0px,calc(${t.x}% - 64px),calc(100% - 128px));--c:${t.c};--rr:${t.r};--ax:${t.x}">
      <b>${esc(t.no)}</b><span class="mono">${t.ghost ? '≈ ' : ''}${K(t.amt)}</span><small>${esc(t.sub)}</small>
      ${!t.up && !t.ghost ? `<button type="button" class="btn ivpay" data-a="pay-group" data-k="${esc(t.k)}">Zaplaceno</button>` : ''}</div>`;
  const hUp = 30 + Math.max(1, lane.true.length) * 74, hDn = 30 + Math.max(1, lane.false.length) * 104;
  return `<section class="card ivbelt"><div class="k">Pás splatností · 30 dní zpět a dopředu</div>
    <div class="ivbw"><div class="ivbel" style="--hu:${hUp}px;--hd:${hDn}px">
      <div class="ivlab"><span>před 30 dny</span><span class="t">DNES ${C.fmtDateShort(T)}</span><span>za 30 dní</span></div>
      ${pz.map(p => `<div class="ivpz" style="left:${pos(p.od < t0 ? t0 : p.od)}%;width:${pos(p.do > t1 ? t1 : p.do) - pos(p.od < t0 ? t0 : p.od)}%"><span>${p.co === 'goorn' ? 'GOORN pauza' : p.co === 'domoveo' ? 'Domoveo pauza' : 'volno'}</span></div>`).join('')}
      <div class="ivrail"></div><div class="ivnow" style="left:${pos(T)}%"></div>
      ${tix.map(ticket).join('')}
    </div></div>
    <div class="meta" style="margin-top:8px">Nahoře zaplacené, dole čekající. „Zaplaceno“ zapíše skutečné datum platby – peníze se propíšou do Příjmu a Orbit si je započítá proti nákladům.</div></section>`;
}
function viewFaktury(I) {
  const cfg = S.invoiceCfg, ok = cfg && INV.supplierComplete((cfg.suppliers || {}).O);
  const pods = dmOpenPodklady(I), go = goReady(I);
  const last = Object.keys(S.podklady || {}).sort().pop();
  const dmCard = `<section class="card invc iv-dm"><div class="k">Domoveo · podklad k fakturaci</div>
    ${pods.length ? pods.map(p => { const xs = dmPodkladItems(I, p.mesic), sum = C.sumMinor(xs); return `<div class="row"><div class="l"><b>Provize za ${esc(INV.monthName(p.mesic))}</b><span>podklad z e-mailu ${p.prijato ? C.fmtDate(p.prijato) : ''} · Portmonka ${K(sum)} ${sum === p.castkaMinor ? '✓' : '⚠ nesedí'}</span></div><span class="mono">${K(p.castkaMinor)}</span><button type="button" class="btn solid" data-a="inv-dm" data-m="${p.mesic}" ${ok ? '' : 'disabled'}>Vystavit ${esc(invPreviewNo('dm'))}</button></div>`; }).join('')
      : `<div class="meta" style="margin-top:8px">Žádný podklad nečeká. Chodí 11. ráno na domoveo.mm; ranní úloha ho sem přenese${last ? ' (poslední: ' + esc(INV.monthName(last)) + ', vyfakturováno)' : ''}.</div>`}</section>`;
  const goCard = `<section class="card invc iv-go"><div class="k">GOORN · faktura s přílohou</div>
    ${go.length ? `<div class="row"><div class="l"><b>${go.length} ${plural(go.length, 'položka', 'položky', 'položek')} lze fakturovat</b><span>${esc(go.map(i => i.title.split(',')[0] + ' (' + i.label + ')').join(', '))}</span></div><span class="mono">${K(C.sumMinor(go))}</span><button type="button" class="btn solid" data-a="inv-go" ${ok ? '' : 'disabled'}>Vystavit ${esc(invPreviewNo('go'))}</button></div>` : '<div class="meta" style="margin-top:8px">Teď není co fakturovat (zimní pauza).</div>'}</section>`;
  const osCard = `<section class="card invc iv-os"><div class="k">Ostatní</div><div class="row"><div class="l"><b>Volná faktura</b><span>vlastní odběratel, text a částka · řada OSO${cfg && cfg.enabledY ? ' / OSY' : ''}</span></div><button type="button" class="btn" data-a="inv-os" ${ok ? '' : 'disabled'}>Nová faktura</button></div></section>`;
  const pfCard = `<section class="card invc iv-pf"><div class="k">Pro-Factor</div><div class="row"><div class="l"><b>Faktury Pro-Factor vystavuje Tahák</b><span>řady PFO/PFY vede jen Tahák, ať se čísla nikdy nezdvojí</span></div><a class="btn" href="${TAHAK_URL}" target="_blank" rel="noopener">Otevřít Tahák</a></div></section>`;
  const list = S.invoices.length ? S.invoices.map(v => `<div class="row"><div class="l"><b><span class="invdot iv-${esc(v.cust)}"></span>${esc(v.number)} · ${esc((v.customer || {}).name || '')}</b><span>vystaveno ${C.fmtDate(v.issued)} · splatnost ${C.fmtDate(v.due)}${v.period ? ' · za ' + esc(INV.monthName(v.period)) : ''}</span></div><span class="mono">${K(v.amountMinor)}</span>
      <div class="btns"><button type="button" class="btn" data-a="inv-open" data-i="${esc(v.id)}">PDF</button>${(v.customer || {}).email ? `<a class="btn ghost" href="${invMailLink(v)}">E-mail</a>` : ''}</div></div>`).join('') : '<div class="meta">Zatím žádná faktura z Portmonky.</div>';
  return `<div class="grid">
    ${ok ? '' : `<section class="card"><div class="warnbox">Chybí fakturační údaje. <button type="button" class="btn solid" data-a="inv-cfg">Vyplnit</button></div></section>`}
    <div class="split2">${invStack(I, today(), pods, go, ok)}${invBelt(I, today())}</div>
    <div class="split2">${dmCard}${goCard}</div>
    <div class="split2">${osCard}${pfCard}</div>
    <section class="card"><div class="k">Vystavené faktury</div>${list}
      <div class="meta" style="margin-top:10px">PDF: v okně faktury ťukni „Tisk / Uložit jako PDF“ a pak Sdílet → Disk (účet podle odběratele).</div></section>
    <section class="card"><div class="row"><div class="l"><b>Fakturační údaje a řady</b><span>dodavatelé, odběratelé, další čísla faktur</span></div><button type="button" class="btn ghost" data-a="inv-cfg">Upravit</button></div></section>
  </div>`;
}

/* ---------------- modály ---------------- */
function modal(title, eyebrow, inner, onSubmit, submitLabel = 'Uložit') {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<form class="modal" novalidate><div class="mhead"><div><div class="k">${esc(eyebrow)}</div><h2>${esc(title)}</h2></div><button type="button" class="ibtn" data-close aria-label="Zavřít">${ICON.x}</button></div>
    <div class="mbody">${inner}</div><div class="err" data-err></div>
    <div class="btns" style="margin-top:14px;justify-content:flex-end"><button type="button" class="btn ghost" data-close>Zrušit</button><button type="submit" class="btn solid">${esc(submitLabel)}</button></div></form>`;
  document.body.appendChild(bg);
  const form = bg.querySelector('form'), close = () => bg.remove();
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  form.addEventListener('submit', async e => {
    e.preventDefault(); const errEl = form.querySelector('[data-err]'); errEl.textContent = '';
    try { const r = await onSubmit(form); if (r !== false) close(); }
    catch (er) { errEl.textContent = er.message || String(er); }
  });
  setTimeout(() => form.querySelector('input:not([type=checkbox]),select')?.focus(), 30);
  return form;
}
const val = (f, n) => f.querySelector(`[name="${n}"]`)?.value?.trim() ?? '';
const chk = (f, n) => !!f.querySelector(`[name="${n}"]`)?.checked;
const radio = (f, n) => f.querySelector(`[name="${n}"]:checked`)?.value ?? '';

function openAdd() {
  const T = today();
  const f = modal('Přidat případ', 'Nový záznam', `
    <label class="f">Zdroj<select name="source">${C.ADD_SOURCES.map(s => `<option value="${s}">${SRC(s).name}</option>`).join('')}</select></label>
    <div data-dyn></div>
    <label class="f">Poznámka (nepovinné)<textarea name="note" placeholder="cokoliv, co chceš u případu vidět"></textarea></label>
    <div class="help" data-prev></div>`, async form => {
      const { c, r } = readAdd(form);
      await run(() => store.createCase(c, r.installments), 'Případ uložen.');
    }, 'Vytvořit případ');
  const dyn = f.querySelector('[data-dyn]');
  const draw = () => {
    const s = val(f, 'source');
    let h = '';
    if (s === 'Pro-Factor') h = `<label class="f">Město<input name="title" required placeholder="např. Dvůr Králové"></label>
      <div class="f2"><label class="f">Datum uzavření města<input name="trig" type="date" value="${T}"></label><label class="f">Celková provize (Kč)<input name="total" inputmode="decimal" placeholder="např. 25 000"></label></div>`;
    else if (s === 'GOORN') h = `<label class="f">Zákazník, obec<input name="title" required placeholder="např. Novák, Police nad Metují"></label>
      <label class="f">Datum instalace<input name="trig" type="date" value="${T}"></label>
      <label class="f" style="display:flex;align-items:center"><input type="checkbox" name="ex" data-redraw>Výjimka – jiné částky než 3 190 + 2 530 Kč</label>
      ${chk(f, 'ex') ? `<div class="f2"><label class="f">1. část (Kč)<input name="p1" inputmode="decimal" value="3190"></label><label class="f">2. část (Kč)<input name="p2" inputmode="decimal" value="2530"></label></div>` : ''}`;
    else if (s === 'Domoveo.cz') {
      const bonus = radio(f, 'dmk') === 'bonus';
      h = `<div class="seg2" style="margin:10px 0"><label class="btn ghost"><input type="radio" name="dmk" value="order" ${bonus ? '' : 'checked'} data-redraw style="accent-color:var(--mint);margin-right:6px">Zakázka</label><label class="btn ghost"><input type="radio" name="dmk" value="bonus" ${bonus ? 'checked' : ''} data-redraw style="accent-color:var(--mint);margin-right:6px">Měsíční bonus</label></div>` +
        (bonus ? `<div class="f2"><label class="f">Za měsíc<input name="bm" type="month" value="${C.addMonths(T, -1).slice(0, 7)}"></label><label class="f">Bonus (Kč)<input name="bonus" inputmode="decimal" placeholder="8 000–30 000"></label></div>
          <label class="f">Datum potvrzení Domoveem<input name="trig" type="date" value="${T}"></label>`
        : `<label class="f">Klient, obec<input name="title" required placeholder="např. Nováková, Lipová"></label>
          <div class="f2"><label class="f">Datum podpisu objednávky<input name="trig" type="date" value="${T}"></label><label class="f">Sazba<select name="rate"><option value="17">17 % · firemní zakázka</option><option value="25">25 % · vlastní klient</option></select></label></div>
          <div class="f2"><label class="f">Cena zakázky bez DPH (Kč)<input name="net" inputmode="decimal" placeholder="např. 3 521"></label><label class="f">ID zakázky Domovea (nepovinné)<input name="ext" placeholder="např. 1234"></label></div>`);
    } else if (s === 'Krypto') h = `<label class="f">Označení<input name="title" required placeholder="např. Výběr BTC → Kč"></label>
      <div class="f2"><label class="f">Datum výběru na účet<input name="trig" type="date" value="${T}"></label><label class="f">Přišlo na účet (Kč)<input name="total" inputmode="decimal" placeholder="např. 13 630"></label></div>`;
    else h = `<label class="f">Zakázka<input name="title" required placeholder="např. A5 leták"></label>
      <div class="f2"><label class="f">Datum zakázky<input name="trig" type="date" value="${T}"></label><label class="f">Částka (Kč)<input name="total" inputmode="decimal" placeholder="např. 8 500"></label></div>`;
    const keep = {}; dyn.querySelectorAll('input,select').forEach(x => { if (x.type !== 'radio' && x.type !== 'checkbox' && x.value) keep[x.name] = x.value; });
    dyn.innerHTML = h;
    dyn.querySelectorAll('input,select').forEach(x => { if (keep[x.name] != null && x.type !== 'radio' && x.type !== 'checkbox') x.value = keep[x.name]; });
    prev();
  };
  const prev = () => {
    const p = f.querySelector('[data-prev]');
    try { const { r } = readAdd(f, true); p.innerHTML = r.installments.map(i => `${esc(i.label)}: <span class="calc">${K(i.amountMinor)}</span> · ${i.blockingCondition ? 'čeká na: ' + esc(i.blockingCondition) : 'nárok ' + C.fmtDate(i.claimDate)}`).join('<br>') + `<br>Celkem <span class="calc">${K(r.totalAmountMinor)}</span>`; }
    catch (e) { p.textContent = rulesHelp(val(f, 'source')); }
  };
  f.addEventListener('change', e => { if (e.target.name === 'source' || e.target.matches('[data-redraw]')) draw(); else prev(); });
  f.addEventListener('input', prev);
  draw();
}
function rulesHelp(s) {
  return { 'Pro-Factor': 'Pro-Factor: 75 % při uzavření města, 25 % po 4 měsících.', 'GOORN': 'GOORN: 3 190 Kč po instalaci, 2 530 Kč po splnění podmínky (datum se doplní, až nastane).',
    'Domoveo.cz': 'Domoveo: 17 % (firemní) / 25 % (vlastní klient) z ceny bez DPH. Nárok vzniká až po servisu.', 'Grafika': 'Grafika: jednorázová zakázka.', 'Krypto': 'Krypto: výběr do Kč = příjem, zapíše se rovnou jako proplacený. Částku z USD přepočti kurzem dne.' }[s] || '';
}
function readAdd(f, quiet) {
  const source = val(f, 'source'), trig = val(f, 'trig'), note = val(f, 'note');
  const input = { source, triggerDate: trig };
  let title = val(f, 'title'), kind = 'case', extra = {};
  if (['Pro-Factor', 'Grafika', 'Krypto', 'Hravé dřevo'].includes(source)) input.totalMinor = C.toMinor(val(f, 'total'));
  if (source === 'GOORN' && chk(f, 'ex')) input.goorn = { p1Minor: C.toMinor(val(f, 'p1')), p2Minor: C.toMinor(val(f, 'p2')) };
  if (source === 'Domoveo.cz') {
    if (radio(f, 'dmk') === 'bonus') {
      const bm = val(f, 'bm'); input.domoveo = { kind: 'bonus', bonusMinor: C.toMinor(val(f, 'bonus')) }; kind = 'bonus'; title = 'Domoveo bonus ' + bm;
    } else {
      input.domoveo = { kind: 'order', priceNetMinor: C.toMinor(val(f, 'net')), rate: Number(val(f, 'rate')) };
      extra = { rate: input.domoveo.rate, priceNetMinor: input.domoveo.priceNetMinor }; const ext = val(f, 'ext'); if (ext) extra.externalId = ext;
    }
  }
  const r = C.buildInstallments(input);
  if (!title && !quiet) throw new Error('Vyplň označení případu.');
  const c = { source, title, triggerDate: trig, triggerType: SRC(source).trigger, kind, totalAmountMinor: r.totalAmountMinor, ...extra };
  if (note) c.note = note;
  return { c, r };
}

function openInvoice(list) {
  if (!list.length) return;
  const T = today(), sum = C.sumMinor(list);
  const srcs = [...new Set(list.map(i => i.source))];
  modal('Vyfakturovat', list.length > 1 ? 'Sloučená faktura · ' + list.length + ' položek' : 'Faktura', `
    ${list.map(i => `<div class="row"><div class="l"><b>${esc(SRC(i.source).name + ' · ' + i.title)}</b><span>${esc(i.label)}</span></div><span class="mono">${K(i.amountMinor)}</span></div>`).join('')}
    <div class="row"><div class="l"><b>Celkem</b></div><span class="calc">${K(sum)}</span></div>
    ${srcs.length > 1 ? '<div class="warnbox">Pozor: položky jsou z více zdrojů (' + srcs.map(s => SRC(s).name).join(', ') + '). Obvykle fakturuješ každý zdroj zvlášť.</div>' : ''}
    <div class="f2"><label class="f">Číslo faktury<input name="no" placeholder="např. 9/26"></label><label class="f">Datum vystavení<input name="at" type="date" value="${T}"></label></div>
    <div class="meta">Splátky zůstávají samostatné, faktura je jen spojuje. Platbu pak potvrdíš jedním klepnutím za celou fakturu.</div>`,
  async f => {
    const at = val(f, 'at'); if (!C.isIso(at)) throw new Error('Zadej datum vystavení.');
    const ok = await run(() => store.createInvoice({ number: val(f, 'no') || null, issuedAt: at }, list.map(i => ({ caseId: i.caseId, id: i.id }))), list.length > 1 ? 'Faktura uložena (' + list.length + ' položek).' : 'Vyfakturováno.');
    if (ok) S.sel.clear();
  }, 'Vyfakturovat');
}
function openPay(list, title) {
  const T = today();
  modal('Přišlo na účet', title, `
    ${list.map(i => `<div class="row"><div class="l"><b>${esc(SRC(i.source).name + ' · ' + i.title)}</b><span>${esc(i.label)}${i.st === 'READY' ? ' · bez faktury' : ''}</span></div><span class="mono">${K(i.amountMinor)}</span></div>`).join('')}
    <div class="row"><div class="l"><b>Celkem</b></div><span class="calc">${K(C.sumMinor(list))}</span></div>
    <label class="f">Skutečné datum platby<input name="at" type="date" value="${T}" max="${T}"></label>`,
  async f => {
    const at = val(f, 'at'); if (!C.isIso(at)) throw new Error('Zadej datum platby.');
    const early = list.find(i => i.invoicedAt && at < i.invoicedAt); if (early) throw new Error('Platba nemůže být dřív než faktura (' + C.fmtDate(early.invoicedAt) + ').');
    const okp = await run(() => store.payItems(list.map(i => ({ caseId: i.caseId, id: i.id })), at), 'Platba zapsána. Příjem se přepočítal.');
    if (okp) FX.celebratePaid();
  }, 'Potvrdit platbu');
}
function openDate(title, label, onDate, extraHtml = '') {
  const T = today();
  modal(title, 'Změna stavu', `<label class="f">${esc(label)}<input name="at" type="date" value="${T}"></label>${extraHtml}`, async f => {
    const at = val(f, 'at'); if (!C.isIso(at)) throw new Error('Zadej datum.');
    await onDate(at, f);
  }, 'Potvrdit');
}

function openEdit(cid) {
  const c = caseById(cid); if (!c) return;
  const rows = (c.installments || []).map(i => ({ ...i }));
  const instHtml = (i, n) => `<div class="ed" data-row="${n}" data-id="${esc(i.id || '')}">
    <div class="f2"><label class="f">Označení<input name="label" value="${esc(i.label)}"></label><label class="f">Částka (Kč)<input name="amt" inputmode="decimal" value="${(i.amountMinor || 0) / 100}"></label></div>
    <label class="f" style="display:flex;align-items:center"><input type="checkbox" name="blk" ${C.isBlocked(i) ? 'checked' : ''}>Čeká na podmínku (datum nároku zatím neznám)</label>
    <div class="f2"><label class="f">Datum nároku<input name="claim" type="date" value="${esc(i.claimDate || '')}"></label><label class="f">Podmínka<input name="cond" value="${esc(i.blockingCondition || '')}" placeholder="např. ${esc(C.COND_GOORN)}"></label></div>
    <div class="f2"><label class="f">Vyfakturováno<input name="inv" type="date" value="${esc(i.invoicedAt || '')}"></label><label class="f">Číslo faktury<input name="invno" value="${esc(i.invoiceNo || '')}"></label></div>
    <div class="f2"><label class="f">Proplaceno<input name="paid" type="date" value="${esc(i.paidAt || '')}"></label><label class="f">Propadlo<input name="lost" type="date" value="${esc(i.lostAt || '')}"></label></div>
    <label class="f">Důvod propadnutí<input name="lostr" value="${esc(i.lostReason || '')}"></label>
    <button type="button" class="btn warn" data-delrow="${n}">Odebrat splátku</button></div>`;
  const f = modal('Upravit případ', SRC(c.source).name, `
    <label class="f">Označení<input name="title" value="${esc(c.title)}"></label>
    <div class="f2"><label class="f">Spouštěcí datum<input name="trig" type="date" value="${esc(c.triggerDate || '')}"></label><label class="f">ID ve zdroji (nepovinné)<input name="ext" value="${esc(c.externalId || '')}"></label></div>
    <label class="f">Poznámka<textarea name="note">${esc(c.note || '')}</textarea></label>
    <div class="k" style="margin-top:14px">Splátky</div><div data-rows>${rows.map(instHtml).join('')}</div>
    <div class="btns"><button type="button" class="btn ghost" data-addrow>Přidat splátku</button></div>
    <div class="help" data-sum></div>
    <div class="btns" style="margin-top:16px;border-top:1px solid var(--ln);padding-top:14px"><button type="button" class="btn warn" data-delcase>Smazat celý případ</button></div>`,
  async form => {
    const title = val(form, 'title'); if (!title) throw new Error('Označení nesmí být prázdné.');
    const trig = val(form, 'trig'); if (trig && !C.isIso(trig)) throw new Error('Neplatné spouštěcí datum.');
    const els = [...form.querySelectorAll('[data-row]')];
    if (!els.length) throw new Error('Případ musí mít aspoň jednu splátku.');
    const next = els.map(el => {
      const g = n => el.querySelector(`[name="${n}"]`); const v = n => g(n).value.trim() || null;
      const blk = g('blk').checked, orig = c.installments.find(x => x.id === el.dataset.id) || {};
      const d = { label: v('label') || 'Splátka', kind: orig.kind || 'commission', amountMinor: C.toMinor(g('amt').value),
        claimDate: blk ? null : v('claim'), blockingCondition: blk ? (v('cond') || 'Podmínka') : (v('cond') || null),
        conditionSatisfiedDate: blk ? null : (v('claim') || null), invoicedAt: v('inv'), invoiceNo: v('invno'), invoiceId: v('inv') ? (orig.invoiceId || null) : null,
        paidAt: v('paid'), lostAt: v('lost'), lostReason: v('lost') ? v('lostr') : null };
      if (!blk && !d.claimDate && !d.lostAt) throw new Error('U splátky „' + d.label + '“ chybí datum nároku (nebo zaškrtni „čeká na podmínku“).');
      const errs = C.validateInstallment(d); if (errs.length) throw new Error(d.label + ': ' + errs.join(' '));
      return { id: el.dataset.id || null, data: d };
    });
    const total = next.reduce((a, x) => a + x.data.amountMinor, 0);
    const removed = c.installments.filter(i => !next.some(n => n.id === i.id));
    const changes = [...next.map(n => n.id ? { op: 'update', id: n.id, data: n.data } : { op: 'set', data: n.data, event: 'INSTALLMENT_CREATED' }),
      ...removed.map(i => ({ op: 'delete', id: i.id, event: 'INSTALLMENT_DELETED' }))];
    const patch = { title, triggerDate: trig || c.triggerDate, note: val(form, 'note') || null, externalId: val(form, 'ext') || null, totalAmountMinor: total };
    await run(() => store.updateCase(c.id, patch, changes), 'Případ upraven.');
  }, 'Uložit změny');
  const box = f.querySelector('[data-rows]');
  const sum = () => { const t = [...f.querySelectorAll('[data-row] [name=amt]')].reduce((a, x) => a + (C.toMinor(x.value) || 0), 0); f.querySelector('[data-sum]').innerHTML = 'Celkem případu po úpravě: <span class="calc">' + K(t) + '</span> (počítá se jako součet splátek)'; };
  f.addEventListener('input', sum); sum();
  f.addEventListener('click', async e => {
    const del = e.target.closest('[data-delrow]'); if (del) { del.closest('[data-row]').remove(); sum(); }
    if (e.target.closest('[data-addrow]')) { box.insertAdjacentHTML('beforeend', instHtml({ label: 'Splátka', amountMinor: 0, claimDate: today() }, Date.now())); sum(); }
    const dc = e.target.closest('[data-delcase]');
    if (dc) {
      if (!dc.dataset.armed) { dc.dataset.armed = '1'; dc.textContent = 'Opravdu smazat? Klepni znovu (nevratné)'; return; }
      f.closest('.modal-bg').remove(); S.open = null;
      await run(() => store.deleteCase(c), 'Případ smazán.');
    }
  });
}

/* ---------------- akce ---------------- */
// Režim jen prohlížení (sdílený účet): tyto akce zapisují, takže se nespustí (a tlačítka jsou skrytá v CSS přes html.ro).
const RO_BLOCK = new Set(['add', 'inv-sel', 'inv-one', 'pay-one', 'pay-group', 'kr-buy', 'kr-sell', 'kr-edit', 'kr-unsell', 'cond', 'lose', 'restore', 'undo', 'edit', 'inv-dm', 'inv-go', 'inv-os', 'inv-cfg', 'sel-all', 'share']);
async function openShare() {
  let list = [];
  try { list = await store.listShares(); } catch (e) { toast('Sdílení nejde načíst: ' + (e.message || e)); return; }
  const rows = list.length ? list.map(x => `<div class="shr"><b>${esc(x.email)}</b><span class="meta">jen prohlížení</span><button type="button" class="btn ghost" data-share-del="${esc(x.email)}">Odebrat</button></div>`).join('') : '<div class="meta">Zatím s nikým nesdílíš.</div>';
  const f = modal('Sdílení Portmonky', 'Jen prohlížení', `<div class="meta" style="margin-bottom:12px">Kdo se přihlásí uvedeným Google účtem, uvidí tvoje data – ale nic nezmění. Zápis máš jen ty (a backend). Změny uvidí po otevření appky nebo po Obnovit data.</div>${rows}<label class="f" style="margin-top:14px">Přidat Google účet<input name="email" type="email" autocomplete="off" inputmode="email" placeholder="nekdo@gmail.com"></label>`, async form => {
    const e = val(form, 'email'); if (!e) throw new Error('Napiš e-mail.');
    await store.addShare(e); toast('Sdíleno s ' + e.trim().toLowerCase() + ' (jen prohlížení).');
  }, 'Přidat');
  f.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-share-del]'); if (!b) return;
    try { await store.removeShare(b.dataset.shareDel); toast('Sdílení s ' + b.dataset.shareDel + ' zrušeno.'); f.closest('.modal-bg').remove(); openShare(); }
    catch (er) { f.querySelector('[data-err]').textContent = er.message || String(er); }
  });
}
function handle(e) {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a, cid = el.dataset.c, iid = el.dataset.i;
  const I = () => items();
  const one = () => I().find(x => x.caseId === cid && x.id === iid);
  if (S.user && S.user.readOnly && RO_BLOCK.has(a)) { toast('Jen prohlížení – změny dělá ' + (S.user.ownerEmail || 'vlastník účtu') + '.'); return; }
  switch (a) {
    case 'share': S.menu = false; render(); openShare(); break;
    case 'tab': pvSet(el.dataset.t); break;
    case 'help-go': pvSet('help'); break;
    case 'lab-go': try { S.labPreset = JSON.parse(el.dataset.p || 'null'); } catch (_) { S.labPreset = null; } pvSet('lab'); break;
    case 'pv-prev': pvGo(-1); break;
    case 'pv-next': pvGo(1); break;
    case 'menu': S.menu = !S.menu; render(); break;
    case 'kr-buy': openKrBuy(el.dataset.coin); break;
    case 'kr-edit': openKrBuy(null, krData().lots.find(l => l.id === el.dataset.id)); break;
    case 'kr-sell': openKrSell(el.dataset.coin); break;
    case 'kr-unsell': openKrUnsell(el.dataset.id); break;
    case 'kr-refresh': e.preventDefault(); krFetchPrices(true); toast('Načítám kurzy…'); break;
    case 'dmy-k': S.dmyK = +el.dataset.k; render(); break;
    case 'dmy-m': S.dmyM = +el.dataset.m; render(); break;
    case 'dm-view': S.dmView = el.dataset.v; if (S.dmView === 'day' && S.dmAnchor > today()) S.dmAnchor = today(); render(); break;
    case 'dm-day': S.dmView = 'day'; S.dmAnchor = el.dataset.d; render(); break;
    case 'dm-shift': { const n = Number(el.dataset.d), a = S.dmAnchor || today(); S.dmAnchor = S.dmView === 'day' ? C.addDays(a, n) : S.dmView === 'week' ? C.addDays(a, 7 * n) : C.addMonths(C.startOfMonth(a), n); if (S.dmAnchor > today()) S.dmAnchor = today(); render(); break; }
    case 'ur-view': S.urView = el.dataset.v; if (S.urView === 'day' && S.urAnchor > today()) S.urAnchor = today(); render(); break;
    case 'ur-span': S.urSpan = el.dataset.s === 'all' ? 'all' : Number(el.dataset.s); render(); break;
    case 'ur-day': S.urView = 'day'; S.urAnchor = el.dataset.d; if (el.dataset.tab) { S.tab = el.dataset.tab; scrollTo(0, 0); } render(); break;
    case 'ur-month': S.urView = 'month'; S.urAnchor = el.dataset.d; render(); break;
    case 'ur-shift': { const n = Number(el.dataset.d), a = S.urAnchor || today(); S.urAnchor = S.urView === 'day' ? C.addDays(a, n) : S.urView === 'week' ? C.addDays(a, 7 * n) : C.addMonths(C.startOfMonth(a), n); if (S.urAnchor > today()) S.urAnchor = today(); render(); break; }
    case 'login': store.signIn().catch(er => { console.error(er); toast('Přihlášení přes Google se nepodařilo.'); }); break;
    case 'logout': store.signOut(); break;
    case 'theme': S.menu = false; { const l = document.documentElement.dataset.theme !== 'light'; if (l) document.documentElement.dataset.theme = 'light'; else delete document.documentElement.dataset.theme; try { localStorage.setItem('pm.theme', l ? 'light' : 'dark'); } catch (_) {} const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = l ? '#f4f3fb' : '#0c0a1d'; render(); break; }
    case 'sound': S.menu = false; FX.setSound(!FX.isSound()); render(); break;
    case 'guide': FX.guide([{ sel: '.mission .big', text: 'Tohle můžeš vyfakturovat hned.' }, { sel: '[data-fx="way"]', text: 'Tohle je vyfakturované a čeká na platbu.' }, { sel: '[data-fx="paid"]', text: 'Tolik tento měsíc opravdu přišlo.' }, { sel: '.ts', text: 'A tady uvidíš, co dozraje.' }], el.closest('.elf')?.querySelector('.elfimg')); break;
    case 'calm': S.menu = false; FX.setCalm(!FX.isCalm()); render(); toast(FX.isCalm() ? 'Klidný režim: bez animací.' : 'Animace zapnuty.'); break;
    case 'tri': S.menu = false; TRI.set3d(!TRI.is3d()); render(); toast(TRI.is3d() ? 'Skřítek a vesmír jsou ve 3D.' : 'Zpátky na kreslenou podobu.'); break;
    case 'reload': reload().then(() => toast('Načteno.')); break;
    case 'add': openAdd(); break;
    case 'why': S.showWhy = !S.showWhy; render(); break;
    case 'open': S.tab = 'pripady'; S.open = cid; S.filter = 'all'; render(); scrollTo(0, 0); break;
    case 'pick': S.open = cid; render(); if (!matchMedia('(min-width:1101px)').matches) $('#detail')?.scrollIntoView({ behavior: 'smooth' }); break;
    case 'filter': S.filter = el.dataset.f; render(); break;
    case 'inv-dm': openDmInvoice(el.dataset.m); break;
    case 'inv-go': openGoInvoice(); break;
    case 'inv-os': openOsInvoice(); break;
    case 'inv-cfg': openInvSettings(); break;
    case 'souhrn-src': S.souhrnSrc = S.souhrnSrc === el.dataset.s ? null : el.dataset.s; FX.buzz(8); render(); break;
    case 'inv-open': { const v = S.invoices.find(x => x.id === el.dataset.i); if (v) INV.openInvoiceWindow(v); break; }
    case 'grp': S.grp = el.dataset.g; S.collapsed.clear(); S.opened.clear(); render(); break;
    case 'grp-toggle': { const k = el.dataset.k; if (el.getAttribute('aria-expanded') === 'true') { S.collapsed.add(k); S.opened.delete(k); } else { S.opened.add(k); S.collapsed.delete(k); } render(); break; }
    case 'inc': S.incMode = el.dataset.m; S.incSel = null; render(); break;
    case 'inc-pick': S.incSel = Number(el.dataset.i); render(); break;
    case 'mis-tog': { const k = el.dataset.s; S.misOpen.has(k) ? S.misOpen.delete(k) : S.misOpen.add(k); render(); break; }
    case 'sel-all': { const r = I().filter(i => i.st === 'READY'); const all = r.every(i => S.sel.has(i.caseId + '|' + i.id)); S.sel.clear(); if (!all) r.forEach(i => S.sel.add(i.caseId + '|' + i.id)); render(); break; }
    case 'inv-sel': openInvoice(I().filter(i => i.st === 'READY' && S.sel.has(i.caseId + '|' + i.id))); break;
    case 'inv-one': openInvoice([one()]); break;
    case 'pay-one': openPay([one()], 'Jedna splátka'); break;
    case 'pay-group': { const k = el.dataset.k; const xs = I().filter(i => i.st === 'INVOICED' && (k.startsWith('solo:') ? 'solo:' + i.caseId + i.id === k : i.invoiceId === k)); openPay(xs, xs[0]?.invoiceNo ? 'Faktura ' + xs[0].invoiceNo : 'Na cestě'); break; }
    case 'cond': { const c = caseById(cid); openDate(c.source === 'Domoveo.cz' ? 'Servis proveden' : 'Podmínka splněna', 'Kdy nastala (od tohoto dne lze fakturovat)', at => run(() => store.updateCase(cid, null, [{ op: 'update', id: iid, data: { conditionSatisfiedDate: at, claimDate: at }, event: 'CLAIM_BECAME_READY' }]), 'Nárok vznikl, splátku lze fakturovat.')); break; }
    case 'lose': openDate('Propadlo', 'Kdy propadlo', (at, f) => run(() => store.updateCase(cid, null, [{ op: 'update', id: iid, data: { lostAt: at, lostReason: val(f, 'why') || null }, event: 'CLAIM_LOST' }]), 'Zapsáno jako propadlé.'),
      `<label class="f">Důvod<input name="why" placeholder="např. Klient nepustil technika"></label>`); break;
    case 'restore': run(() => store.updateCase(cid, null, [{ op: 'update', id: iid, data: { lostAt: null, lostReason: null }, event: 'CLAIM_RESTORED' }]), 'Splátka obnovena.'); break;
    case 'undo': { const i = one(); const data = i.st === 'PAID' ? { paidAt: null, expectedPaymentDate: today() } : { invoicedAt: null, invoiceId: null, invoiceNo: null, expectedPaymentDate: null }; // expectedPaymentDate = platbu hlídám, hodinový sync ji nesmí sám proplatit (audit 10. 11.)
      run(() => store.updateCase(cid, null, [{ op: 'update', id: iid, data, event: i.st === 'PAID' ? 'PAYMENT_REVERTED' : 'INVOICE_REVERTED' }]), i.st === 'PAID' ? 'Platba vrácena. Automat ji znovu neproplatí, dokud neťukneš Přišlo na účet.' : 'Vráceno o krok zpět.'); break; }
    case 'edit': openEdit(cid); break;
  }
}
// tažení prstem doleva/doprava = další/předchozí pohled; posun dolů schová Pohledy, nahoru je vrátí
(() => { let sx = null, sy = 0, ly = scrollY;
  const skip = t => t.closest('.tsc,.os,.dmwheel,input,textarea,select,.modal-bg,.pv,.ntabs,[data-noswipe],canvas');
  document.addEventListener('touchstart', e => { if (e.touches.length !== 1 || skip(e.target)) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => { if (sx == null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) pvGo(dx < 0 ? 1 : -1); }, { passive: true });
  addEventListener('scroll', () => { const y = scrollY, r = document.documentElement; if (y > ly + 8 && y > 120) r.classList.add('navhid'); else if (y < ly - 8 || y < 60) r.classList.remove('navhid'); ly = y; }, { passive: true });
})();
document.addEventListener('click', e => { if (e.target.closest('[data-a="sel"],[data-a="selsrc"]')) return; if (e.target.closest('.elfimg')) { FX.hopElf(); FX.buzz(10); } handle(e); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-a]')) { e.preventDefault(); handle(e); } });
document.addEventListener('change', e => {
  const gs = e.target.closest('[data-a="selsrc"]');
  if (gs) { items().filter(i => i.st === 'READY' && i.source === gs.dataset.s).forEach(i => { const k = i.caseId + '|' + i.id; gs.checked ? S.sel.add(k) : S.sel.delete(k); }); render(); return; }
  const el = e.target.closest('[data-a="sel"]'); if (!el) return;
  const k = el.dataset.c + '|' + el.dataset.i; el.checked ? S.sel.add(k) : S.sel.delete(k); render();
});
document.addEventListener('input', e => {
  if (e.target.matches('[data-a="q"]')) { S.q = e.target.value; const pos = e.target.selectionStart; render(); const q = $('[data-a="q"]'); q.focus(); try { q.setSelectionRange(pos, pos); } catch (_) {} }
});
// přepnutí přes půlnoc: stavy se odvozují z data, stačí překreslit
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = document.querySelector('.modal-bg'); if (m) { m.remove(); S.open = null; } } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.user) render(); });

document.addEventListener('pm-3d-fail', () => { if (S.user) render(); }); // 3D selhalo: překreslit s původní grafikou

/* ---------------- start ---------------- */
(async () => {
  try { store = DEMO ? createMemoryStore() : await createFirestoreStore(); }
  catch (e) { console.error(e); $('#app').innerHTML = '<div class="wrap"><div class="warnbox">Nepodařilo se načíst Firebase: ' + esc(e.message) + '</div></div>'; return; }
  store.onAuth(async u => { S.user = u; S.loaded = false; render(); if (u) await reload(); });
  render();
})();
window.__portmonka = { S, items, C };
