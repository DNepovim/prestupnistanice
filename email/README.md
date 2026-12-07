# E-mailové šablony (Sender)

Vizuál „tiskový arch“: bílý arch na papírovém pozadí, ořezové značky v rozích, CMYK proužek nahoře, korektorská znaménka (¶, ↵) u nadpisů. Šablony jsou tabulkový layout s inline CSS (`<style>` jen pro mobil pod 480 px a tmavý režim), bez SVG, gridu a flexu, s písmy Georgia a Arial.

## Soubory

| Soubor                  | K čemu                                                                                                                                                                                                        |
| :---------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `arch.html`             | Společný rám: papír, arch 600 px, ořezové značky, CMYK proužek, logo, patička (identifikace odesílatele, zásady, odhlášení, řádek pro Sender). Obsahuje zástupky `[[title]]`, `[[preheader]]`, `[[content]]`. |
| `potvrzeni-odberu.html` | Obsah potvrzovacího e-mailu (řádky tabulky vkládané do rámu).                                                                                                                                                 |
| `novinka.html`          | Obsah vzoru kampaně o knize (Ben a velryby).                                                                                                                                                                  |
| `build.mjs`             | Složí rám a obsah do úplných e-mailů v `email/dist/` (`pnpm email:build`). Titulek a preheader každého e-mailu jsou v poli `emails` ve skriptu.                                                               |
| `dist/`                 | Hotové samostatné HTML bez závislostí, které se vkládá do Senderu. Generované, ale verzované.                                                                                                                 |
| `logo.svg`              | Zdroj loga: wordmark „Přestupní stanice“ se štítkem „nakladatelství“, písmo převedené na křivky (Alegreya, Montserrat Alternates), bez vlaku.                                                                 |
| `export-assets.mjs`     | Export obrázků do `public/email/` (`pnpm email:assets [slug-knihy ...]`).                                                                                                                                     |

Rám jsem zvolil jako jeden soubor, ze kterého skript generuje hotové e-maily, aby se patička a hlavička neopakovaly ručně. Po úpravě `arch.html` nebo obsahu vždy spusť `build.mjs` a změněný soubor z `dist/` znovu vlož do Senderu.

## Doména

Všechny adresy (obrázky, odkazy) používají zástupku `[[siteUrl]]`, kterou `build.mjs` nahradí konstantou `SITE_URL`. Výchozí je `https://www.knihyprestupnistanice.cz` (tak se generuje `dist/`), přepsat ji lze proměnnou `EMAIL_SITE_URL`, například pro testovací nasazení:

```
EMAIL_SITE_URL=https://redesign.knihyps.cz pnpm exec node email/build.mjs
```

Výstup s jinou doménou necommituj, `dist/` má obsahovat produkční adresy.

Prettier ignoruje `email/dist/` a `email/*.html`, aby nepřeformátoval HTML e-mailů.

## Použití v kampani

1. Spusť `pnpm email:build`.
2. Ve Senderu vytvoř kampaň, vyber editor „HTML“ (vlastní kód) a vlož celý obsah `email/dist/novinka.html`.
3. Vyplň předmět a preheader (skrytý náhledový text je i v HTML, hodnotu můžeš změnit přímo tam).
4. `{{ unsubscribe_link }}` v patičce nech beze změny: Sender ho při odeslání nahradí odkazem na odhlášení. Odkaz je v e-mailu povinný.
5. Pošli si testovací e-mail (viz Test) a teprve poté odešli.

## Použití ve workflow (potvrzení odběru)

1. Ve workflow „double opt-in“ přidej krok „Odeslat e-mail“ a vlož `email/dist/potvrzeni-odberu.html`.
2. Předmět: **Potvrďte odběr novinek z Přestupní stanice**.
3. Tlačítko vede na `https://www.knihyprestupnistanice.cz/newsletter/potvrzeno` (stránka o potvrzení). Samotné potvrzení provádí Sender: pokud workflow vyžaduje vlastní potvrzovací odkaz, nahraď v tlačítku adresu odkazem, který Sender pro potvrzení nabízí.

## Řádek „Sent with Sender“

V patičce je prázdný odstavec `<p class="sender-line"></p>`. V bezplatném plánu Sender při odeslání vloží vlastní řádek s logem sám, šablona na něj jen nechává místo. Ruční text tam nepiš.

## Vyplnění novinky

V `novinka.html` jsou hodnoty knihy Ben a velryby. Pro jinou knihu je přepiš na všech těchto místech:

