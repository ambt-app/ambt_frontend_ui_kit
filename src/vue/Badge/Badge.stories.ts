import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Badge from './Badge.vue';
import type { BadgeProps } from './model/types';

type BadgeArgs = BadgeProps & {
  default?: string;
};

const meta = {
  title: 'UI/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
  },
  args: {
    default: 'Badge',
    status: 'brand',
  },
  argTypes: {
    status: {
      control: 'inline-radio',
      options: ['brand', 'success', 'error', 'warning', 'info', 'neutral'],
    },
  },
  render: (args) => ({
    components: { Badge },
    setup: () => ({ args }),
    template: `
      <Badge v-bind="args">
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Badge>
    `,
  }),
} satisfies Meta<BadgeArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

const Row = {
  template: `
    <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap">
      <slot />
    </div>
  `,
};

export const Brand: Story = {
  args: { status: 'brand', default: 'Brand' },
};

export const Success: Story = {
  args: { status: 'success', default: 'Success' },
};

export const ErrorStatus: Story = {
  name: 'Error',
  args: { status: 'error', default: 'Error' },
};

export const Warning: Story = {
  args: { status: 'warning', default: 'Warning' },
};

export const Info: Story = {
  args: { status: 'info', default: 'Info' },
};

export const Neutral: Story = {
  args: { status: 'neutral', default: 'Neutral' },
};

export const AllStatuses: Story = {
  render: () => ({
    components: { Badge, Row },
    template: `
      <Row>
        <Badge status="brand">Brand</Badge>
        <Badge status="success">Success</Badge>
        <Badge status="error">Error</Badge>
        <Badge status="warning">Warning</Badge>
        <Badge status="info">Info</Badge>
        <Badge status="neutral">Neutral</Badge>
      </Row>
    `,
  }),
};
