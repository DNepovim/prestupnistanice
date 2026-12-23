---
name: ticket-ship
description: Pošle schválenou hotovou práci ticketu do hlavní větve projektu (dočasně feat/book-detail-print-design, jinak rovnou do main, bez MR) a uklidí worktree. Použij u ticketu ve stavu shipping. Nezaměňovat se skillem ship (commit + PR/push).
argument-hint: "<id ticketu>"
---

# Ticket ship

Ticket `.claude/tickets/<id>.md` musí být `shipping`, tedy hotová práce je schválená uživatelem v chatu. Jinak stůj. (Skill `ship` projektu je jiná věc: commituje a otvírá PR; tady se posouvá už hotová větev ticketu bez MR.)

Nejdřív zastav případný náhledový server ve worktree ticketu: `scripts/preview-stop.sh <worktree>`. Ship dělá skript, ne subagent: spusť na pozadí přes Bash `scripts/ship-ticket.sh <id> <branch> <worktree>` (rebase na základní větev, `pnpm install`, `astro sync`, `pnpm check`, build, e2e a a11y s `E2E_PORT`, `git merge --ff-only` v hlavním checkoutu jen je-li čistý, až potom úklid; nikdy nepushuje; na terminál max 15 řádků, podrobnosti v logu `$TMPDIR/ship-ticket/ticket-<id>.log`; `--dry-run` jen vypíše kroky). Základní větev je konstanta `BASE_BRANCH` na začátku skriptu, při změně pravidla v `CLAUDE.md` ji změň také tam. Exit 0 znamená hotovo, hash z posledního řádku výstupu. Při exit 3 (konflikt rebase) a jen tehdy použij subagenta `ticket-shipper` (model haiku) na pozadí s `description` začínajícím `#<id> `, který konflikt vyřeší; potom skript spusť znovu. Při jiném nenulovém kódu (selhání kontrol) nic neuklízí; postup viz níže. Pokyny pro shippera, dej mu jen: id a název ticketu, `branch` a `worktree` z ticketu, základní větev a cíl shipu (default `origin/main` a push do `main`; podle pravidla v `CLAUDE.md` je dočasně základem i cílem lokální větev bez remote `feat/book-detail-print-design`, která se posune fast-forwardem, bez pushe) a upozornění, že commit zprávy už uživatel odsouhlasil při schválení. Mezitím zůstaň k dispozici uživateli.

Až skript (případně agent) skončí:
- Je-li práce v cíli a uklizeno, změň `status:` na `done` a do `## Poznámka` napiš hash commitu z jeho odpovědi.
- Hlásí-li konflikt při rebase nebo selhání kontrol, změň `status:` na `building`, jeho výpis napiš do `## Poznámka` a řekni to uživateli.
