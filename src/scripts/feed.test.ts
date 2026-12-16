import { describe, expect, it } from 'vitest';
import {
  SITE_TIMEZONE, collectTags, excerpt, feedDescription, formatMixinDateTime,
  formatPreviewDate, paginate, sortByPublishedDesc, totalPages,
} from './feed';

const at = (iso: string) => ({ data: { published: new Date(iso) } });

/**
 * Runs `fn` with the process timezone forced to `tz`, then restores it.
 *
 * Node re-reads `process.env.TZ` at call time, so this is enough to simulate a
 * differently-configured build machine. The restore must `delete` rather than
 * assign when there was no original value: assigning `undefined` would set the
 * variable to the literal string "undefined".
 */
const withMachineTimeZone = <T>(tz: string, fn: () => T): T => {
  const original = process.env.TZ;
  process.env.TZ = tz;
  try {
    return fn();
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
};

describe('formatMixinDateTime', () => {
  it('renders MMM d HH:mm in site timezone', () =>
    expect(formatMixinDateTime(new Date('2026-03-05T14:30:00Z'))).toBe('MAR 5 09:30'));
  it('uses 24-hour time and rolls the day back across midnight', () =>
    expect(formatMixinDateTime(new Date('2026-03-05T02:30:00Z'))).toBe('MAR 4 21:30'));
  it('renders midnight as 00:00, not 24:00', () =>
    expect(formatMixinDateTime(new Date('2026-03-05T05:00:00Z'))).toBe('MAR 5 00:00'));
  it('handles the DST fall-back boundary', () => {
    expect(formatMixinDateTime(new Date('2026-11-01T06:30:00Z'))).toBe('NOV 1 01:30');
    expect(formatMixinDateTime(new Date('2026-11-01T07:30:00Z'))).toBe('NOV 1 02:30');
  });
  it('returns empty string for a missing timestamp', () =>
    expect(formatMixinDateTime(undefined)).toBe(''));
  it('defaults to the site timezone', () =>
    expect(formatMixinDateTime(new Date('2026-03-05T14:30:00Z'), SITE_TIMEZONE)).toBe('MAR 5 09:30'));
});

describe('sortByPublishedDesc', () => {
  it('sorts newest first', () => {
    const out = sortByPublishedDesc([at('2026-01-01T00:00:00Z'), at('2026-03-01T00:00:00Z')]);
    expect(out[0].data.published!.toISOString()).toBe('2026-03-01T00:00:00.000Z');
  });
  it('sorts entries with no published date to the end', () => {
    const out = sortByPublishedDesc([{ data: {} }, at('2026-01-01T00:00:00Z')]);
    expect(out[out.length - 1].data.published).toBeUndefined();
  });
  it('accepts a data selector', () => {
    const feed = [
      { entry: { data: { published: new Date('2026-01-01T00:00:00Z') } } },
      { entry: { data: { published: new Date('2026-03-01T00:00:00Z') } } },
    ];
    const out = sortByPublishedDesc(feed, i => i.entry.data);
    expect(out[0].entry.data.published!.toISOString()).toBe('2026-03-01T00:00:00.000Z');
  });
});

describe('paginate / totalPages', () => {
  const items = Array.from({ length: 26 }, (_, i) => i);
  it('page 1 takes the first 25', () => expect(paginate(items, 1, 25)).toEqual(items.slice(0, 25)));
  it('page 2 takes the remainder', () => expect(paginate(items, 2, 25)).toEqual([25]));
  it('out-of-range page is empty', () => expect(paginate(items, 3, 25)).toEqual([]));
  it('totalPages rounds up', () => expect(totalPages(26, 25)).toBe(2));
  it('totalPages is at least 1 when empty', () => expect(totalPages(0, 25)).toBe(1));
  it('fewer than one page yields one page', () => expect(totalPages(3, 25)).toBe(1));
});

describe('collectTags', () => {
  it('flattens, normalizes, dedupes and sorts', () =>
    expect(collectTags([
      { data: { tags: ['AI', 'alignment'] } },
      { data: { tags: ['ai', 'Cognitive Sovereignty'] } },
      { data: {} },
    ])).toEqual(['ai', 'alignment', 'cognitive_sovereignty']));
});

describe('excerpt', () => {
  it('strips markdown and truncates', () =>
    expect(excerpt('# Hi\n\n**Bold** [link](https://x.test)', 20)).toBe('Hi Bold link'));
  it('strips a leading MDX import block', () =>
    expect(excerpt("import Figure from '@components/Figure.astro'\nimport cover from './media/cover.jpg'\n\nexport const x = 1\n\nReal prose here."))
      .toBe('Real prose here.'));
});

describe('formatPreviewDate', () => {
  it('renders upper-cased MMM d, yyyy', () =>
    expect(formatPreviewDate(new Date('2026-03-05T14:30:00Z'), 'UTC')).toBe('MAR 5, 2026'));
  it('returns empty for a missing date', () =>
    expect(formatPreviewDate(undefined)).toBe(''));
  it('returns empty for an unparseable date, never "INVALID DATE"', () =>
    expect(formatPreviewDate('not-a-date')).toBe(''));
  it('returns empty for an empty string', () =>
    expect(formatPreviewDate('')).toBe(''));
  it('honours an explicit timezone so a preview cannot disagree with DateTimeBug', () =>
    expect(formatPreviewDate(new Date('2026-03-05T02:30:00Z'), SITE_TIMEZONE)).toBe('MAR 4, 2026'));
  it('defaults to UTC rather than the machine timezone', () => {
    // 02:30Z is still the 5th in UTC but already the 4th in New York, so this
    // distinguishes a fixed default from a machine-dependent one.
    const nearMidnight = new Date('2026-03-05T02:30:00Z');
    expect(formatPreviewDate(nearMidnight)).toBe('MAR 5, 2026');
    expect(withMachineTimeZone('America/New_York', () => formatPreviewDate(nearMidnight)))
      .toBe('MAR 5, 2026');
  });
  it('renders a date-only value identically whatever the build machine timezone is', () => {
    // Date-only frontmatter coerces to UTC midnight. Under a machine-timezone
    // default, a build machine behind UTC rendered the previous day, so the same
    // commit produced different dates on a laptop and on the CI runner.
    const dateOnly = new Date('2026-06-17T00:00:00Z');
    const inNewYork = withMachineTimeZone('America/New_York', () => formatPreviewDate(dateOnly));
    const inUtc = withMachineTimeZone('UTC', () => formatPreviewDate(dateOnly));
    expect(inNewYork).toBe(inUtc);
  });
});

describe('feedDescription', () => {
  it('keeps a real summary', () =>
    expect(feedDescription('Real summary', 'Body text')).toBe('Real summary'));
  it('treats a blank summary as absent', () =>
    expect(feedDescription('', 'Body text')).toBe('Body text'));
  it('treats a whitespace-only summary as absent', () =>
    expect(feedDescription('   ', 'Body text')).toBe('Body text'));
  it('treats a dash-only placeholder summary as absent', () =>
    expect(feedDescription('--', 'Body text')).toBe('Body text'));
  it('falls back to an excerpt when there is no summary', () =>
    expect(feedDescription(undefined, 'Body text')).toBe('Body text'));
  it('strips imports from the excerpt it falls back to', () =>
    expect(feedDescription('', "import Figure from '@components/Figure.astro'\n\nReal prose."))
      .toBe('Real prose.'));
});
