import ArticleCover from './ArticleCover.astro';

export default {
  title: 'Components/ArticleCover',
  component: ArticleCover,
  argTypes: {
    title: { control: 'text' },
    subtitle: { control: 'text' },
    published: { control: 'date' },
    coverImage: { control: 'text' },
    sectionColor: { control: 'color' },
  },
};

export const Default = {
  args: {
    title: "I'm So Awesome",
    subtitle: "So Awesome that I am using Astro and LOVING it!",
    published: 1791664927338,
    coverImage: "",
    sectionColor: "#5EC035",
  },
};
