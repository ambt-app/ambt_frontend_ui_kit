import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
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
    titleAs: 'p',
  },
  argTypes: {
    titleAs: {
      control: 'select',
      options: ['p', 'div', 'h2', 'h3', 'h4'],
    },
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

export const WithActions: Story = {
  args: {
    title: 'Личные данные',
    actions: (
      <Button variant="ghost" size="small">
        Редактировать
      </Button>
    ),
    children: <p style={{ margin: 0, color: 'var(--muted)' }}>Card body content</p>,
  },
};

export const TitleAsDiv: Story = {
  args: {
    title: (
      <>
        <span>Title</span>
        <span style={{ marginLeft: 8, color: 'var(--muted)' }}>badge</span>
      </>
    ),
    titleAs: 'div',
    children: <p style={{ margin: 0, color: 'var(--muted)' }}>Card body content</p>,
  },
};
