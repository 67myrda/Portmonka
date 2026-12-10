// Datová vrstva Portmonky: Firestore (ostrý provoz) a paměťový režim (ukázková data, nic se neukládá).
// Model: users/{uid}/cases/{caseId}/installments/{id} + users/{uid}/events/{id}
import { buildInstallments, localToday, addDays, addMonths, GOORN_PART1_MINOR, GOORN_PART2_MINOR, COND_GOORN, COND_DOMOVEO } from './core.js?v=8.33';

const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const firebaseConfig = { apiKey: 'AIzaSyAw4mguBLX5RKw0qponSyGEacwiExt4OkI', authDomain: 'portmonka-951967.firebaseapp.com', projectId: 'portmonka-951967', storageBucket: 'portmonka-951967.firebasestorage.app', messagingSenderId: '723477690356', appId: '1:723477690356:web:261e152b2da52251b2ba1' };

const INST_FIELDS = ['label', 'kind', 'amountMinor', 'claimDate', 'blockingCondition', 'conditionSatisfiedDate', 'invoicedAt', 'invoiceId', 'invoiceNo', 'paidAt', 'lostAt', 'lostReason'];
function pickInst(i) { const o = {}; for (const k of INST_FIELDS) o[k] = i[k] ?? null; o.kind = o.kind || 'commission'; return o; }
function uid() { return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2); }

