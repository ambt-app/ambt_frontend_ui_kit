import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Card from './Card.vue';
import type { CardProps } from './model/types';

type CardArgs = CardProps & {
  default?: string;
};

const meta = {
  title: 'UI/Card',
  component: Card,
  parameters: {
    layout: 'centered',
  },
  args: {
    title: 'Title',
  },
  decorators: [
    () => ({
      template: '<div style="width: 400px"><story /></div>',
    }),
  ],
  render: (args) => ({
    components: { Card },
    setup: () => ({ args }),
    template: `
      <Card v-bind="args">
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Card>
    `,
  }),
} satisfies Meta<CardArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithContent: Story = {
  args: {
    title: 'Title',
    default: 'Card body content',
  },
};

export const TitleOnly: Story = {
  args: {
    title: 'Title',
  },
};

export const ContentOnly: Story = {
  args: {
    title: undefined,
    default: 'Card body without a title',
  },
  render: (args) => ({
    components: { Card },
    setup: () => ({ args }),
    template: `
      <Card>
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Card>
    `,
  }),
};
