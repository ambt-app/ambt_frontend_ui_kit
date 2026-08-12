import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Chip } from './Chip';

const meta: Meta<typeof Chip> = {
  title: 'UI/Chip',
  component: Chip,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'Option',
    dismissible: true,
  },
};

export default meta;

type Story = StoryObj<typeof Chip>;

export const Default: Story = {};

export const WithoutDismiss: Story = {
  args: {
    dismissible: false,
    onDismiss: undefined,
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    onDismiss: () => undefined,
  },
};
