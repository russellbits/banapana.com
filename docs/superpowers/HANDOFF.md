# Handoff — Mixins feature

**Date:** 2026-12-13
**Repo:** `/Users/russellwarner/Development/banapana-com`
**Branch:** `main` (last commit `7b8bf77`)
**State:** design approved, implementation plan written and self-reviewed, **no code written yet**.

## Read these first, in order

1. `docs/superpowers/specs/2026-12-13-mixins-design.md` — the approved design. Every decision is in here.
2. `docs/superpowers/plans/2026-12-13-mixins.md` — the 13-task implementation plan. Its header names the required sub-skill.

Both are untracked in git. The plan's Task 1 commits the spec.

## What's next

The design is **approved** and the plan is **written and self-reviewed**. The brainstorming HARD-GATE is satisfied — implementation may proceed.

Ask the human which execution method they want, then invoke exactly one skill:

- **Subagent-driven** → `superpowers:subagent-driven-development`
- **Native** (agent implements in-session) → `superpowers:executing-plans`

`pi-subagents` v0.90.0 is installed and declared in `~/.pi/agent/settings.json`, so the `subagent` tool should be available in your session. If it is not, say so rather than inventing subagent calls, and use `superpowers:executing-plans`.

Do not re-brainstorm, re-ask settled questions, or re-plan. The plan is the source of truth for *how*; the spec is the source of truth for *what*.

## Settled decisions (do not relitigate)

- Mixins use **article conventions**: lowercase frontmatter keys, snake_case `section`, array `tags`.
- Tags normalize to **lower_snake_case** so mixins and articles share tag pages.
- `published` is a **full ISO 8601 timestamp** for mixins; `created`/`modified` stay date-only.
- **No byline** on mixins and no `author` field.
- Site timezone is **`America/New_York`**.
- **No infinite scroll** — build-time static pagination at **25 per page** (`/mixins`, `/mixins/page/N`).
- New `DateTimeBug` (replaces `DateBug` for mixins), styled like the article tag pills, format `MMM d HH:mm` in 24-hour time.
- `SectionTab` on the mixin page: `position: fixed`, flush to the viewport edge (`left: 0`), `top: calc(var(--menuHeight) + 100px)`.
- Homepage shows the newest 5 mixins above the article gallery.
- Mixins appear on section pages and tag pages, and in the RSS feed.

## Verified baseline (re-confirm cheaply if needed)

- `npm run build` succeeds: **151 pages, ~5s**, output to `./build` (not `dist/`).
- `npx vitest run --project storybook` passes: **10 files / 27 tests, ~9s**.
- A Node `unit` project in `vitest.config.ts` was spiked and verified working (`--project unit`, ~260ms), then reverted. The plan's Task 1 re-adds it.
- Dev server port is **21141**; Node >= 22.12.

## Gotchas found during recon

- **`build/rss.xml` is broken today**: 28 items with `<title>`/`<link>`/`<guid>` but **no `<pubDate>` and no `<description>`**, because `src/pages/rss.xml.js` reads `post.data.pubDate` / `post.data.description`, which aren't in the schema. Task 12 fixes this.
- `src/scripts/utils.ts` imports `astro:content` at the top level. Do **not** import from it in `src/content.config.ts` — that's why `normalizeTag` lives in its own module (`src/scripts/tags.ts`).
- `ArticlePreview.astro` hardcodes `/articles/` in its link builder and globs covers only from `src/content/articles/*/media/`. It gets a `basePath` prop (Task 10); mixins fall back to the generic cover.
- `SectionTab.astro` positions its anchor in its **own scoped style** (`a:has(.section-tab)`), so a parent component cannot restyle it. That's why the `placement` prop belongs on `SectionTab` itself (Task 5).
- `public/images/authors/` contains only `r-e-warner.png`. Mixins have no byline, so this never comes up — don't add an author field.
- `ArticleStats.astro` formats dates in UTC and builds the avatar path from `slugify(author)`. It gets `showAuthor` and `timeZone` props with defaults that keep article output byte-identical.
- `Layout.astro` hardcodes `<title>{SITE_INFO.title}</title>` and ignores `pageTitle` — a pre-existing bug, out of scope.
- `src/content/articles/` already has `align-ai-align-humans`; the mixin seed files use different slugs (`pi-durable-plus-orca-bots`, `llmss-are-teaching-us-cognitive-science`).

## Git notes

Working tree is clean apart from untracked `.pi/`, `AGENTS.md`, and `docs/`. No tracked files were modified. The plan's tasks each end with a scoped `git add`/`git commit` — follow them, and do not commit `.pi/` or unrelated files.
