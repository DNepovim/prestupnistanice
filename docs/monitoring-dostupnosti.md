# Monitoring dostupnosti webu

Cíl: dozvědět se o výpadku webu dřív než zákazník. Externí služba **UptimeRobot** (plán Free, komerční použití je povolené) každých 5 minut otevře veřejné adresy webu a při výpadku pošle e-mail. Na webu se nic nemění, nepřibývá žádný kód ani endpoint.

Níže `https://DOMÉNA` znamená produkční adresu webu. Je to hodnota proměnné `SITE_URL` ve Vercelu (Project, Settings, Environment Variables, prostředí Production). Do monitorů ji vždy zadávejte včetně `https://`, přesně tak, jak se web otevírá v prohlížeči (s `www` nebo bez něj).

## Co se kontroluje

| Monitor             | Typ     | Adresa                     | Co hlídá                                                         |
| :------------------ | :------ | :------------------------- | :--------------------------------------------------------------- |
| Web: úvodní stránka | HTTP(s) | `https://DOMÉNA/`          | web odpovídá stavem 200                                          |
| Web: katalog knih   | HTTP(s) | `https://DOMÉNA/knihy`     | seznam knih se načítá                                            |
| Web: košík          | HTTP(s) | `https://DOMÉNA/kosik`     | stránka s objednávkou se načítá                                  |
| Web: sklad          | Keyword | `https://DOMÉNA/api/sklad` | odpověď obsahuje slovo `dostupnost`, tedy čte se sklad z Notionu |

Kromě toho se u každého monitoru hlídá platnost SSL certifikátu a domény (viz krok 6). Kontrolují se jen veřejné adresy, které neobsahují osobní údaje, proto se Zásady ochrany osobních údajů nemění.

## Ověřeno v kódu: monitor nic neblokuje

Zjištěno v repozitáři (stav k prosinci 2026):

- Rate limit (`createRateLimiter`) mají jen `POST /api/objednavka` (10 požadavků za 10 minut) a `POST /api/prihlaseni-k-odberu` (5 požadavků za 10 minut), plus omezení stránky stavu objednávky (`/objednavka/...`). Adresy `/`, `/knihy`, `/kosik` ani `/api/sklad` rate limit nemají.
- Ochrana BotID (Vercel) hlídá výhradně dva požadavky `POST`: `/api/objednavka` a `/api/prihlaseni-k-odberu` (seznam `protect` v `src/components/BotProtection.astro`, kontrola `isBotRequest` jen v těchto dvou souborech). Čtení stránek ani `GET /api/sklad` BotID neprochází.
- `middleware.ts` (Basic přihlášení) platí jen pro `/interni/...`, monitorované adresy se ho netýkají.

Monitor posílá 1 požadavek za 5 minut na každou adresu, takže ho aplikace sama neblokuje. Zbývá jen platformní ochrana Vercelu (WAF), viz krok 7.

## Hlavičky a cache

