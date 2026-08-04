import { getCollection, type CollectionKey } from 'astro:content';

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

export function slugify(name: string): string {
	return name
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9 -]/g, '-')
		.replace(/ +/g, '-')
		.replace(/-{2,}/g, '-')
		.replace(/^-+|-+$/g, '');
}
