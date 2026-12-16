# Sentry: hlášení neočekávaných chyb serveru

Cíl: dozvědět se o neočekávané chybě na serveru (API, stránky vykreslované na serveru, objednávky) dřív než od zákazníka, s textem chyby a výpisem volání programu (stack trace), a s maskováním osobních údajů zákazníků (e-mailů, kódů v adrese stavu objednávky) ještě před odesláním; text chyby ale zpravidla žádné osobní údaje neobsahuje. Služba **Sentry** (Functional Software, Inc.) se zapíná jen v produkci a jen na serveru. Do prohlížeče se nedostává žádný kód Sentry, neukládá nic do cookies a nemění se CSP.

## Co kam jde

| Situace                                                                             | Kam to jde                                                              |
| :---------------------------------------------------------------------------------- | :---------------------------------------------------------------------- |
| Neočekávaná (neošetřená) výjimka v API trase nebo při vykreslení stránky na serveru | Sentry: událost s textem chyby a stack trace, e-mailové upozornění      |
| Známé selhání, které web ošetří (objednávka, e-mail, newsletter, sklad)             | E-mail z webu (`reportFailure`), do Sentry se neposílá, žádné duplicity |
| Chyby v prohlížeči (košík, vyhledávání)                                             | Nikam, klientské hlášení se nepoužívá                                   |
| Výkon, nahrávání obrazovky, zpětná vazba od návštěvníků                             | Vypnuto                                                                 |

Sentry se neodesílá, dokud neplatí obojí: je nastavená proměnná `SENTRY_DSN` a prostředí je produkční (`ENV_NAME=production`). Na preview a lokálně se nic neodesílá, build ani web bez těchto proměnných fungují normálně.

## Technické poznámky

- Ve verzi 11 SDK nahrazuje `sendDefaultPii` volba `dataCollection`; v kódu je vše vypnuté.
- Integrace přidává do `<head>` stránek tři meta tagy `sentry-*` (cca 240 B na stránku, bez osobních údajů).
- Je-li nastavený `SENTRY_AUTH_TOKEN`, přibude do klientských JS souborů krátký snippet s debug ID (celkem cca 2,5 KB). Bez tokenu se klientský JS nemění.
- Selhání nahrání source maps (neplatný token, chybějící `SENTRY_ORG` nebo `SENTRY_PROJECT`) neshodí build, jen vypíše varování `[sentry] source maps upload failed` do logu buildu. Stack trace pak budou nečitelné; opravte proměnné a nasaďte znovu.

## Co se maskuje, než událost odejde

Maskování běží přímo ve webu (`src/utils/sentry/scrubEvent.ts`), takže osobní údaje opustí server už zmaskované, nezávisle na nastavení účtu:

- adresa `/objednavka/<kód>` se změní na `/objednavka/[token]` (v adrese, názvu transakce, cestách souborů ve stack trace, značkách i doplňkových datech),
- z adres se odstraní část za `?` a `#`,
- e-mailové adresy v textu chyby a v doplňkových datech se nahradí `[email]`,
- celý údaj o uživateli (včetně IP adresy) se odstraní,
- z hlaviček požadavku zůstanou jen `accept`, `content-type` a `user-agent`; cookies, `authorization`, `x-forwarded-for`, `forwarded`, `referer` a další se neposílají,
- hodnoty proměnných ve stack trace, těla požadavků, query parametry a cookies se neposílají,
- do události se kopírují jen známá bezpečná pole (zpráva, výjimky, stack trace, zmaskované tagy, doplňková data, kontexty `runtime`, `os`, `trace`, zmaskovaný mechanismus); neznámá pole se zahazují,
- záznamy z konzole (breadcrumbs) se zahazují, adresy v ostatních se maskují.

Chyby uložené v Sentry se mažou po 30 dnech (to platí pro nastavení projektu níže, viz krok 5).

## Nastavení krok za krokem

1. Otevřete <https://sentry.io> a založte účet. Při zakládání organizace zvolte **datovou oblast EU (Frankfurt)**. Oblast jde později změnit jen novou organizací, proto ji zvolte hned. Adresa přihlášení pak končí na `de.sentry.io`.
2. V organizaci vytvořte projekt: **Projects**, **Create Project**, platforma **Astro**. Název např. `knihyps`. Kroky o instalaci SDK přeskočte, kód je ve webu hotový. Zkopírujte **DSN** (Settings, Projects, váš projekt, **Client Keys (DSN)**). Adresa DSN končí na `.ingest.de.sentry.io`; pokud končí jinak, organizace není v EU.
3. V projektu otevřete **Settings, Projects, váš projekt, Security & Privacy** a zapněte:
   - **Data Scrubber** a **Use Default Scrubbers**,
   - **Prevent Storing of IP Addresses**.
     V organizaci (**Settings, Security & Privacy**) zapněte totéž (**Require Data Scrubber**, **Require Using Default Scrubbers**, **Prevent Storing of IP Addresses**). Do **Global Sensitive Fields** přidejte `email`, `token`, `cookie`.
