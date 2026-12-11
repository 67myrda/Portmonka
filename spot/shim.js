// Virtuální čas pro natáčení: performance.now, Date, timery, rAF i CSS animace jedou podle window.__step(ms).
(() => {
  const RD = Date, realNow = RD.now(); let vt = 0;
  const timers = new Map(); let tid = 1; let rafs = []; let rid = 1;
  performance.now = () => vt;
  class D extends RD { constructor(...a) { if (a.length === 0) super(realNow + vt); else super(...a); } static now() { return realNow + vt; } }
  window.Date = D;
  window.setTimeout = (f, ms = 0, ...args) => { const id = tid++; timers.set(id, { f, t: vt + Math.max(0, +ms || 0), args }); return id; };
  window.clearTimeout = id => timers.delete(id);
  window.setInterval = (f, ms = 0, ...args) => { const id = tid++; timers.set(id, { f, t: vt + Math.max(1, +ms || 1), iv: Math.max(1, +ms || 1), args }); return id; };
  window.clearInterval = id => timers.delete(id);
  window.requestAnimationFrame = f => { const id = rid++; rafs.push({ id, f }); return id; };
  window.cancelAnimationFrame = id => { rafs = rafs.filter(r => r.id !== id); };
  const seen = new WeakMap();
  window.__vt = () => vt;
  window.__step = dt => {
    const end = vt + dt;
    for (let g = 0; g < 5000; g++) {
      let best = null, bid = null;
      for (const [id, t] of timers) if (t.t <= end && (!best || t.t < best.t)) { best = t; bid = id; }
      if (!best) break;
      vt = Math.max(vt, best.t);
      if (best.iv) best.t += best.iv; else timers.delete(bid);
      try { typeof best.f === 'function' ? best.f(...best.args) : 0; } catch (e) { console.error(e); }
    }
    vt = end;
    const rs = rafs; rafs = [];
    for (const r of rs) { try { r.f(vt); } catch (e) { console.error(e); } }
    for (const a of document.getAnimations()) {
      let s = seen.get(a);
      if (!s) { s = { ct: a.currentTime || 0, v: vt - dt }; seen.set(a, s); try { a.pause(); } catch (_) {} }
      try { a.currentTime = s.ct + (vt - s.v); } catch (_) {}
    }
    return vt;
  };
})();
