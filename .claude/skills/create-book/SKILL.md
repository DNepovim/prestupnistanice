---
name: create-book
description: Create a new book entity (Markdown file, cover and other images, missing authors) in src/content/books from sources the user provides — use when asked to add, create or register a new book or an upcoming title.
---

# Create book

Turn sources the user sends (Kosmas, Databáze knih, publisher page links, pasted texts,
files) into `src/content/books/<slug>.md`, its image folder and, where needed, new
author entities. Nothing is written before the user approves the proposal. Never invent
facts: a missing value is asked about or left out. It never commits (that is the
`commit` skill) and edits only files it creates.

Schema reference: the `book` collection in `src/content.config.ts`. Gap reference:
`src/utils/getBookGaps.ts`. Image minimums: `BOOK_IMAGE_SPECS` in
`src/utils/imageSpecs.ts`.

## Step 1 — Collect sources

1. Take every source the user gave. Fetch linked pages (WebFetch or `curl`), read pasted
   texts and files. Ask for a source only when there is none; Kosmas and Databáze knih
   pages usually hold title, original title, year, pages, size, ISBN, price, annotation,
   authors and the cover.
2. Compute the slug as `slugify(title)`: lowercase, diacritics stripped, every run of
   non-alphanumerics becomes one `-`, no leading/trailing `-`. The file is
   `src/content/books/<slug>.md` and the `slug` field is identical.
3. **Collision check:** `ls src/content/books` and grep `^slug:`/`^title:`. If the slug
   or the title already exists, **stop and ask** the user (different edition? rename
   the slug?). Never overwrite or edit an existing book.

## Step 2 — Extract

| Field | Rule |
| :-- | :-- |
| `slug`, `title` | required; `title` as printed on the cover, nominative |
| `originalName` | original-language title, only for translations |
| `date` | required number, publication year |
| `releaseNote` | only if the sources state something (e.g. reprint) |
| `order` | required: highest `order` in `src/content/books/*.md` plus 1 (`grep -h '^order:' src/content/books/*.md`) |
| `category` | required, one of `forKids`, `philosophy`, `novel`, `poetry`, derived from the annotation; if two fit, propose one and say why |
| `pagesCount`, `width`, `height` | numbers, size in mm (width × height as on the book page) |
| `paper`, `font` | only when a source states them |
| `isbn` | string with hyphens as printed, e.g. `978-80-907627-7-0` |
| `kosmasUrl`, `databazeknihUrl` | the real URLs of the book pages |
| `price` | positive number in CZK, list price |
| `isUpcoming` | `true` for a title not yet released; then price and Kosmas are optional |
| `carouselOrder` | only on request (a positive number puts the book into the homepage carousel, smaller = earlier; remove the field to take it out; the homepage carousel needs a 3550 × 1420 banner) |
| `claim` | one or two sentences to sell the book, from the sources, not invented |
| `color`, `bgColor` | hex strings, see Step 4 |
| `funding*` | **only on the user's explicit request**: `fundingGoal`, `fundingRaised` (default 0), `fundingDeadline` (ISO date), `fundingUse` (list) |
| body | the annotation in Czech Markdown, see "Authors" below |

### Authors

Every credit is an object in `authors[]`:

```yaml
authors:
  - author: src/content/authors/philippe-corentin.md
    slug: philippe-corentin
    isMain: true
    role:
      - author
```

- `author` is the file path `src/content/authors/<name>.md`, `slug` is the file name
  without `.md` (it is the reference id).
- `role` is a list from `author`, `translate`, `editor`, `supereditor`, `illustration`,
  `cover`, `typesetting`, `reviewer`, `corrector`, `consultation`.
- `isMain: true` for the people on the cover (authors, main illustrators).
- `col` is a string describing a collective behind one credit (e.g. students of a
  course); the credited author entry stays a single person or group.
- Check each person with `ls src/content/authors`. Missing ones are created with the
  `create-author` skill **after** the user approves this proposal (one author at a
  time, each with its own approval), before the book file is written.

