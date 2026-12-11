"""Hudba + zvukové efekty + hlas pro spot Portmonky. Výstup /home/claude/spot/mix.wav (48 kHz stereo)."""
import numpy as np, wave, os
from scipy.signal import butter, lfilter, sosfilt

SR = 48000; DUR = 62.0; N = int(SR * DUR)
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
BEAT = 0.5; OFF = 0.5  # downbeat na 0.5 s, 2.5 s, 4.5 s …

def mf(m): return 440 * 2 ** ((m - 69) / 12)
def add(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR); n = min(len(sig), N - i)
    if n <= 0 or i < 0: return
    a = np.cos((pan + 1) * np.pi / 4); b = np.sin((pan + 1) * np.pi / 4)
    L[i:i + n] += sig[:n] * gain * a; R[i:i + n] += sig[:n] * gain * b
def env(n, a, d, s=0.0, r=0.0, sus=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    if sus is None: e *= np.exp(-np.maximum(0, t - a) / max(d, 1e-4))
    else:
        e = np.where(t < a, e, np.where(t < sus, 1.0, np.exp(-(t - sus) / max(r, 1e-4))))
    return e
def lp(x, fc, o=2): return sosfilt(butter(o, fc / (SR / 2), 'low', output='sos'), x)
def hp(x, fc, o=2): return sosfilt(butter(o, fc / (SR / 2), 'high', output='sos'), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos'), x)
def saw(f, n, ph=0.0): t = np.arange(n) / SR; return 2 * ((f * t + ph) % 1) - 1
def tri(f, n): return 2 * np.abs(saw(f, n)) - 1
def sine(f, n): t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t)

# akordy po taktech: C G Am F (vesele-vesmírné I–V–vi–IV), na konci F G C
CH = {'C': [60, 64, 67, 72], 'G': [55, 59, 62, 67], 'Am': [57, 60, 64, 69], 'F': [53, 57, 60, 65], 'Em': [52, 55, 59, 64]}
PROG = ['C', 'G', 'Am', 'F']
bars = []  # (start, chord)
t = OFF - 2.0
k = 0
while t < DUR:
    bars.append((t, PROG[k % 4])); t += 2.0; k += 1

INTRO_END, OUTRO = 4.5, 55.5
for bs, c in bars:
    if bs + 2 <= 0: continue
    notes = CH[c]
    # pad – celé skladbě
    n = int(2.15 * SR)
    pad = sum(saw(mf(m), n, rng.random()) * 0.5 + saw(mf(m) * 1.004, n, rng.random()) * 0.5 for m in notes[:3])
    pad = lp(pad, 1400 if bs < INTRO_END or bs >= OUTRO else 2200) * env(n, 0.35, 0, sus=1.8, r=0.3)
    st = max(0, bs)
    pad = pad[int((st - bs) * SR):]
    add(pad * 0.045, st, -0.3); add(lp(pad, 900) * 0.04, st + 0.012, 0.3)
    # arpeggio (zvonky) – osminy
    for j in range(8):
        tt = bs + j * 0.25
        if tt < 0.3 or tt >= DUR - 2.5: continue
        m = notes[[0, 1, 2, 3, 2, 1, 3, 2][j]] + 12
        nn = int(0.6 * SR); s = (sine(mf(m), nn) * 0.7 + sine(mf(m) * 2.01, nn) * 0.2 + tri(mf(m), nn) * 0.15) * env(nn, 0.004, 0.18)
        g = 0.07 if (tt < INTRO_END or tt >= OUTRO) else 0.06
        add(s * g, tt, -0.45 if j % 2 else 0.45)
        add(lp(s, 3000) * g * 0.35, tt + 0.375, 0.45 if j % 2 else -0.45)  # ping-pong delay
    if INTRO_END <= bs < OUTRO:
        # basa – osminy
        root = notes[0] - 24
        for j in range(8):
            tt = bs + j * 0.25; nn = int(0.24 * SR)
            f = mf(root + (12 if j in (3, 7) else 0))
            b = lp(saw(f, nn) + 0.6 * sine(f, nn), 700) * env(nn, 0.003, 0.11)
            add(b * 0.16, tt, 0)
        # bicí
        for j in range(4):
            tt = bs + j * 0.5; nn = int(0.35 * SR); tk = np.arange(nn) / SR
            f = 45 + 95 * np.exp(-tk * 28); kick = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tk * 9)
            add(kick * 0.5, tt, 0)
            nh = int(0.05 * SR); hat = hp(rng.standard_normal(nh), 7000) * env(nh, 0.001, 0.012)
            add(hat * 0.09, tt + 0.25, 0.25)
            if j in (1, 3):
                nc = int(0.22 * SR); cl = bp(rng.standard_normal(nc), 900, 3500) * (env(nc, 0.001, 0.05) + 0.4 * env(nc, 0.012, 0.02))
                add(cl * 0.14, tt, -0.1)
        # protimelodie od Souhrnu
        if bs >= 34.5 - 0.01 and bs < 54.5:
            mel = [notes[3] + 12, None, notes[2] + 12, notes[3] + 12, None, notes[1] + 12, notes[2] + 12, None]
            for j, m in enumerate(mel):
                if m is None: continue
                nn = int(0.4 * SR); s = lp(saw(mf(m), nn) * 0.5 + saw(mf(m) * 1.006, nn) * 0.5, 3200) * env(nn, 0.01, 0.16)
                add(s * 0.05, bs + j * 0.25, 0.15)

