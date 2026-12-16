# AGENTS.md

## What this is

`banapana-com` is the **Astro static site generator** project for **Banapana!** ("Our Minds on Media"), a McLuhan-inspired publication examining how media and perceptual technology affect cognition. It is a content-heavy, mostly static blog — articles in Markdown/MDX, rendered to static HTML and deployed over FTP.

- Framework: **Astro** (`astro@^7`, ESM, `"type": "module"`)
- Node: **>=22.12.0**
- Integrations: `@astrojs/mdx`, `@astrojs/rss`, `@astrojs/markdown-remark` (custom unified pipeline)
- Markdown extras: KaTeX math (`remark-math` + `rehype-katex`), `remark-attributes`, Shiki theme `github-light`
- Components/stories: Storybook 10 + `@storybook-astro/framework`
- Tests: Vitest with Storybook browser tests (Playwright/Chromium) plus a Node `unit` project (`npm run test:unit`) for pure logic

## Astro docs MCP server

The official **Astro framework documentation MCP server** is installed:

- URL: `https://mcp.docs.astro.build/mcp`
- Tool: `mcp_search_astro_docs` — search the official Astro docs
- Config: global Pi config at `~/.pi/agent/mcp-adapter.json` (server key `mcp`)

Use it (e.g. `mcp({ tool: "mcp_search_astro_docs", args: { query: "..." } })`) whenever you need current Astro APIs, content collections, config, or routing guidance rather than guessing. This project pins `astro@^7`; the docs server reflects the latest docs, so check version notes in results when behavior looks newer than the installed major.

## Commands

Run from the project root.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Dev server (`astro dev --host 0.0.0.0`). **Port 21141** (set in `astro.config.mjs`), not the Astro default 4321. |
| `npm run build` | Production build to **`./build`** (`outDir` is overridden; **not** `dist/`). |
| `npm run preview` | Preview the build locally. |
| `npm run astro ...` | Astro CLI (`astro add`, `astro check`, etc.). |
| `npm run test:unit` | Node `unit` project — fast tests for pure logic in `src/scripts/*.test.ts`. |
| `npm run storybook` | Storybook dev server on port 6006. |
| `npm run storybook:build` | Static Storybook build (`storybook-static/`, gitignored). |

There is no local deploy command. Deployment runs in CI on push to `trunk` — see Deployment.

## Project structure

```
astro.config.mjs        site config (site URL, port 21141, outDir ./build, integrations, markdown pipeline)
src/
  content.config.ts     content collection definitions (schema + custom glob loader)
  content/articles/     article entries: <slug>/article.md|article.mdx + media/
  content/mixins/       mixin entries: flat <slug>.mdx, no media/ directory
  layouts/              Layout.astro, PageLayout.astro, ArticleLayout.astro, MixinLayout.astro
  pages/                file-based routes: index, colophon, rss.xml.js,
                        articles/[...slug].astro, mixins/, section/[section].astro, tags/[tag].astro
  components/           .astro components (+ colocated .stories.js)
  scripts/              banapana_config.js (site info + section theme map), menu.js, utils.ts,
                        tags.ts (normalizeTag), feed.ts (sort/paginate/format/excerpt helpers)
  stories/              generic Storybook examples
public/                 static assets
.github/workflows/      deploy.yml — build, test, and rsync ./build to the host on push to trunk
```

Path aliases (from `tsconfig.json`, extends `astro/tsconfigs/strict`): `@components/*`, `@scripts/*`, `@layouts/*`.

## Content conventions

- Each article lives in its own folder: `src/content/articles/<slug>/article.md` **or** `article.mdx`, with images in `media/`.
- The `articles` collection uses a custom `deduplicatedGlobLoader` in `src/content.config.ts`. When both `article.md` and `article.mdx` exist in the same folder, **the `.mdx` wins** and the entry `id` is normalized to the folder name (the slug). MDX is preferred for pieces needing components (e.g. `Figure.astro`) or imported images.
- Frontmatter schema: `title` (required), plus optional `subtitle`, `created`, `modified`, `published` (coerced to dates), `author`, `summary`, `tags`, `status`, `cover` (image), and `section`.
- `section` is one of `fabertising`, `its_thinking`, `design_science`, `made_you_look`, `mind_control`, `social_butterfly`, `banapana` (default `banapana`). Section labels, colors, gradients, and SVG assets live in `src/scripts/banapana_config.js` (`SECTIONS` / `get_section_properties`). Extra frontmatter keys (e.g. `column`) are currently tolerated by Zod but are not part of the schema.
- Drafts: `status: draft` entries are filtered out by `getPublishedCollection()` in `src/scripts/utils.ts`. In dev, drafts show unless `SHOW_DRAFTS=false`; in production only `status !== 'draft'` is published.
- Word count is computed in `src/pages/articles/[...slug].astro` from `entry.body`, so the article body must be retained by the loader.
- **Article dates render in UTC**, via `DATE_ONLY_TIMEZONE` in `src/scripts/feed.ts`. `published: 2026-06-17` is coerced by `z.coerce.date()` to UTC midnight, so formatting it in any zone *behind* UTC shows the previous day. Mixins use `SITE_TIMEZONE` instead because their `published` carries a real time of day. The zone must always be passed explicitly: `toLocaleDateString` silently falls back to the build machine's zone, which is how article previews came to show a different date on a laptop than on the CI runner. `formatPreviewDate` defaults to `DATE_ONLY_TIMEZONE` so a missed call site cannot regress, but `FeaturedArticleHero` calls `toLocaleDateString` directly and must set it by hand.

### Mixins

