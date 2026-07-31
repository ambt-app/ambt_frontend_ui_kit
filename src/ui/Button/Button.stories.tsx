import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from './Button';

/** Заглушка вместо иконок host'а: пакет иконки не поставляет. */
const PlaceholderIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <title>placeholder</title>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v10M7 12h10" strokeLinecap="round" />
  </svg>
);

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Button> = {
  title: 'UI/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  // Вариант с `to` рендерит react-router Link, которому нужен контекст роутера.
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    children: 'Button',
    variant: 'primary',
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'ghost', 'error'],
    },
    iconPosition: {
      control: 'inline-radio',
      options: ['left', 'right'],
    },
    icon: { control: false },
    to: { control: 'text' },
  },
};

export default meta;

type Story = StoryObj<typeof Button>;

/** Ряд из всех вариантов — быстрый визуальный диф по палитре. */
const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div>
);

export const Primary: Story = {
  args: { variant: 'primary' },
};

export const Secondary: Story = {
  args: { variant: 'secondary' },
};

export const Ghost: Story = {
  args: { variant: 'ghost' },
};

// Имя стори — Error, но идентификатор другой: `Error` затенял бы глобальный тип.
export const Destructive: Story = {
  name: 'Error',
  args: { variant: 'error' },
};

export const AllVariants: Story = {
  render: () => (
    <Row>
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="error">Error</Button>
    </Row>
  ),
};

export const Loading: Story = {
  args: { loading: true },
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="ghost" />
      <Button {...args} variant="error" />
    </Row>
  ),
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="ghost" />
      <Button {...args} variant="error" />
    </Row>
  ),
};

/** Визуально «выбранное» состояние из макета, не CSS `:active`. */
export const Active: Story = {
  args: { active: true },
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="ghost" />
      <Button {...args} variant="error" />
    </Row>
  ),
};

export const IconLeft: Story = {
  args: { icon: <PlaceholderIcon />, iconPosition: 'left', children: 'With icon' },
};

export const IconRight: Story = {
  args: { icon: <PlaceholderIcon />, iconPosition: 'right', children: 'With icon' },
};

export const IconOnly: Story = {
  args: {
    icon: <PlaceholderIcon />,
    iconOnly: true,
    children: undefined,
    'aria-label': 'Add',
  },
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="ghost" />
      <Button {...args} variant="error" />
    </Row>
  ),
};

export const IconOnlyStates: Story = {
  args: {
    icon: <PlaceholderIcon />,
    iconOnly: true,
    children: undefined,
    'aria-label': 'Add',
  },
  render: (args) => (
    <Row>
      <Button {...args} variant="ghost" />
      <Button {...args} variant="ghost" active />
      <Button {...args} variant="ghost" loading />
      <Button {...args} variant="ghost" disabled />
    </Row>
  ),
};
