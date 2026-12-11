"""Natočí spot Portmonky z dema. python3 film.py stills 5,10.5,...   nebo   python3 film.py full"""
import asyncio, sys, subprocess, base64, os, math, json
sys.path.insert(0, '/home/claude/spotsrc')
from common import setup_routes
from playwright.async_api import async_playwright

FPS = 30
W, H, DPR = 432, 768, 2.5
OUT = '/home/claude/spot/scenes'
SHIM = open('/home/claude/spotsrc/shim.js', encoding='utf-8').read()
OVER = open('/home/claude/spotsrc/overlay.js', encoding='utf-8').read()

SCENES = [('s01_intro', 0, 4.5), ('s02_ted', 4.5, 15), ('s03_orbit', 15, 20.5), ('s04_uroda', 20.5, 25), ('s05_domoveo', 25, 30.5),
          ('s06_prijem', 30.5, 34.5), ('s07_souhrn', 34.5, 38.5), ('s08_faktury', 38.5, 42.5), ('s09_krypto', 42.5, 46.5),
          ('s10_obj', 46.5, 50), ('s11_lab', 50, 55.5), ('s12_outro', 55.5, 62)]
END = 62.0

def cap(t, s, c): return f"__cap({json.dumps(t)},{json.dumps(s)},{json.dumps(c)})"
NEXT = "document.querySelector('[data-a=pv-next]').click()"
EV = [  # (čas, js) nebo (čas, ('scroll', text, trvání))
    (4.0, "__ov('spintro',false)"),
    (3.95, "__count('.mission .big',59094,2150)"),
    (4.5, cap('Co můžu vyfakturovat hned?', 'Teď', '#5eead4')),
    (8.8, "document.querySelector('.elfimg')?.click()"),
    (11.0, ('scroll', 'Ranní dráha', 1.4)),
    (11.3, cap('Peníze jedou k bráně DNES', 'Ranní dráha', '#5eead4')),
    (14.6, "__cap('')"),
    (15.0, NEXT), (15.3, cap('Pokryjí příjmy náklady?', 'Orbit', '#93a5ff')), (15.9, ('scroll', 'Soustava', 1.5)),
    (20.2, "__cap('')"),
    (20.5, NEXT), (20.8, cap('Co zaseješ, to sklidíš', 'Úroda', '#86efac')), (21.6, ('scroll', 'Záhony', 1.3)),
    (24.7, "__cap('')"),
    (25.0, NEXT), (25.3, cap('Od doporučení k penězům', 'Domoveo', '#6ea8ff')), (27.4, ('scroll', 'Trychtýř', 1.3)),
    (30.2, "__cap('')"),
    (30.5, NEXT), (30.8, cap('Všechno pěkně v řadě', 'Příjem', '#f5b84a')),
    (32.5, NEXT), (32.7, cap('Všechno pěkně v řadě', 'Případy', '#f0abfc')), (33.0, ('scrollby', 520, 1.4)),
    (34.2, "__cap('')"),
    (34.5, NEXT), (34.8, cap('Celý vesmír na jedné planetě', 'Souhrn', '#c084fc')),
    (38.2, "__cap('')"),
    (38.5, NEXT), (38.8, cap('Razítko a hotovo', 'Faktury', '#fb923c')), (40.3, "__flash()"),
    (42.2, "__cap('')"),
    (42.5, NEXT), (42.8, cap('Trezor hlídá tři roky', 'Krypto', '#fbbf24')),
    (46.2, "__cap('')"),
    (46.5, NEXT), (46.7, "document.querySelector('[data-ob=scan]')?.click()"), (46.9, cap('Skřítek našel stopu', 'Objevitel', '#7dd3fc')),
    (49.7, "__cap('')"),
    (50.0, NEXT), (50.3, cap('Namíchej si budoucnost', 'Laboratoř', '#bef264')), (52.0, ('scroll', 'Mlha budoucnosti', 1.3)),
    (53.6, "document.querySelector('[data-lb=reroll]')?.click()"),
    (55.2, "__cap('')"),
    (55.5, "__ov('spoutro',true)"),
]
KRYPTO = json.dumps([{"id": "bitcoin", "name": "Bitcoin", "current_price": 2148000}, {"id": "ethereum", "name": "Ethereum", "current_price": 79400},
                     {"id": "solana", "name": "Solana", "current_price": 3180}])

def ease(p): return 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2

async def main():
    mode = sys.argv[1]
    stills = [float(x) for x in sys.argv[2].split(',')] if mode == 'stills' else []
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--disable-gpu-vsync'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DPR, is_mobile=True, has_touch=True, timezone_id='Europe/Prague', locale='cs-CZ')
        await setup_routes(ctx)
        async def kr(route): await route.fulfill(status=200, content_type='application/json', body=KRYPTO)
        await ctx.route('https://api.coingecko.com/**', kr)
        await ctx.add_init_script(SHIM)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?demo=1', wait_until='load')
        for _ in range(90):
            await pg.evaluate('__step(33.333)'); await pg.wait_for_timeout(15)
        await pg.evaluate(OVER)
        await pg.evaluate("(()=>{const o=document.getElementById('spintro');o.style.transition='none';o.classList.remove('off');void o.offsetWidth;o.style.transition=''})()")
        await pg.wait_for_timeout(800)
        cdp = await ctx.new_cdp_session(pg)
        ev = sorted(EV, key=lambda e: e[0]); ei = 0; tween = None
        nfr = int(round(END * FPS)); proc = None; scene_i = -1; tmp = None
        for f in range(nfr):
            t = f / FPS
            while ei < len(ev) and ev[ei][0] <= t + 1e-6:
                a = ev[ei][1]; ei += 1
                if isinstance(a, tuple):
                    y0 = await pg.evaluate('scrollY')
                    y1 = (await pg.evaluate(f'__secY({json.dumps(a[1])})')) if a[0] == 'scroll' else y0 + a[1]
                    if y1 is None: print('chybí sekce', a[1]); continue
                    tween = (t, a[2], y0, max(0, y1))
                else:
                    await pg.evaluate(a)
            if tween:
                p_ = min(1, (t - tween[0]) / tween[1]); y = tween[2] + (tween[3] - tween[2]) * ease(p_)
                await pg.evaluate(f'scrollTo(0,{y:.1f})')
                if p_ >= 1: tween = None
            await pg.evaluate('__step(33.333)')
            if mode == 'stills':
                for s in stills:
                    if abs(s - t) < .5 / FPS:
                        r = await cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': 88})
                        open(f'/home/claude/shots/st_{s:05.1f}.jpg', 'wb').write(base64.b64decode(r['data']))
                continue
            si = next(i for i, s in enumerate(SCENES) if s[1] - 1e-6 <= t < s[2] - 1e-6)
            if si != scene_i:
                if proc: proc.stdin.close(); proc.wait(); os.rename(tmp, tmp.replace('.tmp.mp4', '.mp4')) if proc.returncode == 0 else print('ffmpeg chyba', tmp)
                scene_i = si; tmp = f'{OUT}/{SCENES[si][0]}.tmp.mp4'
                proc = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-',
                                         '-vf', 'scale=1080:1920:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-r', str(FPS), '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
                print('scéna', SCENES[si][0], flush=True)
            r = await cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': 92})
            proc.stdin.write(base64.b64decode(r['data']))
        if proc: proc.stdin.close(); proc.wait(); os.rename(tmp, tmp.replace('.tmp.mp4', '.mp4')) if proc.returncode == 0 else print('ffmpeg chyba', tmp)
        print('chyby stránky:', errs[:5])
        await b.close()
asyncio.run(main())
