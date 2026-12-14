# Global SCSS Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make SCSS the single styling language for the site — the global stylesheets and all 24 `.astro` style blocks — with the rendered result provably unchanged.

**Architecture:** The global styles move from unprocessed static files in `public/styles/` to `src/styles/*.scss` compiled by Vite, loaded by an ESM import in `Layout.astro` and by the same entry in Storybook's `preview.js`. Every component style block gains `lang="scss"` so one Storybook pipeline (`.storybook/component-scss.js`, already present) serves them all. No CSS content changes.

**Tech Stack:** Astro 7 (static), SCSS via `sass@1.109.0`, Vite bundling, Storybook 10 with `@storybook-astro/framework`, Vitest 4.

**Spec:** `docs/superpowers/specs/2026-12-14-global-scss-design.md`

## Global Constraints

- Astro 7, static output only. `npm run build` writes `./build` (not `dist/`).
- Node >= 22.12.0. `sass` is already in `dependencies` at `"latest"` (resolved 1.109.0) — do not add `sass-embedded` or a second Sass package.
- `npm install` in this repo requires `--legacy-peer-deps` (pre-existing `storybook-astro@0.2.1` peer conflict against astro 7). Do not add an `.npmrc`.
- Every `.astro` style block uses `<style lang="scss">`, written with `lang` first: `<style lang="scss" define:vars={{ … }}>`, `<style lang="scss" is:global>`.
- Global styles live in `src/styles/`. The entry is `src/styles/house.scss`; `_`-prefixed files are partials that are only `@use`d.
- Fonts stay in `public/fonts/` and are referenced from CSS as absolute `/fonts/…`.
- **No visual change.** No selector, class name, declaration, or cascade position may move. Whitespace and Vite's minification are the only permitted differences.
- Non-goals (do not do these here): `$` variables, re-nesting, new partials, renaming classes, deleting the three unreferenced SVGs, deleting `components/Sidebar.old.astro`.
- The three SVGs in `public/styles/` move to `src/styles/` with the stylesheets. `Sidebar.old.astro` is converted, not deleted.
- The temporary observation site serves the build over `python3 -m http.server` from `build/`, and every browser check uses `agent-browser` with an explicit `--session`.

## Review Focus

The spec implies these inputs; no task's ordinary build step exercises them. Each is pinned to a test in the task that owns the code.

1. **A `define:vars` component whose colour silently arrives empty.** `Tags`, `ArticlePreview`, `ArticleStats`, `MixinEntry`, `DateBug` and `FeaturedArticleHero` pass colours through `define:vars`. If `var(--x)` stopped resolving, the CSS diff would still read "identical" while the page rendered black or transparent. Expected: the computed colour equals the frontmatter value. *(Task 3.)*
2. **A page that loses its global styles and still builds.** If `Layout.astro`'s import path or the `@use` chain drops the sheet, every page renders unstyled and `npm run build` still exits 0. Expected: the `:root` custom properties and base typography still apply on every page. *(Task 1.)*
3. **A font that silently falls back.** `@font-face` URLs are relative today and must become absolute; a missed one makes the browser fall back without erroring. Expected: all three font URLs return 200 and are referenced by the built CSS. *(Task 1.)*
4. **The cascade order changing.** `@use` emits a module's CSS before the using file's own rules; if that reordered `_article`/`_uberlinks` against `house.scss`'s own rules, overrides would start winning or losing. Expected: the same rule order as today. *(Task 1 — the ordered comparison.)*
5. **`is:global` being lost.** `IdeaBox.astro`'s block is `<style is:global>`; if `is:global` were dropped when adding `lang`, its styles would silently stop applying outside the component. Expected: IdeaBox's rules still apply globally. *(Task 3.)*

---

### Task 1: Move the global stylesheets to SCSS behind the Vite pipeline

**Files:**
- Create: `src/styles/house.scss`, `src/styles/_article.scss`, `src/styles/_uberlinks.scss`
- Move: `public/styles/{linktip-arrow,linktip-bubble,tooltip-bubble}.svg` → `src/styles/`
- Delete: `public/styles/` (after the move)
- Modify: `src/layouts/Layout.astro:13`, `.storybook/preview-head.html:2`, `.storybook/preview.js`
- Workspace (not committed): `$WS/baseline.css`, `$WS/compare-css.mjs`

