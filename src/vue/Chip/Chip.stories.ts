import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Chip from './Chip.vue';
import type { ChipProps } from './model/types';

type ChipArgs = ChipProps & {
  default?: string;
};

const meta = {
  title: 'UI/Chip',
  component: Chip,
  parameters: {
    layout: 'centered',
  },
  args: {
    default: 'Option',
    dismissible: true,
  },
  render: (args) => ({
    components: { Chip },
    setup: () => ({ args }),
    template: `
      <Chip v-bind="args" @dismiss="() => undefined">
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Chip>
    `,
  }),
} satisfies Meta<ChipArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutDismiss: Story = {
  args: {
    dismissible: false,
  },
  render: (args) => ({
    components: { Chip },
    setup: () => ({ args }),
    template: `
      <Chip v-bind="args">
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Chip>
    `,
  }),
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};
