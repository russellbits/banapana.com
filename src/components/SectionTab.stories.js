import SectionTab from './SectionTab.astro';

export default {
  title: 'Components/SectionTab',
  component: SectionTab,
  argTypes: {
    section: { control: 'text' },
    rotation: { control: 'number' },
  },
};

export const Default = {
  args: {
    section: 'banapana',
    rotation: -3,
  },
};

export const Madeyoulook = {
  args: {
    section: 'made_you_look',
    rotation: 3,
  },
};

export const Itsthinking = {
  args: {
    section: 'its_thinking',
    rotation: 2,
  },
};

export const Mindcontrol = {
  args: {
    section: 'mind_control',
    rotation: 4,
  },
};

export const DesignScience = {
  args: {
    section: 'design_science',
    rotation: -3,
  },
};

export const Fabertising = {
  args: {
    section: 'fabertising',
    rotation: -4,
  },
};

export const Socialbutterfly = {
  args: {
    section: 'social_butterfly',
    rotation: -4,
  },
};
