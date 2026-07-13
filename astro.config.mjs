// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://www.banapana.com',
  server: {
    port: 21141,
  },
  integrations: [mdx()],
  markdown: {
    shikiConfig: {
      // Change this to 'dracula', 'nord', or any other Shiki theme
      theme: 'github-light',
    },
  },
});
