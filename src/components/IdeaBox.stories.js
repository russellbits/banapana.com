import IdeaBox from './IdeaBox.astro';

const meta = {
  title: 'Components/IdeaBox',
  component: IdeaBox,
  argTypes: {
    side: {
      control: 'select',
      options: ['left', 'right'],
    },
  },
};

export default meta;

export const Default = {
  args: {
    side: 'right',
    // Pass the markup directly into the default slot via args
    slots: {
      default: `
        <h3>Key Takeaway</h3>
        <ul>
          <li>First important point in the sidebar.</li>
          <li>Second point with a <a href="#">mock link</a>.</li>
        </ul>
        <p>Some extra paragraph text inside the sidebar to test typography.</p>
      `,
    },
  },
};

export const LeftSidebar = {
  args: {
    ...Default.args,
    side: 'left',
  },
};
