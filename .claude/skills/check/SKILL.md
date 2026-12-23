---
name: check
description: Run the full static-check suite for the knihyps site — ESLint, Prettier, TypeScript, and Knip — and fix any failures. Use when asked to check, verify, or QA the code (e.g. "run the checks", "is it clean?", before committing/deploying).
---

# Static checks (knihyps)

Run all four checks, then fix everything until they pass clean. The combined
command is `pnpm check` (fails fast); when something fails, run the checks
individually so you see every problem, fix them, and re-run.

## The four checks

Run each from the repo root:

| Check     | Command             | Auto-fix           |
| --------- | ------------------- | ------------------ |
| Lint      | `pnpm lint:check`   | `pnpm lint:fix`    |
| Format    | `pnpm format:check` | `pnpm format:write` |
| Types     | `pnpm typecheck`    | manual             |
| Dead code | `pnpm knip`         | manual             |

Or all at once: `pnpm check`.

CI (`.github/workflows/ci.yml`) runs exactly these commands, so a green local run means a green CI check.

`format:check` and `format:write` share a glob (`**/*.{ts,tsx,js,cjs,json,svg}`),
so anything the check flags, the write fixes. Generated and vendored output is
excluded via `.prettierignore` (`public`, `dist`, `.astro`, `.vercel`).

`.astro` and `.svelte` files are **not** in the Prettier globs — they are linted
but not format-checked. The plugins are installed, so if you want to format one
you touched, do it explicitly:
`pnpm exec prettier --write 'src/**/*.{astro,svelte}'`. Six components currently
have drift, so don't run that repo-wide unless you intend that diff.

## E2E and accessibility (not part of `pnpm check`)

Playwright runs separately, over the production build (CI: `.github/workflows/e2e.yml`):

```
pnpm e2e:install            # once, installs chromium-headless-shell
pnpm build && pnpm a11y     # axe scan of every page and interactive state, 1280 and 390 px
pnpm build && pnpm test:e2e # e2e scenarios with mocked API
```

Port is read from `E2E_PORT` (default 4540). Set it to a free port instead of editing `e2e/serve.ts`, `playwright.config.ts` or `e2e/mocks.ts`: `E2E_PORT=45871 pnpm test:e2e --workers=1`. With `E2E_PORT` set an existing server is never reused, so a foreign server on 4540 cannot be measured by mistake.

`pnpm a11y` fails on any `serious`/`critical` finding missing from `e2e/a11y-baseline.json`, and on a baseline entry that no longer occurs (remove it with `pnpm a11y:baseline`). `moderate`/`minor` findings are only printed. Fix the cause rather than growing the baseline.

## How to fix

1. **Prettier** — run `pnpm format:write`; it rewrites to the configured style
   (no semicolons, single quotes, width 90, sorted import groups). Never
   hand-format.
2. **ESLint** — run `pnpm lint:fix` for the auto-fixable rules, then hand-fix
   the rest. Config is `eslint.config.js` (`strictTypeChecked` +
   `stylisticTypeChecked` + sonarjs + astro + svelte + jsx-a11y-strict).
   - Use the `@/` alias — parent-relative (`../`) imports are banned; sibling
     `./` imports are fine.
   - `type` over `interface`; named `react` imports only.
   - **Never add `eslint-disable` comments.** The repo bans comments entirely —
     fix the code, or prefix a genuinely-unused binding with `_`.
3. **TypeScript** — `noUncheckedIndexedAccess` is on, so guard or `??` index
   accesses rather than asserting with `!` (non-null assertions are banned).
   `pnpm typecheck` runs `tsc` over the whole repo including
   `astro.config.ts`.
   - If types for content collections look stale, run `pnpm astro sync` to
     regenerate `.astro/types.d.ts`, then re-run typecheck.
4. **Knip** — `knip.config.ts` sets Astro entries (`src/pages/**`) plus
   `middleware.ts`. Resolve findings by
   deleting unused files, un-`export`ing internal-only symbols, or removing
   unused deps. If a dep is used implicitly (not import-referenced, e.g.
   `sharp` for Astro's image service, `eslint-plugin-jsx-a11y` pulled in by
   `eslint-plugin-astro`), add it to `ignoreDependencies` instead of removing it.

## Notes

- ESLint uses `projectService: true`. `astro-eslint-parser` doesn't support that
  option and prints one "does not support the `projectService` option" line per
  `.astro` file to stderr. It's harmless noise — the run still exits 0. Filter it
  with `| grep -v 'does not support the .projectService.'` if it's in the way.

Until this is cleaned up, the practical bar is **no *new* findings in files you
touched**. Delete this section once `pnpm check` is green.

## Done criterion

`pnpm check` exits 0 (all four clean). Report a short summary of what each check
found and what you changed.