Short, social-first pieces that live on the site as first-class content. They follow the article conventions above (lowercase frontmatter keys, snake_case `section`, array `tags`, the same `getPublishedCollection()` draft filtering) with these differences:

- **Flat files**, not folders: `src/content/mixins/<slug>.mdx`. The entry `id` is the extension-less filename, which is the URL slug. There is **no `media/` directory, no cover image, and no `author` field** — mixins carry no byline, and nothing renders an avatar for them.
- `published` is a **full ISO 8601 timestamp** (e.g. `2026-03-05T09:30:00-05:00`) because a mixin shows a date *and* time. `created`/`modified` stay date-only. Site time is fixed to **`America/New_York`** (`SITE_TIMEZONE` in `src/scripts/feed.ts`); `DateTimeBug` and `ArticleStats` are given the same zone so they cannot disagree across midnight.
- **Tags normalize to lower_snake_case** via `normalizeTag()` in `src/scripts/tags.ts` — applied in the mixin schema, again when aggregating tag pages, and in `Tags.astro` when building tag hrefs, so a frontmatter `AI` and a frontmatter `ai` are one tag page rather than two. Mixin tags therefore merge with article tags.
- Routes: `/mixins/<slug>` for one mixin, and a **full-body index at `/mixins`, paginated 25 per page** as `/mixins/page/N` (static, build-time; no infinite scroll and no client JS).
- The homepage renders the **newest 5** mixins directly under the featured hero, above the article gallery. Mixins also appear on **section pages**, **tag pages**, and in the **RSS feed**, interleaved with articles by date.
- `published` may be absent on an existing article; the feed and every sort fall back to `created` so nothing is dateless. `ArticlePreview` does **not** fall back and renders the literal string `INVALID DATE` for such articles — a pre-existing bug, not a mixin one.

### Styling

- Global styles live in `src/styles/`: `house.scss` is the single entry (imported by `src/layouts/Layout.astro`), and `_article.scss` / `_uberlinks.scss` are `_`-prefixed partials pulled in with `@use`. They compile through Vite's Sass pipeline; the three linktip/tooltip SVGs sit beside them in `src/styles/`.
- Every `.astro` style block is written as `<style lang="scss">`, even when it needs no SCSS feature — `.storybook/component-scss.js` only compiles blocks that carry a `lang` attribute, so a plain `<style>` block falls back to the Astro framework's own unscoped injection instead of the SCSS pipeline. The convention exists so every block travels one pipeline. (`src/stories/Configure.mdx` keeps a plain `<style>`; it is Storybook docs markup, not an `.astro` component.)
- A component may `@use '../styles/<partial>' as *;` to share mixins and variables with the global stylesheets — the capability is there, though both partials are still plain CSS today (no `@mixin`, `@function`, or `$`-variable).
- Fonts are referenced as absolute `/fonts/…` URLs so they resolve the same from a component, the global sheet, and the built output.
- The framework's `Skipping <style lang="scss">` warning is expected and filtered in `.storybook/preview.js`; it appears because the framework cannot compile preprocessed blocks itself.

## Environment

`.env` is gitignored and holds secrets — never commit or print it:

- `SHOW_DRAFTS` — controls draft visibility (see above)

Deploy credentials are **not** in `.env`. They are GitHub Actions repository secrets (`SSH_HOST`, `SSH_USERNAME`, `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`, `TARGET_DIR`) — see Deployment.

## Deployment

Pushing to `trunk` (the default branch) runs `.github/workflows/deploy.yml`: it installs, runs `npm run test:unit`, builds, and mirrors `./build` to the host over SSH with `rsync`. There is no local deploy command.

- **Target.** `TARGET_DIR` is the site docroot, `/home/tropedc/domains/banapana.com/public_html` on `troped.com`. The parent `domains/banapana.com` also holds `stats/`, `logs/`, `.htpasswd/`, `public_ftp/` and a `private_html` symlink — pointing `TARGET_DIR` at the parent instead of `public_html` would mirror the build over those and take the site down.
- **Host key is pinned** with `SSH_KNOWN_HOSTS` (the server's ed25519 key). The host runs OpenSSH 7.4 and also offers an `ssh-rsa` key, which must **not** be used: OpenSSH 8.8+ clients refuse SHA-1 signatures. `StrictHostKeyChecking=yes` is set, so a wrong or missing pin fails closed rather than connecting insecurely.
- **The remote mirrors the build** (`--delete`), so anything on the server the build does not produce is removed. Anything that must survive a deploy needs an `--exclude` pattern in the rsync step.
- Deploys are serialized (`cancel-in-progress: false`) and never cancelled mid-transfer.

## Editorial work

This repo ships a project skill at `.pi/agent/skills/banapana-editorial.md/` (Pi skill name `banapana-editorial`) covering the publication's voice, article architecture, and multi-platform publishing workflow (Substack, Medium, Hacker News, social). Load it before drafting or editing articles. Site-level config values (site title, slogan, description, featured article) are in `src/scripts/banapana_config.js`.

## Gotchas

- Build output is `build/`, not `dist/` — don't assume Astro defaults.
- Dev server is on port **21141**; `README.md` is the unmodified Astro starter and still says 4321 and `dist/`. Trust `astro.config.mjs`.
- `src/components/Sidebar.old.astro` is a leftover; check before using or deleting.
- `src/scripts/banapana_config.js` has an unused import of `extractDescription` from `storybook/internal/csf-tools` (line 1). It is dead code, but it pulls a Storybook devDependency into a runtime module imported by nearly every layout/component — safe to remove and worth cleaning up.
- `.pi/` is currently untracked in git.
