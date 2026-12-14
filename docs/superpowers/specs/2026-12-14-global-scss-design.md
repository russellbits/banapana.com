# Global SCSS migration — Design

**Date:** 2026-12-14
**Status:** approved 2026-12-14 (the `define:vars` + `lang="scss"` combination confirmed by the operator)

## Intent

Make SCSS the single styling language for this site: the global stylesheets *and* every component's `<style>` block. Today the global styles are plain CSS served as static files from `public/styles/`, and components use plain `<style>`. The goal is one pipeline, so a shared partial can be written once and `@use`d from a component, and so what a component looks like in Storybook matches what it looks like on the site.

This is a migration, not a redesign. The CSS *content* does not change.

## Goals

- Author the global styles as SCSS under `src/styles/`, compiled by Vite/Astro, and shared with Storybook from one source.
- Every component's style block uses `<style lang="scss">`, whether or not it needs an SCSS feature.
- A component can `@use '../styles/<partial>' as *;` to reach shared pieces.
- The rendered result is provably unchanged.

## Non-goals

- **No content restructure.** No new `$` variables, no re-nesting, no splitting into `_typography.scss` / `_layout.scss` / `_colors.scss`. The CSS custom properties in `:root` already do the variable job, so `$` variables would partly duplicate them, and folding a restructure in would make "nothing changed visually" unverifiable. Follow-up work, incrementally.
- **No change to class names, selectors, or the cascade order.**
- **No new partials.** A `_breakpoint.scss` for the ~20 media queries is the most likely first extraction, but it belongs to the follow-up, not here.
- No change to `astro.config.mjs`'s build, site URL, or deploy.

## Approaches considered

**A — Move to `src/styles/*.scss` and let Vite bundle it. Chosen.**
Rename the three files, `@import url()` → `@use`, absolutise the font URLs, replace the `<link>` with an ESM import in `Layout.astro`, and have Storybook import the same entry. This is the pattern the adjacent `brotherdustfish-com` project already uses (`Layout.astro` there does `import '../styles/house.scss';`), so it keeps the two sites aligned.

**B — Keep `/styles/house.css` as the served URL and add a compile step.** Rejected: adds a prebuild step, puts generated files beside sources, and Storybook would need its own copy or the same step.

**C — Also restructure the content into partials, `$` variables and nesting.** Deferred, see Non-goals.

## Constraints and findings from recon

