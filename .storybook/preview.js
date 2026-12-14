// Compiles every component's <style lang="scss"> block and injects it, since the
// Astro framework preset cannot preprocess inline styles. See component-scss.js.
import '../src/styles/house.scss';
import 'virtual:component-scss';

// @storybook-astro/framework warns that it is "Skipping" every preprocessed
// <style> block it meets, because it cannot reach a preprocessor. That message is
// false for this project: .storybook/component-scss.js compiles those blocks and
// injects the result, so the styles do render. Filter out only that one message
// and pass every other console.warn through to the original.
const originalWarn = console.warn;
if (!originalWarn.__banapanaScssSkipFilter) {
  const filteredWarn = (...args) => {
    const isScssSkipWarning = args.some(
      (arg) =>
        typeof arg === 'string' &&
        arg.includes('[storybook-astro] Skipping <style lang="scss">')
    );
    if (isScssSkipWarning) return;
    originalWarn.apply(console, args);
  };
  filteredWarn.__banapanaScssSkipFilter = true;
  console.warn = filteredWarn;
}

const preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
