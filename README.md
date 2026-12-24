# Portmonka

Osobní appka pro sledování příjmů z provizní práce. Není to účetnictví ani fakturační systém.

Odpovídá na tři otázky:
1. Co si můžu vyfakturovat právě teď?
2. Co mi ještě přijde a kdy?
3. Kolik mi reálně přišlo za poslední týden/měsíc a od koho?

Živě: https://67myrda.github.io/Portmonka/ · ukázka bez přihlášení: https://67myrda.github.io/Portmonka/?demo=1

## Stav (23. 10. 2026) – vzhled „Portmonka 08“, fáze 2

- Tmavý technologický vzhled podle schváleného prototypu 08: Dnešní mise, Skřítek, živá časová osa, odhad 7/30/90 dní, výhled nároků, Příjem se sloupci podle zdrojů, Případy s detailem, Souhrn jako „stav vesmíru“.
- GOORN pevné částky 3 190 + 2 530 Kč, 2. část čeká na podmínku bez data.
- Domoveo 17 / 25 % z ceny bez DPH, nárok až po servisu, stav **Propadlo**, měsíční **bonus** jako samostatná splátka.
- **Úprava případu** (název, datum, poznámka, splátky včetně dat a částek), smazání případu se dvojím potvrzením.
- **Sloučená faktura:** vybrané splátky dostanou společné číslo faktury, platbu pak potvrdíš za celou fakturu najednou.
- Vrácení kroku (omylem vyfakturováno / proplaceno), obnovení propadlé splátky.
- Firestore pravidla kontrolují i obsah zápisu (`firestore.rules`) – nasazují se ručně ve Firebase konzoli.
- **Objevitel** (10. 12. 2026, v8.32): Sonar stop (deterministické detektory: průsečík, rytmus, koncentrace, čekající faktura, propad/rekord měsíce, úspěšnost Domovea, prodleva fakturace, den v týdnu, krypto dozrává, 2. části GOORN, nejlepší měsíc), karta s důkazy „Proč to vidím?“, Sedí/Nesedí, Rytmus peněz (rok jako hodiny), Hádanka dne, Album objevů. Hravý stav v `users/{uid}/config/objevy`.
- **Laboratoř** (10. 12. 2026, v8.32): Míchací stůl (realita vs. scénář na 6 měsíců, recepty, vzorky A/B/C), Mlha budoucnosti (120 možných roků, řez měsícem, šance na cíl), Zpětný lektvar (co je potřeba na měsíční cíl). Scénář nikdy nepíše do reality. Logika `js/objevitel.js`, `js/laborator.js`, scény `js/objscene.js`, `js/labscene.js`, testy `test/hravost.test.mjs`.

- **3D vrstva** (24. 12. 2026, v8.38): Skřítek vymodelovaný kódem (12 póz, kostra, výrazy, čepice na pružině), Orbit s raketou, planeta v Souhrnu, krypto Trezor (ťuk = otevře se) a baňky v Laboratoři. Nabídka ••• → „3D zapnuté“ přepíná na původní kresbu. Když WebGL nejde, zůstává původní kresba sama. Klidný režim = stojící obrázky. Čísla ani data se nemění.
- **Cesta časem ve 3D, mince, Start** (24. 12. 2026, v8.39): Cesta časem = let po světelné řece (brány = měsíce, planety = nároky s datem, tlačítko „Proletět cestu“). Každý známý coin má 3D minci, loga jsou v `img/coin/` (balíček @web3icons/core 4.1.1, MIT); neznámý coin používá logo z CoinGecko jako dřív. Ťuknutí na START v Orbitu: raketa se vrátí na rampu, proletí celou trasu a přistane na skutečné hodnotě.

## Architektura

- `index.html` – kostra stránky
- `css/app.css` – vzhled 08
- `js/core.js` – deterministické finanční jádro (stavy, pravidla zdrojů, součty, období, odhad, Skřítek). Žádný DOM, žádný Firestore.
- `js/store.js` – datová vrstva: Firestore (`portmonka-951967`) a paměťový režim `?demo=1`
- `js/app.js` – obrazovky, formuláře, akce
- `js/tri.js` – lehká část 3D: vypínač, smyčka (kreslí jen viditelné), napojení na stránku. Zbytek se stahuje až při použití.
- `js/3d/` – `kit.js` (tvary, materiály), `skritek.js` (postava), `pozy.js` (pózy a rekvizity), `jeviste.js` (jeden společný vykreslovač), `orbit3d.js`, `planeta3d.js`, `trezor3d.js`, `banka3d.js`, `cesta3d.js`, `mince3d.js`
- `js/lib/three.min.js` – three.js 0.188.0 (MIT), jen použité části; sestaveno `esbuild --bundle --minify --format=esm`
- `img/elf3d/` – stojící snímky 3D Skřítka (první zobrazení, než se 3D načte); `img/elf/` – původní kreslený Skřítek
- `test/core.test.mjs` – testy jádra: `node --test test/core.test.mjs`
- Data: `users/{uid}/cases/{caseId}/installments/{id}` + `users/{uid}/events/{id}` (auditní deník, jen přidávat)
- Hosting GitHub Pages z větve `main`, žádný build.

## Pravidla

Viz `PORTMONKA_RULES.md`. Zakázán rublový symbol a jeho grafická podoba kdekoliv v UI.

## Dokumentace

Zdroj pravdy pro produkt a techniku jsou dokumenty v Claude Projektu (`PORTMONKA_MASTER_CONTEXT.md`, `PORTMONKA_07_MASTER.md`, `PORTMONKA_TECHNICKA_SPECIFIKACE.md`, fázový plán `claude/PORTMONKA_PREVZETI_AUDIT_PLAN_2026-10-19.md`). Starší soubory `PORTMONKA_*` v tomto repu jsou historické.
