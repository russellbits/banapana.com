import Tags from './Tags.astro';

export default {
  title: 'Components/Tags',
  component: Tags,
  argTypes: {
    sectionColor: { control: 'color' },
    tags: { control: 'object' },
  },
};

export const Default = {
  args: {
    tags: ['web_development', 'astro', 'javascript_tips', 'storybook_tutorial'],
    sectionColor: '#10b981', // Emerald green
  },
};

export const SpicyOrange = {
  args: {
    tags: ['hot news', 'trending', 'css'],
    sectionColor: '#f97316', // Orange
  },
};
