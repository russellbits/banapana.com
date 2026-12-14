// src/components/MixinCover.stories.js
import MixinCover from './MixinCover.astro';

export default {
  title: 'Components/MixinCover',
  component: MixinCover,
  argTypes: {
    title: { control: 'text' },
    published: { control: 'date' },
    section_slug: { control: 'text' },
  },
};

export const Default = {
  args: {
    title: 'Pi Durable Plus Orca Bots',
    published: '2026-03-05T14:30:00Z',
    section_slug: 'banapana',
  },
};

export const MindControl = {
  args: {
    title: 'LLMs Are Teaching Us Cognitive Science',
    published: '2026-03-04T19:15:00Z',
    section_slug: 'mind_control',
  },
};

export const ItsThinking = {
  args: {
    title: 'LLMs Are Teaching Us Cognitive Science',
    published: '2026-03-04T19:15:00Z',
    section_slug: 'its_thinking',
  },
};

export const Fabiertising = {
  args: {
    title: 'More Scamtube Alerts!',
    published: '2026-03-04T19:15:00Z',
    section_slug: 'fabertising',
  },
};