| Co                      | Kde v `novinka.html`                                                                                                     |
| :---------------------- | :----------------------------------------------------------------------------------------------------------------------- |
| Řádek nad obálkou       | „Novinka · vyjde v prosinci 2026“ (z `releaseNote`)                                                                      |
| Obálka                  | `src` a `alt` obrázku `public/email/<slug>.png` (viz Obrázky), barva pozadí obrázku `background-color` = `bgColor` knihy |
| Odkazy na detail        | tři výskyty `…/knihy/ben-a-velryby` (obálka, tlačítko „Zobrazit knihu“, „Objednat knihu“)                                |
| Název                   | `<h1>`                                                                                                                   |
| Autoři                  | řádek pod názvem (`autor, ilustrace jméno`)                                                                              |
| Claim                   | první odstavec (iniciála `B` je samostatný `<span class="drop">`)                                                        |
| Anotace                 | druhý odstavec                                                                                                           |
| Barva tlačítka a odkazů | `#2f6360` (`color` knihy), v tmavém režimu `#8fd3cc` v `arch.html`; po změně barvy přepočítej kontrast (viz níže)        |
| Další knihy             | dva řádky bloku „Další knihy“, jeden název a jeden odkaz na řádek                                                        |

Titulek a preheader změň v poli `emails` v `build.mjs`.

Odkaz „Objednat knihu“ vede na detail knihy. Samostatná kotva k objednání na webu neexistuje (objednávka se spouští tlačítkem na detailu), proto odkaz míří na detail.

## Obrázky

Obrázky se načítají z domény `[[siteUrl]]` (výchozí produkce, `…/email/...`), a musí tedy být nasazené dřív, než se e-mail pošle.

- `public/email/logo.png` (tmavé písmo na světlé) a `public/email/logo-dark.png` (světlé písmo pro tmavý režim), 520 px široké při zobrazení 260 px.
- `public/email/<slug>.png`: obálka knihy, 520 px široká, z `src/content/images/books/<slug>/cover.png`.

Export: `pnpm email:assets` vyexportuje obě loga a obálku Bena. S argumenty exportuje obálky zadaných knih: `pnpm email:assets tati kachna-smrt-a-tulipan`. Logo se vykresluje z `email/logo.svg` knihovnou sharp; wordmark je ve zdroji převedený na křivky, takže nevyžaduje písma.

Logo ve tmavém režimu: v rámu jsou obrázky dva. Tmavý je ve výchozím stavu skrytý (`display:none`, `mso-hide:all`), takže Outlook a klienti bez podpory `prefers-color-scheme` ukážou světlé logo; klienti s podporou přepnou přes media query.

## Test

1. Spusť `pnpm email:build` a otevři soubor z `dist/` v prohlížeči. Obrázky se načtou z produkce až po nasazení; lokálně sestav e-mail s `EMAIL_SITE_URL=http://localhost:4321` a nech běžet dev server, který `public/email/` servíruje.
2. Zkontroluj šířku 640 px a 390 px, světlý i tmavý režim (v DevTools Rendering: „Emulate CSS prefers-color-scheme“).
3. Ve Senderu pošli testovací e-mail do Gmailu, Apple Mailu a Outlooku, zkontroluj logo, tlačítko a odkaz na odhlášení.
4. Kontrola zákazů: `grep -n "<svg\|display: *flex\|display: *grid" email/dist/*.html` nesmí nic najít.

## Kontrasty (WCAG)

Požadavek je ≥ 4,5:1.

| Prvek                              | Barva textu | Pozadí    | Poměr |
| :--------------------------------- | :---------- | :-------- | :---- |
| Text, nadpisy (světlý)             | `#000000`   | `#ffffff` | 21,00 |
| Odkazy (světlý)                    | `#2f6360`   | `#ffffff` | 6,83  |
| Tlačítko potvrzení (světlý)        | `#ffffff`   | `#2b2c80` | 11,83 |
| Tlačítko „Zobrazit knihu“ (světlý) | `#ffffff`   | `#2f6360` | 6,83  |
| Značky ¶ ↵ (světlý)                | `#6b675c`   | `#ffffff` | 5,65  |
| Text, nadpisy (tmavý)              | `#f4f1ea`   | `#1f2127` | 14,26 |
| Odkazy (tmavý)                     | `#8fd3cc`   | `#1f2127` | 9,47  |
| Tlačítko potvrzení (tmavý)         | `#10112e`   | `#c9cbff` | 11,80 |
| Tlačítko „Zobrazit knihu“ (tmavý)  | `#10112e`   | `#8fd3cc` | 10,82 |
| Značky ¶ ↵ (tmavý)                 | `#b3aea1`   | `#1f2127` | 7,27  |
| Černá buňka CMYK proužku (tmavý)   | `#8a8a8a`   | `#1f2127` | 4,66  |
| Ořezové značky (tmavý)             | `#8a867b`   | `#14151a` | 5,01  |

Velikost písma: tělo, tlačítka a odkazy „Zobrazit →“ v „Další knihy“ mají 16 px. Výjimky: eyebrow nad nadpisy (12 px, verzálky, funguje jako štítek), patička (14 px, řádek pro Sender 13 px, odkazy v patičce 14 px).

Tlačítka mají výšku 50 px (52 px na mobilu), na mobilu šířku celého sloupce a text 16 px.
