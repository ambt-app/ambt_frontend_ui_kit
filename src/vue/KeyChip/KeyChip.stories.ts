import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import KeyChip from './KeyChip.vue';
import type { KeyChipProps } from './model/types';

type KeyChipArgs = KeyChipProps & { default?: string };

const meta = {
  title: 'UI/KeyChip',
  component: KeyChip,
  parameters: { layout: 'centered' },
  args: { default: 'DEV', variant: 'bordered', size: 11.5 },
  argTypes: {
    variant: { control: 'inline-radio', options: ['bordered', 'plain'] },
    size: { control: 'inline-radio', options: [12.5, 11.5, 11] },
  },
  render: (args) => ({
    components: { KeyChip },
    setup: () => ({ args }),
    template: '<KeyChip v-bind="args">{{ args.default }}</KeyChip>',
  }),
} satisfies Meta<KeyChipArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Bordered: Story = {};

export const Plain: Story = { args: { variant: 'plain' } };

/** Ключ задачи целиком — то же начертание, что и у префикса доски. */
export const TaskKey: Story = { args: { default: 'DEV-14', variant: 'plain', size: 11 } };

/** Ключ в шапке шторки задачи — крупнее строчного (прототип :1085). */
export const DrawerKey: Story = { args: { default: 'DEV-14', variant: 'plain', size: 12.5 } };
