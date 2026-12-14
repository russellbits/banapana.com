/**
 * Normalizes a tag to lower_snake_case so mixins and articles share one tag page.
 *
 * Diacritics are folded rather than stripped: without the NFD step a tag like
 * `montañez` would collapse to `monta_ez`, destroying the name in the URL.
 *
 * Dependency-free on purpose — `src/content.config.ts` imports this, and
 * `src/scripts/utils.ts` (which imports `astro:content`) must not be pulled in.
 */
export function normalizeTag(tag: string): string {
  return tag
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Normalize a tag list: normalize each value, drop any that normalize to nothing
 * (a tag like `"!!!"` would otherwise link to `/tags/`), and de-duplicate by
 * normalized value so `["AI", "ai"]` cannot render two pills pointing at one page.
 * First-seen order is preserved.
 */
export function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags.map(normalizeTag).filter(Boolean))];
}
