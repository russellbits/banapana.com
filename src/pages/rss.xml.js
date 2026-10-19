import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

export async function GET(context) {
  const posts = await getCollection('articles');

  return rss({
    title: 'Banapana',
    description: 'The Latest From Our Minds on Media',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      // Use post.id instead of post.slug
      link: `/articles/${post.id}/`,
    })),
    customData: `<language>en-us</language>`,
  });
}