4. Spend cap a rozpočet: **Settings, Subscription** (nebo **Billing**). U plánu Developer (zdarma) nic neplatíte, nad limit se události jen zahazují. Pokud používáte placený plán, nastavte **On-Demand Budget** a **Spend cap** na `0`, aby se nic nepřiúčtovalo.
5. Doba uchování: v **Settings, Security & Privacy** (případně v tarifu) zkontrolujte dobu uchování událostí a nastavte ji na 30 dní, tak jak ji uvádějí Zásady ochrany osobních údajů. Nejde-li to, napište to vývojáři, zásady se upraví.
6. E-mailové upozornění: v projektu **Alerts, Create Alert**, typ **Issues**, podmínka **A new issue is created** (a případně **Issue changes state from resolved to unresolved**), akce **Send a notification to Member**, váš e-mail. V **User Settings, Notifications** zkontrolujte, že e-maily o issues nemáte vypnuté.
7. Ve Vercelu (Project, **Settings, Environment Variables**) přidejte:
   - `SENTRY_DSN`: DSN z kroku 2, prostředí **Production** (na Preview ji nedávejte, odesílá se jen z produkce),
   - `SENTRY_AUTH_TOKEN` (volitelné, pro čitelné stack trace): v Sentry **Settings, Developer Settings, Organization Tokens**, **Create New Token**; ve Vercelu prostředí **Production**, zaškrtnuté jen pro build. Spolu s ním nastavte `SENTRY_ORG` (zkratka organizace z adresy) a `SENTRY_PROJECT` (zkratka projektu) a `SENTRY_URL` = `https://de.sentry.io`. Bez tokenu web funguje stejně, jen stack trace ukazují zkompilovaný kód a nenahrávají se source maps.
8. Znovu nasaďte produkci (**Deployments, Redeploy**), aby se proměnné projevily.

## Jak ověřit, že událost nic osobního neobsahuje

1. Vyvolejte chybu na produkci, nebo na preview, kde dočasně nastavíte `SENTRY_DSN` i `ENV_NAME=production` (po zkoušce proměnné odeberte). Chybu na adrese tvaru `https://DOMÉNA/objednavka/<dlouhý-kód>` domluvte s vývojářem, protože se musí vyvolat záměrně a v kódu.
2. V Sentry otevřete **Issues** a nově vzniklou chybu.
3. Zkontrolujte, že:
   - v adrese a názvu transakce je `/objednavka/[token]`, ne skutečný kód,
   - v sekci **Request** nejsou cookies ani hlavičky jako `cookie`, `x-forwarded-for`, `referer`, `authorization`,
   - v části **User** není IP adresa, e-mail ani jméno,
   - v textu chyby a v **Additional Data** není žádný e-mail (místo něj `[email]`),
   - ve stack trace nejsou hodnoty proměnných.
4. Stejnou kontrolu proveďte na prvních několika událostech po každé větší změně webu.

## Co dělat, když…

| Situace                    | Co udělat                                                                                                                       |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| Přišel e-mail ze Sentry    | Otevřete issue, přečtěte text chyby a stack trace. Podle času podrobnosti najdete v logech Vercelu (Project, **Logs**).         |
| Zahlcení jednou chybou     | Issue označte **Ignore** nebo **Resolve**. Další stejné chyby se seskupí do téhož issue.                                        |
| V Sentry se nic neobjevuje | Zkontrolujte, že `SENTRY_DSN` je nastavená pro Production a že po jejím přidání proběhl nový deploy.                            |
| V události je osobní údaj  | Zveřejnění zastavte odebráním `SENTRY_DSN` ve Vercelu, událost smažte v Sentry a nahlaste vývojáři; maskování je třeba doplnit. |

## Co zůstává na majiteli

- Založit organizaci v EU regionu a projekt (kroky 1 a 2).
- Zapnout Data Scrubber, neukládání IP a nastavit spend cap 0 (kroky 3 až 5).
- Nastavit e-mailové upozornění (krok 6).
- Vložit `SENTRY_DSN` (a volitelně `SENTRY_AUTH_TOKEN`) do Vercelu a znovu nasadit (kroky 7 a 8).
- Jednou ověřit, že událost neobsahuje token, e-mail ani IP.
