import { getCollection, type CollectionKey, type CollectionEntry } from 'astro:content';
import { sortByPublishedDesc } from './feed';

// Re-exported so callers that already import from here have a single import site.
export { normalizeTag } from './tags';

/**
 * Gets non-draft items from a collection (includes drafts during local dev IF the .env SHOW_DRAFTS)
 */
export async function getPublishedCollection<T extends CollectionKey>(collectionKey: T) {
  return await getCollection(collectionKey, ({ data }) => {
    if (import.meta.env.SHOW_DRAFTS === 'false') {
      return data.status !== 'draft';
    }
      return import.meta.env.DEV || data.status !== 'draft';
  });
}

/** Mixins per index page. Static build-time pagination; there is no infinite scroll. */
export const PAGE_SIZE = 25;

export interface FeedEntry {
  kind: 'article' | 'mixin';
  basePath: '/articles' | '/mixins';
  entry: CollectionEntry<'articles'> | CollectionEntry<'mixins'>;
}

/**
 * Articles and mixins merged into one newest-first feed, each carrying the base
 * path its links need. Tag pages, section pages and the RSS feed all read this so
 * the merge rule lives in exactly one place.
 */
export async function getPublishedFeed(): Promise<FeedEntry[]> {
  const [articles, mixins] = await Promise.all([
    getPublishedCollection('articles'),
    getPublishedCollection('mixins'),
  ]);

  const feed: FeedEntry[] = [
    ...articles.map(entry => ({ kind: 'article' as const, basePath: '/articles' as const, entry })),
    ...mixins.map(entry => ({ kind: 'mixin' as const, basePath: '/mixins' as const, entry })),
  ];

  return sortByPublishedDesc(feed, item => item.entry.data);
}

export function slugify(name: string): string {
	return name
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9 -]/g, '-')
		.replace(/ +/g, '-')
		.replace(/-{2,}/g, '-')
		.replace(/^-+|-+$/g, '');
}