/* ================= Firestore ================= */
export async function createFirestoreStore() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')
  ]);
  const app = initializeApp(firebaseConfig), auth = A.getAuth(app), db = F.getFirestore(app);
  let user = null;
  const casesCol = () => F.collection(db, 'users', user.uid, 'cases');
  const caseDoc = id => F.doc(db, 'users', user.uid, 'cases', id);
  const instCol = cid => F.collection(caseDoc(cid), 'installments');
  const evCol = () => F.collection(db, 'users', user.uid, 'events');
  const ev = (b, type, caseId = null, installmentId = null, extra = null) =>
    b.set(F.doc(evCol()), { type, caseId, installmentId, actorUid: user.uid, occurredAt: F.serverTimestamp(), ...(extra ? { detail: extra } : {}) });

  return {
    mode: 'firestore',
    onAuth(cb) { A.onAuthStateChanged(auth, u => { user = u; cb(u ? { email: u.email, uid: u.uid } : null); }); },
    signIn() { return A.signInWithPopup(auth, new A.GoogleAuthProvider()); },
    signOut() { return A.signOut(auth); },
    async load() {
      const snap = await F.getDocs(F.query(casesCol(), F.orderBy('createdAt', 'desc')));
      const cases = await Promise.all(snap.docs.map(async d => {
        const is = await F.getDocs(instCol(d.id));
        return { id: d.id, ...d.data(), installments: is.docs.map(z => ({ id: z.id, ...z.data() })) };
      }));
      let objevy = null, offers = null, uroda = null, podklady = {}, goornAdresy = {}, invoiceCfg = null, invoices = [], schuzky = null, mesic = null, nabidkyDny = null, orbitSaved = null, krypto = null, rok = null;
      try { const u = await F.getDoc(F.doc(db, 'users', user.uid)); if (u.exists()) { const x = u.data(); offers = x.domoveoNabidky || null; schuzky = x.domoveoSchuzky || null; mesic = x.domoveoMesic || null; nabidkyDny = x.domoveoNabidkyDny || null; rok = x.domoveoMesice || null; uroda = x.uroda || null; podklady = x.domoveoPodklady || {}; goornAdresy = x.goornAdresy || {}; } } catch (e) { console.warn('chiméra nabídek / úroda', e); }
      try { const c = await F.getDoc(F.doc(db, 'users', user.uid, 'config', 'krypto')); krypto = c.exists() ? c.data() : null; } catch (e) { console.warn('krypto', e); }
      try { const c = await F.getDoc(F.doc(db, 'users', user.uid, 'config', 'orbit')); orbitSaved = c.exists() ? c.data() : null; } catch (e) { console.warn('orbit souhrn', e); }
      try { const c = await F.getDoc(F.doc(db, 'users', user.uid, 'config', 'objevy')); objevy = c.exists() ? c.data() : null; } catch (e) { console.warn('objevitel', e); }
      try { const c = await F.getDoc(F.doc(db, 'users', user.uid, 'config', 'invoice')); invoiceCfg = c.exists() ? c.data() : null; } catch (e) { console.warn('fakturační nastavení', e); }
      try { const q = await F.getDocs(F.collection(db, 'users', user.uid, 'invoices')); invoices = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.issued).localeCompare(String(a.issued)) || String(b.number).localeCompare(String(a.number))); } catch (e) { console.warn('faktury', e); }
      return { cases, objevy, offers, uroda, podklady, goornAdresy, invoiceCfg, invoices, schuzky, mesic, nabidkyDny, orbitSaved, krypto, rok };
    },
    async createCase(c, insts) {
      const cRef = F.doc(casesCol()), b = F.writeBatch(db);
      b.set(cRef, { ...c, financeSpaceId: 'MM', currency: 'CZK', createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() });
      ev(b, 'CASE_CREATED', cRef.id);
      for (const i of insts) { const r = F.doc(instCol(cRef.id)); b.set(r, { ...pickInst(i), updatedAt: F.serverTimestamp() }); ev(b, 'INSTALLMENT_CREATED', cRef.id, r.id); }
      await b.commit(); return cRef.id;
    },
    // patch případu + seznam změněných / nových / smazaných splátek
    async updateCase(caseId, patch, changes, reason = 'CASE_UPDATED') {
      const b = F.writeBatch(db);
      if (patch) b.update(caseDoc(caseId), { ...patch, updatedAt: F.serverTimestamp() });
      for (const ch of changes || []) {
        if (ch.op === 'set') { const r = ch.id ? F.doc(instCol(caseId), ch.id) : F.doc(instCol(caseId)); b.set(r, { ...pickInst(ch.data), updatedAt: F.serverTimestamp() }); }
        else if (ch.op === 'update') b.update(F.doc(instCol(caseId), ch.id), { ...ch.data, updatedAt: F.serverTimestamp() });
        else if (ch.op === 'delete') b.delete(F.doc(instCol(caseId), ch.id));
        ev(b, ch.event || 'INSTALLMENT_UPDATED', caseId, ch.id || null);
      }
      if (patch) ev(b, reason, caseId);
      await b.commit();
    },
    // Faktura = skupina splátek se společným invoiceId (žádná nová kolekce).
    async createInvoice(inv, items) {
      const id = uid(), b = F.writeBatch(db);
      for (const it of items) { b.update(F.doc(instCol(it.caseId), it.id), { invoicedAt: inv.issuedAt, invoiceId: id, invoiceNo: inv.number || null, updatedAt: F.serverTimestamp() }); ev(b, 'INSTALLMENT_INVOICED', it.caseId, it.id, { invoiceId: id, invoiceNo: inv.number || null }); }
      await b.commit(); return id;
    },
    // Vystavení faktury s číslem z řady (transakce: číslo se nikdy nepoužije dvakrát). build(cfg) vrátí hotovou fakturu.
    async issueInvoice(build, items) {
      const cfgRef = F.doc(db, 'users', user.uid, 'config', 'invoice'), invRef = F.doc(F.collection(db, 'users', user.uid, 'invoices'));
      return F.runTransaction(db, async tx => {
        const c = await tx.get(cfgRef); if (!c.exists()) throw new Error('Chybí fakturační nastavení.');
        const cfg = c.data(), inv = build(cfg);
        tx.set(invRef, { ...inv, createdAt: F.serverTimestamp() });
        tx.update(cfgRef, { ['series.' + inv.seriesKey]: { yy: inv.yy, next: inv.seq + 1 } });
        for (const it of items) tx.update(F.doc(instCol(it.caseId), it.id), { invoicedAt: inv.issued, invoiceId: invRef.id, invoiceNo: inv.number, updatedAt: F.serverTimestamp() });
        tx.set(F.doc(evCol()), { type: 'INVOICE_ISSUED', caseId: null, installmentId: null, actorUid: user.uid, occurredAt: F.serverTimestamp(), detail: { invoiceId: invRef.id, number: inv.number, amountMinor: inv.amountMinor } });
        return { ...inv, id: invRef.id };
      });
    },
    async saveInvoiceConfig(cfg) { await F.setDoc(F.doc(db, 'users', user.uid, 'config', 'invoice'), cfg); },
    // souhrn Orbitu pro Ranní přehled (backend ho vrací v get_overview)
    async saveOrbitSummary(o) { await F.setDoc(F.doc(db, 'users', user.uid, 'config', 'orbit'), o); },
    // Objevitel + Laboratoř: zpětná vazba, hádanka, album, vzorky (jen hravý stav, žádné peníze)
    async saveObjevy(o) { await F.setDoc(F.doc(db, 'users', user.uid, 'config', 'objevy'), o); },
    // krypto: jeden dokument config/krypto { lots, sales, coins } (config pravidla povolují zápis vlastníkovi)
    async saveKrypto(k, why) { const b = F.writeBatch(db); b.set(F.doc(db, 'users', user.uid, 'config', 'krypto'), { ...k, updatedAt: F.serverTimestamp() }); ev(b, why || 'KRYPTO_UPDATED', null, null); await b.commit(); },
    async payItems(items, paidAt) {
      const b = F.writeBatch(db);
      for (const it of items) { b.update(F.doc(instCol(it.caseId), it.id), { paidAt, updatedAt: F.serverTimestamp() }); ev(b, 'INSTALLMENT_PAID', it.caseId, it.id); }
      await b.commit();
    },
    async deleteCase(c) {
      const b = F.writeBatch(db);
      for (const i of c.installments || []) b.delete(F.doc(instCol(c.id), i.id));
      b.delete(caseDoc(c.id)); ev(b, 'CASE_DELETED', c.id, null, { title: c.title, totalAmountMinor: c.totalAmountMinor ?? null });
      await b.commit();
    }
  };
}