- Stránky (`/`, `/knihy`, `/kosik`) mají podle `vercel.json` `Cache-Control: public, max-age=0, s-maxage=600, stale-while-revalidate=86400`. Odpověď tedy může až 10 minut (a při chybě i déle) přijít z CDN, i když server pod ní nefunguje. Výpadek pozadí se proto na stránkách projeví se zpožděním. Úplný výpadek webu nebo domény monitor zachytí.
- `/api/sklad` posílá z kódu (`src/pages/api/sklad.ts`) `content-type: application/json`, `cache-control: public, max-age=30` a `vercel-cdn-cache-control: max-age=60, stale-while-revalidate=300`. Odpověď je cachovaná na CDN 60 sekund a dalších 300 sekund se může zobrazit zastaralá (stale-while-revalidate). **Krátký výpadek Notionu proto monitor nemusí zachytit**; to kryje e-mailový alert ze selhání, který web posílá sám (ticket #142: selhání objednávky, e-mailu, newsletteru a skladu).
- Odpověď `/api/sklad` je objekt, kde každá kniha má klíče `skladem` a `dostupnost`. Prázdná odpověď `{}` (Notion nenastaven nebo nedostupný a nic v paměti) slovo `dostupnost` neobsahuje, a monitor tedy zahlásí chybu. To je žádoucí.

## Nastavení krok za krokem

1. Otevřete <https://uptimerobot.com> a založte účet (Register for FREE). Potvrďte e-mail, zvolte plán **Free** (50 monitorů, interval 5 minut).
2. V nastavení účtu zkontrolujte e-mail pro upozornění: v pravém horním rohu **My Settings**, sekce **Alert Contacts** (nebo **Integrations & API**, název se může lišit). Přidejte adresu, kterou čtete denně i z mobilu (**Add Alert Contact**, typ **E-mail**), a potvrďte ji odkazem z e-mailu, jinak alerty nechodí.
3. Vytvořte tři HTTP monitory. Pro každý klikněte na **+ New monitor** (**Add New Monitor**) a vyplňte:
   - **Monitor Type**: `HTTP(s)`
   - **Friendly Name**: název z tabulky výše (např. `Web: úvodní stránka`)
   - **URL (or IP)**: adresa z tabulky (`https://DOMÉNA/`, `https://DOMÉNA/knihy`, `https://DOMÉNA/kosik`)
   - **Monitoring Interval**: `5 minutes`
   - **Alert Contacts To Notify**: zaškrtněte svůj e-mail z kroku 2
   - uložte tlačítkem **Create Monitor**
4. Vytvořte čtvrtý monitor pro sklad:
   - **Monitor Type**: `Keyword`
   - **Friendly Name**: `Web: sklad`
   - **URL (or IP)**: `https://DOMÉNA/api/sklad`
   - **Keyword to Monitor** (Keyword Value): `dostupnost`
   - **Alert When**: `Keyword Not Exists`
   - **Monitoring Interval**: `5 minutes`, **Alert Contacts To Notify**: váš e-mail
5. Nastavte, že alert nechodí hned po jediném selhání: u každého monitoru v **Advanced Settings** (pokud je volba v plánu Free dostupná) ponechte výchozí chování. Falešné poplachy z jednorázové chyby sítě UptimeRobot sám před odesláním ověřuje.
6. Platnost SSL a domény: u monitorů (stačí u `https://DOMÉNA/`) zapněte upozornění na vypršení certifikátu a domény, volba se v UptimeRobotu jmenuje **SSL expiry reminders** a **Domain expiry reminders** (nebo samostatný monitor typu **Domain/SSL**, podle aktuální verze rozhraní). Zvolte upozornění předem, např. 30, 14 a 7 dní, a pošlete je na stejný e-mail.
7. Pokud některý monitor hlásí `403` nebo vznikají falešné poplachy, Vercel firewall (WAF, ochrana botů) monitor blokuje. Řešení:
   1. Najděte aktuální seznam IP adres UptimeRobotu v jeho oficiální dokumentaci: <https://uptimerobot.com/help/> (hledejte „UptimeRobot IP addresses“, případně přímo stránku s IP adresami, která je v dokumentaci odkazovaná). Seznam si nepřepisujte odjinud, mění se.
   2. Ve Vercelu otevřete Project, **Firewall**, **Configure** a vytvořte pravidlo, které pro tyto IP adresy povolí průchod (**Bypass**, případně **Add Rule** s akcí `Bypass`). Přesné názvy voleb se podle plánu Vercelu liší.
   3. Uložte a publikujte změnu (**Review Changes**, **Publish**). V UptimeRobotu u monitoru zkontrolujte, že se vrátil do stavu **Up**.
8. Volitelně veřejná stavová stránka: v UptimeRobotu **Status Pages**, **Add Status Page**, vyberte monitory a uložte. Adresa bude na doméně UptimeRobotu (`stats.uptimerobot.com/...`). Vlastní doména (např. `stav.DOMÉNA`) je dostupná až v placeném plánu, ten není součástí zadání.
9. Až bude web na produkční doméně, otestujte alert: u jednoho monitoru dočasně změňte adresu na neexistující (např. `/neexistuje-test`), počkejte na e-mail o výpadku (do 10 minut), pak adresu vraťte a ověřte e-mail o obnovení.

## Jak číst výpadek

- Zelené **Up**: kontrola prošla.
- Červené **Down**: adresa neodpověděla stavem 200 (nebo chybí slovo `dostupnost`). E-mail uvádí monitor, čas a důvod (např. `HTTP 500`, `Connection timeout`, `Keyword not found`).
- Jeden monitor padá, ostatní ne: potíž je jen na dané části (nejčastěji `/api/sklad` a Notion).
- Padají všechny: nedostupný je celý web, doména nebo Vercel.
- E-mail o obnovení (**Up**) přijde sám, bez zásahu.

## Co dělat, když…

| Situace                                             | Co udělat                                                                                                                                                                       |
| :-------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Padají všechny čtyři monitory                       | Otevřete <https://www.vercel-status.com> a zkontrolujte, zda Vercel nemá incident. Pokud ano, počkejte; nic jiného nepomůže. Pokud ne, jděte na poslední deploy (viz níže).     |
| Padá jen `/api/sklad` (Keyword not found)           | Zkontrolujte <https://status.notion.com>. Zkuste adresu otevřít v prohlížeči. Pokud Notion funguje, podívejte se do logů Vercelu (viz níže); většinou jde o chybu čtení skladu. |
| Padá jen `/knihy` nebo `/kosik`                     | Otevřete stránku v prohlížeči. Pokud chyba trvá, otevřete logy Vercelu a poslední deploy.                                                                                       |
| Monitor hlásí `403`, prohlížeč stránku otevře       | Vercel firewall blokuje UptimeRobot: výjimka podle kroku 7.                                                                                                                     |
| Přišel alert z webu (ticket #142), monitory jsou Up | Selhala objednávka, e-mail, newsletter nebo čtení skladu, ale web běží. Postupujte podle textu alertu; podrobnosti hledejte v logech Vercelu.                                   |
| Výpadek začal hned po nasazení                      | Vercel, Project, **Deployments**: u předchozího funkčního deploye zvolte **Promote to Production** (rollback). Potom opravte chybu a nasaďte znovu.                             |
| Chyba není vidět ve Vercelu, doména neodpovídá      | Zkontrolujte platnost domény u registrátora a DNS záznamy (Vercel, Project, **Settings**, **Domains**).                                                                         |
| Upozornění na vypršení SSL nebo domény              | Domény prodlužte u registrátora. Certifikát obnovuje Vercel sám; pokud upozornění přetrvá, zkontrolujte **Domains** ve Vercelu.                                                 |

### Kde najít logy a poslední deploy

- Logy: Vercel, Project, **Logs** (nebo **Observability**), filtr na chyby (`Error`) a čas výpadku z e-mailu UptimeRobotu.
- Poslední deploy: Vercel, Project, **Deployments**. Porovnejte čas prvního **Down** s časem posledního deploye.
- Rollback: viz řádek „Výpadek začal hned po nasazení“ v tabulce.

## Co zůstává na majiteli

- Založit účet a čtyři monitory podle kroků 1 až 4 (až bude web na produkční doméně; do té doby lze zkoušet na preview adrese).
- Nastavit e-mail pro alerty a potvrdit ho.
- Zapnout upozornění na SSL a doménu (krok 6) a případně stavovou stránku (krok 8).
- Vytvořit výjimku ve Vercel firewallu, pokud ji monitor bude potřebovat (krok 7).