In the annotation, mention authors as links in the **genitive (2. pád)**:
`[Jméno Příjmení ve 2. pádu](/autori/<slug>)`, e.g.
`[Philippa Corentina](/autori/philippe-corentin)`. The author's declension is in their
file (`firstnameSecond`, `surnameSecond`) or proposed by the `create-author` skill. Do
not hardcode other URLs by hand beyond this.

## Step 3 — Images

Target folder: `src/content/images/books/<slug>/` with fixed file names. Download or
copy files to a scratch location first and measure them
(`sips -g pixelWidth -g pixelHeight <file>`).

| File | Frontmatter | Minimum (`imageSpecs.ts`) |
| :-- | :-- | :-- |
| `cover.<ext>` | `coverImage` | 560 px wide, whole cover, no cropping |
| `thumb.jpg` | `cover` | 520 px wide, portrait photo of the book |
| `wide.jpg` | `coverTop` | 2400 × 960 px (promoted: 3550 × 1420), ratio 5 : 2 |
| `gallery/` | none (read from the folder) | each 2000 × 680 px, only released books |
| `src/content/samples/<slug>/` (outside `images/`) | `samplePages[]` (paths as strings, not imported as assets, so the originals stay out of `/_astro/`) | each 1100 px wide, equal size |

- The schema needs **a cover or a book photo**; with neither, the build fails ("Kniha
  potřebuje obálku nebo fotku knihy"). Usually the retail cover from Kosmas/Databáze
  knih is `cover.*`; if only a photo exists, use it as `thumb.jpg` (`cover`).
- Keep the original extension of `cover.*`; `thumb.jpg` and `wide.jpg` are JPEG.
- Always create `gallery/.gitkeep` (empty) so the folder exists.
- Preview pages are named `<slug>_<n>.png` in reading order and listed in `samplePages`
  in that order; set `sampleStartsWithSpread: true` only if the user says so.
- Below the minimum: still show it, flag it, and list it as a gap after writing. Never
  upscale or invent images.

## Step 4 — Colours

If a cover is available, propose **two variants** of `color` (text/accents) and
`bgColor` (page background), sampled from the cover (dominant and accent colours; e.g.
via `sips`, or `sharp` in a one-off `node` script run in the scratch directory, not in
the repo). Show each pair as hex plus a short description (what it looks like, how it
contrasts), and let the user choose or give their own. Without a cover, leave both out.

## Step 5 — Propose and get approval

Show the user in one message:

- file name and slug (slug approved explicitly), `order`, `category` with the reason,
- complete frontmatter and the annotation,
- the author list with which authors exist and which will be created,
- each image (source, size, target path, too-small warnings),
- the two colour variants,
- a list of questions for everything missing (paper, font, price, size, claim, roles of
  translators and editors, `isUpcoming`).

Ask for approval ("Schvaluji" / "Upravit"). Do not write anything before an explicit yes.

## Step 6 — Write

1. Run `create-author` for each missing author, in order.
2. Create the image folder, copy/download images under the fixed names, add the two
   `.gitkeep` files.
3. Create `src/content/books/<slug>.md`: frontmatter order like existing files
   (`slug`, `title`, `date`, `order`, size/ISBN/URL/price fields, `authors`, image
   fields as `../images/books/<slug>/<file>`, `category`, flags, `color`, `bgColor`,
   `claim`), then the annotation.
4. **Typography stays out of the data.** No non-breaking spaces, no `\_` escapes in
   `claim` or body: `tp()` fixes typography at render time. Write plain text with
   normal spaces.

## Step 7 — Verify

1. `pnpm build` — validates the schema and image paths. Fix and re-run on error.
2. Report the gaps `getBookGaps` would list for the new book, by the same rules:
   images — Obálka (`coverImage`, 560 px), Náhled (`thumb`, 520 px), Široký banner
   (`coverTop`), Ukázka (`samplePages`, 1100 px), Galerie (only if released);
   metadata — Anotace (body), Claim, Barvy (both colours), Stránky, Rozměry (width and
   height), Papír, Písmo, ISBN, Cena and Kosmas (only if released). Omit gaps that do
   not apply (`isApplicable` false: gallery, price and Kosmas for `isUpcoming: true`;
   Náhled when the cover is already the only image and there is no banner).
3. Do not commit. Tell the user the files are ready for the `commit` skill.
