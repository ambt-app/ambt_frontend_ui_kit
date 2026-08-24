import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import type { SpinnerProps } from './model/types';
import Spinner from './Spinner.vue';

const meta = {
  title: 'UI/Spinner',
  component: Spinner,
  parameters: { layout: 'centered' },
  args: { size: 14, tone: 'default' },
  argTypes: {
    size: { control: 'inline-radio', options: [12, 14] },
    tone: { control: 'inline-radio', options: ['default', 'on-color'] },
  },
  render: (args) => ({
    components: { Spinner },
    setup: () => ({ args }),
    template: '<Spinner v-bind="args" />',
  }),
} satisfies Meta<SpinnerProps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = { args: { size: 12 } };

/** На бренд-подложке серое кольцо тонет — для неё есть отдельный тон. */
export const OnColor: Story = {
  args: { tone: 'on-color' },
  render: (args) => ({
    components: { Spinner },
    setup: () => ({ args }),
    template: `
      <span style="display:inline-flex;align-items:center;justify-content:center;width:48px;height:32px;border-radius:var(--radius);background:var(--accent)">
        <Spinner v-bind="args" />
      </span>
    `,
  }),
};
