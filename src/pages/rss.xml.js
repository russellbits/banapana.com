import rss from '@astrojs/rss';
import { getPublishedFeed } from '@scripts/utils.ts';
import { feedDescription } from '@scripts/feed';

export async function GET(context) {
  const feed = await getPublishedFeed();

  return rss({
    title: 'Banapana',
    description: 'The Latest From Our Minds on Media',
    site: context.site,
    items: feed.map(({ entry, basePath }) => ({
      title: entry.data.title,
      // Two articles carry only `created`; without the fallback their items would
      // have no date at all, and the sort already orders by `published ?? created`.
      pubDate: entry.data.published ?? entry.data.created,
      description: feedDescription(entry.data.summary, entry.body),
      link: `${basePath}/${entry.id}/`,
    })),
    customData: `<language>en-us</language>`,
  });
}
