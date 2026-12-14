import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
// Relative on purpose: `utils.ts` imports `astro:content`, which cannot be
// imported into the file that defines the collections.
import { normalizeTag } from './scripts/tags';

function deduplicatedGlobLoader(options: Parameters<typeof glob>[0]) {
  const baseLoader = glob(options);
  const originalLoad = baseLoader.load;

  baseLoader.load = async (context) => {
    await originalLoad(context);

    const keys = context.store.keys();
    const mdxDirectories = new Set<string>();

    // 1. Map out directories containing an MDX file
    for (const key of keys) {
      if (key.endsWith('.mdx')) {
        const dir = key.replace(/\/article\.mdx$/i, '');
        mdxDirectories.add(dir);
      }
    }

    // 2. Clear out the duplicates and format the survivors cleanly
    for (const key of keys) {
      const isMd = key.endsWith('.md');
      const isMdx = key.endsWith('.mdx');
      const dir = key.replace(/\/article\.(md|mdx)$/i, '');

      if (isMd && mdxDirectories.has(dir)) {
        // Drop the .md file completely if .mdx exists
        context.store.delete(key);
      } else if (isMd || isMdx) {
        // Clean the ID for the surviving entry so it is strictly the folder name
        const entry = context.store.get(key);
        if (entry) {
          context.store.delete(key); // Evict old extension key

          context.store.set({
            ...entry,
            id: dir // Sets the ID to exactly "le-grande-bibliotheque-and-the-future-with-ai"
          });
        }
      }
    }
  };

  return baseLoader;
}

const articles = defineCollection({
  loader: deduplicatedGlobLoader({
    pattern: '**/article.{md,mdx}',
    base: './src/content/articles',
    generateId: ({ entry }) => entry // Keep extension initially so loader can filter
  }),
  schema: ({ image }) => z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    created: z.coerce.date().optional(),
    modified: z.coerce.date().optional(),
    published: z.coerce.date().optional(),
    author: z.string().optional(),
    summary: z.string().optional(),
    section: z.enum(['fabertising','its_thinking','design_science', 'made_you_look', 'mind_control','social_butterfly','banapana']).default('banapana'),
    tags: z.array(z.string()).optional(),
    status: z.string().optional(),
    cover: image().optional(), // Now this will work flawlessly!
  })
});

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
