# Mixins — Design

**Date:** 2026-12-13
**Status:** approved 2026-12-13

## Intent

Banapana publishes long-form articles. Some material is better as a short, self-contained chunk meant to be spread on social media rather than read as a full piece. **Mixins** are that second kind of content: brief, standalone, social-first, but living on the site as first-class content with their own permalinks and shared taxonomy.

The why: give short-form observations a permanent home on banapana.com instead of only existing as a social post. They should be easy to dash off (flat files, no folder scaffolding), easy to browse (a paginated index, a homepage strip), and woven into the existing tag and section taxonomies so they aren't a silo.

## Goals

- A `mixins` content collection stored as flat `src/content/mixins/*.mdx` files — no per-item directory.
- Each mixin has its own page at `/mixins/<kebab-slug>`.
- An index at `/mixins` that renders the **full body** of every mixin, newest → oldest, **25 per page**, paginated with static build-time pages.
- A homepage component listing the **newest 5** mixins (title, section, date + time, full body).
- Mixins appear on **section pages** alongside articles.
- **Tag pages** list both mixins and articles together.
- Mixins are in the **RSS feed** alongside articles.
- Everything follows existing site conventions (lowercase frontmatter keys, snake_case sections, array tags, `getPublishedCollection` draft filtering).

## Non-goals

- No infinite scroll. (Explicitly rejected: static pagination at 25/page.)
- No per-mixin `media/` directory, cover image, or featured-image pipeline.
- No change to the `banapana-editorial` skill. Mixins are a new content type, not a new editorial voice.
- No new client framework. Client JS stays vanilla.
- No redesign of the article system. Existing article output should be unchanged.

## Anti-goals

- A mixin index that hides content from crawlers or requires JS to read.
- Mixins that duplicate article markup in a second, divergent rendering path.
- Tag/section pages that split a single concept into two tag URLs (`AI` vs `ai`).
- Any change that alters existing article URLs, tag URLs, or section URLs.

## Constraints

- Astro 7, static output (`astro build` → `./build`). No SSR adapter.
- `published` is a **full ISO 8601 timestamp** for mixins (carries date *and* time). `created`/`modified` stay date-only, as in articles. This was chosen over a separate time field so a single value drives ordering and display and cannot disagree with itself.
- The site has no client framework; vanilla JS only, and the paginated index needs none.
- `DateBug` shows only day + month. It is **not** used for mixins.
- `SectionTab` is currently absolutely positioned for the full-height article hero (`left: -70px; top: calc(100vh - 280px)`); it needs a positioning override for the short mixin mini-cover.

## Approaches considered

**Index rendering and scrolling.** Three options were on the table: (A) render all mixins server-side and reveal them with an `IntersectionObserver`; (B) render a first batch and `fetch()` the rest as JSON; (C) CSS-only `content-visibility` lazy painting.

**Chosen: none of them.** After discussion the infinite scroll was dropped entirely in favour of **build-time static pagination at 25 per page**. This is simpler than all three: no client JS at all, every page is a static file, all content is crawlable, and it matches how the rest of the site is built. It trades away "one continuous feed" for real, linkable page URLs — a better fit for a static site. (A) was the runner-up if a single continuous feed were required; (B) was rejected as premature scale.

**Preview component.** Extend the existing `ArticlePreview` with a `basePath` prop rather than forking a `MixinPreview`. Rationale: one markup path, and mixins inherit any future gallery changes for free. Accepted.

**Mixin entry markup.** One shared `MixinEntry` component used by both `/mixins` (all, paginated) and the homepage (first 5). Rationale: identical markup, one place to change.

## Design

### Collection

`src/content.config.ts` gains:

```ts
const mixins = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/mixins' }),
  schema: z.object({
    title: z.string(),
    section: z.enum(['fabertising','its_thinking','design_science','made_you_look','mind_control','social_butterfly','banapana']).default('banapana'),
    tags: z.array(z.string()).transform(tags => tags.map(normalizeTag)).optional(),
    created: z.coerce.date().optional(),
    modified: z.coerce.date().optional(),
    published: z.coerce.date().optional(),
    status: z.string().optional(),
  }),
});

export const collections = { articles, mixins };
```

`published` uses `z.coerce.date()`, which already accepts a full ISO timestamp — no schema change needed to carry time.

Default `id` from the glob loader is the kebab-cased filename, which is exactly the desired slug. A file `align-ai-try-aligning-humans.mdx` → `/mixins/align-ai-try-aligning-humans`.

### Tag normalization

New shared helper in a **dependency-free module, `src/scripts/tags.ts`**:

```ts
export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}
```

Applied **in the mixin schema** (so the `Tags` component links to the right URL from a mixin page), and applied again when aggregating tags for tag pages. For existing article tags this is a no-op — they are already lowercase snake_case — so no article tag URL changes.

It lives in its own module rather than in `src/scripts/utils.ts` because `content.config.ts` needs to import it, and `utils.ts` imports `astro:content` at the top level. Importing the collection helpers into the file that *defines* the collections is a circular dependency waiting to happen. `utils.ts` may re-export it for convenience.

### URL scheme

| URL | Page |
| :-- | :-- |
| `/mixins` | index, page 1 |
| `/mixins/page/2`, `/mixins/page/3`, … | index, pages 2+ |
| `/mixins/<slug>` | individual mixin |

Pagination lives under `/mixins/page/N` rather than `/mixins/N` so it can never collide with an individual mixin slug.

### New components

