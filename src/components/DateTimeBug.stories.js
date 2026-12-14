// src/components/DateTimeBug.stories.js
import DateTimeBug from './DateTimeBug.astro';

export default {
  title: 'Components/DateTimeBug',
  component: DateTimeBug,
  argTypes: {
    timestamp: { control: 'date' },
    section_slug: { control: 'text' },
  },
};

// 2026-03-05T14:30:00Z is 09:30 in America/New_York.
export const Default = {
  args: {
    timestamp: '2026-03-05T14:30:00Z',
    section_slug: 'its_thinking',
  },
};

// 2026-03-05T02:30:00Z is 21:30 on March 4 in America/New_York — the day rolls back.
export const AcrossMidnight = {
  args: {
    timestamp: '2026-03-05T02:30:00Z',
    section_slug: 'mind_control',
  },
};

// Review Focus #1: a mixin with no published date renders no pill at all —
// never the string "Invalid Date".
export const NoTimestamp = {
  args: {
    section_slug: 'its_thinking',
  },
};
