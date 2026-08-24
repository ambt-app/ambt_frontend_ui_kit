import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Tooltip from './Tooltip.vue';

type TooltipArgs = { default: string };

const meta = {
  title: 'UI/Tooltip',
  component: Tooltip,
  parameters: { layout: 'centered' },
  args: { default: 'В колонке есть задачи, включая архивные' },
  render: (args) => ({
    components: { Tooltip },
    setup: () => ({ args }),
    template: '<Tooltip>{{ args.default }}</Tooltip>',
  }),
} satisfies Meta<TooltipArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Пузырь ужимается по содержимому: max-width — потолок, а не ширина. */
export const ShortText: Story = { args: { default: 'Нет прав' } };