- **`DateTimeBug.astro`** — renders `published` as `MMM d HH:mm` in 24-hour time, e.g. `MAR 5 09:30`. Styled exactly like the article tag pills: white text, 10px, bold, `Fira Sans`, section-colour background, `padding: 0 10px`, `border-radius: 10px`, uppercase, inline-flex. Takes `timestamp` and `section_color` (or `section_slug`).
- **`MixinCover.astro`** — the "mini-cover". Contains `BanapanaLogo`, `DateTimeBug`, the `h1` title, and `SectionTab`. Not a full-height hero. The `SectionTab` is positioned **left of the page, 100px below the main menu bar** (`top: calc(var(--menuHeight) + 100px)`, `left: 0`), overriding its article-hero positioning.
- **`MixinEntry.astro`** — one mixin in a list: linked title, section link, `DateTimeBug`, and the full rendered body. Shared by `/mixins` and the homepage.
- **`LatestMixins.astro`** — homepage wrapper: heading with a link to `/mixins`, then `MixinEntry` for the newest 5.

### New layout

- **`MixinLayout.astro`** — `Layout` → `MixinCover` → `ArticleStats` → `Tags` → body slot. Deliberately bare: **no byline**, no cover image, no Disqus. `ArticleStats` is passed `showAuthor={false}` and `timeZone="America/New_York"`, plus a word count computed from `entry.body` the same way `src/pages/articles/[...slug].astro` does it.

Formatting (h1/h2/h3/img/p) is inherited from the global `article.css`, which `house.css` already imports, so mixin bodies match article bodies without new CSS.

### New / changed pages

- **`src/pages/mixins/index.astro`** — page 1. Sorts published mixins newest → oldest, slices the first 25, renders `MixinEntry` for each, plus prev/next pagination.
- **`src/pages/mixins/page/[page].astro`** — pages 2+. `getStaticPaths` enumerates `2..Math.ceil(total / 25)`, slices the corresponding window, same rendering and pagination as the index.
- **`src/pages/mixins/[slug].astro`** — individual mixin via `getStaticPaths`, rendering `MixinLayout`.
- **`src/pages/index.astro`** — add `LatestMixins` between the featured hero and the article gallery.
- **`src/pages/tags/[tag].astro`** — union articles + mixins, normalize tags, sort together by date, render `ArticlePreview` with the right `basePath` per item.
- **`src/pages/section/[section].astro`** — same union, filtered by section.
- **`src/pages/rss.xml.js`** — include both collections and **fix the existing bug**: it currently reads `post.data.pubDate` and `post.data.description`, neither of which exists in the schema (`published` and `summary` do). Items will use `published` and an excerpt of `summary`/body, with `/mixins/<id>` links for mixins.

### Changed components

- **`ArticlePreview.astro`** — new optional `basePath` prop (default `/articles`), used to build the link. Its cover glob only covers articles, so mixins fall back to the generic cover image. That's accepted for now.
- **`SectionTab.astro`** — new optional `placement` prop (`'article' | 'pinned'`, default `'article'`). `'article'` keeps today's hero positioning; `'pinned'` renders it `position: fixed`, flush to the viewport edge (`left: 0`), `top: calc(var(--menuHeight) + 100px)`. The prop belongs on `SectionTab` rather than in `MixinCover` because Astro's scoped styles mean the parent cannot restyle the child's internal anchor.
- **`ArticleStats.astro`** — new optional `showAuthor` prop (default `true`) to suppress the avatar + name group, and a new optional `timeZone` prop (default `'UTC'`). Defaults keep article output byte-identical; the mixin page passes `showAuthor={false}` and `timeZone="America/New_York"`. The timezone prop is needed because `published` is a timestamp — formatting the mixin page's date in UTC while `DateTimeBug` renders New York time would disagree around midnight.

### Helper

- `src/scripts/utils.ts` gains a small `getPublishedFeed()` (or similar) that returns published articles and mixins merged, each tagged with its `basePath`, sorted newest → oldest. Tag pages, section pages, and RSS all use it so the merge logic lives in one place. `normalizeTag` is re-exported from here for callers that want a single import, but lives in `src/scripts/tags.ts` (above).

## Decisions left to the builder

- **Pagination UI.** Prev/next links plus "Page N of M"; no numbered list unless the mixin count grows. *Call: prev/next + count.*
- **Homepage strip placement.** Directly under the featured hero, above the article gallery, since mixins are the freshest content. *Call: above the gallery.*
- **Navigation to `/mixins`.** No change to `Menu.astro` (it has no section links today). Reachable from the homepage strip heading and from each mixin page. *Call: no Menu change.*
- **`MixinEntry` header.** Linked title, section link, `DateTimeBug`, then body — no mini-cover per entry. The mini-cover is for the individual mixin page only. *Call: simple entry header.*

## Resolved questions

1. **Mixin byline — none.** Mixins carry no `author` field and the mixin page hides the byline in `ArticleStats` via `showAuthor={false}`. No avatar is rendered, so the missing `russell-warner.png` never comes up.
2. **Timezone — `America/New_York`.** `DateTimeBug` renders in the fixed site timezone, and `ArticleStats` is given the same timezone on mixin pages so the two never disagree.
3. **`SectionTab` anchor — viewport edge.** `left: 0`, `position: fixed`, `top: calc(var(--menuHeight) + 100px)`.

## Known pre-existing issues (out of scope, noted)

- `Layout.astro` hardcodes `<title>{SITE_INFO.title}</title>` and ignores the `pageTitle` prop passed by `BasicHeader`. Affects every page, not just mixins. Not fixed here.
- `README.md` still describes the unmodified Astro starter (port 4321, `dist/`). Not fixed here.
