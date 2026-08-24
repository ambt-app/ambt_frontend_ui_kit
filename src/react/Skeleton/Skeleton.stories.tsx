import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Skeleton } from './Skeleton';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Skeleton> = {
  title: 'UI/Skeleton',
  component: Skeleton,
  parameters: { layout: 'centered' },
  args: { shape: 'board-tile' },
  argTypes: {
    shape: { control: 'inline-radio', options: ['board-tile', 'kanban-card', 'table-row'] },
  },
};

export default meta;

type Story = StoryObj<typeof Skeleton>;

export const BoardTile: Story = {};

export const KanbanCard: Story = { args: { shape: 'kanban-card' } };

/** Строка тянется на всю ширину контейнера; 600 — ширина примера с артборда. */
export const TableRow: Story = {
  args: { shape: 'table-row' },
  render: (args) => (
    <div style={{ width: 600 }}>
      <Skeleton {...args} />
    </div>
  ),
};

/** Для сетки досок рисуется ровно один ряд: дальше список всё равно подменится данными. */
export const BoardGrid: Story = {
  args: { shape: 'board-tile' },
  render: (args) => (
    <div style={{ display: 'flex', gap: 16 }}>
      <Skeleton {...args} />
      <Skeleton {...args} />
      <Skeleton {...args} />
    </div>
  ),
};
