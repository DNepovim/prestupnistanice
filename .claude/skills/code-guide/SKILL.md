---
name: code-guide
description: Coding style and conventions for the knihyps Astro site — TypeScript, Astro components, Svelte islands, Tailwind 4 and brand theming, content collections, value maps, conditionals, and Czech typography. Consult when writing or reviewing code.
---

# Code Guide

Style and pattern reference for the knihyps codebase. Consult before writing or
reviewing any code.

---

## Reuse and consistency

The site's value is that every page feels like one publication. Before writing
any markup, look for what already exists — and keep each pattern implemented
exactly once.

1. **Search first.** List `src/components/` and grep for the pattern you are
   about to build (a link style, a bar, a mark, an author name, a thumbnail).
   Check the table below, then `design-guide` for the visual rule.
2. **Reuse as-is** when a component fits. Pass `class` for layout (margins,
   grid placement), never to restyle its internals.
3. **Extend, don't fork.** If a component almost fits, add a prop or a variant
   to it (see `tone` on `ArrowLink`) so every call site benefits, instead of
   copying its markup next to a new one.
4. **One implementation per pattern.** If you find the same pattern built twice
   (inline copy of an arrow link, a second crop-mark snippet, a hand-rolled
   author hover), move it into the shared component and replace the copies in
   the same change, or at least say so in your reply.
5. **Changing a pattern means changing all of it.** When a hover, spacing or
   link behaviour is adjusted, grep every usage and update them together; the
   same interaction must behave the same on the homepage, listings and detail
   pages.
6. **Delete what you orphan.** A component left without callers fails `knip`;
   remove it.

| Need                                                                                                                            | Use                                                                 |
| :------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------ |
| Call-to-action link with the arrow that stretches over the text on hover ("Více o knize", "všechny knihy")                      | `ArrowLink` (`tone="first" \| "second" \| "current"`)               |
| Author name with the floating portrait on hover                                                                                 | `FloatingImage` (Svelte, `client:visible`) wrapping the author link |
| Crop marks around an image                                                                                                      | `CropMarks`                                                         |
| Colour bar / CMYK strip                                                                                                         | `ColorBar`, `CmykBar`                                               |
| Per-book palette for a subtree                                                                                                  | `Theme`                                                             |
| Print sheet with marks and cut lines                                                                                            | `PrintSheet`                                                        |
| Circular author portrait                                                                                                        | `Portrait`                                                          |
| Credits list with roles                                                                                                         | `BookCrew`, `AuthorSmall`                                           |
| Index row of books (number, title, authors, price)                                                                              | `BooksIndex`                                                        |
| A book as a list item (book list, homepage, upcoming): own print sheet with cover, title, authors, claim, buy block, colour bar | `BookSheet` (`edge` from `getSheetEdge(index, total)`)              |
| Markdown / typography                                                                                                           | `Markdown`, `tp()`                                                  |

When you add a component that other pages could reasonably want, add it to this
table.

### Interactive rows

