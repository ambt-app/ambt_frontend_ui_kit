import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { FindBar } from './FindBar';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof FindBar> = {
  title: 'UI/FindBar',
  component: FindBar,
  parameters: { layout: 'fullscreen' },
  args: {
    label: 'Поиск в беседе',
    value: 'выкладк',
    status: '1 из 7',
    prevLabel: 'Предыдущее совпадение (⇧Enter)',
    nextLabel: 'Следующее совпадение (Enter)',
    closeLabel: 'Закрыть поиск (Esc)',
    advancedLabel: 'Расширенный поиск',
  },
};

export default meta;

type Story = StoryObj<typeof FindBar>;

const Controlled = (args: React.ComponentProps<typeof FindBar>) => {
  const [value, setValue] = useState(args.value);
  return <FindBar {...args} value={value} onValueChange={setValue} />;
};

/** CH-13.1.1 · канал, «1 из 7»: Enter / ⇧Enter листают, Esc закрывает. */
export const Default: Story = { render: (args) => <Controlled {...args} /> };

/** CH-13.2.2 · «Нет совпадений»: статус `--err`, стрелки погашены. */
export const NoMatches: Story = {
  args: {
    value: 'ретро третьего',
    status: 'Нет совпадений',
    statusTone: 'error',
    navDisabled: true,
  },
  render: (args) => <Controlled {...args} />,
};

/** CH-13.2.3 · меньше двух символов. */
export const TooShort: Story = {
  args: { value: 'в', status: 'Введите хотя бы 2 символа', navDisabled: true },
  render: (args) => <Controlled {...args} />,
};

/** CH-13.2.4 · загрузка. */
export const Loading: Story = {
  args: { status: 'Ищем…', navDisabled: true },
  render: (args) => <Controlled {...args} />,
};

/** Счётчик — текст как есть: «1 из 1000+» и «1 из 20+» не форматируются. */
export const CappedCounter: Story = {
  args: { status: '1 из 1000+' },
  render: (args) => <Controlled {...args} />,
};

/** CH-13.1.2 · панель треда: поля 16, поле на всю ширину, «Расширенного поиска» нет. */
export const Panel: Story = {
  args: { variant: 'panel', value: 'Safari', status: '1 из 2', advancedLabel: undefined },
  decorators: [
    (Story) => (
      <div style={{ width: 380 }}>
        <Story />
      </div>
    ),
  ],
  render: (args) => <Controlled {...args} />,
};

/** CH-13.1.4 · 375 (узкое окно ≤ 767): две строки, поле 40, кнопки 40. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 375 }}>
        <Story />
      </div>
    ),
  ],
  render: (args) => <Controlled {...args} />,
};

export const English: Story = {
  args: {
    label: 'Search in this conversation',
    value: 'release',
    status: '1 of 7',
    prevLabel: 'Previous match (⇧Enter)',
    nextLabel: 'Next match (Enter)',
    closeLabel: 'Close search (Esc)',
    advancedLabel: 'Advanced search',
  },
  render: (args) => <Controlled {...args} />,
};
