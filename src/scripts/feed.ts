/**
 * Pure list/format helpers for the mixin feed.
 *
 * Dependency-free on purpose: components, pages and `rss.xml.js` all import
 * this, and none of them should reach `astro:content` through here.
 */
import { normalizeTag } from './tags';

/** The site renders every mixin timestamp in this zone, never the build machine's. */
export const SITE_TIMEZONE = 'America/New_York';

type Dated = { published?: Date; created?: Date };

function asDated(item: unknown): Dated {
  return (item as { data?: Dated })?.data ?? {};
}

/**
 * Renders `MMM d HH:mm` in 24-hour time, e.g. `MAR 5 09:30`.
 *
 * `formatToParts` is required because `Intl` renders en-US as `Mar 5, 09:30`.
 * `hourCycle: 'h23'` (not `hour12: false`) is required so midnight is `00:00`
 * rather than `24:00`.
 */
export function formatMixinDateTime(
  timestamp: Date | string | number | null | undefined,
  timeZone: string = SITE_TIMEZONE,
): string {
  if (timestamp === undefined || timestamp === null || timestamp === '') return '';
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    hourCycle: 'h23', timeZone,
  }).formatToParts(date);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '';
  return `${get('month').toUpperCase()} ${get('day')} ${get('hour')}:${get('minute')}`;
}

/**
 * Newest first. Entries with neither `published` nor `created` sort last
 * rather than producing `Invalid Date` comparisons.
 */
export function sortByPublishedDesc<T>(
  items: T[],
  getData: (item: T) => Dated = asDated,
): T[] {
  const time = (item: T): number => {
    const data = getData(item);
    return (data?.published ?? data?.created)?.getTime() ?? 0;
  };
  return [...items].sort((a, b) => time(b) - time(a));
}

export function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

/** At least 1, so an empty feed still renders "Page 1 of 1". */
export function totalPages(count: number, pageSize: number): number {
  return Math.max(1, Math.ceil(count / pageSize));
}

/** Every tag across every entry, normalized, deduped and sorted. */
export function collectTags(entries: { data: { tags?: string[] } }[]): string[] {
  const tags = entries
    .flatMap(entry => entry.data?.tags ?? [])
    .map(normalizeTag)
    .filter(Boolean);
  return [...new Set(tags)].sort();
}

/**
 * Plain-text summary of markdown, for feed descriptions.
 *
 * Only `*` drives emphasis. `_` is left alone on purpose: this site uses
 * snake_case identifiers inside prose, and treating `_` as emphatic would
 * turn `web_development` into `webdevelopment`.
 */
/**
 * The zone that renders a date-only frontmatter value back as the date written.
 *
 * `published: 2026-06-17` is coerced by `z.coerce.date()` to UTC midnight, so
 * formatting it in UTC yields the 17th, while formatting it in any zone behind
 * UTC yields the 16th. Article previews therefore default to this instead of
 * the machine timezone, which made one commit render different dates on a
 * laptop and on the CI runner.
 */
export const DATE_ONLY_TIMEZONE = 'UTC';

/**
 * Preview date: `MMM d, yyyy` upper-cased, e.g. `DEC 19, 2023`.
 *
 * Returns `''` for a missing or unparseable date — a preview must never render
 * the string "Invalid Date". The default zone is `DATE_ONLY_TIMEZONE` rather
 * than the machine's; mixin previews pass `SITE_TIMEZONE` explicitly so they
 * cannot disagree with the mixin's own page.
 */
export function formatPreviewDate(
  published: Date | string | number | null | undefined,
  timeZone: string = DATE_ONLY_TIMEZONE,
): string {
  if (published === undefined || published === null || published === '') return '';
  const date = published instanceof Date ? published : new Date(published);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    timeZone,
  }).toUpperCase();
}

/**
 * A feed item's description.
 *
 * A blank or dash-only `summary` is an editorial placeholder rather than a
 * description, so it falls through to an excerpt of the body.
 */
export function feedDescription(summary: string | undefined, body: string | undefined): string {
  const trimmed = summary?.trim();
  if (trimmed && !/^-+$/.test(trimmed)) return trimmed;
  return excerpt(body ?? '');
}

export function excerpt(markdown: string, maxChars = 200): string {
  const text = markdown
    // MDX bodies open with `import`/`export` lines; they are code, not prose.
    .replace(/^\s*(?:import|export)\s.*$/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`{1,3}([^`]*)`{1,3}/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}(?:[-*+]|\d+\.)\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars).trimEnd()}…`;
}