A row that is clickable as a whole while holding other links (authors, "more")
uses one stretched primary action (`after:absolute after:inset-0` on the
title's `<a>` / `<button>`, row `relative`) and lifts secondary links with
`relative z-10`. A secondary container that is wider than its links gets
`pointer-events-none`, with `pointer-events-auto` on the links, so the empty
area still hits the stretched action. Never nest one interactive element inside
another.

---

## Comments

**Write no comments, in any language.** No `//`, no `/* */`, no JSDoc, no
`TODO`/`FIXME`. Prefer clear names and structure instead. If a tool or template
generates comments, remove them before saving. Never add `eslint-disable`
comments — fix the code, or prefix a genuinely-unused binding with `_`.

The only exception is a legally-required license header that already exists.

---

## TypeScript

- Write functional, immutable TypeScript code
- Do not use `any`
- Do not use type assertions (`as`) — model the types correctly instead
- Do not use non-null assertions (`!`) — `noUncheckedIndexedAccess` is on; guard or use `??`
- Prefer `const` over `let`; avoid mutation
- Avoid `for` / `for...of` / `for...in`; use `.map`, `.filter`, `.reduce`, `.flatMap`
- Prefer early returns over nested conditionals
- Use `type` for all type definitions (not `interface`) — lint-enforced
- Use the `type` keyword on import-only lines: `import type { Foo } from '...'`
- Named exports only; avoid default exports
- Always use the `@/` path alias — parent-relative `../` imports are lint-banned
  (sibling `./` imports are fine)

---

## Astro components

- Declare `type Props` and destructure from `Astro.props`
- Accept `class?: string`, alias it (`class: className`), and compose with
  `class:list={[className, '...']}`
- Prefer semantic HTML; avoid inline `style` attributes (the exception is
  injecting computed CSS custom properties, as `Theme.astro` does)
- Fetch content in the frontmatter with `astro:content` APIs
  (`getCollection`, `getEntry`, `getEntries`) — never read files directly
- Optimise images with `astro:assets` (`<Image>`, or `getImage` when you need
  the raw result, e.g. for the search index)

```astro
---
type Props = {
  slug: string
  class?: string
}

const { slug, class: className } = Astro.props
---

<article class:list={[className, 'flex flex-col gap-4']}>
  <slot />
</article>
```

---

## Svelte islands

- Always `<script lang="ts">`
- Keep islands small — they are the only client-side JS on the page
- Mount with `client:idle` or `client:visible`; use `client:load` only when the
  component must be interactive before first paint
- Precompute as much as possible at build time in the parent `.astro` file and
  pass it in as props (see `Header.astro` building the whole search index)
- Use reactive statements (`$:`) rather than manual re-render plumbing
- Compose conditional classes with an array: `class={['base', cond && 'extra']}`.
  There is no `cn` helper in this repo — don't import one.

---

## Styling (Tailwind 4)

- **Class names must be complete literals in the source.** Tailwind only
  generates utilities it can read; `` `hover:${TINT}` `` or `bg-${name}-500`
  produce no CSS. Write every variant out in full (for repeated long strings,
  repeat them or move the variant logic into CSS variables).

Tailwind utilities only — no ad-hoc CSS files, no inline `style` for anything
Tailwind can express. Custom utilities, keyframes, and font tokens live in
`src/styles/global.css` via `@utility` / `@theme`.

- Fonts: `font-head` (Alegreya), `font-display` (montserrat), `font-alt`
  (montserrat-alternates), `font-liga` (ligatures + oldstyle numerals)
- Custom utilities: `text-stroke-*`, `text-outline-*`, `animate-width-expand`,
  `animate-rotate-on-load`, `animate-small-rotate-on-load`,
  `animate-opacity-on-load`, `animate-slide-on-load`
- Breakpoint `xs` (30rem) is custom; the codebase uses `min-sm:` / `max-sm:`
  range variants heavily

### Brand colours — never hardcode hex

Colours are derived per book. `getColorScale` (`src/utils/geColorScale.ts`)
expands one hex into a 50–950 scale; `Layout.astro` maps it onto
`--color-brand-first-*` / `--color-brand-second-*`. Always use the token
utilities — `bg-brand-first-500`, `bg-brand-second-50`, etc. Text stays black
(see "Accessibility"); brand colours as text only at 4.5:1 or better.

To render a subtree in a _different_ book's palette, wrap it in
`components/Theme.astro` with that book's `color` / `bgColor`. Do not inline
custom properties yourself.

```astro
<!-- ❌ raw hex -->
<div class="bg-[#434991]">
  <!-- ✅ brand token -->
  <div class="bg-brand-first-500 text-white">
    <!-- ✅ per-book palette for a subtree -->
    <Theme firstColor={book.color ?? undefined} secondColor={book.bgColor ?? undefined}>
      <BookSheet book={book} edge="only" />
    </Theme>
  </div>
</div>
```

---

## Content and routing

- Content lives in `src/content/{books,authors,pages}` as markdown. Its shape is
  defined by the Zod schemas in `src/content.config.ts`. Adding or renaming a
  field means updating the schema.
- Look entries up by the frontmatter `data.slug`, not by `entry.id` — the slug is
  `slugify(title)` and is what every route and cross-reference
  uses. `book.authors[].slug` is an Astro `reference('author')`; its `.id` is the
  author's filename.
- Build every URL with the `routes` helpers in `src/routes.ts`. Never hardcode
  `/knihy` or `/autori`.
- Adding a category means updating `CATEGORIES`, `categoriesSlugToKey`,
  `categoryKeys` in `src/routes.ts` plus the enums in both schemas.
- Read env through `astro:env/client` / `astro:env/server` as declared in
  `env.config.ts` — never `process.env` in app code.

---

## Czech typography

- Run user-authored strings through `tp()` (`src/utils/tp.ts`, wraps typopo's
  `fixTypos(s, 'cs')`) before rendering — titles, claims, markdown text
- Render markdown with `components/Markdown.astro`; its `marked` renderer already
  applies `tp()` and the right Tailwind classes per node. Change markdown styling
  there, not with global CSS
- Add `hyphens-auto` (with `break-words`) to long-form prose; native hyphenation uses the `lang` of `<html>`
- All user-facing copy is Czech

---

## Value maps

Do not use `if`/ternary chains or `switch` to select a value from a known set.
Use a module-level constant map instead:

```ts
// ❌ Breaks silently when a new category is added
const label =
  category === 'forKids' ? 'pro děti' : category === 'poetry' ? 'pro poéty' : ''

// ✅ Exhaustiveness enforced by the type
const CATEGORY_LABELS = {
  forKids: 'pro děti',
  philosophy: 'pro filosofy',
  novel: 'pro romantiky',
  poetry: 'pro poéty',
} as const satisfies Record<CategoryKey, string>

const label = CATEGORY_LABELS[category]
```

Always use `as const satisfies Record<KnownUnion, Value>` — `as const` preserves
literal types, `satisfies` enforces exhaustiveness at compile time. Never use
`Partial<Record<string, ...>>` — it silently accepts unknown keys and defeats the
exhaustiveness check.

`CATEGORIES` in `src/routes.ts` and `rolesMap` in `src/utils/rolesMap.ts` are the
existing examples — extend them rather than branching alongside them.

Use `switch` only for executing side effects per variant, never for computing a value.

---

## Conditionals

Use `if` only for guards and genuinely boolean checks (`if (!entry)`,
`if (isUpcoming)`). For variant selection, use a value map (see above).

---

## Type narrowing

Use type guards from `narrowland` instead of manual comparisons. Import
individual guards:

```ts
import { isDefined, isNonEmptyArray, isNotNull, isOneOf } from 'narrowland'
```

| Pattern to replace         | narrowland equivalent     |
| -------------------------- | ------------------------- |
| `a === 'x' \|\| a === 'y'` | `isOneOf(a, ['x', 'y'])`  |
| `a !== 'x' && a !== 'y'`   | `!isOneOf(a, ['x', 'y'])` |
| `arr.length > 0`           | `isNonEmptyArray(arr)`    |
| `arr.length === 0`         | `isEmptyArray(arr)`       |
| `value !== null`           | `isNotNull(value)`        |
| `value !== undefined`      | `isDefined(value)`        |

`isOneOf` also narrows the type, which is how `knihy/[...slug].astro`
distinguishes a category slug from a book slug — follow that pattern.

Single comparisons that aren't about membership (`if (book.isUpcoming)`, a lone
`!== null`) are fine as-is — reach for narrowland when it replaces a multi-part
check or adds semantic clarity.