- Only **two** places reference the stylesheet: `src/layouts/Layout.astro:13` and `.storybook/preview-head.html:2`, both `<link rel="stylesheet" href="/styles/house.css">`.
- `house.css` `@import url('./article.css')` and `@import url('./uberlinks.css')`, so the browser makes **three requests** today. Bundling collapses them to one.
- **The font URLs are relative** — `url('../fonts/RobotoSlab-VariableFont.woff2')` and two `FiraCode` faces. They resolve to `/fonts/…` *because* the file lives in `/styles/`. Moved to `src/styles/`, `../fonts/` would resolve to the non-existent `src/fonts/`. They must become absolute `/fonts/…`, which serves the **identical URL**, so nothing changes for the browser. The fonts stay in `public/fonts/`.
- `@import url('./x.css')` **cannot** survive as-is: Sass passes `url(...)` imports through to the output, and the browser would then request `/article.css` relative to the bundled stylesheet. It must be `@use` (Sass inlines it). `@use` emits the used modules' CSS before the file's own rules — the same order the browser sees today, so the cascade is preserved.
- Three SVG files sit in `public/styles/` and are **referenced by nothing** in the repo (`linktip-arrow.svg`, `linktip-bubble.svg`, `tooltip-bubble.svg`, and `uberlinks.css` has no `url()` for them). They move to `src/styles/` with everything else, which is harmless and makes them importable by Vite later if they are ever wired up.
- 24 `.astro` files have a `<style>` block; 1 is already `lang="scss"`. 6 carry `define:vars`, 1 carries `is:global`, the remaining 16 are bare. (`layouts/ArticleLayout.astro` is *not* among them — an earlier count of 25 matched a comment there, corrected during Task 1's review.)
- `define:vars` combined with `lang="scss"` is **confirmed fine by the operator** — `<style lang="scss" define:vars={{ section_color }}>` is the intended form. The mechanism is orthogonal to sass anyway: `define:vars` sets the custom properties on the element's `style` attribute in the rendered HTML, and the CSS only ever reads `var(--x)`, which sass passes through untouched. No contingency is needed. The six components that use it are still covered by the computed-style checks below, because their colours *are* computed styles.

## Design

### Files

```
public/styles/house.css      -> src/styles/house.scss        (entry: :root vars, @font-face, base)
public/styles/article.css    -> src/styles/_article.scss     (partial)
public/styles/uberlinks.css  -> src/styles/_uberlinks.scss   (partial)
public/styles/*.svg          -> src/styles/                  (unchanged names)
```

`_`-prefixing the two partials matches the neighbour's convention (`house.scss` + `_*.scss`) and marks them as non-entries. This is my call, not something you asked for.

`house.scss` opens with:

```scss
@use './article';
@use './uberlinks';
```

and its three `@font-face` `src` values become `/fonts/…`.

### Loading

- `src/layouts/Layout.astro` — the `<link>` becomes a frontmatter `import '../styles/house.scss';`. Astro bundles, hashes and links it, and it also works for preprocessor files.
- `.storybook/preview-head.html` — the `<link>` is removed.
- `.storybook/preview.js` — imports `../src/styles/house.scss`, so Storybook compiles the same source.

### Component style blocks

All 24 become `lang="scss"`, keeping their existing directives:

| Current | Becomes |
| :-- | :-- |
| `<style>` | `<style lang="scss">` |
| `<style define:vars={{ … }}>` | `<style define:vars={{ … }} lang="scss">` |
| `<style is:global>` | `<style is:global lang="scss">` |

Includes `pages/index.astro` (not a component, but it has a style block) and `components/Sidebar.old.astro` (dead code per `AGENTS.md`, converted only for uniformity).

No block's *contents* change in this migration.

### The Storybook warning

`.storybook/component-scss.js` (added earlier) compiles every `<style lang="scss">` block, so these blocks will render correctly. But `@storybook-astro/framework` will still print `Skipping <style lang="scss"> … preprocessed styles are not supported` for **each** one. Today that fires for a single component; after this change it would fire ~24 times and drown real warnings.

**My call:** filter that one exact message in Storybook's preview, with a comment saying why and pointing at `component-scss.js`. It is a false signal, not a suppressed real one. Any other warning still prints.

## Verification

The point of the exercise is that nothing looks different, so the evidence matters more than the diff.

1. **`define:vars` components resolve.** No separate spike is needed now the form is confirmed, but the six `define:vars` components are read explicitly in the browser check (step 4): their colours must be the values passed from the frontmatter, not empty. A `var(--x)` that failed to resolve is exactly the kind of regression a CSS diff would show as "identical".
2. **`@use` capability probe.** A temporary partial plus a temporary component that `@use`s it, checked in both the site build and Storybook, then removed. Confirms the mechanism your second consideration depends on.
3. **No-op proof on the global styles.** Parse the currently-served CSS (`house.css` plus its two `@import`ed files, in cascade order) and the new bundled CSS with PostCSS (already in `node_modules`), and compare the **ordered** list of selector → declarations. Order matters, so it is compared, not sorted. Any rule added, dropped, reordered or altered shows up. Whitespace and Vite's minification are normalised away.
4. **Fonts.** Confirm `/fonts/*.woff2` still returns 200 and is still referenced by the CSS.
5. **Computed styles in a browser**, before and after, on an article page, the homepage, a mixin page and a tag page — the check that catches a cascade or scoping regression that a CSS diff would miss.
6. **Full suite:** `npm run build` (155 pages), `npm run test:unit` (42), `npx vitest run --project storybook` (13 files / 42 tests), `npm run storybook:build`.

## Anti-goals

- A visual difference on any page.
- Any component losing its styles in Storybook after being moved to `lang="scss"`.
- A change to `/fonts/…`, article URLs, tag URLs or section URLs.
- Leaving `public/styles/` behind as a half-migrated second copy.

## What is left to the builder

- The order of the 24 conversions (grouped, verified in batches, rather than one commit per file).
- Whether `Sidebar.old.astro` should instead be deleted — it is dead code, and deleting it is a different decision than converting it.
- Whether to delete the three unreferenced SVGs.
