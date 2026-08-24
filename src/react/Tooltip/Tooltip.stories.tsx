import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Tooltip } from './Tooltip';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Tooltip> = {
  title: 'UI/Tooltip',
  component: Tooltip,
  parameters: { layout: 'centered' },
  args: { children: 'В колонке есть задачи, включая архивные' },
};

export default meta;

type Story = StoryObj<typeof Tooltip>;

export const Default: Story = {};

/** Пузырь ужимается по содержимому: max-width — потолок, а не ширина. */
export const ShortText: Story = { args: { children: 'Нет прав' } };
