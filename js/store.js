// Datová vrstva Portmonky: Firestore (ostrý provoz) a paměťový režim (ukázková data, nic se neukládá).
// Model: users/{uid}/cases/{caseId}/installments/{id} + users/{uid}/events/{id}
import { demoData } from './demo.js?v=8.37';
import { buildInstallments, localToday, addDays, addMonths, GOORN_PART1_MINOR, GOORN_PART2_MINOR, COND_GOORN, COND_DOMOVEO } from './core.js?v=8.37';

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
  let user = null, dataUid = null, ro = false, ownerEmail = null;
  // Sdílení (11. 12. 2026): shares/{email} → { ownerUid } = tento účet jen prohlíží data vlastníka. Zápis má jen vlastník (a backend).
  const shareDoc = e => F.doc(db, 'shares', String(e).trim().toLowerCase());
  const W = () => { if (ro) throw new Error('Jen prohlížení – změny dělá vlastník účtu.'); };
  const casesCol = () => F.collection(db, 'users', dataUid, 'cases');
  const caseDoc = id => F.doc(db, 'users', dataUid, 'cases', id);
  const instCol = cid => F.collection(caseDoc(cid), 'installments');
  const evCol = () => F.collection(db, 'users', dataUid, 'events');
  const ev = (b, type, caseId = null, installmentId = null, extra = null) =>
    b.set(F.doc(evCol()), { type, caseId, installmentId, actorUid: user.uid, occurredAt: F.serverTimestamp(), ...(extra ? { detail: extra } : {}) });

  return {
    mode: 'firestore',
    onAuth(cb) {
      A.onAuthStateChanged(auth, async u => {
        user = u; dataUid = u ? u.uid : null; ro = false; ownerEmail = null;
        if (u && u.email) {
          try { const s = await F.getDoc(shareDoc(u.email)); const x = s.exists() ? s.data() : null; if (x && x.ownerUid && x.ownerUid !== u.uid) { dataUid = x.ownerUid; ro = true; ownerEmail = x.ownerEmail || null; } }
          catch (e) { console.warn('sdílení', e); }
        }
        cb(u ? { email: u.email, uid: u.uid, readOnly: ro, ownerEmail } : null);
      });
    },
    signIn() { return A.signInWithPopup(auth, new A.GoogleAuthProvider()); },
    signOut() { return A.signOut(auth); },
    async load() {
      const snap = await F.getDocs(F.query(casesCol(), F.orderBy('createdAt', 'desc')));
      const cases = await Promise.all(snap.docs.map(async d => {
        const is = await F.getDocs(instCol(d.id));
        return { id: d.id, ...d.data(), installments: is.docs.map(z => ({ id: z.id, ...z.data() })) };
      }));
      let objevy = null, offers = null, uroda = null, podklady = {}, goornAdresy = {}, invoiceCfg = null, invoices = [], schuzky = null, mesic = null, nabidkyDny = null, orbitSaved = null, krypto = null, rok = null;
      try { const u = await F.getDoc(F.doc(db, 'users', dataUid)); if (u.exists()) { const x = u.data(); offers = x.domoveoNabidky || null; schuzky = x.domoveoSchuzky || null; mesic = x.domoveoMesic || null; nabidkyDny = x.domoveoNabidkyDny || null; rok = x.domoveoMesice || null; uroda = x.uroda || null; podklady = x.domoveoPodklady || {}; goornAdresy = x.goornAdresy || {}; } } catch (e) { console.warn('chiméra nabídek / úroda', e); }
      try { const c = await F.getDoc(F.doc(db, 'users', dataUid, 'config', 'krypto')); krypto = c.exists() ? c.data() : null; } catch (e) { console.warn('krypto', e); }
      try { const c = await F.getDoc(F.doc(db, 'users', dataUid, 'config', 'orbit')); orbitSaved = c.exists() ? c.data() : null; } catch (e) { console.warn('orbit souhrn', e); }
      try { const c = await F.getDoc(F.doc(db, 'users', dataUid, 'config', 'objevy')); objevy = c.exists() ? c.data() : null; } catch (e) { console.warn('objevitel', e); }
      try { const c = await F.getDoc(F.doc(db, 'users', dataUid, 'config', 'invoice')); invoiceCfg = c.exists() ? c.data() : null; } catch (e) { console.warn('fakturační nastavení', e); }
      try { const q = await F.getDocs(F.collection(db, 'users', dataUid, 'invoices')); invoices = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.issued).localeCompare(String(a.issued)) || String(b.number).localeCompare(String(a.number))); } catch (e) { console.warn('faktury', e); }
      return { cases, objevy, offers, uroda, podklady, goornAdresy, invoiceCfg, invoices, schuzky, mesic, nabidkyDny, orbitSaved, krypto, rok };
    },
    async createCase(c, insts) {
      W();
      const cRef = F.doc(casesCol()), b = F.writeBatch(db);
      b.set(cRef, { ...c, financeSpaceId: 'MM', currency: 'CZK', createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() });
      ev(b, 'CASE_CREATED', cRef.id);
      for (const i of insts) { const r = F.doc(instCol(cRef.id)); b.set(r, { ...pickInst(i), updatedAt: F.serverTimestamp() }); ev(b, 'INSTALLMENT_CREATED', cRef.id, r.id); }
      await b.commit(); return cRef.id;
    },
    // patch případu + seznam změněných / nových / smazaných splátek
    async updateCase(caseId, patch, changes, reason = 'CASE_UPDATED') {
      W();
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
      W();
      const id = uid(), b = F.writeBatch(db);
      for (const it of items) { b.update(F.doc(instCol(it.caseId), it.id), { invoicedAt: inv.issuedAt, invoiceId: id, invoiceNo: inv.number || null, updatedAt: F.serverTimestamp() }); ev(b, 'INSTALLMENT_INVOICED', it.caseId, it.id, { invoiceId: id, invoiceNo: inv.number || null }); }
      await b.commit(); return id;
    },
    // Vystavení faktury s číslem z řady (transakce: číslo se nikdy nepoužije dvakrát). build(cfg) vrátí hotovou fakturu.
    async issueInvoice(build, items) {
      W();
      const cfgRef = F.doc(db, 'users', dataUid, 'config', 'invoice'), invRef = F.doc(F.collection(db, 'users', dataUid, 'invoices'));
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
    async saveInvoiceConfig(cfg) { W(); await F.setDoc(F.doc(db, 'users', dataUid, 'config', 'invoice'), cfg); },
    // souhrn Orbitu pro Ranní přehled (backend ho vrací v get_overview)
    async saveOrbitSummary(o) { if (ro) return; await F.setDoc(F.doc(db, 'users', dataUid, 'config', 'orbit'), o); },
    // Objevitel + Laboratoř: zpětná vazba, hádanka, album, vzorky (jen hravý stav, žádné peníze)
    async saveObjevy(o) { if (ro) return; await F.setDoc(F.doc(db, 'users', dataUid, 'config', 'objevy'), o); },
    // krypto: jeden dokument config/krypto { lots, sales, coins } (config pravidla povolují zápis vlastníkovi)
    async saveKrypto(k, why) { W(); const b = F.writeBatch(db); b.set(F.doc(db, 'users', dataUid, 'config', 'krypto'), { ...k, updatedAt: F.serverTimestamp() }); ev(b, why || 'KRYPTO_UPDATED', null, null); await b.commit(); },
    async listShares() { const q = await F.getDocs(F.query(F.collection(db, 'shares'), F.where('ownerUid', '==', user.uid))); return q.docs.map(d => ({ email: d.id, ...d.data() })); },
    async addShare(email) {
      W(); const e = String(email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('Zadej platný e-mail.');
      if (e === String(user.email || '').toLowerCase()) throw new Error('To je tvůj vlastní účet.');
      await F.setDoc(shareDoc(e), { ownerUid: user.uid, ownerEmail: user.email || null, role: 'viewer', createdAt: F.serverTimestamp() });
    },
    async removeShare(email) { W(); await F.deleteDoc(shareDoc(email)); },
    async payItems(items, paidAt) {
      W();
      const b = F.writeBatch(db);
      for (const it of items) { b.update(F.doc(instCol(it.caseId), it.id), { paidAt, updatedAt: F.serverTimestamp() }); ev(b, 'INSTALLMENT_PAID', it.caseId, it.id); }
      await b.commit();
    },
    async deleteCase(c) {
      W();
      const b = F.writeBatch(db);
      for (const i of c.installments || []) b.delete(F.doc(instCol(c.id), i.id));
      b.delete(caseDoc(c.id)); ev(b, 'CASE_DELETED', c.id, null, { title: c.title, totalAmountMinor: c.totalAmountMinor ?? null });
      await b.commit();
    }
  };
}

/* ================= Ukázková data (paměť) ================= */
// Vše smyšlené, generuje js/demo.js (jedna soudržná ukázková „firma“, 10. 12. 2026).
export function createMemoryStore() {
  const T = localToday();
  const D = demoData(T);
  const { cases, invoiceCfg, invoices } = D;
  let { krypto, objevy } = D;
  const find = (cid, id) => cases.find(c => c.id === cid)?.installments.find(i => i.id === id);
  const clone = x => JSON.parse(JSON.stringify(x));
  return {
    mode: 'memory',
    onAuth(cb) { setTimeout(() => cb({ email: 'ukázková data', uid: 'demo' }), 0); },
    signIn() {}, signOut() { location.search = ''; },
    async load() { return clone({ ...D, objevy, krypto, cases, invoiceCfg, invoices }); },
    async saveOrbitSummary() {},
    async listShares() { return []; }, async addShare() { throw new Error('V ukázce se sdílení nedá nastavit.'); }, async removeShare() {},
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
