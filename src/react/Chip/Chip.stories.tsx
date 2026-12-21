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

/** Ушедший человек (кадр CH-3.8.3): пунктир и серый, ✕ жив. */
export const Gone: Story = {
  args: {
    gone: true,
    children: 'Бывший участник · не перейдёт',
    onDismiss: () => undefined,
  },
};

/** Гасится только ✕, чип остаётся как есть. */
export const DismissDisabled: Story = {
  args: {
    dismissDisabled: true,
    onDismiss: () => undefined,
  },
};
