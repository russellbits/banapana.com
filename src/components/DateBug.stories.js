// src/components/DateBug.stories.js
import DateBug from './DateBug.astro';

export default {
  title: 'Components/DateBug',
  component: DateBug,
  argTypes: {
    // 1. Change 'date' to 'timestamp'
    timestamp: { control: 'date' },
  },
};

export const Default = {
  args: {
    // 2. Pass a Unix timestamp number (or Date object) to match the new prop name
    timestamp: 1791664927338,
  },
};

export const DesignScience = {
  args: {
    timestamp: 1791578560664,
    sectionColor: '#EBAF00',
  },
};

export const Fabertising = {
  args: {
    // String dates like this will now map perfectly to your normalization logic
    timestamp: '2025-10-08',
    sectionColor: '#E042E0',
  },
};