**Interfaces:**
- Produces: `src/styles/house.scss` as the single global entry, importing `_article.scss` and `_uberlinks.scss` via `@use`. Later tasks rely on `src/styles/` existing as the partials root for `@use '../styles/<name>'`.
- Consumes: nothing.

- [x] **Step 1: Create the workspace and capture the baseline**

Run the executing-plans workspace script for this plan to get `$WS`, then from `build/` (after `npm run build`) concatenate the three currently-served stylesheets in cascade order into `$WS/baseline.css`:

```bash
# CORRECTED after Task 1 (supervisor ruling): `house.css` opens with its two
# `@import`s, so the browser applies article and uberlinks BEFORE house's own
# rules. The original order here was wrong and made Step 6 unreachable.
cat build/styles/article.css build/styles/uberlinks.css build/styles/house.css > "$WS/baseline.css"
```

Record `wc -c "$WS/baseline.css"` — expect roughly 14,000 bytes.

- [x] **Step 2: Write the comparison script `$WS/compare-css.mjs`**

A throwaway characterisation harness, not a committed test. Behaviour:
- Parse two CSS sources with `postcss` (already in `node_modules`; `import postcss from 'postcss'`).
- Flatten each into an **ordered** list of `{ selector, declarations }`, where declarations are normalised (trim, collapse internal whitespace, lowercase property, strip a single trailing `;`), and **order is preserved** — order is the cascade and must be compared, not sorted.
- Resolve `@media` by keeping the at-rule query as a prefix on the selector (e.g. `@media (max-width: 900px) | .foo`).
- Ignore: comments, `@charset`, and the two `@import` statements themselves.
- Print every difference (missing rule, extra rule, changed declarations, moved position) with its index, and exit non-zero when any exist.

- [x] **Step 3: Prove the harness can fail**

Copy the baseline, delete one declaration from the copy, run the comparator against it, and confirm it exits non-zero and names that declaration. Restore. A comparator that has never reported a difference is not evidence.

- [x] **Step 4: Move the stylesheets and rewrite the imports**

```bash
git mv public/styles/house.css src/styles/house.scss
git mv public/styles/article.css src/styles/_article.scss
git mv public/styles/uberlinks.css src/styles/_uberlinks.scss
git mv public/styles/linktip-arrow.svg public/styles/linktip-bubble.svg public/styles/tooltip-bubble.svg src/styles/
```

In `src/styles/house.scss`: replace the two `@import url('./article.css');` / `@import url('./uberlinks.css');` lines with `@use './article';` and `@use './uberlinks';`, and change the three `@font-face` `src` values from `url('../fonts/X')` to `url('/fonts/X')`.

Do not otherwise edit the CSS.

- [x] **Step 5: Point the site and Storybook at the new entry**

- `src/layouts/Layout.astro`: delete the `<link rel="stylesheet" href="/styles/house.css" />` line and add `import '../styles/house.scss';` to the frontmatter, with the other imports.
- `.storybook/preview-head.html`: delete the `<link>` line (leave the file in place).
- `.storybook/preview.js`: add `import '../src/styles/house.scss';` above the existing `virtual:component-scss` import.

- [x] **Step 6: Build and prove the CSS is unchanged**

```bash
npm run build
```

Expect 155 pages. Then extract the built page's CSS — the linked `/_astro/*.css` file(s) plus any inline `<style>` — into `$WS/after.css` and run `node "$WS/compare-css.mjs" "$WS/baseline.css" "$WS/after.css"`.

Expected: exit 0, no differences. A cascade that reordered shows up here as a moved-position difference.

- [x] **Step 7: Prove the page still carries its styles and its fonts**

Serve `build/` and check, on `http://localhost:4173/articles/align-ai-align-humans/`:

- `getComputedStyle(document.documentElement).getPropertyValue('--color-accent')` is non-empty (the `:root` block survived).
- An `article p` has `font-family` starting `Georgia` and `text-indent` of `32px` (base typography survived).
- Each `@font-face` URL in the built CSS returns HTTP 200 (three font files), and the served path is `/fonts/…`.