/* ================= Ukázková data (paměť) ================= */
export function createMemoryStore() {
  const T = localToday();
  const d = n => addDays(T, n);
  const cases = [];
  const add = (source, title, trig, input, tweak) => {
    const r = buildInstallments({ source, triggerDate: trig, ...input });
    const c = { id: uid(), source, title, triggerDate: trig, kind: input.domoveo?.kind === 'bonus' ? 'bonus' : 'case', totalAmountMinor: r.totalAmountMinor, createdAt: trig,
      installments: r.installments.map(i => ({ ...i, id: uid() })) };
    if (tweak) tweak(c.installments);
    cases.push(c);
    return c;
  };
  add('Pro-Factor', 'Lipová', addMonths(T, -5), { totalMinor: 2000000 }, i => { i[0].invoicedAt = addDays(i[0].claimDate, 2); i[0].paidAt = addDays(i[0].claimDate, 21); i[1].invoicedAt = addDays(i[1].claimDate, 2); i[1].paidAt = addDays(i[1].claimDate, 20); });
  add('Pro-Factor', 'Březí', addMonths(T, -4), { totalMinor: 1200000 }, i => { i[0].invoicedAt = addDays(i[0].claimDate, 1); i[0].paidAt = addDays(i[0].claimDate, 16); });
  add('Pro-Factor', 'Zelená Lhota', addMonths(T, -3), { totalMinor: 2500000 }, i => { i[0].invoicedAt = addDays(i[0].claimDate, 2); i[0].paidAt = addDays(i[0].claimDate, 18); });
  const polic = add('Pro-Factor', 'Horní Újezd', d(-48), { totalMinor: 2200000 }, i => { i[0].invoicedAt = d(-45); i[0].paidAt = d(-23); });
  const svit = add('Pro-Factor', 'Dolní Brod', d(-9), { totalMinor: 2800000 });
  add('GOORN', 'Ukázka Rybář, Studánka', d(-156), {}, i => { i[0].invoicedAt = d(-154); i[0].paidAt = d(-127); });
  add('GOORN', 'Ukázka Horák, Lipová', d(-121), {}, i => { i[0].invoicedAt = d(-119); i[0].paidAt = d(-94); });
  add('GOORN', 'Ukázka Nováková, Březí', d(-65), {}, i => { i[0].invoicedAt = d(-63); i[0].paidAt = d(-35); i[1].conditionSatisfiedDate = d(-3); i[1].claimDate = d(-3); });
  add('GOORN', 'Ukázka Krejčí, Dolní Brod', d(-21), {}, i => { i[0].invoicedAt = d(-19); i[0].invoiceNo = '7/26'; });
  const maly = add('GOORN', 'Ukázka Malý, Lipová', d(-8), {});
  // delší ukázková historie pro Objevitele a Laboratoř (10. 12. 2026): montáže GOORN zhruba po 3 týdnech, většinou ve čtvrtek
  const GOH = ['Ukázka Bartoš, Studánka', 'Ukázka Říha, Březí', 'Ukázka Pokorný, Lipová', 'Ukázka Kříž, Dolní Brod', 'Ukázka Vávra, Horní Újezd', 'Ukázka Čermák, Zelená Lhota', 'Ukázka Sedláček, Lipová', 'Ukázka Doležal, Březí', 'Ukázka Kopecký, Studánka', 'Ukázka Marek, Dolní Brod', 'Ukázka Pospíšil, Lipová'];
  GOH.forEach((t, k) => { let tr = d(-360 + k * 21); const wd = (new Date(tr + 'T00:00:00Z').getUTCDay() + 6) % 7; if (k % 3) tr = addDays(tr, 3 - wd); const old = tr < d(-300);
    add('GOORN', t, tr, {}, i => { i[0].invoicedAt = addDays(tr, 1 + (k % 4) * 3); i[0].paidAt = addDays(i[0].invoicedAt, 3); if (old && k % 2) { i[1].conditionSatisfiedDate = addDays(tr, 290); i[1].claimDate = i[1].conditionSatisfiedDate; i[1].invoicedAt = i[1].claimDate; i[1].paidAt = addDays(i[1].claimDate, 3); } }); });
  // Domoveo: měsíční výplaty marže (podklad 11., platba ≈ 16.)
  [9, 8, 7, 6, 5, 4, 3, 2].forEach((m, k) => { const tr = addMonths(T.slice(0, 8) + '05', -m), cl = addMonths(T.slice(0, 8) + '11', -m + 1);
    add('Domoveo.cz', 'Ukázka – marže ' + (+tr.slice(5, 7)) + '/' + tr.slice(0, 4), tr, { domoveo: { kind: 'order', priceNetMinor: [6200000, 7100000, 5400000, 8800000, 7600000, 9400000, 8200000, 10100000][k], rate: 17 } }, i => { i[0].conditionSatisfiedDate = tr; i[0].claimDate = cl; i[0].invoicedAt = cl; i[0].paidAt = addDays(cl, 5); }); });
  add('Domoveo.cz', 'Ukázka Šimková, Lipová', d(-4), { domoveo: { kind: 'order', priceNetMinor: 352100, rate: 17 } }, i => { i[0].expectedServiceDate = d(6); i[0].expectedClaimDate = addDays(addMonths(d(6).slice(0, 8) + '01', 1), 10); });
  add('Domoveo.cz', 'Ukázka Beneš, Březí', d(-4), { domoveo: { kind: 'order', priceNetMinor: 980000, rate: 17 } });
  add('Domoveo.cz', 'Ukázka: technik nevpuštěn', d(-15), { domoveo: { kind: 'order', priceNetMinor: 658800, rate: 17 } }, i => { i[0].lostAt = d(-6); i[0].lostReason = 'Klient nepustil technika'; });
  add('Grafika', 'Plakát Jarní jarmark', d(-38), { totalMinor: 850000 }, i => { i[0].invoicedAt = d(-37); });
  add('Grafika', 'Logo pekárna', d(-80), { totalMinor: 420000 }, i => { i[0].invoicedAt = d(-79); i[0].paidAt = d(-65); });
  add('Grafika', 'Vizitky', d(-20), { totalMinor: 240000 }, i => { i[0].invoicedAt = d(-20); i[0].paidAt = d(-14); });
  const offers = { updatedAt: T, dphPct: 12, sazbaPct: 17, uspesnostPct: 20, celkemMinor: 1394700, realneMinor: 278900, polozky: [
    { klient: 'Ukázka Novotná', obec: 'Lipová', castkaSDphKc: 51839, zakladKc: 46285, provizeMinor: 786800, schuzka: d(-4) },
    { klient: 'Ukázka Dvořák', obec: 'Březí', castkaSDphKc: 25292, zakladKc: 22582, provizeMinor: 383900, schuzka: d(-3) },
    { klient: 'Ukázka Malá', obec: 'Studánka', castkaSDphKc: 26925, zakladKc: 24040, provizeMinor: 224000, schuzka: d(-1) }] };
  // Úroda: prodané inzeráty z Taháku a úspěšné prohlídky GOORN (ukázka)
  const PFK = ['Pekařství', 'Autoservis', 'Lékárna', 'Kavárna', 'Stavebniny', 'Fitness', 'Optika', 'Zahradnictví', 'Květiny', 'Pneuservis'];
  const urSeeds = [];
  const pfRows = (k, city, from, to, n, tw) => { for (let j = 0; j < n; j++) { const dd = d(from + Math.round((to - from) * j / Math.max(1, n - 1))); urSeeds.push({ id: k + '_r' + j, s: 'pf', d: dd, c: (1200 + (j * 737) % 4300) * 100, t: 'Ukázka ' + PFK[j % PFK.length], n: city, k, ...(tw ? tw(j) : {}) }); } };
  pfRows(polic.id, 'Horní Újezd', -95, -50, 9);
  pfRows(svit.id, 'Dolní Brod', -44, -10, 11);
  pfRows('pf_hronov_demo', 'Studánka', -6, 0, 5, j => j === 1 ? { l: d(-2) } : {});
  urSeeds.push({ id: 'go_demo1', s: 'go', d: d(-10), c: 572000, t: 'Ukázka Malý, Lipová', n: 'celá provize · 1. část po instalaci, 2. část za ~10 měsíců', k: maly.id });
  urSeeds.push({ id: 'go_demo2', s: 'go', d: d(-1), c: 572000, t: 'Ukázka Hakl, Benešov', n: 'celá provize · 1. část po instalaci, 2. část za ~10 měsíců' });
  urSeeds.push({ id: 'go_demo3', s: 'go', d: d(-30), c: 572000, t: 'Ukázka zrušená realizace', n: 'zákazník odstoupil', l: d(-20) });
  const uroda = { asOf: T, seeds: urSeeds };
  // Domoveo přehled (ukázka, vše vymyšlené): podpis a servis jsou dvě události; schůzky po dnech
  add('Domoveo.cz', 'Ukázka Svobodová, Březí', d(-9), { domoveo: { kind: 'order', priceNetMinor: 2410000, rate: 17 } }, i => { i[0].conditionSatisfiedDate = d(-3); i[0].claimDate = addDays(addMonths(d(-3).slice(0, 8) + '01', 1), 10); });
  add('Domoveo.cz', 'Ukázka Kolář, Studánka', d(-6), { domoveo: { kind: 'order', priceNetMinor: 1790000, rate: 17 } }, i => { i[0].conditionSatisfiedDate = d(-1); i[0].claimDate = addDays(addMonths(d(-1).slice(0, 8) + '01', 1), 10); });
  add('Domoveo.cz', 'Ukázka Veselá, Dolní Brod', d(-2), { domoveo: { kind: 'order', priceNetMinor: 3020000, rate: 17 } }, i => { i[0].expectedServiceDate = d(5); i[0].expectedClaimDate = addDays(addMonths(d(5).slice(0, 8) + '01', 1), 10); });
  const schuzky = { updatedAt: T, dny: {} };
  for (let k = -45; k <= 4; k++) { const dd = d(k), wd = (new Date(dd + 'T00:00:00Z').getUTCDay() + 6) % 7; if (wd > 4) continue; const h = (((k * 7 + 11) % 4) + 4) % 4; schuzky.dny[dd] = k <= 0 ? { h, z: (k % 5 === 0) ? 1 : 0, p: 0 } : { h: 0, z: 0, p: 1 + (k % 3 === 0 ? 1 : 0) }; }
  const invoiceCfg = { suppliers: { O: { name: 'Monika Ukázková', street: 'Ukázková 1', city: '111 11 Ukázkov', ico: '12345678', account: '123456789/0800', phone: '777 000 111', email: 'ukazka@example.cz' }, Y: { name: 'Myrda Ukázkový', street: 'Ukázková 1', city: '111 11 Ukázkov', ico: '87654321', account: '987654321/0800' } }, enabledY: false,
    customers: { dm: { name: 'Ukázka Servis s.r.o.', street: 'Vzorová 1', city: '100 00 Praha', ico: '00000000', dic: 'CZ00000000', email: 'ukazka@example.cz' }, go: { name: 'Ukázka Izolace s.r.o.', street: 'Vzorová 2', city: '111 11 Ukázkov', ico: '00000001', dic: 'CZ00000001' }, pf: { name: 'Ukázka Plakáty s.r.o.', street: 'Vzorová 3', city: '111 11 Ukázkov', ico: '00000002', dic: 'CZ00000002' } },
    series: { DMO: { yy: 26, next: 2 }, GOO: { yy: 26, next: 10 }, OSO: { yy: 26, next: 1 }, DMY: { yy: 26, next: 1 }, GOY: { yy: 26, next: 1 }, OSY: { yy: 26, next: 1 } }, dueDays: 7 };
  const invoices = [];
  const pm = T.slice(0, 7), prevYm = addMonths(T.slice(0, 7) + '-01', -1).slice(0, 7);
  const podklady = { [pm]: { mesic: pm, castkaMinor: 593200, prijato: T.slice(0, 8) + '11', predmet: 'Podklad k fakturaci (ukázka)' } };
  const goornAdresy = {};
  // ukázkový přehled měsíce Domovea (vymyšlená čísla)
  const nx = addMonths(T.slice(0, 7) + '-01', 1).slice(0, 7);
  const mesic = { obdobi: T.slice(0, 7), technici: 1, uzaverka: nx + '-10', podklad: nx + '-11', sazbaFiremni: 17, sazbaVlastni: 25, updatedAt: T + 'T10:00:00Z',
    odservisovanoMinor: 1450000, planMinor: 1120000, planPocet: 4, schuzkyMinor: 480000, schuzkyPocet: 32, schuzkySazba: 150, pravdepodobneMinor: 3050000, bezTerminuMinor: 520000, bezTerminuPocet: 5, vseMinor: 3570000, cekaMinor: 1800000,
    predchozi: +T.slice(8, 10) <= 11 ? { obdobi: addMonths(T.slice(0, 7) + '-01', -1).slice(0, 7), uzaverka: T.slice(0, 7) + '-10', podklad: T.slice(0, 7) + '-11', odservisovanoMinor: 2200000, planMinor: 450000, planPocet: 3, schuzkyMinor: 330000, schuzkyPocet: 22, pravdepodobneMinor: 2980000, bezTerminuMinor: 210000, bezTerminuPocet: 2 } : null,
    uspesnost: { pct: 62, objednavky: 18, formulare: 29, obratPct: 58, minulyPct: 55 }, objednavky: { n: 18, kc: 210000 }, nabidky: { n: 8, kc: 98000 }, poTerminu: { n: 3, kc: 41000 },
    doporuceni: { zadano: 48, prumer: 2.7, zakazek: 18, minuleZadano: 31, minulyPrumer: 2.1, vyrizeno: 30, schuzka: 3, ceka: 18, konverzePct: 10 } };
  // ukázkový roční přehled Domovea (vymyšlená čísla)
  const rok = {}; [[-11, 18, 42, 31, 1210000], [-10, 22, 45, 40, 1380000], [-9, 26, 38, 47, 1520000], [-8, 24, 44, 52, 1490000], [-7, 28, 41, 60, 1710000], [-6, 25, 47, 55, 1650000], [-5, 15, 39, 30, 920000], [-4, 19, 36, 41, 1040000], [-3, 27, 43, 58, 1690000], [-2, 31, 46, 66, 2010000], [-1, 34, 64, 73, 2380000], [0, 12, 80, 33, 313000]]
    .forEach(([o, sch, u, k, m]) => { const ym = addMonths(T.slice(0, 7) + '-01', o).slice(0, 7); rok[ym] = { obdobi: ym, schuzky: sch, uspesnostPct: u, kontakty: k, marzeMinor: m, prubezne: o === 0 || (o === -1 && +T.slice(8, 10) <= 10) }; });
  // ukázkové krypto (vymyšlené nákupy)
  let krypto = { coins: { BTC: { name: 'Bitcoin', cg: 'bitcoin' }, ETH: { name: 'Ethereum', cg: 'ethereum' }, SOL: { name: 'Solana', cg: 'solana' } },
    lots: [{ id: 'k1', coin: 'BTC', date: addMonths(T, -40), qty: 0.004, costMinor: 250000, where: 'Revolut' }, { id: 'k2', coin: 'BTC', date: addMonths(T, -14), qty: 0.006, costMinor: 1100000, where: 'Revolut' },
      { id: 'k3', coin: 'ETH', date: addMonths(T, -30), qty: 0.15, costMinor: 800000, where: 'burza' }, { id: 'k4', coin: 'SOL', date: addMonths(T, -2), qty: 2, costMinor: 650000, where: 'Revolut' }],
    sales: [{ id: 'ks1', coin: 'BTC', date: addMonths(T, -1), qty: 0.002, proceedsMinor: 420000, where: 'Revolut' }] };
  let objevy = null;
  const find = (cid, id) => cases.find(c => c.id === cid)?.installments.find(i => i.id === id);
  const clone = x => JSON.parse(JSON.stringify(x));
  return {
    mode: 'memory',
    onAuth(cb) { setTimeout(() => cb({ email: 'ukázková data', uid: 'demo' }), 0); },
    signIn() {}, signOut() { location.search = ''; },
    async load() { return { objevy: clone(objevy), rok: clone(rok), krypto: clone(krypto), cases: clone(cases), offers: clone(offers), uroda: clone(uroda), podklady: clone(podklady), goornAdresy: clone(goornAdresy), invoiceCfg: clone(invoiceCfg), invoices: clone(invoices), schuzky: clone(schuzky), mesic: clone(mesic), nabidkyDny: null, orbitSaved: null }; },
    async saveOrbitSummary() {},
    async saveObjevy(o) { objevy = clone(o); },
    async saveKrypto(k) { krypto = clone(k); },
    async issueInvoice(build, items) { const inv = build(clone(invoiceCfg)), id = uid(); invoiceCfg.series[inv.seriesKey] = { yy: inv.yy, next: inv.seq + 1 }; invoices.unshift({ ...inv, id }); for (const it of items) Object.assign(find(it.caseId, it.id), { invoicedAt: inv.issued, invoiceId: id, invoiceNo: inv.number }); return { ...inv, id }; },
    async saveInvoiceConfig(cfg) { Object.assign(invoiceCfg, clone(cfg)); },
    async createCase(c, insts) { const id = uid(); cases.unshift({ ...c, id, createdAt: T, installments: insts.map(i => ({ ...pickInst(i), id: uid() })) }); return id; },
    async updateCase(caseId, patch, changes) {
      const c = cases.find(x => x.id === caseId); if (!c) throw new Error('Případ nenalezen');
      if (patch) Object.assign(c, patch);
      for (const ch of changes || []) {
        if (ch.op === 'set') { const id = ch.id || uid(); const ix = c.installments.findIndex(i => i.id === id); const v = { ...pickInst(ch.data), id }; if (ix >= 0) c.installments[ix] = v; else c.installments.push(v); }
        else if (ch.op === 'update') Object.assign(find(caseId, ch.id), ch.data);
        else if (ch.op === 'delete') c.installments = c.installments.filter(i => i.id !== ch.id);
      }
    },
    async createInvoice(inv, items) { const id = uid(); for (const it of items) Object.assign(find(it.caseId, it.id), { invoicedAt: inv.issuedAt, invoiceId: id, invoiceNo: inv.number || null }); return id; },
    async payItems(items, paidAt) { for (const it of items) find(it.caseId, it.id).paidAt = paidAt; },
    async deleteCase(c) { const ix = cases.findIndex(x => x.id === c.id); if (ix >= 0) cases.splice(ix, 1); }
  };
}

export { GOORN_PART1_MINOR, GOORN_PART2_MINOR, COND_GOORN, COND_DOMOVEO };
