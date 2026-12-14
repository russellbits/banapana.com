import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkAttributes from 'remark-attributes';

export default defineConfig({
  site: 'https://www.banapana.com',
  server: {
    port: 21141,
  },
  outDir: './build',
  integrations: [mdx()],
  // Six tag routes were renamed when tag normalization shipped (R1). Without these
  // the old URLs stay on the FTP target as frozen listings — deploy keeps remote
  // files. Astro writes meta-refresh pages at the old paths for a static build.
  redirects: {
    '/tags/at&t': '/tags/at_t',
    '/tags/cognitive sovereignty': '/tags/cognitive_sovereignty',
    '/tags/marshall_mcLuhan': '/tags/marshall_mcluhan',
    '/tags/montañez': '/tags/montanez',
    '/tags/star-trek': '/tags/star_trek',
    '/tags/star-wars': '/tags/star_wars',
  },
  markdown: {
    processor: unified({
      remarkPlugins: [
        remarkMath,
        [remarkAttributes, { mdx: true }]
      ],
      rehypePlugins: [rehypeKatex],
    }),
    shikiConfig: {
      theme: 'github-light',
    },
  },
});
