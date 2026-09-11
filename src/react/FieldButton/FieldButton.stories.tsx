import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { FieldButton } from './FieldButton';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof FieldButton> = {
  title: 'UI/FieldButton',
  component: FieldButton,
  parameters: { layout: 'centered' },
  args: { label: 'Доска', value: 'Разработка', tone: 'normal', haspopup: 'dialog' },
  argTypes: {
    tone: { control: 'inline-radio', options: ['normal', 'muted', 'danger', 'warning'] },
    haspopup: { control: 'inline-radio', options: ['dialog', 'listbox'] },
    value: { control: 'text' },
  },
  // Ширина витрины — не значение кита: плашка занимает ячейку сетки потребителя.
  decorators: [
    (Story) => (
      <div style={{ width: 180 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof FieldButton>;

export const Default: Story = {};

/** Значения нет — `--sub` (прототип :2686). */
export const Muted: Story = { args: { label: 'Исполнитель', value: 'Не назначен', tone: 'muted' } };

/** Срок прошёл — `--err` (прототип :2687). */
export const Danger: Story = { args: { label: 'Срок', value: 'вчера', tone: 'danger' } };

/** Срок сегодня — `--warn` (прототип :2687). */
export const Warning: Story = { args: { label: 'Срок', value: 'сегодня', tone: 'warning' } };

/** Метка — моноширинным 12/400 (прототип :1123). */
export const Mono: Story = { args: { label: 'Метка', value: 'backend', mono: true } };

/** Поповер открыт: рамка `--accT` (прототип :2671). */
export const Expanded: Story = { args: { expanded: true } };

/** Длинное значение режется многоточием в одну строку. */
export const LongValue: Story = {
  args: { label: 'Исполнитель', value: 'Константин Константинопольский' },
};

/** Архивная задача: статичная плашка, без каретки и без наведения. */
export const ReadOnly: Story = { args: { readOnly: true } };

/** Мутация в полёте. */
export const Disabled: Story = { args: { disabled: true } };

/**
 * Четыре плашки в сетке потребителя (прототип :1108: auto-fit minmax 120 / 1fr,
 * зазор 12). Щелчок открывает и закрывает «поповер» — здесь это только флаг,
 * самого поповера в витрине нет.
 */
export const Grid: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 640 }}>
        <Story />
      </div>
    ),
  ],
  render: () => {
    const [open, setOpen] = useState<string | null>(null);
    const toggle = (kind: string) => () => setOpen((current) => (current === kind ? null : kind));

    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: 12,
        }}
      >
        <FieldButton
          label="Доска"
          value="Разработка"
          expanded={open === 'board'}
          onClick={toggle('board')}
        />
        <FieldButton
          label="Исполнитель"
          value="Не назначен"
          tone="muted"
          expanded={open === 'who'}
          onClick={toggle('who')}
        />
        <FieldButton
          label="Срок"
          value="сегодня"
          tone="warning"
          expanded={open === 'due'}
          onClick={toggle('due')}
        />
        <FieldButton
          label="Метка"
          value="backend"
          mono
          expanded={open === 'tag'}
          onClick={toggle('tag')}
        />
      </div>
    );
  },
};
