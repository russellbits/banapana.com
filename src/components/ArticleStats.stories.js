// src/components/ArticleStats.stories.js
import ArticleStats from './ArticleStats.astro';
/*
const { author = '', wordCount = 0, published = '', section = '', color = '' } = Astro.props
*/

export default {
  title: 'Components/ArticleStats',
  component: ArticleStats,
  // Define default controls for the Storybook playground
  argTypes: {
    author: { control: 'text' },
    wordCount: { control: 'number' },
    published: { control: 'text' },
    section: { control: 'text' },
    color: { control: 'color' },
  },
};

// 1. The Default/Standard Story
export const Default = {
  args: {
    author: 'R.E. Warner',
    wordCount: 3240,
    published: `2026-03-12T00:00:00.000Z`,
    section: 'Made You Look',
    color: '#10b981', // Emerald green
  },
};
