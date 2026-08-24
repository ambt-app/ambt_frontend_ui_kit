import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import type { SkeletonProps } from './model/types';
import Skeleton from './Skeleton.vue';

const meta = {
  title: 'UI/Skeleton',
  component: Skeleton,
  parameters: { layout: 'centered' },
  args: { shape: 'board-tile' },
  argTypes: {
    shape: { control: 'inline-radio', options: ['board-tile', 'kanban-card', 'table-row'] },
  },
  render: (args) => ({
    components: { Skeleton },
    setup: () => ({ args }),
    template: '<Skeleton v-bind="args" />',
  }),
} satisfies Meta<SkeletonProps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BoardTile: Story = {};

export const KanbanCard: Story = { args: { shape: 'kanban-card' } };

/** Строка тянется на всю ширину контейнера; 600 — ширина примера с артборда. */
export const TableRow: Story = {
  args: { shape: 'table-row' },
  render: (args) => ({
    components: { Skeleton },
    setup: () => ({ args }),
    template: `
      <div style="width:600px">
        <Skeleton v-bind="args" />
      </div>
    `,
  }),
};

/** Для сетки досок рисуется ровно один ряд: дальше список всё равно подменится данными. */
export const BoardGrid: Story = {
  args: { shape: 'board-tile' },
  render: (args) => ({
    components: { Skeleton },
    setup: () => ({ args }),
    template: `
      <div style="display:flex;gap:16px">
        <Skeleton v-bind="args" />
        <Skeleton v-bind="args" />
        <Skeleton v-bind="args" />
      </div>
    `,
  }),
};
