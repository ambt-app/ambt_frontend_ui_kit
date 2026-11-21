import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { TabsItem } from './model/types';
import { Tabs } from './Tabs';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Tabs> = {
  title: 'UI/Tabs',
  component: Tabs,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['underline', 'segmented'],
    },
  },
};

export default meta;

type Story = StoryObj<typeof Tabs>;

const sections: TabsItem[] = [
  { id: 'boards', label: 'Доски' },
  { id: 'tasks', label: 'Задачи' },
  { id: 'members', label: 'Участники' },
  { id: 'archive', label: 'Архив' },
];

const columns: TabsItem[] = [
  { id: 'backlog', label: 'Бэклог', count: 3, dot: 'neutral' },
  { id: 'progress', label: 'В работе', count: 2, dot: 'accent' },
  { id: 'review', label: 'Ревью', count: 2, dot: 'accent' },
  { id: 'done', label: 'Готово', count: 0, dot: 'ok' },
];

/**
 * Компонент состояния не держит — стори держит его за него, иначе стрелки в
 * Storybook не двигали бы выбор и клавиатуру было бы не посмотреть.
 */
const Demo = ({
  items,
  initial,
  ...rest
}: Omit<React.ComponentProps<typeof Tabs>, 'activeId' | 'onChange'> & { initial: string }) => {
  const [activeId, setActiveId] = useState(initial);
  return <Tabs {...rest} items={items} activeId={activeId} onChange={setActiveId} />;
};

/** Ряд разделов: моно-капс, подчёркивание активного, без подложки. */
export const Underline: Story = {
  args: { items: sections, label: 'Разделы трекера', variant: 'underline' },
  render: (args) => <Demo {...args} initial="boards" />,
};

/** Переключатель двух видов одного списка — «Доски / Задачи» в архиве. */
export const Segmented: Story = {
  args: {
    items: [
      { id: 'boards', label: 'Доски' },
      { id: 'tasks', label: 'Задачи' },
    ],
    label: 'Архивные доски и задачи',
    variant: 'segmented',
  },
  render: (args) => <Demo {...args} initial="tasks" />,
};

/**
 * Лента колонок канбана: точка категории, счётчик задач и горизонтальная
 * прокрутка. Тот же `underline`, что у разделов, — различает их только начинка
 * пунктов.
 */
export const ColumnRibbon: Story = {
  args: {
    items: columns,
    label: 'Колонки доски',
    variant: 'underline',
    scrollable: true,
  },
  render: (args) => (
    <div style={{ maxWidth: 320 }}>
      <Demo {...args} initial="backlog" />
    </div>
  ),
};

/** Выключенный пункт не берёт фокус и пропускается стрелками. */
export const WithDisabled: Story = {
  args: {
    items: [
      { id: 'boards', label: 'Доски' },
      { id: 'tasks', label: 'Задачи', disabled: true },
      { id: 'members', label: 'Участники' },
    ],
    label: 'Разделы трекера',
  },
  render: (args) => <Demo {...args} initial="boards" />,
};

/** Сегменты обычным шрифтом — «Непрочитанные · Все» панели уведомлений (NF-11.1). */
export const SegmentedPlain: Story = {
  args: {
    items: [
      { id: 'unread', label: 'Непрочитанные' },
      { id: 'all', label: 'Все' },
    ],
    label: 'Показать',
    variant: 'segmented-plain',
  },
  render: (args) => <Demo {...args} initial="unread" />,
};
