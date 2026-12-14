import SectionTab from './SectionSymbol.astro';

export default {
  title: 'Components/SectionSymbol',
  component: SectionTab,
  argTypes: {
    section_slug: { control: 'text' },
    rotation: { control: 'number' },
  },
};

export const Default = {
  args: {
    section_slug: 'banapana',
    rotation: -3,
  },
};

// The mixin mini-cover placement: fixed to the viewport edge, below the menu.
export const Pinned = {
  args: {
    section_slug: 'its_thinking',
    rotation: 0,
    placement: 'pinned',
  },
};

export const Madeyoulook = {
  args: {
    section_slug: 'made_you_look',
    rotation: 3,
  },
};

export const Itsthinking = {
  args: {
    section_slug: 'its_thinking',
    rotation: 2,
  },
};

export const Mindcontrol = {
  args: {
    section_slug: 'mind_control',
    rotation: 4,
  },
};

export const DesignScience = {
  args: {
    section_slug: 'design_science',
    rotation: -3,
  },
};

export const Fabertising = {
  args: {
    section_slug: 'fabertising',
    rotation: -4,
  },
};

export const Socialbutterfly = {
  args: {
    section: 'social_butterfly',
    rotation: -4,
  },
};