# závěrečný akord C dur (zvonek) na 56,5 a dozvuk
for m in [60, 64, 67, 72, 76, 84]:
    nn = int(5.0 * SR); s = (sine(mf(m), nn) + 0.3 * sine(mf(m) * 2.76, nn) * np.exp(-np.arange(nn) / SR * 3)) * env(nn, 0.004, 1.6)
    add(s * 0.06, 56.5, rng.uniform(-.5, .5))

# ---------- zvukové efekty ----------
def whoosh(t, dur=0.55, up=True, g=0.22):
    nn = int(dur * SR); x = rng.standard_normal(nn); out = np.zeros(nn); seg = 256
    for i in range(0, nn, seg):
        p = i / nn; fc = (400 + 5000 * p) if up else (5400 - 5000 * p)
        out[i:i + seg] = bp(x[max(0, i - 2048):i + seg], fc * 0.7, min(fc * 1.4, 20000))[-len(out[i:i + seg]):]
    e = np.sin(np.pi * np.arange(nn) / nn) ** 2
    add(out * e * g, t - dur * 0.55, -0.6); add(out * e * g * 0.8, t - dur * 0.5, 0.6)
def ding(t, g=0.18, base=1318.5):
    for f, d in [(base, 0.0), (base * 4 / 3, 0.07)]:
        nn = int(0.9 * SR); s = (sine(f, nn) + 0.35 * sine(f * 2.4, nn)) * env(nn, 0.002, 0.25); add(s * g, t + d, 0.2)
def sparkle(t, n=10, g=0.05):
    for i in range(n):
        f = rng.uniform(2200, 5200); nn = int(0.4 * SR); add(sine(f, nn) * env(nn, 0.002, 0.08) * g, t + i * 0.07, rng.uniform(-.8, .8))
def boing(t, g=0.25):
    nn = int(0.4 * SR); tk = np.arange(nn) / SR; f = 220 + 520 * (1 - np.exp(-tk * 9)) + 30 * np.sin(2 * np.pi * 14 * tk)
    add(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(nn, 0.005, 0.13) * g, t, 0)
def stamp(t, g=0.6):
    nn = int(0.4 * SR); tk = np.arange(nn) / SR; f = 70 + 120 * np.exp(-tk * 40)
    th = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tk * 14); cl = lp(rng.standard_normal(nn), 2500) * np.exp(-tk * 60)
    add((th + 0.5 * cl) * g, t, 0)
def rise(t0, t1, g=0.12):
    nn = int((t1 - t0) * SR); x = hp(rng.standard_normal(nn), 2000); e = (np.arange(nn) / nn) ** 2.5
    add(x * e * g, t0, 0); add(saw(mf(48), nn) * 0 , t0)

sparkle(0.25, 14, 0.05); rise(2.6, 4.5, 0.10)
SWITCH = [15.0, 20.5, 25.0, 30.5, 32.5, 34.5, 38.5, 42.5, 46.5, 50.0]
for s in SWITCH: whoosh(s, 0.5, True, 0.18)
whoosh(4.15, 0.7, False, 0.22); whoosh(55.6, 0.8, True, 0.2)
for i in range(7): ding(4.35 + i * 0.22, 0.05 + 0.02 * (i == 6), 1318.5 * (1 + 0.06 * i))
ding(6.05, 0.2, 1760)
boing(8.8, 0.22)
for i in range(4): ding(11.3 + i * 0.1, 0.03, 1975 + i * 200)
stamp(40.3, 0.55); sparkle(40.35, 6, 0.04)
sparkle(46.7, 12, 0.04)  # sonar
for i in range(5): add(sine(880 * (1 + i * 0.25), int(0.3 * SR)) * env(int(0.3 * SR), 0.002, 0.08) * 0.04, 46.75 + i * 0.12)
sparkle(53.6, 16, 0.045)
sparkle(55.8, 14, 0.05)

# ---------- hlas ----------
VO = '/home/claude/spot/vo'
CUES = [('v01', 0.45), ('v02', 4.85), ('e01', 8.95), ('v03', 11.75), ('v04', 15.55), ('v05', 21.0), ('v06', 25.45),
        ('v07', 35.0), ('e02', 38.95), ('v08', 43.0), ('e03', 47.0), ('v09', 50.55), ('v10', 56.1), ('e04', 60.0)]
def readwav(p):
    with wave.open(p) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768; sr = w.getframerate()
    assert sr == SR, sr; return a
V = np.zeros(N)
for cid, t in CUES:
    a = readwav(f'{VO}/{cid}.wav'); a = a / (np.sqrt(np.mean(a[np.abs(a) > 0.01] ** 2)) + 1e-9) * 0.12
    i = int(t * SR); n = min(len(a), N - i); V[i:i + n] += a[:n]
    print(cid, f'{t:.2f}–{t + len(a) / SR:.2f}')
# ducking hudby pod hlasem
ve = np.abs(V); win = int(0.12 * SR); ve = np.convolve(ve, np.ones(win) / win, 'same'); ve = np.convolve((ve > 0.004).astype(float), np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same')
duck = 1 - 0.68 * np.clip(ve, 0, 1)
L *= duck; R *= duck
# konec: dozvuk a fade
fade = np.ones(N); fs = int(61.0 * SR); fade[fs:] = np.linspace(1, 0, N - fs) ** 1.5
L = (L * 0.8 + V * 1.7) * fade; R = (R * 0.8 + V * 1.7) * fade
pk = max(np.abs(L).max(), np.abs(R).max()); g = 0.89 / pk
st = np.stack([L * g, R * g], 1); st = np.tanh(st * 1.15) / np.tanh(1.15)
pcm = (st * 32767).astype(np.int16)
with wave.open('/home/claude/spot/mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('peak', pk, 'ok')