- [x] **Step 8: Verify Storybook compiles the same entry**

```bash
npm run storybook:build
```

Expected: succeeds, and the build contains the global rules (e.g. a `:root` custom property). Then confirm the three font URLs are still 200.

- [x] **Step 9: Commit**

```bash
git add -A src public .storybook docs
git commit -m "refactor: compile the global styles from src/styles as SCSS"
```

---

### Task 2: Convert the 16 plain style blocks, and stop the framework's stale warning

**Files:**
- Modify (16): `src/components/{ArticleCover,BasicHeader,DateTimeBug,Disqus,Equation,Figure,Footer,LatestMixins,Menu,MixinCover,MixinListPage,SectionTab,Sidebar,Sidebar.old,Social}.astro`, `src/pages/index.astro`
  - **Corrected after Task 1's review:** `src/layouts/ArticleLayout.astro` was wrongly listed here in the first draft. It has no `<style>` block — the original `grep '<style'` matched the comment at `ArticleLayout.astro:30`. There are 24 real style blocks, not 25, and 16 plain ones, not 17.
- Modify: `src/components/MixinEntry.astro:10` — the comment says "the global article.css typography"; Task 1 renamed that sheet, so the comment is now stale.
- Modify: `.storybook/preview.js` (the warning filter)
- Workspace: `$WS/compare-page-css.mjs`

**Interfaces:**
- Consumes: `src/styles/` as the partials root, and `$WS/compare-css.mjs`/`baseline.css` from Task 1.
- Produces: the convention that every style block carries `lang="scss"`, which Task 3 finishes for the remaining 7.

- [x] **Step 1: Write `$WS/compare-page-css.mjs`**

The same comparison as Task 1, but it takes two build directories and, for every `**/*.html` in each, extracts all CSS (inline `<style>` blocks plus every `<link rel="stylesheet">` resolved against the build root) and compares the ordered rule list per page. It must normalise away `/_astro/<name>.<hash>.css` asset names so a re-hashed bundle is not reported as a difference, and it must ignore markup entirely — the built markup is **not** reproducible, because `ArticleCover.astro:15` draws its rotation from `Math.random()`.

- [x] **Step 2: Capture the before state**

Copy `build/` to `$WS/before-build/`.

- [x] **Step 3: Convert the 16 blocks**

For each file in the list above, change `<style>` to `<style lang="scss">`. Nothing inside the block changes.

- [x] **Step 4: Build and prove no CSS changed**

```bash
npm run build
node "$WS/compare-page-css.mjs" "$WS/before-build" build
```

Expected: exit 0 — every page's rule list identical. This is the check that a component's scoped styles survived the preprocessor.

- [x] **Step 5: Prove Storybook still renders those components**

```bash
npx vitest run --project storybook
```

Expected: 13 files / 42 tests pass. The framework will now emit `Skipping <style lang="scss">` for each converted component.

- [x] **Step 6: Filter the framework's now-stale warning**

In `.storybook/preview.js`, wrap `console.warn` once so a message containing `[storybook-astro] Skipping <style lang="scss">` is dropped, and everything else passes through to the original. Add a comment naming `.storybook/component-scss.js` as the reason the message is false.

- [x] **Step 7: Verify the filter is narrow**

```bash
npx vitest run --project storybook
```

Expected: no `Skipping <style lang="scss">` lines in the output. Temporarily confirm the filter is not swallowing everything by checking a known unrelated warning still appears, then revert that check.

- [x] **Step 8: Commit**

```bash
git add .storybook src
git commit -m "refactor: use <style lang=\"scss\"> in every plain style block"
```

---

### Task 3: Convert the `define:vars` and `is:global` blocks, and record the convention

**Files:**
- Modify (6): `src/components/{Tags,ArticlePreview,ArticleStats,MixinEntry,DateBug,FeaturedArticleHero}.astro` → `<style lang="scss" define:vars={{ … }}>`
- Modify: `src/components/IdeaBox.astro` → `<style lang="scss" is:global>`
- Modify: `AGENTS.md`
- Workspace: `$WS/vars-before.json`

