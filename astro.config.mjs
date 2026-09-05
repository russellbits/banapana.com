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