---

## Accessibility

- ESLint runs `jsx-a11y-strict` on `.astro` — it will fail the build, not warn
- Use appropriate `aria-*` attributes on interactive UI (tooltips, modals, menus)
- Ensure keyboard interaction for dialogs and menus; manage focus deliberately
  (see `SearchModal.svelte` for the established pattern)
- Accessibility is mandatory: WCAG AA contrast (4.5:1 for text, 3:1 for large
  text and UI parts), visible `focus-visible`, keyboard operation,
  `motion-reduce:` on every animation, semantic HTML with meaningful ARIA,
  adequate touch targets, meaning never by colour alone
- Text is black (`text-black`) on white/paper and **all headings are black**.
  Do not use shades of grey for text (no `text-gray-*`, no opacity or alpha on
  informative text); grey only for decoration without information (lines, crop
  marks, borders). Book colours go on backgrounds and accents only where
  contrast holds, with black or white text chosen by contrast
- Every interaction must trigger an immediate visual response; when data is being
  awaited, show it (loading state such as `aria-busy` with a dimmed region), and
  prefetch on hover/focus/touch to shorten the wait

---

## Checks

After every task run the **`check`** skill (lint, Prettier, types, Knip) and fix
all errors. The only tests are the Playwright e2e and axe specs in `e2e/` (see `check`); there
are no unit tests, so do not add any.
