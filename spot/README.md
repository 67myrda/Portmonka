# Spot Portmonky (video z dema)

62 s, 1080×1920, natočeno z `?demo=1` ve virtuálním čase (každý snímek = posun hodin o 1/30 s, takže animace jsou plynulé i na pomalém stroji).

## Soubory
- `shim.js` – virtuální čas (performance.now, Date, timery, rAF, CSS animace) pro natáčení
- `overlay.js` – titulky, úvod a závěr se Skřítkem (vkládá se do stránky jen při natáčení, appku nemění)
- `film.py` – scénář (časy, přepínání záložek, posuny, titulky) a natáčení po scénách do `scenes/*.mp4`
- `music.py` – syntetizovaná hudba 120 BPM, zvukové efekty, vložení hlasu a ztišení hudby pod hlasem → `mix.wav`
- `hlas.txt` – texty hlasu (`N` = vypravěč, `E` = Skřítek)

## Přetočení
1. `python3 -m http.server 8765` v kořeni repa
2. písma: `npm i @fontsource/unbounded @fontsource/manrope @fontsource/jetbrains-mono` (cesta v `common.py`)
3. hlas: `apt install espeak-ng mbrola mbrola-cz2`; vypravěč `espeak-ng -v mb-cz2 -s 148 -p 42`, Skřítek `-s 165 -p 80` + zvýšení `asetrate=16000*1.32,atempo=0.86`
4. `python3 film.py full` → `python3 music.py` → spojit scény (`concat`, `-c copy`) a přidat zvuk (`-c:v copy`, `loudnorm=I=-15`)

Cesty v souborech jsou z pracovního prostředí Clauda (`/home/claude/...`) – při přesunu upravit.
