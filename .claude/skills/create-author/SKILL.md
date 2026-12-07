---
name: create-author
description: Create a new author entity (Markdown file plus portrait) in src/content/authors from sources the user provides — use when asked to add, create or register an author, translator, illustrator, editor or a collective/company that is missing from the site.
---

# Create author

Turn sources the user sends (Databáze knih, Kosmas or publisher links, pasted text, files)
into one `src/content/authors/<slug>.md` plus an optional portrait. Nothing is written
before the user approves the proposal. Never invent facts: a field without a source is
asked about or left out. It never commits (that is the `commit` skill) and edits only
files it creates.

Schema reference: the `author` collection in `src/content.config.ts`. Gap reference:
`src/utils/getAuthorGaps.ts`, image minimums: `src/utils/imageSpecs.ts`
(`AUTHOR_IMAGE_SPEC`).

## Step 1 — Collect sources and check existence

1. Take the name and every source the user gave. Fetch linked pages (WebFetch or
   `curl`) and read pasted texts and files. Ask for a source only when there is none.
2. Compute the slug `jmeno-prijmeni`: lowercase, diacritics stripped, anything that is
   not a letter or digit becomes `-`, no leading/trailing/double `-`.
3. Check existence before anything else: `ls src/content/authors` and a grep of
   `^name:` / `^surname:` for the surname. If a matching author exists (also a variant
   such as a middle name), **stop**, show the existing file and ask whether to use it
   or whether it is a different person. Never overwrite.

## Step 2 — Extract

| Field | Rule |
| :-- | :-- |
| `slug` | required, equals the file name without `.md` |
| `name` | "Jméno Příjmení" in the nominative |
| `firstname`, `surname` | required, nominative, as written in the sources |
| `firstnameSecond`, `surnameSecond` | genitive (2. pád) — propose, the user confirms |
| `firstnameSeventh`, `surnameSeventh` | instrumental (7. pád) — propose, the user confirms |
| `gender` | required, `male` or `female` |
| `birthDate`, `deathDate` | optional, ISO timestamp of midnight Prague time of that day, computed not typed: `TZ=Europe/Prague node -e "console.log(new Date('1920-05-12T00:00:00').toISOString())"` (gives `1920-05-11T23:00:00.000Z`); a year alone is not enough, ask for the full date or leave it out |
| `image` | `../images/authors/<slug>.<ext>`, optional |
| `claim` | one or two sentences that sell the author; take from the sources, shorten, do not invent |
| `showOnAboutPage`, `aboutRole` | only for the publisher's own team; `aboutRole` is a short phrase after the name ("sází, tvoří web"); ask, never guess |
| body | medailon: biography in Czech prose from the sources; links to books as Markdown links |

Pitfalls: Foreign names keep their original spelling; declension follows Czech rules
(Philippe Corentin → Philippa Corentina / Philippem Corentinem). A **collective or
company** (e.g. `tlama-design.md`) has only `slug`, `name`, `firstname`, `surname`,
`firstnameSeventh`, `surnameSeventh`, `gender` and no body, dates or image — split the
name sensibly into `firstname`/`surname`, and ask which `gender` fits the grammar.

## Step 3 — Portrait

Optional. If the user supplied a photo or a source page has one, download it to a
scratch location, check its size (`sips -g pixelWidth -g pixelHeight <file>`), and
require **at least 560 px width** (`AUTHOR_IMAGE_SPEC`); portrait orientation with the
face in the upper half is best. Smaller than that: show it anyway and say it will be
reported as a gap. Keep the original extension, target
`src/content/images/authors/<slug>.<ext>`.

## Step 4 — Propose and get approval

Show the user in one message: the target file name, the complete frontmatter, the
medailon text, the portrait (source URL, size, target path) and a list of questions for
everything missing or uncertain (2. and 7. case, dates, claim, role on the About page).
Ask for approval ("Schvaluji" / "Upravit"). Do not write before an explicit yes.

## Step 5 — Write

1. Download/copy the portrait to its target path.
2. Create `src/content/authors/<slug>.md`: frontmatter in the order of the existing
   files, an empty line after the closing `---` pair like siblings, then the body. Long
   `claim` uses a YAML folded scalar (`>-`) like existing files.
3. **Typography stays out of the data.** Do not write non-breaking spaces or `\_`
   escapes; `tp()` fixes typography at render time. Write plain text with normal spaces.

## Step 6 — Verify

1. `pnpm build` — validates the schema and image paths. Fix and re-run on error.
2. Report the gaps `getAuthorGaps` would list for the new author, using the same rules:
   - Fotka (`image`; also if narrower than 560 px)
   - Medailon (body)
   - Claim
   - Narození (`birthDate`)
   - Skloňování (`firstnameSecond` + `surnameSecond`)
   - Role na webu (`aboutRole`) — only when `showOnAboutPage` is `true` (`isApplicable`)
   Do not list gaps that do not apply.
3. Do not commit. Tell the user the files are ready for the `commit` skill.
