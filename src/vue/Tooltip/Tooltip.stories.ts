import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import type { TooltipProps } from './model/types';
import Tooltip from './Tooltip.vue';

const meta = {
  title: 'UI/Tooltip',
  component: Tooltip,
  parameters: { layout: 'centered' },
  args: {
    content: 'Ждём от заказчика тексты писем на трёх языках — без них шаблоны не собрать.',
  },
  argTypes: { focusTarget: { control: false } },
  render: (args) => ({
    components: { Tooltip },
    setup: () => ({ args }),
    template:
      '<Tooltip v-bind="args"><button type="button" style="padding: 6px 12px">Наведите или дойдите Tab</button></Tooltip>',
  }),
} satisfies Meta<TooltipProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Подсказка у самого фокусируемого элемента. */
export const Default: Story = {};