**Interfaces:**
- Consumes: the convention and pipeline from Tasks 1–2.
- Produces: the finished migration — all 25 style blocks on SCSS — and the written convention in `AGENTS.md`.

- [x] **Step 1: Capture the computed colours before converting**

Serve `build/` and record, with `agent-browser`, the computed values that these components drive. Write them to `$WS/vars-before.json`:

| Page | Element | Property |
| :-- | :-- | :-- |
| `/tags/ai` | a `#tags a.tag` | `background-color` |
| `/` | the featured hero's elements using `--section_gradient` | `background-image` |
| `/mixins/pi-durable-plus-orca-bots` | `.article-header .section-name a` | `color` |
| `/articles/align-ai-align-humans` | `.datetime-bug`-adjacent element / `.date-button` | `background-color` |
| any article page | the `.article-header` element's `--section_color_css` inline value | as declared |

- [x] **Step 2: Convert the 7 blocks**

Add `lang="scss"` to each, preserving the existing directive and its exact expression: `<style lang="scss" define:vars={{ section_color }}>` and so on, and `<style lang="scss" is:global>` for `IdeaBox`. Do not touch the `define:vars` on `Disqus`'s `<script>`.

- [x] **Step 3: Build and prove no CSS changed**

```bash
npm run build
node "$WS/compare-page-css.mjs" "$WS/before-build" build
```

Expected: exit 0. Note `$WS/before-build/` still holds the pre-Task-2 state, so also re-copy `build/` afterwards if a fresh comparison base is wanted.

- [x] **Step 4: Prove the `define:vars` values still resolve**

Re-serve and record the same computed values as Step 1, then compare against `$WS/vars-before.json`. Expected: identical, and none is empty, `rgba(0, 0, 0, 0)` or `none` where it previously held a colour — a `var(--x)` that stopped resolving is exactly this failure.

- [x] **Step 5: Prove `is:global` still applies globally**

In the browser, render a page that includes `IdeaBox` and assert its rules take effect outside the component's own subtree (the property must compute to the styled value, not its initial value).

- [x] **Step 6: Record the convention in `AGENTS.md`**

Add to the content/structure notes: global styles are `src/styles/*.scss` with `house.scss` as the entry (imported by `Layout.astro`) and `_`-prefixed partials; every component style block uses `<style lang="scss">` even when it needs no SCSS feature, because Storybook's component-styling pipeline keys off the `lang`; components may `@use '../styles/<partial>' as *;` to share mixins and variables; fonts are referenced as absolute `/fonts/…`; `.storybook/component-scss.js` is what makes component SCSS render in Storybook, and the framework's `Skipping <style lang="scss">` warning is expected and filtered.

- [x] **Step 7: Full verification**

```bash
npm run build                                  # 155 pages
npm run test:unit                              # 42 passed
npx vitest run --project storybook             # 13 files / 42 tests
npm run storybook:build                        # succeeds
```

- [x] **Step 8: Commit**

```bash
git add src AGENTS.md
git commit -m "refactor: finish the SCSS migration and document the convention"
```

---

## Self-Review

**Spec coverage:** the pipeline move (Task 1), the `lang="scss"` standardisation across every component including layouts and pages (Tasks 2–3), the `@use` capability (Task 1 produces `src/styles/` as the partials root; Task 3 documents it), the `public/styles` move including the SVGs (Task 1), the Storybook warning (Task 2), and the no-visual-change requirement (the comparator in Tasks 1–3 plus the computed-value checks). The spec's three "left to the builder" items are decisions, not work: conversion order (Tasks 2 then 3), and the two deletions that are explicitly out of scope.

**Type consistency:** `$WS` is the executing-plans workspace throughout; `$WS/baseline.css`, `$WS/compare-css.mjs`, `$WS/before-build/` and `$WS/vars-before.json` are each created before the task that reads them. Attribute order is stated once in Global Constraints and used consistently.

**Review Focus:** #1 → Task 3 Step 4, #2 → Task 1 Step 7, #3 → Task 1 Steps 7–8, #4 → Task 1 Step 2 (ordered comparison), #5 → Task 3 Step 5.

**Proportion:** three tasks for 30 files; the code blocks are commands and file lists, not transcriptions.
