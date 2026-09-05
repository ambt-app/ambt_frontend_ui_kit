import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Avatar } from './Avatar';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Avatar> = {
  title: 'UI/Avatar',
  component: Avatar,
  parameters: { layout: 'centered' },
  args: { children: 'КК', size: 24, tone: 'primary' },
  argTypes: {
    size: { control: 'inline-radio', options: [20, 24, 30] },
    tone: { control: 'inline-radio', options: ['primary', 'secondary', 'on-color'] },
  },
};

export default meta;

type Story = StoryObj<typeof Avatar>;

export const Default: Story = {};

export const Large: Story = { args: { size: 30 } };

/** Человека нет в справочнике организации — показываем прочерк, а не сырой id. */
export const Unknown: Story = { args: { children: '—' } };
