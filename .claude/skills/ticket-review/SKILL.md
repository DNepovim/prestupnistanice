---
name: ticket-review
description: Spustí review ticketu ve stavu review (výchozí je jediný kódový reviewer, který ověří i akceptační kritéria; produktové review jen u `review: full`), zapíše výsledky do souboru ticketu a podle nich ticket postoupí k schválení, nebo ho vrátí builderovi. Při schvalování hotové práce zajistí náhled a dotaz na uživatele.
argument-hint: "<id ticketu>"
---

# Ticket review

Review sám neděláš, spouštíš reviewera na pozadí a mezitím zůstaň k dispozici uživateli. Povolené přechody jsou v tabulce v `CLAUDE.md`.

**Výchozí je jediný reviewer** `ticket-code-reviewer` (u plného ticketu stejně jako u `size: small`): do jeho promptu přidej pokyn „ověř v diffu také každé akceptační kritérium zadání a nesplněné uveď jako blocker“, do `## Review` zapiš jen blok `· kód` a k `accept` stačí jeho `pass`. Produktový reviewer `ticket-product-reviewer` se spouští jen u ticketu s `review: full` ve frontmatteru (nová stránka, nejasné zadání, velká změna); pak platí kroky níže pro oba. V dalších kolech reviewer ověřuje jen své předchozí připomínky: pokračuj stejným agentem přes SendMessage (ne nový agent). Do `## Review` zapisuj jen verdikt, seznam blockerů a stručné drobnosti, ne celou odpověď doslova.

**U `size: small`** (`CLAUDE.md`, „Drobné úpravy“) spusť v kroku 2 jen `ticket-code-reviewer`, do jeho promptu přidej pokyn „ověř v diffu také každé akceptační kritérium zadání a nesplněné uveď jako blocker“ (agent beze změny), do `## Review` zapiš jen blok `· kód` a k `accept` stačí jeho `pass`. Review se po `changes` neopakuje: opravu zkontroluj sám v diffu a zapiš `### Kolo N · kód · pass` s poznámkou „zkontrolováno hlavním chatem v diffu“ (druhé review jen při větší změně, než bylo zamýšleno); pravidlo o třetím vráceném kole (krok 4) platí dál. Schválení hotové práce (krok 5) zůstává. Eskalace viz „Drobné úpravy“ v `CLAUDE.md`.

1. Přečti `.claude/tickets/<id>.md`. Ticket musí být ve stavu `review`; `round:` je číslo aktuálního kola N.
2. Spusť subagenty (u `review: full` oba v jedné zprávě, jinak jen kódového), každého s `description` začínajícím `#<id> `:
   - `ticket-product-reviewer` (produktové review),
   - `ticket-code-reviewer` (review kódu).
   Do promptu každého dej **jen**: id a název, zadání doslova (`## Kontext`), `branch`, `worktree` a základní větev (hlavní větev projektu podle `CLAUDE.md`, jinak `origin/main`), a ve druhém a dalším kole **jeho vlastní** připomínky z předchozího kola doslova (blok `### Kolo N-1 · produkt` / `· kód` z `## Review`; u produktového reviewera i blok `· uživatel` z posledního vrácení) s pokynem ověřit u každé, zda je vyřešená. Nepředávej builderovo shrnutí, `## Poznámka`, připomínky druhého reviewera ani svůj názor. Každý agent musí mít izolovaný kontext.
3. Až se oba vrátí, připiš do `## Review` ticketu (sekci vytvoř, chybí-li; nové bloky na konec) pro každého blok:

   ```
   ### Kolo N · produkt · pass
   
   <verdikt, blockery a stručné drobnosti, ne celá odpověď>
   ```
   (`produkt` / `kód`, verdikt `pass` / `changes` přesně podle jeho VERDIKTU, N = `round`). Pak změň `status:`:
   - všechny spuštěné `pass` → `accept`,
   - aspoň jedno `changes` → `building` (`round` se nemění, zvýší se až při příštím přechodu na `review`).
4. Při `building` pokračuj skillem `ticket-build` (opravné kolo; builder dostane připomínky z obou reviewů). Po třetím kole, které se stále vrací (`round` ≥ 3 a opět `changes`), zastav, nastav `blocked: true`, důvod do `## Poznámka` a nech rozhodnout uživatele.
5. Při `accept`:
   1. U změny, kterou uživatel posuzuje očima (vzhled, barvy, komponenta, stránka), nejdřív **rozjeď náhled**: ve worktree ticketu už jsou nainstalované závislosti od buildera (nikdy nesymlinkuj `node_modules` z hlavního checkoutu; chybí-li, `pnpm install` přímo ve worktree), zkopíruj gitignorované soubory potřebné ke spuštění (např. `.env`) z hlavního checkoutu (necommituj), spusť na pozadí `scripts/preview-ticket.sh <id> <worktree>` (doinstaluje, zkopíruje `.env`, najde volný port, ověří 200 a vypíše adresu a pid; zastaví se `scripts/preview-stop.sh <worktree>`) a ověř, že stránka obsahuje změnu. Text `## Náhled` může připravit builder ve výstupu.
   2. **Zapiš do ticketu sekci `## Náhled`** (povinná, bez ní se dál nejde): **kde to uživatel najde** (konkrétní adresy, soubory) a **jak to má otestovat** (číslované kroky, co má vidět). U změny bez vizuálu napiš, který soubor nebo diff si má otevřít a co v něm hledat.
   3. Shrň uživateli hotovou práci: co ticket dělá, kolik kol review proběhlo, výsledek reviewera (u `review: full` obou) (drobnosti uveď), `git log --oneline <základní větev>..<větev>` s commit zprávami a výsledek kontrol, a znovu obsah `## Náhled` (adresa a kroky).
   4. **Výslovně napiš, že se schvaluje HOTOVÁ IMPLEMENTACE ticketu #<id> „<název>“** (ne zadání a ne design) a že se po schválení pošle do cílové větve včetně uvedených commit zpráv. Zeptej se (`AskUserQuestion` s volbami „Schvaluji“ / „Upravit“, nebo prostý text) a **počkej na odpověď**. Za uživatele ji neschvaluj.
   5. Odpověď „schvaluji“: změň `status:` na `shipping`. Vrácení s komentářem: připiš blok `### Kolo N · uživatel · changes` s komentářem doslova do `## Review`, změň `status:` na `building` a pokračuj `ticket-build`.
   6. Po schválení nebo vrácení zastav náhledový server (`scripts/preview-stop.sh <worktree>`), než se worktree uklidí.
