import { type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { PriorityIcon } from '../PriorityIcon';
import { CellButton } from './CellButton';

/** Ячейка таблицы «Задач»: поля 10 0, кегль 13.5 — как в `TableScreen` (NF-25). */
const Cell = ({ width, children }: { width: number; children: ReactNode }) => (
  <div style={{ width, padding: '10px 0', fontSize: 13.5, color: 'var(--ink)' }}>{children}</div>
);

const meta: Meta<typeof CellButton> = {
  title: 'UI/CellButton',
  component: CellButton,
  parameters: { layout: 'centered' },
  args: { haspopup: 'listbox', 'aria-label': 'Исполнитель: Т. Алиев', children: 'Т. Алиев' },
  render: (args) => (
    <Cell width={180}>
      <CellButton {...args} />
    </Cell>
  ),
};

export default meta;

type Story = StoryObj<typeof CellButton>;

/** В покое — как текст ячейки; наведите или сфокусируйте — рамка и шеврон. */
export const Default: Story = {};

export const Open: Story = { args: { open: true } };

/** NF-25 · `ed="saving"`: значение 0.7, индикатор вместо шеврона. */
export const Saving: Story = { args: { saving: true } };

/** «Приоритет» — только значок 15. */
export const IconOnly: Story = {
  args: {
    'aria-label': 'Приоритет: высокий',
    children: undefined,
    icon: <PriorityIcon level="high" size={15} />,
  },
  render: (args) => (
    <Cell width={32}>
      <CellButton {...args} />
    </Cell>
  ),
};

/** Длинное значение обрезается многоточием, шеврон остаётся. */
export const Long: Story = {
  args: {
    'aria-label': 'Метка: инфраструктура-и-эксплуатация',
    children: 'инфраструктура-и-эксплуатация',
  },
  render: (args) => (
    <Cell width={110}>
      <CellButton {...args} />
    </Cell>
  ),
};

/** Две правимые ячейки рядом с зазором 12: зоны нажатия касаются, не перекрываются. */
export const Neighbours: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12 }}>
      <Cell width={140}>
        <CellButton {...args} />
      </Cell>
      <Cell width={100}>
        <CellButton haspopup="dialog" aria-label="Срок: 12 авг">
          12 авг
        </CellButton>
      </Cell>
    </div>
  ),
};

/** Открытие по Enter / Space / щелчку переключает `open` (пикер — у потребителя). */
export const Toggle: Story = {
  render: (args) => {
    const [open, setOpen] = useState(false);
    return (
      <Cell width={180}>
        <CellButton {...args} open={open} onClick={() => setOpen((v) => !v)} />
      </Cell>
    );
  },
};
