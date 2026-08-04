import type { ReactNode } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Badge } from './Badge';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Badge> = {
  title: 'UI/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'Badge',
    status: 'brand',
  },
  argTypes: {
    status: {
      control: 'inline-radio',
      options: ['brand', 'success', 'error', 'warning', 'info', 'neutral'],
    },
  },
};

export default meta;

type Story = StoryObj<typeof Badge>;

/** Ряд из всех статусов — быстрый визуальный диф по палитре. */
const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div>
);

export const Brand: Story = {
  args: { status: 'brand', children: 'Brand' },
};

export const Success: Story = {
  args: { status: 'success', children: 'Success' },
};

export const ErrorStatus: Story = {
  name: 'Error',
  args: { status: 'error', children: 'Error' },
};

export const Warning: Story = {
  args: { status: 'warning', children: 'Warning' },
};

export const Info: Story = {
  args: { status: 'info', children: 'Info' },
};

export const Neutral: Story = {
  args: { status: 'neutral', children: 'Neutral' },
};

export const AllStatuses: Story = {
  render: () => (
    <Row>
      <Badge status="brand">Brand</Badge>
      <Badge status="success">Success</Badge>
      <Badge status="error">Error</Badge>
      <Badge status="warning">Warning</Badge>
      <Badge status="info">Info</Badge>
      <Badge status="neutral">Neutral</Badge>
    </Row>
  ),
};
