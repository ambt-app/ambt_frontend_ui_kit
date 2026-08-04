import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Card } from './Card';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Card> = {
  title: 'UI/Card',
  component: Card,
  parameters: {
    layout: 'centered',
  },
  args: {
    title: 'Title',
  },
  decorators: [
    (Story) => (
      <div style={{ width: 400 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {};

export const WithContent: Story = {
  args: {
    title: 'Title',
    children: <p style={{ margin: 0, color: 'var(--muted)' }}>Card body content</p>,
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
    children: <p style={{ margin: 0, color: 'var(--muted)' }}>Card body without a title</p>,
  },
};
