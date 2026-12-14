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
    section_slug: { control: 'text' },
  },
};

export const Default = {
  args: {
    author: 'R.E. Warner',
    wordCount: 3240,
    published: `2026-03-12T00:00:00.000Z`,
    section_slug: 'banapana',
  },
};

// Mixins carry no byline, so the avatar + name group is suppressed. The
// timezone is passed so this date cannot disagree with DateTimeBug.
export const NoByline = {
  args: {
    word_count: 120,
    published: `2026-03-05T14:30:00.000Z`,
    section_slug: 'its_thinking',
    showAuthor: false,
    timeZone: 'America/New_York',
  },
};

// 1. The Default/Standard Story
export const Made_You_Look = {
  args: {
    author: 'R.E. Warner',
    wordCount: 3240,
    published: `2026-03-12T00:00:00.000Z`,
    section_slug: 'made-you-look',
  },
};

// 2. The Mind COntrol section version
export const Mind_Control = {
  args: {
    author: 'R.E. Warner',
    wordCount: 1240,
    published: `2026-06-12T00:00:00.000Z`,
    section_slug: 'mind-control',
  },
};
