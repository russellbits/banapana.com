import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

import * as sass from 'sass';

const VIRTUAL_ID = 'virtual:component-scss';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

/**
 * Shows every component's inline `<style lang="scss">` block in Storybook.
 *
 * Why this exists: `@storybook-astro/framework` renders `.astro` components by
 * hand-extracting their `<style>` text and injecting it as plain CSS, because
 * Astro's compiler isn't reachable from Storybook's client-side transform. A
 * block carrying a `lang` attribute therefore never gets compiled — the framework
 * replaces it with a console warning and the component renders unstyled. The site
 * build is unaffected, because there Astro does the compiling.
 *
 * This plugin closes that gap by compiling the preprocessed blocks itself and
 * importing the result from `.storybook/preview.js`. It reads the `.astro` files
 * directly, so it does not depend on framework internals.
 *
 * Only blocks with a `lang` other than `css` are handled: plain `<style>` blocks
 * are already injected by the framework, and compiling them here too would
 * double-inject.
 *
 * Caveat shared with the framework's own plain-CSS injection: these rules are
 * injected unscoped, so component styles are not isolated from one another
 * inside Storybook. Class selectors match the SSR-rendered markup the same way.
 */
export function componentScss() {
  let root = process.cwd();

  /** Every `.astro` file under `src/`, recursively. */
  const astroFiles = (dir) => {
    const found = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) found.push(...astroFiles(full));
      else if (entry.name.endsWith('.astro')) found.push(full);
    }
    return found;
  };

  const styleBlock = /<style([^>]*)>([\s\S]*?)<\/style>/g;
  const scssLang = /\blang\s*=\s*["']?scss["']?/;

  return {
    name: 'storybook-component-scss',
    enforce: 'pre',

    configResolved(config) {
      root = config.root;
    },

    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },

    load(id) {
      if (id !== RESOLVED_ID) return null;

      const srcDir = join(root, 'src');
      let css = '';

      for (const file of astroFiles(srcDir)) {
        const source = readFileSync(file, 'utf8');
        styleBlock.lastIndex = 0;

        let match;
        let sawScss = false;
        while ((match = styleBlock.exec(source)) !== null) {
          const [, attributes, block] = match;
          if (!scssLang.test(attributes)) continue;
          sawScss = true;

          try {
            css += sass.compileString(block, {
              // Resolving from the .astro path keeps `@use './x'` relative to the
              // component, exactly as Astro compiles it.
              url: pathToFileURL(file),
              loadPaths: [srcDir],
            }).css;
          } catch (error) {
            this.warn(`[component-scss] ${relative(root, file)}: ${error.message}`);
          }
        }

        // Re-run when a component's styles change, so the preview hot-updates.
        if (sawScss) this.addWatchFile(file);
      }

      // Replace rather than append on re-evaluation, so HMR cannot stack copies.
      return `
const css = ${JSON.stringify(css)};
if (typeof document !== 'undefined' && css) {
  let el = document.head.querySelector('style[data-component-scss]');
  if (!el) {
    el = document.createElement('style');
    el.setAttribute('data-component-scss', '');
    document.head.appendChild(el);
  }
  el.textContent = css;
}
export default css;
`;
    },
  };
}
