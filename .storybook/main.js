import { componentScss } from './component-scss.js';

export default {
  stories: ['../src/**/*.stories.@(js|jsx|ts|tsx|astro)'],
  framework: {
    name: '@storybook-astro/framework',
    options: {},
  },
  // `@storybook-astro/framework` cannot preprocess inline styles, so a component
  // using <style lang="scss"> renders unstyled here. This plugin supplies its
  // styles; see component-scss.js for why it is needed and what it does.
  viteFinal: async (config) => {
    config.plugins = [...(config.plugins ?? []), componentScss()];
    return config;
  },
};
