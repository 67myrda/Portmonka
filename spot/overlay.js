// Titulky, úvod a závěr spotu – vkládá se do stránky dema až po načtení.
(() => {
  const st = document.createElement('style');
  st.textContent = `
  #spcap{position:fixed;left:50%;bottom:56px;z-index:9999;transform:translate(-50%,24px) scale(.92);opacity:0;transition:transform .45s cubic-bezier(.2,1.4,.4,1),opacity .3s;
    font:800 19px/1.25 Unbounded,sans-serif;color:#fff;letter-spacing:-.01em;text-align:center;white-space:nowrap;padding:13px 22px;border-radius:999px;
    background:rgba(12,10,29,.82);border:1.5px solid var(--cc,#5eead4);box-shadow:0 0 0 4px rgba(0,0,0,.25),0 0 34px -4px var(--cc,#5eead4);pointer-events:none}
  #spcap.on{transform:translate(-50%,0) scale(1);opacity:1}
  #spcap small{display:block;font:600 12px Manrope,sans-serif;color:var(--cc,#5eead4);letter-spacing:.14em;text-transform:uppercase;margin-bottom:3px}
  .spov{position:fixed;inset:0;z-index:9998;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;
    background:radial-gradient(120% 80% at 50% 38%,#2e1e60 0,#0c0a1d 62%);transition:opacity .6s;color:#fff;overflow:hidden}
  .spov.off{opacity:0}
  .spov .el{width:190px;height:190px;animation:sphop 1.1s cubic-bezier(.3,1.6,.5,1) infinite alternate;filter:drop-shadow(0 18px 26px rgba(0,0,0,.5))}
  .spov .tt{font:800 52px/1 Unbounded,sans-serif;letter-spacing:-.03em;margin-top:18px;background:linear-gradient(90deg,#ffb347,#f0abfc 50%,#93a5ff);-webkit-background-clip:text;background-clip:text;color:transparent;
    animation:sppop .9s cubic-bezier(.2,1.5,.4,1) both .15s}
  .spov .sb{font:600 19px Manrope,sans-serif;color:#c7c2ea;margin-top:14px;animation:sppop .8s both .55s}
  .spov .sb b{color:#5eead4}
  .spov .pill{margin-top:26px;font:600 14px 'JetBrains Mono',monospace;color:#0c0a1d;background:#5eead4;padding:9px 16px;border-radius:999px;animation:sppop .8s both 1.1s}
  .spov .ring{position:absolute;left:50%;top:38%;width:420px;height:420px;margin:-210px 0 0 -210px;border-radius:50%;border:2px dashed rgba(147,165,255,.35);animation:spspin 14s linear infinite}
  .spov .ring.r2{width:300px;height:300px;margin:-150px 0 0 -150px;border-color:rgba(94,234,212,.35);animation-duration:9s;animation-direction:reverse}
  .spov .coin{position:absolute;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#f5b84a 55%,#b7791f);box-shadow:0 0 14px rgba(245,184,74,.7);
    animation:spfall linear infinite}
  .spov .coin::after{content:'';position:absolute;inset:6px;border-radius:50%;border:2px solid rgba(120,70,0,.35)}
  @keyframes sphop{from{transform:translateY(8px) rotate(-4deg)}to{transform:translateY(-14px) rotate(4deg)}}
  @keyframes sppop{from{opacity:0;transform:scale(.6) translateY(20px)}to{opacity:1;transform:none}}
  @keyframes spspin{to{transform:rotate(360deg)}}
  @keyframes spfall{from{transform:translateY(-60px) rotate(0)}to{transform:translateY(900px) rotate(540deg)}}
  #spflash{position:fixed;inset:0;z-index:9997;background:#fff;opacity:0;pointer-events:none;transition:opacity .25s}
  `;
  document.head.appendChild(st);
  const coins = n => Array.from({ length: n }, (_, i) => `<i class="coin" style="left:${(i * 37 + 7) % 96}%;top:${-10 - (i * 13) % 30}%;animation-duration:${2.6 + (i % 4) * .7}s;animation-delay:${-(i * .53)}s;transform:scale(${.6 + (i % 3) * .25})"></i>`).join('');
  const mk = (id, html) => { const d = document.createElement('div'); d.id = id; d.className = 'spov off'; d.innerHTML = html; document.body.appendChild(d); return d; };
  mk('spintro', `<div class="ring"></div><div class="ring r2"></div>${coins(14)}<img class="el" src="img/elf/hura.webp" alt=""><div class="tt">Portmonka</div><div class="sb">provize, které tě <b>baví</b></div>`);
  mk('spoutro', `<div class="ring"></div><div class="ring r2"></div>${coins(18)}<img class="el" src="img/elf/tajemstvi.webp" alt=""><div class="tt">Portmonka</div><div class="sb">Čísla vážně. <b>Obal zábavně.</b></div><div class="pill">verze 8.36 · tablet &amp; mobil</div>`);
  const cap = document.createElement('div'); cap.id = 'spcap'; document.body.appendChild(cap);
  const fl = document.createElement('div'); fl.id = 'spflash'; document.body.appendChild(fl);
  window.__cap = (txt, small, color) => { if (!txt) { cap.classList.remove('on'); return; } cap.style.setProperty('--cc', color || '#5eead4'); cap.innerHTML = (small ? `<small>${small}</small>` : '') + txt; cap.classList.remove('on'); void cap.offsetWidth; cap.classList.add('on'); };
  window.__ov = (id, on) => document.getElementById(id).classList.toggle('off', !on);
  window.__flash = () => { fl.style.transition = 'none'; fl.style.opacity = .55; void fl.offsetWidth; fl.style.transition = 'opacity .35s'; fl.style.opacity = 0; };
  window.__secY = txt => { const k = [...document.querySelectorAll('.k,h3,.obh3')].find(e => e.textContent.includes(txt)); if (!k) return null; const s = k.closest('section,.card') || k; return s.getBoundingClientRect().top + scrollY - 92; };
  window.__count = (sel, to, ms) => { const el = document.querySelector(sel); if (!el) return; const t0 = performance.now(); (function f(t) { const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e).toLocaleString('cs-CZ').replace(/,/g, ' ') + ' Kč'; if (p < 1) requestAnimationFrame(f); })(t0); };
})();
