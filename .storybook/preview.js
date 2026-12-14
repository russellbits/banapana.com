// Compiles every component's <style lang="scss"> block and injects it, since the
// Astro framework preset cannot preprocess inline styles. See component-scss.js.
import '../src/styles/house.scss';
import 'virtual:component-scss';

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
